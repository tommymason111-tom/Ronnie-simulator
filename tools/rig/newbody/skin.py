# THE SKIN OF THEIR ARMS AND LEGS, TODAY'S AGAINST THE NEW: python3 tools/rig/newbody/skin.py <who>. Its colour, and how much grain there is in it (hairs are 2 to 8 mm of it), a limb at a time.
# More than 6 levels lighter, or half the grain, shows side by side (Ronnie's shins did). Lewis's forearms are within 3.
import sys, os, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); import load, raster
from scipy.ndimage import gaussian_filter as gf
for f in [w + k for w in sys.argv[1:] for k in ('_rig', '_body')]:
    g=load.Glb(HERE + f'/../../../assets/squad/{f}.glb'); pr=g.g['meshes'][0]['primitives'][0]; A=pr['attributes']; P=g.get(A['POSITION']); UV=g.get(A['TEXCOORD_0']).astype(float); UV=UV/65535 if UV.max()>2 else UV; F=g.get(pr['indices']).astype(int).reshape(-1,3); m=g.g['materials'][0]; im=np.asarray(load.image(g,g.g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')).astype(float); h,w=im.shape[:2]; I=raster.ids(UV[F]*[w,h],w,h); c=P[F].mean(1); r=next(n for n in g.g['nodes'] if n.get('extras',{}).get('rig'))['extras']['rig']['joints']; print(f,im.shape)
    ar=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1)/2; px=np.bincount(I[I>=0].ravel(),minlength=len(F)); L=im@[.3,.59,.11]
    for n,lo,hi in (('upper arm',r['elbow'][0]-.12,r['elbow'][0]-.03),('forearm',r['elbow'][0]+.05,r['wrist'][0]-.06),('thigh/shin',None,None)):
        q=(np.abs(c[:,0])>lo)&(np.abs(c[:,0])<hi) if lo else (c[:,1]<r['knee'][1]-.06)&(c[:,1]>r['ankle'][1]+.1); k=np.isin(I,np.flatnonzero(q)); p=im[k]; sk=(p[:,0]>p[:,2]*1.2)&(p[:,0]>70); d=np.sqrt(px[q].sum()/max(ar[q].sum(),1e-6)); g1=(L-gf(L,d*.0015))[k][sk].std() if sk.sum()>50 else 0; g2=(gf(L,d*.0015)-gf(L,d*.006))[k][sk].std() if sk.sum()>50 else 0
        print(f'  {n}: colour {np.median(p[sk],0) if sk.sum()>50 else None}  skin {sk.mean():.2f}  dots a metre {d:.0f}  grain under 2 mm {g1:.1f}, 2 to 8 mm {g2:.1f}')
