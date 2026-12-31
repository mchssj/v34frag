import sys,re,time; src=open(sys.argv[1]+'/tab.test.py',encoding='utf8').read(); exec(src[:src.index("r('sm_csstv_license')")])
r('mp_freezetime 6;mp_round_restart_delay 2')
while est()[0]!='en vivo': time.sleep(.4)
print('mp_buytime',re.search(r'= "([^"]*)"',r('mp_buytime'))[1],'freeze',re.search(r'= "([^"]*)"',r('mp_freezetime'))[1],'defuse',re.search(r'= "([^"]*)"',r('mp_roundtime_defuse'))[1])
def J(n): return tab()[1][n]
def cmd(p,c,w=.25): r('p_cmd %s %s'%(p['uid'],c)); time.sleep(w)
def ver(t,n): j=J(n); print('%-34s $%s | %s'%(t,j['plata'],j['armas'])); return int(j['plata'])
_,d=tab(); ct=[k for k in d if d[k]['eq']=='3']; te=[k for k in d if d[k]['eq']=='2']; a,b,c2=ct[0],ct[1],ct[2]; A,B=d[a],d[b]

E=d[te[0]]
cmd(A,'sm_usp')
r('cml_skins_fake %s "K 507 weapon_knife_karambit;S weapon_m4a1_silencer 587 0.0100 0;S weapon_usp_silencer 504 0.0100 0;S weapon_ak47 801 0.07 42"'%A['uid'])
viva(); r('p_matar 3'); time.sleep(1)
while desde()>0: time.sleep(.2)
time.sleep(.8); ver('ronda nueva: aparece con USP-S',a); ver('otro CT: P2000',b)
cmd(A,'sm_m4a1'); r('p_plata %s 10000'%A['uid']); cmd(A,'buy m4a1',.5); ver('M4A1-S con skin (7100)',a)
r('cml_skins_estado '+A['uid'])
cmd(A,'buy taser'); cmd(A,'buy decoy'); ver('+ Zeus y senuelo (6850)',a); print(r('csstv_sell_dump '+A['uid']).split('\n')[0]); cmd(A,'sm_sell all',.4); ver('!sell all (10000)',a)
viva(); r('p_plata %s 10000'%A['uid'])
def en(s):
    while desde()<s: time.sleep(.05)
en(3); cmd(A,'buy m4a1',.3); ver('a los 3 s compra (7100)',a); cmd(A,'sm_sell all',.3); ver('y vende (10000)',a)
cmd(A,'buy m4a1',.3); en(6); cmd(A,'sm_sell all',.3); ver('a los 6 s ya no vende (7100)',a)
en(18.5); cmd(B,'buy deagle',.1); r('p_plata %s 5000'%B['uid']); cmd(B,'buy deagle',.3); ver('a los 18,5 s compra (4300)',b)
en(20.5); r('p_plata %s 5000'%B['uid']); cmd(B,'buy m4a1',.3); ver('a los 20,5 s no (5000)',b)
