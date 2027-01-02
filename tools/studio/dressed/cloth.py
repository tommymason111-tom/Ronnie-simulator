# Small cloth tools: one smooth, still shape for a piece of cloth lying on a body (no simulation in time: the shape with the least strain, bend and pull, found by going round and round)
import sys, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../walk', HERE + '/../../rig/body']
import skin
from scipy.sparse import coo_matrix, csr_matrix, diags, eye, bmat
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
V3 = lambda *a: np.array(a, float); unit = lambda v: v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True)); ease = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def edges(F): return np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0)
def rim(F, n): u, c = skin.edge_count(F); o = np.zeros(n, bool); o[u[c == 1].ravel()] = 1; return o
def around(F, n):
    """the plain average of each point's neighbours, as a matrix"""
    E = edges(F); A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); return diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def cot(P, F):
    n = len(P); I, J, W = [], [], []
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)): u, v = P[F[:, a]] - P[F[:, c]], P[F[:, b]] - P[F[:, c]]; W.append(np.clip((u * v).sum(1) / (np.linalg.norm(np.cross(u, v), axis=1) + 1e-12), .05, 5) / 2); I.append(F[:, a]); J.append(F[:, b])
    I, J, W = map(np.concatenate, (I, J, W)); A = coo_matrix((np.r_[W, W], (np.r_[I, J], np.r_[J, I])), shape=(n, n)).tocsr(); return A - diags(np.asarray(A.sum(1)).ravel())
def flat(P, F):
    """each face laid flat: the matrix that gives how it's stretched and turned from its points, and its area"""
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; e1 = b - a; l = np.maximum(np.linalg.norm(e1, axis=1), 1e-7); x = e1 / l[:, None]; n = np.cross(e1, c - a); A2 = np.maximum(np.linalg.norm(n, axis=1), 1e-10); u = ((c - a) * x).sum(1); v = A2 / l
    D = np.zeros((len(F), 2, 3)); D[:, 0, 1] = 1 / l; D[:, 0, 0] = -1 / l; D[:, 1, 2] = 1 / v; D[:, 1, 1] = -u / (l * v); D[:, 1, 0] = -(1 - u / l) / v; return D, A2 / 2
class Sheet:
    """rest: the points' places before (what sets its size); F: faces. solve() moves x"""
    def __init__(s, x, F, rest, lo=.88, hi=1.03, bend=.008):
        s.x, s.F, s.lo, s.hi = x.copy(), F, lo, hi; n = s.n = len(x); s.D, s.A = flat(rest, F); s.a = np.bincount(F.ravel(), np.repeat(s.A / 3, 3), n); m = len(F); r = np.arange(m)
        G = [coo_matrix((s.D[:, k].ravel(), (np.repeat(r, 3), F.ravel())), shape=(m, n)).tocsr() for k in (0, 1)]; s.G = G; s.K = sum(g.T @ diags(s.A) @ g for g in G); C = cot(rest, F); inv = 1 / np.maximum(s.a, 1e-9); on = (~rim(F, n)).astype(float); s.C = diags(on * inv) @ C; s.on = on; b = np.broadcast_to(np.asarray(bend, float), n); s.bend = b; s.B = s.C.T @ diags(b ** 2 * s.a) @ s.C; s.springs = None
    def tie(s, i, j, t, j2, k):
        """point i held to the place (1-t) j + t j2"""
        m = len(i); r = np.arange(m); s.S = coo_matrix((np.r_[np.ones(m), -(1 - t), -t], (np.r_[r, r, r], np.r_[i, j, j2])), shape=(m, s.n)).tocsr(); s.springs = k * s.S.T @ s.S
    def solve(s, times, pull, to, hits, g=.03, curl=None, say=None, relax=1.):
        """pull: how hard each point is drawn to `to`; hits(x) -> list of (points, where to, how hard); curl: how much of its own bend each point keeps (of `to`'s)"""
        h0 = 0 if curl is None else (s.C @ to); h = 0 if curl is None else np.linalg.norm(h0, axis=1) * curl * np.sign((h0 * skin.normals(to, s.F)).sum(1))
        for it in range(times):
            E = np.stack([g_ @ s.x for g_ in s.G], 2); U, S, V = np.linalg.svd(E, full_matrices=False); Pr = (U * np.clip(S, np.reshape(s.lo, (-1, 1)), s.hi)[:, None]) @ V; b = sum(g_.T @ (s.A[:, None] * Pr[:, :, k]) for k, g_ in enumerate(s.G))
            if curl is not None: b = b + s.C.T @ ((s.bend ** 2 * s.a * h)[:, None] * skin.normals(s.x, s.F))
            d = pull * s.a; b = b + d[:, None] * to; b[:, 1] -= g * s.a; d = d + 30. * s.a; b = b + (30. * s.a)[:, None] * s.x
            for i, p, k in hits(s.x): w = np.zeros(s.n); np.add.at(w, i, k * s.a[i]); d = d + w; b = b + np.stack([np.bincount(i, k * s.a[i] * p[:, q], s.n) for q in range(3)], 1)
            M = s.K + s.B + diags(d + 1e-9)
            if s.springs is not None: M = M + s.springs
            x = splu(M.tocsc(), permc_spec='MMD_AT_PLUS_A', diag_pivot_thresh=0., options=dict(SymmetricMode=True)).solve(b); mv = np.linalg.norm(x - s.x, axis=1).max(); s.x = s.x + relax * (x - s.x)
            if say and it % say == say - 1: print('  ', it + 1, 'moved %.2f mm' % (1000 * mv), 'stretch 1..99%%: %.2f %.2f, squash %.2f' % (np.percentile(S[:, 0], 50), np.percentile(S[:, 0], 99), np.percentile(S[:, 1], 1)), flush=True)
            if mv < 2e-5: break
        return s.x
class Solid:
    """something cloth can't go into: points and which way is out"""
    def __init__(s, P, F, reach=.06, k=3):
        u = np.unique(F); s.P, s.N = P[u], skin.normals(P, F)[u]; s.T = cKDTree(s.P); s.reach, s.k = reach, k
    def near(s, x):
        d, i = s.T.query(x, k=s.k, workers=-1); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); p = (s.P[i] * w[..., None]).sum(1); n = unit((s.N[i] * w[..., None]).sum(1)); return ((x - p) * n).sum(1), n, d[:, 0]
    def hit(s, x, on, off, k=1e5):
        i = np.where(on)[0]; h, n, d = s.near(x[i]); o = np.broadcast_to(off, len(on))[i]; q = (h < o) & (d < s.reach) & (d * d - h * h < .012 ** 2); return i[q], x[i[q]] + n[q] * (o[q] - h[q])[:, None], k
