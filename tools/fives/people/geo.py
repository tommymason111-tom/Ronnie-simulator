# geo.py: plain-numpy modelling for the made-up people: a bit of mesh cut along a line, puffed out, smoothed, given an edge; turned and
# boxed shapes for their hats and kit; rays on to what's already there. A mesh here is a Part: points P (n, 3), triangles F (m, 3), each
# corner's place on its own picture (uv, (m, 3, 2)) and on its piece of the finished one (ch, (m, 3, 2), in 10 cm units; None: worked out later)
import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

class Part:
    def __init__(s, name, P, F, uv=None, ch=None, mat=None, piece=1, dens=1.0, **at):
        s.name, s.P, s.F = name, np.asarray(P, float), np.asarray(F, int); s.uv = None if uv is None else np.asarray(uv, float); s.ch = None if ch is None else np.asarray(ch, float)
        s.mat, s.piece, s.dens, s.at, s.N = mat or name, piece, dens, {k: np.asarray(v, float) for k, v in at.items()}, None      # (piece: 0 skin, 1 clothes, as js/legs.js wants; dens: how sharp its picture is, against the rest; at: numbers of its own for each point)
    def copy(s, **o):
        q = Part(s.name, s.P.copy(), s.F.copy(), None if s.uv is None else s.uv.copy(), None if s.ch is None else s.ch.copy(), s.mat, s.piece, s.dens, **{k: v.copy() for k, v in s.at.items()}); q.N = None if s.N is None else s.N.copy()
        for k, v in o.items(): setattr(q, k, v)
        return q
    def turn(s): q = s.copy(); q.P = s.P[:, [0, 2, 1]] * [1, -1, 1]; return q      # (its up to its front)
def tris(F, *C):
    """fours (a triangle has its first corner again) into threes; the same for each corner's own numbers C (m, 4, ..)"""
    F = np.asarray(F); q = F[:, 3] != F[:, 0]; T = np.concatenate([F[:, [0, 1, 2]], F[q][:, [0, 2, 3]]]); return (T, *[np.concatenate([c[:, [0, 1, 2]], c[q][:, [0, 2, 3]]]) for c in C])
def tidy(p, keep=None):
    """only the triangles in keep, and the points they use; none with two corners the same"""
    F = p.F if keep is None else p.F[keep]; good = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0]); u, inv = np.unique(F[good], return_inverse=True); q = p.copy()
    pick = lambda a: None if a is None else (a if keep is None else a[keep])[good]
    q.F = inv.reshape(-1, 3); q.uv, q.ch = pick(p.uv), pick(p.ch); q.P = p.P[u]; q.at = {k: v[u] for k, v in p.at.items()}; q.N = None if p.N is None else p.N[u]; return q
def join(name, L, mat=None, **o):
    P, F, uv, ch, n = [], [], [], [], 0
    for p in L: P.append(p.P); F.append(p.F + n); n += len(p.P); uv.append(p.uv if p.uv is not None else np.zeros((len(p.F), 3, 2))); ch.append(p.ch)
    ks = set(k for p in L for k in p.at); q = Part(name, np.concatenate(P), np.concatenate(F), np.concatenate(uv), np.concatenate(ch) if all(c is not None for c in ch) else None, mat or L[0].mat, L[0].piece, L[0].dens, **{k: np.concatenate([p.at.get(k, np.zeros(len(p.P))) for p in L]) for k in ks})
    if all(p.N is not None for p in L): q.N = np.concatenate([p.N for p in L])
    for k, v in o.items(): setattr(q, k, v)
    return q
def fnormals(P, F): return np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
def unit(v): return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))
def normals(P, F, weld=True):
    """smooth normals (points in the same place count as one)"""
    ix = np.arange(len(P))
    if weld and len(P): _, ix = np.unique(np.round(P * 2000).astype(int), axis=0, return_inverse=True); ix = ix.ravel()
    n = fnormals(P, F); N = np.zeros((ix.max() + 1, 3))
    for c in range(3):      # (weighed by the angle at each corner: a long thin triangle doesn't pull it over)
        a, b = P[F[:, (c + 1) % 3]] - P[F[:, c]], P[F[:, (c + 2) % 3]] - P[F[:, c]]; w = np.arccos(np.clip((unit(a) * unit(b)).sum(1), -1, 1)); np.add.at(N, ix[F[:, c]], unit(n) * w[:, None])
    return unit(N)[ix]
def adj(F, n):
    a = F[:, [0, 1, 2, 1, 2, 0]].ravel(); b = F[:, [1, 2, 0, 0, 1, 2]].ravel(); A = coo_matrix((np.ones(len(a)), (a, b)), (n, n)).tocsr(); A.data[:] = 1; return A
def smooth(P, F, it=10, k=0.5, w=None, back=0.0):
    """each point eased towards the middle of its neighbours (w: how much, each point; back: how much of the shrinking is undone each time)"""
    A = adj(F, len(P)); d = np.maximum(1, np.asarray(A.sum(1)).ravel()); L = diags(1 / d) @ A; w = np.ones(len(P)) if w is None else w; X = np.asarray(P, float).copy()
    for _ in range(it):
        X = X + (L @ X - X) * (k * w)[:, None] if X.ndim > 1 else X + (L @ X - X) * k * w
        if back: X = X - (L @ X - X) * (back * w)[:, None] if X.ndim > 1 else X - (L @ X - X) * back * w
    return X
def pieces(F, n): return connected_components(adj(F, n), False)[1]
def clip(p, f):
    """what's left where f (a number for each point) is over nothing, cut cleanly along the line where it's nothing"""
    q = p.copy(); q.N = None; f = np.where(np.abs(f) < 1e-6, 1e-6, f); F = p.F; s = f[F] > 0; k = s.sum(1); at = dict(q.at); newP, newA, key = [], [], {}
    out, outu, outc = [F[k == 3]], [None if p.uv is None else p.uv[k == 3]], [None if p.ch is None else p.ch[k == 3]]
    P = p.P; n = len(P); ex = []; F2, U2, C2 = [], [], []
    def cut(a, b):
        e = (min(a, b), max(a, b))
        if e not in key: t = f[e[0]] / (f[e[0]] - f[e[1]]); key[e] = n + len(ex); ex.append((e[0], e[1], t))
        return key[e]
    for i in np.nonzero((k == 1) | (k == 2))[0]:
        v, sg = F[i], s[i]; poly = []
        for c in range(3):
            d = (c + 1) % 3
            if sg[c]: poly.append((v[c], c, c, 0.0))
            if sg[c] != sg[d]: t = f[v[c]] / (f[v[c]] - f[v[d]]); poly.append((cut(v[c], v[d]), c, d, t))
        for j in range(1, len(poly) - 1):
            T = (poly[0], poly[j], poly[j + 1]); F2.append([x[0] for x in T])
            if p.uv is not None: U2.append([p.uv[i, x[1]] * (1 - x[3]) + p.uv[i, x[2]] * x[3] for x in T])
            if p.ch is not None: C2.append([p.ch[i, x[1]] * (1 - x[3]) + p.ch[i, x[2]] * x[3] for x in T])
    if ex:
        a = np.array([e[0] for e in ex]); b = np.array([e[1] for e in ex]); t = np.array([e[2] for e in ex]); mixd = lambda v: np.concatenate([v, v[a] * (1 - (t[:, None] if v.ndim > 1 else t)) + v[b] * (t[:, None] if v.ndim > 1 else t)])
        q.P = mixd(P); q.at = {kk: mixd(v) for kk, v in at.items()}; q.F = np.concatenate([out[0], np.array(F2, int).reshape(-1, 3)])
        if p.uv is not None: q.uv = np.concatenate([outu[0], np.array(U2).reshape(-1, 3, 2)])
        if p.ch is not None: q.ch = np.concatenate([outc[0], np.array(C2).reshape(-1, 3, 2)])
    else: q.F = out[0]; q.uv, q.ch = outu[0], outc[0]
    return tidy(q)
def rim_edges(F):
    """the edges with a triangle on one side only, each the way round its triangle has it"""
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); k = np.sort(E, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); return E[i[c == 1]]
def loops(F):
    nx = {a: b for a, b in rim_edges(F).tolist()}; out = []
    while nx:
        a, b = nx.popitem(); L = [a]
        while b in nx: L.append(b); b = nx.pop(b)
        out.append(L)
    return sorted(out, key=len, reverse=True)
def plug(p, most):
    """little holes (less than most round) filled in"""
    q = p.copy(); n = len(q.P); P, F = [q.P], [q.F]
    for l in loops(q.F):
        l = np.array(l); Q = q.P[l]
        if len(l) > 2 and np.linalg.norm(Q - np.roll(Q, 1, 0), axis=1).sum() < most: P.append(Q.mean(0)[None]); F.append(np.stack([np.roll(l, -1), l, np.full(len(l), n)], 1)); n += 1
    q.P, q.F = np.concatenate(P), np.concatenate(F); q.uv = q.ch = q.N = None; q.at = {}; return q
def quarter(p, near):
    """every triangle touching the points in near cut into four (its neighbours in two or three, so nothing opens up): a smoother cut line, later"""
    F = p.F; E = {}; P = list(p.P); hot = near[F].any(1); mid = lambda a, b: E.get((min(a, b), max(a, b)))
    for t in F[hot].tolist():
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            e = (min(a, b), max(a, b))
            if e not in E: E[e] = len(P); P.append((p.P[a] + p.P[b]) / 2)
    out = []
    for a, b, c in F.tolist():
        x, y, z = mid(a, b), mid(b, c), mid(c, a); n = sum(v is not None for v in (x, y, z))
        if n == 0: out.append((a, b, c))
        elif n == 3: out += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
        else:
            for _ in range(3):      # (turned so its first side's the cut one, and with two, its last side's the whole one)
                if x is not None and z is None: break
                a, b, c, x, y, z = b, c, a, y, z, x
            out += [(a, x, c), (x, b, c)] if y is None else [(a, x, c), (x, y, c), (x, b, y)]
    q = p.copy(); q.P, q.F = np.array(P), np.array(out, int); q.uv = q.ch = q.N = None; q.at = {}; return q
def hem(p, steps, only=None, mat=None):
    """an edge turned in all round where it stops: steps [(in along the surface, down into it), ..] in 10 cm. The edge's points are moved out by the first, then rows added"""
    N = normals(p.P, p.F, False); L = [l for l in loops(p.F) if len(l) > 5 and (only is None or only(p.P[l]))]; P, F = [p.P], [p.F]; n = len(p.P); at = {k: [v] for k, v in p.at.items()}; add = []
    for l in L:
        l = np.array(l); Q = p.P[l]; t = unit(np.roll(Q, -1, 0) - np.roll(Q, 1, 0)); t = unit(sum(np.roll(t, j, 0) for j in (-2, -1, 0, 1, 2))); m = unit(sum(np.roll(N[l], j, 0) for j in range(-4, 5))); o = unit(np.cross(t, m)); prev = l      # (o: outwards along the surface)
        for a, b in steps:
            P.append(Q + o * a - m * b); cur = np.arange(n, n + len(l)); n += len(l); i, j = np.arange(len(l)), np.roll(np.arange(len(l)), -1)
            add.append(np.stack([prev[j], prev[i], cur[i]], 1)); add.append(np.stack([prev[j], cur[i], cur[j]], 1)); prev = cur
            for k in at: at[k].append(p.at[k][l])
    q = p.copy(); q.P = np.concatenate(P); q.at = {k: np.concatenate(v) for k, v in at.items()}; extra = np.concatenate(add) if add else np.zeros((0, 3), int); q.F = np.concatenate([p.F, extra]); q.N = None
    if q.uv is not None: q.uv = np.concatenate([q.uv, np.zeros((len(extra), 3, 2))])
    q.ch = None; return q
def turned(name, prof, seg=48, sx=1.0, sz=1.0, caps=(False, False), mat=None, **o):
    """a shape turned on a lathe: prof [(radius, height), ..] from the bottom up, outside facing out"""
    R = np.array(prof, float); m = len(R); a = np.arange(seg + 1) / seg * 2 * np.pi; P = np.stack([np.outer(R[:, 0], np.sin(a)) * sx, np.repeat(R[:, 1:2], seg + 1, 1), np.outer(R[:, 0], np.cos(a)) * sz], -1)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(seg), indexing='ij'); q = i * (seg + 1) + j; q = q.ravel(); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))])
    F = np.concatenate([np.stack([q, q + 1, q + seg + 2], 1), np.stack([q, q + seg + 2, q + seg + 1], 1)]); U = np.stack(np.broadcast_arrays(a[None, :] / (2 * np.pi), s[:, None] / s[-1]), -1).reshape(-1, 2)
    return tidy(Part(name, P.reshape(-1, 3), F, U[F], None, mat, **o))
def sheet(name, P, mat=None, **o):
    """a surface from a grid of points (r, c, 3)"""
    r, c = P.shape[:2]; i, j = np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing='ij'); q = (i * c + j).ravel(); F = np.concatenate([np.stack([q, q + 1, q + c + 1], 1), np.stack([q, q + c + 1, q + c], 1)])
    U = np.stack(np.meshgrid(np.linspace(0, 1, c), np.linspace(0, 1, r)), -1).reshape(-1, 2); return tidy(Part(name, P.reshape(-1, 3), F, U[F], None, mat, **o))
def sheet_f(sh):
    r, c = sh[:2]; i, j = np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing='ij'); q = (i * c + j).ravel(); return np.concatenate([np.stack([q, q + 1, q + c + 1], 1), np.stack([q, q + c + 1, q + c], 1)])
def tube(name, L, r, side=6, mat=None, caps=True, **o):
    """a cable or a strap along points L, r thick (or a list)"""
    L = np.asarray(L, float); t = unit(np.gradient(L, axis=0)); r = np.broadcast_to(r, len(L)); u = np.array([0, 1, 0.]) if abs(t[0, 1]) < 0.9 else np.array([1, 0, 0.]); G = []
    for i in range(len(L)): x = unit(np.cross(u, t[i])); u = np.cross(t[i], x); a = np.arange(side + 1) / side * 2 * np.pi; G.append(L[i] + r[i] * (np.outer(np.cos(a), x) + np.outer(np.sin(a), u)))
    if caps: G = [np.repeat(L[:1], side + 1, 0)] + G + [np.repeat(L[-1:], side + 1, 0)]
    q = sheet(name, np.array(G), mat, **o); return q
def box(name, w, h, d, r=0.05, seg=1, mat=None, taper=0.0, **o):
    """a box with rounded edges, standing on its back (z from 0 out to d), its middle at the origin. taper: how much narrower the front is"""
    pts, F = [], []; n = 0; hw, hh = w / 2, h / 2; ring = []
    a = [(k + i / seg) * np.pi / 2 for k in range(4) for i in range(seg + 1)]; cx = [1, -1, -1, 1]; cy = [1, 1, -1, -1]
    def outline(e, z): q = max(r + e, 0.15 * r); b = r + (q - r - e); return np.array([[cx[i // (seg + 1)] * (hw - b) + np.cos(t) * q, cy[i // (seg + 1)] * (hh - b) + np.sin(t) * q, z] for i, t in enumerate(a)])      # (in past the corners' own roundness: they go in with it, small, never inside out)
    R = [outline(0, 0.0), outline(-taper * 0.8, d - r)] + [outline(-taper - r * (1 - np.cos(t)), d - r + r * np.sin(t)) for t in [np.pi / 2 * (i + 1) / seg for i in range(seg)]] + [outline(-taper - r - min(w, h) * 0.05, d)]; m = len(a); P = np.concatenate(R + [[[0, 0, d]]])
    for i in range(len(R) - 1):
        q = np.arange(m) + i * m; k = np.roll(np.arange(m), -1) + i * m; F += [np.stack([q, k, k + m], 1), np.stack([q, k + m, q + m], 1)]
    q = np.arange(m) + (len(R) - 1) * m; k = np.roll(np.arange(m), -1) + (len(R) - 1) * m; F.append(np.stack([q, k, np.full(m, len(P) - 1)], 1)); F = np.concatenate(F)
    U = np.stack([P[:, 0] / w + 0.5, P[:, 1] / h + 0.5], 1); return Part(name, P, F, U[F], None, mat, **o)
def put(p, at, out, up=(0, 1, 0), lift=0.0):
    """a shape made at the origin (its z the way it faces) stood at a point, facing out"""
    z = unit(np.asarray(out, float)); x = unit(np.cross(up, z)); y = np.cross(z, x); q = p.copy(); R = np.stack([x, y, z], 1); q.P = p.P @ R.T + np.asarray(at) + z * lift
    if q.N is not None: q.N = q.N @ R.T
    return q
class Rays:
    """rays on to a set of triangles"""
    def __init__(s, P, F):
        import bpy; from mathutils.bvhtree import BVHTree; s.t = BVHTree.FromPolygons(np.asarray(P).tolist(), np.asarray(F).tolist()); s.N = normals(P, F); s.P, s.F = P, F
    def hit(s, o, d, far=1e3):
        h = s.t.ray_cast(list(map(float, o)), list(map(float, d)), far); return None if h[0] is None else (np.array(h[0]), np.array(h[1]), h[2])
    def near(s, p): h = s.t.find_nearest(list(map(float, p))); return np.array(h[0]), np.array(h[1]), h[2]
    def inside(s, p):      # (which side of the nearest bit of skin)
        q, n, _ = s.near(p); return (np.asarray(p) - q) @ n < 0
def around(rays, y, c, n=64, frm=12.0, reach=20):
    """how far out the surface is all the way round at height y, from the middle c = (x, z): (n, 3) points, from the front round by their left"""
    out = []
    for a in np.arange(n) / n * 2 * np.pi: d = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([c[0], y, c[1]]) + d * frm; h = rays.hit(o, -d, reach); out.append(h[0] if h else o - d * frm)
    return np.array(out)
