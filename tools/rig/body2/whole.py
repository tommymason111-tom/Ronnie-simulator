# SOMEBODY'S WHOLE BODY: their own head and neck, forearms and hands, lower legs and shoes off the original model, and between them, where their clothes are,
# a real human shape (MakeHuman's base mesh, CC0) the size an ordinary person of their height and build is, as one closed skin. Their own skin keeps its own
# colours; what their clothes cover is plain light grey, the one running softly into the other.
import re, json, numpy as np, skin
from scipy.interpolate import PchipInterpolator as Pch
from geo import *
from people import V3
OUT = 41.      # (the arms' angle out from straight down as it's made: MakeHuman's own)
ARM = ('upperarm01', 'upperarm02'); FORE = ('lowerarm01', 'lowerarm02', 'wrist', 'finger', 'metacarpal'); LEG = ('upperleg01', 'upperleg02'); SHIN = ('lowerleg01', 'lowerleg02', 'foot', 'toe'); DIGITS = ('thumb', 'index', 'middle', 'ring', 'little')
BN = ['hips', 'spine_01', 'spine_02', 'chest', 'neck', 'head'] + [f'{b}_{s}' for b in ('clavicle', 'upperarm_twist', 'upperarm', 'forearm', 'forearm_twist', 'hand', 'thigh_twist', 'thigh', 'shin', 'foot', 'toe') for s in 'lr'] + [f'{d}_0{k}_{s}' for d in DIGITS for s in 'lr' for k in (1, 2, 3)]
AT = {b: i for i, b in enumerate(BN)}; ARMCOLS = [i for i, k in enumerate(BN) if k.startswith(('upperarm', 'forearm', 'hand') + DIGITS)]; NEW = ('body', 'join')
Y = V3(0, 1, 0)

# ---- the parent shape
def parent(C, folder):
    """MakeHuman's ordinary young man or woman of C's height and build, standing on the floor: points, quads, joints, weights by bone"""
    p = C['parent']; V, UV, quads, qt, gr = skin.load_mh(folder); m, w = p['muscle'], p['weight']; more = folder.rstrip('/') + '2'
    if p['sex'] == 'male':
        skin.target(folder, 'caucasian-male-young', V); y = 'universal-male-young-'; skin.target(folder, y + 'averagemuscle-averageweight', V, (1 - m) * (1 - abs(w)))
        for n, k in ((y + 'maxmuscle-averageweight', m * (1 - abs(w))), (y + f'averagemuscle-{"max" if w > 0 else "min"}weight', (1 - m) * abs(w)), (y + f'maxmuscle-{"max" if w > 0 else "min"}weight', m * abs(w))): skin.target(more, n, V, k)
    else:
        f = folder.rstrip('/') + '/female'; skin.target(f, 'caucasian-female-young', V); y = 'universal-female-young-averagemuscle-'; skin.target(f, y + 'averageweight', V, 1 - w); skin.target(f, y + 'maxweight', V, w)
    for n, k in (p.get('shape') or {}).items(): [skin.target(more, a + n, V, k) for a in (('l-', 'r-') if n.startswith(('upper', 'lower')) else ('',))]      # (more belly, hip, limb: body/plain_builds.py)
    b = np.unique(np.concatenate(quads)); s = C['height'] / np.ptp(V[b, 1]); V = (V - [0, V[b, 1].min(), 0]) * s; k = json.load(open(folder + '/default.mhskel')); J = {n: (V[k['joints'][q['head']]].mean(0), V[k['joints'][q['tail']]].mean(0)) for n, q in k['bones'].items()}
    w = json.load(open(folder + '/default_weights.mhw'))['weights']; W = {}
    for n, l in w.items(): a = np.zeros(len(V)); a[np.array([x[0] for x in l], int)] = [x[1] for x in l]; W[n] = a
    tot = sum(W.values()); W = {n: a / np.maximum(tot, 1e-9) for n, a in W.items()}; V, quads, W = finer(V, quads, W); return V, quads, J, W
def weights(W, n):
    """MakeHuman's bones onto ours"""
    o = np.zeros((n, len(BN)))
    for b, a in W.items():
        sd = '_l' if b.endswith('.L') else '_r' if b.endswith('.R') else ''; k = b.split('.')[0]
        t = {'root': 'hips', 'pelvis': 'hips', 'spine05': 'hips', 'spine04': 'spine_01', 'spine03': 'spine_01', 'spine02': 'spine_02', 'spine01': 'chest', 'breast': 'chest', 'neck01': 'neck', 'neck02': 'neck', 'neck03': 'neck'}.get(k) or ('clavicle' + sd if k in ('clavicle', 'shoulder01') else 'upperarm_twist' + sd if k == 'upperarm01' else 'upperarm' + sd if k == 'upperarm02' else 'forearm' + sd if k == 'lowerarm01' else 'forearm_twist' + sd if k == 'lowerarm02' else 'hand' + sd if k.startswith(('wrist', 'finger', 'metacarpal')) else 'thigh_twist' + sd if k == 'upperleg01' else 'thigh' + sd if k == 'upperleg02' else 'shin' + sd if k.startswith('lowerleg') else 'foot' + sd if k.startswith(('foot', 'toe')) else 'head')
        o[:, AT[t]] += a[:n]
    return o / np.maximum(o.sum(1, keepdims=True), 1e-9)
def fit(M, C):
    """the parent put on their own joints: the trunk by height, at its own natural widths; each arm and leg along its own bones; run into each other by the skin's own weights"""
    V, quads, J, W = M; S, E, H = J['upperarm01.L'][0], J['lowerarm01.L'][0], J['wrist.L'][0]; P, K, N = J['upperleg01.L'][0], J['lowerleg01.L'][0], J['foot.L'][0]; nk = J['neck02.L'][0] if 'neck02.L' in J else J['neck02'][0]; hy, sy = C['hip'][1], C['shoulder'][1]
    f = Pch([0, P[1] - .26, P[1], S[1], nk[1], nk[1] + .3], [hy - P[1], hy - .26, hy, sy, C['neck'][1] - .012, C['neck'][1] + .288])
    y = f(V[:, 1]); t = np.clip((y - hy) / (sy - hy), -.3, 1.3); sh = C['shoulder'][0] / S[0]; wide = 1 + (sh - 1) * smooth((t - .6) / .4) * (1 - smooth((t - 1.05) / .2)) + C.get('waist', 0.) * np.exp(-((t - .42) / .25) ** 2)
    dz = np.interp(y, [hy - .2, hy, sy, C['neck'][1]], [C['hip'][2] - P[2]] * 2 + [C['shoulder'][2] - S[2], C['neck'][2] - nk[2]]); T = np.c_[V[:, 0] * wide, y, V[:, 2] + dz]; T[:, 2] += C.get('belly', 0.) * np.exp(-((t - .25) / .27) ** 2) * smooth((V[:, 2] - P[2]) / .08) * np.exp(-(V[:, 0] / .16) ** 2); out = T.copy(); wa = np.zeros(len(V)); a = V3(np.sin(np.radians(OUT)), -np.cos(np.radians(OUT)), 0)
    for q, sd in ((1, '.L'), (-1, '.R')):
        m = np.array([q, 1, 1]); U = V * m; wu, wf, wl, ws = group(W, ARM, sd), group(W, FORE, sd), group(W, LEG, sd), group(W, SHIN, sd)
        def seg(A0, A1, B0, d, L): R = turn(A1 - A0, d); r = (U - A0) @ R.T; t = r @ d; return B0 + d * (t * L / np.linalg.norm(A1 - A0))[:, None] + (r - t[:, None] * d)
        s0 = C['shoulder']; el = s0 + a * C['upper']; up = seg(S, E, s0, a, C['upper']); fo = seg(E, H, el, a, C['fore']); hp, kn, an = C['hip'], C['knee'], C['ankle']; th = seg(P, K, hp, unit(kn - hp), np.linalg.norm(kn - hp)); si = seg(K, N, kn, unit(an - kn), np.linalg.norm(an - kn))
        out += wu[:, None] * (up * m - T) + wf[:, None] * (fo * m - T) + wl[:, None] * (th * m - T) + ws[:, None] * (si * m - T); wa += wu + wf
    if C.get('fat'): import plain_builds; out = plain_builds.layer(out, np.asarray(quads), C, W)
    return out, wa

# ---- their own parts
def home(n):
    if n in AT: return n
    sd = n[-1] if n.endswith(('_l', '_r')) else None; m = re.match(r'(.*)_([lr])_\d', n); sd = m[2] if m else sd; k = m[1] if m else n; q = re.match(r'(index|middle|ring|little|thumb)_(?:0|j)(\d)', n)
    if q and sd: return f'{q[1]}_0{q[2]}_{sd}'
    for a, b in (('forearm', 'forearm'), ('elbow', 'forearm'), ('upperarm', 'upperarm'), ('deltoid', 'upperarm'), ('hand', 'hand'), ('palm', 'hand'), ('wrist', 'hand'), ('thigh', 'thigh'), ('hip_', 'thigh'), ('knee', 'shin'), ('shin', 'shin'), ('foot', 'foot'), ('heel', 'foot'), ('toe', 'toe')):
        if k.startswith(a) and sd: return f'{b}_{sd}'
    return 'neck' if n.startswith('neck') else 'chest' if n.startswith(('trunk', 'armpit', 'shoulder', 'spine', 'chest')) else 'head'
def original(path, curls=False):
    """the original model's skin with points in one place made one, their weights over our bones: (head, everything else)"""
    g = skin.load_glb(path); P, G, inv, ok, ix = skin.weld(g['P'], g['F']); a = g['json']['meshes'][0]['primitives'][0]['attributes']; W = None
    if 'JOINTS_0' in a:
        names = [g['json']['nodes'][i]['name'] for i in g['json']['skins'][0]['joints']]; mp = np.array([AT[home(n)] for n in names]); w = g['acc'](a['WEIGHTS_0']).astype(float); j = g['acc'](a['JOINTS_0']).astype(int); W0 = np.zeros((len(g['P']), len(BN))); [np.add.at(W0, (np.arange(len(W0)), mp[j[:, k]]), w[:, k]) for k in range(4)]; W = (W0 / W0.sum(1, keepdims=True))[ix]
    F0 = g['F'][ok]; m = mesh(P, G[ok], g['uv'][F0], None, W); l = skin.pieces(len(P), m['F'])[m['F'][:, 0]]; top = np.array([P[np.unique(m['F'][l == k])][:, 1].max() if (l == k).any() else -9 for k in range(l.max() + 1)]); cnt = np.bincount(l); h = max(np.where(cnt > 1000)[0], key=lambda k: top[k])
    on = l == h
    if curls:
        from scipy.spatial import cKDTree      # (loose bits of hair, each a piece of its own)
        c = np.bincount(l); ce = np.stack([np.bincount(l, m['P'][m['F']].mean(1)[:, i], len(c)) for i in range(3)], 1) / np.maximum(c, 1)[:, None]; on |= ((c > 0) & (c < 1000) & (ce[:, 1] > 1.47) & (cKDTree(m['P'][np.unique(m['F'][l == h])]).query(ce)[0] < .05))[l]
    return dict(take(m, on), tag=np.array(['head'] * int(on.sum()), object)), take(m, ~on), m
def blur(m, pic, n, k=.6):
    c = colours(m, pic); L = lap(len(c), m['F']); b = c.copy()
    for _ in range(n): b = b + k * (L @ b)
    return b
def sock_edge(C, P, q):
    """how high the top edge of a sock is at each point (sock_line: for each leg, 1 the left: a height, its slope across and forward, and where that's measured from), to cut the mesh there: big triangles made a torn edge of it"""
    a, b, c, x, z = C['sock_line'][q]; return a + b * (P[..., 0] - x) + c * (P[..., 2] - z)
def level(m, pic, share, n=400, k=.85, tone=None):
    """broad light and shade baked into the picture taken out (their own mean colour kept, the fine detail left): share, by point"""
    b = blur(m, pic, n); mean = np.median(b, 0); mean = mean if tone is None else mean * .45 + tone * .55; g = 1 + ((mean / np.maximum(b, .02)) ** k - 1) * share[:, None]; return dict(m, col=m['col'] * np.clip(g, .45, 2.2)[m['F']])
def attach(b, sc, o, d, mask, reach=.09, over=.015, gap=.004):
    """one of their own parts joined on: the new shape run into it (their skin past the plane o, d is met exactly, and the change carried smoothly back over `reach`), both cut across"""
    d = unit(d); sc2 = keep_side(sc, (sc['P'] - o) @ d); t = (b['P'] - o) @ d; u = unit(np.cross(d, [.2, .1, 1.])); v = np.cross(d, u); use = mask & (t > -reach * 1.6) & (t < over * 1.8); keep = use[b['F']].all(1); sub = take(b, keep); idx = np.unique(b['F'][keep]); p = sub['P']; ts = t[idx]
    def centre(q): a, b_ = (q - o) @ u, (q - o) @ v; return o + u * (a.min() + a.max()) / 2 + v * (b_.min() + b_.max()) / 2
    r1, r2 = section(sc['P'], sc['F'], o, d), section(p, sub['F'], o, d); r1 = r1[np.linalg.norm(r1 - o, axis=1) < .14]; cs_, cb_ = centre(r1), centre(r2); band = np.where((ts > -.0005) & (ts < over))[0]; q = p[band] - cb_; tb = q @ d; e = q - tb[:, None] * d; r0 = np.linalg.norm(e, axis=1); e = e / r0[:, None]; h = hits(cs_ + tb[:, None] * d, e, sc['P'], sc['F'][np.linalg.norm(sc['P'][sc['F']].mean(1) - o, axis=1) < .2]); ok = ~np.isnan(h)
    want = cs_ + tb[:, None] * d + e * h[:, None] - p[band]; far = np.where(ts < -reach)[0]; ec = skin.edge_count(sub['F']); edge = np.setdiff1d(np.unique(ec[0][ec[1] == 1].ravel()), band); edge = edge[ts[edge] < over]; fx = np.unique(np.r_[band[ok], far, edge]); val = np.zeros((len(fx), 3)); val[np.searchsorted(fx, band[ok])] = want[ok]
    D = spread(len(p), sub['F'], p, fx, val); b = dict(b, P=b['P'].copy()); b['P'][idx] += D; info = dict(moved=float(np.abs(val).max()), girth=[girth(r1, d), girth(r2, d)]); t = (b['P'] - o) @ d; return keep_side(b, np.where(mask, t, -1.) + gap, -1), sc2, info
def forearm(C, q):
    """the map from the original's left arm (straight out, palm forward) to the new one's: turned down along it, and the forearm rolled along its length as a real one rolls, so the palm faces the thigh"""
    a = V3(np.sin(np.radians(OUT)), -np.cos(np.radians(OUT)), 0); el = C['shoulder'] + a * C['upper']; d0 = C['wrist'] - C['elbow']; L = np.linalg.norm(d0); R = turn(d0, a); r0, r1 = C.get('roll', (18., 78.))
    def f(Q, vec=False):
        Q = np.atleast_2d(Q).astype(float) * [q, 1, 1]; r = Q if vec else Q - C['elbow']; r = r @ R.T
        if vec: return (r @ rot(a, r1).T) * [q, 1, 1]
        t = r @ a; g = np.radians(r0 + (r1 - r0) * np.clip(t / L, -.05, 1)); p = r - t[:, None] * a; return (el + t[:, None] * a + p * np.cos(g)[:, None] + np.cross(a, p) * np.sin(g)[:, None]) * [q, 1, 1]
    return f, el, a

# ---- put together
def joined(b, part, name, o, d, mk, reach, white, log=print):
    """one of their own parts on, as one skin"""
    b0 = dict(b); b, s, i = attach(b0, part, o, d, mk(b['P']), reach); nb = len(b['P']); rim = lambda z, g: sorted([l for l in ringloop(z) if len(l) > 8 and np.median(np.abs((z['P'][l] - o) @ d + g)) < 1e-5], key=lambda l: -len(l)); near = lambda r: np.linalg.norm(r - o, axis=1).max() < .16; lb = rim(s, 0)[0]; la = [l for l in rim(b, .004) if near(b['P'][l])][0]
    m = join([b, s]); m = zip_rings(m, la, lb + nb, o, d, white, np.ones((len(m['P']), 3)))
    on = np.r_[mk(b['P']), np.ones(len(s['P']), bool)] & (np.linalg.norm(m['P'] - o, axis=1) < .16); t = np.abs((m['P'] - o) @ d); w = np.where(on, np.clip(1 - t / .016, 0, 1), 0); L = lap(len(w), m['F'])
    for _ in range(8): m['P'] = m['P'] + (.5 * w)[:, None] * (L @ m['P'])
    fb = np.isin(np.arange(len(m['P'])), np.unique(m['F'][on[m['F']].all(1)])); m = fair(m, (fb[m['F']] & (np.abs((m['P'] - o) @ d) < .06)[m['F']]).all(1), lambda P: np.abs((P - o) @ d) < .009)
    w = np.where(on, np.clip(1 - t / .07, 0, 1), 0)
    for _ in range(45): m['W'] = m['W'] + (.6 * w)[:, None] * (L @ m['W'])
    log(name, 'moved %.1f mm' % (i['moved'] * 1000), 'girth: own %.1f, the shape before %.1f cm' % tuple(100 * x for x in i['girth'])); return m
def hanging(h, o, d, log=print):
    """hair that hangs past the neck's line (loose curls, and curls that are one skin with the head): apart from the join, which is the neck's own skin: (the head, the hair)"""
    F = h['F']; l = skin.pieces(len(h['P']), F)[F[:, 0]]; go = l != np.argmax(np.bincount(l)); k = np.where(~go & ((h['P'][F] - o) @ d < 0).any(1))[0]; c = skin.pieces(len(h['P']), F[k])[F[k][:, 0]]; r = h['P'][F[k]].mean(1) - o
    front = np.argmin(np.linalg.norm(r - [0, 0, .05], axis=1)); go[k[c != c[front]]] = True
    u = unit(np.cross(d, [.2, .1, 1.])); v = np.cross(d, u); q = h['P'] - o; t = q @ d; r = np.hypot(q @ u, q @ v); a = np.c_[q @ u, q @ v] / r[:, None]; n = np.unique(F[k[c == c[front]]]); n = n[np.abs(t[n]) < .012]; out = r > r[n][cKDTree(a[n]).query(a)[1]] + .007; f = (out & (t < .024))[F].all(1)      # (and on up past where the join smooths, so the two cut edges stay as they are)
    for _ in range(40): at = np.zeros(len(q), bool); at[F[go]] = True; more = f & ~go & at[F].any(1); go |= more
    log('hair past the neck: %d loose, %d of the head itself' % ((l != np.argmax(np.bincount(l))).sum(), (go & (l == np.argmax(np.bincount(l)))).sum())); return take(h, ~go), take(h, go)
def rejoined(m, hair, log=print):
    """that hair back on the head it was cut from: its cut edge and the head's made one again"""
    edge = lambda z, k: (lambda e: np.unique(e[0][e[1] == 1]))(skin.edge_count(z['F'][k])); a = edge(m, m['tag'] == 'head'); b = edge(hair, np.ones(len(hair['F']), bool)); d, i = cKDTree(m['P'][a]).query(hair['P'][b]); ok = d < .004; n = len(m['P']); to = np.arange(n + len(hair['P'])); j = join([m, hair]); to[n + b[ok]] = a[i[ok]]; j['P'][a[i[ok]]] = hair['P'][b[ok]]; j['F'] = to[j['F']]
    F = j['F']; log('hair back on: %d of its %d edge points, moved by up to %.1f mm' % (ok.sum(), len(b), 1000 * d[ok].max())); return take(j, (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0]))
def build(C, src, log=print):
    hd, rest, M, pic = src; F = tris(M[1]); Pb, wa = fit(M, C); b = mesh(Pb, F, W=weights(M[3], len(Pb)), tag='body'); b = take(b, np.ones(len(F), bool)); white = pic.white; parts, joins, maps = {}, [], {}
    nk = C['neck'] - [C['cx'], 0, 0]; nd = V3(0, np.cos(np.radians(C['tilt'])), np.sin(np.radians(C['tilt']))); parts['head'] = dict(hd, P=hd['P'] - [C['cx'], 0, 0], W=np.where(np.arange(len(BN)) == AT['head'], 1., 0.) * np.ones((len(hd['P']), 1))); h = parts['head']; t = smooth(((h['P'] - nk) @ nd) / .05)[:, None]; h['W'] = h['W'] * t + (1 - t) * np.eye(len(BN))[AT['neck']]
    joins.append(('head', nk, nd, lambda P: (P[:, 1] > C['shoulder'][1] + .05) & (np.abs(P[:, 0]) < .125), .075))
    for sd, q in (('l', 1), ('r', -1)):
        m = V3(q, 1, 1); f, el, a = forearm(C, q); maps[sd] = f; s = take(rest, (rest['P'][rest['F']][:, :, 0] * q > C['cut_arm'] - .03).all(1)); s['tag'][:] = 'arm'; s = denser(s, s['P'][:, 0] * q < C['wrist'][0], .011, 'arm'); x = s['P'][:, 0] * q; s = relax(s, 14, 1 - smooth((x - C['wrist'][0] + .07) / .05)); x = s['P'][:, 0] * q
        s = level(s, pic, np.ones(len(x)) * .9, tone=C['tone']); s = hand(s, C, q, sd); x = s['P'][:, 0] * q; s['P'] = f(s['P']); hw = s['W'][:, [i for i, k in enumerate(BN) if k.startswith(('hand',) + DIGITS)]].sum(1); far = smooth((x - C['elbow'][0] - .06) / .10); keep = s['W'].copy(); keep[:, [AT[k + sd] for k in ('forearm_', 'upperarm_', 'forearm_twist_')]] = 0; keep[:, AT['forearm_' + sd]] = (1 - hw) * (1 - far); keep[:, AT['forearm_twist_' + sd]] = (1 - hw) * far; s['W'] = keep / np.maximum(keep.sum(1, keepdims=True), 1e-9); parts['arm_' + sd] = s
        o = (el + a * (C['cut_arm'] - C['elbow'][0])) * m; joins.append(('arm_' + sd, o, a * m, (lambda q: lambda P: (P[:, 0] * q > C['shoulder'][0] + .04) & (((P * [q, 1, 1] - C['shoulder']) @ a) > .06))(q), .13))
        s = take(rest, ((rest['P'][rest['F']][:, :, 0] * q > .012) & (rest['P'][rest['F']][:, :, 1] < C['cut_leg'] + .03)).all(1)); s = biggest(s); s = s if 'sock_line' not in C else split(s, s['P'][:, 1] - sock_edge(C, s['P'], q), .12)[0]; s['tag'][:] = 'leg'; s = denser(s, s['P'][:, 1] > .26, .012, 'leg'); s = relax(s, 30, smooth((s['P'][:, 1] - .28) / .05)); s = level(s, pic, .9 * smooth((s['P'][:, 1] - C['sock_top'] + .01) / .02), tone=C['tone']); s['P'] = s['P'] + C['leg_shift'][q] + (0. if 'leg_lean' not in C else np.interp(s['P'][:, 1], [C['ankle'][1] + .03, C['knee'][1]], [C['leg_lean'][q] * q, 0])[:, None] * [1, 0, 0]); W = np.zeros_like(s['W']); y = s['P'][:, 1]; k = smooth((y - C['knee'][1] + .05) / .10); f_ = 1 - smooth((y - C['ankle'][1] + .03) / .06); toe = smooth((s['P'][:, 2] - .07) / .05) * f_; W[:, AT['thigh_' + sd]] = k; W[:, AT['shin_' + sd]] = (1 - k) * (1 - f_); W[:, AT['foot_' + sd]] = (1 - k) * f_ * (1 - toe); W[:, AT['toe_' + sd]] = (1 - k) * f_ * toe; s['W'] = W; parts['leg_' + sd] = s
        joins.append(('leg_' + sd, V3(q * C['knee'][0], C['cut_leg'], C['knee'][2]), -Y, (lambda q: lambda P: (P[:, 0] * q > 0) & (P[:, 1] < C['cut_leg'] + .2) & (P[:, 0] * q < .24))(q), .11))
    for name, o, d, mk, reach in joins:
        b = joined(b, parts[name], name, o, d, mk, reach, white, log)
    new = np.isin(b['tag'], NEW); b['uv'][new] = white; return b, dict(maps=maps, joins={n: (o, d) for n, o, d, *_ in joins}, elbow=el, arm=a)
def biggest(m): l = skin.pieces(len(m['P']), m['F'])[m['F'][:, 0]]; return take(m, l == np.argmax(np.bincount(l)))
def hand(m, C, q, sd):
    """their own hand as it hangs: its lumps off (more points, then smoothed a little without shrinking), the fingers easy and the thumb in beside them. One soft bend for all four fingers, so nothing tears"""
    h = C['hand']; e = V3(q, 1, 1); x = m['P'][:, 0] * q; m = denser(m, x > C['wrist'][0] - .03, .0055, 'arm'); x = m['P'][:, 0] * q; m = relax(m, h.get('relax', 12), smooth((x - C['wrist'][0] - .01) / .04)); P = m['P'] * e
    n = unit(h['palm']); u = unit(h['along'] - (h['along'] @ n) * n); v = np.cross(n, u); v = v if v[1] > 0 else -v; o = h['knuckle']
    r = P - h['thumb']; w = smooth((r @ v - h['web'][0]) / h['web'][1]) * (1 - smooth((P[:, 0] - h['web'][2]) / .012)) * smooth((r @ u + .035) / .04); g = -np.radians(h['thumb_in']) * w; c = np.cross(n, r) * np.sign(np.cross(n, u) @ v); al = r @ n; flat = r - al[:, None] * n; r = al[:, None] * n + flat * np.cos(g)[:, None] + np.sin(g)[:, None] * c; g = np.radians(h['thumb_over']) * w; rv, rn = r @ v, r @ n; P = h['thumb'] + (r @ u)[:, None] * u + (rv * np.cos(g) - rn * np.sin(g))[:, None] * v + (rn * np.cos(g) + rv * np.sin(g))[:, None] * n
    r = P - o; t, s, z = r @ u, r @ v, r @ n; k = np.clip((h['wide'] - s) / (2 * h['wide']), 0, 1); th = np.zeros(len(P)); st = np.linspace(-.02, .14, 161); pos = np.zeros((len(P), 2)); ang = lambda tt, i: sum(np.radians(a0 + (a1 - a0) * k[i]) * smooth((tt - j + .012) / .024) for j, a0, a1 in h['curl'])
    on = np.where(t > -.019)[0]; tt = np.minimum(t[on][:, None], st[None]); A_ = ang(tt, np.repeat(on[:, None], 161, 1)) if False else np.stack([ang(tt[:, j], on) for j in range(161)], 1); dt = np.diff(tt, axis=1); mid = (A_[:, 1:] + A_[:, :-1]) / 2; cu = -.02 + (np.cos(mid) * dt).sum(1) + np.maximum(t[on] - st[-1], 0); cz = (np.sin(mid) * dt).sum(1); a = A_[:, -1]; z0 = z[on] - h['mid']
    out = P.copy(); fing = 1 - smooth((s[on] - h['wide'] - .012) / .01) * (t[on] < .02); new = o + (cu - z0 * np.sin(a))[:, None] * u + s[on][:, None] * v + (h['mid'] + cz + z0 * np.cos(a))[:, None] * n; out[on] += fing[:, None] * (new - P[on]); m['P'] = out * e; return m

# ---- standing
def joints(C, I):
    J, PA = {}, {}; hy, sy = C['hip'][1], C['shoulder'][1]; k = sy - hy; sz = C['shoulder'][2]
    for n, p, par in (('hips', V3(0, hy, 0), None), ('spine_01', V3(0, hy + .24 * k, 0), 'hips'), ('spine_02', V3(0, hy + .48 * k, 0), 'spine_01'), ('chest', V3(0, hy + .72 * k, -.01), 'spine_02'), ('neck', V3(0, C['neck'][1] - .06, -.02), 'chest'), ('head', V3(0, C['neck'][1] + .04, .01), 'neck')): J[n] = p; PA[n] = par
    for sd, q in (('l', 1), ('r', -1)):
        m = V3(q, 1, 1); f = I['maps'][sd]; el = I['elbow']; wr = f(C['wrist'] * m)[0] * m; an = C['ankle']
        for n, p, par in (('clavicle', V3(.022, sy + .035, sz + .02), 'chest'), ('upperarm_twist', C['shoulder'], 'clavicle'), ('upperarm', C['shoulder'], 'clavicle'), ('forearm', el, 'upperarm'), ('forearm_twist', el, 'forearm'), ('hand', wr, 'forearm'), ('thigh_twist', C['hip'], 'hips'), ('thigh', C['hip'], 'hips'), ('shin', C['knee'], 'thigh'), ('foot', an, 'shin'), ('toe', V3(an[0] + .02, .03, an[2] + .14), 'foot')): J[f'{n}_{sd}'] = p * m; PA[f'{n}_{sd}'] = par if par in ('chest', 'hips') else f'{par}_{sd}'
        for dn in DIGITS:
            pr = f'hand_{sd}'
            for i in range(3): n = f'{dn}_0{i + 1}_{sd}'; J[n] = f((C['hand']['knuckle'] + unit(C['hand']['along']) * .03 * i) * m)[0]; PA[n] = pr; pr = n
    return J, PA
def stand(C, J, PA, I, up=0., back=0.):
    """each bone's turn about its own joint: arms by the sides, elbows a little bent, fingers easy"""
    Q = {}; out, bend = C.get('out', 8.), C.get('bend', 18.)
    for sd, q in (('l', 1), ('r', -1)):
        mir_ = lambda R: np.diag([q, 1., 1.]) @ R @ np.diag([q, 1., 1.]); Z = lambda d: rot([0, 0, 1], d); Q['clavicle_' + sd] = mir_(Z(-1 + 12 * up)); Q['upperarm_' + sd] = Q['upperarm_twist_' + sd] = mir_(rot([0, 1, 0], back) @ rot([1, 0, 0], 3 * (1 - up)) @ Z(-(OUT - out - 1 + 12 * up))); Q['forearm_' + sd] = mir_(rot(V3(1, 0, 0) @ Z(-(OUT - out)), -bend))
    M = {}; done = lambda n: M[n] if n in M else M.setdefault(n, (done(PA[n]) if PA[n] else np.eye(4)) @ about(J[n], Q.get(n, np.eye(3)))); return {n: done(n) for n in J}
def ease(m, P, n=6):
    """what turning the arm down bunches up over the joint and in the armpit, eased out along the skin"""
    w = np.zeros(len(P))
    for sd in 'lr': arm = m['W'][:, [i for i in ARMCOLS if BN[i].endswith('_' + sd)]].sum(1); w = np.maximum(w, 4 * arm * (1 - arm))
    w = smooth(w * 1.6) * np.isin(np.arange(len(P)), np.unique(m['F'][m['tag'] == 'body'])); L = lap(len(P), m['F']); Q = P.copy()
    for _ in range(n): Q += (.6 * w)[:, None] * (L @ Q)
    return Q
def plain_middle(m, P, C, k=.0015):
    """smooth and closed from the waist to the thighs, as a shop dummy is: drawn taut over every hollow (it may only move outwards), then evened"""
    F = m['F']; low = P[:, 1].min(); y = P[:, 1] - low; hy = C['hip'][1]; on = np.isin(np.arange(len(P)), np.unique(F[m['tag'] == 'body'])) & (m['W'][:, ARMCOLS].sum(1) < .3); up = smooth((hy + .10 - y) / .06) * smooth((y - C['knee'][1] - .20) / .08); mid = 1 - smooth((np.abs(P[:, 0]) - .055) / .06); w = on * up * (.10 + .90 * mid); f2 = F[on[F].all(1)]; L = lap(len(P), f2); N0 = facing(m, P); p = P.copy()
    f = smooth((.085 - np.abs(P[:, 0])) / .02) * smooth((y - hy + .115) / .02) * smooth((hy + .06 - y) / .03) * (N0[:, 2] > .15) * on > .5      # (the front, from the fork up: drawn again from what's round it)
    near = on & (np.abs(P[:, 0]) < .16) & (y > hy - .20) & (y < hy + .16); f3 = F[near[F].all(1)]; idx, inv = np.unique(f3, return_inverse=True); fx = np.where(~f[idx])[0]; p[idx] = spread(len(idx), inv.reshape(-1, 3), P[idx], fx, P[idx][fx], 2); P = p.copy(); N0 = facing(m, P)
    for _ in range(220): p = p + (.5 * w * ~f)[:, None] * (L @ p); o = ((p - P) * N0).sum(1); p = p - np.minimum(o, 0)[:, None] * N0
    for _ in range(12): p = p + (.5 * w * mid)[:, None] * (L @ p)
    return p
def plain_chest(m, P, C, size=.036, after=0):
    """a plain chest: on each side the small round where the shape's points crowd together is drawn again from what's round it"""
    P = P.copy(); y = P[:, 1] - P[:, 1].min() - C['shoulder'][1]; F = m['F']; E = skin.edge_count(F)[0]; l = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); n = np.bincount(E.ravel(), minlength=len(P)); fine = np.bincount(E.ravel(), np.repeat(l, 2), len(P)) / np.maximum(n, 1)
    for q in (1, -1):
        on = np.where((P[:, 0] * q > .05) & (P[:, 0] * q < .16) & (y > -.26) & (y < -.06) & (P[:, 2] > .04))[0]; c = np.median(P[on[np.argsort(fine[on])[:24]]], 0); dd = np.linalg.norm(P - c, axis=1); near = dd < .10; f2 = F[near[F].all(1)]; idx, inv = np.unique(f2, return_inverse=True); fx = np.where(dd[idx] > size)[0]; P[idx] = spread(len(idx), inv.reshape(-1, 3), None, fx, P[idx][fx], 2); L = lap(len(P), F); w = np.exp(-(np.linalg.norm(P - c, axis=1) / (size * 1.1)) ** 4)[:, None]
        for _ in range(after): P = P + .5 * w * (L @ P)
    return P
def crisp(m, P, C, k=.9, n=40):
    """the shape's own detail (collarbones, chest, back, arms) made to read: what stands out from the broad form stands out a little more. Not near the joins, not from the waist down"""
    F = m['F']; isb = m['tag'] == 'body'; on = np.zeros(len(P)); on[np.unique(F[isb])] = 1; on[np.unique(F[~isb])] = 0; y = P[:, 1] - P[:, 1].min(); L = lap(len(P), F[isb])
    for _ in range(6): on = np.minimum(on, on + .6 * (L @ on))
    s = P.copy()
    for _ in range(n): s = s + .6 * on[:, None] * (L @ s)
    N = facing(m, s); d = ((P - s) * N).sum(1); arm = m['W'][:, ARMCOLS].sum(1); pit = np.clip(4 * arm * (1 - arm), 0, 1); w = on * smooth((y - C['hip'][1] - .06) / .08) * (1 - pit); return P + (k * w * np.clip(d, -.004, .004))[:, None] * N
def fair(m, faces, where):
    """a band of skin drawn again, smooth, from what's either side of it"""
    P = m['P'].copy(); on = where(P); idx, inv = np.unique(m['F'][faces], return_inverse=True); f = inv.reshape(-1, 3); o = on[idx]; fx = np.where(~o)[0]; P[idx] = spread(len(idx), f, P[idx], fx, P[idx][fx], 2); return dict(m, P=P)
def evened(m, Q, I, wide=.017):
    """each join once more as they stand: a narrow band either side of the line drawn again from beyond it, so no step is left in the outline"""
    for n, (o, d) in I['joins'].items():
        t = (m['P'] - o) @ unit(d); near = np.linalg.norm(m['P'] - o, axis=1) < .15
        if I.get('curls') and n == 'head':      # (his hair past the line stays as it is)
            f = m['F'][m['tag'] == 'head']; hair = np.zeros(len(t), bool); l = skin.pieces(len(t), f)[f[:, 0]]; hair[f[l != np.argmax(np.bincount(l))]] = True; hair[f[(t[f] < -.002).any(1)]] = True
            for _ in range(3): hair[f[hair[f].any(1)]] = True
            near &= ~hair
        fb = (near & (np.abs(t) < .07))[m['F']].all(1) & ~np.isin(m['tag'], ['fill'])
        if I.get('curls') and n == 'head': l = skin.pieces(len(t), m['F'][fb])[m['F'][fb][:, 0]]; fb[np.where(fb)[0][l != np.argmax(np.bincount(l))]] = False      # (the neck's own band, no scraps of hair)
        hold = np.abs(t) < (wide if n != 'head' else .010); Q = fair(dict(m, P=Q), fb, lambda P: hold)['P']; Q = relax(dict(m, P=Q), 12, near * (1 - smooth((np.abs(t) - wide * .8) / .02)) * (.5 if n == 'head' else 1.))['P']
    return Q
def lay(m, P, C, u):
    """how much of the light round it each point of the new skin sees (0 to 1), and how far it stands out from what's round it (mm)"""
    import bpy; from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    N = facing(m, P); T_ = BVHTree.FromPolygons(P.tolist(), m['F'].tolist()); rng = np.random.default_rng(3); g = rng.normal(size=(40, 3)); g /= np.linalg.norm(g, axis=1)[:, None]; ao = np.ones(len(P)); far = .22
    for i in u:
        d = g + N[i] * 1.02; d /= np.linalg.norm(d, axis=1)[:, None]; o = Vector((P[i] + N[i] * .0025).tolist()); t = 0.
        for v in d: h = T_.ray_cast(o, Vector(v.tolist()), far); t += 1. if h[0] is None else (h[3] / far) ** .7
        ao[i] = t / len(d)
    L = lap(len(P), m['F'])
    for _ in range(3): ao += .5 * (L @ ao)
    s = P.copy()
    for _ in range(7): s = s + .6 * (L @ s)
    cv = ((P - s) * N).sum(1) * 1000
    for _ in range(2): cv = cv + .5 * (L @ cv)
    return ao, np.clip(cv, -1.4, 1.)
def painted(m, P, C, pic):
    """the new skin: their own colour at each join, running from one to the next, darker and redder where it folds, warmer at the chest, shoulders, elbows and knees, over the fine detail of a tile; the trunks plain dark cloth"""
    new = np.isin(m['tag'], NEW); oldf = np.isin(m['tag'], ['head', 'arm', 'leg']); c = colours(dict(m, F=m['F'][oldf], uv=m['uv'][oldf], col=m['col'][oldf]), pic); nw = np.unique(m['F'][new | np.isin(m['tag'], ['trunks', 'hem'])]); ring = np.intersect1d(np.unique(m['F'][oldf]), nw); L = lap(len(P), m['F'][oldf]); cc = c.copy()
    for _ in range(10): cc = cc + .5 * (L @ cc)      # (the tone round the join, not each hair's)
    al = new | np.isin(m['tag'], ['trunks', 'hem']); E = skin.edge_count(m['F'][al])[0]; from scipy.sparse.csgraph import dijkstra
    g = coo_matrix((np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1), (E[:, 0], E[:, 1])), shape=(len(P),) * 2); dist = dijkstra(g, directed=False, indices=ring, min_only=True); dist = np.where(np.isfinite(dist), dist, 1.); idx, inv = np.unique(m['F'][al], return_inverse=True); X = spread(len(idx), inv.reshape(-1, 3), None, np.searchsorted(idx, ring), cc[ring], 1); base = np.tile(C['tone'], (len(P), 1)).astype(float); t = smooth(dist[idx] / .16)[:, None] * .55; base[idx] = X * (1 - t) + C['tone'] * t
    E = skin.edge_count(m['F'][oldf])[0]; g = coo_matrix((np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1), (E[:, 0], E[:, 1])), shape=(len(P),) * 2); back = dijkstra(g, directed=False, indices=ring, min_only=True); is_ = lambda k: np.isin(np.arange(len(P)), np.unique(m['F'][m['tag'] == k])); on = np.isin(np.arange(len(P)), np.unique(m['F'][al])); share = np.where(on, 1., 1 - smooth(back / np.where(is_('head'), .045, .17)))      # (the same light and shade on their own skin by the join, fading out along it, so nothing changes at the line)
    ao, cv = lay(m, P, C, np.where(share > 0)[0]); low = P[:, 1].min(); hy, sy = C['hip'][1], C['shoulder'][1]; y = P[:, 1] - low; y = np.where(y > sy, 1.35 + y - sy, .80 + (y - hy) * .55 / (sy - hy)); q = np.c_[np.abs(P[:, 0]), y, P[:, 2]]; warm = np.zeros(len(P)); el = (C['elbow_stands'] if 'elbow_stands' in C else V3(.225, 1.14, -.05)); sx = C['shoulder'][0]
    for p, r, k in (((0, 1.385, .06), .065, .7), ((.075, 1.29, .11), .07, .35), ((sx + .03, 1.38, -.01), .055, .75), ((el[0], el[1], el[2]), .04, .9), ((.05, 1.43, -.07), .06, .45), ((.085, 1.20, .12), .035, .3), ((0, .955, .13), .02, .5), ((.11, .52, .05), .06, .5)): warm += k * np.exp(-.5 * (((q - p) ** 2).sum(1) / r ** 2))
    rng = np.random.default_rng(3); n = np.zeros(len(P)); kk = rng.normal(size=(14, 3)); kk = kk / np.linalg.norm(kk, axis=1)[:, None] * rng.uniform(40, 130, (14, 1)); ph = rng.uniform(0, 6.28, 14)
    for i in range(14): n += np.sin(P @ kk[i] + ph[i])
    a = 1 - .60 * (1 - ao); f = np.stack([a ** .75, a ** 1.10, a ** 1.18], 1) * (1 + .055 * cv)[:, None] * (1 + warm[:, None] * [.05, -.085, -.095]) * (1 + .006 * n[:, None] * [.6, 1.2, 1.3]) * 1.02; f = 1 + share[:, None] * (f - 1); col = base * f / MEAN; m['col'][oldf] *= f[m['F'][oldf]]; legs = new & (P[m['F']][:, :, 1].mean(1) - low < hy - .02) & (m['W'][m['F']][:, :, ARMCOLS].sum((1, 2)) < 1.5)
    m['col'][new] = col[m['F'][new]]; tiled(m, P, new & ~legs, pic, 0); tiled(m, P, legs, pic, 1); cl = np.isin(m['tag'], ['trunks', 'hem']); m['col'][cl] = (C['cloth'] / MEAN * ((1 - .75 * (1 - ao)) * (1 + .07 * cv))[:, None])[m['F'][cl]]; tiled(m, P, cl, pic, 2); return m
def trunks(m, P, C, thick=.0022, f=None):
    """one plain short pair of trunks, from just under the waist to the top of the thigh, a cloth's thickness proud of the skin, with a turned hem"""
    own = f; y = P[:, 1] - P[:, 1].min(); hy = C['hip'][1]; arm = m['W'][:, ARMCOLS].sum(1); top_, leg_ = C.get('trunks', (0., 0.)); f = hy + top_ - .012 * smooth(P[:, 2] / .10) - y; f = np.minimum(f, y - (hy - leg_ + .008 * smooth((np.abs(P[:, 0]) - .06) / .12))); isb = np.isin(np.arange(len(P)), np.unique(m['F'][m['tag'] == 'body'])); f = np.where(isb & (arm < .3), f, -1.) if own is None else np.where(isb, own, -1.); m = dict(m, P=P.copy()); m, f = split(m, f, .15); F = m['F']; on = (f[F].sum(1) > 0) & (m['tag'] == 'body'); m['tag'][on] = 'trunks'; P = m['P']; N = facing(m, P); vs = np.unique(F[on]); edge = np.intersect1d(vs, np.unique(F[~on])); inn = np.setdiff1d(vs, edge); P2 = P.copy(); P2[inn] += N[inn] * thick; n = len(P); mp = np.arange(n); mp[edge] = n + np.arange(len(edge)); F = F.copy(); F[on] = mp[F[on]]; top = P[edge] + N[edge] * thick
    D = np.r_[m['F'][on][:, [0, 1]], m['F'][on][:, [1, 2]], m['F'][on][:, [2, 0]]]; e = D[np.isin(D, edge).all(1)]; u, inv, c = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); e = e[c[inv.ravel()] == 1]; band = np.array([[a, b, mp[b]] for a, b in e] + [[a, mp[b], mp[a]] for a, b in e]); k = len(band); z = lambda s, x: np.r_[s, np.tile(x, (k, 3, 1))]
    return dict(P=np.r_[P2, top], F=np.r_[F, band], uv=z(m['uv'], [0, 0]), col=z(m['col'], [1, 1, 1]), W=np.r_[m['W'], m['W'][edge]], tag=np.r_[m['tag'], np.array(['hem'] * k, object)])
def closed(m, pic): return fill(m, pic.white, colours(m, pic))[0]
def whole(C, src, log=print):
    b, I = build(C, src, log); b = closed(b, src[3]); b = denser(b, b['P'][:, 1] > .2, C.get('grain', .0105)); J, PA = joints(C, I); T = stand(C, J, PA, I); Q = ease(b, posed(b, BN, T)); Q = evened(b, Q, I); Q = plain_chest(b, crisp(b, plain_chest(b, plain_middle(b, Q, C), C), C, C.get('crisp', 1.2)), C, .036, 30); b = trunks(b, Q, C); Q = b['P']; b = painted(b, Q, C, src[3]); b['P'] = unpose(b, BN, T, Q); low = float(Q[:, 1].min()); Q = Q - [0, low, 0]; return dict(m0=low, m=b, Q=Q, J=J, PA=PA, T=T, I=I, C=C)
def sources(C, root, X, folder):
    hd, r2, m = original(f"{root}/assets/squad/{C['who']}_rig.glb"); _, rest, _ = original(f"{root}/assets/squad/{C['who']}.glb"); rest['W'] = r2['W'][cKDTree(r2['P']).query(rest['P'])[1]]; g = skin.load_glb(f"{root}/assets/squad/{C['who']}_rig.glb"); pic = lettered(Pic(X + '/orig_1.jpg', X + '/orig_0.jpg', g['uv'], g['F'], 8), tiles(**C.get('tiles', {}))); hd['uv'] = hd['uv'] * pic.grow; rest['uv'] = rest['uv'] * pic.grow; return hd, rest, parent(C, folder), pic
def measured(w):
    """as they stand, cm: (width, depth) of the trunk at each height, the neck, and across both shoulders"""
    m, Q = w['m'], w['Q']; arm = m['W'][:, ARMCOLS].sum(1) > .5; F = m['F'][(~arm)[m['F']].all(1)]; o = {}
    for y in np.arange(.80, 1.36, .04): q = section(Q, F, V3(0, y, 0), Y); o['%.2f' % y] = [round(100 * float(x), 1) for x in np.ptp(q, 0)[[0, 2]]] + [round(100 * float(x), 1) for x in (q[:, 2].min(), q[:, 2].max())]
    y = w['C']['neck'][1] + .02; q = section(Q, m['F'], V3(0, y, 0), Y); q = q[np.abs(q[:, 0]) < .12]; o['neck'] = round(100 * float(np.ptp(q[:, 0])), 1); s = Q[(Q[:, 1] > w['C']['shoulder'][1] - .16) & (Q[:, 1] < w['C']['shoulder'][1] + .06)]; o['shoulders'] = round(100 * float(np.ptp(s[:, 0])), 1); return o
