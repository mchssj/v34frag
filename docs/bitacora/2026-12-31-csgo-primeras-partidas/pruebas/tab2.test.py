import sys,re,time; sys.path.insert(0,sys.argv[1]); from rc import R
r=R(); t0=time.time()
def tab():
    o=r('p_tab'); d={}
    for m in re.finditer(r'#(\d+) (.+?) eq(\d) vivo(\d) K(-?\d+) D(\d+) A(\d+) M(\d+) P(-?\d+) color(-?\d+) \$(\d+) \| (.*)',o): d[m[2]]=dict(zip('uid eq vivo K D A M P color plata armas'.split(),(m[1],*m.groups()[2:])))
    return o.split('\n')[0],d
def est(): m=re.search(r'estado: (.*?) · partida: .*? · (\d+-\d+)',r('sm_csstv_status')); return m[1],m[2]
def show(n):
    h,d=tab(); print('== %s [%.0fs] %s %s'%(n,time.time()-t0,est(),h))
    for k,v in sorted(d.items(),key=lambda x:(x[1]['eq'],x[0])): print('  %-10s eq%s K%-3s D%-3s A%s M%s P%-3s color %s'%(k,*[v[x] for x in 'eq K D A M P color'.split()]))
    return d
def desde(): return float(re.search(r'desde (-?[\d.]+)',r('p_tab'))[1])
def viva():
    while est()[0]!='en vivo' or tab()[0].startswith('cong 1'): time.sleep(.3); assert time.time()-t0<100
def ronda(gana,espera=True):
    viva(); time.sleep(.3); m=est()[1]
    r('p_matar %d 2'%gana); r('p_matar %d'%(5-gana)); time.sleep(1.2); assert est()[1]!=m,(m,est())
    if espera:
        while desde()>0: time.sleep(.2); assert time.time()-t0<100
r('sm_csstv_license'); r('csstv_include_bots 1;bot_stop 1;bot_join_after_player 0;bot_quota 10;mp_autoteambalance 0'); time.sleep(3)
print(r('sm_csstv_status').split('\n')[3]); r('sm_cancelmatch'); time.sleep(1); print(r('sm_live mr2').strip().split('\n')[0])
while est()[0]!='en vivo': time.sleep(.5); assert time.time()-t0<60
r('mp_freezetime 1;mp_round_restart_delay 2;csstv_half_alltalk 6'); show('en vivo')
ronda(2); ronda(2,False); a=show('fin 1a mitad')
while est()[0]!='en vivo': time.sleep(.3); assert time.time()-t0<170
time.sleep(2.5); b=show('despues del cambio de lado')
print('PERDIDAS',{k:{x:(a[k][x],b[k][x]) for x in 'KDAMP' if a[k][x]!=b[k][x]} for k in a if k in b and any(a[k][x]!=b[k][x] for x in 'KDAMP')})
dif=lambda a,b:{k:{x:(a[k][x],b[k][x]) for x in ('K','D','A','M','P') if a[k][x]!=b[k][x]} for k in a if k in b and any(a[k][x]!=b[k][x] for x in 'KDAMP')}
r('p_romper'); _,x=tab(); time.sleep(1.3); _,y=tab(); print('ROTO',len(dif(b,x)),'jugadores; TRAS 1,3 s:',dif(b,y))
print('COLORES cambio de lado iguales:',all(a[k]['color']==b[k]['color'] for k in a if k in b))
r('sm_rr'); time.sleep(4); viva(); time.sleep(.6); _,z=tab(); print('TRAS !rr',dif(b,z), est())
