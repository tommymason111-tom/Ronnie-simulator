# TOMMY IN HIS ORIGINAL MODEL'S CLOTHES, EXACTLY AS THEY ARE ON IT (the owner, 2026-12-31: "it needs to be exactly as it was before"): python3 own.py <body.glb> <work folder> <the original, standing .glb>
# Every point of the overshirt, the T-shirt and the shorts stays where the original has it, with the original's own picture and its own fine creases (its normal map): nothing sewn, smoothed or
# taken in, though he's slimmer than it was. The new body is stood exactly as the original stands, inside them. Only what's broken on the original is mended:
#   the overshirt   the plain smears in the armpits and at the side hems, where arm, sleeve and side were one skin: pulled flat and given its own cloth, copied off its back
#   the T-shirt     the spikes of its hem under his hands; the bits of neck printed on its corners; and what was never there (it's a strip and a band): a plain white one behind, only seen if the overshirt swings open
# finish.py then lets out only the few places where the new body would come through, writes the original's two pictures as they are, and make.py / film.sh do the walk.
from whole import *
import io, struct
from PIL import Image
def raw(g, B, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    r = np.frombuffer(B, dt, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k); return r / {5121: 255., 5123: 65535.}[a['componentType']] if a.get('normalized') else r
class Standing:
    """a model as its own file stands it: its points, its picture's places, how much each goes with its arms, where its joints are, its two pictures untouched"""
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; m = g['meshes'][0]['primitives'][0]; A = m['attributes']; P = raw(g, B, A['POSITION']).astype(float); J = raw(g, B, A['JOINTS_0']).astype(int); W = raw(g, B, A['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True); sk = g['skins'][0]; IB = raw(g, B, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); up = {c: k for k, q in enumerate(g['nodes']) for c in q.get('children', [])}
        def turn(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        def here(k):
            q = g['nodes'][k]; L = np.eye(4); L[:3, :3] = turn(q.get('rotation', (0, 0, 0, 1))) * np.array(q.get('scale', (1, 1, 1))); L[:3, 3] = q.get('translation', (0, 0, 0)); L = np.array(q['matrix']).reshape(4, 4).T if 'matrix' in q else L; return here(up[k]) @ L if k in up else L
        G = np.array([here(k) for k in sk['joints']]); T = np.einsum('vk,vkij->vij', W, (G @ IB)[J]); Q = np.einsum('vij,vj->vi', T[:, :3, :3], P) + T[:, :3, 3]; names = [g['nodes'][k]['name'] for k in sk['joints']]; arm = np.isin(np.array(names)[J], [n_ for n_ in names if n_.startswith(('upperarm', 'forearm'))])
        F = raw(g, B, m['indices']).reshape(-1, 3).astype(int); s.P, V, inv, ok, ix = skin.weld(Q, F); s.F = V[ok]; s.uv = raw(g, B, A['TEXCOORD_0']).astype(float)[F[ok]]; s.arm = (W * arm).sum(1)[ix]; s.J = {n_: G[i][:3, 3] for i, n_ in enumerate(names)}
        pic = lambda t: (lambda v: bytes(B[v.get('byteOffset', 0):][:v['byteLength']]))(g['bufferViews'][g['images'][g['textures'][t['index']]['source']]['bufferView']]); mt = g['materials'][0]; s.jpg, s.nrm, s.bump, s.rough = pic(mt['pbrMetallicRoughness']['baseColorTexture']), pic(mt['normalTexture']), mt['normalTexture'].get('scale', 1.), mt['pbrMetallicRoughness'].get('roughnessFactor', 1.)
        s.img = np.asarray(Image.open(io.BytesIO(s.jpg)).convert('RGB')); l = skin.pieces(len(s.P), s.F)[s.F[:, 0]]; k = np.argsort(-np.bincount(l)); s.part = lambda i: s.take(l == k[i])
    def take(s, on): u, f = np.unique(s.F[on], return_inverse=True); return dict(P=s.P[u].copy(), F=f.reshape(-1, 3), uv=s.uv[on].copy(), arm=s.arm[u])
def dots(o, m): return o.img[np.clip((m['uv'][..., 1] * o.img.shape[0]).astype(int), 0, o.img.shape[0] - 1), np.clip((m['uv'][..., 0] * o.img.shape[1]).astype(int), 0, o.img.shape[1] - 1)].astype(float)
def thin(o, m):
    """how thickly each triangle's picture lies on it, in its thinnest direction, against the whole garment's (1: as the rest; 0: one dot smeared right across)"""
    T, U = m['P'][m['F']], m['uv'] * o.img.shape[1::-1]; L = np.linalg.norm(T - np.roll(T, -1, 1), axis=2); D = np.linalg.norm(U - np.roll(U, -1, 1), axis=2); s = D / np.maximum(L, 1e-9); return s.min(1) / np.median(s)
# ---------------------------------------------------------------- the smears: pulled flat, and given the cloth of its own back
def spread(F, on, n, times=1):
    for _ in range(times): v = np.zeros(n, bool); v[F[on]] = 1; on = on | (v[F].sum(1) >= 2)
    return on
def finer(m, on, longest=.012):
    """the triangles in `on` split until no side of theirs is longer than that; whatever shares a side with one is split straight across, so nothing opens and nothing else moves -> the piece, which triangles are in `on` now"""
    P, F, uv, arm = m['P'], m['F'], m['uv'], m['arm']; own_, on = np.arange(len(F)), on.copy()
    for _ in range(6):
        D = np.sort(np.stack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]], 1).reshape(-1, 2), 1); E, inv = np.unique(D, axis=0, return_inverse=True); inv = inv.reshape(-1, 3); mine = np.zeros(len(E), bool); mine[inv[on]] = 1; cut = mine & (np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1) > longest)
        if not cut.any(): break
        at = np.full(len(E), -1); at[cut] = len(P) + np.arange(cut.sum()); P = np.r_[P, P[E[cut]].mean(1)]; arm = np.r_[arm, arm[E[cut]].mean(1)]; c = at[inv]; Fn, Un, On, Ow = [], [], [], []
        for f, g, u, o, w in zip(F, c, uv, on, own_):
            h = [(u[i] + u[(i + 1) % 3]) / 2 for i in range(3)]; k = (g >= 0).sum(); a = [(f[i], u[i]) for i in range(3)]; b = [(g[i], h[i]) for i in range(3)]
            if k == 0: t = [a]
            elif k == 3: t = [[a[0], b[0], b[2]], [b[0], a[1], b[1]], [b[2], b[1], a[2]], b]
            elif k == 1: r = int(np.argmax(g >= 0)); t = [[a[r], b[r], a[(r + 2) % 3]], [b[r], a[(r + 1) % 3], a[(r + 2) % 3]]]
            else: r = (int(np.argmin(g >= 0)) + 1) % 3; q = (r + 1) % 3; z = (r + 2) % 3; t = [[b[r], a[q], b[q]], [a[r], b[r], b[q]], [a[r], b[q], a[z]]]
            for q in t: Fn.append([x[0] for x in q]); Un.append([x[1] for x in q]); On.append(o); Ow.append(w)
        F, uv, on, own_ = np.array(Fn), np.array(Un), np.array(On), np.array(Ow)
    return dict(m, P=P, F=F, uv=uv, arm=arm), on
def charts(uv):
    """which island of the picture each triangle is on"""
    k = np.round(uv.reshape(-1, 2) * 1e5).astype(int); _, i = np.unique(k, axis=0, return_inverse=True); f = i.reshape(-1, 3); return skin.pieces(f.max() + 1, f)[f[:, 0]]
class Back:
    """the cloth of its own back, seen straight on: any flat bit of it, by how far across and how high -> its place in the picture"""
    def __init__(s, m, box=(-.135, .135, 1.00, 1.34), step=.0025):
        T = m['P'][m['F']]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); on = np.where((n[:, 2] < -.6 * np.linalg.norm(n, axis=1)) & (T[:, :, 2].max(1) < -.05) & (thin(OLD_, m) > .6))[0]; s.xs, s.ys = np.arange(box[0], box[1], step), np.arange(box[2], box[3], step); s.step = step; ch = charts(m['uv']); s.uv = np.full((len(s.ys), len(s.xs), 2), np.nan); s.ch = np.full(s.uv.shape[:2], -1)
        for i in on:
            p = T[i][:, :2]; a, b = np.floor((p.min(0) - [s.xs[0], s.ys[0]]) / step).astype(int), np.ceil((p.max(0) - [s.xs[0], s.ys[0]]) / step).astype(int) + 1; X, Y = np.meshgrid(np.arange(max(a[0], 0), min(b[0], len(s.xs))), np.arange(max(a[1], 0), min(b[1], len(s.ys)))); q = np.stack([s.xs[X.clip(0, len(s.xs) - 1)], s.ys[Y.clip(0, len(s.ys) - 1)]], -1).reshape(-1, 2)
            if not len(q): continue
            e1, e2, d = p[1] - p[0], p[2] - p[0], q - p[0]; k = e1[0] * e2[1] - e1[1] * e2[0]
            if abs(k) < 1e-12: continue
            u, v = (d[:, 0] * e2[1] - d[:, 1] * e2[0]) / k, (e1[0] * d[:, 1] - e1[1] * d[:, 0]) / k; w = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6); y, x = Y.ravel()[w], X.ravel()[w]; s.uv[y, x] = m['uv'][i][0] + np.c_[u[w]] * (m['uv'][i][1] - m['uv'][i][0]) + np.c_[v[w]] * (m['uv'][i][2] - m['uv'][i][0]); s.ch[y, x] = ch[i]
    def bit(s, q):
        """q (n x 3 x 2, metres): laid on the back wherever the whole of it is one island -> its uv (None: too big)"""
        q = q - q.reshape(-1, 2).min(0); hi = q.reshape(-1, 2).max(0); j = np.round(q / s.step).astype(int); ny, nx = s.ch.shape
        for y0 in range(4, ny - int(hi[1] / s.step) - 4, 6):
            for x0 in range(4, nx - int(hi[0] / s.step) - 4, 6):
                c = s.ch[y0 + j[..., 1], x0 + j[..., 0]]
                if c.min() == c.max() >= 0: return s.uv[y0 + j[..., 1], x0 + j[..., 0]]
def patched(m, bad, back):
    """the bad triangles, a few at a time, laid flat and cut out of the back's cloth: the check's own size, its lines level"""
    P, F, uv = m['P'], m['F'], m['uv'].copy(); T = P[F]; left = set(np.where(bad)[0].tolist()); E = {}; missed = 0
    for i in left: [E.setdefault(tuple(sorted((F[i][a], F[i][(a + 1) % 3]))), []).append(i) for a in range(3)]
    near = {i: [k for a in range(3) for k in E[tuple(sorted((F[i][a], F[i][(a + 1) % 3])))] if k != i] for i in left}; N = unit(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]))
    while left:
        i = max(left, key=lambda k: T[k, :, 1].max()); left.discard(i)
        for wide in (.20, .14, .10, .07, .045):      # (as big a piece as the back has whole)
            g = [i]; q = [i]; n = N[i]; lo_, hi_ = T[i].min(0), T[i].max(0); got = {i}
            while q:
                for k in near[q.pop(0)]:
                    if k in left and k not in got and N[k] @ n > .5 and (np.maximum(hi_, T[k].max(0)) - np.minimum(lo_, T[k].min(0))).max() < wide: got.add(k); g.append(k); q.append(k); lo_, hi_ = np.minimum(lo_, T[k].min(0)), np.maximum(hi_, T[k].max(0))
            n = unit(N[g].mean(0)); up = unit(V3(0, 1, 0) - n * n[1]) if abs(n[1]) < .95 else unit(V3(0, 0, 1) - n * n[2]); side = np.cross(up, n); r = back.bit(np.stack([T[g] @ side, T[g] @ up], -1))
            if r is not None: break
        left -= set(g)
        if r is None:
            for k in g: r1 = back.bit(np.stack([T[k:k + 1] @ side, T[k:k + 1] @ up], -1)); missed += r1 is None; uv[k] = uv[k] if r1 is None else r1[0]
        else: uv[g] = r
    print('   cloth from its back on %d triangles, %.0f square cm; %d too big for it' % (bad.sum(), 1e4 * .5 * np.linalg.norm(np.cross(T[bad][:, 1] - T[bad][:, 0], T[bad][:, 2] - T[bad][:, 0]), axis=1).sum(), missed)); return dict(m, uv=uv)
def flatter(P, F, on, times=900):
    """the points inside the smears drawn into one plain web between what's round them, which stays where it is; an open edge of it (under his arm) drawn straight"""
    n = len(P); o = np.zeros(n, bool); o[F[~on]] = 1; v = np.zeros(n, bool); v[F[on]] = 1; free = v & ~o; A = around(F, n).tolil(); ed = np.zeros(n, bool)
    for r in edges_of(F, n, 3):
        for a, b, c in zip(np.roll(r, 1), r, np.roll(r, -1)):
            if free[b]: A[b] = 0; A[b, a] = A[b, c] = .5; ed[b] = 1
    A = A.tocsr(); k = np.where(free)[0]; x = P.copy(); B = A[k]
    for _ in range(times): x[k] += .9 * (B @ x - x[k])
    return x, len(k)
def shirt_of(o):
    m = o.part(3); m['was'] = m['P'].copy(); n0 = len(m['F']); t = thin(o, m); y = m['P'][m['F']].mean(1); ax = np.abs(y[:, 0]); web = (t < .6) & (ax > .115) & (ax < .21) & (y[:, 1] > 1.10) & (y[:, 1] < 1.262); web = spread(m['F'], web, len(m['P'])) & (ax > .11) & (y[:, 1] < 1.262); low = np.zeros(len(m['P']), bool); [low.__setitem__(q[m['P'][q][:, 1] < 1.236], True) for q in edges_of(m['F'], len(m['P']), 3) if len(q) < 40]; web = spread(m['F'], web | low[m['F']].any(1), len(m['P'])) & (y[:, 1] < 1.262)      # (low: where the cuff's own edge hangs down under his arm in rags)
    for sg in (1, -1):      # (one web to an armpit: single thin triangles elsewhere are only creases, and stay)
        i = np.where(web & (y[:, 0] * sg > 0))[0]; u, f = np.unique(m['F'][i], return_inverse=True); l = skin.pieces(len(u), f.reshape(-1, 3))[f.reshape(-1, 3)[:, 0]]; web[i[l != np.argmax(np.bincount(l))]] = 0
    hem = ((t < .35) | (dots(o, m).mean((1, 2)) < 26)) & (ax > .10) & (y[:, 1] < .97); print('the overshirt: %d triangles, of them %d in the armpits smears, %d black or smeared at the side hems' % (n0, web.sum(), hem.sum())); back = Back(m); m = patched(m, hem, back); m, web = finer(m, web); q = m['P'].copy(); t = (m['arm'] > .85) & (q[:, 1] < 1.236) & (np.abs(q[:, 0]) > .14); q[t, 1] = 1.236 + .2 * (q[t, 1] - 1.236); m['P'] = q; x, k = flatter(q, m['F'], web);      # (t: the rags at the back of each cuff, up to the cuff)
    print('   the webs in the armpits: %d points pulled flat, by up to %.0f mm' % (k, 1000 * np.linalg.norm(x - m['P'], axis=1).max())); return dict(patched(dict(m, P=x), web, back), web=web)
# ---------------------------------------------------------------- the T-shirt
def tee_of(o, shirt):
    m = o.part(5); c = dots(o, m).mean(1); y = m['P'][m['F']].mean(1); neck = (c[:, 0] - c[:, 2] > 8) & (y[:, 1] > 1.3); an = np.degrees(np.arctan2(y[:, 0], y[:, 2] - .012)); torn = (np.abs(an) > SIDE[0]) & (np.abs(an) < SIDE[1]) & (y[:, 1] < .97); print('the T-shirt: %d triangles; left out: %d of his neck printed on its corners, %d of the torn sides of its hem' % (len(m['F']), neck.sum(), torn.sum())); P2, F2, V2 = sides(o, m, torn, shirt); keep = ~neck & ~torn; u, f = np.unique(m['F'][keep], return_inverse=True); f = f.reshape(-1, 3); X = m['P'][u]; X = X + (even_edges(X, f, .010, 3) - X) * ease((X[:, 1:2] - 1.36) / .02)      # (its neckline's two corners evened, where the bits of neck came off)
    return dict(P=np.r_[X, P2], F=np.r_[f, F2 + len(X)], uv=np.r_[m['uv'][keep], V2])
SIDE = (52., 134.)      # (how far round from the front, each side, the hem is torn)
def hit(T, th, y, zero=(0., .012)):
    """the outermost of these triangles in each direction (th) from the middle of him, at each height (y) -> which, how far out"""
    o = np.stack([np.full(len(y), zero[0]), y, np.full(len(y), zero[1])], 1); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); a = T[:, 0]; e1, e2 = T[:, 1] - a, T[:, 2] - a; J, R = np.full(len(y), -1), np.full(len(y), np.nan)
    for i in range(len(y)):
        h = np.cross(d[i], e2); k = (e1 * h).sum(1); iv = 1 / np.where(np.abs(k) < 1e-14, 1e9, k); s = o[i] - a; u = (s * h).sum(1) * iv; q = np.cross(s, e1); v = (q @ d[i]) * iv; t = (e2 * q).sum(1) * iv; g = np.where((u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > .01))[0]
        if len(g): J[i] = g[t[g].argmax()]; R[i] = t[J[i]]
    return J, R
def on_plane(T, th, y, zero=(0., .012)):
    """where a line that way meets each triangle's own plane, as shares of its corners (outside it too)"""
    o = np.stack([np.full(len(y), zero[0]), y, np.full(len(y), zero[1])], 1); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); a = T[:, 0]; e1, e2 = T[:, 1] - a, T[:, 2] - a; h = np.cross(d, e2); iv = 1 / (e1 * h).sum(1); s = o - a; u = (s * h).sum(1) * iv; v = (np.cross(s, e1) * d).sum(1) * iv; return np.stack([1 - u - v, u, v], 1)
def sides(o, m, torn, shirt, step=np.radians(3.), rows=15, top=.962):
    """the hem's two torn stretches, under his hands, made again: from where it's sound in front round to where it's sound behind, the line of the hem and the roundness of the cloth carried across, in the cloth beside them (mirrored: the same white, its stitching the same height from the edge)"""
    from scipy.ndimage import gaussian_filter1d
    T = m['P'][m['F']]; good = np.where(~torn & (T[:, :, 1].max(1) < 1.02))[0]; G = T[good]; P, F, V = [], [], []; n = 0
    def low(a): c = np.degrees(np.arctan2(G[..., 0], G[..., 2] - .012)); k = np.abs(c - a) < 5; return G[..., 1][k].min()
    for sg in (1, -1):
        a0, a1 = np.radians(SIDE[0] - 2.5) * sg, np.radians(SIDE[1] + 2.5) * sg; nc = int(round(abs(a1 - a0) / step)); th = np.linspace(a0, a1, nc + 1); t = np.linspace(0, 1, nc + 1); lo = [np.degrees(a0), np.degrees(a1)]; y0, y1 = low(np.degrees(a0) - 3 * sg), low(np.degrees(a1) + 3 * sg); line = y0 + (y1 - y0) * ease(t); u = np.linspace(0, 1, rows + 1); Y = line[None] + u[:, None] * (top - line)[None]
        # how far out: at either end as the sound cloth is, between them one round corner, inside the overshirt
        ends = [np.array([np.nanmedian(hit(G, np.radians(np.array([a - 4, a - 2, a, a + 2, a + 4])), np.full(5, y))[1]) for y in Y[:, c]]) for a, c in ((np.degrees(a0) - 4 * sg, 0), (np.degrees(a1) + 4 * sg, -1))]; ends = [gaussian_filter1d(np.interp(np.arange(rows + 1), np.where(~np.isnan(e))[0], e[~np.isnan(e)]), 1.5, mode='nearest') for e in ends]
        sup = lambda a, b, a_: (np.abs(np.sin(a) / a_) ** 2.5 + np.abs(np.cos(a) / b) ** 2.5) ** (-1 / 2.5); R = np.zeros_like(Y); wide = WIDE
        for i in range(rows + 1): b0, b1 = [((e[i] ** -2.5 - np.abs(np.sin(a) / wide) ** 2.5)) for e, a in zip(ends, (a0, a1))]; b0, b1 = [np.abs(np.cos(a)) / max(b, 1e-3) ** (1 / 2.5) for b, a in ((b0, a0), (b1, a1))]; b = np.where(np.abs(th) < np.pi / 2, b0, b1); r = sup(th, b, wide); r += (ends[0][i] - r[0]) * (1 - ease(t / .25)) + (ends[1][i] - r[-1]) * ease((t - .75) / .25); R[i] = r
        rs = rays(shirt['P'], shirt['F'], th, Y, V3(0, 0, .012)); R = np.fmin(R, gaussian_filter1d(np.where(np.isnan(rs), 9., rs), .1, axis=0) - .004); 
        for _ in range(6): R[1:-1, 1:-1] = np.minimum(R[1:-1, 1:-1], .5 * R[1:-1, 1:-1] + .125 * (R[:-2, 1:-1] + R[2:, 1:-1] + R[1:-1, :-2] + R[1:-1, 2:])) if False else .5 * R[1:-1, 1:-1] + .125 * (R[:-2, 1:-1] + R[2:, 1:-1] + R[1:-1, :-2] + R[1:-1, 2:])
        X = np.stack([R * np.sin(th), Y, .012 + R * np.cos(th)], -1); inn = [np.stack([(R[0] - d) * np.sin(th), Y[0] + h, .012 + (R[0] - d) * np.cos(th)], -1) for d, h in ((.0016, .0004), (.0040, .012))]; X = np.concatenate([inn[1][None], inn[0][None], X]); mid = (a0 + a1) / 2; src = lambda a: np.where(np.abs(a) < np.abs(mid), 2 * a0 - a, 2 * a1 - a); lows = np.array([low(np.degrees(a)) for a in src(th)]); ix = n + np.arange(X.size // 3).reshape(X.shape[:2]); up_ = np.concatenate([[.012], [.0], *[(Y[i] - line)[None].mean(1) for i in range(rows + 1)]]); lift = np.concatenate([np.full((1, nc + 1), .012), np.full((1, nc + 1), .001), Y - line])
        for i in range(X.shape[0] - 1):
            for j in range(nc):
                for q in (((i, j), (i, j + 1), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i + 1, j))):
                    a = np.array([th[k[1]] for k in q]); s = src(a) if np.abs(a).min() >= np.abs(mid) - 1e-9 or np.abs(a).max() <= np.abs(mid) + 1e-9 else src(np.full(3, a.mean())); yy = np.array([lift[k] for k in q]) + np.interp(np.degrees(np.abs(s)), *(lambda z: (z[0], z[1]))(sorted_(np.degrees(np.abs(src(th))), lows))); J, _ = hit(G, s.mean(keepdims=True), np.maximum(yy.mean(keepdims=True), yy.min() + .002)); J = J if J[0] >= 0 else hit(G, s.mean(keepdims=True), yy.mean(keepdims=True) + .012)[0]
                    w = on_plane(np.repeat(G[J], 3, 0), s, yy) if J[0] >= 0 else np.full((3, 3), 1 / 3); w = w if np.abs(w).max() < 6 else np.full((3, 3), 1 / 3); F.append([ix[k] for k in q]); V.append(w @ m['uv'][good[J[0]]])
        P.append(X.reshape(-1, 3)); n += X.size // 3
    P, F, V = np.concatenate(P), np.array(F), np.array(V); c = P[F].mean(1); N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); w = (N * (c - [0, 0, .012]) * [1, 0, 1]).sum(1); k = w < 0; F[k], V[k] = F[k][:, ::-1], V[k][:, ::-1]; col = dots(o, dict(uv=V)).mean(1); white = np.median(dots(o, m).mean(1), 0); odd = np.abs(col - white).max(1) > 40; V[odd] = clean_bit(o, m, m['P']); print('   made again: %d triangles, %d of them given plain white' % (len(F), odd.sum())); return P, F, V
def sorted_(a, b): i = np.argsort(a); return a[i], b[i]
WIDE = .184      # (how far out it is at his sides, m)
def clean_bit(o, m, X):
    """one small plain triangle of its own white, from the middle of the chest"""
    y = X[m['F']].mean(1); c = dots(o, m); e = np.abs(c.mean(1) - np.median(c.mean(1), 0)).max(1) + np.ptp(c, axis=1).max(1); e[(y[:, 1] < 1.0) | (y[:, 1] > 1.3) | (y[:, 2] < .05)] = 1e9; q = m['uv'][int(e.argmin())]; return q.mean(0) + (q - q.mean(0)) * .2
def behind(o, tee, shirt, body, step=.012, na=96):
    """the T-shirt that was never there: plain, white, from under the strip's edges round behind the overshirt, a few millimetres inside it. (Its colour: the strip's own at that height)"""
    ys = np.arange(.905, 1.392, step); th = np.linspace(-np.pi, np.pi, na + 1)[:-1]; Y = np.repeat(ys[:, None], na, 1); zero = V3(0, 0, .012); R = lambda P, F: rays(P, F, th, Y, zero); rb = R(*body); rs = R(shirt['P'], shirt['F']); rt = R(tee['P'], tee['F']); from scipy.ndimage import gaussian_filter, minimum_filter, binary_erosion
    r = np.fmin(rs - .0075, rt - .0035); r = np.where(np.isnan(r), rb + .006, r); r = np.where(np.isnan(r), np.nanmedian(r), r); s = gaussian_filter(minimum_filter(r, (3, 5), mode=('nearest', 'wrap')), (1., 1.), mode=('nearest', 'wrap')); r = np.minimum(s, r)      # (his skin under it isn't drawn, so where the overshirt lies close on his chest it can go inside)
    X = np.stack([r * np.sin(th), Y, zero[2] + r * np.cos(th)], -1); hid = np.isfinite(rt); deep = binary_erosion(np.concatenate([hid[:, -3:], hid, hid[:, :3]], 1), np.ones((3, 5)))[:, 3:-3]; cu = clean_bit(o, tee, tee['P']); F, V = [], []; ix = np.arange(len(ys) * na).reshape(len(ys), na)      # (deep: nothing behind the middle of the strip: it's there already)
    for i in range(len(ys) - 1):
        for j in range(na):
            k = (j + 1) % na; q = [(i, j), (i, k), (i + 1, k), (i + 1, j)]
            if all(deep[a] for a in q) or (np.degrees(np.abs(th[j])) > 60 and ys[i] > 1.10) or np.isnan(rs[i:i + 2, [j, k]]).all(): continue
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])): F.append([ix[a] for a in t]); V.append(cu)
    F, V = np.array(F), np.array(V); P = X.reshape(-1, 3); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); out = (n * (P[F].mean(1) - zero) * [1, 0, 1]).sum(1); F[out < 0] = F[out < 0][:, ::-1]; print('   behind it, never seen on the original: %d plain triangles' % len(F)); return P, F, V
# ---------------------------------------------------------------- on him
OLD_ = None
def dress_own(body, path):
    global OLD_
    o = OLD_ = Standing(path); man = Man(body); M = man.like(o.J); Q = man.wear(man.P, man.W, M); q = Q[man.one]; a = man.W[man.one][:, man.arms].sum(1); trunk = (q, man.Fw[a[man.Fw].max(1) < .5]); size = np.array(o.img.shape[1::-1], float); pic = dict(img=o.img, jpg=o.jpg, nrm=o.nrm, bump=o.bump, rough=o.rough, img_at=(0., 0., 1.), cuts=True)
    piece = lambda m, tag, **k: dict(P=m['P'], x=m['P'].copy(), F=m['F'], uv=np.zeros_like(m['uv']), sv=m['uv'] * size, col=np.ones((len(m['F']), 3, 3)), tag=np.array([tag] * len(m['F']), object), **pic, **k)
    sh = shirt_of(o); t = tee_of(o, sh); st = o.part(4); st['was'] = st['P'].copy(); print('the shorts: %d triangles, untouched' % len(st['F']))
    # how each goes with him: the sleeves with his upper arms, as the original's do, handed over smoothly across the shoulder and the armpit; all else as whole.py's clothes
    w = ease((sh['arm'] - .06) / .74); A = around(sh['F'], len(w))
    for _ in range(12): w = w + .5 * (A @ w - w)
    s = piece(sh, 'shirt'); s['tag'][sh['web']] = 'seam'; W = follow_shirt(man, Q, s, sh['P'], w, LAP)
    for sd in ('_l', '_r'): on = [i for i, n in enumerate(man.names) if n.endswith(sd) and i in man.arms and not n.startswith('upperarm')]; W[:, man.at['upperarm' + sd]] += W[:, on].sum(1); W[:, on] = 0
    P2, F2, V2 = behind(o, t, sh, trunk); n = len(t['P']); t2 = dict(P=np.r_[t['P'], P2], F=np.r_[t['F'], F2 + n], uv=np.r_[t['uv'], V2]); u, f = np.unique(t2['F'], return_inverse=True); t2 = dict(t2, P=t2['P'][u], F=f.reshape(-1, 3)); tp = piece(t2, 'tee', again=True); tp['tag'][len(t['F']):] = 'under'; Wt = follow_shirt(man, Q, tp, t2['P'], np.zeros(len(t2['P'])), LAP); sp = piece(st, 'shorts', again=True)
    out = dict(shorts=dict(sp, W=four(follow_shorts(man, Q, sp, st['P']))), tee=dict(tp, W=four(Wt)), shirt=dict(s, w=w, W=four(W), wide=True, as_is=True, bare=1.388)); return man, M, Q, out
LAP = .40
if __name__ == '__main__':
    body, X, path = sys.argv[1:4]; man, M, Q, out = dress_own(body, path); out = {k: bind(man, M, o) for k, o in out.items()}; pickle.dump(dict(out=out, M=M, Q=Q), open(X + '/clothes.pkl', 'wb')); P, F, J, W, n = [], [], [], [], 0
    for k, o in out.items():      # (what his arms are kept clear of: the shirt's sides, the T-shirt and the shorts, seen from outside)
        f = o['F'] if k != 'shirt' else o['F'][o['w'][o['F']].max(1) < .25]; c = o['x'][f]; q = c.mean(1) * [1, 0, 1]; f = f[(unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])) * unit(q)).sum(1) > .4]; i, w = slim4(o['W']); P.append(o['B']); F.append(f + n); J.append(i); W.append(w); n += len(i)
    np.savez(X + '/clothes.npz', P=np.concatenate(P), F=np.concatenate(F), Jo=np.concatenate(J), W=np.concatenate(W)); print({k: len(o['F']) for k, o in out.items()}, 'triangles')
