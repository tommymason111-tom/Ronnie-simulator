# THE DETAILED RIG (docs/characters/plan.md, docs/characters/animation_principles.md): about 600 bones for a scanned
# character, from the 32-bone rig rig_character.py makes.
#
#   python3 tools/rig/detail.py ronnie          (pip install bpy scipy; writes chars.json's "out", e.g. assets/squad/ronnie_rig.glb)
#
# The 32 bones stay as the DRIVERS (the ragdoll's 11 parts, the hands, fingers and feet, the spine, neck, collarbones,
# twist bones and toes: js/rig.js drives them exactly as before). The skin no longer hangs on them: it hangs on several
# hundred SKIN BONES, each a small patch of the body, placed part by part:
#   - the trunk in rings (belly, chest, back, buttocks, the shirt's hem), the neck in rings, the back of the head
#   - every limb in rings along it (upper arm, forearm, thigh, shin: the twist spread along the limb), the feet and toes
#   - corrective bones round every joint (shoulder, elbow, wrist, hip, knee): pushed out by the joint's bend
#   - the hands: palm, every finger's three joints, the thumb
#   - the face: jaw, chins, lips, mouth corners, cheeks, nose, lids, brows, forehead, temples, ears; and a tongue chain
# Each skin bone's move is worked out in the game from the drivers' weights at its spot (a dual-quaternion blend: no
# collapse, no candy wrapper), plus its own part: springs on the soft ones (belly, chest, buttocks, hems),
# the bend push on the correctives, the jaw / lids / brows on the face, the finger curl over three joints.
# The skin's weights: each point to its four nearest skin bones, by distance along the body's surface (geodesic, on the
# welded surface with the crotch seam and the middle finger cut), weighted (1 - d/d5)^2 by the fifth's distance d5, so
# the weights are smooth everywhere (no seam where the nearest four change). Points never take a bone whose drivers are
# very different from their own (the distance grows with the difference), so nothing bleeds across a joint.
import json, math, os, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC

ROOT, CFG = RC.ROOT, RC.CFG
LAMBDA = 0.0       # how far (m) a whole bone's worth of driver difference counts as
REACH = 0.2         # how far along the surface a skin bone can reach (m)
MIN_GAP = 0.009     # two skin bones never closer than this (m)
SMOOTH_C = 0.06     # how far round a skin bone its drivers' weights are averaged (m)
SMOOTH_LEGS = 0.06  # (and below the hips, whatever chars.json smooth_c says)

# the soft parts' springs: frequency (Hz), damping ratio, the most it can move (m)
SOFT = {'belly': [1.6, 0.25, 0.03], 'chest': [2.0, 0.3, 0.02], 'butt': [1.8, 0.3, 0.02],
        'hem': [1.4, 0.25, 0.015], 'shorts': [2.2, 0.35, 0.007], 'sleeve': [2.4, 0.35, 0.006]}


SCAP = float(os.environ.get('SCAP', '0')); ARM_SPLIT = int(os.environ.get('ARM_SPLIT', '1'))


def unit(v): v = np.asarray(v, float); return v / max(1e-9, np.linalg.norm(v))


def arm_up(d, sx):
    """The T-pose's "up" (+y) for an arm part pointing along d (sx: +1 his left, -1 his right), carried by the shortest
    turn from straight out (sx, 0, 0) to d. A T-posed arm keeps +y exactly."""
    d = unit(d); t = np.array([sx, 0.0, 0.0])
    if d @ t > 0.8: return (0, 1, 0)
    ax = np.cross(t, d); s_ = np.linalg.norm(ax); c = t @ d
    if s_ < 1e-6: return (0, 1, 0)
    k = ax / s_; v = np.array([0.0, 1.0, 0.0]); ang = math.atan2(s_, c)
    r = v * math.cos(ang) + np.cross(k, v) * math.sin(ang) + k * (k @ v) * (1 - math.cos(ang))      # (Rodrigues)
    return tuple(float(x) for x in unit(r))


def main():
    who = sys.argv[1] if len(sys.argv) > 1 else 'ronnie'; C = CFG[who]
    DRV_MIN = float(os.environ.get('DRV_MIN', C.get('drv_min', 0.01)))
    global LAMBDA; LAMBDA = float(os.environ.get('LAMBDA', C.get('lambda', LAMBDA)))
    global SMOOTH_C; SMOOTH_C = float(os.environ.get('SMOOTH_C', C.get('smooth_c', SMOOTH_C)))      # (how far round a skin bone its drivers are averaged)
    global SMOOTH_LEGS; SMOOTH_LEGS = float(os.environ.get('SMOOTH_LEGS', C.get('smooth_legs', SMOOTH_LEGS)))
    global SCAP; SCAP = float(os.environ.get('SCAP', C.get('scap', SCAP)))      # (arms down: bones over the shoulder blade, this much the arm's)
    JOIN = float(os.environ.get('RS_JOIN', C.get('join', 0)))      # (chars.json join: a model in separate pieces, a head in its collar: pieces joined where they come this near (m))
    global REACH; REACH = float(os.environ.get('REACH', C.get('reach', REACH)))      # (a loose open shirt hangs over the T-shirt, joined to it only up at the shoulders: Tommy's)
    RING_SHARE = float(os.environ.get('RING_SHARE', C.get('ring_share', 0)))      # (an arm's ring bones only on points that are at least this much the arm's (0: mostly))
    ARMPIT_REACH = float(os.environ.get('ARMPIT_REACH', C.get('armpit_reach', 0)))      # (and how far along the skin they reach (m; 0: as every bone): not down an open shirt's front)
    ARMPIT_ARM = float(os.environ.get('ARMPIT_ARM', C.get('armpit_arm', 1.0)))      # (the armpit bones' share of the arm, x this)
    BLINK = float(os.environ.get('BLINK', C.get('blink', 1.0)))     # (0: lids that never blink, e.g. Tommy's: his eyes and lids are pieces of their own, rigid on the head)
    # (the tools' settings for this one (chars.json "tools", e.g. {"HEMS": 0.015}); one set in the environment still wins)
    for kk, vv in C.get('tools', {}).items():
        if kk not in os.environ: setattr(RC, kk, type(getattr(RC, kk))(vv))
    src = os.path.join(ROOT, C['src']); out = os.path.join(ROOT, C['out'])
    js, binb = RC.read_glb(src); prim = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, binb, prim['attributes']['POSITION']).astype(np.float64)
    N = RC.accessor(js, binb, prim['attributes']['NORMAL']).astype(np.float64)
    UV = RC.accessor(js, binb, prim['attributes']['TEXCOORD_0'])
    idx = RC.accessor(js, binb, prim['indices']).reshape(-1).astype(np.int64)
    J = C['joints']; bones = RC.bones_for(J); names = [b['name'] for b in bones]; ix = {n: i for i, n in enumerate(names)}; ND = len(bones)
    # ---- the 32-bone rig, exactly as rig_character.py makes it (its weights are the drivers' weights here)
    J4, W4, legside, inv = RC.weights(P, idx, bones, J)
    if RC.SUB_LEN:      # (big triangles across a bend split first (rig_character.subdivide), then weighed again)
        P, N, UV, T0 = RC.subdivide(P, N, UV, idx.reshape(-1, 3), J4, W4, ND); idx = T0.reshape(-1)
        J4, W4, legside, inv = RC.weights(P, idx, bones, J)
    T = idx.reshape(-1, 3); keep = RC.middle_cut(P, T, J4, W4, names, J)
    keep2, ex = RC.all_cuts(P, N, UV, T, J4, W4, names, inv, legside, J, mid=keep)
    T2 = T[keep & keep2]
    Pa, Na = P, N
    if ex is not None:
        T2 = np.concatenate([T2, ex['tris'].reshape(-1, 3)]); J4 = np.concatenate([J4, ex['J4']]); W4 = np.concatenate([W4, ex['W4']])
        Pa = np.concatenate([P, ex['P']]); Na = np.concatenate([N, ex['N']])
    n = len(Pa)
    # ---- the welded surface (copies of a point along texture seams are one point), cut where the 32-bone rig cut it
    key = np.round(Pa * 1e5).astype(np.int64)
    # (new points are kept apart by kind: a patch's never welds to the skin it's tucked under)
    key = np.concatenate([key, np.concatenate([np.zeros(len(P), np.int64), ex['copy'].astype(np.int64)] if ex is not None else [np.zeros(len(P), np.int64)])[:, None]], 1); uq, winv = np.unique(key, axis=0, return_inverse=True); winv = winv.reshape(-1); nw = len(uq)
    W = np.zeros((nw, 3)); np.add.at(W, winv, Pa); W /= np.bincount(winv, minlength=nw)[:, None]
    WN = np.zeros((nw, 3)); np.add.at(WN, winv, Na); WN /= np.maximum(1e-9, np.linalg.norm(WN, axis=1))[:, None]
    CW = np.zeros((nw, ND)); np.add.at(CW, (np.repeat(winv, 4), J4.reshape(-1)), W4.reshape(-1)); CW /= np.maximum(1e-9, CW.sum(1, keepdims=True))
    # (a T-posed arm: the body's side under the armpit is the trunk's, however the coarse weights spilled the arm down it
    # (Noah's: arm on points 25cm under the arm's line). From 1.6 arm radii below the arm's line near the shoulder the arm's
    # share fades out by 2.0, handed to the trunk's bones the point already has (else the chest/spine by height))
    ARMPIT_CLIP = float(os.environ.get('ARMPIT_CLIP', C.get('armpit_clip', 1.6)))
    if RC.is_tpose(J) and ARMPIT_CLIP > 0:
        ACm = np.array([nm.startswith(RC.ARM_CHAIN) for nm in names]); nfix = 0
        for sx in (1, -1):
            sh = np.array(J['shoulder']) * [sx, 1, 1]; el = np.array(J['elbow']) * [sx, 1, 1]; La = np.linalg.norm(el - sh); ax = unit(el - sh)
            q = W - sh; t = q @ ax; perp = q - t[:, None] * ax[None]; below = -perp[:, 1]; r = np.linalg.norm(perp, axis=1)
            arm = CW[:, ACm].sum(1); mid = (t > 0.35 * La) & (t < 0.7 * La) & (arm > 0.9)
            if mid.sum() < 20: continue
            Ra = float(np.median(r[mid])); side_ok = (W[:, 0] * sx > 0.03)
            keep = np.clip((ARMPIT_CLIP + 0.4 - below / Ra) / 0.4, 0, 1); keep = keep * keep * (3 - 2 * keep)
            keep = np.maximum(keep, np.clip((t - 0.2 * La) / (0.1 * La), 0, 1))      # (only by the shoulder: the arm itself further out stays)
            m = side_ok & (keep < 1) & (arm > 0.01)
            if not m.any(): continue
            rest = CW[m] * ~ACm; rs = rest.sum(1)
            fb = np.zeros((m.sum(), ND)); hy = W[m, 1]
            for nm_, lo_, hi_ in (('spine_01', -9, J['spine2'][1]), ('spine_02', J['spine2'][1], 9)):
                if nm_ in ix: fb[(hy >= lo_) & (hy < hi_), ix[nm_]] = 1
            rest = np.where(rs[:, None] > 0.05, rest / np.maximum(1e-9, rs)[:, None], fb)
            k_ = keep[m][:, None]; new = CW[m] * ACm * k_ + rest * (1 - (CW[m] * ACm * k_).sum(1, keepdims=True))
            CW[m] = new / new.sum(1, keepdims=True); nfix += m.sum()
        print('armpit: %d points under T-posed arms handed from the arm to the trunk' % nfix)
    # (chars.json collar: the head and the clothes are separate pieces, a hood or a collar up round the neck: it sits on the
    # shoulders, so none of it goes with the head (its share is the chest's), and only the chest's or the neck's, whichever's nearer)
    CLOTH = np.zeros(nw, bool)
    if C.get('collar'):
        _t = winv[T.reshape(-1)].reshape(-1, 3); _n, _c = connected_components(coo_matrix((np.ones(2 * len(_t)), (np.concatenate([_t[:, 0], _t[:, 1]]), np.concatenate([_t[:, 1], _t[:, 2]]))), shape=(nw, nw)), directed=False)
        on = np.zeros(nw, bool); on[winv[:len(P)]] = True; CLOTH = on & (_c != _c[np.argmax(np.where(on, W[:, 1], -9))])
        hd, nk, ch = ix['head'], ix['neck'], ix['chest']; m = CLOTH & (CW[:, hd] + CW[:, nk] > 0.001)
        CW[m, ch] += CW[m, hd] + 0.6 * CW[m, nk]; CW[m, nk] *= 0.4; CW[m, hd] = 0; print('collar: %d points of the clothes off the head' % m.sum())
    main_ = CW.argmax(1)
    if os.environ.get('ARMDBG'):
        ACm = np.array([nm.startswith(RC.ARM_CHAIN) for nm in names]); arm = CW[:, ACm].sum(1)
        for sx in (1, -1):
            sh = np.array(J['shoulder']) * [sx, 1, 1]; el = np.array(J['elbow']) * [sx, 1, 1]; ax = unit(el - sh)
            q = W - sh; t = q @ ax; perp = q - t[:, None] * ax[None]; below = -perp[:, 1]; r = np.linalg.norm(perp, axis=1)
            mid = (t > 0.35 * np.linalg.norm(el - sh)) & (t < 0.7 * np.linalg.norm(el - sh)) & (arm > 0.9); Ra = np.median(r[mid])
            print('side', sx, 'arm radius %.3f' % Ra)
            for lo_ in np.arange(0.5, 3.01, 0.25):
                m = (t > -0.1) & (t < 0.12) & (below > lo_ * Ra) & (below < (lo_ + 0.25) * Ra)
                if m.sum(): print('   below %.2f-%.2f R: %d pts, arm share mean %.2f, >0.5: %d' % (lo_, lo_ + 0.25, m.sum(), arm[m].mean(), (arm[m] > 0.5).sum()))
        raise SystemExit
    wt = winv[T2]; e = np.concatenate([wt[:, [0, 1]], wt[:, [1, 2]], wt[:, [2, 0]]]); e = e[e[:, 0] != e[:, 1]]
    if not RC.is_tpose(J):          # (arms down: the arm and the body it touches are apart)
        sm = RC.arm_seam(CW, e, names); top = sm & ~(W[e, 1] < J['shoulder'][1] - RC.CUT_BELOW).all(1)
        print('arm seam: %d edges, %d of them over the shoulder%s' % (sm.sum(), top.sum(), ' (kept joined)' if RC.SEAM_TOP else ''))
        e = e[~(sm & ~top if RC.SEAM_TOP else sm)]
    # (a patch (rig_character.fill_patches) is joined to the skin it's tucked under: each point to the one it's carried as)
    if ex is not None and (ex['src'] >= 0).any():
        pi = np.where(ex['src'] >= 0)[0]; e = np.concatenate([e, np.stack([winv[len(P) + pi], winv[ex['src'][pi]]], 1)])
    if JOIN > 0:      # (a model in separate pieces (clothes, arms, legs): pieces joined where they touch)
        from scipy.spatial import cKDTree as _KD
        pr = cKDTree_pairs = _KD(W).query_pairs(JOIN, output_type='ndarray')
        _st = winv[T.reshape(-1)].reshape(-1, 3); _se = np.concatenate([_st[:, [0, 1]], _st[:, [1, 2]]])
        _nc, _cp = connected_components(coo_matrix((np.ones(len(_se)), (_se[:, 0], _se[:, 1])), shape=(nw, nw)), directed=False)
        pr = pr[_cp[pr[:, 0]] != _cp[pr[:, 1]]]; e = np.concatenate([e, pr]); print('joined pieces: %d edges across %d pieces' % (len(pr), _nc))
    el = np.linalg.norm(W[e[:, 0]] - W[e[:, 1]], axis=1) + 1e-7
    G = coo_matrix((np.concatenate([el, el]), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), shape=(nw, nw)).tocsr()
    # ---- the skin bones, part by part
    S = []          # dicts: name, v (welded point), kind, p (params), tag
    taken = []
    def add(name, v, kind='blend', gap=MIN_GAP, **p):
        if v is None or v < 0: return
        if taken and np.min(np.linalg.norm(W[taken] - W[v], axis=1)) < gap: return
        taken.append(v); S.append(dict(name=name, v=int(v), kind=kind, p=p))
    # (a hem's points (rig_character.hems, turned under the skin) never carry a skin bone: the bones sit where they would without them)
    hem_w = np.zeros(nw, bool)
    if ex is not None: hem_w[winv[len(P) + np.where(ex['copy'] == 5)[0]]] = True
    # (a scan in pieces, e.g. Tommy's eyes (tools/tommy_eyes.py: eyeballs, lids and sockets on their own): the skin bones
    # all sit on the body's own skin, the biggest piece; the rest ride rigid on the head (PIECE_BONE, below))
    # (pieces of the scan as it came, before any cut: the cuts and their patches and hems don't count)
    st = winv[T.reshape(-1)].reshape(-1, 3); se = np.concatenate([st[:, [0, 1]], st[:, [1, 2]]])
    ncomp, comp = connected_components(coo_matrix((np.ones(len(se)), (se[:, 0], se[:, 1])), shape=(nw, nw)), directed=False)
    big = np.bincount(comp[winv[:len(P)]]).argmax(); body_w = np.ones(nw, bool); body_w[winv[:len(P)]] = comp[winv[:len(P)]] == big
    if JOIN > 0: body_w[:] = True      # (every piece is his skin)
    def in_set(nms): return np.isin(main_, [ix[x] for x in nms if x in ix]) & ~hem_w & body_w
    def ring(name, a, b, ts, M, nms, up=(0, 1, 0), skip=None, tagf=None, h=None, sx=1):
        a, b = np.array(a, float), np.array(b, float); u = unit(b - a); L = np.linalg.norm(b - a)
        e1 = np.array(up, float); e1 = unit(e1 - u * (e1 @ u)); e2 = np.cross(u, e1)
        # (mirrored the same way on both sides: the second direction forwards on an arm, outwards on a leg)
        if abs(e2[2]) > 0.5: e2 = e2 if e2[2] > 0 else -e2
        elif e2[0] * sx < 0: e2 = -e2
        mask = in_set(nms)
        if RING_SHARE and name.startswith(('upperarm_', 'forearm_')): mask &= CW[:, [ix[x] for x in nms if x in ix]].sum(1) >= RING_SHARE      # (not a loose shirt's flap under a T-posed arm, half the side's)
        vid = np.where(mask)[0]
        for ti, t in enumerate(ts):
            c = a + t * (b - a); d = W[vid] - c; ax = d @ u
            hh = h or max(0.012, 0.35 * L / max(1, len(ts)))
            sel = vid[np.abs(ax - 0) < hh] if True else vid
            sel = vid[np.abs(ax) < hh]
            if not len(sel): continue
            r = W[sel] - c; r -= np.outer(r @ u, u); rl = np.linalg.norm(r, axis=1) + 1e-9
            for k in range(M):
                th = 2 * math.pi * k / M; dvec = math.cos(th) * e1 + math.sin(th) * e2
                if skip and skip(th, t): continue
                cosang = (r @ dvec) / rl
                score = cosang + 0.2 * rl / rl.max() - 2.0 * np.abs((W[sel] - c) @ u) / hh * 0.1
                v = sel[np.argmax(score)]
                kind, p = (tagf(th, t, k) if tagf else ('blend', {}))
                add('%s_%02d_%02d' % (name, ti + 1, k + 1), v, kind, **p)
    # (chars.json face_skip: a file of points (glasses fused onto the face's shell) the face's bones never sit on: they
    # sit on the skin behind)
    SKIP = np.zeros(len(W), bool); LMK = {}
    if C.get('face_skip'):
        from scipy.spatial import cKDTree
        d, _ = cKDTree(np.load(os.path.join(ROOT, C['face_skip']))).query(W); SKIP = d < 1e-4; print('face_skip: %d points' % SKIP.sum())
    def front(x, y, nms=('head', 'neck'), r=0.006):      # the front-most point near (x, y)
        m = in_set(nms) & ~SKIP & (np.abs(W[:, 0] - x) < r) & (np.abs(W[:, 1] - y) < r)
        if not m.any(): m = in_set(nms) & ~SKIP & (np.abs(W[:, 0] - x) < 2 * r) & (np.abs(W[:, 1] - y) < 2 * r)
        if not m.any(): return -1
        i = np.where(m)[0]
        if not LMK: return i[np.argmax(W[i, 2])]
        # (on landmarks: of the skin facing out there (within 4mm of the front-most), the point nearest the landmark)
        i = i[W[i, 2] > W[i, 2].max() - 0.004]; return i[np.argmin((W[i, 0] - x) ** 2 + (W[i, 1] - y) ** 2)]
    def towards(c, d, nms):              # the point furthest out from c along d
        m = np.where(in_set(nms))[0]; r = W[m] - np.array(c); d = unit(d)
        rl = np.linalg.norm(r, axis=1) + 1e-9; s = (r @ d) / rl
        return m[np.argmax(s + 0.05 * rl)]
    def nearest(p, nms):
        m = np.where(in_set(nms))[0]; return m[np.argmin(np.linalg.norm(W[m] - np.array(p), axis=1))]

    SIDES = (('l', 1), ('r', -1))
    M3 = lambda p, sx: [p[0] * sx, p[1], p[2]]
    # ======== the trunk: rings from the crotch to the neck. Front of the belly, the chest, the buttocks and the shirt's hem soft
    TRUNK = ['hips', 'spine_01', 'spine_02', 'chest', 'clavicle_l', 'clavicle_r']
    # (every height below is Ronnie's, the first one made, carried over to each character by their own joints: the trunk
    # from the crotch to the neck, the face by the head's size)
    y0, y1, zs = J['pelvis'][1] - 0.017, J['neck'][1] - 0.01, J['pelvis'][2]
    TY = lambda yr: y0 + (yr - 0.84) * (y1 - y0) / 0.63
    FS = min(1.1, max(0.85, (J['top'][1] - J['head'][1]) / 0.25)); hy, hz = J['head'][1], J['head'][2]
    FY = lambda yr: hy + (yr - 1.55) * FS
    hem = TY(0.91)
    def trunk_tag(th, t, k):
        y = 0.84 + t * (1.47 - 0.84); fz = math.cos(th); sx = math.sin(th)      # (in Ronnie's heights)
        if abs(y - 0.91) < 0.03: return 'soft', {'tag': 'hem'}
        if fz > 0.35 and 0.94 < y < 1.22: return 'soft', {'tag': 'belly', 'breath': 0.004}
        if fz > 0.3 and 1.22 <= y < 1.42 and abs(sx) > 0.25: return 'soft', {'tag': 'chest', 'breath': 0.003}
        if fz < -0.4 and y < 0.97 and abs(sx) > 0.15: return 'soft', {'tag': 'butt'}
        if 1.22 <= y < 1.42: return 'blend', {'breath': 0.002}
        return 'blend', {}
    ts = [(y - 0.84) / (1.47 - 0.84) for y in (0.84, 0.91, 0.98, 1.05, 1.12, 1.19, 1.26, 1.31, 1.36, 1.41, 1.47)]
    ring('trunk', [0, y0, zs], [0, y1, zs], ts, 14, TRUNK, up=(0, 0, 1), tagf=trunk_tag, h=0.016)
    # ======== the neck and the back of the head
    ring('neck', [0, J['neck'][1] + 0.01, zs], [0, hy + 0.02, hz], [0.12, 0.42, 0.72], 12, ['neck', 'chest', 'head'], up=(0, 0, 1), h=0.01)
    ring('skull', [0, hy + 0.05, zs], [0, J['top'][1], zs], [0.45, 0.7, 0.9], 8, ['head'], up=(0, 0, 1), skip=lambda th, t: math.cos(th) > 0.5 and t < 0.8, h=0.015)
    # ======== the face (front view: x his left, y up). The jaw hinges below the ears
    F = []
    # (chars.json face_lmk: the face's 68 landmarks (tools/rig/face_lmk.py), found on a straight-on picture of the head:
    # the bones go on his own brows, lids, lips; without, Ronnie's places scaled by the head's size)
    LMK, LDY, LXM = {}, 0.0, 0.0
    if C.get('face_lmk'):
        import face_lmk; LMK, LDY, LXM = face_lmk.layout(json.load(open(os.path.join(ROOT, C['face_lmk']))), FS, FY, json.load(open(os.path.join(ROOT, C['face_seam'])))['seam'] if C.get('face_seam') else None)
    def face(name, x, y, kind='face', **p):
        for s, sx in (SIDES if x else (('', 1),)):
            nm = name + ('_' + s if s else '')
            if name in LMK: px, py = LXM + LMK[name][0] * sx, LMK[name][1]
            else: px, py = LXM + x * sx * FS, FY(y) + LDY
            F.append((nm, front(px, py, r=0.004 if LMK else 0.006), kind, p))
            if os.environ.get('RS_FDBG'): print('face', nm, round(px, 4), round(py, 4), F[-1][1], W[F[-1][1]].round(4), SKIP[F[-1][1]])
    face('jaw', 0, 1.575, jaw=1.0)
    for row, (y, f) in enumerate(((1.535, 0.45), (1.55, 0.7), (1.565, 0.9))):
        face('chin_%02d' % (row + 1), 0, y, jaw=f, tag='chin')
        face('chin_%02d' % (row + 1), 0.04, y, jaw=f * 0.8, tag='chin')
    for i, x in enumerate((0, 0.012, 0.024)):
        face('lip_lower_%02d' % (i + 1), x, 1.597, jaw=0.9 - 0.15 * i)
        face('lip_upper_%02d' % (i + 1), x, 1.613, jaw=0.08)
    face('mouth_corner', 0.034, 1.605, jaw=0.45)
    face('nose_tip', 0, 1.627); face('nose_bridge', 0, 1.65); face('nostril', 0.015, 1.618)
    face('cheek_01', 0.045, 1.627, tag='cheek'); face('cheek_02', 0.052, 1.646, tag='cheek'); face('cheek_03', 0.06, 1.605, jaw=0.35, tag='cheek'); face('cheek_04', 0.066, 1.585, jaw=0.5, tag='cheek')
    for i, x in enumerate((0.021, 0.032, 0.043)):
        face('lid_upper_%02d' % (i + 1), x, 1.676, blink=BLINK * (1.0 if i == 1 else 0.7))
        face('lid_lower_%02d' % (i + 1), x, 1.661, blink=BLINK * -0.25)
    for i, x in enumerate((0.018, 0.035, 0.052)): face('brow_%02d' % (i + 1), x, 1.692, brow=1.0 - 0.2 * i)
    face('forehead_01', 0, 1.722, brow=0.4); face('forehead_02', 0.035, 1.72, brow=0.5); face('temple', 0.068, 1.69)
    # (the chins and cheeks were springs (tag): they lagged the head as it turned, the chin "moving differently to the rest
    # of the head" (the owner, 2.31.252). Now rigid on it like the rest of the face, and every bone's share of the head
    # near it is worked out from where it is as the body loads (js/rig.js faceRigid): a chin hanging into the neck's band
    # (the face's heights are Ronnie's, scaled) still goes with the head)
    for nm, v, kind, p in F:
        p = {q: x for q, x in p.items() if q != 'tag'}
        add(nm, v, kind, gap=0.003 if LMK else 0.005, **p)
    hc = [0, FY(1.665), hz - 0.005]
    for s, sx in SIDES:
        add('ear_01_' + s, towards(hc, [sx, 0.15, -0.1], ['head']), 'blend'); add('ear_02_' + s, towards(hc, [sx, -0.25, -0.1], ['head']), 'blend')
    # ======== the limbs, both sides
    jn = lambda k, sx: np.array(M3(J[k], sx))
    for s, sx in SIDES:
        sh, el, wr, kn, tip = jn('shoulder', sx), jn('elbow', sx), jn('wrist', sx), jn('knuckle', sx), jn('tip', sx)
        hip, knee, ank, ball, toe = jn('hip', sx), jn('knee', sx), jn('ankle', sx), jn('ball', sx), jn('toe', sx)
        UA = ['upperarm_' + s, 'upperarm_twist_' + s]; FA = ['forearm_' + s, 'forearm_twist_' + s]
        # (each arm part's "up": the top of the arm as it is in a T-pose (+y), carried round with the arm to where the scan
        # holds it, by the shortest turn from straight out (as js/rig.js lines the clips up with the bind): a hanging arm's
        # "up" is its outside, so every ring, corrective and armpit bone sits on the same part of the arm whatever the pose)
        upUA, upFA = arm_up(el - sh, sx), arm_up(wr - el, sx)
        TH = ['thigh_' + s, 'thigh_twist_' + s]; SH = ['shin_' + s]
        uaT = lambda th, t, k: ('soft', {'tag': 'sleeve'}) if abs(t - 0.8) < 0.05 else ('blend', {})
        ring('upperarm_' + s, sh, el, [0.06, 0.13, 0.2, 0.28, 0.4, 0.55, 0.68, 0.8, 0.92], 8, UA, up=upUA, tagf=uaT, sx=sx)
        ring('forearm_' + s, el, wr, [0.12, 0.35, 0.6, 0.85], 6, FA, up=upFA, sx=sx)
        thT = lambda th, t, k: ('soft', {'tag': 'shorts'}) if abs(t - 0.75) < 0.06 else ('blend', {})
        ring('thigh_' + s, hip, knee, [0.05, 0.14, 0.25, 0.38, 0.55, 0.7, 0.8, 0.88, 0.95], 10, TH, up=(0, 0, 1), tagf=thT, sx=sx)
        ring('shin_' + s, knee, ank, [0.05, 0.16, 0.32, 0.55, 0.8, 0.95], 6, SH, up=(0, 0, 1), sx=sx)
        # correctives round each joint: [axis from, axis to, t, mask, the joint's two ragdoll parts, gain by direction]
        S_ = 'L' if s == 'l' else 'R'
        def corr(name, a, b, t, nms, joint, gains, up, M=4):
            def tg(th, tt, k): return 'corr', {'joint': joint, 'gain': gains[k % len(gains)]}
            ring(name, a, b, [t], M, nms, up=up, tagf=tg, h=0.02, sx=sx)
        corr('shoulder_corr_' + s, sh, el, 0.0, ['clavicle_' + s, 'upperarm_twist_' + s, 'chest'], ['chest', 'uArm' + S_], [0.002, 0.001, 0.001, 0, 0, 0, 0.001, 0.001], upUA, M=8)
        # (the deltoid and the top of the shoulder, on the body's side of the joint: where a raised arm pulls hardest)
        ring('deltoid_' + s, sh + np.array([-0.07 * sx, 0, 0]), sh, [0.0, 0.5], 8, ['clavicle_' + s, 'upperarm_twist_' + s, 'chest', 'spine_02'], up=(0, 1, 0), skip=lambda th, t: math.cos(th) < -0.3, h=0.015, sx=sx)
        corr('elbow_corr_' + s, sh, el, 1.0, UA + FA, ['uArm' + S_, 'lArm' + S_], [0.002, 0.001, 0.002, 0.001, 0.002, 0.005, 0.01, 0.005], upUA, M=8)   # (from the top round the front: the point of the elbow at the back)
        corr('wrist_corr_' + s, el, wr, 1.0, FA + ['hand_' + s], ['lArm' + S_, 'hand_' + s], [0.003], upFA)
        corr('hip_corr_' + s, hip, knee, 0.0, ['hips'] + TH, ['pelvis', 'uLeg' + S_], [0.002, 0.002, 0.002, 0.004, 0.006, 0.004, 0, 0], (0, 0, 1), M=8)      # (front crease, out, buttock, in)
        corr('knee_corr_' + s, hip, knee, 1.0, TH + SH, ['uLeg' + S_, 'lLeg' + S_], [0.01, 0.005, 0.002, 0, 0, 0, 0.002, 0.005], (0, 0, 1), M=8)       # (the knee cap at the front, round the outside)
        # the armpit: half-way bones between the side of the chest and the underside of the arm (half the arm's turn: the
        # skin folds into the armpit instead of the arm's underside being dragged across the chest)
        # (laid out along the arm and its "up": below a T-posed arm, on the inside of a hanging one)
        uad = unit(el - sh)
        for i, dz in enumerate((0.06, 0.0, -0.06)):
            for jj, (dx, dy) in enumerate(((0.035, -0.09), (0.07, -0.075))):
                v = nearest(sh + dx * uad + dy * np.asarray(upUA) + np.array([0, 0, dz]), ['chest', 'spine_02', 'upperarm_twist_' + s, 'upperarm_' + s, 'clavicle_' + s])
                add('armpit_%02d_%02d_%s' % (i + 1, jj + 1, s), v, 'blend', cmix=[['chest', 1 - (0.4 + 0.25 * jj) * ARMPIT_ARM], ['upperarm_twist_' + s, (0.4 + 0.25 * jj) * ARMPIT_ARM]])
        # (arms down: the back of the shoulder, over the shoulder blade, the same: an arm brought forwards from the side (to
        # eat, to throw) turns twice as far as from a T-pose, and the skin there tore between the back and the arm)
        if not RC.is_tpose(J) and SCAP:
            for i, dy in enumerate((0.0, 0.06, 0.12)):
                for jj, dx in enumerate((0.0, 0.05)):
                    v = nearest(sh + np.array([-sx * dx, -dy, -0.2]), ['chest', 'spine_02', 'upperarm_twist_' + s, 'upperarm_' + s, 'clavicle_' + s])
                    a_ = SCAP * (1 - 0.45 * jj) * (1 - 0.3 * i)
                    add('scapula_%02d_%02d_%s' % (i + 1, jj + 1, s), v, 'blend', cmix=[['chest', 1 - a_], ['upperarm_twist_' + s, a_]])
        # the feet and toes
        ring('foot_' + s, ank, ball, [0.25, 0.7], 6, ['foot_' + s, 'shin_' + s], up=(0, 1, 0), h=0.025, sx=sx)
        ring('toe_' + s, ball, toe, [0.5], 3, ['toe_' + s, 'foot_' + s], up=(0, 1, 0), h=0.03, sx=sx)
        add('heel_' + s, towards(ank, [0, -0.6, -1], ['foot_' + s, 'shin_' + s]))
        # the hand: the palm (back and front), each finger's three joints (back and pad), the thumb. Laid out on the
        # hand's own axes (RC.hand_axes: along the fingers, across them towards the thumb, the palm's facing), so a hand
        # held palm down (a T-pose), palm in (arms down) or palm forwards gets the same layout
        HA = ['hand_' + s]; FI = ['fingers_' + s, 'middle_' + s]
        hv = np.where(in_set(HA + FI))[0]; fv = np.where(in_set(FI))[0]
        AX = RC.hand_axes(W[hv], W[fv] if len(fv) else W[hv], J, s); wd, back = AX['width'], -AX['palm']
        across = lambda p, u, U: p + wd * (U[0] + u * (U[1] - U[0]) - (p - AX['c']) @ wd)       # (p moved across the hand to u of U)
        hu = (W[hv] - AX['c']) @ wd; HU = (hu.min(), hu.max())
        for i, t in enumerate((0.3, 0.7)):
            for j, u in enumerate((0.15, 0.4, 0.62, 0.85)):
                p = across(wr + t * (kn - wr), u, HU)
                for side_, dy in (('back', 1), ('palm', -1)):
                    p2 = p + back * dy * 0.03; add('%s_%02d_%02d_%s' % ('palm' if side_ == 'palm' else 'hand', i + 1, j + 1, s), nearest(p2, HA), 'blend')
        if len(fv):
            fu = (W[fv] - AX['c']) @ wd; FU = (fu.min(), fu.max())
            for fi, (fname, u) in enumerate((('little', 0.13), ('ring', 0.38), ('middle', 0.615), ('index', 0.865))):
                for seg, t in enumerate((0.17, 0.5, 0.83)):
                    p = across(kn + (tip - kn) * t, u, FU)
                    for side_, dy in (('', 1), ('_pad', -1)):
                        p2 = p + back * dy * 0.02
                        add('%s_%02d%s_%s' % (fname, seg + 1, side_, s), nearest(p2, FI), 'finger', seg=seg, mid=fname == 'middle', side=s)
        # (the thumb: along the index side of the palm, from the wrist)
        for k, t in enumerate((0.35, 0.6, 0.85)):
            p = across(wr + t * (kn - wr), 1, HU) + wd * 0.01; add('thumb_%02d_%s' % (k + 1, s), nearest(p, HA), 'blend', gap=0.004)
    # ---- the bones' places, normals and drivers
    # (each skin bone's drivers: the drivers' weights averaged over the skin round it, along the surface, so neighbouring
    # skin bones never move very differently: the 32-bone weights change over a centimetre or two in places)
    # (chars.json smooth_c: wider above the hips (the shoulders, where a T-posed arm turns furthest); the legs keep
    # SMOOTH_LEGS, as wider there shook the shins and knees more as they walked)
    D0 = dijkstra(G, indices=np.array([b['v'] for b in S]), limit=3 * max(SMOOTH_C, SMOOTH_LEGS), directed=False)
    sk = []
    for kk, b in enumerate(S):
        v = b['v']; f = np.where(np.isfinite(D0[kk]))[0]; sc = SMOOTH_C if W[v, 1] > J['hip'][1] else SMOOTH_LEGS
        g = np.exp(-(D0[kk, f] / sc) ** 2); c = (g @ CW[f]) / g.sum()
        if b['kind'] in ('face', 'finger'): c = CW[v]
        if 'cmix' in b['p']: c = np.zeros(ND); [c.__setitem__(ix[nm], w) for nm, w in b['p'].pop('cmix')]
        # (a limb's ring bone drops a driver it barely has (chars.json drv_min, default 1%): a mid-shin bone with a few
        # per cent of the thigh (from the averaging) swings with the thigh's every wobble, far from the knee)
        dmin = DRV_MIN if b['kind'] == 'blend' else 0.01
        top = np.argsort(-c)[:4]; cw = c[top]; top, cw = top[cw > dmin], cw[cw > dmin]; cw = cw / cw.sum()
        sk.append(dict(name=b['name'], head=[float(x) for x in W[v]], tail=[float(x) for x in W[v] + WN[v] * 0.02], parent=names[int(top[0])],
                       kind=b['kind'], c=[[int(i), round(float(w), 4)] for i, w in zip(top, cw)], n=[round(float(x), 4) for x in WN[v]], p=b['p'], v=v))
    print('skin bones: %d (%s)' % (len(sk), ', '.join('%s %d' % (k, sum(1 for b in sk if b['kind'] == k)) for k in ('blend', 'soft', 'corr', 'face', 'finger'))))
    # (the tongue: a chain inside the mouth, no skin on it in the scan: there for the mouth's shapes)
    tongue = [dict(name='tongue_%02d' % (i + 1), head=[0.0, FY(1.603), hz + 0.085 * FS - 0.018 * i], tail=[0.0, FY(1.603), hz + 0.07 * FS - 0.018 * i], parent='head', kind='face', c=[[ix['head'], 1.0]], n=[0, 1, 0], p={'jaw': 0.8 - 0.15 * i}, v=-1) for i in range(4)]
    # (each digit's joints: a bone at each that turns half as far as the joint (js/rig.js, js/handrig.js), the skin across a
    # bent knuckle shared between the bone before it, this one and the bone after: a smooth arc round the joint, never the
    # straight blend of two bones that folds the inside of a bent finger into itself. Their skin is given by js/handrig.js)
    joints_ = []
    for s in ('l', 'r'):
        if ('hand_' + s) not in ix: continue
        hc = [float(x) for x in np.array(J['knuckle']) * [1 if s == 'l' else -1, 1, 1]]
        for dn in ('thumb', 'index', 'middle', 'ring', 'little'):
            for k_ in range(3):
                joints_.append(dict(name='%s_j%d_%s' % (dn, k_ + 1, s), head=hc, tail=[hc[0], hc[1] + 0.01, hc[2]], parent='hand_' + s, kind='finger', c=[[ix['hand_' + s], 1.0]], n=[0, 1, 0], p={'joint': 1, 'side': s, 'seg': k_, 'mid': 0}, v=-1))
    allb = sk + tongue + joints_
    # ---- the skin's weights: the four nearest skin bones along the surface (and by how different their drivers are)
    src_v = np.array([b['v'] for b in sk]); K = len(sk)
    D = dijkstra(G, indices=src_v, limit=REACH, directed=False)          # (K, nw), inf past REACH
    for k in range(K):
        f = np.where(np.isfinite(D[k]))[0]; D[k, f] += LAMBDA * np.abs(CW[f] - CW[src_v[k]]).sum(1)
        if ARMPIT_REACH and sk[k]['name'].startswith('armpit_'): D[k, D[k] > ARMPIT_REACH] = np.inf
    if CLOTH.any(): D[np.ix_(~CLOTH[src_v], CLOTH)] = np.inf      # (the clothes never take a bone that sits on his head or neck)
    # (arms down: below the armpit, a point of the arm never takes a bone of the side's, nor the side's an arm's: where
    # they lay touching, the surface between them is cut, but a point next to the cut could still reach across a corner)
    if not RC.is_tpose(J) and ARM_SPLIT:
        ACm = np.array([nm.startswith(RC.ARM_CHAIN) for nm in names]); armw = CW[:, ACm].sum(1) >= 0.5
        low = W[:, 1] < J['shoulder'][1] - RC.CUT_BELOW
        bad = ((armw[None, :] != armw[src_v][:, None]) if ARM_SPLIT == 1 else (~armw[None, :] & armw[src_v][:, None]) if ARM_SPLIT == 2 else (armw[None, :] & ~armw[src_v][:, None])) & low[None, :] & low[src_v][:, None]
        D[bad] = np.inf
    order = np.argsort(D, axis=0)[:5]                # (5, nw)
    d5 = np.take_along_axis(D, order, 0)
    far = d5[4]; far = np.where(np.isfinite(far), far, REACH + LAMBDA * 2)
    w = np.clip(1 - d5[:4] / far[None], 0, 1) ** 2
    w[~np.isfinite(d5[:4])] = 0
    lost = w.sum(0) < 1e-6
    if lost.any():      # (a point out of every bone's reach: its nearest bone by straight distance)
        hw = np.array([b['head'] for b in sk]); li = np.where(lost)[0]
        dd = np.linalg.norm(W[li][:, None] - hw[None], axis=2)
        if not RC.is_tpose(J) and ARM_SPLIT: dd[((armw[li][:, None] != armw[src_v][None, :]) if ARM_SPLIT == 1 else (~armw[li][:, None] & armw[src_v][None, :]) if ARM_SPLIT == 2 else (armw[li][:, None] & ~armw[src_v][None, :])) & low[li][:, None] & low[src_v][None, :]] = np.inf      # (nor across from arm to side)
        if CLOTH.any(): dd[np.ix_(CLOTH[li], ~CLOTH[src_v])] = np.inf
        nn = np.argmin(dd, 1); order[0, li] = nn; w[:, li] = 0; w[0, li] = 1
        if os.environ.get('RIG_LOST'):
            pv = int(np.argmin(np.linalg.norm(W - np.array([float(t) for t in os.environ['RIG_LOST'].split(',')]), axis=1)))
            hd = np.linalg.norm(hw - W[pv], axis=1); nb = np.argsort(hd)[:6]
            print('probe', W[pv].round(3), 'nearest bones', [(sk[i]['name'], round(float(hd[i]), 3), W[src_v[i]].round(3).tolist(), comp[src_v[i]] if False else '') for i in nb])
            dpv = dijkstra(G, indices=[pv], limit=0.6, directed=False)[0]; print('   along the skin:', [(sk[i]['name'], round(float(dpv[src_v[i]]), 3)) for i in nb])
            from scipy.sparse.csgraph import connected_components as _cc; nc2, lab2 = _cc(G, directed=False); print('   G pieces', nc2, 'probe in piece of size', int((lab2 == lab2[pv]).sum()), 'bones there', int((lab2[src_v] == lab2[pv]).sum()))
    piece = ~body_w
    if piece.any():     # (each point of the other pieces: all on the bone that rides the head rigidly nearest it (no jaw, blink, brow or spring))
        rigid = np.array([b['kind'] == 'face' and not any(b['p'].get(q) for q in ('jaw', 'blink', 'brow', 'soft', 'spring')) for b in sk])
        pi = np.where(piece)[0]; hw = np.array([b['head'] for b in sk]); dd = np.linalg.norm(W[pi][:, None] - hw[None], axis=2); dd[:, ~rigid] = np.inf
        order[0, pi] = np.argmin(dd, 1); w[:, pi] = 0; w[0, pi] = 1; lost &= body_w
        print('pieces: %d points off the body\'s skin (%d pieces), on %s' % (len(pi), len(np.unique(comp[winv[:len(P)]])) - 1, ', '.join(sorted({sk[i]['name'] for i in order[0, pi]}))))
    # (chars.json face_rigid: the face_skip points (Joe's glasses, part of his face's skin in the scan) all on the bone of
    # the bridge of the nose, which only ever goes with the head: no brow, lid, cheek or jaw bends them)
    if C.get('face_rigid') and SKIP.any():
        gb = [b['name'] for b in sk].index('nose_bridge'); order[0, SKIP] = gb; w[:, SKIP] = 0; w[0, SKIP] = 1; lost &= ~SKIP; print('face_rigid: %d points on the head alone' % SKIP.sum())
    w /= w.sum(0, keepdims=True)
    print('weights: %d points, %d out of reach, bones a point: %.2f' % (nw, lost.sum(), (w > 0.01).sum(0).mean()))
    SJ = (order[:4].T + ND).astype(np.int64); SW = w.T
    J4n, W4n = SJ[winv], SW[winv]
    # (a hem (rig_character.hems) goes exactly as the edge it hangs from: rigid with it, never stretched across)
    if ex is not None and (ex['copy'] == 5).any():
        hi = np.where(ex['copy'] == 5)[0]; J4n[len(P) + hi] = J4n[ex['src'][hi]]; W4n[len(P) + hi] = W4n[ex['src'][hi]]
    # (the core (rig_character.fill_patches) goes with the body's own bones alone, never an arm's nor a skin bone's: it
    # stays whole inside as an arm swings and the skin round the armpit stretches)
    # (a patch's back goes exactly as the patch it backs: never through it)
    if ex is not None and (ex['copy'] == 8).any():
        from scipy.spatial import cKDTree
        bi = np.where(ex['copy'] == 8)[0]; pi = np.where(ex['copy'] == 4)[0]
        tw = pi[cKDTree(ex['P'][pi]).query(ex['P'][bi])[1]]; J4n[len(P) + bi] = J4n[len(P) + tw]; W4n[len(P) + bi] = W4n[len(P) + tw]
    if ex is not None and (ex['copy'] == 7).any():
        ci = np.where(ex['copy'] == 7)[0]; AC = np.array([nm.startswith(RC.ARM_CHAIN) for nm in names])
        cj = ex['J4'][ci].astype(np.int64); cw = ex['W4'][ci] * ~AC[cj]; cw /= np.maximum(1e-9, cw.sum(1, keepdims=True))
        J4n[len(P) + ci] = cj; W4n[len(P) + ci] = cw
    # ---- the parts' joins cut smooth (rig_character.smooth_cuts): the triangles each join crosses split along it, the
    # new points carrying the skin's weights from their edge's ends (the rig itself is made on the scan as it was)
    UVa = np.concatenate([UV, ex['UV']]) if ex is not None else UV
    kind0 = np.concatenate([np.zeros(len(P), np.int64), ex['copy'].astype(np.int64)]) if ex is not None else np.zeros(len(P), np.int64)
    sc = RC.smooth_cuts(Pa, Na, UVa, T2, J4, W4, names, J, kind0, carry=(J4n, W4n))
    if ex is None: ex = {k: np.zeros((0,) + v.shape[1:], v.dtype) for k, v in (('P', Pa), ('N', Na), ('UV', UVa), ('J4', J4), ('W4', W4))}; ex['copy'] = np.zeros(0, np.int64); ex['src'] = np.zeros(0, np.int64)
    k6 = len(sc['P'])
    for k in ('P', 'N', 'UV'): ex[k] = np.concatenate([ex[k], sc[k].astype(ex[k].dtype)])
    ex['copy'] = np.concatenate([ex['copy'], np.full(k6, 6, np.int64)]); ex['src'] = np.concatenate([ex['src'], np.full(k6, -1, np.int64)])
    T2 = sc['tris']; J4n = np.concatenate([J4n, sc['J4']]); W4n = np.concatenate([W4n, sc['W4']])
    Pa = np.concatenate([Pa, sc['P']]); Na = np.concatenate([Na, sc['N']])
    mv = sc['moved']; Pa[mv['v']] = mv['P']; Na[mv['v']] = mv['N']; J4n[mv['v']] = mv['J4']; W4n[mv['v']] = mv['W4']; ex['moved'] = mv
    # ---- the file: the original points (and the crotch caps), the cut triangles, the drivers + the skin bones
    # (a character's own springs, where theirs differ from Ronnie's: chars.json "soft", e.g. {"chest": [2.0, 0.3, 0.005]}
    # for a firm chest that a fast throw would otherwise swing into a fold)
    soft = {**SOFT, **C.get('soft', {})}
    import base64
    rig = {'v': 2, 'who': who, 'joints': J, 'drivers': ND, 'soft': soft, 'parts': sc['parts'], 'tpart': base64.b64encode(sc['tlab'].tobytes()).decode(),
           'bones': [{'name': b['name'], 'head': b['head'], 'tail': b['tail'], 'parent': b['parent']} for b in bones] +
                    [{'name': b['name'], 'head': [round(x, 5) for x in b['head']], 'parent': b['parent'], 'kind': b['kind'], 'c': b['c'], 'n': b['n'], **({'p': b['p']} if b['p'] else {})} for b in allb]}
    allbones = bones + [dict(name=b['name'], head=b['head'], tail=b['tail'], parent=b['parent']) for b in allb]
    # (a hem's normals: the way its triangles face (they were given the way out of the part's centre line, which is the
    # other way on most of them, so a hem that shows was lit as if from behind: dark))
    if ex is not None and (ex['copy'] == 5).any():
        Tt = T2.reshape(-1, 3); fn = np.cross(Pa[Tt[:, 1]] - Pa[Tt[:, 0]], Pa[Tt[:, 2]] - Pa[Tt[:, 0]])
        hp = np.zeros(len(Pa), bool); hp[len(P) + np.where(ex['copy'] == 5)[0]] = True; ht = hp[Tt].any(1)
        acc = np.zeros_like(Pa); np.add.at(acc, Tt[ht].reshape(-1), np.repeat(fn[ht], 3, 0))
        hv = np.where(hp)[0]; L = np.linalg.norm(acc[hv], axis=1); ok = L > 1e-12
        Na = Na.copy(); Na[hv[ok]] = acc[hv[ok]] / L[ok, None]; ex['N'] = Na[len(P):len(P) + len(ex['N'])].astype(ex['N'].dtype)
    if os.environ.get('NORMAL_DEBUG'):
        kd = np.concatenate([np.full(len(P), -1), ex['copy']]); Tt = T2.reshape(-1, 3)
        fn = np.cross(Pa[Tt[:, 1]] - Pa[Tt[:, 0]], Pa[Tt[:, 2]] - Pa[Tt[:, 0]]); dd = (fn * Na[Tt].mean(1)).sum(1); kt = kd[Tt].max(1)
        print('normals against winding, by kind:', {int(k): '%d/%d' % ((dd[kt == k] < 0).sum(), (kt == k).sum()) for k in np.unique(kt)})
    if os.environ.get('RIG_DUMP'):      # (for looking up tests/rig.test.mjs RIG_TRIS dumps: every point as made, its kind, the triangles)
        np.savez(os.environ['RIG_DUMP'], P=Pa, T=T2.reshape(-1, 3), kind=np.concatenate([np.full(len(P), -1), ex['copy']]), J4=J4n, W4=W4n, names=np.array([b['name'] for b in allbones]),
                 coarse=np.array([ix[b['name']] if i < ND else max(b['c'], key=lambda x: x[1])[0] for i, b in enumerate(bones + allb)]), tlab=sc['tlab'], parts=np.array(sc['parts']), n0=len(P), UV=np.concatenate([UV, ex['UV']]) if ex is not None else UV, zone=RC.ZONE if RC.ZONE is not None else np.zeros(len(P), bool))
    RC.write_glb(src, out, J4n, W4n, allbones, rig, cut=T2.reshape(-1), extra=ex, base=dict(P=P, N=N, UV=UV) if RC.SUB_LEN else None)
    print('bones: %d drivers + %d skin bones + %d tongue = %d' % (ND, K, len(tongue), ND + len(allb)))


if __name__ == '__main__':
    main()
