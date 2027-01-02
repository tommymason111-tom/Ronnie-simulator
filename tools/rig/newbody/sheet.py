# ONE PICTURE FOR THE WHOLE OF HIM, AND ONE OF HIS RELIEF, the size today's are (Lewis's 2048 by 2048, Ronnie's and Chloe's 2048 by 1024): his head's pieces dot for dot as they are in today's picture, everything else laid
# out again round them as sharp as there's room for, and everything the thinned skin lost (folds, seams, creases) put in the relief.
# In the game the relief is read straight off (x and y as they are: ragdoll.js loadModel), so it's written that way, whatever way up the one it came from is.
import numpy as np, io
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.ndimage import distance_transform_edt
import raster, load
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def pieces(M, F, inside):
    """the pieces of the picture each triangle is in (a lining with what it lines: they share their place)"""
    k = np.unique(np.c_[M['sheet'], np.round(M['UV'] * 65536).astype(int), np.round(M['P'] * 2e4).astype(int)], axis=0, return_inverse=True)[1].ravel(); n = k.max() + 1; f = k[F]; c = connected_components(coo_matrix((np.ones(2 * len(f)), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(n, n)), directed=False)[1][f[:, 0]]
    c = np.unique(c, return_inverse=True)[1]; nc = c.max() + 1; join = []
    for s, (im, _, _) in enumerate(M['sheets']):
        w, h = im.size; q = np.flatnonzero(M['sheet'][F[:, 0]] == s); o = np.r_[q[inside[q]], q[~inside[q]]]; I = raster.ids(M['UV'][F[o]] * [w, h], w, h); m = np.floor((M['UV'][F[q]] * [w, h]).mean(1)).astype(int).clip(0, [w - 1, h - 1]); i = I[m[:, 1], m[:, 0]]; b = np.where(i >= 0, o[i], q); dif = c[q] != c[b]; join.append(np.c_[c[q][dif], c[b][dif]])
    j = np.concatenate(join); u, k = np.unique(j, axis=0, return_counts=True) if len(j) else (j, np.zeros(0, int)); size = np.bincount(c); ok = k >= .25 * size[u[:, 0]] if len(u) else np.zeros(0, bool); u = u[ok]
    return connected_components(coo_matrix((np.ones(len(u)), (u[:, 0], u[:, 1])), shape=(nc, nc)), directed=False)[1][c] if len(u) else c
def gradients(P, U, F):
    """which way, and how fast, each triangle's picture place goes along the skin: (d u / d metre, d v / d metre) as vectors, and the triangle's own facing"""
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; n = np.cross(e1, e2); A = np.maximum((n ** 2).sum(1, keepdims=True), 1e-24); a, b = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; g1, g2 = np.cross(e2, n) / A, np.cross(n, e1) / A; return g1 * a[:, :1] + g2 * b[:, :1], g1 * a[:, 1:] + g2 * b[:, 1:], n / np.sqrt(A)
def frame(gu, gv, N):
    """three.js's own frame for a relief (getTangentFrame): both directions in the skin's plane, the longer one a metre long"""
    gu = gu - (gu * N).sum(-1, keepdims=True) * N; gv = gv - (gv * N).sum(-1, keepdims=True) * N; s = 1 / np.sqrt(np.maximum(np.maximum((gu ** 2).sum(-1, keepdims=True), (gv ** 2).sum(-1, keepdims=True)), 1e-20)); return gu * s, gv * s
def pack(boxes, size, cell=4, room=None, fixed={}):
    """pieces (each a list of triangles in dots) put on a picture (size: how wide, how high), biggest first, each at whichever of four turns leaves it lowest: where every piece goes, or None if they don't all fit. On squares of `cell` dots"""
    import cv2
    nx, n = size[0] // cell, size[1] // cell; full = np.zeros((n, nx), np.float32); out = [None] * len(boxes)
    def mask(U):      # (every square it touches, and the gap)
        w, h = (np.ceil(U.max((0, 1)) / cell).astype(int) + 1); q = np.zeros((h + 2, w + 2), np.uint8)
        for t in np.round((U / cell + .5) * 256).astype(np.int32): cv2.fillConvexPoly(q, t, 1, shift=8)      # (a dot in from the edge: what's drawn half off it isn't drawn, and two pieces shared a place)
        q[1, 1] |= not q.any(); return cv2.dilate(q, np.ones((3, 3), np.uint8))
    R4 = [np.round([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) for a in np.arange(4) * np.pi / 2]; big = [np.prod(np.ptp(b.reshape(-1, 2), axis=0)) for b in boxes]
    for i, at in fixed.items():      # (these stay just where they're told)
        lo = np.floor((boxes[i] + at).min((0, 1)) / cell) * cell; k = mask(boxes[i] + at - lo); x, y = (lo / cell).astype(int) - 1; y0, x0 = max(0, -y), max(0, -x); y, x = max(y, 0), max(x, 0); k = k[y0:, x0:][:n - y, :nx - x]; full[y:y + k.shape[0], x:x + k.shape[1]] = np.maximum(full[y:y + k.shape[0], x:x + k.shape[1]], k); out[i] = (0, R4[0], at)
    if fixed: full = cv2.dilate(full, np.ones((7, 7), np.uint8))      # (well clear of them: from further off the chip averages dots, and white cloth beside his hair showed in it as flecks)
    for i in np.argsort(-np.array(big)):
        if i in fixed: continue
        best = None
        for q, R in enumerate(R4):
            U = boxes[i] @ R.T; lo = np.floor(U.min((0, 1)) / cell) * cell; k = mask(U - lo); h, w = k.shape
            if h > n or w > nx: continue
            hit = cv2.filter2D(full, cv2.CV_32F, k.astype(np.float32), anchor=(0, 0), borderType=cv2.BORDER_CONSTANT)[:n - h + 1, :nx - w + 1]; free = hit < .5
            if not free.any(): continue
            row = np.flatnonzero(free.any(1)); y = row[0]; x = int(free[y].argmax()); c = (y + h, x + w, q, x, y, k, lo, R)
            if best is None or c[:3] < best[:3]: best = c
        if best is None: return None
        _, _, q, x, y, k, lo, R = best; full[y:y + k.shape[0], x:x + k.shape[1]] = np.maximum(full[y:y + k.shape[0], x:x + k.shape[1]], k); out[i] = (q, R, np.array([x + 1, y + 1]) * cell - lo)
    return out
def usual(x, a, c):
    """each piece's own usual (by area): a mean of it, nothing counted past twice its middle one (a few crumpled triangles, their picture squashed to a line, left half the front of a pair of jeans with a third of everybody else's dots)"""
    o = np.lexsort([x, c]); w = np.cumsum(a[o]); n = np.bincount(c); e = np.cumsum(n); lo = np.r_[0, w[e[:-1] - 1]]; mid = x[o][np.searchsorted(w, (lo + w[e - 1]) / 2).clip(0, len(x) - 1)]
    return np.sqrt(np.bincount(c, a * np.minimum(x, 2 * mid[c]) ** 2) / np.bincount(c, a))
def onto(X, n, pt, M, Fh, k=12, far=.012):
    """the nearest place on the skin before it was thinned to each dot, on the same garment and facing the same way: its triangle (-1: none near) and where on it. Read through the thinned triangles instead, a row of stitches came out a zigzag"""
    from scipy.spatial import cKDTree
    P = M['P']; T = np.full(len(X), -1); W = np.zeros((len(X), 3)); part = M['part'][Fh[:, 0]]; A, B, C = (P[Fh[:, i]] for i in range(3)); N = load.unit(np.cross(B - A, C - A)); ok = np.linalg.norm(np.cross(B - A, C - A), axis=1) > 1e-10
    for p in np.unique(pt):
        q = np.flatnonzero((part == p) & ok); m = np.flatnonzero(pt == p)
        if len(q) < k: continue
        tree = cKDTree((A[q] + B[q] + C[q]) / 3)
        for m in np.array_split(m, len(m) // 60000 + 1):
            best = np.full(len(m), far); near = q[tree.query(X[m], k=k, workers=-1)[1]]
            for j in range(k):
                t = near[:, j]; a, e1, e2 = A[t], B[t] - A[t], C[t] - A[t]; d = X[m] - a; d11, d12, d22, r1, r2 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1), (d * e1).sum(1), (d * e2).sum(1); D = np.maximum(d11 * d22 - d12 * d12, 1e-30); u, v = (d22 * r1 - d12 * r2) / D, (d11 * r2 - d12 * r1) / D
                out = (u < 0) | (v < 0) | (u + v > 1); s1, s2 = (r1 / d11).clip(0, 1), (r2 / d22).clip(0, 1); e3 = e2 - e1; s3 = (((d - e1) * e3).sum(1) / np.maximum((e3 * e3).sum(1), 1e-30)).clip(0, 1); z = np.zeros(len(t)); cand = np.stack([np.c_[s1, z], np.c_[z, s2], np.c_[1 - s3, s3]]); ds = [((d - c[:, :1] * e1 - c[:, 1:] * e2) ** 2).sum(1) for c in cand]; b = np.argmin(ds, 0); g = cand[b, np.arange(len(t))]; u, v = np.where(out, g[:, 0], u), np.where(out, g[:, 1], v)
                l = np.linalg.norm(d - u[:, None] * e1 - v[:, None] * e2, axis=1); y = (l < best) & ((N[t] * n[m]).sum(1) > .3); best[y] = l[y]; T[m[y]] = t[y]; W[m[y]] = np.c_[1 - u - v, u, v][y]
    return T, W
def layout(M, F, inside, lock, want, size=(2048, 2048), log=print, stay=False, head=None):
    """where every triangle's corners go on the new picture (dots). lock: triangles whose picture stays dot for dot (today's picture's dots); want: how many dots a metre, a triangle (they all give or take alike till it fits); size: the new picture's, today's own if head (today's picture's) isn't said"""
    c = pieces(M, F, inside); wh = np.array([x[0].size for x in M['sheets']], float)[M['sheet'][F[:, 0]]]; U = M['UV'][F] * wh[:, None]; nc = c.max() + 1; P = M['P']; gu, gv, _ = gradients(P, U, F); a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2 + 1e-12; A = np.bincount(c, a)
    lk = np.bincount(c, a * lock) / A > .5; mu, mv = (usual(np.sqrt((g ** 2).sum(1)), a, c) for g in (gu, gv)); wn = np.bincount(c, a * want) / A; base = np.stack([wn / np.maximum(mu, 1), wn / np.maximum(mv, 1)], 1); head = head or size; base[lk] = np.array([head[0], 2 * head[1]]) / M['sheets'][0][0].size      # (the head's sheet is today's picture in the top half)
    lo3, hi3 = np.full((nc, 3), 9.), np.full((nc, 3), -9.); np.minimum.at(lo3, c, P[F].min(1)); np.maximum.at(hi3, c, P[F].max(1)); a0, a1 = np.full((nc, 2), 1e9), np.full((nc, 2), -1e9); np.minimum.at(a0, c, U.min(1)); np.maximum.at(a1, c, U.max(1)); most = 3.2 * (wn * np.linalg.norm(hi3 - lo3, axis=1))[:, None] / np.maximum(a1 - a0, 1e-6); base[~lk] = np.minimum(base, most)[~lk]      # (never more of the picture than round it three times over: a piece whose own picture is a line (two of Ethan's) asked for 72000 dots)
    flat = np.bincount(c, np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 1, 1] - U[:, 0, 1]) * (U[:, 2, 0] - U[:, 0, 0])) / 2) * base[:, 0] * base[:, 1]; over = np.sqrt(np.maximum(1, flat / (1.5 * wn ** 2 * A))); base[~lk] /= over[~lk, None]; log(f'{int((over[~lk] > 1.05).sum())} pieces asked for more than their cloth is worth, {over[~lk].max():.1f} times at most each way')      # (Tommy's shorts had a quarter of his picture, and his checked shirt was a blur)
    mn0 = np.full((nc, 2), 1e9); np.minimum.at(mn0, c, U.min(1)); lo, hi, best = .2, 1.6, None; at = [np.flatnonzero(c == i) for i in range(nc)]
    for it in range(7):
        k = (lo + hi) / 2; sc = base * np.where(lk, 1, k)[:, None]; r = pack([(U[q] - mn0[i]) * sc[i] for i, q in enumerate(at)], size, fixed={i: mn0[i] * sc[i] for i in np.flatnonzero(lk)} if stay else {})      # (stay: the head's pieces where today's picture has them. Tommy's are 1345, and moved about they left no room for his clothes)
        if r: lo = k; best = (k, sc, r)
        else: hi = k
    k, sc, r = best; V = np.zeros_like(U)
    for i, q in enumerate(at):
        _, R, t = r[i]
        if lk[i]: z = R @ (-mn0[i] * sc[i]) + t; t = t + np.round(z) - z      # (dot on dot: nothing's blurred)
        V[q] = ((U[q] - mn0[i]) * sc[i]) @ R.T + t
    log(f'picture: {nc} pieces ({int(lk.sum())} of them his head\'s, dot for dot), everything else at {k:.2f} of what was asked'); return V, c, k
def bake(M, F, Fh, hi_inside, lo_inside, V, lock, today, size=(2048, 2048), creases=None):
    """the two pictures. Fh: the skin before it was thinned. today: today's two pictures (the head's are read from them)"""
    P, N = M['P'], M['N']; o = np.r_[np.flatnonzero(lo_inside), np.flatnonzero(~lo_inside)]; I = raster.ids(V[o], *size); dot = np.ptp(V, axis=1).max(1) < 1; w0 = np.empty(len(o), int); w0[o] = np.arange(len(o))
    for i in np.flatnonzero(dot & ~lock):      # (all one dot of the old picture (the caps inside Chloe's sleeves and shoes): a few dots of that round it here, or it was nobody's and came out black)
        cx, cy = V[i].mean(0).astype(int); q = I[max(0, cy - 3):cy + 4, max(0, cx - 3):cx + 4]; q[q < 0] = w0[i]
    y, x = np.nonzero(I >= 0); t = o[I[y, x]]; a, b = raster.bary(V[t], x[:, None] + .5, y[:, None] + .5); b3 = np.c_[1 - a - b, a, b]; b3[dot[t]] = 1 / 3; col = np.zeros((len(t), 3)); nw = np.zeros((len(t), 3))
    nl = load.unit((N[F[t]] * b3[..., None]).sum(1)); uv = (M['UV'][F[t]] * b3[..., None]).sum(1); sh = M['sheet'][F[t, 0]].copy(); nT = np.full(len(t), -1); nW = np.zeros((len(t), 3)); q = np.flatnonzero(~lock[t] & ~lo_inside[t] & ~dot[t]); nT[q], nW[q] = onto((P[F[t[q]]] * b3[q][..., None]).sum(1), nl[q], M['part'][F[t[q], 0]], M, Fh)
    if 'blank' in M:      # (cloth that was joined up (thin.py) has no picture of its own: from a little further off, either side of it, and then from the dot beside it)
        for turn in (1, -1):
            q = np.flatnonzero((sh == M['blank']) & (nT < 0))
            if len(q): nT[q], nW[q] = onto((P[F[t[q]]] * b3[q][..., None]).sum(1), turn * nl[q], M['part'][F[t[q], 0]], M, Fh, k=24, far=.04)
        q = np.flatnonzero((sh == M['blank']) & (nT < 0)); g = np.flatnonzero((sh == M['blank']) & (nT >= 0))
        if len(q): from scipy.spatial import cKDTree; j = g[cKDTree((P[F[t[g]]] * b3[g][..., None]).sum(1)).query((P[F[t[q]]] * b3[q][..., None]).sum(1))[1]]; nT[q], nW[q] = nT[j], nW[j]
    q = nT >= 0; uv[q] = (M['UV'][Fh[nT[q]]] * nW[q][..., None]).sum(1); sh[q] = M['sheet'][Fh[nT[q], 0]]
    for s, (im, rel, k) in enumerate(M['sheets']):
        w, h = im.size; q = np.flatnonzero(Fh_sheet(M, Fh) == s); o2 = np.r_[q[hi_inside[q]], q[~hi_inside[q]]]; I2 = raster.ids(M['UV'][Fh[o2]] * [w, h], w, h); gone = distance_transform_edt(I2 < 0, return_distances=False, return_indices=True); I2 = I2[gone[0], gone[1]]; del gone
        m = np.flatnonzero(sh == s); X = uv[m] * [w, h]; T = o2[I2[np.clip(X[:, 1], 0, h - 1).astype(int), np.clip(X[:, 0], 0, w - 1).astype(int)]]; a, b = raster.bary(M['UV'][Fh[T]] * [w, h], X[:, :1], X[:, 1:]); bb = np.clip(np.c_[1 - a - b, a, b], 0, 1); bb /= bb.sum(1, keepdims=True); on = nT[m] >= 0; T[on] = nT[m][on]; bb[on] = nW[m][on]
        A = np.asarray(im, np.float32) / 255; c = lin(sample(A, X)); cc = (M['C'][Fh[T]] * bb[..., None]).sum(1); col[m] = c * cc; n = load.unit((N[Fh[T]] * bb[..., None]).sum(1))
        if rel is not None:
            r = sample(np.asarray(rel, np.float32) / 255, X) * 2 - 1; gu, gv, _ = gradients(P, M['UV'][Fh[T]] * [w, h], Fh[T]); tu, tv = frame(gu, gv, n); n = load.unit(r[:, :1] * k * tu - r[:, 1:2] * k * tv + np.maximum(r[:, 2:], .05) * n)      # (the other way up from the game's: the model as its film has it)
        nw[m] = n
    # his head: today's own two pictures, as they are
    hd = lock[t]; im0, rel0 = today; m = np.flatnonzero(hd); X = uv[m] * [im0.size[0], 2 * im0.size[1]]; col[m] = lin(sample(np.asarray(im0, np.float32) / 255, X)) * np.minimum(1, (M['C'][F[t[m]]] * b3[m][..., None]).sum(1)); r = sample(np.asarray(rel0, np.float32) / 255, X) * 2 - 1; gu, gv, _ = gradients(P, M['UV'][F[t[m]]] * [im0.size[0], 2 * im0.size[1]], F[t[m]]); tu, tv = frame(gu, gv, nl[m]); nw[m] = load.unit(r[:, :1] * tu + r[:, 1:2] * tv + np.maximum(r[:, 2:], .05) * nl[m])
    # their clothes: today's creases, which the finished model's came without (creases.py)
    if creases: cloth = np.isin(M['part'][F[t, 0]], [i for i, n in enumerate(M['parts']) if n.startswith(('shirt', 'tshirt', 'shorts'))]) & ~lo_inside[t]; R9 = lambda *k: (M['CW'][:, [i for i, n in enumerate(M['order']) if any(x in n for x in k)]].sum(1)[F[t]] * b3).sum(1); bare = M['part'][F[t, 0]] == 0; nw, c9 = creases((P[F[t]] * b3[..., None]).sum(1), nw, srgb(np.clip(col, 0, 1)), cloth, R9('arm', 'hand') * (bare | cloth), R9('thigh', 'shin') * bare, R9('hand', 'finger', 'middle'), np.isin(M['part'][F[t, 0]], [i for i, n in enumerate(M['parts']) if n.startswith('shorts')]), nl); q = ~hd & ~(np.array([n == 'tshirt' for n in M['parts']])[M['part'][F[t, 0]]] & bool(creases.straight)); col[q] = lin(c9[q])
    if creases and (creases.shorts or 'waist' in M): part = M['part'][F[t, 0]]; names = np.array([n.split('_')[0] for n in M['parts']]); X = (P[F[t]] * b3[..., None]).sum(1); col = lin(creases.paint(X, nl, srgb(np.clip(col, 0, 1)), (names[part] == 'shorts') & (~lo_inside[t] | (X[:, 1] > M['B']['J']['hips'][1] - .12)) & creases.shorts, (names[part] == 'body') & ~hd & (F[t, 0] >= 0) & (X[:, 1] > .95) & (X[:, 1] < 1.2) & (np.abs(X[:, 0]) < .21) & ('waist' in M)))
    # into the new picture's own directions: n = x tu + y tv + z N
    gu, gv, _ = gradients(P, V[t], F[t]); tu, tv = frame(gu, gv, nl); flip = (nw * nl).sum(1) < .05; nw[flip] = nl[flip]; G = np.stack([tu, tv, nl], 2); sol = np.linalg.solve(G + np.eye(3) * 1e-9, nw[..., None])[..., 0]; sol[:, 2] = np.maximum(sol[:, 2], .08); sol = load.unit(sol)
    B = np.zeros((size[1], size[0], 3)); R = np.zeros((size[1], size[0], 3)); R[...] = [0, 0, 1]; B[y, x] = srgb(np.clip(col, 0, 1)); R[y, x] = sol; gone, near = distance_transform_edt(I < 0, return_indices=True); far = gone > 0; B[far] = B[near[0][far], near[1][far]]; R[far] = np.where((gone[far] < 12)[:, None], R[near[0][far], near[1][far]], [0, 0, 1])
    return Image.fromarray((B * 255 + .5).clip(0, 255).astype(np.uint8)), Image.fromarray(((R * .5 + .5) * 255 + .5).clip(0, 255).astype(np.uint8)), (I >= 0).mean(), int(flip.sum())
def Fh_sheet(M, F): return M['sheet'][F[:, 0]]
def sample(A, X):
    """a picture at places between its dots"""
    h, w = A.shape[:2]; x, y = X[:, 0] - .5, X[:, 1] - .5; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[:, None], (y - y0)[:, None]; g = lambda i, j: A[np.clip(j, 0, h - 1), np.clip(i, 0, w - 1)]; return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
