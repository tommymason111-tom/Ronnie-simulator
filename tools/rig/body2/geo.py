# Geometry for the whole bodies (taken from Tommy's, tools/rig/body): meshes that are cut, joined, closed, posed and measured. numpy and scipy only.
# a mesh here: P points, F faces on them, uv and col by corner (faces x 3), W weights by point, tag by face.
import json, numpy as np, skin
from scipy.sparse import coo_matrix, diags, eye
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
V3 = lambda *a: np.array(a, float); unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def rot(axis, deg): a = unit(np.array(axis, float)); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def turn(a, b): a, b = unit(a), unit(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-9 else rot(c, np.degrees(np.arctan2(s, a @ b)))
smooth = lambda x: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(np.clip(x, 0, 1))
mir = V3(-1, 1, 1)
def tris(quads): return np.array([[q[0], q[1], q[2]] for q in quads] + [[q[0], q[2], q[3]] for q in quads if len(q) == 4])
def finer(V, quads, W):
    """each quad made four, on a smooth surface (Catmull and Clark's rule); the weights with it"""
    Q = np.array([q if len(q) == 4 else [*q, q[2]] for q in quads]); used = np.unique(Q); n = len(V); names = list(W); X = np.c_[V, np.stack([W[k] for k in names], 1)]; fp = X[Q].mean(1); E = np.sort(np.r_[Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]], 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); nq = len(Q)
    c = np.bincount(inv, minlength=len(u)); fs = np.zeros((len(u), X.shape[1])); np.add.at(fs, inv, np.tile(fp, (4, 1))); mid = X[u].mean(1); ep = np.where((c == 2)[:, None], (X[u].sum(1) + fs) / 4, mid)
    val = np.zeros(n); np.add.at(val, u.ravel(), 1); fa = np.zeros_like(X); np.add.at(fa, Q.ravel(), np.repeat(fp, 4, 0)); nf = np.zeros(n); np.add.at(nf, Q.ravel(), 1); ea = np.zeros_like(X); np.add.at(ea, u[:, 0], mid); np.add.at(ea, u[:, 1], mid); v = np.maximum(val, 1)[:, None]; Y = X.copy(); inner = np.zeros(n, bool); inner[used] = 1; inner[np.unique(u[c == 1])] = 0
    Y[inner] = ((fa / np.maximum(nf, 1)[:, None] + 2 * ea / v + (v - 3) * X) / v)[inner]; Z = np.r_[Y, ep, fp]; e = n + inv.reshape(4, nq); f = n + len(u) + np.arange(nq); q2 = np.concatenate([np.stack([Q[:, k], e[k], f, e[k - 1]], 1) for k in range(4)]); return Z[:, :3], [list(q) for q in q2], {k: Z[:, 3 + i] for i, k in enumerate(names)}
def group(W, heads, side): return sum((a for n, a in W.items() if n.endswith(side) and n.startswith(heads)), np.zeros(len(next(iter(W.values())))))
def mesh(P, F, uv=None, col=None, W=None, tag=''):
    n = len(F); return dict(P=np.asarray(P, float), F=np.asarray(F, int), uv=np.zeros((n, 3, 2)) if uv is None else uv, col=np.ones((n, 3, 3)) if col is None else col, W=W, tag=np.array([tag] * n, object) if isinstance(tag, str) else tag)
def take(m, keep):
    F = m['F'][keep]; u, inv = np.unique(F, return_inverse=True); return dict(P=m['P'][u], F=inv.reshape(-1, 3), uv=m['uv'][keep], col=m['col'][keep], W=None if m['W'] is None else m['W'][u], tag=m['tag'][keep])
def join(ms):
    o = 0; F = []
    for m in ms: F.append(m['F'] + o); o += len(m['P'])
    return dict(P=np.concatenate([m['P'] for m in ms]), F=np.concatenate(F), uv=np.concatenate([m['uv'] for m in ms]), col=np.concatenate([m['col'] for m in ms]), W=np.concatenate([m['W'] for m in ms]) if ms[0]['W'] is not None else None, tag=np.concatenate([m['tag'] for m in ms]))
def split(m, f, snap=.06):
    """every face cut where f (a number at each point) passes 0: (the mesh with its new points, f at them). Points near the line are moved onto it, so no slivers"""
    P, F, f = m['P'].copy(), m['F'], f.astype(float).copy(); E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); a, b = E.T; m0 = f[a] * f[b] < 0; t = np.zeros(len(E)); t[m0] = f[a[m0]] / (f[a[m0]] - f[b[m0]])
    mv = {}
    for e in np.where(m0)[0]:
        for v, tt in ((a[e], t[e]), (b[e], 1 - t[e])):
            if tt < snap and (v not in mv or tt < mv[v][0]): mv[v] = (tt, b[e] if v == a[e] else a[e])
    for v, (tt, o) in mv.items(): P[v] = P[v] + (P[o] - P[v]) * tt; f[v] = 0
    f[np.abs(f) < 1e-12] = 0; new = {}; Pn, Wn, Fo, Uo, Co, To = [], [], [], [], [], []; n = len(P); W = m['W']
    def cut(i, j):
        k = (i, j) if i < j else (j, i)
        if k not in new: tt = f[k[0]] / (f[k[0]] - f[k[1]]); new[k] = n + len(Pn); Pn.append(P[k[0]] + (P[k[1]] - P[k[0]]) * tt); Wn.append(W[k[0]] * (1 - tt) + W[k[1]] * tt if W is not None else 0)
        return new[k]
    s = np.sign(f); fs = s[F]; whole = ~((fs.max(1) > 0) & (fs.min(1) < 0))
    for q in np.where(~whole)[0]:
        v, u, c = F[q], m['uv'][q], m['col'][q]; poly = []
        for k in range(3):
            i, j = v[k], v[(k + 1) % 3]; poly.append((i, u[k], c[k]))
            if f[i] * f[j] < 0: tt = f[i] / (f[i] - f[j]); poly.append((cut(i, j), u[k] + (u[(k + 1) % 3] - u[k]) * tt, c[k] + (c[(k + 1) % 3] - c[k]) * tt))
        for side in (1, -1):
            r = [x for x in poly if (x[0] >= n) or s[x[0]] * side >= 0]
            for k in range(1, len(r) - 1): Fo.append([r[0][0], r[k][0], r[k + 1][0]]); Uo.append([r[0][1], r[k][1], r[k + 1][1]]); Co.append([r[0][2], r[k][2], r[k + 1][2]]); To.append(m['tag'][q])
    if not Fo: return dict(m, P=P), f
    out = dict(P=np.r_[P, np.array(Pn).reshape(-1, 3)], F=np.r_[F[whole], np.array(Fo)], uv=np.r_[m['uv'][whole], np.array(Uo)], col=np.r_[m['col'][whole], np.array(Co)], W=None if W is None else np.r_[W, np.array(Wn).reshape(-1, W.shape[1])], tag=np.r_[m['tag'][whole], np.array(To, object)])
    return out, np.r_[f, np.zeros(len(Pn))]
def keep_side(m, f, side=1):
    m, f = split(m, f); g = f[m['F']] * side; return take(m, g.sum(1) > 0)
def lap(n, F, P=None):
    """the skin's own smoothness (cotangents if P)"""
    if P is None: E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); w = np.ones(len(E)); i, j = E.T
    else:
        i, j, w = [], [], []
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)): u, v = P[F[:, a]] - P[F[:, c]], P[F[:, b]] - P[F[:, c]]; w.append(np.clip((u * v).sum(1) / (np.linalg.norm(np.cross(u, v), axis=1) + 1e-12), .02, 8) / 2); i.append(F[:, a]); j.append(F[:, b])
        i, j, w = map(np.concatenate, (i, j, w))
    A = coo_matrix((np.r_[w, w], (np.r_[i, j], np.r_[j, i])), shape=(n, n)).tocsr(); d = np.asarray(A.sum(1)).ravel(); return diags(1 / np.maximum(d, 1e-9)) @ A - eye(n)
def spread(n, F, P, fixed, val, order=2):
    """val at the fixed points carried smoothly over the rest (order 2: no crease where they meet)"""
    L = lap(n, F, P); K = L if order == 1 else L @ L; free = np.setdiff1d(np.arange(n), fixed); X = np.zeros((n, val.shape[1])); X[fixed] = val; K = K.tocsc(); X[free] = splu(K[free][:, free]).solve(-(K[free][:, fixed] @ val)); return X
def hits(o, d, P, F):
    """from each o along d: how far to the outermost skin (nan: none)"""
    a = P[F[:, 0]]; e1, e2 = P[F[:, 1]] - a, P[F[:, 2]] - a; out = np.full(len(o), np.nan)
    for i in range(len(o)):
        h = np.cross(d[i], e2); de = (e1 * h).sum(1); ok = np.abs(de) > 1e-14; iv = np.where(ok, 1 / np.where(ok, de, 1), 0); s = o[i] - a; u = (s * h).sum(1) * iv; q = np.cross(s, e1); v = (q @ d[i]) * iv; t = (e2 * q).sum(1) * iv; k = ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 1e-4)
        if k.any(): out[i] = t[k].max()
    return out
def ringloop(m):
    """the open edge(s) of a mesh, each as a list of points"""
    return [np.array(c[:-1] if c[0] == c[-1] else c) for c in skin.loops(m['F'])]
def zip_rings(m, la, lb, o, axis, white, colour):
    """two open rings round the same axis joined by a band of triangles; colour(point) is the skin's own there"""
    P = m['P']; ax = unit(axis); u = unit(np.cross(ax, [0.31, .2, .93])); v = np.cross(ax, u); an = lambda l: np.arctan2((P[l] - o) @ v, (P[l] - o) @ u)
    def order(l): t = an(l); s = np.sign(np.sum((np.diff(np.r_[t, t[0]]) + np.pi) % (2 * np.pi) - np.pi)); l = l if s > 0 else l[::-1]; return np.roll(l, -int(np.argmin(an(l))))
    A_, B_ = order(la), order(lb); ta, tb = np.unwrap(an(A_)), np.unwrap(an(B_)); tb += 2 * np.pi * np.round((ta[0] - tb[0]) / (2 * np.pi)); ta = np.r_[ta, ta[0] + 2 * np.pi]; tb = np.r_[tb, tb[0] + 2 * np.pi]; A_ = np.r_[A_, A_[0]]; B_ = np.r_[B_, B_[0]]; i = j = 0; T = []
    while i < len(A_) - 1 or j < len(B_) - 1:
        da = np.linalg.norm(P[A_[i + 1]] - P[B_[j]]) if i < len(A_) - 1 else 1e9; db = np.linalg.norm(P[B_[j + 1]] - P[A_[i]]) if j < len(B_) - 1 else 1e9
        if i < len(A_) - 1 and (j == len(B_) - 1 or (ta[i + 1] - tb[j + 1] < 0 if abs(ta[i + 1] - tb[j + 1]) > .12 else da < db)): T.append([A_[i], A_[i + 1], B_[j]]); i += 1
        else: T.append([A_[i], B_[j + 1], B_[j]]); j += 1
    T = np.array(T); c = P[T].mean(1); n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); r = c - o; r -= (r @ ax)[:, None] * ax
    if ((n * r).sum(1)).sum() < 0: T = T[:, [0, 2, 1]]
    k = len(T); return dict(m, F=np.r_[m['F'], T], uv=np.r_[m['uv'], np.tile(white, (k, 3, 1))], col=np.r_[m['col'], colour[T]], tag=np.r_[m['tag'], np.array(['join'] * k, object)])
def fill(m, white, colour, tag='fill'):
    """every hole closed: each ring of open edges gets its own lid (a point in the middle for the larger ones)"""
    for _ in range(4):
        F = m['F']; E = np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1); D = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; u, inv, c = np.unique(E, axis=0, return_inverse=True, return_counts=True); odd = c % 2 == 1; inv = inv.ravel()
        if not odd.any(): break
        near = {}
        for a, b in D[odd[inv]] if False else u[odd]: near.setdefault(int(a), set()).add(int(b)); near.setdefault(int(b), set()).add(int(a))
        dirn = {(int(a), int(b)) for a, b in D}; T = []; Pn = []; Wn = []; Cn = []; n = len(m['P'])
        while near:
            a = next(iter(near)); ch = [a]; at = {a: 0}
            while True:
                x = ch[-1]; b = near[x].pop(); near[b].discard(x)
                for q in (x, b):
                    if q in near and not near[q]: del near[q]
                if b in at:      # (a ring closed: lid it and go on from there)
                    r = ch[at[b]:]; ch = ch[:at[b] + 1]
                    for q in r[1:]: at.pop(q, None)
                    if (r[0], r[1]) in dirn: r = r[::-1]
                    if len(r) == 3: T.append(r)
                    elif len(r) > 3:
                        c0 = n + len(Pn); Pn.append(m['P'][r].mean(0)); Wn.append(m['W'][r].mean(0)); Cn.append(colour[r].mean(0)); T += [[r[k], r[(k + 1) % len(r)], c0] for k in range(len(r))]
                    if b not in near: break
                else: ch.append(b); at[b] = len(ch) - 1
                if ch[-1] not in near: break
        T = np.array(T); k = len(T); colour = np.r_[colour, np.array(Cn).reshape(-1, 3)]
        m = dict(P=np.r_[m['P'], np.array(Pn).reshape(-1, 3)], F=np.r_[F, T], uv=np.r_[m['uv'], np.tile(white, (k, 3, 1))], col=np.r_[m['col'], colour[T]], W=np.r_[m['W'], np.array(Wn).reshape(-1, m['W'].shape[1])], tag=np.r_[m['tag'], np.array([tag] * k, object)])
    return m, colour
LIN = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
SRGB = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)
class Pic:
    """his picture (linear), with a small plain white square in an unused corner of it for the skin and cloth that has no picture of its own"""
    def __init__(s, path, normal, uv, F, size=48):
        from PIL import Image, ImageDraw
        s.im = Image.open(path).convert('RGB'); s.nm = Image.open(normal).convert('RGB'); w, h = s.im.size; k = Image.new('L', (w // 4, h // 4)); d = ImageDraw.Draw(k)
        for t in uv[F] * [w / 4, h / 4]: d.polygon([tuple(p) for p in t], fill=255, outline=255)
        a = np.array(k) > 0; c = np.cumsum(np.cumsum(np.pad(a, ((1, 0), (1, 0))).astype(int), 0), 1); q = size // 4 + 4; bx = c[q:, q:] - c[:-q, q:] - c[q:, :-q] + c[:-q, :-q]; i = np.argwhere(bx == 0)
        y, x = i[len(i) // 2] * 4 + 8; s.im.paste((255, 255, 255), (int(x), int(y), int(x) + size, int(y) + size)); W, H = s.nm.size; r = W / w; s.nm.paste((128, 128, 255), (int(x * r), int(y * r), int((x + size) * r), int((y + size) * r)))
        s.white = np.array([(x + size / 2) / w, (y + size / 2) / h]); s.a = LIN(np.array(s.im).astype(float) / 255); s.free = len(i)
        from scipy.ndimage import uniform_filter; s.soft = np.dstack([uniform_filter(s.a[..., k], 9) for k in range(3)])
    def at(s, uv, soft=True): h, w, _ = s.a.shape; u = np.clip((uv[..., 0] * w).astype(int), 0, w - 1); v = np.clip((uv[..., 1] * h).astype(int), 0, h - 1); return (s.soft if soft else s.a)[v, u]
def colours(m, pic):
    """each point's own colour (the mean over its corners)"""
    c = pic.at(m['uv']) * m['col']; o = np.zeros_like(m['P']); n = np.zeros(len(o)); np.add.at(o, m['F'].ravel(), c.reshape(-1, 3)); np.add.at(n, m['F'].ravel(), 1); return o / np.maximum(n, 1)[:, None]
def section(P, F, o, d):
    a = P[F]; s = (a - o) @ d; out = []
    for i, j in ((0, 1), (1, 2), (2, 0)): m = s[:, i] * s[:, j] < 0; k = s[m, i] / (s[m, i] - s[m, j]); out.append(a[m, i] + (a[m, j] - a[m, i]) * k[:, None])
    return np.concatenate(out)
def girth(q, d):
    from scipy.spatial import ConvexHull
    u = unit(np.cross(d, [.2, .1, 1.])); v = np.cross(d, u); return float(ConvexHull(np.c_[q @ u, q @ v]).area)
def relax(m, n, w=None, k=.5):
    """the scan's small bumps and flats taken off, its size kept (smoothed and let back out, turn about)"""
    F = m['F']; P = m['P'].copy(); L = lap(len(P), F); u, c = skin.edge_count(F); e = np.unique(u[c == 1]); w = np.ones(len(P)) if w is None else w.copy(); w[e] = 0
    for _ in range(n): P += (k * w)[:, None] * (L @ P); P -= (k * 1.04 * w)[:, None] * (L @ P)
    return dict(m, P=P)
def denser(m, on, longest, tags='body'):
    """more points where `on` (by point) and an edge is longer than that, set on the curve of the skin between its two ends; nothing opened"""
    for _ in range(4):
        P, F = m['P'], m['F']; N = facing(m, P); D = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); E, inv, ct = np.unique(D, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); body = np.zeros(len(E), int); np.add.at(body, inv, np.tile(np.isin(m['tag'], tags), 3)); d = P[E[:, 1]] - P[E[:, 0]]; cut = (ct == 2) & (body == 2) & on[E].all(1) & (np.linalg.norm(d, axis=1) > longest)
        if not cut.any(): break
        n = len(P); at = np.full(len(E), -1); at[cut] = n + np.arange(cut.sum()); e = E[cut]; d = d[cut]; n0, n1 = N[e[:, 0]], N[e[:, 1]]; mid = P[e].mean(1) + ((d * n1).sum(1)[:, None] * n1 - (d * n0).sum(1)[:, None] * n0) / 8; k = len(F); c = at[inv].reshape(3, k).T; out, src, bc = [], [], []; I3 = np.eye(3); H = np.array([(I3[0] + I3[1]) / 2, (I3[1] + I3[2]) / 2, (I3[2] + I3[0]) / 2])      # (each face cut by how many of its edges are)
        cnt = (c >= 0).sum(1); f0 = cnt == 0; out.append(F[f0]); src.append(np.where(f0)[0]); bc.append(np.tile(I3, (f0.sum(), 1, 1)))
        def give(ix, tri, b): out.append(np.stack(tri, 1)); src.append(ix); bc.append(np.tile(np.array(b), (len(ix), 1, 1)))
        for r in range(3):
            a, b, z = r, (r + 1) % 3, (r + 2) % 3; ix = np.where((cnt == 1) & (c[:, a] >= 0))[0]; f, g = F[ix], c[ix]; give(ix, [f[:, a], g[:, a], f[:, z]], [I3[a], H[a], I3[z]]); give(ix, [g[:, a], f[:, b], f[:, z]], [H[a], I3[b], I3[z]])
            ix = np.where((cnt == 2) & (c[:, z] < 0))[0]; f, g = F[ix], c[ix]; give(ix, [g[:, a], f[:, b], g[:, b]], [H[a], I3[b], H[b]]); give(ix, [f[:, a], g[:, a], g[:, b]], [I3[a], H[a], H[b]]); give(ix, [f[:, a], g[:, b], f[:, z]], [I3[a], H[b], I3[z]])
        ix = np.where(cnt == 3)[0]; f, g = F[ix], c[ix]; [give(ix, [f[:, r], g[:, r], g[:, (r + 2) % 3]], [I3[r], H[r], H[(r + 2) % 3]]) for r in range(3)]; give(ix, [g[:, 0], g[:, 1], g[:, 2]], list(H))
        s = np.concatenate(src); b = np.concatenate(bc); m = dict(m, P=np.r_[P, mid], F=np.concatenate(out), uv=np.einsum('nij,njk->nik', b, m['uv'][s]), col=np.einsum('nij,njk->nik', b, m['col'][s]), W=np.r_[m['W'], m['W'][e].mean(1)], tag=m['tag'][s]); on = np.r_[on, np.ones(len(mid), bool)]
    return m
def about(p, R): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M
def posed(m, BN, M, dq=False):
    A_ = np.array([M.get(b, M['head']) for b in BN]); H = np.c_[m['P'], np.ones(len(m['P']))]; return np.einsum('vb,bij,vj->vi', m['W'], A_, H)[:, :3]
def facing(m, P):
    """each point's direction from the skin round it (not from the lids over old holes)"""
    k = ~np.isin(m['tag'], ['fill', 'hem']); N = skin.normals(P, m['F'][k]); z = np.linalg.norm(N, axis=1) < .5; N[z] = skin.normals(P, m['F'])[z]; return N
def unpose(m, BN, M, Q):
    A_ = np.einsum('vb,bij->vij', m['W'], np.array([M.get(b, M['head']) for b in BN])); return np.linalg.solve(A_[:, :3, :3], (Q - A_[:, :3, 3])[..., None])[..., 0]

# ---- skin and cloth with no picture of their own: small tiles of fine detail, made to match their own forearms and shins, in a strip added under their picture
TILE, OVER, PPM, MEAN = 448, 64, 2000., .80      # (each repeats every 448 pixels, 22 cm; the further 64 carry it on, so a triangle never crosses an edge)
def noise(rng, n, mm, band=.6):
    """soft even noise that repeats, its spots about mm across, spread 1"""
    f = np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]; r = np.hypot(*f) * PPM / 1000 * mm; z = np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * np.exp(-((np.log(r + 1e-6)) / band) ** 2)).real; return (z - z.mean()) / z.std()
def tiles(seed=5, mottle=.030, hairs=0., heather=.05):
    """[trunk and arms, legs, plain cloth, heather cloth] as pictures about MEAN, linear"""
    from scipy.ndimage import gaussian_filter
    from PIL import Image, ImageDraw
    out = []
    for i in range(4):
        rng = np.random.default_rng(seed + i)
        if i < 2:
            big, mid, fine, pore = noise(rng, TILE, 22), noise(rng, TILE, 8), noise(rng, TILE, 3), noise(rng, TILE, 1.4, .35); red = noise(rng, TILE, 14); L_ = 1 + mottle * (.55 * big + .55 * mid + .40 * fine + .30 * pore); k = mottle * (1.5 if i else 1.) * .8; t = np.stack([L_ * (1 + .25 * k * red), L_ * (1 - .8 * k * red), L_ * (1 - .9 * k * red)], 2)
            if i:      # (short fine hairs on the legs, as on their shins)
                h = Image.new('L', (TILE * 3, TILE * 3)); d = ImageDraw.Draw(h)
                for _ in range(int(900 * hairs)):
                    x, y = rng.uniform(TILE, 2 * TILE, 2); a = np.radians(rng.normal(90, 24)); l = rng.uniform(8, 20); [d.line([(x + ox, y + oy), (x + ox + l * np.cos(a), y + oy + l * np.sin(a))], fill=int(rng.uniform(60, 150)), width=1) for ox in (-TILE, 0, TILE) for oy in (-TILE, 0, TILE)]
                h = gaussian_filter(np.array(h).astype(float)[TILE:2 * TILE, TILE:2 * TILE] / 255, .7, mode='wrap'); t *= (1 - .45 * h)[..., None]
            else:      # (a few faint freckles)
                h = np.zeros((TILE, TILE))
                for _ in range(16): x, y = rng.integers(0, TILE, 2); h[y, x] = rng.uniform(.3, 1)
                h = gaussian_filter(h, 1.5, mode='wrap') * 14; t *= 1 - np.minimum(h, 1)[..., None] * [.10, .17, .19]
        elif i == 3: t = (1 + heather * (noise(rng, TILE, 2.2) + .8 * noise(rng, TILE, 6) + .6 * noise(rng, TILE, 1.2, .35)))[..., None] * np.ones(3)
        else: y, x = np.mgrid[:TILE, :TILE]; t = (1 + .05 * np.sin(2 * np.pi * x / 4) * np.sin(2 * np.pi * y / 4) + .03 * noise(rng, TILE, 6))[..., None] * np.ones(3)
        out.append(np.clip(t * MEAN, 0, 1))
    return out
def lettered(pic, T):
    """the strip added: pic's pictures grown at the foot, and pic.grow, which every uv already in use has to be multiplied by"""
    from PIL import Image
    w, h = pic.im.size; q = TILE + OVER; h2 = h + q; wrap = lambda a: np.pad(a, ((0, OVER), (0, OVER), (0, 0)), 'wrap'); im = Image.new('RGB', (w, h2), (255, 255, 255)); im.paste(pic.im, (0, 0)); W, H = pic.nm.size; r = W / w; H2 = round(h2 * r); nm = Image.new('RGB', (W, H2), (128, 128, 255)); nm.paste(pic.nm, (0, 0)); pic.tile = []
    for i, t in enumerate(T):
        im.paste(Image.fromarray((SRGB(wrap(t)) * 255).round().astype(np.uint8)), (i * q, h)); l = t.mean(2) / MEAN; gx, gy = (np.roll(l, -1, 1) - np.roll(l, 1, 1)) / 2, (np.roll(l, -1, 0) - np.roll(l, 1, 0)) / 2; s = (6., 6., 3., 3.)[i]; n = np.dstack([-gx * s, gy * s, np.ones_like(l)]); n /= np.linalg.norm(n, axis=2)[..., None]; a = Image.fromarray(((wrap(n) * .5 + .5) * 255).round().astype(np.uint8)); nm.paste(a.resize((round(q * r),) * 2) if r != 1 else a, (round(i * q * r), round(h * r))); pic.tile.append((i * q, h))
    pic.im, pic.nm, pic.size, pic.grow = im, nm, (w, h2), np.array([1, h / h2]); pic.white = np.array([(4 * q + 40) / w, (h + 40) / h2]); pic.a = LIN(np.array(im).astype(float) / 255); from scipy.ndimage import uniform_filter; pic.soft = np.dstack([uniform_filter(pic.a[..., k], 9) for k in range(3)]); return pic
def tiled(m, P, on, pic, i):
    """faces `on` read tile i, laid on flat from whichever side they face most"""
    p = P[m['F'][on]]; n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])); ax = n.argmax(1); uv = np.where((ax == 0)[:, None, None], p[..., [2, 1]], np.where((ax == 1)[:, None, None], p[..., [0, 2]], p[..., [0, 1]])) * [PPM, -PPM]; lo = uv.min(1, keepdims=True); m['uv'][on] = (np.array(pic.tile[i]) + .5 + uv - np.floor(lo / TILE) * TILE) / pic.size
