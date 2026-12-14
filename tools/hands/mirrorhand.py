# A hand made again from the same person's other hand, mirrored (the owner's call, 2026-12-14: Ethan's right hand on the
# 2.31.378 model came out of the scan 7cm short, its fingers stubs the rig gave no bones; "build it from his own left
# hand, mirrored, with his own skin, and match the length to his left: still his hand, not a generic one").
#   python3 -I tools/hands/mirrorhand.py -- <in_rig.glb> <out_rig.glb> <to: R|L> [cut]
# Works on the rigged model (assets/squad/<who>_rig.glb as tools/rig/detail.py made it). Both forearms are cut across at
# |x| = cut (metres from the middle of the body, the arms out to the sides; default 0.60: inside the sleeve, short of
# the wrist). The hand being replaced goes; the other hand from GAP past its cut on is copied, mirrored across x = 0:
#   - its points, normals and winding mirrored; its texture coordinates as they are (the same skin);
#   - its skin bones: every bone of that hand gets a twin on this side (head, normal, its drivers' weights, mirrored),
#     made where this side had none (Ethan's right fingers' 24) and moved where it had one; the copy's weights carried
#     over to the twins, bone for bone; each triangle's part (rig.tpart) the twin part;
#   - its last few cm eased onto this forearm's own cross-section, and the two rims sewn together with a narrow band.
# Nothing else in the model moves (the other hand, the body, the face, the pictures). Then: node tools/hands/build.mjs.
import base64, json, os, struct, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'rig'))
import rig_character as RC

EASE = 0.04      # (how far past the cut the copy is eased onto this forearm's cross-section)
GAP = 0.006      # (the copy starts this far past the cut, so the sewing is a band of real triangles)
HAND = ('hand', 'palm', 'thumb', 'index', 'middle', 'ring', 'little', 'fingers')


def split(P, T, f):
    """Every triangle the level set f = 0 crosses split along it, so each lies wholly on one side. Returns the points
    (the new ones on the crossed edges, appended), the triangles, how many each old triangle became, and each new
    point's origin (a, b, t): t of the way from a to b"""
    P = list(P); fv = list(f); memo = {}; out = []; cnt = []; org = []
    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in memo:
            t = fv[a] / (fv[a] - fv[b]); P.append(P[a] + (P[b] - P[a]) * t); fv.append(0.0); org.append((a, b, t)); memo[k] = len(P) - 1
        return memo[k]
    for tri in T:
        s = [fv[v] > 0 for v in tri]
        if all(s) or not any(s): out.append(list(tri)); cnt.append(1); continue
        odd = [i for i in range(3) if s[i] != (sum(s) >= 2)][0]; a, b, c = tri[odd], tri[(odd + 1) % 3], tri[(odd + 2) % 3]
        ab, ac = cut(a, b), cut(a, c)
        out += [[a, ab, ac], [ab, b, c], [ab, c, ac]]; cnt.append(3)
    return np.array(P), np.array(out, dtype=np.int64), np.array(cnt), org


def mixw(j1, w1, j2, w2, t):
    """Two points' four weights blended: the four biggest kept, summing to 1"""
    d = {}
    for j, w, k in ((j1, w1, 1 - t), (j2, w2, t)):
        for a, b in zip(j, w):
            if b > 0: d[int(a)] = d.get(int(a), 0) + b * k
    top = sorted(d.items(), key=lambda x: -x[1])[:4]; s = sum(w for _, w in top) or 1
    top += [(0, 0.0)] * (4 - len(top))
    return [a for a, _ in top], [w / s for _, w in top]


def loops(T, onplane, P):
    """The rims: boundary edges of these triangles with both ends on the cut, chained into closed loops (welded by
    position first: the texture's seams split a rim into pieces)"""
    from collections import Counter, defaultdict
    key = {}; wid = {}
    for v in np.unique(T):
        k = tuple(np.round(P[v] * 2e5).astype(np.int64)); wid[v] = key.setdefault(k, v)
    T = [[wid[v] for v in t] for t in T]
    ec = Counter()
    for t in T:
        for i in range(3): ec[(t[i], t[(i + 1) % 3])] += 1
    nxt = defaultdict(list)
    for (a, b), c in ec.items():
        if (b, a) not in ec and onplane[a] and onplane[b]: nxt[a].append(b)
    seen, out = set(), []
    for s in list(nxt):
        if s in seen: continue
        L, v = [], s
        while v not in seen and nxt.get(v):
            seen.add(v); L.append(v); v = nxt[v][0]
        if len(L) >= 3: out.append(L)
    return out


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    src, dst, to = a[0], a[1], a[2].upper(); cut = float(a[3]) if len(a) > 3 else 0.60
    sg = -1 if to == 'R' else 1; me, other = ('_r', '_l') if to == 'R' else ('_l', '_r')
    js, binb = RC.read_glb(src); binb = bytes(binb); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    P = RC.accessor(js, binb, A['POSITION']).astype(np.float64); N = RC.accessor(js, binb, A['NORMAL']).astype(np.float64)
    UV = RC.accessor(js, binb, A['TEXCOORD_0']).astype(np.float64); J = RC.accessor(js, binb, A['JOINTS_0']).astype(np.int64)
    W = RC.accessor(js, binb, A['WEIGHTS_0']).astype(np.float64); W /= W.sum(1, keepdims=True)
    T = RC.accessor(js, binb, pr['indices']).astype(np.int64).reshape(-1, 3)
    sk = js['skins'][0]; rig = sk['extras']['rig']; B = rig['bones']; names = [x['name'] for x in B]
    tpart = np.frombuffer(base64.b64decode(rig['tpart']), np.uint8).copy(); parts = rig['parts']
    assert len(tpart) == len(T) and names == [js['nodes'][i].get('name') for i in sk['joints']]
    n0, t0 = len(P), len(T)
    oldIBM = RC.accessor(js, binb, sk['inverseBindMatrices']).reshape(-1, 4, 4).astype(np.float64)
    # ---- the bones: a twin on this side for every bone of the other hand
    inHand = lambda nm, sfx: nm.split('_')[0] in HAND and nm.endswith(sfx)
    tw = lambda nm: nm[:-2] + me if nm.endswith(other) else nm[:-2] + other if nm.endswith(me) else nm
    idx = {nm: i for i, nm in enumerate(names)}
    mir = lambda v: [-v[0], v[1], v[2]]
    added = 0; ND = rig.get('drivers', 0)
    for i in range(len(names)):
        nm = names[i]
        # (the hand's bones, and every other skin bone out past the cut: the wrist's correctives and the forearm's last
        # rings hold the copy's skin there too, and this side's sat where its own short hand was)
        if i < ND or not nm.endswith(other) or not (inHand(nm, other) or abs(B[i]['head'][0]) > cut - 0.03): continue
        x = B[i]; t = {**x, 'name': tw(nm), 'head': mir(x['head'])}
        if 'tail' in x: t['tail'] = mir(x['tail'])
        if 'n' in x: t['n'] = mir(x['n'])
        if x.get('parent'): t['parent'] = tw(x['parent'])
        if 'c' in x: t['c'] = [[idx[tw(names[d])], w] for d, w in x['c']]
        if isinstance(x.get('p'), dict) and 'side' in x['p']: t['p'] = {**x['p'], 'side': me[1]}
        if t['name'] in idx: B[idx[t['name']]] = t
        else:
            B.append(t); names.append(t['name']); idx[t['name']] = len(names) - 1; added += 1
            js['nodes'].append({'name': t['name']}); sk['joints'].append(len(js['nodes']) - 1)
    node = {js['nodes'][j]['name']: j for j in sk['joints']}
    moved = {tw(nm) for i, nm in enumerate(names) if i >= ND and nm.endswith(other) and (inHand(nm, other) or abs(B[i]['head'][0]) > cut - 0.03)}
    for nm in moved:
        x = B[idx[nm]]; par = x.get('parent'); ph = B[idx[par]]['head'] if par in idx else [0, 0, 0]
        js['nodes'][node[nm]]['translation'] = [x['head'][k] - ph[k] for k in range(3)]
    for nd in js['nodes']:
        if 'children' in nd: nd['children'] = [c for c in nd['children'] if js['nodes'][c].get('name') not in moved]
    for nm in sorted(moved, key=lambda n: idx[n]):
        par = B[idx[nm]].get('parent')
        if par in node: js['nodes'][node[par]].setdefault('children', []).append(node[nm])
    IBM = np.array([np.eye(4) for _ in B])
    for i, x in enumerate(B):
        if i < len(oldIBM) and x['name'] not in moved: IBM[i] = oldIBM[i]
        else: IBM[i, 3, :3] = -np.array(x['head'])      # (glTF's column-major: the translation in the last row here)
    # (each of the other side's bones to its twin here: the hand's by name (twinned above), the drivers by name, every
    # other skin bone (the forearm's rings, the wrist's correctives) to this side's nearest to its mirrored head: their
    # numbers don't mirror (a ring's bones are numbered the same way round on both arms), so the same name is often the
    # other side of the arm (the copy's wrist bent the wrong way round: Alfie's palm 18mm into a burger, a check)
    # (a side's mark is anywhere in the name: 'wrist_corr_l_01_04', 'forearm_l_04_03' as well as 'hand_01_02_l'; missing
    # those left the copy's wrist skinned to the other arm: Alfie's mirrored test, 22 grips wrong for 1)
    side = lambda nm, sf: (sf[1:] in nm.split('_'))
    jmap = np.arange(len(names))
    mine = [i for i, nm in enumerate(names) if i >= ND and side(nm, me)]; MH = np.array([B[i]['head'] for i in mine])
    for i, nm in enumerate(names):
        if not side(nm, other): continue
        if i < ND or tw(nm) in moved: jmap[i] = idx.get(tw(nm), i); continue
        h = np.array(mir(B[i]['head'])); jmap[i] = mine[int(np.argmin(np.linalg.norm(MH - h, axis=1)))]
    if os.environ.get('MIRROR_BONES_ONLY'):      # (a check: the bones alone)
        rig['bones'] = B
        for nd in js['nodes']:
            if isinstance(nd.get('extras'), dict) and 'rig' in nd['extras']: nd['extras']['rig'] = rig
        W8 = np.round(W * 255).astype(np.int64); W8[np.arange(len(W8)), W8.argmax(1)] += 255 - W8.sum(1)
        return write(js, binb, dst, P.astype(np.float32), N.astype(np.float32), UV.astype(np.float32), J.astype(np.uint16), W8.astype(np.uint8), T, IBM.astype(np.float32))
    # ---- both forearms cut across (each new point's normal, texture and weights from its edge's two ends)
    def cutplane(P, N, UV, J, W, T, tp, f):
        f = f.copy(); f[np.abs(f) < 1e-7] = 1e-7
        P2, T2, cnt, org = split(P, T, f)
        if org:
            o = np.array([(a, b) for a, b, _ in org]); t = np.array([t for _, _, t in org])[:, None]
            n = N[o[:, 0]] + (N[o[:, 1]] - N[o[:, 0]]) * t; N = np.vstack([N, n / np.linalg.norm(n, axis=1, keepdims=True)])
            UV = np.vstack([UV, UV[o[:, 0]] + (UV[o[:, 1]] - UV[o[:, 0]]) * t])
            jw = [mixw(J[a], W[a], J[b], W[b], tt) for a, b, tt in org]
            J = np.vstack([J, np.array([x[0] for x in jw])]); W = np.vstack([W, np.array([x[1] for x in jw])])
        return P2, N, UV, J, W, T2, np.repeat(tp, cnt)
    P, N, UV, J, W, T, tpart = cutplane(P, N, UV, J, W, T, tpart, P[:, 0] * sg - cut)
    P, N, UV, J, W, T, tpart = cutplane(P, N, UV, J, W, T, tpart, -P[:, 0] * sg - (cut + GAP))
    cx = P[T].mean(1)[:, 0]; gone = cx * sg > cut; srcT = cx * -sg > cut + GAP
    keep, keepP = T[~gone], tpart[~gone]
    # ---- the other hand, mirrored
    used = np.unique(T[srcT]); remap = -np.ones(len(P), np.int64); remap[used] = np.arange(len(used)) + len(P)
    P2 = np.vstack([P, P[used] * [-1, 1, 1]]); N2 = np.vstack([N, N[used] * [-1, 1, 1]]); UV2 = np.vstack([UV, UV[used]])
    J2 = np.vstack([J, jmap[J[used]]]); W2 = np.vstack([W, W[used]])
    if os.environ.get('MIRROR_NEAREST_W'):      # (a check: the copy's weights from this side's own nearest points)
        from scipy.spatial import cKDTree
        own = np.where(P[:, 0] * sg > cut)[0]; tr = cKDTree(P[own]); _, k = tr.query(P[used] * [-1, 1, 1]); J2[len(P):] = J[own[k]]; W2[len(P):] = W[own[k]]
    MT = remap[T[srcT]][:, ::-1]      # (winding turned: a mirror turns a surface inside out)
    os_ = 'L' if to == 'R' else 'R'
    pmap = np.array([parts.index(p[:-1] + to) if p.endswith(' ' + os_) and (p[:-1] + to) in parts else i for i, p in enumerate(parts)], np.uint8)
    MTP = pmap[tpart[srcT]]
    onp = (np.abs(np.abs(P2[:, 0]) - cut) < 1e-5) | (np.abs(np.abs(P2[:, 0]) - cut - GAP) < 1e-5)
    rimA = [L for L in loops(keep, onp, P2) if P2[L[0], 0] * sg > 0]; rimB = loops(MT, onp, P2)
    print('rims: forearm', [len(L) for L in rimA], 'copy', [len(L) for L in rimB])
    if not rimA or not rimB: raise SystemExit('no rims found at the cut')
    cen = lambda L: P2[L][:, 1:].mean(0)
    ang = lambda L, c: np.arctan2(P2[L, 2] - c[1], P2[L, 1] - c[0])
    fa = [i for i, p in enumerate(parts) if p.startswith('forearm') and p.endswith(to)]
    sew = []
    for Bm in rimB:
        Am = min(rimA, key=lambda L: np.linalg.norm(cen(L) - cen(Bm)))
        ca, cb = cen(Am), cen(Bm); aa, ab = ang(Am, ca), ang(Bm, cb)
        ra = np.linalg.norm(P2[Am][:, 1:] - ca, axis=1); o = np.argsort(aa); a_s, r_s = aa[o], ra[o]
        a_s = np.r_[a_s[-1] - 2 * np.pi, a_s, a_s[0] + 2 * np.pi]; r_s = np.r_[r_s[-1], r_s, r_s[0]]
        R_at = lambda t: np.interp(((t + np.pi) % (2 * np.pi)) - np.pi, a_s, r_s)
        rb = np.linalg.norm(P2[Bm][:, 1:] - cb, axis=1)
        dB = ca + np.c_[np.cos(ab), np.sin(ab)] * R_at(ab)[:, None] - P2[Bm][:, 1:]
        ob = np.argsort(ab); b_s = ab[ob]; d_s = dB[ob]
        b_s = np.r_[b_s[-1] - 2 * np.pi, b_s, b_s[0] + 2 * np.pi]; d_s = np.r_[d_s[-1:], d_s, d_s[:1]]
        ids = np.arange(len(P), len(P2)); dx = np.abs(P2[ids, 0]) - cut - GAP
        near = ids[(dx >= -1e-6) & (dx < EASE) & (np.linalg.norm(P2[ids][:, 1:] - cb, axis=1) < 3 * rb.max())]
        t = np.arctan2(P2[near, 2] - cb[1], P2[near, 1] - cb[0]); w = (1 - np.clip((np.abs(P2[near, 0]) - cut - GAP) / EASE, 0, 1)) ** 2
        for k in range(2): P2[near, 1 + k] += np.interp(t, b_s, d_s[:, k]) * w
        aA = ang(Am, ca); iA = int(np.argmin(aA)); aB = ang(Bm, ca)
        iB = int(np.argmin(np.abs(((aB - aA[iA] + np.pi) % (2 * np.pi)) - np.pi)))
        A2 = Am[iA:] + Am[:iA]; B2 = Bm[iB:] + Bm[:iB]
        uA = np.unwrap(ang(A2, ca)); uB = np.unwrap(ang(B2, ca))
        if (uA[-1] - uA[0]) * (uB[-1] - uB[0]) < 0: B2 = [B2[0]] + B2[1:][::-1]; uB = np.unwrap(ang(B2, ca))
        uA = (uA - uA[0]) * np.sign(uA[-1] - uA[0] or 1); uB = (uB - uB[0]) * np.sign(uB[-1] - uB[0] or 1)
        i = j = 0; nA, nB = len(A2), len(B2)
        while i < nA or j < nB:
            ta = uA[i + 1] if i + 1 < nA else 2 * np.pi; tb = uB[j + 1] if j + 1 < nB else 2 * np.pi
            if (ta <= tb and i < nA) or j >= nB: sew.append([A2[i], A2[(i + 1) % nA], B2[j % nB]]); i += 1
            else: sew.append([A2[i % nA], B2[(j + 1) % nB], B2[j]]); j += 1
    sew = np.array(sew, np.int64)
    e = {(t[k], t[(k + 1) % 3]) for t in keep for k in range(3)}
    if sum(1 for s in sew for k in range(3) if (s[k], s[(k + 1) % 3]) in e): sew = sew[:, ::-1]
    sewP = np.full(len(sew), fa[0] if fa else keepP[0], np.uint8)
    T2 = np.vstack([keep, MT, sew]); TP = np.concatenate([keepP, MTP, sewP])
    used2 = np.unique(T2); m = -np.ones(len(P2), np.int64); m[used2] = np.arange(len(used2))
    P3, N3, UV3, T3, J3, W3 = P2[used2], N2[used2], UV2[used2], m[T2], J2[used2].astype(np.uint16), W2[used2]
    W3 = W3 / W3.sum(1, keepdims=True); W8 = np.round(W3 * 255).astype(np.int64)
    W8[np.arange(len(W8)), W8.argmax(1)] += 255 - W8.sum(1); W8 = W8.astype(np.uint8)
    rig['bones'] = B; rig['tpart'] = base64.b64encode(TP.astype(np.uint8).tobytes()).decode()
    for nd in js['nodes']:      # (the mesh's node carries the rig too: that's the copy the game reads)
        if isinstance(nd.get('extras'), dict) and 'rig' in nd['extras']: nd['extras']['rig'] = rig
    print(f'{src} -> {dst}: {to} hand from the other, mirrored: points {n0} -> {len(P3)}, triangles {t0} -> {len(T3)}, sewn {len(sew)}, bones added {added}, moved {len(moved) - added}')
    write(js, binb, dst, P3.astype(np.float32), N3.astype(np.float32), UV3.astype(np.float32), J3, W8, T3, IBM.astype(np.float32))


def write(js, binb, out, P, N, UV, J, W, T, IBM):
    """The glb with its mesh, weights and bind matrices replaced; its pictures and everything else as they were"""
    pr = js['meshes'][0]['primitives'][0]; sk = js['skins'][0]
    keep_bv = sorted({im['bufferView'] for im in js.get('images', []) if 'bufferView' in im})
    nb = bytearray(); bvs = []; remap = {}
    for i in keep_bv:
        bv = js['bufferViews'][i]; o = bv.get('byteOffset', 0); d = binb[o:o + bv['byteLength']]
        while len(nb) % 4: nb.append(0)
        remap[i] = len(bvs); bvs.append({'buffer': 0, 'byteOffset': len(nb), 'byteLength': len(d)}); nb.extend(d)
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = remap[im['bufferView']]
    accs = []
    def add(arr, comp, typ, target=None, mm=False, norm=False):
        while len(nb) % 4: nb.append(0)
        d = np.ascontiguousarray(arr).tobytes(); bv = {'buffer': 0, 'byteOffset': len(nb), 'byteLength': len(d)}
        if target: bv['target'] = target
        bvs.append(bv); nb.extend(d)
        a = {'bufferView': len(bvs) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        if norm: a['normalized'] = True
        accs.append(a); return len(accs) - 1
    big = len(P) > 65535
    pr['attributes'] = {'POSITION': add(P, 5126, 'VEC3', 34962, True), 'NORMAL': add(N, 5126, 'VEC3', 34962), 'TEXCOORD_0': add(UV, 5126, 'VEC2', 34962),
                        'JOINTS_0': add(J, 5123, 'VEC4', 34962), 'WEIGHTS_0': add(W, 5121, 'VEC4', 34962, norm=True)}
    pr['indices'] = add(T.reshape(-1).astype(np.uint32 if big else np.uint16), 5125 if big else 5123, 'SCALAR', 34963)
    sk['inverseBindMatrices'] = add(IBM.reshape(-1, 16), 5126, 'MAT4')
    js['bufferViews'] = bvs; js['accessors'] = accs; js['buffers'] = [{'byteLength': len(nb)}]
    jb = json.dumps(js, separators=(',', ':')).encode()
    while len(jb) % 4: jb += b' '
    while len(nb) % 4: nb.append(0)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(nb)))
        f.write(struct.pack('<II', len(jb), 0x4E4F534A)); f.write(jb); f.write(struct.pack('<II', len(nb), 0x004E4942)); f.write(nb)


if __name__ == '__main__':
    main()
