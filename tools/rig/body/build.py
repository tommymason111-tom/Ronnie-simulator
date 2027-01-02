# TOMMY'S WHOLE BODY AND HIS CLOTHES, MADE AND MEASURED: python3 tools/rig/body/build.py <work folder (export.mjs's)> <MakeHuman folder> <out folder> [body|shoulders|dress|pictures ...]
# body: his body, whole, in his own skin and one plain pair of trunks. shoulders: the same at 43, 45 and 47 cm. dress: his clothes (later). Writes the model files and the pictures to <out folder>; nothing in the game is touched.
import sys, os, pickle, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skin, draw, clothes as K, glb, pic as PC
from natural import wide
from body import *
X, MHF, OUT_ = sys.argv[1:4]; ROOT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..'); TODO = sys.argv[4:] or ['body', 'shoulders', 'pictures']; os.makedirs(OUT_, exist_ok=True)
save = lambda n, o: pickle.dump(o, open(f'{X}/{n}.pkl', 'wb')); load = lambda n: pickle.load(open(f'{X}/{n}.pkl', 'rb')); opened = lambda F: int((skin.edge_count(F)[1] == 1).sum())
def steps(w):
    """at each join: the biggest change in width (across, and front to back) within a centimetre along it, in mm, bound as it's made"""
    P, F = w['m']['P'], w['m']['F']; o_ = {}
    for n, (o, d) in w['I']['joins'].items():
        d = unit(d); side = 0 if n == 'head' else np.sign(o[0]); c = P[F].mean(1); near = np.linalg.norm(c - o, axis=1) < (.10 if n == 'head' else .13); near &= True if side == 0 else c[:, 0] * side > 0; u = V3(1, 0, 0) - d[0] * d; u = unit(u) if np.linalg.norm(u) > .3 else unit(np.cross(d, V3(0, 0, 1))); v = np.cross(d, u); W_ = []
        for t in (np.arange(0, .0301, .001) if n == 'head' else np.arange(-.02, .0201, .001)): s = section(P, F[near], o + d * t, d); W_.append([np.ptp(s @ u), np.ptp(s @ v)])
        W_ = np.array(W_) * 1000; o_[n] = [round(float(np.abs(W_[10:] - W_[:-10])[:, k].max()), 1) for k in (0, 1)]
    return o_
def slope(w):
    """how far the line from neck to shoulder falls, in degrees, seen from the front"""
    F, Q = w['m']['F'][np.isin(w['m']['tag'], ['body', 'join'])], w['Q']; top = lambda x: section(Q, F, V3(x, 0, 0), V3(1, 0, 0))[:, 1].max(); return round(float(np.degrees(np.arctan2(top(.09) - top(.19), .10))), 1)
def spans(w):
    """his lengths and widths as he stands, in cm"""
    Q = w['Q'] - [0, w['Q'][:, 1].min(), 0]; at = lambda n: (w['T'][n] @ np.r_[w['J'][n], 1])[:3]; d = lambda a, b: round(100 * float(np.linalg.norm(at(a) - at(b))), 1); low = w['m']['W'][:, w['I']['armcols']].sum(1) > .5; q = Q[(Q[:, 1] > w['C']['shoulder'][1] - .12) & (Q[:, 1] < w['C']['shoulder'][1] + .02)]
    return {'shoulder-elbow': d('upperarm_l', 'forearm_l'), 'elbow-wrist': d('forearm_l', 'hand_l'), 'hip-knee': d('thigh_l', 'shin_l'), 'knee-ankle': d('shin_l', 'foot_l'), 'hip above floor': round(100 * float(at('thigh_l')[1]), 1), 'fingertips above floor': round(100 * float(Q[low][:, 1].min()), 1), 'across the shoulders': round(100 * float(np.ptp(q[:, 0])), 1)}
def painted(w, name):
    """his skin put on (bake.py): <work folder>/<name>.png, _n.png and .pkl"""
    import bake
    m, i = bake.paint(w['m'], w['Q'], src, f'{X}/{name}'); w = dict(w, m=m); save(name, w); return w
if 'body' in TODO or 'shoulders' in TODO: import bake; src = bake.ready(X, sources(X, MHF), SCAN); BN = src[1]; src[3].im.save(X + '/pic.png', compress_level=1); src[3].nm.save(X + '/nm.png', compress_level=1)
if 'body' in TODO:
    w = painted(whole(OWN, src, lambda *a: None), 'body'); glb.write(f'{OUT_}/tommy_body.glb', w['m'], BN, w['J'], w['PA'], w['T'], X, 'body'); print('triangles', len(w['m']['F']), '| open edges', opened(w['m']['F']), '| height', round(100 * float(np.ptp(w['Q'][:, 1])), 1), '| biggest step within 1 cm, mm (across, front to back)', steps(w), '| widths cm', wide(w), '| lengths cm', spans(w), '| shoulder line falls', slope(w), 'degrees', flush=True)
if 'shoulders' in TODO:
    for a in (43, 45, 47): w = painted(whole(own(a / 100), src, lambda *a: None), f'sh{a}'); print(a, 'widths cm', wide(w), '| open edges', opened(w['m']['F']), flush=True)
if 'dress' in TODO:
    w = load('body'); BN = w['BN']; m = w['m']; O = K.original(ROOT + '/assets/tommy.glb'); O['shirt'] = K.unlined(O['shirt']); src = sources(X, MHF); O['shirt'], _ = K.patch(O['shirt'], src[3]); G, P1 = K.hang(O, m, BN, w['C'], w['T']); d = K.dressed(m, P1, G, w['C'], BN, w['T'], 59600); save('dressed', dict(d=d, G=G, P1=P1))
    glb.write(f'{OUT_}/tommy_dressed_A.glb', d, BN, w['J'], w['PA'], w['T'], X); print('dressed: triangles', len(d['F']), {t: int((d['tag'] == t).sum()) for t in sorted(set(d['tag']))}, 'one material | open edges in the clothes (neck, hems, cuffs, front):', {k: opened(g['F']) for k, g in G.items()})
if 'pictures' in TODO: import sheets; sheets.make(X, OUT_, ROOT)
