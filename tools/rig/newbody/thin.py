# how much each point of a dressed body matters, for thin.mjs (fewer triangles where nobody'd see it)
import os, json, subprocess, numpy as np
from scipy.spatial import cKDTree
import load
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import connected_components
HERE = os.path.dirname(os.path.abspath(__file__)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
CLOTH = ('shorts', 'trousers', 'jeans', 'legs')
def patched(M, log=print):
    """cloth that has next to no picture of its own (the pieces put in by hand where an original was open: one flat grey, or a few dots pulled out into stripes) given some of the same garment's: a sheet of it made
    from the best square of theirs there is, each such piece laid flat on a place of its own"""
    import raster; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.ndimage import distance_transform_edt; from PIL import Image
    F, P = M['F'], M['P']; cloth = np.array([n.split('_')[0] in CLOTH for n in M['parts']])[M['part'][F[:, 0]]]; q = np.flatnonzero(cloth)
    if not len(q): return
    a, p = load.bounds(M); wh = np.array([x[0].size for x in M['sheets']]); sh = np.bincount(M['sheet'][F[q, 0]]).argmax(); q = q[M['sheet'][F[q, 0]] == sh]; w, h = wh[sh]; f = F[q]; e1, e2 = P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]; n = np.cross(e1, e2); A = np.maximum((n ** 2).sum(1, keepdims=True), 1e-24); U = M['UV'][f] * [w, h]; u1, u2 = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; g1, g2 = np.cross(e2, n) / A, np.cross(n, e1) / A
    sv = np.linalg.svd(np.stack([g1 * u1[:, :1] + g2 * u2[:, :1], g1 * u1[:, 1:] + g2 * u2[:, 1:]], 1), compute_uv=False); mid = np.median(sv[:, 1]); bad = ((sv[:, 1] < .35 * mid) | (sv[:, 0] > 4 * sv[:, 1])) & (a[q] > 2e-7) & (P[f][:, :, 1].mean(1) < M['B']['J']['thigh_l'][1] + .03); J = M['B']['J']; hip, L = J['thigh_l'][1], J['thigh_l'][1] - J['shin_l'][1]; c3 = P[f].mean(1); good = ~bad & (sv[:, 0] < 2.2 * sv[:, 1])
    if a[q][bad].sum() < .002: return
    strip = (np.abs(c3[:, 0]) < .075) & (c3[:, 1] < hip + .03) & (a[q] > 1e-8); share = a[q][bad & strip].sum() / a[q][strip].sum(); log(f'cloth with no picture of its own: {100 * share:.0f}% of the strip between the legs')
    if share < .3: return      # (a strip that's mostly right (Chloe's jeans, their seams and all) is left alone)
    bad |= strip      # (and all of the strip between the legs, so it's one piece of cloth and not scraps)
    I = raster.ids(U[good], w, h) >= 0; I = np.pad(I, 1); D = np.zeros(I.shape, int)      # (the biggest whole square)
    for y in range(1, I.shape[0]):
        r = D[y - 1]
        for x in np.flatnonzero(I[y]): D[y, x] = min(r[x], r[x - 1], D[y, x - 1]) + 1
    y, x = np.unravel_index(D.argmax(), D.shape); z = int(D[y, x]); sw = M['sheets'][sh][0].crop((x - z, y - z, x, y)).crop((2, 2, z - 2, z - 2)); z -= 4
    k = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); b = np.flatnonzero(bad); fk = k[f[b]]; N = n[b] / np.sqrt(A[b]); ed = np.sort(np.concatenate([fk[:, [0, 1]], fk[:, [1, 2]], fk[:, [2, 0]]]), 1); o = np.lexsort(ed.T); tri = np.tile(np.arange(len(b)), 3); m = (ed[o[1:]] == ed[o[:-1]]).all(1); t0, t1 = tri[o[:-1]][m], tri[o[1:]][m]
    for _ in range(12): S = N * a[q][b][:, None]; T = S.copy(); np.add.at(T, t0, S[t1]); np.add.at(T, t1, S[t0]); N = load.unit(T)      # (which way each faces, its neighbours' too: few pieces, not hundreds)
    ax = np.abs(N).argmax(1) * 2 + (N[np.arange(len(b)), np.abs(N).argmax(1)] > 0); j = ax[t0] == ax[t1]; c = connected_components(coo_matrix((np.ones(j.sum()), (t0[j], t1[j])), shape=(len(b),) * 2), directed=False)[1]; dens = float(mid); new, boxes = [], []
    for i in np.unique(c):
        t = np.flatnonzero(c == i)
        if a[q][b[t]].sum() < 2.5e-4: continue      # (specks: left as they are, a piece each costs everything else its sharpness)
        x3 = P[f[b[t]]]; d = ax[t[0]] // 2; uv = x3[..., [2, 1] if d == 0 else [0, 2] if d == 1 else [0, 1]] * dens; uv = uv - uv.min((0, 1)); new.append((t, uv)); boxes.append(uv.max((0, 1)) + 4)
    side = 2048; at, y0, x0, row = {}, 0, 0, 0
    for i in np.argsort([-v[1] for v in boxes]):
        if x0 + boxes[i][0] > side: y0 += int(row) + 1; x0 = row = 0
        at[i] = (x0 + 2, y0 + 2); x0 += int(boxes[i][0]) + 1; row = max(row, boxes[i][1])
    hh = int(np.ceil((y0 + row + 4) / 64) * 64); tile = np.asarray(sw); tile = np.concatenate([tile, tile[:, ::-1]], 1); tile = np.concatenate([tile, tile[::-1]], 0); big = np.tile(tile, (hh // tile.shape[0] + 1, side // tile.shape[1] + 1, 1))[:hh, :side]; M['sheets'].append((Image.fromarray(big), None, 0)); s = len(M['sheets']) - 1; n0 = len(P); v, uvs, to = [], [], F.copy()
    for i, (t, uv) in enumerate(new):
        ids = f[b[t]]; un, inv = np.unique(ids, return_inverse=True); inv = inv.reshape(-1, 3); nu = np.zeros((len(un), 2)); nu[inv] = uv + at[i]; to[q[b[t]]] = inv + n0 + len(v); v += un.tolist(); uvs += (nu / [side, hh]).tolist()
    for key in ('P', 'N', 'UV', 'C', 'J', 'W', 'CW', 'sheet', 'part', *(['ownW'] if 'ownW' in M else [])): M[key] = np.concatenate([M[key], M[key][v]])
    M['UV'][n0:] = uvs; M['C'][n0:] = 1; M['sheet'][n0:] = s; M['F'] = to; log(f'cloth with no picture of its own: {len(to[to[:, 0] >= n0])} triangles, {1e4 * a[q][b].sum():.0f} of {1e4 * a[q].sum():.0f} square cm, in {len(new)} pieces, given some of a {z} dot square of it')
def calm(M, log=print):
    """the cloth between the legs of shorts or trousers, smoothed where it's crumpled: the originals were closed there by hand, in little folded pieces (Ronnie's shorts), and a stride pulled them into shards. Only the
    strip down the middle, only the cloth: nothing's added, nothing stands out. And it goes evenly from one leg to the other"""
    from scipy.sparse import coo_matrix
    P, F = M['P'], M['F']; w = np.isin(np.array(M['parts'])[M['part']], [n for n in M['parts'] if n.split('_')[0] in CLOTH]); hip, knee = (np.array(M['B']['J'][k]) for k in ('thigh_l', 'shin_l'))
    if not w.any(): return
    q = np.flatnonzero(w); u, v = np.unique(np.round(P[q] * 2e4).astype(int), axis=0, return_inverse=True); v = v.ravel(); n = len(u); at = np.full(len(P), -1); at[q] = v; f = at[F[w[F[:, 0]]]]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); G = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); d = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]
    X = np.zeros((n, 3)); X[v] = P[q]; X0 = X.copy(); C = np.zeros((n, M['CW'].shape[1])); C[v] = M['CW'][q]; L = hip[1] - knee[1]; k = (ss(.06, .025, np.abs(X[:, 0])) * ss(hip[1] - .72 * L, hip[1] - .55 * L, X[:, 1]))[:, None]; edge = np.zeros(n, bool); a = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); ua, c = np.unique(a, axis=0, return_counts=True); edge[ua[c == 1].ravel()] = True; k[edge] = 0      # (an open edge stays where it is)
    for i in range(16): X += k * (.55 if i % 2 == 0 else -.5) * (G @ X / d - X)      # (there and nearly back: creases go, the shape stays)
    for i in range(3): X += k * .5 * (G @ X / d - X)
    for i in range(40): C += k * .6 * (G @ C / d - C)
    N0 = np.zeros((n, 3)); np.add.at(N0, v, M['N'][q]); N0 = load.unit(N0); nf = np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]); wide = (ss(.11, .06, np.abs(X[:, 0])) * ss(hip[1] - .72 * L, hip[1] - .55 * L, X[:, 1]))[:, None]; N = N0.copy()
    for i in range(30): N += wide * .6 * (G @ N / d - N)      # (how it's lit, over a little more of it: no facets)
    N = load.unit(N); tq = np.flatnonzero(w[F[:, 0]]); wrong = (wide[f].max(1)[:, 0] > .3) & ((nf * N[f].mean(1)).sum(1) < 0); M['F'] = F.copy(); M['F'][tq[wrong]] = F[tq[wrong]][:, ::-1]      # (pieces put in inside out: the game would light them from behind)
    m = wide[v, 0] > .02; M['N'], M['P'], M['CW'] = M['N'].copy(), P.copy(), M['CW'].copy(); M['N'][q[m]] = N[v[m]]; M['P'][q[m]] = X[v[m]]; M['CW'][q[m]] = C[v[m]] / C[v[m]].sum(1, keepdims=True)
    M['ownW'] = np.zeros(len(P), bool); M['ownW'][q[m]] = True; log(f'between his legs: {int(m.sum())} points of cloth smoothed, {int(wrong.sum())} triangles turned the right way out, {1000 * np.linalg.norm(X - X0, axis=1).max():.1f} mm at most')
def tuck(M, log=print):
    if 'tshirt' in M['parts']: tucked(M, log, 'tshirt'); tucked(M, log, 'shirt', ('tshirt',))      # (Tommy: an open shirt over a T-shirt)
    else: tucked(M, log)
def tucked(M, log=print, over='shirt', under=CLOTH):
    """a waistband under a shirt, kept 5 mm inside it: it came through in scraps (Chloe's belt loops)"""
    part = np.array(M['parts'])[M['part']]; P, N, F = M['P'], M['N'], M['F']; sh = np.flatnonzero(part == over); w = np.flatnonzero(np.isin(part, under))
    if not len(sh) or not len(w): return
    o = P[sh] - [0, 0, P[sh][:, 2].mean()]; out = sh[(N[sh] * o * [1, 0, 1]).sum(1) > 0]; lo = np.array([P[out][np.abs(np.arctan2(P[out, 0], P[out, 2]) - a) < .2, 1].min() if (np.abs(np.arctan2(P[out, 0], P[out, 2]) - a) < .2).any() else 9 for a in np.linspace(-np.pi, np.pi, 73)])      # (how low the hem is, each way round)
    d, i = cKDTree(P[out]).query(P[w], distance_upper_bound=.03); ok = np.isfinite(d); w, i = w[ok], out[i[ok]]; h = np.interp(np.arctan2(P[w, 0], P[w, 2]), np.linspace(-np.pi, np.pi, 73), lo); up = ss(h + .002, h + .012, P[w, 1]); s = ((P[w] - P[i]) * N[i]).sum(1); mv = np.maximum(0, s + .005) * up
    M['P'] = P.copy(); M['P'][w] -= mv[:, None] * N[i]; log(f'{"waistband" if under == CLOTH else under[0]}: {int((mv > 1e-4).sum())} points tucked under the {over}, {1000 * mv.max(initial=0):.0f} mm at most')
def necks(M, H, old, head, collar=False, log=print):
    """his neck and the underside of his chin put back where today's are: the finished models have them bent up and drawn in under the clothes, and on Harry it showed. Their points are still today's own (the same place in today's picture), so each
    goes back to exactly where it was. collar: a collar close up to the chin as well (Harry's snood sat 6 mm lower, with torn-looking scraps of neck above it), the cloth below easing into it. head: how far today's head was moved to sit on this one"""
    P, U = M['P'], M['UV'] * [1, 2]; A = old.g['meshes'][0]['primitives'][0]['attributes']; P0, U0 = (old.get(A[k]).astype(float) for k in ('POSITION', 'TEXCOORD_0')); nm = np.array(M['parts'])[M['part']]; y0 = H['neck'][1]; c = np.array([H['neck'][0], H['neck'][2]]); far = np.linalg.norm(P[:, [0, 2]] - c, axis=1); M['P'] = P.copy()
    def own(q):
        d, i = cKDTree(U0).query(U[q], 48); e = P0[i] + head - P[q][:, None]; j = np.where(d < 2e-4, np.linalg.norm(e, axis=2), 9).argmin(1); r = np.arange(len(q)); e = e[r, j]; return (d[r, j] < 2e-4) & (np.linalg.norm(e, axis=1) < .05), e      # (the nearest of those at the same place in it: the inside of a mouth is all one dot)
    def ease(q, k, e):      # (those that aren't today's own go with the nearest that are)
        d, j = cKDTree(P[q[k]]).query(P[q], 8); g = 1 / (d + 1e-4) ** 2; return np.where(k[:, None], e, (e[k][j] * g[..., None]).sum(1) / g.sum(1, keepdims=True))
    q = np.flatnonzero((nm == 'body') & (P[:, 1] > y0 - .03) & (M['CW'][:, [M['order'].index(n) for n in ('head', 'neck')]].sum(1) > .3)); k, e = own(q); lo = (-.03, -.01) if collar else (-.01, .02); mv = ease(q, k, e) * ss(y0 + lo[0], y0 + lo[1], P[q, 1])[:, None]; M['P'][q] += mv; n = np.linalg.norm(mv, axis=1); log(f'neck: {int((n > .002).sum())} points of it put back to today\'s, {1000 * n.max():.0f} mm at most')
    if collar: q = np.flatnonzero((nm == 'shirt') & (P[:, 1] > y0 - .14) & (far < .24)); k, e = own(q); k &= (P[q, 1] > y0 - .05); mv = ease(q, k, e) * (ss(y0 - .14, y0 - .04, P[q, 1]) * ss(.24, .14, far[q]))[:, None]; M['P'][q] += mv; log(f'collar: {int(k.sum())} points of it put back to today\'s, {1000 * np.median(np.linalg.norm(mv[k], axis=1)):.1f} mm over')
def twin(M, side, log=print):
    """a sleeve that came as a heap of copies of itself with torn cloth between them (Joe's left: nine, and a web under his arm), made again as the other one's mirror image. side: the good one, l or r"""
    sx = 1 if side == 'l' else -1; J = M['B']['J']; mid = (J['upperarm_l'][0] + J['upperarm_r'][0]) / 2; F = M['F']; arm = M['CW'][:, [i for i, n in enumerate(M['order']) if any(k in n for k in ('arm', 'hand'))]].sum(1); pt = np.array(M['parts'])[M['part'][F[:, 0]]]; last = M['part'][F[:, 0]] == max(i for i, n in enumerate(M['parts']) if n == 'shirt'); x = (M['P'][F].mean(1)[:, 0] - mid) * sx
    good = np.flatnonzero((pt == 'shirt') & last & (x > 0)); bad = (pt == 'shirt') & last & (x < 0); v, k = np.unique(F[good], return_inverse=True); n0 = len(M['P']); flip = lambda n: n[:-1] + {'l': 'r', 'r': 'l'}[n[-1]] if n[-2:] in ('_l', '_r') else n; to = np.array([M['names'].index(flip(n)) if flip(n) in M['names'] else i for i, n in enumerate(M['names'])]); co = [M['order'].index(flip(n)) if flip(n) in M['order'] else i for i, n in enumerate(M['order'])]
    new = {q: a[v].copy() for q, a in M.items() if isinstance(a, np.ndarray) and len(a) == n0 and q != 'F'}; new['P'][:, 0] = 2 * mid - new['P'][:, 0]; new['N'][:, 0] *= -1; new['J'] = to[new['J']].astype(M['J'].dtype); new['CW'] = new['CW'][:, co]
    for q, a in new.items(): M[q] = np.concatenate([M[q], a])
    M['F'] = np.concatenate([F[~bad], n0 + k.reshape(-1, 3)[:, ::-1]]); log(f'sleeve: {int(bad.sum())} triangles of one gone, {len(good)} put there from the other')
    # (and its armhole: what was left of the torn one past the new seam gone, and the two edges stitched, point to point, as they are on the good side)
    def rim(q): T = key[M['F'][q]]; e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, n = np.unique(e, axis=0, return_counts=True); return np.unique(u[n == 1])
    for turn in range(2):
        P, F = M['P'], M['F']; key = np.unique(np.c_[np.round(P * 1e5).astype(int), M['part']], axis=0, return_inverse=True)[1].ravel(); at = np.zeros((key.max() + 1, 3)); at[key] = P; c = P[F].mean(1); pt = M['part'][F[:, 0]]; new = pt == M['part'][n0]; body = ~new & (np.array(M['parts'])[pt] == 'shirt'); sl = rim(np.flatnonzero(new & (c[:, 0] * -sx > mid) & (F.min(1) >= n0))); sl = sl[np.abs(at[sl][:, 0] - mid) < np.abs(P[n0:, 0] - mid).min() + .08]
        if turn: break
        q = np.flatnonzero(body); flip9 = c[q] * [-1, 1, 1] + [2 * mid, 0, 0]; odd = np.zeros(len(F)); odd[q] = cKDTree(c[q]).query(flip9)[0]; nf = np.flatnonzero(F.min(1) >= n0); ct = cKDTree(at[sl]); way = np.zeros((len(sl), 3)); d, i = ct.query(P[F[nf]].reshape(-1, 3)); ok = d < 1e-4; np.add.at(way, i[ok], (c[nf].repeat(3, 0) - P[F[nf]].reshape(-1, 3))[ok]); way = load.unit(way)
        d, i = ct.query(P); past = ((P - at[sl][i]) * way[i]).sum(1); side = (c[:, 0] - mid) * -sx > np.abs(at[sl][:, 0] - mid).min() - .01; cut = body & side & (odd > .006) & (d[F].max(1) < .08) & (past[F].max(1) > .003); M['F'] = F[~cut]; M['F'] = M['F'][~loose(M, .02)]; log(f'its armhole: {int(cut.sum())} triangles past the seam gone')
    edge = rim(np.flatnonzero(body & ((c[:, 0] - mid) * -sx > 0))); d, i = cKDTree(at[sl]).query(at[edge]); ok = d < .03; to = {int(a): at[sl[b]] for a, b in zip(edge[ok], i[ok])}; hit = np.zeros(len(sl), bool); hit[i[ok]] = True; d2, j = cKDTree(np.array(list(to.values()))).query(at[sl[~hit]]) if (~hit).any() else (np.zeros(0), np.zeros(0, int)); vals = np.array(list(to.values()))
    for a, b in zip(sl[~hit], j): to[int(a)] = vals[b]
    for v in np.flatnonzero(np.isin(key, list(to))): M['P'][v] = to[int(key[v])]
    log(f'stitched: {int(ok.sum())} points of its edge, {1000 * d[ok].max():.0f} mm at most; {int((~hit).sum())} of the sleeve\'s, {1000 * (d2.max() if len(d2) else 0):.0f}')
def loose(M, much):
    """triangles of a shirt's small scraps, joined to nothing: under so much of its skin"""
    P, F = M['P'], M['F']; k = np.unique(np.c_[np.round(P * 1e5).astype(int), M['part']], axis=0, return_inverse=True)[1].ravel()[F]; n, l = connected_components(coo_matrix((np.ones(len(k) * 2), (k[:, [0, 1]].T.ravel(), k[:, [1, 2]].T.ravel())), shape=(k.max() + 1,) * 2)); l = l[k[:, 0]]; a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2
    return (np.bincount(l, a, n)[l] < much) & (np.array(M['parts'])[M['part'][F[:, 0]]] == 'shirt') & (np.bincount(l, minlength=n)[l] < 30)
def skirted(M, low, log=print, back=.12):
    """a neck whose own edge, ragged, came up out of the hood round it (Joe's): a band of its skin 4 cm further down all round the edge, and a little in"""
    P, F = M['P'], M['F']; pt = np.array(M['parts'])[M['part'][F[:, 0]]]; q = np.flatnonzero((pt == 'body') & (P[F][:, :, 1].min(1) > low)); k = np.unique(np.round(P * 1e5).astype(int), axis=0, return_inverse=True)[1].ravel(); e = np.concatenate([F[q][:, [0, 1, 2]], F[q][:, [1, 2, 0]], F[q][:, [2, 0, 1]]]); ke = np.sort(k[e[:, :2]], 1); _, i, n = np.unique(ke, axis=0, return_inverse=True, return_counts=True); e = e[n[i.ravel()] == 1]; l = connected_components(coo_matrix((np.ones(len(e)), (k[e[:, 0]], k[e[:, 1]])), shape=(k.max() + 1,) * 2))[1][k[e[:, 0]]]; foot = np.full(l.max() + 1, 9.); np.minimum.at(foot, l, P[e[:, 0], 1]); e = e[(P[e[:, :2]][:, :, 1].max(1) < low + .125) & (foot[l] < low + .06)]; n0 = len(P); m = len(e)      # (only the edge that goes down to the collar: his lips have one too)
    # (all of a length the colour of the skin just inside it: the edge's own dots are half what was next to them on today's picture, and his neck had a brown line down it)
    v, ow = np.r_[e[:, 0], e[:, 1], e[:, 0], e[:, 1]], np.tile(e[:, 2], 4); mid = P[v].mean(0)
    look = np.zeros((m, 3))
    for s in np.unique(M['sheet'][e[:, 2]]): im = np.asarray(M['sheets'][s][0].convert('RGB')).astype(float); g = M['sheet'][e[:, 2]] == s; xy = (M['UV'][e[g, 2]] * [im.shape[1], im.shape[0]]).astype(int).clip(0, [im.shape[1] - 1, im.shape[0] - 1]); look[g] = im[xy[:, 1], xy[:, 0]]
    off = np.linalg.norm(look - np.median(look, 0), axis=1); ow = np.tile(np.where(off < 30, e[:, 2], e[off.argmin(), 2]), 4)      # (and no hair)
    for a, x in list(M.items()):
        if isinstance(x, np.ndarray) and len(x) == n0 and a != 'F': M[a] = np.concatenate([x, x[ow if a in ('UV', 'sheet') else np.tile(e[:, 2], 4) if a == 'N' else v]])
    new = M['P'][n0 + 2 * m:]; new[:, [0, 2]] += (mid - new)[:, [0, 2]] * back; new[:, 1] = np.minimum(new[:, 1] - .04, low - .005); o = n0 + np.arange(m); M['F'] = np.concatenate([F, np.c_[o + m, o, o + 2 * m], np.c_[o + m, o + 2 * m, o + 3 * m]]); log(f'neck: {m} lengths of its edge taken down inside')
def neckline(M, y, half, log=print):
    """a T-shirt's neck that had a notch in it, in front: no lower than y within half of the middle"""
    P = M['P']; q = np.flatnonzero((np.array(M['parts'])[M['part']] == 'tshirt') & (P[:, 2] > 0) & (np.abs(P[:, 0]) < half) & (P[:, 1] > y - .05)); g = np.linspace(-half, half, 25); top = np.array([P[q][np.abs(P[q, 0] - x) < .008, 1].max(initial=y - .05) for x in g]); up = np.clip(y - np.interp(P[q, 0], g, top), 0, .014); M['P'] = P.copy(); M['P'][q, 1] += up * np.clip((P[q, 1] - y + .05) / .05, 0, 1); log(f'neckline: up {1000 * up.max():.0f} mm at most')
def joined(M, log=print, px=900, size=4096, whole=False):
    """a garment whose every triangle came as a scrap of picture of its own (Ethan's shorts: 4267 triangles in 4157 pieces) can't be thinned, and its scraps fill the sheet: its points joined up and given a plain layout, a flat piece for each side of
    it. What's on it is read from the full model as it was (sheet.py onto), so M['Fsrc'] keeps the triangles that hold the real picture. whole: and the whole shirt with it, whose print's read from today's (the crest on Ethan's was squeezed flat in its picture, and a hand-sized panel of his back had one dot of it)"""
    import sheet, raster
    from PIL import Image
    F, P = M['F'], M['P']; c = sheet.pieces(M, F, np.zeros(len(F), bool)); pt, sh = M['part'][F[:, 0]], M['sheet'][F[:, 0]]; pick = np.zeros(len(F), bool)
    for i in np.unique(pt):
        for s in np.unique(sh[pt == i]):
            q = (pt == i) & (sh == s)
            if M['parts'][i] != 'body' and q.sum() > 300 and len(np.unique(c[q])) > .25 * q.sum(): pick |= q
    if whole: pick |= np.array(M['parts'])[pt] == 'shirt'
    if not pick.any(): return
    f0 = F[pick]; u, first, k = np.unique(np.c_[np.round(P[f0.ravel()] * 2e4).astype(int), M['part'][f0.ravel()]], axis=0, return_index=True, return_inverse=True); k = k.ravel(); T = k.reshape(-1, 3); src = f0.ravel()[first]; PP = P[src]; e1, e2 = PP[T[:, 1]] - PP[T[:, 0]], PP[T[:, 2]] - PP[T[:, 0]]; fn = np.cross(e1, e2); ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]) & (np.linalg.norm(fn, axis=1) > 1e-12); T, fn = T[ok], fn[ok]
    ed = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); o = np.lexsort(ed.T); who = np.tile(np.arange(len(T)), 3)[o]; same = (ed[o][1:] == ed[o][:-1]).all(1); pair = np.c_[who[:-1][same], who[1:][same]]; A = coo_matrix((np.ones(2 * len(pair)), (np.r_[pair[:, 0], pair[:, 1]], np.r_[pair[:, 1], pair[:, 0]])), shape=(len(T), len(T))).tocsr(); nn = fn.copy()
    for _ in range(6): nn = nn + A @ nn
    nn = load.unit(nn); dirs = np.array([[np.sin(a), 0, np.cos(a)] for a in np.arange(6) * np.pi / 3] + [[0, 1, 0], [0, -1, 0]]); lab = np.argmax(nn @ dirs.T - np.r_[np.zeros(6), .15, .15], 1)
    for _ in range(12):      # (crumbs go to the side they border on most)
        r, q = A.nonzero(); m = lab[r] == lab[q]; comp = connected_components(coo_matrix((np.ones(m.sum()), (r[m], q[m])), shape=A.shape), directed=False)[1]; n = np.bincount(comp); sm = n[comp] < 40; V = np.zeros((len(T), 8)); np.add.at(V, (r, lab[q]), (~sm[q]) * 1.); V[(nn @ dirs.T) < .1] = 0; go = sm & (V.sum(1) > 0)
        if not go.any(): break
        lab[go] = V[go].argmax(1)
    ch = comp; nc = ch.max() + 1; n0 = len(P); key, kk = np.unique(np.c_[T.ravel(), np.repeat(ch, 3)], axis=0, return_inverse=True); kk = kk.ravel(); s2 = src[key[:, 0]]; uv = np.zeros((len(key), 2)); boxes = []
    for i in range(nc):
        g = np.flatnonzero(key[:, 1] == i); d = dirs[lab[ch == i][0]]; z = load.unit(fn[ch == i].sum(0)) if np.linalg.norm(fn[ch == i].sum(0)) > 1e-12 else d; a = np.cross([0, 1, 0] if abs(z[1]) < .8 else [0, 0, 1], z); a /= np.linalg.norm(a); b = np.cross(z, a); x = np.c_[PP[key[g, 0]] @ a, -(PP[key[g, 0]] @ b)] * px; x -= x.min(0); uv[g] = x; boxes.append((x.max(0), g))
    x = y = row = 4.
    for w, g in sorted(boxes, key=lambda b: -b[0][1]):
        if x + w[0] + 8 > size: x, y, row = 4., y + row + 8, 0
        uv[g] += [x, y]; x += w[0] + 8; row = max(row, w[1])
    if y + row > size: raise SystemExit('joined: no room, px= less')
    nr = np.zeros((len(u), 3)); np.add.at(nr, k, M['N'][f0.ravel()]); nr = load.unit(nr)
    for a in [a for a in M if isinstance(M[a], np.ndarray) and len(M[a]) == n0 and a not in ('N', 'UV', 'sheet', 'F')]: M[a] = np.concatenate([M[a], M[a][s2]])
    M['N'] = np.concatenate([M['N'], nr[key[:, 0]]]); M['UV'] = np.concatenate([M['UV'], uv / size]); M['sheet'] = np.r_[M['sheet'], np.full(len(s2), len(M['sheets']))]; M['blank'] = len(M['sheets']); M['sheets'].append((Image.new('RGB', (size, size)), None, 0)); M['Fsrc'] = F; M['F'] = np.concatenate([F[~pick], kk.reshape(-1, 3) + n0]); log(f'joined up: {int(pick.sum())} triangles in {len(np.unique(c[pick]))} scraps of picture, now {nc} pieces')
def lining(M):
    """triangles that are the inside of a sleeve, a hem or a collar: they share the outside's place in the picture, just under it, facing the other way"""
    import raster
    F, P = M['F'], M['P']; n = load.unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); c = P[F].mean(1); out = np.zeros(len(F), bool)
    for s, (im, _, _) in enumerate(M['sheets']):
        w, h = im.size; k = np.flatnonzero(M['sheet'][F[:, 0]] == s); U = M['UV'][F[k]] * [w, h]; mid = np.floor(U.mean(1)).astype(int).clip(0, [w - 1, h - 1])
        for turn in (0, 1):      # (both ways up: whichever's on top hides the other)
            o = k if not turn else k[::-1]; I = raster.ids(M['UV'][F[o]] * [w, h], w, h); q = I[mid[:, 1], mid[:, 0]]; a = np.flatnonzero(q >= 0); b = o[q[a]]; a = k[a]; d = np.linalg.norm(c[a] - c[b], axis=1); pair = (a != b) & ((n[a] * n[b]).sum(1) < -.3) & (d < .015); a, b = a[pair], b[pair]; inner = ((c[a] - c[b]) * n[a]).sum(1) < 0; out[a[inner]] = True; out[b[~inner]] = True
    return out
def matters(M, H):
    """weight (how much a millimetre off shows) and the longest edge allowed (so it bends smoothly), a point; H: joints, as it stands"""
    P, W, nm = M['P'], M['CW'], M['order']; ix = nm.index; part = np.array(M['parts'])[M['part']]; w = np.ones(len(P)); L = np.full(len(P), .03)
    head = W[:, ix('head')]; neck = W[:, ix('neck')]; hand = W[:, ix('hand_l')] + W[:, ix('hand_r')]; foot = sum(W[:, ix(k + s)] for k in ('foot', 'toe') for s in ('_l', '_r')); body = part == 'body'
    w[body] = np.maximum(1.3 * (hand > .3) + 1 * (hand <= .3), .55 * (foot > .5))[body]; L[body & (hand > .5)] = .012; L[foot > .5] = .03
    for j, r, l in (('forearm_', .07, .016), ('hand_', .035, .012), ('upperarm_', .11, .018), ('shin_', .09, .022), ('thigh_', .12, .024)):      # (round a joint: short ones, or it bends in corners)
        for s in 'lr': d = np.linalg.norm(P - H[j + s], axis=1); L = np.where(d < r, np.minimum(L, l), L)
    w[body & ((head > .02) | ((neck > .5) & (P[:, 1] > H['neck'][1] + .03)))] = 0      # (his head, hair and neck: every point as it is)
    for k in ('watch', 'face', 'glasses', 'hat', 'cap'): w[part == k] = 1.2
    w[np.isin(part, ('shirt', 'tshirt'))] = 1.0; F = M['F']; k = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); f = k[F]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, n = np.unique(e, axis=0, return_counts=True); edge = np.zeros(k.max() + 1, bool); edge[u[n == 1].ravel()] = True; cloth = np.isin(part, ('shirt', 'tshirt') + CLOTH)
    if (edge[k] & cloth).any(): d, _ = cKDTree(P[edge[k] & cloth]).query(P, distance_upper_bound=.02); w[cloth & np.isfinite(d)] = 2.5      # (a hem, a cuff, a waistband: frayed if they're thinned like the rest)
    return w, L
def under(M, tree_parts=('shirt', 'shorts', 'trousers', 'jacket', 'tshirt', 'hood', 'overshirt')):
    """points of skin and lining nobody sees: cloth over them"""
    P, N = M['P'], M['N']; part = np.array(M['parts'])[M['part']]; cl = np.isin(part, tree_parts); F = M['F']; c = P[F[cl[F].all(1)]]; d = np.concatenate([c.mean(1), *[(c[:, i] + c[:, i - 1]) / 2 for i in range(3)], c.reshape(-1, 3)]); t = cKDTree(d); out = np.zeros(len(P), bool); skin = ~cl
    for s in np.arange(.003, .05, .004): i = np.flatnonzero(skin & ~out); q, _ = t.query(P[i] + N[i] * s, distance_upper_bound=.007); out[i[np.isfinite(q)]] = True
    return out
def thin(M, want, work, H, log=print):
    w, L = matters(M, H); inside = lining(M); hid = under(M); w[hid & (w > 0)] *= .12; L[hid] = np.maximum(L[hid], .03); pv = np.zeros(len(M['P'])); np.add.at(pv, M['F'][inside].ravel(), 1); al = np.bincount(M['F'].ravel(), minlength=len(pv)); li = (pv >= al) & (al > 0); w[li] *= .15
    a, p = load.bounds(M); part = M['part'][M['F'][:, 0]]; U = np.zeros((len(M['P']), 2)); wh = np.array([x[0].size for x in M['sheets']])[M['sheet']]
    k = np.sqrt(a.sum() / np.abs(p).sum()); dens = np.zeros(len(M['P'])); np.add.at(dens, M['F'].ravel(), np.repeat(np.sqrt(a / np.maximum(np.abs(p), 1e-6)), 3)); U = M['UV'] * wh * (dens / np.maximum(al, 1))[:, None] if False else M['UV'] * wh * np.array([np.sqrt(a[part == i].sum() / max(1e-9, np.abs(p[part == i]).sum())) for i in range(len(M['parts']))])[M['part']][:, None]
    f = f'{work}/thin'; raw = b''.join(x.tobytes() for x in (M['P'].astype('<f4'), U.astype('<f4'), w.astype('<f4'), L.astype('<f4'), M['F'].astype('<u4'))); open(f + '_in.bin', 'wb').write(raw); json.dump(dict(nv=len(M['P']), nt=len(M['F']), want=want, part=M['part'].tolist()), open(f + '_in.json', 'w'))
    log(subprocess.run(['node', HERE + '/thin.mjs', f + '_in', f + '_out'], check=True, capture_output=True, text=True).stdout.strip()); F = np.frombuffer(open(f + '_out.bin', 'rb').read(), '<u4').reshape(-1, 3).astype(int)
    for e in ('_in.bin', '_in.json', '_out.bin'): os.remove(f + e)
    part = M['part'][F[:, 0]]; log('   ' + ', '.join(f'{n} {int((M["part"][M["F"][:, 0]] == i).sum())} -> {int((part == i).sum())}' for i, n in enumerate(M['parts'])) + f'; {len(np.unique(F))} points, {int(inside.sum())} triangles of lining'); return F
def eased(M, J, log=print, rounds=120, wide=.15):
    """the folds tucked over each other behind an arm let out: Ben's jacket had them, and with an arm out they stood open in torn scraps. Each point towards the middle of those round it, most in the middle of the patch and not at all at its edge; the way it faces to match. In place"""
    P, N, F = M['P'], M['N'], M['F']; sh = np.isin(M['part'], [i for i, n in enumerate(M['parts']) if n == 'shirt']); use = np.flatnonzero(sh); u, k = np.unique(np.round(P[use] * 1e5).astype(int), axis=0, return_inverse=True); k = k.ravel(); at = np.full(len(P), -1); at[use] = k; W = np.zeros((len(u), 3)); W[k] = P[use]; n = len(u)
    f = at[F[sh[F].all(1)]]; e = np.r_[f[:, :2], f[:, 1:], f[:, [2, 0]]]; e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0); A = csr_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)); deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    w = np.zeros(n)
    for s in 'lr':
        a, b = np.array(J['upperarm_' + s]), np.array(J['forearm_' + s]); c = a + .3 * (b - a) + [-.03 * np.sign(a[0]), -.07, -.07]; w = np.maximum(w, ss(wide, wide * .55, np.linalg.norm(W - c, axis=1)) * ss(.02, -.02, W[:, 2] - a[2]))
    X = W.copy()
    for _ in range(rounds): X += w[:, None] * .6 * ((A @ X) / deg[:, None] - X)
    fn = np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]); nn = np.stack([np.bincount(f.ravel(), np.repeat(fn[:, i], 3), n) for i in range(3)], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); g = ss(.02, .3, w)[k][:, None]
    M['P'], M['N'] = P.copy(), N.copy(); M['P'][use] = X[k]; q = N[use] * (1 - g) + nn[k] * g; M['N'][use] = q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9); log(f'behind the arms: {int((w > 0).sum())} points let out, {1000 * np.linalg.norm(X - W, axis=1).max():.0f} mm at most')
def stitched(P, F, V, log=print, wide=.005):
    """the cuts along a shirt's armholes sewn up (Ben's jacket was the worst: their two edges touch as he was made, but nothing joined them, and with an arm forward, a wheel in his hands, you saw in). P: as he's drawn, arms out. Each cut's filled with the least cloth that does it, coloured as the cloth at its edge"""
    use = np.unique(F); pr = use[cKDTree(P[use]).query_pairs(2e-4, output_type='ndarray')]; n = len(P); W = connected_components(csr_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), (n, n)), directed=False)[1]; G = W[F]; G = np.where(((G[:, 0] == G[:, 1]) | (G[:, 1] == G[:, 2]) | (G[:, 2] == G[:, 0]))[:, None], -1, G)
    own, d = {}, {}
    for t, f in enumerate(G):
        if f[0] < 0: continue
        for k in range(3): d.setdefault((f[k], f[(k + 1) % 3]), (t, k))
    nxt = {}
    for (a, b), (t, k) in d.items():
        if (b, a) not in d: nxt.setdefault(b, []).append(a); own.setdefault(b, (t, (k + 1) % 3)); own.setdefault(a, (t, k))      # (the other way round to the cloth beside it: the patch faces as it does)
    at = lambda w: P[F[own[w][0], own[w][1]]]; near = lambda w: .13 < abs(at(w)[0]) < .33 and 1.1 < at(w)[1] < 1.52; newF, newV, cuts = [], [], 0
    def fill(path):
        nonlocal cuts
        X = np.array([at(w) for w in path]); m = len(X); cost = np.zeros((m, m)); cut = np.zeros((m, m), int); area = lambda i, j, k: np.linalg.norm(np.cross(X[j] - X[i], X[k] - X[i])) + 1e-4 * np.linalg.norm(X[i] - X[k])
        for g in range(2, m):
            for i in range(m - g):
                c = [cost[i, j] + cost[j, i + g] + area(i, j, i + g) for j in range(i + 1, i + g)]; cut[i, i + g] = i + 1 + int(np.argmin(c)); cost[i, i + g] = min(c)
        if cost[0, m - 1] > wide * np.linalg.norm(X - np.roll(X, 1, 0), axis=1).sum(): return      # (more than half a centimetre across: that's the end of a sleeve, and it stays open)
        todo = [(0, m - 1)]; cuts += 1
        while todo:
            i, k = todo.pop()
            if k - i < 2: continue
            j = cut[i, k]; todo += [(i, j), (j, k)]; c = [own[path[q]] for q in (i, j, k)]; newF.append([F[t, q] for t, q in c]); newV.append([V[c[0]]] * 3)
    for s in list(nxt):
        while nxt.get(s) and near(s):
            path, w = [s], nxt[s].pop()
            while w != s and near(w) and nxt.get(w) and len(path) < 60:
                # (round to a point it's been through: two cuts that touch there. The one just gone round is filled by itself, and it goes on round the other: Joe's were left open)
                if w in path: q = path.index(w); ring = path[q:]; path = path[:q + 1]; len(ring) > 2 and fill(ring)
                else: path.append(w)
                w = nxt[w].pop()
            if w == s and len(path) > 2: fill(path)
    # (and what's still open where a fold makes the cloth's own way round no guide: the edges with cloth on one side only, whichever way they run)
    c = {}; gw = [tuple(x) for x in G if x[0] >= 0] + [tuple(W[x]) for x in newF]
    for f in gw:
        for k in range(3): a, e = f[k], f[(k + 1) % 3]; c[(min(a, e), max(a, e))] = c.get((min(a, e), max(a, e)), 0) + (a != e)
    join = {}
    for (a, e), q in c.items():
        if q == 1 and a in own and e in own and near(a) and near(e): join.setdefault(a, set()).add(e); join.setdefault(e, set()).add(a)
    cutoff = lambda a, e: (join[a].discard(e), join[e].discard(a))
    for s in list(join):
        while join[s]:
            path = [s]
            while join[path[-1]] and len(path) < 60:
                w = min(join[path[-1]]); cutoff(path[-1], w)
                if w in path:
                    q = path.index(w); ring = path[q:]; path = path[:q + 1]
                    if len(ring) > 2: fill(ring[::-1] if (ring[0], ring[1]) in d else ring)
                    if len(path) == 1: break
                else: path.append(w)
            if len(path) > 1: continue
    log(f'armholes: {cuts} cuts sewn up, {len(newF)} triangles'); return (np.r_[F, np.array(newF)], np.r_[V, np.array(newV)]) if newF else (F, V)
