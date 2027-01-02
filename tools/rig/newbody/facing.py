#!/usr/bin/env python3
"""facing.py <who,...> [--try]: corners lit from behind put right on a finished assets/squad/<who>_body.glb. Where cloth turns in at an edge one point served both sides, with the inside's light: the outside's triangles beside it went dark (the 'notches' in Chloe's sleeves, teeth along hems). Each corner whose light faces away from its own triangle looks at another point in the same place that faces the right way, or gets a copy of its own. The head's left"""
import sys, numpy as np
from mend import Body, unit
for who in sys.argv[1].split(','):
    b = Body(who); c = np.cross(b.P[b.F[:, 1]] - b.P[b.F[:, 0]], b.P[b.F[:, 2]] - b.P[b.F[:, 0]]); L = np.linalg.norm(c, axis=1); u = unit(c); d = (b.N[b.F] * u[:, None]).sum(2); top = b.rig['joints']['shoulder'][1] + .06 * b.P[:, 1].max(); head = b.part == np.bincount(b.part[b.P[b.F[:, 0], 1] > .9 * b.P[:, 1].max()]).argmax(); hand = np.abs(b.P[b.F[:, 0], 0]) > .6
    bad = (d < -.05) & (L > 1e-9)[:, None] & ~head[:, None] & ~(hand & np.isin(b.part, b.part[hand]))[:, None]; bad &= (d > .3).any(1)[:, None]; t, k = np.nonzero(bad)      # (a triangle with all three corners the other way is a crumple in the cloth, and the smooth light over it hides it)
    print(who, len(t), 'corners of', len(np.unique(t)), 'triangles,', round(float(L[np.unique(t)].sum() / 2 * 1e4), 1), 'cm2')
    if '--try' in sys.argv or not len(t): continue
    at = {}; [at.setdefault(w, []).append(i) for i, w in enumerate(b.W0)]; tri = {}; [tri.setdefault(b.W0[v], []).append(i) for i, f in enumerate(b.F) for v in f]; new = {}; P, N, U, J, W = [], [], [], [], []; n = len(b.P); used = 0
    for i, q in zip(t, k):
        v = b.F[i, q]; w = b.W0[v]; near = np.array(tri[w]); ok = (u[near] @ u[i] > .35) & (b.part[near] == b.part[i]); r = unit(c[near][ok].sum(0))
        if ok.sum() < 2 or L[near][ok].sum() < .2 * L[near].sum(): continue
        o = [x for x in at[w] if b.N[x] @ r > .85 and np.abs(b.U[x] - b.U[v]).max() < .0008]
        if o: b.F[i, q] = o[0]; used += 1; continue
        key = (v, *np.round(r * 2).astype(int))
        if key not in new: new[key] = n + len(P); P.append(b.P[v]); N.append(r); U.append(b.U[v]); J.append(b.J[v]); W.append(b.W[v])
        b.F[i, q] = new[key]
    if P: b.P, b.N, b.U, b.J, b.W = (np.r_[x, np.array(y)] for x, y in ((b.P, P), (b.N, N), (b.U, U), (b.J, J), (b.W, W)))
    print('   ', used, 'turned to a point already there;', len(P), 'copies'); b.save('facing')
