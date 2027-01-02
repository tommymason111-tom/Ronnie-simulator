#!/usr/bin/env python3
"""lit.py <who,...> [--try]: pale gleams on dark cloth, under the arms most, mended on a finished assets/squad/<who>_body.glb. Which way each point faces came with the model before its arms were brought out and its sleeves drawn in, and where that's well off the shape it has now (53 degrees or more) the game lights it as if seen edge-on: a white patch under Ethan's sleeve, a ring round Joe's. Those points face the way their own triangles do; their neighbours are eased in between. And the rings that close a left sleeve, and the ones up the legs of shorts, were made facing inwards (they speckled): turned round. Nothing else in the file changes. Necks up, and hands, are left"""
import os, struct, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import load
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
for who in sys.argv[1].split(','):
    f = load.ROOT + f'/assets/squad/{who}.glb' if '_' in who else load.ROOT + f'/assets/squad/{who}_body.glb'; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; g = load.Glb(f); G = g.g; pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']
    P, N, F = g.get(at['POSITION']).astype(float), unit(g.get(at['NORMAL']).astype(float)), g.get(pr['indices']).astype(int).reshape(-1, 3); c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    # (the rings: small pieces of their own just inside a sleeve's or a short leg's end)
    V = np.unique(np.round(P * 5e3).astype(int), axis=0, return_inverse=True)[1].ravel(); T = V[F]; L = connected_components(csr_matrix((np.ones(2 * len(T)), (T[:, :2].T.ravel(), T[:, 1:].T.ravel())), (V.max() + 1,) * 2), directed=False)[1][T[:, 0]]; cen, ys = P[F].mean(1), P[:, 1].max(); turn = []
    for l, num in zip(*np.unique(L, return_counts=True)):
        if not 25 <= num <= 130: continue
        t = np.flatnonzero(L == l); m, s, way = cen[t].mean(0), np.ptp(cen[t], axis=0), c[t].sum(0) / np.linalg.norm(c[t], axis=1).sum()
        if .15 < abs(m[0]) < .5 and m[1] > .6 * ys and min(s[1:]) > .05 and way[0] * np.sign(m[0]) < -.5: turn += [t]
        if .05 < abs(m[0]) < .2 and .25 * ys < m[1] < .45 * ys and min(s[0], s[2]) > .09 and way[1] > .15: turn += [t]
    turned = len(turn)
    if turned: t = np.concatenate(turn); F[t] = F[t][:, ::-1]; N[np.unique(F[t])] *= -1; c[t] *= -1
    key = np.c_[np.round(P * 1e4), np.round(N * 20)].astype(int); W = np.unique(key, axis=0, return_inverse=True)[1].ravel(); k = W.max() + 1; S = np.zeros((k, 3))      # (points split only for the picture's sake count as one; the two sides of a fold don't)
    for q in range(3): np.add.at(S, W[F[:, q]], c)
    E = np.unique(np.sort(np.r_[W[F[:, :2]], W[F[:, 1:]], W[F[:, [2, 0]]]], axis=1), axis=0); S = unit(S); R = S * 2
    np.add.at(R, E[:, 0], S[E[:, 1]] * .5); np.add.at(R, E[:, 1], S[E[:, 0]] * .5); R = unit(R); X, M = np.zeros((k, 3)), np.zeros((k, 3)); X[W] = P; M[W] = N; top = X[:, 1].max() - .33; d = (M * S).sum(1); cloth = (X[:, 1] < top) & (np.abs(X[:, 0]) < .55)
    off = (d < .6) & cloth & (np.linalg.norm(S, axis=1) > .5); w = off.astype(float); s, m = np.zeros(k), np.zeros(k); np.add.at(s, E[:, 0], w[E[:, 1]]); np.add.at(s, E[:, 1], w[E[:, 0]]); np.add.at(m, E.ravel(), 1); w = np.where(off, 1, np.where(cloth, .5 * s / np.maximum(m, 1), 0))
    area = np.linalg.norm(c, axis=1) / 2; fc = X[W[F]].mean(1); arm = (np.abs(fc[:, 0]) > .15) & (np.abs(fc[:, 0]) < .36) & (fc[:, 1] < top) & (fc[:, 1] > top - .3); bad = off[W[F]].mean(1); print(who, f'{turned} rings facing in; {off.sum()} of {k} points off; {100 * (area * bad)[arm].sum() / area[arm].sum():.1f}% of the cloth round the armholes, {100 * (area * bad)[fc[:, 1] < top].sum() / area.sum():.1f}% of them')
    if '--try' in sys.argv: continue
    new = unit(M * (1 - w[:, None]) + R * w[:, None])[W]; keep = w[W] == 0; new[keep] = N[keep]; r = new.astype('<f4'); a = G['accessors'][at['NORMAL']]; o = 28 + n + G['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); b[o:o + r.nbytes] = r.tobytes(); a = G['accessors'][pr['indices']]; r = F.astype({5123: '<u2', 5125: '<u4'}[a['componentType']]); o = 28 + n + G['bufferViews'][a['bufferView']].get('byteOffset', 0) + a.get('byteOffset', 0); b[o:o + r.nbytes] = r.tobytes(); open(f, 'wb').write(b)
