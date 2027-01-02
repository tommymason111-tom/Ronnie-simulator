# how far each finger of a body really goes: every joint to its own limit, and stopped where it would go into another finger or the palm. rng.py [name] -> prints; rng.json
import sys, os, pickle, json, numpy as np
H_=os.path.dirname(os.path.abspath(__file__)); R=os.environ['WORK']; sys.path[:0]=[H_+'/../../rig/body']; sys.path.append(H_+'/../photo')
import tommy as T, body as B; from body import posed; from scipy.spatial import cKDTree
FI=('index','middle','ring','little'); ALL=('thumb',*FI)
SP=dict(index=(4,2),middle=(0,0),ring=(-4,-4),little=(-9,-9))      # fingers straight, side by side: spread, turn
OPEN=dict({f:dict(spread=a,turn=b,knuckle=0,middle=3,end=2) for f,(a,b) in SP.items()},thumb=dict(out=45,forward=15,turn=78,knuckle=5,end=5))
class Hand:
    def __init__(s,name='tommy'):
        s.w=w=pickle.load(open(f'{R}/studio/bodywork/{name}.pkl','rb')); BN,W=w['BN'],w['m']['W']; q=w['Q'][:,0]>0; g=lambda k:W[:,[i for i,b in enumerate(BN) if b.startswith(k) and b.endswith('_l')]].sum(1)
        s.own={f:np.where(q&(g(f)>.55))[0] for f in ALL}; s.palm=np.where(q&(g('hand')>.6))[0]; s.keep=np.where(q&(g(('hand','forearm',*ALL))>.5))[0]; F=w['m']['F']; s.F=F; s.face={k:F[np.isin(F,v).all(1)] for k,v in (*s.own.items(),('palm',s.palm))}; s.ask=T.asked(w); s.wear=T.wearer()
        # the root of each finger (its first third) is one skin with the palm and its neighbours: not measured
        J=T.stood(w); s.root={}
        for f in ALL:
            a,b=J[f+'_01_l'],J[f+'_02_l']; t=(w['Q'][s.own[f]]-a)@(b-a)/((b-a)@(b-a)); s.root[f]=t
    def pose(s,h): h={k:dict(v) for k,v in h.items()}; hh=dict(h,forearm=dict(roll=0),wrist=dict(bend=0,side=0)); return posed(s.w['m'],s.w['BN'],T.by_angles(s.w,s.wear.fingers(s.ask,dict(left=hh,right=hh))))
    def depth(s,P,f,others,root=.75):
        """how far finger f goes into any of the others, mm, and which"""
        v=s.own[f][s.root[f]>root]; best=(-99.,'')
        for o in others:
            F=s.face[o]; 
            if o in ALL: ok=set(s.own[o][s.root[o]>(.35 if f=='thumb' or o=='thumb' else .75)]); F=F[[all(i in ok for i in t) for t in F]]
            q=P[F]; c=np.concatenate([q.mean(1),q[:,0]*.6+q[:,1]*.2+q[:,2]*.2,q[:,1]*.6+q[:,2]*.2+q[:,0]*.2,q[:,2]*.6+q[:,0]*.2+q[:,1]*.2]); n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); n=np.tile(n,(4,1)); d,i=cKDTree(c).query(P[v],k=4); s_=((P[v][:,None]-c[i])*n[i]).sum(-1); near=d[:,0]<.012; inn=np.where(near&(s_.max(1)<0),-s_.max(1),-d[:,0]); m=1000*inn.max(); best=max(best,(m,o))
        return best
    def curl(s,f,a):
        """finger f bent a (0 straight .. 1 every joint at its most): the end joint follows the middle one, two thirds"""
        return dict(knuckle=90*a,middle=105*a,end=70*a)
if __name__=='__main__':
    h=Hand(*sys.argv[1:2]); print({k:len(v) for k,v in h.own.items()}, len(h.palm)); P=h.pose(OPEN)
    print('open', {f:tuple(np.round([h.depth(P,f,[o for o in ALL if o!=f])[0],0],1)) +(h.depth(P,f,[o for o in ALL if o!=f])[1],) for f in ALL})
    for f in FI:
        o=[]
        for a in (.25,.5,.7,.8,.9,1.):
            q=dict(OPEN); q[f]=dict(OPEN[f],**h.curl(f,a)); P=h.pose(q); d=h.depth(P,f,[x for x in FI if x!=f]); e=h.depth(P,f,['palm']); o.append(f'{a}: {d[0]:.1f} {d[1]} palm {e[0]:.1f}')
        print(f,' | '.join(o))
    for a in (.5,.7,.8,.85,.9,1.):
        q=dict(OPEN,**{f:dict(spread=OPEN[f]['spread']*(1-a*.8),turn=OPEN[f]['turn'],**h.curl(f,a)) for f in FI}); q['thumb']=dict(out=50,forward=10,turn=80,knuckle=5,end=5); P=h.pose(q); print('all four',a,{f:(round(h.depth(P,f,[x for x in FI if x!=f])[0],1),round(h.depth(P,f,['palm'])[0],1)) for f in FI})
