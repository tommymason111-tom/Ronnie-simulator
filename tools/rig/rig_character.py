# Rig a scanned character: a real humanoid skeleton (spine chain, twist bones, hands, fingers, feet, toes) with smooth
# automatic weights from Blender (bone heat), written into a copy of the character's own .glb as a skinned mesh.
#
#   pip install bpy            (Blender 5.3 as a Python module, cp313)
#   python3 tools/rig/rig_character.py ronnie            (writes chars.json's "out", e.g. assets/squad/ronnie_rig.glb)
#   python3 tools/rig/rig_character.py ronnie --measure  (prints the model's cross-sections, to place the joints)
#
# What it does (docs/characters/plan.md has the why):
#  1. reads the model's own .glb (positions, normals, UVs, textures: all kept exactly as they are, same vertex order)
#  2. welds a copy of the surface (texture seams split points that are really one: the weights must be one too)
#  3. builds the skeleton from chars.json's joints (game frame: metres, facing +Z, his left +X; Blender is Z-up)
#  4. Blender's automatic weights (bone heat: smooth falloff along the surface, nothing bleeding across a gap)
#  5. fixes the joints: the head rigid above the jaw (the face never bends), the middle finger its own bone (as the old
#     auto-skin had it, for the emotes), a few passes of weight smoothing between neighbouring bones only, four bones a
#     point at most, normalised
#  6. writes the weights onto the original points (by position) and saves a skinned .glb: JOINTS_0/WEIGHTS_0, a skin,
#     the joint nodes (a proper hierarchy, usable in any viewer), and the rig's description in the skin's extras
#     (bone names, heads, tails, the game's bone order) for js/rig.js.
# The bone order is the game's: the ragdoll's 11 parts first (ragdoll.js partDefs order), then the hand / finger / foot
# bones in the order ragdoll.js makes them, then the rig's own (spine, neck, twist bones, toes).
import json, math, os, struct, sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CFG = json.load(open(os.path.join(os.path.dirname(__file__), 'chars.json')))


def read_glb(path):
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    js = json.loads(b[20:20 + jl])
    o = 20 + jl
    bl = struct.unpack('<I', b[o:o + 4])[0]
    return js, bytearray(b[o + 8:o + 8 + bl])


def accessor(js, binb, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0)
    isz = np.dtype(dt).itemsize * n
    if stride and stride != isz:
        raw = np.frombuffer(bytes(binb[off:off + stride * a['count']]), dtype=np.uint8).reshape(a['count'], stride)[:, :isz]
        return np.frombuffer(raw.tobytes(), dtype=dt).reshape(a['count'], n)
    return np.frombuffer(bytes(binb[off:off + isz * a['count']]), dtype=dt).reshape(a['count'], n).copy()


def bones_for(J):
    m = lambda a, b: [(a[i] + b[i]) / 2 for i in range(3)]
    R = lambda p: [-p[0], p[1], p[2]]
    side = []
    for s, f in (('l', lambda p: p), ('r', R)):
        sh, el, wr, kn, tip = f(J['shoulder']), f(J['elbow']), f(J['wrist']), f(J['knuckle']), f(J['tip'])
        hip, knee, ank, ball, toe = f(J['hip']), f(J['knee']), f(J['ankle']), f(J['ball']), f(J['toe'])
        sc, acr = f(J['sternoclavicular']), f(J['acromion'])
        side.append(dict(s=s, sc=sc, acr=acr, sh=sh, el=el, wr=wr, kn=kn, tip=tip, hip=hip, knee=knee, ank=ank, ball=ball, toe=toe, ua=m(sh, el), fa=m(el, wr), th=m(hip, knee)))
    L, Rr = side
    B = [  # name, head, tail, parent, the ragdoll part it rides on (js/rig.js)
        ('hips', J['pelvis'], J['waist'], None),
        ('chest', J['spine2'], J['neck'], 'spine_02'),
        ('head', J['head'], J['top'], 'neck'),
        ('upperarm_l', L['ua'], L['el'], 'upperarm_twist_l'), ('forearm_l', L['fa'], L['wr'], 'forearm_twist_l'),
        ('upperarm_r', Rr['ua'], Rr['el'], 'upperarm_twist_r'), ('forearm_r', Rr['fa'], Rr['wr'], 'forearm_twist_r'),
        ('thigh_l', L['th'], L['knee'], 'thigh_twist_l'), ('shin_l', L['knee'], L['ank'], 'thigh_l'),
        ('thigh_r', Rr['th'], Rr['knee'], 'thigh_twist_r'), ('shin_r', Rr['knee'], Rr['ank'], 'thigh_r'),
        ('hand_l', L['wr'], L['kn'], 'forearm_l'), ('hand_r', Rr['wr'], Rr['kn'], 'forearm_r'),
        ('fingers_l', L['kn'], L['tip'], 'hand_l'), ('middle_l', L['kn'], L['tip'], 'hand_l'),
        ('fingers_r', Rr['kn'], Rr['tip'], 'hand_r'), ('middle_r', Rr['kn'], Rr['tip'], 'hand_r'),
        ('foot_l', L['ank'], L['ball'], 'shin_l'), ('foot_r', Rr['ank'], Rr['ball'], 'shin_r'),
        ('spine_01', J['waist'], J['spine1'], 'hips'), ('spine_02', J['spine1'], J['spine2'], 'spine_01'),
        ('neck', J['neck'], J['head'], 'chest'),
        ('upperarm_twist_l', L['sh'], L['ua'], 'chest'), ('upperarm_twist_r', Rr['sh'], Rr['ua'], 'chest'),
        ('forearm_twist_l', L['el'], L['fa'], 'upperarm_l'), ('forearm_twist_r', Rr['el'], Rr['fa'], 'upperarm_r'),
        ('thigh_twist_l', L['hip'], L['th'], 'hips'), ('thigh_twist_r', Rr['hip'], Rr['th'], 'hips'),
        ('toe_l', L['ball'], L['toe'], 'foot_l'), ('toe_r', Rr['ball'], Rr['toe'], 'foot_r'),
        # (the collarbones: the top of the shoulder and the trapezius ride with the chest, not the arm)
        ('clavicle_l', L['sc'], L['acr'], 'chest'), ('clavicle_r', Rr['sc'], Rr['acr'], 'chest'),
    ]
    return [dict(name=n, head=[float(v) for v in h], tail=[float(v) for v in t], parent=p) for n, h, t, p in B]


def hand_axes(Ph, Pf, J, s):
    """A hand's own axes (as ragdoll.js splitFingers finds them): along the fingers, across the knuckles (width: towards
    the thumb and the index finger) and the palm's facing (where the fingers curl to). From the hand's points Ph and its
    fingers' Pf (welded, game frame). Works whichever way the scan holds the hand: palm down (arms out), in towards the
    body (arms down) or forwards."""
    sx = 1 if s == 'l' else -1; f = lambda k: np.array(J[k], float) * [sx, 1, 1]
    wr, kn = f('wrist'), f('knuckle'); along = f('tip') - wr; along /= np.linalg.norm(along); L = (kn - wr) @ along
    # (across: the palm's widest spread square to the fingers, the palm being the hand between the wrist and the knuckles;
    # a thumb sticking out, or the cuff of a sleeve, would tilt a spread taken over the whole hand)
    t = (Ph - wr) @ along; pm = Ph[(t > 0.15 * L) & (t < 1.0 * L)]
    if len(pm) < 10: pm = Ph
    c = pm.mean(0); X = pm - c; X -= np.outer(X @ along, along); ev, V = np.linalg.eigh(X.T @ X); width = V[:, -1]
    width -= along * (width @ along); width /= np.linalg.norm(width)
    # (the thumb sticks out past the fingers on its side: +width is that side)
    ph, pf = pm @ width, Pf @ width
    if (ph.max() - pf.max()) < (pf.min() - ph.min()): width = -width
    palm = np.cross(along, width) * sx; palm /= np.linalg.norm(palm)
    return dict(c=c, along=along, width=width, palm=palm)


def middle_cut(P, T, J4, W4, names, J):
    """The middle finger comes away from the fingers either side of it past the knuckles (scanned fingers are joined up):
    the triangles joining it to them, past the knuckle along the hand, are left out. Returns the triangles kept."""
    keep = np.ones(len(T), bool)
    for s in ('l', 'r'):
        sx = 1 if s == 'l' else -1; md = names.index('middle_' + s); kn = np.array(J['knuckle'], float) * [sx, 1, 1]
        along = np.array(J['tip'], float) * [sx, 1, 1] - kn; along /= np.linalg.norm(along)
        ismid = (J4[:, 0] == md) & (W4[:, 0] > 0.5)
        past = (P - kn) @ along > 0.012
        tm = ismid[T]; tp = past[T].all(1)
        keep &= ~(tm.any(1) & ~tm.all(1) & tp)
    print('middle finger cut: %d triangles' % (~keep).sum())
    return keep


def measure(P):
    x, y, z = P.T
    print('arm (x: y-span z-span y z)')
    for X in np.arange(0.16, 0.92, 0.02):
        m = (np.abs(x - X) < 0.006) & (y > 1.15)
        if m.sum() > 4: print(f'  {X:.2f} {np.ptp(y[m]):.3f} {np.ptp(z[m]):.3f} {y[m].mean():.3f} {z[m].mean():.3f}')
    print('leg (y: x0 x1 z0 z1), left')
    for Y in np.arange(0.0, 1.0, 0.03):
        m = (np.abs(y - Y) < 0.006) & (x > 0.01)
        if m.sum() > 4: print(f'  {Y:.2f} {x[m].min():.3f} {x[m].max():.3f} {z[m].min():.3f} {z[m].max():.3f}')
    print('trunk (y: x0 x1 z0 z1)')
    for Y in np.arange(0.85, 1.82, 0.04):
        m = (np.abs(y - Y) < 0.006) & (np.abs(x) < 0.32)
        if m.sum() > 4: print(f'  {Y:.2f} {x[m].min():.3f} {x[m].max():.3f} {z[m].min():.3f} {z[m].max():.3f}')


SH_R, HIP_R, SH_PASSES = 0.14, 0.2, 100      # the smoothing round the shoulders and hips: its reach round the joint (m), and how far it spreads
ARMPIT = 0.13      # (how far below the shoulder joint that reaches)
TWIST_R = {'upperarm': 0.1, 'forearm': 0.08, 'thigh': 0.13}      # (and round where each twist bone hands over)


def is_tpose(J):
    """Arms out level (the first scans): the upper arm runs mostly along x."""
    d = np.array(J['elbow'], float) - np.array(J['shoulder'], float); return abs(d[0]) / np.linalg.norm(d) > 0.8


ARM_CHAIN = ('upperarm_twist_', 'upperarm_', 'forearm_twist_', 'forearm_', 'hand_', 'fingers_', 'middle_')


def arm_seam(M, e, names):
    """Edges (pairs of points) joining an arm's skin to the body's where the scan has them touching (arms_apart has told
    them apart): the arm's share of one end and the other differ by more than half."""
    AC = [i for i, nm in enumerate(names) if nm.startswith(ARM_CHAIN)]
    A = M[:, AC].sum(1) / np.maximum(1e-9, M.sum(1)); return np.abs(A[e[:, 0]] - A[e[:, 1]]) > 0.5


def contact_zone(W, tris, M, names, below=None):
    """Where the scan has an arm (or hand) touching the body (or thigh): arm skin and body skin (by heat's weights) within
    CONTACT of each other in space but more than GEO_MIN apart along the skin, then everything within ZONE_R of those.
    Only there is anything cut, relabelled or patched: a sleeve over an arm, an open jacket's front or an arm held clear
    of the side is left as heat weighted it (Dylan's polo sleeves were cut all round, Aidan's jacket patched all over)."""
    from scipy.spatial import cKDTree
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    AC = [i for i, nm in enumerate(names) if nm.startswith(ARM_CHAIN)]
    ash = M[:, AC].sum(1) / np.maximum(1e-9, M.sum(1)); arm = ash >= 0.5
    ia, ib = np.where(arm)[0], np.where(~arm)[0]; tb = cKDTree(W[ib])
    d0 = tb.query(W[ia], distance_upper_bound=CONTACT)[0]; cand = ia[np.isfinite(d0)]
    if below is not None: cand = cand[W[cand, 1] < below]      # (under the armpits: a collar lying on the shoulder is not an arm)
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]); el = np.linalg.norm(W[e[:, 0]] - W[e[:, 1]], axis=1) + 1e-7
    G = coo_matrix((np.concatenate([el, el]), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), shape=(len(W), len(W))).tocsr()
    hit = np.zeros(len(W), bool)
    for k in range(0, len(cand), 400):
        cs = cand[k:k + 400]; D = dijkstra(G, indices=cs, limit=GEO_MIN)
        for r, c in enumerate(cs):
            nb = ib[tb.query_ball_point(W[c], CONTACT)]; g = D[r, nb]
            far = nb[~np.isfinite(g) | ((GEO_RATIO > 0) & (g > GEO_ABS) & (g > GEO_RATIO * np.linalg.norm(W[nb] - W[c], axis=1)))]
            if below is not None: far = far[W[far, 1] < below]
            if len(far): hit[c] = True; hit[far] = True
    if not hit.any(): return np.zeros(len(W), bool)
    return cKDTree(W[hit]).query(W, distance_upper_bound=ZONE_R)[0] <= ZONE_R


def arms_apart(W, tris, M, bones, J, ix):
    """A scan with its arms down by its sides (or held in front): the arm lies against the side of the body (and the hand
    against the thigh), touching, so bone heat shares weights across where they touch, and the chest would go with the
    arm when it lifts (or the arm stay with the chest). Told apart by facing: within the arm's own thickness of its centre
    line, skin facing away from the line is the arm's, skin facing towards it is whatever it lies against. Arm skin gets
    the arm's bones only (heat's share between them kept), the rest loses the arm's bones (its other bones kept, or the
    chest / spine)."""
    a, b, c = W[tris[:, 0]], W[tris[:, 1]], W[tris[:, 2]]; fn = np.cross(b - a, c - a); N = np.zeros_like(W)
    for k in range(3): np.add.at(N, tris[:, k], fn)
    N /= np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
    names = [bb['name'] for bb in bones]
    Z = contact_zone(W, tris, M, names, below=J['shoulder'][1] - CUT_BELOW) if GEO else None
    if Z is not None: print('contact zone: %d of %d points' % (Z.sum(), len(Z)))
    for s, sx in (('l', 1), ('r', -1)):
        f = lambda k: np.array(J[k], float) * [sx, 1, 1]
        pts = [f('shoulder'), f('elbow'), f('wrist'), f('tip')]
        # (the nearest point on the arm's centre line, how far along it (metres from the shoulder), and the facing)
        best = np.full(len(W), 9.0); rad = np.zeros_like(W); along = np.zeros(len(W)); acc = 0.0
        for p0, p1 in zip(pts[:-1], pts[1:]):
            d = p1 - p0; L = np.linalg.norm(d); t = np.clip((W - p0) @ d / (L * L), 0, 1); q = p0 + t[:, None] * d
            r = W - q; rl = np.linalg.norm(r, axis=1); m = rl < best
            best[m] = rl[m]; rad[m] = r[m]; along[m] = acc + t[m] * L; acc += L
        facing = np.einsum('ij,ij->i', N, rad) / np.maximum(1e-9, best)
        # (the arm's thickness along it: how far its outward-facing skin is from the line, in 3 cm steps)
        # (skin past the finger tips, the thigh below a hand, says nothing of the arm's thickness: it's only near if close)
        past = along > acc - 1e-6
        out = (facing > 0.7) & (best < 0.16) & ~past
        thick = np.full(len(W), 0.06)
        for t0 in np.arange(0, acc, 0.03):
            sl = out & (np.abs(along - t0 - 0.015) < 0.03)
            if sl.sum() > 8: thick[np.abs(along - t0 - 0.015) < 0.015] = np.percentile(best[sl], 80)
        near = (best < thick * 1.25 + 0.01) & (~past | (best < 0.03))
        # (from just below the shoulder: the top of the shoulder is heat's and the shoulder smoothing's)
        below = along > 0.07
        arm = near & below & (facing > 0.15)
        notarm = near & below & (facing < -0.15)
        if GEO and Z is not None: arm &= Z; notarm &= Z
        # (and anything further from the line than the arm's skin, below the armpit: heat leaks the hand's bones well
        # down the thigh it touches, the arm's down the side)
        # (by what heat gave it mostly: a hand or a thumb wider than the arm's skin round it stays the arm's)
        AC = [ix[p + s] for p in ARM_CHAIN if p + s in ix]
        far = ~near & (W[:, 1] < f('shoulder')[1] - 0.15) & (best < 0.3); ash = M[:, AC].sum(1) / np.maximum(1e-9, M.sum(1))
        notarm |= far & ((ash < 0.5) | (best > 2 * (thick * 1.25 + 0.01))); arm |= far & ~notarm & (ash >= 0.5) & (ash < 1)
        # (and skin on the body's side of the arm, half again the arm's thickness from its line, above the wrist: the back of
        # Harry's waist behind his forearm, which heat gave the forearm)
        if SIDE_FAR:
            wr_al = np.linalg.norm(pts[1] - pts[0]) + np.linalg.norm(pts[2] - pts[1])
            inside_ = (W[:, 0] - (W - rad)[:, 0]) * sx < 0
            sf = far & inside_ & (along < wr_al - 0.02) & (best > SIDE_FAR * (thick * 1.25 + 0.01))
            notarm |= sf; arm &= ~sf
        # (and the trunk's own skin, inside the shoulder's width, clear of the arm, below the armpit: heat gave the back of
        # Harry's back behind the armpit to the upper arm, dragged into a fold as the arm came forward to eat)
        if TRUNK_OWN:
            trunk = (~near | (np.abs(facing) < TRUNK_FACE)) & (W[:, 1] < f('shoulder')[1] - TRUNK_BELOW) & (W[:, 1] > J['hip'][1]) & (W[:, 0] * sx < f('shoulder')[0] * sx - TRUNK_IN) & (N[:, 2] < -TRUNK_BACK) & (W[:, 2] < f('shoulder')[2] - 0.06)
            notarm |= trunk; arm &= ~trunk
        AC = [ix[p + s] for p in ARM_CHAIN if p + s in ix]
        other = np.setdiff1d(np.arange(M.shape[1]), AC)
        # arm skin: the arm's bones only
        w = M[arm][:, AC]; ws = w.sum(1)
        lost = ws < 1e-6
        if lost.any():      # (no arm weight at all from heat: the nearest of the arm's bones)
            li = np.where(arm)[0][lost]; segs = [(ix['upperarm_twist_' + s], 0, 1), (ix['forearm_' + s], 1, 2), (ix['hand_' + s], 2, 3)]
            for v in li:
                ds = [np.linalg.norm(W[v] - (pts[i0] + np.clip((W[v] - pts[i0]) @ (pts[i1] - pts[i0]) / np.sum((pts[i1] - pts[i0]) ** 2), 0, 1) * (pts[i1] - pts[i0]))) for _, i0, i1 in segs]
                M[v] = 0; M[v, segs[int(np.argmin(ds))][0]] = 1
        ai = np.where(arm)[0][~lost]
        M[np.ix_(ai, other)] = 0
        # the side of the body (or the thigh) it lies against: never the arm's bones (but skin round the hand that heat
        # gave the arm alone is the hand's: its centre line is too close to its own skin to tell which way that faces)
        wra = np.linalg.norm(pts[1] - pts[0]) + np.linalg.norm(pts[2] - pts[1])
        notarm &= ~(near & (along > wra - 0.02) & (M[:, other].sum(1) < 1e-6))
        ni = np.where(notarm)[0]; w = M[np.ix_(ni, AC)].sum(1); M[np.ix_(ni, AC)] = 0
        rest = M[ni].sum(1); gone = rest < 1e-6
        u = np.clip((W[ni, 1] - (J['spine2'][1] - 0.08)) / 0.16, 0, 1); u = u * u * (3 - 2 * u)
        M[ni[gone], ix['chest']] = u[gone]; M[ni[gone], ix['spine_02']] = 1 - u[gone]
        # (below the hips, a thigh: heat gave skin on the thigh well below the hand the hand's bones alone)
        lg = ni[gone & (W[ni, 1] < J['hip'][1])]; M[lg] = 0; M[lg, ix['thigh_l']] = W[lg, 0] > 0; M[lg, ix['thigh_r']] = W[lg, 0] <= 0
        print('arms apart (%s): %d points the arm\'s, %d the body\'s beside it' % (s, arm.sum(), notarm.sum()))
    M /= np.maximum(1e-9, M.sum(1, keepdims=True))
    return Z


def weights(P, idx, bones, J):
    """Bone-heat weights on the welded surface. P: (n,3) game frame, idx: triangles. Returns (n,4) joints, (n,4) weights."""
    import bpy, bmesh
    from mathutils import Vector
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    key = np.round(P * 1e5).astype(np.int64)
    uniq, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    W = np.zeros((len(uniq), 3)); W[inv] = P
    tris = inv[idx.reshape(-1, 3)]
    tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
    bl = lambda p: (p[0], -p[2], p[1])                     # game (Y up, +Z forward) -> Blender (Z up, -Y forward)
    me = bpy.data.meshes.new('body'); me.from_pydata([bl(p) for p in W], [], [tuple(int(i) for i in t) for t in tris]); me.update()
    ob = bpy.data.objects.new('body', me); bpy.context.scene.collection.objects.link(ob)
    # (scratch: a scan in many overlapping shells defeats bone heat: weigh a closed voxel copy, carry its weights back)
    _orig_me = me
    import os as _os
    _vx = float(_os.environ.get('RS_VOXEL', '0'))
    if _vx > 0:
        bpy.context.view_layer.objects.active = ob; ob.select_set(True)
        md = ob.modifiers.new('rm', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = _vx; md.adaptivity = 0
        bpy.ops.object.modifier_apply(modifier='rm'); me = ob.data; ob.select_set(False)
        print('voxel proxy: %d points' % len(me.vertices))
    arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; ao.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for b in bones:
        e = arm.edit_bones.new(b['name']); e.head = Vector(bl(b['head'])); e.tail = Vector(bl(b['tail']))
        e.use_deform = b['name'] not in ('middle_l', 'middle_r')   # (split off the fingers afterwards)
        eb[b['name']] = e
    for b in bones:
        if b['parent']: eb[b['name']].parent = eb[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active = ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    if _os.environ.get('RS_SAVE'): bpy.ops.wm.save_as_mainfile(filepath=_os.environ['RS_SAVE'])
    names = [b['name'] for b in bones]; ix = {n: i for i, n in enumerate(names)}
    n = len(W); M = np.zeros((n, len(names)))
    if _vx > 0:
        Mp = np.zeros((len(me.vertices), len(names)))
        for v in me.vertices:
            for g in v.groups:
                nm = ob.vertex_groups[g.group].name
                if nm in ix: Mp[v.index, ix[nm]] = g.weight
        PP = np.array([(v.co.x, v.co.z, -v.co.y) for v in me.vertices])
        from scipy.spatial import cKDTree
        d, k = cKDTree(PP).query(W, k=4); w = 1.0 / np.maximum(d, 1e-5) ** 2; w /= w.sum(1, keepdims=True)
        M = (Mp[k] * w[:, :, None]).sum(1)
    else:
      for v in me.vertices:
        for g in v.groups:
            nm = ob.vertex_groups[g.group].name
            if nm in ix: M[v.index, ix[nm]] = g.weight
    unweighted = int((M.sum(1) < 1e-6).sum())
    print('heat weights: %d points, %d with no weight' % (n, unweighted))
    # points heat missed (inside folds): the nearest bone segment
    seg = lambda p, a, b: np.linalg.norm(p - (a + np.clip(((p - a) @ (b - a)) / max(1e-9, (b - a) @ (b - a)), 0, 1)[:, None] * (b - a)), axis=1)
    if unweighted:
        miss = np.where(M.sum(1) < 1e-6)[0]
        D = np.stack([seg(W[miss], np.array(b['head']), np.array(b['tail'])) if b['name'] not in ('middle_l', 'middle_r') else np.full(len(miss), 9.0) for b in bones], 1)
        M[miss, D.argmin(1)] = 1
    # neighbours on the welded surface
    nb = [set() for _ in range(n)]
    for a, b, c in tris: nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
    par = {b['name']: b['parent'] for b in bones}
    adj = np.eye(len(names), dtype=bool)
    for nm, p in par.items():
        if p: adj[ix[nm], ix[p]] = adj[ix[p], ix[nm]] = True
    if os.environ.get('W_DEBUG'): np.save(os.environ['W_DEBUG'] + '_heat.npy', M); np.save(os.environ['W_DEBUG'] + '_W.npy', W); np.save(os.environ['W_DEBUG'] + '_T.npy', tris)
    # a few passes of smoothing, only between bones that are joined (never across a gap: an arm and the side of the chest)
    for it in range(3):
        M2 = M.copy()
        for v in range(n):
            main = M[v].argmax(); acc = M[v].copy(); k = 1
            for q in nb[v]:
                acc += M[q] * adj[main]; k += 1
            M2[v] = acc / max(1e-9, acc.sum())
        M = M2
    # the thighs never own the belly, the hips or the buttocks: above the crease where the leg meets the body
    # (lower at the back, under the buttocks) their share goes to the hips
    hp = ix['hips']; hipY = J['hip'][1]; hz = J['hip'][2]
    for s in ('l', 'r'):
        for nm in ('thigh_twist_' + s, 'thigh_' + s):
            k = ix[nm]; back = np.clip(-(W[:, 2] - hz) / 0.15, 0, 1); front = np.clip((W[:, 2] - hz) / 0.15, 0, 1)
            yc = hipY - 0.02 - 0.10 * back - 0.03 * front
            f = np.clip((yc + 0.06 - W[:, 1]) / 0.12, 0, 1); f = f * f * (3 - 2 * f)
            take = M[:, k] * (1 - f); M[:, k] -= take; M[:, hp] += take
    # the arms never own the side of the chest below the armpit (they used to swing it down with them): in from the
    # armpit their share goes to the chest (or the spine below it)
    shX, shY = abs(J['shoulder'][0]), J['shoulder'][1]; apX = shX + 0.045
    T_POSE = is_tpose(J)
    if os.environ.get('W_DEBUG'): np.save(os.environ['W_DEBUG'] + '_smooth3.npy', M); np.save(os.environ['W_DEBUG'] + '_W.npy', W); np.save(os.environ['W_DEBUG'] + '_T.npy', tris)
    global ZONE
    ZONE = None
    if not T_POSE:
        ZZ = arms_apart(W, tris, M, bones, J, ix)
        if ZZ is not None: ZONE = ZZ[inv]
    # arms down: nor the back and front of the chest in from the arm (the shoulder blade's skin, the chest's): the arm's
    # heat reached them over the skin, and they swung with it (the back's skin folded at the spine as an arm came forward)
    if not T_POSE and MED_X:
        ax = np.abs(W[:, 0]); f = np.clip((ax - MED_X0 * shX) / ((MED_X - MED_X0) * shX), 0, 1); f = f * f * (3 - 2 * f)
        low = np.clip((shY - MED_Y - W[:, 1]) / 0.05, 0, 1); keep = 1 - low * (1 - f)
        u = np.clip((W[:, 1] - (J['spine2'][1] - 0.08)) / 0.16, 0, 1); u = u * u * (3 - 2 * u)
        for k in [ix[nm] for nm in names if nm.startswith(ARM_CHAIN)]:
            take = M[:, k] * (1 - keep); M[:, k] -= take; M[:, ix['chest']] += take * u; M[:, ix['spine_02']] += take * (1 - u)
    for s in (('l', 'r') if T_POSE else ()):
        for nm in ('upperarm_twist_' + s, 'upperarm_' + s):
            k = ix[nm]; ax = np.abs(W[:, 0])
            f = np.clip((ax - (apX - 0.03)) / 0.05, 0, 1); f = f * f * (3 - 2 * f)
            low = np.clip((shY - 0.02 - W[:, 1]) / 0.05, 0, 1)
            keep = 1 - low * (1 - f)
            take = M[:, k] * (1 - keep); M[:, k] -= take
            u = np.clip((W[:, 1] - (J['spine2'][1] - 0.08)) / 0.16, 0, 1); u = u * u * (3 - 2 * u)      # (chest above, the spine below: blended)
            M[:, ix['chest']] += take * u; M[:, ix['spine_02']] += take * (1 - u)
    # the shoulders: lowering an arm from the T-pose turns it 80 degrees about the shoulder joint, and the heat weights
    # hand the top of the shoulder from the collarbone to the arm over a centimetre or two (a few points on a dense scan):
    # the sleeve's top tore open there. Smoothed over a hand's width round each shoulder joint instead (along the surface,
    # so never across to the side of the chest), fading out at the edge of that patch: the turn spreads over the shoulder
    # the seam joining the legs of the shorts below the crotch (scanned touching): found once the weights are settled
    # (each point on one leg or the other), and never smoothed across from here on (it's cut, and each leg capped: crotch_caps)
    # (TPOSE_LOW: T-posed, nothing further than this under the shoulder joint, in from the elbow, is the arm's: an open
    # shirt's side flaring out under the arm (Tommy's) took the arm's weight down to the waist, and the arm coming down
    # pulled it inside out)
    if T_POSE and TPOSE_LOW:
        f = np.clip(((shY - TPOSE_LOW) - W[:, 1]) / 0.04, 0, 1); f = f * f * (3 - 2 * f); f[np.abs(W[:, 0]) > abs(J['elbow'][0])] = 0
        u = np.clip((W[:, 1] - (J['spine2'][1] - 0.08)) / 0.16, 0, 1); u = u * u * (3 - 2 * u)
        for k in [ix[nm] for nm in names if nm.startswith(ARM_CHAIN)]:
            take = M[:, k] * f; M[:, k] -= take; M[:, ix['chest']] += take * u; M[:, ix['spine_02']] += take * (1 - u)
    side = np.array([(1 if nm.endswith('_l') else -1) if nm.split('_')[0] in ('thigh', 'shin', 'foot', 'toe') else 0 for nm in names], float)
    legside = (M @ side) / np.maximum(1e-9, M.sum(1)); tl = legside[tris]
    seam = (tl.max(1) > 0.6) & (tl.min(1) < -0.6); stris = tris[~seam]
    e = np.concatenate([stris[:, [0, 1]], stris[:, [1, 2]], stris[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    if not T_POSE: e = e[~(arm_seam(M, e, names) & ((W[e, 1] < shY - CUT_BELOW).all(1) if SEAM_TOP > 1 else True))]     # (arms down: never smoothed across where the arm touches the body)
    cnt = np.bincount(e[:, 0], minlength=n).astype(float)
    sw = np.zeros(n)
    for sx in (1, -1):
        sj = np.array([sx * shX, shY, J['shoulder'][2]]); d = np.linalg.norm(W - sj, axis=1)
        k = np.clip((SH_R - d) / (SH_R * 0.45), 0, 1); k = k * k * (3 - 2 * k)
        k *= np.clip((W[:, 1] - (shY - ARMPIT)) / 0.04, 0, 1)       # (down into the armpit, no further)
        sw = np.maximum(sw, k)
    # (and the same round the hips, down the shorts: a leg swinging forward or turning out sheared the front of them)
    for sx in (1, -1):
        hj = np.array([sx * abs(J['hip'][0]), J['hip'][1], J['hip'][2]]); d = np.linalg.norm(W - hj, axis=1)
        k = np.clip((HIP_R - d) / (HIP_R * 0.45), 0, 1); sw = np.maximum(sw, k * k * (3 - 2 * k))
    # (and where each twist bone hands over to its limb, half-way down the upper arm, the forearm and the thigh: a turned
    # wrist or a planted foot under a turning body twisted the limb in one step there)
    for bb in bones:
        if '_twist_' not in bb['name']: continue
        R = TWIST_R[bb['name'].split('_')[0]]; d = np.linalg.norm(W - np.array(bb['tail']), axis=1)
        k = np.clip((R - d) / (R * 0.45), 0, 1); sw = np.maximum(sw, k * k * (3 - 2 * k))
    on = np.where(sw > 0)[0]; slot = np.full(n, -1); slot[on] = np.arange(len(on))
    eo = e[slot[e[:, 0]] >= 0]; to = slot[eo[:, 0]]
    for it in range(SH_PASSES):
        S = np.zeros((len(on), M.shape[1])); np.add.at(S, to, M[eo[:, 1]])
        avg = (M[on] + S) / (1 + cnt[on])[:, None]
        M[on] += sw[on, None] * (avg - M[on])
    M /= np.maximum(1e-9, M.sum(1, keepdims=True))
    # the head is rigid above the jaw: the face never bends (a short band across the neck blends with the neck bone)
    # (FA_ABOVE: the forearm never owns the upper arm further up it than this from the elbow. The smoothing goes a
    # triangle a pass, and on a scan with big triangles down the sleeve (Aidan's: 6-17cm) it carried a sixth of the
    # forearm up to the shoulder: the back of the upper arm folded in as the elbow bent)
    if FA_ABOVE:
        for s, sx in (('l', 1), ('r', -1)):
            sh, el = np.array([sx * J['shoulder'][0], *J['shoulder'][1:]]), np.array([sx * J['elbow'][0], *J['elbow'][1:]])
            u = (el - sh) / np.linalg.norm(el - sh); d = -((W - el) @ u)
            keep = np.clip(1 - d / FA_ABOVE, 0, 1); keep = keep * keep * (3 - 2 * keep); keep[W[:, 0] * sx < 0.02] = 1
            for nm in ('forearm_' + s, 'forearm_twist_' + s, 'hand_' + s):
                k = ix[nm]; take = M[:, k] * (1 - keep); M[:, k] -= take; M[:, ix['upperarm_' + s]] += take
    hd, nk = ix['head'], ix['neck']
    hy = J['head'][1]; hz = J['head'][2]
    r = np.hypot(W[:, 0], W[:, 2] - hz)
    inhead = (r < 0.15) & (np.abs(W[:, 0]) < 0.15)
    hi = hy + 0.035; lo = hy - 0.02
    top = inhead & (W[:, 1] >= hi)
    M[top] = 0; M[top, hd] = 1
    band = inhead & (W[:, 1] > lo) & (W[:, 1] < hi) & (M[:, hd] + M[:, nk] > 0.5)
    t = (W[band, 1] - lo) / (hi - lo); t = t * t * (3 - 2 * t)
    M[band] = 0; M[band, hd] = t; M[band, nk] = 1 - t
    # the middle finger: its own bone (the old auto-skin's split, ragdoll.js splitFingers): across the hand from the
    # little finger (0) to the index (1), 0.5..0.73 is the middle finger, past the knuckles. "Across" is the hand's own
    # width (hand_axes): a palm turned down (a T-pose), towards the body (arms down) or forwards all split the same way
    for s in ('l', 'r'):
        f, md, hb = ix['fingers_' + s], ix['middle_' + s], ix['hand_' + s]
        fing = np.where(M[:, f] > 0.02)[0]
        if not len(fing): continue
        ax = hand_axes(W[np.where(M[:, hb] + M[:, f] > 0.5)[0]], W[fing], J, s)
        wz = (W[fing] - ax['c']) @ ax['width']; z0, z1 = wz.min(), wz.max(); un = (wz - z0) / max(1e-6, z1 - z0)
        mid = fing[(un > 0.5) & (un < 0.73)]
        M[mid, md] = M[mid, f]; M[mid, f] = 0
    if os.environ.get('W_DEBUG'): np.save(os.environ['W_DEBUG'] + '_final.npy', M); np.save(os.environ['W_DEBUG'] + '_W.npy', W); np.save(os.environ['W_DEBUG'] + '_T.npy', tris)
    # four bones a point, normalised
    J4 = np.argsort(-M, 1)[:, :4]; W4 = np.take_along_axis(M, J4, 1); W4[W4 < 0.01] = 0
    W4 /= W4.sum(1, keepdims=True)
    return J4[inv], W4[inv], legside[inv], inv


def crotch_caps(P, N, UV, T, J4, W4, names, inv, sc):
    """The legs of a broad body's shorts touch in the scan and were scanned as one: a seam of triangles joins the left
    leg to the right below the crotch, and a step pulled it into a sheet between the legs (dark, stretched). The seam is
    cut, and each leg's opening closed with a cap of its own (a fan from its middle), carried by that leg.
    Returns (triangles kept: bool per T row, new points: P, N, UV, J4, W4, new triangles in the extended numbering)."""
    t = sc[T]      # (which leg each point is on, from the heat weights before any smoothing)
    web = (t.max(1) > 0.6) & (t.min(1) < -0.6)
    keep = ~web
    if not web.any(): return keep, None
    key = lambda a, b: (a, b) if a < b else (b, a)
    gone = {key(inv[x], inv[y]) for tr in T[web] for x, y in ((tr[0], tr[1]), (tr[1], tr[2]), (tr[2], tr[0]))}
    count = {}
    for tr in T[keep]:
        for x, y in ((tr[0], tr[1]), (tr[1], tr[2]), (tr[2], tr[0])):
            k = key(inv[x], inv[y]); count[k] = count.get(k, 0) + 1
    # the opening's edges, each as its kept triangle runs (so the cap, running the other way, faces out with it)
    nxt = {}
    for tr in T[keep]:
        for x, y in ((tr[0], tr[1]), (tr[1], tr[2]), (tr[2], tr[0])):
            k = key(inv[x], inv[y])
            if k in gone and count[k] == 1: nxt.setdefault(inv[x], []).append((x, y))
    n0 = len(P); NP, NN, NUV, NJ, NW, tris = [], [], [], [], [], []
    def cap_one(loop):      # a fan from the middle of an open run of edges, closed across its two ends
            vs = np.array([x for x, _ in loop] + [loop[-1][1]]); c = P[vs].mean(0)
            m = np.zeros(len(names)); np.add.at(m, J4[vs].reshape(-1), W4[vs].reshape(-1)); j4 = np.argsort(-m)[:4]; w4 = m[j4] / max(1e-9, m[j4].sum())
            ring = loop + [(loop[-1][1], loop[0][0])]
            nrm = np.zeros(3)
            for x, y in ring: nrm += np.cross(P[x] - P[y], c - P[y])
            nrm /= max(1e-9, np.linalg.norm(nrm))
            near = vs[np.argmin(np.linalg.norm(P[vs] - c, axis=1))]
            vi = n0 + len(NP); NP.append(c); NN.append(nrm); NUV.append(UV[near]); NJ.append(j4); NW.append(w4)
            for x, y in ring: tris.append((y, x, vi))
    seen = set()
    for start in list(nxt):
        for e0 in nxt[start]:
            if e0 in seen: continue
            loop, e = [], e0
            while e not in seen:
                seen.add(e); loop.append(e)
                cand = [c for c in nxt.get(inv[e[1]], []) if c not in seen]
                if not cand: break
                e = cand[0]
            if len(loop) < 3: continue
            # (one opening runs round both legs: split it where it crosses from one leg to the other, a cap each)
            lab = np.sign([sc[x] + sc[y] for x, y in loop]); L = len(loop)
            lab = np.array([np.sign(lab[[(i + d) % L for d in range(-3, 4)]].sum()) or lab[i] for i in range(L)])
            ch = [i for i in range(L) if lab[i] != lab[i - 1]]
            if ch: loop = loop[ch[0]:] + loop[:ch[0]]; lab = np.concatenate([lab[ch[0]:], lab[:ch[0]]])
            runs, cur = [], [loop[0]]
            for i in range(1, L):
                if lab[i] == lab[i - 1]: cur.append(loop[i])
                else: runs.append(cur); cur = [loop[i]]
            runs.append(cur)
            for run in runs:
                if len(run) >= 3: cap_one(run)
    print('crotch: %d seam triangles cut, %d openings capped with %d triangles' % (web.sum(), len(NP), len(tris)))
    return keep, dict(P=np.array(NP, np.float32), N=np.array(NN, np.float32), UV=np.array(NUV, np.float32), J4=np.array(NJ), W4=np.array(NW), tris=np.array(tris, np.int64))


CUT_BELOW = 0.05       # (m below the shoulder joint: arm_caps cuts where the arm met the side from here down)


def arm_caps(P, N, UV, T, J4, W4, names, J):
    """Arms down (or forwards): the scan has the arm pressed against the side (and the hand against the thigh), joined by
    triangles from the arm's skin to the body's. Lifting the arm pulled them into a sheet. They're cut, from just below
    the armpit down (above that the skin stretches with the arm), and each side is closed by fill_patches. (Put back,
    once carried by the body and once by the arm, as the old body does with the body's share, ragdoll.js capCuts, they
    stood off each side like fins once apart, their inside showing.) Returns the triangles kept, like crotch_caps."""
    keep = np.ones(len(T), bool)
    if is_tpose(J): return keep, None
    AC = np.array([nm.startswith(ARM_CHAIN) for nm in names] + [False])
    A = (W4 * AC[J4]).sum(1)
    t = A[T]; web = (t.max(1) - t.min(1) > 0.5) & (P[T].mean(1)[:, 1] < J['shoulder'][1] - CUT_BELOW)
    if GEO and ZONE is not None: web &= ZONE[T].any(1)
    print('arm caps: %d triangles where the arms touch the body cut' % web.sum())
    return ~web, None


# Arms down: the settings of the join between arm and side (each can be set from the environment to try another value)
E = lambda k, d: type(d)(os.environ.get(k, d))
PATCH_DEPTH = E('PATCH_DEPTH', 1)        # a patch cell's depth from the skin round it (0: its row's curve)
FLAPS = E('FLAPS', 1)                    # drop the strips of skin left standing over a patch (not facing out)
PATCH_EDGE = E('PATCH_EDGE', 1)          # the side's patch comes up to an edge that stands out (a lip) ...
LIP_BELOW = E('LIP_BELOW', 0.12)         # ... this far below the shoulder joint and lower (the armpit tore above)
ARM_FLAPS = E('ARM_FLAPS', 'all') or None    # the arm's flaps too ('all'), only those joined to the side ('mix')
TPOSE_LOW = E('TPOSE_LOW', 0.0)          # T-posed: no arm's weight this far under the shoulder joint and lower, in from the elbow (m; 0: none)
FA_ABOVE = E('FA_ABOVE', 0.0)            # the forearm's weight gone this far up the upper arm from the elbow (m; 0: as heat and smoothing left it)
SEAM_TOP = E('SEAM_TOP', 0)              # arms down, the arm's skin kept apart from the side's: everywhere (0), or only from CUT_BELOW
                                         # down, in the skin bones' weights (1: the top of the shoulder never touched), and the smoothing (2:
                                         # a step left in the weights over the shoulder tore there as the arm crossed the chest: Lewis's
                                         # fall, Harry's eat)
HEMS = E('HEMS', 0.025)                  # the edges the cuts opened turned under by this much (m; 0: none)
SUB_LEN = E('SUB_LEN', 0.0)              # big scan triangles across a bend split while longer than this (m; 0: none)
SUB_DW = E('SUB_DW', 0.25)               # ...where their corners' drivers differ by this much (half the weights' L1 gap)
HEM_PARTS = E('HEM_PARTS', 'all')        # whose edges: 'all', 'body', 'arm'
FINGER_HEM = E('FINGER_HEM', 0.004)      # the fingers' sides the middle finger's cut opened, turned under (m)
TRUNK_OWN = E('TRUNK_OWN', 1)            # the back behind the armpit is the trunk's, not the arm's ...
TRUNK_BELOW, TRUNK_IN, TRUNK_BACK, TRUNK_FACE = E('TRUNK_BELOW', 0.07), E('TRUNK_IN', 0.03), E('TRUNK_BACK', 0.35), E('TRUNK_FACE', 0.3)
SIDE_FAR = E('SIDE_FAR', 1.0)            # skin on the body's side of the arm, this x the arm's reach from its line: the side's
RAD_IN = E('RAD_IN', 0.985)              # a patch tucked this far under the skin (of its radius)
ARM_KEYS = tuple(E('ARM_KEYS', 'shoulder,elbow,wrist').split(','))      # the arm's patch, along these joints
CONTACT = E('CONTACT', 0.04)             # arm and body skin closer than this (m) is where they touched in the scan ...
ZONE_R = E('ZONE_R', 0.05)               # ... and a patch fills only an opening within this (m) of it (0: any opening)
GEO = E('GEO', 1)                        # arms down: only where arm and body really touched (close in space, far apart along the skin)
GEO_MIN = E('GEO_MIN', 0.08)             # ... that far apart along the skin (m) at least
GEO_RATIO = E('GEO_RATIO', 1.6)          # ... or (a crease the scan joined across) this many times further along the skin than across
GEO_ABS = E('GEO_ABS', 0.025)            # ... and at least this far (m)
MED_X0, MED_X = E('MED_X0', 0.5), E('MED_X', 0.7)      # arms down: no arm's weight on the chest's back or front in from this much of the shoulder's x (blended out to MED_X; 0: none)
MED_Y = E('MED_Y', 0.02)                 # ...from this far under the shoulder's height down (m; a hunched scan's upper back: less)
CORE = E('CORE', 0.8)                   # a closed core inside the body's middle, this far out (of its skin's radius), facing out (0: none)
CORE_TOP = E('CORE_TOP', -0.06)          # ... up to this far below the shoulder joint (m; less than 0: above it)
SIDES_TOP = E('SIDES_TOP', 0.07)         # the sides' patches up to this far above the shoulder joint (m; an open collar under the chin
                                         # (Aidan's) read as an opening there, the patch over it white spikes up the neck)
UV_PROJ = E('UV_PROJ', 1)                # a patch point's picture from the nearest place on its part's skin before the cuts (0: its nearest point's)
UNDER_TAGS = (E('UNDER_TAGS', 'sides') or '').split(',')      # ... for these patches (sides, arm, thigh)
UNDER = E('UNDER', 0.004)                # a patch's point kept this far (m) under any skin facing out over it (0: not looked for)
BACK = E('BACK', 0.002)                  # each patch backed by its own skin this far (m) under it, facing in: a patch left standing in the air shows skin from behind, never its inside (0: none)
CLAMP_ARM = E('CLAMP_ARM', 0.9)          # the side's patch kept out of the arm (a capsule round its centre line this many times its skin's median radius)
T_ALL = None                             # (the scan's triangles before any cut: set by all_cuts, read by fill_patches for the patches' pictures)
ZONE = None                              # (per scan point: in that zone; set by weights(), read by arm_caps and fill_patches)


def islands(T, n):
    """The texture's islands: the scan's triangles joined where they share a point (its points are split along the
    texture's seams). (per triangle, per point (-1: in none))"""
    from scipy.sparse import coo_matrix as _coo
    from scipy.sparse.csgraph import connected_components as _cc
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]]); g = _coo((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n))
    k, lab = _cc(g, directed=False); used = np.zeros(n, bool); used[T.reshape(-1)] = True
    return lab[T[:, 0]], np.where(used, lab, -1)


def uv_on(P, UV, tris, p, k=16):
    """The texture at the place on the triangles tris (of P) nearest p (a projection, clamped into the nearest of
    the k triangles nearest it): (uv, which of tris)."""
    from scipy.spatial import cKDTree
    kd = uv_on.kd.get(id(tris))
    if kd is None: kd = uv_on.kd[id(tris)] = cKDTree(P[tris].mean(1))
    sel = np.atleast_1d(kd.query(p, k=min(k, len(tris)))[1]); t3 = tris[sel]; a, b, c = P[t3[:, 0]].astype(float), P[t3[:, 1]].astype(float), P[t3[:, 2]].astype(float)
    v0, v1, v2 = b - a, c - a, p - a; d00, d01, d11 = (v0 * v0).sum(1), (v0 * v1).sum(1), (v1 * v1).sum(1); d20, d21 = (v2 * v0).sum(1), (v2 * v1).sum(1)
    den = np.maximum(1e-12, d00 * d11 - d01 * d01); v = (d11 * d20 - d01 * d21) / den; w = (d00 * d21 - d01 * d20) / den; u = 1 - v - w
    bw = np.clip(np.stack([u, v, w], 1), 0, None); bw /= np.maximum(1e-12, bw.sum(1, keepdims=True))
    q = bw[:, :1] * a + bw[:, 1:2] * b + bw[:, 2:] * c; i = np.argmin(np.linalg.norm(q - p, axis=1))
    return bw[i] @ UV[t3[i]].astype(float), sel[i]
uv_on.kd = {}


def fill_patches(P, N, UV, T, J4, W4, names, J, inv):
    """Arms down: where the arm was pressed against the side the scan has no skin on either (round Harry's right arm
    nothing faces the body over 60 degrees), so once the arm comes away from the side (the clips hold it further out
    than the scan) each is open there. Each is rebuilt from its own skin round the opening: the arm's skin laid out
    round its centre line (along it x round it), the side's round the body's middle (up x round), a cell empty of
    skin among cells with skin round it is the opening, filled by a grid at the radius its row's skin has either side
    (a smooth curve round), a cell over the edge of it, tucked just under the skin, so no edge shows. Each new point is
    carried as the nearest point of that part's own skin (src: its weights, also detail.py's skin weights).
    T: the triangles kept (whole parts). Returns the new points (P, N, UV, J4, W4, src, tris in the extended
    numbering, from len(P)) or None."""
    if is_tpose(J): return None
    AC = np.array([nm.startswith(ARM_CHAIN) for nm in names]); A = (W4 * AC[J4]).sum(1)
    tri_arm = (A[T] >= 0.5).all(1); tri_body = (A[T] < 0.5).all(1); tri_mix = ~tri_arm & ~tri_body
    # (the triangles sampled inside, so a sparse scan's big triangles fill their cells)
    bc = np.array([(u, v, 1 - u - v) for u in np.linspace(0, 1, 6) for v in np.linspace(0, 1, 6) if u + v <= 1 + 1e-9])
    def tnorm(tt):
        fn = np.cross(P[tt[:, 1]] - P[tt[:, 0]], P[tt[:, 2]] - P[tt[:, 0]]); return fn / np.maximum(1e-12, np.linalg.norm(fn, axis=1))[:, None]
    n0 = len(P); NP, NJ, NW, NS, NUV, NN, tris = [], [], [], [], [], [], []; DROP = []; NI = []
    # (where the arm touched the body in the scan (or the hand the thigh): an opening is only ever there. Elsewhere a cell
    # with no skin facing out is the clothes' own shape (an open jacket's front, a collar), and a patch over it showed)
    zone = None
    if ZONE_R > 0:
        from scipy.spatial import cKDTree
        if GEO and ZONE is not None: zp = P[ZONE]      # (the touching skin and ZONE_R round it: contact_zone)
        else:
            ia, ib = np.where(A >= 0.5)[0], np.where(A < 0.5)[0]
            da = cKDTree(P[ib]).query(P[ia])[0]; db = cKDTree(P[ia]).query(P[ib])[0]
            zp = np.concatenate([P[ia[da < CONTACT]], P[ib[db < CONTACT]]])
        zone = cKDTree(zp) if len(zp) else None
    shY = J['shoulder'][1]

    # (the edges of the skin (one triangle, welded), where the arm came away from the side: a slit narrower than a cell
    # still opens the cells it runs through)
    Tw = inv[T]; e = np.concatenate([Tw[:, [0, 1]], Tw[:, [1, 2]], Tw[:, [2, 0]]]); e.sort(1)
    ev = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    uq, ix_, ct = np.unique(e, axis=0, return_inverse=True, return_counts=True); bnd = ev[ct[ix_.reshape(-1)] == 1]
    def edge_samples(keep_arm):
        b = bnd[((A[bnd] >= 0.5) == keep_arm).all(1)]; t = np.linspace(0, 1, 5)[:, None, None]
        return (P[b[:, 0]][None] * (1 - t) + P[b[:, 1]][None] * t).reshape(-1, 3)
    # (a patch is always under the skin round it: where its row's curve runs out past the skin (the chest's curve
    # turning into the armpit) it showed on top of it, the skin's colour smeared across it)
    tA, tB, tC = P[T[:, 0]].astype(float), P[T[:, 1]].astype(float), P[T[:, 2]].astype(float); tN = np.cross(tB - tA, tC - tA)
    from scipy.spatial import cKDTree as _KD
    tkd = _KD((tA + tB + tC) / 3)
    def under(cd, R):
        o, dv = cd[0], cd[1]; sel = np.array(tkd.query_ball_point(o + dv * R, 0.06), int)
        if not len(sel): return R
        a, e1, e2 = tA[sel], tB[sel] - tA[sel], tC[sel] - tA[sel]; pv = np.cross(dv, e2); det = np.einsum('ij,ij->i', e1, pv); inv = 1 / np.where(np.abs(det) < 1e-12, 1e-12, det)
        tv = o - a; u = np.einsum('ij,ij->i', tv, pv) * inv; qv = np.cross(tv, e1); v = qv @ dv * inv; t = np.einsum('ij,ij->i', e2, qv) * inv
        ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (tN[sel] @ dv > 0) & (t > 0.7 * R) & (t < R + UNDER)
        return min(R, t[ok].min() - UNDER) if ok.any() else R
    # (a patch point's picture: the texture where the scan's own skin of that part (before any cut) is nearest it, so a
    # patch shows the shirt that was there, not a smear between the points it's carried as)
    TA = T_ALL if T_ALL is not None else T; TAa = (A[TA] >= 0.5).sum(1) >= 2
    VISL = islands(TA, len(P))[1]; uv_on.kd.clear()
    pk = {}
    for nm_, m_ in (('arm', TAa), ('body', ~TAa)):
        tt_ = TA[m_]; pk[nm_] = (tt_, _KD(P[tt_].mean(1)) if len(tt_) else None)
    def pic(p, part, j):
        tt_, kd_ = pk[part]
        if kd_ is None or not UV_PROJ: return UV[j], VISL[j]
        uv_, i_ = uv_on(P, UV, tt_, p); return uv_, VISL[tt_[i_, 0]]
    def grid(pts_s, own, coord, rows, na, rad_in=RAD_IN, nrm=None, edges=None, tsel=None, lips_below=None, tag='', clamp=None):
        """pts_s: sample points of the part's triangles; own: the part's own points (for src); coord(p) -> (row index
        (float), angle, radius, centre, outward basis fn); rows: count; na: cells round."""
        if os.environ.get('PATCH_ONLY') and os.environ['PATCH_ONLY'] != tag: return 0      # (debug: one grid's patches alone)
        ri, an, rr = coord(pts_s)[:3]
        occ = np.zeros((rows, na), bool); rad = np.full((rows, na), np.nan)
        # (only skin facing out counts: the fold where the arm met the side turns in, and fills no opening)
        ok = (ri >= 0) & (ri < rows) & (coord(pts_s + 0.003 * nrm)[2] - rr > 0.0012); r0 = np.floor(ri[ok]).astype(int); a0 = (np.floor(an[ok] / (2 * np.pi) * na).astype(int)) % na
        occ[r0, a0] = True
        for r in range(rows):
            for c in range(na):
                m = (r0 == r) & (a0 == c)
                if m.any(): rad[r, c] = np.median(rr[ok][m])
        # (each row's shape round it: a smooth curve through the skin's radius all round, an ellipse and a little more,
        # so a body's side comes out as round as its front and back allow. Skin well outside it isn't this part's
        # (the side of an arm that heat gave the body): it covers no opening here)
        th = (np.arange(na) + 0.5) / na * 2 * np.pi
        Bm = np.stack([np.ones(na)] + [f(k * th) for k in (1, 2, 3) for f in (np.cos, np.sin)], 1)
        fit = np.full((rows, na), np.nan)
        for it in range(2):
            for r in range(rows):
                have = np.where(occ[r])[0]
                if len(have) < 10: continue
                fit[r] = Bm @ np.linalg.lstsq(Bm[have], rad[r, have], rcond=None)[0]
            occ &= ~(rad > 1.12 * fit)
        # (the opening: empty cells, in rows whose skin goes most of the way round, and the cells the skin's edges run
        # through)
        if edges is not None and len(edges):
            er, ea, erad = coord(edges); ok2 = (er >= 0) & (er < rows) & (erad < np.nanmax(fit) * 1.3 if np.isfinite(fit).any() else True)
            ecell = np.zeros((rows, na), bool); er_i, ea_i = np.floor(er[ok2]).astype(int), (np.floor(ea[ok2] / (2 * np.pi) * na).astype(int)) % na; ecell[er_i, ea_i] = True
            # (how far out the edge stands in each cell it runs through: the patch is to meet it there)
            emax = np.full((rows, na), np.nan); np.fmax.at(emax, (er_i, ea_i), erad[ok2])
            occ &= ~ecell
        hole = ~occ & (occ.sum(1, keepdims=True) >= na * 0.5)
        if ZONE_R > 0 and hole.any():
            hr, hc = np.where(hole); Rr = fit[hr, hc]; Rr = np.where(np.isfinite(Rr), Rr, np.nanmedian(fit) if np.isfinite(fit).any() else 0.1)
            cp = np.array([coord(None, r + 0.5, (c + 0.5) / na * 2 * np.pi, R)[0] for r, c, R in zip(hr, hc, Rr)])
            far = (zone.query(cp)[0] > ZONE_R) if zone is not None else np.ones(len(hr), bool); hole[hr[far], hc[far]] = False
            if os.environ.get('PATCH_DEBUG'): print('  grid %dx%d: %d open cells, %d near the touch (occ rows %s)' % (rows, na, len(hr), (~far).sum(), np.round(occ.sum(1) / na, 2).tolist()[:40]))
        if not hole.any(): return 0
        # (the patch's radius: the row's shape, even over the edge's cells: an edge curls in, and a patch tucked under
        # it there left a gap past it)
        # (each cell's own depth from the skin round it: the skin's radius where it has skin, and over the opening a smooth
        # fill (each cell the mean of its neighbours, the skin's cells held) from the skin at its edge, so the patch
        # follows a bulge (the hood's at the back of the waist) instead of the row's curve under it. Never under the
        # row's curve: an edge curls in)
        fr = fit.copy(); lip = np.zeros((rows, na), bool)
        if PATCH_DEPTH:
            known = occ & np.isfinite(rad) & np.isfinite(fit)
            if PATCH_EDGE and lips_below is not None and edges is not None and len(edges):
                # (an edge standing out past the row's curve (the side's skin lipped out to where the arm was): its own
                # radius, so the patch comes up to meet it instead of passing under it, its back open to view)
                lip = ~known & np.isfinite(emax) & np.isfinite(fit) & (emax > fit * 1.02) & (emax < fit * 1.3) & (np.arange(rows) < lips_below)[:, None]; rad = np.where(lip, emax, rad); known |= lip
            lap = np.where(known, rad, fit)
            for it in range(200):
                up_ = np.vstack([lap[:1], lap[:-1]]); dn_ = np.vstack([lap[1:], lap[-1:]])
                avg = np.nanmean(np.stack([up_, dn_, np.roll(lap, 1, 1), np.roll(lap, -1, 1)]), 0)
                lap = np.where(known, rad, avg)
            fr = np.where(known, rad, np.fmax(lap, fit)) if PATCH_DEPTH == 1 else np.where(known, rad, lap)
        # (the patch: the opening's cells and one cell round them, corners at the cells' corners)
        cell = hole.copy()
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                cell |= np.roll(np.pad(hole, ((1, 1), (0, 0)))[1 + dr:rows + 1 + dr], dc, axis=1)
        cell &= np.isfinite(fr)
        # (the part's own skin left standing over the patch without facing out: strips of the fold where arm and side met,
        # a flap with nothing behind it, whose inside shows from either side once the arm comes away. The patch is under it)
        if FLAPS and tsel is not None and len(tsel):
            tt = T[tsel]; cen = P[tt].mean(1); fn = tnorm(tt); ri, an, rr = coord(cen)[:3]; rin, _, rn = coord(cen + 0.003 * fn)[:3]
            okc = (ri >= 0) & (ri < rows) & (cen[:, 1] < shY - CUT_BELOW) & (np.abs(cen[:, 0]) > 0.6 * J['hip'][0]);      # (never the crotch's)
            rc_ = np.clip(np.floor(ri).astype(int), 0, rows - 1); ac_ = (np.floor(an / (2 * np.pi) * na).astype(int)) % na
            # (a sheet standing out from the part: facing round it, not out of it, nor along it)
            flap = okc & cell[rc_, ac_] & (rn - rr < 0.0015) & (np.abs(rin - ri) * 0.015 < 0.0015)
            if GEO and ZONE is not None: flap &= ZONE[tt].any(1)      # (only where arm and body touched: a crease in a shirt's back is the shirt's)
            DROP.append(tsel[flap])
        node = {}
        def nd(r, c):
            c %= na; k = (r, c)
            if k in node: return node[k]
            rs = [fr[min(rows - 1, max(0, rr_)), cc % na] for rr_ in (r - 1, r) for cc in (c - 1, c)]
            rs = [x for x in rs if np.isfinite(x)]
            R = (max(rs) if any(lip[min(rows - 1, max(0, rr_)), cc % na] for rr_ in (r - 1, r) for cc in (c - 1, c)) else np.mean(rs)) * rad_in
            if clamp is not None: R = clamp(lambda R_: coord(None, r, c / na * 2 * np.pi, R_)[0], R)
            if UNDER and tag in UNDER_TAGS: R = under(coord(None, r, c / na * 2 * np.pi, 0.0), R)
            p, nrm = coord(None, r, c / na * 2 * np.pi, R)
            j = own[np.argmin(np.linalg.norm(P[own] - p, axis=1))]
            node[k] = n0 + len(NP); NP.append(p); NN.append(nrm); uv_, is_ = pic(p, 'arm' if tag == 'arm' else 'body', j); NUV.append(uv_); NI.append(is_); NJ.append(J4[j]); NW.append(W4[j]); NS.append(j)
            return node[k]
        cnt = 0
        for r, c in zip(*np.where(cell)):
            if r + 1 > rows: continue
            a_, b_, c_, d_ = nd(r, c), nd(r, c + 1), nd(r + 1, c + 1), nd(r + 1, c)
            for t3 in ((a_, b_, c_), (a_, c_, d_)):
                p3 = np.array([NP[i - n0] for i in t3]); fn = np.cross(p3[1] - p3[0], p3[2] - p3[0])
                out = np.mean([NN[i - n0] for i in t3], 0)
                tris.append(t3 if fn @ out > 0 else (t3[0], t3[2], t3[1])); cnt += 1
        return cnt

    made = []
    def limb(sx, keys, a0_, trisel, own, Es, cap, flaps='all'):
        """A limb's skin laid out round its centre line (the joints keys, e.g. shoulder, elbow, wrist): along x round."""
        f = lambda k: np.array(J[k], float) * [sx, 1, 1]
        pts = [f(k) for k in keys]; segs = list(zip(pts[:-1], pts[1:])); Ls = [np.linalg.norm(b - a) for a, b in segs]; tot = sum(Ls)
        a1_ = tot - 0.01; step = 0.015; rows = int((a1_ - a0_) / step)
        def frame(t):
            k = 0; acc = 0
            while k < len(segs) - 1 and t > acc + Ls[k]: acc += Ls[k]; k += 1
            a, b = segs[k]; u = (b - a) / Ls[k]
            e1 = np.array([sx, 0, 0.0]) - u * (u[0] * sx); e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1)
            return a + u * (t - acc), u, e1, e2
        def coord(X, r=None, ang=None, R=None):
            if X is None:
                c, u, e1, e2 = frame(a0_ + r * step); d = np.cos(ang) * e1 + np.sin(ang) * e2; return c + R * d, d
            # (along the centre line: the nearer segment)
            out_t = np.zeros(len(X)); out_a = np.zeros(len(X)); out_r = np.full(len(X), 9.0)
            acc = 0
            for k, (a, b) in enumerate(segs):
                u = (b - a) / Ls[k]; t = np.clip((X - a) @ u, 0, Ls[k]); q = a + t[:, None] * u; rv = X - q; rl = np.linalg.norm(rv, axis=1)
                e1 = np.array([sx, 0, 0.0]) - u * (u[0] * sx); e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1)
                m = rl < out_r; out_r[m] = rl[m]; out_t[m] = acc + t[m]; out_a[m] = np.arctan2(rv[m] @ e2, rv[m] @ e1) % (2 * np.pi); acc += Ls[k]
            return (out_t - a0_) / step, out_a, out_r
        tt = T[trisel]
        S = np.einsum('kj,tjd->tkd', bc, P[tt]).reshape(-1, 3); SN = np.repeat(tnorm(tt), len(bc), 0)
        m = coord(S)[2] < cap; S, SN = S[m], SN[m]
        Es = Es[coord(Es)[2] < cap]
        return grid(S, own, coord, rows, 24, nrm=SN, edges=Es, tag='arm' if keys == ARM_KEYS else 'thigh', tsel=np.where((trisel if flaps == 'all' else False) | (tri_mix & side[T].all(1)))[0] if flaps else None)
    hipY = J['hip'][1]
    for s, sx in (('l', 1), ('r', -1)):
        side = np.sign(P[:, 0]) == sx; Ea, Eb = edge_samples(True), edge_samples(False)
        made.append('arm %s %d' % (s, limb(sx, ARM_KEYS, 0.03, tri_arm & side[T].all(1), np.where((A > 0.95) & side)[0], Ea[np.sign(Ea[:, 0]) == sx], 0.12, flaps=ARM_FLAPS)))
        # (and the thigh, where the hand lay against it: those triangles are dropped)
        made.append('thigh %s %d' % (s, limb(sx, ('hip', 'knee'), 0.08, tri_body & side[T].all(1) & (P[T][:, :, 1].max(1) < hipY), np.where((A < 0.05) & side & (P[:, 1] < hipY))[0],
                                             Eb[(np.sign(Eb[:, 0]) == sx) & (Eb[:, 1] < hipY)], 0.14)))
    # the sides of the body: round the body's middle, from the hips up past the armpits
    y0, y1 = J['hip'][1] + 0.03, shY + SIDES_TOP; step = 0.015; rows = int((y1 - y0) / step)
    own = np.where(A < 0.05)[0]
    inb = (P[T][:, :, 1].mean(1) > y0 - 0.03) & (P[T][:, :, 1].mean(1) < y1 + 0.03); tb = T[tri_body & inb]
    tbs = (tri_body | tri_mix) & inb & (np.abs(P[T].mean(1)[:, 0]) < abs(J['shoulder'][0]))
    S = np.einsum('kj,tjd->tkd', bc, P[tb]).reshape(-1, 3); SN = np.repeat(tnorm(tb), len(bc), 0)
    m = np.abs(S[:, 0]) < abs(J['shoulder'][0]); S, SN = S[m], SN[m]          # (the body, not an arm's skin)
    zc = np.median(S[:, 2])
    def coordb(X, r=None, ang=None, R=None):
        if X is None:
            d = np.array([np.sin(ang), 0, np.cos(ang)]); return np.array([0, y0 + (r) * step, zc]) + R * d, d
        return (X[:, 1] - y0) / step, np.arctan2(X[:, 0], X[:, 2] - zc) % (2 * np.pi), np.hypot(X[:, 0], X[:, 2] - zc)
    Es = edge_samples(False); Es = Es[np.abs(Es[:, 0]) < abs(J['shoulder'][0])]
    # (and never into an arm: where arm and side were one skin (the armpit's crease) the side's own shape round it runs
    # on into the arm, and a patch there was left standing in the air, its back to view, once the arm came away)
    clamp = None
    if CLAMP_ARM:
        caps = []
        for sx in (1, -1):
            pts = [np.array(J[k], float) * [sx, 1, 1] for k in ('shoulder', 'elbow', 'wrist')]; am = (A > 0.95) & (np.sign(P[:, 0]) == sx)
            def segd(X, pts=pts):
                out = np.full(len(X), 9.0)
                for a, b in zip(pts[:-1], pts[1:]):
                    d = b - a; t = np.clip((X - a) @ d / (d @ d), 0, 1); out = np.minimum(out, np.linalg.norm(X - a - t[:, None] * d, axis=1))
                return out
            if am.sum() > 50: caps.append((segd, CLAMP_ARM * np.median(segd(P[am]))))
        def clamp(at, R):
            for segd, ra in caps:
                if segd(at(R)[None])[0] >= ra: continue
                lo_, hi_ = 0.5 * R, R
                if segd(at(lo_)[None])[0] < ra: return R      # (deep in the arm all the way in: not the crease's)
                for it in range(12):
                    mid_ = (lo_ + hi_) / 2
                    if segd(at(mid_)[None])[0] < ra: hi_ = mid_
                    else: lo_ = mid_
                R = lo_
            return R
    made.append('sides %d' % grid(S, own, coordb, rows, 48, nrm=SN, edges=Es, tsel=np.where(tbs)[0], lips_below=(shY - LIP_BELOW - y0) / step, tag='sides', clamp=clamp))
    # (a core: a closed skin well inside the body's middle, facing out. Where arm and side part as the arm swings, an
    # opening round the armpit shows the body's own colour behind it, never the inside of the far skin)
    core0 = [None]; np0, nt0 = len(NP), len(tris)      # (the patches' own points and triangles, before the core's)
    if CORE:
        yc1 = shY - CORE_TOP; nr = max(2, int(round((yc1 - y0) / 0.03))); nc = 24; ys_ = np.linspace(y0, yc1, nr + 1)
        an_ = np.arctan2(S[:, 0], S[:, 2] - zc) % (2 * np.pi); rr_ = np.hypot(S[:, 0], S[:, 2] - zc); ok_ = coordb(S + 0.003 * SN)[2] > rr_
        R = np.full((nr + 1, nc), np.nan)
        for i, yv in enumerate(ys_):
            for c in range(nc):
                m = ok_ & (np.abs(S[:, 1] - yv) < 0.02) & (np.abs((an_ - (c + 0.5) / nc * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi) < np.pi / nc)
                if m.sum() >= 3: R[i, c] = np.percentile(rr_[m], 20)
        for i in range(nr + 1):      # (round the ring: across the openings, from the skin either side)
            have = np.isfinite(R[i])
            if have.sum() >= 4: R[i] = np.interp(np.arange(nc), np.where(have)[0], R[i, have], period=nc)
        rowok = np.isfinite(R).all(1)
        if rowok.any():
            for i in range(nr + 1):
                if not rowok[i]: R[i] = R[np.where(rowok)[0][np.argmin(np.abs(np.where(rowok)[0] - i))]]
            R *= CORE; ids = np.zeros((nr + 1, nc), int); cnt0 = len(tris); core0[0] = len(NP)
            def add(p, n):
                j = own[np.argmin(np.linalg.norm(P[own] - p, axis=1))]
                NP.append(p); NN.append(n); NUV.append(UV[j]); NI.append(VISL[j]); NJ.append(J4[j]); NW.append(W4[j]); NS.append(j); return n0 + len(NP) - 1
            for i in range(nr + 1):
                for c in range(nc):
                    a = (c + 0.5) / nc * 2 * np.pi; d = np.array([np.sin(a), 0, np.cos(a)]); ids[i, c] = add(np.array([0, ys_[i], zc]) + R[i, c] * d, d)
            def tri(t3, out):
                p3 = np.array([NP[k - n0] for k in t3]); fn = np.cross(p3[1] - p3[0], p3[2] - p3[0]); tris.append(t3 if fn @ out > 0 else (t3[0], t3[2], t3[1]))
            for i in range(nr):
                for c in range(nc):
                    a_, b_, c_, d_ = ids[i, c], ids[i, (c + 1) % nc], ids[i + 1, (c + 1) % nc], ids[i + 1, c]
                    out = np.mean([NN[k - n0] for k in (a_, b_, c_, d_)], 0)
                    tri((a_, b_, c_), out); tri((a_, c_, d_), out)
            for i, sg in ((0, -1), (nr, 1)):      # (its ends: a fan from the middle)
                ctr = add(np.array([0, ys_[i], zc]) + [0, 0, np.mean(R[i] * np.cos((np.arange(nc) + 0.5) / nc * 2 * np.pi))], np.array([0, sg, 0.0]))
                for c in range(nc): tri((ctr, ids[i, c], ids[i, (c + 1) % nc]), np.array([0, sg, 0.0]))
            made.append('core %d' % (len(tris) - cnt0))
    back0 = None
    if BACK and np0:
        back0 = len(NP)
        for i in range(np0):
            NP.append(NP[i] - BACK * NN[i]); NN.append(-np.asarray(NN[i])); NUV.append(NUV[i]); NI.append(NI[i]); NJ.append(NJ[i]); NW.append(NW[i]); NS.append(NS[i])
        tris += [(a + back0, c + back0, b + back0) for a, b, c in [(a - n0, b - n0, c - n0) for a, b, c in tris[:nt0]]]
        tris[-nt0:] = [(a + n0, b + n0, c + n0) for a, b, c in tris[-nt0:]]
        made.append('backs %d' % nt0)
    if not NP: return None
    drop = np.unique(np.concatenate(DROP)) if DROP else np.zeros(0, np.int64)
    print('fill patches (triangles): ' + ', '.join(made) + '; %d flaps over them dropped' % len(drop))
    return dict(P=np.array(NP, np.float32), N=np.array(NN, np.float32), UV=np.array(NUV, np.float32), J4=np.array(NJ, np.int64),
                W4=np.array(NW, float), src=np.array(NS, np.int64), tris=np.array(tris, np.int64).reshape(-1, 3), drop=drop, core0=core0[0], back0=back0, isl=np.array(NI, np.int64))


def hems(P, N, UV, T0, keep, base, J4, W4, names, J, inv):
    """Arms down: the skin's edges the cuts opened (where arm and side were joined) turned under, like a hem: each edge
    carried on inwards (towards the part's own centre line) by HEMS metres, so a strip of skin left standing over a patch
    shows its own outside from behind, not its inside. Each new point is carried as the edge point it hangs from."""
    if is_tpose(J) or not HEMS: return None
    def bedges(T):
        Tw = inv[T]; e = np.concatenate([Tw[:, [0, 1]], Tw[:, [1, 2]], Tw[:, [2, 0]]]); ev = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
        es = np.sort(e, 1); uq, ix_, ct = np.unique(es, axis=0, return_inverse=True, return_counts=True); return ev[ct[ix_.reshape(-1)] == 1], es[ct[ix_.reshape(-1)] == 1]
    b1, k1 = bedges(T0[keep]); _, k0 = bedges(T0[base])
    old = set(map(tuple, k0)); new = np.array([tuple(k) not in old for k in k1], bool); be = b1[new]
    AC0 = np.array([nm.startswith(ARM_CHAIN) for nm in names]); A0 = (W4 * AC0[J4]).sum(1)
    if HEM_PARTS == 'body': be = be[(A0[be] < 0.5).all(1)]
    elif HEM_PARTS == 'arm': be = be[(A0[be] >= 0.5).all(1)]
    else: be = be[(A0[be] < 0.5).all(1) | (A0[be] >= 0.5).all(1)]      # (never an edge from arm to side: it opens as they part)
    AC = np.array([nm.startswith(ARM_CHAIN) for nm in names]); A = (W4 * AC[J4]).sum(1)
    def toline(X, keys, sx):
        pts = [np.array(J[k], float) * [sx, 1, 1] for k in keys]; best = np.full(len(X), 9.0); out = np.zeros_like(X)
        for a, b in zip(pts[:-1], pts[1:]):
            d = b - a; t = np.clip((X - a) @ d / (d @ d), 0, 1); q = a + t[:, None] * d; r = np.linalg.norm(X - q, axis=1); m = r < best; best[m] = r[m]; out[m] = q[m]
        return out
    v = np.unique(be); X = P[v]; sx = np.where(X[:, 0] >= 0, 1, -1); C = np.zeros_like(X)
    # (the fingers' sides the middle finger's cut opened: turned under along the skin's own facing, a few millimetres)
    FG = np.array([nm.startswith(('fingers_', 'middle_')) for nm in names]); fing = (W4[v] * FG[J4[v]]).sum(1) >= 0.5
    arm = A[v] >= 0.5; hipY = J['hip'][1]
    for s_ in (1, -1):
        m = (sx == s_) & arm; C[m] = toline(X[m], ('shoulder', 'elbow', 'wrist', 'tip'), s_)
        m = (sx == s_) & ~arm & (X[:, 1] < hipY); C[m] = toline(X[m], ('hip', 'knee'), s_)
    m = ~arm & (X[:, 1] >= hipY); C[m] = np.stack([np.zeros(m.sum()), X[m, 1], np.full(m.sum(), np.median(P[:, 2]))], 1)
    nv = N[v].astype(float); nv /= np.maximum(1e-9, np.linalg.norm(nv, axis=1))[:, None]
    C[fing] = X[fing] - nv[fing]
    d = C - X; L = np.linalg.norm(d, axis=1); step = np.minimum(HEMS, 0.4 * L); step[fing] = FINGER_HEM; Q = X + d / np.maximum(1e-9, L)[:, None] * step[:, None]
    n0 = len(P); at = {int(a): n0 + i for i, a in enumerate(v)}
    tris = []
    for a, b in be:      # (the edge as its triangle has it, a -> b: the hem's triangles b, a, a' and b, a', b')
        tris += [(b, a, at[a]), (b, at[a], at[b])]
    print('hems: %d edges the cuts opened turned under by %.1f cm' % (len(be), HEMS * 100))
    return dict(P=Q.astype(np.float32), N=(-d / np.maximum(1e-9, L)[:, None]).astype(np.float32), UV=UV[v], J4=J4[v], W4=W4[v], src=v.astype(np.int64),
                tris=np.array(tris, np.int64).reshape(-1, 3), copy=np.full(len(v), 5, np.int64))


def subdivide(P, N, UV, T, J4, W4, nd, passes=3):
    """Big scan triangles across a bend, split: the scans' triangles reach 17 cm where they're flat, and one that spans
    a bend (its corners on drivers that move apart: an elbow, the chest twisting over the belly) folds through itself,
    however smooth the weights are. Each long edge of such a triangle is split at its middle, and so is every triangle
    on that edge (found by the points' places, so a texture seam splits on both sides: no cracks); a triangle with one,
    two or three edges split becomes two, three or four. Points are only added (the scan's own keep their numbers)."""
    if not SUB_LEN: return P, N, UV, T
    P, N, UV, T = P.copy(), N.copy(), UV.copy(), T.copy()
    Wd = np.zeros((len(P), nd)); np.add.at(Wd, (np.repeat(np.arange(len(P)), J4.shape[1]), J4.reshape(-1)), W4.reshape(-1))
    n_in = len(T)
    for it in range(passes):
        wid = np.unique(np.round(P * 1e5).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
        E3 = [(0, 1), (1, 2), (2, 0)]
        L = np.stack([np.linalg.norm(P[T[:, a]] - P[T[:, b]], axis=1) for a, b in E3], 1)
        D = np.stack([np.abs(Wd[T[:, a]] - Wd[T[:, b]]).sum(1) / 2 for a, b in E3], 1)
        pick = (L.max(1) > SUB_LEN) & (D.max(1) > SUB_DW)
        if not pick.any(): break
        marked = set()
        for t in np.where(pick)[0]:
            for e, (a, b) in enumerate(E3):
                if L[t, e] > 0.6 * SUB_LEN: marked.add(tuple(sorted((wid[T[t, a]], wid[T[t, b]]))))
        mids, newP, newN, newUV, newW, out = {}, [], [], [], [], []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in mids:
                mids[k] = len(P) + len(newP); newP.append((P[a] + P[b]) / 2); nn = N[a] + N[b]; newN.append(nn / max(1e-9, np.linalg.norm(nn)))
                newUV.append((UV[a].astype(np.float64) + UV[b]) / 2); newW.append((Wd[a] + Wd[b]) / 2)
            return mids[k]
        for t in range(len(T)):
            v = T[t]; m = [tuple(sorted((wid[v[a]], wid[v[b]]))) in marked for a, b in E3]; k = sum(m)
            if not k: out.append(v); continue
            r = [0, 1, 2]
            if k == 1: r = [m.index(True), (m.index(True) + 1) % 3, (m.index(True) + 2) % 3]      # (the split edge first)
            elif k == 2: u = m.index(False); r = [(u + 1) % 3, (u + 2) % 3, u]      # (the edge left whole last: c -> a)
            a, b, c = v[r[0]], v[r[1]], v[r[2]]
            if k == 1: x = mid(a, b); out += [(a, x, c), (x, b, c)]
            elif k == 2: x, y = mid(a, b), mid(b, c); out += [(x, b, y), (a, x, y), (a, y, c)]
            else: x, y, z = mid(a, b), mid(b, c), mid(c, a); out += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
        P = np.concatenate([P, np.array(newP)]); N = np.concatenate([N, np.array(newN)]); UV = np.concatenate([UV, np.array(newUV, UV.dtype)])
        Wd = np.concatenate([Wd, np.array(newW)]); T = np.array(out, np.int64)
    print('subdivided: big triangles across a bend split (longer than %.0f cm): %d -> %d triangles' % (SUB_LEN * 100, n_in, len(T)))
    return P, N, UV, T


def all_cuts(P, N, UV, T, J4, W4, names, inv, legside, J, mid=None):
    """The crotch's caps, the arms' (crotch_caps, arm_caps) and the openings an arm leaves (fill_patches), together:
    (triangles kept, the new points, or None). New points' copy: 0 a cap's, 4 a patch's (src: the
    point it's carried as, else -1)."""
    global T_ALL; T_ALL = T
    k1, e1 = crotch_caps(P, N, UV, T, J4, W4, names, inv, legside)
    k2, e2 = arm_caps(P, N, UV, T, J4, W4, names, J)
    keep = k1 & k2
    for it in range(4):      # (once the flaps over a patch are dropped, the opening is what's left: patched again)
        e3 = fill_patches(P, N, UV, T[keep], J4, W4, names, J, inv)
        if e3 is None: break
        d = e3.pop('drop')
        if not len(d): break
        kk = np.where(keep)[0]; keep[kk[d]] = False
    if e1 is not None: e1['copy'] = np.zeros(len(e1['P']), np.int64)
    if e3 is not None:
        c0, b0 = e3.pop('core0', None), e3.pop('back0', None); e3['copy'] = np.full(len(e3['P']), 4, np.int64)
        if c0 is not None: e3['copy'][c0:] = 7      # (the core's: kept apart from the patches)
        if b0 is not None: e3['copy'][b0:] = 8      # (the patches' backs: likewise)
    e4 = hems(P, N, UV, T, keep if mid is None else keep & mid, k1, J4, W4, names, J, inv)
    e5 = lining(P, N, UV, T[keep if mid is None else keep & mid], J4, W4, names, J)      # (kind 5, as a hem: carried as the cloth it lines)
    out, n0 = None, len(P)
    for e in (e1, e2, e3, e4, e5):
        if e is None: continue
        e.setdefault('src', np.full(len(e['P']), -1, np.int64)); e['tris'] = e['tris'].reshape(-1, 3)
        e.setdefault('isl', np.full(len(e['P']), -1, np.int64))
        if out is None: out = e; continue
        t2 = e['tris'].copy(); t2[t2 >= n0] += len(out['P'])
        out = {key: np.concatenate([out[key], e[key] if key != 'tris' else t2]) for key in ('P', 'N', 'UV', 'J4', 'W4', 'copy', 'src', 'isl', 'tris')}
    return keep, split_uvs(P, N, UV, J4, W4, out, T)


LINING = E('LINING', 0.0)               # cloth the scan made facing in (a collar's inside, a hem's) lined behind (0: none; 0.5: triangles facing in by more than 60 degrees)
LINING_GAP = E('LINING_GAP', 0.0007)    # the lining this far behind the cloth (m)


def lining(P, N, UV, T, J4, W4, names, J):
    """The body's cloth that the scan made facing in (Tommy's collar and shirt hem, seen from inside: no outside of their
    own) backed by a lining: each triangle again, turned round, LINING_GAP behind it, its points carried as the cloth's.
    So when a fall turns the inside of a collar to the camera, it shows the cloth from behind, not the skin's inside."""
    if not LINING: return None
    AC = np.array([nm.startswith(ARM_CHAIN) for nm in names]); A = (W4 * AC[J4]).sum(1)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); fl = np.linalg.norm(fn, axis=1); fn = fn / np.maximum(1e-12, fl)[:, None]
    c = P[T].mean(1); zc = np.median(P[:, 2]); out = np.stack([c[:, 0], np.zeros(len(c)), c[:, 2] - zc], 1)
    # (in: towards the body's middle, or on a sleeve towards the arm's own line, shoulder to wrist)
    arm = (A[T] >= 0.5).all(1); sx = np.where(c[:, 0] >= 0, 1, -1)
    for s_ in (1, -1):
        m = arm & (sx == s_); pts = [np.array(J[k], float) * [s_, 1, 1] for k in ('shoulder', 'elbow', 'wrist')]; best = np.full(m.sum(), 9.0); q = np.zeros((m.sum(), 3))
        for a_, b_ in zip(pts[:-1], pts[1:]):
            d = b_ - a_; t = np.clip((c[m] - a_) @ d / (d @ d), 0, 1); qq = a_ + t[:, None] * d; r = np.linalg.norm(c[m] - qq, axis=1); k = r < best; best[k] = r[k]; q[k] = qq[k]
        out[m] = c[m] - q
    out /= np.maximum(1e-9, np.linalg.norm(out, axis=1))[:, None]
    sleeve = arm & (np.abs(c[:, 0]) < abs(J['wrist'][0]) - 0.03) if is_tpose(J) else np.zeros(len(T), bool)      # (arms out: the sleeves, not the hands)
    pick = ((fn * out).sum(1) < -LINING) & (((A[T] < 0.5).all(1) & (c[:, 1] > J['hip'][1] - 0.2) & (c[:, 1] < J['head'][1])) | sleeve) & (fl > 1e-12)
    if not pick.any(): return None
    Tp = T[pick]; v = np.unique(Tp); at = np.full(len(P), -1, np.int64); at[v] = np.arange(len(v))
    vn = np.zeros((len(v), 3)); np.add.at(vn, at[Tp].reshape(-1), np.repeat(fn[pick], 3, 0)); vn /= np.maximum(1e-9, np.linalg.norm(vn, axis=1))[:, None]
    n0 = len(P); tris = (at[Tp] + n0)[:, [0, 2, 1]]
    print('lining: %d triangles of cloth facing in (%d on the sleeves), lined %.1f mm behind' % (len(Tp), (pick & sleeve).sum(), LINING_GAP * 1000))
    return dict(P=(P[v] - vn * LINING_GAP).astype(np.float32), N=(-vn).astype(np.float32), UV=UV[v], J4=J4[v], W4=W4[v], src=v.astype(np.int64),
                tris=tris.astype(np.int64), copy=np.full(len(v), 5, np.int64))


UV_TOL = E('UV_TOL', 4.0)       # a new triangle whose texture is this many times the scan's own texture scale (UV a metre) ...


def split_uvs(P, N, UV, J4, W4, out, T):
    """... spans two islands of the texture (its corners took their pictures from points either side of a seam: a patch's
    corners are carried as the nearest points of the skin, which can lie in different islands), and would be drawn with
    whatever lies between them in the texture. Each such triangle gets corners of its own (the same points, welded with
    them: copy is theirs) all showing the one picture its other two corners are nearest."""
    if out is not None and 'isl' in out and not len(out['tris']): out.pop('isl')
    if out is None or not len(out['tris']): return out
    n0 = len(P); t = out['tris']; X = np.concatenate([P, out['P']]).astype(float); uvA = np.concatenate([UV, out['UV']]).astype(float); uv = uvA[t]
    E3 = ((0, 1), (1, 2), (2, 0))
    d = np.stack([np.linalg.norm(uv[:, i] - uv[:, j], axis=1) for i, j in E3], 1)
    lx = np.stack([np.linalg.norm(X[t[:, i]] - X[t[:, j]], axis=1) for i, j in E3], 1)
    dens = float(np.median(np.linalg.norm(UV[T[:, 0]] - UV[T[:, 1]], axis=1) / np.maximum(1e-6, np.linalg.norm(P[T[:, 0]] - P[T[:, 1]], axis=1))))      # (the scan's own scale)
    bad = np.where((d / np.maximum(1e-4, lx)).max(1) > UV_TOL * dens)[0]
    if not len(bad): out.pop('isl', None); return out
    pick = np.argmin(np.stack([d[bad, 0] + d[bad, 2], d[bad, 0] + d[bad, 1], d[bad, 1] + d[bad, 2]], 1), 1)
    v = t[bad].reshape(-1); new = v >= n0; k = np.where(new, v - n0, 0)
    pp = lambda a, b: np.where(new[:, None], b[k], a[np.where(new, 0, v)]) if b.ndim > 1 else np.where(new, b[k], a)
    UVn = np.repeat(uv[bad, pick], 3, 0)
    # (where two of its corners are in one island, the third's picture is taken in that island too (the nearest place
    # in it): the triangle shows the shirt's own texture, not one flat colour)
    if 'isl' in out and T_ALL is not None:
        tl, vl = islands(T_ALL, len(P)); il = np.concatenate([vl, out['isl']])[t[bad]]; uv_on.kd.clear(); byi = {}; kept = 0
        for q in range(len(bad)):
            a_, b_, c_ = il[q]; I = a_ if a_ in (b_, c_) else b_ if b_ == c_ else -1
            if I < 0: continue
            odd = [i for i in range(3) if il[q, i] != I]
            if len(odd) != 1: continue
            o = odd[0]; tr = byi.get(I)
            if tr is None: tr = byi[I] = T_ALL[tl == I]
            if not len(tr): continue
            uvo = uv_on(P, UV, tr, X[t[bad[q], o]])[0]; u3 = uv[bad[q]].copy(); u3[o] = uvo
            dd = max(np.linalg.norm(u3[i] - u3[j]) / max(1e-4, lx[bad[q], e]) for e, (i, j) in enumerate(E3))
            if dd <= UV_TOL * dens: UVn[3 * q:3 * q + 3] = u3; kept += 1
        print('texture: %d of them kept in the island two of their corners are in' % kept)
    add = dict(P=pp(P, out['P']), N=pp(N, out['N']), J4=pp(J4, out['J4']), W4=pp(W4, out['W4']),
               UV=UVn, copy=np.where(new, out['copy'][k], 0), src=np.where(new, out['src'][k], v), isl=np.full(len(v), -1))
    base = n0 + len(out['P']); t = t.copy(); t[bad] = base + np.arange(3 * len(bad)).reshape(-1, 3)
    out = {key: np.concatenate([out[key], add[key].astype(out[key].dtype)]) if key != 'tris' else t for key in ('P', 'N', 'UV', 'J4', 'W4', 'copy', 'src', 'tris')}
    print('texture: %d new triangles across a seam in the texture given corners of their own' % len(bad))
    return out


# ---- SMOOTH CUTS (docs/characters/plan.md, "Smooth cuts"): the body's parts (head, neck, chest, belly, pelvis, upper
# arms, forearms, hands, fingers, thighs, shins, feet) meet along smooth loops, not along the scan's triangle edges.
# Each part is where its drivers' weights are most; between two parts the join is a plane fitted to where they meet
# (through the joint, square to the limb, or level across the trunk), the triangles it crosses split along it, a point
# within SNAP of the plane (of its edge's length) taken as on it (no slivers), so every join is an even ring of points
# shared by both parts (one skin: the same weights either side). Labels per triangle go in the rig (rig.parts, rig.tpart).
PART_OF = [('upperarm_twist_', 'upper arm'), ('upperarm_', 'upper arm'), ('forearm_twist_', 'forearm'), ('forearm_', 'forearm'),
           ('hand_', 'hand'), ('fingers_', 'fingers'), ('middle_', 'fingers'), ('thigh_twist_', 'thigh'), ('thigh_', 'thigh'),
           ('shin_', 'shin'), ('foot_', 'foot'), ('toe_', 'foot')]
TRUNK_OF = {'hips': 'pelvis', 'spine_01': 'belly', 'spine_02': 'chest', 'chest': 'chest', 'neck': 'neck', 'head': 'head', 'clavicle_l': 'chest', 'clavicle_r': 'chest'}
SNAP = E('SNAP', 0.5)          # a point this close to the plane (of its edge) is moved onto it ...
SNAP_M = E('SNAP_M', 0.05)     # ... if that's no further than this (m) ...
MIN_EDGE = E('MIN_EDGE', 0.002)  # no cut closer than this (m) to a point ...
MIN_T = E('MIN_T', 0.0)          # ... nor than this share of its edge
CORNER_REL = E('CORNER_REL', 0.25)  # a cut point nearer a triangle's other corner than this share of its edge is that corner,
CORNER_M = E('CORNER_M', 0.003)     # up to this far (the triangle across that edge folds by as much)
MERGE_M = E('MERGE_M', 0.004)   # two cut points across one triangle closer than this (m) are one ...
MERGE_REL = E('MERGE_REL', 0.3)  # ... or than this share of the shorter edge they're on
MERGE_SPAN = E('MERGE_SPAN', 0.012)  # ... and never more of them made one than lie within this (m): on a coarse scan (Tommy's back) a chain of
                                     # them along the join, each near the next, was drawn into one point, the texture round it smeared in a star
MIN_ANG = E('MIN_ANG', 15.0)    # ... and leaves no triangle round it with an angle under this (degrees), nor turned over
CUT_BAND = E('CUT_BAND', 0.06)  # the most (m) a join moves from where the weights put it
CUTS = E('CUTS', 1)
CUT_SKIP = [x for x in E('CUT_SKIP', '').split(',') if x]     # parts left as the weights have them (e.g. 'head')


def unit(v): v = np.asarray(v, float); return v / max(1e-9, np.linalg.norm(v))


def part_names(names):
    out = []
    for nm in names:
        if nm in TRUNK_OF: out.append(TRUNK_OF[nm]); continue
        for pre, lab in PART_OF:
            if nm.startswith(pre): out.append(lab + ' ' + nm[-1].upper()); break
        else: out.append(nm)
    parts = sorted(set(out)); return parts, np.array([parts.index(x) for x in out])


def smooth_cuts(P, N, UV, T, J4, W4, names, J, kind=None, carry=None):
    """(new points P, N, UV, J4, W4; the triangles; each triangle's part; the parts' names). kind: points that never weld
    together (a patch's and the skin it's tucked under) differ in it. carry: (joints, weights) a point, the skin's own
    weights: a new point takes the blend of its edge's two ends (so the skin moves as it did: the same weights either side
    of a join, and nothing about the rig changes)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra, connected_components
    parts, gof = part_names(names); NG, ND, n = len(parts), len(names), len(P)
    key = np.round(P * 1e5).astype(np.int64)
    if kind is not None: key = np.concatenate([key, kind[:, None]], 1)
    _, winv = np.unique(key, axis=0, return_inverse=True); winv = winv.reshape(-1); nw = winv.max() + 1
    X = np.zeros((nw, 3)); np.add.at(X, winv, P); X /= np.bincount(winv, minlength=nw)[:, None]
    CW = np.zeros((nw, ND)); np.add.at(CW, (np.repeat(winv, 4), J4.reshape(-1)), W4.reshape(-1)); CW /= np.maximum(1e-9, CW.sum(1, keepdims=True))
    GW = np.zeros((nw, NG)); np.add.at(GW.T, gof, CW.T)
    Tw = winv[T]; E2 = np.concatenate([Tw[:, [0, 1]], Tw[:, [1, 2]], Tw[:, [2, 0]]]); E2 = np.unique(np.sort(E2[E2[:, 0] != E2[:, 1]], 1), axis=0)
    if not is_tpose(J): E2 = E2[~(arm_seam(CW, E2, names) & (X[E2, 1] < J['shoulder'][1] - CUT_BELOW).all(1))]      # (where arm and side lay touching)
    el = np.linalg.norm(X[E2[:, 0]] - X[E2[:, 1]], axis=1) + 1e-7
    G = coo_matrix((np.concatenate([el, el]), (np.concatenate([E2[:, 0], E2[:, 1]]), np.concatenate([E2[:, 1], E2[:, 0]]))), shape=(nw, nw)).tocsr()
    # (each part's weight smoothed a little along the surface first: the 8-bit, four-a-point weights are speckled)
    A = coo_matrix((np.ones(2 * len(E2)), (np.concatenate([E2[:, 0], E2[:, 1]]), np.concatenate([E2[:, 1], E2[:, 0]]))), shape=(nw, nw)).tocsr()
    deg = np.asarray(A.sum(1)).reshape(-1) + 1
    for _ in range(4): GW = (GW + A @ GW) / deg[:, None]
    lab = GW.argmax(1)
    ns, sc_ = connected_components(coo_matrix((np.ones(len(E2)), (E2[:, 0], E2[:, 1])), shape=(nw, nw)), directed=False)
    ssize = np.bincount(sc_, minlength=ns)[sc_]
    def islands(lab):          # (a stray bit of one part inside another goes to the part round it; a separate piece of
        for _ in range(3):     # skin, like a patch, split by a join is two parts, not strays)
            same = lab[E2[:, 0]] == lab[E2[:, 1]]; e = E2[same]
            nc, cc = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)), directed=False)
            size = np.bincount(cc, minlength=nc); big = np.zeros(NG, int)
            for g in range(NG):
                m = cc[lab == g]
                if len(m): big[g] = size[np.bincount(m).argmax()]
            small = (size[cc] < np.maximum(1, 0.2 * big[lab])) & (size[cc] < 0.25 * ssize)
            if not small.any(): break
            d = E2[~same]; votes = np.zeros((nw, NG))
            for a, b in ((0, 1), (1, 0)):
                f = small[d[:, a]]; np.add.at(votes, (d[f, a], lab[d[f, b]]), 1)
            ch = small & (votes.sum(1) > 0); lab[ch] = votes[ch].argmax(1)
        return lab
    lab = islands(lab)
    planes = {}
    # (the trunk: pelvis, belly and chest by level planes, from the joints: the belt line half-way from the crotch to the
    # waist and a little up, under the chest half-way between the spine's two joints. The weights' own line between the
    # spine bones wanders, and the belly's bone barely shows on some)
    gi = {g: i for i, g in enumerate(parts)}; tri3 = [gi[g] for g in ('pelvis', 'belly', 'chest')]
    yP = (J['pelvis'][1] + J['waist'][1]) / 2 + 0.03; yC = (J['spine1'][1] + J['spine2'][1]) / 2 + float(os.environ.get('YC_OFF', 0))
    if CUTS:
        t3 = np.isin(lab, tri3); y = X[:, 1]
        lab[t3] = np.where(y[t3] < yP, gi['pelvis'], np.where(y[t3] < yC, gi['belly'], gi['chest']))
        lab = islands(lab)
        up = np.array([0.0, 1.0, 0.0])
        planes[tuple(sorted((gi['pelvis'], gi['belly'])))] = (np.array([0, yP, 0.0]), up if gi['belly'] > gi['pelvis'] else -up)
        planes[tuple(sorted((gi['belly'], gi['chest'])))] = (np.array([0, yC, 0.0]), up if gi['chest'] > gi['belly'] else -up)
    if CUTS:
        cent = np.array([X[lab == g].mean(0) if (lab == g).any() else np.zeros(3) for g in range(NG)])
        for _ in range(2):
            pairs = {}
            for a, b in E2[lab[E2[:, 0]] != lab[E2[:, 1]]]:
                k = (min(lab[a], lab[b]), max(lab[a], lab[b])); pairs.setdefault(k, []).extend((a, b))
            for (ga, gb), vs in sorted(pairs.items()):
                vs = np.unique(vs)
                if len(vs) < 10 or ((ga, gb) in planes and ga in tri3 and gb in tri3): continue
                if CUT_SKIP and (parts[ga].split(' ')[0] in CUT_SKIP or parts[gb].split(' ')[0] in CUT_SKIP): continue
                Q = X[vs]; c = Q.mean(0); want = unit(cent[gb] - cent[ga]); fixed = None
                # (the shoulder: square to the arm's line out of the body, tipped by the arm's own line: a T-posed arm's
                # join is upright, a hanging arm's runs from the top of the shoulder down and in to the armpit)
                pa, pb = parts[ga], parts[gb]
                if {pa[:9], pb[:9]} == {'chest', 'upper arm'} or {pa, pb[:9]} == {'chest', 'upper arm'} or {pb, pa[:9]} == {'chest', 'upper arm'}:
                    sx = 1 if (pa + pb).endswith('L') else -1; sh, el = np.array(J['shoulder'], float), np.array(J['elbow'], float)
                    fixed = unit(np.array([sx, 0.0, 0.0]) + 0.35 * unit((el - sh) * [sx, 1, 1]))
                    if pa.startswith('upper arm'): fixed = -fixed
                for it in range(3):          # (a plane through the join, robust to strays: refitted without the furthest)
                    u, s_, vt = np.linalg.svd(Q - c); nrm = vt[2] * (1 if vt[2] @ want >= 0 else -1)
                    if nrm @ want < math.cos(math.radians(40)): nrm = want
                    if fixed is not None: nrm = fixed
                    d = (Q - c) @ nrm; keep = np.abs(d) <= max(0.004, np.percentile(np.abs(d), 85))
                    if keep.sum() < 8: break
                    c = Q[keep].mean(0)
                d = (Q - c) @ nrm
                band = min(CUT_BAND, max(0.012, 1.5 * np.percentile(np.abs(d), 95)))
                R = np.max(np.linalg.norm(Q - c, axis=1)) + 0.02
                near = dijkstra(G, indices=vs, limit=2 * band, directed=False, min_only=True)
                m = np.isfinite(near) & np.isin(lab, (ga, gb)) & (np.linalg.norm(X - c, axis=1) < R)
                dd = (X - c) @ nrm; m &= np.abs(dd) < band
                lab[m] = np.where(dd[m] > 0, gb, ga); planes[(ga, gb)] = (c, nrm)
                if os.environ.get('CUT_DEBUG'): print('  join %s / %s: %d points, band %.3f, R %.3f, n %s, %d relabelled' % (pa if fixed is not None else parts[ga], parts[gb], len(vs), band, R, np.round(nrm, 2), m.sum()))
            lab = islands(lab)
        # (what's left of a join off its plane, out of the band: the part on the wrong side of it grown over, point by
        # point along the join, near the join only)
        for _ in range(40):
            ch = 0
            for a, b in E2[lab[E2[:, 0]] != lab[E2[:, 1]]]:
                ga, gb = lab[a], lab[b]; k = (min(ga, gb), max(ga, gb))
                if k not in planes: continue
                c, nrm = planes[k]; da, db = (X[a] - c) @ nrm, (X[b] - c) @ nrm
                if da * db < 0: continue
                side = k[1] if da > 0 else k[0]
                for v in (a, b):
                    if lab[v] != side: lab[v] = side; ch += 1
            if not ch: break
        lab = islands(lab)
        t3 = np.isin(lab, tri3); lab[t3] = np.where(y[t3] < yP, gi['pelvis'], np.where(y[t3] < yC, gi['belly'], gi['chest']))
    # ---- the cut: every edge between two parts that their plane crosses is split there (or a point near it is on it)
    on = np.zeros(nw, bool); cutp = {}
    P, N, UV = P.copy(), N.copy(), UV.copy(); moved = np.zeros(n, bool)
    CJ, CWt = (np.asarray(carry[0]), np.asarray(carry[1], float)) if carry is not None else (J4, W4.astype(float))
    def blend(p, q, t):
        d = {}
        for j, w in zip(CJ[p], CWt[p]): d[int(j)] = d.get(int(j), 0) + (1 - t) * w
        for j, w in zip(CJ[q], CWt[q]): d[int(j)] = d.get(int(j), 0) + t * w
        top = sorted(d.items(), key=lambda kv: -kv[1])[:4]; top += [(0, 0.0)] * (4 - len(top)); sw = sum(w for _, w in top) or 1
        return [j for j, _ in top], [w / sw for _, w in top]
    mvJ, mvW = {}, {}
    def crossings():
        out = []
        for a, b in E2[lab[E2[:, 0]] != lab[E2[:, 1]]]:
            ga, gb = lab[a], lab[b]; k = (min(ga, gb), max(ga, gb))
            if k not in planes or on[a] or on[b]: continue
            c, nrm = planes[k]; da, db = (X[a] - c) @ nrm, (X[b] - c) @ nrm
            if da * db >= 0: continue
            out.append((a, b, da / (da - db))); out.append((b, a, db / (db - da)))
        return out
    # (a point close to its join is moved onto it, along the edge the join crosses: no sliver of a triangle either side,
    # and the point stays on the skin, its texture and weights carried along that edge)
    if os.environ.get('CUT_ONLY'):      # (debugging: only the joins named, e.g. CUT_ONLY='belly/chest')
        want = os.environ['CUT_ONLY'].split(',')
        for k in list(planes):
            if parts[k[0]] + '/' + parts[k[1]] not in want: del planes[k]
    best = {}
    for a, b, t in crossings():
        if t < SNAP and t * np.linalg.norm(X[b] - X[a]) < SNAP_M and (a not in best or t < best[a][1]): best[a] = (b, t)
    ue = {}
    for tri in T:
        for x, y in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])): ue.setdefault((winv[x], winv[y]), []).append((x, y)); ue.setdefault((winv[y], winv[x]), []).append((y, x))
    copies = {}
    for v in range(n): copies.setdefault(winv[v], []).append(v)
    used = np.zeros(n, bool); used[np.asarray(T).reshape(-1)] = True
    wt = {}
    for ti, tri in enumerate(Tw):
        for v in set(tri.tolist()): wt.setdefault(v, []).append(ti)
    def minang(p0, p1, p2):
        e = [p1 - p0, p2 - p1, p0 - p2]; L = [np.linalg.norm(x) + 1e-12 for x in e]
        return min(math.acos(max(-1, min(1, -(e[i] @ e[(i + 1) % 3]) / (L[i] * L[(i + 1) % 3])))) for i in range(3))
    def ok_move(a, tgt):     # (never a triangle round it made thin or turned over by the move)
        for ti in wt.get(a, []):
            tri = Tw[ti]
            if len(set(tri.tolist())) < 3: continue
            q0 = [X[v] for v in tri]; q1 = [tgt if v == a else X[v] for v in tri]
            n0 = np.cross(q0[1] - q0[0], q0[2] - q0[0]); n1 = np.cross(q1[1] - q1[0], q1[2] - q1[0])
            if n1 @ n0 <= 0.3 * (n0 @ n0) and n0 @ n0 > 0: return False
            if minang(*q1) < min(math.radians(MIN_ANG), minang(*q0)): return False
        return True
    for a, (b, t) in sorted(best.items()):
        if on[b]: continue
        tgt = X[a] * (1 - t) + X[b] * t; Ca = CW[a] * (1 - t) + CW[b] * t
        if not ok_move(a, tgt): continue
        # (a point on a seam in the texture moves only if each copy of it has the edge to follow in its own piece of the
        # texture: a copy without one kept its picture where the point was, and its triangles smeared the texture)
        if any(used[v] and next((y for x, y in ue.get((a, b), []) if x == v), None) is None for v in copies[a]): continue
        for v in copies[a]:
            u = next((y for x, y in ue.get((a, b), []) if x == v), None)
            P[v] = tgt
            if u is not None:
                UV[v] = UV[v] * (1 - t) + UV[u] * t; nn = N[v] * (1 - t) + N[u] * t; N[v] = nn / max(1e-9, np.linalg.norm(nn))
            mvJ[v], mvW[v] = blend(v, u if u is not None else copies[b][0], t); moved[v] = True
        X[a] = tgt; CW[a] = Ca; on[a] = True
    # (a cut that would land within MIN_EDGE of a point (where that point couldn't be moved onto it) goes through the
    # point instead: no hair-thin edge)
    for a, b, t in crossings():
        if (t * np.linalg.norm(X[a] - X[b]) < MIN_EDGE or t < MIN_T) and not on[b]: on[a] = True
    for a, b, t in crossings(): cutp[(a, b)] = t
    if os.environ.get('CUT_DEBUG'):
        left = {}
        for a, b in E2[lab[E2[:, 0]] != lab[E2[:, 1]]]:
            k = (min(lab[a], lab[b]), max(lab[a], lab[b]))
            if (a, b) not in cutp and not (on[a] or on[b]): left[k] = left.get(k, 0) + 1
        print('  joins not on their plane:', {parts[k[0]] + '/' + parts[k[1]] + ('' if k in planes else ' (no plane)'): v for k, v in left.items()})
    # (two cut points closer than MERGE_M across one triangle (a sliver the join crosses lengthwise) are one point: the
    # same place and weights, so no hair-thin triangle between them is pulled apart as the body bends)
    ck = lambda a, b: (a, b) if a < b else (b, a)
    cpos = {k: X[k[0]] * (1 - cutp[k]) + X[k[1]] * cutp[k] for k in cutp if k[0] < k[1]}
    par = {k: k for k in cpos}; box = {k: (cpos[k], cpos[k]) for k in cpos}
    def find(k):
        while par[k] != k: par[k] = par[par[k]]; k = par[k]
        return k
    for tri in Tw:
        ks = [ck(tri[i], tri[(i + 1) % 3]) for i in range(3)]; ks = [k for k in ks if k in cpos]
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)):
                lim = max(MERGE_M, MERGE_REL * min(np.linalg.norm(X[ks[i][0]] - X[ks[i][1]]), np.linalg.norm(X[ks[j][0]] - X[ks[j][1]])))
                if np.linalg.norm(cpos[ks[i]] - cpos[ks[j]]) < lim:
                    ri, rj = find(ks[i]), find(ks[j])
                    if ri == rj: continue
                    lo, hi = np.minimum(box[ri][0], box[rj][0]), np.maximum(box[ri][1], box[rj][1])
                    if np.linalg.norm(hi - lo) > MERGE_SPAN: continue      # (never a chain of them along a big triangle's edges, drawn into one point)
                    par[ri] = rj; box[rj] = (lo, hi)
    groups = {}
    for k in cpos: groups.setdefault(find(k), []).append(k)
    gpos, gwt = {}, {}
    # (a cut point very near a triangle's other corner (a sliver crossed along) is that corner: same place, same weights;
    # kept to a few mm, as the triangle across the cut edge folds by that much)
    for tri in Tw:
        for i in range(3):
            k = ck(tri[i], tri[(i + 1) % 3]); o = tri[(i + 2) % 3]
            if k in cpos and o not in k and np.linalg.norm(cpos[k] - X[o]) < max(MIN_EDGE, min(CORNER_M, CORNER_REL * np.linalg.norm(X[k[0]] - X[k[1]]))):
                r = find(k); gpos[r] = X[o].copy(); gwt[r] = ([int(j) for j in CJ[copies[o][0]]], [float(w) for w in CWt[copies[o][0]]])
    for r, ks in groups.items():
        if len(ks) < 2 or r in gpos: continue
        gpos[r] = np.mean([cpos[k] for k in ks], 0); d = {}
        for k in ks:
            j_, w_ = blend(copies[k[0]][0], copies[k[1]][0], cutp[k])
            for j, w in zip(j_, w_): d[j] = d.get(j, 0) + w / len(ks)
        top = sorted(d.items(), key=lambda kv: -kv[1])[:4]; top += [(0, 0.0)] * (4 - len(top)); sw = sum(w for _, w in top) or 1
        gwt[r] = ([j for j, _ in top], [w / sw for _, w in top])
    # new points per (unwelded) edge
    newP, newN, newUV, newJ, newW, nid = [], [], [], [], [], {}
    def mid(p, q):
        k = (p, q) if p < q else (q, p)
        if k in nid: return nid[k]
        t = cutp[(winv[k[0]], winv[k[1]])]; i = n + len(newP); nid[k] = i; r = find(ck(winv[k[0]], winv[k[1]]))
        newP.append(gpos[r] if r in gpos else P[k[0]] * (1 - t) + P[k[1]] * t); nn = N[k[0]] * (1 - t) + N[k[1]] * t; newN.append(nn / max(1e-9, np.linalg.norm(nn)))
        newUV.append(UV[k[0]] * (1 - t) + UV[k[1]] * t); j_, w_ = gwt[r] if r in gwt else blend(k[0], k[1], t); newJ.append(j_); newW.append(w_); return i
    vlab = lab[winv]; von = on[winv]
    outT, outL = [], []
    def tlabel(tri, fallback):
        for v in tri:
            if v < n and not von[v]: return vlab[v]
        return fallback
    for tri in T:
        a, b, c = int(tri[0]), int(tri[1]), int(tri[2])
        fb = np.bincount(vlab[[a, b, c]]).argmax()
        cs = [(winv[x], winv[y]) in cutp for x, y in ((a, b), (b, c), (c, a))]
        k = sum(cs)
        if k == 0: outT.append((a, b, c)); outL.append(tlabel((a, b, c), fb)); continue
        # (rotated so the cut edges come first in a fixed pattern)
        vv = [a, b, c]
        if k == 1:
            r = cs.index(True); x, y, z = vv[r], vv[(r + 1) % 3], vv[(r + 2) % 3]; m = mid(x, y)
            pieces = [(x, m, z), (m, y, z)]
        elif k == 2:
            r = cs.index(False); x, y, z = vv[(r + 2) % 3], vv[r], vv[(r + 1) % 3]      # (z-x and x-y cut: x alone)
            m1, m2 = mid(x, y), mid(z, x)
            P1, P2 = (newP[m1 - n] if m1 >= n else P[m1]), (newP[m2 - n] if m2 >= n else P[m2])
            pieces = [(x, m1, m2)] + ([(m1, y, z), (m1, z, m2)] if np.linalg.norm(P1 - P[z]) <= np.linalg.norm(P2 - P[y]) else [(m1, y, m2), (y, z, m2)])
        else:
            mab, mbc, mca = mid(a, b), mid(b, c), mid(c, a)
            pieces = [(a, mab, mca), (b, mbc, mab), (c, mca, mbc), (mab, mbc, mca)]
        for pc in pieces: outT.append(pc); outL.append(tlabel(pc, fb))
    m = len(newP)
    # (a triangle squeezed to nothing by merged points goes)
    AP = np.concatenate([P, np.array(newP).reshape(-1, 3)]); TT = np.array(outT, np.int64).reshape(-1, 3)
    el3 = np.stack([np.linalg.norm(AP[TT[:, i]] - AP[TT[:, (i + 1) % 3]], axis=1) for i in range(3)], 1)
    keepT = el3.min(1) > 1e-7; outT = [tuple(x) for x in TT[keepT]]; outL = list(np.array(outL)[keepT])
    mv = np.where(moved)[0]
    J4n = np.array(newJ + [mvJ[v] for v in mv], np.int64).reshape(-1, 4); W4n = np.array(newW + [mvW[v] for v in mv], float).reshape(-1, 4)
    print('smooth cuts: %d joins, %d points moved onto them, %d new points, %d -> %d triangles' % (len(planes), len(mv), m, len(T), len(outT)))
    return dict(P=np.array(newP, np.float32).reshape(-1, 3), N=np.array(newN, np.float32).reshape(-1, 3), UV=np.array(newUV, np.float32).reshape(-1, 2),
                J4=J4n[:m].astype(np.int64), W4=W4n[:m].astype(np.float32), tris=np.array(outT, np.int64), tlab=np.array(outL, np.uint8), parts=parts,
                moved=dict(v=mv, P=P[mv], N=N[mv], UV=UV[mv], J4=J4n[m:].astype(np.int64), W4=W4n[m:].astype(np.float32)))


def recut_glb(path, out=None, force=False):
    """smooth_cuts on a finished detailed rig (<who>_rig.glb): its parts' joins cut smooth in place, every new or moved
    point carrying the skin's own weights from its edge's ends, so the rig moves exactly as it did. The parts come from
    the drivers' weights (each skin bone's drivers, rig.bones[k].c, by its share of the point)."""
    import base64
    js, binb = read_glb(path); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    node = next(nd for nd in js['nodes'] if 'mesh' in nd); rig = node['extras']['rig']
    if rig.get('tpart') and not force: print(path, 'already cut'); return
    P = accessor(js, binb, A['POSITION']).astype(np.float64); N = accessor(js, binb, A['NORMAL']).astype(np.float64)
    UV = accessor(js, binb, A['TEXCOORD_0']).astype(np.float64); T = accessor(js, binb, pr['indices']).reshape(-1, 3).astype(np.int64)
    SJ = accessor(js, binb, A['JOINTS_0']).astype(np.int64); SW = accessor(js, binb, A['WEIGHTS_0']).astype(np.float64) / 255.0
    B = rig['bones']; ND = rig.get('drivers', len(B)); names = [b['name'] for b in B[:ND]]
    C = np.zeros((len(B), ND))
    for k, b in enumerate(B):
        if k < ND: C[k, k] = 1
        else:
            for j, w in b.get('c', []): C[k, j] += w
    DW = np.einsum('nk,nkd->nd', SW, C[SJ]); J4 = np.argsort(-DW, 1)[:, :4]; W4 = np.take_along_axis(DW, J4, 1); W4 /= np.maximum(1e-9, W4.sum(1, keepdims=True))
    sc = smooth_cuts(P, N, UV, T, J4, W4, names, rig['joints'], None, carry=(SJ, SW))
    mv = sc['moved']; P[mv['v']] = mv['P']; N[mv['v']] = mv['N']; UV[mv['v']] = mv['UV']; SJ[mv['v']] = mv['J4']; SW[mv['v']] = mv['W4']
    P = np.concatenate([P, sc['P']]); N = np.concatenate([N, sc['N']]); UV = np.concatenate([UV, sc['UV']])
    SJ = np.concatenate([SJ, sc['J4']]); SW = np.concatenate([SW, sc['W4']]); Tn = sc['tris'].reshape(-1)
    def add(arr, comp, typ, normalized=False, target=None):
        while len(binb) % 4: binb.append(0)
        off = len(binb); data = arr.tobytes(); binb.extend(data)
        bv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: bv['target'] = target
        js['bufferViews'].append(bv)
        acc = {'bufferView': len(js['bufferViews']) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if normalized: acc['normalized'] = True
        js['accessors'].append(acc); return len(js['accessors']) - 1
    i = add(P.astype(np.float32), 5126, 'VEC3', target=34962); js['accessors'][i]['min'] = [float(v) for v in P.min(0)]; js['accessors'][i]['max'] = [float(v) for v in P.max(0)]; A['POSITION'] = i
    A['NORMAL'] = add(N.astype(np.float32), 5126, 'VEC3', target=34962); A['TEXCOORD_0'] = add(UV.astype(np.float32), 5126, 'VEC2', target=34962)
    A['JOINTS_0'] = add(SJ.astype(np.uint8), 5121, 'VEC4', target=34962) if SJ.max() < 256 else add(SJ.astype(np.uint16), 5123, 'VEC4', target=34962)
    q = np.floor(SW * 255 + 0.5).astype(np.int32); q[:, 0] += 255 - q.sum(1)
    A['WEIGHTS_0'] = add(q.astype(np.uint8), 5121, 'VEC4', True, target=34962)
    big = Tn.max() >= 65536; pr['indices'] = add(Tn.astype(np.uint32 if big else np.uint16).reshape(-1, 1), 5125 if big else 5123, 'SCALAR', target=34963)
    rig['parts'] = sc['parts']; rig['tpart'] = base64.b64encode(sc['tlab'].tobytes()).decode()
    for sk in js.get('skins', []):
        if 'extras' in sk and 'rig' in sk['extras']: sk['extras']['rig'] = rig
    binb = compact(js, binb); js['buffers'][0]['byteLength'] = len(binb)
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    while len(binb) % 4: binb.append(0)
    total = 12 + 8 + len(jb) + 8 + len(binb)
    with open(out or path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack('<II', len(binb), 0x004E4942)); f.write(bytes(binb))
    print('wrote', out or path, '%.2f MB' % (total / 1e6))


def compact(js, binb):
    """Only what's still used goes in the file (replaced points, weights and triangles leave their old copies behind)."""
    used = set()
    for m in js['meshes']:
        for pr in m['primitives']:
            used.update(pr['attributes'].values())
            if 'indices' in pr: used.add(pr['indices'])
            for tg in pr.get('targets', []): used.update(tg.values())
    for sk in js.get('skins', []):
        if 'inverseBindMatrices' in sk: used.add(sk['inverseBindMatrices'])
    for an in js.get('animations', []):
        for sm in an['samplers']: used.update((sm['input'], sm['output']))
    amap = {o: n for n, o in enumerate(sorted(used))}
    js['accessors'] = [js['accessors'][o] for o in sorted(used)]
    for m in js['meshes']:
        for pr in m['primitives']:
            pr['attributes'] = {k: amap[v] for k, v in pr['attributes'].items()}
            if 'indices' in pr: pr['indices'] = amap[pr['indices']]
            if 'targets' in pr: pr['targets'] = [{k: amap[v] for k, v in tg.items()} for tg in pr['targets']]
    for sk in js.get('skins', []):
        if 'inverseBindMatrices' in sk: sk['inverseBindMatrices'] = amap[sk['inverseBindMatrices']]
    for an in js.get('animations', []):
        for sm in an['samplers']: sm['input'], sm['output'] = amap[sm['input']], amap[sm['output']]
    views = sorted({a['bufferView'] for a in js['accessors'] if 'bufferView' in a} | {im['bufferView'] for im in js.get('images', []) if 'bufferView' in im})
    out = bytearray(); vmap = {}
    for o in views:
        bv = js['bufferViews'][o]
        while len(out) % 4: out.append(0)
        st = bv.get('byteOffset', 0); data = binb[st:st + bv['byteLength']]; bv['byteOffset'] = len(out); out.extend(data); vmap[o] = len(vmap)
    js['bufferViews'] = [js['bufferViews'][o] for o in views]
    for a in js['accessors']:
        if 'bufferView' in a: a['bufferView'] = vmap[a['bufferView']]
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = vmap[im['bufferView']]
    return out


def write_glb(src, out, J4, W4, bones, rig, cut=None, extra=None, base=None):
    js, binb = read_glb(src)
    def add(arr, comp, typ, normalized=False, target=None):
        while len(binb) % 4: binb.append(0)
        off = len(binb); data = arr.tobytes(); binb.extend(data)
        bv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: bv['target'] = target
        js['bufferViews'].append(bv)
        acc = {'bufferView': len(js['bufferViews']) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if normalized: acc['normalized'] = True
        js['accessors'].append(acc); return len(js['accessors']) - 1
    # weights as bytes adding up to exactly 255
    q = np.floor(W4 * 255 + 0.5).astype(np.int32)
    q[:, 0] += 255 - q.sum(1)
    prim = js['meshes'][0]['primitives'][0]
    if extra is not None:       # (new points: the crotch caps; and points moved: extra['moved'], smooth_cuts)
        for nm, k in (('POSITION', 'P'), ('NORMAL', 'N'), ('TEXCOORD_0', 'UV')):
            if nm not in prim['attributes']: continue
            arr = np.concatenate([base[k] if base is not None else accessor(js, binb, prim['attributes'][nm]), extra[k]]).astype(np.float32)      # (base: the scan's points as subdivide left them)
            if extra.get('moved') is not None: arr[extra['moved']['v']] = extra['moved'][k]
            i = add(arr, 5126, {2: 'VEC2', 3: 'VEC3'}[arr.shape[1]], target=34962)
            if nm == 'POSITION': js['accessors'][i]['min'] = [float(v) for v in arr.min(0)]; js['accessors'][i]['max'] = [float(v) for v in arr.max(0)]
            prim['attributes'][nm] = i
    prim['attributes']['JOINTS_0'] = add(J4.astype(np.uint8), 5121, 'VEC4', target=34962) if J4.max() < 256 else add(J4.astype(np.uint16), 5123, 'VEC4', target=34962)      # (a detailed rig has more than 256 bones)
    prim['attributes']['WEIGHTS_0'] = add(q.astype(np.uint8), 5121, 'VEC4', True, target=34962)
    if cut is not None:
        prim['indices'] = add(cut.astype(np.uint16 if cut.max() < 65536 else np.uint32).reshape(-1, 1), 5123 if cut.max() < 65536 else 5125, 'SCALAR', target=34963)
    # the joints: a hierarchy of nodes at the bones' heads (no rotation in the rest pose), inverse binds = minus the head
    names = [b['name'] for b in bones]; base = len(js['nodes'])
    for b in bones:
        h = np.array(b['head']); ph = np.array(next(x for x in bones if x['name'] == b['parent'])['head']) if b['parent'] else np.zeros(3)
        js['nodes'].append({'name': b['name'], 'translation': [float(v) for v in (h - ph)]})
    for i, b in enumerate(bones):
        kids = [base + j for j, c in enumerate(bones) if c['parent'] == b['name']]
        if kids: js['nodes'][base + i]['children'] = kids
    ibm = np.zeros((len(bones), 16), np.float32)
    for i, b in enumerate(bones):
        m = np.eye(4, dtype=np.float32); m[:3, 3] = -np.array(b['head']); ibm[i] = m.T.reshape(-1)   # (column-major)
    skin = {'joints': [base + i for i in range(len(bones))], 'inverseBindMatrices': add(ibm, 5126, 'MAT4'), 'skeleton': base + names.index('hips'), 'extras': {'rig': rig}}
    js['skins'] = [skin]
    mesh_node = next(i for i, nd in enumerate(js['nodes']) if 'mesh' in nd)
    js['nodes'][mesh_node]['skin'] = 0
    js['nodes'][mesh_node]['extras'] = {'rig': rig}      # (three.js's loader gives the mesh this as userData.rig)
    sc = js['scenes'][js.get('scene', 0)]; sc['nodes'] = sc['nodes'] + [base + names.index('hips')]
    binb = compact(js, binb)
    js['buffers'][0]['byteLength'] = len(binb)
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    while len(binb) % 4: binb.append(0)
    total = 12 + 8 + len(jb) + 8 + len(binb)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack('<II', len(binb), 0x004E4942)); f.write(bytes(binb))
    print('wrote', out, '%.2f MB' % (total / 1e6))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    who = args[0] if args else 'ronnie'; C = CFG[who]
    src = os.path.join(ROOT, C['src']); out = os.path.join(ROOT, C['out'])
    js, binb = read_glb(src)
    prim = js['meshes'][0]['primitives'][0]
    P = accessor(js, binb, prim['attributes']['POSITION']).astype(np.float64)
    idx = accessor(js, binb, prim['indices']).reshape(-1).astype(np.int64)
    if '--measure' in sys.argv: measure(P); return
    J = C['joints']; bones = bones_for(J)
    J4, W4, legside, inv = weights(P, idx, bones, J)
    # the middle finger comes away from the fingers either side of it past the knuckles (scanned fingers are joined up)
    names = [b['name'] for b in bones]; T = idx.reshape(-1, 3); keep = middle_cut(P, T, J4, W4, names, J)
    prim0 = prim['attributes']
    N = accessor(js, binb, prim0['NORMAL']); UV = accessor(js, binb, prim0['TEXCOORD_0'])
    keep2, ex = all_cuts(P, N, UV, T, J4, W4, names, inv, legside, J, mid=keep)
    idx2 = T[keep & keep2].reshape(-1)
    if ex is not None:
        idx2 = np.concatenate([idx2, ex['tris'].reshape(-1)]); J4 = np.concatenate([J4, ex['J4']]); W4 = np.concatenate([W4, ex['W4']])
    rig = {'v': 1, 'who': who, 'joints': J, 'bones': [{'name': b['name'], 'head': b['head'], 'tail': b['tail'], 'parent': b['parent']} for b in bones]}
    write_glb(src, out, J4, W4, bones, rig, cut=idx2, extra=ex)


if __name__ == '__main__':
    main()
