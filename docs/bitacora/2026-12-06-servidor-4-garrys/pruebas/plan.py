# Arma el lote de SFTP: sube de stage/ solo lo que falta o cambia respecto de backup/ (y los mapas que falten).
import hashlib, pathlib, sys
S = pathlib.Path(sys.argv[1]); st, bk = S/'stage', S/'backup'
remote_maps = set(sys.argv[2].split(','))
def md5(p): return hashlib.md5(p.read_bytes()).hexdigest()
up, dirs = [], set()
for p in sorted(st.rglob('*')):
    if not p.is_file(): continue
    rel = p.relative_to(st).as_posix()
    if rel.startswith('maps/'):
        if p.name in remote_maps: continue
    else:
        b = bk/rel
        if b.exists() and md5(b) == md5(p): continue
    up.append(rel)
    d = pathlib.PurePosixPath(rel).parent
    while str(d) != '.': dirs.add(str(d)); d = d.parent
bak = [r for r in up if (bk/r).exists()]
lines = ['cd 45.235.98.247_27090']
for d in sorted(dirs, key=lambda x: x.count('/')): lines.append('-mkdir ' + d)
for r in bak: lines.append('-rename %s %s.bak_original' % (r, r))
for r in up: lines.append('put "%s" "%s"' % ((st/r).as_posix(), r))
(S/'batch.txt').write_text('\n'.join(lines) + '\n')
print(len(up), 'archivos,', len(bak), 'reemplazos con .bak_original')
for r in up: print(('R ' if r in bak else 'N ') + r)
