#!/usr/bin/env python3
"""ends.py <who,...> [--try] [--only=sleeve,hem,leg]: every end of cloth (sleeves, a shirt's bottom, shorts' legs) on one smooth line all the way round, on a finished assets/squad/<who>_body.glb. edges.py did it only where an end's points made one closed loop, so a notch or a spike in it, or an end turned in and closed by a ring of its own, stayed. Here it's by the angle round the limb: how far the cloth comes down at each angle, the smooth line through that (notches and spikes left out of it), and everything within 4 cm goes along by the difference, less and less: outside, inside and ring alike, so nothing comes apart. Skin's never moved"""
import sys, numpy as np
import mend
from mend import Body, unit
REACH, MOST, B = .045, .03, 360
def smooth(x, e, wide, turns=6):      # (a straight line through the near ones at each angle, the odd ones out counting for nothing)
    ok = np.isfinite(e); o = np.full(B, np.nan); a = np.arange(B); w0 = np.ones(B)
    for _ in range(turns):
        for i in a:
            d = (a - i + B // 2) % B - B // 2; w = np.exp(-(d / wide) ** 2 / 2) * ok * w0
            if (w > .05).sum() < 6: continue
            m = np.vander(d.astype(float), 3); q = ok; A = (m[q] * w[q, None]).T @ m[q] + np.diag([1e-3, 1e-6, 1e-9]); o[i] = np.linalg.solve(A, (m[q] * w[q, None]).T @ e[q])[2]
        r = np.where(ok, e - o, 0); s = max(.0012, 1.5 * np.median(np.abs(r[ok]))); w0 = 1 / (1 + (r / s) ** 2) ** 2
    return o
def end(b, tri, c, axis, wide, tell, rings=None, far=None, push=.8):
    """tri: the cloth's triangles; rings: those of the ring that closes it; c: a point on the limb's middle; axis: the way the cloth ends"""
    axis = np.array(axis, float); u = np.cross(axis, [0, 0, 1.]) if abs(axis[2]) < .9 else np.array([1., 0, 0]); u = unit(u); v = np.cross(axis, u); P = b.P; g = gr = None; out = []
    def at(p): d = p - c; x, y = d @ u, d @ v; return d @ axis, np.degrees(np.arctan2(y, x)) % 360, np.hypot(x, y)
    F = b.F[tri]; nn = unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); mm = P[F].mean(1) - c; mm -= np.outer(mm @ axis, axis); F = F[(nn * unit(mm)).sum(1) > .25]; E = np.full(B, -9.); R = np.full(B, np.nan); S = np.linspace(0, 1, 25)
    for i, j in ((0, 1), (1, 2), (2, 0)):      # (how far down the outside of it comes at each angle, along every side of every triangle)
        q = P[F[:, i], None] * (1 - S[:, None]) + P[F[:, j], None] * S[:, None]; s, th, r = at(q.reshape(-1, 3)); k = (th * B / 360).astype(int) % B
        o = np.argsort(s); k, s, r = k[o], s[o], r[o]; up = s > E[k]; np.maximum.at(E, k, s); R[k[up]] = r[up]
    med = np.median(E[E > -9]); E[E < med - (far or .05)] = np.nan
    if np.isfinite(E).sum() < 90: print('   ', tell, 'not an end'); return None
    g = smooth(None, E, wide); gr = smooth(None, np.where(np.isfinite(E), R, np.nan), wide * .8); D = g - E; D[~np.isfinite(D)] = 0; big = np.abs(D) > MOST; D[big] = 0; DR = gr - R; DR[~np.isfinite(DR) | big] = 0; DR = np.clip(DR, -.012, .012) * push      # (and how far round it is at the very end)
    for t in (tri, rings):      # (the ring goes along, and never past the edge)
        if t is None or not len(t): continue
        pts = np.unique(b.F[t]); s, th, r = at(P[pts]); k0 = th * B / 360; i0 = np.floor(k0).astype(int) % B; i1 = (i0 + 1) % B; f = k0 % 1; val = lambda Z: Z[i0] * (1 - f) + Z[i1] * f
        up = np.clip(1 - (val(np.where(np.isfinite(E), E, med)) - s) / REACH, 0, 1); up = up * up * (3 - 2 * up); o = (P[pts] - c) - np.outer((P[pts] - c) @ axis, axis); dz = val(D) * up
        lim = val(np.where(np.isfinite(g), g, med)) - (.0005 if t is rings else 0); dz = np.where((s + dz > lim) & (up > .5), np.maximum(lim - s, -MOST), dz)
        out.append((pts, np.outer(dz, axis) + unit(o) * (val(DR) * up)[:, None], up))
    print(f"    {tell}: {1000 * np.sqrt(np.nanmean(D ** 2)):.1f} mm middling, {1000 * np.abs(D).max():.0f} most along; {1000 * np.sqrt(np.mean(DR ** 2)):.1f} round; {len(out[0][0])} points")
    return [np.concatenate(x) for x in zip(*out)]
def garments(b):
    """[name, triangles, a point in the middle, the way it ends, how wide it's smoothed]"""
    sh, top = b.rig['joints']['shoulder'] if 'shoulder' in b.rig['joints'] else None, b.P[:, 1].max(); m = b.P[b.F].mean(1); skinny = b.col(); out = []; n = np.bincount(b.part); Y = sh[1]
    lo, hi = np.full((len(n), 3), 9.), np.full((len(n), 3), -9.); [np.minimum.at(lo, b.part, b.P[b.F[:, k]]) for k in range(3)]; [np.maximum.at(hi, b.part, b.P[b.F[:, k]]) for k in range(3)]
    size = hi - lo; side = np.maximum(lo[:, 0], -hi[:, 0]); reach = np.maximum(hi[:, 0], -lo[:, 0]); tops = [i for i in range(len(n)) if n[i] > 250 and (side[i] < .05 or reach[i] < .7) and reach[i] > .2 and hi[i, 1] > Y - .1 and lo[i, 1] > .3 * top and hi[i, 1] < .92 * top]; low = [i for i in range(len(n)) if n[i] > 900 and size[i, 0] > .25 and hi[i, 1] < .68 * top and lo[i, 1] < .45 * top]
    return tops, low, lo, hi, n
if __name__ == '__main__':
    only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), None)
    for who in sys.argv[1].split(','):
        b = Body(who); tops, low, lo, hi, n = garments(b); print(who, 'tops', [(i, int(n[i]), lo[i].round(2).tolist(), hi[i].round(2).tolist()) for i in tops], 'low', [(i, int(n[i]), lo[i].round(2).tolist(), hi[i].round(2).tolist()) for i in low]) if '-v' in sys.argv else print(who); m = b.P[b.F].mean(1); M = np.zeros_like(b.P); UP = np.zeros(len(b.P)); SH = b.rig['joints']['shoulder']; h = b.P[:, 1].max()
        col = b.col(); skin = (col[:, 0] - col[:, 2] > 45) & (col[:, 0] > 110) if who != 'alfie' else np.zeros(len(col), bool)
        def do(name, tri, c, ax, wide, **kw):
            if only and name.split()[0] not in only: return
            r = end(b, tri, np.array(c), ax, wide, name, **kw)
            if r: p, mv, up = r; k = np.linalg.norm(mv, axis=1) > np.linalg.norm(M[p], axis=1); M[p[k]] = mv[k]; UP[p] = np.maximum(UP[p], up)
        mine = lambda ring: np.isin(b.part, ring)
        for i in tops:
            for s in (1, -1):
                x = max(hi[i, 0], -lo[i, 0]) if s > 0 else -lo[i, 0]; x = hi[i, 0] if s > 0 else -lo[i, 0]
                if x < SH[0] + .03: continue
                band = lambda q: (m[q, 0] * s > x - .06)
                rings = [j for j in range(len(n)) if j != i and 20 <= n[j] <= 400 and (lo[j, 0] if s > 0 else -hi[j, 0]) > x - .13 and (hi[j, 0] if s > 0 else -lo[j, 0]) < x + .01 and min((hi - lo)[j, 1:]) > .06]; q = np.flatnonzero((b.part == i) & (m[:, 0] * s > x - .09)); e = np.unique(b.F[q][m[q, 0] * s > x - .03]); c = [s * x, *((b.P[e, 1:].min(0) + b.P[e, 1:].max(0)) / 2)]
                do(f"sleeve {'lr'[s < 0]} ({len(rings)} rings)", np.flatnonzero((b.part == i) & (m[:, 0] * s > x - .13)), c, [s, 0, 0], 22, rings=np.flatnonzero(mine(rings) & (m[:, 0] * s > x - .13)))
            if max(lo[i, 0], -hi[i, 0]) > -.05: continue
            e = np.unique(b.F[(b.part == i)]); e = e[(b.P[e, 1] < lo[i, 1] + .06) & (np.abs(b.P[e, 0]) < SH[0] + .15)]; c = [0, lo[i, 1], (b.P[e, 2].min() + b.P[e, 2].max()) / 2]
            do('hem', np.flatnonzero((b.part == i) & (m[:, 1] < lo[i, 1] + .12) & (np.abs(m[:, 0]) < SH[0] + .2)), c, [0, -1, 0], 14, push=.4)
        for i in low:
            if lo[i, 1] < .16 * h and '--long' not in sys.argv: continue      # (trousers: only when asked)
            for s in (1, -1):
                rings = [j for j in range(len(n)) if j != i and 20 <= n[j] <= 400 and lo[j, 1] > lo[i, 1] - .01 and lo[j, 1] < lo[i, 1] + .1 and (lo[j, 0] + hi[j, 0]) * s > .05 and (hi - lo)[j, 0] > .09]; q = (b.part == i) & (m[:, 0] * s > 0) & (m[:, 1] < lo[i, 1] + .13); e = np.unique(b.F[q & (m[:, 1] < lo[i, 1] + .03)]); c = [(b.P[e, 0].min() + b.P[e, 0].max()) / 2, lo[i, 1], (b.P[e, 2].min() + b.P[e, 2].max()) / 2]
                do(f"leg {'lr'[s < 0]} ({len(rings)} rings)", np.flatnonzero(q), c, [0, -1, 0], 22, rings=np.flatnonzero(mine(rings) & (m[:, 0] * s > 0)))
        # (one place, one move)
        big = np.zeros((len(b.Q), 3)); o = np.argsort(np.linalg.norm(M, axis=1)); big[b.W0[o]] = M[o]; b.P += big[b.W0]; go = np.linalg.norm(big[b.W0], axis=1) > .0015; print('   moved', int((np.linalg.norm(M, axis=1) > 1e-4).sum()), 'points')
        if '--try' in sys.argv: continue
        b.normals(go); b.save('ends')
