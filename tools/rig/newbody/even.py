#!/usr/bin/env python3
"""even.py <who,...> [--try]: the stripes and bright scraps on the cloth under a raised arm, gone from a finished assets/squad/<who>_body.glb. They were in the picture of its creases: down there it was guessed at, a raised arm stretches it to many times its
length, and every speck of it became a streak (Dylan's, Ronnie's, Chloe's: 2 January 2027). It's laid flat there, fading out round it: no point moves, nothing in the colours changes, and the file comes out a little smaller. (Evening out which way the points face instead looked worse: the creases are made to go with them.) Once; after lit.py and folds.py"""
import sys, cv2, numpy as np
import mend, lift
ss = lift.ss
for who in sys.argv[1].split(','):
    b = mend.Body(who); sh = np.array(b.rig['joints']['shoulder'], float); P, N = b.P.astype(float), mend.unit(b.N.astype(float)); X = np.abs(P[:, 0]); h, w0 = b.im.shape[:2]; C = b.im[(b.U[:, 1] * h).astype(int).clip(0, h - 1), (b.U[:, 0] * w0).astype(int).clip(0, w0 - 1)].astype(float); skin = (C[:, 0] - C[:, 2] > 35) & (C[:, 0] > 110)
    k = ss(-.14, -.09, X - sh[0]) * ss(.26, .2, X - sh[0]) * ss(.02, -.03, P[:, 1] - sh[1]) * ss(-.26, -.2, P[:, 1] - sh[1]) * ss(.35, -.05, N[:, 1]); k[skin] = 0; on = np.flatnonzero(k > .001)
    H, Wd = b.nm.shape[:2]; m = np.zeros((H, Wd), np.float32); tri = np.flatnonzero(k[b.F].max(1) > .001); uv = b.U[b.F] * [Wd, H]
    for q in tri: cv2.fillConvexPoly(m, np.round(uv[q]).astype(np.int32), float(k[b.F[q]].mean()))
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3))), (0, 0), 1.5)[..., None]; f = b.nm.astype(np.float32); new = f * (1 - m) + np.array([128, 128, 255], np.float32) * m; print(who, len(tri), 'triangles,', int((m > .5).sum()), 'dots laid flat; creases there were', round(float(np.abs(f[..., :2] - 128)[m[..., 0] > .5].mean()), 1))
    if '--try' in sys.argv: continue
    b.nm[:] = np.clip(np.round(new), 0, 255).astype(np.uint8); b.save()
