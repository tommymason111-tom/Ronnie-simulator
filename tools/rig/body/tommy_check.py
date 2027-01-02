# IS HIS WALKING BODY RIGHT? python3 tools/rig/body/tommy_check.py <work folder> [name]: lengths, skin, which way the fingers bend, the elbow at 130, a fist and a flat hand. Says what's wrong, or nothing (exit 1 if anything is)
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tommy as T, hands as H, skin, hand_pics as HP
from body import *
X = sys.argv[1]; w = pickle.load(open(f"{X}/{(sys.argv[2:] or ['tommy'])[0]}.pkl", 'rb')); m, J, BN = w['m'], w['J'], w['BN']; F = m['F']; bad = []
def say(what, ok): print(('ok   ' if ok else 'WRONG'), what); ok or bad.append(what)
at = T.stood(w); d = lambda a, b, P=at: 100 * float(np.linalg.norm(P[a] - P[b])); low = w['Q'][:, 1].min()
for s in 'lr': a, b, c = d(f'upperarm_{s}', f'forearm_{s}'), d(f'forearm_{s}', f'hand_{s}'), d(f'hand_{s}', f'middle_01_{s}'); say(f'{s}: upper arm {a:.2f} cm, forearm {b:.2f}, wrist to middle knuckle {c:.2f}', abs(a - 19.3) < .05 and abs(b - 21.1) < .05)
say(f"hips {100 * (at['thigh_l'][1] - low):.1f} cm up, height {100 * np.ptp(w['Q'][:, 1]):.1f}", abs(100 * (at['thigh_l'][1] - low) - 87.6) < .1)
E, n = skin.edge_count(F); arm0 = m['W'][:, w['I']['armcols']].sum(1) > .3; say(f'skin: {(n == 1).sum()} open edges anywhere, {((n != 2) & arm0[E].all(1)).sum()} bad ones on his arms, {len(F)} triangles, a hand {int((m["tag"] == "hand").sum() / 2)}', not (n == 1).any() and not ((n != 2) & arm0[E].all(1)).any()); say(f'the pose kept in the file is the one its bones give: {1000 * np.abs(posed(m, BN, w["T"]) - w["Q"]).max():.3f} mm', np.abs(posed(m, BN, w['T']) - w['Q']).max() < 1e-4)
say(f'no point on more than {int((m["W"] > 0).sum(1)[np.unique(F[m["tag"] == "hand"])].max())} bones on his hands', (m['W'] > 0).sum(1)[np.unique(F[m['tag'] == 'hand'])].max() <= 4)
def place(M, b): return (M[b] @ np.r_[J[b], 1])[:3]
def bends(M):
    """each finger's three bends, + towards the palm: read from where the joints and the finger's end are, against the palm's own direction"""
    o = {}
    for s, q in (('l', 1), ('r', -1)):
        P = {b: place(M, b + '_' + s) for b in ['hand'] + [f'{f}_0{i}' for f in H.FINGERS for i in (1, 2, 3)]}; ac = P['index_01'] - P['little_01']; x = unit(P['middle_01'] - P['hand']); pn = unit(np.cross(x, ac)) * q; Rh = M['hand_' + s][:3, :3]
        for f in H.FINGERS:
            tip = (M[f'{f}_03_{s}'] @ np.r_[TIP[f, s], 1])[:3]; k = [P['hand'], P[f + '_01'], P[f + '_02'], P[f + '_03'], tip]; v = [x] + [unit(b - a) for a, b in zip(k[1:], k[2:])]; hinge = unit(np.cross(x, pn)); o[f, s] = [round(float(np.degrees(np.arctan2(np.cross(a, b) @ hinge, a @ b)))) for a, b in zip(v, v[1:])]
    return o
TIP = {}
for s in 'lr':
    for f in H.FINGERS: on = m['W'][:, BN.index(f'{f}_03_{s}')] > .8; r = (m['P'][on] - J[f'{f}_03_{s}']) @ unit(J[f'{f}_03_{s}'] - J[f'{f}_02_{s}']); TIP[f, s] = m['P'][on][r > r.max() - .004].mean(0)
palm = {s: unit(np.cross(place(w['T'], 'middle_01_' + s) - place(w['T'], 'hand_' + s), place(w['T'], 'index_01_' + s) - place(w['T'], 'little_01_' + s))) * (1 if s == 'l' else -1) for s in 'lr'}; th = {s: float((place(w['T'], 'thumb_03_' + s) - place(w['T'], 'hand_' + s)) @ palm[s]) for s in 'lr'}; say('the palm is the side the thumb stands on', min(th.values()) > .01); say('palms face his thighs: ' + str({s: np.round(v, 2).tolist() for s, v in palm.items()}), palm['l'][0] < -.6 and palm['r'][0] > .6)
B0 = bends(w['T']); print('     at rest (knuckle, middle, end), left:', {f: B0[f, 'l'] for f in H.FINGERS}, 'right:', {f: B0[f, 'r'] for f in H.FINGERS}); say('every finger curls towards the palm at rest, both hands', all(x > 5 for v in B0.values() for x in v))
L = np.linalg.norm(w['Q'][E[:, 0]] - w['Q'][E[:, 1]], axis=1); hd = m['W'][:, [i for i, b in enumerate(BN) if b.startswith(('hand', *H.ALL))]].sum(1) > .5; ar = m['W'][:, w['I']['armcols']].sum(1) > .9; ed = hd[E].all(1); ea = ar[E].all(1)
def torn(M, on, name, most):
    Q = posed(m, BN, M); l = np.linalg.norm(Q[E[:, 0]] - Q[E[:, 1]], axis=1); k = (l / np.maximum(L, 1e-5))[on]; big = (l - L)[on] * 1000; f = on_f(on, name); a = np.cross(Q[F[f][:, 1]] - Q[F[f][:, 0]], Q[F[f][:, 2]] - Q[F[f][:, 0]]); thin = (np.linalg.norm(a, axis=1) < 1e-9).sum(); say(f'{name}: the most any edge is let out is {big.max():.1f} mm; {np.percentile(k, 99.5):.1f} times or less for 99.5% of them; {thin} triangles crushed flat', big.max() < most and thin == 0); return Q
def on_f(on, name): return (hd if name != 'elbow at 130' else ar)[F].all(1)
Q = torn(HP.shape(w, 'fist'), ed, 'fist', 9); b = bends(HP.shape(w, 'fist')); say('a fist bends them all the way: ' + str(b['index', 'l']) + str(b['little', 'r']), all(v[1] > 70 and v[2] > 45 for v in b.values())); torn(HP.shape(w, 'flat'), ed, 'flat hand', 9)
M = HP.shape(w, 'elbow'); Q = torn(M, ea, 'elbow at 130', 25)
for s in 'lr':
    a, b, c = (place(M, f'{k}_{s}') for k in ('upperarm', 'forearm', 'hand')); an = np.degrees(np.arccos(unit(b - a) @ unit(c - b))); mid = unit(unit(a - b) + unit(c - b)); col = [i for i, k in enumerate(BN) if k.endswith('_' + s) and k.startswith(('upperarm', 'forearm'))]; v = Q[m['W'][:, col].sum(1) > .9]; v = v[np.linalg.norm(v - b, axis=1) < .09]; tip = -((v - b) @ mid).min() * 100; say(f'{s}: elbow bent {an:.0f} degrees: its point stands {tip:.2f} cm past the joint (1.41 and 1.48 on the original-size arm, arms100, bent the same)', abs(an - 130) < .5 and abs(tip - 1.45) < .12)
# his sizes against the original model's (assets/tommy.glb; arms and calves as measured on it for arms.py), standing, in cm. The shoulders are bare here and in a shirt there: the cloth is about 1.3 all round
def round_(on, o, v): q = section(w['Q'], F[on[F].all(1)], o, v); return round(100 * float(girth(q, unit(v))), 1)
def width(y): q = section(w['Q'], F, V3(0, low + y, 0), V3(0, 1, 0)); return round(100 * float(np.ptp(q[:, 0])), 1)
by = lambda k, s: m['W'][:, [i for i, b in enumerate(BN) if b.endswith('_' + s) and b.startswith(k)]].sum(1); near = lambda g, t, most: all(abs(a - b) <= most for a, b in zip(g, t))
for s in 'lr':
    a, b, c = (at[f'{k}_{s}'] for k in ('upperarm', 'forearm', 'hand')); h = by(('hand', *H.ALL), s); arm = by(('upperarm', 'forearm'), s) + h > .6; g = [round_(arm & (h < .6), b + (c - b) * t, c - b) for t in (.15, .4, .7, .95)]; say(f'{s}: forearm round at 15/40/70/95% {g} (his 25 25 19 15.8)', near(g, (25, 25, 19, 15.8), 1)); g = [round_(arm & (h < .1), a + (b - a) * t, b - a) for t in (.6, .8)]; say(f'{s}: upper arm round at 60/80% {g} (his 31 28)', near(g, (31, 28), 1))
    v = w['Q'][h > .6]; g = [round(100 * float(np.linalg.norm(v - c, axis=1).max()), 1), round(100 * float(v[:, 1].min() - low), 1)]; k = sum(d(f'{p}_{s}', f'{q}_{s}') for p, q in (('hand', 'middle_01'), ('middle_01', 'middle_02'), ('middle_02', 'middle_03'))) + 100 * float(np.linalg.norm(TIP['middle', s] - J[f'middle_03_{s}'])); say(f'{s}: whole hand {k:.1f} along its bones (his 15.3), lowest fingertip {g[1]} off the floor (his 80.4: less curled, and the hand 4% smaller on purpose)', abs(k - 15.3) < .4 and 80 < g[1] < 84)
    leg = by(('thigh', 'shin', 'foot'), s) > .6; g = [round_(leg, V3(0, low + y, 0), V3(0, 1, 0)) for y in (.38, .32, .26)]; his = dict(l=(38.9, 40.2, 33.2), r=(38.3, 39.6, 32.0))[s]; say(f'{s}: calf round at 38/32/26 up {g} (his {his})', near(g, his, .6))
say(f'shoulders, bare: {width(1.35)} across at 135 up (his, in the shirt, 42.6)', 39.5 < width(1.35) < 42.6)
hc = [i for i, b in enumerate(BN) if b.startswith(('hand', *H.ALL))]; X1 = np.sort(np.abs(w['Q'][hd & (w['Q'][:, 0] > 0)][:, 0])); print('     fingertips', round(100 * float(w['Q'][hd][:, 1].min() - low), 1), 'cm off the floor')
sys.exit(1 if bad else 0)
