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
    c = P[F].mean(1); m = unit(N[F].sum(1)); _, j = cKDTree(c).query(x, distance_upper_bound=.05); far = j == len(F); j = np.where(far, 0, j); g = ((x - c[j]) * m[j]).sum(1); sure = far | (g < -.014); o = np.where(sure, np.nan, 0.); w_ = np.full((len(x), 3), 1 / 3); i = np.where(~sure)[0]      # (well under it: no need to look closer)
    if len(i): f, w, p, d = nearest(P, F, x[i]); n = unit((N[F[f]] * w[..., None]).sum(1)); h = ((x[i] - p) * n).sum(1); o[i] = np.where((d < reach) & (d * d - h * h < side ** 2) & ((n * nx[i]).sum(1) > .35), h, np.nan); j[i] = f; w_[i] = w
    return o, j, w_
class Piece:
    def __init__(s, man, P, W, F, N=None): s.man, s.P, s.F = man, P.copy(), F; s.i, s.w = slim4(W); s.m = None
    def at(s, M):
        A = s.man.full(M); B = (A[s.i] * s.w[..., None, None]).sum(1); return np.einsum('vij,vj->vi', B[:, :, :3], s.P) + B[:, :, 3], B
def body_shown(man, Q, out, M):
    """the skin that can be seen at all: his head and neck, his arms from a little way up inside the sleeves, his legs from a little way up inside the shorts, his feet"""
    c = Q[man.F].mean(1); a = man.W[man.F][:, :, man.arms].sum((1, 2)) / 3; low = Q[:, 1].min(); keep = np.zeros(len(c), bool); hem = out['shorts']['x'][:, 1].min(); wide = out['shirt'].get('wide'); keep |= c[:, 1] < hem + (.13 if wide else .085)      # (wide: loose sleeves and legs, looked into further)
    if 'shows' in out['shorts']: lo, hi = out['shorts']['shows']; keep |= (c[:, 1] > lo) & (c[:, 1] < hi) & (a < .3)      # (and between a short top and what's below it)
    s = out['shirt']; M_ = M
    far_ = ('forearm', 'hand') if s.get('long') else ('upperarm', 'forearm')
    for q, k in ((1, '_l'), (-1, '_r')): o, e = M_[man.at[far_[0] + k], :, 3], M_[man.at[far_[1] + k], :, 3]; d = unit(e - o); i = (s['w'] > .9) & (s['x'][:, 0] * q > 0); t = np.sort((s['x'][i] - o) @ d); end = t[-len(t) // 40]; far = (c - o) @ d; inner = ((c - o - far[:, None] * d)[:, 0] * q < -.012); keep |= (a > .5) & (c[:, 0] * q > 0) & (far > end - (np.interp((c - o - far[:, None] * d)[:, 0] * q, (-.03, 0, .03), (.02, .045, .10)) if wide else np.where(inner & (not s.get('long')), .010, s.get('up', .035 if s.get('long') else .075))))      # (nor the inside of it, between his arm and his side)
    neck = np.hypot(c[:, 0], c[:, 2] + .02); 
    if 'collar' in s: p, v = s['collar']; return keep | (((c - p) @ v > -.022) & (a < .4) & (c[:, 1] > p[1] - .12))      # (all that's above his collar, and a little inside it)
    if wide: return keep | (c[:, 1] > 1.45) | ((c[:, 1] > s.get('bare', 1.355)) & ((neck < .10) | (c[:, 2] > 0) & (c[:, 1] > 1.39)) & (a < .4) & (np.abs(c[:, 0]) < .066))
    return keep | (c[:, 1] > 1.40) | ((c[:, 1] > 1.355) & (neck < .10) & (a < .4))
def outside(man, Q, out):
    """each cloth's faces that look outwards (not a hem's or a front edge's turned-in side, nor the plain part under the overshirt)"""
    b = Solid(Q[man.one], man.Fw, k=6); o = {}
    for k, c in out.items(): f = c['x'][c['F']]; n = unit(np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])); o[k] = c['F'][((n * b.near(f.mean(1))[1]).sum(1) > .1) & ~np.isin(c['tag'], ['hem', 'under', 'seam', 'button'])]
    return o
def begin(man, d):
    """everything ready to be let out: what can be seen of him, which way each cloth faces, and no T-shirt drawn up where the collar hides it anyway"""
    out = d['out']; M0 = d['M']; Q = man.wear(man.P, man.W, M0); shown = body_shown(man, d['Q'], out, M0); vis = np.zeros(len(man.P), bool); vis[man.F[shown].ravel()] = 1; vis[man.one[out['shirt'].get('over', [])]] = 0      # (over: what hangs outside it)
    if 'tee' in out: under_collar(out)
    for o in out.values(): o['out_by'] = np.zeros(len(o['x']))
    return dict(out=out, shown=shown, vis=vis[man.one], faces=outside(man, Q, out), M=d['M'])
def under_collar(out):
    """a T-shirt under an open shirt: not drawn where the collar and the sleeves hide it anyway"""
    o = out['tee']; x, y = out['shirt']['x'], o['x']; v = np.unique(o['F']); v = v[y[v, 1] > 1.34]; t = x[out['shirt']['F']]; t = t[(t[:, :, 1].max(1) > 1.31) & (t[:, :, 2].mean(1) > 0)]
    def over(p): e1, e2, q = t[:, 1, :2] - t[:, 0, :2], t[:, 2, :2] - t[:, 0, :2], p[None] - t[:, 0, :2]; d = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; d = np.where(np.abs(d) < 1e-12, 1e-12, d); a, b_ = (q[:, 0] * e2[:, 1] - q[:, 1] * e2[:, 0]) / d, (e1[:, 0] * q[:, 1] - e1[:, 1] * q[:, 0]) / d; return ((a >= 0) & (b_ >= 0) & (a + b_ <= 1)).any()
    hid = np.zeros(len(y), bool); hid[v] = [over(y[i, :2]) and over(y[i, :2] - [np.sign(y[i, 0]) * .009, 0]) for i in v]; arm_ = (np.abs(y[:, 0]) > .105) & (y[:, 1] > 1.10); gone = hid[o['F']].all(1) | arm_[o['F']].all(1);      # (nor its sides by his arms, white where a sleeve is looked into)
    print('T-shirt hidden by the collar and beside his arms, left out: %d triangles' % gone.sum())
    for q in ('F', 'uv', 'col', 'tag', 'sv'): o[q] = o[q][~gone]
def look(man, d, frames):
    """every picture: how far each point of what's under a cloth stands out past it. (how far each cloth has to be let out and where; the most anything comes through, what's drawn and, for knowing, the skin that's left out)"""
    out, Fx, vis = d['out'], d['faces'], d['vis']; b = Piece(man, man.P[man.one], man.W[man.one], man.Fw); a = man.W[man.one][:, man.arms].sum(1); C = {k: Piece(man, o['B'], o['W'], o['F']) for k, o in out.items()}; w = out['shirt']['w']; Fs = Fx['shirt']; body_f, slv_f = Fs[w[Fs].max(1) < .5], Fs[w[Fs].min(1) >= .3]; shin = man.W[man.one][:, [i for i, n in enumerate(man.names) if n.startswith(('shin', 'foot', 'toe'))]].sum(1) > .5; calf = np.where(shin)[0]; trunk, arm = np.where((a < .3) & ~shin)[0], np.where(a > .5)[0]; two = 'tee' in out; ty = np.unique(out['tee']['F'][out['tee']['tag'] == 'tee']) if two else None; ty = ty[out['tee']['x'][ty, 1] < 1.375] if two else None; sf = np.unique(out['shorts']['F']); need = {k: np.zeros(len(o['x'])) for k, o in out.items()}; T = {}; top = {k: out[k]['x'][:, 1] for k in out}
    ALL = [('skin through the shorts', 'shorts', Fx['shorts'], 'body', trunk, .0025, 9.), ('calf through the shorts\' hem', 'shorts', Fx['shorts'], 'body', calf, .002, 9.), ('skin through the shirt', 'shirt', body_f, 'body', trunk, .002, 9.), ('arm through its sleeve', 'shirt', slv_f, 'body', arm, .002, 9.)] + ([('skin through the T-shirt', 'tee', Fx['tee'], 'body', trunk, .002, 1.335), ('shorts through the T-shirt', 'tee', Fx['tee'], 'shorts', sf, .002, 9.), ('T-shirt through the shirt', 'shirt', body_f, 'tee', ty, .0025, 1.325)] if two else ([('shorts through the shirt', 'shirt', body_f, 'shorts', sf, .002, 9.)] if 'tucked' not in out['shirt'] else [('shirt through the trousers', 'shorts', Fx['shorts'], 'shirt', out['shirt']['tucked'], .0015, 9.)]))
    if out['shorts'].get('apart'):      # (long trousers: each leg only against its own, or the shoe swinging past pushed the other's cloth out)
        lx = out['shorts']['x'][Fx['shorts']][:, :, 0].mean(1); bx = man.P[man.one][:, 0]; ALL = [(n, k, F[q * lx > -.004], u, on[q * bx[on] > 0], room, high) for n, k, F, u, on, room, high in ALL[:2] for q in (1, -1)] + ALL[2:]
    def note(n, h, m): h = h[~np.isnan(h)]; v = float(h.max()) if len(h) else -9.; q = T.get(n, (-9., '', 0)); T[n] = max(q, (v, m, int((h > .001).sum())))
    for m, M in frames:
        q = {k: c.at(M)[0] for k, c in C.items()}; q['body'] = b.at(M)[0]; N = {k: skin.normals(q[k], C[k].F) for k in C}; N['body'] = skin.normals(q['body'], b.F)
        for n, k, F, u, on, room, high in ALL:
            h, j, sh = poke(q[k], F, N[k], q[u][on], N[u][on])
            if u == 'body': note(n + ', drawn', h[vis[on]], m); note(n + ', all', h, m); h = np.where(vis[on], h, np.nan)      # (skin that isn't drawn needn't be let out for)
            else: note(n, h, m)
            g = np.where(np.isnan(h), 0, np.maximum(h + room, 0)); i = (g > 0) & (top[k][F[j]].max(1) < high)
            if out['shirt'].get('as_is') and u != 'body': continue      # (an original's own clothes lie over each other as they always did: only he lets them out)
            for c in range(3): np.maximum.at(need[k], F[j[i], c], g[i])
        xa = q['body'][arm]; near_ = cKDTree(q['shirt'][body_f].mean(1)).query(xa, distance_upper_bound=.05)[0] < .05
        if not near_.any(): continue
        arm_ = arm[near_]; f, z, p, dd = nearest(q['shirt'], body_f, xa[near_]); nn = unit((N['shirt'][body_f[f]] * z[..., None]).sum(1)); h = ((q['body'][arm_] - p) * nn).sum(1); note('arm into the shirt\'s side', np.where((dd < .03) & ((nn * N['body'][arm_]).sum(1) < -.3) & (dd * dd - h * h < .0025 ** 2) & vis[arm_], -h, np.nan), m)
    return need, T
def move(d, need, say=print):
    """each cloth moved out, smoothly, by the most anything under it ever comes through it"""
    for k, o in d['out'].items():
        n = need[k]; g = n.copy(); A = around(o['F'], len(g))
        for _ in range(10): g = np.maximum(n, .5 * g + .5 * (A @ g))
        for _ in range(4): g = .5 * g + .5 * (A @ g)
        f = o['F'][~np.isin(o['tag'], ['hem', 'button'])]; N = skin.normals(o['B'], f); of = o.get('of', np.arange(len(g))); o['B'] = o['B'] + (N * g[:, None])[of]; o['out_by'] += g[of]; say('  %s let out: %d points through or too near, by up to %.1f mm; moved up to %.1f mm in all' % (k, (n > .0003).sum(), 1000 * n.max(), 1000 * o['out_by'].max()))
def told(T, say=print): [say('  %-36s %6.1f mm (%s, %d points past 1 mm)' % (n, 1000 * v, m, c) if v > -9 else '  %-36s never near it' % n) for n, (v, m, c) in T.items()]
# ---------------------------------------------------------------- the file
def cloth_painted(g, B, man, shown, out):
    """the T-shirt's picture put into his, where the skin under his clothes was (never seen now), and the overshirt's below his arms: (the pictures as files, a piece's uv -> uv)"""
    from PIL import Image, ImageDraw; ims = [B[(v := g['bufferViews'][im['bufferView']]).get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for im in g['images']]; m = g['materials'][0]; ic = g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; ib = g['textures'][m['normalTexture']['index']]['source']; A = np.array(Image.open(io.BytesIO(ims[ic])).convert('RGB')); N = np.array(Image.open(io.BytesIO(ims[ib])).convert('RGB')); h, w, _ = A.shape
    a = g['accessors'][g['meshes'][0]['primitives'][0]['attributes']['TEXCOORD_0']]; v = g['bufferViews'][a['bufferView']]; uv = np.frombuffer(B, '<f4', a['count'] * 2, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 2)
    k = Image.new('L', (w // 8, h // 8)); d = ImageDraw.Draw(k); [d.polygon([tuple(p) for p in t], fill=255, outline=255) for t in uv[man.F[shown]] * [w / 8, h / 8]]; u = np.array(k) > 0; u[:h // 16 + 2] = 1
    def room(W_, H_):      # (the first free place for a piece of picture that big, kept)
        c = np.pad(u, ((1, 0), (1, 0))).astype(int).cumsum(0).cumsum(1); rh, rw = H_ // 8 + 4, W_ // 8 + 4; full = c[rh:, rw:] - c[:-rh, rw:] - c[rh:, :-rw] + c[:-rh, :-rw]; i = np.argwhere(full == 0); assert len(i), 'no room in his picture for a piece %d by %d' % (W_, H_); y, x = i[0]; u[y:y + rh, x:x + rw] = 1; return y * 8 + 16, x * 8 + 16
    pl = {}
    if 'bare' in out['shorts']:      # (between a short top and what's below it)
        lo, hi = out['shorts']['shows']; f = man.F[shown]; c = man.P[f].mean(1); f = f[(c[:, 1] > lo) & (c[:, 1] < hi) & (man.W[f][:, :, man.arms].sum((1, 2)) < .9)]; k_ = Image.new('L', (w, h)); d = ImageDraw.Draw(k_); [d.polygon([tuple(p) for p in t], fill=255, outline=255, width=5) for t in uv[f] * [w, h]]; k_ = np.array(k_) > 0; A[k_] = out['shorts']['bare']; N[k_] = (128, 128, 255)
    for n, o in out.items():
        if 'img' in o and 'cuts' not in o: Ht, Wt = o['img'].shape[:2]; yt, xt = room(Wt, Ht); A[yt:yt + Ht, xt:xt + Wt] = o['img']; N[yt:yt + Ht, xt:xt + Wt] = (128, 128, 255); pl[n] = (xt, yt); print('%s: %d by %d dots of the picture at %d, %d' % (n, Wt, Ht, xt, yt))
    def enc(a, q): f = io.BytesIO(); Image.fromarray(a).save(f, 'JPEG', quality=q, subsampling=0); return f.getvalue()
    for o in out.values():
        if 'toned' in o:      # (some of its picture made darker: each triangle by how much; the original's sheet is the top half of this one)
            from scipy.ndimage import gaussian_filter; tu, tg = o['toned']; up = [Image.new('F', (w, h), 0.) for _ in range(3)]; ds = [ImageDraw.Draw(i) for i in up]; km = Image.new('L', (w, h)); dk = ImageDraw.Draw(km)
            for t, v in zip(tu * [w, h / 2], tg.mean(1)): q_ = [tuple(p) for p in t]; dk.polygon(q_, fill=255, outline=255, width=3); [d_.polygon(q_, fill=float(v[i]), outline=float(v[i]), width=3) for i, d_ in enumerate(ds)]
            on = (np.array(km) > 0).astype(np.float32); wt = gaussian_filter(on, 5.) + 1e-6
            for i in range(3): gn = gaussian_filter(np.array(up[i]) * on, 5.) / wt; A[..., i] = np.where(on > 0, np.clip(A[..., i] * gn, 0, 255), A[..., i]).astype(np.uint8)
    ims[ic], ims[ib] = enc(A, 93), enc(N, 90)
    dy, dx = room(24, 24); A[dy:dy + 24, dx:dx + 24] = (52, 26, 38) if 'tee' in out else (38, 44, 54); N[dy:dy + 24, dx:dx + 24] = (128, 128, 255)      # (the dark inside of a sleeve)
    def plain(uv, o, n):      # (what a piece wears from a picture of its own, the overshirt's, comes after his: 1 further along)
        uv = np.where((uv < 0).all(2, keepdims=True), [(dx + 12) / w, (dy + 12) / h], uv)
        if 'img' not in o: return uv
        a = (o['sv'] + o['img_at'][:2]) * o['img_at'][2]; a = (a + pl[n]) / [w, h] if n in pl else a / o['img'].shape[1::-1] + [10, 0]; return np.where(np.isnan(a), uv, a)
    return ims + [q for o in {id(o['img']): o for o in out.values() if 'cuts' in o and not o.get('again')}.values() for q in ([o['jpg'], o['nrm']] if 'jpg' in o else [enc(o['img'], 93)])], plain      # (jpg, nrm: an original's own two pictures, just as they are)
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
        F, uv = o['F'], o['uv'] * [1, .5]; uv = plain(uv, o, k); x, _ = C[k].at(M); N = skin.normals(x, F[~np.isin(o['tag'], ['hem', 'button'])]); h = skin.normals(x, F[np.isin(o['tag'], ['hem', 'button'])]) if np.isin(o['tag'], ['hem', 'button']).any() else N; N = np.where((np.linalg.norm(N, axis=1) > .5)[:, None], N, h)
        if 'sew' in o:      # (the two edges of a cut face the same way)
            I, J_, T_, J2 = o['sew']; m = unit(N[I] + N[J_] * (1 - T_)[:, None] + N[J2] * T_[:, None]); N[I] = m
        A = np.einsum('vb,bij->vij', o['W'], man.full(M))[:, :, :3]; N = unit(np.linalg.solve(A, N[..., None])[..., 0]); key = np.c_[F.ravel(), np.round(uv.reshape(-1, 2), 6)]; q, ix, iv = np.unique(key, axis=0, return_index=True, return_inverse=True); v = q[:, 0].astype(int); i, w = slim4(o['W'])
        iv = iv.reshape(-1, 3); two = q[iv[:, 0], 1] > 5; pr_ = []
        for on, mt in ((~two, 1), (two, 2)):
            if on.any(): u_, f_ = np.unique(iv[on], return_inverse=True); v_ = v[u_]; pr_.append(prim(C[k].P[v_], N[v_], q[u_, 1:] - [10 * (mt == 2), 0], i[v_], w[v_], f_.reshape(-1, 3), None, mt))
        meshes.append(dict(name=k, primitives=pr_)); tri[k] = len(F)
    sk = g['skins'][0]; ib = acc(raw(sk['inverseBindMatrices']), 5126, 'MAT4', None); ims = [view(q) for q in pics]; own_ = next((o for o in out.values() if 'jpg' in o), None); nt = len(g['textures']); nb = len(g['nodes']); nodes = [dict(q) for q in g['nodes']]; nodes[0] = dict(name='dressed', children=[nb + i for i in range(len(meshes))]); nodes += [dict(name=m['name'], mesh=i, skin=0) for i, m in enumerate(meshes)]; m0 = g['materials'][0]
    j = dict(asset=dict(version='2.0', generator='tools/studio/dressed'), scene=0, scenes=g['scenes'], nodes=nodes, meshes=meshes, skins=[dict(sk, inverseBindMatrices=ib)], materials=[m0, dict(m0, name='clothes', doubleSided=True, pbrMetallicRoughness=dict(m0['pbrMetallicRoughness'], roughnessFactor=.92)), dict(name='clothes', doubleSided=True, **(dict(normalTexture=dict(index=nt + 1, scale=own_['bump'])) if own_ else {}), pbrMetallicRoughness=dict(baseColorTexture=dict(index=nt), metallicFactor=0., roughnessFactor=own_['rough'] if own_ else .92))], textures=g['textures'] + ([dict(g['textures'][0], source=len(ims) - 2), dict(g['textures'][0], source=len(ims) - 1)] if own_ else [dict(g['textures'][0], source=len(ims) - 1)]), images=[dict(bufferView=v, mimeType='image/jpeg') for v in ims], accessors=accs, bufferViews=views, buffers=[dict(byteLength=buf.tell())])
    if 'samplers' in g: j['samplers'] = g['samplers']
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); d = buf.getvalue(); open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(d)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(d), b'BIN\0') + d); return tri
def posed(src, dst, man, M):
    """the same file with its bones standing as they did when they were dressed (to be drawn beside the original)"""
    from scipy.spatial.transform import Rotation as Ro
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[20 + n:]
    for q in g['nodes']:
        if q.get('name') in man.at and 'mesh' not in q: k = q['name']; p = man.par[k]; R = M[man.at[k], :, :3]; q['rotation'] = Ro.from_matrix(R if p is None else M[man.at[p], :, :3].T @ R).as_quat().tolist()
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + B)
if __name__ == '__main__':      # (--still: for a picture of him standing. Otherwise --begin; then as often as wanted --look=1/4 (every fourth picture from the first) and --move; then all four quarters and --write: let.sh)
    body, X, walk, dst = sys.argv[1:5]; o = dict((a[2:].split('=') + [''])[:2] for a in sys.argv[5:]); man = Man(body); L = X + '/let.pkl'; still = 'still' in o; put = lambda q, f: pickle.dump(q, open(X + '/' + f, 'wb')); get = lambda f: pickle.load(open(X + '/' + f, 'rb')); d = begin(man, get('clothes.pkl')) if still or 'begin' in o else get('let.pkl')
    if 'begin' in o or 'look' in o or 'move' in o or 'write' in o or still:
        S = clips(walk, man.names); ALL = [('stand %d' % (i / 60), S['stand'][i]) for i in range(0, len(S['stand']), 60)] + [('%s %d' % (k, i), S[k][i]) for k in ('start', 'walk', 'stop') for i in range(len(S[k]))]
    if still:
        for _ in range(3): need, T = look(man, d, ALL[:1]); move(d, need)
        T = look(man, d, ALL[:1])[1]
    if 'look' in o: i, n = map(int, o['look'].split('/')); r = look(man, d, ALL[i - 1::n]); put(r + (len(ALL[i - 1::n]),), 'look%d.pkl' % i); sys.exit()
    if 'move' in o or 'write' in o:
        import glob; fs = sorted(glob.glob(X + '/look*.pkl')); G = [pickle.load(open(q, 'rb')) for q in fs]; seen = sum(g[2] for g in G); need = {k: np.max([g[0][k] for g in G], 0) for k in d['out']}; T = {}
        for g in G: T.update({n: max(v, T.get(n, v)) for n, v in g[1].items()})
        for n in T: v, m, c = T[n]; T[n] = (v, m, max(g[1][n][2] for g in G))
    if 'move' in o: move(d, need); told(T)
    if 'move' in o or 'write' in o: [os.remove(q) for q in fs]
    if 'begin' in o or 'move' in o: put(d, 'let.pkl')
    if 'write' in o or still: C = {k: Piece(man, q['B'], q['W'], q['F']) for k, q in d['out'].items()}; seen = 1 if still else seen; print('measured on %d of %d pictures:' % (seen, len(ALL))); told(T); tri = write(dst, body, man, d['shown'], d['out'], C, d['M']); posed(dst, X + '/posed.glb', man, d['M']); print('triangles', tri, 'in all', sum(tri.values()), '| %.1f MB' % (os.path.getsize(dst) / 1e6)); json.dump(dict(poke={n: [round(1000 * v, 2), m, c] for n, (v, m, c) in T.items()}, pictures=seen, triangles=tri), open(dst[:-4] + '.json', 'w'))
