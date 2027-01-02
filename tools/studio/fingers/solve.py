# where every finger really stops, and a fist with nothing inside anything: solve.py <name> -> stops_<name>.json
import json, sys, numpy as np, time; from rng import *; from scipy.optimize import minimize
class Fast(Hand):
    """the same, on his left hand's points alone"""
    def __init__(s,name):
        super().__init__(name); k=s.keep; at=-np.ones(len(s.w['Q']),int); at[k]=np.arange(len(k)); m=s.w['m']; s.sm=dict(m,P=m['P'][k],W=m['W'][k]); s.own2={f:at[v] for f,v in s.own.items()}; s.F2={}; s.v2={}
        for f in ALL:
            F=at[s.face[f]]; F=F[(F>=0).all(1)]; t=np.full(len(k),-9.); t[at[s.own[f]]]=s.root[f]; s.F2[f]={r:F[(t[F]>r).all(1)] for r in (.35,.75)}; s.v2[f]=np.where(t>.75)[0]
        F=at[s.face['palm']]; s.F2['palm']={r:F[(F>=0).all(1)] for r in (.35,.75)}; hh=lambda h:dict({k:dict(v) for k,v in h.items()},forearm=dict(roll=0),wrist=dict(bend=0,side=0)); s.T=lambda h:T.by_angles(s.w,s.wear.fingers(s.ask,dict(left=hh(h),right=hh(h))))
        i=np.argsort(-s.sm['W'],1)
    def pose(s,h): return posed(s.sm,s.w['BN'],s.T(h))
    def into(s,P,f,o):
        """how deep f's skin is inside o, mm (minus: how far off it is). Inside or not by how much of the sky round a point o's skin covers (exact, folds and all), not by which way the nearest skin faces"""
        F=s.F2[o][.35 if 'thumb' in (f,o) else .75]; q=P[F]; c=np.concatenate([q.mean(1),q[:,0]*.6+q[:,1]*.2+q[:,2]*.2,q[:,1]*.6+q[:,2]*.2+q[:,0]*.2,q[:,2]*.6+q[:,0]*.2+q[:,1]*.2]); v=P[s.v2[f]]; d,_=cKDTree(c).query(v); m=-d.min(); k=np.where(d<.007)[0]
        if len(k):
            a=q[None]-v[k][:,None,None]; l=np.linalg.norm(a,axis=3); A,B_,C=a[:,:,0],a[:,:,1],a[:,:,2]; det=(A*np.cross(B_,C)).sum(2); den=l.prod(2)+(A*B_).sum(2)*l[:,:,2]+(B_*C).sum(2)*l[:,:,0]+(C*A).sum(2)*l[:,:,1]; w=2*np.arctan2(det,den).sum(1)/(4*np.pi); g=np.abs(w)>.5
            if g.any(): m=d[k][g].max()
        return 1000*m
    def all(s,P,names=ALL,palm=True): return {f'{a}>{b}':s.into(P,a,b) for a in names for b in (*names,*(('palm',) if palm else ())) if a!=b}
def curl(st,t):
    """on the way to where it stops, st = (knuckle, middle, end): the two outer joints lead a little, as fingers do"""
    u=min(1,1.18*t); return dict(knuckle=st[0]*t**1.15,middle=3+(st[1]-3)*u,end=2+(st[2]-2)*u)
LEAST=dict(index=68,middle=66,ring=64,little=60)
def stop(h,f,base,give=.6):
    """the furthest a finger folds before it touches the palm: a full bend of its outer joints, the knuckle as far as that lets it"""
    for m,e in ((98,54),(94,50),(90,47),(86,44),(82,42),(78,40),(74,38),(70,36)):
        lo,hi=20.,86.
        for _ in range(7):
            k=(lo+hi)/2; q=dict(base); q[f]=dict(base[f],knuckle=k,middle=m,end=e); lo,hi=(k,hi) if (lambda P:max(h.into(P,f,'palm'),h.into(P,f,'thumb')))(h.pose(q))<give else (lo,k)
        if lo>=LEAST[f]: break
    return (lo,m,e)
if __name__=='__main__':
    name=sys.argv[1]; h=Fast(name); t=time.time(); out=dict(alone={}); TH=dict(out=50,forward=0,turn=75,knuckle=0,end=0); base=dict(OPEN,thumb=TH); P=h.pose(OPEN); print('open',{k:round(float(v),1) for k,v in h.all(P).items() if v>-1})
    for f in FI: out['alone'][f]=st=stop(h,f,base); print(f,'stops at',[round(v) for v in st])
    ME=[out['alone'][f][1:] for f in FI]
    def fist(x): return dict({f:dict(spread=x[i],turn=x[4+i],knuckle=x[8+i],middle=ME[i][0],end=ME[i][1]) for i,f in enumerate(FI)},thumb=TH)
    x0=np.array([2,0,-1,-2,2,0,-2,-6,*[out['alone'][f][0]-1 for f in FI]],float); sc=np.array([1.]*4+[2.]*4+[1.5]*4)
    def cost(u): x=x0+u*sc; P=h.pose(fist(x)); d=[*h.all(P,FI).values(),*(h.into(P,f,'thumb') for f in FI)]; return sum(max(0,v-.2)**2 for v in d)+.015*(u**2).sum()+5*sum(max(0,abs(x[i])-3)**2 for i in range(4))
    b=minimize(cost,np.zeros(12),method='Powell',options=dict(maxfev=300,ftol=1e-3,xtol=.05),bounds=[(-4,4)]*12); x=x0+b.x*sc; P=h.pose(fist(x)); print('fist',np.round(x,1).tolist(),{k:round(float(v),1) for k,v in h.all(P,FI).items() if v>-.3},b.nfev,round(time.time()-t,1)); out['fist']={f:dict(spread=x[i],turn=x[4+i],st=(x[8+i],*ME[i])) for i,f in enumerate(FI)}; json.dump(out,open(f'stops_{name}.json','w'))
