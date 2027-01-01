import sys; import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../photo')
from model import *; import numpy as np
S=os.environ['WORK']+'/studio/'
u=lambda v:v/np.linalg.norm(v); n=np.linalg.norm
for p in sys.argv[1:]:
    m=Model(p if p[0]=='/' else S+p); G=m.pose({}); k=[k for k in m.meshes if k in('tommy','body')] or list(m.meshes); P,_=m.skin(G,k[0]); W=m.meshes[k[0]]; w=np.zeros((len(P),len(m.joints))); np.add.at(w,(np.arange(len(P))[:,None],W['J']),W['W']); nm=[m.names[i] for i in m.joints]; g=lambda *s:w[:,[i for i,b in enumerate(nm) if b.startswith(s)]].sum(1)
    for sd in 'lr':
        a={b:m.at(G,b+'_'+sd) for b in ('hand','forearm','index_01','middle_01','little_01','middle_02','middle_03')}; q=1 if sd=='l' else -1; s=P[:,0]*q>0
        tip=P[s&(g('middle_03')>.8)]; L3=n(tip-a['middle_03'],axis=1).max(); seg=[n(a['middle_01']-a['hand']),n(a['middle_02']-a['middle_01']),n(a['middle_03']-a['middle_02']),L3]
        x=u(a['middle_01']-a['hand']); y=a['index_01']-a['little_01']; y=u(y-x*(x@y)); z=np.cross(x,y); nt=s&(g('thumb')<.3)&(g('hand','forearm','index','middle','ring','little')>.5)
        def box(t,ww=.004,on=nt): d=(P-a['hand'])@x; r=P[on&(abs(d-t)<ww)]; return [round(100*np.ptp(r@v),1) if len(r)>3 else None for v in (y,z)]
        K=seg[0]; print(p[-22:],sd,'palm %.1f + fingers %.1f %.1f %.1f = whole hand %.1f'%(*[100*v for v in seg],100*sum(seg)),'| wide x deep: 2cm above wrist',box(-.02),'1cm above',box(-.01),'wrist',box(0),'1/4 palm',box(K*.25),'1/2',box(K*.5),'3/4',box(K*.75),'knuckles',box(K*.97))
