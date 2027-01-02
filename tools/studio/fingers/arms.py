import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../photo')
from model import *; import numpy as np
from scipy.spatial import ConvexHull
S=os.environ['WORK']+'/studio/'
def girth(P,o,d,t,w=.004):
    s=(P-o)@d; q=P[abs(s-t)<w]
    if len(q)<8: return 0
    a=np.linalg.svd(np.outer(d,d))[0][:,1:]; h=ConvexHull(q@a); return round(100*h.area,1)
for nm,p in (('ORIGINAL',S+'bodywork/old_dressed.glb'),*[(a,S+a) for a in sys.argv[1:]]):
    m=Model(p); G=m.pose({}); k='tommy' if 'tommy' in m.meshes else 'body' if 'body' in m.meshes else list(m.meshes)[0]; P,_=m.skin(G,k); W=m.meshes[k]; nb=len(m.joints); w=np.zeros((len(P),nb)); np.add.at(w,(np.arange(len(P))[:,None],W['J']),W['W']); nm_=[m.names[i] for i in m.joints]; g=lambda s:w[:,[i for i,b in enumerate(nm_) if b.startswith(s)]].sum(1)
    o=[nm]
    for sd,q in (('l',1),('r',-1)):
        side=P[:,0]*q>0; a={b:m.at(G,b+'_'+sd) for b in ('upperarm','forearm','hand','shin','foot')}; hand=side&(g(('hand','thumb','index','middle','ring','little'))>.6); arm=side&(g(('upperarm','forearm','hand'))>.5); leg=side&(g(('shin','thigh'))>.5)
        d=a['hand']-a['forearm']; L=np.linalg.norm(d); d/=L; r=np.linalg.norm(P[hand]-a['hand'],axis=1); o.append(f"{sd}: wrist to fingertip {100*r.max():.1f}, lowest fingertip {100*P[hand][:,1].min():.1f}, forearm round at 15/40/70/95% "+str([girth(P[arm],a['forearm'],d,t*L) for t in (.15,.4,.7,.95)]))
        u=a['forearm']-a['upperarm']; l=np.linalg.norm(u); u/=l; o.append('upper arm round at 60/80% '+str([girth(P[arm],a['upperarm'],u,t*l) for t in (.6,.8)])); e=np.array([0,-1.,0]); o.append('calf round at y 38/32/26 '+str([girth(P[leg],np.zeros(3),np.array([0,1.,0]),y) for y in (.38,.32,.26)]))
    print('\n   '.join(o))
