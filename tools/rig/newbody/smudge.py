#!/usr/bin/env python3
"""smudge.py <who,...> [--try] [--far=.03] [--off=22]: smudges painted along the ends of plain cloth (grey, skin or denim a few dots wide in a white hem) put back to the cloth's own colour, on a finished assets/squad/<who>_body.glb. Each dot of a plain top within `far` of its ends is set beside the cloth's middling colour within 3 cm of it on the body; one that's further off than `off` is taken for a smudge and takes that colour. Lines that go along today's hems (stitching) are a shade of the cloth and stay. Only the picture changes"""
import sys, numpy as np, cv2
import mend, raster, ends
from mend import Body
from scipy.spatial import cKDTree
arg = lambda k, d: next((float(a[len(k) + 3:]) for a in sys.argv if a.startswith(f'--{k}=')), d)
for who in sys.argv[1].split(','):
    b = Body(who); tops, low, lo, hi, n = ends.garments(b); h, w = b.im.shape[:2]; ids = raster.ids(b.U[b.F] * [w, h], w, h); y, x = np.nonzero(ids >= 0); t = ids[y, x]; on = np.isin(b.part[t], tops); y, x, t = y[on], x[on], t[on]
    a, e = raster.bary(b.U[b.F[t]] * [w, h], x[:, None] + .5, y[:, None] + .5); q = (b.P[b.F[t]] * np.c_[1 - a - e, a, e][..., None]).sum(1); c = b.im[y, x].astype(float); ed = b.Q[np.unique(b.open_edges(np.flatnonzero(np.isin(b.part, tops))))]; d = cKDTree(ed).query(q)[0]; near = d < arg('far', .03); k = np.flatnonzero(near & (q[:, 1] < b.rig['joints']['shoulder'][1] + .02))
    s = np.arange(0, len(q), 3); T = cKDTree(q[s]); _, j = T.query(q[k], 500, distance_upper_bound=.035, workers=-1); ok = j < len(s); C = np.where(ok[..., None], c[s][np.where(ok, j, 0)], np.nan); md = np.nanmedian(C, 1); spread = np.nanmedian(np.abs(C - md[:, None]).max(2), 1); r = np.abs(c[k] - md).max(1); bad = (r > np.maximum(arg('off', 22), 3.5 * spread)) & (spread < 14)
    M = np.zeros((h, w), np.uint8); M[y[k[bad]], x[k[bad]]] = 1; M = cv2.dilate(M, np.ones((5, 5), np.uint8)); hit = M[y[k], x[k]] > 0; print(who, int(hit.sum()), 'dots of', len(k), 'near an end')
    if '--try' in sys.argv: continue
    I = b.im.astype(float); I[y[k[hit]], x[k[hit]]] = md[hit]; gap = (ids < 0) & (cv2.dilate(M, np.ones((7, 7), np.uint8)) > 0); Y, X = np.nonzero(gap); D, J = cKDTree(np.c_[y[k], x[k]]).query(np.c_[Y, X]); z = D < 5; I[Y[z], X[z]] = I[y[k][J[z]], x[k][J[z]]]; b.im = np.clip(I.round(), 0, 255).astype(np.uint8)
    nm = b.nm.astype(float); H, Wn = nm.shape[:2]; yy, xx = (y[k[hit]] * H // h), (x[k[hit]] * Wn // w); nm[yy, xx] = nm[yy, xx] * .3 + np.array([128, 128, 255]) * .7; b.nm = nm.round().astype(np.uint8); b.save('smudges')
