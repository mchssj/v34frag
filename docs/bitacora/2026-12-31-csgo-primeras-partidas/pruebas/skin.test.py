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
r('p_pasar %s %s 0'%(A,B)); r('p_pasar %s %s 1'%(A,B)); time.sleep(.5); print('B recibe la de A:',arma(B),'| glock',arma(B,1))
otra(); print('ronda 2, B:',arma(B),'| glock',arma(B,1))
r('p_pasar %s %s 0'%(C,B)); time.sleep(.5); print('B recibe la de C, sin skin:',arma(B)); otra(); print('ronda 3, B:',arma(B))
r('p_plata %s 16000'%A); r('p_cmd %s buy ak47'%A); time.sleep(.6); r('p_pasar %s %s 0'%(A,B)); otra(); r('p_pasar %s %s 0'%(B,A)); time.sleep(.4); otra(); print('vuelve a A (801):',arma(A))
r('p_plata %s 16000'%B); r('p_cmd %s buy ak47'%B); time.sleep(.6); print('B compra la suya (44):',arma(B)); otra(); print('ronda sig., B:',arma(B))
r('cml_skins_fake %s "S weapon_ak47 600 0.07 1"'%B); time.sleep(.6); print('B cambia la suya en la web (600):',arma(B))
