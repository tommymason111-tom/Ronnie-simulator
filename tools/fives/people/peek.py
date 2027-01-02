# peek.py: a quick picture of a mesh with its colours and bumps, lit about as the game lights them (no Blender: nobody has to wait for it)
import numpy as np
from PIL import Image
from geo import *
from atlas import srgb, lin
def draw(P, F, U=None, col=None, nrm=None, N=None, C=None, at=(0, 0, 0), frm=(0, 0, 1), h=10.0, size=(640, 640), fov=24, bg=0.62, ss=2, cull=True, sun=(-0.45, 0.75, 0.65), flat=False):
    """P points, F triangles, U (m, 3, 2) places on the picture col (light, rows from the top), nrm its bumps (up = up); or C: a colour for each triangle. at: what's looked at, frm: from which way, h: how tall the view is there"""
    W, H = size[0] * ss, size[1] * ss; at, z = np.asarray(at, float), unit(np.asarray(frm, float)); x = unit(np.cross([0, 1, 0], z)); y = np.cross(z, x); d = h / 2 / np.tan(np.radians(fov / 2)); Q = (P - at) @ np.stack([x, y, z], 1); w = d - Q[:, 2]; k = H / 2 / np.tan(np.radians(fov / 2)); sx, sy = W / 2 + Q[:, 0] / w * k - 0.5, H / 2 - Q[:, 1] / w * k - 0.5
    if N is None: N = normals(P, F)
    X, Y, Zi = sx[F], sy[F], 1 / w[F]; D = (Y[:, 1] - Y[:, 2]) * (X[:, 0] - X[:, 2]) + (X[:, 2] - X[:, 1]) * (Y[:, 0] - Y[:, 2]); ok = (D < -1e-9) if cull else np.abs(D) > 1e-9; ok &= (w[F] > 0.05).all(1)
    x0, y0 = np.ceil(X.min(1)).astype(int), np.ceil(Y.min(1)).astype(int); bw, bh = np.floor(X.max(1)).astype(int) - x0 + 1, np.floor(Y.max(1)).astype(int) - y0 + 1; ok &= (bw > 0) & (bh > 0) & (x0 < W) & (y0 < H) & (x0 + bw > 0) & (y0 + bh > 0); m = np.maximum(bw, bh)
    zb = np.zeros(W * H); tb = np.full(W * H, -1, int); bb = np.zeros((W * H, 3)); e = 1
    while e < 4096:
        I = np.nonzero(ok & (m <= e) & (m > e // 2 if e > 1 else True))[0]
        for s in range(0, len(I), max(1, 4000000 // (e * e))):
            i = I[s:s + max(1, 4000000 // (e * e))]; gx, gy = np.meshgrid(np.arange(e), np.arange(e)); px = (x0[i][:, None] + gx.ravel()[None]).ravel(); py = (y0[i][:, None] + gy.ravel()[None]).ravel(); j = np.repeat(i, e * e); w0 = ((Y[j, 1] - Y[j, 2]) * (px - X[j, 2]) + (X[j, 2] - X[j, 1]) * (py - Y[j, 2])) / D[j]; w1 = ((Y[j, 2] - Y[j, 0]) * (px - X[j, 2]) + (X[j, 0] - X[j, 2]) * (py - Y[j, 2])) / D[j]; w2 = 1 - w0 - w1
            g = (w0 >= 0) & (w1 >= 0) & (w2 >= 0) & (px >= 0) & (px < W) & (py >= 0) & (py < H); j, q, b = j[g], (py * W + px)[g], np.stack([w0, w1, w2], 1)[g]; zi = (b * Zi[j]).sum(1); o = np.argsort(zi, kind='stable'); j, q, b, zi = j[o], q[o], b[o], zi[o]; _, last = np.unique(q[::-1], return_index=True); last = len(q) - 1 - last; j, q, b, zi = j[last], q[last], b[last], zi[last]; n = zi > zb[q]; zb[q[n]] = zi[n]; tb[q[n]] = j[n]; bb[q[n]] = b[n]
        e *= 2
    q = np.nonzero(tb >= 0)[0]; t = tb[q]; b = bb[q] * Zi[t]; b /= b.sum(1, keepdims=True); n = unit(np.einsum('ij,ijk->ik', b, N[F[t]])); out = np.full((W * H, 3), bg ** 2.2)
    if U is not None and col is not None:
        u = np.einsum('ij,ijk->ik', b, U[t]); S = col.shape[0]; fx, fy = np.clip(u[:, 0] * S - 0.5, 0, S - 1.001), np.clip((1 - u[:, 1]) * S - 0.5, 0, S - 1.001); ix, iy = fx.astype(int), fy.astype(int); ax, ay = (fx - ix)[:, None], (fy - iy)[:, None]; bi = lambda im: (im[iy, ix] * (1 - ax) + im[iy, ix + 1] * ax) * (1 - ay) + (im[iy + 1, ix] * (1 - ax) + im[iy + 1, ix + 1] * ax) * ay; c = bi(col)
        if nrm is not None:
            m_ = bi(nrm); e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; a_, b_ = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; dt = a_[:, 0] * b_[:, 1] - a_[:, 1] * b_[:, 0]; dt = np.where(np.abs(dt) < 1e-14, 1e-14, dt); T = unit((e1 * b_[:, 1:2] - e2 * a_[:, 1:2]) / dt[:, None])[t]; B0 = unit((e2 * a_[:, 0:1] - e1 * b_[:, 0:1]) / dt[:, None])[t]; T = unit(T - n * (T * n).sum(1, keepdims=True)); B = np.cross(n, T); B *= np.sign((B * B0).sum(1, keepdims=True)); n = unit(T * m_[:, :1] + B * m_[:, 1:2] + n * m_[:, 2:])
    elif C is not None: c = np.asarray(C, float)[t]
    else: c = np.full((len(q), 3), 0.55)
    L = unit(np.array(sun, float)); n = np.where(((n @ z) < -0.2)[:, None], -n, n); f = np.maximum(0, n @ L) * 0.95; sky = 0.5 + 0.5 * n[:, 1]; back = np.maximum(0, n @ unit(np.array([0.8, 0.2, -0.3]))) * 0.12; out[q] = c * (1 if flat else (f * np.array([1.0, 0.96, 0.9]).reshape(3, 1) + sky * np.array([0.42, 0.45, 0.5]).reshape(3, 1) + back + 0.12).T); im = srgb(out).reshape(H, W, 3)
    return Image.fromarray((im * 255).astype('u1')).resize(size, Image.LANCZOS)
def sheet(L, out, cols=0):
    cols = cols or len(L); w, h = max(i.width for i in L), max(i.height for i in L); s = Image.new('RGB', (w * cols, h * ((len(L) + cols - 1) // cols)))
    for i, im in enumerate(L): s.paste(im, (i % cols * w, i // cols * h))
    s.save(out, quality=88)
