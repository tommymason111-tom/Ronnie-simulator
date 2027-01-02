# AN OUTFIT ON A BASE BODY: python3 tools/rig/plain/wear.py <folder of base bodies> <outfit> <who,who...|all> <out folder>   (the folder is base.py's: <who>.glb and w_<who>/stood.npz)
# <outfit>: garment.py's .npz, or a .glb modelled on Ronnie's base as he stands (`wear.py stand <folder> ronnie <out .glb>` writes him out to model on), each garment a mesh of its own, with <outfit>.json beside it: {"<mesh name>": ["chest", "back", ...]}, the parts of the body it may hide.
# Each garment is carried from Ronnie's shape to theirs (matching places all over the two skins, everything between going smoothly), pushed out wherever it's nearer the skin than it was on him, given the skin's own bones, and the skin under it left out. Written in the game's own format.
# CHECK=1: writes it with the skin bright green and the clothes grey, for poke.py to look for skin coming through.
import sys, os, io, json, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); [sys.path.insert(0, HERE + p) for p in ('/../newbody', '')]
import base as PM, mend, bones as BN; MK = PM.MK; R = PM.REGIONS; unit = PM.unit; ALL = 'ronnie tommy chloe lewis harry aidan noah oliver dylan connor ethan ian alfie aidanw joe ben'.split()
from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Base:
    def __init__(s, d, who):
        Z = np.load(f'{d}/w_{who}/stood.npz'); s.who = who; s.P, s.N, s.F, s.reg = Z['P'].astype(float), Z['N'].astype(float), Z['F'].astype(int), Z['reg']; s.J = {k: np.array(v) for k, v in json.loads(str(Z['J'])).items()}; s.Z = Z; s.glb = f'{d}/{who}.glb'; c = s.P[s.F]; s.fn = unit(np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]))
        u, i = np.unique(np.round(s.P * 1e5).astype(int), axis=0, return_inverse=True); i = i.ravel(); n = np.zeros((len(u), 3)); [np.add.at(n, i[s.F[:, a]], np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])) for a in range(3)]; s.N = unit(n)[i]; s.tree = s.bvh(np.ones(len(s.F), bool)); s.skin = s.bvh(~np.isin(s.reg, [R.index('head')])); s.trunk = s.bvh(s.on('chest', 'back', 'belly', 'hips', 'shoulder_l', 'shoulder_r', 'neck', 'thigh_l', 'thigh_r')); s.cache = {}
    def on(s, *k): return np.isin(s.reg, [R.index(x) for x in k])
    def bvh(s, k): return BVHTree.FromPolygons(s.P.tolist(), s.F[k].tolist())
def spots(b):
    """the same places on anybody: rings of points round the trunk, arms, legs and feet, each where a line out from the middle of it leaves the skin. nan where it doesn't"""
    J, out = b.J, []
    def ring(o, ax, fr, tree, n, far=.35, ok=lambda d: True):
        ax = unit(ax); e1 = unit(fr - ax * (fr @ ax)); e2 = np.cross(ax, e1)
        for k in range(n):
            a = 2 * np.pi * k / n; d = np.cos(a) * e1 + np.sin(a) * e2; h = tree.ray_cast(Vector(o + d * far), Vector(-d), far); out.append(np.array(h[0]) if h[0] is not None and ok(d) else np.full(3, np.nan))
    hip, neck, sh = J['thigh_l'][1], J['neck'], J['upperarm_l'][1]; Zf = np.array([0, 0, 1.]); mid = lambda y: np.array([0, y, np.interp(y, [hip, neck[1]], [.5 * (J['thigh_l'][2] + J['hips'][2]), neck[2] + .02])]); only = b.bvh(b.on('chest', 'back', 'belly', 'hips', 'neck', 'shoulder_l', 'shoulder_r'))
    for t in (-.06, .02, .1, .2, .3, .4, .5, .6, .7, .8): ring(mid(hip + t * (sh - hip)), np.array([0, 1., 0]), Zf, b.trunk if t < .25 else only, 28, ok=(lambda d: abs(d[0]) < .75) if t > .55 else lambda d: True)      # (not where the arms come off)
    for t in (.9, 1., 1.06): ring(mid(hip + t * (sh - hip)), np.array([0, 1., .0]), Zf, only, 20, .30)
    ring(neck + [0, .03, .02], np.array([0, 1., .3]), Zf, b.bvh(b.on('neck')), 16, .2)
    for s in 'lr':
        A, E, W, T, K, N = (J[k + s] for k in ('upperarm_', 'forearm_', 'hand_', 'thigh_', 'shin_', 'foot_')); arm = b.bvh(b.on('shoulder_' + s, 'upperarm_' + s, 'forearm_' + s)); leg = b.bvh(b.on('thigh_' + s, 'shin_' + s, 'foot_' + s, 'hips'))
        for t in (.0, .15, .3, .45, .6, .75, .9): ring(A + t * (E - A), E - A, Zf, arm, 14, .2, ok=(lambda d, x=1 if s == 'l' else -1: d[0] * x > -.1) if t < .3 else lambda d: True)
        for t in (.15, .5, .85): ring(E + t * (W - E), W - E, Zf, arm, 10, .15)
        only = b.bvh(b.on('thigh_' + s, 'shin_' + s))
        for t in (.25, .35, .45, .55, .7, .85, 1.): ring(T + t * (K - T), np.array([0, 1., 0]), Zf, only, 16, .2)
        for t in (.15, .35, .55, .75, .9): ring(K + t * (N - K), np.array([0, 1., 0]), Zf, only, 14, .15)
        f = b.P[np.unique(b.F[b.on('foot_' + s)])]; lo, hi = f.min(0), f.max(0); toe = f[f[:, 2] > hi[2] - .05].mean(0); heel = f[f[:, 2] < lo[2] + .03].mean(0); ft = b.bvh(b.on('foot_' + s, 'shin_' + s)); out.extend([np.r_[heel[0], lo[1], lo[2]], np.r_[toe[0], lo[1], hi[2]]])
        for t in (.1, .25, .4, .55, .7, .85, .95): c = np.array([0, .03, 0]) + [heel[0] + t * (toe[0] - heel[0]), lo[1], lo[2] + t * (hi[2] - lo[2])]; ring(c, toe - heel * [1, 0, 1] - toe * [0, 1, 0], np.array([0, 1., 0]), ft, 12, .15)
    return np.array(out)
def carry(a, b):
    """every place round Ronnie's skin to the same place round theirs"""
    from scipy.interpolate import RBFInterpolator
    x, y = spots(a), spots(b); k = np.isfinite(x).all(1) & np.isfinite(y).all(1); d = np.where(k[:, None], y - x, 0); feet = x[:, 1] < a.J['foot_l'][1] + .02
    def plane(i, w): A = np.c_[x[i], np.ones(len(i))] * w[:, None]; A = np.r_[A, np.eye(4) * [.02, .02, .02, 0]]; return np.linalg.lstsq(A, np.r_[d[i] * w[:, None], np.zeros((4, 3))], rcond=None)[0]
    for s in (1, -1):      # (each foot as one piece, turned and stretched: toes don't match toes)
        i = np.flatnonzero(k & feet & (x[:, 0] * s > 0)); w = np.ones(len(i))
        for _ in range(8): M = plane(i, w); r = np.linalg.norm(np.c_[x[i], np.ones(len(i))] @ M - d[i], axis=1); w = 1 / np.maximum(r, .002)
        d[i] = np.c_[x[i], np.ones(len(i))] @ M
    for _ in range(3):      # (a place that goes another way than those round it is a line that left the skin somewhere else: left out)
        i = np.flatnonzero(k & ~feet); t = cKDTree(x[i]); nb = t.query(x[i], 20)[1]; r = np.zeros(len(i))
        for j, n in enumerate(nb):      # (what those round it say, each listened to less the more it's out itself)
            n = i[n[1:]]; w = np.ones(len(n)); q = x[n] - x[i[j]]
            for _ in range(4): A = np.c_[q, np.ones(len(n))] * w[:, None]; M = np.linalg.lstsq(np.r_[A, np.diag([.03, .03, .03, 0])], np.r_[d[n] * w[:, None], np.zeros((4, 3))], rcond=None)[0]; w = 1 / np.maximum(np.linalg.norm(np.c_[q, np.ones(len(n))] @ M - d[n], axis=1), .003)
            r[j] = np.linalg.norm(M[3] - d[i[j]])
        k[i[r > max(.018, 5 * np.median(r))]] = False
    J = [(a.J[n], b.J[n]) for n in a.J if n.split('_')[0] in ('upperarm', 'forearm', 'thigh', 'shin', 'foot', 'hips', 'neck', 'spine', 'chest') and n in b.J]; m = np.median(np.linalg.norm(d[k], axis=1)); x = np.r_[x[k], [p for p, _ in J]]; d = np.r_[d[k], [q - p for p, q in J]]
    if os.environ.get('SAY'): print('places:', int(k.sum()), 'of', len(k), 'kept')
    u, i = np.unique(np.round(x, 3), axis=0, return_index=True); f = RBFInterpolator(x[i], d[i], kernel='thin_plate_spline', smoothing=1e-5, degree=1); return lambda p: p + f(p)
def wind(P, V, F):
    """how far inside this cloth each point is (1 in, 0 out), its openings going half and half"""
    out = np.zeros(len(P)); T = V[F]
    for i in range(0, len(P), 400):
        a, b, c = (T[None, :, j] - P[i:i + 400, None] for j in range(3)); la, lb, lc = (np.linalg.norm(x, axis=2) for x in (a, b, c)); out[i:i + 400] = 2 * np.arctan2(np.einsum('ijk,ijk->ij', a, np.cross(b, c)), la * lb * lc + (a * b).sum(2) * lc + (b * c).sum(2) * la + (c * a).sum(2) * lb).sum(1)
    return out / (4 * np.pi)
def near(b, X, tree=None):
    """for each place: how far off the skin, which way that is, and the skin's three points there with their shares"""
    t = tree or b.skin; F = None; r = [t.find_nearest(Vector(x)) for x in X]; q = np.array([h[0][:] for h in r]); n = np.array([h[1][:] for h in r]); return q, n, np.array([h[2] for h in r])
def owned(a, b, P):
    """whose skin each place answers to: cloth on an arm to that arm, on a leg to that leg, the rest to the trunk (in an armpit both would push, one against the other). Back: near(), for places each listed with the one it belongs to"""
    arm = lambda s: [f'upperarm_{s}', f'forearm_{s}', f'hand_{s}']; leg = lambda s: [f'thigh_{s}', f'shin_{s}', f'foot_{s}']; r = np.array(R)[a.reg[np.flatnonzero(~a.on('head'))[near(a, P)[2]]]]; own = np.zeros(len(P), int); sh = np.isin(r, ['shoulder_l', 'shoulder_r'])
    for i, s in ((1, 'l'), (2, 'r')): own[np.isin(r, arm(s))] = i; own[np.isin(r, leg(s))] = i + 2
    skip = [arm('l') + arm('r'), ['chest', 'back', 'belly', 'hips'] + arm('r') + leg('l') + leg('r'), ['chest', 'back', 'belly', 'hips'] + arm('l') + leg('l') + leg('r'), arm('l') + arm('r') + leg('r'), arm('l') + arm('r') + leg('l')]
    real = b.P; b.P = real.copy()      # (big thighs overlap in the pose this is done in: fitted to thighs that only touch, or each pushes the cloth into the other)
    for s, m in (('l', 1), ('r', -1)): v = np.unique(b.F[b.on(f'thigh_{s}')]); b.P[v, 0] = m * np.maximum(real[v, 0] * m, .004)
    T = [b.bvh(np.flatnonzero(~b.on(*k))) for k in skip]; b.P = real
    def go(c, o):
        q, n = np.zeros((len(c), 3)), np.zeros((len(c), 3))
        for i in np.unique(o): k = o == i; q[k], n[k], _ = near(b, c[k], T[i])
        return q, n
    pit = np.zeros(len(P), bool)
    for s in 'lr':      # (the crease between arm and trunk: no room for two layers of cloth 4 mm off, and nobody sees in)
        x = lambda k: np.linalg.norm(near(a, P, a.bvh(np.flatnonzero(a.on(*k))))[0] - P, axis=1); pit |= (x(arm(s)) < .035) & (x(['chest', 'back', 'belly']) < .035) & (P[:, 1] < a.J[f'upperarm_{s}'][1] - .04)
    return own, go, pit
def graph(F, n): e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.r_[e, e[:, ::-1]]; G = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); G.data[:] = 1; return G, np.maximum(np.asarray(G.sum(1)).ravel(), 1)
def rim(F): e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); _, i, n = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True); return e[i[n == 1]]
def normals(P, F): c = P[F]; f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); n = np.zeros_like(P); [np.add.at(n, F[:, a], f) for a in range(3)]; return unit(n)
def load(path):
    """the outfit: [dict(name, P, F, uv, grey or pic, hides)]"""
    if path.endswith('.npz'):
        Z = np.load(path, allow_pickle=True); hides = json.loads(str(Z['hides'])); out = []
        for i, n in enumerate(Z['names']): k = Z['part'] == i; u, f = np.unique(Z['F'][k], return_inverse=True); out.append(dict(name=str(n), P=Z['P'][u].astype(float), F=f.reshape(-1, 3), grey=Z['grey'][k], uv=None, hides=hides[str(n)], see=.055 if n == 'shorts' else .012 if n[:4] == 'shoe' else .03))
        return out
    g = PM.Glb(path); hides = json.load(open(path[:-4] + '.json')); out = []
    for nd in g.g['nodes']:
        if 'mesh' not in nd: continue
        m = g.g['meshes'][nd['mesh']]
        for p in m['primitives']:
            P = g.get(p['attributes']['POSITION']).astype(float); F = g.get(p['indices']).astype(int).reshape(-1, 3); uv = g.get(p['attributes']['TEXCOORD_0']).astype(float); uv = uv / 65535 if uv.max() > 2 else uv; mt = g.g['materials'][p['material']]; im = PM.load.image(g, g.g['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']); nm = PM.load.image(g, g.g['textures'][mt['normalTexture']['index']]['source']) if 'normalTexture' in mt else None
            if 'translation' in nd: P = P + nd['translation']
            out.append(dict(name=m['name'], P=P, F=F, uv=uv, pic=im, rel=nm, hides=hides[m['name']]))
    return out
def fit(G, a, b, f, log):
    """one garment from Ronnie to them, no nearer the skin anywhere than on him (4 mm at least, 7 over more than half)"""
    X = f(G['P']) if b.who != a.who else G['P'].copy(); u, w = np.unique(np.round(G['P'] * 1e5).astype(int), axis=0, return_inverse=True); w = w.ravel(); first = np.unique(w, return_index=True)[1]; Y = X[first]; F = w[G['F']]; L, d = graph(F, len(Y)); P0 = G['P'][first]; q, n, _ = near(a, P0); gap = np.clip(np.linalg.norm(P0 - q, axis=1), .005, .018); fa = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]; most = 0; own, go, pit = owned(a, b, P0); oc = np.concatenate([own, own[fa[:, 0]], own[fa[:, 0]], own[fa[:, 1]], own[fa[:, 2]]]); pc = np.concatenate([pit, *[pit[fa[:, list(k)]].any(1) for k in ((0, 1, 2), (0, 1), (1, 2), (2, 0))]])
    if b.who != a.who and not G['name'].startswith('shoe'):      # (how far each bit of cloth has moved, evened out with those round it: it hangs over a belly, and doesn't follow the skin in under it)
        m_ = Y - P0
        for _ in range(60): m_ = .4 * m_ + .6 * (L @ m_) / d[:, None]
        Y = P0 + m_
    for _ in range(20 if b.who != a.who else 0): Y = np.where(pit[:, None], .5 * Y + .5 * (L @ Y) / d[:, None], Y)
    for it in range(14):
        c = np.concatenate([Y, Y[fa].mean(1), .5 * (Y[fa[:, 0]] + Y[fa[:, 1]]), .5 * (Y[fa[:, 1]] + Y[fa[:, 2]]), .5 * (Y[fa[:, 2]] + Y[fa[:, 0]])]); g = np.concatenate([gap, gap[fa].min(1), gap[fa[:, :2]].min(1), gap[fa[:, 1:]].min(1), gap[fa[:, [2, 0]]].min(1)]); q, n = go(c, oc); s = ((c - q) * n).sum(1); far = np.linalg.norm(c - q, axis=1); s = np.where(s < -.6 * far, -far, far); push = np.maximum(g - s, 0); push[(s < 0) & (far > .05)] = 0; push[pc] = 0; V = n * push[:, None]; most = max(most, push.max()) if it == 0 else most; now = push.max()
        D = np.zeros((len(Y), 3)); m = np.zeros(len(Y)); m[:] = np.linalg.norm(V[:len(Y)], axis=1); D[:] = V[:len(Y)]; k = len(Y)
        for cols in ((0, 1, 2), (0, 1), (1, 2), (2, 0)):
            v = V[k:k + len(fa)]; l = np.linalg.norm(v, axis=1); k += len(fa)
            for j in cols: o = np.argsort(l); up = np.zeros(len(Y)); up[fa[o, j]] = l[o]; ve = np.zeros((len(Y), 3)); ve[fa[o, j]] = v[o]; t = up > m; D[t], m[t] = ve[t], up[t]
        if now < 3e-4: break
        S = D.copy()
        for _ in range(4): S = np.where((np.linalg.norm(S, axis=1) >= m)[:, None], S, D + 0) if False else .5 * S + .5 * (L @ S) / d[:, None]
        Y = Y + (D if it > 8 else np.where((m > 0)[:, None], .5 * (D + S), S))
    log(f"   {G['name']}: pushed out {1000 * most:.0f} mm at most, {1000 * now:.1f} mm left"); return Y, F, w
def one(a, who, d, outfit, out, log):
    from PIL import Image
    b = a if who == a.who else Base(d, who); f = None if b is a else carry(a, b); m = mend.Body(who, os.path.relpath(os.path.abspath(f'{d}/{who}'), mend.load.ROOT + '/assets/squad')); Z = b.Z; rig = m.rig; bones = rig['bones']; nd = rig['drivers']; names = [x['name'] for x in bones[:nd]]; A = np.nan_to_num(Z['A'].astype(float)); nC = sum(1 for x in bones if x.get('c') and x.get('kind') != 'finger' and not x['name'].startswith('tongue')); CWb = Z['CW']
    hide = np.zeros(len(b.F), bool); new = []
    for g in outfit:
        Y, F, w = fit(g, a, b, f, log); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0]); Fo = F[ok]; N = normals(Y, Fo); L, dg = graph(Fo, len(Y))
        # the skin under it: inside the cloth, in the parts it may hide, and not within `see` of its edges (4 cm unless it says: how far in you can look)
        k = np.flatnonzero(b.on(*g['hides'])); v = np.unique(b.F[k]); v = v[((b.P[v] > Y.min(0) - .01) & (b.P[v] < Y.max(0) + .01)).all(1)]; E = rim(Fo); e = np.concatenate([Y[E[:, 0]] * (1 - t) + Y[E[:, 1]] * t for t in (0, .25, .5, .75)]); cov = np.zeros(len(b.P), bool); cov[v] = (wind(b.P[v], Y, Fo) > .5) & (cKDTree(e).query(b.P[v])[0] > g.get('see', .04)); hide[k] |= cov[b.F[k]].all(1)
        # its bones: the skin's own just under it, evened out over the cloth
        tr = np.flatnonzero(~np.isin(b.reg, [R.index('head')])); q, _, ti = near(b, Y); ti = tr[ti]; x0 = np.zeros(len(Y)); x0[w] = g['P'][:, 0]
        for s, sx in (('l', 1), ('r', -1)):      # (a leg of cloth goes by its own leg, however near the other is)
            i = np.flatnonzero((x0 * sx > .004) & (Y[:, 1] < b.J['thigh_l'][1])); k_ = np.flatnonzero((b.reg != R.index('head')) & ~b.on(*(f'{n}_{"r" if s == "l" else "l"}' for n in ('thigh', 'shin', 'foot')))); i.size and (lambda h: (q.__setitem__(i, h[0]), ti.__setitem__(i, k_[h[2]])))(near(b, Y[i], b.bvh(k_)))
        t = b.F[ti]; T = b.P[t]; v0, v1, v2 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0], q - T[:, 0]; d00, d01, d11, d20, d21 = ((x * y).sum(1) for x, y in ((v0, v0), (v0, v1), (v1, v1), (v2, v0), (v2, v1))); dn = np.maximum(d00 * d11 - d01 * d01, 1e-14); y1, z1 = (d11 * d20 - d01 * d21) / dn, (d00 * d21 - d01 * d20) / dn; ba = np.clip(np.stack([1 - y1 - z1, y1, z1], 1), 0, 1); ba /= ba.sum(1, keepdims=True)
        X = np.zeros((len(Y), len(bones))); cw = np.zeros((len(Y), CWb.shape[1]))
        for c in range(3): np.add.at(X, (np.arange(len(Y))[:, None], Z['SJ'][t[:, c]]), Z['SW'][t[:, c]] * ba[:, c:c + 1]); cw += CWb[t[:, c]] * ba[:, c:c + 1]
        for _ in range(6): X = .5 * X + .5 * (L @ X) / dg[:, None]
        for _ in range(8): cw = .5 * cw + .5 * (L @ cw) / dg[:, None]
        i = np.argsort(-X, 1)[:, :4]; sw = np.take_along_axis(X, i, 1); sw /= sw.sum(1, keepdims=True); G = dict(g, Y=Y, N=N, Fw=F, w=w, sj=i, sw=sw, cw=cw, E=E, ok=ok); new.append(G)
    # (round the shoulders each point of cloth goes where its own smooth share of chest and arm takes it: base.py shares)
    C = np.zeros((next((i for i, x in enumerate(bones[nd:]) if not x.get('c') or x.get('kind') == 'finger' or x['name'].startswith('tongue')), len(bones) - nd), nd))
    for i in range(len(C)):
        for j, s in bones[nd + i]['c']: C[i, j] = s
    Pb, Nb, SJ, SW, UV, F, o, runs, pieces = [m.P], [m.N], [m.J], [m.W], [m.U], [], len(m.P), {}, []
    at = 0
    for r in rig['regions']: s, c = rig['regions'][r]; k = np.arange(s // 3, (s + c) // 3); k = k[~hide[k]]; F.append(m.F[k]); runs[r] = [at, 3 * len(k)]; at += 3 * len(k)
    used = np.concatenate(F); pics = pack(m, used, new, log); UV[0] = m.U
    for g in new:
        inv = lambda sj, sw: np.linalg.inv(np.einsum('vk,vkij->vij', sw, A[sj])); Li = inv(g['sj'], g['sw']); Q = np.einsum('vij,vj->vi', Li, np.c_[g['Y'], np.ones(len(g['Y']))])[:, :3]; sj, sw = PM.shares(bones, C, g['cw'], rig['joints'], Q, g['Fw'][g['ok']], g['sj'].astype(int), g['sw'], lambda *_: None); Li = inv(sj, sw); Q = np.einsum('vij,vj->vi', Li, np.c_[g['Y'], np.ones(len(g['Y']))])[:, :3]; N = unit(np.einsum('vij,vj->vi', Li[:, :3, :3], g['N']))
        # its edges turned in: a strip 12 mm up inside the hem, close to the skin
        Yr = g['Y']; Er = g['E']; rv = np.unique(Er); into = np.zeros_like(Yr); cnt = np.zeros(len(Yr)); [(np.add.at(into, g['Fw'][g['ok']][:, x], Yr[g['Fw'][g['ok']][:, (x + 1) % 3]] + Yr[g['Fw'][g['ok']][:, (x + 2) % 3]] - 2 * Yr[g['Fw'][g['ok']][:, x]])) for x in range(3)]; al = np.zeros_like(Yr); ed = Yr[Er[:, 1]] - Yr[Er[:, 0]]; np.add.at(al, Er[:, 0], ed); np.add.at(al, Er[:, 1], ed); al = unit(al); into = into - (into * al).sum(1)[:, None] * al; into = unit(into)
        H0 = Yr[rv] + .012 * into[rv] - .0028 * g['N'][rv]; L4 = Li[rv]; Hb = np.einsum('vij,vj->vi', L4, np.c_[H0, np.ones(len(rv))])[:, :3]; mp = np.full(len(Yr), -1); mp[rv] = np.arange(len(rv))
        w, Fg = g['w'], g['F'][g['ok']]; first = np.arange(len(w)); cor = g['cuv'][g['ok']].reshape(-1, 2); key = np.c_[g['Fw'][g['ok']].ravel(), np.round(cor * 65535).astype(int)]; u, iv = np.unique(key, axis=0, return_inverse=True); iv = iv.ravel().reshape(-1, 3); Pb += [Q[u[:, 0]], Hb]; Nb += [N[u[:, 0]], -N[rv]]; SJ += [sj[u[:, 0]], sj[rv]]; SW += [sw[u[:, 0]], sw[rv]]; un = {int(x): u[j, 1:] / 65535 for j, x in enumerate(u[:, 0])}; UV += [u[:, 1:] / 65535, np.array([un[int(x)] for x in rv])]
        fh = {int(x): j for j, x in enumerate(u[:, 0])}; e0 = np.array([fh[int(x)] for x in Er[:, 0]]); e1 = np.array([fh[int(x)] for x in Er[:, 1]]); h0, h1 = mp[Er[:, 0]] + len(u), mp[Er[:, 1]] + len(u); Fh = np.r_[np.c_[e1, e0, h0], np.c_[e1, h0, h1]]; Fa = np.r_[iv, Fh] + o; F.append(Fa); runs[g['name']] = [at, 3 * len(Fa)]; at += 3 * len(Fa); o += len(u) + len(rv)
    F = np.concatenate(F); Pb, Nb, SJ, SW, UV = (np.concatenate(x) for x in (Pb, Nb, SJ, SW, UV)); hands = rig['hands']; 
    # (points no triangle uses any more left out; the cloth's go in before the hands', which stay last)
    keep = np.zeros(len(Pb), bool); keep[F] = True; grp = np.zeros(len(Pb), int); r = {h: v['made']['v'] for h, v in hands.items()}; [grp.__setitem__(slice(*v), 1 if h == 'L' else 2) for h, v in r.items()]; keep[grp > 0] = True; od = np.flatnonzero(keep); od = od[np.argsort(grp[od], kind='stable')]; to = np.full(len(Pb), -1); to[od] = np.arange(len(od)); F = to[F]
    for h, v in r.items(): k = np.flatnonzero(grp[od] == (1 if h == 'L' else 2)); hands[h]['made']['v'] = [int(k[0]), int(k[-1]) + 1]
    rig = dict(rig, regions=runs, key=rig['key'] + '_worn', hands=hands); size, _ = MK.write(f'{out}/{who}.glb', who, Pb[od], Nb[od], UV[od], SJ[od], SW[od], F, bones, rig, pics); js = json.load(open(f'{d}/{who}.json')); json.dump(js, open(f'{out}/{who}.json', 'w')); log(f'{who}: {int(hide.sum())} triangles of skin left out, {len(F)} in all, {size / 1e6:.2f} MB')
def repack(m, used, pad=3):
    """what's left of the body's picture moved together, dot for dot, so the clothes' have the rest: m.U, m.im and m.nm changed"""
    from scipy.sparse.csgraph import connected_components; H, W = m.im.shape[:2]; n = len(m.U); e = np.r_[used[:, :2], used[:, 1:]]; _, c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False); v = np.unique(used); ids, k = np.unique(c[v], return_inverse=True); px = m.U[v] * [W, H]; lo, hi = np.full((len(ids), 2), 1e9), np.zeros((len(ids), 2)); np.minimum.at(lo, k, px); np.maximum.at(hi, k, px); lo = np.maximum(np.floor(lo).astype(int) - pad, 0); hi = np.minimum(np.ceil(hi).astype(int) + pad, [W, H])
    sz = hi - lo; sky = np.zeros(W // 4 + 1, int); at = np.zeros_like(lo); un = lambda a: -(-a // 4)
    for i in np.argsort(-sz[:, 1] * 10000 - sz[:, 0]):      # (each piece in the lowest place it fits, the tallest first)
        w = un(sz[i, 0]); from_ = np.lib.stride_tricks.sliding_window_view(sky[:W // 4], w).max(1); x = int(from_.argmin()); at[i] = x * 4, from_[x]; sky[x:x + w] = from_[x] + sz[i, 1]
    if sky.max() > H: return
    im, nm = np.full_like(m.im, 128), np.full_like(m.nm, 128); nm[..., 2] = 255
    for (x, y), (a, b), (w, h) in zip(at, lo, sz): im[y:y + h, x:x + w] = m.im[b:b + h, a:a + w]; nm[y:y + h, x:x + w] = m.nm[b:b + h, a:a + w]
    m.U = m.U.copy(); m.U[v] = (px - lo[k] + at[k]) / [W, H]; m.im, m.nm = im, nm
def pack(m, used, new, log):
    """the clothes' pictures put in the biggest empty place in the body's own, 2048 as it is"""
    from PIL import Image, ImageDraw
    if any(g['uv'] is not None for g in new): repack(m, used)
    im, nm = Image.fromarray(m.im), Image.fromarray(m.nm); W, H = im.size; S = 8; u = Image.new('L', (W // S, H // S)); dr = ImageDraw.Draw(u); [dr.polygon([tuple(p) for p in t], fill=1, outline=1) for t in (m.U[used] * [W / S, H / S]).tolist()]; U = np.asarray(u) > 0; from scipy.ndimage import binary_dilation; U = binary_dilation(U, iterations=1); best = (0,); h = np.zeros(U.shape[1], int)
    for y in range(U.shape[0]):
        h = np.where(U[y], 0, h + 1); st = []
        for x in range(len(h) + 1):
            c = h[x] if x < len(h) else 0; s0 = x
            while st and st[-1][1] >= c: s0, q = st.pop(); ar = min(q, (x - s0)) ** 2 if False else q * (x - s0); best = max(best, (ar, s0, y - q + 1, x - s0, q))
            st.append((s0, c))
    _, x, y, w, q = best; x, y, w, q = x * S, y * S, w * S, q * S; log(f'   the clothes\' picture: {w} x {q} dots free'); pieces = [g for g in new if g['uv'] is not None]; chk = os.environ.get('CHECK')
    if chk: a = np.asarray(im).copy(); a[:] = (0, 255, 0); im = Image.fromarray(a)
    dr, dn = ImageDraw.Draw(im), ImageDraw.Draw(nm); gs = sorted({int(v) for g in new if g['uv'] is None for v in np.unique(g['grey'])}); c = 24
    dn.rectangle([x, y, x + w - 1, y + q - 1], fill=(128, 128, 255)); [dr.rectangle([x + i * c, y, x + i * c + c - 1, y + c - 1], fill=(v, v, v)) for i, v in enumerate(gs)]
    for g in new:
        if g['uv'] is None: k = np.array([gs.index(int(v)) for v in g['grey']]); g['cuv'] = np.repeat((np.c_[x + k * c + c / 2, np.full(len(k), y + c / 2)] / [W, H])[:, None], 3, 1)
    if pieces:
        t = (w // len(pieces)); y0, q0 = (y + c, q - c) if gs else (y, q)
        for i, g in enumerate(pieces):
            p = g['pic'].convert('RGB'); k = min(t / p.width, q0 / p.height); z = (max(4, int(p.width * k) - 4), max(4, int(p.height * k) - 4)); im.paste(p.resize(z, Image.LANCZOS), (x + i * t + 2, y0 + 2)); g.get('rel') is not None and nm.paste(g['rel'].convert('RGB').resize(z, Image.LANCZOS), (x + i * t + 2, y0 + 2)); g['cuv'] = ((g['uv'][g['F']] % 1.0001) * z + [x + i * t + 2, y0 + 2]) / [W, H]
    return im, nm
def stand(d, who, out):
    b = Base(d, who); bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new(who); q = b.P[:, [0, 2, 1]] * [1, -1, 1]; m.from_pydata(q.tolist(), [], b.F.tolist()); bpy.context.scene.collection.objects.link(bpy.data.objects.new(who, m)); bpy.ops.export_scene.gltf(filepath=out)
if __name__ == '__main__':
    if sys.argv[1] == 'stand': stand(*sys.argv[2:5]); sys.exit()
    d, of, who, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True); t0 = time.time(); log = lambda *a: print(f'{time.time() - t0:4.0f} s', *a, flush=True); a = Base(d, 'ronnie'); O = load(of)
    for w in (ALL if who == 'all' else who.split(',')): log(w); one(a, w, d, O, out, log)
