#!/usr/bin/env python3
"""folds.py <who,...> <folder> [--mend] [--was=<folder>]: cloth that turns inside out when the arms move. A shirt's big triangles under the arm, their corners following the arm by different amounts, fold over backwards as it lifts and show as sharp bright patches (Noah's and Ethan's after pits.py).
<folder> has <who>.json, how the bones are turned in seven stances: BONES=<folder>/<who>.json node view.mjs <who> <folder> none. Counts, by stance, the triangles facing the other way from what their bones say, and their size. --was: the same with the weights of <folder>/<who>.glb, an older one, beside it.
--mend (with --was): each corner of those, one at a time, is given whichever does least harm over all the stances: its own weights, the older ones, half of each, its neighbours' all together or any one of theirs (all its doubles together, so no seam opens); harm is the cloth turned over, and cloth pulled out past half as long again (the points under raised arms that pits.py took away). --back: start from the older weights and work towards the new ones, for when the other way sticks (Noah). Corners within a centimetre of another layer (a lining, skin) are left, so nothing comes through. Nothing moves in the plain stance as it was made and no points or triangles come or go: the far-off copies are lists of the same points, so nothing else is to be made again"""
import sys, os, json, builtins, numpy as np
import load
from mend import Body, unit
from scipy.spatial import cKDTree
def turned(b, W, M, near):      # (every stance: posed points; triangles turned over)
    out = {}; F = b.F[near]; rest = np.cross(b.P[F[:, 1]] - b.P[F[:, 0]], b.P[F[:, 2]] - b.P[F[:, 0]]); rn = unit(rest); use = np.unique(F); at = np.zeros(len(b.P), int); at[use] = np.arange(len(use)); G = at[F]; H = np.c_[b.P[use], np.ones(len(use))]
    for k, m in M.items():
        T = np.einsum('vb,bij->vij', W[use], m); X = np.einsum('vij,vj->vi', T, H)[:, :3]; n = np.cross(X[G[:, 1]] - X[G[:, 0]], X[G[:, 2]] - X[G[:, 0]]); R = T[G][:, :, :3, :3].mean(1); w = unit(np.einsum('tij,tj->ti', R, rn)); a = np.linalg.norm(n, axis=1) * 5000; c = (unit(n) * w).sum(1); out[k] = (near[(c < -.05) & (a > .25)], a, c)
    return out
def told(o, near): return ' '.join(f"{k} {len(v[0])} ({sum(v[1][np.searchsorted(near, v[0])]):.0f} cm2)" for k, v in o.items() if len(v[0])) or 'none'
if __name__ == '__main__':
    who_, folder = sys.argv[1].split(','), sys.argv[2]; was = next((a[6:] for a in sys.argv if a.startswith('--was=')), None)
    for who in who_:
        b = Body(who); M = {k: np.array(v, float).reshape(-1, 4, 4).transpose(0, 2, 1) for k, v in json.load(open(f'{folder}/{who}.json')).items()}; SH = np.array(b.rig['joints']['shoulder'], float); c = b.P[b.F].mean(1); near = np.flatnonzero((np.abs(c[:, 0]) > SH[0] - .2) & (np.abs(c[:, 0]) < SH[0] + .3) & (c[:, 1] < SH[1] + .12) & (c[:, 1] > SH[1] - .45)); nb = len(M['stand'])
        full = np.zeros((len(b.P), nb)); np.add.at(full, (np.arange(len(b.P))[:, None], b.J), b.W); o = turned(b, full, M, near); print(who, 'turned over:', told(o, near))
        if was and os.path.exists(f'{was}/{who}.glb'):
            real = open; f0 = f'{was}/{who}.glb'; root = load.ROOT + f'/assets/squad/{who}_body.glb'
            builtins.open = lambda p, *a, **k: real(f0 if str(p) == root else p, *a, **k)
            try: b0 = Body(who)
            finally: builtins.open = real
            w0 = np.zeros((len(b0.P), nb)); np.add.at(w0, (np.arange(len(b0.P))[:, None], b0.J), b0.W); d, i = cKDTree(b0.P).query(b.P); print('   with the older weights:', told(turned(b, w0[i], M, near), near), '| points not where they were', int((d > .002).sum()))
            if '--mend' in sys.argv:
                F = b.F[near]; used = np.unique(F); top = b.part[near]; lay = {int(v): int(k) for v, k in zip(F.ravel(), np.repeat(top, 3))}; pu = np.array([lay[int(v)] for v in used]); pr = cKDTree(b.P[used]).query_pairs(.01, output_type='ndarray'); pr = pr[pu[pr[:, 0]] != pu[pr[:, 1]]]; shut = set(b.W0[used[np.unique(pr)]].tolist())
                KS = ('fwd', 'out', 'up', 'stand', 'walk', 'run'); HOW = np.array([2, 1, 1, .25, .5, .5]); MM = np.stack([M[k] for k in KS]); Q = b.Q; T = b.T[near]; of = {}
                for q, t in enumerate(T):
                    for v in t: of.setdefault(int(v), []).append(q)
                first = np.zeros(len(Q), int); first[b.W0] = np.arange(len(b.P)); ws = {v: full[first[v]] for v in of}; wo = {v: w0[i[first[v]]] for v in of}; was_at = d[first] < .002
                if '--back' in sys.argv: ws, wo = {v: wo[v] if was_at[v] and v not in shut else ws[v] for v in of}, ws
                rest = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]); rn = unit(rest); el = np.stack([np.linalg.norm(Q[T[:, k]] - Q[T[:, (k + 1) % 3]], axis=1) for k in range(3)], 1); H = np.c_[Q, np.ones(len(Q))]; X = {}; RR = {}
                def put(w, v): A = np.einsum('b,sbij->sij', w, MM); return A[:, :3] @ H[v], A[:, :3, :3]
                for v in of: X[v], RR[v] = put(ws[v], v)
                def harm(tr):
                    t = T[tr]; x = np.stack([[X[int(v)] for v in q] for q in t]); r = np.stack([[RR[int(v)] for v in q] for q in t]).mean(1); n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]); w = unit(np.einsum('tsij,tj->tsi', r, rn[tr])); a = np.linalg.norm(n, axis=2) * 5000; c = (unit(n) * w).sum(2); e = np.stack([np.linalg.norm(x[:, k] - x[:, (k + 1) % 3], axis=2) for k in range(3)], 2); L = el[tr][:, None]
                    return ((a * np.clip(.1 - c, 0, 1.1)) @ HOW).sum() + 2e4 * ((np.clip(e - 1.5 * L, 0, 1) ** 2).sum(2) @ HOW).sum()
                for turn in range(8):
                    bad = np.zeros(len(T)); t = np.arange(len(T)); x = np.stack([[X[int(v)] for v in q] for q in T]); r = np.stack([[RR[int(v)] for v in q] for q in T]).mean(1); n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]); w = unit(np.einsum('tsij,tj->tsi', r, rn)); a = np.linalg.norm(n, axis=2) * 5000; bad = ((a * ((unit(n) * w).sum(2) < -.05))[:, :3]).max(1) > .25
                    vs = [int(v) for v in np.unique(T[bad]) if int(v) not in shut]; n_ = 0
                    for v in vs:
                        tr = np.array(of[v]); nb_ = [int(x) for x in np.unique(T[tr]) if x != v]; g = np.array([1 / max(np.linalg.norm(Q[x] - Q[v]), 1e-3) for x in nb_]); mean = (np.array([ws[x] for x in nb_]) * g[:, None]).sum(0) / g.sum(); had = ws[v], X[v], RR[v]; best = harm(tr), had
                        for c in ([wo[v], (wo[v] + had[0]) / 2] if was_at[v] else []) + [mean, (mean + had[0]) / 2] + [ws[x] for x in nb_] + [(ws[x] + had[0]) / 2 for x in nb_]:
                            j = np.argsort(-c)[:4]; q = np.zeros(nb); q[j] = c[j] / c[j].sum(); X[v], RR[v] = put(q, v); h = harm(tr)
                            if h < best[0] * .98 - .01: best = h, (q, X[v], RR[v])
                        ws[v], X[v], RR[v] = best[1]; n_ += best[1] is not had
                    print('   turn', turn + 1, 'corners of them', len(vs), 'changed', n_, 'left alone by another layer', int(len(np.unique(T[bad])) - len(vs)))
                    if not n_: break
                on = np.flatnonzero(np.isin(b.W0, list(ws))); new = np.stack([ws[int(x)] for x in b.W0[on]]); ch = np.abs(new - full[on]).sum(1) > .004; b.bones(new[ch], on[ch]); full[on[ch]] = new[ch]; print('   mended:', told(turned(b, full, M, near), near), '| points given others', int(ch.sum()))
                if '--try' not in sys.argv: b.save('folds')
