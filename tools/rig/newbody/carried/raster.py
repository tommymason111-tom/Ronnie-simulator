# which triangle is at each dot of a picture, and where in it (all numpy: a whole body in a few seconds)
import numpy as np
def ids(U, w, h, first=None):
    """U: triangles x 3 x 2, in dots. Gives the number of the triangle over the middle of each dot (-1: none; of two, the later)"""
    out = np.full((h, w), -1, np.int32); lo = np.maximum(np.ceil(U.min(1) - .5), 0).astype(int); hi = np.minimum(np.floor(U.max(1) - .5), [w - 1, h - 1]).astype(int); sz = hi - lo + 1; ok = (sz > 0).all(1); m = np.maximum(sz.max(1), 1); D = (U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0]); ok &= np.abs(D) > 1e-9
    k = 1
    while ok.any() and k // 2 < m[ok].max():
        I = np.flatnonzero(ok & (m <= k) & (m > k // 2)); gx, gy = np.meshgrid(np.arange(k), np.arange(k)); gx, gy = gx.ravel(), gy.ravel()
        for s in range(0, len(I), max(1, 4000000 // (k * k))):
            i = I[s:s + max(1, 4000000 // (k * k))]; x, y = lo[i, 0][:, None] + gx, lo[i, 1][:, None] + gy; a, b = bary(U[i], x + .5, y + .5, D[i]); q = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1 + 1e-6) & (x < w) & (y < h); out[y[q], x[q]] = np.broadcast_to(i[:, None], x.shape)[q]
        k *= 2
    return out
def bary(U, x, y, D=None):
    """how much of the 2nd and 3rd corner (x, y: one row a triangle)"""
    ax, ay = U[:, 0, 0][:, None], U[:, 0, 1][:, None]; bx, by = U[:, 1, 0][:, None] - ax, U[:, 1, 1][:, None] - ay; cx, cy = U[:, 2, 0][:, None] - ax, U[:, 2, 1][:, None] - ay; D = (bx * cy - by * cx) if D is None else D[:, None]; px, py = x - ax, y - ay
    return (px * cy - py * cx) / D, (bx * py - by * px) / D
