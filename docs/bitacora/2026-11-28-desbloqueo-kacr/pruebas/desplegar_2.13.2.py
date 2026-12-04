"""Sube el reporter 2.13.2 (60 s sin bloqueo de KACR después de levantarlo) a #1, #2 y #3 por la API del panel, con la 2.13.1 en plugins/disabled/. No recarga
nada: entra en el próximo cambio de mapa. En disabled/ deja solo las 3 versiones anteriores más nuevas (Daniel, 2026-10-20).
Uso: desplegar.py <.env> [--hacer] [--solo=#2,#3]      (sin --hacer solo revisa; --solo, para saltear un servidor ocupado)"""
import sys, json, re, time, hashlib, os, urllib.request, urllib.parse, urllib.error
ENV = sys.argv[1]; HACER = '--hacer' in sys.argv
K = next(l.split('=', 1)[1].strip().strip('"\'') for l in open(ENV, encoding='utf-8', errors='replace') if l.startswith('SFTP_CSS_API_KEY='))
RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../../..')
H = {'Authorization': 'Bearer ' + K, 'Accept': 'application/json', 'User-Agent': 'Mozilla/5.0'}
md = lambda b: hashlib.md5(b).hexdigest()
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
VIEJO = '6437613401a2999db9d40d23b29526f9'   # 2.13.1
NUEVO = open(f'{RAIZ}/server/addons/sourcemod/plugins/csstv_reporter.smx', 'rb').read()
SRV = [('#1', '157703b5'), ('#2', 'cd1be322'), ('#3', '16c850ff')]
SOLO = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--solo=')), None)
if SOLO: SRV = [x for x in SRV if x[0] in SOLO]; assert len(SRV) == len(SOLO), ('servidor desconocido', SOLO)
def limpia(s):            # las versiones anteriores de más (solo csstv_reporter_X.Y.Z.smx; los .bak y los _lic no se tocan)
    fs = [f['attributes']['name'] for f in json.loads(api(f'{s}/files/list?directory=' + urllib.parse.quote(P + 'disabled')))['data']]
    vs = sorted((f for f in fs if re.fullmatch(r'csstv_reporter_\d+\.\d+\.\d+\.smx', f)), key=lambda f: tuple(map(int, re.findall(r'\d+', f))), reverse=True)
    if vs[3:]:
        abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{s}/files/delete', method='POST', headers={**H, 'Content-Type': 'application/json'},
              data=json.dumps({'root': P + 'disabled', 'files': vs[3:]}).encode()))
    return vs[:3], vs[3:]
for n, s in SRV:          # primero se revisan todos: o van todos, o ninguno
    assert md(baja(s, P + 'csstv_reporter.smx')) == VIEJO, (n, 'no es la 2.13.1')
    print(n, 'listo para subir')
if HACER:
    for n, s in SRV:
        sube(s, P + 'disabled/csstv_reporter_2.13.1.smx', baja(s, P + 'csstv_reporter.smx'))
        sube(s, P + 'csstv_reporter.smx', NUEVO)
        quedan, borradas = limpia(s)
        print(n, 'subido y comparado; en disabled/ quedan', quedan, 'y se borraron', borradas)
    for n, s in SRV: print(n, md(baja(s, P + 'csstv_reporter.smx')), md(baja(s, P + 'disabled/csstv_reporter_2.13.1.smx')), json.loads(api(s + '/resources'))['attributes']['current_state'])
