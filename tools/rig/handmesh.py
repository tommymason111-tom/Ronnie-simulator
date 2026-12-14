# THE HANDS REBUILT FINE ENOUGH TO BEND (the owner, 2026-12-12: "create sufficient topology around each finger joint to
# support natural bending without stretching, collapsing or tearing ... preserve character-specific hand sizes, skin
# tones and proportions"). The game models' hands were their scans cut down to 250-670 triangles a hand: edges 10-17mm,
# two or three rings to a finger's segment, nothing to bend round. Each hand is rebuilt from its own surface:
#   - every edge on a finger or thumb split until it's under FINGER_EDGE long, on the palm and the back of the hand
#     under PALM_EDGE (each split on the surface's own curve: new points placed on a smooth patch through the old, so a
#     finger comes out round, not faceted), the skin's picture carried across exactly;
#   - then evened out (Taubin: no shrinking), holes in the hand closed, the skin's facing worked out again;
#   - nothing else on the model moves: the head, the body, a watch or a sleeve keep every point as it was, and its
#     picture is the same picture, byte for byte.
#   python3 -I tools/rig/handmesh.py -- <in.glb> <out.glb> <who>   (in: the game source, mouth not yet cut)
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig_character as RC

FINGER_EDGE = float(os.environ.get('FINGER_EDGE', '0.0045'))
PALM_EDGE = float(os.environ.get('PALM_EDGE', '0.008'))
TAUBIN = int(os.environ.get('HAND_TAUBIN', '6'))
SEPARATE = int(os.environ.get('HAND_SEPARATE', '1')); GAP = float(os.environ.get('HAND_GAP', '0.0005'))


def write_glb_arrays(src, out, P, N, UV, T):
    """The glb at src with its one mesh's points, normals, picture coordinates and triangles replaced (its pictures,
    materials and everything else kept, byte for byte)"""
    js, binb = RC.read_glb(src); binb = bytes(binb); pr = js['meshes'][0]['primitives'][0]
    keep_bv = set()
    for im in js.get('images', []):
        if 'bufferView' in im: keep_bv.add(im['bufferView'])
    nb = bytearray(); bvs = []; remap = {}
    for i in sorted(keep_bv):
        bv = js['bufferViews'][i]; o = bv.get('byteOffset', 0); d = binb[o:o + bv['byteLength']]
        while len(nb) % 4: nb.append(0)
        remap[i] = len(bvs); bvs.append({'buffer': 0, 'byteOffset': len(nb), 'byteLength': len(d)}); nb.extend(d)
    accs = []
    def add(arr, comp, typ, target, mm=False):
        while len(nb) % 4: nb.append(0)
        d = arr.tobytes(); bvs.append({'buffer': 0, 'byteOffset': len(nb), 'byteLength': len(d), 'target': target}); nb.extend(d)
        a = {'bufferView': len(bvs) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    ip = add(P.astype(np.float32), 5126, 'VEC3', 34962, True); inn = add(N.astype(np.float32), 5126, 'VEC3', 34962); iu = add(UV.astype(np.float32), 5126, 'VEC2', 34962)
    ii = add(T.reshape(-1).astype(np.uint32), 5125, 'SCALAR', 34963)
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = remap[im['bufferView']]
    js['bufferViews'] = bvs; js['accessors'] = accs
    pr['attributes'] = {'POSITION': ip, 'NORMAL': inn, 'TEXCOORD_0': iu}; pr['indices'] = ii
    for k in ('targets',):
        pr.pop(k, None)
    js['buffers'] = [{'byteLength': len(nb)}]
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    while len(nb) % 4: nb.append(0)
    import struct
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(nb)))
        f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb); f.write(struct.pack('<II', len(nb), 0x004E4942)); f.write(nb)


def hand_frames(J):
    """Each hand's line (wrist to fingertips) and where its knuckles are along it, from the model's joints (one side's,
    mirrored)"""
    out = {}
    for s, sx in (('l', 1), ('r', -1)):
        wr = np.array(J['wrist']) * [sx, 1, 1]; kn = np.array(J['knuckle']) * [sx, 1, 1]; tp = np.array(J['tip']) * [sx, 1, 1]
        ax = (tp - wr) / np.linalg.norm(tp - wr); out[s] = dict(wr=wr, ax=ax, kt=float((kn - wr) @ ax), L=float((tp - wr) @ ax))
    return out


def main():
    a = sys.argv[sys.argv.index('--') + 1:]; src, dst, who = a[0], a[1], a[2]
    import bpy, bmesh
    C = json.load(open(os.path.join(RC.ROOT, 'tools/rig/chars.json')))[who]; HF = hand_frames(C['joints'])
    js, binb = RC.read_glb(src); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = RC.accessor(js, binb, A['POSITION']).astype(float); UV = RC.accessor(js, binb, A['TEXCOORD_0']).astype(float); N0 = RC.accessor(js, binb, A['NORMAL']).astype(float)
    T = RC.accessor(js, binb, pr['indices']).astype(np.int64).reshape(-1, 3)
    n0, t0 = len(P), len(T)
    # (only the hands, and a ring of triangles round each where it meets the forearm, are rebuilt: every other triangle
    # of the model is written back exactly as it was, its points too)
    def zone_np(Q):
        z = np.zeros(len(Q), int)
        for f in HF.values():
            q = Q - f['wr']; t = q @ f['ax']; r = np.linalg.norm(q - np.outer(t, f['ax']), axis=1)
            inz = (t > -0.004) & (t < f['L'] + 0.03) & (r < 0.11); z[inz] = np.maximum(z[inz], np.where((t[inz] > f['kt'] - 0.012) | (r[inz] > 0.045), 2, 1))
        return z
    zp = zone_np(P); subF = (zp[T] > 0).any(1)
    vin = np.zeros(len(P), bool); vin[T[subF].reshape(-1)] = True; subF |= vin[T].any(1)      # (one more ring)
    keepT = T[~subF]; T = T[subF]
    # (welded by place: a scan's points are split along its picture's seams; the split edges get their own, matching, splits)
    key = np.round(P / 1e-6).astype(np.int64); uq, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    W = np.zeros((len(uq), 3)); np.add.at(W, inv, P); W /= np.bincount(inv)[:, None]
    TW = inv[T]; okf = (TW[:, 0] != TW[:, 1]) & (TW[:, 1] != TW[:, 2]) & (TW[:, 0] != TW[:, 2])
    # (and never the same triangle twice: Blender can't hold two faces on the same three points)
    sk = np.sort(TW, 1); _, first = np.unique(sk, axis=0, return_index=True); dup = np.ones(len(T), bool); dup[first] = False; okf &= ~dup
    if (~okf).any(): print('triangles in the hands dropped (collapsed or doubled):', int((~okf).sum()), flush=True)
    T = T[okf]; TW = TW[okf]
    used = np.unique(TW); remapW = -np.ones(len(W), np.int64); remapW[used] = np.arange(len(used)); W = W[used]; TW = remapW[TW]
    # (each welded point's first original point, for its normal)
    firstOf = np.zeros(len(uq), np.int64); firstOf[inv[::-1]] = np.arange(len(P))[::-1]; firstOf = firstOf[used]
    me = bpy.data.meshes.new('m'); me.from_pydata(W.tolist(), [], TW.tolist()); me.update()
    uvl = me.uv_layers.new(name='uv'); lu = UV[T].reshape(-1, 2); uvl.data.foreach_set('uv', lu.reshape(-1))
    print('mesh built', len(W), len(T), flush=True)
    bm = bmesh.new(); bm.from_mesh(me); uvk = bm.loops.layers.uv['uv']
    # (the old points' own normals kept for everything not rebuilt)
    def zone(co):
        """0: not a hand; 1: palm and back; 2: a finger or the thumb"""
        p = np.array(co)
        for s, f in HF.items():
            q = p - f['wr']; t = q @ f['ax']; r = np.linalg.norm(q - t * f['ax'])
            if -0.004 < t < f['L'] + 0.03 and r < 0.11:
                return 2 if (t > f['kt'] - 0.012 or r > 0.045) else 1      # (past the knuckles, or out at the side: the thumb)
        return 0
    bm.verts.ensure_lookup_table()
    vz = {v.index: zone(v.co) for v in bm.verts}
    hand_v = {v for v in bm.verts if vz[v.index] > 0}
    for it in range(8):
        E = []
        for e in bm.edges:
            v0, v1 = e.verts
            if v0 not in hand_v or v1 not in hand_v: continue
            lim = FINGER_EDGE if max(zone(v0.co), zone(v1.co)) == 2 else PALM_EDGE
            if e.calc_length() > lim: E.append(e)
        if not E: break
        print('splitting', len(E), flush=True)
        res = bmesh.ops.subdivide_edges(bm, edges=E, cuts=1, use_grid_fill=False, smooth=1.0, smooth_falloff='SMOOTH', use_smooth_even=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        for v in res['geom_inner']:
            if isinstance(v, bmesh.types.BMVert): hand_v.add(v)
        print('split pass %d: %d edges, %d triangles' % (it, len(E), len(bm.faces)))
    hand_v = {v for v in hand_v if v.is_valid}
    # FINGERS THE SCAN JOINED, PARTED (the owner, 2026-12-12: "fingers incorrectly connected or fused together ... separate
    # finger geometry"): across the hand past the knuckles, the four fingers' lanes (fanning out from behind the wrist, as
    # wide as a hand's fingers are: little 21%, ring 24%, middle 27%, index 28% of the four); wherever skin runs on across a
    # lane's edge further out than the web between two fingers, the two are one lump in the scan: it's cut along that edge
    # (a plane through it, square to the palm), each side closed flat on the cut and set a little apart from the other
    if SEPARATE:
        bm.verts.ensure_lookup_table(); hand_v = {v for v in bm.verts if zone(v.co) > 0}
        for s_, f in HF.items():
            hvs = [v for v in hand_v if v.is_valid and zone(v.co) > 0 and np.dot(np.array(v.co) - f['wr'], f['ax']) > -0.01 and np.linalg.norm((np.array(v.co) - f['wr']) - np.dot(np.array(v.co) - f['wr'], f['ax']) * f['ax']) < 0.11]
            print('separate', s_, 'hand points', len(hvs), 'of', len(hand_v), 'zoned', sum(1 for v in hand_v if v.is_valid and zone(v.co) > 0), flush=True)
            if len(hvs) < 100: continue
            Q = np.array([v.co[:] for v in hvs]); a_ = f['ax']; q = Q - f['wr']; t = q @ a_; lat = q - np.outer(t, a_)
            HL = max(1e-3, t.max())
            # (the thumb's side: where the hand reaches out furthest to the side, short of the fingers' half)
            mid = (t > 0.15 * HL) & (t < 0.5 * HL); r_ = np.linalg.norm(lat, axis=1)
            if not mid.any(): continue
            w_ = lat[mid][np.argmax(r_[mid])]; w_ = w_ / max(1e-9, np.linalg.norm(w_))
            n_ = np.cross(a_, w_) * (1 if s_ == 'l' else -1); n_ /= np.linalg.norm(n_); w_ = np.cross(n_, a_) * (1 if s_ == 'l' else -1); w_ /= np.linalg.norm(w_)
            if np.dot(lat[mid][np.argmax(r_[mid])], w_) < 0: w_ = -w_
            u = q @ w_; kt = f['kt']
            # the fingers' points: past the knuckles, not the thumb (the thumb: out at the thumb's side short of the fingers)
            fin = (t > kt + 0.02 * HL) & ~((u > np.percentile(u[t > kt], 92)) & (t < kt + 0.25 * (HL - kt)))
            print('  finger points', int(fin.sum()), flush=True)
            if fin.sum() < 50: continue
            tO = -0.6 * HL; uO = u[fin].mean(); ph = np.arctan2(u[fin] - uO, t[fin] - tO); lo, hi = np.percentile(ph, 1), np.percentile(ph, 99)
            fr = np.array([0.21, 0.24, 0.27, 0.28]); cum = np.cumsum(fr)[:3] / fr.sum()
            cuts = 0; ring_cache = {}
            hand_faces = [g for g in bm.faces if all(v in hand_v for v in g.verts)]
            for kk, cfrac in enumerate(cum):
                pb = lo + cfrac * (hi - lo)
                d3 = np.cos(pb) * a_ + np.sin(pb) * w_; pn = np.cross(d3, n_); pn /= np.linalg.norm(pn)
                po = f['wr'] + tO * a_ + uO * w_
                # (only out past the web between the two fingers: a third of the way from the knuckles to the tips)
                tweb = kt + 0.3 * (HL - kt)
                def side(v): return np.dot(np.array(v.co if hasattr(v, 'co') else v) - po, pn)
                faces = [fc for fc in bm.faces if all(v in hand_v for v in fc.verts) and all(np.dot(np.array(v.co) - f['wr'], a_) > tweb for v in fc.verts)
                         and min(side(v) for v in fc.verts) < 0 < max(side(v) for v in fc.verts)]
                # (only where the skin out there is one lump across the edge: cut across the hand at that distance, the ring
                # of skin the face is on reaches well over to both sides of the edge (a finger merely leaning over it doesn't))
                lane_w = (hi - lo) * (HL - tO) * 0.22
                def fused_at(fc):
                    c = np.array(fc.calc_center_median()); tc = np.dot(c - f['wr'], a_); key = round(tc / 0.003)
                    R = ring_cache.get((kk, key))
                    if R is None:
                        t0 = key * 0.003; ft = [g for g in hand_faces if min(np.dot(np.array(v.co) - f['wr'], a_) for v in g.verts) < t0 < max(np.dot(np.array(v.co) - f['wr'], a_) for v in g.verts)]
                        # (rings: those faces joined by the edges they share that cross t0)
                        idx = {g: i for i, g in enumerate(ft)}; par = list(range(len(ft)))
                        def fd(i):
                            while par[i] != i: par[i] = par[par[i]]; i = par[i]
                            return i
                        for g in ft:
                            for e in g.edges:
                                if (np.dot(np.array(e.verts[0].co) - f['wr'], a_) - t0) * (np.dot(np.array(e.verts[1].co) - f['wr'], a_) - t0) < 0:
                                    for g2 in e.link_faces:
                                        if g2 is not g and g2 in idx: par[fd(idx[g])] = fd(idx[g2])
                        R = {}
                        for g in ft:
                            r = fd(idx[g]); sd = side(g.calc_center_median()); lo2, hi2 = R.get(r, (0.0, 0.0)); R[r] = (min(lo2, sd), max(hi2, sd))
                        R = (R, {g: fd(idx[g]) for g in ft}); ring_cache[(kk, key)] = R
                    rr = R[1].get(fc)
                    if rr is None: return False
                    lo2, hi2 = R[0][rr]
                    # (one lump: wider across than one finger is (a finger ~8.5% of the hand's length across), reaching well
                    # over to both sides of the lane's edge)
                    return (hi2 - lo2) > 1.55 * 0.085 * HL and -lo2 > 0.25 * 0.085 * HL and hi2 > 0.25 * 0.085 * HL
                faces = [fc for fc in faces if fused_at(fc)]
                print('  lane', kk, 'faces crossing (joined)', len(faces), flush=True)
                if len(faces) < 6: continue
                geom = list({e for fc in faces for e in fc.edges}) + faces + list({v for fc in faces for v in fc.verts})
                res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=po.tolist(), plane_no=pn.tolist(), dist=1e-6)
                cut_e = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge) and len(e.link_faces) == 2]
                if len(cut_e) < 4: continue
                for e in res['geom_cut']:
                    if isinstance(e, bmesh.types.BMVert): hand_v.add(e)
                sp = bmesh.ops.split_edges(bm, edges=cut_e)
                for v in sp.get('verts', []): hand_v.add(v)
                # each side's open edge: its own chain, closed flat (its points on the plane), the two set apart
                bnd = [e for e in bm.edges if e.is_boundary and all(abs(side(v)) < 2e-5 for v in e.verts) and all(v in hand_v for v in e.verts)]
                for sg in (-1, 1):
                    se = [e for e in bnd if sg * side(e.link_faces[0].calc_center_median()) > 0]
                    if len(se) < 3: continue
                    # (the chain's points in order; a lone run closed by an edge between its two ends)
                    adjv = {}
                    for e in se:
                        for v in e.verts: adjv.setdefault(v, []).append(e.other_vert(v))
                    ends = [v for v, l in adjv.items() if len(l) == 1]
                    start = ends[0] if ends else se[0].verts[0]; chain = [start]; prev = None
                    while True:
                        nx = [w for w in adjv[chain[-1]] if w is not prev and w not in chain[-2:]]
                        if not nx or nx[0] is start: break
                        prev = chain[-1]; chain.append(nx[0])
                        if len(chain) > len(adjv): break
                    if len(chain) < 3: continue
                    try:
                        fnew = bm.faces.new(chain)
                        r2 = bmesh.ops.triangulate(bm, faces=[fnew], quad_method='BEAUTY', ngon_method='BEAUTY')
                        for fc in r2['faces']:
                            for l in fc.loops:      # (the cap's picture: its edge's own)
                                o = min(l.vert.link_loops, key=lambda L: 0 if L.face is fc else 1); 
                                cands = [L for L in l.vert.link_loops if L.face is not fc and L.face not in r2['faces']]
                                if cands: l[uvk].uv = cands[0][uvk].uv
                        fc_n = np.array(r2['faces'][0].normal)
                        if np.dot(fc_n, pn) * sg < 0:      # (facing out of its own finger)
                            pass
                        bmesh.ops.reverse_faces(bm, faces=[fc for fc in r2['faces'] if np.dot(np.array(fc.normal), pn) * sg > 0]) if False else None
                    except ValueError:
                        continue
                    for v in chain:
                        if not v.is_valid: continue
                        if abs(side(v)) < 2e-5: v.co = (np.array(v.co) + sg * GAP * pn).tolist()
                cuts += 1
            print('fingers parted on %s: %d of 3' % (s_, cuts), flush=True)
        bmesh.ops.recalc_face_normals(bm, faces=[fc for fc in bm.faces if all(v in hand_v for v in fc.verts)])
    # holes in the hand: open edge loops wholly in it (a scan's gap), closed
    bnd = [e for e in bm.edges if e.is_boundary and e.verts[0] in hand_v and e.verts[1] in hand_v]
    if bnd:
        r = bmesh.ops.holes_fill(bm, edges=bnd, sides=60); nf = len(r['faces'])
        if nf: bmesh.ops.triangulate(bm, faces=[f for f in r['faces'] if len(f.verts) > 3]); print('holes in the hands closed:', nf)
    hand_v = {v for v in hand_v if v.is_valid}; hand_v |= {v for f in bm.faces for v in f.verts if all(w in hand_v or zone(w.co) > 0 for w in f.verts) and zone(v.co) > 0}
    # evened out (Taubin): the hand's own points, its edge (where it meets the forearm) held
    edge_v = {v for v in hand_v if any(w not in hand_v for e in v.link_edges for w in e.verts) or v.is_boundary}
    mv = [v for v in hand_v if v not in edge_v and v.is_valid]
    for it in range(TAUBIN):
        for lam in (0.5, -0.53):
            new = {}
            for v in mv:
                nb = [e.other_vert(v) for e in v.link_edges]
                if not nb: continue
                c = sum((w.co for w in nb), v.co * 0) / len(nb); new[v] = v.co + lam * (c - v.co)
            for v, c in new.items(): v.co = c
    ng = [f for f in bm.faces if len(f.verts) > 3]
    if ng: bmesh.ops.triangulate(bm, faces=ng)
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if all(v in hand_v for v in f.verts)])
    bm.verts.index_update(); bm.faces.ensure_lookup_table()
    # out: one game point for each place and picture coordinate
    Pn = np.array([v.co[:] for v in bm.verts]); FN = np.array([f.normal[:] for f in bm.faces])
    VN = np.zeros_like(Pn)
    for f in bm.faces:
        for v in f.verts: VN[v.index] += np.array(f.normal) * f.calc_area()
    VN /= np.maximum(1e-12, np.linalg.norm(VN, axis=1))[:, None]
    isH = np.zeros(len(Pn), bool); isH[[v.index for v in hand_v if v.is_valid]] = True
    idx_map = {}; outP, outN, outUV, outT = [], [], [], []
    nW = len(W)
    for f in bm.faces:
        tri = []
        for l in f.loops:
            v = l.vert.index; uv = l[uvk].uv; k = (v, round(uv.x, 6), round(uv.y, 6))
            j = idx_map.get(k)
            if j is None:
                j = idx_map[k] = len(outP); outP.append(Pn[v]); outUV.append((uv.x, uv.y))
                outN.append(N0[firstOf[v]] if (v < nW and not isH[v]) else VN[v])
            tri.append(j)
        outT.append(tri)
    # (the untouched rest: its own points, as they were, ahead of the rebuilt hands')
    ku = np.unique(keepT); km = -np.ones(len(P), np.int64); km[ku] = np.arange(len(ku))
    outP = np.concatenate([P[ku], np.array(outP)]); outN = np.concatenate([N0[ku], np.array(outN)]); outUV = np.concatenate([UV[ku], np.array(outUV)])
    outT = np.concatenate([km[keepT], np.array(outT) + len(ku)])
    write_glb_arrays(src, dst, outP, outN, outUV, outT)
    nh0 = None
    print('%s: %d -> %d points, %d -> %d triangles (the hands: %d points)' % (who, n0, len(outP), t0, len(outT), int(isH.sum())))


if __name__ == '__main__':
    main()
