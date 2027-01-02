#!/usr/bin/env python3
"""seams.py <who,...> <folder> [--wide=.012] [--part=.004] [--try]: a seam that comes open when the arms move, its two edges following them by different amounts (behind Aidan's arm, held out in front: 3 cm, his T-shirt showing through his jacket). <folder>/<who>.json as for folds.py (view.mjs BONES=).
Every place on an open edge round the arm whose opposite edge is nearer than --wide as it was made and goes off by more than --part in any of the stances is given half of what that edge has there, and it half of its own, four times over, so the two go together. Nothing moves as it was made; no points or triangles come or go"""
import sys, json, numpy as np
from mend import Body
opt = lambda k, d: next((float(a.split('=')[1]) for a in sys.argv if a.startswith(k + '=')), d); WIDE, PART = opt('--wide', .012), opt('--part', .004)
for who in sys.argv[1].split(','):
    b = Body(who); M = np.stack([np.array(v, float).reshape(-1, 4, 4).transpose(0, 2, 1) for v in json.load(open(f'{sys.argv[2]}/{who}.json')).values()]); nb = M.shape[1]; SH = np.array(b.rig['joints']['shoulder'], float); Q = b.Q
    E = b.open_edges(np.arange(len(b.F))); m = Q[E].mean(1); E = E[(np.abs(m[:, 0]) > SH[0] - .18) & (np.abs(m[:, 0]) < SH[0] + .12) & (m[:, 1] < SH[1] + .06) & (m[:, 1] > SH[1] - .45)]; V = np.unique(E); first = np.zeros(len(Q), int); first[b.W0] = np.arange(len(b.P)); w = {int(v): b.full(np.array([first[v]]))[0] for v in V}; w = {v: np.pad(x, (0, nb - len(x))) for v, x in w.items()}; w0 = dict(w); by = {}
    for x, y in E: by.setdefault(int(x), set()).add(int(y)); by.setdefault(int(y), set()).add(int(x))
    tie = []; d = Q[E[:, 1]] - Q[E[:, 0]]; L = (d ** 2).sum(1)
    for v in by:
        near = {v} | by[v] | {z for y in by[v] for z in by[y]}; t = np.clip(((Q[v] - Q[E[:, 0]]) * d).sum(1) / np.maximum(L, 1e-12), 0, 1); r = np.linalg.norm(Q[E[:, 0]] + d * t[:, None] - Q[v], axis=1); r[[int(x) in near and int(y) in near for x, y in E]] = 9; i = int(r.argmin())
        if r[i] < WIDE: tie.append((v, int(E[i, 0]), int(E[i, 1]), float(t[i]), float(r[i])))
    H = lambda p: np.r_[p, 1]; go = lambda u, p: np.einsum('b,sbij,j->si', u, M, H(p))[:, :3]
    def parted(T): v, x, y, t, r = T; return float((np.linalg.norm(go(w[v], Q[v]) - go(w[x] * (1 - t) + w[y] * t, Q[x] * (1 - t) + Q[y] * t), axis=1) - r).max())
    gone = [parted(T) for T in tie]; bad = [T for T, g in zip(tie, gone) if g > PART]; print(who, 'edge places', len(V), 'with another edge by them', len(tie), 'parting', len(bad), 'the most', round(1000 * max(gone, default=0)), 'mm')
    for _ in range(4):
        for v, x, y, t, r in bad:
            e = w[x] * (1 - t) + w[y] * t; a = (w[v] + e) / 2; k = a - e; q = t * t + (1 - t) ** 2; w[v] = a
            for z, s in ((x, (1 - t) / q), (y, t / q)): u = np.clip(w[z] + k * s, 0, None); w[z] = u / u.sum()
    print('   after: parting', sum(parted(T) > PART for T in tie), 'the most', round(1000 * max((parted(T) for T in tie), default=0)), 'mm')
    if '--try' in sys.argv or not bad: continue
    for v in w:
        if np.abs(w[v] - w0[v]).sum() > .004: on = np.flatnonzero(b.W0 == v); b.bones(np.repeat(w[v][None], len(on), 0), on)
    b.save('seams')
