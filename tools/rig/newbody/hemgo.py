#!/usr/bin/env python3
"""hemgo.py <who,...> [--wide=.05] [--times=8] [--up=.14] [--try]: how the bottom of a top shares its movement between the hips and the legs, evened out round the body, so the hem stays one line when they sit (Noah's hung down in the middle at the back). Fades out --up metres above the hem; nothing moves in the plain stance. holds.mjs and lods.mjs after it"""
import sys, numpy as np
import mend, ends
from mend import Body
from scipy.spatial import cKDTree
opt = lambda k, d: next((float(a.split('=')[1]) for a in sys.argv if a.startswith(k + '=')), d); WIDE, TIMES, UP = opt('--wide', .05), int(opt('--times', 8)), opt('--up', .14)
for who in sys.argv[1].split(','):
    b = Body(who); tops, low, lo, hi, n = ends.garments(b); pt = np.zeros(len(b.P), int); pt[b.F] = b.part[:, None]
    for i in tops:
        on = np.flatnonzero((pt == i) & (b.P[:, 1] < lo[i, 1] + UP * 1.5) & (np.abs(b.P[:, 0]) < .3)); Q, first, back = np.unique(b.W0[on], return_index=True, return_inverse=True); W = b.full(on[first]); use = np.flatnonzero(W.sum(0) > 1e-6); W = W[:, use]; p = b.Q[Q]; t = np.clip((lo[i, 1] + UP - p[:, 1]) / (UP * .6), 0, 1); m = (t * t * (3 - 2 * t))[:, None]; was = W.copy()
        d, nb = cKDTree(p * [1, .7, 1]).query(p * [1, .7, 1], min(160, len(p))); g = np.exp(-(d / WIDE) ** 2 / 2); g /= g.sum(1, keepdims=True)
        for _ in range(TIMES): W = W + m * (np.einsum('ij,ijk->ik', g, W[nb]) - W)
        f = np.zeros((len(on), b.J.max() + 1)); f[:, use] = W[back]; b.bones(f, on); print(who, 'part', i, 'points', len(on), 'changed by', round(float(np.abs(W - was).sum(1).max() / 2), 2))
    if '--try' not in sys.argv: b.save('hemgo')
