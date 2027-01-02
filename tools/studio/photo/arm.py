# HIS ARMS AND HANDS from the base body (MakeHuman, CC0): from half way down the upper arm to the fingertips, laid along his own standing bones. Points in the standing model's own place, weights by bone.
import sys, os, pickle; S = (__import__('os').environ['WORK'] + '/'); sys.path.insert(0, S + 'cam/tools/rig/body'); sys.path.insert(0, S + 'cam/tools/rig')
import numpy as np
def source():
    if os.path.exists('mh.pkl'): return pickle.load(open('mh.pkl', 'rb'))
    from body import mh, tris, finer
    V, Q, J, W, b = mh(S + 'studio/mh'); keep = sum((a for n, a in W.items() if n.endswith('.L') and n.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))), np.zeros(len(V))) > .3
    Q = [q for q in Q if all(keep[i] for i in q)]; names = [n for n in W if n.endswith('.L') and n.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))]; V, Q, W = finer(V, Q, {n: W[n] for n in names}); F = tris(Q); u, i = np.unique(F, return_inverse=True); r = dict(V=V[u], F=i.reshape(-1, 3), W={n: a[u] for n, a in W.items()}, J={n: v for n, v in J.items() if n in names}); pickle.dump(r, open('mh.pkl', 'wb')); return r
u_ = lambda v: v / np.linalg.norm(v)
DIG = {'1': 'thumb', '2': 'index', '3': 'middle', '4': 'ring', '5': 'little'}
def own(n):
    n = n[:-2]
    if n.startswith('finger'): return f"{DIG[n[6]]}_0{n[8]}"
    return {'upperarm01': 'upperarm_twist', 'upperarm02': 'upperarm', 'lowerarm01': 'forearm', 'lowerarm02': 'forearm_twist'}.get(n, 'hand')
def place(a, axis, up, fo, hand=1., thick=1., fthick=1.):
    """a: name -> where his left arm's joints stand; axis: his elbow's hinge; up, fo: his arm's lengths; hand: its size against the base body's. -> points, faces, {bone: weights}, joints"""
    s = source(); V, J = s['V'], s['J']; A, B, C = J['upperarm01.L'][0], J['lowerarm01.L'][0], J['wrist.L'][0]; h = np.cross(B - A, C - B); bend = np.degrees(np.arcsin(np.linalg.norm(h) / np.linalg.norm(B - A) / np.linalg.norm(C - B))); h = u_(h)
    SH, EL = a['upperarm_l'], a['forearm_l']; d1 = u_(EL - SH); EL = SH + d1 * up; d2 = u_(a['hand_l'] - a['forearm_l']); WR = EL + d2 * fo; fr = lambda d, k: np.c_[u_(k - d * (d @ k)), d, np.cross(u_(k - d * (d @ k)), d)]; R1, R2 = fr(d1, axis) @ fr(u_(B - A), h).T, fr(d2, axis) @ fr(u_(C - B), h).T
    e1, e2 = u_(B - A), u_(C - B); t1 = (V - A) @ e1; t2 = (V - B) @ e2; k1, k2 = up / np.linalg.norm(B - A), fo / np.linalg.norm(C - B)
    P1 = SH + (t1 * k1)[:, None] * d1 + ((V - A - t1[:, None] * e1) @ R1.T) * thick; L = np.linalg.norm(C - B); ta = np.where(t2 < L, t2 * k2, fo + (t2 - L) * hand); g = np.clip((t2 - L + .06) / .06, 0, 1); g = g * g * (3 - 2 * g); th = fthick * (1 - g) + hand * g; P2 = EL + ta[:, None] * d2 + ((V - B - t2[:, None] * e2) @ R2.T) * th[:, None]
    wf = sum(w for n, w in s['W'].items() if not n.startswith('upperarm')); wf = wf / np.maximum(sum(s['W'].values()), 1e-9); Wn = {}
    for n, w in s['W'].items(): k = own(n); Wn[k] = Wn.get(k, 0) + w
    tot = sum(Wn.values()); Wn = {k: w / np.maximum(tot, 1e-9) for k, w in Wn.items()}; to = lambda p: WR + R2 @ (p - C) * hand; jt = {'forearm': EL, 'forearm_twist': EL, 'hand': WR}
    for n, (p, q) in J.items():
        if n.startswith('finger'): jt[own(n)] = to(p); 
        if n.startswith('finger') and n[8] == '3': jt[own(n)[:-3] + '_tip'] = to(q)
    P2, jt = shaped(P2, Wn, jt)
    keep = (t1 * k1 > up * .60); F = s['F'][keep[s['F']].all(1)]; return (P1, P2), F, Wn, jt, bend

# THE SHAPE OF HIS HAND: a shorter palm and longer, slimmer fingers than the base body's, the back of the hand arched from side to side (the first and little fingers' knuckles lower than the middle ones'), each finger turned a little with the arch
PALM, LONG, SLIM, ARCH, ROLL = float(os.environ.get('PALM', 1.0)), float(os.environ.get('LONG', 1.12)), (1.09, 1.0, .93), dict(index=.0035, middle=0., ring=.0022, little=.0075), dict(index=-7., middle=0., ring=8., little=17.)
THUMB_ = 1.05; WIDE = .89; FAT = dict(index=.98, middle=1.05, ring=1.10, little=1.0); ASIDE = {}      # (ASIDE: a finger's knuckle moved towards the thumb, m)
def turn(ax, deg): t = np.radians(deg); k = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k
def soft_from(t, a=.016): k = np.clip((t + a) / (2 * a), 0, 1); return np.where(t > a, t, 2 * a * (k ** 3 - k ** 4 / 2))      # (0 above the wrist, t in the hand, and no corner between: a shorter palm doesn't crease at the wrist)
def shaped(P, W, jt):
    w0 = jt['hand']; al = u_(jt['middle_01'] - w0); ac = jt['index_01'] - jt['little_01']; ac = u_(ac - al * (ac @ al)); bk = np.cross(ac, al); bk = bk if bk @ side_of_back(jt) > 0 else -bk
    s0 = {f: (jt[f + '_01'] - w0) @ ac for f in ARCH}; o = sorted((s0[f], ARCH[f]) for f in ARCH); xs, ys = [x for x, _ in o], [y for _, y in o]; xs = [xs[0] - .012] + xs + [xs[-1] + .012]; ys = [ys[0] * 1.7] + ys + [ys[-1] * 2.2]
    LH = (jt['middle_01'] - w0) @ al
    def palm(p): p = np.atleast_2d(p); q = p - w0; t = q @ al; k = np.clip(t / LH, 0, 1.15); k = k * k * (3 - 2 * np.minimum(k, 1.)); return w0 + q - ((q @ ac) * (1 - WIDE) * k)[:, None] * ac + (soft_from(t) * (PALM - 1))[:, None] * al - (np.interp(q @ ac, xs, ys) * k)[:, None] * bk
    out = np.zeros_like(P); nj = dict(jt); tot = np.zeros(len(P))
    for f in ('index', 'middle', 'ring', 'little', 'thumb'):
        J = [jt[f'{f}_0{i}'] for i in (1, 2, 3)] + [jt[f + '_tip']]; th = f == 'thumb'; lg = THUMB_ if th else LONG; N_ = [palm(J[0])[0] + ac * ASIDE.get(f, 0)]; ax = u_(J[2] - J[0]); R = turn(ax, 0 if th else ROLL[f] * (1 if np.cross(ax, bk) @ ac < 0 else -1))
        for a, b in zip(J, J[1:]): N_.append(N_[-1] + R @ (b - a) * lg)
        for i in range(3):
            w = W.get(f'{f}_0{i + 1}')
            if w is None: continue
            d = u_(J[i + 1] - J[i]); q = P - J[i]; t = q @ d; L = np.linalg.norm(J[i + 1] - J[i]); far = np.clip(t / L, 0, 1); s0_, s1_ = SLIM[i], SLIM[i + 1] if i < 2 else SLIM[2] * .94; sl = 1. if th else FAT[f] * (s0_ + (s1_ - s0_) * far); X = N_[i] + ((t * lg)[:, None] * d + (q - t[:, None] * d) * np.reshape(sl, (-1, 1))) @ R.T; out += w[:, None] * X; tot += w
        for i in range(3): nj[f'{f}_0{i + 1}'] = N_[i]
        nj[f + '_tip'] = N_[3]
    rest = 1 - tot; hw = W['hand'] / np.maximum(rest, 1e-9); X = P + (palm(P) - P) * np.clip(hw, 0, 1)[:, None]; return out + rest[:, None] * X, nj
def side_of_back(jt):      # (the fingers bend towards the palm: the back is the other way)
    a, b, c = jt['middle_01'], jt['middle_02'], jt['middle_tip']; d = u_(c - a); return (b - a) - d * ((b - a) @ d)
def moved(PP, W, G, ix):
    """the arm's points where the bones' moving matrices G put them: straight from the base body's own pose to the new one"""
    out = 0; h = lambda P: np.c_[P, np.ones(len(P))]; a, b = map(h, PP)
    for k, w in W.items(): out = out + w[:, None] * (((a if k.startswith('upperarm') else b) @ G[ix[k]].T)[:, :3])
    return out
