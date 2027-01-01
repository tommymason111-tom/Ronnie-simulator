# TODAY'S CLOTH CARRIED OVER, dot for dot. The dressing tool kept today's picture on the chest and back exactly, but round the shoulders, down the sleeves and on the trousers it painted its own: Ian's raglan seam broke up, Oliver's
# yellow panel got a ragged edge, Noah's sleeves lost their seam and every fold (1 January 2027). So: the new cloth, arms out, is laid over today's body, arms out, as one smooth sheet (each point's move much like its neighbours'),
# and every dot of it then takes the colour and the crease of the very place on today's cloth it lies on. Where the finished model has today's picture already it's pinned there: nothing on the chest or back moves.
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import splu
import load, raster, bones as BN
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ends(x, label, lo, hi, step=.004):
    """how far along the arm the cloth goes: where more of it's skin than cloth"""
    e = np.arange(lo, hi, step); c = np.array([label[(x >= a) & (x < a + step * 2)].mean() if ((x >= a) & (x < a + step * 2)).sum() > 20 else np.nan for a in e]); k = np.flatnonzero(c < .5); return e[k[0]] + step if len(k) else hi
def very(Y, M):
    """the cloth that has today's own picture in the finished model: which points, which of them are found, and today's dot for each"""
    part = np.array(M['parts'])[M['part']]; size = Y['size']; own = (np.char.startswith(part, 'shirt') | np.char.startswith(part, 'shorts')) & (M['sheet'] == 0) & (M['UV'][:, 1] < .5); U0 = M['UV']
    if 'had' in M: own = own | M['had']; U0 = np.where(M['had'][:, None], M['UV0'], U0)
    uv = U0[own] * [size[0], 2 * size[1]]; yi = np.full((size[1], size[0]), -1); yi[Y['y'], Y['x']] = np.arange(len(Y['y'])); x, y = np.clip(uv[:, 0].astype(int), 0, size[0] - 1), np.clip(uv[:, 1].astype(int), 0, size[1] - 1); d = yi[y, x]
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): q = d < 0; d[q] = yi[np.clip(y[q] + dy, 0, size[1] - 1), np.clip(x[q] + dx, 0, size[0] - 1)]
    known = np.zeros(len(own), bool); oi = np.flatnonzero(own); known[oi[d >= 0]] = True; di = np.zeros(len(own), int); di[oi] = np.maximum(d, 0); return own, known, di
def shape(Y, M, log=print, wide=.03):
    """the chest and back have today's picture but not quite its shape: the cords hung crooked, folds had gone flat. Each point back where today's has it, moved as the cloth round it was moved on the whole (over `wide` metres): the new
    build, today's cords, seams and folds"""
    own, known, di = very(Y, M); P = M['P']; arm = M['CW'][:, [i for i, b in enumerate(M['order']) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1); k = np.flatnonzero(known & (arm < .05) & (np.array(M['parts'])[M['part']] == 'shirt')); w, h = Y['size']; f3 = Y['F'][Y['t'][di[k]]]; a, b = raster.bary(Y['U'][f3], (M['UV'][k, 0] * w)[:, None], (M['UV'][k, 1] * 2 * h)[:, None]); b3 = np.clip(np.c_[1 - a - b, a, b], 0, 1); b3 /= b3.sum(1, keepdims=True); X0 = (Y['P'][f3] * b3[..., None]).sum(1); NS = load.unit((Y['N'][f3] * b3[..., None]).sum(1)); D = P[k] - X0; ok = np.linalg.norm(D - np.median(D, 0), axis=1) < .07; k, X0, D, NS = k[ok], X0[ok], D[ok], NS[ok]
    part = np.array(M['parts'])[M['part']]; gl = np.flatnonzero((part == 'glasses') & (P[:, 1] < np.percentile(X0[:, 1], 99.5))); hung = cKDTree(P[gl]).query(P)[0] if len(gl) else np.full(len(P), 9.); ok = hung[k] > .03; k, X0, D, NS = k[ok], X0[ok], D[ok], NS[ok]      # (sunglasses hung on his shirt are where they should be, on cloth put in under them that's a copy from somewhere else: left alone)
    u, v, c = np.unique(np.round(X0 * 2e3).astype(int), axis=0, return_inverse=True, return_counts=True); v = v.ravel(); m = lambda a: np.stack([np.bincount(v, a[:, i]) for i in range(3)], 1) / c[:, None]; U, Du, Nu = m(X0), m(D), load.unit(m(NS)); t = cKDTree(U); S = np.zeros_like(U); A = t.query_pairs(wide * 2.5, output_type='ndarray'); g = np.exp(-((U[A[:, 0]] - U[A[:, 1]]) ** 2).sum(1) / (2 * wide ** 2)) * np.clip((Nu[A[:, 0]] * Nu[A[:, 1]]).sum(1) + .3, 0, 1); den = np.ones(len(U))
    dn = 1 / np.maximum(np.bincount(np.r_[A[:, 0], A[:, 1]], minlength=len(U)), 1) ** .5; S = Du.copy() * dn[:, None]; den = dn.copy()      # (crowded places, a cord, count for no more than the plain cloth round them)
    for a, b in ((0, 1), (1, 0)): np.add.at(S, A[:, a], (g * dn[A[:, b]])[:, None] * Du[A[:, b]]); np.add.at(den, A[:, a], g * dn[A[:, b]])
    S /= den[:, None]
    part = np.array(M['parts'])[M['part']]; cl = np.isin(part, ['shirt']); oth = np.ones(len(P), bool); oth[k] = False; z = np.flatnonzero((cl & oth & ((arm > .05) | (M['sheet'] != 0))) | (hung < .002)); f = ss(.008, .035, cKDTree(P[z]).query(P[k])[0]) if len(z) else np.ones(len(k)); M['P'], M['N'] = P.copy(), M['N'].copy(); mv = f[:, None] * (X0 + S[v] - P[k])
    j = np.unique(np.round(P[k] * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); n = np.bincount(j); mv = np.stack([np.bincount(j, mv[:, i]) for i in range(3)], 1)[j] / n[j][:, None]      # (a seam in the picture is one line of cloth)
    at = np.full(len(P), -1); at[k] = j; al = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); w = np.zeros((al.max() + 1, 3)); w[al[k]] = mv; r = np.flatnonzero(cl & oth & (M['sheet'] == 0) & (arm < .05) & (hung > .03)); r = r[~np.isin(al[r], al[k])]
    if len(r):      # (bits with no picture of their own: stretched evenly between what's round them, so nothing folds over)
        d, i = cKDTree(np.c_[P[k], .02 * M['N'][k]]).query(np.c_[P[r], .02 * M['N'][r]], 12); d = ss(.05, .03, d) / (d + .004); w[al[r]] = (mv[i] * d[..., None]).sum(1) / np.maximum(d.sum(1), 1e-9)[:, None]
        e = al[M['F']]; e = np.concatenate([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]]); e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); G = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(len(w),) * 2).tocsr(); fr = np.unique(al[r]); G = G[fr]; w[fr] = splu((diags(np.asarray(G.sum(1)).ravel() + .01) - G[:, fr]).tocsc()).solve(.01 * w[fr] + G @ np.where(np.isin(np.arange(len(w)), fr)[:, None], 0, w))
    f1 = np.zeros(al.max() + 1); f1[al[k]] = f; q = cl | np.isin(np.arange(len(P)), k); M['P'][q] += w[al[q]]; M['N'][k] = load.unit(M['N'][k] + f[:, None] * (NS - M['N'][k])); log(f'{len(k)} points of cloth put back in today\'s shape: {1000 * np.median(np.linalg.norm(mv, axis=1)):.1f} mm, {1000 * np.percentile(np.linalg.norm(mv, axis=1), 99):.0f} at most but for one in a hundred')
def middles(A, at, lo, hi, axes, step=.01):
    """the middle of a limb, slice by slice along `at`, smoothed: a function of `at`"""
    x = np.arange(lo, hi + step / 2, step); m = np.full((len(x), len(axes)), np.nan)
    for i, v in enumerate(x):
        q = np.abs(at - v) < .8 * step
        if q.sum() > 7: m[i] = (np.percentile(A[q][:, axes], 2, axis=0) + np.percentile(A[q][:, axes], 98, axis=0)) / 2
    k = np.isfinite(m[:, 0]); g = np.exp(-((x[:, None] - x[k][None]) / .025) ** 2 / 2) + 1e-12; m = (g[..., None] * m[k][None]).sum(1) / g.sum(1, keepdims=True)
    return lambda v: np.stack([np.interp(v, x, m[:, j]) for j in range(len(axes))], 1)
def skinny(c): return (c[:, 0] > 1.2 * c[:, 2]) & (c[:, 0] > 70) & ~((c[:, 0] > 150) & (c[:, 2] < .42 * c[:, 0]))      # (nor a yellow collar)
def hem(Y, M, log=print, band=.09):
    """his shirt's hem where today's is (as far down him, all the way round), and today's own hem on it: only where the finished model's is more than a centimetre off. Noah's had been pulled 2 cm down and had lost its stitching"""
    own, known, di = very(Y, M); P = M['P']; part = np.array(M['parts'])[M['part']]; arm = M['CW'][:, [i for i, b in enumerate(M['order']) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1); sh = (part == 'shirt') & (M['sheet'] == 0) & (arm < .05); k = np.flatnonzero(sh & known); D = P[k] - Y['p'][di[k]]; lo = P[sh, 1].min()
    ref = np.median(D[(P[k, 1] > lo + .25) & (P[k, 1] < lo + .4)], 0); off = np.median(D[P[k, 1] < lo + .04, 1]) - ref[1]
    if abs(off) < .01: return
    c0 = np.median(P[sh & (P[:, 1] < lo + .1)][:, [0, 2]], 0); az = lambda a, c: np.arctan2(a[:, 0] - c[0], a[:, 2] - c[1]); bins = np.arange(-180, 180, 15) * np.pi / 180; near = lambda a, b: np.abs((a - b + np.pi) % (2 * np.pi) - np.pi) < .14; rgb = np.median(Y['rgb'][di[k[P[k, 1] < lo + .15]]], 0)
    z = np.flatnonzero((Y['p'][:, 1] > lo - .05) & (Y['p'][:, 1] < lo + .15) & (np.abs(Y['rgb'].astype(float) - rgb).max(1) < 70) & (np.hypot(Y['p'][:, 0] - c0[0] + ref[0], Y['p'][:, 2] - c0[1] + ref[2]) > .12) & (np.abs(Y['p'][:, 0]) < .38)); a0, a1 = az(Y['p'][z], c0 - ref[[0, 2]]), az(P, c0); e0, e1 = np.full(len(bins), np.nan), np.full(len(bins), np.nan)
    for i, b in enumerate(bins): q, r = near(a0, b), sh & near(a1, b) & (P[:, 1] < lo + .12); e0[i] = np.percentile(Y['p'][z[q], 1], .5) if q.sum() > 50 else np.nan; e1[i] = P[r, 1].min() if r.any() else np.nan
    even = lambda e: (lambda f: np.median([np.roll(f, i) for i in (-1, 0, 1)], 0))(np.where(np.isfinite(e), e, np.nanmedian(e))); e0, e1 = even(e0), even(e1); at = lambda e, a: np.interp(a, np.r_[bins, bins[0] + 2 * np.pi], np.r_[e, e[0]]) if 0 else np.interp(np.where(a < bins[0], a + 2 * np.pi, a), np.r_[bins, bins[0] + 2 * np.pi], np.r_[e, e[0]])
    q = np.flatnonzero((part == 'shirt') & (arm < .05)); h = P[q, 1] - at(e1, a1[q]); dy = (at(e0, a1[q]) + ref[1] - at(e1, a1[q])) * ss(.16, 0, h); M['P'] = P.copy(); M['P'][q, 1] += dy; top = np.median(D[(h_ := P[k, 1] - at(e1, a1[k])) > band][np.argsort(h_[h_ > band])[:200], 1]); t = ss(band, .02, M['P'][:, 1] - at(e0, a1) - ref[1]); M['band'] = dict(q=sh & (t > 0), dy=-(top * (1 - t) + ref[1] * t)); log(f'his shirt\'s hem {1000 * np.median(dy[h < .01]):.0f} mm up to where today\'s is, its picture {1000 * off:.0f} mm off: today\'s own hem put on it')
def tucked(M, log=print, deep=.028):
    """the top of his shorts well inside his shirt, all the way down to its hem: it came through at the back as he walked"""
    P, N = M['P'], M['N']; part = np.array(M['parts'])[M['part']]; a = np.flatnonzero((part == 'shirt') & (M['sheet'] == 0)); b = np.flatnonzero((part == 'shorts') & (P[:, 1] > P[a, 1].min() - .03))
    if not len(a) or not len(b): return
    lo = P[a, 1].min(); a = a[(P[a, 1] < lo + .35)]; fl = ((P[a] - np.median(P[a], 0)) * [1, 0, 1] * N[a]).sum(1) > 0; a = a[fl]; d, i = cKDTree(P[a]).query(P[b], 6); gap = ((P[a[i]] - P[b][:, None]) * N[a[i]]).sum(2).min(1); up = (P[b][:, 1] - P[a[i]][..., 1].min(1)); f = (d[:, 0] < .05) * ss(-.03, -.006, up); mv = -(np.clip(.01 + (deep - .01) * ss(0, .03, up) - gap, 0, .04) * f)[:, None] * load.unit(N[a[i]].mean(1)); w = np.linalg.norm(mv, axis=1) > 1e-5
    _, j = cKDTree(P[b]).query(P[b], 12); M['P'] = P.copy(); M['P'][b] += mv[j].mean(1); log(f'{int(w.sum())} points of his shorts tucked further up his shirt, {1000 * np.linalg.norm(mv, axis=1).max():.0f} mm at most')
def hairy(c): return (c[:, 0] > 1.1 * c[:, 2]) & (c[:, 0] >= c[:, 1]) & (c[:, 0] > 25) & (skinny(c) | (c[:, 0] < 150))      # (skin, or a beard)
def shins(Y, M, J):
    """how far each of his shins is from today's, by height: for each side, a function of height"""
    b = (np.array(M['parts'])[M['part']] == 'body'); lo, hi = J['ankle'][1] + .06, J['knee'][1] - .02; sk = skinny(Y['rgb']); out = {}
    for s in (1, -1):
        q, r = b & (M['P'][:, 0] * s > 0) & (np.abs(M['P'][:, 0]) < .4), sk & (Y['p'][:, 0] * s > 0) & (np.abs(Y['p'][:, 0]) < .4); n, o = middles(M['P'][q], M['P'][q, 1], lo, hi, [0, 2]), middles(Y['p'][r], Y['p'][r, 1], lo, hi, [0, 2]); out[s] = lambda y, n=n, o=o: n(y) - o(y)
    return out
def shorts(Y, M, J, log=print, wide=.035):
    """his shorts stood out round him at the bottom, a tenth wider than today's: as far from his leg as today's are from today's leg"""
    own, known, di = very(Y, M); P = M['P']; low = np.array(M['parts'])[M['part']] == 'shorts'; k = np.flatnonzero(known & low & (P[:, 1] < J['hip'][1] - .05)); D = P[k] - Y['p'][di[k]]; top = known & (np.array(M['parts'])[M['part']] == 'shirt') & (np.abs(P[:, 0]) < .2); T0 = np.median((P - Y['p'][di])[top], 0); off = shins(Y, M, J); u = ss(J['knee'][1], J['hip'][1] - .1, P[k, 1])[:, None]; E = np.zeros((len(k), 3))
    for s in (1, -1): q = P[k, 0] * s > 0; o = off[s](np.full(q.sum(), J['knee'][1] - .03)); E[q] = (1 - u[q]) * np.c_[o[:, 0], np.full(q.sum(), T0[1]), o[:, 1]] + u[q] * T0
    E -= D; ok = np.linalg.norm(E, axis=1) < .09; k, E = k[ok], E[ok]; c, v = np.unique(np.round(P[k] / .006).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = np.bincount(v); C, E = (np.stack([np.bincount(v, a[:, i]) for i in range(3)], 1) / n[:, None] for a in (P[k], E)); q = np.flatnonzero(low); x = P[q]; mv = np.zeros((len(q), 3))
    for i in range(0, len(q), 2000): g = np.exp(-((x[i:i + 2000, None] - C[None]) ** 2).sum(2) / (2 * wide ** 2)) * ((x[i:i + 2000, None, 0] * C[None, :, 0] > 0) | (x[i:i + 2000, None, 1] > J['hip'][1] - .12)); mv[i:i + 2000] = (g[..., None] * E[None]).sum(1) / (g.sum(1, keepdims=True) + 2.5)
    mv *= ss(J['hip'][1] + .01, J['hip'][1] - .06, x[:, 1])[:, None]; M['P'] = P.copy(); M['P'][q] += mv; log(f'his shorts as near his legs as today\'s: {1000 * np.median(np.linalg.norm(mv, axis=1)):.0f} mm, {1000 * np.percentile(np.linalg.norm(mv, axis=1), 99):.0f} at most but for one in a hundred')
def skin(Y, M, T, J0, J1, F, t, b3, p, n, col, cloth, log=print, head=0, limbs=True, tone=(1, 1, 1)):
    """the skin of his neck, and if they're bare his forearms and shins: today's own, dot for dot (its colour and its hair), each dot from the same place along and round the limb. head: how far his head was moved. tone: what the game tints today's arms by (view.mjs nums)"""
    import sheet as SH; sk = skinny(Y['rgb']); part = np.array(M['parts'])[M['part'][F[t, 0]]] == 'body'; col = col.copy()
    own = (M['sheet'][F[:, 0]] == 0) & (M['UV'][F][..., 1].max(1) < .5); a = skinny(SH.srgb(np.clip(col, 0, 1)) * 255); n_ = np.maximum(np.bincount(t, minlength=len(F)), 1); part &= ~own[t]; beard = part & ((np.bincount(t, hairy(SH.srgb(np.clip(col, 0, 1)) * 255), minlength=len(F)) / n_)[t] > .6); part &= (np.bincount(t, a, minlength=len(F)) / n_)[t] > .6; hr = hairy(Y['rgb']); z = np.flatnonzero((Y['p'][:, 1] > J0['shoulder'][1] - .15) & (np.abs(Y['p'][:, 0]) < .2)); b_ = z[~hr[z]]; b_ = b_[hr[z][cKDTree(Y['p'][z]).query(Y['p'][b_], 40)[1]].mean(1) < .4]; hr[z] &= (cKDTree(Y['p'][b_]).query(Y['p'][z])[0] > .007) & (hr[z][cKDTree(Y['p'][z]).query(Y['p'][z], 200, workers=-1)[1]].mean(1) > .75)      # (not what the collar's edge has whitened, nor bits of skin left on the shirt)
    lin = SH.lin(Y['rgb'] / 255); out = []; off = shins(Y, M, J0) if limbs else 0; M2 = dict(M, CW=M['CW'].copy()); BN.shoulders(M2, M['F'], T, lambda *a: 0); Ps, _ = BN.spread(M2, T); o = M['order']; arm = M['CW'][:, [i for i, b in enumerate(o) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1); ad = (arm[F[t]] * b3).sum(1)
    def put(q, want, src, f, tone=(1, 1, 1), reach=.022):
        if not len(q) or not len(src): return
        tr = cKDTree(src_p[src]); nb = cKDTree(want).query(want, 24, workers=-1)[1]; want = want.copy()
        for _ in range(2): i = src[tr.query(want, workers=-1)[1]]; g = ((src_p[i] - want) * src_n[i]).sum(1, keepdims=True) * src_n[i]; want += g[nb].mean(1)      # (onto today's skin first, its neighbours with it, or hairs are smeared)
        d, i = tr.query(want, 4, workers=-1); g = 1 / (d + .0007); w = f * ss(reach, reach - .013, d[:, 0]); c = (lin[src[i]] * g[..., None]).sum(1) / g.sum(1, keepdims=True) * tone; col[q] += w[:, None] * (c - col[q]); out.append(f'{100 * w.mean():.0f}%')
    for s in (1, -1) if limbs else ():
        src_p, src_n = Y['p'], Y['ns']; q = np.flatnonzero(part & ~cloth & (ad < .1) & (p[:, 0] * s > 0) & (p[:, 1] < J0['knee'][1] + .12) & (p[:, 1] > J0['ankle'][1] - .02)); m = off[s](p[q, 1]); put(q, p[q] - np.c_[m[:, 0], np.zeros(len(q)), m[:, 1]], np.flatnonzero(sk & (Y['p'][:, 0] * s > 0) & (np.abs(Y['p'][:, 0]) < .4) & (Y['p'][:, 1] < J0['knee'][1] + .12)), 1.)
    for s in (1, -1) if limbs else ():
        src_p, src_n = Y['p0'], Y['n0']; q = np.flatnonzero(part & ~cloth & (ad > .5)); ps = (Ps[F[t[q]]] * b3[q][..., None]).sum(1); k = ps[:, 0] * s > J1['elbow'][0] - .15; q, ps = q[k], ps[k]; x0 = np.interp(ps[:, 0] * s, [J1['elbow'][0] - .2, J1['elbow'][0], J1['wrist'][0], J1['wrist'][0] + .1], [J0['elbow'][0] - .2, J0['elbow'][0], J0['wrist'][0], J0['wrist'][0] + .1]); src = np.flatnonzero(sk & (Y['p0'][:, 0] * s > J0['elbow'][0] - .15) & (Y['p0'][:, 0] * s < J0['wrist'][0] + .03)); b = (np.array(M['parts'])[M['part']] == 'body') & (Ps[:, 0] * s > J1['elbow'][0] - .15) & (Ps[:, 0] * s < J1['wrist'][0] + .03)
        n_, o_ = middles(Ps[b], Ps[b, 0] * s, J1['elbow'][0] - .1, J1['wrist'][0], [1, 2]), middles(Y['p0'][src], Y['p0'][src, 0] * s, J0['elbow'][0] - .1, J0['wrist'][0], [1, 2]); put(q, np.c_[x0 * s, ps[:, 1:] - n_(ps[:, 0] * s) + o_(x0)], src, ss(J1['wrist'][0] - .005, J1['wrist'][0] - .06, ps[:, 0] * s), tone)
    lum = Y['rgb'] @ [.3, .59, .11]; hr &= ~((Y['p'][:, 1] < J0['shoulder'][1] + .1) & (lum > np.median(lum[hr & (np.abs(Y['p'][:, 1] - J0['shoulder'][1] - .11) < .03) & (np.abs(Y['p'][:, 0]) < .1)]) + 36))      # (pale bits low in the collar: the light off a white shirt)
    q = np.flatnonzero(beard & ~cloth & (ad < .1) & (p[:, 1] > J0['shoulder'][1] - .12)); src_p, src_n = Y['p'], Y['ns']; put(q, p[q] - head, np.flatnonzero(hr & (np.abs(Y['p'][:, 0]) < .2) & (Y['p'][:, 1] > J0['shoulder'][1] - .12)), 1., reach=.06)
    for s in (1, -1) if limbs else ():      # (his hands as light and as pink as today's, on the whole)
        q = np.flatnonzero((np.array(M['parts'])[M['part'][F[t, 0]]] == 'body') & ~cloth & (ad > .5)); ps = (Ps[F[t[q]]] * b3[q][..., None]).sum(1)[:, 0] * s; q, ps = q[ps > J1['wrist'][0] - .07], ps[ps > J1['wrist'][0] - .07]; h = sk & (Y['p0'][:, 0] * s > J0['wrist'][0] + .02); m = q[ps > J1['wrist'][0] + .02]
        if h.sum() > 99 and len(m) > 99: g = np.clip(np.median(lin[h], 0) * tone / np.median(col[m], 0), .75, 1.33); col[q] *= 1 + (g - 1) * ss(J1['wrist'][0] - .06, J1['wrist'][0] - .005, ps)[:, None]; out.append('hand x ' + ' '.join(f'{x:.2f}' for x in g))
    log('the skin of his ' + ('shins, forearms and ' if limbs else '') + 'neck, today\'s own: ' + ', '.join(out)); return col
def moves(Y, M, T, J0, J1, log=print, no=None):
    """for every point of cloth, arms out: the place on today's body it lies on (and for everything else, nan). Y: today's dots (creases.today)"""
    M2 = dict(M, CW=M['CW'].copy()); BN.shoulders(M2, M['F'], T, lambda *a: 0); P, N = BN.spread(M2, T); part = np.array(M['parts'])[M['part']]; top = np.char.startswith(part, 'shirt'); low = np.char.startswith(part, 'shorts'); o = M['order']; arm = M2['CW'][:, [i for i, b in enumerate(o) if b.split('_')[0] in ('upperarm', 'forearm', 'hand')]].sum(1)
    sh0, size = M['sheets'][0][0], Y['size']; out = np.full((len(P), 3), np.nan); tree = cKDTree(np.c_[Y['p0'], .03 * Y['n0']]); good = Y['good']; 
    own, known, di = very(Y, M); D0 = np.zeros((len(P), 3)); oi = np.flatnonzero(known); D0[oi] = Y['p0'][di[oi]] - P[oi]
    if 'band' in M:      # (the hem: the height given (hem), the rest as the cloth just above it)
        b_ = np.flatnonzero(M['band']['q']); d_, i_ = cKDTree(M['P'][b_]).query(M['P']); q = np.flatnonzero((d_ < 1e-5) & (arm < .05) & top); i_ = b_[i_[q]]; r = np.flatnonzero(known & top & (M['sheet'] == 0) & (arm < .05)); r = np.setdiff1d(r, q); _, i = cKDTree(P[r]).query(P[q], 30); D0[q] = np.median(D0[r[i]], 1); D0[q, 1] = M['band']['dy'][i_]; known = known.copy(); known[q] = True; M['had'] = M['had'].copy() if 'had' in M else np.zeros(len(P), bool); M['had'][q] = False; own = own.copy(); own[q] = False
    for name, set_ in (('top', top), ('bottom', low)):
        q = np.flatnonzero(set_)
        if not len(q): continue
        u, v = np.unique(np.round(P[q] * 1e4).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); at = np.full(len(P), -1); at[q] = v; X, XN = np.zeros((n, 3)), np.zeros((n, 3)); X[v] = P[q]; np.add.at(XN, v, N[q]); XN = load.unit(XN); pin = np.zeros(n, bool); a = np.zeros(n); a[v] = arm[q]; kn = known[q]; Dk = np.zeros((n, 3)); Dk[v[kn]] = D0[q[kn]]; pin[v[kn]] = True; pin &= (a < .5) & (np.linalg.norm(Dk, axis=1) < .12); pi = np.flatnonzero(pin)
        if len(pi) > 30: _, j = cKDTree(X[pi]).query(X[pi], 24); pin[pi[np.linalg.norm(Dk[pi] - np.median(Dk[pi[j]], 1), axis=1) > .025]] = False; log(f'{name}: {int(pin.sum())} points known by their picture, {len(pi) - int(pin.sum())} not where the rest of them are')
        f = at[M['F'][set_[M['F'][:, 0]]]]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); pr = cKDTree(X).query_pairs(.004, output_type='ndarray'); e = np.concatenate([e, pr[(XN[pr[:, 0]] * XN[pr[:, 1]]).sum(1) > .3]]); k = 1 / np.maximum(np.linalg.norm(X[e[:, 0]] - X[e[:, 1]], axis=1), .003); k = .01 * k; G = coo_matrix((np.r_[k, k], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); Lp = diags(np.asarray(G.sum(1)).ravel()) - G
        S = X.copy(); rim = np.zeros(n); rim[v] = M['rim'][q] if 'rim' in M else 9; g = good & ~no(Y['rgb'], Y['p0']) if no and name == 'bottom' else good
        if name == 'top' and pin.any():      # (what's below today's hem is his trousers)
            H = (X + Dk)[pin]; mid = np.median(H[np.abs(H[:, 0]) < .15], 0); az = lambda a: ((np.arctan2(a[:, 0] - mid[0], a[:, 2] - mid[2]) / (2 * np.pi) + .5) * 40).astype(int) % 40; lowest = np.full(40, np.nan); b = az(H)
            for i in range(40): lowest[i] = H[b == i, 1].min() if (b == i).any() else np.nan
            lowest = np.where(np.isnan(lowest), np.nanmedian(lowest), lowest); lowest = np.median([np.roll(lowest, i) for i in (-1, 0, 1)], 0); g = g & ~((Y['p0'][:, 1] < lowest[az(Y['p0'])] + .003) & (np.abs(Y['p0'][:, 0]) < J0['shoulder'][0] + .06))
        if name == 'top':      # (along the arm: shoulder, elbow and the end of the sleeve to today's shoulder, elbow and end)
            for sx in (1, -1):
                x = Y['p0'][:, 0] * sx; off = np.hypot(Y['p0'][:, 1] - J0['shoulder'][1], Y['p0'][:, 2] - J0['shoulder'][2]) < .2; c0 = np.median(Y['rgb'][off & (x > J0['shoulder'][0] + .05) & (x < J0['shoulder'][0] + .13)], 0); s0 = np.median(Y['rgb'][off & (x > J0['wrist'][0] + .04) & (x < J0['wrist'][0] + .1)], 0); cloth = ((Y['rgb'] - c0) ** 2).sum(1) < ((Y['rgb'] - s0) ** 2).sum(1); red = lambda c: c[..., 0] / np.maximum(c[..., 1], 1); far = red(s0) - red(c0)
                if far > .15: cloth &= (red(Y['rgb']) < red(c0) + .5 * far) | (Y['rgb'][:, 0] < 50)
                g = g & ~((x > J0['shoulder'][0] + .05) & ~cloth)      # (an arm's skin is not its sleeve)
                e0 = ends(x[off], cloth[off], J0['shoulder'][0] + .08, J0['tip'][0]); side = X[:, 0] * sx > J1['shoulder'][0]; e1 = np.percentile(X[side, 0] * sx, 99.7); a1, a0 = [J1['shoulder'][0], e1], [J0['shoulder'][0], e0 - (.03 if e0 > J0['wrist'][0] - .05 else .004)]      # (a cuff's edge in today's is torn dots of skin and cloth)
               
                if e1 > J1['elbow'][0] + .08: a1.insert(1, J1['elbow'][0]); a0.insert(1, J0['elbow'][0])
                S[side, 0] = sx * np.interp(X[side, 0] * sx, a1, a0); log(f'sleeve: ends {1000 * e1:.0f} mm out, today\'s {1000 * e0:.0f}')
        Y['top' if name == 'top' else 'low'] = g; gt = cKDTree(np.c_[Y['p0'][g], .03 * Y['n0'][g]]); gi = np.flatnonzero(g); d = S - X; d[pin] = Dk[pin]
        for it, lam in enumerate((60, 60, 30, 30, 15, 15, 8, 8, 4, 4, 2, 2)):
            _, i = gt.query(np.c_[X + d, .03 * XN], workers=-1); i = gi[i]; want = Y['p0'][i] - X; far = np.linalg.norm(want - d, axis=1); w = ss(.06, .03, far) * ss(.1, .6, (Y['n0'][i] * XN).sum(1)) + 1e-4; w[pin] = 200; want[pin] = Dk[pin]
            # (only as far as its own surface is off: along the cloth, it goes as its neighbours go, and as it was put)
            nn = Y['n0'][i]; gap = ((want - d) * nn).sum(1, keepdims=True) * nn; aim = np.where(pin[:, None], want, d + gap); d = splu((diags(w) + lam * Lp).tocsc()).solve(w[:, None] * aim)
        d[:, 1] += np.where(pin, 0, .014 * ss(.04, .01, rim)) * (np.abs(X[:, 0]) < J1['shoulder'][0] + .05)      # (at the very edge of a hem, the cloth just above it: today's edges are torn into what's below them)
        out[q] = (X + d)[v]; M.setdefault('pin', np.zeros(len(P), bool))[q] = own[q] & (~M['had'][q] if 'had' in M else True); log(f'{name}: {n} points laid on today\'s cloth ({int(pin.sum())} there already), {1000 * np.median(far):.1f} mm off it, {1000 * np.percentile(far, 95):.1f} at most but for one in twenty')
    return out, N
def taken(Y, M, phi, N1, F, t, b3, bottoms, size):
    """for each dot of the new picture: which of today's dots it lies on, how well (0 to 1), and where in today's picture. Where the finished model has today's picture already: that very dot, and its colour's left alone"""
    p = (phi[F[t]] * b3[..., None]).sum(1); ok = np.isfinite(p[:, 0]); n = load.unit((N1[F[t]] * b3[..., None]).sum(1)); i = np.zeros(len(t), int); w = np.zeros(len(t)); uv = np.zeros((len(t), 2)); pin = M['pin'][F[t]].all(1); had = M['had'][F[t]].all(1) if 'had' in M else np.zeros(len(t), bool)
    for which, g in ((~bottoms, Y['top']), (bottoms, Y['low'])):
        q = np.flatnonzero(ok & which & ~pin & ~had); g = np.flatnonzero(g)
        if not len(q): continue
        tr = cKDTree(np.c_[Y['p0'][g], .012 * Y['n0'][g]]); _, j = tr.query(np.c_[p[q], .012 * n[q]], workers=-1); dp = Y['p0'][g[j]] - p[q]; dp = (dp * Y['n0'][g[j]]).sum(1, keepdims=True) * Y['n0'][g[j]]; tp = cKDTree(p[q]); _, nb = tp.query(p[q], 24, workers=-1); p0 = p[q] + dp[nb].mean(1)
        # (and where two pieces meet at an angle, a sleeve and a panel, the nearest dot's now on one, now on the other: there, as its neighbours go on the whole)
        _, j = tr.query(np.c_[p0, .012 * n[q]], workers=-1); go = Y['p0'][g[j]] - p[q]; z = np.flatnonzero(np.ptp(go[nb], axis=1).max(1) > .006); _, nz = tp.query(p[q[z]], 200, workers=-1); p0[z] = p[q[z]] + dp[nz].mean(1); p[q] = p0      # (onto today's cloth first, its neighbours with it: straight to the nearest, and a seam that stands up breaks into ripples)
        _, j = tr.query(np.c_[p[q], .012 * n[q]], workers=-1); i[q] = g[j]; _, nb = cKDTree(p[q]).query(p[q], 64, workers=-1)
        for _ in range(3):      # (where two pieces of today's cloth meet, a yellow panel and a black sleeve, each dot goes with most of those round it: an even seam, not teeth)
            il = Y['isle'][i[q]]; nl = il[nb]; same = (nl == il[:, None]).sum(1); z = np.flatnonzero(same < 32); v = np.array([np.bincount(r).argmax() for r in nl[z]]) if len(z) else z; z, v = z[v != il[z]], v[v != il[z]]
            for k in np.unique(v): gk = g[Y['isle'][g] == k]; m = z[v == k]; dd, jj = cKDTree(Y['p0'][gk]).query(p[q[m]], workers=-1); ok2 = dd < .03; i[q[m[ok2]]] = gk[jj[ok2]]
        dp = p[q] - Y['p0'][i[q]]; near = ((dp * Y['n0'][i[q]]).sum(1, keepdims=True)) * Y['n0'][i[q]]; side = np.linalg.norm(dp - near, axis=1)
        w[q] = ss(.014, .006, side) * ss(.09, .06, np.linalg.norm(near, axis=1)) * ss(.0, .4, (Y['n0'][i[q]] * n[q]).sum(1)); step = np.stack([((dp - near) * Y['gu0'][i[q]]).sum(1), ((dp - near) * Y['gv0'][i[q]]).sum(1)], 1); uv[q] = np.stack([Y['x'][i[q]] + .5, Y['y'][i[q]] + .5], 1) + np.clip(step, -1, 1)
    q = np.flatnonzero(pin | had); u = ((M['UV0'] if 'had' in M else M['UV'])[F[t[q]]] * b3[q][..., None]).sum(1) * [size[0], 2 * size[1]]; uv[q] = u; yi = np.full((size[1], size[0]), -1); yi[Y['y'], Y['x']] = np.arange(len(Y['y'])); j = yi[np.clip(u[:, 1].astype(int), 0, size[1] - 1), np.clip(u[:, 0].astype(int), 0, size[0] - 1)]; i[q] = np.maximum(j, 0); w[q] = (j >= 0) | had[q]; return i, w, uv, pin
