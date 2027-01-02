#!/usr/bin/env python3
"""straps.py <who> <x,y0,y1,wide[;...]> [--try] [--show=file]: belt loops at the back made again as small raised straps (x across, y0 to y1 up, in metres, T-pose), each wearing the picture of today's own loop, over a belt ironed flat there first. They go with the cloth under them"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body, unit
from armskin import texels
from scipy.spatial import cKDTree
who = sys.argv[1]; b, t = Body(who), Body(who, who + '_rig'); t.U *= 65535. if t.U.max() < .01 else 1; tops, low, *_ = ends.garments(b); h, w = b.im.shape[:2]; used = np.zeros((h, w), np.uint8); [cv2.fillConvexPoly(used, x, 1, shift=4) for x in np.round(b.U[b.F] * [w, h] * 16).astype(np.int32)]; used[:3], used[-3:], used[:, :3], used[:, -3:] = 1, 1, 1, 1; show = []; add = []
def outer(M, x, y0, y1, half, keep=True):      # (the outermost dots of the back there)
    m = M.P[M.F].mean(1); k = np.flatnonzero((np.abs(m[:, 0] - x) < half + .02) & (m[:, 1] > y0 - .02) & (m[:, 1] < y1 + .02) & (m[:, 2] < -.02) & keep); yy, xx, p = texels(M, k); c = np.floor(p[:, :2] / .0015).astype(int); _, i = np.unique(c[:, 0] * 100003 + c[:, 1], return_inverse=True); far = np.full(i.max() + 1, 9.); np.minimum.at(far, i, p[:, 2]); o = p[:, 2] < far[i] + .002; return yy[o], xx[o], p[o]
for s in sys.argv[2].split(';'):
    x, y0, y1, wide = map(float, s.split(',')); yy, xx, p = outer(t, x, y0, y1, wide / 2); q = t.im[yy, xx].astype(float); ok = []
    for size in (1.1, .9, .75, .6, .5, .4):
        cols, rows_ = int(wide * 1000 * size), int((y1 - y0) * 1000 * size); free = cv2.erode(1 - used, np.ones((rows_ + 4, cols + 4), np.uint8), borderValue=0); ok = np.argwhere(free)
        if len(ok): break
    assert len(ok), 'no room in the picture'; cy, cx = ok[0]; gy, gx = np.meshgrid(np.linspace(y1, y0, rows_), np.linspace(x - wide / 2, x + wide / 2, cols), indexing='ij'); d, i = cKDTree(p[:, :2]).query(np.c_[gx.ravel(), gy.ravel()], k=3); pic = q[i].mean(1).reshape(rows_, cols, 3).clip(0, 255).astype(np.uint8); soft = cv2.GaussianBlur(cv2.medianBlur(pic, 3), (0, 0), .9).astype(float); e9 = np.minimum(np.arange(cols), np.arange(cols)[::-1]); soft *= np.where(e9 == 0, .72, np.where(e9 == 1, .9, 1.06))[None, :, None]; pic = soft.clip(0, 255).astype(np.uint8); y0, y1 = y0 - .011, y1 - .011; show.append(cv2.resize(pic, None, fx=6, fy=6)); top, left = cy - rows_ // 2, cx - cols // 2; b.im[top:top + rows_, left:left + cols] = pic; used[top - 2:top + rows_ + 2, left - 2:left + cols + 2] = 1; H, W = b.nm.shape[:2]; b.nm[top * H // h:(top + rows_) * H // h, left * W // w:(left + cols) * W // w] = [128, 128, 255]
    _, _, sp = outer(b, x, y0, y1, wide / 2, np.isin(b.part, low)); nv, nu = 7, 5; V, N, U = [], [], []
    for a in range(nv):
        for c in range(nu):
            v, u = a / (nv - 1), c / (nu - 1); px, py = x - wide / 2 + u * wide, y1 - v * (y1 - y0); z = sp[np.hypot(sp[:, 0] - px, sp[:, 1] - py) < .006, 2]; z = np.median(z) if len(z) else np.median(sp[:, 2]); lift = .0045 * min(1, 4 * v * (1 - v) * 2 + .35) * (1 if 0 < c < nu - 1 else -.3); V.append([px, py, z - lift]); N.append([(u - .5) * 1.1, 0, -1]); U.append([(left + .5 + u * (cols - 1)) / w, (top + .5 + v * (rows_ - 1)) / h])
    V = np.array(V); Z = V[:, 2].reshape(nv, nu); Z = cv2.blur(Z, (1, 3)); V[:, 2] = Z.ravel(); T = np.array([t_ for a in range(nv - 1) for c in range(nu - 1) for t_ in ((a * nu + c, a * nu + c + 1, a * nu + nu + c), (a * nu + c + 1, a * nu + nu + c + 1, a * nu + nu + c))]); g = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    if g[:, 2].sum() > 0: T = T[:, ::-1]
    jp = np.unique(b.F[np.isin(b.part, low)]); j = jp[cKDTree(b.P[jp]).query(V)[1]]; add.append((V, unit(np.array(N)), np.array(U), b.J[j], b.W[j], T)); print(who, s, 'picture', cols, 'by', rows_, 'dots, belt at', round(float(np.median(sp[:, 2])), 3))
for V, N, U, J, W, T in add: b.F = np.r_[b.F, T + len(b.P)]; b.P, b.N, b.U, b.J, b.W = np.r_[b.P, V], np.r_[b.N, N], np.r_[b.U, U], np.r_[b.J, J], np.r_[b.W, W]
sh = next((a[7:] for a in sys.argv if a.startswith('--show=')), None)
if sh: m = max(x.shape[0] for x in show); cv2.imwrite(sh, np.hstack([cv2.copyMakeBorder(x, 0, m - x.shape[0], 0, 8, cv2.BORDER_CONSTANT) for x in show])[:, :, ::-1])
if '--try' not in sys.argv: b.save('straps')
