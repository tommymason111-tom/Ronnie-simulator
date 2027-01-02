# TOMMY'S WALKING BODY, whole, by one command: python3 tools/rig/body/tommy.py <work folder> <MakeHuman folder> <out .glb> [relaxed hands .json]  (SHAPE=<file.pkl> before it: only his shape, unpainted, written there, in half a minute)
# every size is the original model's (assets/tommy.glb; the owner, 31 December 2026: "his proportions should be like his original body"): arm lengths and thickness, hand length, calves, the height and squareness of his shoulders. Hips where they really are (hips.py);
# the shape of the hands, how they hang and his skin are the ones the owner approved the same day (hands.py).
# Writes <work folder>/tommy.pkl (the same shape as every body there), tommy.png, tommy_n.png, the .glb, and the relaxed hands as angles (what the stand, the walk and the films read). Two to three minutes.
import sys, os, json, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body as B, bake, glb, hands as H, skin
from body import V3, unit, smooth, rot, turn, about, posed, lap, section, girth
from arms import thicker, stood, rebound
from hips import raised, climb
UPHIPS = .075; CUT = .64      # (the hips' lift; where on the upper arm his new arm starts: under any sleeve, and both the same size round there)
ARM = ('upperarm', 'forearm', 'hand', *H.ALL); M_ = np.array([-1., 1, 1]); mirror = lambda R: np.diag(M_) @ R @ np.diag(M_)
frame = lambda x, a: (lambda x, z: np.stack([x, np.cross(z, x), z], 1))(unit(x), unit(a - unit(x) * (a @ unit(x))))
# a hand doing nothing, as the owner approved it: each joint from straight (knuckle, middle, end), the first finger's least and the little one's most; sideways, + towards the thumb; the nail's turn. The right a touch more, on purpose. Written as studio/hands/relaxed.json is, so the stand, the walk and the films take it as it is
CURL = dict(index=(16, 28, 17), middle=(20, 33, 20), ring=(24, 36, 22), little=(27, 36, 22)); SPREAD = dict(index=(6.5, 3), middle=(-3.5, -3), ring=(-12.5, -7), little=(-14.5, -12))      # (1.3 mm or more of air between every two: clearance.py)
RELAXED = {side: dict(forearm=dict(roll=roll), wrist=wrist, thumb=th, **{f: dict(spread=SPREAD[f][0], turn=SPREAD[f][1], knuckle=a + more, middle=b + more, end=c + more) for f, (a, b, c) in CURL.items()}) for side, roll, wrist, th, more in (('left', 14, dict(bend=4, side=7), dict(out=35, forward=22, turn=80, knuckle=16, end=16), 0), ('right', 18, dict(bend=6, side=5), dict(out=34, forward=23, turn=82, knuckle=18, end=13), 1))}
# how much higher the line over his shoulders goes (how far out: how much, in m), to sit under the original's shirt: 1.3 cm of cloth (measured on arms100, dressed), and the shirt's own lumps left out
LIFT = B.Pch([0, .055, .075, .10, .13, .16, .18, .20, .215, .235, .5], [0, 0, .009, .0155, .020, .018, .013, .009, .0065, 0, 0])
def lifted(m, Q, LIFT=LIFT, foot=1.235, rise=.155, front=None):
    """his shoulders as high and square as the original's: everything over the armpits goes up by its share, neck, head and joints where they were"""
    from scipy.spatial import cKDTree
    Q = Q.copy(); low = Q[:, 1].min(); y, x = Q[:, 1] - low, np.abs(Q[:, 0]); hd = np.unique(m['F'][m['tag'] == 'head']); off = smooth(cKDTree(Q[hd]).query(Q)[0] / .035); out = smooth((x - .15) / .05); w_ = smooth((y - (foot - .02 * out)) / (rise - .02 * out)) * off * (1 if front is None else 1 - smooth((Q[:, 2] - front) / .075)); Q[:, 1] += LIFT(np.clip(x, 0, .49)) * w_
    L = lap(len(Q), m['F']); k = (.5 * smooth(LIFT(np.clip(x, 0, .49)) / .006) * smooth((y - foot - .015) / .08) * off * (1 if front is None else 1 - smooth((Q[:, 2] - front) / .075)))[:, None]
    for _ in range(6): Q += k * (L @ Q); Q -= 1.04 * k * (L @ Q)
    return Q
def shoulders(w): return rebound(w, lifted(w['m'], w['Q']), stood(w))
SQUARER = dict(broader=.011, low=1.19, over=.13, fuller=(.004, .004, .006))      # (the owner, the same evening: "do same for Tommy": his shoulder joints 1.1 cm further out, their caps and his upper back 4 mm fuller, the outer end of the line over them 1.3 cm higher (half of that is only the line carried outward); nothing under the armpits, so his chest, waist, neck and arms are the ones approved)
def squarer(w):
    """a slim man's shoulders, squarer and a little broader (person.py broader() and fuller(): README, How broad)"""
    import person; k = SQUARER; return person.fuller(person.broader(w, k['broader'], k['low'], k['over']), *k['fuller'])
def armed(w, MHF):
    """w with his new arms on, standing, as one skin; and what the painter needs to know of them"""
    A = H.shaper(); s = H.source(MHF); A.source = lambda: s; at = stood(w); BN, m = w['BN'], w['m']; ix = {b: i for i, b in enumerate(BN)}; hx = unit(np.cross(at['forearm_l'] - at['upperarm_l'], at['hand_l'] - at['forearm_l'])); (P1, P2), _, W, jt, _ = A.place({k: at[k] for k in ('upperarm_l', 'forearm_l', 'hand_l')}, hx, H.UP, H.FORE, H.HAND)
    # (above the elbow and below it are laid on separately: run into each other by who holds each point)
    wu = sum(a for k, a in W.items() if k.startswith('upperarm')); X = P1 * wu[:, None] + P2 * (1 - wu)[:, None]; F = s['F']; X, jt, g_ = H.as_thick(X, F, W, jt, at['upperarm_l']); print('round, cm:', g_); X = H.flowing(X, F, W, jt); sf = H.Surface(jt); X = X + skin.normals(X, F) * sf.big(X, skin.normals(X, F))[:, None]; N = skin.normals(X, F); print('nails turned from the bone, degrees', sf.find_nails(X, N, F)); W, jt = H.knuckles(X, N, W, jt, F)
    hw = sum(a for k, a in W.items() if k.startswith(('hand', *H.ALL))); hq = hw[s['quads'][2]] > .5; T, own, _ = H.light(s['quads'], X, N, ~hq, ~hq, 4900, 1.); u, F2 = np.unique(T, return_inverse=True); F2 = F2.reshape(-1, 3); X, N = X[u], N[u]; W = H.chained({k: a[u] for k, a in W.items()}); EL, WR = jt['forearm'], jt['hand']; e = unit(WR - EL)
    k = smooth(((X - EL) @ e / H.FORE - .08) / .84); f = W['forearm'] + W['forearm_twist']; W['forearm'], W['forearm_twist'] = f * (1 - k), f * k      # (the forearm's turn shared out all the way down it)
    full = np.zeros((len(X), len(BN))); [full.__setitem__((slice(None), ix[b + '_l']), a) for b, a in W.items()]; full = H.limited(full); tag = np.where(hq[own], 'hand', 'body').astype(object); d = unit(EL - at['upperarm_l']); S_ = at['upperarm_l']; flip = np.array([ix[b[:-2] + '_r'] if b.endswith('_l') else ix[b[:-2] + '_l'] if b.endswith('_r') else i for i, b in enumerate(BN)])
    Q = w['Q'].copy(); b = dict(m, P=Q); b['aux'] = None; o = S_ + d * H.UP * CUT; want = {}; info = {}; b['own'] = np.zeros(len(Q))
    for sd, q in (('l', 1), ('r', -1)):
        mm = V3(q, 1, 1); a = B.mesh(X * mm, F2 if q > 0 else F2[:, ::-1], W=full if q > 0 else full[:, flip], tag=tag.copy()); arm_ = b['W'][:, [i for i, k_ in enumerate(BN) if k_.startswith(ARM) and k_.endswith('_' + sd)]].sum(1); t = (b['P'] - o * mm) @ (d * mm); mask = (b['P'][:, 0] * q > .1) & (arm_ > .5) & (t > -.10)
        b = B.keep_side(b, np.where(mask, t, -1.) - .030, -1); arm_ = b['W'][:, [i for i, k_ in enumerate(BN) if k_.startswith(ARM) and k_.endswith('_' + sd)]].sum(1); t = (b['P'] - o * mm) @ (d * mm); mask = (b['P'][:, 0] * q > .1) & (arm_ > .5) & (t > -.10)
        body_, new, i = B.attach(dict(b), a, o * mm, d * mm, mask, (0, 0), None, None, .07, .012); info['arm_' + sd] = i; n = len(body_['P']); la = max([l for l in B.ringloop(body_) if np.abs((body_['P'][l] - o * mm) @ (d * mm) + .004).max() < 1e-6], key=len); lb = max([l for l in B.ringloop(new) if np.abs((new['P'][l] - o * mm) @ (d * mm)).max() < 1e-6], key=len)
        j = B.join([{k_: body_[k_] for k_ in ('P', 'F', 'uv', 'col', 'W', 'tag')}, new]); j = B.zip_rings(j, la, lb + n, o * mm, d * mm, (0, 0), np.tile(B.TONE, (len(j['P']), 1))); t = np.abs((j['P'] - o * mm) @ (d * mm)); near = (j['P'][:, 0] * q > .1) & (np.linalg.norm(j['P'] - o * mm, axis=1) < .12); L = lap(len(t), j['F'])
        for wide, times, what in ((.016, 6, 'P'), (.045, 14, 'W')):
            k_ = np.where(near, np.clip(1 - t / wide, 0, 1), 0)[:, None] * .55
            for _ in range(times): j[what] = j[what] + k_ * (L @ j[what])
        j['tag'][j['tag'] == 'join'] = np.where(np.linalg.norm(j['P'][j['F'][j['tag'] == 'join']].mean(1) - o * mm, axis=1) < .12, 'body', 'join'); b = j
        for k_, p in jt.items():
            if not k_.endswith('_tip'): want[f'{k_}_{sd}'] = p * mm; '_0' in k_ and want.__setitem__(f"{k_.replace('_0', '_j')}_{sd}", p * mm)
    for k_, p in at.items(): want.setdefault(k_, p)
    b['W'] = H.limited(b['W']); Q = b['P']; J, T, PA = w['J'], dict(w['T']), w['PA']; fr = {}
    for sd, q in (('l', 1), ('r', -1)):      # (the hand is bound turned as it always was, against the forearm: so a walk's or an emote's turn of the wrist means what it did)
        mm = V3(q, 1, 1); old = frame(*((J[k_ + '_l'] - J[r_ + '_l']) for k_, r_ in (('middle_01', 'hand'), ('index_01', 'little_01')))); new = frame(jt['middle_01'] - WR, jt['index_01'] - jt['little_01']); Rh = new @ old.T; Rf = w['T']['forearm_l'][:3, :3]; a = unit(J['hand_l'] - J['forearm_l']); R = Rf.T @ Rh; v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); ang = np.degrees(2 * np.arctan2(v @ a, 1 + R.trace())); fr['turned'] = ang; put = lambda k_, R_: T.__setitem__(f'{k_}_{sd}', about(np.zeros(3), R_ if q > 0 else mirror(R_)))
        put('forearm_twist', Rf @ rot(a, ang * .75)); put('hand', Rh); [put(f'{f}_{p}{i}', Rh) for f in H.ALL for p in ('0', 'j') for i in (1, 2, 3)]
    w = rebound(dict(w, m=dict(b), Q=Q, T=T), Q, want); w['I'] = dict(w['I'], info=dict(w['I']['info'], **info), armcols=w['I']['armcols']); w['C'] = dict(w['C'], upper=H.UP, fore=H.FORE); w['hand'] = dict(joints={k_: v.copy() for k_, v in jt.items()}, made=Q.copy()); return w, sf, fr
# ---- turning his arms and fingers
def bend(w, D):
    """D: {bone: a turn in his standing place's axes, about its own joint, before what hangs from it}: every bone's place with them done"""
    at = stood(w); G = {}
    def go(n):
        if n not in G: up = go(w['PA'][n]) if w['PA'][n] else np.eye(4); G[n] = up @ about(at[n], D[n]) if n in D else up
        return G[n]
    return {n: go(n) @ w['T'][n] for n in w['J']}
def arms(w, sd, elbow=0, roll=0):
    """the elbow bent further and the forearm rolled (+ brings the back of the hand forwards), on one side"""
    at = stood(w); a, b, c = (at[f'{n}_l'] for n in ('upperarm', 'forearm', 'hand')); hx = unit(np.cross(b - a, c - b)); r = unit(c - b); m = (lambda R: R) if sd == 'l' else mirror; return {f'forearm_{sd}': m(rot(hx, elbow)), f'forearm_twist_{sd}': m(rot(r, roll * .75)), f'hand_{sd}': m(rot(r, roll))}
FROM = "Tommy's hands as the owner approved them, 31 December 2026 (docs/wiki/requests-2026-12-30-tommy-body.md): made by tools/rig/body/tommy.py; the thumb lies beside the first finger"
def wearer():
    """tools/studio/walk/wear.py: what puts the relaxed hands' angles on anybody, in the walk and the films"""
    p = os.path.dirname(os.path.abspath(__file__)) + '/../../studio/walk'; sys.path.insert(0, p); import wear; sys.path.remove(p); return wear
def asked(w):
    i = np.argsort(-w['m']['W'], 1)[:, :4]; from scipy.spatial.transform import Rotation as Ro
    names = [b for b in w['BN'] if b in w['J']]; col = np.full(len(w['BN']), names.index('head')); [col.__setitem__(k, names.index(b)) for k, b in enumerate(w['BN']) if b in w['J']]; return dict(names=names, par=w['PA'], J=w['J'], still={n: np.array([0, 0, 0, 1.]) for n in names}, P=w['m']['P'], Jo=col[i], W=np.take_along_axis(w['m']['W'], i, 1))
def by_angles(w, q, rolled=(0, 0)):
    """standing with each finger bone turned q[bone] from its hand, the forearms rolled"""
    T, PA, J = w['T'], w['PA'], w['J']; tn = {n: (np.linalg.inv(T[PA[n]]) @ T[n] if PA[n] else T[n])[:3, :3] for n in J}
    for n in q: tn[n] = (np.eye(3) if PA[n].startswith('hand') else q[PA[n]]).T @ q[n]
    for sd, r in zip('lr', rolled): a = unit(J['hand_' + sd] - J['forearm_' + sd]); g = 1 if sd == 'l' else -1; tn['forearm_twist_' + sd] = rot(a, g * r * .75) @ tn['forearm_twist_' + sd]; tn['hand_' + sd] = rot(a, g * r) @ tn['hand_' + sd]
    M = {}; done = lambda n: M[n] if n in M else M.setdefault(n, (done(PA[n]) if PA[n] else np.eye(4)) @ about(J[n], tn[n])); return {n: done(n) for n in J}
TONE = V3(.71, .240, .180)      # (his arms, legs and neck: his own face's cheeks, .69 .23 .19 linear. The owner, 31 December 2026: next to the original he was paler and greyer; before that the whole of him, face too, was shifted to a photo's colours)
def warmed(w, pic):
    """his own calves and his neck brought to that tone, the detail in them kept; his face, above the jaw, is not touched"""
    m, Q = w['m'], w['Q']; y0 = Q[:, 1].min(); c = B.colours(m, pic); F, tag = m['F'], m['tag']; m['col'] = m['col'].copy(); leg = tag == 'leg'; skin_ = c[:, 0] > 1.3 * c[:, 2]; v = np.unique(F[leg]); v = v[skin_[v]]; own = np.median(c[v], 0); m['col'][leg] *= np.where(skin_[F[leg]][..., None], TONE / own, 1.)
    h = tag == 'head'; P = Q[F[h]] - [0, y0, 0]; jaw = smooth((P[..., 2] - .035) / .02) * smooth((P[..., 1] - 1.425) / .012); k = (smooth((1.485 - P[..., 1]) / .045) * (1 - jaw) * skin_[F[h]])[..., None]; v = np.unique(F[h]); v = v[skin_[v] & (np.abs(Q[v, 1] - y0 - 1.42) < .02)]; nk = np.median(c[v], 0); hue = (TONE / TONE[0]) / (nk / nk[0]); m['col'][h] *= 1 + k * (hue - 1); print('his calves', own.round(3), 'and neck', nk.round(3), 'to', TONE)
def rested(w, hands=None):
    """standing with his hands doing nothing"""
    hands = hands or RELAXED; T = by_angles(w, wearer().fingers(asked(w), hands), (hands['left']['forearm']['roll'], hands['right']['forearm']['roll'])); return dict(w, T=T, Q=posed(w['m'], w['BN'], T)), hands
if __name__ == '__main__':
    import handskin; X, MHF, out = sys.argv[1:4]; hj = sys.argv[4] if len(sys.argv) > 4 else X + '/tommy_relaxed.json'; name = 'tommy'
    w = shoulders(thicker(raised(pickle.load(open(X + '/unpainted.pkl', 'rb')), UPHIPS))); w = w if os.environ.get('PLAIN') else squarer(w); src = bake.ready(X, B.sources(X, MHF), B.SCAN); tone = TONE; warmed(w, src[3]); w, sf, fr = armed(w, MHF); w['hand']['shoulder'] = stood(w)['upperarm_l']; w, hd = rested(w)
    json.dump(dict(json.load(open(os.path.dirname(hj) + '/relaxed.json')) if os.path.exists(os.path.dirname(hj) + '/relaxed.json') else {}, **{'from': FROM}, **hd), open(hj, 'w'), indent=1)
    g = climb(UPHIPS); lift = lambda T_: [((c[0], c[1] + float(g(c[1])), c[2]), s, k) for c, s, k in T_ if abs(c[1] - 1.085) > 1e-6]; e = stood(w)['forearm_l'] - [0, w['Q'][:, 1].min(), 0]; bake.FLUSH, bake.PALE = lift(bake.FLUSH) + [((e[0], e[1] - .005, e[2] - .035), (.05, .045, .035), .85)], lift(bake.PALE)
    if os.environ.get('SHAPE'): pickle.dump(w, open(os.environ['SHAPE'], 'wb')); sys.exit()      # (only his shape, for a quick look: 15 s)
    hs = handskin.Hands(w, sf, skin_=tone); hs.body = tone; new = f'{X}/_{name}'; m, i = bake.paint(w['m'], w['Q'], src, new, hands=hs, tone=tone); w = dict(w, m=m); pickle.dump(w, open(new + '.pkl', 'wb')); glb.write(out + '.new', m, src[1], w['J'], w['PA'], w['T'], X, '_' + name); [os.replace(new + e_, f'{X}/{name}{e_}') for e_ in ('.png', '_n.png', '.pkl')]; os.replace(out + '.new', out)      # (all put in place at once: somebody may be reading the last one)
    a = stood(w)
    print({k: round(100 * float(np.linalg.norm(a[p] - a[q])), 2) for k, p, q in (('upper', 'upperarm_l', 'forearm_l'), ('fore', 'forearm_l', 'hand_l'), ('wrist to middle knuckle', 'hand_l', 'middle_01_l'), ('hip up', 'thigh_l', 'thigh_l'))}, 'hips up', round(100 * float(a['thigh_l'][1] - w['Q'][:, 1].min()), 1), '| triangles', len(m['F']), 'a hand', int((m['tag'] == 'hand').sum() / 2), '| open edges', int((skin.edge_count(m['F'])[1] == 1).sum()), '| dots a metre', round(i['ppm']))
