#!/usr/bin/env python3
"""retake.py <who> <x,y,z,r[;...]> [--skin] [--hard] [--try]: the picture of a place (T-pose, metres) taken again straight from today's model (assets/squad/<who>_rig.glb stands in the same pose at the same size), for a loop, a button or a patch of hair that came out smeared. Slid by up to 15 mm to sit right against what's round it, toned to match, and faded out at r. --skin: skin too, not only cloth"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body, unit
from armskin import texels
from scipy.spatial import cKDTree
step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); who = sys.argv[1]; b, t = Body(who), Body(who, who + '_rig'); tops, low, *_ = ends.garments(b); ok = np.ones(len(b.F), bool) if '--skin' in sys.argv else np.isin(b.part, list(tops) + list(low))
if t.U.max() < .01: t.U *= 65535.      # (today's keeps its picture places as plain numbers)
def near(M, c, r, keep=None):
    m = M.P[M.F].mean(1); n = unit(np.cross(M.P[M.F[:, 1]] - M.P[M.F[:, 0]], M.P[M.F[:, 2]] - M.P[M.F[:, 0]])); n *= np.sign((n * M.N[M.F].sum(1)).sum(1))[:, None]; k = np.linalg.norm(m - c, axis=1) < r
    return np.flatnonzero(k & (keep if keep is not None else True))
for s in sys.argv[2].split(';'):
    x, y, z, r = map(float, s.split(',')); c = np.array([x, y, z]); ty, tx, tp = texels(b, near(b, c, r * 1.3, ok)); sy, sx, sp = texels(t, near(t, c, r * 1.3 + .03)); a, q = b.im[ty, tx].astype(float), t.im[sy, sx].astype(float); d = np.linalg.norm(tp - c, axis=1); ring = np.flatnonzero((d > r * .55) & (d < r * 1.25)); ring = ring[:: max(1, len(ring) // 3000)]; best = None; L = a[ring].mean(1)
    if '--skin' not in sys.argv:      # (today's outermost layer only, and only colours this cloth has round the place)
        ax = 2 if abs(z) > abs(x) * .8 else 0; oth = [k for k in range(3) if k != ax]; cell = np.floor(sp[:, oth] / .003).astype(int); cell = cell[:, 0] * 100003 + cell[:, 1]; out = sp[:, ax] * np.sign(c[ax]); _, ci = np.unique(cell, return_inverse=True); top9 = np.full(ci.max() + 1, -9.); np.maximum.at(top9, ci, out); k9 = (out > top9[ci] - .004) & (cKDTree(a[ring]).query(q)[0] < 16); sp, q = sp[k9], q[k9]; sq = np.ones(3); sq[ax] = .15
    else: sq = np.ones(3)
    T = cKDTree(sp * sq)
    for u in np.arange(-.015, .0151, .005):
        for v in np.arange(-.015, .0151, .005):
            for w in (-.012, 0, .012):
                o = np.array([u, v, w]) if abs(z) > abs(x) * .8 else np.array([w, v, u]); dd, i = T.query((tp[ring] + o) * sq); M = q[i].mean(1); e = 1 - np.corrcoef(L, M)[0, 1] + dd.mean() * 20
                if best is None or e < best[0]: best = e, o
    o = best[1]; go = np.flatnonzero(d < r); dd, i = T.query((tp[go] + o) * sq, k=3); new = q[i].mean(1); _, j = T.query((tp[ring] + o) * sq); tone = np.median(a[ring], 0) - np.median(q[j], 0); new += tone if '--skin' in sys.argv else tone * .7; m = step((r - d[go]) / (r * .3))[:, None]; b.im[ty[go], tx[go]] = np.clip(a[go] * (1 - m) + new * m, 0, 255).astype(np.uint8); print(who, s, 'slid', (o * 1000).tolist(), 'mm, match', round(best[0], 2), 'tone', tone.round().tolist(), 'dots', len(go))
if '--try' not in sys.argv: b.save('copy')
