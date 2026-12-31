# FINGERS BY THE HEIGHT OF WHOEVER'S THEY ARE (the owner, 31 December 2026: "The fingers seem quite long, I need these adjusted by the height of the character"):
#   python3 fingers.py <in.glb> <out.glb> [finger, share of their height] [palm, the same, at most]
# A real middle finger, knuckle's joint to tip, is about 5.2% of somebody's height, and wrist to that knuckle about 5.4%. The hands were made at 5.6 to 6.5%.
#   python3 fingers.py measure <.glb> [.glb ...]      only says how long they are
# Works on a finished model (body, clothes and bones), so nobody's built again. The length comes out of the middle of each bone: knuckles, nails, thickness and curl go along as they are, and the end bone,
# half of it nail, gives up only half its share (the other two make it up). The palm gives between the wrist and the knuckles. Watches and bands stay put; nothing above the wrist is written at all (`same`).
# Nobody's fingers get longer. hands.py's use() has the same rule for whoever's made next (`by_height`).
import sys, json, struct, numpy as np
FINGER, PALM = .051, .055
unit = lambda v: v / np.linalg.norm(v)
ease = lambda u: (lambda c: c * c * (3 - 2 * c))(np.clip(u, 0, 1))
NAIL = .45; WORN = ('watch', 'face', 'band', 'bracelet')      # (how far along the end bone the nail starts; what's worn on a wrist)
def by_height(h, hand, palm, long):
    """people.py's palm and long, by the rule: h his height as he's finished (hair, hat and soles too). Measured on six people as they were built, right to .1 mm: a hand of 1 has a palm of .1079 palm - .0068 m and a middle finger of .1032 long + .0061 (the fingertip's pad stays as it is)"""
    return min(palm, (PALM * h / hand + .00684) / .10789), min(long, (FINGER * h / hand - .00612) / .10318)
class Glb:
    def __init__(s, p):
        b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.g = json.loads(b[20:20 + n]); s.o = 28 + n; s.b = bytearray(b); s.n = n; N = s.g['nodes']; s.par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
    def at(s, i): a = s.g['accessors'][i]; v = s.g['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5121: 'u1', 5125: '<u4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; w = np.dtype(t).itemsize * k; st = v.get('byteStride', w); return s.o + v.get('byteOffset', 0) + a.get('byteOffset', 0), a, t, k, w, st
    def get(s, i):
        o, a, t, k, w, st = s.at(i); r = np.lib.stride_tricks.as_strided(np.frombuffer(bytes(s.b[o:o + st * (a['count'] - 1) + w]), 'u1'), (a['count'], w), (st, 1)); r = np.frombuffer(r.tobytes(), t).reshape(-1, k).astype(float); return r / {'u1': 255, '<u2': 65535}[t] if a.get('normalized') else r
    def put(s, i, X):
        o, a, t, k, w, st = s.at(i); assert t == '<f4'; X = np.asarray(X, '<f4').reshape(-1, k)
        for j, r in enumerate(X) if st != w else (): s.b[o + j * st:o + j * st + w] = r.tobytes()
        if st == w: s.b[o:o + w * len(X)] = X.tobytes()
        if k == 3: a['min'], a['max'] = X.min(0).tolist(), X.max(0).tolist()
    def local(s, i):
        x = s.g['nodes'][i]; m = np.eye(4)
        if 'matrix' in x: return np.array(x['matrix'], float).reshape(4, 4).T
        a, b, c, d = x.get('rotation', [0, 0, 0, 1.]); m[:3, :3] = np.array([[1 - 2 * (b * b + c * c), 2 * (a * b - c * d), 2 * (a * c + b * d)], [2 * (a * b + c * d), 1 - 2 * (a * a + c * c), 2 * (b * c - a * d)], [2 * (a * c - b * d), 2 * (b * c + a * d), 1 - 2 * (a * a + b * b)]]) * np.array(x.get('scale', [1, 1, 1.])); m[:3, 3] = x.get('translation', [0, 0, 0]); return m
    def world(s, i): return (s.world(s.par[i]) if i in s.par else np.eye(4)) @ s.local(i)
    def save(s, p): j = json.dumps(s.g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); r = bytes(s.b[20 + s.n:]); open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + len(r)) + struct.pack('<I4s', len(j), b'JSON') + j + r)
def adjust(src, dst, finger=FINGER, palm=PALM, say=True):
    G = Glb(src); g = G.g; N = g['nodes']; sk = g['skins'][0]; assert len({json.dumps(x['joints']) for x in g['skins']}) == 1; jn = sk['joints']; name = [N[i]['name'] for i in jn]; ix = {k: i for i, k in enumerate(name)}
    I = [np.array(m).reshape(4, 4).T for m in G.get(sk['inverseBindMatrices'])]; B = [np.linalg.inv(m) for m in I]; J = np.array([m[:3, 3] for m in B])      # (where each bone is as the skin's bound)
    V = []
    for m in g['meshes']:
        for pr in m['primitives']:
            if 'JOINTS_0' not in pr['attributes']: continue
            P = G.get(pr['attributes']['POSITION']); W = np.zeros((len(P), len(name)))
            for q in (0, 1):
                if f'JOINTS_{q}' in pr['attributes']: j, w = G.get(pr['attributes'][f'JOINTS_{q}']).astype(int), G.get(pr['attributes'][f'WEIGHTS_{q}']); [np.add.at(W, (np.arange(len(P)), j[:, c]), w[:, c]) for c in range(4)]
            V.append((pr, P, W / np.maximum(W.sum(1, keepdims=True), 1e-9), m.get('name') in WORN))
    h = max(p.max(0)[1] for _, p, _, _ in V) - min(p.min(0)[1] for _, p, _, _ in V); J2 = J.copy(); maps = {}; told = []
    ln = lambda p: sum(np.linalg.norm(b - a) for a, b in zip(p, p[1:]))
    def drawn(o, n, d, by, to):      # (a piece of skin that starts at o, now at n: `by` metres shorter along d by the time it's `to` along, and the same shape from there on)
        return lambda x: n + (x - o) - (by * ease(((x - o) @ d) / to))[:, None] * d
    def one(sd):      # (each hand from its own numbers)
        O = J[ix['hand_' + sd]]; al = J[ix['middle_01_' + sd]] - O; pl = np.linalg.norm(al); al = unit(al); seg = {}
        for f in ('index', 'middle', 'ring', 'little', 'thumb'):
            js = [ix[f'{f}_0{i}_{sd}'] for i in (1, 2, 3)]; mine = [P[W[:, js[2]] > .6] for _, P, W, _ in V]; mine = np.concatenate([m for m in mine if len(m)]); end = mine[np.argsort(-((mine - J[js[2]]) @ unit(J[js[2]] - J[js[1]])))[:6]].mean(0); seg[f] = js, [J[js[0]], J[js[1]], J[js[2]], end]
        m = seg['middle'][1]; L = ln(m); Le = np.linalg.norm(m[3] - m[2]); k = min(1., finger * h / L); kp = min(1., palm * h / pl); ke = (1 + k) / 2; kk = (k * L - ke * Le) / (L - Le); told.append((sd, L, k, pl, kp)); start = O + .15 * pl * al
        hand = drawn(start, start, al, pl * (1 - kp), .65 * pl)      # (nothing at the wrist; all of it by the knuckles, so they keep their row)
        for f, (js, p) in seg.items():
            q = [hand(p[0][None])[0]]; ks = [kk, kk, ke] if f != 'thumb' else [(1 + kk) / 2, kk, ke]
            for i, j in enumerate(js):
                l = np.linalg.norm(p[i + 1] - p[i]); d = (p[i + 1] - p[i]) / l; q.append(q[-1] + d * l * ks[i]); mp = lambda x, g=drawn(p[i], q[i], d, l * (1 - ks[i]), l * (NAIL if i == 2 else 1)): x + (g(x) - x) * ease(((x - O) @ al) / (.15 * pl))[:, None]; maps[j] = mp;      # (and none of it above the wrist: the thumb's root reaches there)
                J2[j] = q[i]
                b = ix.get(f'{f}_j{i + 1}_{sd}')
                if b is not None: maps[b] = mp; J2[b] = mp(J[b][None])[0]
        maps[ix['hand_' + sd]] = hand
        for b, nm in enumerate(name):      # (anything else hung on the hand: goes with the palm)
            if nm.endswith('_' + sd) and b not in maps and any(name[c] == 'hand_' + sd for c in up(G, jn, b)): maps[b] = hand; J2[b] = hand(J[b][None])[0]
    one('l'); one('r')
    for pr, P, W, worn in V:
        on = np.where(W[:, list(maps)].sum(1) > 1e-4)[0]
        if not len(on) or worn: continue
        p, w = P[on], W[on]; o = sum(w[:, b, None] * (maps[b](p) - p) for b in maps if w[:, b].any()); k = np.abs(o).max(1) > 1e-7; at_, a_, t_, _, _, st = G.at(pr['attributes']['POSITION'])
        for i, x in zip(on[k], (p + o)[k].astype('<f4')): G.b[at_ + i * st:at_ + i * st + 12] = x.tobytes()      # (only what moves)
        X = G.get(pr['attributes']['POSITION']); a_['min'], a_['max'] = X.min(0).tolist(), X.max(0).tolist()
    W0 = [G.world(i) for i in jn]; Iv = []
    for b, m in enumerate(B): m = m.copy(); m[:3, 3] = J2[b]; Iv.append(np.linalg.inv(m).T)
    done = set()
    for s_ in g['skins']:
        if s_['inverseBindMatrices'] not in done: G.put(s_['inverseBindMatrices'], np.array(Iv).reshape(-1, 16)); done.add(s_['inverseBindMatrices'])
    for b, i in enumerate(jn):      # (each bone's place on the one it hangs from, whatever pose the file stands in: measured as the skin's bound)
        a = G.par.get(i); a = jn.index(a) if a in jn else None
        if a is None or (np.allclose(J2[b], J[b]) and np.allclose(J2[a], J[a])): continue
        R = np.linalg.inv(B[a]); t = (R @ np.r_[J2[b] , 1] - R @ np.r_[J2[a], 1])[:3] - ((R @ np.r_[J[b], 1]) - (R @ np.r_[J[a], 1]))[:3]; x = N[i]
        if 'matrix' in x: m = np.array(x['matrix'], float).reshape(4, 4).T; m[:3, 3] += t; x['matrix'] = m.T.reshape(-1).tolist()
        else: x['translation'] = (np.array(x.get('translation', [0, 0, 0]), float) + t).tolist()
    if dst: G.save(dst)
    if say: print(f'{h:.2f} m tall:', *(f'{sd}: finger {100 * a:.1f} to {100 * a * k:.1f} cm, palm {100 * b:.1f} to {100 * b * q:.1f}.' for sd, a, k, b, q in told))
    return told
def up(G, jn, b):
    o = []; i = G.par.get(jn[b])
    while i is not None and i in jn: o.append(jn.index(i)); i = G.par.get(i)
    return o
def measure(src): t = adjust(src, None, say=False)[0]; return t[1], t[3]
def same(a, b, say=True):
    """proof: only skin past the wrist has moved, and nothing else in the file but the hands' bones is different"""
    A, B = Glb(a), Glb(b); jn = A.g['skins'][0]['joints']; name = [A.g['nodes'][i]['name'] for i in jn]; J = {k: np.linalg.inv(np.array(m).reshape(4, 4).T)[:3, 3] for k, m in zip(name, A.get(A.g['skins'][0]['inverseBindMatrices']))}; pos = {p['attributes']['POSITION'] for m in A.g['meshes'] for p in m['primitives']}; inv = {s['inverseBindMatrices'] for s in A.g['skins']}; moved, above, n = 0, 0, 0
    for i in range(len(A.g['accessors'])):
        x, y = A.get(i), B.get(i)
        if i in pos:
            k = np.where((x != y).any(1))[0]; moved += len(k); n += len(x)
            for sd in 'lr': al = unit(J['middle_01_' + sd] - J['hand_' + sd]); q = k[(x[k, 0] > 0) == (sd == 'l')]; above += int(((x[q] - J['hand_' + sd]) @ al < 0).sum())
        elif i not in inv: assert np.array_equal(x, y), i
    for v, w in zip(A.g['bufferViews'], B.g['bufferViews']):      # (pictures and the rest, byte for byte)
        if not any(c.get('bufferView') == A.g['bufferViews'].index(v) for c in A.g['accessors']): o = v.get('byteOffset', 0); assert A.b[A.o + o:A.o + o + v['byteLength']] == B.b[B.o + o:B.o + o + v['byteLength']]
    other = [A.g['nodes'][i]['name'] for i in range(len(A.g['nodes'])) if A.g['nodes'][i] != B.g['nodes'][i] and not (A.g['nodes'][i]['name'][-2:] in ('_l', '_r') and A.g['nodes'][i]['name'].split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'little'))]
    assert not above and not other, (above, other)
    from scipy.spatial import cKDTree; pr = A.g['meshes'][0]['primitives'][0]['attributes']; top = np.take_along_axis(A.get(pr['JOINTS_0']).astype(int), A.get(pr['WEIGHTS_0']).argmax(1)[:, None], 1)[:, 0]; of = lambda sd: np.isin(top, [i for i, n in enumerate(name) if n.endswith('_' + sd) and n.split('_')[0] in ('hand', 'thumb', 'index', 'middle', 'ring', 'little')])
    two = lambda G: (lambda P: 1000 * cKDTree(P[of('l')]).query(P[of('r')] * [-1, 1, 1])[0].max())(G.get(pr['POSITION'])); a_, b_ = two(A), two(B)      # (every point of both hands, moved or not)
    assert b_ < a_ + .5, f'the two hands no longer match: {b_:.1f} mm, {a_:.1f} before'      # (31 December 2026: the left palm was worked out from the right hand's numbers and stayed behind, a crack across the knuckles)
    if say: print(f'  {moved} of {n} points moved, none above the wrist; every other point, all shading, colours, weights, triangles and pictures, and every other bone: identical')
if __name__ == '__main__':
    if sys.argv[1] == 'measure':
        for p in sys.argv[2:]: G = Glb(p); ys = [y for m in G.g['meshes'] for q in m['primitives'] for y in (G.g['accessors'][q['attributes']['POSITION']]['min'][1], G.g['accessors'][q['attributes']['POSITION']]['max'][1])]; h = max(ys) - min(ys); f, l = measure(p); print(f'{p.split("/")[-1]:28s} {h:.2f} m, middle finger {100 * f:.1f} cm = {100 * f / h:.2f}%, palm {100 * l:.1f} = {100 * l / h:.2f}%', '' if f / h < FINGER * 1.005 and l / h < PALM * 1.005 else ' LONG')
    else: adjust(sys.argv[1], sys.argv[2], *map(float, sys.argv[3:5])); same(sys.argv[1], sys.argv[2])
