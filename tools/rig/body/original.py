# SOMEBODY'S ORIGINAL MODEL, STANDING AS THE GAME STANDS THEM: read from original.mjs's file, and every size of theirs that's bare skin. python3 tools/rig/body/original.py <folder> <who> [<picture .jpg> <its relief .jpg> <out .glb>]
import sys, os, re, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body as B, skin
from body import V3, unit, section, girth
DIGITS = ('thumb', 'index', 'middle', 'ring', 'little'); HAND = ('hand', *DIGITS)
MAIN = ['hips', 'spine_01', 'spine_02', 'chest', 'neck', 'head'] + [f'{b}_{s}' for b in ('clavicle', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot', 'toe') for s in 'lr'] + [f'{d}_0{k}_{s}' for d in DIGITS for s in 'lr' for k in (1, 2, 3)]; AT = {b: i for i, b in enumerate(MAIN)}
def home(n):
    """any of the rig's bones -> the main one it goes with"""
    if n in AT: return n
    m = re.match(r'(.*?)_([lr])((?:_\d+)*)$', n); sd = m[2] if m else None; k = m[1] if m else n; q = re.match(r'(index|middle|ring|little|thumb)_(?:0|j|t)?(\d)?', n)
    if q and sd: return f'{q[1]}_0{min(int(q[2] or 1), 3)}_{sd}'
    for a, b in (('forearm', 'forearm'), ('elbow', 'forearm'), ('upperarm', 'upperarm'), ('deltoid', 'upperarm'), ('clavicle', 'clavicle'), ('hand', 'hand'), ('palm', 'hand'), ('wrist', 'hand'), ('thigh', 'thigh'), ('hip_', 'thigh'), ('knee', 'shin'), ('shin', 'shin'), ('foot', 'foot'), ('heel', 'foot'), ('toe', 'toe')):
        if k.startswith(a) and sd: return f'{b}_{sd}'
    return 'neck' if n.startswith('neck') else 'hips' if n.startswith(('hips', 'pelvis')) else 'chest' if n.startswith(('trunk', 'armpit', 'shoulder', 'spine', 'chest', 'scap', 'belly')) else 'head'
class Original:
    def __init__(s, path):
        o = json.load(open(path)); s.who = o['who']; P = np.array(o['stands']).reshape(-1, 3); M = np.array(o['made']).reshape(-1, 3); F = np.array(o['f']).reshape(-1, 3); mp = [AT[home(n)] for n in o['names']]; W = np.zeros((len(P), len(MAIN)))
        for i, w in enumerate(o['own']):
            for k, v in w.items(): W[i, mp[int(k)]] += v
        s.uv = np.array(o['uv']).reshape(-1, 2)[F]; M, G, inv, ok, ix = skin.weld(M, F); s.low = P[:, 1].min(); s.Q = P[ix] - [0, s.low, 0]; s.made = M; s.F = G[ok]; s.uv = s.uv[ok]; s.W = (W / np.maximum(W.sum(1, keepdims=True), 1e-9))[ix]; s.J = {k: np.array(v['stands']) - [0, s.low, 0] for k, v in o['joints'].items() if not k.endswith('_04' + k[-2:])}; s.tip = {k: np.array(v['stands']) - [0, s.low, 0] for k, v in o['joints'].items() if '_04' in k}; s.Jm = {k: np.array(v['made']) for k, v in o['joints'].items()}
        if s.J['thigh_l'][0] < 0:      # (stood with his back to us: turned round)
            t = V3(-1, 1, -1); s.Q = s.Q * t; s.J = {k: v * t for k, v in s.J.items()}; s.tip = {k: v * t for k, v in s.tip.items()}
    def of(s, k, sd=''): return s.W[:, [i for i, b in enumerate(MAIN) if b.startswith(k) and b.endswith(sd)]].sum(1)
def sizes(Q, F, of, at, heights=(.44, .38, .32, .26)):
    """their sizes, cm, from any body standing (feet at 0): of(names, side) says how much of each point is on those bones, at its standing joints. Used on the original and on the new body alike"""
    r = lambda on, o, v: (lambda q: round(100 * float(girth(q, unit(v))), 1) if len(q) > 6 else None)(section(Q, F[on[F].all(1)], o, v)); n = lambda a, b: round(100 * float(np.linalg.norm(at[a] - at[b])), 1); O = dict(height=round(100 * float(np.ptp(Q[:, 1])), 1), hips=round(100 * float(at['thigh_l'][1]), 1), knee=round(100 * float(at['shin_l'][1]), 1), ankle=round(100 * float(at['foot_l'][1]), 1))
    for s in 'lr':
        a, b, c = (at[f'{k}_{s}'] for k in ('upperarm', 'forearm', 'hand')); h = of(HAND, '_' + s); arm = of(('upperarm', 'forearm'), '_' + s) + h > .6; th = of('thumb', '_' + s); v = Q[h > .6]; k = at['middle_01_' + s]; o = O[s] = dict(upper=n(f'upperarm_{s}', f'forearm_{s}'), fore=n(f'forearm_{s}', f'hand_{s}'), palm=n(f'hand_{s}', f'middle_01_{s}'), tip=round(100 * float(np.linalg.norm(v - c, axis=1).max()), 1), low=round(100 * float(v[:, 1].min()), 1))
        o['upper round 60/70/80/90'] = [r(arm & (h < .1), a + (b - a) * t, b - a) for t in (.6, .7, .8, .9)]; o['fore round 15/40/70/85/95'] = [r(arm & (h < .6), b + (c - b) * t, c - b) for t in (.15, .4, .7, .85, .95)]; o['palm round 25/50/75/95'] = [r((h > .6) & (th < .35), c + (k - c) * t, k - c) for t in (.25, .5, .75, .95)]
        o['fingers round'] = []; o['fingers long'] = []
        for f in DIGITS:
            if not (of(f, '_' + s) > .7).any(): o['fingers round'].append(None); o['fingers long'].append(None); continue      # (a finger that never moves on its own)
            j = [at[f'{f}_0{i}_{s}'] for i in (1, 2, 3)]; on = of(f, '_' + s) > .7; e = Q[on]; d = unit(j[2] - j[1]); o['fingers round'].append((r(on, j[0] * .35 + j[1] * .65, j[1] - j[0]), r(on, (j[1] + j[2]) / 2, j[2] - j[1]))); o['fingers long'].append(round(100 * float(np.linalg.norm(j[1] - j[0]) + np.linalg.norm(j[2] - j[1]) + ((e - j[2]) @ d).max()), 1))
        leg = of(('thigh', 'shin', 'foot'), '_' + s) > .6; o[f'leg round at {" ".join("%.0f" % (100 * y) for y in heights)}'] = [r(leg, V3(0, y, 0), V3(0, 1, 0)) for y in heights]
    return O
def outline(Q, F, ys, xs, lim):
    e = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]
    def cut(ax, v): a, b = Q[e[:, 0]], Q[e[:, 1]]; s = (a[:, ax] - v) * (b[:, ax] - v) < 0; t = (v - a[s, ax]) / (b[s, ax] - a[s, ax]); return a[s] + (b[s] - a[s]) * t[:, None]
    def top(x): q = cut(0, x)[:, 1]; q = q[q < lim]; return q.max() if len(q) else np.nan
    return [round(100 * float(np.ptp(cut(1, y)[:, 0])), 1) for y in ys], [round(50 * float(top(x) + top(-x)), 1) for x in xs]
if __name__ == '__main__':
    X, who = sys.argv[1:3]; o = Original(f'{X}/{who}_stands.json'); r = sizes(o.Q, o.F, o.of, o.J); [print(k, v) if not isinstance(v, dict) else [print('  ', k, a, b) for a, b in v.items()] for k, v in r.items()]; print({k: np.round(v, 4).tolist() for k, v in o.J.items() if not k.startswith(DIGITS)})
    if len(sys.argv) > 5:
        import glb, shutil; from PIL import Image; pic, nm, out = sys.argv[3:6]; [Image.open(a).save(f'{X}/_o{b}.png') for a, b in ((pic, ''), (nm, '_n'))]; PA = {b: None if b == 'hips' else 'hips' for b in o.J}; k = [i for i, b in enumerate(MAIN)]; m = B.mesh(o.Q, o.F, o.uv, None, o.W); I = np.eye(4); glb.write(out, m, MAIN, dict(o.J), PA, {b: I for b in o.J}, X, '_o'); [os.remove(f'{X}/_o{b}.png') for b in ('', '_n')]
