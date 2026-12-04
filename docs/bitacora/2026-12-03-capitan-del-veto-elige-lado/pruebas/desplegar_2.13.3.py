"""Sube el reporter 2.13.3 (el capitán del veto elige el lado) a #1, #2 y #3 por la API del panel, con la 2.13.2 en
plugins/disabled/. No recarga nada: entra en el próximo cambio de mapa. En disabled/ deja solo las 3 versiones anteriores
más nuevas (Daniel, 2026-10-20). Solo sube a un servidor libre (Daniel, 2026-12-03):

  - en la base, sin sala del matchmaking (assigned, connecting, live) ni reserva en curso (túnel SSH propio a cada consulta), y
  - en el último log de SourceMod, el último evento de partida no es "ronda de cuchillo", "en vivo" ni "Grabando demo"
    (o después vino "Resultado guardado en la cola", "Resultado … enviado" o "cancelada").

Uso: desplegar_2.13.3.py <.env> [--hacer] [--vigilar[=segundos]] [--horas=12]
  sin --hacer solo revisa; --hacer sube a los libres; --vigilar repite hasta que estén todos (o se cumplan las horas)."""
import sys, json, re, time, hashlib, os, subprocess, socket, urllib.request, urllib.parse, urllib.error
ENV = sys.argv[1]; HACER = '--hacer' in sys.argv
VIGILAR = next((int(a.split('=', 1)[1]) if '=' in a else 60 for a in sys.argv if a.startswith('--vigilar')), 0)
HORAS = next((float(a.split('=', 1)[1]) for a in sys.argv if a.startswith('--horas=')), 12)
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
P = '/cstrike/addons/sourcemod/plugins/'
VIEJO = '406756c01bb6159589a7c758605b907c'   # 2.13.2
NUEVO = open(f'{RAIZ}/server/addons/sourcemod/plugins/csstv_reporter.smx', 'rb').read()
assert md(NUEVO) == '55a8b20d4e2cd97e84cb9f0be88a50de', 'el .smx del repo no es la 2.13.3'
SRV = [('#1', '157703b5'), ('#2', 'cd1be322'), ('#3', '16c850ff')]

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
    d = '/cstrike/addons/sourcemod/logs'
    fs = sorted((f['attributes'] for f in json.loads(api(f'{s}/files/list?directory=' + urllib.parse.quote(d)))['data']
                 if re.fullmatch(r'L\d{8}\.log', f['attributes']['name'])), key=lambda a: a['name'])
    lineas = []
    for f in fs[-2:]:
        lineas += [l for l in api(f'{s}/files/contents?file=' + urllib.parse.quote(d + '/' + f['name'])).decode('utf-8', 'replace').splitlines()
                   if 'csstv_reporter' in l]
    for l in reversed(lineas):
        if re.search(r'Resultado guardado en la cola|Resultado \S+ enviado|cancelada', l): return None
        if re.search(r'ronda de cuchillo|en vivo en|Grabando demo', l): return l.split('csstv_reporter.smx] ', 1)[-1][:120]
    return None

def subir(n, s):
    sube(s, P + 'disabled/csstv_reporter_2.13.2.smx', baja(s, P + 'csstv_reporter.smx'))
    sube(s, P + 'csstv_reporter.smx', NUEVO)
    fs = [f['attributes']['name'] for f in json.loads(api(f'{s}/files/list?directory=' + urllib.parse.quote(P + 'disabled')))['data']]
    vs = sorted((f for f in fs if re.fullmatch(r'csstv_reporter_\d+\.\d+\.\d+\.smx', f)), key=lambda f: tuple(map(int, re.findall(r'\d+', f))), reverse=True)
    if vs[3:]:
        abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{s}/files/delete', method='POST', headers={**H, 'Content-Type': 'application/json'},
              data=json.dumps({'root': P + 'disabled', 'files': vs[3:]}).encode()))
    log(n, 'SUBIDA la 2.13.3 y comparada:', md(baja(s, P + 'csstv_reporter.smx')), '; en disabled/ quedan', vs[:3], 'y se borraron', vs[3:])

fin = time.time() + HORAS * 3600
while True:
    faltan = []
    for n, s in SRV:
        h = md(baja(s, P + 'csstv_reporter.smx'))
        if h == md(NUEVO): continue
        assert h == VIEJO, (n, 'no es la 2.13.2 ni la 2.13.3', h)
        faltan.append((n, s))
    if not faltan:
        log('Los tres tienen la 2.13.3.'); break
    try:
        base = ocupados_en_la_base()
        for n, s in faltan:
            motivo = ('sala o reserva en curso en la base' if f'CM League {n}' in base else None) or ocupado_en_el_log(s)
            if motivo: log(n, 'ocupado:', motivo)
            elif HACER: subir(n, s)
            else: log(n, 'libre: listo para subir')
    except Exception as e:
        log('error (se reintenta):', repr(e)[:300])
    if not VIGILAR or time.time() > fin:
        if VIGILAR: log('Se cumplieron las horas de vigía sin subir a todos.')
        break
    time.sleep(VIGILAR)
