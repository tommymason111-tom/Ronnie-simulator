# the recorded takes, read with numpy only (take.py's reader; its filters need scipy, which isn't here)
import numpy as np
UP,FW,LF=np.array([0,1.,0]),np.array([0,0,1.]),np.array([1.,0,0])
unit=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def axis(ax,d):
    a=np.radians(np.asarray(d,float));c,s,o,z=np.cos(a),np.sin(a),np.ones_like(a),np.zeros_like(a)
    m={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax];return np.moveaxis(np.array(m),(0,1),(-2,-1))
def read(path,fps=60):
    L=open(path).read().split('\n');J,st,i,cur=[],[],0,-1
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT','End'):J.append(dict(n=t[1] if t[0]!='End' else J[cur]['n']+'_end',p=st[-1] if st else -1,ch=[],o=np.zeros(3)));cur=len(J)-1
        elif t and t[0]=='{':st.append(cur)
        elif t and t[0]=='}':st.pop()
        elif t and t[0]=='OFFSET':J[st[-1]]['o']=np.array([float(a) for a in t[1:4]])
        elif t and t[0]=='CHANNELS':J[st[-1]]['ch']=t[2:]
        i+=1
    dt=float(L[i+2].split()[2]);D=np.array([[float(a) for a in l.split()] for l in L[i+3:] if l.strip()]);D=np.concatenate([D[:1],D[1::max(1,round(1/fps/dt))]]);W,k,n=[],0,len(D)
    for j in J:
        r,t=np.tile(np.eye(3),(n,1,1)),np.zeros((n,3))
        for c in j['ch']:
            if 'pos' in c:t[:,'XYZ'.index(c[0])]=D[:,k]
            else:r=r@axis(c[0],D[:,k])
            k+=1
        W.append((r,t+j['o']) if j['p']<0 else (W[j['p']][0]@r,W[j['p']][1]+np.einsum('nij,nj->ni',W[j['p']][0],j['o']+t)))
    return {j['n']:w for j,w in zip(J,W)},dt
def smooth(x,hz=6.,fps=60):
    """low pass with no lag: a gaussian in time, half gone at hz"""
    s=np.sqrt(np.log(2)/2)/(np.pi*hz)*fps;n=int(4*s)+1;k=np.exp(-.5*(np.arange(-n,n+1)/s)**2);k/=k.sum();f=x.reshape(len(x),-1)
    a=2*f[:1]-f[n:0:-1];b=2*f[-1:]-f[-2:-n-2:-1];g=np.concatenate([a,f,b]);return np.stack([np.convolve(g[:,i],k,'valid') for i in range(g.shape[1])],1).reshape(x.shape)
def srot(M,hz=8,fps=60):
    u,_,v=np.linalg.svd(smooth(M.reshape(len(M),9),hz,fps).reshape(-1,3,3));return u@v
def ypr(M):
    """yaw (to his left), pitch (forward), roll (left side up), degrees"""
    return np.degrees(np.stack([np.arctan2(M[:,0,2],M[:,2,2]),np.arcsin(np.clip(-M[:,1,2],-1,1)),np.arctan2(M[:,1,0],M[:,1,1])],1))
def take(path,a=0,b=None,hz=9):
    W,dt=read(path);T={k:(r[0],p[0]) for k,(r,p) in W.items()};W={k:(srot(r[1:],hz),smooth(p[1:],hz+1)) for k,(r,p) in W.items()};n=len(W['Hips'][1]);b=n-1 if b is None else b
    leg=np.linalg.norm(T['LeftUpLeg'][1]-T['LeftLeg'][1])+np.linalg.norm(T['LeftLeg'][1]-T['LeftFoot'][1]);lr=T['LeftUpLeg'][1]-T['RightUpLeg'][1];F0=axis('Y',-np.degrees(np.arctan2(-lr[2],lr[0])))
    d=W['Hips'][1][b]-W['Hips'][1][a];H=axis('Y',-np.degrees(np.arctan2(d[0],d[2])));o=dict(n=n,leg=leg)
    turn=lambda k:H@W[k][0]@T[k][0].T@F0.T;at=lambda k:W[k][1]@H.T/leg
    o['pelvis'],o['chest'],o['head']=turn('Hips'),turn('Spine1'),turn('Head');o['hip']=(at('LeftUpLeg')+at('RightUpLeg'))/2
    for s,S in(('L','Left'),('R','Right')):
        for k,(u,v) in dict(uArm=('Arm','ForeArm'),lArm=('ForeArm','Hand')).items():o[k+s]=unit(at(S+v)-at(S+u))
        o['hipj'+s],o['knee'+s],o['ank'+s],o['toe'+s]=at(S+'UpLeg'),at(S+'Leg'),at(S+'Foot'),at(S+'ToeBase');f=o['toe'+s]-o['ank'+s];o['pitch'+s]=np.degrees(np.arctan2(f[:,1],np.hypot(f[:,0],f[:,2])))
        o['th'+s]=unit(o['knee'+s]-o['hipj'+s]);o['sh'+s]=unit(o['ank'+s]-o['knee'+s]);o['kn'+s]=np.degrees(np.arccos(np.clip((o['th'+s]*o['sh'+s]).sum(1),-1,1)))
    o['neck']=at('Neck') if 'Neck' in W else at('Spine1');o['headp']=at('Head');o['names']=list(W);return o
