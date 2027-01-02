#!/usr/bin/env python3
"""inside.py <who,...> [--try]: the insides of sleeves, hems and shorts' legs dark, as on today's bodies. They came with the outside's own colour (they share its place in the picture) and lie a few millimetres under it, nearer than a shadow can tell, so the sun lit them as if nothing was over them: a white band inside Noah's sleeve, black and white scraps up Ronnie's shorts.
Each of those points looks at one dark spot already in that person's picture instead, the nearest there is to their own cloth in shade. The picture, the triangles and every place stay as they are; only the points along the turned edge are there twice, one for each side (a few KB). The edge itself keeps the cloth's colour. Necks up, and hands, are left"""
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
from scipy.spatial import cKDTree
from scipy.ndimage import uniform_filter
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}.glb' if '_' in who else load.ROOT + f'/assets/squad/{who}_body.glb'; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; g = load.Glb(f); G = g.g; pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']
    P, F = g.get(at['POSITION']).astype(float), g.get(pr['indices']).astype(int).reshape(-1, 3); UV = g.get(at['TEXCOORD_0']).astype(float); UV = UV / 65535 if UV.max() > 2 else UV
    c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); t = unit(c); a = np.linalg.norm(c, axis=1); m = P[F].mean(1); uv = UV[F].mean(1); top = P[:, 1].max() - .33
    # (back to back with its own outside: within 15 mm, facing the other way, at the same place in the picture)
    d, j = cKDTree(m).query(m, 40, distance_upper_bound=.03); ok = np.isfinite(d); j = np.where(ok, j, 0); e = m[j] - m[:, None]; back = (e * t[:, None]).sum(2); two = (ok & ((t[j] * t[:, None]).sum(2) < -.3) & (back < .001) & (back > -.015) & (np.linalg.norm(e - back[..., None] * t[:, None], axis=2) < .02) & (np.linalg.norm(uv[j] - uv[:, None], axis=2) < .02)).any(1)
    # (and of the two the one that faces the middle of the limb it's round: a sleeve's along x, a leg's and the shirt's up y)
    arm, leg = (np.abs(m[:, 0]) > .2) & (m[:, 1] > top - .35), m[:, 1] < .47 * P[:, 1].max(); mid = np.zeros_like(m)
    for s in (-1, 1):
        for q, ax, step in ((arm & (m[:, 0] * s > 0), 0, .03), (leg & (m[:, 0] * s > 0), 1, .04)):
            for h in np.unique(np.floor(m[q, ax] / step)): r = q & (np.floor(m[:, ax] / step) == h); mid[r] = (m[r] * a[r, None]).sum(0) / a[r].sum()
    q = ~arm & ~leg
    for h in np.unique(np.floor(m[q, 1] / .04)): r = q & (np.floor(m[:, 1] / .04) == h); mid[r] = [0, 0, (m[r, 2].min() + m[r, 2].max()) / 2]
    way = mid - m; way[arm, 0] = 0; way[~arm, 1] = 0; face = (unit(way) * t).sum(1)
    # (on a sleeve or a leg anything that faces the limb with cloth facing out within 5 cm behind it is the inside of it, whatever its colour: skin faces out. And the small rings that close a sleeve or a short leg a little way in, as lit.py finds them)
    d, j = cKDTree(m).query(m, 160, distance_upper_bound=.05); ok = np.isfinite(d); j = np.where(ok, j, 0); e = m[j] - m[:, None]; back = (e * t[:, None]).sum(2); under = (ok & ((t[j] * t[:, None]).sum(2) < -.5) & (back < .001) & (np.linalg.norm(e - back[..., None] * t[:, None], axis=2) < .015)).any(1)
    sees = np.zeros(len(F), bool); A3, E1, E2 = P[F[:, 0]], P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; tree = cKDTree(m)      # (what it looks straight at is that same limb, within 9 cm: one thigh's cloth faces the other's too)
    for i in np.flatnonzero((arm | leg) & (face > .1) & under):
        q = np.array(tree.query_ball_point(m[i] + t[i] * .045, .075)); q = q[q != i]; h = np.cross(t[i], E2[q]); det = (E1[q] * h).sum(1); det = np.where(np.abs(det) < 1e-14, 1, det); o = m[i] + t[i] * 5e-4 - A3[q]; u = (o * h).sum(1) / det; k9 = np.cross(o, E1[q]); v = (k9 @ t[i]) / det; r = (E2[q] * k9).sum(1) / det; hit = (u > 0) & (v > 0) & (u + v < 1) & (r > 0) & (r < .09)
        if hit.any(): at9 = m[i] + t[i] * r[hit].min(); sees[i] = at9[0] * m[i, 0] > 0 and abs(at9[0]) > .008
    V = np.unique(np.round(P * 5e3).astype(int), axis=0, return_inverse=True)[1].ravel()[F]; L = connected_components(csr_matrix((np.ones(2 * len(V)), (V[:, :2].T.ravel(), V[:, 1:].T.ravel())), (V.max() + 1,) * 2), directed=False)[1][V[:, 0]]; ring = np.zeros(len(F), bool); ys = P[:, 1].max()
    for l, num in zip(*np.unique(L, return_counts=True)):
        if not 20 <= num <= 160: continue
        q = np.flatnonzero(L == l); c9, z9 = m[q].mean(0), np.ptp(m[q], axis=0)
        if (.15 < abs(c9[0]) < .5 and c9[1] > .6 * ys and min(z9[1:]) > .05) or (.05 < abs(c9[0]) < .2 and .25 * ys < c9[1] < .47 * ys and min(z9[0], z9[2]) > .09): ring[q] = True
    inner = ((two & (face > .25) & (sees | (~arm & ~leg))) | ((arm | (leg & (m[:, 1] > .1 * ys))) & (face > .1) & under & sees) | ring) & (m[:, 1] < top) & (np.abs(m[:, 0]) < .62)
    # (no odd ones out: a triangle alone among the other sort, by the three it's sewn to, goes with them)
    W9 = np.unique(np.round(P * 5e3).astype(int), axis=0, return_inverse=True)[1].ravel()[F]; e9 = np.sort(np.concatenate([W9[:, [0, 1]], W9[:, [1, 2]], W9[:, [2, 0]]]), 1); f9 = np.tile(np.arange(len(F)), 3); o9 = np.lexsort(e9.T); same = (e9[o9][1:] == e9[o9][:-1]).all(1); x9, y9 = f9[o9][1:][same], f9[o9][:-1][same]; can = (face > -.2) & (arm | leg)
    for _ in range(4): num = np.bincount(x9, inner[y9], len(F)) + np.bincount(y9, inner[x9], len(F)); inner = (inner & (num > 1)) | (~inner & can & (num > 1) & under)
    full = inner
    im = np.asarray(load.image(g, G['textures'][G['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).convert('RGB')).astype(float) / 255; H, W = im.shape[:2]; k = 9; av = np.stack([uniform_filter(im[..., q], k) for q in range(3)], 2); sq = np.stack([uniform_filter(im[..., q] ** 2, k) for q in range(3)], 2); rough = np.sqrt(np.maximum(sq - av ** 2, 0)).max(2); msg = []; spot = np.full((len(F), 2), -1, int)
    for name, z in (('sleeves', arm), ('legs', leg), ('the rest', ~arm & ~leg)):
        z = z.astype(bool); pts = np.unique(F[z & full]); 
        if not len(pts): continue
        col = np.median(im[(UV[pts, 1] * H).astype(int).clip(0, H - 1), (UV[pts, 0] * W).astype(int).clip(0, W - 1)], 0); want = col * (.34 if col.max() > .5 else .45 if col.max() > .2 else .8); off = np.abs(av - want).sum(2) + 3 * rough; off[:k], off[-k:], off[:, :k], off[:, -k:] = 9, 9, 9, 9; y, x = np.unravel_index(off.argmin(), off.shape); spot[z & full] = np.round(np.array([(x + .5) / W, (y + .5) / H]) * 65535).astype(int); msg.append(f'{name} {int((z & full).sum())} triangles, {np.round(255 * col).astype(int).tolist()} to {np.round(255 * av[y, x]).astype(int).tolist()}')
    print(who, '; '.join(msg), f'({int(ring.sum())} of them rings)')
    if '--try' in sys.argv: continue
    # (written as sew.py does: the inside's own copy of each of its points, and any nobody uses any more taken out)
    B = bytes(b[28 + n:]); ac, bv = G['accessors'], G['bufferViews']; T = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def raw(i): a9 = ac[i]; return np.frombuffer(B, T[a9['componentType']], a9['count'] * K[a9['type']], bv[a9['bufferView']].get('byteOffset', 0) + a9.get('byteOffset', 0)).reshape(a9['count'], -1).copy()
    A = {k: raw(i) for k, i in at.items()}; assert A['TEXCOORD_0'].dtype == np.dtype('<u2'); I = F.copy(); key, inv = np.unique(np.c_[F[full].ravel(), np.repeat(spot[full], 3, 0)], axis=0, return_inverse=True); I[full] = len(P) + inv.ravel().reshape(-1, 3); A = {k: np.r_[v, v[key[:, 0]]] for k, v in A.items()}; A['TEXCOORD_0'][len(P):] = key[:, 1:]
    used, I = np.unique(I.ravel(), return_inverse=True); A = {k: v[used] for k, v in A.items()}; assert len(used) < 65536; swap = {ac[i]['bufferView']: (i, A[k]) for k, i in at.items()}; swap[ac[pr['indices']]['bufferView']] = (pr['indices'], I.ravel().astype(T[ac[pr['indices']]['componentType']])[:, None]); out = b''
    for q, v in enumerate(bv):
        o = v.get('byteOffset', 0); d = B[o:o + v['byteLength']]
        if q in swap: i, x = swap[q]; d = x.tobytes(); ac[i]['count'] = len(x)
        out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); G['buffers'][0]['byteLength'] = len(out); J = json.dumps(G, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4)
    open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + out); print(who, 'points', len(P), '->', len(used), 'bytes', len(b), '->', 28 + len(J) + len(out))
