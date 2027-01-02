#!/usr/bin/env python3
"""armskin.py <who,...> [--out=.045] [--try]: the skin of the upper arm by the sleeve's end, and up inside it, painted again in the arm's own clean skin from just below (it had scuffs, and a square of another shade, where the cloth used to lie on it). By the angle round the arm, faded in. Never on an arm with a tattoo there"""
import sys, cv2, numpy as np
import mend, ends
from mend import Body
OUT = next((float(a[6:]) for a in sys.argv if a.startswith('--out=')), .045)
def texels(b, tri):      # (every dot of the picture these triangles use, and where on the body it is)
    h, w = b.im.shape[:2]; ys, xs, ps = [], [], []
    for f in b.F[tri]:
        u = b.U[f] * [w, h]; x0, y0 = np.floor(u.min(0) - 1.5).astype(int); x1, y1 = np.ceil(u.max(0) + 1.5).astype(int); x, y = np.meshgrid(np.arange(max(x0, 0), min(x1, w)), np.arange(max(y0, 0), min(y1, h))); q = np.c_[x.ravel() + .5, y.ravel() + .5]
        T = np.array([u[1] - u[0], u[2] - u[0]]).T; det = np.linalg.det(T)
        if abs(det) < 1e-9: continue
        r = (q - u[0]) @ np.linalg.inv(T).T; B = np.c_[1 - r.sum(1), r]; pad = 1.2 * max(np.linalg.norm(u[1] - u[0]), np.linalg.norm(u[2] - u[1]), np.linalg.norm(u[0] - u[2])) / abs(det); ok = B.min(1) > -min(pad, .6); B = np.clip(B[ok], 0, 1); B /= B.sum(1, keepdims=True); ys.append(y.ravel()[ok]); xs.append(x.ravel()[ok]); ps.append(B @ b.P[f])
    return np.concatenate(ys), np.concatenate(xs), np.concatenate(ps)
if __name__ == '__main__':
    step = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    for who in sys.argv[1].split(','):
        b = Body(who); tops, low, lo, hi, n = ends.garments(b); m = b.P[b.F].mean(1); cloth = set(tops) | set(low)
        for s in (1, -1):
            i = max((j for j in tops), key=lambda j: hi[j, 0] * s if s > 0 else -lo[j, 0]); e = hi[i, 0] if s > 0 else -lo[i, 0]; arm = [j for j in range(len(n)) if (hi[j, 0] if s > 0 else -lo[j, 0]) > e + .15 and j not in cloth and n[j] > 800]
            tri = np.flatnonzero(np.isin(b.part, arm) & (m[:, 0] * s > e - .1) & (m[:, 0] * s < e + OUT + .07)); y, x, p = texels(b, tri); X = p[:, 0] * s - e; c = np.median(b.P[b.F[tri]].reshape(-1, 3), 0); a = np.arctan2(p[:, 1] - c[1], p[:, 2] - c[2]); col = b.im[y, x].astype(float); K = 48; A = np.arange(K) * 2 * np.pi / K - np.pi
            clean = (X > OUT + .005) & (X < OUT + .055); field = []
            for q in A: d = np.abs((a[clean] - q + np.pi) % (2 * np.pi) - np.pi); z = col[clean][d < .3]; field.append(np.median(z, 0) if len(z) > 20 else [np.nan] * 3)
            F = np.array(field); ok = np.isfinite(F[:, 0]); F = np.stack([np.interp(np.arange(K), np.flatnonzero(ok), F[ok, k], period=K) for k in range(3)], 1); F = (np.roll(F, 1, 0) + 2 * F + np.roll(F, -1, 0)) / 4; t = (a + np.pi) / (2 * np.pi) * K; i0 = np.floor(t).astype(int) % K; fr = (t % 1)[:, None]; new = F[i0] * (1 - fr) + F[(i0 + 1) % K] * fr
            mix = 1 - step((X - OUT + .018) / .018); print(who, 'lr'[s < 0], 'edge', round(e, 3), 'dots', int((mix > 0).sum()), 'changed by', round(float((np.abs(new - col).mean(1) * mix).mean()), 1)); grain = (col - cv2.GaussianBlur(b.im.astype(np.float32), (0, 0), 2)[y, x]) * .3; b.im[y, x] = np.clip(col * (1 - mix[:, None]) + (new + grain) * mix[:, None], 0, 255).astype(np.uint8)
            H, W = b.nm.shape[:2]; yy, xx = (y * H // b.im.shape[0]), (x * W // b.im.shape[1]); b.nm[yy, xx] = np.clip(b.nm[yy, xx] * (1 - mix[:, None]) + np.array([128, 128, 255]) * mix[:, None], 0, 255).astype(np.uint8)
        if '--try' not in sys.argv: b.save('skin')
