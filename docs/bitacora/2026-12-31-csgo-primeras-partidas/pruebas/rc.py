import socket,struct,sys,re,time
pw=re.search(r'rcon_password\s+"([^"]*)"',open('E:/csgo_ds/csgo/cfg/server.cfg',encoding='utf8',errors='replace').read())[1]
class R:
    def __init__(s):
        s.s=socket.create_connection(('192.168.1.113',27316),8); s.s.settimeout(8); s.tx(1,3,pw)
        for _ in range(2):
            i,t,b=s.rx()
            if t==2: assert i!=-1,'rcon'; break
    def tx(s,i,t,b): d=struct.pack('<ii',i,t)+b.encode()+b'\0\0'; s.s.sendall(struct.pack('<i',len(d))+d)
    def n(s,k):
        d=b''
        while len(d)<k:
            x=s.s.recv(k-len(d)); assert x; d+=x
        return d
    def rx(s): d=s.n(struct.unpack('<i',s.n(4))[0]); return struct.unpack('<i',d[:4])[0],struct.unpack('<i',d[4:8])[0],d[8:-2].decode('utf8','replace')
    def __call__(s,c):
        s.tx(5,2,c); s.tx(6,0,''); o=''
        while 1:
            i,t,b=s.rx()
            if i==6: break
            o+=b
        s.s.settimeout(.2)
        try: s.rx()
        except Exception: pass
        s.s.settimeout(8); return o
if __name__=='__main__':
    r=R()
    for c in sys.argv[1:]: print('>',c); print(r(c))
