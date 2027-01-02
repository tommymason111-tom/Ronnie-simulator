"""FLAT FACES, FLAT: each corner's shading leant towards the biggest flat it's on, the flat counted whole. The bake's own weighting goes
triangle by triangle, so a wide side cut into long slivers came out leaning at some corners; the picture had to undo it, and packed
small it couldn't quite: soft creases across flat plastic, from one hole's corner to the next. No shape's moved, none added.
    python flats.py <gun> <work folder> [0|1]      between bake.py and paint.py; again on the same one changes nothing more"""
import sys, os, numpy as np
GUN, W, TIER = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0
f = next(p for p in (os.path.join(W, GUN, f'geo{TIER}.npz'), os.path.join(W, f'geo{TIER}.npz')) if os.path.exists(p)); g = dict(np.load(f)); P = g['P'].astype(np.float64); N = (g['N0'] if 'N0' in g else g['N']).astype(np.float64); g['N0'] = N.astype(np.float32); n = len(P)
fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); A = np.linalg.norm(fn, axis=1); fn /= np.maximum(A, 1e-16)[:, None]; A /= 2
def ids(*c): return np.unique(np.concatenate([np.asarray(x).reshape(n * 3, -1) for x in c], 1), axis=0, return_inverse=True)[1].reshape(n, 3)
pos = ids(np.round(P * 2e5).astype(np.int64), np.repeat(g['piece'], 3), np.repeat(g['q'], 3)); par = np.arange(n)
def find(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
edge = {}
for i in range(n):
    for k in range(3):
        e = tuple(sorted((pos[i][k], pos[i][(k + 1) % 3])))
        for j in edge.get(e, ()):
            if fn[i] @ fn[j] > 0.9998: par[find(i)] = find(j)      # (within a degree or so: one flat)
        edge.setdefault(e, []).append(i)
root = np.array([find(i) for i in range(n)]); area = np.bincount(root, A, n); mean = np.stack([np.bincount(root, A * fn[:, k], n) for k in range(3)], 1); mean /= np.maximum(np.linalg.norm(mean, axis=1), 1e-16)[:, None]
grp = ids(pos, np.round(N * 300).astype(np.int64)).reshape(-1); R = np.repeat(root, 3); u = np.unique(np.stack([grp, R], 1), axis=0); ok = np.ones(len(u), bool)
acc = np.zeros((grp.max() + 1, 3)); np.add.at(acc, u[:, 0], mean[u[:, 1]] * area[u[:, 1]][:, None]); l = np.linalg.norm(acc, axis=1); new = (acc / np.maximum(l, 1e-16)[:, None])[grp].reshape(n, 3, 3)
bad = (new * N).sum(2) < 0.5; new[bad] = N[bad]; bad = np.linalg.norm(new, axis=2) < 0.9; new[bad] = N[bad]
off = lambda M: np.degrees(np.arccos(np.clip((M * mean[root][:, None]).sum(2), -1, 1))); big = np.repeat(area[root] > 2e-4, 3).reshape(n, 3)
print(f'  flats {TIER}: on the big ones the corners leant {off(N)[big].mean():.1f} degrees on average, now {off(new)[big].mean():.1f}'); g['N'] = new.astype(np.float32); np.savez(f, **g)
