#!/usr/bin/env python3
"""iron.py <who> <x,y,z,r[;x,y,z,r...]> [--both] [--times=20] [--paint=1] [--part=i] [--try]: a crumpled, smeared place in the cloth ironed flat: the points within r metres of a place (T-pose, metres; --both does the other side too) eased towards their neighbours, the light worked out again, and the colour there made the even colour of the cloth round it. Fades out towards r. Whole garments only, never skin; cloth edges stay where they are"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body, unit
from armskin import texels
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix, diags
opt = lambda k, d: next((a.split('=')[1] for a in sys.argv if a.startswith(k + '=')), d); step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def iron(b, i, c, r, times, paint):
    tri = np.flatnonzero((b.part == i) & (np.linalg.norm(b.P[b.F].mean(1) - c, axis=1) < r * 1.6)); t = b.T[tri]; e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; n = len(b.Q); A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); A.data[:] = 1; deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); A = diags(1 / deg) @ A
    m = step((r - np.linalg.norm(b.Q - c, axis=1)) / (r * .5)); inside = np.zeros(n, bool); inside[np.unique(t)] = True; m *= inside; m[np.unique(b.open_edges(tri))] = 0; was = b.Q.copy(); Q = b.Q
    for _ in range(times): Q = Q + .6 * m[:, None] * (A @ Q - Q); Q = Q - .0 * m[:, None] * (A @ Q - Q)
    d = Q - was; b.Q = Q; on = np.unique(b.F[tri]); b.P[on] += d[b.W0[on]]; f = b.F[tri]; fn = np.cross(b.P[f[:, 1]] - b.P[f[:, 0]], b.P[f[:, 2]] - b.P[f[:, 0]]); flip = np.sign((fn * b.N[f].sum(1)).sum(1)); N = np.zeros((n, 3))
    for k in range(3): np.add.at(N, t[:, k], fn * flip[:, None])
    for _ in range(2): N = unit(unit(N) + m[:, None] * (A @ unit(N)))
    w = m[b.W0[on]][:, None]; w = step(w * 2); b.N[on] = unit(b.N[on] * (1 - w) + unit(N)[b.W0[on]] * w); print('   ', np.round(c, 3).tolist(), 'points', int((m > 0).sum()), 'moved up to', round(float(np.linalg.norm(d, axis=1).max()) * 1000, 1), 'mm')
    if paint:
        y, x, p = texels(b, tri); mm = step((r - np.linalg.norm(p - c, axis=1)) / (r * .4)) * paint; col = b.im[y, x].astype(float); pick = np.random.default_rng(1).choice(len(p), min(len(p), 20000), replace=False); q, qc = p[pick], col[pick]; L = qc.mean(1); good = (np.abs(L - np.median(L)) < 1.2 * np.std(L)) & (mm[pick] < .9); q, qc = q[good], qc[good]; go = np.flatnonzero(mm > 0); ds, nb = cKDTree(q).query(p[go], 400); g = np.exp(-((ds - ds[:, :1]) / .03) ** 2); new = (g[:, :, None] * qc[nb]).sum(1) / g.sum(1)[:, None]
        mm = mm[go][:, None]; y, x = y[go], x[go]; grain = (col[go] - cv2.GaussianBlur(b.im.astype(np.float32), (0, 0), 3)[y, x]).clip(-6, 6) * .5; b.im[y, x] = np.clip(col[go] * (1 - mm) + (new + grain) * mm, 0, 255).astype(np.uint8); H, W = b.nm.shape[:2]; yy, xx = y * H // b.im.shape[0], x * W // b.im.shape[1]; b.nm[yy, xx] = np.clip(b.nm[yy, xx] * (1 - mm) + np.array([128, 128, 255]) * mm, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    b = Body(sys.argv[1]); tops, low, lo, hi, n = ends.garments(b); cloth = [int(opt('--part', -1))] if opt('--part', '') else list(tops) + list(low); print(b.who, [(int(i), int(n[i])) for i in list(tops) + list(low)])
    for s in sys.argv[2].split(';'):
        x, y, z, r = map(float, s.split(','))
        for c in ([np.array([x, y, z]), np.array([-x, y, z])] if '--both' in sys.argv else [np.array([x, y, z])]):
            for i in cloth:
                if ((np.linalg.norm(b.P[b.F].mean(1) - c, axis=1) < r) & (b.part == i)).sum() > 20: iron(b, i, c, r, int(opt('--times', 20)), float(opt('--paint', 1)))
    if '--try' not in sys.argv: b.save('iron')
