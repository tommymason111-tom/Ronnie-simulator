# the film of every finger bending to its limit: film.py <name> <TITLE> <fps> [still] -> job files, words.json; every picture measured
import json,sys,numpy as np,time; from solve import *
name,title,fps=sys.argv[1],sys.argv[2],int(sys.argv[3]); h=Fast(name); so=json.load(open(f'stops_{name}.json')); fs=so['fist']; th=min(json.load(open('th0.json')),json.load(open('th1.json'))); BN=h.w['BN']; J=h.w['J']; w=h.w
TH0=dict(out=48,forward=6,turn=76,knuckle=2,end=2); O={k:dict(v) for k,v in OPEN.items()}; O['thumb']=TH0
ez=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1)); mix=lambda a,b,t:{f:{k:a[f][k]*(1-t)+b[f][k]*t for k in a[f]} for f in a}
def w_(base,**k): q={a:dict(b) for a,b in base.items()}; [q[f].update(v) for f,v in k.items()]; return q
WY={0.:[O[f][k] for k in ('spread','turn') for f in FI],1.:[fs[f][k] for k in ('spread','turn') for f in FI]}
import glob; [WY.update({float(k):v for k,v in json.load(open(p)).items()}) for p in sorted(glob.glob('way?.json'))]; from scipy.interpolate import PchipInterpolator as Pc; wy=Pc(sorted(WY),np.array([WY[k] for k in sorted(WY)]))
fisted=lambda t:dict({f:dict(spread=wy(t)[i],turn=wy(t)[4+i],**curl(fs[f]['st'],t)) for i,f in enumerate(FI)},thumb=TH0)
FIST=fisted(1); FULL=dict(FIST,thumb=dict(zip(('out','forward','turn','knuckle','end'),th[1])))
# the thumb folded across his palm till it touches
A_=dict(TH0); B_=dict(out=22,forward=42,turn=112,knuckle=58,end=62); lo,hi=0.,1.
for _ in range(9):
    a=(lo+hi)/2; P=h.pose(w_(O,thumb={k:A_[k]*(1-a)+B_[k]*a for k in A_})); d=max([h.into(P,'thumb',o) for o in FI]+[h.into(P,o,'thumb') for o in FI]); lo,hi=(a,hi) if d<.4 else (lo,a)
THIN={k:A_[k]*(1-lo)+B_[k]*lo for k in A_}; print('thumb across',{k:round(v) for k,v in THIN.items()},round(lo,2))
def widest(sign):      # (all fingers apart to the side limit, or together till they touch)
    if sign>0: return w_(O,index=dict(spread=16,turn=3),middle=dict(spread=3),ring=dict(spread=-10),little=dict(spread=-20),thumb=dict(TH0,out=60))
    best=None
    for k in np.linspace(0,1,21):
        q=w_(O,index=dict(spread=4-5*k),middle=dict(spread=0-1*k),ring=dict(spread=-4+4*k),little=dict(spread=-9+10*k)); P=h.pose(q); d=max(h.all(P,FI,False).values())
        if d<.4: best=q
    return best
APART,TOGETHER=widest(1),widest(-1); NAMES=dict(index='FIRST FINGER',middle='MIDDLE FINGER',ring='RING FINGER',little='LITTLE FINGER'); seq=[]      # (pose, heading, finger, note)
def go(a,b,n,head,f,note): [seq.append((mix(a,b,ez((i+1)/n)),head,f,note)) for i in range(n)]
def fold_(path,n,head,f,note): [seq.append((path(ez((i+1)/n)),head,f,note)) for i in range(n)]
def hold(a,n,head,f,note): [seq.append((a,head,f,note)) for _ in range(n)]
s=lambda t:max(1,int(round(t*fps)))
for f in FI:
    back=w_(O,**{f:dict(O[f],knuckle=-20,middle=0,end=-5)}); st=so['alone'][f]; way=lambda t,f=f,st=st:w_(O,**{f:dict(O[f],**curl(st,t))}); shut=way(1); go(O,back,s(.35),NAMES[f],f,'BACK'); hold(back,s(.35),NAMES[f],f,'BACK: ITS LIMIT'); go(back,O,s(.2),NAMES[f],f,'BENDING'); fold_(way,s(.8),NAMES[f],f,'BENDING'); hold(shut,s(.55),NAMES[f],f,'STOPS AT HIS PALM'); fold_(lambda t:way(1-t),s(.45),NAMES[f],f,'')
o60=w_(O,thumb=dict(TH0,out=60)); fold=w_(O,thumb=THIN); go(O,o60,s(.35),'THUMB','thumb','OUT'); hold(o60,s(.35),'THUMB','thumb','OUT: ITS LIMIT'); go(o60,fold,s(.9),'THUMB','thumb','ACROSS HIS PALM'); hold(fold,s(.55),'THUMB','thumb','STOPS AT HIS FINGERS' if lo<.99 else 'ACROSS HIS PALM'); go(fold,O,s(.45),'THUMB','thumb','')
go(O,APART,s(.5),'SIDE TO SIDE','side','APART'); hold(APART,s(.5),'SIDE TO SIDE','side','APART: THE LIMIT'); go(APART,TOGETHER,s(.6),'SIDE TO SIDE','side','TOGETHER'); hold(TOGETHER,s(.5),'SIDE TO SIDE','side','TOGETHER: THEY STOP WHERE THEY TOUCH'); go(TOGETHER,O,s(.3),'SIDE TO SIDE','side','')
fold_(fisted,s(.9),'A FIST','fist','FINGERS CLOSE'); go(FIST,FULL,s(.6),'A FIST','fist','THEN HIS THUMB'); hold(FULL,s(1.1),'A FIST','fist','TOUCHING, NOT GOING IN'); go(FULL,FIST,s(.4),'A FIST','fist',''); fold_(lambda t:fisted(1-t),s(.7),'A FIST','fist','')
if len(sys.argv)>4: k=int(sys.argv[4]); seq=seq[::k]
# measured, every picture
t0=time.time(); worst=(-9,'',0); last=None; W=[]; bad={}
for i,(q,head,f,note) in enumerate(seq):
    if q is not last: P=h.pose(q); d={k:v for k,v in h.all(P).items() if not k.startswith('thumb>palm')}; k=max(d,key=d.get)
    last=q; bad[head+' '+note]=max(bad.get(head+' '+note,(-9,)),(round(float(d[k]),1),k)); worst=max(worst,(d[k],k,i)); W.append(dict(head=head,f=f,note=note,q=q,touch=round(float(d[k]),2)))
print(len(seq),'pictures, most anything goes in',round(float(worst[0]),2),'mm',worst[1:],W[worst[2]]['head'],W[worst[2]]['note'],round(time.time()-t0,1),'s')
print({k:v for k,v in bad.items() if v[0]>.5})
# his arm alone, hand up: everything that isn't his forearm or hand shut away inside the forearm's root
R_=pickle.load; from model import Model
G=Model(f'{R}/studio/body/{name}_new.glb'); names=[G.names[i] for i in G.joints]; arm=[n.startswith(('forearm','hand',*ALL)) and n.endswith('_l') for n in names]; M0=h.T(O); at=lambda M,b:(M[b]@np.r_[J[b],1])[:3]; H=at(M0,'hand_l'); E=at(M0,'forearm_l'); X=at(M0,'middle_01_l')-H; X/=np.linalg.norm(X); Y=at(M0,'index_01_l')-at(M0,'little_01_l'); Y-=X*(X@Y); Y/=np.linalg.norm(Y); Z=np.cross(X,Y); pal=P0=None
c=h.pose(w_(O,index=dict(O['index'],**curl((60,60,30),1)))); seg=h.sm['W'][:,BN.index('index_03_l')]>.75; Z*=np.sign(Z@(c[seg].mean(0)-h.pose(O)[seg].mean(0))); Y=np.cross(Z,X)      # (X up his fingers, Z out of his palm)
Rm=np.stack([Y,X,Z]); S4=np.eye(4); S4[:3,:3]=Rm; S4[:3,3]=np.array([0,1.0,0])-Rm@H; import scipy.linalg as L_; ib={n:np.linalg.inv(G.ibm[i]) for i,n in enumerate(names)}
B=[]
for q,*_ in seq:
    M=h.T(q); fr=[]
    for i,n in enumerate(names):
        K=S4@(M[n] if arm[i] and n in M else np.r_[np.c_[np.zeros((3,3)),E],[[0,0,0,1]]]); fr.append((K@ib[n])[:3])
    B.append(fr)
np.array(B,'f4').tofile('hand.f32'); json.dump(W,open('words.json','w')); mid=[0,1.05,.012]
views=dict(palm=dict(cam=[.114,1.09,1.30],at=[.014,1.052,0]),side=dict(cam=[1.30,1.07,.12],at=[.0,1.052,.018]))
sh=[dict(name=f'{v}_{i:04d}',body=['hand.f32',i,0,0,0],fov=10.2,nofloor=1,lit=[0,0,0],**c) for v,c in views.items() for i in range(len(seq))]; n=len(seq)
for v in range(2): json.dump(dict(glb=f'{R}/studio/body/{name}_new.glb',out='pics',w=540,h=760,names=names,shots=sh[v*n:(v+1)*n]),open(f'job{v}.json','w'))
