# The clothes let out where he pushes through them, over the whole walk, then measured, and the model written: python3 finish.py <body.glb> <work folder (dress.py's clothes.pkl)> <walk folder (make.py's)> <out .glb>
from dress import *
import struct, io
def clips(walk, names):
    f = json.load(open(walk + '/film.json')); assert f['names'] == names; return {k: np.fromfile(f'{walk}/{k}.f32', '<f4').reshape(-1, len(names), 3, 4).astype(float) for k in ('stand', 'start', 'walk', 'stop')}
def nearest(P, F, x, k=8):
    """the nearest place on a surface to each point: (which face, its three shares, the place)"""
    t = P[F]; _, j = cKDTree(t.mean(1)).query(x, k=k, workers=-1); a, b, c = (t[j][:, :, i] for i in range(3)); ab, ac, ap = b - a, c - a, x[:, None] - a; dot = lambda u, v: (u * v).sum(-1); d00, d01, d11, d20, d21 = dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac); den = np.maximum(d00 * d11 - d01 ** 2, 1e-18); v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; inside = (v >= 0) & (w >= 0) & (v + w <= 1)
    cand = [(np.where(inside, v, np.nan), np.where(inside, w, np.nan))]; s = np.clip(d20 / np.maximum(d00, 1e-18), 0, 1); cand.append((s, 0 * s)); s = np.clip(d21 / np.maximum(d11, 1e-18), 0, 1); cand.append((0 * s, s)); bc = c - b; s = np.clip(dot(x[:, None] - b, bc) / np.maximum(dot(bc, bc), 1e-18), 0, 1); cand.append((1 - s, s))
    V, W = np.stack([q[0] for q in cand], -1), np.stack([q[1] for q in cand], -1); p = a[:, :, None] + V[..., None] * ab[:, :, None] + W[..., None] * ac[:, :, None]; d = np.where(np.isnan(V), 9., np.linalg.norm(p - x[:, None, None], axis=-1)); m = d.reshape(len(x), -1).argmin(1); r = np.arange(len(x)); K, q = m // 4, m % 4; v, w = V[r, K, q], W[r, K, q]; return j[r, K], np.stack([1 - v - w, v, w], 1), p[r, K, q], d[r, K, q]
def poke(P, F, N, x, nx, reach=.022, side=.0025):
    """how far each point stands out past the cloth over it (- = under it; nan: there's no cloth over it), and where on the cloth that is. nx: which way the points face (what faces another way is somewhere else)"""
    f, w, p, d = nearest(P, F, x); n = unit((N[F[f]] * w[..., None]).sum(1)); h = ((x - p) * n).sum(1); return np.where((d < reach) & (d * d - h * h < side ** 2) & ((n * nx).sum(1) > .35), h, np.nan), f, w
class Piece:
    def __init__(s, man, P, W, F, N=None): s.man, s.P, s.F = man, P.copy(), F; s.i, s.w = slim4(W); s.m = None
    def at(s, M):
        A = s.man.full(M); B = (A[s.i] * s.w[..., None, None]).sum(1); return np.einsum('vij,vj->vi', B[:, :, :3], s.P) + B[:, :, 3], B
def body_shown(man, Q, out):
    """the skin that can be seen at all: his head and neck, his arms from a little way up inside the sleeves, his legs from a little way up inside the shorts, his feet"""
    c = Q[man.F].mean(1); a = man.W[man.F][:, :, man.arms].sum((1, 2)) / 3; low = Q[:, 1].min(); keep = np.zeros(len(c), bool); hem = out['shorts']['x'][:, 1].min(); keep |= c[:, 1] < hem + .085
    s = out['shirt']; M_ = man.stand(ARMS_OUT, LEGS_OUT)
    for q, k in ((1, '_l'), (-1, '_r')): o, e = M_[man.at['upperarm' + k], :, 3], M_[man.at['forearm' + k], :, 3]; d = unit(e - o); i = (s['w'] > .9) & (s['x'][:, 0] * q > 0); t = np.sort((s['x'][i] - o) @ d); end = t[-len(t) // 40]; keep |= (a > .5) & (c[:, 0] * q > 0) & ((c - o) @ d > end - .075)
    neck = np.hypot(c[:, 0], c[:, 2] + .02); keep |= (c[:, 1] > 1.44) | ((c[:, 1] > 1.355) & (neck < .10) & (a < .4)); return keep
def outside(man, Q, out):
    """each cloth's faces that look outwards (not a hem's or a front edge's turned-in side, nor the plain part under the overshirt)"""
    b = Solid(Q[man.one], man.Fw, k=6); o = {}
    for k, c in out.items(): f = c['x'][c['F']]; n = unit(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])); o[k] = c['F'][((n * b.near(f.mean(1))[1]).sum(1) > .1) & ~np.isin(c['tag'], ['hem', 'under', 'seam', 'button'])]
    return o
def lets_out(man, out, frames, shown, say=print, rounds=3):
    """each cloth moved out, smoothly, by the most anything under it ever comes through it"""
    b = Piece(man, man.P[man.one], man.W[man.one], man.Fw); a = man.W[man.one][:, man.arms].sum(1); C = {k: Piece(man, o['B'], o['W'], o['F']) for k, o in out.items()}; A = {k: around(o['F'], len(o['x'])) for k, o in out.items()}; vis = np.zeros(len(man.P), bool); vis[man.F[shown].ravel()] = 1; vis = vis[man.one]; keep = {k: np.zeros(len(o['x'])) for k, o in out.items()}
    y = out['shorts']['x'][:, 1].min(); yb = man.wear(man.P[man.one], man.W[man.one], man.stand(ARMS_OUT, LEGS_OUT))[:, 1]; trunk = np.where((a < .3) & (yb > y - .02) & (yb < 1.42))[0][::2]; near_arm = np.where(a > .5)[0][::2]; w = out['shirt']['w']; Fx = outside(man, man.wear(man.P, man.W, man.stand(ARMS_OUT, LEGS_OUT)), out); Fs = Fx['shirt']; body_f = Fs[w[Fs].max(1) < .5]; slv_f = Fs[w[Fs].min(1) >= .3]
    OVER = [('shorts', Fx['shorts'], 'body', trunk, .0025), ('tee', Fx['tee'][out['tee']['x'][Fx['tee']][:, :, 1].max(1) < 1.335], 'body', trunk, .002), ('tee', Fx['tee'], 'shorts', None, .002), ('shirt', body_f[(yq := out['shirt']['x'][body_f][:, :, 1].max(1)) < 1.325], 'tee', None, .0025), ('shirt', body_f, 'body', trunk, .002), ('shirt', slv_f, 'body', near_arm, .002)]
    for r in range(rounds):
        need = {k: np.zeros(len(o['x'])) for k, o in out.items()}
        for M in frames:
            q = {k: c.at(M)[0] for k, c in C.items()}; q['body'] = b.at(M)[0]; N = {k: skin.normals(q[k], C[k].F) for k in C}; N['body'] = skin.normals(q['body'], b.F)
            for k, f, u, on_, room in OVER:
                F = C[k].F if f is None else f; on_ = slice(None) if on_ is None else on_; h, j, sh = poke(q[k], F, N[k], q[u][on_], N[u][on_]); g = np.where(np.isnan(h), 0, np.maximum(h + room, 0)); on = g > 0
                for c in range(3): np.maximum.at(need[k], F[j[on], c], g[on])
        for k in out:
            d = need[k]; g = d.copy()
            for _ in range(10): g = np.maximum(d, .5 * g + .5 * (A[k] @ g))
            for _ in range(4): g = .5 * g + .5 * (A[k] @ g)
            o = out[k]; f = o['F'][~np.isin(o['tag'], ['hem', 'button'])]; n = skin.normals(C[k].P, f); of = o.get('of', np.arange(len(g))); d_ = (n * g[:, None])[of]; g = g[of]; C[k].P = C[k].P + d_; keep[k] += g; say('  let out %d %s: %d points through or too near, by up to %.1f mm; moved up to %.1f mm in all' % (r + 1, k, (d > .0003).sum(), 1000 * d.max(), 1000 * keep[k].max()))
    for k in out: out[k]['B'] = C[k].P
    # up at the collar the overshirt lies right on him: no T-shirt drawn where it's hidden there anyway
    M = man.stand(ARMS_OUT, LEGS_OUT); x, y = C['shirt'].at(M)[0], C['tee'].at(M)[0]; f = C['tee'].F; v = np.unique(f); v = v[y[v, 1] > 1.34]; t = x[C['shirt'].F]; t = t[(t[:, :, 1].max(1) > 1.31) & (t[:, :, 2].mean(1) > 0)]
    def over(p): e1, e2, q = t[:, 1, :2] - t[:, 0, :2], t[:, 2, :2] - t[:, 0, :2], p[None] - t[:, 0, :2]; d = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; d = np.where(np.abs(d) < 1e-12, 1e-12, d); a, b_ = (q[:, 0] * e2[:, 1] - q[:, 1] * e2[:, 0]) / d, (e1[:, 0] * q[:, 1] - e1[:, 1] * q[:, 0]) / d; return ((a >= 0) & (b_ >= 0) & (a + b_ <= 1)).any()
    hid = np.zeros(len(y), bool); hid[v] = [over(y[i, :2]) and over(y[i, :2] - [np.sign(y[i, 0]) * .009, 0]) for i in v]; gone = hid[f].all(1); o = out['tee']; say('  T-shirt hidden by the collar, left out: %d triangles' % gone.sum())
    for q in ('F', 'uv', 'col', 'tag', 'sv'): o[q] = o[q][~gone]
    C['tee'].F = o['F']; Fx = outside(man, man.wear(man.P, man.W, M), out)
    return b, C, vis, Fx
def measured(b, C, frames, vis, Fx, out, a, say=print):
    """the most anything comes through the cloth over it, mm, whole walk: what's drawn, and (for knowing) the skin that's left out"""
    w = out['shirt']['w']; Fs = Fx['shirt']; body_f, slv_f = Fs[w[Fs].max(1) < .5], Fs[w[Fs].min(1) >= .3]; trunk, arm = a < .3, a > .5; T = {}
    for m, M in enumerate(frames):
        q = {k: c.at(M)[0] for k, c in C.items()}; q['body'] = b.at(M)[0]; N = {k: skin.normals(q[k], C[k].F) for k in C}; N['body'] = skin.normals(q['body'], b.F)
        for n, k, F, u, on_ in (('skin through the shorts, drawn', 'shorts', Fx['shorts'], 'body', trunk & vis), ('skin through the shorts, all', 'shorts', Fx['shorts'], 'body', trunk), ('skin through the T-shirt, drawn', 'tee', Fx['tee'], 'body', trunk & vis), ('skin through the T-shirt, all', 'tee', Fx['tee'], 'body', trunk), ('shorts through the T-shirt', 'tee', Fx['tee'], 'shorts', slice(None)), ('T-shirt through the overshirt', 'shirt', body_f, 'tee', (lambda i: i[C['tee'].P[i, 1] < 1.375])(np.unique(C['tee'].F))), ('skin through the overshirt, all', 'shirt', body_f, 'body', trunk), ('arm through its sleeve, drawn', 'shirt', slv_f, 'body', arm & vis), ('arm through its sleeve, all', 'shirt', slv_f, 'body', arm)):
            h = poke(q[k], F, N[k], q[u][on_], N[u][on_])[0]; h = h[~np.isnan(h)]; v = float(h.max()) if len(h) else -9.; T[n] = max(T.get(n, (-9., 0, 0)), (v, m, int((h > .001).sum())))
    [say('  %-34s %6.1f mm (picture %d, %d points past 1 mm)' % (n, 1000 * v, m, c)) for n, (v, m, c) in T.items()]; return {n: round(1000 * v, 2) for n, (v, _, _) in T.items()}
# ---------------------------------------------------------------- the file
def cloth_painted(g, B, man, shown, out):
    """the T-shirt's picture put into his, where the skin under his clothes was (never seen now), and the woven check, a picture of its own that repeats: (the pictures as files, a piece's uv -> uv)"""
    from PIL import Image, ImageDraw; ims = [B[(v := g['bufferViews'][im['bufferView']]).get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for im in g['images']]; m = g['materials'][0]; ic = g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; ib = g['textures'][m['normalTexture']['index']]['source']; A = np.array(Image.open(io.BytesIO(ims[ic])).convert('RGB')); N = np.array(Image.open(io.BytesIO(ims[ib])).convert('RGB')); h, w, _ = A.shape
    a = g['accessors'][g['meshes'][0]['primitives'][0]['attributes']['TEXCOORD_0']]; v = g['bufferViews'][a['bufferView']]; uv = np.frombuffer(B, '<f4', a['count'] * 2, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 2)
    k = Image.new('L', (w // 8, h // 8)); d = ImageDraw.Draw(k); [d.polygon([tuple(p) for p in t], fill=255, outline=255) for t in uv[man.F[shown]] * [w / 8, h / 8]]; u = np.array(k) > 0; u[:h // 16 + 2] = 1
    def room(W_, H_):      # (the first free place for a piece of picture that big, kept)
        c = np.pad(u, ((1, 0), (1, 0))).astype(int).cumsum(0).cumsum(1); rh, rw = H_ // 8 + 4, W_ // 8 + 4; full = c[rh:, rw:] - c[:-rh, rw:] - c[rh:, :-rw] + c[:-rh, :-rw]; i = np.argwhere(full == 0); assert len(i), 'no room in his picture for a piece %d by %d' % (W_, H_); y, x = i[0]; u[y:y + rh, x:x + rw] = 1; return y * 8 + 16, x * 8 + 16
    t = out['tee']; Ht, Wt = t['img'].shape[:2]; yt, xt = room(Wt, Ht); A[yt:yt + Ht, xt:xt + Wt] = t['img']; N[yt:yt + Ht, xt:xt + Wt] = (128, 128, 255)
    from dress import PER; n = 130 * 4; x = (np.arange(n) + .5) % 130 / 130; c = np.array([[66, 14, 30], [240, 224, 238], [112, 98, 122], [240, 224, 238]], float); T = (c / 255)[np.select([x < .42, x < .60, x < .80], [0, 1, 2], 3)] ** 2.2; tile = (np.sqrt(T[:, None] * T[None]) * .72 + .28 * (T[:, None] + T[None]) / 2) ** (1 / 2.2) * 255; tile = np.array(Image.fromarray(np.tile(tile.clip(0, 255).astype(np.uint8), (3, 3, 1))).resize((n * 3, n * 3), 1))[n:2 * n, n:2 * n]; print('his check: woven, %.1f mm to a repeat (tools/studio/photo/adjust.py tile); the T-shirt %d by %d dots of the picture at %d, %d' % (1000 * PER, Wt, Ht, xt, yt))
    def enc(a, q): f = io.BytesIO(); Image.fromarray(a).save(f, 'JPEG', quality=q, subsampling=0); return f.getvalue()
    ims[ic], ims[ib] = enc(A, 93), enc(N, 90)
    def plain(uv, o):
        if 'sv' not in o: return uv
        if 'img' in o: return ((o['sv'] + o['img_at'][:2]) * o['img_at'][2] + [xt, yt]) / [w, h]
        return o['sv'] / (PER * 4)
    f = io.BytesIO(); Image.fromarray(tile).save(f, 'PNG'); return ims + [f.getvalue()], plain
def write(path, body, man, shown, out, C, M):
    b = open(body, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; buf = io.BytesIO(); views, accs = [], []; pr = g['meshes'][0]['primitives'][0]['attributes']
    pics, plain = cloth_painted(g, B, man, shown, out)
    def view(raw, t=None): o = buf.tell(); buf.write(raw); buf.write(b'\0' * (-len(raw) % 4)); views.append(dict(buffer=0, byteOffset=o, byteLength=len(raw), **({'target': t} if t else {}))); return len(views) - 1
    def acc(a, ct, ty, t=34962, norm=False, mm=False): accs.append(dict(bufferView=view(a.tobytes(), t), componentType=ct, count=len(a), type=ty, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {}))); return len(accs) - 1
    def raw(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; return np.frombuffer(B, dt, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    def prim(P, N, UV, J, W, F, col=None, mat=0):
        w = np.round(W * 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); at = dict(POSITION=acc(P.astype('<f4'), 5126, 'VEC3', mm=True), NORMAL=acc(N.astype('<f4'), 5126, 'VEC3'), TEXCOORD_0=acc(UV.astype('<f4'), 5126, 'VEC2'), JOINTS_0=acc(np.where(w > 0, J, 0).astype('u1'), 5121, 'VEC4'), WEIGHTS_0=acc(w.astype('u1'), 5121, 'VEC4', norm=True)); at.update(COLOR_0=acc(col.astype('<f4'), 5126, 'VEC3')) if col is not None else 0
        return dict(attributes=at, indices=acc(F.ravel().astype('<u2' if len(P) < 65536 else '<u4'), 5123 if len(P) < 65536 else 5125, 'SCALAR', 34963), material=mat)
    u, inv = np.unique(man.F[shown], return_inverse=True); meshes = [dict(name='body', primitives=[prim(raw(pr['POSITION'])[u], raw(pr['NORMAL'])[u], raw(pr['TEXCOORD_0'])[u], man.g['Jo'][u], man.g['W'][u] / man.g['W'][u].sum(1, keepdims=True), inv.reshape(-1, 3), raw(pr['COLOR_0'])[u])])]; tri = dict(body=int(shown.sum()))
    for k, o in out.items():
        F, uv = o['F'], o['uv'] * [1, .5]; uv = plain(uv, o); x, _ = C[k].at(M); N = skin.normals(x, F[~np.isin(o['tag'], ['hem', 'button'])]); h = skin.normals(x, F[np.isin(o['tag'], ['hem', 'button'])]) if np.isin(o['tag'], ['hem', 'button']).any() else N; N = np.where((np.linalg.norm(N, axis=1) > .5)[:, None], N, h)
        if 'sew' in o:      # (the two edges of a cut face the same way)
            I, J_, T_, J2 = o['sew']; m = unit(N[I] + N[J_] * (1 - T_)[:, None] + N[J2] * T_[:, None]); N[I] = m
        A = np.einsum('vb,bij->vij', o['W'], man.full(M))[:, :, :3]; N = unit(np.linalg.solve(A, N[..., None])[..., 0]); key = np.c_[F.ravel(), np.round(uv.reshape(-1, 2), 6)]; q, ix, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = q[:, 0].astype(int); i, w = slim4(o['W'])
        meshes.append(dict(name=k, primitives=[prim(C[k].P[v], N[v], q[:, 1:], i[v], w[v], iv.reshape(-1, 3), None, 2 if k == 'shirt' else 1)])); tri[k] = len(F)
    sk = g['skins'][0]; ib = acc(raw(sk['inverseBindMatrices']), 5126, 'MAT4', None); ims = [view(q) for q in pics]; nb = len(g['nodes']); nodes = [dict(q) for q in g['nodes']]; nodes[0] = dict(name='tommy', children=[nb + i for i in range(len(meshes))]); nodes += [dict(name=m['name'], mesh=i, skin=0) for i, m in enumerate(meshes)]; m0 = g['materials'][0]
    j = dict(asset=dict(version='2.0', generator='tools/studio/dressed'), scene=0, scenes=g['scenes'], nodes=nodes, meshes=meshes, skins=[dict(sk, inverseBindMatrices=ib)], materials=[m0, dict(m0, name='clothes', doubleSided=True, pbrMetallicRoughness=dict(m0['pbrMetallicRoughness'], roughnessFactor=.92)), dict(name='check', doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(g['textures'])), metallicFactor=0., roughnessFactor=.92))], textures=g['textures'] + [dict(source=len(ims) - 1, sampler=len(g.get('samplers', [])))], images=[dict(bufferView=v, mimeType='image/jpeg') for v in ims[:-1]] + [dict(bufferView=ims[-1], mimeType='image/png')], accessors=accs, bufferViews=views, buffers=[dict(byteLength=buf.tell())])
    j['samplers'] = g.get('samplers', []) + [dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)]
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); d = buf.getvalue(); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(d)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(d), b'BIN\0') + d); return tri
if __name__ == '__main__':
    body, X, walk, dst = sys.argv[1:5]; still = '--still' in sys.argv; man = Man(body); d = pickle.load(open(X + '/clothes.pkl', 'rb')); out = d['out']; S = clips(walk, man.names); fr = [S['walk'][i] for i in range(0, len(S['walk']), 5)] + [S['start'][i] for i in range(0, len(S['start']), 9)] + [S['stop'][i] for i in range(0, len(S['stop']), 11)] + [S['stand'][i] for i in range(0, len(S['stand']), 120)]
    if still: fr = [S['stand'][0]]      # (only for a picture of him standing)
    shown = body_shown(man, d['Q'], out); b, C, vis, Fx = lets_out(man, out, fr, shown); a = man.W[man.one][:, man.arms].sum(1); fr2 = [S['walk'][i] for i in range(2, len(S['walk']), 5)] + [S['start'][i] for i in range(4, len(S['start']), 9)] + [S['stop'][i] for i in range(5, len(S['stop']), 11)] + [S['stand'][i] for i in range(60, len(S['stand']), 120)]
    if still: fr2 = fr
    print('measured on %d%s pictures:' % (len(fr2), '' if still else ' other')); t = measured(b, C, fr2, vis, Fx, out, a); tri = write(dst, body, man, shown, out, C, d['M']); print('triangles', tri, 'in all', sum(tri.values()), '| %.1f MB' % (os.path.getsize(dst) / 1e6)); json.dump(dict(poke=t, triangles=tri), open(dst[:-4] + '.json', 'w'))
