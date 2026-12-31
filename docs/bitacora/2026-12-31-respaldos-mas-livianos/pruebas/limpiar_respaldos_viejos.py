# Quita ac-evidence de los respaldos ya hechos (R2 y VPS). No toca base.dump ni permisos.sql.
import tarfile, hashlib, os, re, subprocess, sys, shutil
ENV = {k: v.strip().strip('"\'') for k, v in re.findall(r'^([A-Z0-9_]+)=(.*)$', open('/etc/cmleague/respaldo.env').read(), re.M)}
URL = f"https://{ENV['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com/{ENV['R2_BUCKET']}"
LOCAL, TMP = '/srv/supabase/respaldos', '/srv/supabase/limpieza-respaldos'
EV = 'storage/stub/stub/ac-evidence'
def curl(*a):
    cfg = f'user = "{ENV["R2_ACCESS_KEY_ID"]}:{ENV["R2_SECRET_ACCESS_KEY"]}"\n'
    return subprocess.run(['curl', '-fsS', '-m', '600', '--aws-sigv4', 'aws:amz:auto:s3', '-K', '-', *a], input=cfg.encode(), check=True, stdout=subprocess.PIPE).stdout
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        while b := f.read(1 << 20): h.update(b)
    return h.hexdigest()
def lista():
    x = curl(f'{URL}?list-type=2&max-keys=1000').decode()
    return {k: int(s) for k, s in re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)</Size>', x)}
def esev(n): return n == EV or n.startswith(EV + '/')
def indice(p):
    with tarfile.open(p, 'r|gz') as t: return [(m.name, m.size, m.mtime, m.mode, m.type) for m in t if not esev(m.name)]
os.makedirs(TMP, mode=0o700, exist_ok=True)
fechas = sorted({k.split('/')[0] for k in lista()})
for f in fechas:
    if not re.fullmatch(r'2026\d{4}T\d{6}Z', f) or f >= '20261231T16': continue
    if f < '20261225':
        curl('-X', 'DELETE', f'{URL}/{f}/storage.tar.gz'); print(f, 'vencido: archivos borrados', flush=True); continue
    loc = f'{LOCAL}/{f}'; hay = os.path.isdir(loc); d = f'{TMP}/{f}'; os.makedirs(d, exist_ok=True)
    src = f'{loc}/storage.tar.gz' if hay else f'{d}/viejo.tgz'
    sumas = f'{d}/SHA256SUMS.viejo'
    curl('-o', sumas, f'{URL}/{f}/SHA256SUMS')
    if not hay: curl('-o', src, f'{URL}/{f}/storage.tar.gz')
    viejas = open(sumas).read(); viejo = re.search(r'^(\w+) +storage\.tar\.gz$', viejas, re.M)[1]
    assert sha(src) == viejo, (f, 'el original no coincide con su suma')
    nuevo = f'{d}/storage.tar.gz'
    with tarfile.open(src, 'r|gz') as a, tarfile.open(nuevo, 'w|gz') as b:
        for m in a:
            if not esev(m.name): b.addfile(m, a.extractfile(m) if m.isreg() else None)
    i, j = indice(src), indice(nuevo)
    assert i == j and len(j) > 500, (f, 'el contenido no quedó igual', len(i), len(j))
    ns = f'{d}/SHA256SUMS'; open(ns, 'w').write(viejas.replace(viejo, sha(nuevo)))
    for n in ('storage.tar.gz', 'SHA256SUMS'): curl('-T', f'{d}/{n}', f'{URL}/{f}/{n}')
    r = lista(); assert r[f'{f}/storage.tar.gz'] == os.path.getsize(nuevo), (f, 'R2 no guardó el tamaño')
    antes = os.path.getsize(src)
    if hay:
        for n in ('storage.tar.gz', 'SHA256SUMS'): shutil.copyfile(f'{d}/{n}', f'{loc}/{n}.nuevo'); os.replace(f'{loc}/{n}.nuevo', f'{loc}/{n}')
    print(f, 'VPS y R2' if hay else 'R2', f'{antes/1e6:.0f} -> {os.path.getsize(nuevo)/1e6:.0f} MB, {len(j)} entradas iguales', flush=True)
    shutil.rmtree(d)
shutil.rmtree(TMP)
print('TOTAL R2 GB', round(sum(lista().values()) / 1e9, 2), flush=True)
