# TOMMY'S WALKING BODY, whole, by one command: python3 tools/rig/body/tommy.py <work folder> <MakeHuman folder> <out .glb> [relaxed hands .json] [shape: stop before his skin's painted]
# hips where they really are (hips.py), arms as thick as the original's (arms.py), calves and arms the photo's sizes, and the arms, hands and hanging fingers the owner approved on 31 December 2026 (hands.py).
# Writes <work folder>/tommy.pkl (the same shape as every body there), tommy.png, tommy_n.png, the .glb, and the relaxed hands as angles (what the stand, the walk and the films read). About a minute and a half.
import sys, os, json, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body as B, bake, glb, hands as H, skin
from body import V3, unit, smooth, rot, turn, about, posed, lap, section, girth
from arms import thicker, stood, rebound
from hips import raised, climb
UPHIPS = .075; CUT = .66      # (the hips' lift; where on the upper arm his new arm starts: under any sleeve, and both the same size round there)
ARM = ('upperarm', 'forearm', 'hand', *H.ALL); M_ = np.array([-1., 1, 1]); mirror = lambda R: np.diag(M_) @ R @ np.diag(M_)
frame = lambda x, a: (lambda x, z: np.stack([x, np.cross(z, x), z], 1))(unit(x), unit(a - unit(x) * (a @ unit(x))))
# a hand doing nothing: how far each joint has turned from the hand as it's made (first, middle, end), approved; the right a touch more
REST = dict(index=(16, 28, 17), middle=(20, 33, 20), ring=(24, 36, 22), little=(27, 36, 22)); ROLL = dict(l=14, r=18); SIDE = dict(l=1., r=1.04)
def shins(w):
    """his calves 10 to 12% thinner (tools/studio/photo/adjust.py's own figures)"""
    sys.path.append(os.path.dirname(os.path.abspath(__file__)) + '/../../studio/photo'); import adjust; sys.path.pop(); Q = w['Q'] - [0, w['Q'][:, 1].min(), 0]; leg = w['m']['W'][:, [i for i, b in enumerate(w['BN']) if b.startswith(('thigh', 'shin', 'foot', 'toe'))]].sum(1) > .5; at = stood(w); i = np.where(leg)[0]; Q[i] = adjust.legs(Q[i], None); return rebound(w, Q + [0, w['Q'][:, 1].min(), 0], at)
def upper(w, up=H.UP):
    """the top of the arm let out to his own length, from the shoulder's cap down"""
    Q = w['Q'].copy(); at = stood(w); BN = w['BN']
    for sd, q in (('l', 1), ('r', -1)): S_, E = at['upperarm_' + sd], at['forearm_' + sd]; d = unit(E - S_); l = np.linalg.norm(E - S_); a = np.clip(w['m']['W'][:, [i for i, b in enumerate(BN) if b.startswith(ARM) and b.endswith('_' + sd)]].sum(1), 0, 1); on = (Q[:, 0] * q > 0) & (a > 0); t = (Q[on] - S_) @ d; Q[on] += (np.interp(t, [-9, .02, .06, l, 9], [0, 0, .04 * (up / l - 1) * .55, up - l, up - l]) * smooth(a[on] / .6))[:, None] * d
    return Q
def armed(w, MHF):
    """w with his new arms on, standing, as one skin; and what the painter needs to know of them"""
    A = H.shaper(); s = H.source(MHF); A.source = lambda: s; at = stood(w); BN, m = w['BN'], w['m']; ix = {b: i for i, b in enumerate(BN)}; hx = unit(np.cross(at['forearm_l'] - at['upperarm_l'], at['hand_l'] - at['forearm_l'])); (P1, P2), _, W, jt, _ = A.place({k: at[k] for k in ('upperarm_l', 'forearm_l', 'hand_l')}, hx, H.UP, H.FORE, H.HAND)
    # (above the elbow and below it are laid on separately: run into each other by who holds each point)
    wu = sum(a for k, a in W.items() if k.startswith('upperarm')); X = P1 * wu[:, None] + P2 * (1 - wu)[:, None]; F = s['F']; sf = H.Surface(jt); X = X + skin.normals(X, F) * sf.big(X, skin.normals(X, F))[:, None]; N = skin.normals(X, F)
    hw = sum(a for k, a in W.items() if k.startswith(('hand', *H.ALL))); hq = hw[s['quads'][2]] > .5; T, own, _ = H.light(s['quads'], X, N, ~hq, ~hq, 4900, 1.); u, F2 = np.unique(T, return_inverse=True); F2 = F2.reshape(-1, 3); X, N = X[u], N[u]; W = H.chained({k: a[u] for k, a in W.items()}); EL, WR = jt['forearm'], jt['hand']; e = unit(WR - EL)
    k = smooth(((X - EL) @ e / H.FORE - .08) / .84); f = W['forearm'] + W['forearm_twist']; W['forearm'], W['forearm_twist'] = f * (1 - k), f * k      # (the forearm's turn shared out all the way down it)
    full = np.zeros((len(X), len(BN))); [full.__setitem__((slice(None), ix[b + '_l']), a) for b, a in W.items()]; full = H.limited(full); tag = np.where(hq[own], 'hand', 'body').astype(object); d = unit(EL - at['upperarm_l']); S_ = at['upperarm_l']; flip = np.array([ix[b[:-2] + '_r'] if b.endswith('_l') else ix[b[:-2] + '_l'] if b.endswith('_r') else i for i, b in enumerate(BN)])
    Q = upper(w); b = dict(m, P=Q); b['aux'] = None; o = S_ + d * H.UP * CUT; want = {}; info = {}; b['own'] = np.zeros(len(Q))
    for sd, q in (('l', 1), ('r', -1)):
        mm = V3(q, 1, 1); a = B.mesh(X * mm, F2 if q > 0 else F2[:, ::-1], W=full if q > 0 else full[:, flip], tag=tag.copy()); arm_ = b['W'][:, [i for i, k_ in enumerate(BN) if k_.startswith(ARM) and k_.endswith('_' + sd)]].sum(1); t = (b['P'] - o * mm) @ (d * mm); mask = (b['P'][:, 0] * q > .1) & (arm_ > .5) & (t > -.14)
        b = B.keep_side(b, np.where(mask, t, -1.) - .030, -1); arm_ = b['W'][:, [i for i, k_ in enumerate(BN) if k_.startswith(ARM) and k_.endswith('_' + sd)]].sum(1); t = (b['P'] - o * mm) @ (d * mm); mask = (b['P'][:, 0] * q > .1) & (arm_ > .5) & (t > -.14)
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
# ---- turning his arms and fingers, as he stands
def axes(jt, sf):
    """each finger's hinge on the left hand as made, turned with the arch: + curls towards the palm; and the thumb's own"""
    A = H.shaper(); ac = jt['index_01'] - jt['little_01']; o = {}
    for f in H.FINGERS:
        d = unit(jt[f + '_02'] - jt[f + '_01']); x = unit(ac - d * (ac @ d)); bk = np.cross(x, d); bk = bk if bk @ sf.back > 0 else -bk; x = A.turn(d, A.ROLL[f] * (1 if np.cross(d, bk) @ ac < 0 else -1)) @ x; o[f] = x if np.cross(x, d) @ sf.back < 0 else -x
    d2, d3 = unit(jt['thumb_02'] - jt['thumb_01']), unit(jt['thumb_03'] - jt['thumb_02']); o['thumb'] = unit(np.cross(d2, d3)); return o
def bend(w, D):
    """D: {bone: a turn in his standing place's axes, about its own joint, before what hangs from it}: every bone's place with them done"""
    at = stood(w); G = {}
    def go(n):
        if n not in G: up = go(w['PA'][n]) if w['PA'][n] else np.eye(4); G[n] = up @ about(at[n], D[n]) if n in D else up
        return G[n]
    return {n: go(n) @ w['T'][n] for n in w['J']}
half = lambda R, k=.5: (lambda v, c: rot(v, np.degrees(np.arctan2(np.linalg.norm(v), c)) * k) if np.linalg.norm(v) > 1e-9 else np.eye(3))(np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]), R.trace() - 1)
def fingers(w, sf, deg, sides='lr'):
    """deg: {side: {finger: (knuckle, middle, end[, sideways])}}, turned from the hand as made -> the turns for bend(), helper bones half way"""
    jt = w['hand']['joints']; ax = axes(jt, sf); D = {}
    for sd in sides:
        m = (lambda R: R) if sd == 'l' else mirror
        for f, g in deg[sd].items():
            for i in (1, 2, 3):
                if f == 'thumb': R = g[i - 1]
                else: x = ax[f]; d = unit(jt[f + '_02'] - jt[f + '_01']); R = rot(x, g[i - 1]) if i > 1 else rot(sf.back, g[3] if len(g) > 3 else 0) @ rot(x, g[0])
                D[f'{f}_0{i}_{sd}'] = m(R); D[f'{f}_j{i}_{sd}'] = m(half(R))
    return D
def thumb(jt, sf, inn=0, fwd=0, turn=0, knuckle=0, end=0):
    """inn: towards the first finger, fwd: towards the palm, turn: about itself, then its two joints"""
    ax = axes(jt, sf)['thumb']; d = unit(jt['thumb_02'] - jt['thumb_01']); return (rot(sf.back, inn) @ rot(np.cross(sf.back, d), fwd) @ rot(d, turn), rot(ax, knuckle), rot(ax, end))
def arms(w, sd, elbow=0, roll=0):
    """the elbow bent further and the forearm rolled (+ brings the back of the hand forwards), on one side"""
    at = stood(w); a, b, c = (at[f'{n}_l'] for n in ('upperarm', 'forearm', 'hand')); hx = unit(np.cross(b - a, c - b)); r = unit(c - b); m = (lambda R: R) if sd == 'l' else mirror; return {f'forearm_{sd}': m(rot(hx, elbow)), f'forearm_twist_{sd}': m(rot(r, roll * .75)), f'hand_{sd}': m(rot(r, roll))}
FROM = "Tommy's hands as the owner approved them, 31 December 2026: hanging, each joint has turned 16/28/17 degrees (first finger: knuckle, middle, end), 20/33/20, 24/36/22 and 27/36/22 (little) from the hand as it's made, whose own fingers are already a little bent. Written here from straight, as every hand's are, by tools/rig/body/tommy.py; the thumb lies beside the first finger"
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
def relaxed(w, sf):
    """REST as the angles relaxed.json is written in (each joint from straight, the same for anybody): found so that wear.py puts his fingers where the approved turns do"""
    from scipy.optimize import least_squares
    V = wearer(); g = asked(w); out = {}
    for sd, side in (('l', 'left'), ('r', 'right')):
        D = fingers(w, sf, {sd: {f: tuple(x * SIDE[sd] for x in a) for f, a in REST.items()}}, sd); T = bend(w, D); Rh = T['hand_' + sd][:3, :3]; o = dict(forearm=dict(roll=ROLL[sd]), wrist=WRIST[side], thumb=THUMB[side]); start_ = dict(spread=0., turn=0., knuckle=40., middle=40., end=25.); keys = list(start_)
        for f in H.FINGERS: o[f] = dict(start_)
        def off(x):
            for i, f in enumerate(H.FINGERS): o[f] = dict(zip(keys, x[i * 5:i * 5 + 5]))
            q = V.fingers(g, {side: o, 'left' if side == 'right' else 'right': o}); return np.concatenate([(Rh @ q[f'{f}_0{i}_{sd}'] - T[f'{f}_0{i}_{sd}'][:3, :3]).ravel() for f in H.FINGERS for i in (1, 2, 3)])
        r = least_squares(off, np.tile(list(start_.values()), 4), x_scale=10, max_nfev=30); off(r.x); print(side, 'fingers off the approved turns by at most, degrees', round(float(np.degrees(np.abs(r.fun).max())), 2)); out[side] = {k: {n: round(float(v), 1) for n, v in d.items()} for k, d in o.items()}
    return out
WRIST = dict(left=dict(bend=4, side=7), right=dict(bend=6, side=5))
THUMB = dict(left=dict(out=34, forward=22, turn=80, knuckle=16, end=16), right=dict(out=33, forward=23, turn=82, knuckle=18, end=13))
def rested(w, sf, hands=None):
    """standing with his hands doing nothing"""
    hands = hands or relaxed(w, sf); T = by_angles(w, wearer().fingers(asked(w), hands), (hands['left']['forearm']['roll'], hands['right']['forearm']['roll'])); return dict(w, T=T, Q=posed(w['m'], w['BN'], T)), hands
if __name__ == '__main__':
    import handskin; X, MHF, out = sys.argv[1:4]; hj = sys.argv[4] if len(sys.argv) > 4 else X + '/tommy_relaxed.json'; name = 'tommy'
    w = shins(thicker(raised(pickle.load(open(X + '/unpainted.pkl', 'rb')), UPHIPS))); src = bake.ready(X, B.sources(X, MHF), B.SCAN); tone = handskin.body_tone(w['m'], w['Q'], src[3], w['BN']); print('his tone', np.round(tone, 3)); w, sf, fr = armed(w, MHF); w['hand']['shoulder'] = stood(w)['upperarm_l']; w, hd = rested(w, sf); print(json.dumps(hd))
    json.dump(dict(json.load(open(os.path.dirname(hj) + '/relaxed.json')) if os.path.exists(os.path.dirname(hj) + '/relaxed.json') else {}, **{'from': FROM}, **hd), open(hj, 'w'), indent=1)
    g = climb(UPHIPS); lift = lambda T_: [((c[0], c[1] + float(g(c[1])), c[2]), s, k) for c, s, k in T_ if abs(c[1] - 1.085) > 1e-6]; e = stood(w)['forearm_l'] - [0, w['Q'][:, 1].min(), 0]; bake.FLUSH, bake.PALE = lift(bake.FLUSH) + [((e[0], e[1] - .005, e[2] - .035), (.05, .045, .035), .85)], lift(bake.PALE)
    hs = handskin.Hands(w, sf); hs.body = tone; m, i = bake.paint(w['m'], w['Q'], src, f'{X}/{name}', hands=hs, tint=handskin.tint, tone=tone); w = dict(w, m=m); pickle.dump(w, open(f'{X}/{name}.pkl', 'wb')); glb.write(out, m, src[1], w['J'], w['PA'], w['T'], X, name); a = stood(w)
    print({k: round(100 * float(np.linalg.norm(a[p] - a[q])), 2) for k, p, q in (('upper', 'upperarm_l', 'forearm_l'), ('fore', 'forearm_l', 'hand_l'), ('wrist to middle knuckle', 'hand_l', 'middle_01_l'), ('hip up', 'thigh_l', 'thigh_l'))}, 'hips up', round(100 * float(a['thigh_l'][1] - w['Q'][:, 1].min()), 1), '| triangles', len(m['F']), 'a hand', int((m['tag'] == 'hand').sum() / 2), '| open edges', int((skin.edge_count(m['F'])[1] == 1).sum()), '| dots a metre', round(i['ppm']))
