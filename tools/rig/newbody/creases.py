# THE CREASES IN THEIR CLOTHES, from today's body. The finished models' clothes came with today's colours but none of its relief (the dressing tool painted them and no more), and the cloth itself is cut smooth: on Lewis's shirt the folds
# tilt the surface by 0.7 of a degree where today's relief has 4.5. So today's body is stood as the new one stands (the same skeleton), and every dot of the new cloth takes the crease of the cloth it lies nearest to.
import numpy as np
from scipy.spatial import cKDTree
import load, raster, sheet, bones as BN
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def today(old, R0, T, names, wide=.035):
    """a point for each dot of today's picture: where it is, standing; which way its cloth faces on the whole (over `wide` metres); and how its own folds and its relief tilt it from that"""
    pr = old.g['meshes'][0]['primitives'][0]; A = pr['attributes']; P, N = old.get(A['POSITION']).astype(float), old.get(A['NORMAL']).astype(float); J, W = old.get(A['JOINTS_0']).astype(int), old.get(A['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); F = old.get(pr['indices']).astype(int).reshape(-1, 3); UV = old.get(A['TEXCOORD_0']).astype(float); UV = UV / 65535 if UV.max() > 2 else UV
    nd = len(names); back = np.array([BN.dq(np.linalg.inv(T.get(b, np.eye(4)))) for b in names]); B = np.tile(np.eye(4), (len(R0['bones']), 1, 1)); B[:nd] = BN.undq(back); C = np.zeros((len(R0['bones']) - nd, nd))
    for i, b in enumerate(R0['bones'][nd:]):
        for j, w in b.get('c') or [[0, 1]]: C[i, j] += w
    B[nd:] = BN.blend(C, back); L = np.einsum('vk,vkij->vij', W, B[J]); P = np.einsum('vij,vj->vi', L, np.c_[P, np.ones(len(P))])[:, :3]; N = load.unit(np.einsum('vij,vj->vi', L[:, :3, :3], N))
    m = old.g['materials'][0]; im, rel = (np.asarray(load.image(old, old.g['textures'][k['index']]['source']).convert('RGB'), np.float32) for k in (m['pbrMetallicRoughness']['baseColorTexture'], m['normalTexture'])); h, w = rel.shape[:2]; I = raster.ids(UV[F] * [w, h], w, h); y, x = np.nonzero(I >= 0); t = I[y, x]; a, b = raster.bary(UV[F[t]] * [w, h], x[:, None] + .5, y[:, None] + .5); b3 = np.c_[1 - a - b, a, b]
    p = (P[F[t]] * b3[..., None]).sum(1); n = load.unit((N[F[t]] * b3[..., None]).sum(1)); r = rel[y, x] / 127.5 - 1; gu, gv, _ = sheet.gradients(P, UV[F[t]] * [w, h], F[t]); tu, tv = sheet.frame(gu, gv, n); full = load.unit(r[:, :1] * tu + r[:, 1:2] * tv + np.maximum(r[:, 2:], .05) * n)
    # (on the whole: each point's facing averaged with those round it that face much the same way)
    u, k = np.unique(np.round(P, 4), axis=0, return_inverse=True); k = k.ravel(); nn = np.zeros((len(u), 3)); np.add.at(nn, k, N); nn = load.unit(nn); tree = cKDTree(u); bn = nn.copy()
    for i, q in enumerate(tree.query_ball_point(u, wide)): q = np.array(q); g = nn[q] @ nn[i]; q, g = q[g > .2], g[g > .2]; bn[i] = (nn[q] * (g * np.exp(-((u[q] - u[i]) ** 2).sum(1) / (2 * (wide / 2) ** 2)))[:, None]).sum(0)
    bn = load.unit(bn)[k]; broad = load.unit((bn[F[t]] * b3[..., None]).sum(1)); tilt = full - (full * broad).sum(1, keepdims=True) * broad; return dict(p=p, n=broad, d=tilt, c=im[y, x] @ [.3, .59, .11], rgb=im[y, x] / 255)
def laid(old, R0, T, names, log=print, much=1., shorts=False):
    """gives what sheet.bake asks for: (places, facings, colours, which are cloth) -> facings with the creases in"""
    Y = today(old, R0, T, names)
    def put(p, n, col, cloth):
        q = np.flatnonzero(cloth); k = .03; tree = cKDTree(np.c_[Y['p'], k * Y['n']]); d, i = tree.query(np.c_[p[q], k * n[q]], 4, workers=-1); off = np.linalg.norm(Y['p'][i[:, 0]] - p[q], axis=1); w = 1 / (d + .0015); w /= w.sum(1, keepdims=True); t = (Y['d'][i] * w[..., None]).sum(1)
        f = much * ss(.045, .02, off) * ss(.3, .7, (Y['n'][i[:, 0]] * n[q]).sum(1)); t = t - (t * n[q]).sum(1, keepdims=True) * n[q]; out = n.copy(); out[q] = load.unit(n[q] + f[:, None] * t / np.sqrt(np.maximum(1 - (t ** 2).sum(1, keepdims=True), .1)))
        a, b = Y['c'][i[:, 0]], col[q] @ [.3, .59, .11] * 255; z = f > .5; log(f'creases: {100 * z.mean():.0f}% of the cloth within reach of today\'s, {1000 * np.median(off):.0f} mm off; they tilt it {np.degrees(np.arcsin(np.clip(np.linalg.norm(t, axis=1), 0, 1)))[z].mean():.1f} degrees'); return out
    hip = next(b['head'][1] for b in R0['bones'] if b['name'] == 'hips')      # (today's shorts part just under it, dark inside: down the middle the cloth's the new one's own, kept plain, with today's seam drawn on it)
    def paint(p, n, col, shorts, legs, waist):
        """today's own colours (srgb, 0 to 1) on the shorts and on bare legs: the finished models' had a square of plain cloth down the front where today's have a seam and a drawstring, and Ronnie's shins were pink with half the hair"""
        out = col.copy(); skin = lambda c: (c[:, 0] > c[:, 2] * 1.2) & (c[:, 0] > .27)
        if shorts.any():      # (cloth like their own shorts' by its colour: never the shirt's over it, nor the dark inside)
            mine = np.median(col[shorts], 0); tint = lambda c: c - c.mean(1, keepdims=True); like = (np.abs(tint(Y['rgb']) - (mine - mine.mean())).max(1) < .03) & (Y['rgb'].mean(1) > .75 * mine.mean()) & (Y['rgb'].mean(1) < 1.25 * mine.mean())
        for what, q in (('shorts', np.flatnonzero(shorts)), ('legs', np.flatnonzero(legs & skin(col))), ('waist', np.flatnonzero(waist))):
            if len(q) < 50: continue
            ok = np.flatnonzero((Y['p'][:, 1] < 1.1) & (np.abs(Y['p'][:, 0]) < .4) & (skin(Y['rgb']) if what != 'shorts' else like)); k = .03; z = np.array([1, 1, .35 if what == 'shorts' else 1]); d, i = cKDTree(np.c_[Y['p'][ok] * z, k * Y['n'][ok]]).query(np.c_[p[q] * z, k * n[q]], 4, workers=-1); i = ok[i]; w = 1 / (d + .0007); w /= w.sum(1, keepdims=True); c = (Y['rgb'][i] * w[..., None]).sum(1); off = np.linalg.norm(Y['p'][i[:, 0]] - p[q], axis=1)
            fit = (ss(.06, .04, off) * ss(.2, .6, (Y['n'][i[:, 0]] * n[q]).sum(1)) * ss(.35, .7, np.hypot(n[q, 2], np.maximum(n[q, 0] * np.sign(p[q, 0]), 0))) * (1 - ss(.055, .035, np.abs(p[q, 0])))) if what == 'shorts' else ss(.06, .03, off) * ss(-.2, .3, (Y['n'][i[:, 0]] * n[q]).sum(1)); sure = fit > .9; a, b = np.median(out[q][sure], 0), np.median(c[sure], 0); log(f'{what}: {100 * sure.mean():.0f}% within reach of today\'s; {np.round(a * 255).astype(int).tolist()} -> {np.round(b * 255).astype(int).tolist()}')
            if what == 'legs' and np.abs(a - b).max() < 6 / 255: continue      # (the same skin already)
            if what == 'waist': out[q] = c; continue
            if what == 'shorts': lo = p[q][np.abs(p[q, 1] - hip + .17) < .01]; r, l = lo[lo[:, 0] > 0, 0], lo[lo[:, 0] < 0, 0]; gap = (r.min() + l.max()) / 2; log(f'the legs part {1000 * gap:.0f} mm off the middle')
            if what == 'shorts':      # (where today's has nothing to give, the new cloth's own weave at today's shade just there: it was light and dark squares)
                mean = lambda X, C, at, r: (lambda t: C[t[1]].mean(1))(cKDTree(X).query(at, r, workers=-1)); g = np.random.default_rng(1); u = q[g.permutation(len(q))[:20000]]; v = ok[g.permutation(len(ok))[:20000]]; out[q] = np.clip(out[q] * mean(Y['p'][v], Y['rgb'][v], p[q], 120) / np.maximum(mean(np.c_[p[u], k * n[u]], out[u], np.c_[p[q], k * n[q]], 40), .1), 0, 1); b = a
            out[q] = np.clip(out[q] * b / a, 0, 1) * (1 - fit[:, None]) + c * fit[:, None]
            if what == 'shorts': out[q] *= 1 - (.24 * ss(.0024, .0006, np.abs(p[q, 0] - gap)) * ss(.2, .6, n[q, 2]) * ss(hip - .15, hip - .13, p[q, 1]))[:, None]
        return out
    put.paint = paint; put.shorts = shorts; return put
def hem(M, Y, log=print, deep=.09):
    """a shirt's bottom edge put where today's is, all the way round (Chloe's ran down into the jeans; today's stops short of them). The last `deep` of it drawn up, the skin under it is the body's own. In place"""
    w = np.flatnonzero(M['part'] == M['parts'].index('shirt')); P = M['P']; ang = lambda X: np.arctan2(X[:, 0], X[:, 2]); trunk = np.abs(P[w, 0]) < .21; w = w[trunk]; G = np.arange(-180, 180, 10); lo, hi = [], []
    mid = np.median(Y['rgb'][(np.abs(Y['p'][:, 1] - 1.2) < .03) & (np.abs(Y['p'][:, 0]) < .1)], 0); y = Y['p']; near = lambda X, g, r: np.abs((np.degrees(ang(X)) - g + 180) % 360 - 180) < r
    for g in G:
        q = P[w][near(P[w], g, 8)]; lo.append(np.percentile(q[:, 1], .5)); m = near(y, g, 8) & (np.abs(y[:, 0]) < .21) & (y[:, 1] > lo[-1] - .01) & (y[:, 1] < lo[-1] + .09); z = y[m]; white = np.abs(Y['rgb'][m] - mid).max(1) < .12; h = lo[-1]
        for t in np.arange(lo[-1], lo[-1] + .08, .002):
            b = np.abs(z[:, 1] - t - .004) < .004
            if b.sum() > 5 and white[b].mean() > .8: h = t; break
        hi.append(h)
    def ring(v): v = np.array(v); v = np.median([np.roll(v, k) for k in (-1, 0, 1)], 0); return (np.roll(v, 1) + 2 * v + np.roll(v, -1)) / 4
    lo, hi = ring(lo), ring(hi); at = lambda v, X: np.interp(np.degrees(ang(X)), np.r_[G, 180], np.r_[v, v[0]]); a, b = at(lo, P[w]), at(hi, P[w]); u = np.clip((P[w, 1] - a) / deep, None, 1); up = np.maximum(b - a, 0) * (1 - np.clip(u, 0, 1)); P[w, 1] += up; log(f'hem: up {1000 * (hi - lo).min():.0f} to {1000 * (hi - lo).max():.0f} mm, to where today\'s is')
    band(M, lambda X: at(lo, X), lambda X: at(hi, X), log)
def band(M, low, high, log=print, n=64, rows=7):
    """the plain strip of waist between a short shirt and their trousers: the finished models have no skin under their clothes. From inside the trousers to inside the shirt, moved by the cloth next to it, coloured as today's (paint)"""
    P, part = M['P'], M['part']; C = {k: np.flatnonzero((part == M['parts'].index(k)) & (np.abs(P[:, 0]) < .21) & (P[:, 1] > .9)) for k in ('shirt', 'shorts')}; g = np.linspace(-np.pi, np.pi, n + 1); d = np.c_[np.sin(g), 0 * g, np.cos(g)]; l, h = low(d), high(d)
    def rad(k, y): q = P[C[k]]; a = np.arctan2(q[:, 0], q[:, 2]); return np.array([np.percentile(np.hypot(q[m, 0], q[m, 2]), 15) if (m := (np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .12) & (np.abs(q[:, 1] - v) < .012)).sum() > 2 else np.nan for t, v in zip(g, y)])
    full = lambda r: np.interp(g, g[~np.isnan(r)], r[~np.isnan(r)]); sm = lambda r: np.r_[(x := sum(np.roll(r[:-1], k) for k in (-2, -1, 0, 1, 2)) / 5), x[0]]; r0, r1 = sm(full(rad('shorts', l - .012))) - .004, sm(full(rad('shirt', h + .012))) - .004; X, W = [], []
    for j in range(rows): u = j / (rows - 1); r = r0 + (r1 - r0) * u; X.append(np.c_[d[:, 0] * r, (l - .03) * (1 - u) + (h + .035) * u, d[:, 2] * r]); W += [u] * (n + 1)
    X, W = np.concatenate(X), np.array(W); from scipy.spatial import cKDTree as K; i, j = (C[k][K(P[C[k]]).query(X)[1]] for k in ('shorts', 'shirt')); pick = np.where(W < .5, i, j); m0 = len(P); new = {k: M[k][pick].copy() for k in M if isinstance(M[k], np.ndarray) and len(M[k]) == m0 and k != 'F'}
    skin = np.flatnonzero(part == 0)[0]; e = (W * W * (3 - 2 * W))[:, None]; new['P'] = X; new['N'] = load.unit(np.tile(d, (rows, 1))); new['CW'] = M['CW'][i] * (1 - e) + M['CW'][j] * e; new['part'][:] = 0; new['sheet'][:] = M['sheet'][skin]; new['C'][:] = 1; import raster; from scipy.ndimage import distance_transform_edt as edt; f = M['F'][M['sheet'][M['F'][:, 0]] == M['sheet'][skin]]; free = edt(np.pad(raster.ids(M['UV'][f] * 1024, 1024, 1024) < 0, 1)[1:-1, 1:-1]); cy, cx = np.unravel_index(free.argmax(), free.shape); s = free.max() / 1.5 / 1024      # (an empty corner of the picture: over somebody's arm, the two were drawn on top of each other)
    new['UV'] = np.c_[cx / 1024 + s * (2 * np.tile(np.arange(n + 1) / n, rows) - 1), cy / 1024 + s * .15 * (2 * W - 1)]; log(f'its own corner of the picture: {free.max():.0f} of 1024')
    F = [[a, b, c] for r in range(rows - 1) for k in range(n) for o in [r * (n + 1) + k] for a, b, c in ((o, o + 1, o + n + 2), (o, o + n + 2, o + n + 1))]
    for k in new: M[k] = np.concatenate([M[k], new[k]])
    M['F'] = np.r_[M['F'], np.array(F) + m0]; log(f'waist: {len(X)} points of plain skin between the shirt and the trousers')
