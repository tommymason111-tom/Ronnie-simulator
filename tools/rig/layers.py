# A CHARACTER IN LAYERS (2026-12-16, the owner: "Tommy is skinnier than his model looks. He wears a baggy shirt with an
# overshirt on top, but the model is a single merged mesh, so the game treats the bulky clothed shape as his body").
#   python3 tools/rig/layers.py [who]       (Blender's bpy; knobs in tools/rig/chars.json <who>.layers)
# Reads his finished rig (assets/squad/<who>_rig.glb: one scanned surface, hollow, the clothes merged into it) and writes
# assets/squad/<who>_layers.glb: three meshes on the SAME skeleton (the same 917 bones, plus a few cloth springs added
# at the end):
#   BODY       his own head, neck, forearms, hands, legs, shorts and shoes exactly as they were (their points, weights and
#              texture untouched: the hands made beforehand still fit them), plus the body that was never scanned under
#              the clothes: a slim torso and upper arms (Blender metaballs from the `body` list: his real build from the
#              photos, not the clothes' silhouette), weighted from the scan's own skin straight outside it and painted
#              from a patch of his own skin in the texture
#   SHIRT      the baggy T-shirt: what the scan saw of it (the open front and below the overshirt's hem) and, under the
#              overshirt where the scan saw nothing, a copy of the overshirt brought in under it (painted from a plain
#              patch of the T-shirt)
#   OVERSHIRT  the open checked overshirt, as scanned
# Every surface is first told apart by its piece of the texture (UV island: the majority colour of its texels; the
# T-shirt is bright and grey-blue, the denim darker and more saturated, the check red-purple and busy). The clothes are
# brought in towards the body (`loose`: the scan's clothes were ~20% wider than in the photos) and kept in order with a
# gap between every layer: body < shirt < overshirt (`gap_*`). Springs (`springs`) on the overshirt's hem, sides and back
# let it swing and lag behind him (rig.js syncSkin), with the T-shirt's hem and the sleeves on the rig's own.
# js/ragdoll.js loads the two clothes as extra skinned meshes on the body's skeleton (js/layers.js: kept off the body and
# off each other as he moves). Tests: tests/tommylayers.test.mjs.
import os, sys, json, struct, io, math
import numpy as np
import bpy
from mathutils import Vector, Quaternion
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import connected_components

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


# ---------------------------------------------------------------- reading the rig
def read_glb(path):
    d = open(path, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]
    js = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    def acc(i):
        a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or dt.itemsize * n
        raw = np.frombuffer(b, np.uint8, count=(a['count'] - 1) * st + dt.itemsize * n, offset=off)
        if st == dt.itemsize * n: arr = raw.view(dt).reshape(a['count'], n).copy()
        else: arr = np.stack([raw[k * st:k * st + dt.itemsize * n].view(dt) for k in range(a['count'])])
        if a.get('normalized'): arr = arr.astype(np.float64) / np.iinfo(dt).max
        return arr
    def view(i): v = js['bufferViews'][i]; return b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
    return js, acc, view


def tex_of(js, view, slot):
    import cv2
    m = js['materials'][0]; t = (m['pbrMetallicRoughness']['baseColorTexture'] if slot == 'base' else m['normalTexture'])['index']
    img = js['images'][js['textures'][t]['source']]
    return cv2.cvtColor(cv2.imdecode(np.frombuffer(view(img['bufferView']), np.uint8), cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB).astype(np.float64) / 255


# ---------------------------------------------------------------- 1. which surface is which (by its piece of texture)
def islands(F, nv):
    """the texture's pieces: triangles joined through a shared point (the glb splits its points along the pieces' seams)"""
    f = np.arange(len(F)); A = coo_matrix((np.ones(len(F) * 3), (np.repeat(f, 3), F.reshape(-1))), shape=(len(F), nv)).tocsr()
    return connected_components(A @ A.T, directed=False)[1]


def classify(F, P, UV, tex, C):
    H, W, _ = tex.shape; uvf = UV[F]
    bc = np.array([[1 / 3, 1 / 3, 1 / 3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45]])
    cols = []
    for w in bc:
        u = (uvf * w[None, :, None]).sum(1); x = np.clip((u[:, 0] * W).astype(int), 0, W - 1); y = np.clip((u[:, 1] * H).astype(int), 0, H - 1); cols.append(tex[y, x])
    cols = np.stack(cols, 1); mean = cols.mean(1); std = cols.std(1).mean(1)
    r, g, b = mean.T; lum = .299 * r + .587 * g + .114 * b; sat = (mean.max(1) - mean.min(1)) / np.maximum(mean.max(1), 1e-3)
    cen = P[F].mean(1); headhalf = uvf[:, :, 0].mean(1) < C['head_u']
    lab = np.full(len(F), 'skin', dtype=object)
    light = (lum > C['light_lum']) & (sat < C['light_sat'])
    denim = (b > r + 0.05) & (lum < C['light_lum']) & (sat > C['denim_sat'])
    check = ((r > b) & (std > 0.06) & (lum < 0.6)) | ((r - g > 0.05) & (b - g > 0.0) & (lum < 0.55))
    lab[light] = 'light'; lab[denim] = 'shorts'; lab[check & ~light & ~denim] = 'over'; lab[headhalf] = 'head'
    isl = islands(F, len(P)); out = lab.copy()
    for i in np.unique(isl):
        m = isl == i; vals, cnt = np.unique(lab[m], return_counts=True); top = vals[np.argmax(cnt)]
        if top == 'light': top = 'tee' if np.median(cen[m, 1]) > C['tee_low'] else 'feet'
        # the T-shirt's hem: a thin band right round its bottom edge that the scan painted with the check above it (it
        # crossed his front, where the overshirt is open: "the white shirt has some red bits at the bottom")
        if top == 'over' and C.get('hem_band_y') and np.percentile(cen[m, 1], 95) < C['hem_band_y'] and np.median(cen[m, 1]) > C['tee_low']:
            top = 'tee'; print('classify: a %d-triangle band round the hem, painted with the check, is the T-shirt\'s' % m.sum())
        out[m] = top
    return out, isl


# each part's colours, and the ones that mustn't show on it (tests/colourbleed.test.mjs is the same in the browser):
# (r-g, b-g, brightness) tell them apart: his skin is orange-pink (r-g ~0.44, b below g), the check red-purple (r-g ~0.18,
# b-g ~0.09), the denim blue (r-g ~-0.11, b-g ~0.14, darker), the T-shirt, socks and shoes white with a little blue
BLEED_BC = np.array([[1/3, 1/3, 1/3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8]])
PART_CODE = {'head': 1, 'neck': 1, 'skin': 2, 'shorts': 3, 'feet': 4, 'tee': 5, 'over': 6, 'hidden': 7}
FOREIGN = {'neck': ('check', 'denim', 'white', 'pale'), 'tee': ('check', 'skin', 'denim'), 'over': ('skin', 'denim'), 'shorts': ('skin', 'check', 'white'), 'skin': ('check', 'denim', 'white', 'pale'), 'feet': ('check', 'skin', 'denim')}
def colour_kind(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; lum = .299 * r + .587 * g + .114 * b; k = np.full(r.shape, '', object)
    k[(b - r > -0.04) & (r - g < 0.08) & (lum > 0.45)] = 'pale'      # (a cool light grey or blue: the T-shirt in shadow)
    k[(r - g > 0.25) & (b - g < 0.0) & (lum > 0.3)] = 'skin'
    k[(r - g > 0.06) & (b - g > 0.0) & (lum < 0.75)] = 'check'
    k[(r - g < -0.06) & (b - g > 0.05) & (lum < 0.75)] = 'denim'
    k[(np.abs(r - g) < 0.04) & (b - g > -0.02) & (lum > 0.8)] = 'white'
    return k
def colour_bleed(tex, U, F, part):
    """per triangle: how many of its 10 looks are another part's colour"""
    H, W, _ = tex.shape; uvf = U[F]; n = np.zeros(len(F), int)
    for w in BLEED_BC:
        u = (uvf * w[None, :, None]).sum(1); k = colour_kind(tex[np.clip((u[:, 1] * H).astype(int), 0, H - 1), np.clip((u[:, 0] * W).astype(int), 0, W - 1)])
        for pt, bad in FOREIGN.items(): m = part == pt; n[m] += np.isin(k[m], bad)
    return n


# ---------------------------------------------------------------- 2. the body under the clothes
def metaball_body(C):
    """his slim torso, neck and upper arms as one smooth surface (Blender metaballs), in the game's frame (y up)"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mb = bpy.data.metaballs.new('body'); mb.resolution = mb.render_resolution = C['res']; mb.threshold = C['threshold']
    for e in C['body']:
        el = mb.elements.new(type=e['type']); el.co = Vector(e['co']); el.radius = e['r']; el.stiffness = e.get('stiff', 2.0)
        if e['type'] == 'ELLIPSOID': el.size_x, el.size_y, el.size_z = e['size']
        if e['type'] == 'CAPSULE':
            a, b = Vector(e['co']), Vector(e['to']); d = b - a; el.co = (a + b) / 2; el.size_x = d.length / 2
            el.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
        for side in ([] if not e.get('mirror') else [1]):
            el2 = mb.elements.new(type=e['type']); el2.radius = el.radius; el2.stiffness = el.stiffness
            co = Vector(e['co']); mx = C['mid_x']
            if e['type'] == 'CAPSULE':
                a, b = Vector(e['co']), Vector(e['to']); a.x = 2 * mx - a.x; b.x = 2 * mx - b.x; d = b - a
                el2.co = (a + b) / 2; el2.size_x = d.length / 2; el2.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized())
            else:
                co.x = 2 * mx - co.x; el2.co = co
                if e['type'] == 'ELLIPSOID': el2.size_x, el2.size_y, el2.size_z = e['size']
    ob = bpy.data.objects.new('body', mb); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    mo = bpy.data.objects.new('bm', me); bpy.context.scene.collection.objects.link(mo)
    bpy.context.view_layer.objects.active = mo
    m = mo.modifiers.new('tri', 'TRIANGULATE'); dec = mo.modifiers.new('dec', 'DECIMATE'); dec.ratio = 1.0
    me.update(); nf0 = sum(len(p.vertices) - 2 for p in me.polygons); dec.ratio = min(1.0, C['body_tris'] / max(1, nf0))
    mo.modifiers.move(1, 0)
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(mo.evaluated_get(dg))
    P = np.array([v.co[:] for v in me2.vertices]); F = np.array([p.vertices[:] for p in me2.polygons])
    return P, F


def vnormals(P, F):
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def bvh(P, F): return BVHTree.FromPolygons([tuple(v) for v in P], F.tolist(), all_triangles=True)


def taubin(P, F, it, fixed=None, lam=0.5, mu=-0.53):
    """smoothed without shrinking (Taubin's two steps); `fixed` points stay"""
    from scipy.sparse import coo_matrix as _coo
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
    A = _coo((np.ones(len(E)), (E[:, 0], E[:, 1])), shape=(len(P), len(P))).tocsr(); A.data[:] = 1
    deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); Q = P.copy()
    for _ in range(it):
        for k in (lam, mu):
            d = A @ Q / deg[:, None] - Q
            if fixed is not None: d[fixed] = 0
            Q = Q + k * d
    return Q
def boundary_points(F):
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); e, n = np.unique(E, axis=0, return_counts=True)
    return np.unique(e[n == 1].ravel())
def fit_body(Pm, Fm, Ph, Fh, C, mid):
    """the hidden body laid on his outline (`body_fit`; the owner: "the shoulders have a massive dip compared to the green
    line", the line right): the metaballs only start it. His torso's sections are the outline's (`sections`: half width,
    depth in front and behind) as rounded rectangles (`pow`); his shoulders' tops the straight slope from his neck to the
    point of his shoulder (`slope`), rounded front to back (`ridge`); his neck just inside the scan's own"""
    B = C['body_fit']; sec = np.array([r[:6] for r in C['sections']], float); ip = lambda y, k: np.interp(y, sec[:, 0], sec[:, k])
    fixed = boundary_points(Fm); fixed = fixed[Pm[fixed, 1] < B['shoulder_y']]      # (its cut edges stay, but not round its neck)
    Q = taubin(Pm, Fm, B['smooth'], fixed)      # (the metaballs' lumps)
    N = vnormals(Q, Fm); p = B['pow']; y0, y1 = B['torso_y']; n_t = n_s = n_n = 0
    # his torso
    for i, q in enumerate(Q):
        wy = np.clip((q[1] - y0) / 0.04, 0, 1) * np.clip((y1 - q[1]) / 0.05, 0, 1)
        if wy <= 0 or i in fixed: continue
        cx, cz, a, bf, bb = (ip(q[1], k) for k in range(1, 6)); dx, dz = q[0] - cx, q[2] - cz; b = (bf if dz > 0 else bb) - B.get('inset_depth', 0)
        w = wy * (np.clip((a + 0.045 - abs(dx)) / 0.03, 0, 1) if q[1] > 1.18 else 1.0)      # (not his arms, at the armpits)
        if w <= 0: continue
        sc = (abs(dx / a) ** p + abs(dz / b) ** p) ** (-1 / p); k = 1 + w * (sc - 1)
        Q[i, 0] = cx + dx * k; Q[i, 2] = cz + dz * k; n_t += 1
    # the tops of his shoulders, and his neck coming out of the scan's own at its edge (its lip), at the lip's size: both
    # worked out point by point and the moves then smoothed over the surface (no spikes where they meet)
    (sx0, sy0), (sx1, sy1) = B['slope']; R = B['ridge']; Q1 = Q.copy()
    for i, q in enumerate(Q1):
        ax = abs(q[0] - mid)
        if q[1] < B['shoulder_y'] or N[i, 1] < 0.15 or ax < sx0 or ax > sx1 + 0.03 or i in fixed: continue
        yt = sy0 + (sy1 - sy0) * np.clip((ax - sx0) / (sx1 - sx0), 0, 1); dz = min(abs(q[2] - B['ridge_z']), R)
        yt -= R - math.sqrt(R * R - dz * dz)
        w = np.clip((N[i, 1] - 0.15) / 0.35, 0, 1) * np.clip((ax - sx0) / 0.015, 0, 1) * np.clip((sx1 + 0.03 - ax) / 0.03, 0, 1)
        Q[i, 1] += w * (yt - q[1]); n_s += 1
    key = np.round(Ph / 1e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    Pw = np.zeros((inv.max() + 1, 3)); Pw[inv] = Ph; lip = Pw[boundary_points(inv[Fh])]
    lip = lip[(lip[:, 1] < B['neck_y']) & (np.hypot(lip[:, 0] - mid, lip[:, 2]) < 0.08)]
    neck = np.zeros(len(Q), bool)
    if len(lip) > 8:
        ncz = (lip[:, 2].min() + lip[:, 2].max()) / 2; th = np.arctan2(lip[:, 2] - ncz, lip[:, 0] - mid); rl = np.hypot(lip[:, 0] - mid, lip[:, 2] - ncz); NBk = 24
        bi = np.floor((th + np.pi) / (2 * np.pi) * NBk).astype(int) % NBk; cen = (np.arange(NBk) + 0.5) / NBk * 2 * np.pi - np.pi
        LR, LY = np.full(NBk, np.nan), np.full(NBk, np.nan)
        for k in range(NBk):
            m = bi == k
            if m.any(): j = np.where(m)[0][np.argmax(rl[m])]; LR[k], LY[k] = rl[j], lip[j, 1]
        ok = ~np.isnan(LR)
        for i, q in enumerate(Q):
            t = math.atan2(q[2] - ncz, q[0] - mid); r = math.hypot(q[0] - mid, q[2] - ncz)
            lr = np.interp(t, cen[ok], LR[ok], period=2 * np.pi) - B['neck_in']; ly = np.interp(t, cen[ok], LY[ok], period=2 * np.pi)
            if r > lr * 1.9 or i in fixed or q[1] < ly - 0.035: continue
            w = np.clip((q[1] - (ly - 0.035)) / 0.025, 0, 1) * np.clip((lr * 1.9 - r) / (lr * 0.5), 0, 1)
            # (just below its lip a hair outside it, so the lip's edge is never seen; above it well inside his neck)
            top = ly + B['neck_cover']; out = lr + 0.25 * B['neck_in']
            tgt = out if q[1] < top else min(r, out * (1 - np.clip((q[1] - top) / 0.008, 0, 1) * 0.2))
            neck[i] = True; k = 1 + w * (tgt / max(r, 1e-6) - 1); Q[i, 0] = mid + (q[0] - mid) * k; Q[i, 2] = ncz + (q[2] - ncz) * k; n_n += 1
    Q = smooth_move(Q1, Q, Fm, B['blend'], freeze=fixed)
    Q = taubin(Q, Fm, 2, fixed)
    print('hidden body fitted to his outline: %d torso, %d shoulder-top, %d neck points' % (n_t, n_s, n_n))
    return Q, neck
def hang(Q, Fq, C, ref_extra=None):
    """the hem hangs straight down (the owner: "it curls up at the bottom, but this shouldn't happen"): below `hang` y no
    point stands further out from his middle than the cloth over his chest (`ref_y`) at that angle (`slack`), as a shirt
    hangs from his chest, or further in than `in`; `ref_extra` (an angle's floor: the shorts' waistband it hangs over)"""
    H = C.get('hang')
    if not H: return Q
    sec = np.array([r[:6] for r in C['sections']], float); cx, cz = np.interp(H['y'], sec[:, 0], sec[:, 1]), np.interp(H['y'], sec[:, 0], sec[:, 2])
    th = np.arctan2(Q[:, 2] - cz, Q[:, 0] - cx); r = np.hypot(Q[:, 0] - cx, Q[:, 2] - cz); NB = 48
    band = (Q[:, 1] >= H['ref_y'][0]) & (Q[:, 1] < H['ref_y'][1]); bi = np.floor((th + np.pi) / (2 * np.pi) * NB).astype(int) % NB
    ref = np.full(NB, np.nan)
    for k in range(NB):
        m = band & (bi == k)
        if m.sum() >= 2: ref[k] = np.percentile(r[m], 75)
    ok = ~np.isnan(ref)
    if ok.sum() < 3: return Q
    cen = (np.arange(NB) + 0.5) / NB * 2 * np.pi - np.pi; ref = np.interp(cen, cen[ok], ref[ok], period=2 * np.pi)
    ref = (np.roll(ref, 1) + 2 * ref + np.roll(ref, -1)) / 4
    rr = np.interp(th, cen, ref, period=2 * np.pi)
    if ref_extra is not None: rr = np.maximum(rr, ref_extra(th))
    f = np.clip((H['y'] - Q[:, 1]) / 0.025, 0, 1)
    nr = np.where(r > rr + H['slack'], r + f * (rr + H['slack'] - r), r); nr = np.where(nr < rr - H['in'], nr + f * (rr - H['in'] - nr), nr)
    out = Q.copy(); out[:, 0] = cx + np.cos(th) * nr; out[:, 2] = cz + np.sin(th) * nr
    print('hem hung straight: %d points moved' % int((np.abs(nr - r) > 1e-3).sum())); return out


# ---------------------------------------------------------------- weights
class Weights:
    """skin weights as a sparse (points x bones) matrix"""
    def __init__(s, J, Wt, nb): n = len(J); s.M = csr_matrix((Wt.reshape(-1), (np.repeat(np.arange(n), 4), J.reshape(-1))), shape=(n, nb))
    @staticmethod
    def of(M): w = Weights.__new__(Weights); w.M = csr_matrix(M); return w
    def at(s, F, fi, bary):
        """each point's weights from a triangle of these (fi: triangle, bary: its barycentric weights)"""
        rows = np.repeat(np.arange(len(fi)), 3); cols = F[fi].reshape(-1); vals = bary.reshape(-1)
        S = csr_matrix((vals, (rows, cols)), shape=(len(fi), s.M.shape[0])); return Weights.of(S @ s.M)
    def top4(s):
        M = s.M.tocsr(); n = M.shape[0]; J = np.zeros((n, 4), np.uint16); W = np.zeros((n, 4))
        for i in range(n):
            a, b = M.indptr[i], M.indptr[i + 1]; c, v = M.indices[a:b], M.data[a:b]
            o = np.argsort(-v)[:4]; J[i, :len(o)] = c[o]; W[i, :len(o)] = v[o]
        W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); return J, W


def bary(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a; d00 = (v0 * v0).sum(-1); d01 = (v0 * v1).sum(-1); d11 = (v1 * v1).sum(-1); d20 = (v2 * v0).sum(-1); d21 = (v2 * v1).sum(-1)
    den = np.where(np.abs(d00 * d11 - d01 * d01) < 1e-18, 1e-18, d00 * d11 - d01 * d01); v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den
    B = np.stack([1 - v - w, v, w], -1); B = np.clip(B, 0, 1); return B / B.sum(-1, keepdims=True)


def project_weights(Q, NQ, P, F, W, tree, far=0.35):
    """weights for points Q from the surface (P, F, W): straight out along each point's normal, else the nearest point"""
    fi = np.zeros(len(Q), int); hit = np.zeros_like(Q)
    for i, (q, n) in enumerate(zip(Q, NQ)):
        h = tree.ray_cast(Vector(q), Vector(n), far)
        if h[0] is None: h = tree.find_nearest(Vector(q))
        hit[i] = h[0][:]; fi[i] = h[2]
    return W.at(F, fi, bary(hit, P[F[fi, 0]], P[F[fi, 1]], P[F[fi, 2]]))


def smooth_weights(W, F, n, it=3, k=0.5):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    A.data[:] = 1; deg = np.asarray(A.sum(1)).ravel(); Dinv = csr_matrix((1 / np.maximum(deg, 1), (np.arange(n), np.arange(n))), shape=(n, n)); L = Dinv @ A
    M = W.M
    for _ in range(it): M = (1 - k) * M + k * (L @ M)
    return Weights.of(M)


# ---------------------------------------------------------------- the skeleton's lines (for which way is out)
def axis_segments(J, mid):
    mirror = lambda p: [2 * mid - p[0], p[1], p[2]]
    sp = [[mid, 0.75, J['pelvis'][2]], [mid, J['neck'][1] + 0.08, J['neck'][2]]]
    arms = []
    for s in (lambda p: p, mirror):
        arms.append([s(J['shoulder']), s(J['elbow'])]); arms.append([s(J['elbow']), s(J['wrist'])]); arms.append([s([J['sternoclavicular'][0], J['shoulder'][1], J['shoulder'][2]]), s(J['shoulder'])])
    return [sp] + arms


def seg_closest(p, segs):
    best = None; bd = 1e9
    for a, b in segs:
        a = np.asarray(a, float); b = np.asarray(b, float); d = b - a; t = np.clip(np.dot(p - a, d) / np.dot(d, d), 0, 1); c = a + t * d; dd = np.linalg.norm(p - c)
        if dd < bd: bd = dd; best = c
    return best


def signed_to(tree, p, segs):
    """how far p is outside a surface (its nearest point; out = away from the skeleton's nearest line)"""
    loc, n, fi, d = tree.find_nearest(Vector(p)); loc = np.array(loc[:]); n = np.array(n[:])
    c = seg_closest(loc, segs); o = loc - c
    if np.dot(n, o) < 0: n = -n
    return np.dot(p - loc, n), n, loc


# ---------------------------------------------------------------- writing the glb
def write(path, js0, view, meshes, skin_extra, rig, layers_info):
    js = {k: js0[k] for k in ('asset', 'materials', 'textures', 'samplers', 'images') if k in js0}
    js['images'] = [dict(i) for i in js0['images']]
    out = bytearray(); bviews = []; accs = []
    def add(data, target=None):
        while len(out) % 4: out.extend(b'\0')
        bv = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
        if target: bv['target'] = target
        out.extend(data); bviews.append(bv); return len(bviews) - 1
    for im in js['images']: im['bufferView'] = add(view(im['bufferView']))
    def acc(arr, ctype, typ, target=None, norm=False, mm=False):
        arr = np.ascontiguousarray(arr.astype(CT[ctype])); a = {'bufferView': add(arr.tobytes(), target), 'componentType': ctype, 'count': len(arr), 'type': typ}
        if norm: a['normalized'] = True
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    jmeshes = []
    for m in meshes:
        Wq = np.round(m['W'] * 255).astype(np.int32)
        for i in range(len(Wq)): Wq[i, np.argmax(Wq[i])] += 255 - Wq[i].sum()      # (sums to exactly 255)
        prim = {'attributes': {'POSITION': acc(m['P'], 5126, 'VEC3', 34962, mm=True), 'NORMAL': acc(m['N'], 5126, 'VEC3', 34962), 'TEXCOORD_0': acc(m['UV'], 5126, 'VEC2', 34962),
                               'JOINTS_0': acc(m['J'], 5123, 'VEC4', 34962), 'WEIGHTS_0': acc(Wq, 5121, 'VEC4', 34962, norm=True)},
                'indices': acc(m['F'].reshape(-1), 5123 if m['F'].max() < 65535 else 5125, 'SCALAR', 34963), 'material': 0}
        jmeshes.append({'name': m['name'], 'primitives': [prim]})
    js['meshes'] = jmeshes
    nodes = [dict(n) for n in js0['nodes']]
    nodes[0] = {k: v for k, v in nodes[0].items() if k != 'extras'}; nodes[0]['extras'] = {'rig': rig}
    skin = {k: v for k, v in js0['skins'][0].items() if k not in ('inverseBindMatrices',)}; skin['joints'] = list(skin['joints'])
    ibm = list(read_ibm(js0, view))
    for b in skin_extra:      # the cloth springs: new bone nodes under their driver, bind = a move to their head
        nodes.append({'name': b['name'], 'translation': b['local']}); nodes[b['pnode']].setdefault('children', []).append(len(nodes) - 1)
        skin['joints'].append(len(nodes) - 1); M = np.eye(4); M[:3, 3] = -np.asarray(b['head']); ibm.append(M.T.reshape(-1))
    skin['inverseBindMatrices'] = acc(np.array(ibm), 5126, 'MAT4'); js['skins'] = [skin]
    scene_nodes = list(js0['scenes'][0]['nodes'])
    for i, m in enumerate(meshes[1:], 1):
        nodes.append({'name': m['name'], 'mesh': i, 'skin': 0, 'extras': {'layer': m['layer']}}); scene_nodes.append(len(nodes) - 1)
    js['nodes'] = nodes; js['scenes'] = [{'name': 'Scene', 'nodes': scene_nodes}]; js['scene'] = 0
    js['accessors'] = accs; js['bufferViews'] = bviews
    while len(out) % 4: out.extend(b'\0')
    js['buffers'] = [{'byteLength': len(out)}]
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(out))); f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)


def read_ibm(js, view):
    a = js['accessors'][js['skins'][0]['inverseBindMatrices']]; v = js['bufferViews'][a['bufferView']]
    raw = view(a['bufferView'])[a.get('byteOffset', 0):]
    return np.frombuffer(raw, np.float32, count=a['count'] * 16).reshape(-1, 16)


def node_world(js):
    """each node's place (the rig's nodes are only moved, never turned)"""
    W = {}; par = {}
    for i, n in enumerate(js['nodes']):
        for c in n.get('children', []): par[c] = i
    def w(i):
        if i in W: return W[i]
        t = np.array(js['nodes'][i].get('translation', [0, 0, 0]), float); W[i] = t + (w(par[i]) if i in par else 0); return W[i]
    for i in range(len(js['nodes'])): w(i)
    return W


# ---------------------------------------------------------------- smoothing a move over a surface
def smooth_move(P0, P1, F, it, freeze=None):
    """the move P1 - P0 averaged over each point's neighbours `it` times (the points of a seam welded together first, so
    the two sides move as one): no spikes or ragged hems from moves worked out point by point"""
    key = np.round(P0 / 1e-5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel(); nw = wid.max() + 1
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = wid[e]; e = np.concatenate([e, e[:, ::-1]])
    A = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)); A.data[:] = 1; deg = np.asarray(A.sum(1)).ravel()
    cnt = np.bincount(wid, minlength=nw).astype(float)
    D = np.zeros((nw, 3)); np.add.at(D, wid, P1 - P0); D /= np.maximum(cnt, 1)[:, None]
    hold = None
    if freeze is not None: hold = np.zeros(nw, bool); hold[wid[freeze]] = True; D0 = D.copy()
    for _ in range(it):
        D = 0.5 * D + 0.5 * (A @ D) / np.maximum(deg, 1)[:, None]
        if hold is not None: D[hold] = D0[hold]
    return P0 + D[wid]

# ---------------------------------------------------------------- the build
def main(who='tommy'):
    chars = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json'))); CH = chars[who]; C = CH['layers']
    src = os.path.join(ROOT, CH['out']); dst = os.path.join(ROOT, C['out'])
    js, acc, view = read_glb(src); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = acc(A['POSITION']).astype(float); N = acc(A['NORMAL']).astype(float); UV = acc(A['TEXCOORD_0']).astype(float)
    Jt = acc(A['JOINTS_0']).astype(int); Wt = acc(A['WEIGHTS_0']).astype(float); F = acc(pr['indices']).reshape(-1, 3).astype(int)
    rig = json.loads(json.dumps(js['nodes'][0]['extras']['rig'])); B = rig['bones']; ND = rig['drivers']; NB = len(B); names = [b['name'] for b in B]
    J = rig['joints']; mid = C['mid_x']; segs = axis_segments(J, mid)
    tex = tex_of(js, view, 'base')
    lab, isl = classify(F, P, UV, tex, C)
    cenF = P[F].mean(1)
    for i in np.unique(isl[np.isin(lab, ['tee', 'over'])]):      # (cloth pieces left inside the new head: the old one's collar)
        m = isl == i
        if cenF[m, 1].mean() > C['inside_head_y']: lab[m] = 'gone'
    # (and small bits of skin left floating on his torso, under where the T-shirt was: they stood out of the body below)
    SS = C.get('stray_skin')
    if SS:
        for i in np.unique(isl[lab == 'skin']):
            m = (isl == i) & (lab == 'skin'); c = cenF[m]
            if m.sum() <= SS['max'] and SS['y'][0] < np.median(c[:, 1]) < SS['y'][1] and np.median(np.abs(c[:, 0] - mid)) < SS['x']:
                lab[m] = 'gone'; print('a %d-triangle bit of skin floating on his torso dropped' % m.sum())
    # (and the shorts' waistband straight up from the shorts below it: its corners stood out at his hips)
    SWB = C.get('shorts_top')
    if SWB:
        vs = np.unique(F[lab == 'shorts']); q = P[vs]; th = np.arctan2(q[:, 2], q[:, 0] - mid); r = np.hypot(q[:, 0] - mid, q[:, 2]); NBn = 36
        bi = np.floor((th + np.pi) / (2 * np.pi) * NBn).astype(int) % NBn; band = (q[:, 1] > SWB['y'] - SWB['band']) & (q[:, 1] < SWB['y'])
        ref = np.array([np.percentile(r[band & (bi == k)], 90) if (band & (bi == k)).sum() > 2 else np.nan for k in range(NBn)]); ok = ~np.isnan(ref)
        cen = (np.arange(NBn) + 0.5) / NBn * 2 * np.pi - np.pi; rr = np.interp(th, cen[ok], ref[ok], period=2 * np.pi) + SWB['slack']
        top = (q[:, 1] >= SWB['y']) & (r > rr); f = np.clip((q[:, 1] - SWB['y']) / 0.01, 0, 1)
        nr = np.where(top, r + f * (rr - r), r); P[vs, 0] = mid + np.cos(th) * nr; P[vs, 2] = np.sin(th) * nr
        print('shorts waistband: %d points brought in over the shorts below' % int(top.sum()))
        shorts_r = lambda t, c0=cen[ok], r0=ref[ok]: np.interp(t, c0, r0, period=2 * np.pi)
    # (and the back of his neck as it goes down into the collar: the scan's flared out like a brim. In to his neck's size
    # just above it, smoothed over the head; the front, his throat and chin, as scanned)
    NF = C.get('neck_flare')
    if NF:
        vh = np.unique(F[lab == 'head']); q = P[vh]; r0 = np.hypot(q[:, 0] - mid, q[:, 2])
        band = (q[:, 1] >= NF['y']) & (q[:, 1] < NF['y'] + NF['band']) & (r0 < 0.085); ncz = (q[band, 2].min() + q[band, 2].max()) / 2
        th = np.arctan2(q[:, 2] - ncz, q[:, 0] - mid); r = np.hypot(q[:, 0] - mid, q[:, 2] - ncz); NBn = 24
        bi = np.floor((th + np.pi) / (2 * np.pi) * NBn).astype(int) % NBn; cen = (np.arange(NBn) + 0.5) / NBn * 2 * np.pi - np.pi
        ref = np.array([np.median(r[band & (bi == k)]) if (band & (bi == k)).sum() > 2 else np.nan for k in range(NBn)]); okk = ~np.isnan(ref)
        rr = np.interp(th, cen[okk], ref[okk], period=2 * np.pi)
        front = np.sin(th) > 0.5      # (his throat and chin: only below `front_y`)
        ytop = np.where(front, NF['front_y'], NF['y'])
        sel = (q[:, 1] < ytop) & (r < np.where(front, 0.085, 0.12)) & (r > rr + 0.002)
        f = np.clip((ytop - q[:, 1]) / 0.01, 0, 1)
        nr = np.where(sel, r + f * (rr + 0.002 - r), r); Q1 = P.copy(); Q1[vh, 0] = mid + np.cos(th) * nr; Q1[vh, 2] = ncz + np.sin(th) * nr
        P[:] = smooth_move(P, Q1, F[lab == 'head'], 1, freeze=np.setdiff1d(vh, vh[q[:, 1] < ytop + 0.01]))
        print('the back of his neck: %d points of the scan\'s brim brought in' % int(sel.sum()))
        # (and the shelf it turned in on at the bottom, flat across inside the collar: seen edge-on as a brim. A neck's
        # skin stands upright; flat triangles down there go, not his chin's)
        hf = np.where(lab == 'head')[0]; fn = np.cross(P[F[hf, 1]] - P[F[hf, 0]], P[F[hf, 2]] - P[F[hf, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
        c = P[F[hf]].mean(1); tf = np.arctan2(c[:, 2] - ncz, c[:, 0] - mid); rf = np.hypot(c[:, 0] - mid, c[:, 2] - ncz)
        shelf = (np.abs(fn[:, 1]) > 0.6) & (c[:, 1] < np.where(np.sin(tf) > 0.5, NF['front_y'], NF['y'] - 0.02)) & (rf < 0.1)
        lab[hf[shelf]] = 'gone'; print('the bottom of his neck: %d flat triangles of its shelf gone' % int(shelf.sum()))
    # (and the scan's neck's bottom edge, painted with the collar's shadow: a thin ring round his neck. Each point within
    # `neck_paint` of the edge takes the picture of the nearest point of his neck just above that)
    if C.get('neck_paint'):
        NP = C['neck_paint']; Fh0 = F[lab == 'head']; key = np.round(P / 1e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
        Pw = np.zeros((inv.max() + 1, 3)); Pw[inv] = P; bw = boundary_points(inv[Fh0])
        bw = bw[(Pw[bw, 1] < C['body_fit']['neck_y']) & (np.hypot(Pw[bw, 0] - mid, Pw[bw, 2]) < 0.08)]
        kd = KDTree(len(bw))
        for k, i in enumerate(bw): kd.insert(Vector(Pw[i]), k)
        kd.balance(); vh = np.unique(Fh0); d = np.array([kd.find(Vector(P[i]))[2] for i in vh])
        nsrc = vh[(d > NP) & (d < NP + 0.012)]; ndst = vh[d <= NP]
        visl = np.full(len(P), -1); visl[F.reshape(-1)] = np.repeat(isl, 3); moved_ = 0      # (from the same piece of the picture)
        for il in np.unique(visl[ndst]):
            sr = nsrc[visl[nsrc] == il]; ds = ndst[visl[ndst] == il]
            if not len(sr): continue
            kd2 = KDTree(len(sr))
            for k, i in enumerate(sr): kd2.insert(Vector(P[i]), k)
            kd2.balance()
            for i in ds: UV[i] = UV[sr[kd2.find(Vector(P[i]))[1]]]; moved_ += 1
        ndst = ndst[:moved_]
        print('the bottom of his neck: %d points painted as his neck just above (the collar\'s shadow)' % len(ndst))
    counts = {k: int((lab == k).sum()) for k in ('head', 'skin', 'shorts', 'feet', 'tee', 'over', 'gone')}
    print('surfaces (triangles):', counts)
    W0 = Weights(Jt, Wt, NB)
    # each skin bone's driver (its strongest), and the cloth's own springs (the body never takes those)
    drv = np.array([i if i < ND else max(B[i]['c'], key=lambda c: c[1])[0] for i in range(NB)])
    cloth_soft = np.array([B[i].get('kind') == 'soft' and B[i].get('p', {}).get('tag') in C['cloth_tags'] for i in range(NB)])
    parent_of = np.array([i if i < ND else names.index(B[i]['parent']) for i in range(NB)])
    tree_all = bvh(P, F)

    # ---- BODY: the scan's body surfaces as they are + the metaball body under the clothes
    keepB = np.isin(lab, ['head', 'skin', 'shorts', 'feet'])
    Pm, Fm = metaball_body(C)
    cen = Pm[Fm].mean(1); cut = C['cut']
    drop = (cen[:, 1] < cut['y_min']) | (cen[:, 1] > cut['y_max']) | (np.abs(cen[:, 0] - mid) > cut['arm_x'])
    Fm = Fm[~drop]; used = np.unique(Fm); remap = -np.ones(len(Pm), int); remap[used] = np.arange(len(used)); Pm = Pm[used]; Fm = remap[Fm]
    neckm = np.zeros(len(Pm), bool)
    if C.get('body_fit'): Pm, neckm = fit_body(Pm, Fm, P, F[lab == 'head'], C, mid)
    Nm = vnormals(Pm, Fm)
    # where it meets his own neck, arms and shorts: kept just inside them (never showing through his own skin)
    bodyF = F[keepB]; tree_b0 = bvh(P, bodyF); moved = 0
    for i in range(len(Pm)):
        if neckm[i]: continue      # (his neck: placed against the scan's by fit_body)
        h = tree_b0.ray_cast(Vector(Pm[i] + Nm[i] * 0.03), Vector(-Nm[i]), 0.03 + C['tuck'])
        if h[0] is not None:
            d = 0.03 - h[3]      # (how far outside his skin this point is)
            if d > -C['tuck']: Pm[i] = np.array(h[0][:]) - Nm[i] * C['tuck']; moved += 1
    Nm = vnormals(Pm, Fm)
    print('hidden body: %d points, %d triangles (%d tucked inside his own skin)' % (len(Pm), len(Fm), moved))

    def radial(q):
        c = seg_closest(q, segs); o = q - c; return o / max(np.linalg.norm(o), 1e-9)
    # ---- the clothes: their points (each surface's own: the glb never shares a point between two pieces)
    def sub(mask):
        f = F[mask]; u = np.unique(f); r = -np.ones(len(P), int); r[u] = np.arange(len(u)); return u, r[f]
    vO, FO = sub(lab == 'over'); vT, FT = sub(lab == 'tee')
    PO, PT = P[vO].copy(), P[vT].copy()
    # how much of each cloth point hangs on his torso (not his arms): only that much is brought in
    torso_drv = np.array([names[d] in C['torso_bones'] for d in range(ND)] + [False] * (NB - ND))
    def torso_share(v):
        M = W0.M[v]; return np.asarray((M.multiply(torso_drv[drv][None, :].astype(float))).sum(1)).ravel()
    # [y, cx, cz, half width, half depth front, half depth back, how loose (of what's outside the outline, the share kept)]
    sec = np.array([r if len(r) > 6 else list(r) + [C['loose']] for r in C['sections']], float)
    def ell(y):
        return [np.interp(y, sec[:, 0], sec[:, k]) for k in range(1, 7)]
    def loosen(Q, share):
        out = Q.copy()
        for i, q in enumerate(Q):
            if share[i] <= 0 or q[1] < sec[0, 0] or q[1] > sec[-1, 0]: continue
            cx, cz, a, bf, bb, lo = ell(q[1]); dx, dz = q[0] - cx, q[2] - cz; b = bf if dz > 0 else bb
            rho = math.hypot(dx / a, dz / b)
            if rho <= 1: continue
            fade = min(1.0, (sec[-1, 0] - q[1]) / 0.08, (q[1] - sec[0, 0]) / 0.04)      # (eased out at the shoulders and the shorts)
            k = 1 - (1 - lo) * share[i] * fade * (1 - 1 / rho)      # (towards the body's own outline, not into it)
            out[i, 0] = cx + dx * k; out[i, 2] = cz + dz * k
        return out
    # (and the sleeves in round his arms (the owner: "stocky and wide, particularly at the top"): what's more than `sleeve`
    # r out from the arm's line keeps `keep` of it, from the real shoulder (`from_x`, eased in to `to_x`) on out)
    def sleeves(Q, share):
        S = C.get('sleeve')
        if not S: return Q
        out = Q.copy()
        for i, q in enumerate(Q):
            ax = abs(q[0] - mid); w = (1 - share[i]) * np.clip((ax - S['from_x']) / (S['to_x'] - S['from_x']), 0, 1)
            if w <= 0 or q[1] < 1.1: continue
            c = seg_closest(q, segs); o = q - c; d = np.linalg.norm(o)
            if d <= S['r'] or abs(c[0] - mid) < S['from_x'] - 0.02: continue
            out[i] = c + o / d * (d - w * (1 - S['keep']) * (d - S['r']))
        return out
    # (and down onto his shoulders: the scan's shirts stood flat across at the height of his collar, 3-4cm clear of the
    # tops of his shoulders, a coat hanger's square shoulders. Each point on top (facing up) from `drape` x0 to x1 out
    # from his middle comes down to the body under it plus `gap`, keeping `keep` of the space)
    tree_hb = bvh(Pm, Fm)
    def drape(Q, Fq, gap):
        D = C.get('drape')
        if not D: return Q
        Nq = vnormals(Q, Fq); out = Q.copy()
        for i, q in enumerate(Q):
            ax = abs(q[0] - mid)
            if q[1] < D['y0'] or ax < D['x0'] or ax > D['x1']: continue
            if q[1] > C['collar_y'] and ax < C['collar_x'] + 0.03: continue      # (not the collar standing round his neck)
            c = seg_closest(q, segs); n = Nq[i] if np.dot(Nq[i], q - c) >= 0 else -Nq[i]
            if n[1] < 0.4: continue
            h = tree_hb.ray_cast(Vector(q), Vector((0, -1, 0)), D['reach'])
            if h[0] is None: continue
            ex = q[1] - (h[0][1] + gap)
            if ex <= 0: continue
            w = min(1.0, (n[1] - 0.4) / 0.3) * np.clip((ax - D['x0']) / 0.03, 0, 1) * np.clip((D['x1'] - ax) / 0.04, 0, 1)
            out[i, 1] -= w * (1 - D['keep']) * ex
        return out
    gT = C['gap_body'] + 0.004; gO = gT + C['gap_over'] + 0.004
    shO = torso_share(vO); shT = torso_share(vT)
    PO = smooth_move(PO, drape(sleeves(loosen(PO, shO), shO), FO, gO), FO, C.get('smooth_cloth', 0)); PT = smooth_move(PT, drape(sleeves(loosen(PT, shT), shT), FT, gT), FT, C.get('smooth_cloth', 0))
    if C.get('hang'):      # (over the shorts' waistband, if they're wider than the cloth above it)
        floor = (lambda g: (lambda t: shorts_r(t) + g)) if SWB else (lambda g: None)
        PT = hang(PT, FT, C, floor(C['gap_body'])); PO = hang(PO, FO, C, floor(C['gap_body'] + C['gap_over']))
    print('overshirt from y %.3f, the scan T-shirt from y %.3f' % (PO[:, 1].min(), PT[:, 1].min()))
    NO = vnormals(PO, FO); NT = vnormals(PT, FT)
    # ---- the T-shirt under the overshirt, where the scan saw nothing: the overshirt brought in under itself
    tree_T = bvh(PT, FT)
    for i in range(len(NO)):      # (the overshirt's normals out, away from his skeleton)
        c = seg_closest(PO[i], segs)
        if np.dot(NO[i], PO[i] - c) < 0: NO[i] = -NO[i]
    cenO = PO[FO].mean(1); fnO = NO[FO].mean(1); keepC = np.ones(len(FO), bool)
    for f in range(len(FO)):
        h = tree_T.ray_cast(Vector(cenO[f]), Vector(-fnO[f]), C['tee_seen'])
        if h[0] is not None: keepC[f] = False      # (the scan's own T-shirt is under it here)
        y = cenO[f, 1]; collar = y > C['collar_y'] and abs(cenO[f, 0] - mid) < C['collar_x']
        if collar: keepC[f] = False
        if y < C.get('tee_cut_y', -1): keepC[f] = False      # (stops short of the overshirt's hem: it never shows under a swinging hem)
    FC0 = FO[keepC]; uC = np.unique(FC0); rC = -np.ones(len(PO), int); rC[uC] = np.arange(len(uC)); FC = rC[FC0]
    PC = np.array([q - radial(q) * C['gap_over'] for q in PO[uC]]); JC = vO[uC]      # (straight in towards his skeleton: no spikes from the scan's rough normals)
    tee_uv = np.array(C['tee_uv'], float); UVC = np.repeat(tee_uv[None], len(PC), 0)
    print('T-shirt: %d triangles seen by the scan + %d under the overshirt' % (len(FT), len(FC)))
    # the whole T-shirt: one surface
    PS = np.concatenate([PT, PC]); FS = np.concatenate([FT, FC + len(PT)]); UVS = np.concatenate([UV[vT], UVC]); srcS = np.concatenate([vT, JC])
    # the hidden body tucked in under the clothes where they hug it (the collar round his neck, the shoulders): it's
    # the body that was never scanned that gives way (up to `tuck_max`), not the clothes as he was scanned in them
    tree_cl = bvh(np.concatenate([PS, PO]), np.concatenate([FS, FO + len(PS)])); tucked = 0
    for it in range(2):
        for i in range(len(Pm)):
            p, n = Pm[i], Nm[i]; tgt = None
            h = tree_cl.ray_cast(Vector(p + n * 1e-4), Vector(n), C['gap_body'] + 0.002)      # (cloth just outside: too close)
            if h[0] is not None: tgt = np.array(h[0][:]) - n * C['gap_body']
            h = tree_cl.ray_cast(Vector(p - n * 1e-4), Vector(-n), C['tuck_max'])      # (cloth inside the body: tuck under it)
            if h[0] is not None: tgt = np.array(h[0][:]) - n * C['gap_body']
            if tgt is not None and np.linalg.norm(tgt - Pm[i]) <= C['tuck_max']: Pm[i] = tgt; tucked += 1
        Nm = vnormals(Pm, Fm)
    print('hidden body: %d points tucked in under the clothes' % tucked)
    # and only what the clothes or his own skin cover: a piece of it that nothing covers (the collar's open neck) goes
    tree_cov = bvh(np.concatenate([PS, PO, P]), np.concatenate([FS, FO + len(PS), bodyF + len(PS) + len(PO)]))
    cF = Pm[Fm].mean(1); nF = vnormals(Pm, Fm)[Fm].mean(1); nF /= np.linalg.norm(nF, axis=1, keepdims=True)
    cov = np.array([tree_cov.ray_cast(Vector(c + n * 1e-4), Vector(n), 0.25)[0] is not None for c, n in zip(cF, nF)])
    Fm = Fm[cov]; used = np.unique(Fm); remap = -np.ones(len(Pm), int); remap[used] = np.arange(len(used)); Pm = Pm[used]; Fm = remap[Fm]; Nm = vnormals(Pm, Fm)
    print('hidden body: %d triangles nothing covers dropped, %d left' % (int((~cov).sum()), len(Fm)))
    Wm = project_weights(Pm, Nm, P, F, W0, tree_all)
    # (the clothes' springs go to the bone they hang from: a body doesn't swing like cloth)
    corr = np.array([B[i].get('kind') == 'corr' for i in range(NB)])      # (and the joints' correctives: made to push the scan's own skin out along its normal, they threw the hidden shoulders into spikes)
    M = Wm.M.tocoo(); cols = np.where(cloth_soft[M.col] | corr[M.col], parent_of[M.col], M.col); Wm = Weights.of(coo_matrix((M.data, (M.row, cols)), shape=M.shape))
    Wm = smooth_weights(Wm, Fm, len(Pm), it=C['smooth'])
    # (and no upper arm near his neck: the scan's skin just outside the collar is weighted to the arm, so the hidden body
    # at the base of his neck took up to half its weight from the upper arm and stood up in spikes when his arms came down
    # from the bind pose's T. Fades in from `arm_w_x` [from, to] metres out from his middle; what goes is shared by the rest)
    if C.get('arm_w_x'):
        a0, a1 = C['arm_w_x']; M = Wm.M.tocoo(); arm = np.array([n.startswith(('upperarm_', 'deltoid_')) for n in names])
        f = np.clip((np.abs(Pm[M.row, 0] - mid) - a0) / (a1 - a0), 0, 1)
        if C.get('arm_w_y'):      # (and none below his armpits: the sides of his torso follow his torso, not an arm's swing out through the T-shirt)
            f = f * np.clip((Pm[M.row, 1] - C['arm_w_y'][0]) / (C['arm_w_y'][1] - C['arm_w_y'][0]), 0, 1)
        d = np.where(arm[M.col], M.data * f, M.data)
        Wn = coo_matrix((d, (M.row, M.col)), shape=M.shape).tocsr(); s = np.asarray(Wn.sum(1)).ravel()
        cl = np.where(Pm[:, 0] > mid, names.index('clavicle_l'), names.index('clavicle_r'))
        empty = s < 1e-6; Wn = Wn + csr_matrix((np.ones(int(empty.sum())), (np.where(empty)[0], cl[empty])), shape=M.shape); s[empty] = 1
        Wm = Weights.of(csr_matrix(Wn.multiply(1 / s[:, None])))
        print('hidden body: %d upper-arm weights near the neck faded' % int(((f < 1) & arm[M.col] & (M.data > 0.01)).sum()))
    # (and none from his neck or head on the tops of his shoulders, `neck_w_x` [from, to] out from his middle: a turn of
    # his head lifted them up through the overshirt's collar; what goes is the collarbone's)
    if C.get('neck_w_x'):
        a0, a1 = C['neck_w_x']; M = Wm.M.tocoo(); nk = np.array([n.startswith(('neck', 'head')) for n in names])
        f = 1 - np.clip((np.abs(Pm[M.row, 0] - mid) - a0) / (a1 - a0), 0, 1); d = np.where(nk[M.col], M.data * f, M.data)
        Wn = coo_matrix((d, (M.row, M.col)), shape=M.shape).tocsr(); s_ = np.asarray(Wn.sum(1)).ravel(); lost = 1 - s_
        cl = np.where(Pm[:, 0] > mid, names.index('clavicle_l'), names.index('clavicle_r'))
        Wn = Wn + csr_matrix((np.maximum(lost, 0), (np.arange(len(Pm)), cl)), shape=M.shape)
        Wm = Weights.of(csr_matrix(Wn.multiply(1 / np.asarray(Wn.sum(1)).ravel()[:, None])))
        print('hidden body: %d neck and head weights off the tops of his shoulders' % int(((f < 1) & nk[M.col] & (M.data > 0.01)).sum()))
    # (and low down, inside his shorts: exactly the shorts' own weights, their correctives and springs too, unsmoothed, so a stride
    # can't bring it out through their seat; blended back in from `low_w_y` [to, from])
    if C.get('low_w_y'):
        l0, l1 = C['low_w_y']; W2 = project_weights(Pm, Nm, P, bodyF, W0, tree_b0)      # (their springs too: the scan's shorts ride the T-shirt hem's)
        f = np.clip((Pm[:, 1] - l0) / (l1 - l0), 0, 1)
        Wm = Weights.of(csr_matrix(Wm.M.multiply(f[:, None])) + csr_matrix(W2.M.multiply((1 - f)[:, None])))
        print('hidden body: %d points low in his shorts on their own weights' % int((f < 1).sum()))
    Jm, Wmq = Wm.top4()
    # his skin's picture: a patch of his own skin (the largest skin piece's middle), laid flat across the hidden body
    skin_uv = np.array(C['skin_uv'], float); span = np.array(C['skin_uv_span'], float)
    tw = lambda t: 1 - np.abs(2 * np.mod(t, 1) - 1)      # (back and forth over the patch, never jumping across it: no seams)
    UVm = np.stack([skin_uv[0] + span[0] * tw((Pm[:, 0] - mid) * 3 + Pm[:, 2] * 2) - span[0] / 2, skin_uv[1] + span[1] * tw(Pm[:, 1] * 3) - span[1] / 2], 1)
    UVm = np.repeat(skin_uv[None], len(Pm), 0) if C.get('skin_flat') else UVm
    # (and below `tee_paint_y` it's the T-shirt's colour: his middle is always under the T-shirt, and where a running
    # stride opens a chink between the T-shirt and the overshirt's swinging hem, a glimpse of white reads as the T-shirt)
    if C.get('tee_paint_y'):
        low = Pm[:, 1] < C['tee_paint_y']; UVm[low] = np.array(C['tee_uv'], float)
        # (a triangle across the line gets corners of its own, all one or the other by its middle: else its picture ran
        # across the whole texture between the two, a grey band round him)
        mixed = np.where(low[Fm].any(1) & ~low[Fm].all(1))[0]; src_ = Fm[mixed].reshape(-1); n0 = len(Pm)
        paint = np.repeat(Pm[Fm[mixed]].mean(1)[:, 1] < C['tee_paint_y'], 3)
        Fm[mixed] = (n0 + np.arange(len(src_))).reshape(-1, 3)
        Pm = np.concatenate([Pm, Pm[src_]]); Nm = np.concatenate([Nm, Nm[src_]]); Jm = np.concatenate([Jm, Jm[src_]]); Wmq = np.concatenate([Wmq, Wmq[src_]])
        newUV = np.where(paint[:, None], np.array(C['tee_uv'], float)[None], UVm[src_])
        newUV[~paint] = np.stack([skin_uv[0] + span[0] * tw((Pm[n0:][~paint, 0] - mid) * 3 + Pm[n0:][~paint, 2] * 2) - span[0] / 2, skin_uv[1] + span[1] * tw(Pm[n0:][~paint, 1] * 3) - span[1] / 2], 1)
        UVm = np.concatenate([UVm, newUV])
        print('hidden body: the T-shirt\'s white below y %.2f (a gap under a swinging hem shows the T-shirt), %d triangles across the line split' % (C['tee_paint_y'], len(mixed)))
    # ---- the gaps: body < T-shirt < overshirt, the T-shirt pushed off the body and the overshirt off both
    # (not the shorts: the T-shirt's hem hangs over their waistband as scanned)
    tree_B = bvh(np.concatenate([P, Pm]), np.concatenate([F[np.isin(lab, ['head', 'skin', 'feet'])], Fm + len(P)]))
    def radial(q):
        c = seg_closest(q, segs); o = q - c; return o / max(np.linalg.norm(o), 1e-9)
    def push(Q, tree, gap, near=0.06, ymin=-1):
        """each point out to `gap` off the surface, straight out from his skeleton (the collar, as scanned, stays put)"""
        n = 0
        for i in range(len(Q)):
            fr = np.clip((C['freeze_y'] - Q[i, 1]) / 0.04, 0, 1) * np.clip((Q[i, 1] - ymin) / 0.03, 0, 1)
            if fr <= 0: continue
            d, nn, loc = signed_to(tree, Q[i], segs)
            if d < gap and d > -near:
                r = radial(Q[i]); k = float(np.dot(r, nn))
                if k < 0.3: continue      # (a surface met edge-on: the hem over the body's lower rim)
                mv = min((gap - d) / k, C['push_max']) * fr
                if mv > 1e-3: n += 1
                Q[i] = Q[i] + r * mv
        return n
    PS0, PO0 = PS.copy(), PO.copy()
    for it in range(C['gap_iters']):
        if it == C['gap_iters'] - 1 and C.get('smooth_cloth'):      # (the pushes so far smoothed out, then one last pass)
            PS[:] = smooth_move(PS0, PS, FS, C['smooth_cloth']); PO[:] = smooth_move(PO0, PO, FO, C['smooth_cloth'])
        nS = push(PS, tree_B, C['gap_body'], ymin=C.get('tee_push_min_y', -1))      # (the T-shirt's hem below the overshirt's, over the shorts, as scanned)
        tree_S = bvh(PS, FS)
        nO = push(PO, tree_S, C['gap_over']) + push(PO, tree_B, C['gap_body'] + C['gap_over'])
        print('gap pass %d: %d T-shirt points moved off the body (>1mm), %d overshirt points off the T-shirt/body' % (it, nS, nO))
    # the hidden body brought in again under the clothes as they are now (they came in to his real shape: it's the body
    # nobody sees that gives way, `gap_hidden` under the T-shirt, so the T-shirt never meets it as he moves)
    if C.get('gap_hidden'):
        tree_cl = bvh(np.concatenate([PS, PO]), np.concatenate([FS, FO + len(PS)])); n2 = 0
        for it in range(2):
            for i in range(len(Pm)):
                h = tree_cl.ray_cast(Vector(Pm[i] + Nm[i] * 1e-4), Vector(Nm[i]), C['gap_hidden'])
                if h[0] is not None:
                    tgt = np.array(h[0][:]) - Nm[i] * C['gap_hidden']
                    if np.linalg.norm(tgt - Pm[i]) <= C['tuck_max']: Pm[i] = tgt; n2 += 1
            Nm = vnormals(Pm, Fm)
        print('hidden body: %d points brought in %.1fcm under the clothes' % (n2, C['gap_hidden'] * 100))
    NS = vnormals(PS, FS); NO = vnormals(PO, FO)
    for Q, NQ in ((PS, NS), (PO, NO)):
        for i in range(len(Q)):
            c = seg_closest(Q[i], segs)
            if np.dot(NQ[i], Q[i] - c) < 0: NQ[i] = -NQ[i]

    # ---- springs on the overshirt (hem, sides, back): new skin bones at the end of the rig, each hung from the drivers
    # its patch of the overshirt hangs from
    WO = Weights.of(W0.M[vO]); WS = Weights.of(W0.M[srcS])
    # (the clothes on top of his shoulders stay on his shoulders: the scan's rig hung them from the upper arm as far in as
    # his collar (its deltoid skin bones 70% upper arm, its shoulder corrective pushing them out), so as his arms came down
    # from the T they rose and stood out in humps, square on top. Inside `cloth_arm_x` [from, to] from his middle that
    # share goes to his collarbone, eased back in out to the real shoulder)
    if C.get('cloth_arm_x'):
        a0, a1 = C['cloth_arm_x']; armb = np.array([n.startswith(('upperarm_', 'deltoid_', 'shoulder_corr_')) for n in names])
        def onshoulder(Wx, Q):
            M = Wx.M.tocoo(); f = np.clip((np.abs(Q[M.row, 0] - mid) - a0) / (a1 - a0), 0, 1); hit = armb[M.col] & (Q[M.row, 1] > 1.2)
            gone = np.where(hit, M.data * (1 - f), 0); d = M.data - gone
            cl = np.where(Q[:, 0] > mid, names.index('clavicle_l'), names.index('clavicle_r'))
            moved = np.bincount(M.row, gone, minlength=M.shape[0])
            Wn = coo_matrix((np.r_[d, moved], (np.r_[M.row, np.arange(M.shape[0])], np.r_[M.col, cl])), shape=M.shape).tocsr()
            return Weights.of(Wn)
        WO = onshoulder(WO, PO); WS = onshoulder(WS, PS)
    nodes_w = node_world(js); node_of = {n['name']: i for i, n in enumerate(js['nodes'])}
    new_bones = []; skin_extra = []
    tag = C['spring_tag']; rig['soft'][tag] = C['spring']
    treeO = bvh(PO, FO); share = np.zeros(len(PO)); SW = []
    for si, s in enumerate(C['springs']):
        loc = np.array(treeO.find_nearest(Vector(s['at']))[0][:])
        d = np.linalg.norm(PO - loc, axis=1); y = PO[:, 1]
        w = np.exp(-(d / s['r']) ** 2) * np.clip((s['top'] - y) / max(1e-3, s['top'] - loc[1]), 0, 1) ** 0.8 * s.get('w', 1)
        w[d > 2.5 * s['r']] = 0; SW.append(w)
        near = w > 0.2; Mn = W0.M[vO[near]].multiply(w[near][:, None]).tocoo()
        dsum = np.bincount(drv[Mn.col], Mn.data, minlength=ND)[:ND]; top = np.argsort(-dsum)[:4]; top = top[dsum[top] > 0]
        cw = dsum[top] / dsum[top].sum(); nrm = NO[np.argmin(d)]
        name = 'cloth_%02d' % si; par = names[top[0]]
        b = {'name': name, 'head': [round(float(x), 5) for x in loc], 'parent': par, 'kind': 'soft', 'c': [[int(i), round(float(x), 4)] for i, x in zip(top, cw)],
             'n': [round(float(x), 4) for x in nrm], 'p': {'tag': tag}}
        B.append(b); names.append(name); new_bones.append(b)
        skin_extra.append({'name': name, 'head': loc, 'local': (loc - nodes_w[node_of[par]]).tolist(), 'pnode': node_of[par]})
    SW = np.array(SW).T; tot = SW.sum(1); cap = np.minimum(tot, C['spring_max']); k = np.where(tot > 0, cap / np.maximum(tot, 1e-9), 0); SW = SW * k[:, None]
    NB2 = len(B)
    MO = WO.M.tocsr(); MO.resize((len(PO), NB2)); MO = csr_matrix(MO.multiply((1 - SW.sum(1))[:, None]))
    rows, cols = np.nonzero(SW); MO = MO + csr_matrix((SW[rows, cols], (rows, NB + cols)), shape=(len(PO), NB2))
    JO, WOq = Weights.of(MO).top4()
    MS = WS.M.tocsr(); MS.resize((len(PS), NB2))
    # (the T-shirt under the overshirt swings with it: each T-shirt point near it takes the overshirt springs' share of
    # the overshirt point nearest it, fading out by `tee_follow` m away; so its hem never flashes out under a swinging hem)
    kdO = KDTree(len(PO))
    for i, q in enumerate(PO): kdO.insert(Vector(q), i)
    kdO.balance(); SWS = np.zeros((len(PS), SW.shape[1]))
    for i, q in enumerate(PS):
        _, j, d = kdO.find(Vector(q)); f = max(0.0, 1 - d / C.get('tee_follow', 0.05)); SWS[i] = SW[j] * f
    MS = csr_matrix(MS.multiply((1 - SWS.sum(1))[:, None])); rows, cols = np.nonzero(SWS); MS = MS + csr_matrix((SWS[rows, cols], (rows, NB + cols)), shape=(len(PS), NB2))
    JS, WSq = Weights.of(MS).top4()
    print('T-shirt on the overshirt springs: %d points' % int((SWS.sum(1) > 0.05).sum()))
    MB = W0.M.tocsr(); MB.resize((len(P), NB2))
    print('overshirt springs: %d bones, %d points on them' % (len(new_bones), int((SW.sum(1) > 0.05).sum())))

    # ---- BODY mesh: the scan's body triangles (their points untouched) + the hidden body
    uB = np.unique(bodyF); rB = -np.ones(len(P), int); rB[uB] = np.arange(len(uB))
    JB0, WB0 = Jt[uB], Wt[uB]
    Pbody = np.concatenate([P[uB], Pm]); Nbody = np.concatenate([N[uB], Nm]); UVbody = np.concatenate([UV[uB], UVm])
    Jbody = np.concatenate([JB0, Jm]); Wbody = np.concatenate([WB0, Wmq]); Fbody = np.concatenate([rB[bodyF], Fm + len(uB)])
    # the body's parts, a byte a triangle (fparms.js keeps the arms' by these): the scan's own, the hidden body's by its
    # strongest driver
    import base64
    tp = np.frombuffer(base64.b64decode(rig['tpart']), np.uint8)
    fdrv = drv[Jt[F[:, 0], 0]]; part_of = {}
    for d in range(ND):
        m = fdrv == d
        if m.any(): part_of[d] = int(np.bincount(tp[m]).argmax())
    tpm = np.array([part_of.get(drv[Jm[f, 0]], 0) for f in Fm[:, 0]], np.uint8)
    rig['tpart'] = base64.b64encode(np.concatenate([tp[keepB], tpm]).tobytes()).decode()
    rig['rest'] = {k: v for k, v in C['rest'].items() if k != 'note'}      # (his arms at rest: idle starts from these, js/rig.js restPose)
    rig['layers'] = {'v': 1, 'body': {'tris': int(len(Fbody)), 'hidden': int(len(Fm))}, 'shirt': {'tris': int(len(FS)), 'scan': int(len(FT))}, 'overshirt': {'tris': int(len(FO))},
                     'gap': {'body': C['gap_body'], 'over': C['gap_over']}, 'sections': C['sections'], 'caps': C['caps'], 'springs': [b['name'] for b in new_bones]}
    # ---- NO COLOUR FROM ANOTHER PART (the owner: "no colours overlap other parts, so the white shirt has some red bits at
    # the bottom"). The scan painted one surface, so where two parts met its picture runs on across the join: the T-shirt's
    # hem has the check's red and the denim's blue on it, the overshirt's collar his skin, the shorts' hem his legs, the
    # socks the shoes' shadow. Each triangle is looked at in 10 places (colour_parts: the same as tests/colourbleed.test.mjs);
    # a triangle with 2 or more of another part's colour has its points take the picture of the nearest point of the same
    # part that's clean (its UVs moved, the picture itself never repainted). The head (eyes, lips, brows, hair) is left be.
    def unbleed(Q, Fq, U, part, tag):
        U = U.copy(); moved = set(); isl = islands(Fq, len(Q)); vis = np.full(len(Q), -1); vis[Fq.reshape(-1)] = np.repeat(isl, 3)
        vpart = np.full(len(Q), '', object); vpart[Fq.reshape(-1)] = np.repeat(part, 3)
        for _ in range(6):
            bad = colour_bleed(tex, U, Fq, part) >= 2
            if not bad.any(): break
            badV = np.unique(Fq[bad]); isbad = np.zeros(len(Q), bool); isbad[badV] = True
            # (the nearest clean point on the same piece of the picture, so the triangle stays small and on it; else
            # anywhere on the same part)
            for key in sorted(set(zip(vpart[badV], vis[badV]))):
                pt, il = key; fix = badV[(vpart[badV] == pt) & (vis[badV] == il)]
                good = np.where(~isbad & (vpart == pt) & (vis == il))[0]
                if len(good) < 3: good = np.where(~isbad & (vpart == pt))[0]
                if not len(good): continue
                kd = KDTree(len(good))
                for k, i in enumerate(good): kd.insert(Vector(Q[i]), k)
                kd.balance()
                for i in fix: U[i] = U[good[kd.find(Vector(Q[i]))[1]]]; moved.add(int(i))
        left = int((colour_bleed(tex, U, Fq, part) >= 2).sum())
        print('%s: %d points moved off another part\'s colours, %d triangles still showing one' % (tag, len(moved), left)); return U
    nB = len(uB); partB = np.asarray(lab[keepB], object)
    if C.get('neck_y'):      # (his neck below `neck_y` is his skin: the scan painted the T-shirt's collar onto it in places)
        partB[(partB == 'head') & (P[F[keepB]].mean(1)[:, 1] < C['neck_y'])] = 'neck'
    UVbody = np.concatenate([unbleed(Pbody[:nB], rB[bodyF], UVbody[:nB], partB, 'body'), UVbody[nB:]])
    UVS = np.concatenate([unbleed(PT, FT, UVS[:len(PT)], np.full(len(FT), 'tee', object), 'T-shirt'), UVS[len(PT):]])
    UVO = unbleed(PO, FO, UV[vO], np.full(len(FO), 'over', object), 'overshirt')
    rig['layers']['parts'] = base64.b64encode(np.array([PART_CODE.get(k, 0) for k in partB] + [PART_CODE['hidden']] * len(Fm), np.uint8).tobytes()).decode()
    meshes = [{'name': who, 'layer': 'body', 'P': Pbody, 'N': Nbody, 'UV': UVbody, 'J': Jbody, 'W': Wbody, 'F': Fbody},
              {'name': who + '_shirt', 'layer': 'shirt', 'P': PS, 'N': NS, 'UV': UVS, 'J': JS, 'W': WSq, 'F': FS},
              {'name': who + '_overshirt', 'layer': 'overshirt', 'P': PO, 'N': NO, 'UV': UVO, 'J': JO, 'W': WOq, 'F': FO}]
    # (what's left (a triangle whose clean corners still span a thread of another colour): it gets corners of its own,
    # all on the one clean point nearest its middle, so nothing next to it moves)
    def split_bleed(m, part):
        bad = np.where(colour_bleed(tex, m['UV'], m['F'], part) >= 2)[0]
        if not len(bad): return 0
        F = m['F'].copy(); n0 = len(m['P']); isbad = np.zeros(n0, bool); isbad[F[bad].reshape(-1)] = True
        vpart = np.full(n0, '', object); vpart[F.reshape(-1)] = np.repeat(part, 3); src = []; uvs = []
        for f in bad:
            good = np.where(~isbad & (vpart == part[f]))[0]
            if len(good):
                H, Wd, _ = tex.shape; U = m['UV'][good]; k = colour_kind(tex[np.clip((U[:, 1] * H).astype(int), 0, H - 1), np.clip((U[:, 0] * Wd).astype(int), 0, Wd - 1)])
                good = good[~np.isin(k, FOREIGN.get(part[f], ()))]      # (its own texel clean too: the triangle's all of it)
            if not len(good): continue
            j = good[np.argmin(np.linalg.norm(m['P'][good] - m['P'][F[f]].mean(0), axis=1))]
            for c in range(3): src.append(F[f, c]); uvs.append(m['UV'][j]); F[f, c] = n0 + len(src) - 1
        src = np.array(src, int)
        for k in ('P', 'N', 'J', 'W'): m[k] = np.concatenate([m[k], m[k][src]])
        m['UV'] = np.concatenate([m['UV'], np.array(uvs)]); m['F'] = F
        return len(bad)
    nsplit = [split_bleed(meshes[0], np.concatenate([partB, np.full(len(Fm), 'hidden', object)])),
              split_bleed(meshes[1], np.array(['tee'] * len(FT) + ['copy'] * (len(FS) - len(FT)), object)), split_bleed(meshes[2], np.full(len(FO), 'over', object))]
    print('triangles given corners of their own, off another part\'s colours (body, T-shirt, overshirt):', nsplit)
    write(dst, js, view, meshes, skin_extra, rig, None)
    print('wrote', os.path.relpath(dst, ROOT), '%.0fKB' % (os.path.getsize(dst) / 1024), {m['layer']: len(m['F']) for m in meshes}, 'triangles; was', len(F))


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('-')]
    main(a[0] if a else 'tommy')
