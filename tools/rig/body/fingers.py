# FINGERS BY THE HEIGHT OF WHOEVER'S THEY ARE (the owner, 31 December 2026: "The fingers seem quite long, I need these adjusted by the height of the character"):
#   python3 fingers.py <in.glb> <out.glb> [finger, share of their height] [palm, the same, at most]
# A real middle finger, knuckle's joint to tip, is about 5.2% of somebody's height, and wrist to that knuckle about 5.4%. The hands were made at 5.6 to 6.5%.
# Works on a finished model (body, clothes and bones), so nobody's built again: every finger bone and the skin on it drawn along itself towards the knuckle by one share, the palm towards the wrist, no thinner.
# Nobody's fingers get longer. hands.py's use() has the same rule for whoever's made next (`by_height`).
import sys, json, struct, numpy as np
FINGER, PALM = .051, .055
unit = lambda v: v / np.linalg.norm(v)
def by_height(h, hand, palm, long):
    """people.py's palm and long, by the rule (1 of each is .1007 and .1075 m on a hand of 1)"""
    return min(palm, PALM * h / (.1007 * hand)), min(long, FINGER * h / (.1075 * hand))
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
    prims = [pr for m in g['meshes'] for pr in m['primitives'] if 'JOINTS_0' in pr['attributes']]; V = []
    for pr in prims:
        P = G.get(pr['attributes']['POSITION']); W = np.zeros((len(P), len(name)))
        for q in (0, 1):
            if f'JOINTS_{q}' in pr['attributes']: j, w = G.get(pr['attributes'][f'JOINTS_{q}']).astype(int), G.get(pr['attributes'][f'WEIGHTS_{q}']); [np.add.at(W, (np.arange(len(P)), j[:, c]), w[:, c]) for c in range(4)]
        V.append((pr, P, W / np.maximum(W.sum(1, keepdims=True), 1e-9)))
    h = max(p.max(0)[1] for _, p, _ in V) - min(p.min(0)[1] for _, p, _ in V); J2 = J.copy(); maps = {}; told = []
    for sd in 'lr':
        O, F1 = J[ix['hand_' + sd]], ('index', 'middle', 'ring', 'little'); al = J[ix['middle_01_' + sd]] - O; pl = np.linalg.norm(al); al = unit(al); seg = {}
        for f in F1 + ('thumb',):
            js = [ix[f'{f}_0{i}_{sd}'] for i in (1, 2, 3)]; mine = [P[W[:, js[2]] > .6] for _, P, W in V]; mine = np.concatenate([m for m in mine if len(m)]); end = mine[np.argsort(-((mine - J[js[2]]) @ unit(J[js[2]] - J[js[1]])))[:6]].mean(0); seg[f] = js, [J[js[0]], J[js[1]], J[js[2]], end]
        ln = lambda p: sum(np.linalg.norm(b - a) for a, b in zip(p, p[1:])); k = min(1., finger * h / ln(seg['middle'][1])); kp = min(1., palm * h / pl); told.append((sd, ln(seg['middle'][1]), k, pl, kp))
        soft = lambda t: np.where(t < 0, 0, np.where(t < .02, t * t / .04, t - .01)); full = float(soft(np.array(pl)));      # (nothing moves at the wrist)
        hand = lambda p, kp=kp: p + (soft((p - O) @ al) * pl * (kp - 1) / full)[:, None] * al
        for f, (js, p) in seg.items():
            q = [hand(p[0][None])[0]]; kk = [k, k, k] if f != 'thumb' else [(1 + k) / 2, k, k]
            for a, b, c in zip(p, p[1:], kk): q.append(q[-1] + (b - a) * c)
            for i, j in enumerate(js):
                d = unit(p[i + 1] - p[i]); mp = lambda x, o=p[i], n=q[i], d=d, c=kk[i]: n + (x - o) + (np.maximum((x - o) @ d, 0) * (c - 1))[:, None] * d; maps[j] = mp; J2[j] = q[i]
                b = ix.get(f'{f}_j{i + 1}_{sd}')
                if b is not None: maps[b] = mp; J2[b] = mp(J[b][None])[0]
        maps[ix['hand_' + sd]] = hand
        for b, nm in enumerate(name):      # (anything else hung on the hand: goes with the palm)
            if nm.endswith('_' + sd) and b not in maps and any(name[c] == 'hand_' + sd for c in up(G, jn, b)): maps[b] = hand; J2[b] = hand(J[b][None])[0]
    for pr, P, W in V:
        on = W[:, list(maps)].sum(1) > 1e-4
        if not on.any(): continue
        o = np.zeros((on.sum(), 3)); p, w = P[on], W[on]
        for b in range(len(name)): 
            if w[:, b].any(): o += w[:, b, None] * (maps[b](p) if b in maps else p)
        P = P.copy(); P[on] = o; G.put(pr['attributes']['POSITION'], P)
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
    G.save(dst)
    if say: print(f'{h:.2f} m tall:', *(f'{sd}: finger {100 * a:.1f} to {100 * a * k:.1f} cm, palm {100 * b:.1f} to {100 * b * q:.1f}.' for sd, a, k, b, q in told))
    return told
def up(G, jn, b):
    o = []; i = G.par.get(jn[b])
    while i is not None and i in jn: o.append(jn.index(i)); i = G.par.get(i)
    return o
if __name__ == '__main__': adjust(sys.argv[1], sys.argv[2], *map(float, sys.argv[3:5]))
