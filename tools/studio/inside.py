# how deep each arm's middle line is inside its own trunk (an oval: each person's own width and depth, chest's frame): python3 inside.py <before> <now> [n]
import sys,json,glob,os,numpy as np
from scipy.spatial.transform import Rotation as Ro
N={'chest':1,'uArmL':3,'lArmL':4,'uArmR':5,'lArmR':6}
def load(D):
    out={}
    for f in sorted(glob.glob(D+'/*_*.i16')):
        b=os.path.basename(f)[:-4]; job,who=b.split('_',1); J=json.load(open(f[:-4]+'.json')); G=json.load(open(f'{D}/geo_{who}.json')); A=np.fromfile(f,np.int16).reshape(-1,47,4).astype(float)
        X,Z=G['middle']; X*=.86; cz=G['parts']['chest']['a'][2]; ch=Ro.from_quat(A[:,1]).inv(); h=G['height']/1.68
        for S in 'LR':
            U,E,Wr=(np.array(v) for v in (G['parts']['uArm'+S]['a'],G['parts']['lArm'+S]['a'],G['hand'][S]['wrist'])); u=(ch*Ro.from_quat(A[:,N['uArm'+S]])).apply(E-U); f2=(ch*Ro.from_quat(A[:,N['lArm'+S]])).apply(Wr-E); d=np.zeros(len(A))
            for t,part in [(.6,0),(.75,0),(.9,0),(1,0),(.2,1),(.4,1)]:
                p=U+(u*t if part==0 else u+f2*t); z=p[:,2]-cz; r=np.sqrt((p[:,0]/X)**2+(z/np.where(z>0,Z,Z*.75))**2); dd=np.where((p[:,1]<U[1]-.04*h)&(p[:,1]>U[1]-.5*h),(1-r)*min(X,Z),0); d=np.maximum(d,dd)
            for c,m in J['clips'].items(): out[(who,job+':'+c,S)]=d[m['at']:m['at']+m['n']]*100
    return out
a,b=sys.argv[1:3]; n=int(sys.argv[3]) if len(sys.argv)>3 else 12; Ra,Rb=load(a),load(b)
for nme,R in ((a,Ra),(b,Rb)):
    v=np.concatenate(list(R.values())); print(nme,'pictures with an arm more than 2 / 4 / 6 cm in: %.1f%% %.1f%% %.1f%%'%tuple(100*(v>k).mean() for k in (2,4,6)))
who=sorted({k[0] for k in Rb}); print('over 4 cm, by person:',' '.join('%s %.1f>%.1f'%(w,*[100*(np.concatenate([v for k,v in R.items() if k[0]==w])>4).mean() for R in (Ra,Rb)]) for w in who))
L=sorted(((float(np.mean(Rb[k])-np.mean(Ra[k])),k) for k in Rb if k in Ra),reverse=True)[:n]
for v,k in L: print('%+.1f cm'%v,k,'was %.1f now %.1f'%(Ra[k].mean(),Rb[k].mean()))
new=lambda k:(Ra[k]<1.5)&(Rb[k]>4); tot=sum(len(v) for v in Rb.values()); print('clear before, over 4 cm in now: %.2f%% of pictures; the other way: %.2f%%'%(100*sum(new(k).sum() for k in Rb)/tot,100*sum(((Ra[k]>4)&(Rb[k]<1.5)).sum() for k in Rb)/tot))
from collections import Counter
C=Counter(); 
for k in Rb: C[k[1].split(':')[1]+(':'+k[1].split(':')[2] if k[1].startswith('clips:emote') or 'hold' in k[1] else '')]+=int(new(k).sum())
print('most:',', '.join('%s %d'%x for x in C.most_common(14)))
