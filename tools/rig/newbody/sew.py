#!/usr/bin/env python3
"""sew.py <who,...> [--try] [--wide=9]: the cuts along a shirt's armholes sewn up on a finished assets/squad/<who>_body.glb, as thin.py stitched does while it's made (STITCHED in make.py), for those made without it. --try only counts. The new points go last, after the hands', so nothing that counts from the front moves. Not twice on one body: it finds nothing the second time"""
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load, thin
wide = next((float(a[7:]) for a in sys.argv if a.startswith('--wide=')), .005)
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}_body.glb'; b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + n]); B = b[28 + n:]; pr = G['meshes'][0]['primitives'][0]; ac, bv = G['accessors'], G['bufferViews']
    T = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def raw(i): a = ac[i]; v = bv[a['bufferView']]; x = np.frombuffer(B, T[a['componentType']], a['count'] * K[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)); return x.reshape(a['count'], -1).copy()
    at = {k: raw(i) for k, i in pr['attributes'].items()}; F = raw(pr['indices']).reshape(-1, 3).astype(int); U = at['TEXCOORD_0']; m = len(F)
    F2, V2 = thin.stitched(at['POSITION'].astype(float), F, U[F].astype(float), lambda s: print(who, s), wide)
    if '--try' in sys.argv or len(F2) == m: continue
    new = F2[m:].reshape(-1); uv = V2[m:].reshape(-1, 2).astype(U.dtype); key, inv = np.unique(np.c_[new, uv], axis=0, return_inverse=True); n0 = len(U); add = {k: np.r_[a, a[key[:, 0]]] for k, a in at.items()}; add['TEXCOORD_0'][n0:] = key[:, 1:]; I = np.r_[F.reshape(-1), n0 + inv.ravel()]; assert len(add['POSITION']) < 65536
    swap = {ac[i]['bufferView']: (i, add[k]) for k, i in pr['attributes'].items()}; swap[ac[pr['indices']]['bufferView']] = (pr['indices'], I.astype(T[ac[pr['indices']]['componentType']])[:, None]); out = b''
    for j, v in enumerate(bv):
        o = v.get('byteOffset', 0); d = B[o:o + v['byteLength']]
        if j in swap: i, a = swap[j]; d = a.tobytes(); ac[i]['count'] = len(a)
        out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); G['buffers'][0]['byteLength'] = len(out); J = json.dumps(G, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + out); print(who, 'triangles', m, '->', len(F2), 'bytes', len(b), '->', 28 + len(J) + len(out))
