# How near each hand comes to the body as the arm swings past it, every picture: python3 thigh.py <out> (make.py's; - = in it)
import sys, json, numpy as np; from scipy.spatial import cKDTree; from glb import load; from wear import skinned; from clear import TRUNK
out = sys.argv[1]; g = load(out + '/body.glb'); nb = len(g['names']); at = {k: i for i, k in enumerate(g['names'])}; own = lambda ks: (np.isin(g['Jo'], [at[k] for k in ks]) * g['W']).sum(1) / g['W'].sum(1)
hand = {s: np.where(own([k for k in at if k.endswith('_' + s) and k.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little'))]) > .9)[0] for s in 'lr'}; fl = {s: np.where(own([k for k in at if k.endswith('_' + s) and k.startswith('forearm')]) > .9)[0][::3] for s in 'lr'}; bf = g['F'][np.isin(g['F'], np.where(own(TRUNK) > .9)[0]).all(1)]
def near(Q, vs, T, c, n): a = Q[vs]; d, j = T.query(a, k=4); v = np.where(d[:, 0] < .09, np.median(((a[:, None] - c[j]) * n[j]).sum(2), axis=1), .09); k = v.argmin(); return 1000 * v[k], g['names'][np.bincount(g['Jo'][vs[k]], g['W'][vs[k]]).argmax()]
for k in ('stand', 'start', 'walk', 'stop'):
    M = np.fromfile(f'{out}/{k}.f32', '<f4').reshape(-1, nb, 3, 4); fr = range(0, len(M), max(1, len(M) // 62)); o = []
    for i in fr:
        Q = skinned(g, M[i]); t = Q[bf]; c = t.mean(1); n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; T = cKDTree(c); o.append([near(Q, v[s], T, c, n) for v in (hand, fl) for s in 'lr'])
    print(f'{k:<6}', len(o), 'pictures |', ' | '.join(f"{w} nearest {min(x[i][0] for x in o):.1f} mm ({min((x[i] for x in o))[1]}, picture {fr[min(range(len(o)), key=lambda q: o[q][i][0])]}), in the body in {sum(x[i][0] < 0 for x in o)}" for i, w in enumerate(('left hand', 'right hand', 'left forearm', 'right forearm'))))
