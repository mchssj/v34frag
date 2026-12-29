"""Recarga el mapa actual de #1, #2 y #3 (consola del panel) para que cargue el reporter 2.13.5, de a uno y solo si está vacío:
sin jugadores (A2S), sin sala ni reserva en la base y sin partida en su log. Para en el primero que no vuelva bien. El #4 no
tiene API ni RCON: se cambia el mapa desde el juego o el panel de su host.

Uso: cargar_2.13.5.py <.env>"""
import os, re, socket, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
src = open(AQUI + '/desplegar_2.13.5.py', encoding='utf-8').read()
exec(compile(src[:src.index("class Sftp:")] + src[src.index("def ocupados_en_la_base"):src.index("def subir(")], 'desplegar', 'exec'))

def a2s(p, h='190.104.34.3'):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(4)
    q = b'\xff\xff\xff\xffTSource Engine Query\x00'
    s.sendto(q, (h, p)); d = s.recv(4096)
    if d[4:5] == b'A': s.sendto(q + d[5:9], (h, p)); d = s.recv(4096)
    b = d[6:]; f = []
    for _ in range(4): x, b = b.split(b'\0', 1); f.append(x.decode('utf8', 'replace'))
    return f[1], b[2] - b[4]     # mapa, personas

for n, sid, port in (('#1', '157703b5', 27022), ('#2', 'cd1be322', 27030), ('#3', '16c850ff', 27031)):
    s = Panel(sid)
    assert md(s.baja(P + 'csstv_reporter.smx')) == md(NUEVO), (n, 'no tiene la 2.13.5')
    motivo = ocupado_en_el_log(s) or ('sala o reserva' if f'CM League {n}' in ocupados_en_la_base() else None)
    mapa, gente = a2s(port)
    if motivo or gente: log(n, 'OCUPADO, no se toca:', motivo or f'{gente} personas'); continue
    assert re.fullmatch(r'[\w$]+', mapa)
    abrir(urllib.request.Request(f'https://panel-mvzg.com/api/client/servers/{sid}/command', method='POST',
          headers={**H, 'Content-Type': 'application/json'}, data=json.dumps({'command': 'changelevel ' + mapa}).encode()))
    log(n, 'changelevel', mapa)
    for i in range(20):
        time.sleep(3)
        try: m = a2s(port)
        except OSError: continue
        if i >= 3: break
    else: log(n, 'NO VOLVIÓ: se para acá'); break
    log(n, 'de vuelta en', m[0])
