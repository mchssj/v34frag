import socket, sys
for hp in sys.argv[1:]:
    h, p = hp.split(':'); s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(4)
    try:
        s.sendto(b'\xff\xff\xff\xffTSource Engine Query\x00', (h, int(p))); d = s.recv(1400)
        parts = d[6:].split(b'\x00'); print(hp, 'OK', parts[0].decode('latin-1'), '|', parts[1].decode('latin-1'), '| jugadores', d[len(b'\x00'.join(parts[:4]))+6+4+2] if len(d) > 60 else '?')
    except Exception as e: print(hp, 'sin respuesta', type(e).__name__)
