import sys,re,time; src=open(sys.argv[1]+'/tab.test.py',encoding='utf8').read(); exec(src[:src.index("r('sm_csstv_license')")])
def J(n): return tab()[1][n]
def cmd(p,c,w=.3): r('p_cmd %s %s'%(p['uid'],c)); time.sleep(w)
fallas=0
def ok(t,c,v=''):
    global fallas; fallas+=not c; print('ok   ' if c else 'FALLA',t,v)
arma=lambda n:re.findall(r'(\S+)/(\d+)\(',J(n)['armas']); pl=lambda n:int(J(n)['plata'])
prim=lambda n:arma(n)[0][1]; pis=lambda n:arma(n)[1][1]
r('sm_csstv_license;csstv_include_bots 1;bot_stop 1;bot_join_after_player 0;bot_quota 6;mp_autoteambalance 0'); time.sleep(4)
_,d=tab(); ct=[k for k in d if d[k]['eq']=='3']; a,b=ct[0],ct[1]; A,B=d[a],d[b]
r('sm_cancelmatch'); time.sleep(1.5)
for x in (A,B): cmd(x,'sm_m4a4'); cmd(x,'sm_p2000')
r('p_matar 3'); time.sleep(3.5); ok('calentamiento: M4A4 y P2000',(prim(a),pis(a))==('16','32'),J(a)['armas']); cmd(A,'sm_m4a1'); cmd(A,'sm_usp'); ok('calentamiento: cambia las dos en el momento',(prim(a),pis(a))==('60','61'))
r('p_matar 3'); time.sleep(3.5); ok('calentamiento: reaparece con ellas',(prim(a),pis(a))==('60','61'),J(a)['armas']); ok('el otro CT sigue con la suya',prim(b)=='16' and pis(b)=='32')
r('sm_live mr2')
while est()[0]!='en vivo': time.sleep(.4); assert time.time()-t0<60
r('mp_round_restart_delay 2;csstv_half_alltalk 4'); fr=lambda:re.search(r'= "(\d)"',r('csstv_first_round'))[1]
ok('1a ronda marcada',fr()=='1'); ok('1a ronda: aparece con USP-S',pis(a)=='61'); cmd(A,'sm_p2000'); ok('1a ronda: !p2000 cambia',pis(a)=='32'); cmd(A,'sm_usp'); ok('1a ronda: !usp cambia',pis(a)=='61')
r('p_plata %s 2900'%B['uid']); cmd(B,'sm_m4'); ok('!m4 sin tenerla elegida no compra',prim(b)=='0' and pl(b)==2900)
r('p_plata %s 2899'%A['uid']); cmd(A,'sm_m4'); ok('!m4 con 2899 no compra',prim(a)=='0' and pl(a)==2899)
r('p_plata %s 2900'%A['uid']); cmd(A,'sm_m4'); ok('!m4 con 2900 compra M4A1-S',prim(a)=='60' and pl(a)==0,J(a)['armas']); cmd(A,'sm_m4'); ok('!m4 repetido no cobra',pl(a)==0)
cmd(A,'sm_sell all',.4); ok('!sell devuelve 2900',pl(a)==2900 and prim(a)=='0',pl(a))
r('p_plata %s 10000'%A['uid']); cmd(A,'buy m4a1'); ok('menu: M4A1-S por 2900',prim(a)=='60' and pl(a)==7100,pl(a)); cmd(A,'sm_sell all',.4); ok('!sell devuelve 2900',pl(a)==10000,pl(a))
r('p_plata %s 10000'%B['uid']); cmd(B,'buy m4a1'); ok('sin preferencia: M4A4 por 3100',prim(b)=='16' and pl(b)==6900,pl(b))
r('mp_freezetime 4'); ronda(2); time.sleep(.8)
ok('2a ronda no marcada',fr()=='0'); cmd(A,'sm_p2000'); ok('2a ronda: !p2000 rechazado',pis(a)=='61'); cmd(A,'sm_m4a4'); r('p_plata %s 5000'%A['uid']); cmd(A,'sm_m4'); ok('2a ronda: !m4a4 rechazado y !m4 sí compra',prim(a)=='60' and pl(a)==2100,pl(a))
ronda(3,False)
while est()[0]!='en vivo': time.sleep(.3); assert time.time()-t0<110
time.sleep(1); ok('1a ronda de la 2a mitad marcada',fr()=='1',est()); print('fallas',fallas)
