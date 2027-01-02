#!/usr/bin/env python3
"""pits.py <who,...> [--from=-.02] [--to=.1] [--much=1] [--try]: under the arms, the side of the cloth went up with the arm, so a raised arm pulled it out to a point. Now it stays with the chest and the underside of the sleeve does the stretching, evenly from the pit outwards. Every layer there (cloth, lining, skin) goes by the same rule, so none comes through another. Nothing moves in the plain stance; the tops of the shoulders aren't touched. Once only on a body; holds.mjs and lods.mjs after it"""
import sys, numpy as np
import mend, ends
from mend import Body
from scipy.spatial import cKDTree
opt = lambda k, d: next((float(a.split('=')[1]) for a in sys.argv if a.startswith(k + '=')), d)
A, B, MUCH = opt('--from', -.02), opt('--to', .1), opt('--much', 1); step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
for who in sys.argv[1].split(','):
    b = Body(who); tops, low, lo, hi, n = ends.garments(b); SH = np.array(b.rig['joints']['shoulder'], float); pt = np.zeros(len(b.P), int); pt[b.F] = b.part[:, None]; top = np.isin(pt, tops); moved = 0
    for s in (1, -1):
        X = b.P * [s, 1, 1]; band = top & (np.abs(X[:, 0] - SH[0] - .0) < .08) & (X[:, 1] < SH[1]) & (X[:, 1] > SH[1] - .3) & (np.abs(X[:, 2] - SH[2]) < .05)
        xs = np.arange(SH[0] - .07, SH[0] + .07, .01); ys = np.array([X[band & (np.abs(X[:, 0] - x) < .012), 1].min(initial=9) for x in xs]); ok = ys < 9; dy = np.diff(ys[ok]); k = np.argmax(ys[ok] > SH[1] - .2) if (ys[ok] > SH[1] - .2).any() else 0; pit = np.array([xs[ok][k], ys[ok][k], SH[2]])
        nj = b.J.max() + 1; wx, w1 = np.zeros(nj), np.zeros(nj); np.add.at(wx, b.J, b.W * X[:, :1]); np.add.at(w1, b.J, b.W); arm = step((wx / np.maximum(w1, 1e-9) - SH[0] + .03) / .03)      # (the bones out from the shoulder)
        low_ = step((SH[1] - .02 - X[:, 1]) / .07); on = np.flatnonzero((X[:, 0] > pit[0] - .13) & (X[:, 0] < pit[0] + B) & (X[:, 1] < SH[1] - .02) & (X[:, 1] > pit[1] - .25) & (pt != 0)); W = b.full(on); a = W @ arm; keep = step((X[on, 0] - pit[0] - A) / (B - A)); want = a * (1 - low_[on]) + np.minimum(a, keep) * low_[on]; want = a + (want - a) * MUCH; ch = want < a - 1e-3
        on, W, a, want = on[ch], W[ch], a[ch], want[ch]; near = np.flatnonzero((X[:, 0] > pit[0] - .16) & (X[:, 0] < pit[0] + .06) & (X[:, 1] > pit[1] - .3) & (X[:, 1] < SH[1]) & top); near = near[b.full(near) @ arm < .12]; ds, nb = cKDTree(b.P[near]).query(b.P[on], 24); g = np.exp(-((ds - ds[:, :1]) / .02) ** 2); g /= g.sum(1, keepdims=True); D = np.einsum('ij,ijk->ik', g, b.full(near[nb].ravel()).reshape(len(on), 24, -1)); D *= 1 - arm; D /= D.sum(1, keepdims=True)
        new = W * arm * (want / np.maximum(a, 1e-9))[:, None] + W * (1 - arm) + D * (a - want)[:, None]; b.bones(new, on)
        print(who, 'lr'[s < 0], 'under the arm at', pit.round(3).tolist(), 'points', len(on), 'the most given back', round(float((a - want).max(initial=0)), 2))
    if '--try' not in sys.argv: b.save('pits')
