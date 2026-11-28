"""Bridge 1.4.1 + cml_aimstats 1.0.1 + cfg a #1, #2 y #3 por la API del panel. Uso: bridge_deploy.py <.env> <repo> [--hacer]
Sin --hacer solo revisa. No recarga nada: los plugins entran en el próximo cambio de mapa."""
import sys, json, time, hashlib, re, urllib.request, urllib.parse, urllib.error
ENV, REPO = sys.argv[1], sys.argv[2]; HACER = '--hacer' in sys.argv
K = next(l.split('=', 1)[1].strip().strip('"\'') for l in open(ENV, encoding='utf-8', errors='replace') if l.startswith('SFTP_CSS_API_KEY='))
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
def lista(s, d): return [x['attributes'] for x in json.loads(api(f'{s}/files/list?directory=' + urllib.parse.quote(d)))['data']]
def baja(s, f):
    u = json.loads(api(f'{s}/files/download?file=' + urllib.parse.quote(f)))['attributes']['url']
    return abrir(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})).read()
def existe(s, f):
    d, n = f.rsplit('/', 1)
    return any(x['name'] == n for x in lista(s, d))
def sube(s, f, b):
    abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{s}/files/write?file=' + urllib.parse.quote(f), data=b, method='POST', headers={**H, 'Content-Type': 'text/plain'}))
    assert baja(s, f) == b, (s, f, 'no quedó igual')
def cvar(txt, name):
    m = re.search(r'^\s*' + name + r'\s+"([^"]*)"', txt, re.M)
    return m.group(1) if m else None
def con_mix(txt, v):
    """El cfg con cml_ac_mix <v> al final (si ya está, lo deja con ese valor)."""
    nl = '\r\n' if '\r\n' in txt else '\n'
    if re.search(r'^\s*cml_ac_mix\b', txt, re.M):
        return re.sub(r'^(\s*)cml_ac_mix\b.*$', rf'\g<1>cml_ac_mix "{v}"', txt, flags=re.M)
    return txt.rstrip('\r\n') + nl + nl + '// CMLeague Anticheat: 1 mientras se juega un mix (cml_anticheat_bridge).' + nl + f'cml_ac_mix "{v}"' + nl

C = '/cstrike/'
P = C + 'addons/sourcemod/plugins/'
BRIDGE = open(REPO + '/server/addons/sourcemod/plugins/cml_anticheat_bridge.smx', 'rb').read()
AIM = open(REPO + '/server/addons/sourcemod/plugins/cml_aimstats.smx', 'rb').read()
T_AC = open(REPO + '/server/cfg/sourcemod/cml_anticheat.cfg', encoding='utf-8').read()
T_AIM = open(REPO + '/server/cfg/sourcemod/cml_aimstats.cfg', 'rb').read()
SRV = [('#1', '157703b5'), ('#2', 'cd1be322'), ('#3', '16c850ff')]

plan = {}
for n, s in SRV:
    print('==', n, json.loads(api(s + '/resources'))['attributes']['current_state'])
    logs = sorted((x for x in lista(s, C + 'addons/sourcemod/logs') if re.match(r'L\d+\.log$', x['name'])), key=lambda x: x['modified_at'])
    ult = logs[-1]
    rep = [l for l in baja(s, C + 'addons/sourcemod/logs/' + ult['name']).decode('utf-8', 'replace').splitlines() if 'csstv_reporter' in l]
    print('  log', ult['name'], ult['modified_at'])
    for l in rep[-3:]: print('   ', l[:170])
    ext = [x['name'] for x in lista(s, C + 'addons/sourcemod/extensions')]
    print('  system2:', [e for e in ext if 'system2' in e.lower()] or 'NO ESTÁ')
    print('  plugins cml_* ya:', [x['name'] for x in lista(s, P[:-1]) if x['name'].startswith('cml_')])
    rcfg = baja(s, C + 'cfg/sourcemod/csstv_reporter.cfg').decode('utf-8', 'replace')
    key, tok = cvar(rcfg, 'csstv_api_key'), cvar(rcfg, 'csstv_server_token')
    print('  clave anon:', f'{len(key)} caracteres' if key else 'NO', '| token:', f'{len(tok)} caracteres' if tok else 'NO')
    cfgs = {}
    for f, v in (('live.cfg', 1), ('warmup.cfg', 0), ('end.cfg', 0)):
        t = baja(s, C + 'cfg/csstv/' + f).decode('utf-8', 'replace')
        cfgs[f] = (t, con_mix(t, v))
        print(f'  {f}: cml_ac_mix ya =', re.findall(r'^\s*cml_ac_mix\s+"?(\d)', t, re.M) or 'no')
    ac = T_AC
    ac = re.sub(r'^(\s*cml_ac_api_key\s+)"[^"]*"', lambda m: m.group(1) + '"' + key + '"', ac, flags=re.M)
    ac = re.sub(r'^(\s*cml_ac_server_token\s+)"[^"]*"', lambda m: m.group(1) + '"' + tok + '"', ac, flags=re.M)
    assert cvar(ac, 'cml_ac_api_key') == key and cvar(ac, 'cml_ac_server_token') == tok, (n, 'la plantilla no tiene las cvars')
    assert key and tok, (n, 'faltan clave o token')
    plan[s] = (n, ac.encode('utf-8'), cfgs)

if HACER:
    for s, (n, ac, cfgs) in plan.items():
        for f, (viejo, nuevo) in cfgs.items():
            if viejo != nuevo:
                sube(s, C + 'cfg/csstv/' + f + '.antes_ac', viejo.encode('utf-8'))
                sube(s, C + 'cfg/csstv/' + f, nuevo.encode('utf-8'))
        sube(s, C + 'cfg/sourcemod/cml_anticheat.cfg', ac)
        sube(s, C + 'cfg/sourcemod/cml_aimstats.cfg', T_AIM)
        sube(s, P + 'cml_aimstats.smx', AIM)
        sube(s, P + 'cml_anticheat_bridge.smx', BRIDGE)
        print(n, 'subido y comparado')
    for n, s in SRV:
        print(n, 'bridge', md(baja(s, P + 'cml_anticheat_bridge.smx')) == md(BRIDGE), 'aim', md(baja(s, P + 'cml_aimstats.smx')) == md(AIM),
              json.loads(api(s + '/resources'))['attributes']['current_state'])
