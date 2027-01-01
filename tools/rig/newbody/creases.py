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
    am = np.array([any(k in b for k in ('upperarm', 'forearm', 'hand')) for b in names], float); ca = np.r_[am, C @ am]; va = (W * ca[J]).sum(1)      # (how much of each dot is the arm's)
    return dict(arm=(va[F[t]] * b3).sum(1), p=p, n=broad, d=d, d2=d2, im=im, rgb=im[y, x] / 255, xy=np.c_[x, y] + .5, gu=gu, gv=gv)
def smooth(p, n, D, good, cell=.006, wide=.02):
    """how far over each dot's place on today's body is, evened out over `wide` metres of the same side of it: the nearest place alone jumps about from dot to dot, and a print or a fold came out ragged"""
    key = np.c_[np.floor(p / cell).astype(int), (n > 0).astype(int)]; u, k = np.unique(key, axis=0, return_inverse=True); k = k.ravel(); w = good + 1e-4; c = np.bincount(k, w); mean = lambda x: np.stack([np.bincount(k, w * x[:, i]) for i in range(3)], 1) / c[:, None]; cp, cn, cd = mean(p), load.unit(mean(n)), mean(D); tree = cKDTree(cp); d, j = tree.query(cp, 48, workers=-1); ok = np.isfinite(d); j = np.where(ok, j, 0)
    g = np.exp(-np.where(ok, d, 9) ** 2 / (2 * (wide / 2) ** 2)) * np.clip((cn[j] * cn[:, None]).sum(2), 0, 1) ** 2 * c[j]; cd = (cd[j] * g[..., None]).sum(1) / np.maximum(g.sum(1, keepdims=True), 1e-9); d, j = tree.query(p, 6, workers=-1); g = 1 / (d + .001) * np.clip((cn[j] * n[:, None]).sum(2), .01, 1); return (cd[j] * g[..., None]).sum(1) / g.sum(1, keepdims=True)
hide = lambda c: ss(1.1, 1.22, c[:, 0] / np.maximum(c[:, 2], .01)) * ss(.2, .3, c[:, 0]) * (c[:, 1] <= c[:, 0])      # (how much like skin a colour is: 0 to 1)
flesh = lambda c: hide(c) * ss(.9, 1, c[:, 1] / np.maximum(c[:, 2], .01))      # (and no purple cloth)
def laid(old, R0, T, names, log=print, much=1., tone=None, prints=False, straight=None, shorts=False, fly=None, bare=True, cuffs=False):
    """gives what sheet.bake asks for: (places, facings, colours, which are cloth, how much each is an arm's and a leg's skin, how much a hand's) -> facings with the creases in, and colours with today's skin on the arms and legs.
    tone: what the game itself multiplies today's arms and legs by as it loads them (tones.json), which it doesn't do to these. prints: the badge on a shirt read from today's as well, where its creases are.
    straight: all their clothes' colours read straight through from today's, front and back, for finished models whose cloth came out in scraps: dict(front=, back=) of [[height, how much higher that is on today's], ...], between them in step; top=: (nothing behind above this), like=: (not where today's is another colour there), dark=: (shorts and trousers: nothing darker than this), shirt=False: (only what's below the waist), sleeves=: (all of today's sleeves, whatever colour the new ones came)"""
    Y = today(old, R0, T, names)
    def put(p, n, col, cloth, arm, leg, hand, low=None, plain=None):
        if straight: n = np.where((cloth & (low | straight.get('shirt', True)))[:, None], plain, n)      # (scraps of cloth face any way at all)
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
            c, c0 = read(at[g], i[g, 0]), col[q[g]]; u = lambda x: x - x.mean(1, keepdims=True); k9 = np.minimum(f[g], 1) * ss(.3, .5, arm[q[g]]) * (0 if straight and straight.get('sleeves') else ss(.12, .06, np.linalg.norm(u(c) - u(c0), axis=1)) * ss(.3, .18, np.abs(c.mean(1) - c0.mean(1)))) * (hide(c) < .1); new[q[g]] = c0 * (1 - k9[:, None]) + c * k9[:, None]; log(f'sleeves: {100 * (k9 > .5).mean():.0f}% of their colour today\'s own')
        if prints:
            a3, i3, w3 = through(q, n[q]); c = read(at, i[:, 0]) * (1 - w3[:, None]) + read(a3, i3) * w3[:, None]; base = np.median(col[q], 0); odd = lambda x: np.linalg.norm((x - x.mean(1, keepdims=True)) - (base - base.mean()), axis=1) > .07; e = (odd(c) | odd(col[q])) & (hide(c) < .1) & (hide(col[q]) < .1) & (arm[q] < .3) & z; r = p[q][e]
            if len(r) > 50: cnt = cKDTree(r).query(r, 30)[0][:, -1]; r = r[cnt < .012]; g = ss(.035, .02, cKDTree(r).query(p[q], workers=-1)[0]) * np.minimum(f, 1); new[q] = col[q] * (1 - g[:, None]) + c * g[:, None]; log(f'print: {1e4 * len(r) / 458 ** 2:.0f} square cm of it read from today\'s, {np.ptp(r, axis=0).round(3).tolist()} m')
        if straight:
            a3, i3, w3 = through(q, n[q]); c, c0 = read(a3, i3), col[q]; y = p[q][:, 1]; k9 = w3 * (arm[q] < .15) * ((flesh if straight.get('sleeves') else hide)(c) < .1) * np.where(low[q], c.mean(1) > straight.get('dark', .4), straight.get('shirt', True) & ((c.mean(1) < .6) | (y > straight['waist']))) * np.where(n[q][:, 2] < 0, ss(straight['top'], straight['top'] - .03, y), 1) * np.where(n[q][:, 2] > 0, ~(((c0.mean(1) > .6) != (c.mean(1) > .45)) & (y > straight['collar'])), 1)
            if 'like' in straight: u = lambda x: x - x.mean(1, keepdims=True); k9 = k9 * (ss(.16, .08, np.linalg.norm(u(c) - u(np.median(c0[(arm[q] < .05) & ~low[q]], 0)[None]), axis=1)))      # (only what's the shirt's own colour, or white, grey and black on it: sleeves of another colour stay where the new one has them)
            tr = cKDTree(p[q]); d, j = tr.query(p[q], 24, workers=-1); k9 = np.minimum(k9, k9[j].mean(1) ** 2); new[q] = new[q] * (1 - k9[:, None]) + c * k9[:, None]; log(f'straight through: {100 * (k9 > .5).mean():.0f}% of the cloth\'s colour today\'s own')
            if straight.get('sleeves'): g = np.flatnonzero((arm[q] > .08) & ~low[q]); c, k9 = round_arm(Y, p[q[g]], n[q[g]], arm[q[g]], straight['arms'], read, log); new[q[g]] = new[q[g]] * (1 - k9[:, None]) + c * k9[:, None]; c = sheet.lin(new[q[g]]); k2 = np.array((tone or {}).get('arm', [1, 1, 1])); new[q[g]] = sheet.srgb((c * (1 + (hide(new[q[g]]) ** .5 * ss(.05, .35, arm[q[g]]))[:, None] * (k2 - 1))).clip(0, 1))      # (his sleeves are near enough pink that the game takes them for skin and gives them his arms' tone: that's the colour they're seen in)
            s9 = np.flatnonzero(low[q] & (n[q][:, 2] < .3)); x9, l9 = np.abs(p[q[s9], 0]), new[q[s9]].mean(1)      # (the seat of the shorts: today's legs stand apart there, and the shade between them came through as a smudge down the seam of a pair that hangs together)
            if len(s9) > 500: blur = l9[cKDTree(p[q[s9]]).query(p[q[s9]], 60, workers=-1)[1]].mean(1); k9 = .85 * ss(.075, .04, x9) * ss(.86, .82, p[q[s9], 1]); new[q[s9]] = (new[q[s9]] * (1 + k9 * (np.median(l9[(x9 > .07) & (x9 < .12)]) / np.maximum(blur, .05) - 1))[:, None]).clip(0, 1)
        for name, W in (('arms', arm), ('legs', leg)):
            q = np.flatnonzero((W > .02) & ~cloth & (hide(col) > 0))
            if len(q) < 500 or (hide(col[q]) * (hand[q] < .05) > .9).sum() < 500: continue      # (long sleeves: nothing bare but the hands)
            at, d, i, off, f = match(q, n[q], True)
            if name == 'arms':      # (today's sleeve comes further down than the new one: the skin that shows below its hem is stretched up to the new hem, or there was a line round the arm where it began.)
                over = np.zeros((len(q), 3)); h1 = hide(read(at, i[:, 0]))
                for s in (-1, 1):
                    m = np.flatnonzero((p[q][:, 0] * s > 0)); e = np.flatnonzero(cloth & (arm > .5) & (p[:, 0] * s > 0)); wr = p[q[m]][np.abs(hand[q[m]] - .5) < .2]
                    if len(e) < 99 or len(wr) < 20: continue
                    wr = wr.mean(0); far = p[q[m]] - wr; ax = far[np.linalg.norm(far, axis=1) > .1].mean(0); ax /= np.linalg.norm(ax); u = far @ ax; e1 = load.unit(np.cross(ax, [0, 0, 1.])); e2 = np.cross(ax, e1); rim = (p[e] - wr) @ ax
                    if (u > .2).sum() < 99: continue      # (long sleeves)
                    K = 12; turn = lambda X: (lambda y: np.arctan2(y @ e2, y @ e1))(X - wr - ((X - wr) @ ax)[:, None] * ax - mid)
                    mid = 0; mid = np.median(far[(u > .2)] - u[(u > .2), None] * ax, 0); a, ae = turn(p[q[m]]), turn(p[e]); tops, hems = np.zeros(K), np.zeros(K); G = -np.pi + 2 * np.pi * np.arange(K) / K; by = lambda x, g: np.abs((x - g + np.pi) % (2 * np.pi) - np.pi) < np.pi / K * 1.5
                    for z, g in enumerate(G):      # (a slice round the arm at a time: Chloe's sleeves are cut on the slant, and with one length for the whole arm her tattoo was stretched for the sake of the skin under her arm)
                        r = by(a, g); re = rim[by(ae, g)]; hem = (np.percentile(re, 1) if len(re) > 9 else np.percentile(rim, 1)) + .015; b = np.arange(.06, hem + .005, .005); share = np.array([(h1[m][r & (u > x) & (u < x + .005)] > .8).mean() if (r & (u > x) & (u < x + .005)).any() else 1 for x in b]); bad = np.flatnonzero((share < .8) & (b > .12)); hems[z] = hem; tops[z] = min(hem, b[bad[0]] - .02) if len(bad) else hem
                    rnd = lambda v: np.interp(a, np.r_[G, np.pi], np.r_[v, v[0]]); ev = lambda v: (np.roll(v, 1) + 2 * v + np.roll(v, -1)) / 4; log(f'{"right" if s < 0 else "left"} arm: the new sleeve ends {100 * hems.min():.0f} to {100 * hems.max():.0f} cm above the wrist, today\'s skin {100 * tops.min():.0f} to {100 * tops.max():.0f}'); hem, top = rnd(ev(hems)), rnd(ev(tops))
                    lo = np.maximum(top - .12, 0) if (hems - tops).max() < .1 else 0 * top; over[m] = ((np.where(u > lo, lo + (np.minimum(u, hem) - lo) * (top - lo) / np.maximum(hem - lo, 1e-3), u) - np.minimum(u, np.maximum(u, hem))) * (top < hem - .002))[:, None] * ax * (u > 0)[:, None]      # (a little of it: all in the last 12 cm)
                if over.any(): at, d, i, off, f = match(q, n[q], True, over)
            if cuffs and name == 'arms':      # (Ben: his bare arm's only from the cuff down, and lined up hand and all it came out 5 cm along: the jacket's cuff was painted over his tattoo. The forearm lined up by itself)
                m = np.flatnonzero((arm[q] > .5) & (hand[q] < .1)); at[m], d[m], i[m], off[m], f[m] = match(q[m], n[q[m]], True)
                c9 = read(at[m], i[m, 0]); grey = m[(c9.min(1) > .8 * c9.max(1)) & (c9.mean(1) > .4)]      # (not today's watch, a few cm up from where the new one's is: his own tattoo there)
                if len(grey) > 20: cnt = cKDTree(p[q[grey]]); grey = grey[cnt.query(p[q[grey]], 20)[0][:, -1] < .01]; f[m] *= ss(.008, .016, cKDTree(p[q[grey]]).query(p[q[m]], workers=-1)[0]) if len(grey) else 1
            c = lin(read(at, i[:, 0])); k2 = np.array((tone or {}).get(name[:3], [1, 1, 1])); c = c * (1 + hide(srgb(c))[:, None] * (k2 - 1)); h0, h1 = hide(col[q]), hide(srgb(np.clip(c, 0, 1))); good = (f > .5) & (h1 > .9) & (h0 > .9) & (hand[q] < .05); c0 = lin(col[q]); k2 = np.median(c[good], 0) / np.median(c0[good], 0) if good.sum() > 200 else np.ones(3); hn = (hand[q] > .9) & (f > .5) & (h1 > .9); kh = np.median(c[hn], 0) / np.median(c0[hn], 0) if hn.sum() > 99 else None
            own = W[q] * ss(.6, .1, hand[q]) * h0; c0 = c0 * (1 + own[:, None] * (k2 - 1)); ok = np.flatnonzero(W[q] > .3); tr = cKDTree(at[ok][::5]); d5, j5 = tr.query(at, 24, distance_upper_bound=.009, workers=-1); fin = np.isfinite(d5); h1 = np.maximum(h1, ss(.45, .7, (h1[ok][::5][np.where(fin, j5, 0)] * fin).sum(1) / np.maximum(fin.sum(1), 1)))      # (a cord round a wrist, a mark: no wider than a few mm)
            g = (own * f * ss(.6, .95, h1))[:, None]; c0 = c0 * (1 + (W[q] * ss(.1, .6, hand[q]) * h0)[:, None] * (np.clip(kh, .75, 1.25) - 1)) if kh is not None else c0      # (and the hands the tone of today's, in their own detail)
            new[q] = srgb(np.clip(c0 * (1 - g) + c * g, 0, 1)); log(f'skin of the {name}: {100 * good.sum() / max(1, ((h0 > .9) & (hand[q] < .05)).sum()):.0f}% of it today\'s own, {1000 * np.median(off):.0f} mm off; today\'s is {np.round(k2, 2).tolist()} of the finished model\'s' + (f' (hands {np.round(kh, 2).tolist()})' if kh is not None else ''))
        return out, new
    hip = next(b['head'][1] for b in R0['bones'] if b['name'] == 'hips')      # (today's shorts part just under it, dark inside: down the middle the cloth's the new one's own, kept plain, with today's seam drawn on it)
    def paint(p, n, col, shorts, waist):
        """today's own colours (srgb, 0 to 1) on the front of the shorts, where the finished models' had a square of plain cloth and today's have pleats and a seam; and on the strip of waist (band)"""
        # (fly: today's own right across the middle too, how dark and how light of it still counts as cloth, and how far out from the middle: Ben's jeans have a button and pockets there, Dylan's shorts a string. Ronnie's and Alfie's are dark inside there, and are kept plain)
        out = col.copy(); skin = lambda c: (c[:, 0] > c[:, 2] * 1.2) & (c[:, 0] > .27)
        if shorts.any():      # (cloth like their own shorts' by its colour: never the shirt's over it, nor the dark inside)
            mine = np.median(col[shorts], 0); tint = lambda c: c - c.mean(1, keepdims=True); rel = lambda c: tint(c) / np.maximum(c.mean(1, keepdims=True), .02); like = ((np.abs(rel(Y['rgb']) - (mine - mine.mean()) / mine.mean()).max(1) < .085) if fly else (np.abs(tint(Y['rgb']) - (mine - mine.mean())).max(1) < .03)) & (Y['rgb'].mean(1) > np.where(np.abs(Y['p'][:, 0]) < (fly[2] if fly else 0), fly[0] if fly else 0, .75) * mine.mean()) & (Y['rgb'].mean(1) < (fly[1] if fly else 1.25) * mine.mean())
        for what, q in (('shorts', np.flatnonzero(shorts)), ('waist', np.flatnonzero(waist))):
            if len(q) < 50: continue
            ok = np.flatnonzero((Y['p'][:, 1] < 1.1) & (np.abs(Y['p'][:, 0]) < .4) & (skin(Y['rgb']) & (Y['rgb'].mean(1) > .42) if what != 'shorts' else like)); k = .03; z = np.array([1, 1, .35 if what == 'shorts' else 1]); d, i = cKDTree(np.c_[Y['p'][ok] * z, k * Y['n'][ok]]).query(np.c_[p[q] * z, k * n[q]], 4, workers=-1); i = ok[i]; w = 1 / (d + .0007); w /= w.sum(1, keepdims=True); c = (Y['rgb'][i] * w[..., None]).sum(1); off = np.linalg.norm(Y['p'][i[:, 0]] - p[q], axis=1)
            fit = (ss(.06, .04, off) * ss(.2, .6, (Y['n'][i[:, 0]] * n[q]).sum(1)) * ss(.35, .7, np.hypot(n[q, 2], np.maximum(n[q, 0] * np.sign(p[q, 0]), 0))) * (1 - ss(.055, .035, np.abs(p[q, 0])) * (1 if fly is None else bare * ss(hip - .1, hip - .13, p[q, 1])))) if what == 'shorts' else ss(.06, .03, off) * ss(-.2, .3, (Y['n'][i[:, 0]] * n[q]).sum(1)); sure = fit > .9; a, b = np.median(out[q][sure], 0), np.median(c[sure], 0); log(f'{what}: {100 * sure.mean():.0f}% within reach of today\'s; {np.round(a * 255).astype(int).tolist()} -> {np.round(b * 255).astype(int).tolist()}')
            if what == 'waist': out[q] = c; continue
            if what == 'shorts' and not fly: lo = p[q][np.abs(p[q, 1] - hip + .17) < .01]; r, l = lo[lo[:, 0] > 0, 0], lo[lo[:, 0] < 0, 0]; gap = (r.min() + l.max()) / 2; log(f'the legs part {1000 * gap:.0f} mm off the middle')
            if what == 'shorts':      # (where today's has nothing to give, the new cloth's own weave at today's shade just there: it was light and dark squares)
                mean = lambda X, C, at, r: (lambda t: C[t[1]].mean(1))(cKDTree(X).query(at, r, workers=-1)); g = np.random.default_rng(1); u = q[g.permutation(len(q))[:20000]]; v = ok[g.permutation(len(ok))[:20000]]; out[q] = np.clip(out[q] * mean(Y['p'][v], Y['rgb'][v], p[q], 120) / np.maximum(mean(np.c_[p[u], k * n[u]], out[u], np.c_[p[q], k * n[q]], 40), .1), 0, 1); b = a
            if what == 'shorts':      # (holes in the finished model's own picture, near black or near white: the shade of the cloth round them)
                near = mean(Y['p'][v], Y['rgb'][v], p[q], 120); hole = (np.abs(out[q].mean(1) / near.mean(1) - 1) > .3) & (fit < .9); out[q[hole]] = near[hole]
                if not bare: fit = fit * ss(hip - .2, hip - .15, p[q, 1]) * ss(.2, .5, n[q, 2])      # (trousers: the front of the hips and no further, the legs are right as they are)
            out[q] = np.clip(out[q] * b / a, 0, 1) * (1 - fit[:, None]) + c * fit[:, None]
            if what == 'shorts' and bare:      # (the lining, where it comes through at the waist: dark specks on Dylan's. Anything small and darker than the cloth within a centimetre and a half of it; a fold's wider)
                u9 = np.flatnonzero((np.abs(p[q, 0]) > .045) & (p[q, 1] > hip - .16) & (p[q, 2] > 0)); o9 = out[q[u9]]; mid = (lambda x: np.take_along_axis(x, np.argsort(x.sum(2), 1)[:, [170], None], 1)[:, 0])(o9[cKDTree(p[q[u9]]).query(p[q[u9]], 250, workers=-1)[1]]) if len(u9) > 250 else o9; hole = o9.mean(1) < .9 * mid.mean(1); out[q[u9[hole]]] = mid[hole]
            if what == 'shorts' and fly and bare:      # (low in the middle, kept plain: the shade of the cloth either side of it, blended across. Dylan's was a pale round patch between two darker legs)
                x9 = np.abs(p[q, 0]); m9 = ss(.07, .04, x9) * ss(hip - .05, hip - .085, p[q, 1]); u9 = np.flatnonzero(m9 > 0); e9 = np.flatnonzero((x9 > .06) & (x9 < .12) & (p[q, 2] > 0) & (n[q, 2] > .3)); z9 = np.array([.6, 1, .2]); d9, j9 = cKDTree(p[q[e9]] * z9).query(p[q[u9]] * z9, 1500, workers=-1); w9 = 1 / (d9 + .01) ** 2; w9 /= w9.sum(1, keepdims=True); c9 = (out[q[e9]][j9] * w9[..., None]).sum(1); out[q[u9]] += (c9 - out[q[u9]]) * m9[u9][:, None]
            if what == 'shorts' and not fly: out[q] *= 1 - (.24 * ss(.0024, .0006, np.abs(p[q, 0] - gap)) * ss(.2, .6, n[q, 2]) * ss(hip - .15, hip - .13, p[q, 1]))[:, None]
        return out
    put.paint = paint; put.shorts = shorts; put.straight = straight; return put
def round_arm(Y, p, n, arm, H, read, log=print, wide=.07):
    """today's sleeves read round the arm: the dot as far down the arm and as far round it, whichever way a fold faces (Tommy's check, read by the nearest dot that faced the same way, was smeared underneath). p, n: the dots of the new sleeves; gives (their colours, how much to go by them)"""
    out, w = np.zeros((len(p), 3)), np.zeros(len(p))
    for s, x in (('l', 1), ('r', -1)):
        a, b = H['upperarm_' + s], H['forearm_' + s]; ax = load.unit((b - a)[None])[0]; e1 = load.unit(np.cross(ax, [0, 0, 1.])[None])[0]; e2 = np.cross(ax, e1); red = flesh(Y['rgb']); q = np.flatnonzero(p[:, 0] * x > .05); g = np.flatnonzero((Y['arm'] > .3) & (Y['p'][:, 0] * x > .05) & (red < .3))
        if len(q) < 99 or len(g) < 999: continue
        mid = lambda X, t: (lambda f: X[f].mean(0) - a - ((X[f].mean(0) - a) @ ax) * ax)((t > .06) & (t < .14)); tq, tg = (p[q] - a) @ ax, (Y['p'][g] - a) @ ax; cq, cg = mid(p[q], tq), mid(Y['p'][g], tg)
        def at(X, c, t): r = X - a - t[:, None] * ax - c; u, v = r @ e1, r @ e2; return np.arctan2(v, u), np.hypot(u, v)
        hq, _ = at(p[q], cq, tq); hg, rg = at(Y['p'][g], cg, tg); er = np.cos(hg)[:, None] * e1 + np.sin(hg)[:, None] * e2; k = (Y['n'][g] * er).sum(1) > .1; g, tg, hg, rg, er = g[k], tg[k], hg[k], rg[k], er[k]; end = np.percentile(tg, 97); top = tq.max(); tq2 = np.where(tq > 0, tq * min(1, (end - .006) / max(top, 1e-6)), tq)
        X = np.c_[tg, wide * np.cos(hg), wide * np.sin(hg)]; d, j = cKDTree(X).query(np.c_[tq2, wide * np.cos(hq), wide * np.sin(hq)], 8, workers=-1); rr = rg[j]; d = d + 9 * (rr < rr.max(1, keepdims=True) - .012); j = j[np.arange(len(q)), d.argmin(1)]; d = d.min(1)
        eq = np.cos(hq)[:, None] * e1 + np.sin(hq)[:, None] * e2; P9 = a + cg + tq2[:, None] * ax + rg[j][:, None] * eq; out[q] = read(P9, g[j]); w[q] = ss(.012, .006, d) * ss(.08, .22, arm[q]); log(f'round the {"left" if x > 0 else "right"} arm: {100 * (w[q] > .5).mean():.0f}% of the sleeve today\'s own, {1000 * np.median(d):.1f} mm off; the new one ends {100 * top:.0f} cm down the arm, today\'s {100 * end:.0f}')
    return out, w
def hem(M, Y, log=print, deep=.09):
    """a shirt's bottom edge put where today's is, all the way round (Chloe's ran down into the jeans; today's stops short of them). The last `deep` of it drawn up, the skin under it is the body's own. In place"""
    w = np.flatnonzero(M['part'] == M['parts'].index('shirt')); P = M['P']; ang = lambda X: np.arctan2(X[:, 0], X[:, 2]); trunk = np.abs(P[w, 0]) < .21; w = w[trunk]; G = np.arange(-180, 180, 5); lo, hi = [], []
    mid = np.median(Y['rgb'][(np.abs(Y['p'][:, 1] - 1.2) < .03) & (np.abs(Y['p'][:, 0]) < .1)], 0); y = Y['p']; near = lambda X, g, r: np.abs((np.degrees(ang(X)) - g + 180) % 360 - 180) < r
    for g in G:
        q = P[w][near(P[w], g, 3.5)]; lo.append(q[:, 1].min()); m = near(y, g, 8) & (np.abs(y[:, 0]) < .21) & (y[:, 1] > lo[-1] - .01) & (y[:, 1] < lo[-1] + .09); z = y[m]; white = np.abs(Y['rgb'][m] - mid).max(1) < .12; h = lo[-1]
        for t in np.arange(lo[-1], lo[-1] + .08, .002):
            b = np.abs(z[:, 1] - t - .004) < .004
            if b.sum() > 5 and white[b].mean() > .8: h = t; break
        hi.append(max(h - .013, lo[-1]))      # (it hangs a centimetre higher on the new body as she stands in the game: never more of her showing than today)
    def ring(v): v = np.array(v); v = np.median([np.roll(v, k) for k in (-1, 0, 1)], 0); return (np.roll(v, 1) + 2 * v + np.roll(v, -1)) / 4
    lo, hi = np.array(lo), ring(ring(hi)); at = lambda v, X: np.interp(np.degrees(ang(X)), np.r_[G, 180], np.r_[v, v[0]]); a, b = at(lo, P[w]), at(hi, P[w]); u = np.clip((P[w, 1] - a) / deep, None, 1); up = np.maximum(b - a, 0) * (1 - np.clip(u, 0, 1)); P[w, 1] += up; log(f'hem: up {1000 * (hi - lo).min():.0f} to {1000 * (hi - lo).max():.0f} mm, to where today\'s is')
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
    M['F'] = np.r_[M['F'], np.array(F) + m0]; M['waist'] = True; log(f'waist: {len(X)} points of plain skin between the shirt and the trousers')
def straight(M, Y, log=print, half=.15):
    """the bottom edge of a T-shirt under an open shirt: Ben's was cut ragged in the finished model (up and down 3.5 cm). Every point of it near the edge put up or down to today's line, smoothed. In place"""
    w = np.flatnonzero(np.isin(M['part'], [i for i, n in enumerate(M['parts']) if n == 'shirt']) & (np.abs(M['P'][:, 0]) < half) & (M['P'][:, 2] > 0) & (M['P'][:, 1] < M['B']['J']['hips'][1] + .2)); P = M['P']; c = np.ones((len(w), 3))
    for k, (im, _, _) in enumerate(M['sheets']): q = M['sheet'][w] == k; c[q] = sheet.sample(np.asarray(im.convert('RGB'), np.float32) / 255, M['UV'][w[q]] * im.size) if q.any() else 0
    top = (np.abs(Y['p'][:, 1] - M['B']['J']['hips'][1] - .25) < .03) & (np.abs(Y['p'][:, 0]) < .05) & (Y['n'][:, 2] > .5); tee = np.median(Y['rgb'][top], 0); w = w[np.abs(c - tee).max(1) < .16]; y = Y['p'][(np.abs(Y['rgb'] - tee).max(1) < .16) & (Y['n'][:, 2] > .3) & (np.abs(Y['p'][:, 0]) < half) & (np.abs(Y['p'][:, 1] - M['B']['J']['hips'][1] - .07) < .13)]; X = np.arange(-half, half + .001, .005); low = lambda p, r: np.array([p[np.abs(p[:, 0] - x) < r, 1].min() if (np.abs(p[:, 0] - x) < r).sum() > 2 else np.nan for x in X])
    now = low(y, .012); g = np.isfinite(now) & (np.abs(X) < .09); fit = np.median(now[g]) + np.clip(np.polyval(np.polyfit(X[g], now[g] - np.median(now[g]), 1), X), -.006, .006)
    k = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); e = np.sort(np.vstack([k[M['F'][:, [0, 1]]], k[M['F'][:, [1, 2]]], k[M['F'][:, [2, 0]]]]), 1); e, c = np.unique(e, axis=0, return_counts=True); edge = np.zeros(k.max() + 1, bool); edge[e[c == 1].ravel()] = True      # (the open edge itself goes on the line, and nothing hangs under it)
    b = np.interp(P[w, 0], X, fit); m = (P[w, 1] < b) | (edge[k[w]] & (P[w, 1] < b + .045)); d = b[m] - P[w[m], 1]; P[w[m], 1] = b[m]; log(f'T-shirt: {m.sum()} points of its edge moved {1000 * d.min():.0f} to {1000 * d.max():.0f} mm, on to today\'s')
def level(M, Y, log=print, deep=.1):
    """a shirt worn over shorts, its bottom edge put where today's is all the way round: Alfie's hung 2.5 cm lower, and THE BACK PIECE, which puts bare skin over the shirt down to today's hem, left a red strip. Only ever up, and not behind, where it was right and its stitching broke up. In place"""
    from scipy.ndimage import median_filter, gaussian_filter1d
    P = M['P']; w = np.flatnonzero(np.isin(M['part'], [i for i, n in enumerate(M['parts']) if n == 'shirt']) & (np.abs(P[:, 0]) < .24) & (P[:, 1] < M['B']['J']['hips'][1] + .2)); mid = np.array([0, np.median(P[w, 2])]); ang = lambda X: np.degrees(np.arctan2(X[:, 0] - mid[0], X[:, 2] - mid[1])); G = np.arange(-180, 180, 5); near = lambda a, g, r: np.abs((a - g + 180) % 360 - 180) < r
    y = Y['p']; hip = M['B']['J']['hips'][1]; short = np.median(Y['rgb'][(np.abs(y[:, 1] - hip + .15) < .03) & (np.abs(y[:, 0]) > .06) & (np.abs(y[:, 0]) < .2) & (Y['n'][:, 2] > .5)], 0); ok = (np.abs(y[:, 0]) < .24) & (np.abs(y[:, 1] - hip) < .2); y, top, ay, ax = y[ok], np.abs(Y['rgb'][ok] - short).max(1) > .11, ang(y[ok]), ang(P[w]); lo, hi = [], []
    for g in G:
        q = P[w[near(ax, g, 3.5)], 1]; lo.append(q.min() if len(q) else np.nan); m = near(ay, g, 6); z, o = y[m, 1], top[m]; h = np.nan
        for t in np.arange(lo[-1] - .03, lo[-1] + .07, .002) if len(q) else ():
            b = np.abs(z - t - .005) < .005; c = np.abs(z - t - .02) < .01
            if b.sum() > 5 and o[b].mean() > .75 and c.sum() > 5 and o[c].mean() > .75: h = t; break
        hi.append(h)
    full = lambda v: (lambda k: np.interp(G, G[k], v[k], period=360))(~np.isnan(v)); lo, hi = full(np.array(lo)), full(np.array(hi)); lo = gaussian_filter1d(lo, 1, mode='wrap'); hi = lo + gaussian_filter1d(np.clip(median_filter(hi - lo, 7, mode='wrap'), 0, None), 2, mode='wrap') * ss(-.4, .3, np.cos(np.radians(G))); at = lambda v: np.interp(ax, np.r_[G, 180], np.r_[v, v[0]]); a, b = at(lo), at(hi); u = np.clip((P[w, 1] - a) / deep, 0, 1); P[w, 1] += (b - a) * (1 - u); log(f'hem: moved {1000 * (hi - lo).min():.0f} to {1000 * (hi - lo).max():.0f} mm, to where today\'s is')
