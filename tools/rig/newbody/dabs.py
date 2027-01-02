#!/usr/bin/env python3
"""dabs.py <who,...> [--tone=.86] [--try]: little turned-in triangles at hems and sleeve ends that all wear one flat dark colour, seen as dark or brown chips from outside: moved to a dot of the cloth's own picture, a little in shade (--tone of the middling cloth). Only triangles of one plain colour, and whole colours at a time, so nothing stretches. Safe to run twice"""
import sys, numpy as np
import mend, ends
from mend import Body
from armskin import texels
TONE = next((float(a[7:]) for a in sys.argv if a.startswith('--tone=')), .86)
for who in sys.argv[1].split(','):
    b = Body(who); tops, low, *_ = ends.garments(b); h, w = b.im.shape[:2]; pt = np.zeros(len(b.P), int); pt[b.F] = b.part[:, None]; uv = b.U[b.F] * [w, h]; e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; flat = np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) < .01; flat &= np.linalg.norm(e, axis=1) + np.linalg.norm(f, axis=1) < .05
    mixed = np.zeros(len(b.P), bool); mixed[b.F[~flat]] = True; done = []
    for i in list(tops) + list(low):
        t = np.flatnonzero((b.part == i) & ~flat); ty, tx, _ = texels(b, t); C = b.im[ty, tx].astype(float); med = np.median(C, 0); aim = med * TONE; j = np.argmin(np.abs(C - aim).sum(1)); best = (np.array([tx[j], ty[j]]) + .5) / [w, h]; fv = np.unique(b.F[(b.part == i) & flat]); fv = fv[~mixed[fv]]
        if not len(fv): continue
        x = (b.U[fv] * [w, h]).astype(int); c = b.im[x[:, 1].clip(0, h - 1), x[:, 0].clip(0, w - 1)].astype(float); g = fv[(c.mean(1) < med.mean() * .72) | (np.ptp(c - med, axis=1) > 30)]; b.U[g] = best; done.append((int(i), 'cloth', med.astype(int).tolist(), 'points', len(g)))
    print(who, done)
    if '--try' not in sys.argv: b.save('dabs')
