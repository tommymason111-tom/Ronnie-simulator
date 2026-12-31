# HIS CLOTHES: the original model's own T-shirt, overshirt and shorts (assets/tommy.glb: separate pieces already), taken in to his real build, their
# sleeves turned down with his arms, and hung once by a small cloth simulation over his body. What's kept is the finished shape: nothing for a phone to work out.
import numpy as np, skin
from body import *
from scipy.spatial import cKDTree
def original(path):
    g = skin.load_glb(path); P, G, inv, ok, ix = skin.weld(g['P'], g['F']); m = mesh(P, G[ok], g['uv'][g['F'][ok]]); l = skin.pieces(len(P), m['F'])[m['F'][:, 0]]; cnt = np.bincount(l); o = np.argsort(-cnt); t = lambda k, tag: dict(take(m, l == o[k]), tag=np.array([tag] * int(cnt[o[k]]), object)); return dict(shirt=t(1, 'shirt'), shorts=t(2, 'shorts'), tee=t(5, 'tee'), all=m)
def colour_edges(E, n):
    """pairs sorted into sets that share no point, so each set can be put right all at once"""
    used = [0] * n; c = np.zeros(len(E), int)
    for i, (a, b) in enumerate(E.tolist()):
        k = 0; u = used[a] | used[b]
        while u >> k & 1: k += 1
        c[i] = k; used[a] |= 1 << k; used[b] |= 1 << k
    return [np.where(c == k)[0] for k in range(c.max() + 1)]
class Cloth:
    def __init__(s, P, F, rest, bend=.25, stretch=1., squash=.9):
        s.x = P.copy(); s.v = np.zeros_like(P); s.F = F; n = len(P); E = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1), axis=0); D = {}
        for t in F.tolist():
            for a, b, c in ((t[0], t[1], t[2]), (t[1], t[2], t[0]), (t[2], t[0], t[1])): D.setdefault((min(a, b), max(a, b)), []).append(c)
        B = np.array([sorted(v) for v in D.values() if len(v) == 2 and v[0] != v[1]]); B = np.unique(B, axis=0); s.E = np.r_[E, B]; s.L = np.r_[rest(E), np.linalg.norm(P[B[:, 0]] - P[B[:, 1]], axis=1) if callable(rest) else 0]; s.k = np.r_[np.full(len(E), stretch), np.full(len(B), bend)]; s.kc = np.r_[np.full(len(E), squash), np.full(len(B), bend)]; s.sets = colour_edges(s.E, n); s.w = np.ones(n)
    def step(s, dt, collide, iters=10, g=9.8, damp=.04, to=None, pull=None):
        x0 = s.x.copy(); s.v[:, 1] -= g * dt; x = s.x + s.v * dt * (s.w > 0)[:, None]
        if to is not None: x += pull[:, None] * (to - x)
        for it in range(iters):
            for q in s.sets:
                a, b = s.E[q].T; d = x[a] - x[b]; l = np.linalg.norm(d, axis=1); w = s.w[a] + s.w[b]; e = (l - s.L[q]) / np.maximum(l, 1e-9) * np.where(l > s.L[q], s.k[q], s.kc[q]) / np.maximum(w, 1e-9); x[a] -= (e * s.w[a])[:, None] * d; x[b] += (e * s.w[b])[:, None] * d
            if it % 3 == 2 or it == iters - 1: x = collide(x, x0)
        s.v = (x - x0) / dt * (1 - damp); s.x = x
def collider(P, N, off, mu=.6):
    """off(nearest body point, cloth point) = how far the cloth keeps from it"""
    T = cKDTree(P)
    def f(x, x0):
        d, i = T.query(x, k=3, workers=-1); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); p = (P[i] * w[..., None]).sum(1); n = unit((N[i] * w[..., None]).sum(1)); n = n * np.c_[np.ones(len(n)), smooth((x[:, 1] - 1.12) / .14), np.ones(len(n))]; n = unit(n + 1e-9); h = ((x - p) * n).sum(1); o = off(i[:, 0], np.arange(len(x))); deep = o - h; on = (deep > 0) & (d[:, 0] < .09)
        y = x.copy(); y[on] += n[on] * deep[on, None]; t = y[on] - x0[on]; t -= (t * n[on]).sum(1, keepdims=True) * n[on]; y[on] -= mu * t; return y
    return f
def layered(P, F, reach=.011):
    """the points close to another layer of the same cloth (near in space, far along the cloth: the folded front edges, the collar): what's folded is moved as one"""
    n = len(P); E = skin.edge_count(F)[0]; A_ = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr() + eye(n); R3 = (A_ @ A_ @ A_ @ A_).tocsr(); h = np.zeros(n, bool); q = cKDTree(P).query_pairs(reach, output_type='ndarray'); far = np.asarray(R3[q[:, 0], q[:, 1]]).ravel() == 0; h[q[far].ravel()] = 1; return h
def unlined(m):
    """the turned-in lining at the cuffs left out (never seen, and with his arm printed on it)"""
    P = m['P'][m['F']]; c = P.mean(1); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); r = c - np.c_[c[:, 0], np.full(len(c), 1.335), np.full(len(c), -.022)]; inn = (np.abs(c[:, 0]) > .27) & ((n * r).sum(1) < .1 * np.linalg.norm(n, axis=1) * np.linalg.norm(r, axis=1)); k = take(m, ~inn); l = skin.pieces(len(k['P']), k['F'])[k['F'][:, 0]]; return take(k, l == np.argmax(np.bincount(l)))
def near_by(P, w, far=.055, soft=.024):
    """each point's neighbours in space, nearest most (the sleeves apart from the sides)"""
    q = cKDTree(P).query_pairs(far, output_type='ndarray'); q = q[np.abs(w[q[:, 0]] - w[q[:, 1]]) < .35]; g = np.exp(-(np.linalg.norm(P[q[:, 0]] - P[q[:, 1]], axis=1) / soft) ** 2 / 2); n = len(P); A_ = coo_matrix((np.r_[g, g, np.ones(n)], (np.r_[q[:, 0], q[:, 1], np.arange(n)], np.r_[q[:, 1], q[:, 0], np.arange(n)])), shape=(n, n)).tocsr(); return diags(1 / np.asarray(A_.sum(1)).ravel()) @ A_
TAKE_X, TAKE_Z, SLEEVE, ROOM = .86, .83, 9., .010
def hang(O, m, BN, C, stand_, log=print):
    """O: his clothes as they were. m: his body as it's bound, stand_: every bone as he stands. The trunk of the shirt (its collar, front edges, back and hem), the
    T-shirt and the shorts keep the shape they had, only taken in to his build; the sleeves are turned down with his arms, and the cloth round the
    shoulder joints alone is settled, stiffly, with everything else held. Returns the clothes on him, standing"""
    arm = m['W'][:, [i for i, k in enumerate(BN) if k.startswith(('upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'))]].sum(1) > .5; use = ~np.isin(m['tag'], ['fill', 'shoe', 'sock']); kp = np.unique(m['F'][use]); P1 = posed(m, BN, stand_); N1 = skin.normals(P1, m['F'][use]); ap = P1[kp][arm[kp]]
    ys = np.arange(.84, 1.24, .02); inner = np.array([np.abs(ap[np.abs(ap[:, 1] - y) < .015][:, 0]).min() for y in ys]); inner = np.convolve(np.pad(inner, 3, 'edge'), np.ones(7) / 7, 'valid')
    def taken(P, legs=0.):      # (one map for all three, so what lay over what still does: taken in evenly, less at the collar and down the legs; the sides go in under his arms)
        x, y, z = P[:, 0] - .006, P[:, 1], P[:, 2]; up = smooth((y - 1.36) / .09); dn = smooth((.84 - y) / .30); kx = TAKE_X + (.95 - TAKE_X) * up + (.95 - TAKE_X) * dn; kz = TAKE_Z + (.96 - TAKE_Z) * up + (.94 - TAKE_Z) * dn; a = np.abs(x); body_ = 1 - smooth((a - .19) / .03) * smooth((y - 1.16) / .05)
        X_ = np.minimum(a, .20) * kx + np.maximum(a - .20, 0) * (1 - body_ + body_ * kx); xm = np.interp(y, ys, inner) - .004 + .12 * smooth((y - 1.10) / .10) + .12 * smooth((.86 - y) / .10); soft = .055; o = np.maximum(X_ - (xm - soft), 0); X_ = X_ - o + soft * np.tanh(o / soft); return np.c_[np.sign(x) * X_, y, (z - .006) * kz + .010 - .006 * up]
    K_ = {k: taken(O[k]['P']) for k in ('shirt', 'tee', 'shorts')}
    # the shorts' legs with his
    q = O['shorts']; d, i = cKDTree(m['P'][kp]).query(K_['shorts'], k=12); g = 1 / (d + .02) ** 2; g /= g.sum(1, keepdims=True); W = (m['W'][kp][i] * g[..., None]).sum(1); L = lap(len(d), q['F'])
    for _ in range(150): W = W + .6 * (L @ W)
    K_['shorts'] = posed(dict(P=K_['shorts'], W=W), BN, stand_)
    # the sleeves: turned down round the shoulder joint, all of it for the sleeve, none for the trunk, evenly in between
    c = O['shirt']; P0, F = c['P'], c['F']; n = len(P0); P = K_['shirt']; a = np.abs(P0[:, 0] - .006); f1 = (a > .285) & (P0[:, 1] > 1.15); f0 = (a < .135) | (P0[:, 1] < 1.13); fx = np.where(f0 | f1)[0]; w = np.clip(spread(n, F, P0, fx, f1[fx, None].astype(float), 1)[:, 0], 0, 1); w = w * w * (3 - 2 * w)
    sg = np.sign(P0[:, 0] - .006); S_ = np.c_[sg * C['shoulder'][0], np.full(n, C['shoulder'][1]), np.zeros(n)]; r = P - S_; t = np.radians(-(90 - SLEEVE)) * w * sg; co, si = np.cos(t), np.sin(t); K0 = np.c_[S_[:, 0] + co * r[:, 0] - si * r[:, 1], S_[:, 1] + si * r[:, 0] + co * r[:, 1], P[:, 2]]
    S0 = C['shoulder']; sl = np.radians(SLEEVE); da = V3(np.sin(sl), -np.cos(sl), 0); across = V3(np.cos(sl), np.sin(sl), 0); along_ = np.zeros(n)
    for q in (1, -1):      # (each sleeve set round the arm that's in it, with the same room all round)
        m1 = V3(q, 1, 1); on = np.where((K0[:, 0] * q > 0) & (w > .02))[0]; k = K0[on] * m1 - S0; t = k @ da; along_[on] = t; b_ = ap[ap[:, 0] * q > 0] * m1 - S0; tb = b_ @ da; st = np.arange(.03, .22, .015); cs, ca = [], []
        for v in st:
            g = (np.abs(t - v) < .018) & (w[on] > .9); h = np.abs(tb - v) < .018; box = lambda z: [(z @ across).min(), (z @ across).max(), z[:, 2].min(), z[:, 2].max()]; cs.append(box(k[g]) if g.sum() > 8 else [np.nan] * 4); ca.append(box(b_[h]))
        cs, ca = np.array(cs), np.array(ca); ok = ~np.isnan(cs[:, 0]); at_ = lambda A_, i: np.interp(t, st[ok], A_[ok, i]); ww = smooth(w[on] * 1.3 - .3)
        for i, e in ((0, across), (2, V3(0, 0, 1))): lo, hi, l2, h2 = at_(cs, i), at_(cs, i + 1), at_(ca, i) - ROOM - .002, at_(ca, i + 1) + ROOM + .002; z = k @ e; new = (l2 + h2) / 2 + (z - (lo + hi) / 2) * np.clip((h2 - l2) / (hi - lo), .8, 1.3); k = k + ((new - z) * ww)[:, None] * e
        K0[on] = (k + S0) * m1
    K_['shirt'] = K0
    # kept off his skin: whatever has to move takes all the cloth near it along, all three garments together, so no edge waves and no layer changes places
    names = ('shirt', 'tee', 'shorts'); U = np.concatenate([K_[k] for k in names]); nn = [len(K_[k]) for k in names]; at = np.r_[0, np.cumsum(nn)]; wu = np.r_[w, np.zeros(nn[1] + nn[2])]; off = np.r_[np.where(w > .5, ROOM, .009), np.full(nn[1], .007), np.full(nn[2], .005)]; isarm = arm[kp]
    f = collider(P1[kp], N1[kp], lambda i, j: np.where(isarm[i] & (wu[j] < .5), .001, off[j]), 0.); G1, G2 = near_by(U, wu, .07, .030), near_by(U, wu, .045, .018); D = np.zeros_like(U); held = ((wu < .04) | (wu > .92)).astype(float)[:, None]; sl_ = smooth(wu * 4)[:, None]; need0 = np.linalg.norm(f(U, U) - U, axis=1) * held[:, 0]
    for i in range(120):      # (what lies round the joint itself is left to the settling below: it only follows what's either side of it)
        g = (f(U + D, U + D) - U - D) * held; D = D + 1.2 * ((1 - sl_) * (G1 @ g) + sl_ * (G2 @ g))
    left = np.linalg.norm(f(U + D, U + D) - U - D, axis=1) * held[:, 0]; log('clothes: %d points began inside him, moved up to %.0f mm, %d still too near by up to %.1f mm' % ((need0 > .001).sum(), 1000 * np.linalg.norm(D, axis=1).max(), (left > .002).sum(), 1000 * left.max())); U = U + D
    out = {k: dict(O[k], P=U[at[i]:at[i + 1]]) for i, k in enumerate(names)}; x0 = out['shirt']['P']
    # the cloth round the shoulder joint, settled: no weight on it, stiff, the collar, front, back, hem and cuffs held
    cuff = smooth((along_ - .125) / .03) * (w > .9); loose = np.where((w > .004), 1., 0.) * (1 - cuff); E0 = lambda E, A_: np.linalg.norm(A_[E[:, 0]] - A_[E[:, 1]], axis=1); cl = Cloth(x0, F, lambda E: np.clip(E0(E, x0), .72 * E0(E, P), 1.12 * E0(E, P)), bend=.6, squash=.8); cl.w = np.where(loose > .5, 1., 0.); fs = lambda x, y: np.where((cl.w > 0)[:, None], fw(x, y), x)
    fw = collider(P1[kp], N1[kp], lambda i, j: np.where(isarm[i] & (w[j] < .5), .003, np.where(w[j] > .5, ROOM, .009)), 0.)
    for k in range(200): cl.step(1 / 90, fs, 14, 0., .25)
    x = cl.x; L = lap(n, F, x0); soft = np.clip(4 * w * (1 - w) * 1.4, 0, 1) * (1 - cuff); u, ct = skin.edge_count(F); dg = np.zeros(n, bool); dg[u[ct == 1].ravel()] = 1; soft[dg] = 0; soft = np.where(cl.w > 0, soft, 0)
    for _ in range(3):
        for _ in range(14): N = skin.normals(x, F); LX = lap(n, F, x); x = x + (.45 * soft * ((LX @ x) * N).sum(1))[:, None] * N
        x = fs(x, x)
    log('shoulders settled, moved up to %.0f mm' % (1000 * np.linalg.norm(x - x0, axis=1).max())); out['shirt'] = dict(c, P=x, w=w); hang.stages = dict(K0=K0, K_=x0, sim=cl.x); return out, P1
def patch(m, pic):
    """the shirt's lining at the cuffs has his arm's colour printed on it: those faces take the check from the middle of its back"""
    c = pic.at(m['uv']).mean(1); bad = (c[:, 0] > 1.9 * c[:, 1]) & (c[:, 0] > .35) & (c[:, 2] < c[:, 1] * 1.05); P = m['P'][m['F']]; mid = P.mean(1); g = np.argmin(np.linalg.norm(mid - [.0, 1.15, -.14], axis=1)); e = P[g][1:] - P[g][0]; du = m['uv'][g][1:] - m['uv'][g][0]; J = np.linalg.lstsq(e[:, :2], du, rcond=None)[0]
    for q in (1, -1):
        k = bad & (mid[:, 0] * q > .2)
        if not k.any(): continue
        r = P[k] - mid[k].mean(0); a = r[..., 0]; t = np.arctan2(P[k][..., 2] + .025, P[k][..., 1] - 1.335); t = (t - np.median(t) + np.pi) % (2 * np.pi) - np.pi; m['uv'][k] = m['uv'][g][0] + np.stack([a, np.clip(t * .05, -.09, .09)], -1) @ J
    return m, int(bad.sum())
def fewer(m, ratio, guard):
    """fewer triangles where nobody'd see it (Blender's own simplifier; guard: 1 at the points to leave alone)"""
    import bpy
    me = bpy.data.meshes.new('d'); me.from_pydata(m['P'].tolist(), [], m['F'].tolist()); ob = bpy.data.objects.new('d', me); bpy.context.scene.collection.objects.link(ob); l = me.uv_layers.new(name='u'); l.data.foreach_set('uv', m['uv'].reshape(-1, 2).astype(np.float32).ravel()); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[m['col'].reshape(-1, 3), np.ones(3 * len(m['F']))].astype(np.float32).ravel())
    g = ob.vertex_groups.new(name='g'); [g.add([int(i)], float(1 - guard[i]), 'REPLACE') for i in np.where(guard < 1)[0]]; d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; d.vertex_group = 'g'; d.vertex_group_factor = 10.; d.use_collapse_triangulate = True
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co[:] for v in e.vertices]); F = np.array([p.vertices[:] for p in e.polygons]); uv = np.zeros(len(F) * 6, np.float32); e.uv_layers[0].data.foreach_get('uv', uv); c = np.zeros(len(F) * 12, np.float32); e.color_attributes['c'].data.foreach_get('color', c); bpy.data.objects.remove(ob); _, i = cKDTree(m['P']).query(P); tag = m['tag'][0]
    return dict(P=P, F=F, uv=uv.reshape(-1, 3, 2).astype(float), col=c.reshape(-1, 3, 4)[..., :3].astype(float), W=m['W'][i], tag=np.array([tag] * len(F), object))
def dressed(m, P1, G, C, BN, T, budget, log=print):
    """him in his clothes: the skin they hide left out, the clothes following the bones as the skin under them does, within the budget"""
    B = {b: i for i, b in enumerate(BN)}; c = P1[m['F']].mean(1); t = m['tag']; hidden = np.isin(t, ['body', 'join', 'boxers']); arm = m['W'][m['F']][:, :, [i for i, k in enumerate(BN) if k.startswith(('upperarm', 'forearm'))]].sum((1, 2)) / 3 > .5; low = P1[:, 1].min(); keep = ~hidden | (hidden & ((c[:, 1] - low < .57) | (arm & (c[:, 1] < C['shoulder'][1] - .04)) | ((np.abs(c[:, 0]) < .105) & (c[:, 1] > C['shoulder'][1] + .015)))) & (t != 'boxers'); parts = [take(m, keep & (t != 'head'))]; hd = take(m, keep & (t == 'head'))
    arms = m['W'][:, [i for i, k in enumerate(BN) if k.startswith(('upperarm', 'forearm'))]].sum(1); use = np.unique(m['F'][np.isin(t, ['body', 'join', 'arm', 'leg', 'boxers'])]); sides = {1: use[arms[use] > .5], 0: use[arms[use] <= .5]}
    for k, g in G.items():
        w = g.get('w', np.zeros(len(g['P']))); W = np.zeros((len(g['P']), len(BN)))
        for q in (1, 0): d, i = cKDTree(P1[sides[q]]).query(g['P'], k=8); e = 1 / (d + .01) ** 2; e /= e.sum(1, keepdims=True); W += (w if q else 1 - w)[:, None] * (m['W'][sides[q]][i] * e[..., None]).sum(1)
        L = lap(len(W), g['F'])
        for _ in range(12): W = W + .5 * (L @ W)
        x = dict(P=g['P'], F=g['F'], uv=g['uv'], col=g['col'], W=W, tag=g['tag']); x['P'] = unpose(x, BN, T, g['P']); parts.append(x)
    n = sum(len(p['F']) for p in parts) + len(hd['F']); log('before thinning', n, 'head', len(hd['F']))
    if n > budget: P = hd['P']; y = P[:, 1] - (C['shoulder'][1] - 1.335); face = smooth((P[:, 2] + .01) / .03) * (1 - smooth((y - 1.60) / .02)); edge = np.zeros(len(P)); u, ct = skin.edge_count(hd['F']); edge[u[ct == 1].ravel()] = 1; hd = fewer(hd, (budget - 100 - n + len(hd['F'])) / len(hd['F']), np.maximum(face, edge))
    return join([hd] + parts)
