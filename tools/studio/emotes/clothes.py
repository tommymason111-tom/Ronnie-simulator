# A PLAIN T-SHIRT AND LOOSE SHORTS for the new body: python3 clothes.py <folder made by body.py>  ->  <folder>/clothes.json
# Each is a skin a finger's width off his own (a field of distances round him, smoothed until nothing of the body's detail is left, hung straight down from the chest and the
# hips as cloth does), cut at the neck, the sleeves, the hem, the waist and the legs, and moved by the same bones. `hide`: the body's triangles under them, not drawn while he
# has them on, so nothing can show through.
import sys, os, json, base64, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/../walk']
from glb import load
from body import head, attr
VOX = .007

def nets(f, lo):
    """the surface f = 0 of a grid of distances (inside < 0), as points and triangles (naive surface nets)"""
    s = f < 0; n = np.array(f.shape); C = np.stack(np.meshgrid([0, 1], [0, 1], [0, 1], indexing='ij'), -1).reshape(-1, 3); c = n - 1; base = np.stack(np.meshgrid(*[np.arange(k) for k in c], indexing='ij'), -1).reshape(-1, 3)
    val = np.stack([f[tuple((base + k).T)] for k in C], 1); ins = (val < 0).sum(1); on = (ins > 0) & (ins < 8); cell = base[on]; val = val[on]; at = np.full(c, -1); at[tuple(cell.T)] = np.arange(len(cell)); acc = np.zeros((len(cell), 3)); cnt = np.zeros(len(cell))
    for a in range(8):
        for b in range(a + 1, 8):
            if np.abs(C[a] - C[b]).sum() != 1: continue
            x, y = val[:, a], val[:, b]; m = (x < 0) != (y < 0); t = x[m] / (x[m] - y[m]); acc[m] += C[a] + (C[b] - C[a]) * t[:, None]; cnt[m] += 1
    P = lo + (cell + acc / cnt[:, None]) * VOX; tris = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; e = np.zeros(3, int); e[ax] = 1; sl0 = tuple(slice(0, -1) if k == ax else slice(1, -1) for k in range(3)); sl1 = tuple(slice(1, None) if k == ax else slice(1, -1) for k in range(3)); A, B = s[sl0], s[sl1]
        for flip, m in ((False, A & ~B), (True, ~A & B)):
            q = np.argwhere(m); q[:, u] += 1; q[:, v] += 1; q[:, ax] += 0; du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]; g = [at[tuple((q - x).T)] for x in (du + dv, dv, 0 * du, du)]; ok = np.all([k >= 0 for k in g], 0); g = [k[ok] for k in g]
            tris += [np.stack([g[0], g[1], g[2]], 1), np.stack([g[0], g[2], g[3]], 1)] if not flip else [np.stack([g[0], g[2], g[1]], 1), np.stack([g[0], g[3], g[2]], 1)]
    return P, np.concatenate(tris)

def grid(lo, hi): n = np.ceil((np.array(hi) - lo) / VOX).astype(int) + 1; return np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * VOX for i in range(3)], indexing='ij'), -1)
def dist(X, P, N, k=10):
    """how far each point is off the skin made of points P facing N (inside: less than 0)"""
    d, i = cKDTree(P).query(X.reshape(-1, 3), k=k, workers=-1); w = 1 / (d + .003) ** 2; w /= w.sum(1, keepdims=True); s = ((X.reshape(-1, 1, 3) - P[i]) * N[i]).sum(2); near = (w * s).sum(1); far = np.sign(near) * d[:, 0]; t = np.clip((d[:, 0] - .02) / .03, 0, 1); return (near * (1 - t) + far * t).reshape(X.shape[:-1])
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def tube(X, P, axis0, axis1, off, r0=0.0, n=48):
    """a loose tube round the points P of a limb running from axis0 to axis1: as wide as the widest of it above (cloth hangs from there), off(t) off the skin"""
    L = np.linalg.norm(axis1 - axis0); a = (axis1 - axis0) / L; u = np.cross(a, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(u, a); q = P - axis0; t = q @ a / L; T = np.linspace(-.1, 1.1, 40); th = np.linspace(0, 2 * np.pi, n, endpoint=False); D = np.outer(np.cos(th), u) + np.outer(np.sin(th), v); R = np.zeros((len(T), n))
    for i, x in enumerate(T): m = np.abs(t - x) < .04; R[i] = (q[m] @ D.T).max(0) if m.sum() > 8 else (R[i - 1] if i else 0)
    for i in range(len(T) - 2, -1, -1): R[i] = np.where(R[i] == 0, R[i + 1], R[i])
    for i in range(1, len(T)): R[i] = np.maximum(R[i], R[i - 1] - .0012)
    Y = X.reshape(-1, 3) - axis0; ty = Y @ a / L; k = np.clip((ty + .1) / 1.2 * 39, 0, 38.999); j = k.astype(int); f = (k - j)[:, None]; H = R[j] * (1 - f) + R[j + 1] * f; return ((Y @ D.T - H).max(1) - off(ty)).reshape(X.shape[:-1])

def garment(f, lo, cuts, relax=6, even=2.4):
    """the surface of field f, open where it's cut. cuts: [point, way out, how far round it reaches]"""
    f = gaussian_filter(f, even); X = grid(lo, lo + (np.array(f.shape) - 1) * VOX)[:f.shape[0], :f.shape[1], :f.shape[2]]
    for p, n, near in cuts: h = (X - p) @ n; f = np.where(near(X), np.maximum(f, h), f)
    V, F = nets(f, lo); keep = np.ones(len(F), bool)
    for p, n, near in cuts: on = ((V - p) @ n > -.35 * VOX) & near(V); keep &= ~on[F].all(1)
    F = F[keep]; used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); V, F = V[used], m[F]
    # the biggest piece; then evened out (its open edges only along themselves, onto the cut)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); G = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(V),) * 2); _, c = connected_components(G, False); big = np.bincount(c).argmax(); F = F[c[F[:, 0]] == big]; used = np.unique(F); m = np.full(len(V), -1); m[used] = np.arange(len(used)); V, F = V[used], m[F]
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); e, k = np.unique(E, axis=0, return_counts=True); edge = np.zeros(len(V), bool); edge[e[k == 1]] = True; A = lambda e: (lambda a: a.multiply(1 / np.maximum(1, np.asarray(a.sum(1)).ravel())[:, None]).tocsr())(coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(V),) * 2)); Ai, Ae = A(e), A(e[k == 1])
    for _ in range(relax):
        for l in (.5, -.52): d = np.where(edge[:, None], Ae @ V, Ai @ V) - V; V = V + l * d
    for p, n, near in cuts: h = (V - p) @ n; m = edge & (np.abs(h) < 1.5 * VOX) & near(V); V[m] -= h[m, None] * n
    return V, F, Ai, edge
def normals(V, F): n = np.zeros_like(V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, i], c) for i in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def weights(V, Ai, P, W, k=24, soft=14):
    d, i = cKDTree(P).query(V, k=k); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); D = np.einsum('vk,vkb->vb', w, W[i])
    for _ in range(soft): D = .5 * D + .5 * (Ai @ D)
    I = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, I, 1); return I, w / w.sum(1, keepdims=True)

def main(d):
    g = load(d + '/body.glb'); hg, B = head(d + '/body.glb'); P, names, J, F = g['P'], g['names'], g['J'], g['F']; N = attr(hg, B, 'NORMAL'); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; W = np.zeros((len(P), len(names))); np.add.at(W, (np.arange(len(P))[:, None], g['Jo']), g['W']); W /= W.sum(1, keepdims=True); of = lambda *k: W[:, [i for i, n in enumerate(names) if any(n == q or n.startswith(q + '_') for q in k)]].sum(1)
    arm, fore, neck, leg, low = of('upperarm'), of('forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'), of('neck') + W[:, [i for i, n in enumerate(names) if n == 'head']].sum(1), of('thigh'), of('shin', 'foot', 'toe'); hip = J['thigh_l'][1]; ys = lambda x: np.clip(x, 0, 1); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); face = P[:, 1] > J['neck'][1] + .05; out = {}
    everywhere = lambda X: np.ones(X.shape[:-1], bool)
    # ---- the shorts
    top, end = hip + .062, J['shin_l'][1] + .105; lo = np.array([-.235, end - .03, -.17]); X = grid(lo, [.235, top + .03, .19]); m = (P[:, 1] < top + .06) & (P[:, 1] > end - .06) & (fore + arm < .3); y = X[..., 1]
    f = np.where(y > hip - .12, dist(X, P[m], N[m]) - (.011 + .004 * st(top, hip - .05, y)), .05); tr = P[m & (P[:, 1] > hip - .12)]; hipbox = tube(X, tr, np.array([0, top + .03, 0.]), np.array([0, hip - .125, 0.]), lambda t: .009 + .004 * ys(t)); f = smin(f, np.maximum(hipbox, (hip - .10) - y), .02)
    for s, q in (('l', 1), ('r', -1)): k = m & (P[:, 0] * q > 0) & (P[:, 1] < hip - .10); a, b = J['thigh_' + s], J['shin_' + s]; ax = lambda yy: a + (b - a) * (a[1] - yy) / (a[1] - b[1]); f = smin(f, np.maximum(tube(X, P[k], ax(hip - .08), ax(end - .03), lambda t: .012 + .014 * ys(t)), np.maximum(y - (hip - .085), .009 + .012 * ys((hip - .14 - y) / .2) - X[..., 0] * q)), .012)
    V, T, Ai, edge = garment(f, lo, [(np.array([0, top, 0.]), np.array([0, 1., 0]), everywhere), (np.array([0, end, 0.]), np.array([0, -1., 0]), everywhere)], even=1.5); out['shorts'] = (V, T, *weights(V, Ai, P[m], W[m]), edge); cover = (P[:, 1] < top - .02) & (P[:, 1] > end + .03) & (fore + arm < .3)
    # ---- the T-shirt
    hem = hip - .012; sh, el = J['upperarm_l'], J['forearm_l']; lo = np.array([-.36, hem - .03, -.19]); X = grid(lo, [.36, J['neck'][1] + .06, .2]); y = X[..., 1]; ua = (el - sh) / np.linalg.norm(el - sh); sl = .68 * np.linalg.norm(el - sh); along = lambda X, q: (X - sh * [q, 1, 1]) @ (ua * [q, 1, 1])
    m = (P[:, 1] > hem - .06) & (fore < .5) & ~face & (leg < .8) & (np.maximum(along(P, 1), along(P, -1)) < sl + .06 + 9 * (arm < .5)); far = lambda X, q: np.linalg.norm(X - sh * [q, 1, 1] - along(X, q)[..., None] * (ua * [q, 1, 1]), axis=-1); mt = m & ((arm < .5) | (np.where(P[:, 0] > 0, along(P, 1), along(P, -1)) < .075)); f = dist(X, P[mt], N[mt]) - (.013 + .010 * st(hip + .2, hip + .06, y)); ma = m & (arm > .35); tr = m & (arm < .4) & (P[:, 1] < sh[1] - .06); f = smin(f, np.maximum(tube(X, P[tr], np.array([0, sh[1] - .05, 0.]), np.array([0, hem - .04, 0.]), lambda t: .012 + .013 * ys(t)), y - (sh[1] - .07)), .03)
    for q in (1, -1): k = m & (P[:, 0] * q > 0) & (arm > .5) & (along(P, q) > .05); a = sh * [q, 1, 1]; d_ = ua * [q, 1, 1]; kk = ma & (P[:, 0] * q > 0); sleeve = smin(dist(X, P[kk], N[kk]) - .013, np.maximum(tube(X, P[k], a + d_ * .05, a + d_ * (sl + .05), lambda t: .012 + .010 * ys(t)), .07 - along(X, q)), .02); f = smin(f, np.maximum(np.maximum(sleeve, along(X, q) - sl - .03), np.maximum(-.02 - along(X, q), far(X, q) - .095)), .045)
    nk = J['neck']; cuts = [(np.array([0, hem, 0.]), np.array([0, -1., 0]), everywhere), (nk + [0, .006, .035], (lambda v: v / np.linalg.norm(v))(np.array([0, 1., .42])), lambda X: np.abs(X[..., 0]) < .105)]
    for q in (1, -1): cuts.append((sh * [q, 1, 1] + ua * [q, 1, 1] * sl, ua * [q, 1, 1], lambda X, q=q: (far(X, q) < .083) & (along(X, q) < sl + .06) & (X[..., 0] * q > .17)))
    V, T, Ai, edge = garment(f, lo, cuts); W2 = W.copy(); h = names.index('hips'); th = [i for i, n in enumerate(names) if n.startswith('thigh')]; W2[:, h] += W2[:, th].sum(1); W2[:, th] = 0; out['shirt'] = (V, T, *weights(V, Ai, P[m], W2[m], soft=60), edge)
    collar = (P - cuts[1][0]) @ cuts[1][1]; cover |= (P[:, 1] > hem + .03) & (fore < .5) & (collar < -.022) & ~face & np.where(arm > .3, along(np.abs(P * [1, 0, 0]) + P * [0, 1, 1], 1) < sl - .03, True)
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); o = dict(hide=b64(np.packbits(cover[F].all(1))), tris=len(F), body=len(P))
    for k, (V, T, I, w, edge) in out.items(): n = normals(V, T); o[k] = dict(n=len(V), P=b64(V.astype('<f4')), N=b64(n.astype('<f4')), F=b64(T.astype('<u4')), I=b64(I.astype('<u2')), W=b64(w.astype('<f4'))); gap = dist(V[None], P, N)[0]; print(f'{k}: {len(V)} points, {len(T)} triangles, {1000 * np.percentile(gap, 1):.0f} to {1000 * np.percentile(gap, 99):.0f} mm off his skin, facing out {np.mean((n * (V - V.mean(0))).sum(1) > 0):.2f}')
    json.dump(o, open(d + '/clothes.json', 'w')); print('under them:', int(cover[F].all(1).sum()), 'of', len(F), 'of his triangles')
if __name__ == '__main__': main(sys.argv[1])
