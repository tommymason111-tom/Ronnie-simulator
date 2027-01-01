# WHAT'S INSIDE THE SHORTS: python3 inside.py <in.glb> <out.glb> [side=a.png]
# (31 December 2026: sat down, you looked up the leg of Connor's shorts, past where his skin stops, and out at the pale inside of his T-shirt.) A dressed model has no skin
# well under its clothes. This hangs a plain dark wall across each leg of the shorts, from inside the end of his skin out to the cloth: 80 triangles, in the shorts' own mesh and
# picture, moving with the cloth it's on. All that shows up there now is shade. Before under.py, every dressed model.
# And shorts that stop just over the knee, hanging from the thigh alone (Ronnie's, Alfie's): the cloth at the back of the knee goes up with his calf as he sits, as Connor's always
# has; his calf came through it and it lay across his shin.
import sys, io, json, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import uniform_filter
from fingers import Glb
Image.MAX_IMAGE_PIXELS = None; SIDES, SHADE = 20, .34      # (how round, how dark next to the cloth itself)
def sectors(Q, n=SIDES, q=20):
    """how far out the points Q (a, b across) are, all the way round: the near side of them, gaps filled from their neighbours"""
    a = np.arctan2(Q[:, 1], Q[:, 0]); r = np.hypot(*Q.T); c = np.arange(n) * 2 * np.pi / n; out = np.full(n, np.nan)
    for i, x in enumerate(c): m = abs((a - x + np.pi) % (2 * np.pi) - np.pi) < 1.3 * np.pi / n; out[i] = np.percentile(r[m], q) if m.sum() > 1 else np.nan
    ok = np.isfinite(out)
    if ok.sum() < 3: return None
    out = np.interp(c, np.concatenate([c[ok] - 2 * np.pi, c[ok], c[ok] + 2 * np.pi]), np.tile(out[ok], 3)); return np.minimum(out, (np.roll(out, 1) + out + np.roll(out, -1)) / 3)
def tube(R, V, F):
    """rings of points joined into a tube"""
    o = len(V); n = len(R[0]); V += [p for r in R for p in r]
    for i in range(len(R) - 1):
        for j in range(n): a, b = o + i * n + j, o + i * n + (j + 1) % n; F += [(a, b, a + n), (b, b + n, a + n)]
def store(g, X, t, ty, index=False):
    X = X.astype(t); g.b += b'\0' * (-(len(g.b) - g.o) % 4); g.g['bufferViews'].append({'buffer': 0, 'byteOffset': len(g.b) - g.o, 'byteLength': X.nbytes, 'target': 34963 if index else 34962}); g.b += X.tobytes(); g.g['accessors'].append({'bufferView': len(g.g['bufferViews']) - 1, 'componentType': {'<f4': 5126, '<u2': 5123, '<u4': 5125}[t], 'count': len(X), 'type': ty}); return len(g.g['accessors']) - 1
def hang(g, sh, names, J):
    """the back of a hem just over the knee goes with the calf, up to half"""
    ss = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1)); n = 0
    for p in sh:
        A = p['attributes']; P, K, W = g.get(A['POSITION']), g.get(A['JOINTS_0']).astype(int), g.get(A['WEIGHTS_0']); W = W / W.sum(1, keepdims=True); shin = [names.index('shin_' + S) for S in 'lr']; low = P[:, 1] < P[:, 1].min() + .03
        for S, k in zip('lr', shin):
            at = J('shin_' + S); mine = (P[:, 0] - (J('shin_l')[0] + J('shin_r')[0]) / 2) * (1 if at[0] > J('shin_' + 'rl'['lr'.index(S)])[0] else -1) > 0
            if not -.01 < P[mine, 1].min() - at[1] < .046 or (W * (K == k)).sum(1)[mine & low].mean() > .3: continue
            t = .55 * mine * ss(-.01, .035, at[2] - P[:, 2]) * (1 - ss(at[1] + .02, at[1] + .10, P[:, 1])); i = np.arange(len(P)); W = W * (1 - t)[:, None]; has = (K == k).any(1); c = np.where(has, (K == k).argmax(1), W.argmin(1)); W[i, c] = np.where(has, W[i, c] + t, np.where(t > W[i, c], t, W[i, c])); K[i, c] = np.where(has | (t > 0) & (W[i, c] == t), k, K[i, c]); W /= W.sum(1, keepdims=True); n += (t > .05).sum()
        if n: A['JOINTS_0'] = store(g, K, '<u2', 'VEC4'); A['WEIGHTS_0'] = store(g, W, '<f4', 'VEC4')
    return n
def inside(src, dst):
    g = Glb(src); M = g.g['meshes']; names = [g.g['nodes'][i]['name'] for i in g.g['skins'][0]['joints']]; at = np.linalg.inv(g.get(g.g['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3]; J = lambda k: at[names.index(k)]
    sh = [m['primitives'][0] for m in M if m.get('name') == 'shorts']; body = M[0]['primitives'][0]['attributes']; get = lambda A, k: g.get(A[k])
    if not sh: g.save(dst); print(f'{dst.split("/")[-1]}: no shorts'); return
    hung = hang(g, sh, names, J); C = np.concatenate([get(p['attributes'], 'POSITION') for p in sh]); CJ = np.concatenate([get(p['attributes'], 'JOINTS_0') for p in sh]); CW = np.concatenate([get(p['attributes'], 'WEIGHTS_0') for p in sh]); CW = CW / CW.sum(1, keepdims=True)
    P, BJ, BW = get(body, 'POSITION'), get(body, 'JOINTS_0').astype(int), get(body, 'WEIGHTS_0'); BW = BW / np.maximum(BW.sum(1, keepdims=True), 1e-9); used = np.zeros(len(P), bool); used[g.get(M[0]['primitives'][0]['indices']).astype(int)] = True
    has = lambda J_, W_, ks: (W_ * np.isin(np.array(names)[J_.astype(int)], ks)).sum(1); V, F, said = [], [], []
    mid_ = (J('thigh_l')[0] + J('thigh_r')[0]) / 2; side = []      # (each wall keeps to its own leg: one caught on the other's stretched across between them, feet apart)
    for S in 'lr':
        hip, knee = J('thigh_' + S), J('shin_' + S); L = np.linalg.norm(knee - hip); u = (knee - hip) / L; f = np.array([0, 0, 1.]); f -= u * (f @ u); f /= np.linalg.norm(f); s = np.cross(u, f); leg = ('thigh_' + S, 'thigh_twist_' + S, 'shin_' + S)
        def ring(X, h, wide, q): m = abs((X - hip) @ u - h) < wide; return sectors(np.c_[(X[m] - hip) @ f, (X[m] - hip) @ s], q=q) if m.any() else None
        skin = P[used & (has(BJ, BW, leg) > .6)]; own_ = (C[:, 0] - mid_) * np.sign(hip[0] - mid_) > .004; cloth = C[(has(CJ, CW, leg) > .5) & own_]; end = np.percentile((skin - hip) @ u, .3); hem = ((cloth - hip) @ u).max(); a = end + .022; r0 = ring(skin, a, .014, 30); R = []
        t = np.arange(SIDES) * 2 * np.pi / SIDES; out = lambda h, r: hip + u * h + (np.cos(t) * r)[:, None] * f + (np.sin(t) * r)[:, None] * s
        if hem > 1.25 * L: continue      # (long trousers: nothing to see up)
        q = cloth - hip; h = q @ u; q = q - h[:, None] * u; an, far = np.arctan2(q @ s, q @ f), np.linalg.norm(q, axis=1); X = []
        for x in t:      # (the innermost cloth that way, just past where his skin ends)
            m = np.flatnonzero((abs(h - end + .02) < .022) & (abs((an - x + np.pi) % (2 * np.pi) - np.pi) < 1.6 * np.pi / SIDES)); X.append(hip + u * h[m[far[m].argmin()]] + q[m[far[m].argmin()]] * .94 if len(m) else None)
        X = np.array([x if x is not None else next(X[(k + d) % SIDES] for d in range(1, SIDES) if X[(k + d) % SIDES] is not None) for k, x in enumerate(X)]); R = [out(a, r0 * .93), out(end + .002, r0), X]
        tube(R, V, F); side += [S] * (len(V) - len(side)); said.append(f'{S}: skin stops {(hem - end) * 100:.1f} cm inside the hem')
    if not F: import shutil; shutil.copy(src, dst); print(f'{dst.split("/")[-1]}: long trousers, nothing to add'); return
    V, F = np.array(V), np.array(F); n = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, F[:, i], fn)
    near = cKDTree(C).query(V)[1]; CJ2, CW2 = CJ[near].copy(), CW[near].copy(); nm = np.array(names)[CJ2.astype(int)]
    for S, o in ('l', 'r'), ('r', 'l'): q = np.array(side) == S; CW2[q] *= ~np.isin(nm[q], ['thigh_' + o, 'thigh_twist_' + o, 'shin_' + o]); w_ = CW2[q].sum(1); k_ = np.flatnonzero(q)[w_ < .2]; CJ2[k_, 0] = names.index('thigh_' + S); CW2[k_] = [1, 0, 0, 0]
    CW2 /= CW2.sum(1, keepdims=True); p = sh[0]; A = p['attributes']; mat = g.g['materials'][p['material']]; im = g.g['images'][g.g['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = g.g['bufferViews'][im['bufferView']]; o = g.o + v.get('byteOffset', 0)
    I = np.asarray(Image.open(io.BytesIO(bytes(g.b[o:o + v['byteLength']]))).convert('RGB')).astype(float); H, W = I.shape[:2]; T = np.concatenate([get(q['attributes'], 'TEXCOORD_0') for q in sh]) % 1; own = np.median(I[(T[:, 1] * (H - 1)).astype(int), (T[:, 0] * (W - 1)).astype(int)], 0)
    want = own * SHADE; k = 9; soft = np.stack([uniform_filter(I[..., c], k) for c in range(3)], -1); rough = np.stack([uniform_filter(I[..., c] ** 2, k) for c in range(3)], -1) - soft ** 2; cost = abs(soft - want).sum(-1) + np.sqrt(np.maximum(rough, 0)).sum(-1); y, x = np.unravel_index(cost[k:-k, k:-k].argmin(), cost[k:-k, k:-k].shape); y, x = y + k, x + k
    def add(key, X, t, ty):
        k = store(g, np.concatenate([g.get(A[key]) if key else g.get(p['indices']).reshape(-1, 1), X]), t, ty, not key)
        if key == 'POSITION': q = g.get(k); g.g['accessors'][k].update(min=q.min(0).tolist(), max=q.max(0).tolist())
        return k
    base = g.g['accessors'][A['POSITION']]['count']; ci = add(None, (F + base).reshape(-1, 1), '<u4', 'SCALAR'); new = {'POSITION': add('POSITION', V, '<f4', 'VEC3'), 'NORMAL': add('NORMAL', n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9), '<f4', 'VEC3'), 'TEXCOORD_0': add('TEXCOORD_0', np.tile([(x + .5) / W, (y + .5) / H], (len(V), 1)), '<f4', 'VEC2'), 'JOINTS_0': add('JOINTS_0', CJ2, '<u2', 'VEC4'), 'WEIGHTS_0': add('WEIGHTS_0', CW2, '<f4', 'VEC4')}
    assert set(new) == set(A), set(A); p['attributes'] = new; p['indices'] = ci; g.g['buffers'][0]['byteLength'] = len(g.b) - g.o; bn = len(g.b) - g.o; g.b += b'\0' * (-bn % 4); g.g['buffers'][0]['byteLength'] = len(g.b) - g.o
    import struct; j = json.dumps(g.g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); r = bytes(g.b[g.o:]); open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(r)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(r), b'BIN\0') + r)
    print(f'{dst.split("/")[-1]}: {len(F)} triangles inside the shorts, colour {soft[y, x].round().astype(int).tolist()} (cloth {own.round().astype(int).tolist()}); ' + '; '.join(said) + (f'; {hung} points at the back of the hem go with the calf' if hung else ''))
if __name__ == '__main__': inside(*sys.argv[1:3])
