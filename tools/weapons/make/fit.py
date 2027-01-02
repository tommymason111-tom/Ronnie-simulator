# FITTING THE PIECES ONTO THE PICTURE: each flat piece turned to its tightest box, the biggest first, each put as low and as
# far left as it'll go among the ones already there (by its real outline for the big ones, so small ones sit in their holes).
import numpy as np, math
from scipy.fft import rfft2, irfft2
def islands(F):
    """which triangles are joined (F: three corner ids each)"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    r = np.r_[F[:, 0], F[:, 1]]; c = np.r_[F[:, 1], F[:, 2]]; n, l = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(F.max() + 1,) * 2)); return np.unique(l[F[:, 0]], return_inverse=True)[1]
def turn(P):
    """the turn that gives the tightest box, standing up"""
    from scipy.spatial import ConvexHull
    try: H = P[ConvexHull(P).vertices]
    except Exception: H = P
    best = None
    for i in range(len(H)):
        e = H[(i + 1) % len(H)] - H[i]; l = np.hypot(*e)
        if l < 1e-9: continue
        c, s = e / l; R = np.array([[c, s], [-s, c]]); Q = H @ R.T; w = np.ptp(Q, axis=0); a = (w[0] + 1e-4) * (w[1] + 1e-4)
        if best is None or a < best[0]: best = (a, R, w)
    if best is None: return np.eye(2)
    return best[1] if best[2][0] >= best[2][1] else np.array([[0, -1], [1, 0]]) @ best[1]
def raster(T, w, h):
    """a piece's own dots (T: triangles in dots)"""
    M = np.zeros((h, w), bool)
    for t in T:
        x0, y0 = np.floor(t.min(0)).astype(int); x1, y1 = np.ceil(t.max(0)).astype(int); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(w, x1), min(h, y1)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[1, 1] - t[0, 1]) * (t[2, 0] - t[0, 0])
        if abs(d) < 1e-9: M[y0:y1, x0:x1] |= (y1 - y0 <= 1) | (x1 - x0 <= 1); continue
        a = ((t[1, 0] - X) * (t[2, 1] - Y) - (t[1, 1] - Y) * (t[2, 0] - X)) / d; b = ((t[2, 0] - X) * (t[0, 1] - Y) - (t[2, 1] - Y) * (t[0, 0] - X)) / d; e = 0.75 / math.sqrt(abs(d)) if abs(d) > 1 else 1; M[y0:y1, x0:x1] |= (a > -e) & (b > -e) & (1 - a - b > -e)
    return M
def grow(M, g):
    N = np.zeros((M.shape[0] + 2 * g, M.shape[1] + 2 * g), bool)
    for dy in range(2 * g + 1):
        for dx in range(2 * g + 1): N[dy:dy + M.shape[0], dx:dx + M.shape[1]] |= M
    return N
def pack(UV, isl, size, gap, N=1024, say=print, keep=None, start=0.72):
    """UV (triangles x 3 x 2, metres) -> the same in 0..1, and how many pictures wide a metre is"""
    if keep:      # (the same pieces as last time: where they went last time)
        import hashlib, os
        keep = f"{keep}/fit_{hashlib.md5(np.round(UV * 1e5).astype(np.int64).tobytes() + isl.tobytes() + str((size, gap, N)).encode()).hexdigest()[:12]}.npz"
        if os.path.exists(keep): z = np.load(keep); say('laid out as it was last time'); return z['uv'], float(z['k'])
    n = isl.max() + 1; order = [np.where(isl == i)[0] for i in range(n)]; L = []
    for m in order: Q = UV[m].reshape(-1, 2); Q = Q @ turn(Q).T; Q -= Q.min(0); L.append(Q.reshape(-1, 3, 2))
    area = np.array([0.5 * np.abs((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])).sum() for q in L]); boxes = np.array([np.ptp(q.reshape(-1, 2), axis=0) for q in L]); rank = np.argsort(-(boxes[:, 0] * boxes[:, 1] + boxes.max(1) ** 2 * 0.15)); g = max(1, round(gap * N / size / 2)); start = float(os.environ.get('FIT', start)); use = start
    # (the fullest that fits, out of 0.72, 5% less, 5% less again...: three tried at once, then the ones between)
    import multiprocessing as mp; global _job; _job = (L, boxes, rank, N, g, area.sum(), start); lo, hi, got = -1, 20, {}; last = None
    if keep:      # (about as full as last time, most likely: looked for there first)
        last = os.path.join(os.path.dirname(keep), f'fit_last_{size}.txt'); first = int(open(last).read()) if os.path.exists(last) else None
    else: first = None
    with mp.get_context('fork').Pool(3) as pool:
        while hi - lo > 1:
            n_ = hi - lo; C = [q for q in (first - 1, first, first + 1) if lo < q < hi] if first is not None else sorted({lo + max(1, n_ * q // 4) for q in (1, 2, 3)} & set(range(lo + 1, hi))) or [lo + 1]; R = pool.map(_one, C)
            first = None
            for c_, r_ in zip(C, R):
                if r_ is not None: got[c_] = r_; hi = min(hi, c_)
            lo = max([lo] + [c_ for c_, r_ in zip(C, R) if r_ is None and c_ < hi])
    use = start * 0.95 ** hi; k = math.sqrt(use / area.sum()); at = got[hi]
    if last: open(last, 'w').write(str(hi))
    out = np.zeros_like(UV)
    for i, m in enumerate(order):
        x, y, r = at[i]; q = L[i] * k * N
        if r: q = np.stack([q[..., 1], q[..., 0]], -1)
        out[m] = (q + [x + g, y + g]) / N
    say(f'{n} flat pieces, {use * 100:.0f}% of the picture used')
    if keep: np.savez(keep, uv=out, k=k)
    return out, k
def _one(c): L, boxes, rank, N, g, A, start = _job; return _try(L, boxes, rank, math.sqrt(start * 0.95 ** c / A), N, g)
def _try(L, boxes, rank, k, N, g):
    occ = np.zeros((N, N), bool); at = {}; F = None; stale = True; sat = None; S0 = {}
    for c, i in enumerate(rank):
        q = L[i] * k * N; best = None; w, h = boxes[i] * k * N; bigone = w * h > 260 and c < 700
        for r in (0, 1):
            Q = np.stack([q[..., 1], q[..., 0]], -1) if r else q; ww, hh = (h, w) if r else (w, h); W, H = int(math.ceil(ww)) + 1, int(math.ceil(hh)) + 1
            if W + 2 * g > N or H + 2 * g > N: continue
            if bigone: M = grow(raster(Q, W, H), g)
            else: M = np.ones((H + 2 * g, W + 2 * g), bool)
            a, b = M.shape
            if bigone:
                if F is None: F = rfft2(occ.astype(np.float32), workers=2)
                K = np.zeros((N, N), np.float32); K[:a, :b] = M; free = irfft2(F * np.conj(rfft2(K, workers=2)), (N, N), workers=2)[:N - a + 1, :N - b + 1] < 0.5
            else:
                if sat is None: sat = np.zeros((N + 1, N + 1), np.int32); sat[1:, 1:] = occ.cumsum(0, dtype=np.int32).cumsum(1, dtype=np.int32); S0.clear()
                free = (sat[a:, b:] - sat[:-a, b:] - sat[a:, :-b] + sat[:-a, :-b]) == 0
            if not free.any(): continue
            row = np.argmax(free.any(1)); col = np.argmax(free[row]); s = (row + a, col)
            if best is None or s < best[0]: best = (s, row, col, r, M)
        if best is None: return None
        _, y, x, r, M = best; occ[y:y + M.shape[0], x:x + M.shape[1]] |= M; at[i] = (x, y, r); F = sat = None
    return at
