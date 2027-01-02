# HOW HIS CLOTHES HANG IN THE PHOTO: each edge of the overshirt, the T-shirt and the shorts, read off the picture, and the same edge found on the model
import numpy as np, math
from scipy.interpolate import RBFInterpolator
P_ = lambda *a: np.array(a, float).reshape(-1, 2)
PH = dict(
 placket_l=P_(247,400, 222,450, 220,500, 228,550, 236,600, 244,650, 252,700, 262,750, 271,800, 280,850, 287,907),
 placket_r=P_(152,400, 128,450, 106,500, 95,550, 84,600, 79,650, 82,700, 85,750, 88,800, 86,850, 84,893),
 hem_l=P_(287,907, 325,893, 365,868, 410,864, 440,868, 462,878), hem_r=P_(84,893, 50,902, 20,905),
 side_l=P_(452,560, 456,640, 459,700, 460,760, 463,800, 463,850, 462,877), side_r=P_(26,480, 25,560, 27,640, 30,700, 31,750, 27,800, 19,850, 20,905),
 out=P_(425,383, 447,400, 480,450, 500,500, 515,550, 530,600, 541,650, 552,677), inn=P_(388,420, 388,480, 388,540, 392,600, 402,679),
 tee_hem=P_(78,985, 150,990, 230,990, 320,984, 400,970, 476,949), tee_l=P_(80,900, 79,940, 78,985), tee_r=P_(462,880, 468,915, 476,949),
 sh_l=P_(96,890, 92,940, 84,980, 77,1000, 76,1080, 77,1160, 78,1240, 75,1305), sh_r=P_(424,880, 432,935, 447,975, 461,1050, 474,1100, 487,1150, 498,1200, 507,1250, 519,1318), sh_hem_r=P_(75,1305, 95,1335, 130,1355, 175,1361, 225,1350, 265,1335), sh_hem_l=P_(308,1340, 330,1362, 370,1372, 410,1370, 460,1355, 500,1335, 519,1318))
def along(P, n): L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, L[-1], n); return np.c_[np.interp(t, L, P[:, 0]), np.interp(t, L, P[:, 1])]
def rim(P, F):
    key, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[F]; e = np.sort(np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]], 1); u, c = np.unique(e, axis=0, return_counts=True); on = np.zeros(len(key), bool); on[u[c == 1].ravel()] = 1; return on[inv]
def pull(pairs, s, keep=.0, smooth=1.): a = np.concatenate([p for p, _ in pairs]); b = np.concatenate([q for _, q in pairs]); _, i = np.unique(np.round(a), axis=0, return_index=True); a, b = a[i], b[i]; f = RBFInterpolator(a, b - a, kernel='linear', smoothing=smooth); return f(np.clip(s, a.min(0) - 15, a.max(0) + 15))
def edge(s, order, n=None): p = s[order]; return p
def shirt(Q, F, s, al, ar, hem=.955):
    """Q: standing, s: where each point is in the picture now; al, ar: how much each is left or right sleeve -> how far each should move in the picture"""
    r = rim(Q, F); body = (al < .3) & (ar < .3); pairs = []
    for q, nm in ((1, 'l'), (-1, 'r')):
        i = np.where(r & body & (Q[:, 2] > .02) & (Q[:, 0] * q > 0) & (np.abs(Q[:, 0]) < .125) & (Q[:, 1] > hem) & (Q[:, 1] < 1.36))[0]; i = i[np.argsort(-Q[i, 1])]; ph = PH['placket_' + nm]; ys = np.interp(s[i, 1], [s[i, 1].min(), s[i, 1].max()], [max(s[i, 1].min(), 400), ph[-1, 1]]); pairs.append((s[i], np.c_[np.interp(ys, ph[:, 1], ph[:, 0]), ys]))
        i = np.where(r & body & (Q[:, 2] > .0) & (Q[:, 0] * q > 0) & (Q[:, 1] < hem + .03))[0]; i = i[np.argsort(np.abs(Q[i, 0]))]; pairs.append((s[i], along(PH['hem_' + nm], len(i))))
        ph = PH['side_' + nm]
        for y0, y1 in zip(ph[:-1, 1], ph[1:, 1]):
            k = np.where(body & (s[:, 1] >= y0) & (s[:, 1] < y1) & (Q[:, 1] < 1.22))[0]
            if len(k): j = k[(s[k, 0] * q).argmax()]; pairs.append((s[j:j + 1], np.array([[np.interp(s[j, 1], ph[:, 1], ph[:, 0]), s[j, 1]]])))
    pairs += shoulder(s, Q); top = np.where((Q[:, 1] > 1.41) & (np.abs(Q[:, 0]) < .085))[0][::5]; pairs.append((s[top], s[top])); d = pull(pairs, s); return d, pairs
SHO = P_(20,474, 28,456, 40,440, 60,418, 90,392, 120,378, 145,364), P_(325,347, 360,359, 400,373, 425,383, 447,400)
def shoulder(s, Q):
    o = []
    for ph in SHO:
        for x in np.arange(ph[0, 0] + 4, ph[-1, 0], 13.):
            k = np.where((np.abs(s[:, 0] - x) < 6) & (Q[:, 1] > 1.2))[0]
            if len(k): j = k[s[k, 1].argmin()]; o.append((s[j:j + 1], np.array([[s[j, 0], np.interp(s[j, 0], ph[:, 0], ph[:, 1])]])))
    return o
def sleeve(Q, s, al, sh, ax, L):
    t = (Q - sh) @ ax; pairs = []; on = al > .5; lo, hi = t[on].min(), t[on].max(); O, I = along(PH['out'], 9), along(PH['inn'], 9)
    for k, f in enumerate(np.linspace(0, 1, 9)):
        z = on & (np.abs(t - (lo + (hi - lo) * f)) < .018); p = s[z]; a, b = p[(p @ [.94, -.34]).argmax()], p[(p @ [.94, -.34]).argmin()]; pairs += [(a[None], O[k][None]), (b[None], I[k][None])]
    pairs += [p for p in shoulder(s, Q) if p[1][0, 0] > 300]; return pull(pairs, s, smooth=2.), pairs
def tee(Q, F, s):
    r = rim(Q, F); i = np.where(r & (Q[:, 1] < .87) & (Q[:, 2] > .0))[0]; i = i[np.argsort(s[i, 0])]; pairs = [(s[i], along(PH['tee_hem'], len(i)))]
    for q, nm in ((-1, 'l'), (1, 'r')):
        ph = PH['tee_' + nm]
        for y in ph[:-1, 1]: k = np.where((np.abs(s[:, 1] - y) < 12))[0]; j = k[(s[k, 0] * q).argmax()]; pairs.append((s[j:j + 1], np.array([[np.interp(s[j, 1], ph[:, 1], ph[:, 0]), s[j, 1]]])))
    top = np.where(Q[:, 1] > 1.10)[0][::7]; pairs.append((s[top], s[top])); return pull(pairs, s), pairs
def shorts(Q, F, s):
    r = rim(Q, F); pairs = []
    for q, nm in ((-1, 'r'), (1, 'l')):
        i = np.where((Q[:, 1] < .60) & (Q[:, 0] * q > .012))[0]; ph = PH['sh_hem_' + nm]; ph = ph[np.argsort(ph[:, 0])]; a, b = i[(s[i] @ [-.75, .66]).argmax()], i[(s[i] @ [.75, .66]).argmax()]; pairs.append((s[[a, b]], ph[[0, -1]])); B = np.linspace(s[a, 0], s[b, 0], 12)
        for x0, x1 in zip(B[1:-2], B[2:-1]):
            z = i[(s[i, 0] >= x0) & (s[i, 0] < x1)]
            if len(z): j = z[s[z, 1].argmax()]; f = (s[j, 0] - B[0]) / (B[-1] - B[0]); L = along(ph, 101); pairs.append((s[j:j + 1], L[round(f * 100)][None]))
    for q, nm in ((-1, 'l'), (1, 'r')):
        ph = PH['sh_' + nm]
        for y in np.linspace(ph[0, 1], ph[-1, 1] - 40, 14): k = np.where(np.abs(s[:, 1] - y) < 9)[0]; j = k[(s[k, 0] * q).argmax()]; pairs.append((s[j:j + 1], np.array([[np.interp(s[j, 1], ph[:, 1], ph[:, 0]), s[j, 1]]])))
    return pull(pairs, s, smooth=40.), pairs
def unroll(P, F, up, side):      # a piece of cloth laid flat, threads straight: up(n x 3 normals) gives which way the cloth's length runs on each face
    import scipy.sparse as sp, scipy.sparse.linalg as sl
    key, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); f = inv.ravel()[F]; V = key; a, b, c = V[f[:, 0]], V[f[:, 1]], V[f[:, 2]]; n = np.cross(b - a, c - a); A = np.linalg.norm(n, axis=1); ok = A > 1e-10; n = n / np.maximum(A, 1e-12)[:, None]; d = up(n, (a + b + c) / 3); d = d - n * (d * n).sum(1)[:, None]; d /= np.maximum(np.linalg.norm(d, axis=1), 1e-9)[:, None]; e = np.cross(d, n) * side; m = len(V); R = np.arange(len(f)); out = []
    G = [np.cross(n, x) / np.maximum(A, 1e-12)[:, None] for x in (c - b, a - c, b - a)]; w = np.sqrt(A * ok)
    for fld in (e, d):
        rows = np.concatenate([R + k * len(f) for k in range(3) for _ in range(3)]); cols = np.concatenate([f[:, j] for k in range(3) for j in range(3)]); vals = np.concatenate([G[j][:, k] * w for k in range(3) for j in range(3)]); M = sp.csr_matrix((vals, (rows, cols)), shape=(3 * len(f), m)); y = np.concatenate([fld[:, k] * w for k in range(3)]); out.append(sl.spsolve((M.T @ M + 1e-9 * sp.eye(m)).tocsc(), M.T @ y))
    return np.stack(out, 1)[inv.ravel()][F]
def depths(s, z, F, W=1012, H=1888, k=2):      # how far the nearest bit of a mesh is, at every dot of the picture (half size)
    B = np.full((H // k, W // k), np.inf); p = s / k
    for a, b, c in F:
        A, U, V = p[a], p[b] - p[a], p[c] - p[a]; det = U[0] * V[1] - U[1] * V[0]
        if abs(det) < 1e-6: continue
        lo = np.maximum(np.floor(np.minimum(np.minimum(p[a], p[b]), p[c])).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(p[a], p[b]), p[c])).astype(int), [W // k - 1, H // k - 1])
        if (hi < lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); dx, dy = X - A[0], Y - A[1]; u = (dx * V[1] - dy * V[0]) / det; v = (dy * U[0] - dx * U[1]) / det; on = (u >= -.02) & (v >= -.02) & (u + v <= 1.02); d = z[a] + u * (z[b] - z[a]) + v * (z[c] - z[a]); S = B[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; S[on] = np.minimum(S[on], d[on])
    return B
def in_front(P, N, F, under, cam, gap, facing=.05, only=None):
    """points of a piece of cloth facing the camera brought forward of what's under it (a list of (points, faces)), and the cloth round them eased along"""
    from fit import see
    o = np.array([0, cam['H'], cam['D']]); q = cam['pit']; fw = np.array([0, -math.sin(q), -math.cos(q)]); Z = lambda X: (X - o) @ fw; B = np.full((944, 506), np.inf)
    for X, G in under: B = np.minimum(B, depths(see(cam, X), Z(X), G))
    from scipy.ndimage import minimum_filter
    B = minimum_filter(B, 3); s = see(cam, P) / 2; i = np.clip(np.round(s[:, 1]).astype(int), 0, 943); j = np.clip(np.round(s[:, 0]).astype(int), 0, 505); d = B[i, j]; v = P - o; r = v / np.linalg.norm(v, axis=1, keepdims=True); near = (N * r).sum(1) < facing; near = near if only is None else near & only; push = np.where(near & np.isfinite(d), np.clip(Z(P) - d + gap, 0, .12), 0)
    key, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[F]; m = len(key); w = np.zeros(m); np.maximum.at(w, inv, push); need = w.copy(); e = np.unique(np.sort(np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]], 1), axis=0); n = np.maximum(np.bincount(e.ravel(), minlength=m), 1)
    for _ in range(25): a = (np.bincount(e[:, 0], w[e[:, 1]], m) + np.bincount(e[:, 1], w[e[:, 0]], m)) / n; w = np.maximum(need, w * .3 + a * .7)
    return P - r * w[inv][:, None]

def all_round(P, F, under, cam, gap, normals, only=None, views=(180, 90, -90)):      # the same from behind and from both sides
    for a in views:
        t = math.radians(a); R = np.array([[math.cos(t), 0, math.sin(t)], [0, 1, 0], [-math.sin(t), 0, math.cos(t)]]); o = np.array([P[:, 0].mean(), 0, 0]); go = lambda X: (X - o) @ R.T + o; Q = go(P); P = (in_front(Q, normals(Q, F), F, [(go(X), G) for X, G in under], cam, gap, -.35, only) - o) @ R + o
    return P
