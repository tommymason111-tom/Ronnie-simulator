#!/usr/bin/env python3
"""tuck.py <who,...> [--gap=.0035] [--legs] [--try]: the dark lining inner.py puts inside sleeves' and shorts' ends, drawn in to lie at least --gap inside the cloth all over (coarse cloth cuts corners, and the lining showed through as small dark slits). Only the lining moves. Sleeves only unless --legs (the shorts' were right, and drawing them in opened slits at the hem). Safe to run twice"""
import sys, numpy as np
import mend, ends
from mend import Body
GAP = next((float(a[6:]) for a in sys.argv if a.startswith('--gap=')), .0035); mix = np.array([(a, b, 6 - a - b) for a in range(7) for b in range(7 - a)]) / 6.
for who in sys.argv[1].split(','):
    b = Body(who); tops, low, *_ = ends.garments(b); h, w = b.im.shape[:2]; uv = b.U[b.F] * [w, h]; e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; flat = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) < .01; own = np.isin(b.part, list(tops) + list(low)); tube = [p for p in np.unique(b.part[flat & ~own]) if (b.part == p).sum() == 192 and flat[b.part == p].all()]; lin = np.isin(b.part, tube); m = b.P[b.F].mean(1); start = b.P.copy(); left = 0
    for name, ax, sel in (('sleeve', 0, (np.isin(b.part, list(tops)) | lin) & (np.abs(m[:, 0]) > .2) & (m[:, 1] > .9)), ('leg', 1, (np.isin(b.part, list(low)) | lin) & (m[:, 1] < .75))):
        for side in (1, -1):
            k = sel & (m[:, 0] * side > 0); L, C = np.flatnonzero(k & lin), np.flatnonzero(k & ~lin)
            if len(L) < 20 or (name == 'leg' and '--legs' not in sys.argv): continue
            o = [1, 2] if ax == 0 else [0, 2]; c = (b.P[b.F[L]].reshape(-1, 3).max(0) + b.P[b.F[L]].reshape(-1, 3).min(0)) / 2; T = b.P[b.F[C]]; cx = T.mean(1)
            for it in range(6):
                P = b.P[b.F[L]]; s = np.einsum('qa,tak->tqk', mix, P); d = s - c; d[..., ax] = 0; r = np.linalg.norm(d, axis=2); u = d / np.maximum(r, 1e-6)[..., None]; o0 = s.copy(); o0[..., o] = c[o]; push = np.zeros(len(b.P)); bad = 0
                for ti in range(len(L)):      # (each of its dots: how far out the cloth is, along the line from the middle of the limb)
                    near = np.flatnonzero(np.linalg.norm(cx - P[ti].mean(0), axis=1) < .05)
                    if not len(near): continue
                    A, E1, E2 = T[near, 0], T[near, 1] - T[near, 0], T[near, 2] - T[near, 0]; D = u[ti]; pv = np.cross(D[:, None], E2[None]); det = (pv * E1).sum(2); det[np.abs(det) < 1e-12] = 1e-12; tv = o0[ti][:, None] - A; a = (tv * pv).sum(2) / det; qv = np.cross(tv, E1[None]); bb = (D[:, None] * qv).sum(2) / det; R = (E2 * qv).sum(2) / det; ok = (a > -.001) & (bb > -.001) & (a + bb < 1.001) & (np.abs(R - r[ti][:, None]) < .02); R = np.where(ok, R, -9.).max(1); need = np.where(R > 0, np.clip(r[ti] + GAP - R, 0, .012), 0)
                    if need.max() > 1e-4: bad += 1; push[b.F[L[ti]]] = np.maximum(push[b.F[L[ti]]], need.max())
                if not bad: break
                g = np.flatnonzero(push); q = b.P[g] - c; q[:, ax] = 0; rr = np.linalg.norm(q, axis=1, keepdims=True); key = np.round(b.P[g] * 1e5).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); pm = np.zeros(inv.max() + 1); np.maximum.at(pm, inv.ravel(), push[g]); b.P[g] -= q / np.maximum(rr, 1e-6) * np.minimum(pm[inv.ravel()][:, None], rr * .4)
            print(who, name, side, 'lining', len(L), 'rounds', it, 'still close', bad)
    mv = np.linalg.norm(b.P - start, axis=1); print('   moved', int((mv > 1e-5).sum()), 'points, up to', round(mv.max() * 1000, 1), 'mm')
    if '--try' not in sys.argv: b.save('tuck')
