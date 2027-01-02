#!/usr/bin/env python3
"""raised.py <who,...> <folder> [--much=1] [--try]: WITH THEIR ARMS UP THE NEW BODIES HAVE TODAY'S SHOULDERS (the owner, 2 January 2027, of arms_up.jpg: "the today for arms up looks closer to what i want"). <folder>/<who>_raised.json (raised.mjs) is both bodies as the game draws them, arms up four ways. Each point round the
new one's shoulder is to go where the same place on today's goes; each patch's own "as the arm goes up" (rig bones' p.up, js/rig.js k.risen) is worked out to take it there. Numbers in the rig only: nothing with the arms level or lower. The up numbers are made afresh each time from what the body stands at in the json, so: raised.mjs again after it, before doing it again"""
import sys, json, numpy as np
import mend, lift
from scipy.spatial import cKDTree
opt = lambda k, d: next((float(a.split('=')[1]) for a in sys.argv if a.startswith(k + '=')), d); MUCH, EVEN, KEEP, FAR = opt('--much', 1), opt('--even', 1), opt('--keep', .02), opt('--far', .3); SOFT = opt('--soft', .05); ss = lift.ss
def read(o): return np.array(o['P']).reshape(-1, 3), np.array(o['J'], int).reshape(-1, 4), np.array(o['W']).reshape(-1, 4), [np.array(w).reshape(-1, 4, 4).transpose(0, 2, 1) for w in o['ways']]
def grid(P, s):      # (each place's share of every other's move, by how far apart they are; every spot counted once however many points it has)
    from scipy.sparse import csr_matrix, diags
    t = cKDTree(P); crowd = np.array([len(a) for a in t.query_ball_point(P, .01)]); M = cKDTree(P).sparse_distance_matrix(t, 2.2 * s, output_type='coo_matrix'); K = csr_matrix((np.exp(-(M.data / s) ** 2) / crowd[M.col], (M.row, M.col)), shape=M.shape); return diags(1 / np.asarray(K.sum(1)).ravel()) @ K
def face(P, F): n = np.zeros_like(P); c = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(n, F[:, i], c) for i in range(3)]; return mend.unit(n)
for who in sys.argv[1].split(','):
    b = mend.Body(who); d = json.load(open(f'{sys.argv[2]}/{who}_raised.json')); Po, Jo, Wo, Mo = read(d['0']); Pn, Jn, Wn, Mn = read(d['1']); names = d['1']['names']; B = b.rig['bones']; nd = next(i for i, x in enumerate(B) if x.get('c')); heads = np.array([q['head'] for q in B]); say = []; old = mend.Body(who, who + '_rig'); FO = old.F; sh0 = np.array(b.rig['joints']['shoulder'], float)
    assert [q['name'] for q in B] == names[:len(B)] and abs(Pn - b.P).max() < 1e-3
    for side, x in (('l', 1), ('r', -1)):
        sh = sh0 * [x, 1, 1]; r = np.linalg.norm(b.P - sh, axis=1); k = ss(FAR, FAR - .12, r) * ss(.02, .08, b.P[:, 0] * x); pts = np.flatnonzero(k > .001); near = (heads[:, 0] * x > .04) & (np.linalg.norm(heads - sh, axis=1) < FAR + .05)
        up = names.index('upperarm_' + side); base, lifts = [], []
        for M in Mn:      # (each move without what "up" does in it now)
            f = max(0., M[up][1, 0] * x) ** 2; M = M.copy(); lifts.append(f)
            for j, q in enumerate(B):
                u = (q.get('p') or {}).get('up')
                if u and u[0] == side: M[j][:3, 3] -= f * M[j][:3, :3] @ np.array(u[1:])
            base.append(M)
        U = {j: (np.array(B[j]['p']['up'][1:], float) if (B[j].get('p') or {}).get('up', [''])[0] == side else np.zeros(3)) for j in np.flatnonzero(near)}; far = []; S = grid(b.P[pts], SOFT)
        for turn in range(7):
            give = {}; fs = []
            for M0, Mt, f in zip(base, Mo, lifts):
                M = M0.copy()
                for j, u in U.items(): M[j][:3, 3] += f * M[j][:3, :3] @ u
                P = lift.moved(b, M); N = face(P, b.F); T = np.einsum('pk,pkij,pj->pi', Wo, Mt[Jo], np.c_[Po, np.ones(len(Po))])[:, :3]; Nt = face(T, FO); q = P[pts]; on = (T[:, 0] * x > -.02) & (np.linalg.norm(T - sh, axis=1) < FAR + .2); T, Nt = T[on], Nt[on]
                # the nearest of today's shirt facing the same way, along its own face only; each place goes as all of it within a hand's width does, sleeve and arm together, so nothing crumples or tears
                dd, i = cKDTree(np.c_[T, Nt * .08]).query(np.c_[q, N[pts] * .08], 4); w = 1 / (dd + .004); w /= w.sum(1, keepdims=True); to = (T[i] * w[..., None]).sum(1) - q; n = mend.unit((Nt[i] * w[..., None]).sum(1)); far1 = (to * n).sum(1); good = ((n * N[pts]).sum(1) > .4) & (np.linalg.norm(to, axis=1) < .12)
                g = good.astype(float); d1 = S @ (n * (far1 * g)[:, None]) / (S @ g + .15)[:, None]; D = np.zeros_like(P); D[pts] = d1 * k[pts, None] * MUCH; fs.append(np.median(np.abs(far1[good & (k[pts] > .5)])))
                lift.solve(b, M, nd, D, near, 'up', side, KEEP, EVEN, give)
            far.append(np.mean(fs))
            if turn < 6:
                for j, L in give.items(): U[j] = U[j] + np.mean(L, 0)
        for j, q in enumerate(B):
            p = dict(q.get('p') or {})
            if p.get('up', [''])[0] == side: p.pop('up')
            if j in U and np.linalg.norm(U[j]) > .0025 and B[j].get('c') and B[j].get('kind') not in ('finger', 'face') and 'up' not in p: p['up'] = [side, *(round(float(a), 3) or 0 for a in U[j])]
            if p or 'p' in q: q['p'] = p
        say.append(f'{side}: off today\'s by {1000 * far[0]:.0f} -> {1000 * far[-1]:.0f} mm, {1000 * max(np.linalg.norm(u) for u in U.values()):.0f} mm at most')
    print(who, '; '.join(say))
    if '--try' not in sys.argv: b.save('raised')
