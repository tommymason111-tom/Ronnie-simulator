# the four as they are in the rest of the game, for tools/nights/close.js to stand beside what has been made of them (into docs/nights/_t/, never committed)
import sys,gzip,json,struct,io,os,numpy as np; sys.path.insert(0,'tools/nights'); import glb
from PIL import Image
os.makedirs('docs/nights/_t',exist_ok=True)
for w in ['ronnie','lewis','aidan','ben']:
    b=gzip.decompress(open(f'assets/nights/{w}.bin','rb').read()); n=struct.unpack('<I',b[:4])[0]; at=json.loads(b[4:4+n])['at']; m=glb.read(f'assets/squad/{w}_rig.glb'); P,N,U,I=m['P'],m['N'],m['U'],m['I']; hz=at['head'][1]-.14; I=I[P[I][:,:,1].min(1)>hz]; nv=len(P)
    h=json.dumps({'who':w,'nv':nv,'ni':int(I.size),'at':at}).encode(); h+=b' '*(-len(h)%4); BB=np.tile(np.array([2,0,255,87],np.uint8),(nv,1)); CC=np.tile(np.array([255,255,255,0],np.uint8),(nv,1))
    body=struct.pack('<I',len(h))+h+np.round(np.c_[P,np.zeros(nv)]*16000).astype('<i2').tobytes()+np.round(np.clip(np.c_[N,np.zeros(nv)],-1,1)*127).astype(np.int8).tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+BB.tobytes()+CC.tobytes()+I.astype('<u4').tobytes()
    open(f'docs/nights/_t/{w}.bin','wb').write(gzip.compress(body,3)); Image.open(io.BytesIO(m['pic'])).convert('RGB').save(f'docs/nights/_t/{w}.webp',quality=92)
