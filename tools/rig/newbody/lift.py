#!/usr/bin/env python3
"""lift.py <who,...|all> [--much=1] [--ribs=.2] [--try]: ARMS UP, THE SHOULDER DOESN'T SWELL (the owner, 2 January 2027, with photos: a shirt runs straight from the ribs to the arm). The body is posed with its arms up by the game's own sums (js/rig.js syncSkin), what stands out past a straight line from the ribs
(--ribs below the joint) to the sleeve is measured height by height, and each patch's own "drawn in as the arm goes up" (rig bones' p.up, js/rig.js k.risen) is worked out to bring it back. Numbers in the rig only: no point, share or picture changes, nothing at all with the arms level or lower, no arm or hand ever. Safe to run twice"""
import sys, json, numpy as np
import mend, bones as BN
from scipy.sparse import coo_matrix, vstack, identity, csr_matrix
from scipy.sparse.linalg import lsqr
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
opt = lambda k, d: next((float(a.split('=')[1]) for a in sys.argv if a.startswith(k + '=')), d); MUCH, RIBS, WIDE = opt('--much', 1), opt('--ribs', .2), opt('--wide', .04); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); ALL = 'ronnie,tommy,chloe,lewis,noah,ethan,connor,dylan,alfie,aidanw,ben,harry,ian,aidan,oliver,joe'
WAYS = [(78, 0, 0), None, (74, 18, -20), (80, -6, 25)]      # (how people put their arms up: straight; as the game's own raised arms are (None: read off it); a bit forward, a bit round each way. up, forward, rolled)
AHEAD = [('y', 90, 0), ('y', 80, 30), ('y', 84, -25)]      # (and out in front of them: how far round, rolled)
def posed(b, side, way=WAYS[0], key='up'):      # (every patch's move with that arm turned about the shoulder; and the points)
    from scipy.spatial.transform import Rotation as Q
    B = b.rig['bones']; nd = next(i for i, x in enumerate(B) if x.get('c')); names = [x['name'] for x in B[:nd]]; x = 1 if side == 'l' else -1; sh = np.array(b.rig['joints']['shoulder'], float) * [x, 1, 1]; R = (Q.from_euler('y', -way[1] * x, degrees=True) * Q.from_euler('x', way[2], degrees=True) if way and way[0] == 'y' else Q.from_quat([-.0125, .106 * x, .644 * x, .7575]) if way is None else Q.from_euler('ZYX', [way[0] * x, 0, 0], degrees=True) if not way[1] and not way[2] else Q.from_euler('x', way[1], degrees=True) * Q.from_euler('z', way[0] * x, degrees=True) * Q.from_euler('x', way[2], degrees=True)).as_matrix(); lift_ = max(0., R[1, 0] * x) ** 2; fore_ = max(0., R[2, 0] * x) ** 3; M = np.tile(np.eye(4), (len(B), 1, 1))
    for n in ('upperarm_', 'forearm_', 'hand_', 'upperarm_twist_', 'forearm_twist_'):
        if n + side in names: m = M[names.index(n + side)]; m[:3, :3] = R; m[:3, 3] = sh - R @ sh
    for i, q in enumerate(B[:nd]):      # (the fingers and anything else that hangs off the arm)
        p = q
        while p.get('parent') and p['name'] not in (f'upperarm_{side}', f'forearm_{side}', f'hand_{side}'): p = B[names.index(p['parent'])] if p['parent'] in names else {}
        if p.get('name') in (f'upperarm_{side}', f'forearm_{side}', f'hand_{side}'): M[i] = M[names.index('upperarm_' + side)]
    C = np.zeros((len(B) - nd, nd))
    for i, q in enumerate(B[nd:]):
        for j, w in (q.get('c') or []): C[i, j] = w
    C[C.sum(1) < 1e-6, 0] = 1; C /= C.sum(1, keepdims=True); M[nd:] = BN.blend(C, np.array([BN.dq(m) for m in M[:nd]]))
    for i, q in enumerate(B[nd:]):
        for kk, g in (('up', lift_), ('in', fore_)):
            u = (q.get('p') or {}).get(kk)
            if u and u[0] == side: M[nd + i][:3, 3] += M[nd + i][:3, :3] @ np.array(u[1:]) * g
    return M, nd, sh
def moved(b, M): h = np.c_[b.P, np.ones(len(b.P))]; return np.einsum('pk,pkij,pj->pi', b.W, M[b.J], h)[:, :3]
def solve(b, M, nd, D, near, key, side, keep=.02, even=.35, give=None):      # (each patch's own share of D, evened with the patches beside it)
    B = b.rig['bones']; heads = np.array([q['head'] for q in B]); use = np.array([i for i in range(nd, len(B)) if B[i].get('kind') != 'finger' and B[i].get('kind') != 'face' and near[i]]); at = np.full(len(B), -1); at[use] = np.arange(len(use)); pts = np.flatnonzero((np.linalg.norm(D, axis=1) > 1e-4) | ((at[b.J] >= 0) & (b.W > .05)).any(1))
    r, c = np.nonzero(at[b.J[pts]] >= 0); A = coo_matrix((b.W[pts][r, c], (r, at[b.J[pts][r, c]])), shape=(len(pts), len(use))).tocsr(); t = cKDTree(heads[use]); d, n = t.query(heads[use], min(7, len(use))); i = np.repeat(np.arange(len(use)), n.shape[1] - 1); j = n[:, 1:].ravel(); w = np.sqrt(len(pts) / len(use)) * even * np.exp(-(d[:, 1:].ravel() / .05) ** 2); L = coo_matrix((np.r_[w, -w], (np.r_[np.arange(len(i)), np.arange(len(i))], np.r_[i, j])), shape=(len(i), len(use))).tocsr()
    K = vstack([A, L, identity(len(use)) * np.sqrt(len(pts) / len(use)) * keep]).tocsr(); U = np.array([lsqr(K, np.r_[D[pts, a], np.zeros(K.shape[0] - len(pts))])[0] for a in range(3)]).T; most = 0
    if give is not None:
        for q, k in enumerate(use): give.setdefault(k, []).append(M[k][:3, :3].T @ U[q])
        return len(use), 0
    for q, k in enumerate(use):
        p = dict(B[k].get('p') or {}); old = np.array(p[key][1:]) if key in p and p[key][0] == side else np.zeros(3); v = old + M[k][:3, :3].T @ U[q]
        if np.linalg.norm(v) < 5e-4: p.pop(key, None) if key in p and p[key][0] == side else None
        elif key in p and p[key][0] != side: continue
        else: p[key] = [side, *(round(float(a), 4) for a in v)]
        B[k]['p'] = p; most = max(most, np.linalg.norm(v))
    return len(use), most
def smooth(b, P, k, turns=60):      # (the same surface with its crumples ironed out, where k says, each piece of cloth along itself only: where each point should go)
    n = len(b.Q); q = np.zeros((n, 3)); q[b.W0] = P; w = np.zeros(n); np.maximum.at(w, b.W0, k); t = b.W0[b.F]; e = np.unique(np.sort(np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]], 1), axis=0); e = e[e[:, 0] != e[:, 1]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]; o = q.copy()
    for i in range(turns): q += (w * (.6 if i % 2 == 0 else -.62))[:, None] * ((A @ q) / d - q) if i < turns * .7 else (w * .5)[:, None] * ((A @ q) / d - q)
    return (q - o)[b.W0]
def outline(x, y, ys, w=.012): return gaussian_filter1d(np.array([np.percentile(x[np.abs(y - q) < w], 99.5) if (np.abs(y - q) < w).sum() > 6 else np.nan for q in ys]), 1.2, mode='nearest')
ONLY = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), ['up', 'in'])
if __name__ == '__main__':
    for who in (ALL if sys.argv[1] == 'all' else sys.argv[1]).split(','):
        b = mend.Body(who); say = []; heads = np.array([q['head'] for q in b.rig['bones']])
        for side, key, ways in [(s, *k) for k in (('up', WAYS), ('in', AHEAD)) for s in 'lr' if k[0] in ONLY]:
            x = 1 if side == 'l' else -1; was, now = [], []; n = 0
            def see(way):      # (that raise: everybody's points, their outline, and the straight line it should keep to)
                M, nd, sh = posed(b, side, way); P = moved(b, M); X = P[:, 0] * x; ys = np.arange(sh[1] - .34, sh[1] + .3, .01); on = (X > .02) & (X < .6); O = outline(X[on], P[on, 1], ys); f = lambda y: np.interp(y, ys, O); yr, ya = sh[1] - RIBS, sh[1] + .15; xr, xa = min(f(yr), np.nanmin(O[(ys > yr - .06) & (ys < yr + .03)])), np.nanmedian(O[(ys > ya - .02) & (ys < ya + .04)])
                if key == 'in':      # (no wider than the arm is thick, and from there straight down to the ribs; what's further down the arm isn't looked at)
                    on &= P[:, 2] < sh[2] + .1; O = outline(X[on], P[on, 1], ys); ya = sh[1] - .05; w = min(float(np.nanmax(O[(ys > ya) & (ys < ya + .1)])), abs(sh[0]) + WIDE); f = lambda y: np.interp(y, ys, O); xr = min(f(yr), w); return M, nd, sh, P, X, ys, on, O, yr, ya, lambda y: np.interp(y, [yr - .05, yr, ya, ya + .12, ya + .2], [9, xr, w, w, 9])
                return M, nd, sh, P, X, ys, on, O, yr, ya, lambda y: np.interp(y, [yr - .1, yr, ya, ya + .1], [9, xr, xa, 9])
            for turn in range(6) if key == 'up' else (3, 4):      # (out in front: once, two thirds of the way, or there's a step between the sleeve and the back)
                give = {}
                for way in ways:
                    M, nd, sh, P, X, ys, on, O, yr, ya, line = see(way); near = (heads[:, 0] * x > .05) & (np.abs(heads[:, 1] - sh[1]) < .36) & (heads[:, 0] * x < abs(sh[0]) + .24)
                    if len(was) < len(ways): was.append(float(np.nanmax(O - line(ys))))
                    if turn < 4:      # (what stands out past it goes back to it, and a dent comes out to it)
                        x0 = .45 * line(ys); G = np.where(O > line(ys), (line(ys) - x0) / np.maximum(O - x0, .01), 1); dent = (key == 'up') & (ys > yr) & (ys < ya) & (O < line(ys)); G = np.where(dent, np.clip((np.maximum(line(ys) - .004, O) - x0) / np.maximum(O - x0, .03), 1, 1.35), G); G = gaussian_filter1d(np.nan_to_num(G, nan=1), 1.2, mode='nearest'); gy, xy = np.interp(P[:, 1], ys, G), np.interp(P[:, 1], ys, np.minimum(x0, .5)); D = np.zeros_like(P); k = on & (X > xy); D[k, 0] = -x * ((X - xy) * (1 - gy))[k] * (MUCH if key == 'up' else .65 * MUCH) * (ss(.13, .06, P[k, 2] - sh[2]) if key == 'in' else 1); n, _ = solve(b, M, nd, D, near, key, side, give=give)
                    else: k = (ss(.14, .07, P[:, 2] - sh[2]) if key == 'in' else 1) * ss(.05, .12, X) * ss(.26, .18, sh[1] - P[:, 1]) * ss(.2, .12, P[:, 1] - sh[1]); n, _ = solve(b, M, nd, smooth(b, P, k), near, key, side, .04, .35, give)      # (then the crumples: round the sleeve and the armpit)
                most = 0
                for k, L in give.items():      # (the middle of what each raise asks for)
                    p = dict(b.rig['bones'][k].get('p') or {}); u = p.get(key)
                    if u and u[0] != side: continue
                    v = (np.array(u[1:]) if u else 0) + np.mean(L, 0); most = max(most, np.linalg.norm(v)); p.pop(key, None)
                    if np.linalg.norm(v) > 5e-4: p[key] = [side, *(round(float(a), 4) for a in v)]
                    b.rig['bones'][k]['p'] = p
            for way in ways: *_, ys, on, O, yr, ya, line = see(way); now.append(float(np.nanmax(O - line(ys))))
            say.append(f"{key} {side}: stood out {'/'.join(f'{1000 * a:.0f}' for a in was)} -> {'/'.join(f'{1000 * a:.0f}' for a in now)} mm, {1000 * most:.0f} mm at most")
        print(who, '; '.join(say))
        for q in b.rig['bones']:      # (written short, to the millimetre: Noah's had got 7 KB bigger to download than today's)
            for kk in ('up', 'in'):
                u = (q.get('p') or {}).get(kk)
                if u: v = [round(float(a), 3) or 0 for a in u[1:]]; q['p'].pop(kk); q['p'].update({kk: [u[0], *v]} if np.linalg.norm(v) > .0025 else {})
            for kk in ('n', 'head'):
                if kk in q: q[kk] = [int(a) if a == int(a) else a for a in q[kk]]
            if q.get('kind') and q['kind'] not in ('finger', 'face') and not any(a in q['name'] for a in ('hand', 'finger', 'palm', 'wrist', 'thumb')): q['head'] = [round(a, 4) or 0 for a in q['head']]
            if 'n' in q and q.get('kind') != 'finger': q['n'] = [round(a, 3) or 0 for a in q['n']]
        if '--try' not in sys.argv: b.save('lift')
