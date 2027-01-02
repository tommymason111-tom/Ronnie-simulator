# A NEW BODY AS THE GAME WANTS A BODY: python3 body.py <body.glb, or the dressed one (its clothes come too)> <out folder>
# The game's emotes, holds and joint limits run on a stand-in made here from the new body (stood with his arms straight out, as the
# game's people are made; its bones in the game's order; the game's own remade hands' joints put where this body's are): <out>/game.glb. What's
# filmed is the new body itself, moved by that one's bones: <out>/body.glb (his knees through walk/knees.py), and <out>/body.json has
# his joints, what the game is told about him, and each bone's turn from arms-out to how the new body stands.
import sys, os, json, struct, gzip, base64, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../walk')
from glb import load
import knees
ROOT = HERE + '/../../..'
unit = lambda v: v / np.linalg.norm(v)
def between(a, b):
    a, b = unit(a), unit(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def about(p, R, to=None): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = (p if to is None else to) - R @ p; return M
def head(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def attr(g, B, name, pr=None):
    a = g['accessors'][(pr or g['meshes'][0]['primitives'][0])['attributes'][name]]; v = g['bufferViews'][a['bufferView']]; dt = {5121: '<u1', 5123: '<u2', 5126: '<f4'}[a['componentType']]; k = {'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(B, dt, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)
def similar(A, B):
    """the turn, size and place that bring points A nearest B"""
    a, b = A.mean(0), B.mean(0); U, S, V = np.linalg.svd((A - a).T @ (B - b)); d = np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))]); R = V.T @ d @ U.T; s = (S * np.diag(d)).sum() / ((A - a) ** 2).sum(); return R, s, b - s * R @ a
DIG = ('thumb', 'index', 'middle', 'ring', 'little')

def spine(path, m=0, q=0):
    """his trunk's skin shared out between hips, spine and chest by height alone, evenly: as made, the breastbone and the chest either side of it were on different bones at one height, and parted when he bent"""
    b = bytearray(open(path, 'rb').read()); g, B = head(path); at = 28 + struct.unpack('<I', b[12:16])[0]; pr = g['meshes'][m]['primitives'][q]; prim = pr['attributes']; names = [g['nodes'][i]['name'] for i in g['skins'][0]['joints']]; Jo, W, P = attr(g, B, 'JOINTS_0', pr).astype(int), attr(g, B, 'WEIGHTS_0', pr), attr(g, B, 'POSITION', pr); W /= W.sum(1, keepdims=True)
    J = load(path)['J']; T = [names.index(k) for k in ('hips', 'spine_01', 'spine_02', 'chest')]; full = np.zeros((len(P), len(names))); np.add.at(full, (np.arange(len(P))[:, None], Jo), W); share = full[:, T].sum(1); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); y = P[:, 1]; a, c, d = (st(J[k][1] - w, J[k][1] + w, y) for k, w in (('spine_01', .07), ('spine_02', .075), ('chest', .09)))
    full[:, T] = share[:, None] * np.stack([1 - a, a - np.minimum(a, c), np.minimum(a, c) - np.minimum(c, d), np.minimum(c, d)], 1); I = np.argsort(-full, 1)[:, :4]; w = np.take_along_axis(full, I, 1); w /= w.sum(1, keepdims=True)
    for k, v in (('JOINTS_0', I), ('WEIGHTS_0', w)):
        c = g['accessors'][prim[k]]; bv = g['bufferViews'][c['bufferView']]; t = {5121: '<u1', 5123: '<u2', 5126: '<f4'}[c['componentType']]; v = v if k == 'JOINTS_0' or t == '<f4' else np.round(v * (255 if t == '<u1' else 65535)); r = v.astype(t).tobytes(); o = at + bv.get('byteOffset', 0) + c.get('byteOffset', 0); assert bv.get('byteStride', 0) in (0, len(r) // len(v)); b[o:o + len(r)] = r
    open(path, 'wb').write(b)

def shoulders(path, m=0, q=0, times=60, far=.2):
    """the skin round each shoulder shared out evenly between chest, collarbone and arm: as made it jumped by up to a quarter between points 6 mm apart, a ledge down his side and a nick on top with his arms up. Five bones meet there and a point has room for four: the fifth's share comes off all of them, so none is cut off short"""
    b = bytearray(open(path, 'rb').read()); g, B = head(path); at = 28 + struct.unpack('<I', b[12:16])[0]; pr = g['meshes'][m]['primitives'][q]; prim = pr['attributes']; names = [g['nodes'][i]['name'] for i in g['skins'][0]['joints']]
    Jo, W, P = attr(g, B, 'JOINTS_0', pr).astype(int), attr(g, B, 'WEIGHTS_0', pr), attr(g, B, 'POSITION', pr); W /= W.sum(1, keepdims=True); J = load(path)['J']; full = np.zeros((len(P), len(names))); np.add.at(full, (np.arange(len(P))[:, None], Jo), W)
    c = g['accessors'][pr['indices']]; v = g['bufferViews'][c['bufferView']]; F = np.frombuffer(bytes(B), {5123: '<u2', 5125: '<u4'}[c['componentType']], c['count'], v.get('byteOffset', 0) + c.get('byteOffset', 0)).reshape(-1, 3)
    _, one, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); V, X = P[one], full[one]; E = np.unique(np.sort(inv[np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])], 1), axis=0); E = E[E[:, 0] != E[:, 1]]
    from scipy.sparse import coo_matrix, diags; A = coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(len(V),) * 2).tocsr(); A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    d = np.minimum(*(np.linalg.norm(V - J['upperarm_' + s], axis=1) for s in 'lr')); t = np.clip((far - d) / (far * .4), 0, 1); m = (t * t * (3 - 2 * t))[:, None] * .6
    for _ in range(times): X = X * (1 - m) + (A @ X) * m
    I = np.argsort(-X, 1); w = np.take_along_axis(X, I[:, :5], 1); w = np.where(m > 0, np.maximum(w[:, :4] - w[:, 4:], 0), w[:, :4]); w /= w.sum(1, keepdims=True); I, w = I[:, :4][inv], w[inv]
    for k, v in (('JOINTS_0', I), ('WEIGHTS_0', w)):
        c = g['accessors'][prim[k]]; bv = g['bufferViews'][c['bufferView']]; t = {5121: '<u1', 5123: '<u2', 5126: '<f4'}[c['componentType']]; v = v if k == 'JOINTS_0' or t == '<f4' else np.round(v * (255 if t == '<u1' else 65535)); r = v.astype(t).tobytes(); o = at + bv.get('byteOffset', 0) + c.get('byteOffset', 0); assert bv.get('byteStride', 0) in (0, len(r) // len(v)); b[o:o + len(r)] = r
    open(path, 'wb').write(b)
def gutters(path):
    """every empty dot of each picture sheet takes the colour of the piece nearest it: left pale, it leaked in along the seams as thin light lines (Lewis's armpits)"""
    import io; from PIL import Image, ImageDraw; from scipy.ndimage import distance_transform_edt
    g, B = head(path); B = bytearray(B[:g['buffers'][0]['byteLength']]); use = {}
    for x in g['meshes'][1:]:
        for pr in x['primitives']:
            t = g['materials'][pr['material']]['pbrMetallicRoughness'].get('baseColorTexture')
            if t: use.setdefault(g['textures'][t['index']]['source'], []).append(pr)
    for n, prs in use.items():
        im = g['images'][n]; v = g['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); I = Image.open(io.BytesIO(bytes(B[o:o + v['byteLength']]))).convert('RGB'); w, h = I.size
        if w * h > 5e6: continue      # (the body's own sheet: all skin to its edges)
        A = np.array(I); U = Image.new('1', (w, h)); d = ImageDraw.Draw(U)
        for pr in prs:
            c = g['accessors'][pr['indices']]; bv = g['bufferViews'][c['bufferView']]; F = np.frombuffer(bytes(B), {5121: '<u1', 5123: '<u2', 5125: '<u4'}[c['componentType']], c['count'], bv.get('byteOffset', 0) + c.get('byteOffset', 0)).reshape(-1, 3); UV = attr(g, bytes(B), 'TEXCOORD_0', pr); [d.polygon([(a * w, b * h) for a, b in UV[t]], fill=1) for t in F]
        U = np.array(U); i = distance_transform_edt(~U, return_distances=False, return_indices=True); A[~U] = A[i[0][~U], i[1][~U]]; o = io.BytesIO(); Image.fromarray(A).save(o, 'JPEG', quality=94, subsampling=0); B.extend(b'\0' * (-len(B) % 4)); g['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(o.getvalue()))); B.extend(o.getvalue()); im.update(bufferView=len(g['bufferViews']) - 1, mimeType='image/jpeg'); print(f'gutters: {100 * (~U).mean():.0f}% of a {w} x {h} sheet filled')
    B.extend(b'\0' * (-len(B) % 4)); g['buffers'][0]['byteLength'] = len(B); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
def trunks(path):
    """his trunks solid right through. The seam between his legs is in the picture as slivers beside pieces of skin, so skin showed through it when his knees came up: those triangles get points of
    their own that all read the middle of a clean piece of cloth. And every empty dot of the picture takes the colour of the piece nearest it (drawn small, the gaps' colour leaks in)"""
    import io; from PIL import Image, ImageDraw; from scipy.ndimage import distance_transform_edt
    g, B = head(path); im = g['images'][g['textures'][g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = g['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); A = np.array(Image.open(io.BytesIO(B[o:o + v['byteLength']])).convert('RGB')); h, w = A.shape[:2]; q = load(path); P, F, top = q['P'], q['F'].copy(), q['J']['thigh_l'][1]; UV = attr(g, B, 'TEXCOORD_0'); C = P[F].mean(1); on = (np.abs(C[:, 0]) < .026) & (C[:, 1] > top - .119) & (C[:, 1] < top + .02)
    U = Image.new('1', (w, h)); d = ImageDraw.Draw(U); [d.polygon([(x * w, y * h) for x, y in UV[t]], fill=1) for t in F]; U = np.array(U); at = np.clip((UV[np.unique(F[(np.abs(C[:, 1] - top) < .06) & (np.abs(C[:, 0]) < .1)])] * [w, h]).astype(int), 0, w - 1); want = np.median(A[at[:, 1], at[:, 0]], 0); deep = distance_transform_edt((np.abs(A.astype(int) - want).sum(2) < 24) & U); y, x = np.unravel_index(deep.argmax(), deep.shape)
    i = distance_transform_edt(~U, return_distances=False, return_indices=True); A[~U] = A[i[0][~U], i[1][~U]]; own = np.unique(F[on]); new = np.full(len(P), -1); new[own] = len(P) + np.arange(len(own)); F[on] = new[F[on]]; B = bytearray(B[:g['buffers'][0]['byteLength']])
    def put(raw, **k): B.extend(b'\0' * (-len(B) % 4)); g['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(raw), **k)); B.extend(raw); return len(g['bufferViews']) - 1
    pr = g['meshes'][0]['primitives'][0]
    for k, a in pr['attributes'].items():
        c = g['accessors'][a]; bv = g['bufferViews'][c['bufferView']]; t = np.dtype({5121: '<u1', 5123: '<u2', 5126: '<f4'}[c['componentType']]); n = int(c['type'][3]); assert bv.get('byteStride', 0) in (0, n * t.itemsize); r = np.frombuffer(bytes(B), t, c['count'] * n, bv.get('byteOffset', 0) + c.get('byteOffset', 0)).reshape(-1, n); e = r[own].copy()
        if k == 'TEXCOORD_0': e[:] = [(x + .5) / w, (y + .5) / h]
        c.update(bufferView=put(np.r_[r, e].tobytes()), byteOffset=0, count=len(r) + len(e))
    c = g['accessors'][pr['indices']]; c.update(bufferView=put(F.astype('<u4').tobytes()), byteOffset=0, componentType=5125); o = io.BytesIO(); Image.fromarray(A).save(o, 'JPEG', quality=94, subsampling=0); im.update(bufferView=put(o.getvalue()), mimeType='image/jpeg'); B.extend(b'\0' * (-len(B) % 4)); g['buffers'][0]['byteLength'] = len(B); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(f'trunks: {int(on.sum())} triangles of the seam on clean cloth ({A[y, x].tolist()}, the cloth round them {want.astype(int).tolist()}, {deep.max():.0f} dots clear all round)')

def frame_of(G, fr, S, s, JT, P, Jo, W, names):
    """a hand's joints, hinges and lines, all this body's own (the fitted ones were up to 2 cm out, on the little finger, and tore it as it closed): each finger's hinge is square to the loose curl it was made with, its tip the end of its skin"""
    j = lambda k: np.array(JT[k + '_' + s]); w = j('hand'); al = unit(j('middle_01') - w); ac = j('index_01') - j('little_01'); ac = unit(ac - al * (ac @ al)); pm = np.cross(al, ac); pm *= np.sign(pm @ np.array(fr['palm'])); fr.update(wrist=w.tolist(), along=al.tolist(), across=ac.tolist(), palm=pm.tolist(), knuckle=j('middle_01').tolist())
    for d in DIG:
        p = [j(f'{d}_0{q}') for q in (1, 2, 3)]; i = names.index(f'{d}_03_{s}'); V = P[((Jo == i) * W).sum(1) > .8]; e = unit(p[2] - p[1]); r = (V - p[2]) @ e; tip = V[r > r.max() - .006].mean(0); u = [unit(p[1] - p[0]), e, unit(tip - p[2])]; fx = unit(np.cross(u[0], u[1]) + np.cross(u[1], u[2])); f = G[d]; f.update(dict(zip(('cmc', 'mcp', 'ip') if d == 'thumb' else ('mcp', 'pip', 'dip'), (q.tolist() for q in p))), tip=tip.tolist(), fx=fx.tolist(), d=u[0].tolist())
        f['r'] = float(np.median(np.linalg.norm(np.cross(V - p[2], u[2]), axis=1)))
        if d == 'thumb': f['pad'] = unit(np.cross(fx, u[2])).tolist()
        if 'L' in f: f['L'] = float(sum(np.linalg.norm(b_ - a_) for a_, b_ in zip(p, [*p[1:], tip])))
def relaxed(g, T, s):
    """his hand at rest, as the file has it (the relaxed hand the owner approved): each digit's three turns [x, y, z, w], as the game keeps them"""
    from scipy.spatial.transform import Rotation as Ro; loc = lambda k: Ro.from_quat(g['still'][k]); own = lambda k: Ro.identity() if k.startswith('hand_') else own(g['par'][k]) * loc(k); H = Ro.from_matrix(T['hand_' + s][:3, :3]); o = []
    for d in DIG: c = [H * own(f'{d}_0{q}_{s}') * H.inv() for q in (1, 2, 3)]; o.append([c[0].as_quat().tolist(), (c[0].inv() * c[1]).as_quat().tolist(), (c[1].inv() * c[2]).as_quat().tolist()])
    return o
def sleeved(J, names, P, N, UV, Jo, W, F):
    """long sleeves: the arm inside is gone from the file, and the game measures its lines off the skin. A plain arm in its place, in the stand-in only (nobody sees it)"""
    for s in 'lr':
        for a, b, r0, r1 in (('upperarm_', 'forearm_', .058, .046), ('forearm_', 'hand_', .046, .031)):
            p, q = J[a + s], J[b + s]; d = unit(q - p); y = (P - p) @ d / np.linalg.norm(q - p); near = (np.linalg.norm(P - p - np.outer(y * np.linalg.norm(q - p), d), axis=1) < .09) & (np.sign(P[:, 0]) == np.sign(p[0]))
            if all((near & (y > z) & (y < z + .2)).sum() > 20 for z in (.1, .3, .5, .7)): continue      # (skin all the way along)
            u = unit(np.cross(d, [0, 0, 1.])); v = np.cross(d, u); t = np.linspace(0, 2 * np.pi, 16, endpoint=False); c = np.cos(t)[:, None] * u + np.sin(t)[:, None] * v; h = np.linspace(.04, .97, 12); i = len(P); n = len(t)
            P = np.r_[P, np.concatenate([p + (q - p) * x + c * (r0 + (r1 - r0) * x) for x in h])]; N = np.r_[N, np.tile(c, (len(h), 1))]; UV = np.r_[UV, np.zeros((n * len(h), 2))]; jo = np.zeros((n * len(h), Jo.shape[1]), Jo.dtype); jo[:, 0] = names.index(a + s); w = np.zeros((n * len(h), W.shape[1])); w[:, 0] = 1; Jo = np.r_[Jo, jo]; W = np.r_[W, w]
            F = np.r_[F, np.array([[i + y * n + e, i + y * n + (e + 1) % n, i + (y + 1) * n + e] for y in range(len(h) - 1) for e in range(n)] + [[i + y * n + (e + 1) % n, i + (y + 1) * n + (e + 1) % n, i + (y + 1) * n + e] for y in range(len(h) - 1) for e in range(n)], F.dtype)]; print('a plain arm in his sleeve:', a + s)
    return P, N, UV, Jo, W, F
def main(src, out):
    os.makedirs(out, exist_ok=True); knees.fix(src, out + '/body.glb'); M = head(out + '/body.glb')[0]['meshes']; [f(out + '/body.glb', m, q) for m, x in enumerate(M) for q in range(len(x['primitives'])) for f in ((spine, shoulders) if m == 0 else (spine,))]; (gutters if len(M) > 1 else trunks)(out + '/body.glb'); g = load(out + '/body.glb'); hg, B = head(out + '/body.glb'); J = g['J']; N = attr(hg, B, 'NORMAL'); UV = attr(hg, B, 'TEXCOORD_0'); P, Jo, W = g['P'], g['Jo'], g['W'] / g['W'].sum(1, keepdims=True); names = g['names']; P, N, UV, Jo, W, g['F'] = sleeved(J, names, P, N, UV, Jo, W, g['F'])
    old, _ = head(ROOT + '/assets/squad/tommy_rig.glb'); rig0 = next(n for n in old['nodes'] if n.get('extras', {}).get('rig'))['extras']['rig']; b0 = {b['name']: b for b in rig0['bones']}
    # ---- arms straight out
    T = {k: np.eye(4) for k in names}; JT = dict(J)
    for s, q in (('l', 1), ('r', -1)):
        x = np.array([q, 0, 0.]); sh, el, wr = J['upperarm_' + s], J['forearm_' + s], J['hand_' + s]; e2 = sh + np.linalg.norm(el - sh) * x; w2 = e2 + np.linalg.norm(wr - el) * x; Ru, Rf = between(el - sh, x), between(wr - el, x)
        for k in names:
            if not k.endswith('_' + s): continue
            r = k[:-2]
            if r in ('upperarm', 'upperarm_twist'): T[k] = about(sh, Ru)
            elif r in ('forearm', 'forearm_twist'): T[k] = about(el, Rf, e2)
            elif r == 'hand' or r.split('_')[0] in DIG: T[k] = about(wr, between(Rf @ (J['middle_01_' + s] - wr), x) @ Rf, w2)      # (and the hand in line with the forearm: the body's made with it drooping 20 degrees at the wrist, and hung that much bent)
            else: continue
            JT[k] = (T[k] @ np.r_[J[k], 1])[:3]
    A = np.array([T[k] for k in names]); H = np.c_[P, np.ones(len(P))]; PT = np.einsum('vk,vkij,vj->vi', W, A[Jo], H)[:, :3]; NT = np.einsum('vk,vkij,vj->vi', W, A[Jo][..., :3, :3], N); NT /= np.linalg.norm(NT, axis=1, keepdims=True) + 1e-9
    # ---- the game's order of bones: its 32 first, then his face's and fingers'
    drv = [b['name'] for b in rig0['bones'][:rig0['drivers']]]; rest = [k for k in names if k not in drv]; order = drv + rest; at = {k: i for i, k in enumerate(order)}; lift = J['head'] - np.array(rig0['joints']['head']); bones = []
    hand_of = lambda k: 'hand_' + k[-1]
    for k in order:
        if k in drv:
            o = dict(b0[k]); h = JT[k] if k in names else JT['middle_01_' + k[-1]]; o['head'] = h.round(5).tolist(); o.pop('tail', None); bones.append(o); continue
        r = k[:-2]; d = r.split('_')[0]
        if d in DIG and k[-2] == '_' and k[-1] in 'lr': i = DIG.index(d); half = '_j' in k; n = int(r[-1]); bones.append(dict(name=k, head=JT[k].round(5).tolist(), parent=hand_of(k), kind='finger', c=[[at[hand_of(k)], 1.]], n=[0, 1, 0], p=dict(seg=n - 1, mid=False, side=k[-1])))
        else: o = dict(b0[k]) if k in b0 else dict(name=k, kind='face', n=[0, 0, 1], p={}, head=rig0['joints']['head']); o.update(kind='face', c=[[at['head'], 1.]], parent='head', head=(np.array(o['head']) + lift).round(5).tolist()); bones.append(o)
    # ---- his hands: the joints the game's remade hands have (assets/squad/tommy_rig.hands2), put where this body's are
    z = open(ROOT + '/assets/squad/tommy_rig.hands2', 'rb').read(); z = gzip.decompress(z) if z[:2] == b'\x1f\x8b' else z; i = z.find(b'{'); H2 = json.JSONDecoder().raw_decode(z[i:].decode('utf8', 'ignore'))[0]['rig']; hv = np.isin(Jo, [names.index(k) for k in names if k[:-2].split('_')[0] in DIG or k[:-2] == 'hand']); own = (hv * W).sum(1); left = PT[:, 0] > 0
    seq = np.argsort(np.where(own > .5, np.where(left, 1, 2), 0), kind='stable'); inv = np.empty(len(seq), int); inv[seq] = np.arange(len(seq)); n0 = int((own <= .5).sum()); nl = int(((own > .5) & left).sum()); J2, HA = {}, {}; tip = {}
    for S, s in (('L', 'l'), ('R', 'r')):
        j = H2[S]; F = dict(j['fingers'], thumb=j['thumb']); jn = lambda d: ('cmc', 'mcp', 'ip') if d == 'thumb' else ('mcp', 'pip', 'dip'); a = np.array([F[d][c] for d in DIG for c in jn(d)]); b = np.array([JT[f'{d}_0{q + 1}_{s}'] for d in DIG for q in range(3)]); R, k, t = similar(a, b); off = np.linalg.norm(k * a @ R.T + t - b, axis=1).max()
        pt = lambda v: (k * R @ np.array(v) + t).tolist(); dr = lambda v: (R @ np.array(v)).tolist(); print(f'hand {S}: {k:.3f} times the size, {1000 * off:.1f} mm off at most, turned {np.degrees(np.arccos((np.trace(R) - 1) / 2)):.1f} degrees')
        def dig(f): return {c: (pt(v) if c in ('cmc', 'mcp', 'pip', 'dip', 'ip', 'tip') else dr(v) if isinstance(v, list) and len(v) == 3 else v * k if isinstance(v, (int, float)) and c in ('r', 'len', 'w', 'L') else v) for c, v in f.items()}
        fr0 = json.load(open(HERE + '/hand_frame.json'))[S]; fr = {c: (pt(v) if c in ('wrist', 'knuckle') else dr(v) if isinstance(v, list) else v * k if c == 'HL' else v) for c, v in fr0.items()}; fr['wrist'] = JT['hand_' + s].tolist()
        G = {d: dig(F[d]) for d in DIG}; frame_of(G, fr, S, s, JT, PT, Jo, W, names)
        J2[S] = dict(j, relax=relaxed(g, T, s), fingers={d: G[d] for d in DIG[1:]}, thumb=G['thumb'], HL=j['HL'] * k, half=[at[f'{d}_j{q}_{s}'] for d in DIG for q in (1, 2, 3)], v=[n0, n0 + nl] if S == 'L' else [n0 + nl, len(P)]); tip[S] = J2[S]['fingers']['middle']['tip']
        HA[S] = dict(S=S, frame=fr, fingers=J2[S]['fingers'], thumb=J2[S]['thumb'], roles={f'{d}{q}': at[f'{d}_0{q + 1}_{s}'] for d in DIG for q in range(3)}, hand=at['hand_' + s], stats={})
    # ---- the stand-in's file
    m = {names.index(k): at[k] for k in names}; J1 = np.vectorize(m.get)(Jo)[seq].astype(np.uint8); W1 = np.round(W[seq] * 255).astype(int); W1[np.arange(len(W1)), W1.argmax(1)] += 255 - W1.sum(1); F1 = inv[g['F']]
    if 'COLOR_0' in hg['meshes'][0]['primitives'][0]['attributes']: pass
    L = lambda k: JT[k + '_l']; kn, an, toe = L('shin'), L('foot'), L('toe'); tp = np.array(tip['L']); hip = L('thigh'); top = float(P[:, 1].max())
    joints = {k: np.round(v, 5).tolist() for k, v in dict(pelvis=J['hips'], waist=J['spine_01'], spine1=J['spine_01'], spine2=J['spine_02'], neck=J['neck'], head=J['head'], top=[0, top - .02, J['head'][2]], shoulder=L('upperarm'), elbow=L('forearm'), wrist=L('hand'), knuckle=L('middle_01'), tip=tp, sternoclavicular=J['clavicle_l'], acromion=L('upperarm') + [0, .045, 0], hip=hip, knee=kn, ankle=an, ball=toe, toe=toe + [.006, 0, .07]).items()}
    rig = dict(v=2, who='tommy', joints=joints, drivers=len(drv), soft={}, parts=[], bones=bones); up = lambda v, n=5: [round(float(x), n) for x in v]
    bind = dict(sh=up(L('upperarm')), el=up(L('forearm')), ha=up([tp[0], L('hand')[1], L('hand')[2]]), hipX=float(hip[0]), hipY=float(hip[1]), kneeY=float(kn[1]), kneeX=float(kn[0]), kneeZ=float(kn[2]), ankX=float(an[0]), neckY=float(J['head'][1]), topY=top - .02, headZ=float(J['head'][2]), zOff=float(hip[2]), chestW=.155, chestD=.1, pelvisW=.15, arm=.045, leg=.07)
    buf = b''; views, acc = [], []
    def put(a, typ, ct, norm=False):
        nonlocal buf; raw = a.tobytes(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw + b'\0' * (-len(raw) % 4); x = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ)
        if norm: x['normalized'] = True
        if typ == 'VEC3' and ct == 5126: x.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        acc.append(x); return len(acc) - 1
    fa = lambda a: a.astype('<f4'); at_ = dict(POSITION=put(fa(PT[seq]), 'VEC3', 5126), NORMAL=put(fa(NT[seq]), 'VEC3', 5126), TEXCOORD_0=put(fa(UV[seq]), 'VEC2', 5126), JOINTS_0=put(J1, 'VEC4', 5121), WEIGHTS_0=put(W1.astype(np.uint8), 'VEC4', 5121, True)); ix = put(F1.astype('<u4').ravel(), 'SCALAR', 5125)
    ib = np.array([np.linalg.inv(about(np.zeros(3), np.eye(3), np.array(b['head']))).T for b in bones]); ibm = put(fa(ib.reshape(-1, 16)), 'MAT4', 5126)
    from PIL import Image; import io
    im = Image.new('RGB', (64, 64), (205, 150, 120)); f = io.BytesIO(); im.save(f, 'JPEG'); raw = f.getvalue(); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(raw))); buf += raw + b'\0' * (-len(raw) % 4)
    G = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=[dict(name='tommy', mesh=0, skin=0, extras=dict(rig=rig))] + [dict(name=b['name'], translation=b['head']) for b in bones], meshes=[dict(name='tommy', primitives=[dict(attributes=at_, indices=ix, material=0)])], skins=[dict(joints=list(range(1, len(bones) + 1)), inverseBindMatrices=ibm)],
             materials=[dict(name='tommy', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.85))], textures=[dict(source=0)], images=[dict(bufferView=len(views) - 1, mimeType='image/jpeg')], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))]); G['scenes'][0]['nodes'] = list(range(0, len(bones) + 1))
    js = json.dumps(G).encode(); js += b' ' * (-len(js) % 4); open(out + '/game.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)
    json.dump(dict(src=os.path.abspath(src), bind=bind, names=names, turn={k: T[k][:3].round(7).ravel().tolist() for k in names}, J={k: up(v) for k, v in J.items()}, hands=J2, found=HA, n0=n0, sc=up(J['clavicle_l'])), open(out + '/body.json', 'w')); print(f"{len(P)} points, {len(bones)} bones; hips {hip[1]:.3f} m, knees {kn[1]:.3f}, shoulders {L('upperarm')[1]:.3f}; {out}/game.glb {os.path.getsize(out + '/game.glb') / 1e6:.1f} MB")
if __name__ == '__main__':
    main(*sys.argv[1:3]); import subprocess; subprocess.run([sys.executable, HERE + '/fist.py', sys.argv[2]], check=True)      # (and his hands' shapes: open, at rest, shut)
