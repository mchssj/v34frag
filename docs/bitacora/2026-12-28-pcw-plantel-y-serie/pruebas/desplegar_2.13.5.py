"""Sube el reporter 2.13.5 (todo el equipo en una PCW, 5 por lado) a #1, #2, #3 (API del panel) y #4 (SFTP), con la 2.13.3
en plugins/disabled/. Es desplegar_2.13.3.py (bitácora 2026-12-03-capitan-del-veto-elige-lado) más el #4. No recarga nada:
entra en el próximo cambio de mapa. Solo sube a un servidor libre, según la base y su último log. En disabled/ quedan las 3
versiones anteriores más nuevas (Daniel, 2026-10-20).

Uso: desplegar_2.13.5.py <.env> [--hacer]    (sin --hacer solo revisa)"""
import sys, json, re, time, hashlib, os, subprocess, socket, tempfile, urllib.request, urllib.parse, urllib.error
ENV = sys.argv[1]; HACER = '--hacer' in sys.argv
E = {}
for l in open(ENV, encoding='utf-8', errors='replace'):
    if '=' in l and not l.lstrip().startswith('#'):
        k, v = l.split('=', 1); E[k.strip()] = v.strip().strip('"\'')
RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../../..')
H = {'Authorization': 'Bearer ' + E['SFTP_CSS_API_KEY'], 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0'}
md = lambda b: hashlib.md5(b).hexdigest()
SSH = r'C:\Windows\System32\OpenSSH\ssh.exe'
PSQL = r'C:\Program Files\PostgreSQL\18\bin\psql.exe'
def log(*a): print(time.strftime('%Y-%m-%d %H:%M:%S'), *a, flush=True)
def abrir(r):
    for i in range(6):
        try: return urllib.request.urlopen(r, timeout=60)
        except urllib.error.HTTPError: raise
        except OSError:
            if i == 5: raise
            time.sleep(8)
def api(p): return abrir(urllib.request.Request('https://panel-mvzg.com/api/client/servers/' + p, headers=H)).read()
def baja(s, f):
    u = json.loads(api(f'{s}/files/download?file=' + urllib.parse.quote(f)))['attributes']['url']
    return abrir(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})).read()
def sube(s, f, b):
    abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{s}/files/write?file=' + urllib.parse.quote(f), data=b, method='POST', headers={**H, 'Content-Type': 'text/plain'}))
    assert baja(s, f) == b, (s, f, 'no quedó igual')
SM = 'addons/sourcemod/'
P = SM + 'plugins/'
VIEJO = '55a8b20d4e2cd97e84cb9f0be88a50de'   # 2.13.3
NUEVO = open(f'{RAIZ}/server/addons/sourcemod/plugins/csstv_reporter.smx', 'rb').read()
assert md(NUEVO) == '777a879b5aecac776c10433de63b830c', 'el .smx del repo no es la 2.13.5'


class Panel:
    """Archivos por la API del panel de MVZG; las rutas son desde cstrike/."""
    def __init__(self, s): self.s = s
    def lista(self, d): return [f['attributes']['name'] for f in json.loads(api(f'{self.s}/files/list?directory=' + urllib.parse.quote('/cstrike/' + d)))['data']]
    def baja(self, f): return baja(self.s, '/cstrike/' + f)
    def sube(self, f, b): sube(self.s, '/cstrike/' + f, b)
    def borra(self, d, fs):
        abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{self.s}/files/delete', method='POST',
              headers={**H, 'Content-Type': 'application/json'}, data=json.dumps({'root': '/cstrike/' + d, 'files': fs}).encode()))

class Sftp:
    """El #4 (Garrys Host): sftp de OpenSSH con SSH_ASKPASS y la huella del host comprobada."""
    HUELLA = 'SHA256:CfxZjsvE'
    def __init__(self):
        m = re.search(r'([A-Za-z0-9.-]+):(\d+)\s*$', E['GARRYS_HOST_SFTP_INFO'].rstrip('/'))
        self.host, self.port = (m.group(1), m.group(2)) if m else (E['GARRYS_HOST_SERVER'].split(':')[0], '8822')
        self.t = tempfile.mkdtemp(); self.n = 0
        k = subprocess.run(['ssh-keyscan', '-p', self.port, self.host], capture_output=True, text=True).stdout
        self.kh = self.t + '/kh'; open(self.kh, 'w').write(k)
        h = subprocess.run(['ssh-keygen', '-lf', self.kh], capture_output=True, text=True).stdout
        buenas = [l for l, x in zip([l for l in k.splitlines() if l and l[0] != '#'], h.splitlines()) if self.HUELLA in x]
        assert buenas, 'la huella del #4 no es la conocida'
        open(self.kh, 'w').write('\n'.join(buenas) + '\n')
        self.ask = self.t + '/ask.bat'; open(self.ask, 'w').write('@echo off\r\npowershell -NoProfile -Command "[Console]::Out.Write($env:CLAVE_SFTP)"\r\n')
    def _(self, cmd):
        env = {**os.environ, 'SSH_ASKPASS': self.ask, 'SSH_ASKPASS_REQUIRE': 'force', 'DISPLAY': 'x', 'CLAVE_SFTP': E['GARRYS_HOST_PASSWORD']}
        r = subprocess.run([r'C:\Windows\System32\OpenSSH\sftp.exe', '-q', '-P', self.port, '-o', 'UserKnownHostsFile=' + self.kh,
             '-o', 'StrictHostKeyChecking=yes', '-o', 'PubkeyAuthentication=no', f"{E['GARRYS_HOST_USER']}@{self.host}"],
             input=f'cd 45.235.98.247_27090\n{cmd}\nbye\n', capture_output=True, text=True, encoding='utf-8', errors='replace', env=env, timeout=120)
        malo = [l for l in r.stderr.splitlines() if re.search("denied|No such|Couldn't|Can't|not found|failure|Connection", l)]
        assert r.returncode == 0 and not malo, ('sftp #4', r.returncode, malo or r.stderr[-200:])
        return r.stdout
    def _tmp(self): self.n += 1; return f'{self.t}/{self.n}'.replace('\\', '/')
    def lista(self, d): return [l.strip().rsplit('/', 1)[-1] for l in self._(f'ls -1 {d}').splitlines() if not l.startswith('sftp>') and l.strip()]
    def baja(self, f):
        x = self._tmp(); self._(f'get "{f}" "{x}"'); return open(x, 'rb').read()
    def sube(self, f, b):
        x = self._tmp(); open(x, 'wb').write(b); self._(f'put "{x}" "{f}"')
        assert self.baja(f) == b, ('#4', f, 'no quedó igual')
    def borra(self, d, fs): self._('\n'.join(f'rm "{d}/{x}"' for x in fs))

SRV = [('#1', Panel('157703b5')), ('#2', Panel('cd1be322')), ('#3', Panel('16c850ff')), ('#4', Sftp())]

def ocupados_en_la_base():
    """Nombres de game_servers con una sala o reserva en curso, por un túnel SSH propio (puerto libre al azar)."""
    with socket.socket() as so: so.bind(('127.0.0.1', 0)); port = so.getsockname()[1]
    t = subprocess.Popen([SSH, '-o', 'BatchMode=yes', '-o', 'ExitOnForwardFailure=yes', '-N', '-L', f'{port}:127.0.0.1:5432',
                          f"ubuntu@{E['VPS_HOST']}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        q = ("select g.name from mm_lobbies l join game_servers g on g.id = l.server_id where l.status in ('assigned','connecting','live') "
             "union select g.name from match_bookings b join game_servers g on g.id = b.server_id where b.status in ('assigned','live','between','lost')")
        env = {**os.environ, 'PGPASSWORD': E['PG_PASSWORD'], 'PGSSLMODE': E.get('PG_SSLMODE') or 'disable'}
        for i in range(10):
            time.sleep(2)
            r = subprocess.run([PSQL, '-h', '127.0.0.1', '-p', str(port), '-U', E['PG_USER'], '-d', E.get('PG_DATABASE') or 'postgres',
                                '-At', '-c', q], env=env, capture_output=True, text=True)
            if r.returncode == 0: return set(x.strip() for x in r.stdout.splitlines() if x.strip())
        raise RuntimeError('sin base: ' + r.stderr.strip()[:200])
    finally:
        t.terminate()

def ocupado_en_el_log(s):
    """El último evento de partida del reporter en los dos logs de SourceMod más nuevos. None si está libre."""
    d = SM + 'logs'
    lineas = []
    for f in sorted(f for f in s.lista(d) if re.fullmatch(r'L\d{8}\.log', f))[-2:]:
        lineas += [l for l in s.baja(d + '/' + f).decode('utf-8', 'replace').splitlines() if 'csstv_reporter' in l]
    for l in reversed(lineas):
        if re.search(r'Resultado guardado en la cola|Resultado \S+ enviado|cancelada', l): return None
        if re.search(r'ronda de cuchillo|en vivo en|Grabando demo', l): return l.split('csstv_reporter.smx] ', 1)[-1][:120]
    return None

def subir(n, s):
    s.sube(P + 'disabled/csstv_reporter_2.13.3.smx', s.baja(P + 'csstv_reporter.smx'))
    s.sube(P + 'csstv_reporter.smx', NUEVO)
    vs = sorted((f for f in s.lista(P + 'disabled') if re.fullmatch(r'csstv_reporter_\d+\.\d+\.\d+\.smx', f)),
                key=lambda f: tuple(map(int, re.findall(r'\d+', f))), reverse=True)
    if vs[3:]: s.borra(P + 'disabled', vs[3:])
    log(n, 'SUBIDA la 2.13.5 y comparada:', md(s.baja(P + 'csstv_reporter.smx')), '; en disabled/ quedan', vs[:3], 'y se borraron', vs[3:])

for n, s in SRV:
    try:
        h = md(s.baja(P + 'csstv_reporter.smx'))
        if h == md(NUEVO): log(n, 'ya tiene la 2.13.5'); continue
        assert h == VIEJO, ('no es la 2.13.3 ni la 2.13.5', h)
        # La base se mira justo antes de cada servidor: puede entrar una sala mientras se sube a otro.
        motivo = ('sala o reserva en curso en la base' if f'CM League {n}' in ocupados_en_la_base() else None) or ocupado_en_el_log(s)
        if motivo: log(n, 'ocupado:', motivo)
        elif HACER: subir(n, s)
        else: log(n, 'libre: listo para subir;', [f for f in s.lista(P + 'disabled') if f.startswith('csstv_reporter')])
    except Exception as e:
        log(n, 'ERROR:', repr(e)[:300])
