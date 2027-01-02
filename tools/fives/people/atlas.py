# atlas.py: everything one person's made of joined into one mesh with one picture. The pieces are laid out on it (Blender's packer), each dot of it
# is looked up on the body (where it is, which way it faces, where it is on the piece's own picture), painted (paint.py), and its bumps turned into
# the one normal map; the soft shadows between things (under a chin, in a sleeve, behind a pouch) are worked out by Cycles and laid gently in
import numpy as np, os
from scipy import ndimage as nd
from geo import *
def cr2(a, b): return a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
DIRS = unit(np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], float))
def flat(p, small=0.012):
    """a piece with no layout of its own cut into flat bits, each seen square on from the way it mostly faces, at its true size"""
    n = fnormals(p.P, p.F); A = np.linalg.norm(n, axis=1) / 2; n = unit(n); _, w = np.unique(np.round(p.P * 2000).astype(int), axis=0, return_inverse=True); F = w.ravel()[p.F]; m = len(F); E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); who = np.tile(np.arange(m), 3); o = np.lexsort((E[:, 1], E[:, 0])); E, who = E[o], who[o]; s = (E[1:] == E[:-1]).all(1); a, b = who[:-1][s], who[1:][s]
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; G = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), (m, m)).tocsr(); q = n * A[:, None]
    for _ in range(3): q = q * 0.5 + 0.5 * (G @ q) / 3
    dot = unit(q) @ DIRS.T; lab = dot.argmax(1); raw = n @ DIRS.T
    for _ in range(8):
        keep = lab[a] == lab[b]; C = connected_components(coo_matrix((np.ones(keep.sum()), (a[keep], b[keep])), (m, m)), False)[1]; ar = np.bincount(C, A); tiny = ar < small * A.sum(); c = ~keep; x, y = np.r_[a[c], b[c]], np.r_[b[c], a[c]]; g = tiny[C[x]] & (raw[x, lab[y]] > 0.05)
        if not g.any(): break
        x, y = x[g], y[g]; o = np.lexsort((-ar[C[y]], x)); x, y = x[o], y[o]; u, i = np.unique(x, return_index=True); lab = lab.copy(); lab[u] = lab[y[i]]
    keep = lab[a] == lab[b]; C = connected_components(coo_matrix((np.ones(keep.sum()), (a[keep], b[keep])), (m, m)), False)[1]; ch = np.zeros((m, 3, 2)); X = p.P[p.F]
    top = C.max() + 1; queue = list(np.unique(C)); G_ = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), (m, m)).tocsr(); W3 = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [3, 3, .1], [.1, 3, 3], [3, .1, 3]], float); W3 /= W3.sum(1, keepdims=True)
    while queue:
        c = queue.pop(0); f = np.nonzero(C == c)[0]; d = unit((n[f] * A[f][:, None]).sum(0)); d = d if (n[f] @ d > 0).mean() > 0.98 else DIRS[lab[f[0]]]; up = np.array([0, 1, 0.]) if abs(d[1]) < 0.8 else np.array([0, 0, 1.]); e1 = unit(np.cross(up, d)); e2 = np.cross(d, e1); u = np.stack([X[f] @ e1, X[f] @ e2], -1)
        # (one bit of it in front of another, seen from there, the inside of a collar's far edge say: what's behind goes on its own, or the two would be painted on the same place)
        S_ = np.einsum('qk,fkc->fqc', W3, u); z = np.einsum('qk,fk->fq', W3, X[f] @ d); lo = S_.reshape(-1, 2).min(0); g = np.maximum(1e-6, np.ptp(S_.reshape(-1, 2), 0).max() / 500); ij = ((S_ - lo) / g).astype(int); ky = ij[..., 0] * 1000 + ij[..., 1]; zt = np.full(1000 * 1000, -1e9); np.maximum.at(zt, ky.ravel(), z.ravel()); hid = (z < zt[ky] - 0.12).sum(1) >= 2
        if hid.any() and not hid.all():
            h = f[hid]; q_ = connected_components(G_[h][:, h], False)[1]; big = (np.bincount(q_, A[h]) > 0.02)[q_]; h, q_ = h[big], np.unique(q_[big], return_inverse=True)[1]; hid = np.isin(f, h)
        if hid.any() and not hid.all():
            C[h] = top + q_; queue += list(range(top, top + q_.max() + 1)); top += q_.max() + 1; f = f[~hid]; u = u[~hid]
        g1, g2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; B = np.abs(g1[:, 0] * g2[:, 1] - g1[:, 1] * g2[:, 0]).sum() / 2; ch[f] = u * min(1.35, np.sqrt(A[f].sum() / max(1e-9, B))) + [c * 40.0, 0]      # (each well away from the rest: bits that touch here are taken as one)
    return ch
def layout(L, size, gap=3, grid=512):
    """each part's place on the picture: p.u (m, 3, 2) from 0 to 1: every bit set down as low as it'll go, biggest first, at the biggest size that all fit"""
    U, own = [], []
    for i, p in enumerate(L):
        if p.ch is None: p.ch = flat(p)
        U.append(p.ch * p.dens); own.append(np.full(len(p.F), i))
    U, own = np.concatenate(U), np.concatenate(own); m = len(U); key = np.unique(np.concatenate([np.repeat(own, 3)[:, None], np.round(U.reshape(-1, 2) * 2e4)], 1), axis=0, return_inverse=True)[1].ravel().reshape(-1, 3); I = pieces(key, key.max() + 1)[key[:, 0]]; I = np.unique(I, return_inverse=True)[1]; n = I.max() + 1; isl = []
    for i in range(n):
        f = np.nonzero(I == i)[0]; u = U[f]; q = u.reshape(-1, 2); best = None
        for t in np.radians(np.arange(0, 90, 5)): c, s = np.cos(t), np.sin(t); r = q @ np.array([[c, s], [-s, c]]); e = np.ptp(r, 0); a = e[0] * e[1]; best = min(best, (a, t), key=lambda x: x[0]) if best else (a, t)
        c, s = np.cos(best[1]), np.sin(best[1]); u = u @ np.array([[c, s], [-s, c]]); u = u - u.reshape(-1, 2).min(0); isl.append((f, u))
    area = sum(np.abs(cr2(u[:, 1] - u[:, 0], u[:, 2] - u[:, 0])).sum() / 2 for _, u in isl); order = sorted(range(n), key=lambda i: -np.prod(isl[i][1].reshape(-1, 2).max(0)))
    def tryk(k):
        occ = np.zeros((grid, grid), bool); out = {}; pad = gap / size * grid / 2; start = 0
        for i in order:
            u = isl[i][1] * k * grid; best = None
            for rt in (0, 1, 2, 3):
                v = u if rt == 0 else np.stack([u[..., 1], -u[..., 0]], -1) if rt == 1 else -u if rt == 2 else np.stack([-u[..., 1], u[..., 0]], -1); v = v - v.reshape(-1, 2).min(0) + pad + 0.5; w, h = np.ceil(v.reshape(-1, 2).max(0) + pad + 0.5).astype(int)
                if w >= grid or h >= grid: continue
                M = mask(v, w, h, pad); F1 = np.fft.irfft2(np.fft.rfft2(occ, (grid + h, grid + w)) * np.conj(np.fft.rfft2(M, (grid + h, grid + w))), (grid + h, grid + w))[:grid - h + 1, :grid - w + 1] < 0.5
                if not F1.any(): continue
                yy, xx = np.nonzero(F1); j = np.argmin(yy + h + 0.25 * (xx + w)); c = yy[j] + h + 0.25 * (xx[j] + w)
                if best is None or c < best[0]: best = (c, xx[j], yy[j], v, M)
            if best is None: return None
            _, x, y, v, M = best; occ[y:y + M.shape[0], x:x + M.shape[1]] |= M; out[i] = (v + [x, y]) / grid
        return out
    def mask(v, w, h, pad):
        M = np.zeros((h, w), bool); a, b, c = v[:, 0], v[:, 1], v[:, 2]; k = int(np.ceil(np.abs(np.concatenate([b - a, c - a, c - b])).max() * 1.5)) + 1; k = min(k, 40); s = np.linspace(0, 1, k); S, R = np.meshgrid(s, s); g = S + R <= 1.0001; S, R = S[g], R[g]
        for j in range(0, len(v), 4000): q = a[j:j + 4000, None] * (1 - S - R)[None, :, None] + b[j:j + 4000, None] * S[None, :, None] + c[j:j + 4000, None] * R[None, :, None]; q = q.reshape(-1, 2); M[np.clip(q[:, 1].astype(int), 0, h - 1), np.clip(q[:, 0].astype(int), 0, w - 1)] = True
        r = int(np.ceil(pad)); return nd.binary_dilation(nd.binary_fill_holes(M), iterations=max(1, r)) if r else M
    k = np.sqrt(0.80 / area); got = None
    for _ in range(12):
        got = tryk(k)
        if got: break
        k *= 0.965
    assert got, 'it does not fit'; V = np.zeros((m, 3, 2))
    for i in got: V[isl[i][0]] = got[i]
    j = 0; print('laid out', n, 'bits, filling', round(area * k * k, 3))
    for p in L: p.u = V[j:j + len(p.F)]; j += len(p.F)
def fill(u, size):
    """which triangle covers each dot, and where in it: (rows, cols, tri, bary)"""
    tri = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3), 'f4'); X = u[:, :, 0] * size - 0.5; Y = (1 - u[:, :, 1]) * size - 0.5
    x0, x1, y0, y1 = np.ceil(X.min(1) - 0.02).astype(int), np.floor(X.max(1) + 0.02).astype(int), np.ceil(Y.min(1) - 0.02).astype(int), np.floor(Y.max(1) + 0.02).astype(int); D = (Y[:, 1] - Y[:, 2]) * (X[:, 0] - X[:, 2]) + (X[:, 2] - X[:, 1]) * (Y[:, 0] - Y[:, 2])
    sure = np.zeros((size, size), bool); twice = 0
    for i in range(len(u)):
        if abs(D[i]) < 1e-9: continue
        a, b, c, d = max(0, x0[i]), min(size - 1, x1[i]), max(0, y0[i]), min(size - 1, y1[i])
        if b < a or d < c: continue
        gx = np.arange(a, b + 1)[None, :]; gy = np.arange(c, d + 1)[:, None]; w0 = ((Y[i, 1] - Y[i, 2]) * (gx - X[i, 2]) + (X[i, 2] - X[i, 1]) * (gy - Y[i, 2])) / D[i]; w1 = ((Y[i, 2] - Y[i, 0]) * (gx - X[i, 2]) + (X[i, 0] - X[i, 2]) * (gy - Y[i, 2])) / D[i]; w2 = 1 - w0 - w1; m = (w0 > -0.02) & (w1 > -0.02) & (w2 > -0.02)
        if m.any(): r, q = np.nonzero(m); t = (w0 > 0.02) & (w1 > 0.02) & (w2 > 0.02); z = sure[c:d + 1, a:b + 1]; twice += int((z & t).sum()); z |= t; tri[r + c, q + a] = i; bar[r + c, q + a] = np.stack([w0[m], w1[m], w2[m]], 1)
    print('dots painted twice:', twice); return tri, bar
class Dots:
    """every covered dot of the picture, and what's under it"""
    def __init__(s, L, size):
        s.L, s.size = L, size; n = 0; P, N, F, U, S, R = [], [], [], [], [], []
        for i, p in enumerate(L):
            if p.N is None: p.N = normals(p.P, p.F)
            P.append(p.P); N.append(p.N); F.append(p.F + n); n += len(p.P); U.append(p.u); S.append(p.uv if p.uv is not None else np.zeros((len(p.F), 3, 2))); R.append(np.full(len(p.F), i))
        s.P, s.N, s.F, s.U, s.S, s.R = map(np.concatenate, (P, N, F, U, S, R)); s.tri, bar = fill(s.U, size); s.r, s.c = np.nonzero(s.tri >= 0); s.t = s.tri[s.r, s.c]; s.b = bar[s.r, s.c].astype(float); s.b /= s.b.sum(1, keepdims=True); s.part = s.R[s.t]
        s.p = s.at(s.P); s.n = unit(s.at(s.N)); s.s = np.einsum('ij,ijk->ik', s.b, s.S[s.t]); s.T, s.B = s.frame(s.U); e = np.linalg.norm(np.cross(s.P[s.F[:, 1]] - s.P[s.F[:, 0]], s.P[s.F[:, 2]] - s.P[s.F[:, 0]]), axis=1); a, b = s.U[:, 1] - s.U[:, 0], s.U[:, 2] - s.U[:, 0]; s.dot = np.sqrt(e / np.maximum(1e-14, np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]))) / size      # (10 cm to a dot)
        print('dots', len(s.t), 'of', size * size, f'{len(s.t) / size / size:.2f}')
        for i, p in enumerate(L):
            m = s.R == i
            if m.any(): print(f'   {p.name:10s} {m.sum():6d} triangles, {0.1 / np.median(s.dot[m]) / 10 * 1e0:.2f} dots a mm'.replace('dots a mm', 'dots a mm'), (s.part == i).sum())
    def at(s, A): return np.einsum('ij,ij...->i...', s.b, A[s.F[s.t]])
    def frame(s, U):
        """for each triangle, which way its picture's across and up go on the body"""
        e1, e2 = s.P[s.F[:, 1]] - s.P[s.F[:, 0]], s.P[s.F[:, 2]] - s.P[s.F[:, 0]]; a, b = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; d = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; d = np.where(np.abs(d) < 1e-14, 1e-14, d); return unit((e1 * b[:, 1:2] - e2 * a[:, 1:2]) / d[:, None]), unit((e2 * a[:, 0:1] - e1 * b[:, 0:1]) / d[:, None])
    def grid(s, v, fill=0.0): g = np.full((s.size, s.size) + v.shape[1:], fill, 'f4'); g[s.r, s.c] = v; return g
    def spread(s, g):
        """the colours carried on past each piece's edge, so nothing else shows along a seam"""
        i = nd.distance_transform_edt(s.tri < 0, return_distances=False, return_indices=True); return g[tuple(i)]
    def bumps(s, h, extra=None, most=1.2):
        """h: how far each dot stands out (10 cm units); extra: a normal already worked out for it, on the body. -> the picture's own normals"""
        H = s.spread(s.grid(h)); own = s.tri >= 0; dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2; k = s.dot[s.t]; n = s.n; T = unit(s.T[s.t] - n * (s.T[s.t] * n).sum(1, keepdims=True)); B = np.cross(n, T); B *= np.sign((B * s.B[s.t]).sum(1, keepdims=True)); gx, gy = np.clip(-dx[s.r, s.c] / k, -most, most), np.clip(dy[s.r, s.c] / k, -most, most)
        if extra is not None: z = np.maximum(0.25, (extra * n).sum(1)); gx, gy = gx + (extra * T).sum(1) / z, gy + (extra * B).sum(1) / z
        return unit(np.stack([gx, gy, np.ones_like(gx)], 1))
    def shade(s, samples=48, size=1024, dist=2.2):
        """how much of the sky each dot sees (0 to 1)"""
        import bl, bpy
        sc = bl.fresh(); o = bl.mesh('all', s.P, s.F, np.arange(len(s.F) * 3).reshape(-1, 3), s.U.reshape(-1, 2)); m = bpy.data.materials.new('m'); m.use_nodes = True; o.data.materials.append(m); im = bpy.data.images.new('ao', size, size, alpha=False, float_buffer=True, is_data=True); k = m.node_tree.nodes; t = k.new('ShaderNodeTexImage'); t.image = im; k.active = t
        w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = dist; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); sc.cycles.samples = samples; sc.render.bake.margin = 6; bpy.ops.object.bake(type='AO'); a = np.empty(size * size * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[::-1, :, 0]
        x, y = (s.c + 0.5) / s.size * size - 0.5, (s.r + 0.5) / s.size * size - 0.5; return nd.map_coordinates(nd.gaussian_filter(a, 0.7), [y, x], order=1, mode='nearest')
def srgb(x): x = np.clip(x, 0, 1); return np.where(x < 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - 0.055)
def lin(x): return np.where(x < 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
