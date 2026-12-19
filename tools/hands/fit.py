# A CHARACTER'S HANDS MEASURED OFF THEIR OWN SCAN, for tools/hands/gen2.js (the squad's hands, 2026-12-19):
#   python3 tools/hands/fit.py <who> [--show out.png]      writes tools/hands/spec/<who>.json
# Tommy's spec was set by hand over five rounds. This reads the same things off any character's rigged model
# (assets/squad/<who>_rig.glb), in each hand's own frame (js/handrig.js analyseHand's, through tools/hands/measure.mjs:
# u along from the wrist, v across towards the thumb, w out of the palm, in hand lengths), and writes their spec:
#   - where each hand's skin is cut: up the bare forearm where it's bare (as Tommy's), or just past a watch, a band or
#     a cuff where there is one (found by colour: what isn't the colour of the hand's own skin), so that stays theirs
#   - the fingers: how wide the four are together at the knuckles and how they fan, where the webs are (the slits in
#     the scan, where it has any), how long each is to its tip (the longer of the two hands: a scan's fused fingers come
#     out short, never long), how thick
#   - the thumb: its line and tip (the scan's own thumb beyond the palm's edge), its base by the wrist on that edge,
#     its thickness
#   - the palm's rows from the cut to the fingers, the hole the thumb's lofted out of, the skin's clean stretches
# What isn't on a scan (the knuckles' setback, the joints' places along a finger, limits, rest, the thumb's places, the
# nails) is a hand's anatomy and is the same for everyone: BASE below (the method's numbers, docs/characters/hands.md).
# A spec's own "fit" block is kept and laid over what's measured (the choices made by eye: one hand on the other's
# scan, a cut moved), so running this again gives the same file. Needs numpy and Pillow.
import base64, io, json, math, os, struct, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
FN = ['index', 'middle', 'ring', 'little']

# ---- what's the same for every hand (anatomy and the method; the numbers Tommy's five rounds settled on)
BASE = {
 "step": 0.03,
 "bands": [[0.09, 0.085], [0.95, 0.7], [0.9, 0.65]],
 "relax": 3,
 "thumbOn": 0.62, "thumbOff": 0.05, "thumbLift": 0.06, "fistEnd": 0.9, "packDeep": 0.08,
 "rest": [[18, 24, 12], [22, 27, 14], [27, 31, 16], [32, 35, 18]], "couple": [0.08, 0.12, 0.2, 0.22], "webShare": [0.3, 0.1],
 "thumbPose": {"open": {"out": 0, "k": 0.4}, "rest": {"out": 14, "fwd": 12, "bend": [10, 14]}, "up": {"out": 21, "fwd": -5, "roll": 38, "bend": [15, 8]}},
 "nails": {"from": 0.36, "moon": 0.05, "end": 0.1, "wide": 0.8, "up": 0.003, "down": 0.004, "over": 0.004, "mix": 0.35, "thumb": {"from": 0.42, "end": 0.08}},
 "fist": [[85, 93, 45], [86, 95, 46], [89, 94, 45], [90, 91, 43]],
 "limits": {"finger": [[-25, 95, 25], [-3, 112], [-8, 85]], "thumb": [55, [-12, 62], [-15, 88]]},
}
# (a finger's own anatomy: the knuckle's setback and its joints along it, its bones' widths one to the next, its roll)
ANAT = {
 "index": {"back": 0.109, "pip": 0.488, "dip": 0.763, "roll": 9, "wr": [1, 0.96, 0.848], "tr": [1, 0.914, 0.8], "tip": 0.196, "share": 0.263, "len": [0.80, 0.95]},
 "middle": {"back": 0.123, "pip": 0.486, "dip": 0.772, "roll": 12, "wr": [1, 0.968, 0.857], "tr": [1, 0.917, 0.792], "tip": 0.18, "share": 0.265, "len": [1, 1]},
 "ring": {"back": 0.115, "pip": 0.483, "dip": 0.765, "roll": 15, "wr": [1, 0.967, 0.85], "tr": [1, 0.913, 0.783], "tip": 0.18, "share": 0.253, "len": [0.86, 0.97]},
 "little": {"back": 0.09, "pip": 0.468, "dip": 0.735, "roll": 19, "wr": [1, 0.962, 0.865], "tr": [1, 0.9, 0.8], "tip": 0.24, "share": 0.219, "len": [0.58, 0.76]},
}
ROWS0 = [-0.29, -0.255, -0.215, -0.175, -0.14, -0.105, -0.07, -0.035, 0, 0.035]      # (the wrist's rows, as far up the arm as the cut lets them)
ROWS1 = [0.385, 0.42, 0.455, 0.485, 0.515, 0.544]      # (the knuckles' rows, for a first finger's web at 0.544: scaled to this hand's)

def glb(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; js = json.loads(b[20:20 + n]); bin_ = b[20 + n + 8:]
    def acc(i):
        a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; T = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); isz = np.dtype(T).itemsize * k
        if st and st != isz: arr = np.stack([np.frombuffer(bin_, T, k, off + st * q) for q in range(a['count'])])
        else: arr = np.frombuffer(bin_, T, a['count'] * k, off).reshape(a['count'], k)
        if a.get('normalized'): arr = arr / float(np.iinfo(arr.dtype).max)
        return arr
    pr = js['meshes'][0]['primitives'][0]; mat = js['materials'][pr['material']]; img = js['images'][js['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; bv = js['bufferViews'][img['bufferView']]
    tex = Image.open(io.BytesIO(bin_[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
    return acc(pr['attributes']['POSITION']).astype(float), acc(pr['indices']).reshape(-1, 3).astype(int), acc(pr['attributes']['TEXCOORD_0']).astype(float), np.asarray(tex).astype(float) / 255

def lin(x): return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
def unit(a): a = np.asarray(a, float); return a / (np.linalg.norm(a) or 1)
def sstep(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def r3(x, n=3): return [round(float(v), n) for v in x] if hasattr(x, '__len__') else round(float(x), n)

def dumps(spec):
    one = lambda v: json.dumps(v, separators=(', ', ': ')); L = ['{']
    for k, v in spec.items():
        if k in ('fingers', 'hand', 'measured') and isinstance(v, dict): L.append(' %s: {' % json.dumps(k)); L += ['  %s: %s,' % (json.dumps(a), one(b)) for a, b in v.items()]; L[-1] = L[-1][:-1]; L.append(' },')
        else: L.append(' %s: %s,' % (json.dumps(k), one(v)))
    L[-1] = L[-1][:-1]; L.append('}'); return '\n'.join(L)

class Hand:
    """One hand's scan in its own frame: points sampled all over its skin (c: place, col: colour, skin: is it skin)."""
    def __init__(self, S, F, pos, idx, uv, tex):
        self.S = S; self.HL = HL = F['HL']; W0 = np.array(F['wrist']); U = unit(F['along']); Wp = np.array(F['palm']); Wp = unit(Wp - U * Wp.dot(U)); V = np.cross(U, Wp) * -F['thumbSign']
        near = np.linalg.norm(pos - W0, axis=1) < 1.7 * HL; tri = idx[near[idx].all(axis=1)]; q = pos - W0; C = np.stack([q @ U, q @ V, q @ Wp], axis=1) / HL
        A, B, Cc = C[tri[:, 0]], C[tri[:, 1]], C[tri[:, 2]]; area = 0.5 * np.linalg.norm(np.cross(B - A, Cc - A), axis=1)
        rng = np.random.default_rng(7); n = np.maximum(1, (area / 2.5e-5).astype(int)); ti = np.repeat(np.arange(len(tri)), n); r1 = np.sqrt(rng.random(len(ti))); r2 = rng.random(len(ti))
        b = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], axis=1); self.c = A[ti] * b[:, :1] + B[ti] * b[:, 1:2] + Cc[ti] * b[:, 2:]
        tuv = uv[tri[ti, 0]] * b[:, :1] + uv[tri[ti, 1]] * b[:, 1:2] + uv[tri[ti, 2]] * b[:, 2:]; H, W = tex.shape[:2]
        self.col = tex[np.clip((tuv[:, 1] * H).astype(int), 0, H - 1), np.clip((tuv[:, 0] * W).astype(int), 0, W - 1)]
        nrm = np.cross(B - A, Cc - A); self.nw = (nrm[:, 2] / (np.linalg.norm(nrm, axis=1) + 1e-12))[ti] * (1 if np.dot(np.cross(U, V), Wp) > 0 else -1)
        # (the hand's own skin colour: the middle of the back and of the palm; skin is what's near it in hue and not far in brightness)
        c = self.c; mid = (c[:, 0] > 0.25) & (c[:, 0] < 0.5) & (np.abs(c[:, 1]) < 0.2); ref = np.median(self.col[mid], axis=0); self.ref = ref
        def hue(x): s = x.sum(axis=-1, keepdims=True) + 1e-6; return x / s
        dh = np.linalg.norm(hue(self.col) - hue(ref), axis=1); lum = self.col.sum(axis=1) / ref.sum()
        self.skin = (dh < 0.055) & (lum > 0.5) & (lum < 1.6) & (self.col[:, 0] > self.col[:, 2] * 1.04)

    def band_edge(self):
        """The furthest thing down the arm that isn't skin (a watch, a band, a cuff): where it ends towards the hand, or None."""
        c = self.c; arm = (c[:, 0] > -0.6) & (c[:, 0] < 0.3) & (np.abs(c[:, 1]) < 0.45) & (np.abs(c[:, 2]) < 0.4); edge = None; run = 0
        for u in np.arange(0.28, -0.6, -0.01):
            m = arm & (np.abs(c[:, 0] - u) < 0.006)
            if m.sum() < 40: continue
            bad = 1 - self.skin[m].mean()
            if bad > 0.06: run += 1
            else: run = 0
            if run >= 2: edge = u + 0.01; break
        return edge

    def rows(self, lo=-0.4, hi=1.15, du=0.01, thumbless=None):
        """Across the hand at each u: the spans of v the skin covers (a list of [v0, v1] per u)."""
        c = self.c; out = []
        for u in np.arange(lo, hi, du):
            m = (np.abs(c[:, 0] - u) < du * 0.6) & (np.abs(c[:, 1]) < 0.9)
            if thumbless is not None: m &= ~thumbless
            v = np.sort(c[m, 1]); sp = []
            if len(v) > 6:
                cut = np.where(np.diff(v) > 0.016)[0]; st = 0
                for k in list(cut) + [len(v) - 1]:
                    if k - st >= 4: sp.append([v[st], v[k]])
                    st = k + 1
            out.append((float(u), sp))
        return out

def measure(H, webU):
    """One hand's own numbers off its scan (hand lengths, its own frame)."""
    c = H.c; M = {'S': H.S, 'HL': H.HL}; R = H.rows(lo=-0.12)
    # ---- the hand's two edges followed out from the wrist; the thumb's fork (where a gap first opens under the hand's top edge and stays)
    top = {}; bot = {}; fork = None; pt = pb = None; run = 0
    for u, sp in R:
        if not sp: continue
        k = round(u, 2)
        if fork is None and 0.15 < u < 0.75 and len(sp) >= 2 and sp[-1][0] - sp[-2][1] > 0.018 and pt is not None and sp[-1][1] > pt - 0.06:
            run += 1
            if run >= 3: fork = (k - 0.02, FV[0], FV[1])
            elif run == 1: FV = (sp[-2][1], sp[-1][0])
        elif fork is None: run = 0
        if fork is None and run == 0: t = sp[-1][1]
        else:      # (past the fork the palm's own top edge is the highest span's top that carries on from the last)
            ref = pt if fork is None or k > fork[0] + 0.03 else FV[0]; cand = [s[1] for s in sp if abs(s[1] - ref) < 0.05]; t = max(cand) if cand else None
        if t is not None: top[k] = pt = t
        cand = [s[0] for s in sp if pb is None or abs(s[0] - pb) < 0.05]
        if cand: bot[k] = pb = min(cand)
    at = lambda D, u0, u1: float(np.median([D[k] for k in D if u0 - 1e-6 <= k <= u1 + 1e-6] or [np.nan]))
    vT = at(top, webU - 0.02, webU + 0.06); vB = at(bot, webU - 0.06, webU + 0.02); heel = at(top, -0.02, 0.03)
    if not (heel == heel): heel = vT + 0.05
    heel = min(max(heel, vT), vT + 0.12); e1 = (vT + 0.005 - heel) / webU; e0 = heel
    if fork and e0 + e1 * fork[0] > fork[1] + 0.02: e0 -= e0 + e1 * fork[0] - fork[1] - 0.02
    edge = lambda u: e0 + e1 * u
    M.update(webU=webU, vTop=vT, vBot=vB, W=vT - vB, fork=fork, edge=[e0, e1], top=top, bot=bot)
    # ---- the thumb: the scan's skin beyond that edge. Its line (the free part's long axis), its tip, how thick
    th = (c[:, 1] > edge(c[:, 0]) + 0.03) & (c[:, 0] > -0.05) & (c[:, 0] < 0.95) & (c[:, 1] < 0.95); M['thumbMask'] = th; tp = c[th]; fr = tp[tp[:, 1] - edge(tp[:, 0]) > 0.09]
    if len(fr) > 80:
        mu = fr.mean(0); _, V = np.linalg.eigh(np.cov((fr - mu).T)); d = V[:, -1]; d = d if d[1] > 0 else -d; t = (fr - mu) @ d; tip = mu + d * np.percentile(t, 99.7)
        far = fr[(t > np.percentile(t, 35)) & (t < np.percentile(t, 85))]; q = far - mu; q = q - np.outer(q @ d, d); bb = unit(np.cross([0, 0, 1], d)); M['thumb'] = {'d': d, 'tip': tip, 'hw': float(np.ptp(q @ bb) / 2), 'ht': float(np.ptp(q @ np.cross(d, bb)) / 2), 'n': int(len(fr))}
    # ---- the fingertips: the furthest skin out along the hand at each place across it; its four peaks
    vs = np.arange(vB - 0.14, vT + 0.08, 0.005); prof = np.zeros(len(vs)); nt = c[(~th) & (c[:, 0] > 0.45)]
    for i, v in enumerate(vs):
        m = np.abs(nt[:, 1] - v) < 0.006
        if m.sum() > 3: prof[i] = nt[m, 0].max()
    sm = np.convolve(prof, np.ones(5) / 5, mode='same'); pk = []
    for i in range(3, len(sm) - 3):
        if sm[i] > 0.6 and sm[i] == sm[i - 3:i + 4].max() and sm[i] - min(sm[max(0, i - 12):i + 13]) > 0.008 and not (pk and vs[i] - vs[pk[-1]] < 0.05): pk.append(i)
    M['peaks'] = [(float(vs[i]), float(prof[max(0, i - 2):i + 3].max())) for i in pk][::-1]; M['prof'] = (vs, prof)      # (from the first finger's side down)
    M['tipU'] = float(prof.max())
    # ---- how thick: the palm at its middle, the fingers halfway along
    def wr(u0, v0, du=0.03, dv=0.04):
        m = (~th) & (np.abs(c[:, 0] - u0) < du) & (np.abs(c[:, 1] - v0) < dv); return (float(c[m, 2].min()), float(c[m, 2].max())) if m.sum() > 8 else (np.nan, np.nan)
    M['wPalm'] = wr(webU * 0.55, (vT + vB) / 2); M['wFing'] = wr(webU + 0.2, (vT + vB) / 2 + 0.03); M['wBase'] = wr(0.05, edge(0.05) - 0.08)
    return M

# (the four fingers across the knuckles, as shares of the hand's own width there: each one's middle from the first finger's edge, its half width)
# (Tommy's own, set by hand, are slimmer with gaps between (0.75 of his width in all): a child's scan with fat fused
# fingers. Grown hands' fingers lie side by side at the knuckles: 0.92 of the width, each by its usual share of it)
LAY = {'index': (0.1315, 0.121), 'middle': (0.3955, 0.122), 'ring': (0.6545, 0.1165), 'little': (0.8905, 0.1007)}
WEBU = {'index': 0, 'middle': 0, 'ring': -0.026, 'little': -0.055}

def thumb_line(H, M):
    """The scan's own thumb: its tip (the skin furthest out past the hand's thumb-side edge), then its line: the middles
    of the skin at each distance back from the tip, as far as the fork (nearer the tip than the fork is there's only
    thumb), a line through them; its tip again as the furthest skin along that line; how wide across it half way.
    (The first try fitted its two edges as lines from the fork out: right on Tommy and Ben, whose thumbs lie in by the
    hand, and wrong on every thumb held well out: Alfie's ran on past its tip, Aidan W's and Noah's lay along the first finger.)"""
    c = H.c; e0, e1 = M['edge']; fk = M['fork']
    if not fk: return None
    ev = c[:, 1] - (e0 + e1 * c[:, 0]); m = (ev > 0.05) & (c[:, 0] > 0) & (c[:, 0] < fk[0] + 0.3); tp = c[m]      # (no further out than a thumb reaches past its fork: a first finger held out to that side is past the edge too)
    if len(tp) < 200: return None
    sc = 0.5 * tp[:, 0] + 0.87 * ev[m]; T = tp[sc >= np.percentile(sc, 99.7)].mean(0); F = np.array([fk[0], (fk[1] + fk[2]) / 2]); d = mu = None
    for _ in range(3):
        dm = float(np.linalg.norm(T[:2] - F)) * 0.85; dist = np.linalg.norm(c[:, :2] - T[:2], axis=1); cen = []
        for a in np.arange(0, dm, 0.03):
            q = c[(dist >= a) & (dist < a + 0.03)]
            if len(q) > 15: cen.append(q.mean(0))
        if len(cen) < 3: return None
        cen = np.array(cen); mu = cen.mean(0); _, V = np.linalg.eigh(np.cov((cen - mu).T)); d = V[:, -1]; d = d if (T - mu) @ d > 0 else -d
        near = c[dist < dm]; t = (near - mu) @ d; T = mu + d * np.percentile(t, 99.7)
    q = near - mu; t = q @ d; mid = q[(t > np.percentile(t, 25)) & (t < np.percentile(t, 65))]; bb = unit(np.cross([0, 0, 1], d)); x = (mid - np.outer(mid @ d, d)) @ bb
    hw = float((np.percentile(x, 98.5) - np.percentile(x, 1.5)) / 2); mid = math.degrees(math.atan2(d[1], d[0]))
    # (its bones lie along its OUTER edge, not its middle: the free thumb is a wedge, the web's skin filling its inner side
    # (Alfie's outer edge 35 degrees out, its inner one 67, its middle 54). The hand's outline on the thumb's side,
    # followed from the wrist out to just short of the tip: a line; the thumb's own line is that way, through its tip)
    us = []; vs = []
    for u in np.arange(0.0, T[0] - 0.05, 0.02):
        v = c[(np.abs(c[:, 0] - u) < 0.01) & (ev > -0.05), 1]
        if len(v) > 20: us.append(u); vs.append(np.percentile(v, 99.5))
    if len(us) >= 6:
        k = np.polyfit(us, vs, 1); a = math.atan(k[0]); n = math.hypot(d[0], d[1]); d = unit([n * math.cos(a), n * math.sin(a), d[2]])
    ang = math.degrees(math.atan2(d[1], d[0]))
    return {'d': d, 'tip': T, 'hw': hw, 'p0': mu, 'ang': ang, 'edges': [ang, mid]}

def rows_for(cut, webU):
    """A hand's rows from its cut to its fingers (u), and which of them the thumb's hole lies between."""
    s = webU / 0.544; h0 = max(0.07, cut + 0.075); h1 = max(0.34 * s, h0 + 0.15); pre = [u for u in ROWS0 if cut + 0.028 < u < h0 - 0.02]
    if cut > -0.2: pre = [round(cut + 0.03 + q * (h0 - 0.03 - cut - 0.03) / max(1, round((h0 - cut - 0.06) / 0.035)), 4) for q in range(max(1, round((h0 - cut - 0.06) / 0.035)))] if h0 - cut > 0.07 else [round(cut + 0.03, 4)]
    hole = [round(h0 + (h1 - h0) * q / 5, 4) for q in range(6)]; post = [round(u * s, 4) for u in ROWS1 if u * s > h1 + 0.025]; post[-1] = round(webU, 4)
    return pre + hole + post, [len(pre), len(pre) + 5]

def assemble(who, Ms, man):
    """The spec from both hands' numbers. One set of fingers and one thumb for both hands (a right hand is a left hand in a mirror)."""
    src = man.get('from')      # (the hand whose scan the fingers and thumb are read from: both, unless one's chosen)
    use = [Ms[src]] if src else [Ms['L'], Ms['R']]; webU = float(np.mean([m['webU'] for m in use])); W = float(np.mean([m['W'] for m in use])); note = {}; fingers = {}; raw = {}
    for q, fn in enumerate(FN):
        A = ANAT[fn]; cen, hk = LAY[fn]; wu = webU + WEBU[fn] * webU / 0.544; hw = hk * W; per = []
        for m in use:
            if len(m['peaks']) != 4: continue
            wv = m['vTop'] - cen * m['W']; tv, tu = m['peaks'][q]; per.append((math.hypot(tu - wu, tv - wv), math.degrees(math.atan2(tv - wv, tu - wu)), wv))
        raw[fn] = per; fingers[fn] = {'wu': wu, 'hw': hw, 'per': per}
    # (how long: the longer hand's (a scan's fused or curled fingers read short), then held to what a hand's fingers are against its middle one)
    mid = max([p[0] for p in fingers['middle']['per']] or [0.46]); mid = min(0.53, max(0.40, mid)); out = {}
    for q, fn in enumerate(FN):
        A = ANAT[fn]; f = fingers[fn]; per = f['per']; free = max([p[0] for p in per] or [mid * sum(A['len']) / 2]); free = min(mid * A['len'][1], max(mid * A['len'][0], free)) if fn != 'middle' else mid
        yaw = float(np.mean([p[1] for p in per])) if per else [3, -4, -8, -12][q]; wv = float(np.mean([m['vTop'] - LAY[fn][0] * m['W'] for m in use])); hw = f['hw']; ht = hw * [1.12, 1.143, 1.15, 1.154][q]
        note[fn] = {'free': [round(p[0], 3) for p in per], 'yaw': [round(p[1], 1) for p in per]}
        out[fn] = {'web': [round(f['wu'], 4), round(wv, 4), [-0.028, -0.019, 0.0255, 0.0565][q]], 'yaw': round(yaw, 1), 'pitch': [0, 1.5, 2, 3][q], 'roll': A['roll'], 'free': round(free, 4), 'back': A['back'], 'pip': A['pip'], 'dip': A['dip'],
                   'hw': [round(hw * k, 4) for k in A['wr']], 'ht': [round(ht * k, 4) for k in A['tr']], 'tip': round(A['tip'] * free, 4)}
    # (fingers side by side can't cross: each one's yaw at most 9 degrees from the next one's)
    for a, b in zip(FN, FN[1:]): out[b]['yaw'] = round(min(out[a]['yaw'] + 1, max(out[a]['yaw'] - 9, out[b]['yaw'])), 1)
    # ---- the thumb
    tl = [m['tl'] for m in use if m.get('tl')]; vT = float(np.mean([m['vTop'] for m in use])); wb = [m['wBase'] for m in use if m['wBase'][0] == m['wBase'][0]]
    wmid = float(np.mean([(a + b) / 2 for a, b in wb])) if wb else 0.03; whalf = float(np.mean([(b - a) / 2 for a, b in wb])) if wb else 0.14; cmc = np.array([0.045, vT, wmid + 0.23 * whalf])
    if tl:
        d = unit(np.mean([t['d'] for t in tl], axis=0)); tip = np.mean([t['tip'] for t in tl], axis=0); thw = float(np.mean([t['hw'] for t in tl])) * 0.88
        # (its base: where its own line comes back to the wrist, no further in from the hand's edge than a real one's is)
        cmc[1] = min(vT + 0.03, max(vT - 0.05, float(tip[1] - d[1] * (tip[0] - cmc[0]) / max(0.2, d[0]))))
        d = unit(tip - cmc)      # (and one straight line from there to its tip: the poses turn the whole thumb about its base as one, js/rig.js)
    else: d = unit([0.73, 0.66, -0.19]); tip = cmc + np.array([0.44, 0.39, -0.11]); thw = out['index']['hw'][0] * 1.25
    thw = min(out['index']['hw'][0] * 1.38, max(out['index']['hw'][0] * 1.12, thw)); Lf = 0.6 * float(np.linalg.norm(tip - cmc)); l1 = Lf * 0.555; l2 = Lf - l1; mcp = tip - d * Lf; sW = min(1, max(0.72, W / 0.635)); sU = webU / 0.544
    note['thumb'] = {'ang': [round(t['ang'], 1) for t in tl], 'edges': [r3(t['edges'], 1) for t in tl], 'tip': [r3(t['tip']) for t in tl], 'hw': [round(t['hw'], 3) for t in tl], 'cmc_to_mcp': round(float(np.linalg.norm(mcp - cmc)), 3)}
    thumb = {'cmc': r3(cmc), 'mcp': r3(mcp), 'dir': r3(d), 'roll': 40, 'l1': round(l1, 4), 'l2': round(l2, 4), 'hw': [round(thw * k, 4) for k in (1, 0.923, 0.846)], 'ht': [round(thw * 0.96 * k, 4) for k in (1, 0.92, 0.813)], 'tip': round(0.278 * Lf, 4),
             'loft': [-0.17, 0, 5], 'bulge': 0.12, 'pad': 0.6, 'thenar': [round(0.09 * (0.3 + 0.68 * sW), 3), round(0.32 * (0.3 + 0.68 * sW), 3)], 'thenarEase': 0.15,
             'web': {'top': round(webU - 0.084, 3), 'to': 0.1, 'dip': 0.045, 'smooth': [6, 0.6], 'rad': round(0.13 * sW, 3), 'thin': 0.4, 'w': 0.08, 'fade': [round(0.3 * sU, 3), round(0.44 * sU, 3), 0.7]}, 'wristFade': [-0.03, 0.11], 'band': [0.07, 0.055]}
    # ---- each hand's own: where it's cut, its rows, the palm's edge under the thumb, where its skin's tone and grain come from
    hand = {}
    for S in 'LR':
        m = Ms[S]; band = m['band']; bare = band is None or band < -0.45; cut = -0.32 if bare else max(-0.32, round(band + 0.03, 3)); cut = man.get('cut', {}).get(S, cut); bare = cut <= -0.3; rows, hole = rows_for(cut, webU)
        e0, e1 = m['edge']; h = {'cut': cut, 'palm': {'rowsU': rows, 'hole': hole, 'edge': [round(e0, 4), round(e1, 4)]}}
        if not bare:      # (cut by the hand: the scan's own weights kept to the cut and eased in from there; no forearm above it to take the tone from)
            h['wristW'] = [round(max(0.1, cut + 0.05), 3), round(max(0.2, cut + 0.15), 3)]; h['wristEven'] = [4, round(max(0.08, cut + 0.13), 3)]; h['wristKeep'] = True
            h['thumb'] = {'wristFade': [round(max(-0.03, cut - 0.01), 3), round(max(0.11, cut + 0.13), 3)]}; h['tex'] = {'match': 0, 'ref': None}; h['collar'] = [0.12, 2]
        hand[S] = h; note[S] = {'band': band and round(band, 3), 'fork': m['fork'] and r3(m['fork']), 'W': round(m['W'], 3), 'vTop': round(m['vTop'], 3), 'tipU': round(m['tipU'], 3), 'peaks': [(round(a, 3), round(b, 3)) for a, b in m['peaks']]}
    # (a hand cut at a watch or a cuff has no bare forearm of its own to take its skin's grain from: the other hand's, if that one's bare)
    bareS = [S for S in 'LR' if hand[S]['cut'] <= -0.3]; order = None
    if len(bareS) == 1: o = 'L' if bareS[0] == 'R' else 'R'; hand[o]['tex']['detail'] = {'skew': 0.7, 'scale': 1, 'blur': 0.015, 'from': {o: bareS[0]}}; order = [bareS[0], o]
    elif not bareS:
        for S in 'LR': hand[S]['tex']['detail'] = None
    spec = {'who': who, 'note': "%s's hands, measured off their own scan by tools/hands/fit.py (hand lengths, in each hand's own frame: u along, v towards the thumb, w out of the palm). The 'fit' block is what was chosen by eye; 'measured' is what the scan gave. See docs/characters/hands.md" % who.capitalize(),
            'cut': {S: hand[S]['cut'] for S in 'LR'}, 'fingers': out, 'thumb': thumb,
            'palm': {'lead': {'L': [], 'R': []}, 'rowsU': hand['L']['palm']['rowsU'], 'hole': hand['L']['palm']['hole'], 'edge': hand['L']['palm']['edge'], 'ease': [-0.03, 0.15], 'rootU': round(0.423 * sU, 4), 'smooth': 3},
            'wristW': [0.1, 0.2], 'wristEven': [4, 0.08],
            'tex': {'u': [[round(0.3 * sU, 3), round(0.46 * sU, 3)], [round(0.27 * sU, 3), round(0.43 * sU, 3)]], 'wid': 0.07, 'palmArc': 80, 'thumb': [[0.2, round(vT - 0.05, 3)], [0.2, round(vT - 0.08, 3)]], 'tlen': 0.07, 'twid': 0.06, 'flat': True, 'seamRow': -1, 'even': 6,
                    'match': 1, 'matchRows': 3, 'ref': {'reach': 0.3, 'gap': 0.04, 'px': 2, 'sig': 0.07, 'face': 0.35, 'to': [-0.12, 0.12], 'along': 0.08, 'ring': 0.5}, 'detail': {'skew': 0.7, 'scale': 1, 'blur': 0.015}, 'skin': [0.06, 0.5, 1.7]},
            **BASE, 'hand': hand}
    if order: spec['order'] = order
    def lay(a, b):
        for k, v in b.items():
            if isinstance(v, dict) and isinstance(a.get(k), dict): lay(a[k], v)
            else: a[k] = v
    lay(spec, man.get('spec', {})); spec['fit'] = man; spec['measured'] = note
    return spec

def fit(who):
    fr = json.loads(subprocess.check_output(['node', os.path.join(ROOT, 'tools/hands/measure.mjs'), who], cwd=ROOT))[who]
    chars = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json'))); pos, idx, uv, tex = glb(os.path.join(ROOT, chars[who]['out'])); Hs = {}; Ms = {}
    for S in 'LR':
        F = fr[S]['frame']; Hs[S] = H = Hand(S, F, pos, idx, uv, tex); wu = float(np.dot(np.array(fr[S]['fingers']['index']['mcp']) - np.array(F['wrist']), unit(F['along'])) / F['HL'])
        Ms[S] = M = measure(H, min(0.6, max(0.53, wu))); M['band'] = H.band_edge(); M['tl'] = thumb_line(H, M)
    return Hs, Ms

def show(who, Hs, spec, path):
    """The spec drawn over each scan hand (back view): the cut, the palm's edge, each finger's line and width, the thumb's joints."""
    SC = 420; W, Hh = int(2.0 * SC), int(1.35 * SC); sheet = Image.new('RGB', (W * 2, Hh), (30, 33, 40))
    for q, S in enumerate('LR'):
        H = Hs[S]; im = Image.new('RGB', (W, Hh), (30, 33, 40)); px = im.load(); c = H.c; o = np.argsort(-c[:, 2]); X = ((c[o, 0] + 0.6) * SC).astype(int); Y = (Hh - (c[o, 1] + 0.62) * SC).astype(int); col = (H.col[o] * 255).astype(int); ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < Hh)
        arr = np.asarray(im).copy(); arr[Y[ok], X[ok]] = col[ok]; ns = ok & ~H.skin[o]; arr[Y[ns], X[ns]] = (arr[Y[ns], X[ns]] * 0.6 + np.array([0, 90, 160]) * 0.4).astype(np.uint8); im = Image.fromarray(arr); d = ImageDraw.Draw(im)
        P = lambda u, v: ((u + 0.6) * SC, Hh - (v + 0.62) * SC); hs = spec['hand'][S]; cut = hs['cut']; e0, e1 = hs['palm']['edge']
        d.line([P(cut, -0.6), P(cut, 0.7)], fill=(255, 255, 0), width=2); d.line([P(0, e0), P(spec['fingers']['index']['web'][0], e0 + e1 * spec['fingers']['index']['web'][0])], fill=(0, 255, 255), width=1)
        for u in hs['palm']['rowsU']: d.line([P(u, -0.5), P(u, -0.46)], fill=(255, 255, 255), width=1)
        for u in [hs['palm']['rowsU'][k] for k in hs['palm']['hole']]: d.line([P(u, 0.5), P(u, 0.6)], fill=(255, 120, 0), width=2)
        for fn in FN:
            f = spec['fingers'][fn]; w = f['web']; y = math.radians(f['yaw']); dv = np.array([math.cos(y), math.sin(y)]); nv = np.array([-dv[1], dv[0]]); a = np.array(w[:2]) - dv * f['back']; b = np.array(w[:2]) + dv * f['free']
            d.line([P(*a), P(*b)], fill=(0, 255, 0), width=1)
            for k, t in ((0, 0), (1, f['pip'] * (f['free'] + f['back'])), (2, f['dip'] * (f['free'] + f['back']))): p = a + dv * t; d.line([P(*(p - nv * f['hw'][k])), P(*(p + nv * f['hw'][k]))], fill=(0, 255, 0), width=2)
            d.line([P(*(b - nv * f['hw'][2])), P(*(b + nv * f['hw'][2]))], fill=(255, 0, 0), width=1)
        t = spec['thumb']; td = unit(t['dir']); ip = np.array(t['mcp']) + td * t['l1']; tip = np.array(t['mcp']) + td * (t['l1'] + t['l2']); d.line([P(*t['cmc'][:2]), P(*t['mcp'][:2]), P(*ip[:2]), P(*tip[:2])], fill=(255, 0, 255), width=2)
        for p in (t['cmc'], t['mcp'], ip, tip): x, y = P(p[0], p[1]); d.ellipse([x - 4, y - 4, x + 4, y + 4], outline=(255, 255, 255))
        d.text((8, 6), '%s %s  HL %dmm  cut %.2f (yellow)  blue tint = not skin' % (who, S, round(H.HL * 1000), cut), fill=(255, 255, 255)); sheet.paste(im, (q * W, 0))
    sheet.resize((W, Hh // 2)).save(path) if False else sheet.resize((int(W * 1.3), int(Hh * 0.65))).save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; out = None; more = None
    if '--fit' in sys.argv: more = sys.argv[sys.argv.index('--fit') + 1]; args = [a for a in args if a != more]; more = json.loads(more)      # (--fit '{"cut":{"L":-0.32}}': set by hand, kept in the spec's own "fit" from then on)
    if '--show' in sys.argv: out = sys.argv[sys.argv.index('--show') + 1]; args = [a for a in args if a != out]
    for who in args[0].split(','):
        spec_path = os.path.join(ROOT, 'tools/hands/spec', who + '.json'); man = json.load(open(spec_path)).get('fit', {}) if os.path.exists(spec_path) else {}
        if more: man = {**man, **more}
        if who == 'tommy' and '--dry' not in sys.argv: print("tommy's spec was set by hand: not written (use --dry to compare)"); continue
        Hs, Ms = fit(who); spec = assemble(who, Ms, man)
        if '--dry' not in sys.argv: open(spec_path, 'w').write(json.dumps(spec, indent=1).replace('\n   ', ' ').replace('\n  ]', ' ]') + '\n') if False else open(spec_path, 'w').write(dumps(spec) + '\n')
        if out: show(who, Hs, spec, out.replace('%', who))
        print(who, json.dumps(spec['measured']))
