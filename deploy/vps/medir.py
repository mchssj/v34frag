# Lo que corre en el VPS para medir.sh. Solo lee, y nunca imprime IPs, tokens, ids, nombres ni parámetros de un pedido.
# Prueba: python deploy/vps/medir.py --prueba
import glob, gzip, json, os, re, subprocess, sys, time
from collections import Counter, defaultdict

RUTAS = globals().get("RUTAS", [])
JUEGO = {"190.104.34.3": "MVZG", "45.235.98.246": "Garrys", "45.235.98.247": "Garrys"}  # las de solo-cloudflare.sh
LOGS = "/var/log/caddy"


def compilar(rutas):
    fijas = {r for r in rutas if "{" not in r}
    con_id = [(re.compile("/".join("[^/]+" if "{" in p else re.escape(p) for p in r.split("/")) + "$"), r)
              for r in rutas if "{" in r]
    return fijas, con_id


def ruta_api(uri, tabla):
    camino = uri.split("?")[0].rstrip("/")
    if camino in tabla[0]:
        return camino
    return next((r for patron, r in tabla[1] if patron.match(camino)), "(otra)")


def ruta_db(uri):
    m = re.match(r"/(rest/v1/(?:rpc/)?[a-z_0-9]{1,63}|auth/v1/[a-z]{1,20}|storage/v1/[a-z]{1,20})(?=[/?]|$)", uri)
    return "/" + m[1] if m else "(otra)"


def pct(valores, p):
    return sorted(valores)[min(len(valores) - 1, int(len(valores) * p))] if valores else 0


def finales(avisos, minimo=6, hueco=60):
    """Al terminar, el Bridge del anticheat avisa una vez por jugador (`ac_bridge_end`); un aviso suelto es alguien que salió."""
    grupos = []
    for ts, ip in sorted(avisos, key=lambda x: (x[1], x[0])):
        if grupos and grupos[-1][1] == ip and ts - grupos[-1][0][-1] < hueco:
            grupos[-1][0].append(ts)
        else:
            grupos.append(([ts], ip))
    return sorted(g[0] for g, _ in grupos if len(g) >= minimo)


def titulo(t):
    print(f"\n## {t}\n", flush=True)


def correr(*cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    if r.returncode:
        print(f"[no se pudo: {cmd[0]}: {r.stderr.strip()[:200]}]")
    return r.stdout + r.stderr if cmd[:2] == ("docker", "logs") else r.stdout


def sql(consulta):
    print(correr("docker", "exec", "supabase-db", "psql", "-h", "127.0.0.1", "-U", "rendimiento", "-d", "postgres",
                 "-X", "-P", "footer=off", "-A", "-F", " | ", "-c", consulta))


def leer(nombre, desde):
    """Los pedidos de un log de Caddy desde esa hora: (ts, ip, uri, duración, estado)."""
    archivos = [f for f in glob.glob(f"{LOGS}/{nombre}*.log*") if os.path.getmtime(f) >= desde]
    primero = None
    for f in sorted(archivos, key=os.path.getmtime):
        with (gzip.open if f.endswith(".gz") else open)(f, "rt", errors="replace") as h:
            for linea in h:
                try:
                    d = json.loads(linea)
                    q = d["request"]
                    fila = d["ts"], q["client_ip"], q["uri"], d["duration"], d["status"]
                except (ValueError, KeyError):
                    continue
                primero = primero or fila[0]
                if fila[0] >= desde and fila[4] != 101:  # 101: el socket del matchmaking, que dura horas
                    yield fila
    if primero is None or primero > desde + 300:
        cuando = time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime(primero)) if primero else "nunca"
        print(f"[ojo: el log `{nombre}` empieza {cuando}: no cubre todo lo pedido]")


def tabla_rutas(por_ruta, cuantas=25):
    print("ruta | pedidos | segundos en total | mitad | 10 % más lento | máximo | 4xx | 5xx")
    orden = sorted(por_ruta.items(), key=lambda x: -sum(d for d, _ in x[1]))
    for ruta, v in orden[:cuantas]:
        ds = [d for d, _ in v]
        c = Counter(e // 100 for _, e in v)
        print(f"{ruta} | {len(v)} | {sum(ds):.0f} | {pct(ds, .5):.3f} | {pct(ds, .9):.3f} | {max(ds):.2f} | {c[4]} | {c[5]}")


def main(horas):
    desde = time.time() - horas * 3600
    print(f"# Medición de producción: últimas {horas} h, hasta {time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime())}")

    titulo("Máquina")
    print(correr("uptime"), correr("free", "-m"))
    print(correr("docker", "stats", "--no-stream", "--format", "{{.Name}} | CPU {{.CPUPerc}} | {{.MemUsage}}"))
    print("CPU por hora (media y peor tramo de 10 min, % ocupado; steal: lo que quita el proveedor)")
    horas_cpu = defaultdict(list)
    for dia in sorted({time.strftime("%d", time.gmtime(t)) for t in (desde, time.time())}, key=lambda d: d != time.strftime("%d", time.gmtime(desde))):
        archivo = f"/var/log/sysstat/sa{dia}"
        if os.path.exists(archivo):
            for l in correr("sadf", "-d", archivo, "--", "-u").splitlines():
                c = l.split(";")
                if l.startswith("#") or len(c) < 10:
                    continue
                if c[2] >= time.strftime("%Y-%m-%d %H:%M", time.gmtime(desde)):
                    horas_cpu[c[2][:13]].append((100 - float(c[9].replace(",", ".")), float(c[8].replace(",", "."))))
    for h, v in sorted(horas_cpu.items()):
        print(f"{h}h | {sum(x for x, _ in v) / len(v):.0f} | {max(x for x, _ in v):.0f} | steal {max(s for _, s in v):.1f}")
    if not horas_cpu:
        print("[sin historial de sar]")

    titulo("Base: consultas (desde el último reinicio de las estadísticas)")
    sql("select stats_reset, now() as ahora from pg_stat_statements_info")
    # Solo consultas: un ALTER ROLE guardaría la contraseña en el texto.
    campos = """r.rolname as rol, calls as veces, round(total_exec_time/1000) as segundos,
      round((100*total_exec_time/sum(total_exec_time) over ())::numeric,1) as pct, round(mean_exec_time::numeric,1) as media_ms,
      round(max_exec_time) as max_ms, rows as filas, shared_blks_read as bloques_disco, temp_blks_written as temporales,
      substring(query from '"public"\\."([a-z_0-9]+)"\\(') as funcion,
      left(regexp_replace(regexp_replace(query, '''[^'']*''', '''?''', 'g'), '\\s+', ' ', 'g'), 420) as consulta"""
    base = f"select {campos} from pg_stat_statements s join pg_roles r on r.oid = s.userid where query ~* '^\\s*(select|with|insert|update|delete|merge)\\y'"
    print("Por tiempo total:")
    sql(f"{base} order by total_exec_time desc limit 25")
    print("Por media (20 veces o más):")
    sql(f"{base} and calls >= 20 order by mean_exec_time desc limit 12")
    print("Tablas leídas enteras:")
    sql("""select schemaname||'.'||relname as tabla, seq_scan as veces, seq_tup_read as filas_leidas, n_live_tup as filas,
      idx_scan as por_indice, n_dead_tup as muertas from pg_stat_user_tables where n_live_tup > 500
      order by seq_tup_read desc limit 12""")
    print("Conexiones ahora:")
    sql("select usename as rol, state as estado, count(*) from pg_stat_activity where usename is not null group by 1, 2 order by 3 desc")

    titulo("PostgREST sin conexión libre (PGRST003) y tareas programadas")
    registro = correr("docker", "logs", "--since", f"{horas}h", "supabase-rest")
    print("PGRST003:", registro.count("PGRST003"))
    diario = correr("journalctl", "--since", f"-{horas}h", "-o", "short-unix", "-u", "cmleague-*")
    empezo, duro = {}, defaultdict(list)
    for ts, que, unidad in re.findall(r"^([\d.]+) .*? (Starting|Finished) (cmleague-[a-z]+)\.service", diario, re.M):
        if que == "Starting":
            empezo[unidad] = float(ts)
        elif unidad in empezo:
            duro[unidad].append(float(ts) - empezo.pop(unidad))
    print("tarea | corridas | segundos en total | mitad | máximo")
    for u, v in sorted(duro.items(), key=lambda x: -sum(x[1])):
        print(f"{u} | {len(v)} | {sum(v):.0f} | {pct(v, .5):.2f} | {max(v):.2f}")
    print("\nservicio | % de un núcleo, media desde que arrancó")
    ahora = float(open("/proc/uptime").read().split()[0])
    for u in ("cmleague-api", "cmleague-mm", "cmleague-hud", "caddy"):
        d = dict(l.split("=", 1) for l in correr("systemctl", "show", u, "-p", "CPUUsageNSec", "-p", "ActiveEnterTimestampMonotonic").split())
        if d.get("CPUUsageNSec", "").isdigit():
            print(f"{u} | {int(d['CPUUsageNSec']) / 1e7 / max(1, ahora - int(d['ActiveEnterTimestampMonotonic']) / 1e6):.1f}")

    titulo("API por ruta")
    tabla, api, por_ruta, por_tramo = compilar(RUTAS), [], defaultdict(list), defaultdict(list)
    for ts, _, uri, dur, estado in leer("api", desde):
        api.append((ts, dur, estado))
        por_ruta[ruta_api(uri, tabla)].append((dur, estado))
        por_tramo[int(ts // 600)].append((dur, estado))
    tabla_rutas(por_ruta)
    print("\nLos 8 tramos de 10 minutos con el 10 % más lento peor:")
    for t, v in sorted(por_tramo.items(), key=lambda x: -pct([d for d, _ in x[1]], .9))[:8]:
        ds = [d for d, _ in v]
        print(f"{time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime(t * 600))} | {len(v)} pedidos | 10 % más lento {pct(ds, .9):.2f} s | 5xx {sum(e >= 500 for _, e in v)}")

    titulo("Base por HTTP, desde la API y la web")
    juego, resto, avisos = defaultdict(list), defaultdict(list), []
    for ts, ip, uri, dur, estado in leer("db", desde):
        ruta = ruta_db(uri)
        if ip in JUEGO:
            juego[f"{JUEGO[ip]} {ruta}"].append((dur, estado))
            if ruta.endswith("/ac_bridge_end"):
                avisos.append((ts, ip))
        else:
            resto[ruta].append((dur, estado))
    tabla_rutas(resto)
    titulo("Base por HTTP, desde los servidores de juego")
    tabla_rutas(juego)

    titulo("Finales de partida")
    fin = finales(avisos)
    print(f"Finales: {len(fin)} (solo las partidas con el Bridge del anticheat)")
    antes = [(d, e) for ts, d, e in api if any(f - 300 <= ts < f - 60 for f in fin)]
    minuto = [(d, e) for ts, d, e in api if any(f <= ts < f + 60 for f in fin)]
    for nombre, v in (("5 a 1 min antes", antes), ("primer minuto", minuto)):
        ds = [d for d, _ in v]
        print(f"{nombre} | {len(v)} pedidos | mitad {pct(ds, .5):.2f} s | 10 % más lento {pct(ds, .9):.2f} s | 5xx {sum(e >= 500 for _, e in v)}")
    print("Horas:", ", ".join(time.strftime("%d %H:%M", time.gmtime(f)) for f in fin) or "ninguno")


def prueba():
    t = compilar(["/api/v1/mm/state/live", "/api/v1/players/{id}", "/api/v1/players/{id}/elo"])
    assert ruta_api("/api/v1/players/kyan?x=1", t) == "/api/v1/players/{id}"
    assert ruta_api("/api/v1/players/kyan/elo", t) == "/api/v1/players/{id}/elo"
    assert ruta_api("/api/v1/players/kyan/secreto", t) == "(otra)"
    assert ruta_api("/api/v1/mm/state/live/", t) == "/api/v1/mm/state/live"
    assert ruta_db("/rest/v1/players?steam_id=eq.1") == "/rest/v1/players"
    assert ruta_db("/rest/v1/rpc/csstv_mm_poll") == "/rest/v1/rpc/csstv_mm_poll"
    assert ruta_db("/storage/v1/object/ac-evidence/abc/1.jpg") == "/storage/v1/object"
    assert ruta_db("/.env") == "(otra)"
    assert pct([], .9) == 0 and pct([3, 1, 2], .5) == 2
    # Una tanda es un final; un aviso suelto, no; y otra máquina a la vez es otra partida.
    tanda = [(100 + i, "a") for i in range(8)]
    assert finales(tanda + [(900, "a")]) == [100]
    assert finales(tanda + [(101 + i, "b") for i in range(8)]) == [100, 101]
    print("bien")


if __name__ == "__main__":
    prueba() if sys.argv[1:] == ["--prueba"] else main(int(sys.argv[1]))
