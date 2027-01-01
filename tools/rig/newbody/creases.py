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
    u, k = np.unique(np.round(P, 4), axis=0, return_inverse=True); k = k.ravel(); nn = np.zeros((len(u), 3)); np.add.at(nn, k, N); nn = load.unit(nn); tree = cKDTree(u)
    def tilt(wide):
        bn = nn.copy()
        for i, q in enumerate(tree.query_ball_point(u, wide)): q = np.array(q); g = nn[q] @ nn[i]; q, g = q[g > .2], g[g > .2]; bn[i] = (nn[q] * (g * np.exp(-((u[q] - u[i]) ** 2).sum(1) / (2 * (wide / 2) ** 2)))[:, None]).sum(0)
        bk = load.unit(bn)[k]; broad = load.unit((bk[F[t]] * b3[..., None]).sum(1)); return broad, full - (full * broad).sum(1, keepdims=True) * broad
    (broad, d), d2 = tilt(wide), tilt(.085)[1]      # (d2: for sleeves, whose folds are a hand wide: the new ones are cut as plain tubes)
    return dict(p=p, n=broad, d=d, d2=d2, im=im, xy=np.c_[x, y] + .5, gu=gu, gv=gv)
def smooth(p, n, D, good, cell=.006, wide=.02):
    """how far over each dot's place on today's body is, evened out over `wide` metres of the same side of it: the nearest place alone jumps about from dot to dot, and a print or a fold came out ragged"""
    key = np.c_[np.floor(p / cell).astype(int), (n > 0).astype(int)]; u, k = np.unique(key, axis=0, return_inverse=True); k = k.ravel(); w = good + 1e-4; c = np.bincount(k, w); mean = lambda x: np.stack([np.bincount(k, w * x[:, i]) for i in range(3)], 1) / c[:, None]; cp, cn, cd = mean(p), load.unit(mean(n)), mean(D); tree = cKDTree(cp); d, j = tree.query(cp, 48, workers=-1); ok = np.isfinite(d); j = np.where(ok, j, 0)
    g = np.exp(-np.where(ok, d, 9) ** 2 / (2 * (wide / 2) ** 2)) * np.clip((cn[j] * cn[:, None]).sum(2), 0, 1) ** 2 * c[j]; cd = (cd[j] * g[..., None]).sum(1) / np.maximum(g.sum(1, keepdims=True), 1e-9); d, j = tree.query(p, 6, workers=-1); g = 1 / (d + .001) * np.clip((cn[j] * n[:, None]).sum(2), .01, 1); return (cd[j] * g[..., None]).sum(1) / g.sum(1, keepdims=True)
hide = lambda c: ss(1.1, 1.22, c[:, 0] / np.maximum(c[:, 2], .01)) * ss(.2, .3, c[:, 0]) * (c[:, 1] <= c[:, 0])      # (how much like skin a colour is: 0 to 1)
def laid(old, R0, T, names, log=print, much=1., tone=None, prints=False, straight=None):
    """gives what sheet.bake asks for: (places, facings, colours, which are cloth, how much each is an arm's and a leg's skin, how much a hand's) -> facings with the creases in, and colours with today's skin on the arms and legs.
    tone: what the game itself multiplies today's arms and legs by as it loads them (tones.json), which it doesn't do to these. prints: the badge on a shirt read from today's as well, where its creases are.
    straight: all their clothes' colours read straight through from today's, front and back, for finished models whose cloth came out in scraps: dict(front=, back=) of [[height, how much higher that is on today's], ...], between them in step; top=: (nothing behind above this)"""
    Y = today(old, R0, T, names)
    def put(p, n, col, cloth, arm, leg, hand, low=None, plain=None):
        if straight: n = np.where(cloth[:, None], plain, n)      # (scraps of cloth face any way at all)
        k = .03; tree = cKDTree(np.c_[Y['p'], k * Y['n']]); out, new = n.copy(), col.copy();  lin, srgb = sheet.lin, sheet.srgb
        flat = cKDTree(Y['p'])
        def near(at, N, many=16):      # (the four nearest dots that face the same way: nearest first, so a picture read from them doesn't jump)
            d, i = flat.query(at, many, workers=-1); d = d + 9 * ((Y['n'][i] * N[:, None]).sum(2) < .2); o = np.argsort(d, 1, kind='stable')[:, :4]; d, i = np.take_along_axis(d, o, 1), np.take_along_axis(i, o, 1); bad = d[:, 0] > 8
            if bad.any(): d[bad], i[bad] = tree.query(np.c_[at[bad], k * N[bad]], 4, workers=-1)
            return d, i
        def match(q, N, limb=False, over=None):
            o = np.zeros((len(q), 3)) if over is None else over.copy()
            for s in (-1, 1) if limb else ():      # (today's arm lies a little to one side of the new one, joints and all: the whole of it put over first)
                e = np.flatnonzero(p[q][:, 0] * s > 0)[::7]
                for _ in range(8): m = (Y['p'][tree.query(np.c_[p[q[e]] + o[e], k * N[e]], 1, workers=-1)[1]] - p[q[e]] - o[e]).mean(0) if len(e) else 0; o[p[q][:, 0] * s > 0] += m
            d, i = tree.query(np.c_[p[q] + o, k * N], 1, workers=-1); D = Y['p'][i] - p[q]; l = np.linalg.norm(D - o, axis=1); thr = np.zeros(len(q))
            if not limb:      # (the front and the back of them: straight through, at the same place seen from in front, or lettering bent wherever the two chests aren't the same shape)
                for s in (-1, 1):
                    m = np.flatnonzero(N[:, 2] * s > .25); g = np.flatnonzero(Y['n'][:, 2] * s > .2)
                    if not len(m) or not len(g): continue
                    d2, j2 = cKDTree(Y['p'][g][:, :2]).query(p[q[m]][:, :2], 6, workers=-1); z = Y['p'][g[j2], 2]; far = (d2 > .004) | (np.abs(z - p[q[m]][:, 2:]) > .07); z = np.where(far, -9 * s, z); z = (z * s).max(1) * s; ok = np.abs(z) < 8; D2 = np.c_[np.zeros((len(m), 2)), z - p[q[m], 2]]; w = np.where(ok, ss(.2, .4, N[m, 2] * s), 0); D[m] = D[m] * (1 - w[:, None]) + D2 * w[:, None]; l[m] *= 1 - w; thr[m] = w
            at = p[q] + smooth(p[q], N, D, ss(.05, .02, l)); d, i = near(at, N); off = np.linalg.norm(Y['p'][i[:, 0]] - p[q] - o, axis=1) * (1 - .5 * thr); return at, d, i, off, ss(.045, .02, off) * ss(.3, .7, (Y['n'][i[:, 0]] * N).sum(1))
        def read(at, i): X = Y['xy'][i] + np.stack([(Y['gu'][i] * (at - Y['p'][i])).sum(1), (Y['gv'][i] * (at - Y['p'][i])).sum(1)], 1).clip(-1, 1); return sheet.sample(Y['im'], X) / 255
        def through(q, N):
            """straight through to today's, front or back: the dot over the same place, just where on it, and how much to go by it"""
            i, at, w = np.zeros(len(q), int), p[q].copy(), np.zeros(len(q)); P9 = p[q].copy(); tn = load.unit(np.cross(Y['gu'], Y['gv'])); tn *= np.sign((tn * Y['n']).sum(1, keepdims=True) + 1e-9)
            for s in (-1, 1):
                m = np.flatnonzero(N[:, 2] * s > .2); g = np.flatnonzero((Y['n'][:, 2] * s > .1) & (tn[:, 2] * s > .1))
                if not len(m) or not len(g): continue
                if straight: h9 = np.array(straight['front' if s > 0 else 'back']); P9[m, 1] += np.interp(P9[m, 1], h9[:, 0], h9[:, 1])
                d, j = cKDTree(Y['p'][g][:, :2]).query(P9[m, :2], 12, workers=-1); j = g[j]; z = Y['p'][j, 2] * s; bad = np.abs(Y['p'][j, 2] - P9[m][:, 2:]) > (.13 if straight else .07); top = np.where(bad, -9, z).max(1); d = d + 9 * (bad | (z < top[:, None] - .006)); k9 = np.argmin(d, 1); r = np.arange(len(m)); j = j[r, k9]; D = np.c_[P9[m][:, :2] - Y['p'][j, :2], np.zeros(len(m))]; D[:, 2] = -(D[:, :2] * tn[j, :2]).sum(1) / tn[j, 2]; i[m] = j; at[m] = Y['p'][j] + D; w[m] = ss(.2, .4, N[m, 2] * s) * (d[r, k9] < .004)
            return at, i, w
        q = np.flatnonzero(cloth); at, d, i, off, f = match(q, n[q]); sl = np.flatnonzero(arm[q] > .02)
        if len(sl): a2, d2, i2, o2, f2 = match(q[sl], n[q[sl]], True); g = arm[q[sl]] > .5; at[sl[g]], d[sl[g]], i[sl[g]], off[sl[g]], f[sl[g]] = a2[g], d2[g], i2[g], o2[g], f2[g]      # (sleeves: with the arm in them)
        w = 1 / (d + .0015); w /= w.sum(1, keepdims=True); a3, i3, w3 = through(q, n[q]); g = (w3 > .5) & (arm[q] < .3); i[g] = i3[g][:, None]; d[g] = 0; s = arm[q][:, None, None]; t = ((Y['d'][i] * (1 - s) + Y['d2'][i] * s) * w[..., None]).sum(1); f = much * f
        t = t - (t * n[q]).sum(1, keepdims=True) * n[q]; out[q] = load.unit(n[q] + f[:, None] * t / np.sqrt(np.maximum(1 - (t ** 2).sum(1, keepdims=True), .1))); z = f > .5; a = np.degrees(np.arcsin(np.clip(np.linalg.norm(t, axis=1), 0, 1))); s = arm[q] > .5
        log(f'creases: {100 * z.mean():.0f}% of the cloth within reach of today\'s, {1000 * np.median(off):.0f} mm off; they tilt it {a[z].mean():.1f} degrees' + (f' (the sleeves: {100 * z[s].mean():.0f}%, {1000 * np.median(off[s]):.0f} mm, {a[s & z].mean():.1f})' if s.any() else ''))
        g = np.flatnonzero((arm[q] > .3) & (f > 0))      # (the folds painted on a sleeve: Harry's blue ones came out plain. Only where it's the same cloth, to go by its colour: a cuff or a stripe stays where the new one has it)
        if len(g):
            c, c0 = read(at[g], i[g, 0]), col[q[g]]; u = lambda x: x - x.mean(1, keepdims=True); k9 = np.minimum(f[g], 1) * ss(.3, .5, arm[q[g]]) * ss(.12, .06, np.linalg.norm(u(c) - u(c0), axis=1)) * ss(.3, .18, np.abs(c.mean(1) - c0.mean(1))) * (hide(c) < .1); new[q[g]] = c0 * (1 - k9[:, None]) + c * k9[:, None]; log(f'sleeves: {100 * (k9 > .5).mean():.0f}% of their colour today\'s own')
        if prints:
            a3, i3, w3 = through(q, n[q]); c = read(at, i[:, 0]) * (1 - w3[:, None]) + read(a3, i3) * w3[:, None]; base = np.median(col[q], 0); odd = lambda x: np.linalg.norm((x - x.mean(1, keepdims=True)) - (base - base.mean()), axis=1) > .07; e = (odd(c) | odd(col[q])) & (hide(c) < .1) & (hide(col[q]) < .1) & (arm[q] < .3) & z; r = p[q][e]
            if len(r) > 50: cnt = cKDTree(r).query(r, 30)[0][:, -1]; r = r[cnt < .012]; g = ss(.035, .02, cKDTree(r).query(p[q], workers=-1)[0]) * np.minimum(f, 1); new[q] = col[q] * (1 - g[:, None]) + c * g[:, None]; log(f'print: {1e4 * len(r) / 458 ** 2:.0f} square cm of it read from today\'s, {np.ptp(r, axis=0).round(3).tolist()} m')
        if straight:
            a3, i3, w3 = through(q, n[q]); c, c0 = read(a3, i3), col[q]; y = p[q][:, 1]; k9 = w3 * (arm[q] < .15) * (hide(c) < .1) * np.where(low[q], c.mean(1) > .4, (c.mean(1) < .6) | (y > straight['waist'])) * np.where(n[q][:, 2] < 0, ss(straight['top'], straight['top'] - .03, y), 1) * np.where(n[q][:, 2] > 0, ~(((c0.mean(1) > .6) != (c.mean(1) > .45)) & (y > straight['collar'])), 1)
            tr = cKDTree(p[q]); d, j = tr.query(p[q], 24, workers=-1); k9 = np.minimum(k9, k9[j].mean(1) ** 2); new[q] = c0 * (1 - k9[:, None]) + c * k9[:, None]; log(f'straight through: {100 * (k9 > .5).mean():.0f}% of the cloth\'s colour today\'s own')
            s9 = np.flatnonzero(low[q] & (n[q][:, 2] < .3)); x9, l9 = np.abs(p[q[s9], 0]), new[q[s9]].mean(1)      # (the seat of the shorts: today's legs stand apart there, and the shade between them came through as a smudge down the seam of a pair that hangs together)
            if len(s9) > 500: blur = l9[cKDTree(p[q[s9]]).query(p[q[s9]], 60, workers=-1)[1]].mean(1); k9 = .85 * ss(.075, .04, x9) * ss(.86, .82, p[q[s9], 1]); new[q[s9]] = (new[q[s9]] * (1 + k9 * (np.median(l9[(x9 > .07) & (x9 < .12)]) / np.maximum(blur, .05) - 1))[:, None]).clip(0, 1)
        for name, W in (('arms', arm), ('legs', leg)):
            q = np.flatnonzero((W > .02) & ~cloth & (hide(col) > 0))
            if len(q) < 500 or (hide(col[q]) * (hand[q] < .05) > .9).sum() < 500: continue      # (long sleeves: nothing bare but the hands)
            at, d, i, off, f = match(q, n[q], True)
            if name == 'arms':      # (today's sleeve comes further down than the new one: the skin that shows below its hem is stretched up to the new hem, or there was a line round the arm where it began)
                over = np.zeros((len(q), 3)); h1 = hide(read(at, i[:, 0]))
                for s in (-1, 1):
                    m = np.flatnonzero((p[q][:, 0] * s > 0)); e = np.flatnonzero(cloth & (arm > .5) & (p[:, 0] * s > 0)); wr = p[q[m]][np.abs(hand[q[m]] - .5) < .2]
                    if len(e) < 99 or len(wr) < 20: continue
                    wr = wr.mean(0); far = p[q[m]] - wr; ax = far[np.linalg.norm(far, axis=1) > .1].mean(0); ax /= np.linalg.norm(ax); u = far @ ax; hem = np.percentile((p[e] - wr) @ ax, 1) + .015; b = np.arange(.06, hem + .005, .005); share = np.array([(h1[m][(u > x) & (u < x + .005)] > .8).mean() if ((u > x) & (u < x + .005)).any() else 1 for x in b]); bad = np.flatnonzero((share < .8) & (b > .12)); top = b[bad[0]] - .02 if len(bad) else hem
                    log(f'{"right" if s < 0 else "left"} arm: the new sleeve ends {100 * hem:.0f} cm above the wrist, today\'s skin {100 * top:.0f}')
                    if top < hem: over[m] = (np.minimum(u * top / hem, top) - u)[:, None] * ax * (u > 0)[:, None]
                if over.any(): at, d, i, off, f = match(q, n[q], True, over)
            c = lin(read(at, i[:, 0])); k2 = np.array((tone or {}).get(name[:3], [1, 1, 1])); c = c * (1 + hide(srgb(c))[:, None] * (k2 - 1)); h0, h1 = hide(col[q]), hide(srgb(np.clip(c, 0, 1))); good = (f > .5) & (h1 > .9) & (h0 > .9) & (hand[q] < .05); c0 = lin(col[q]); k2 = np.median(c[good], 0) / np.median(c0[good], 0) if good.sum() > 200 else np.ones(3); hn = (hand[q] > .9) & (f > .5) & (h1 > .9); kh = np.median(c[hn], 0) / np.median(c0[hn], 0) if hn.sum() > 99 else None
            own = W[q] * ss(.6, .1, hand[q]) * h0; c0 = c0 * (1 + own[:, None] * (k2 - 1)); ok = np.flatnonzero(W[q] > .3); tr = cKDTree(at[ok][::5]); d5, j5 = tr.query(at, 24, distance_upper_bound=.009, workers=-1); fin = np.isfinite(d5); h1 = np.maximum(h1, ss(.45, .7, (h1[ok][::5][np.where(fin, j5, 0)] * fin).sum(1) / np.maximum(fin.sum(1), 1)))      # (a cord round a wrist, a mark: no wider than a few mm)
            g = (own * f * ss(.6, .95, h1))[:, None]; c0 = c0 * (1 + (W[q] * ss(.1, .6, hand[q]) * h0)[:, None] * (np.clip(kh, .75, 1.25) - 1)) if kh is not None else c0      # (and the hands the tone of today's, in their own detail)
            new[q] = srgb(np.clip(c0 * (1 - g) + c * g, 0, 1)); log(f'skin of the {name}: {100 * good.sum() / max(1, ((h0 > .9) & (hand[q] < .05)).sum()):.0f}% of it today\'s own, {1000 * np.median(off):.0f} mm off; today\'s is {np.round(k2, 2).tolist()} of the finished model\'s' + (f' (hands {np.round(kh, 2).tolist()})' if kh is not None else ''))
        return out, new
    return put
