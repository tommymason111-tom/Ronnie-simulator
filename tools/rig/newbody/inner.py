#!/usr/bin/env python3
"""inner.py <who,...> [--try] [--only=sleeve,leg]: the insides of short sleeves and shorts' legs made again as ONE closed piece, on a finished assets/squad/<who>_body.glb. They were a turn-in of 3 cm and one or two loose rings further up, so slits and scraps opened between them as a knee or an arm came up. Now: the garment's own cloth all stays (what's turned in only takes the colour of the cloth in shade), the loose rings go, and one closed piece runs from just inside the edge, up, and in under the skin. It goes with the cloth at the edge and with the limb at the top. After ends.py and facing.py; holds.mjs and lods.mjs after it"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body, unit
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
NB = 72
def spot(b, want):      # (a small flat square of exactly that colour, painted where nobody's picture is used: the middle of it)
    h, w = b.im.shape[:2]
    if not hasattr(b, 'free'):
        m = np.zeros((h, w), np.uint8); q = np.round(b.U[b.F] * [w, h] * 16).astype(np.int32); [cv2.fillConvexPoly(m, x, 1, shift=4) for x in q]; b.free = m; b.spots = {}
    want = np.round(want).astype(int); key = tuple(want // 4)
    if key not in b.spots:
        m = b.free.copy(); m[:4], m[-4:], m[:, :4], m[:, -4:] = 1, 1, 1, 1; d = cv2.distanceTransform(1 - m, cv2.DIST_C, 3); y, x = np.unravel_index(d.argmax(), d.shape); r = int(min(d[y, x] - 2, 12)); assert r >= 5, ('no room in the picture', d.max())
        b.im[y - r:y + r + 1, x - r:x + r + 1] = want; H, W2 = b.nm.shape[:2]; fy, fx = H / h, W2 / w; b.nm[int((y - r) * fy):int((y + r + 1) * fy), int((x - r) * fx):int((x + r + 1) * fx)] = [128, 128, 255]; b.free[y - r - 1:y + r + 2, x - r - 1:x + r + 2] = 1; b.spots[key] = np.array([(x + .5) / w, (y + .5) / h]), 1 / w, 1 / h
    return b.spots[key]
def fill(Z):      # (gaps filled from the angles beside them)
    ok = np.isfinite(Z); i = np.arange(len(Z)); 
    return np.interp(i, np.r_[i[ok] - len(Z), i[ok], i[ok] + len(Z)], np.tile(Z[ok], 3)) if ok.any() else Z
def sees(b, tri, skin, way=1):      # (which of these triangles look straight at the limb: a ray from the front of each meets its skin)
    F, P = b.F, b.P; o = P[F[tri]].mean(1); nn = unit(b.N[F[tri]].sum(1)); g = unit(np.cross(P[F[tri, 1]] - P[F[tri, 0]], P[F[tri, 2]] - P[F[tri, 0]])); g *= np.where((g * nn).sum(1) < 0, -way, way)[:, None]; A = P[F[skin]]; e1, e2 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]; hit = np.zeros(len(tri), bool)
    for q in range(len(tri)):
        h = np.cross(g[q], e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); s = o[q] - A[:, 0]; u = (s * h).sum(1) / a; r = np.cross(s, e1); v = r @ g[q] / a; t = (e2 * r).sum(1) / a; hit[q] = ((u >= 0) & (v >= 0) & (u + v <= 1) & (t > -.002) & (t < .1)).any()
    return tri[hit]
BC = np.array([(i, j, 8 - i - j) for i in range(9) for j in range(9 - i)]) / 8.      # (points spread all over a triangle: the cloth's are big in places)
def line(b, axis, c, u, v, tri, G, lo, hi, most):      # (by angle: the nearest in the outside of the cloth comes, or the furthest out the skin does, between two depths)
    F = b.F[tri]; q = np.einsum('kc,tcd->ktd', BC, b.P[F]).reshape(-1, 3) - c; x, y = q @ u, q @ v; k = (np.degrees(np.arctan2(y, x)) % 360 * NB / 360).astype(int) % NB; s = q @ axis - G[k]; z = (s > lo) & (s < hi); k = k[z]; r = np.hypot(x, y)[z]; R = np.full(NB, -9. if most else 9.); (np.maximum if most else np.minimum).at(R, k, r); R[np.abs(R) > 8] = np.nan; return fill(R) if np.isfinite(R).sum() > NB / 4 else None
def one(b, name, i, rings, c, axis, skin, deep):
    axis = np.array(axis, float); c = np.array(c, float); u = unit(np.cross(axis, [0, 0, 1.]) if abs(axis[2]) < .9 else np.array([1., 0, 0])); v = np.cross(axis, u); P, F = b.P, b.F; n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); m = P[F].mean(1) - c; s = m @ axis; rad = m - np.outer(s, axis); face = (unit(n) * unit(rad)).sum(1); near = lambda p: np.degrees(np.arctan2((p - c) @ v, (p - c) @ u)) % 360; side = m[:, 0] * (c[0] or 1) > -abs(c[0]) * 9 if False else np.hypot(m @ u, m @ v) < .2
    if not hasattr(b, 'sway'):      # (which leg or arm each triangle goes with, by its bones: the two legs' cloth overlaps in the middle)
        nj = b.J.max() + 1; wx, w1 = np.zeros(nj), np.zeros(nj); np.add.at(wx, b.J, b.W * P[:, :1]); np.add.at(w1, b.J, b.W); b.sway = ((np.clip(wx / np.maximum(w1, 1e-9) / .03, -1, 1)[b.J] * b.W).sum(1))[F].mean(1)
    mine = b.sway * np.sign(c[0]) > (0 if abs(axis[1]) > .5 else -.3)
    cloth = (b.part == i) & side & (s > -.13) & mine; k = (np.degrees(np.arctan2(m @ v, m @ u)) % 360 * NB / 360).astype(int) % NB; q = P[np.unique(F[cloth & (face > .25)])] - c; kq = (np.degrees(np.arctan2(q @ v, q @ u)) % 360 * NB / 360).astype(int) % NB; G = np.full(NB, -9.); np.maximum.at(G, kq, q @ axis); G[G < -1] = np.nan; G = fill(G); G = np.array([np.median(np.take(G, range(a - 3, a + 4), mode='wrap')) for a in range(NB)])
    R = line(b, axis, c, u, v, np.flatnonzero(cloth & (face > .25)), G, -.06, .02, True); rr9 = np.hypot(m @ u, m @ v); dd = s - G[k]; old = np.zeros(len(F), bool)
    look = np.zeros(len(F), bool); look[sees(b, np.flatnonzero(cloth & (dd > -.055) & (dd < .02)), skin)] = True; limbs = np.flatnonzero(np.isin(b.part, np.unique(b.part[skin])) & (np.abs(P[F][:, :, 1].mean(1) - c[1]) < .12)) if abs(axis[1]) > .5 else []
    if len(limbs): x = np.flatnonzero(cloth & (dd > -.06) & (dd < .02)); own = np.zeros(len(F), bool); own[sees(b, x, limbs, -1)] = True; own &= (F >= 0).all(1)      # (the other leg's outside looks at this one too: but it has a leg behind it)
    else: own = np.zeros(len(F), bool)
    for a9, z9 in ((-.014, .02), (-.034, -.008), (-.058, -.028)):
        r9 = line(b, axis, c, u, v, np.flatnonzero(cloth & (face > .25)), G, a9 - .004, z9, True)
        if r9 is not None: old |= cloth & (dd > a9) & (dd < z9) & (rr9 < r9[k] - .0015) & ((face < -.15) | look) & ~own
    if abs(axis[0]) > .5: old |= look & (face < .1)
    E3 = np.sort(np.r_[b.T[:, :2], b.T[:, 1:], b.T[:, [2, 0]]], 1); _, ei = np.unique(E3, axis=0, return_inverse=True); ei = ei.ravel(); of3 = np.tile(np.arange(len(F)), 3); near3 = np.isin(of3, np.flatnonzero(cloth))
    for _ in range(3):      # (one on its own goes with those beside it)
        on = np.bincount(ei[near3], old[of3[near3]], ei.max() + 1); al = np.bincount(ei[near3], minlength=ei.max() + 1); x = np.zeros(len(F)); y = np.zeros(len(F)); np.add.at(x, of3[near3], (on[ei] - old[of3])[near3]); np.add.at(y, of3[near3], (al[ei] - 1)[near3]); old = np.where(x > y * .6, True, np.where(x < y * .4, False, old)) & cloth & (dd < .02) & ~own & (face < .3) & (dd > (-.02 if abs(axis[1]) > .5 else -1))
    drop = np.isin(b.part, rings) & side; keep = cloth & ~drop; sg = np.sign(c[0]) or 1; body = np.flatnonzero(keep); col = np.median(b.col(F[np.flatnonzero(keep & (face > .25) & (dd > -.05))]), 0)
    want = col * ((.62 if np.ptp(col) < 24 else .5) if col.max() > 128 else .55 if col.max() > 51 else .8); uv, du, dv = spot(b, want); N = 32; an = np.arange(N) * 360 / N; ring = lambda Z: np.interp(an, np.arange(NB + 1) * 360 / NB, np.r_[Z, Z[0]])
    depth = [-.004, -.016, -.034, -deep]; rows = []; gs = ring(G)
    for q, d in enumerate(depth):
        last = q == 3; Ri = line(b, axis, c, u, v, body, G, d - .006, d + .004 if q == 0 else d + .01, False); Rs = line(b, axis, c, u, v, skin, G, d - .006, d + .03, True) if last else None
        if last and Rs is None: print('   ', name, 'no skin at', d); return None
        Ri = np.minimum.reduce([np.roll(Ri, x) for x in range(-q, q + 1)]) if Ri is not None else None; r = ring(Ri) - (.0004, .003, .008, .014)[q] if Ri is not None else rows[-1][1]; r = np.minimum(r, rows[-1][1]) if q else r
        if last: r = np.minimum(ring(Rs) - .006, r)
        r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4 if q else r; p = c + np.outer(gs + d, axis) + r[:, None] * (np.cos(np.radians(an))[:, None] * u + np.sin(np.radians(an))[:, None] * v)
        if abs(axis[1]) > .5: p[:, 0] = np.maximum(p[:, 0] * sg, .003) * sg
        rows.append((p, r))
    base = len(P); X = np.concatenate([p for p, _ in rows]); i0 = np.arange(N); i1 = (i0 + 1) % N; T = np.concatenate([np.r_[np.c_[q * N + i0, q * N + i1, q * N + N + i1], np.c_[q * N + i0, q * N + N + i1, q * N + N + i0]] for q in range(3)])
    nn = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); mm = X[T].mean(1) - c; mm -= np.outer(mm @ axis, axis)
    if (nn * mm).sum() > 0: T = T[:, ::-1]; nn = -nn
    NN = np.zeros_like(X); [np.add.at(NN, T[:, k], nn) for k in range(3)]; NN = unit(NN); A = np.radians(np.tile(an, 4)); UU = uv + np.c_[np.cos(A) * 2 * du, np.sin(A) * 2 * dv]
    J, Wt = np.zeros((len(X), 4), int), np.zeros((len(X), 4)); sp = np.unique(F[skin]); ws = sp[cKDTree(P[sp]).query(rows[3][0])[1]]; sure = keep & (face > .2)
    for q in range(4):      # (each row goes as the cloth just outside it does)
        et = np.flatnonzero(sure & (np.abs(dd - depth[q]) < .03)); es = np.einsum('kc,tcd->ktd', BC, P[F[et]]).reshape(-1, 3); th = np.degrees(np.arctan2((es - c) @ v, (es - c) @ u)); d9 = np.abs((an[:, None] - th[None] + 180) % 360 - 180); hh = (es - c) @ axis - ring(G)[((th % 360) * N / 360).astype(int) % N] - depth[q]; w9 = np.exp(-(d9 / 5) ** 2 / 2 - (hh / .006) ** 2 / 2) + 1e-12
        f9 = (w9 / w9.sum(1, keepdims=True)) @ np.einsum('kc,tcd->ktd', BC, b.full(F[et].ravel()).reshape(len(et), 3, -1)).reshape(len(es), -1); j9 = np.argsort(-f9, 1)[:, :4]; x9 = np.take_along_axis(f9, j9, 1); x9 /= x9.sum(1, keepdims=True); J[q * N:q * N + N], Wt[q * N:q * N + N] = np.where(x9 > 0, j9, 0), x9
    if abs(axis[0]) > .5: J[3 * N:], Wt[3 * N:] = b.J[ws], b.W[ws]
    print(f'    {name}: {int(drop.sum())} loose triangles out, {len(T)} in, {int(old.sum())} turned in and shaded; {col.astype(int).tolist()} in shade {want.astype(int).tolist()}'); return drop, X, NN, UU, J, Wt, T + base, old, uv, np.array([du, dv])
if __name__ == '__main__':
    only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), ['sleeve', 'leg'])
    for who in sys.argv[1].split(','):
        b = Body(who); tops, low, lo, hi, n = ends.garments(b); h = b.P[:, 1].max(); print(who); SH = b.rig['joints']['shoulder']; m = b.P[b.F].mean(1); size = hi - lo; jobs = []; cloth = set(tops) | set(low)
        small = lambda j: 20 <= n[j] <= 400 and j not in cloth
        for i in tops:
            for s in (1, -1):
                x = hi[i, 0] if s > 0 else -lo[i, 0]
                if 'sleeve' not in only or x < SH[0] + .03 or x > .5 or (who == 'tommy' and lo[i, 1] < .88): continue
                rings = [j for j in range(len(n)) if small(j) and (lo[j, 0] if s > 0 else -hi[j, 0]) > x - .13 and (hi[j, 0] if s > 0 else -lo[j, 0]) < x + .01 and min(size[j, 1:]) > .06]; e = np.unique(b.F[(b.part == i) & (m[:, 0] * s > x - .03)]); arm = [j for j in range(len(n)) if (hi[j, 0] if s > 0 else -lo[j, 0]) > x + .15 and j not in cloth and n[j] > 800]
                jobs.append((f"sleeve {'lr'[s < 0]}", i, rings, [s * x, *((b.P[e, 1:].min(0) + b.P[e, 1:].max(0)) / 2)], [s, 0, 0], np.flatnonzero(np.isin(b.part, arm) & (m[:, 0] * s < x + .05) & (m[:, 0] * s > .05)), .045))
        for i in low:
            if 'leg' not in only or lo[i, 1] < .16 * h: continue
            for s in (1, -1):
                rings = [j for j in range(len(n)) if small(j) and lo[j, 1] > lo[i, 1] - .01 and lo[j, 1] < lo[i, 1] + .14 and (lo[j, 0] + hi[j, 0]) * s > .05 and size[j, 0] > .09 and size[j, 1] < .12]; e = np.unique(b.F[(b.part == i) & (m[:, 0] * s > 0) & (m[:, 1] < lo[i, 1] + .03)]); leg = [j for j in range(len(n)) if n[j] > 300 and j not in cloth and lo[j, 1] < lo[i, 1] - .15 and hi[j, 1] > lo[i, 1]]
                jobs.append((f"leg {'lr'[s < 0]}", i, rings, [(b.P[e, 0].min() + b.P[e, 0].max()) / 2, lo[i, 1], (b.P[e, 2].min() + b.P[e, 2].max()) / 2], [0, -1, 0], np.flatnonzero(np.isin(b.part, leg) & (m[:, 0] * s > 0) & (m[:, 1] > lo[i, 1] - .06)), .048))
        gone = np.zeros(len(b.F), bool); add = []
        for name, i, rings, c, ax, skin, deep in jobs:
            r = one(b, name, i, rings, c, ax, skin, deep) or one(b, name, i, rings, c, ax, skin, deep * .7)
            if r: gone |= r[0]; add.append(r[1:])
        if '--try' in sys.argv or not add: continue
        N0 = len(b.P); F = []
        for X, NN, UU, J, W, T, old, uv, px in add: F.append(T - N0 + len(b.P)); b.P, b.N, b.U, b.J, b.W = np.r_[b.P, X], np.r_[b.N, NN], np.r_[b.U, UU], np.r_[b.J, J], np.r_[b.W, W]
        for X, NN, UU, J, W, T, old, uv, px in add:      # (the turned-in cloth: the same points again, in the shade's colour)
            i = np.unique(b.F[old]); new = np.full(len(b.P), -1); new[i] = len(b.P) + np.arange(len(i)); q = b.P[i] - b.P[i].mean(0); q /= max(np.abs(q).max(), 1e-9); b.F[old] = new[b.F[old]]; b.P, b.N, b.U, b.J, b.W = np.r_[b.P, b.P[i]], np.r_[b.N, b.N[i]], np.r_[b.U, uv + q[:, [0 if abs(q[:, 0]).max() > .3 else 1, 2]] * 3 * px], np.r_[b.J, b.J[i]], np.r_[b.W, b.W[i]]
        print('   triangles', len(b.F), '->', (~gone).sum() + sum(len(f) for f in F)); b.F = np.concatenate([b.F[~gone]] + F); b.save('inner')
