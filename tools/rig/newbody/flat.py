#!/usr/bin/env python3
"""flat.py <who> [--try]: cloth with no picture of its own (each triangle took one of a few flat dots, all a little different, so it looked like cut glass) gets a small picture, one for each side of the body, filled in from the cloth round it. Harry's hoodie only, so far (the others' few are the linings of inner.py)"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body
from armskin import texels
from scipy.spatial import cKDTree
b = Body(sys.argv[1]); h, w = b.im.shape[:2]; tops, low, lo, hi, n = ends.garments(b); P, F = b.P, b.F; ext = np.ptp(b.U[F] * [w, h], 1).max(1); A = .5 * np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); m = P[F].mean(1); used = np.zeros((h, w), np.uint8); [cv2.fillConvexPoly(used, x, 1, shift=4) for x in np.round(b.U[F] * [w, h] * 16).astype(np.int32)]
for i in tops:
    for s in (1, -1):
        f = np.flatnonzero((b.part == i) & (ext < 3) & (A > 2e-5) & (m[:, 0] * s > 0))
        if len(f) < 20: continue
        q = P[F[f]][:, :, 1:].reshape(-1, 2); a, z = q.min(0), q.max(0); d = used.copy(); d[:3], d[-3:], d[:, :3], d[:, -3:] = 1, 1, 1, 1; d = cv2.distanceTransform(1 - d, cv2.DIST_C, 3); y, x = np.unravel_index(d.argmax(), d.shape); r = int(min(d[y, x] - 2, 30)); print(b.who, 'lr'[s < 0], len(f), 'triangles', round(float(A[f].sum()), 4), 'sq m, from', a.round(2), 'to', z.round(2), 'picture', 2 * r + 1)
        ok = np.flatnonzero((b.part == i) & (ext >= 3) & (m[:, 0] * s > .05) & (m[:, 1] > a[0] - .05) & (m[:, 1] < z[0] + .05)); ty, tx, tp = texels(b, ok); col = b.im[ty, tx].astype(float); base = np.median(col, 0); good = np.abs(col - base).max(1) < 30; tp, col = tp[good], col[good]; gy, gx = np.meshgrid(np.linspace(z[0], a[0], 2 * r - 1), np.linspace(a[1], z[1], 2 * r - 1), indexing='ij'); mid = np.array([np.median(P[F[f]][:, :, 0])])
        g = np.c_[np.full(gy.size, mid[0]), gy.ravel(), gx.ravel()]; ds, nb = cKDTree(tp[::7]).query(g, 600); k = np.exp(-((ds - ds[:, :1]) / .05) ** 2); new = ((k[:, :, None] * col[::7][nb]).sum(1) / k.sum(1)[:, None]).reshape(2 * r - 1, 2 * r - 1, 3); new = cv2.copyMakeBorder(new, 1, 1, 1, 1, cv2.BORDER_REPLICATE); b.im[y - r:y + r + 1, x - r:x + r + 1] = new.clip(0, 255).astype(np.uint8); used[y - r - 1:y + r + 2, x - r - 1:x + r + 2] = 1; H, W = b.nm.shape[:2]; b.nm[int((y - r) * H / h):int((y + r + 1) * H / h), int((x - r) * W / w):int((x + r + 1) * W / w)] = [128, 128, 255]
        v = np.unique(F[f]); to = np.full(len(b.P), -1); to[v] = len(b.P) + np.arange(len(v)); F[f] = to[F[f]]; t = (b.P[v][:, 1:] - a) / (z - a); U = np.c_[x - r + 1.5 + t[:, 1] * (2 * r - 2), y + r - .5 - t[:, 0] * (2 * r - 2)] / [w, h]; b.P, b.N, b.U, b.J, b.W = np.r_[b.P, b.P[v]], np.r_[b.N, b.N[v]], np.r_[b.U, U], np.r_[b.J, b.J[v]], np.r_[b.W, b.W[v]]; P = b.P
if '--try' not in sys.argv: b.save('flat')
