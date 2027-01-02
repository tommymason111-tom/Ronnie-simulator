#!/usr/bin/env python3
"""neck.py <who> <folder of base bodies> <full-quality .glb> <out folder> [--up=metres]: the same shoulders-up as his body in the game gets (tools/rig/newbody/neck.py, the same numbers), on his base body: game-ready, as he stands (w_<who>/stood.npz) and full quality. And the pouch at the front of his neck smoothed. Run it on what base.py and person.py wrote, once; wear.py afterwards"""
import sys, os, json, shutil, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../newbody')
import neck, mend
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
POUCH = {'joe': dict(y=(-.035, .05), x=.085, turns=60)}      # (his neck joint's height: from this far under it to this far over; how far either side; how many passes)
def smooth(P, F, k, turns):      # (ironed where k says, points in one place kept together)
    _, w = np.unique(np.round(P * 1e5).astype(int), axis=0, return_inverse=True); w = w.ravel(); n = w.max() + 1; q = np.zeros((n, 3)); q[w] = P; m = np.zeros(n); np.maximum.at(m, w, k); t = w[F]; e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; A = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]
    for _ in range(turns): q += (m * .5)[:, None] * ((A @ q) / d - q)
    return q[w]
def main(who, d, full, out, up):
    os.makedirs(f'{out}/w_{who}', exist_ok=True); b = mend.Body(who, path=f'{d}/{who}.glb'); Z = dict(np.load(f'{d}/w_{who}/stood.npz')); J = json.loads(str(Z['J'])); nd = b.rig['drivers']; names = [q['name'] for q in b.rig['bones']]; was = np.array(b.P); assert len(was) == len(Z['P'])
    neck.raise_(b, up); nk = np.array(b.rig['joints']['neck']); o = POUCH.get(who)
    if o: k = neck.ss(nk[1] + o['y'][0], nk[1] + o['y'][0] + .025, b.P[:, 1]) * neck.ss(nk[1] + o['y'][1], nk[1] + o['y'][1] - .03, b.P[:, 1]) * neck.ss(o['x'], o['x'] - .04, abs(b.P[:, 0])) * neck.ss(nk[2], nk[2] + .03, b.P[:, 2]); k[(b.W * np.isin(b.J, [i for i, q in enumerate(b.rig['bones']) if q['name'] == 'head' or q.get('kind') == 'face'])).sum(1) > .3] = 0; b.P = smooth(b.P, b.F, k, o['turns']); b.weld(); b.normals(k > 0)
    # as he stands: each arm bone turns about its own joint, which is higher now; the patches between go partly with it
    A = np.nan_to_num(Z['A'].astype(float)); D = np.array([0, up, 0.]); dt = np.zeros((len(A), 3)); arm = [n.startswith(('upperarm', 'forearm', 'hand', 'fingers', 'middle')) for n in names[:nd]]
    for i in range(nd): dt[i] = D - A[i][:3, :3] @ D if arm[i] else 0
    for i in range(nd, len(A)):
        c = b.rig['bones'][i].get('c'); dt[i] = D - A[i][:3, :3] @ D if b.rig['bones'][i].get('kind') == 'finger' else sum(w * dt[j] for j, w in c) if c else 0
    A[:, :3, 3] += dt; P = np.einsum('vk,vkij,vj->vi', b.W, A[b.J], np.c_[b.P, np.ones(len(b.P))])[:, :3]; move = P - Z['P']
    for k in J:
        if k.startswith(('upperarm', 'forearm', 'hand', 'fingers', 'middle')): J[k] = [J[k][0], J[k][1] + up, J[k][2]]
    np.savez_compressed(f'{out}/w_{who}/stood.npz', **dict(Z, P=P, A=A, J=json.dumps(J))); b.f = f'{out}/{who}.glb'; b.save('neck'); js = json.load(open(f'{d}/{who}.json'))
    for k in ('sh', 'el', 'ha', 'wr'): js['bind'][k][1] = round(js['bind'][k][1] + up, 4)
    json.dump(js, open(f'{out}/{who}.json', 'w'))
    # full quality: every point goes as the game-ready skin nearest it did
    B = bytearray(open(full, 'rb').read()); n = struct.unpack('<I', B[12:16])[0]; G = json.loads(bytes(B[20:20 + n])); T = cKDTree(Z['P']); most = 0
    for m in G['meshes']:
        for p in m['primitives']:
            a = G['accessors'][p['attributes']['POSITION']]; v = G['bufferViews'][a['bufferView']]; at = 28 + n + v.get('byteOffset', 0) + a.get('byteOffset', 0); assert a['componentType'] == 5126 and v.get('byteStride', 12) == 12; X = np.frombuffer(bytes(B[at:at + 12 * a['count']]), '<f4').reshape(-1, 3).astype(float); q, i = T.query(X, 8); w = 1 / (q + 1e-4) ** 2; m_ = (move[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1); most = max(most, np.median(q)); X = (X + m_).astype('<f4'); B[at:at + 12 * a['count']] = X.tobytes(); a['min'], a['max'] = X.min(0).tolist(), X.max(0).tolist()
    j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); r = bytes(B[20 + n:]); open(f'{out}/full_{who}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + len(r)) + struct.pack('<I4s', len(j), b'JSON') + j + r); print(f'{who}: full quality moved with it (middle distance between the two {1000 * most:.1f} mm)')
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; main(*a, float(neck.opt('--up', neck.NECK[a[0]]['up'])))
