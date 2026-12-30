# SOMEBODY'S OWN HAND MEASURED, AND THE REAL HAND MADE THEIR SIZE: handpose.py's template turned, bent, stretched and thickened until it lies on their scan (each finger's length
# and thickness, the palm's length, width and depth, the thumb), then the palm, back and wrist drawn onto the scan's own broad form. What the scan has wrong (fingers melted together, lumps, no nails) isn't copied.
import numpy as np, skin, handpose as H
from geo import *
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
D = H.DIG; SH = ['palm_long', 'palm_wide', 'palm_deep'] + [d + '_long' for d in D] + ['finger_thick', 'thumb_thick', 'little_thick']
ANG = [('thumb', k) for k in ('out', 'forward', 'turn', 'knuckle', 'end')] + [(d, k) for d in H.FING for k in ('spread', 'knuckle', 'middle')] + [('wrist', 'bend'), ('wrist', 'side')]
def shaped(T, B, s):
    """the template's joints and each bone's stretch for the sizes s"""
    J, G = {}, {'hand': V3(s['palm_long'], s['palm_wide'], s['palm_deep']), 'fore': V3(1, s['palm_wide'] ** .5 * 1., s['palm_deep'])}
    for d in D:
        p = T['J'][d]; q = [p[0] * G['hand']]; g = s['thumb_thick'] if d == 'thumb' else s['finger_thick'] * (s['little_thick'] if d == 'little' else 1)
        for i in range(3): q.append(q[-1] + (p[i + 1] - p[i]) * s[d + '_long']); G[f'{d}{i + 1}'] = V3(s[d + '_long'], g, g)
        J[d] = np.array(q)
    return J, G
def carry(P, W, B, J, S, G):
    """points P moved by the bones: stretched along and across each one as it stands in the template, then turned"""
    o = np.zeros_like(P)
    for k, i in H.K.items():
        w = W[:, i:i + 1]
        if k in ('fore', 'hand'): o += w * ((P * G[k]) @ S[k][0].T + S[k][1])
        else: o += w * ((((P - J[k[:-1]][int(k[-1]) - 1]) @ B[k]) * G[k]) @ S[k][0].T + S[k][1])
    return o
def fit(T, B, W, scan, start, tips, log=print, n=900):
    """scan: (points, faces) of their hand and wrist as a left hand; start: (wrist, along, palm); tips: {digit: point}. -> dict(sizes, angles, frame, where, off)"""
    P0, F0 = scan; N0 = skin.normals(P0, F0); rng = np.random.default_rng(1); a = np.linalg.norm(np.cross(P0[F0[:, 1]] - P0[F0[:, 0]], P0[F0[:, 2]] - P0[F0[:, 0]]), axis=1); f = rng.choice(len(F0), 9000, p=a / a.sum()); u = rng.dirichlet([1, 1, 1], 9000); sp = np.einsum('nk,nkj->nj', u, P0[F0[f]]); sn = unit(np.einsum('nk,nkj->nj', u, N0[F0[f]])); o0, x0, z0 = start; R0 = H.frame(x0, z0)
    A0 = H.angles(T, B); base = {('thumb', 'out'): 42, ('thumb', 'forward'): 14, ('thumb', 'turn'): 75, ('thumb', 'knuckle'): 0, ('thumb', 'end'): 10}; g0 = np.array([base.get(k, 0 if k[0] == 'wrist' else dict(spread=dict(index=4, middle=0, ring=-3, little=-8)[k[0]] if k[0] in H.FING else 0, knuckle=6, middle=6).get(k[1], 0)) for k in ANG], float)
    tree = cKDTree(np.c_[sp, sn * .012]); ix = rng.choice(len(T['P']), n, replace=False); ix = ix[T['P'][ix, 0] > -.035]; F = T['F']; keep = np.zeros(len(T['P']), bool); keep[ix] = 1; sc = rng.choice(9000, n, replace=False); d_ = list(D)
    def unpack(v):
        s = dict(zip(SH, np.exp(v[6:6 + len(SH)]))); g = v[6 + len(SH):] * 20 + g0; A = {d: dict(A0[d]) for d in D}; w = [0, 0]
        for k, x in zip(ANG, g):
            if k[0] == 'wrist': w[k[1] == 'side'] = x
            else: A[k[0]][k[1]] = x
        for d in H.FING: A[d]['end'] = A[d]['middle'] * .6
        return R0 @ rot([1, 0, 0], v[0] * 20) @ rot([0, 1, 0], v[1] * 20) @ rot([0, 0, 1], v[2] * 20), o0 + v[3:6] * .01, s, A, H.wristed(dict(bend=w[0], side=w[1]))
    def made(v, P, Wp):
        R, o, s, A, wr = unpack(v); J, G = shaped(T, B, s); S = H.solve(J, A, wr); return carry(P, Wp, B, T['J'], S, G) @ R.T + o, S, R, o
    small = np.unique(F[keep[F].any(1)]); mp = np.full(len(T['P']), -1); mp[small] = np.arange(len(small)); f1 = F[keep[F].any(1)]; f1 = mp[f1]; me = mp[ix]; Ps, Ws = T['P'][small], W[small]
    def res(v, k):
        Q, S, R, o = made(v, Ps, Ws); N = skin.normals(Q, f1); q, nq = Q[me], N[me]; _, i = tree.query(np.c_[q, nq * .012]); e = q - sp[i]; r1 = (e * sn[i]).sum(1) + 0; r1b = np.linalg.norm(e, axis=1) * .35; t2 = cKDTree(np.c_[q, nq * .012]); _, j = t2.query(np.c_[sp[sc], sn[sc] * .012]); e2 = sp[sc] - q[j]; r2 = (e2 * nq[j]).sum(1); r2 = np.where(sp[sc][:, 0] < o0[0] - .02, 0, r2); tp = np.concatenate([(S[d + '_tip'] @ R.T + o - tips[d]) for d in d_]) * k
        g = v[6:]; soft = lambda x: np.sign(x) * np.sqrt(2 * (np.sqrt(1 + (x / .003) ** 2) - 1)) * .003; return np.r_[soft(r1), soft(r1b), soft(r2), tp * 6, g * .012]
    v = np.zeros(6 + len(SH) + len(ANG))
    for k in (1.5, .7): r = least_squares(res, v, args=(k,), diff_step=2e-3, max_nfev=14); v = r.x
    R, o, s, A, wr = unpack(v); J, G = shaped(T, B, s); S = H.solve(J, A, wr); Q = carry(T['P'], W, B, T['J'], S, G) @ R.T + o; N = skin.normals(Q, F); dd, i = tree.query(np.c_[Q, N * .012]); off = np.abs(((Q - sp[i]) * sn[i]).sum(1)); log('how far off the scan, mm: middle %.1f, nine in ten %.1f' % (1000 * np.median(off), 1000 * np.percentile(off, 90)))
    return dict(sizes=s, angles=A, R=R, o=o, S=S, J=J, G=G, Q=Q, scan=(sp, sn), wrist=wr)
def own_shape(T, B, W, h, clip=.0045, soften=60):
    """the hand their size, as the template stands (bones B, joints h.J), its palm, back, thumb's ball and wrist drawn onto the scan's broad form"""
    P, F = T['P'], T['F']; Q, (sp, sn) = h['Q'], h['scan']; N = skin.normals(Q, F); tree = cKDTree(np.c_[sp, sn * .012]); _, i = tree.query(np.c_[Q, N * .012], k=6); e = ((sp[i] - Q[:, None]) * N[:, None]).sum(2); far = np.linalg.norm(sp[i] - Q[:, None], axis=2); e = np.where(far < .012, e, 0).mean(1); fin = np.maximum(T['fin'].sum(1), sstep_((T['thumb'] - .75) / .25)); w = 1 - H.sstep(fin / .8); e = np.clip(e, -clip, clip) * w; L = lap(len(P), F); u, c = skin.edge_count(F); ed = np.unique(u[c == 1])
    for _ in range(soften): e = e + .5 * (L @ e)
    S0 = {'fore': (np.eye(3), np.zeros(3)), 'hand': (np.eye(3), np.zeros(3))}
    for d in D:
        for k in (1, 2, 3): S0[f'{d}{k}'] = (B[f'{d}{k}'], h['J'][d][k - 1])
    P2 = carry(P, W, B, T['J'], S0, h['G']); n = skin.normals(P2, F); return P2 + e[:, None] * n, e
sstep_ = H.sstep
def measured(P, F, W, J, B):
    """a hand in numbers, mm: lengths along the bones, and at the middle of each bone how wide and how deep"""
    o = {}
    for d in D:
        o[d] = dict(bones=[round(1000 * float(np.linalg.norm(J[d][i + 1] - J[d][i])), 1) for i in range(3)], wide=[], deep=[]); w = sum(W[:, H.K[f'{d}{k}']] for k in (1, 2, 3)); on = (w > .6)[F].all(1)
        for i in range(3):
            R = B[f'{d}{i + 1}']; at = .75 if i == 0 else .5; p = J[d][i] + (J[d][i + 1] - J[d][i]) * at
            try: q = (section(P, F[on], p, R[:, 0]) - p) @ R; o[d]['wide'].append(round(1000 * float(np.ptp(q[:, 1])), 1)); o[d]['deep'].append(round(1000 * float(np.ptp(q[:, 2])), 1))
            except ValueError: o[d]['wide'].append(0); o[d]['deep'].append(0)
    return o
