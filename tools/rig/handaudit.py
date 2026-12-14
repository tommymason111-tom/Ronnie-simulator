# THE HANDS, INSPECTED (the owner, 2026-12-12: "individually inspect both hands of every character model"): each rigged
# model's two hands measured off the model itself (its own skin and bones, not the rig's guesses):
#   - pieces: the hand's skin in one piece (a loose bit: a nail, a ring, a shard of scan)
#   - holes: open edges inside the hand (a scan's hole, a cut that was never closed)
#   - fingers apart: cut across the fingers at a few places between the knuckles and the tips, how many separate
#     rings of skin each cut makes (four apart; three or fewer, some are joined up in the scan)
#   - thickness: the wrist's girth against the forearm's and the palm's (a thin wrist, a sudden step)
#   - detail: triangles on each finger and how long their edges are (enough rings at a knuckle to bend round it)
#   - skin: the hand's colour against the forearm's (a mismatched or damaged texture)
#   - bones: every finger's three joints and the thumb's three, where they sit
# Usage: python3 tools/rig/handaudit.py [who,...] [--json out.json]
import json, os, sys, math
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC

ROOT = RC.ROOT


def weld(P, tol=2e-5):
    key = np.round(P / tol).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); return inv.reshape(-1)


def components(n, edges):
    par = np.arange(n)
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b in edges:
        ra, rb = f(a), f(b)
        if ra != rb: par[ra] = rb
    return np.array([f(i) for i in range(n)])


def ring_count(P, T, a0, ax, t0):
    """Separate rings of skin a plane across the hand at t0 (along ax from a0) cuts: triangles that straddle it, joined
    by the edges they share that straddle it too"""
    t = (P - a0) @ ax; tt = t[T]; st = (tt.min(1) < t0) & (tt.max(1) > t0); S = np.where(st)[0]
    if not len(S): return 0, []
    E = {}
    for k, tri in enumerate(T[S]):
        for i, j in ((0, 1), (1, 2), (2, 0)):
            a, b = sorted((tri[i], tri[j]))
            if (t[a] - t0) * (t[b] - t0) < 0: E.setdefault((a, b), []).append(k)
    links = [(v[0], v[1]) for v in E.values() if len(v) == 2]
    lab = components(len(S), links); u, cnt = np.unique(lab, return_counts=True)
    # (each ring's size across: its points' spread)
    rings = []
    for r in u:
        tri = T[S[lab == r]].reshape(-1); q = P[np.unique(tri)]; rings.append(float(np.linalg.norm(q.max(0) - q.min(0))))
    return len(u), rings


def girth(P, T, a0, ax, t0):
    """The skin's girth at a cut across the arm: the length of its biggest ring"""
    t = (P - a0) @ ax; tt = t[T]; st = (tt.min(1) < t0) & (tt.max(1) > t0); L = 0.0
    for tri in T[st]:
        pts = []
        for i, j in ((0, 1), (1, 2), (2, 0)):
            a, b = tri[i], tri[j]
            if (t[a] - t0) * (t[b] - t0) < 0: f = (t0 - t[a]) / (t[b] - t[a]); pts.append(P[a] + f * (P[b] - P[a]))
        if len(pts) == 2: L += float(np.linalg.norm(pts[0] - pts[1]))
    return L


def audit(who, C):
    path = os.path.join(ROOT, C['out']); js, binb = RC.read_glb(path); pr = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, binb, pr['attributes']['POSITION']).astype(float); UV = RC.accessor(js, binb, pr['attributes']['TEXCOORD_0']).astype(float)
    JI = RC.accessor(js, binb, pr['attributes']['JOINTS_0']).astype(int); JW = RC.accessor(js, binb, pr['attributes']['WEIGHTS_0']).astype(float)
    if JW.max() > 1.5: JW = JW / 255.0
    T = RC.accessor(js, binb, pr['indices']).astype(int).reshape(-1, 3)
    skin = js['skins'][0]; names = [js['nodes'][j].get('name', '') for j in skin['joints']]
    rig = js['nodes'][0].get('extras', {}).get('rig', {}); rb = {b['name']: b for b in rig.get('bones', [])}
    # (the base colour picture, for the skin's colour)
    import cv2
    mat = js['materials'][pr['material']]; tex = mat['pbrMetallicRoughness']['baseColorTexture']['index']; im = js['images'][js['textures'][tex]['source']]; bv = js['bufferViews'][im['bufferView']]
    img = cv2.imdecode(np.frombuffer(binb[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']], np.uint8), cv2.IMREAD_COLOR); H, W = img.shape[:2]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(float)
    def colour(ix):
        u = np.clip((UV[ix, 0] % 1) * (W - 1), 0, W - 1).astype(int); v = np.clip((UV[ix, 1] % 1) * (H - 1), 0, H - 1).astype(int); return np.median(lab[v, u], 0)
    wid = weld(P); nW = wid.max() + 1; PW = np.zeros((nW, 3)); np.add.at(PW, wid, P); PW /= np.bincount(wid, minlength=nW)[:, None]; TW = wid[T]
    eA = np.sort(np.concatenate([TW[:, [0, 1]], TW[:, [1, 2]], TW[:, [2, 0]]]), 1); uqA, ecA = np.unique(eA, axis=0, return_counts=True); OPEN = uqA[ecA == 1]
    out = {}
    J = C['joints']
    for s, sx in (('l', 1), ('r', -1)):
        hand_re = lambda n: n in ('hand_' + s, 'fingers_' + s, 'middle_' + s) or (n.endswith('_' + s) and n.split('_')[0] in ('palm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'))
        isH = np.array([hand_re(n) for n in names]); fore = np.array([n in ('forearm_' + s, 'forearm_twist_' + s) or n.startswith('forearm_' + s + '_') or (n.startswith('forearm_') and n.endswith('_' + s)) or n.startswith('wrist_corr_' + s) for n in names])
        wH = (JW * isH[JI]).sum(1); hv = np.where(wH >= 0.5)[0]
        if len(hv) < 50: out[s] = {'err': 'no hand skin (%d points)' % len(hv)}; continue
        wr = np.array(J['wrist']) * [sx, 1, 1]; kn = np.array(J['knuckle']) * [sx, 1, 1]; tp = np.array(J['tip']) * [sx, 1, 1]
        # (the hand's own line, off its skin: from the wrist to its far end (the joints in chars.json are one side's, mirrored))
        hp = P[hv]; c = hp.mean(0); X = hp - c; _, _, Vt = np.linalg.svd(X, full_matrices=False); ax = Vt[0]
        if ax @ (c - wr) < 0: ax = -ax
        t = (P - wr) @ ax; HL = float(((hp - wr) @ ax).max())
        hT = np.where(np.isin(T, hv).all(1))[0]; TH = T[hT]
        # pieces (welded)
        e = np.concatenate([TW[hT][:, [0, 1]], TW[hT][:, [1, 2]], TW[hT][:, [2, 0]]]); vs = np.unique(TW[hT]); remap = -np.ones(nW, int); remap[vs] = np.arange(len(vs))
        labc = components(len(vs), remap[e]); u, cnt = np.unique(labc, return_counts=True); pieces = sorted(cnt.tolist(), reverse=True)
        # holes: the whole model's open edges (one triangle: a hole, a cut never closed) that lie in the hand past its first quarter
        rad = lambda Q: np.linalg.norm((Q - wr) - np.outer((Q - wr) @ ax, ax), axis=1)
        op = OPEN; inH = ((PW[op[:, 0]] - wr) @ ax > 0.25 * HL) & ((PW[op[:, 1]] - wr) @ ax > 0.25 * HL) & (rad(PW[op[:, 0]]) < 0.08) & ((PW[op[:, 0]] - wr) @ ax < HL + 0.01)
        deep = op[inH]
        hole_len = float(np.linalg.norm(PW[deep[:, 0]] - PW[deep[:, 1]], axis=1).sum()) if len(deep) else 0.0
        # fingers apart: cuts across between the knuckles and the tips
        kt = float((kn - wr) @ ax); cuts = {}
        for f in (0.3, 0.5, 0.7):
            t0 = kt + f * (HL - kt); n, rings = ring_count(PW, TW[hT], wr, ax, t0) ; cuts['%.0f%%' % (f * 100)] = [n, [round(r * 1000) for r in sorted(rings, reverse=True)]]
        # thickness: girth at the wrist, the forearm 6cm up it, the palm half way to the knuckles
        cen = PW[TW].mean(1); near = (np.linalg.norm((cen - wr) - np.outer((cen - wr) @ ax, ax), axis=1) < 0.075); allT = TW[near]; gw = girth(PW, allT, wr, ax, 0.0); gf = girth(PW, allT, wr, ax, -0.06); gp = girth(PW, allT, wr, ax, 0.5 * kt)
        # detail: the fingers' triangles and edge lengths
        fT = TH[(t[TH].min(1) > kt)]; el = np.linalg.norm(P[fT[:, 0]] - P[fT[:, 1]], axis=1) if len(fT) else np.zeros(1)
        # skin: hand against forearm
        fv = hv[t[hv] > kt + 0.3 * (HL - kt)]; bv = hv[(t[hv] > 0.15 * kt) & (t[hv] < 0.85 * kt)]
        dE = float(np.linalg.norm(colour(fv) - colour(bv))) if len(fv) and len(bv) else None      # (the fingers' skin against the hand's own)
        # bones
        bones = {d: sorted(n for n in rb if n.startswith(d + '_') and n.endswith('_' + s) and '_pad' not in n) for d in ('thumb', 'index', 'middle', 'ring', 'little')}
        out[s] = {'points': int(len(hv)), 'tris': int(len(hT)), 'length_mm': round(HL * 1000), 'pieces': pieces[:4], 'n_pieces': len(pieces), 'hole_mm': round(hole_len * 1000),
                  'cuts': cuts, 'girth_mm': {'forearm': round(gf * 1000), 'wrist': round(gw * 1000), 'palm': round(gp * 1000)},
                  'finger_tris': int(len(fT)), 'finger_edge_mm': round(float(np.median(el)) * 1000, 1), 'skin_dE': None if dE is None else round(dE, 1),
                  'bones': {d: len(v) for d, v in bones.items()}}
    return out


def main():
    C = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json')))
    argv = sys.argv[1:]; argv = [a for i, a in enumerate(argv) if not (i > 0 and argv[i - 1] == '--json')]; args = [a for a in argv if not a.startswith('--')]; who = args[0].split(',') if args else [k for k, v in C.items() if isinstance(v, dict) and 'out' in v]
    res = {}
    for w in who:
        try: res[w] = audit(w, C[w])
        except Exception as e: res[w] = {'err': repr(e)}
        for s in ('r', 'l'):
            o = res[w].get(s, res[w]) if isinstance(res[w], dict) else {}
            if 'err' in o: print('%-7s %s  ERROR %s' % (w, s.upper(), o['err'])); continue
            print('%-7s %s  %4d tris, %3dmm long, pieces %s, holes %3dmm, fingers apart %s, girth f/w/p %s, finger edges %.1fmm (%d tris), skin dE %s, bones %s' % (
                w, s.upper(), o['tris'], o['length_mm'], o['pieces'], o['hole_mm'], ' '.join('%s:%d' % (k, v[0]) for k, v in o['cuts'].items()),
                '/'.join(str(o['girth_mm'][k]) for k in ('forearm', 'wrist', 'palm')), o['finger_edge_mm'], o['finger_tris'], o['skin_dE'], ''.join(str(o['bones'][d]) for d in ('thumb', 'index', 'middle', 'ring', 'little'))))
    if '--json' in sys.argv: json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)


if __name__ == '__main__':
    main()
