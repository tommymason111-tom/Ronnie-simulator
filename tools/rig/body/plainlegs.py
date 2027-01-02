"""BARE LEGS AND FEET for a base body (person.py with PLAIN=1; tools/rig/plain/README.md): the made body's own legs kept whole, right down to its own feet, where person.py puts shoes and socks on;
the calves brought to the size and shape of their finished body's in the game (assets/squad/<who>_body.glb) wherever that shows them bare."""
import os, sys, numpy as np
from body import V3, smooth, lap
HERE = os.path.dirname(os.path.abspath(__file__)); N = 48
def plain(C):
    """their numbers (people.py) for a base body: no shoes, no socks, no painted calves of their own, a plain chest"""
    C = {k: v for k, v in C.items() if k not in ('sock_line', 'bare', 'knees', 'shins', 'new_calves')}      # (shins: only a leg with a tattoo keeps its original's, painted())
    C['plain'] = True; C['bare_calf'] = (C['sock_top'] + .012, C['cut_leg'] - .008) if 'sock_top' in C and not C.get('long') else None
    if 'trunk' not in C: C['long'] = True
    import plain_builds; return plain_builds.apply(C)
def painted(C):
    """what of their original's legs is laid over the new ones: a tattoo, and nothing else (the light and shade round a knee has its sock's edge and its shorts' shadow in it)"""
    s = C.get('shins') or {}; ink = {k: s[k] for k in 'lr' if s.get(k, {}).get('ink')}; C = {k: v for k, v in C.items() if k != 'shins'}
    return dict(C, shins=dict({k: v for k, v in s.items() if k not in ('l', 'r')}, **{k: ink.get(k, dict(much=0., relief=0.)) for k in 'lr'})) if ink else C
def dots(P, F, gap=.003):
    T = P[F]; n = np.maximum(1, np.ceil(np.max([np.linalg.norm(T[:, i] - T[:, i - 1], axis=1) for i in range(3)], 0) / gap).astype(int)); out = []
    for k in np.unique(n): i, j = np.meshgrid(range(k + 1), range(k + 1)); q = (i + j) <= k; a, b = i[q] / k, j[q] / k; t = T[n == k]; out.append((t[:, None, 0] * (1 - a - b)[None, :, None] + t[:, None, 1] * a[None, :, None] + t[:, None, 2] * b[None, :, None]).reshape(-1, 3))
    return np.concatenate(out)
def rounds(X, axis, ys):
    """how far out the skin is from the leg's own line, at each height and all the way round"""
    from scipy.ndimage import gaussian_filter
    c = axis(X[:, 1]); d = X - c; an = ((np.arctan2(d[:, 0], d[:, 2]) / (2 * np.pi)) * N).round().astype(int) % N; r = np.hypot(d[:, 0], d[:, 2]); iy = np.round((X[:, 1] - ys[0]) / (ys[1] - ys[0])).astype(int); ok = (iy >= 0) & (iy < len(ys)) & (r < .12); s, n = np.zeros((len(ys), N)), np.zeros((len(ys), N)); np.add.at(s, (iy[ok], an[ok]), r[ok]); np.add.at(n, (iy[ok], an[ok]), 1)
    f = lambda a: gaussian_filter(a, (1.5, 1.2), mode=('nearest', 'wrap')); return f(s) / np.maximum(f(n), 1e-6)
def finished(who):
    sys.path.insert(0, HERE + '/../newbody'); import mend; return mend.Body(who)
def legs(b, C, log=print):
    import whole as W2; maps, el, a = {}, None, None
    for sd, q in (('l', 1), ('r', -1)): maps[sd], el, a = W2.forearm(C, q)
    P = b['P'].copy(); own = C.get('bare_calf')
    if own:
        g = finished(C['who']); lo, hi = own; ys = np.arange(lo, hi, .004); arm = b['W'][:, W2.ARMCOLS].sum(1)
        for sd, q in (('l', 1), ('r', -1)):
            an, kn = C['ankle'] * [q, 1, 1], C['knee'] * [q, 1, 1]; ax = lambda y: np.stack([np.interp(y, [an[1], kn[1]], [an[0], kn[0]]), y, np.interp(y, [an[1], kn[1]], [an[2], kn[2]])], 1)
            side = lambda X, F: F[(X[F][:, :, 0] * q > .004).all(1) & (X[F][:, :, 1].max(1) > lo - .01) & (X[F][:, :, 1].min(1) < hi + .01)]
            rt, rb = rounds(dots(g.P, side(g.P, g.F)), ax, ys), rounds(dots(P, side(P, b['F'])), ax, ys); k = rt / rb; mine = sum(b['W'][:, W2.AT[f'{n}_{sd}']] - b['W'][:, W2.AT[f'{n}_{"r" if sd == "l" else "l"}']] for n in ('thigh', 'thigh_twist', 'shin', 'foot')); v = np.flatnonzero((mine > .02) & (P[:, 1] < hi + .20) & (arm < .02))      # (whose leg it is by its bones: two thighs that touch aren't told apart by where they are)
            d = P[v] - ax(P[v][:, 1]); t = (np.arctan2(d[:, 0], d[:, 2]) / (2 * np.pi) * N) % N; i = np.clip((P[v][:, 1] - lo) / .004, 0, len(ys) - 1.001)
            i0, t0 = i.astype(int), t.astype(int) % N; fi, ft = i - i0, t - np.floor(t); K = (k[i0, t0] * (1 - ft) + k[i0, (t0 + 1) % N] * ft) * (1 - fi) + (k[i0 + 1, t0] * (1 - ft) + k[i0 + 1, (t0 + 1) % N] * ft) * fi; y = P[v][:, 1]; m = smooth(mine[v] / .5) * smooth((y - an[1] + .005) / max(lo - an[1], .03)) * (1 - smooth((y - hi) / .18)); K = 1 + (K - 1) * m; P[v] += d * [1, 0, 1] * (K - 1)[:, None]
            log(f'calf {sd}: {100 * (rt.mean() - rb.mean()):.1f} cm wider than the made one, {100 * np.abs(k - 1).max():.0f}% at most')
        L = lap(len(P), b['F']); w = .4 * smooth((.62 - P[:, 1]) / .05) * smooth((P[:, 1] - .11) / .03)
        for _ in range(4): P = P + w[:, None] * (L @ P)
    # (the soles on the floor: what's under the ankle joint stretched or squeezed to fit)
    for q in (1, -1):
        y0 = C['ankle'][1]; v = (P[:, 0] * q > 0) & (P[:, 1] < y0); low = P[v, 1].min(); P[v, 1] = y0 - (y0 - P[v, 1]) * y0 / (y0 - low); log(f'foot {"l" if q > 0 else "r"}: sole was {1000 * low:.0f} mm off the floor; {100 * np.ptp(P[v & (P[:, 1] < .05), 2]):.1f} cm long')
    return dict(b, P=P), maps, el, a
