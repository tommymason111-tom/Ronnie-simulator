# Do the shoes sink, float or slide? python3 soles.py <out> (make.py's): the shoe's own skin; a point is on the floor while it's within 3 mm of it, and slides as far as it wanders from first touch to last
import sys, numpy as np; from glb import load; from wear import skinned
out = sys.argv[1]; g = load(out + '/body.glb'); nb = len(g['names']); at = {k: i for i, k in enumerate(g['names'])}; own = lambda ks: (np.isin(g['Jo'], [at[k] for k in ks]) * g['W']).sum(1) / g['W'].sum(1)
for k in ('stand', 'start', 'walk', 'stop'):
    M = np.fromfile(f'{out}/{k}.f32', '<f4').reshape(-1, nb, 3, 4)[::4 if k == 'stand' else 1]
    for s in 'lr':
        v = np.where(own(['foot_' + s, 'toe_' + s]) > .9)[0]; v = v[g['P'][v, 1] < .03]; Q = np.array([skinned(g, m, v) for m in M]); on = Q[:, :, 1] < .003; o = []
        for a in np.where(on.sum(0) > 2)[0]:
            c = np.flatnonzero(np.diff(np.r_[0, on[:, a].astype(int), 0]))
            for i, j in zip(c[::2], c[1::2]):
                if j - i > 2: q = Q[i:j, a][:, [0, 2]]; o.append(1000 * np.linalg.norm(q - q[0], axis=1).max())
        print(f"{k:<6}{s} lowest {1000 * Q[..., 1].min():.2f} mm | slide on the floor: middle {np.median(o):.1f}, 95 in 100 under {np.percentile(o, 95):.1f}, most {max(o):.1f} mm")
