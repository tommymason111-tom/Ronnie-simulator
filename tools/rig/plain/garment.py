# THE TEST OUTFIT, MADE ONCE: python3 tools/rig/plain/garment.py <work folder>/w_ronnie/stood.npz <out .npz>   -> a plain grey T-shirt, plain shorts, plain shoes, on Ronnie's base as he stands
# Each is the shape a little way off his skin, hung as cloth hangs, cut at its hems. wear.py puts it (or anything else modelled on him, a .glb) on everybody.
import sys, json, numpy as np
from scipy import ndimage as ND
unit = lambda v: v / np.linalg.norm(v)
H = .004      # (how fine, m)
def dots(P, F, gap=.002):
    sys.path.insert(0, __file__.rsplit('/', 2)[0] + '/body'); import plainlegs; return plainlegs.dots(P, F, gap)
def clip(P, F, s):
    """only the side where s (one a point) is over 0, the triangles across the line cut along it"""
    P, F, s = P.copy(), F.copy(), np.where(np.abs(s) < 1e-6, 1e-6, s); k = s[F] > 0; n = k.sum(1); out = [F[n == 3]]; add, at = [], {}
    def mid(a, b):
        q = (min(a, b), max(a, b))
        if q not in at: a, b = q; t = s[a] / (s[a] - s[b]); at[q] = len(P) + len(add); add.append(P[a] * (1 - t) + P[b] * t)
        return at[q]
    for t, m in zip(F[(n == 1) | (n == 2)], n[(n == 1) | (n == 2)]):
        i = next(j for j in range(3) if (s[t[j]] > 0) == (m == 1)); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; ab, ac = mid(a, b), mid(a, c); out.append(np.array([[a, ab, ac]] if m == 1 else [[ab, b, c], [ab, c, ac]]))
    F = np.concatenate(out); P = np.concatenate([P, np.array(add).reshape(-1, 3)]); u, i = np.unique(F, return_inverse=True); return P[u], i.reshape(-1, 3)
def fewer(P, F, want):
    import bpy
    m = bpy.data.meshes.new('g'); m.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('g', m); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1., want / len(F)); d.use_collapse_triangulate = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    P = np.array([v.co[:] for v in e.vertices]); F = np.array([t.vertices[:] for t in e.loop_triangles]); bpy.data.objects.remove(o); return P, F
def main(src, out):
    from skimage.measure import marching_cubes
    Z = np.load(src); P, F, reg, J = Z['P'].astype(float), Z['F'], Z['reg'], json.loads(str(Z['J'])); sys.path.insert(0, __file__.rsplit('/', 1)[0]); from base import REGIONS as R; J = {k: np.array(v) for k, v in J.items()}; low = P[F][:, :, 1].min()
    lo = np.array([-.62, low - .03, -.26]); n = np.array([311, 400, 131]); gx, gy, gz = (lo[i] + H * np.arange(n[i]) for i in range(3)); is_ = lambda *k: np.isin(reg, [R.index(x) for x in k])
    def solid(k):      # (what's inside that skin, slice by slice)
        o = np.zeros(n, bool); i = np.round((dots(P, F[k]) - lo) / H).astype(int); i = i[((i >= 0) & (i < n)).all(1)]; o[tuple(i.T)] = True; o = ND.binary_closing(o, np.ones((3, 3, 3)))
        for y in range(n[1]): o[:, y] = ND.binary_fill_holes(o[:, y])
        return o
    away = lambda o: H * (ND.distance_transform_edt(~o) - ND.distance_transform_edt(o)); flat = lambda o: H * (ND.distance_transform_edt(~o) - ND.distance_transform_edt(o)) if o.any() else np.full(o.shape, 9.)
    def hung(o, top, drop, close=0, tap=0.):      # (from `top` down, every slice at least what's over it less `tap` a slice)
        D = np.stack([flat(ND.binary_closing(np.pad(o[:, y], close), ND.iterate_structure(ND.generate_binary_structure(2, 1), close))[close:-close, close:-close] if close else o[:, y]) for y in range(n[1])], 1); i1 = int((top - lo[1]) / H)
        for y in range(i1 - 1, int((drop - lo[1]) / H), -1): D[:, y] = np.minimum(D[:, y], D[:, y + 1] + tap)
        return D
    smin = lambda a, b, k: -k * np.logaddexp(-a / k, -b / k); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); Y = gy[None, :, None]; X = gx[:, None, None]; Zz = gz[None, None, :]; parts = []
    def surface(D, name, want, cuts, soft=1.6, split=None):
        V, T, _, _ = marching_cubes(np.minimum(ND.gaussian_filter(D, soft), .05), 0., spacing=(H, H, H)); V = V + lo; T = T[:, ::-1]
        a = V[T]; T = T if np.einsum('ij,ij->', a[:, 0], np.cross(a[:, 1], a[:, 2])) > 0 else T[:, ::-1]
        for c in cuts: V, T = clip(V, T, c(V))
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; k, c = connected_components(coo_matrix((np.ones(len(T)), (T[:, 0], T[:, 1])), shape=(len(V), len(V))) + coo_matrix((np.ones(len(T)), (T[:, 1], T[:, 2])), shape=(len(V), len(V))), directed=False); z = np.bincount(c[T[:, 0]]); T = T[z[c[T[:, 0]]] > .1 * z.max()]; V, T = fewer(V, T, want)
        if split: (V, T), (V2, T2) = clip(V, T, V[:, 1] - split), clip(V, T, split - V[:, 1]); T = np.r_[T, T2 + len(V)]; V = np.r_[V, V2]      # (two colours meeting in a clean line)
        parts.append((name, V, T)); print(name, len(T), 'triangles', V.min(0).round(3), V.max(0).round(3), flush=True)
    whole = solid(~is_('head')); hip, neck, sh = J['thigh_l'][1], J['neck'], J['upperarm_l'][1]
    arms, trunk = {}, whole.copy()
    for s in 'lr': A, E = J['upperarm_' + s], J['forearm_' + s]; L = np.linalg.norm(E - A); d = (E - A) / L; al = (X - A[0]) * d[0] + (Y - A[1]) * d[1] + (Zz - A[2]) * d[2]; r2 = (X - A[0]) ** 2 + (Y - A[1]) ** 2 + (Zz - A[2]) ** 2 - al ** 2; k = (r2 < .15 ** 2) & (al > -.05); arms[s] = whole & k & (al > -.01) & (al < .8 * L); trunk &= ~(k & (al > .035))      # (the arms off it, each with flat ends)
    legs = {'l': trunk & (X >= 0) & (Y < hip), 'r': trunk & (X <= 0) & (Y < hip)}
    # ---- the T-shirt: off his shoulders and chest, straight down from there; sleeves to half way down the upper arm
    body = trunk & (Y > hip - .12); D = hung(body, sh - .10, hip - .10, 12, .0007); near = away(body); t = ss(sh - .04, sh - .14, Y); D = np.where(Y > sh - .04, near, near * (1 - t) + D * t) - (.0085 + .012 * ss(sh - .05, hip + .02, Y)); cuts = [lambda V: V[:, 1] - (hip - .012)]
    def collar(V): x, z = V[:, 0], V[:, 2] - neck[2] - .03; r = np.hypot(x, z); f = (.5 + .5 * z / np.maximum(r, 1e-6)) ** 2.2; return np.where(r < .15, neck[1] + .040 - .068 * f - V[:, 1], .05)      # (round his neck, lower in front)
    cuts.append(collar)
    for s in 'lr':
        A, E = J['upperarm_' + s], J['forearm_' + s]; L = np.linalg.norm(E - A); d = (E - A) / L; arm = arms[s]; al = (X - A[0]) * d[0] + (Y - A[1]) * d[1] + (Zz - A[2]) * d[2]; D = smin(D, away(arm) - (.0085 + .013 * ss(.02, .17, al)), .006); cuts.append(lambda V, A=A, d=d, L=L: np.maximum(.58 * L - (V - A) @ d, np.linalg.norm(V - A - ((V - A) @ d)[:, None] * d, axis=1) - .125))
    surface(D, 'tshirt', 5200, cuts)
    # ---- the shorts: from under the T-shirt to just over the knee
    D = away(trunk & (Y < hip + .2)) - .0055
    for s, x in (('l', 1), ('r', -1)): k = J['shin_' + s][1]; D = smin(D, hung(legs[s], hip - .09, k - .02, 6, .0004) - (.0055 + .010 * ss(hip - .02, k + .10, Y)), .005)
    k = J['shin_l'][1]; surface(D, 'shorts', 3600, [lambda V: V[:, 1] - (k + .055), lambda V: hip + .085 - V[:, 1]])
    # ---- the shoes: round each foot, flat underneath, a sole standing out a little
    for s in 'lr':
        an = J['foot_' + s]; foot = legs[s] & (Y < an[1] + .09); D = hung(foot, an[1] - .03, low - .03, 8, 0.); near = away(foot); t = ss(an[1] + .0, an[1] - .03, Y); D = near * (1 - t) + D * t - .0075 - .0045 * (Y < low + .020) ; D = np.maximum(D, low + .0015 - Y); surface(D, 'shoe_' + s, 1500, [lambda V: an[1] + .018 + .12 * np.clip(an[2] - V[:, 2] - .02, -.03, .05) - V[:, 1]], 1.0, low + .021)
    Ps, Fs, pt, col, o = [], [], [], [], 0
    for i, (name, V, T) in enumerate(parts): c = np.full(len(T), 150 if name == 'tshirt' else 95 if name == 'shorts' else 62); c[(name[:4] == 'shoe') & (V[T][:, :, 1].mean(1) < low + .021)] = 205; Ps.append(V); Fs.append(T + o); pt += [i] * len(T); col.append(c); o += len(V)
    hides = dict(tshirt=['chest', 'back', 'belly', 'hips', 'neck', 'shoulder_l', 'shoulder_r', 'upperarm_l', 'upperarm_r'], shorts=['hips', 'belly', 'back', 'thigh_l', 'thigh_r'], shoe_l=['foot_l', 'shin_l'], shoe_r=['foot_r', 'shin_r'])
    np.savez_compressed(out, P=np.concatenate(Ps), F=np.concatenate(Fs), part=np.array(pt), grey=np.concatenate(col), names=np.array([p[0] for p in parts]), hides=json.dumps(hides))
if __name__ == '__main__': main(*sys.argv[1:3])
