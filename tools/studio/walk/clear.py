# (g['cloth']: his clothes' own skin, P, F, Jo, W: then it's them the arms are kept off: the cloth that faces the arm, and a point more than 3 cm behind it isn't in it but beside it.)
# Arms kept off the body: how deep an arm's skin is in the trunk or the thigh, and the few degrees out from the shoulder that clears it, eased in and out. (A person's own width, so it's worked out for each body, like the feet.)
import numpy as np
from scipy.spatial import cKDTree
from take import *
from wear import wear, skinned
from fit import solve
from tracks import ease
ARMS = ('forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'); TRUNK = ('hips', 'spine_01', 'spine_02', 'chest', 'thigh_twist_l', 'thigh_twist_r', 'thigh_l', 'thigh_r')
def parts(g):
    at = {k: i for i, k in enumerate(g['names'])}; own = lambda ks: (np.isin(g['Jo'], [at[k] for k in ks if k in at]) * g['W']).sum(1); return {s: np.where(own([k for k in at if k.endswith('_' + s) and k.startswith(ARMS)]) > .95)[0][::4] for s in 'lr'}, g['F'][np.isin(g['F'], np.where(own(TRUNK) > .9)[0]).all(1)]
def gaps(g, M, frames, A=None):
    """the nearest each arm comes to the body, metres (- = in it), and how far down the arm that is"""
    arm, bf = A or parts(g); o = []
    for i in frames:
        Q = skinned(g, M[i]); t = Q[bf] if not g.get('cloth') else skinned(dict(g['cloth'], J=g['J'], names=g['names']), M[i])[g['cloth']['F']]; c = t.mean(1); n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; T = cKDTree(c); row = []
        for s in 'lr': a = Q[arm[s]]; d, j = T.query(a, k=4); v = np.where(d[:, 0] < .07, np.median(((a[:, None] - c[j]) * n[j]).sum(2), axis=1), .07); v = np.where((np.linalg.norm(a[:, None] - c[j], axis=2) ** 2 - ((a[:, None] - c[j]) * n[j]).sum(2) ** 2).min(1) < .012 ** 2, v, .07) if g.get('cloth') else v; v = np.where((v < -.03) | (n[j[:, 0], 0] * (1 if s == 'l' else -1) < .3), .07, v) if g.get('cloth') else v; k = v.argmin(); row.append((v[k], np.linalg.norm(a[k] - M[i][g['names'].index('upperarm_' + s), :, 3])))
        o.append(row)
    return np.array(o)
def out(c, s, a):
    q = 1 if s == 'L' else -1; Z = Ro.from_rotvec(np.outer(np.radians(np.broadcast_to(a, len(c['hip']))) * q, FW)).as_matrix()
    for k in ('uArm', 'lArm'): c[k + s] = np.einsum('nij,nj->ni', Z, c[k + s])
def clear(g, p, C, I, gap=.004, hands=None, say=print):
    A = parts(g); base = {}; gap = -g['give'][0] if g.get('cloth') else gap      # (cloth gives a little under an arm that hangs against it)
    for k in ('stand', 'walk', 'start', 'stop'):
        c = C[k]; n = len(c['hip']); f = np.arange(0, n, {'stand': 24, 'walk': 3}.get(k, 4)); f = f[(f >= 60) & (f <= 127)] if k == 'walk' else f; tot = {s: np.zeros(n) for s in 'LR'}
        gap_ = gap if k == 'walk' or not g.get('cloth') else -g['give'][1]      # (standing, as near as he walks: his arm rests on the cloth)
        for it in range(3):
            v = gaps(g, wear(g, solve(p, c), c['breath'], hands), f, A)
            for i, s in enumerate('LR'):
                need = np.degrees(np.maximum(0, gap_ - v[:, i, 0]) / np.maximum(.25, v[:, i, 1]))
                if k == 'stand': a = np.full(n, need.max())
                elif k == 'walk': a = np.full(n, need.max())
                else: x = np.interp(np.arange(n), f, need); w = np.exp(-.5 * (np.arange(-30, 31) / 11.) ** 2); x = np.array([x[max(0, j - 12):j + 13].max() for j in range(n)]); a = np.convolve(np.pad(x, 30, mode='edge'), w / w.sum(), 'valid')
                if k in ('start', 'stop'):      # (it starts, or ends, as the stand has it, and hands over to the walk, or takes over from it, as the walk has it)
                    j = np.arange(n); e = ease(j / I['start']['n']) if k == 'start' else 1 - ease((j - I['stop']['first']) / I['stop']['n']); still = base[s] + (walk[s] - base[s]) * e; a = (still if it == 0 else 0) + np.maximum(a - (still if it == 0 else 0), 0) * ease(4 * e) * ease(4 * (1 - e))
                a = np.minimum(a, g.get('most', 90.) - tot[s]); out(c, s, a); tot[s] += a
        if k == 'stand': base = {s: tot[s][0] for s in 'LR'}
        if k == 'walk': walk = {s: tot[s][0] for s in 'LR'}
        say(k, 'arms moved out, degrees: left', tot['L'].max().round(1), 'right', tot['R'].max().round(1), '| nearest now, mm', (1000 * v[:, :, 0].min(0)).round(1))
