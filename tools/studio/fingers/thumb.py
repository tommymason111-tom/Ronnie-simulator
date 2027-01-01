# the thumb laid over a closed fist, touching and not going in: thumb.py <name> <seed 0|1> 
import json,sys,numpy as np,time; from solve import *
name,k=sys.argv[1],int(sys.argv[2]); h=Fast(name); o=json.load(open(f'stops_{name}.json')); t0=time.time(); J=T.stood(h.w)
v0,f0=h.v2['thumb'],h.F2['thumb'][.35]
for n in ('thumb',): h.v2[n]=np.where((h.sm['W'][:,[i for i,b in enumerate(h.w['BN']) if b in('thumb_02_l','thumb_03_l')]].sum(1)>.7))[0]; ok=np.isin(np.arange(len(h.sm['P'])),h.v2[n]); v1=h.v2['thumb']; h.v2['thumb']=v0
def into(P,a,b):
    if (a,b)==('thumb','palm'): h.v2['thumb']=v1; r=h.into(P,a,b); h.v2['thumb']=v0; return r
    return h.into(P,a,b)
def withth(y): q={f:dict(spread=a['spread'],turn=a['turn'],**curl(a['st'],1)) for f,a in o['fist'].items()}; q['thumb']=dict(zip(('out','forward','turn','knuckle','end'),y)); return q
sc=np.array([6.,6,10,8,8]); hi=np.array([66,45,140,58,78.]); lo=np.array([8,0,60,-5,0.])
P0=h.pose(withth([45,20,80,5,0])); from body import V3
BN=h.w['BN']; seg=lambda n: h.sm['W'][:,BN.index(n)]>.75
A=T.by_angles(h.w,h.wear.fingers(h.ask,dict(left=dict(withth([45,20,80,5,0]),forearm=dict(roll=0),wrist=dict(bend=0,side=0)),right=dict(withth([45,20,80,5,0]),forearm=dict(roll=0),wrist=dict(bend=0,side=0))))); at=lambda b:(A[b]@np.r_[h.w['J'][b],1])[:3]; X_=at('middle_01_l')-at('hand_l'); X_/=np.linalg.norm(X_); Y_=at('index_01_l')-at('little_01_l'); Y_-=X_*(X_@Y_); Y_/=np.linalg.norm(Y_); Z_=np.cross(X_,Y_); Z_*=np.sign(Z_@(P0[seg('index_02_l')].mean(0)-at('hand_l')))
aim=(P0[seg('index_02_l')].mean(0)*.55+P0[seg('middle_02_l')].mean(0)*.45)+Z_*.016; tipv=np.where(seg('thumb_03_l'))[0]
def c2(u,y0):
    y=y0+u*sc; P=h.pose(withth(y)); g={o_:max(into(P,'thumb',o_),into(P,o_,'thumb') if o_!='palm' else -99) for o_ in ('index','middle','ring','palm')}; c=sum(max(0,v-.3)**2 for v in g.values()); c*=6; c+=.008*(1000*np.linalg.norm(P[tipv].mean(0)-aim))**2; return c+.01*(u**2).sum()+(np.maximum(0,y-hi)**2).sum()+(np.maximum(0,lo-y)**2).sum(),g
best=None
for y0 in ([[55,35,60,43,50],[52,30,100,30,45]],[[56,40,80,40,50],[58,20,70,20,30]])[k]:
    y0=np.array(y0,float); b=minimize(lambda u:c2(u,y0)[0],np.zeros(5),method='Powell',options=dict(maxfev=200,ftol=1e-3,xtol=.05),bounds=[(-5,5)]*5); y=y0+b.x*sc; c,g=c2(b.x,y0); print('tip off by mm',round(1000*np.linalg.norm(h.pose(withth(y))[tipv].mean(0)-aim),1),round(c,2),np.round(y).tolist(),{a:round(float(v),1) for a,v in g.items()},round(time.time()-t0)); best=min(best or (9e9,),(c,y.tolist()))
json.dump(best,open(f'th{k}.json','w'))
