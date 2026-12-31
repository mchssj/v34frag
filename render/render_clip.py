"""Graba una jugada de una demo de CS:S v34 con el cliente ClientMod y la pasa a .mp4 con FFmpeg.

Uso (prueba de una jugada; la grabación automática es procesar.py, que usa las mismas funciones):
  python render_clip.py <demo.dem> --player "<nombre>" --round <n>        las kills de ese jugador en esa ronda
  python render_clip.py <demo.dem> --player "<nombre>" --ticks 100,200     ticks de la demo a mano
  Opciones: --config <config.json> (por defecto, el de esta carpeta), --height 1080, --name <nombre del mp4>

record_session() graba varias jugadas de una demo en una sola sesión del juego (abrir y cargar la demo se lleva la
mitad del tiempo). Los tramos van en orden de tick y solo se salta hacia adelante: si dos jugadas se pisan, la segunda
va en otra pasada, con el juego recién abierto (un salto hacia atrás reinicia la demo y deja la consola sin efecto).

La ronda es la que numera leer_demo.py (cuenta las que reinicia el plugin al empezar). Las rutas y la calidad
salen de config.json (copia de config.example.json). Solo usa la biblioteca estándar y FFmpeg.

Corre como administrador (se eleva solo, con un aviso de UAC): el launcher de ClientMod lo es, y Windows no deja
que un programa sin esos permisos le mande clics ni teclas. Así el script hace clic en PLAY y maneja el juego.

Cómo controla el juego: escribe en su consola. Abre la consola con la tecla de consola, escribe el paso (los
comandos y una marca "echo CML_PASO_n") con mensajes de teclado a la ventana, aprieta Enter y espera la marca en el
log de la consola. No sirve un cfg por paso (durante la demo el juego no ejecuta cfg sueltos, por el sv_pure grabado
en la demo), ni un bucle con wait (traba la carga de la demo, que usa la misma cola de comandos), ni un atajo de
teclado (la barra del espectador se queda con el teclado; la consola se abre igual).

La resolución y el modo de ventana quedan en el registro (registry_key), compartido con la instalación normal:
se respaldan antes y se restauran al final.
"""
import argparse
import bisect
import ctypes
import ctypes.wintypes as wt
import glob
import json
import os
import shutil
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leer_demo  # noqa: E402
import voces  # noqa: E402

AQUI = os.path.dirname(os.path.abspath(__file__))
LOG_OUT = None  # archivo donde se copia la salida (la ventana elevada se cierra al terminar)
SEEK_TRIES = 3  # saltos a un mismo tramo antes de fallar si la demo se pasa de largo
SEEK_SLACK_SECONDS = 2.0  # cuánto puede pasarse el salto (después del lead) sin darlo por pasado de largo
CONSOLE_MAX = 250  # largo máximo de una línea de la consola, con su marca (el juego corta en unos 255: console_lines)
END_HOLD_SECONDS = 1.5  # cuánto se congela el último cuadro de un tramo que llega al final de la demo (ver segments)


def log(msg):
    line = f"{time.strftime('%H:%M:%S')} {msg}"
    print(line, flush=True)
    if LOG_OUT:
        with open(LOG_OUT, "a", encoding="utf-8") as f:
            f.write(line + "\n")


def load_config(path):
    cfg = json.load(open(path, encoding="utf-8"))
    for k in ("client_dir", "work_dir", "out_dir"):
        cfg[k] = os.path.abspath(cfg[k])
    return cfg


def segments(ticks, tick_interval, cfg, last_tick=None):
    """Tramos [inicio, fin] en ticks de la demo: pre antes de la primera kill, post después de la última,
    y un corte cuando entre dos kills pasan más de split_gap_seconds.

    last_tick: el último tick de la demo (playback_ticks de la cabecera). La grabación termina con la última ronda,
    en el tick de la última kill, así que una jugada de esa ronda no tiene sus segundos de después: el tramo llega
    hasta el último tick y encode congela ese cuadro (END_HOLD_SECONDS). Sin el tope, al acabarse la demo se grababa
    el menú del juego, y con un margen de 0,1 s no se veía la última kill (de_cbble, 2026-10-29)."""
    per_sec = 1 / tick_interval
    pre, post, gap = (round(cfg[k] * per_sec) for k in ("pre_seconds", "post_seconds", "split_gap_seconds"))
    groups = [[ticks[0]]]
    for t in ticks[1:]:
        if t - groups[-1][-1] > gap:
            groups.append([t])
        else:
            groups[-1].append(t)
    end = last_tick or None
    out = [(max(g[0] - pre, 0), g[-1] + post) for g in groups]
    return [(t0, t1 if end is None else max(min(t1, end), t0 + 1)) for t0, t1 in out]


# ---- Windows: elevación, ventanas, mouse y teclado ----

user32 = ctypes.windll.user32
shell32 = ctypes.windll.shell32
kernel32 = ctypes.windll.kernel32
user32.SetProcessDPIAware()


def is_admin():
    return bool(shell32.IsUserAnAdmin())


class _SEI(ctypes.Structure):
    _fields_ = [("cbSize", wt.DWORD), ("fMask", ctypes.c_ulong), ("hwnd", wt.HWND), ("lpVerb", wt.LPCWSTR),
                ("lpFile", wt.LPCWSTR), ("lpParameters", wt.LPCWSTR), ("lpDirectory", wt.LPCWSTR),
                ("nShow", ctypes.c_int), ("hInstApp", wt.HINSTANCE), ("lpIDList", ctypes.c_void_p),
                ("lpClass", wt.LPCWSTR), ("hkeyClass", wt.HKEY), ("dwHotKey", wt.DWORD),
                ("hIcon", wt.HANDLE), ("hProcess", wt.HANDLE)]


def relaunch_as_admin(out_file, script=None):
    """Vuelve a abrir el script como administrador, espera a que termine y va mostrando su salida."""
    if os.path.exists(out_file):
        os.remove(out_file)
    args = subprocess.list2cmdline([os.path.abspath(script or __file__)] + sys.argv[1:] + ["--out-log", out_file])
    sei = _SEI(cbSize=ctypes.sizeof(_SEI), fMask=0x40, lpVerb="runas", lpFile=sys.executable,
               # La carpeta desde la que se corrió: una ruta relativa como --config render\config.v34.json se
               # resolvía desde render\ y no se encontraba (el portátil, 2026-11-13).
               lpParameters=f"-I {args}", lpDirectory=os.getcwd(), nShow=7)
    if not shell32.ShellExecuteExW(ctypes.byref(sei)):
        raise SystemExit("no se pudo abrir como administrador (¿se rechazó el aviso de UAC?)")
    pos = 0
    while kernel32.WaitForSingleObject(sei.hProcess, 500) != 0:
        pos = _tail(out_file, pos)
    _tail(out_file, pos)
    code = wt.DWORD()
    kernel32.GetExitCodeProcess(sei.hProcess, ctypes.byref(code))
    sys.exit(code.value)


def _tail(path, pos):
    if not os.path.exists(path):
        return pos
    with open(path, "rb") as f:
        f.seek(pos)
        data = f.read()
    sys.stdout.write(data.decode("utf-8", "replace"))
    sys.stdout.flush()
    return pos + len(data)


def find_window(title=None, cls=None):
    h = user32.FindWindowW(cls, title)
    if not h:
        return None
    r = wt.RECT()
    user32.GetWindowRect(h, ctypes.byref(r))
    return h, r


def click(x, y):
    user32.SetCursorPos(x, y)
    time.sleep(0.4)
    user32.mouse_event(2, 0, 0, 0, 0)
    time.sleep(0.15)
    user32.mouse_event(4, 0, 0, 0, 0)


WM_KEYDOWN, WM_KEYUP, WM_CHAR = 0x100, 0x101, 0x102
SCAN_CONSOLE = 0x29  # la tecla a la izquierda del 1 (º en el teclado español, ` en el inglés)
# El v34 normal no abre la consola con esa tecla (en el teclado latinoamericano le llega como "\" y escribe "|"), y no
# trae un bind para abrirla: la K, con bind "k" "toggleconsole" en cmleague_render.cfg (Daniel, 2026-11-13). La K no la
# cierra: la cierran hideconsole y gameui_hide, que van en cada línea.
KEY_CONSOLE_V34 = (0x25, 0x4B)  # K
KEY_CTRL = (0x1D, 0x11)  # cierra el control del espectador del v34 al cargar la demo
GAME_AUDIO_ADVANCE_V34 = 0.17  # segundos que se adelanta el sonido del juego del v34 (ffmpeg_segment)


def post_key(hwnd, scan, vk=None):
    vk = vk or user32.MapVirtualKeyW(scan, 1)
    user32.PostMessageW(hwnd, WM_KEYDOWN, vk, 1 | (scan << 16))
    time.sleep(0.05)
    user32.PostMessageW(hwnd, WM_KEYUP, vk, 1 | (scan << 16) | (0xC0 << 24))
    time.sleep(0.05)


def console_command(hwnd, text, key=(SCAN_CONSOLE, None)):
    """Abre la consola, escribe el texto y aprieta Enter. El texto tiene que cerrar la consola (hideconsole).

    La tecla de la consola también puede escribir su carácter en la línea (en un teclado latinoamericano es "|"; en el
    español, "º"; con la K del v34, "k"), y quedaba "|demo_pause; …": el primer comando no existía. Se borra la línea
    con Backspace y el texto empieza con ";", así un carácter suelto solo anula un comando vacío. key: (scan, vk) de
    la tecla que abre la consola."""
    post_key(hwnd, *key)
    time.sleep(0.3)
    for _ in range(4):
        post_key(hwnd, 0x0E, 0x08)  # Backspace
    text = "; " + text
    for ch in text:
        user32.PostMessageW(hwnd, WM_CHAR, ord(ch), 1)
        time.sleep(0.005)
    post_key(hwnd, 0x1C, 0x0D)  # Enter


def console_line(commands, n):
    """El texto que escribe console_command para un paso: los comandos y la marca "echo CML_PASO_n"."""
    return "; " + "; ".join(commands + [f"echo CML_PASO_{n}"])


def console_lines(commands, n):
    """Los comandos de un paso repartidos en líneas de la consola de hasta CONSOLE_MAX caracteres (n: el número de
    la marca de la primera). Un paso que cabe va en una sola línea, como siempre.

    La consola corta la línea en unos 255 caracteres y la marca del final se perdía (dust2, 2026-10-30: «New™ CH1LI»
    no se puede escribir y la cámara llega a él desde «GO TO KNOW musul    ^'-'^»; el paso medía 259). Cada línea
    lleva hideconsole y gameui_hide (console_command abre la consola con su tecla, que la cierra si ya está abierta y en
    ClientMod también abre el menú). Van siempre en
    la misma línea:
    - spec_player y sus spec_next: si la línea se reenvía, la cámara vuelve al mismo jugador;
    - startmovie y demo_resume: con la demo en pausa, startmovie grabaría cuadros quietos hasta la línea siguiente;
    - demo_pause y demo_gototick."""
    if len(console_line(commands, n)) <= CONSOLE_MAX:
        return [commands]
    groups = []
    for c in commands:
        prev = groups[-1][-1] if groups else ""
        if ((c.startswith("spec_next") and prev.startswith(("spec_player", "spec_next")))
                or (c == "demo_resume" and prev.startswith("startmovie"))
                or (c.startswith("demo_gototick") and prev == "demo_pause")):
            groups[-1].append(c)
        else:
            groups.append([c])
    # Cada línea vuelve a abrir la consola con su tecla, y en ClientMod la tecla también abre el menú: sin gameui_hide
    # en cada línea, el menú quedaba encima del video (dust2_ob, 2026-11-13: la línea de startmovie y demo_resume
    # llevaba solo hideconsole).
    fix = lambda cmds: [c for c in ("hideconsole", "gameui_hide") if c not in cmds] + cmds  # noqa: E731
    lines = [[]]
    for g in groups:
        if lines[-1] and len(console_line(fix(lines[-1] + g), n + len(lines) - 1)) > CONSOLE_MAX:
            lines.append([])
        lines[-1] += g
    lines = [fix(line) for line in lines]
    for k, line in enumerate(lines):
        if len(console_line(line, n + k)) > CONSOLE_MAX:
            raise RuntimeError(f"no cabe en una línea de la consola: {console_line(line, n + k)!r}")
    return lines


class Game:
    """El cliente de la copia de render, manejado desde su consola.

    config.json "client" elige cuál (2026-11-04, bitácora 2026-11-04-render-sin-launcher):
    - "clientmod" (por defecto): CMLauncher.exe, con los parámetros en clientmod.ini y un clic en PLAY;
    - "v34": el CS:S v34 normal, hl2.exe directo con los parámetros en la línea de comandos. Sin launcher no hay clic a
      ciegas, y el proceso no está protegido: si quit no lo cierra, se mata. La ventana se busca por la clase del motor
      (Valve001) o por "window_title" si está en config.json.
    Lo que pasa dentro del juego (consola, pasos, startmovie) es igual en los dos."""

    LAUNCHER = "ClientMod Launcher"
    GAME = "CS:S v34 ClientMod"
    GAME_CLASS = "Valve001"  # clase de la ventana de los juegos de Source
    CLIENTS = ("clientmod", "v34")

    def __init__(self, cfg):
        self.cfg = cfg
        self.client = cfg.get("client", "clientmod")
        if self.client not in self.CLIENTS:
            raise ValueError(f'config.json: "client" tiene que ser uno de {self.CLIENTS}, no {self.client!r}')
        self.exe = "CMLauncher.exe" if self.client == "clientmod" else "hl2.exe"
        self.cstrike = os.path.join(cfg["client_dir"], "cstrike")
        self.steps = os.path.join(self.cstrike, "cfg", "cmleague")
        # El log de la consola: con ClientMod, con_logfile (en cmleague_render.cfg); el motor de la v34 normal no tiene
        # con_logfile (2026-11-04, el portátil: no se creaba ningún log) y escribe la consola con -condebug en
        # cstrike/console.log.
        self.logfile = os.path.join(self.cstrike, *(("cmleague", "render.log") if self.client == "clientmod" else ("console.log",)))
        self.ini = os.path.join(cfg["client_dir"], "clientmod.ini")
        self.reg_backup = os.path.join(cfg["work_dir"], "registro.reg")
        self.n = 0
        self.log_pos = 0
        self.hwnd = None
        self.step_pos = 0
        self.console_key = KEY_CONSOLE_V34 if self.client == "v34" else (SCAN_CONSOLE, None)

    # ---- preparación y limpieza ----

    def prepare(self, demo_rel):
        shutil.rmtree(self.steps, ignore_errors=True)
        if os.path.exists(self.logfile):
            os.remove(self.logfile)
        c = self.cfg
        open(os.path.join(self.cstrike, "cfg", "cmleague_render.cfg"), "w", encoding="utf-8").write("\n".join([
            # La consola es la única forma de manejar el juego: en una instalación limpia puede venir apagada.
            "con_enable 1",
            'bind "`" "toggleconsole"',
            'bind "k" "toggleconsole"' if self.client == "v34" else "",
            # El v34 decodifica como Speex la voz Opus de ClientMod y sale ruido: queda prendida pero sin volumen
            # (voice_scale 0), para que se vean los íconos de quién habla, y voces.py la mezcla al armar el video
            # (2026-11-14). voice_enable y voice_modenable pueden haber quedado en 0 en la instalación.
            "voice_enable 1; voice_modenable 1; voice_scale 0" if self.client == "v34" else "",
            # Los mapas compilados para el CSS nuevo (de_tuscan_ob, de_strike_mirage, de_ancient_css, de_train_t5…)
            # traen cubemaps VTF 7.4, que el v34 no lee: los reflejos salen con la textura de error (cuadriculado y un
            # tono morado en el arma). Y su iluminación HDR sale demasiado brillante. Sin reflejos ni HDR se ven bien
            # (Daniel, 2026-11-15). mat_hdr_level se aplica al cargar el mapa: va antes de playdemo.
            "mat_specular 0; mat_hdr_level 0" if self.client == "v34" else "",
            "con_logfile cmleague/render.log",
            f"host_framerate {c['fps']}",
            "fps_max 0",
            "volume 0.4",
            "net_graph 0",
            "cl_showfps 0",
            f"playdemo {demo_rel}",
            # Al cargar, la demo corre sola (unas 10 veces más rápido) hasta el primer paso por la consola: un tramo de
            # los primeros segundos (la ronda 1) ya habría pasado. Si el motor lo toma al terminar la carga, queda en
            # pausa en el tick 0; si no, no hace nada.
            "demo_pause",
            "",
        ]))
        if self.client == "clientmod":
            # Parámetros del launcher: se guarda el ini original y se restaura al final.
            shutil.copyfile(self.ini, self.ini + ".render_orig")
            lines = open(self.ini, encoding="utf-8").read().splitlines()
            lines = [f"Params={self.params()}" if l.startswith("Params=") else l for l in lines]
            open(self.ini, "w", encoding="utf-8").write("\n".join(lines) + "\n")
        if os.path.exists(self.reg_backup):
            os.remove(self.reg_backup)  # que restore no importe el respaldo de otra corrida
        r = subprocess.run(["reg", "export", c["registry_key"], self.reg_backup, "/y"], capture_output=True)
        if r.returncode != 0:
            if self.client == "clientmod":
                raise RuntimeError(f"no se pudo respaldar el registro {c['registry_key']}: ¿se abrió el juego una vez a mano?")
            log(f"Aviso: no existe la clave del registro {c['registry_key']}; no se respalda (revisa registry_key).")

    def params(self):
        """Los parámetros del juego. launch_params: los extra de la máquina (en el portátil, "-dxlevel 90" para
        probar si la gráfica integrada deja de deformar el mapa; con "v34", los del acceso directo)."""
        c = self.cfg
        extra = f" {c['launch_params']}" if c.get("launch_params") else ""
        # -console: en la v34 normal, con_enable 1 del cfg no alcanza para que la tecla abra la consola (2026-11-04, el
        # portátil: el paso de prueba no respondía). Abre el juego con la consola abierta: el primer paso la cierra con
        # su tecla y se pierde, y lo reenvía step a los 5 s.
        base = "-game cstrike -console -condebug " if self.client == "v34" else ""
        return f"{base}-novid -windowed -noborder -w {c['width']} -h {c['height']}{extra} +exec cmleague_render"

    def restore(self):
        if os.path.exists(self.ini + ".render_orig"):
            shutil.move(self.ini + ".render_orig", self.ini)
        if os.path.exists(self.reg_backup):
            subprocess.run(["reg", "import", self.reg_backup], check=True, capture_output=True)

    # ---- juego ----

    def running(self):
        out = subprocess.run(["tasklist", "/fi", f"imagename eq {self.exe}", "/fo", "csv", "/nh"],
                             capture_output=True, text=True).stdout
        return self.exe.lower() in out.lower()

    def find(self):
        """La ventana del juego, o None."""
        if self.client == "clientmod":
            return find_window(self.GAME)
        if self.cfg.get("window_title"):
            return find_window(self.cfg["window_title"])
        return find_window(cls=self.GAME_CLASS)

    def launch(self):
        if self.client == "v34":
            return self.launch_v34()
        subprocess.Popen([os.path.join(self.cfg["client_dir"], "CMLauncher.exe")], cwd=self.cfg["client_dir"])
        t0 = time.time()
        while not find_window(self.LAUNCHER):
            if time.time() - t0 > 60:
                raise TimeoutError("no apareció la ventana del launcher")
            time.sleep(0.5)
        time.sleep(2)  # que termine de dibujar el botón
        # PLAY está abajo a la derecha: en la ventana de 890x500, en (785, 450).
        for _ in range(3):
            w = find_window(self.LAUNCHER)
            if not w or find_window(self.GAME):
                break
            h, r = w
            user32.SetForegroundWindow(h)
            click(r.left + round((r.right - r.left) * 785 / 890), r.top + round((r.bottom - r.top) * 450 / 500))
            log("Clic en PLAY.")
            time.sleep(6)
        while not (w := find_window(self.GAME)):
            if time.time() - t0 > 120:
                raise TimeoutError("no apareció la ventana del juego")
            time.sleep(0.5)
        self.hwnd = w[0]

    def launch_v34(self):
        exe = os.path.join(self.cfg["client_dir"], "hl2.exe")
        cmd = f"{subprocess.list2cmdline([exe])} {self.params()}"
        subprocess.Popen(cmd, cwd=self.cfg["client_dir"])
        log("Juego abierto (hl2.exe).")
        t0 = time.time()
        while not (w := self.find()):
            if time.time() - t0 > 120:
                raise TimeoutError("no apareció la ventana del juego (revisa client_dir, launch_params o window_title)")
            time.sleep(0.5)
        self.hwnd = w[0]

    def quit(self):
        """Cierra el juego con el mismo mecanismo de los pasos. ClientMod no se puede matar (es un proceso
        protegido); hl2.exe sí, y se mata si quit no lo cerró en 60 s."""
        if not self.running():
            return
        if self.hwnd:
            log("Cerrando el juego.")
            t0 = time.time()
            while self.running() and time.time() - t0 < 60:
                console_command(self.hwnd, "quit", self.console_key)
                time.sleep(4)
        if self.running() and self.client == "v34":
            log("El juego no se cerró con quit: lo cierro a la fuerza.")
            pid = wt.DWORD()
            if self.hwnd:
                user32.GetWindowThreadProcessId(self.hwnd, ctypes.byref(pid))
            target = ["/pid", str(pid.value)] if pid.value else ["/im", self.exe]
            subprocess.run(["taskkill", "/f"] + target, capture_output=True)
            time.sleep(2)
        if self.running():
            log("El juego no se cerró: ciérralo a mano.")

    def read_log(self):
        if not os.path.exists(self.logfile):
            return ""
        with open(self.logfile, "rb") as f:
            f.seek(self.log_pos)
            data = f.read()
        self.log_pos += len(data)
        return data.decode("utf-8", "replace")

    def wait_seek(self, line, since, timeout=180, quiet=1.5):
        """Espera a que termine un demo_gototick: que aparezca la línea (si hay) y que el log deje de crecer.
        La línea se busca desde "since": puede haberse escrito antes del salto (la demo sigue un poco después de
        cada tramo). Si no aparece, alcanza con que el log se quede quieto."""
        if line:
            t0 = time.time()
            while line not in open(self.logfile, "rb").read()[since:].decode("utf-8", "replace"):
                if time.time() - t0 > timeout:
                    log(f"Aviso: el salto no mostró '{line}' en {timeout} s; sigo cuando el log se quede quieto.")
                    break
                time.sleep(0.2)
        size, t_quiet = -1, time.time()
        while time.time() - t_quiet < quiet:
            new = os.path.getsize(self.logfile)
            if new != size:
                size, t_quiet = new, time.time()
            time.sleep(0.1)
        self.log_pos = os.path.getsize(self.logfile)

    def wait_log(self, text, timeout, retry=None):
        t0, buf, last = time.time(), "", time.time()
        while time.time() - t0 < timeout:
            buf += self.read_log()
            if text in buf:
                return buf
            if retry and time.time() - last > 5:
                retry()
                last = time.time()
            time.sleep(0.2)
        raise TimeoutError(f"no apareció '{text}' en el log en {timeout} s")

    def step(self, commands, timeout=60, before_retry=None):
        """Escribe el paso en la consola y espera su marca en el log. Si no llegó en 5 s, lo vuelve a escribir
        (pasa si la consola no llegó a abrirse). Un paso que no cabe en una línea va en varias (console_lines), cada
        una con su marca; step_pos queda al principio del paso completo. before_retry: lo que se hace antes de cada
        reenvío (en el v34, Ctrl para cerrar el control del espectador)."""
        self.step_pos = os.path.getsize(self.logfile)
        for line in console_lines(commands, self.n + 1):
            self.n += 1
            text = console_line(line, self.n)[2:]  # console_command le pone el "; " del principio
            send = lambda t=text: console_command(self.hwnd, t, self.console_key)  # noqa: E731
            retry = (lambda: (before_retry(), send())) if before_retry else send
            send()
            self.wait_log(f"CML_PASO_{self.n}", timeout, retry=retry)

    def log_text(self, since):
        if not os.path.exists(self.logfile):
            return ""
        return open(self.logfile, "rb").read()[since:].decode("utf-8", "replace")

    LOADED = "Redownloading all lightmaps"  # lo que escribe ClientMod al terminar de cargar la demo

    def wait_loaded(self, since=0, timeout=600):
        """Espera a que termine de cargar la demo (al abrir el juego o después de un reinicio de la demo).

        Con ClientMod, la línea LOADED. La v34 normal no la escribe: termina la carga con "Initializing renderer...".
        Al cargar, la demo abre el control del espectador, que se queda con el teclado (ni la tecla de la consola
        llega) y se cierra con Ctrl (Daniel, 2026-11-13). Se aprieta Ctrl y se manda un paso de prueba, que también lo
        oculta por comando; como Ctrl lo abre y lo cierra, si el paso no responde se reintenta con otro Ctrl."""
        if self.client == "clientmod":  # como siempre
            return self.wait_log(self.LOADED, timeout) if since == 0 else self.wait_text(self.LOADED, since, timeout)
        t0 = time.time()
        while not os.path.exists(self.logfile):
            if time.time() - t0 > 120:
                raise TimeoutError(f"el juego no escribe el log de la consola ({self.logfile}): ¿falta -condebug?")
            time.sleep(0.5)
        self.wait_text("Playing demo from", since, timeout)
        self.wait_text("Initializing renderer", since, timeout)
        time.sleep(2)
        close_spec = lambda: post_key(self.hwnd, *KEY_CTRL)  # noqa: E731
        close_spec()
        self.step(["demo_pause", "hidepanel specmenu", "hidepanel specgui", "hideconsole", "gameui_hide"],
                  timeout=timeout, before_retry=close_spec)

    def wait_text(self, text, since, timeout):
        """Espera a que el texto aparezca en el log desde la posición since (sin depender de lo ya leído)."""
        t0 = time.time()
        while text not in self.log_text(since):
            if time.time() - t0 > timeout:
                raise TimeoutError(f"no apareció '{text}' en el log en {timeout} s")
            time.sleep(0.2)

    def restarted(self, wait=1.5):
        """Si el último paso reinició la demo (un demo_gototick hacia atrás la vuelve a abrir)."""
        time.sleep(wait)
        return "Playing demo from" in self.log_text(self.step_pos)

    def stop_movie(self, prefix, tries=3):
        """endmovie y comprobar que los cuadros dejaron de aparecer. En la prueba del 2026-10-23 un endmovie no hizo
        efecto y se grabaron 13 000 cuadros: ahora se reintenta y, si no corta, se falla enseguida."""
        for _ in range(tries):
            self.step(["demo_pause", "endmovie", "hideconsole", "gameui_hide"])
            time.sleep(1.0)
            before = count_frames(prefix)
            time.sleep(1.5)
            if count_frames(prefix) == before:
                return
            log(f"Aviso: endmovie no cortó la grabación de {os.path.basename(prefix)}; reintento.")
        raise RuntimeError(f"endmovie no cortó la grabación de {os.path.basename(prefix)}")


def count_frames(prefix):
    return len(glob.glob(prefix + "*.tga"))


def ffmpeg_segment(cfg, prefix, frames, out, skip=0, hold=0, voices=None):
    """Un tramo: los TGA y el WAV de startmovie a H.264 y AAC. skip: cuadros del principio que se descartan (los
    primeros cuadros después de un salto salen sin el arma: la cámara todavía no está en primera persona). hold:
    cuadros que se repite el último al final (el tramo llega al final de la demo), con silencio. voices: el audio con
    las voces del tramo (voces.track, con el v34), que se mezcla con el sonido del juego con un limitador."""
    tgas = sorted(glob.glob(prefix + "*.tga"))
    first = tgas[0][len(prefix):-4]
    pattern = f"{prefix}%0{len(first)}d.tga"
    cmd = [cfg["ffmpeg"], "-y", "-loglevel", "error", "-framerate", str(cfg["fps"]),
           "-start_number", str(int(first) + skip), "-i", pattern]
    wav = prefix + ".wav"
    has_audio = os.path.exists(wav) and os.path.getsize(wav) > 1000
    if not has_audio:
        # Sin aviso, el video salía mudo sin que nadie lo notara (el v34 del portátil, 2026-11-13).
        log(f"Aviso: {os.path.basename(prefix)} sin audio: "
            + (f"el .wav pesa {os.path.getsize(wav)} bytes" if os.path.exists(wav) else f"no está {wav}"))
        # Por si el cliente lo escribe en otro lado: los .wav de la carpeta del juego de la última hora.
        game_dir = os.path.dirname(os.path.dirname(os.path.dirname(prefix)))  # <client_dir>/cstrike
        recent = [f"{p} ({os.path.getsize(p)} bytes)" for p in glob.glob(os.path.join(game_dir, "**", "*.wav"), recursive=True)
                  if time.time() - os.path.getmtime(p) < 3600]
        log("  .wav recientes en " + game_dir + ": " + (", ".join(recent[:10]) or "ninguno"))
    # El sonido del juego del v34 llega ~170 ms tarde respecto de la imagen (el clip de spr en cbble contra el de
    # ClientMod, 2026-11-14): se adelanta. Configurable con game_audio_advance en config.json.
    advance = cfg.get("game_audio_advance", GAME_AUDIO_ADVANCE_V34 if cfg.get("client") == "v34" else 0)
    if has_audio:
        cmd += ["-ss", f"{skip / cfg['fps'] + advance:.3f}", "-i", wav]
    if voices:
        # Ya empieza en el primer cuadro del tramo: sin -ss.
        cmd += ["-f", "f32le", "-ar", str(voces.SR), "-ac", "1", "-i", voices]
    vf = f"scale={cfg['width']}:{cfg['height']}"
    if hold:
        # Se cortan los cuadros del tramo antes de repetir el último: el cuadro congelado es el del último tick.
        vf = f"trim=end_frame={frames},{vf},tpad=stop_mode=clone:stop={hold}"
    cmd += ["-frames:v", str(frames + hold), "-vf", vf, "-c:v", "libx264",
            "-crf", str(cfg["crf"]), "-preset", cfg["preset"], "-pix_fmt", "yuv420p"]
    if voices:
        # Las voces (mono) al formato del sonido del juego (44,1 kHz, estéreo): sin esto, amix tomaba el de
        # las voces y el video salía mono.
        fmt = "aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo"
        mix = (f"[1:a]{fmt}[g];[2:a]{fmt}[v];[g][v]amix=inputs=2:duration=longest:normalize=0,"
               "alimiter=limit=0.95,apad[a]" if has_audio else f"[1:a]{fmt},alimiter=limit=0.95,apad[a]")
        cmd += ["-filter_complex", mix, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "128k", "-shortest"]
    elif has_audio:
        # apad también con el adelanto: el sonido queda más corto que el video y -shortest lo cortaría.
        cmd += ["-c:a", "aac", "-b:a", "128k"] + (["-af", "apad"] if hold or advance else []) + ["-shortest"]
    else:
        cmd += ["-an"]
    subprocess.run(cmd + [out], check=True)


def console_safe(name):
    """Si el nombre se puede escribir en la consola: solo caracteres latinos imprimibles, sin comillas ni ";"."""
    return bool(name) and all(32 <= ord(c) < 127 for c in name) and '"' not in name and ";" not in name


def spec_target(d, steamid, tick):
    """Los comandos para que la cámara siga al jugador en ese tick de la demo.

    Si su nombre se puede escribir, spec_player "<nombre>". Si no (el "愛" de un jugador, el 2026-10-24, llegaba mal a
    la consola y la cámara se quedaba en otro), se sigue a un jugador vivo con nombre escribible y se pasa con
    spec_next hasta llegar a él: spec_next va al siguiente jugador vivo por número (índice de entidad). Se elige el que
    queda a menos pasos. spec_player solo acepta el nombre exacto: con el número no sigue a nadie. Si no hay ningún vivo
    escribible, el único vivo va con spec_next solo y, si no, el ancla es un muerto de la ronda con nombre escribible."""
    name = d.name_at(steamid, tick)
    if console_safe(name):
        return [f'spec_player "{name}"']
    target = d.slot_at(steamid, tick)
    alive = sorted((d.slot_at(s, tick), s) for s in leer_demo.alive_at(d, tick) if d.slot_at(s, tick))
    slots = [sl for sl, _ in alive]
    if target not in slots:
        raise RuntimeError(f"{name!r} no está vivo en el tick {tick} y su nombre no se puede escribir en la consola")
    best = None
    for k, (sl, sid) in enumerate(alive):
        anchor = d.name_at(sid, tick)
        if sl == target or not console_safe(anchor):
            continue
        steps = (slots.index(target) - k) % len(slots)  # spec_next desde el ancla hasta el objetivo
        if best is None or steps < best[0]:
            best = (steps, anchor)
    if best is None:
        # El único vivo (el final de un clutch, desactivando la bomba: mirage_rc1 del 2026-11-07, "New™ LescoSSJ"):
        # spec_next lleva al siguiente vivo desde cualquier jugador, y no hay otro.
        if slots == [target]:
            return ["spec_next"]
        # Ningún vivo escribible (el 1v1 de "New™ tam" contra "lephyxzz漏斗", dust2_ob del 2026-11-13): el ancla es un
        # muerto de la ronda. spec_player lo busca por el nombre sin mirar si está vivo, y el primer spec_next lleva al
        # primer vivo con número mayor que el suyo (dando la vuelta); desde ahí se cuenta como con un ancla viva.
        # Bitácora 2026-11-13-render-clutch-perdido-y-ancla-muerta.
        alive_sids = {sid for _, sid in alive}
        for sid in leer_demo.in_round_at(d, tick) - alive_sids:
            sl, anchor = d.slot_at(sid, tick), d.name_at(sid, tick)
            if not sl or not console_safe(anchor):
                continue
            first = bisect.bisect_right(slots, sl) % len(slots)
            steps = (slots.index(target) - first) % len(slots) + 1
            if best is None or (steps, anchor) < best:
                best = (steps, anchor)
        if best is None:
            raise RuntimeError(f"no hay ningún jugador vivo ni muerto de la ronda con nombre escribible para llegar a {name!r}")
    return [f'spec_player "{best[1]}"'] + ["spec_next"] * best[0]


def check_targets(d, job, lead_ticks):
    """Que la cámara pueda llegar al jugador en cada tramo de la jugada, antes de abrir el juego (lanza el error de
    spec_target). Si no, falla solo esa jugada: antes el error cortaba la sesión y fallaban todas las de la partida."""
    if job.get("steamid"):
        for seg in job["segs"]:
            spec_target(d, job["steamid"], max(seg[0] - lead_ticks, 0))


def lead_frames(cfg):
    return round(cfg.get("lead_seconds", 0.5) * cfg["fps"])


def segment_frames(seg, tick_interval, cfg):
    t0, t1 = seg
    return round((t1 - t0) * tick_interval * cfg["fps"])


def plan_passes(jobs, lead_ticks, gap_ticks):
    """Reparte los tramos de todas las jugadas en pasadas donde todos los saltos son hacia adelante.

    Un salto hacia atrás reinicia la demo, y después de eso el juego deja de obedecer la consola (prueba del
    2026-10-23: se pasó de largo y no cortó la grabación). Dos jugadas que se pisan (un 4k y un 3k de la misma ronda)
    van en pasadas distintas, cada una con el juego recién abierto. gap_ticks: separación mínima con el tramo
    anterior de la misma pasada (la demo sigue unos segundos después de cada tramo)."""
    plan = sorted(((max(seg[0] - lead_ticks, 0), seg, job, i) for job in jobs for i, seg in enumerate(job["segs"])),
                  key=lambda x: x[0])
    passes = []  # [[último fin, [(j0, seg, job, i), ...]], ...]
    for item in plan:
        dest = next((p for p in passes if p[0] + gap_ticks < item[0]), None)
        if dest is None:
            dest = [-1, []]
            passes.append(dest)
        dest[0] = item[1][1]
        dest[1].append(item)
    return [p[1] for p in passes]


def record_session(cfg, demo_path, d, jobs, frames_dir):
    """Graba varias jugadas de una demo, con una sesión del juego por pasada (plan_passes; casi siempre una o dos).

    jobs: [{"key": nombre corto y único, "player": nombre en la demo, "segs": [(t0, t1), ...]}].
    frames_dir tiene que estar dentro de cstrike/ del cliente (startmovie escribe ahí).
    Devuelve {key: [prefijo de los cuadros de cada tramo]}. Si falla lanza una excepción, con el juego cerrado y el
    cliente restaurado."""
    game = Game(cfg)
    demos = os.path.join(game.cstrike, "cmleague", "demos")
    os.makedirs(demos, exist_ok=True)
    os.makedirs(cfg["work_dir"], exist_ok=True)  # respaldo del registro
    shutil.rmtree(frames_dir, ignore_errors=True)
    os.makedirs(frames_dir)
    rel_frames = os.path.relpath(frames_dir, game.cstrike).replace("\\", "/")
    demo_name = os.path.splitext(os.path.basename(demo_path))[0]
    dst = os.path.join(demos, demo_name + ".dem")
    if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(demo_path):
        shutil.copyfile(demo_path, dst)
    if game.running():
        w = game.find()
        game.hwnd = w[0] if w else None
        game.quit()
        if game.running():
            raise RuntimeError(f"el juego ({game.exe}) ya está abierto y no se pudo cerrar: ciérralo antes de grabar")

    lead = lead_frames(cfg)
    lead_ticks = round(cfg.get("lead_seconds", 0.5) / d.tick_interval)
    slack_ticks = round(SEEK_SLACK_SECONDS / d.tick_interval)
    # Después de cada tramo la demo sigue corriendo hasta que llega el demo_pause (en la prueba del 2026-10-23,
    # entre 5 y 10 s de demo): un tramo que empieza antes de eso es, para el juego, un salto hacia atrás.
    passes = plan_passes(jobs, lead_ticks, round(cfg.get("gap_seconds", 15) / d.tick_interval))
    out = {job["key"]: [None] * len(job["segs"]) for job in jobs}
    all_kills = [k for r in leer_demo.rounds(d) for k in r["kills"] if not k["suicide"]]
    kill_line = lambda k: f"{k['attacker']} killed {k['victim']} with {k['weapon']}."  # noqa: E731
    if len(passes) > 1:
        log(f"Hay tramos muy cerca unos de otros: {len(passes)} pasadas.")

    for n_pass, plan in enumerate(passes, 1):
        game = Game(cfg)
        game.prepare(f"cmleague/demos/{demo_name}")
        try:
            game.launch()
            game.wait_loaded()
            log(f"Demo cargada (pasada {n_pass} de {len(passes)}).")
            prev_end, since = -1, None
            for j0, (t0, t1), job, i in plan:
                # En este motor spec_mode 3 es la primera persona (4 es la cámara de persecución). La barra del
                # espectador se oculta: tapa la imagen y se queda con el teclado. Sin chat ni mapa:
                # hud_saytext_time 0 y overview_mode 0 (el mapa de arriba a la izquierda es el overview del
                # espectador, no el radar).
                target = spec_target(d, job["steamid"], j0) if job.get("steamid") else [f'spec_player "{job["player"]}"']
                spec = target + ["spec_mode 3", "hidepanel specmenu", "hidepanel specgui",
                                 "hidepanel overview", "overview_mode 0", "hud_saytext_time 0"]
                frames = segment_frames((t0, t1), d.tick_interval, cfg)
                name = f"{job['key']}_{i}_"
                prefix = os.path.join(frames_dir, name)
                # Se salta un poco antes (j0) y esos cuadros se descartan en FFmpeg.
                goto = ["demo_pause", f"demo_gototick {j0}"] + spec + ["hideconsole", "gameui_hide"]
                # La kill que delata que se pasó de largo: la primera desde j0 + lead + SEEK_SLACK_SECONDS. Pasarse
                # un poco es normal y solo recorta el principio del tramo; una kill de otro jugador apenas después
                # del salto hacía fallar los tres intentos (nuke, 2026-10-30: una kill 1,5 s después de j0).
                after = next((k for k in all_kills if k["tick"] >= j0 + lead_ticks + slack_ticks), None)
                for attempt in range(1, SEEK_TRIES + 1):
                    game.step(goto)
                    # El salto avanza la demo a toda velocidad y tarda: mientras tanto, la consola escribe cada kill
                    # que pasa. Llegó cuando apareció la última kill anterior al tramo y el log se quedó quieto. La
                    # línea se busca desde el tramo anterior (la demo sigue un poco después de cada tramo).
                    since = game.step_pos if since is None else since
                    before = [k for k in all_kills if prev_end < k["tick"] < j0]
                    if game.restarted():
                        # Para el juego el salto fue hacia atrás (la demo había seguido más de lo previsto después
                        # del tramo anterior, o es un reintento) y la reinició. Después del reinicio la demo no queda
                        # en pausa: se espera la carga y se pausa y se salta otra vez, como al abrir el juego. Las
                        # kills se vuelven a escribir desde el principio.
                        log(f"Aviso: el salto a {j0} reinició la demo; vuelvo a saltar desde el principio.")
                        game.wait_loaded(game.step_pos)
                        game.step(goto)
                        if game.restarted():
                            raise RuntimeError(f"{job['key']} tramo {i}: la demo se reinició dos veces")
                        since, before = game.step_pos, [k for k in all_kills if k["tick"] < j0]
                    last = kill_line(before[-1]) if before else None
                    game.wait_seek(last, since)
                    # Si ya pasó la primera kill del tramo, la demo se pasó de largo (en el portátil del 2026-10-23,
                    # una vez de dos en el primer salto): se vuelve a saltar, y si no se puede, mejor fallar que
                    # grabar otra cosa.
                    text = game.log_text(since)
                    if not (after and kill_line(after) in text[text.rfind(last) + len(last) if last and last in text else 0:]):
                        break
                    if attempt == SEEK_TRIES:
                        raise RuntimeError(f"{job['key']} tramo {i}: la demo pasó de largo el tick {j0} ({SEEK_TRIES} veces)")
                    log(f"Aviso: la demo pasó de largo el tick {j0}; vuelvo a saltar ({attempt + 1} de {SEEK_TRIES}).")
                    since = None  # el reintento busca la línea desde su propio paso
                prev_end = t1
                game.step(spec + ["hideconsole", "gameui_hide", f"startmovie {rel_frames}/{name}", "demo_resume"])
                since = game.step_pos
                t0w = time.time()
                retried = False
                while count_frames(prefix) < lead + frames + 2:
                    if time.time() - t0w > 300:
                        raise TimeoutError(f"{job['key']} tramo {i}: {count_frames(prefix)} de {lead + frames} cuadros en 300 s")
                    # En el portátil, una vez, startmovie no grabó ningún cuadro y en la corrida siguiente el mismo tramo
                    # salió bien: si a los 20 s no hay ninguno, se manda otra vez.
                    if not retried and count_frames(prefix) == 0 and time.time() - t0w > 20:
                        retried = True
                        log(f"Aviso: {job['key']} tramo {i}: startmovie no grabó nada en 20 s; lo mando otra vez.")
                        game.step(spec + ["hideconsole", "gameui_hide", f"startmovie {rel_frames}/{name}", "demo_resume"])
                    time.sleep(0.2)
                game.stop_movie(prefix)
                out[job["key"]][i] = prefix
                log(f"{job['key']} tramo {i}: {frames} cuadros en {time.time() - t0w:.1f} s")
        finally:
            game.quit()
            game.restore()
    return out


def frames_mb(prefixes):
    return sum(os.path.getsize(f) for p in prefixes for f in glob.glob(p + "*")) / 1e6


def hold_frames(cfg, seg, last_tick):
    """Cuadros congelados al final de un tramo que llega al último tick de la demo (0 si no llega)."""
    return round(END_HOLD_SECONDS * cfg["fps"]) if last_tick and seg[1] >= last_tick else 0


def encode(cfg, prefixes, segs, tick_interval, out, last_tick=None, voice=None):
    """Los tramos de una jugada a un .mp4 (uno por tramo, unidos con concat sin recodificar). Borra los cuadros.
    last_tick: el último tick de la demo; el tramo que llega a él termina con el último cuadro congelado.
    voice: los paquetes de voz de la demo (leer_demo.Demo.voice). Con el v34 se decodifican y se mezclan en cada
    tramo (voces.py); con ClientMod no hace falta, porque los reproduce el juego."""
    parts, voice_files = [], []
    base = os.path.splitext(out)[0]
    use_voice = cfg.get("client") == "v34" and voice
    if use_voice and not voces.is_opus(voice):
        log("Aviso: la voz de la demo no son cuadros Opus de ClientMod: el clip va sin voces.")
        use_voice = False
    try:
        for i, (prefix, seg) in enumerate(zip(prefixes, segs)):
            part = f"{base}.tramo{i}.mp4"
            frames, hold = segment_frames(seg, tick_interval, cfg), hold_frames(cfg, seg, last_tick)
            voices_file = None
            if use_voice:
                voices_file = f"{base}.voces{i}.f32"
                voice_files.append(voices_file)
                try:
                    if not voces.track(cfg["ffmpeg"], voice, tick_interval, seg[0], (frames + hold) / cfg["fps"],
                                       voices_file, delay=cfg.get("voice_delay", voces.DELAY)):
                        voices_file = None  # nadie habla en el tramo
                except Exception as e:  # noqa: BLE001 — sin voces, pero la jugada se graba igual
                    log(f"Aviso: {os.path.basename(prefix)} sin voces: {e}")
                    voices_file = None
            ffmpeg_segment(cfg, prefix, frames, part, skip=lead_frames(cfg), hold=hold, voices=voices_file)
            parts.append(part)
        if len(parts) == 1:
            subprocess.run([cfg["ffmpeg"], "-y", "-loglevel", "error", "-i", parts[0], "-c", "copy",
                            "-movflags", "+faststart", out], check=True)
        else:
            lst = base + ".tramos.txt"
            open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
            subprocess.run([cfg["ffmpeg"], "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                            "-c", "copy", "-movflags", "+faststart", out], check=True)
            os.remove(lst)
    finally:
        for p in parts + voice_files:
            if os.path.exists(p):
                os.remove(p)
        for prefix in prefixes:
            for f in glob.glob(prefix + "*"):
                os.remove(f)


def light_version(cfg, src, dst, seconds, max_bytes=9_500_000):
    """Versión liviana para Discord: 720p, CRF 28 y AAC de 96 kbps. Si igual pasa de max_bytes (una jugada larga), se
    vuelve a codificar a la tasa de bits que entra. Devuelve el tamaño final."""
    base = [cfg["ffmpeg"], "-y", "-loglevel", "error", "-i", src, "-vf", "scale=-2:720", "-c:v", "libx264",
            "-preset", cfg.get("preset", "veryfast"), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
            "-movflags", "+faststart"]
    subprocess.run(base[:-2] + ["-crf", "28"] + base[-2:] + [dst], check=True)
    if os.path.getsize(dst) <= max_bytes:
        return os.path.getsize(dst)
    kbps = int(max_bytes * 8 * 0.92 / max(float(seconds), 1) / 1000) - 96
    if kbps < 200:
        raise RuntimeError(f"la jugada dura {seconds} s: no entra en {max_bytes} bytes con calidad aceptable")
    subprocess.run(base[:-2] + ["-b:v", f"{kbps}k", "-maxrate", f"{kbps}k", "-bufsize", f"{kbps * 2}k"]
                   + base[-2:] + [dst], check=True)
    if os.path.getsize(dst) > max_bytes:
        raise RuntimeError(f"la versión liviana pesa {os.path.getsize(dst)} bytes (máximo {max_bytes})")
    return os.path.getsize(dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("demo")
    ap.add_argument("--player", required=True)
    ap.add_argument("--steamid", help="seguir al jugador por su SteamID (STEAM_X:Y:Z) en vez del nombre escrito")
    ap.add_argument("--round", type=int)
    ap.add_argument("--ticks")
    ap.add_argument("--config", default=os.path.join(AQUI, "config.json"))
    ap.add_argument("--height", type=int)
    ap.add_argument("--name")
    ap.add_argument("--out-log", help=argparse.SUPPRESS)
    a = ap.parse_args()
    global LOG_OUT
    if not is_admin():
        relaunch_as_admin(os.path.join(AQUI, "ultimo_render.log"))
    LOG_OUT = a.out_log
    cfg = load_config(a.config)
    if a.height:
        cfg["height"], cfg["width"] = a.height, round(a.height * 16 / 9)
    t_start = time.time()

    # 1. La jugada.
    d = leer_demo.Demo(a.demo).parse()
    if a.ticks:
        ticks = sorted(int(x) for x in a.ticks.split(","))
    else:
        rs = {r["n"]: r for r in leer_demo.rounds(d)}
        ticks = [k["tick"] for k in rs[a.round]["kills"] if k["attacker"] == a.player and not k["suicide"]]
        if not ticks:
            raise SystemExit(f"{a.player} no tiene kills en la ronda {a.round}")
    segs = segments(ticks, d.tick_interval, cfg, d.header["playback_ticks"])
    log(f"{d.header['map']}, {a.player}: kills en {ticks}, tramos {segs} (tick {d.tick_interval:.5f} s)")

    # 2. Grabar.
    os.makedirs(cfg["out_dir"], exist_ok=True)
    frames_dir = os.path.join(cfg["client_dir"], "cstrike", "cmleague", "cuadros")
    t_game = time.time()
    prefixes = record_session(cfg, a.demo, d, [{"key": "clip", "player": a.player, "steamid": a.steamid, "segs": segs}], frames_dir)["clip"]
    times = {"juego_s": round(time.time() - t_game, 1)}

    # 3. FFmpeg.
    t_ff = time.time()
    demo_name = os.path.splitext(os.path.basename(a.demo))[0]
    name = a.name or f"{demo_name}_{a.player.split()[0]}_{ticks[0]}_{cfg['height']}p"
    mb = frames_mb(prefixes)
    out = os.path.join(cfg["out_dir"], name + ".mp4")
    encode(cfg, prefixes, segs, d.tick_interval, out, d.header["playback_ticks"])
    times["ffmpeg_s"] = round(time.time() - t_ff, 1)

    info = {
        "demo": os.path.basename(a.demo), "map": d.header["map"], "player": a.player, "kill_ticks": ticks,
        "tramos": segs, "tick_interval": d.tick_interval, "resolucion": f"{cfg['width']}x{cfg['height']}",
        "fps": cfg["fps"], "segundos_video": round(sum((t1 - t0) * d.tick_interval for t0, t1 in segs), 2),
        "mb_mp4": round(os.path.getsize(out) / 1e6, 2), "mb_cuadros": round(mb, 1),
        "tiempos": {**times, "total_s": round(time.time() - t_start, 1)},
    }
    json.dump(info, open(out[:-4] + ".json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    log(f"Listo: {out}")
    print(json.dumps(info, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback
        log("ERROR\n" + traceback.format_exc())
        sys.exit(1)
