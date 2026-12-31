import sys,re,time; src=open(sys.argv[1]+'/tab.test.py',encoding='utf8').read(); exec(src[:src.index("r('sm_csstv_license')")])
r('sm_csstv_license;csstv_include_bots 1;bot_stop 1;bot_join_after_player 0;bot_quota 6;mp_autoteambalance 0'); time.sleep(3)
r('sm_live mr12')
while est()[0]!='en vivo': time.sleep(.4); assert time.time()-t0<60
r('mp_freezetime 3;mp_round_restart_delay 2')
_,d=tab(); u=[v['uid'] for v in d.values() if v['eq']=='2'][:3]; A,B,C=u
arma=lambda x,s=0:r('p_arma %s %d'%(x,s)).split('\n')[0]
r('cml_skins_fake %s "S weapon_ak47 801 0.07 42;S weapon_glock 38 0.01 0"'%A); r('cml_skins_fake %s "S weapon_ak47 44 0.07 1;S weapon_glock 48 0.01 0"'%B)
for x in (A,B,C): r('p_plata %s 16000'%x); r('p_cmd %s buy ak47'%x)
time.sleep(.6); print('A (801):',arma(A)); print('B (44): ',arma(B)); print('C (0):  ',arma(C))
def otra():
    viva(); r('p_matar 3'); time.sleep(1)
    while desde()>0: time.sleep(.2)
    time.sleep(1.2)
r('p_pasar %s %s 0'%(A,B)); time.sleep(.5); print('B recibe la de A:',arma(B))
# la suelta y la vuelve a agarrar: se quita la ranura solo si es otra arma
r('p_soltar %s'%B); time.sleep(.5); print('B la suelta y la agarra:',arma(B)); otra(); print('ronda siguiente:',arma(B))
r('p_pasar %s %s 0'%(C,A)); r('p_soltar %s'%A); time.sleep(.4); r('cml_skins_fake %s "S weapon_ak47 801 0.07 42"'%A); time.sleep(.5); print('A con la de C, y llega la respuesta de la web:',arma(A))
