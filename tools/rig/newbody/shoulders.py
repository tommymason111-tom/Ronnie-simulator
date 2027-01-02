#!/usr/bin/env python3
"""shoulders.py <who,...> [--much=.2]: A TRY, for the owner to choose (Lewis and Ian): the round cap of cloth over the top of the arm drawn in, so the shoulder runs down into the sleeve and doesn't puff out with the arms hanging. Written beside the body as assets/squad/<who>_body_sh.glb (sessionStorage rs_shoulders=1, js/bodies.js); the body itself isn't touched, and neither is how wide they are at the joint or anything below the middle of the upper arm"""
import sys, numpy as np
import mend, ends
from mend import Body
MUCH = next((float(a[7:]) for a in sys.argv if a.startswith('--much=')), .2); ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
for who in sys.argv[1].split(','):
    b = Body(who); b.f = b.f.replace('_body.glb', '_body_sh.glb'); sh, el = (np.array(b.rig['joints'][k], float) for k in ('shoulder', 'elbow')) if 'elbow' in b.rig['joints'] else (np.array(b.rig['joints']['shoulder'], float), None)
    s = abs(sh[0]); L = (abs(el[0]) - s) if el is not None else .27; was = b.P.copy()
    for side in (1, -1):
        d = b.P[:, 0] * side - s; u = ease((d + .035) / .05) * ease((L * .62 - d) / (L * .4)); k = (b.P[:, 0] * side > 0) & (b.P[:, 1] > sh[1] - .14) & (u > 0); up = ease((b.P[:, 1] - (sh[1] - .05)) / .06)      # (the top and sides of the arm, arms out: the underside stays)
        m = (MUCH * u * up)[k]; b.P[k, 1] -= (b.P[k, 1] - sh[1]) * m; b.P[k, 2] -= (b.P[k, 2] - sh[2]) * m
    mv = np.linalg.norm(b.P - was, axis=1); on = mv > 1e-5; b.normals(on); print(who, 'joint', sh.round(3), 'arm', round(L, 3), 'points', int(on.sum()), 'up to', round(mv.max() * 1000, 1), 'mm'); b.save('shoulders')
