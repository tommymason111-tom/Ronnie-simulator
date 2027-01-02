#!/usr/bin/env python3
"""edges.py <who,...> [--try]: the ragged ends of sleeves, shorts, trousers and shirts evened out on a finished assets/squad/<who>_body.glb. Each open edge that goes right round is a loop of points; the ends came thinned to a zigzag. Each loop's drawn again with only its slow bends kept, and the cloth within 4 cm goes with it, less and less. Only points move (no more triangles, points, bones or pictures), skin never (it isn't joined to the cloth), necks and the fronts of open jackets are left. Run again it moves next to nothing"""
import json, os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
REACH, MOST = .04, .03
def loops(G):
    d = {(f[k], f[(k + 1) % 3]) for f in G.tolist() if len(set(f)) == 3 for k in range(3)}; nx = {}
    for a, b in d:
        if (b, a) not in d: nx.setdefault(a, []).append(b)
    for s in list(nx):
        while nx.get(s):
            path, w = [s], nx[s].pop()
            while w != s and nx.get(w): path.append(w); w = nx[w].pop()
            if w == s: yield path
def slow(X, keep):      # (X: round a loop; keep: how many bends each way keeps)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.roll(X, -1, 0) - X, axis=1))]; t /= t[-1]; n = 512; q = np.arange(n) / n; Y = np.empty_like(X)
    for c in range(3): f = np.fft.rfft(np.interp(q, t, np.r_[X[:, c], X[0, c]])); f[keep[c] + 1:] = 0; r = np.fft.irfft(f, n); Y[:, c] = np.interp(t[:-1], np.r_[q, 1], np.r_[r, r[0]])
    return Y
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}_body.glb'; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; g = load.Glb(f); G = g.g; pr = G['meshes'][0]['primitives'][0]; P = g.get(pr['attributes']['POSITION']).astype(float); F = g.get(pr['indices']).astype(int).reshape(-1, 3)
    pairs = cKDTree(P).query_pairs(2e-4, output_type='ndarray'); N = len(P); k, W = connected_components(csr_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), (N, N)), directed=False); Q = np.zeros((k, 3)); Q[W] = P; T = W[F]; J = next(x for x in (G.get('extras', {}).get('rig'), G['nodes'][0].get('extras', {}).get('rig'), G['meshes'][0].get('extras', {}).get('rig'), G['scenes'][0].get('extras', {}).get('rig'), G['asset'].get('extras', {}).get('rig')) if x)['joints']
    sh, hip = J['shoulder'], J.get('hip') or [0, .9, 0]; E = np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]]; A = csr_matrix((np.linalg.norm(Q[E[:, 0]] - Q[E[:, 1]], axis=1) + 1e-6, (E[:, 0], E[:, 1])), (k, k)); M, tell = np.zeros((k, 3)), []
    for p in loops(T):
        X = Q[p]; L = np.linalg.norm(np.roll(X, -1, 0) - X, axis=1).sum(); lo, hi = X.min(0), X.max(0); c = X.mean(0); s = hi - lo
        if L < .3 or L > 2: continue
        if abs(c[0]) > sh[0] + .02 and s[0] < .1 and min(s[1], s[2]) > .07 and abs(c[1] - sh[1]) < .15: what, keep = 'sleeve', (1, 4, 4)
        elif s[1] < .1 and c[1] < sh[1] - .2 and min(s[0], s[2]) > .07: what, keep = ('shirt', (8, 3, 8)) if s[0] > .28 else ('ankle', (5, 3, 5)) if c[1] < .35 else ('leg', (5, 1, 5))
        else: continue
        D = slow(X, keep) - X; d = np.linalg.norm(D, axis=1); D *= np.minimum(1, MOST / np.maximum(d, 1e-9))[:, None]; near = dijkstra(A, directed=False, indices=p, limit=REACH, min_only=True); on = np.flatnonzero(np.isfinite(near)); w = np.exp(-(((Q[on][:, None] - X[None]) ** 2).sum(2)) / (2 * .012 ** 2)) + 1e-12; go = (w[..., None] * D[None]).sum(1) / w.sum(1)[:, None]; go *= (1 - np.clip(near[on] / REACH, 0, 1) ** 2)[:, None] ** 2; at = {v: i for i, v in enumerate(p)}
        for i, v in enumerate(on):
            m = D[at[v]] if v in at else go[i]
            if np.linalg.norm(m) > np.linalg.norm(M[v]): M[v] = m
        tell.append(f"{what} {'lr'[int(c[0] < 0)] if what != 'shirt' else ''}{1000 * np.sqrt((d ** 2).mean()):.1f}/{1000 * d.max():.0f}")
    print(who, '; '.join(tell), '(mm moved: middling/most)')
    if '--try' in sys.argv: continue
    R = (P + M[W]).astype('<f4'); a = G['accessors'][pr['attributes']['POSITION']]; o = 28 + n + G['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); b[o:o + R.nbytes] = R.tobytes(); a['min'], a['max'] = [float(x) for x in R.min(0)], [float(x) for x in R.max(0)]; j = json.dumps(G, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); B = bytes(b[28 + n:]); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
