# 5 NIGHTS: THE FOUR OF THEM, MADE INTO ANIMATRONICS (assets/nights/<who>.bin + <who>.webp). Out of their own models (assets/squad/<who>_rig.glb): their own faces, hair, build and height, cut into stiff
# pieces at the neck, shoulders, elbows, wrists, waist, hips, knees and ankles with a gap at each, and what's in the gap put in: steel balls and rods, dark ends. The mouth's cut where their own
# lips meet, and opens as one (the skin round it goes with the jaw), on people's teeth; eyes that turn, in the edges of their own lids. Their tops painted as a black staff shirt (never their skin), an apron, a name badge.
#   python3 tools/nights/build.py [ronnie lewis aidan ben]
# The file: gzip of a header (json: counts, where the joints are) then the arrays. Read by js/nights/folk.js
import sys, os, io, json, gzip, struct, math, numpy as np
import cook      # (tools/nights/cook.py: what Ben wears)
sys.path.insert(0, os.path.dirname(__file__)); import glb
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = 'assets/nights'; np.random.seed(4)
PEL, CHE, HEA, JAW, UAL, UAR, FAL, FAR, HAL, HAR, THL, THR, SHL, SHR, FOL, FOR, EYL, EYR, LIL, LIR = range(20)
# the gap at a joint, each side (m)
GAP = 0.007
INFO = {
  'ronnie': dict(iris=[112, 122, 120], apron=[32, 60, 46], trim=[214, 176, 84], skip=[], words='THE BOSS'),
  'lewis': dict(iris=[106, 92, 58], apron=[112, 28, 38], trim=[224, 208, 168], skip=[], words='HAPPY TO HELP'),
  'aidan': dict(iris=[74, 66, 60], apron=[36, 52, 92], trim=[220, 190, 120], skip=[], words='SAME AGAIN?'),
  'ben': dict(iris=[88, 64, 44], apron=[222, 219, 210], trim=[96, 52, 130], skip=['hand_r'], words='HEAD COOK'),
  'dylan': dict(iris=[74, 128, 196], apron=[40, 44, 92], trim=[240, 236, 226], skip=[], words='PINTS!'),      # (only his head's made here: the rest of him's tools/nights/dylan.py)
}
# THEIR OWN MOUTHS AND EYES, read off a flat picture of each face from the front (the owner, 2027-01-01: the mouths to fit their real mouths, the eyes to look like their real ones). at0: that picture's top left corner (m), px: dots a metre.
# seam: where the lips meet, corner to corner; lids: round the edge of each eye ('l' is his left); iris: its middle; ri: how big (dots)
FACE = {
  'ronnie': dict(m0=(-0.0338, 1.6839), seam=[(64, 479), (120, 478), (180, 470), (245, 474), (310, 470), (370, 465), (441, 465)], e0=(-0.05117, 1.69235), ri=52,
    r=dict(iris=(212, 152), lids=[(108, 180), (140, 150), (170, 127), (210, 114), (255, 121), (295, 139), (335, 158), (300, 176), (255, 191), (210, 196), (165, 190)]), l=dict(iris=(722, 135), lids=[(600, 158), (640, 129), (680, 107), (720, 97), (765, 104), (800, 130), (838, 156), (790, 165), (750, 171), (710, 171), (660, 165)])),
  'lewis': dict(m0=(-0.0537, 1.7832), seam=[(52, 434), (100, 444), (150, 452), (200, 458), (260, 462), (320, 462), (380, 457), (428, 447)], e0=(-0.06989, 1.79366), ri=57,
    r=dict(iris=(147, 125), lids=[(5, 142), (45, 115), (90, 92), (140, 85), (185, 98), (230, 128), (285, 158), (240, 172), (190, 184), (140, 188), (90, 176), (40, 158)]), l=dict(iris=(748, 145), lids=[(605, 165), (650, 138), (690, 117), (735, 106), (790, 113), (830, 135), (858, 160), (825, 180), (785, 193), (740, 197), (695, 188), (650, 176)])),
  'aidan': dict(m0=(-0.0457, 1.6501), seam=[(72, 437), (130, 451), (200, 455), (270, 460), (330, 459), (410, 457)], e0=(-0.0663, 1.65438), ri=47,
    r=dict(iris=(222, 152), lids=[(105, 165), (150, 142), (190, 127), (230, 120), (275, 128), (310, 145), (335, 160), (300, 176), (250, 187), (205, 188), (160, 182), (130, 174)]), l=dict(iris=(757, 148), lids=[(660, 162), (695, 140), (735, 123), (775, 120), (815, 131), (850, 150), (815, 173), (770, 185), (730, 185), (690, 175)])),
  'ben': dict(m0=(-0.0346, 1.6631), seam=[(68, 472), (120, 470), (200, 468), (270, 467), (330, 450), (390, 435), (440, 425)], e0=(-0.05401, 1.68014), ri=55,
    r=dict(iris=(152, 175), lids=[(50, 196), (90, 162), (125, 143), (165, 140), (210, 153), (245, 170), (285, 190), (240, 204), (200, 216), (155, 224), (110, 216), (75, 206)]), l=dict(iris=(722, 103), lids=[(600, 142), (640, 110), (675, 84), (715, 69), (760, 74), (800, 90), (828, 107), (790, 129), (750, 143), (710, 148), (665, 145), (630, 145)])),
  'dylan': dict(m0=(-0.0470, 1.5400), seam=[(50, 486), (90, 491), (150, 491), (220, 497), (300, 501), (360, 506), (415, 506)], e0=(-0.0620, 1.5420), ri=53,      # (wide open: his lids a bit further apart than they are in the scan)
    r=dict(iris=(194, 165), lids=[(62, 184), (95, 152), (140, 128), (195, 118), (245, 126), (290, 152), (318, 188), (285, 204), (240, 213), (195, 216), (145, 211), (100, 199)]), l=dict(iris=(694, 183), lids=[(578, 200), (610, 162), (648, 138), (695, 129), (745, 138), (792, 166), (832, 208), (790, 221), (745, 231), (695, 234), (645, 228), (605, 216)])),
}
# what each of them has on: the shirt, the trousers, how broad he is, his shoes
CLOTH = {'ronnie': ((35, 35, 40), (38, 39, 45), 0.97, (34, 31, 30)), 'lewis': ((33, 33, 38), (36, 37, 43), 0.95, (40, 29, 24)), 'aidan': ((36, 36, 42), (37, 39, 47), 1.0, (33, 31, 32)), 'ben': (None, (40, 41, 47), 1.0, (30, 29, 30))}
# (he's no little bones in his face: where they'd be)
BONES = {'dylan': {'head': (-0.0075, 1.42, 0.046), 'chin_01': (-0.008, 1.402, 0.134), 'lip_upper_01': (-0.010, 1.4620, 0.146), 'lip_lower_01': (-0.010, 1.4530, 0.145), 'mouth_corner_l': (0.022, 1.456, 0.127), 'mouth_corner_r': (-0.039, 1.459, 0.126),
  'lid_upper_02_l': (0.0248, 1.5245, 0.122), 'lid_lower_02_l': (0.0248, 1.5150, 0.120), 'lid_upper_02_r': (-0.0377, 1.5265, 0.122), 'lid_lower_02_r': (-0.0377, 1.5175, 0.120), 'foot_l': (0.10, 0.08, 0.0), 'foot_r': (-0.10, 0.08, 0.0)}}
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Soup:      # triangles with everything each corner carries: where, which way out, where on the picture
    def __init__(s, T): s.T = T      # (n, 3, 8)
    def cut(s, n, d):      # by a plane: (the side it points to, the other), and the edges left along it on each side
        n = np.asarray(n, float); D = s.T[:, :, :3] @ n - d; a = (D >= 0).all(1); b = (D < 0).all(1); up, dn, eu = [s.T[a]], [s.T[b]], []
        for t, q in zip(s.T[~a & ~b], D[~a & ~b]):
            P, N, E = [], [], []
            for i in range(3):
                j = (i + 1) % 3
                (P if q[i] >= 0 else N).append(t[i])
                if (q[i] >= 0) != (q[j] >= 0): m = t[i] + (t[j] - t[i]) * (q[i] / (q[i] - q[j])); P.append(m); N.append(m); E.append(m)
            for L, out in ((P, up), (N, dn)):
                for k in range(1, len(L) - 1): out.append(np.array([[L[0], L[k], L[k + 1]]]))
            if len(E) == 2: eu.append((E[0][:3], E[1][:3]))
        return Soup(np.concatenate(up) if up else s.T[:0]), Soup(np.concatenate(dn) if dn else s.T[:0]), eu
    def carve(s, planes):      # what's inside all of these planes (n·p >= d) cut out clean: (inside, the rest, the edge along each plane). A triangle that isn't touched stays as it was
        lo = np.full(len(s.T), True)
        for n, d in planes: lo &= ((s.T[:, :, :3] @ n - d) > 0).any(1)
        out, ins, E = [s.T[~lo]], [], [[] for _ in planes]
        for t in s.T[lo]:
            poly, lab, outs = [t[0], t[1], t[2]], [-1, -1, -1], []
            for k, (n, d) in enumerate(planes):
                q = [float(v[:3] @ n - d) for v in poly]; P, L, N = [], [], []
                for i in range(len(poly)):
                    j = (i + 1) % len(poly)
                    if q[i] >= 0: P.append(poly[i]); L.append(lab[i])
                    else: N.append(poly[i])
                    if (q[i] >= 0) != (q[j] >= 0):
                        m = poly[i] + (poly[j] - poly[i]) * (q[i] / (q[i] - q[j])); N.append(m)
                        if q[i] >= 0: P.append(m); L.append(k)      # (from here to where it comes back in: along the plane)
                        else: P.append(m); L.append(lab[i])
                if len(N) > 2: outs += [np.array([N[0], N[a], N[a + 1]]) for a in range(1, len(N) - 1)]
                poly, lab = P, L
                if len(poly) < 3: break
            if len(poly) < 3: out.append(t[None]); continue
            ins += [np.array([poly[0], poly[a], poly[a + 1]]) for a in range(1, len(poly) - 1)]; out += [o[None] for o in outs]
            for i, k in enumerate(lab): k >= 0 and E[k].append((poly[i][:3], poly[(i + 1) % len(poly)][:3]))
        return Soup(np.array(ins) if ins else s.T[:0]), Soup(np.concatenate(out)), E
def frame(t): t = t / np.linalg.norm(t); a = np.array([0, 0, 1.]) if abs(t[2]) < 0.9 else np.array([1., 0, 0]); u = np.cross(a, t); u /= np.linalg.norm(u); return u, np.cross(t, u)

class Out:
    def __init__(s): s.P, s.N, s.U, s.B, s.C, s.I, s.W, s.n = [], [], [], [], [], [], [], 0      # (W: how much of it goes with the jaw, 0 to 1: the face is one soft skin round the mouth)
    # what: 0 their own picture, 1 the printed bits, 2 steel, 3 glass eye, 4 plain paint or cloth, 5 dark inside, 6 teeth
    def add(s, P, N, U, I, bone, what, col=(255, 255, 255), edge=None, gloss=0.3, W=0):
        P = np.asarray(P, float).reshape(-1, 3); n = len(P); s.W.append(np.broadcast_to(np.asarray(W, float), (n,))); N = np.asarray(N, float).reshape(-1, 3); U = np.zeros((n, 2)) if U is None else np.asarray(U, float).reshape(-1, 2)
        e = np.full(n, 255) if edge is None else np.clip(edge / 0.03 * 255, 0, 255); s.P.append(P); s.N.append(N); s.U.append(U); bn = np.full(n, bone) if np.isscalar(bone) else bone; s.B.append(np.stack([bn, np.full(n, what), e, np.full(n, gloss * 255)], 1)); c = np.asarray(col, float); s.C.append(np.broadcast_to(c, (n, 3)) if c.ndim == 1 else c); s.I.append(np.asarray(I).reshape(-1, 3) + s.n); s.n += n
    def soup(s, T, bone, edge, W=None):      # (bone: one for all of it, or worked out from where each point is -> (bone, how much of it goes with the one before))
        if not len(T): return
        q = T.reshape(-1, 8); k = np.round(q * [20000, 20000, 20000, 50, 50, 50, 8000, 8000]).astype(np.int64); _, f, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = q[f]; I = inv.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
        if callable(bone): b_, w_ = bone(v[:, :3]); s.add(v[:, :3], v[:, 3:6], v[:, 6:8], I, b_, 0, edge=edge(v[:, :3]), W=w_); return
        s.add(v[:, :3], v[:, 3:6], v[:, 6:8], I, bone, 0, edge=edge(v[:, :3]), W=0 if W is None else W(v[:, :3]))
    def lathe(s, a, b, prof, bone, what, col, n=18, gloss=0.7):      # turned round the line a to b: prof [(along 0..1, radius)]
        a, b = np.asarray(a, float), np.asarray(b, float); t = b - a; L = np.linalg.norm(t); u, v = frame(t); P, N = [], []; m = len(prof)
        for i, (k, r) in enumerate(prof):
            p0, p1 = prof[max(0, i - 1)], prof[min(m - 1, i + 1)]; dr, dl = p1[1] - p0[1], (p1[0] - p0[0]) * L; ln = math.hypot(dr, dl) or 1
            for j in range(n + 1): w = j / n * 2 * math.pi; d = u * math.cos(w) + v * math.sin(w); P.append(a + t * k + d * r); N.append((d * dl - t / L * dr) / ln)
        I = [q for i in range(m - 1) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]; s.add(P, N, None, I, bone, what, col, gloss=gloss)
    def tape(s, pts, r, bone, what, col, n=8, gloss=0.1, W=None):      # one soft cord through a row of points, flat to what it lies on
        L = np.asarray(pts, float); T_ = np.gradient(L, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True) + 1e-9; P, N = [], []
        for p, t in zip(L, T_):
            u = np.cross(t, [0, 1, 0.01]); u /= np.linalg.norm(u) + 1e-9; v = np.cross(t, u)
            for j in range(n + 1): w = j / n * 2 * math.pi; d = u * math.cos(w) + v * math.sin(w); P.append(p + d * r); N.append(d)
        s.add(P, N, None, [q for i in range(len(L) - 1) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))], bone, what, col, gloss=gloss, W=W(np.array(P)) if W else 0)
    def ball(s, c, r, bone, what=2, col=(150, 152, 156), n=16, gloss=0.8, sq=(1, 1, 1)):
        P, N = [], []; m = n // 2
        for i in range(m + 1):
            for j in range(n + 1): a, b = i / m * math.pi, j / n * 2 * math.pi; d = np.array([math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)]); P.append(np.asarray(c) + d * r * sq); N.append(d)
        I = [q for i in range(m) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]; s.add(P, N, None, I, bone, what, col, gloss=gloss)
    def tooth(s, c, h, bone, col, R):      # a rounded peg: a ball squared off
        P, N = [], []; n, m = 10, 7; q = lambda v: math.copysign(abs(v) ** 0.5, v)
        for i in range(m + 1):
            for j in range(n + 1): a, b = i / m * math.pi, j / n * 2 * math.pi; d = np.array([q(math.sin(a) * math.cos(b)), q(math.cos(a)), q(math.sin(a) * math.sin(b))]); P.append(np.asarray(c) + R @ (d * h)); e = d / np.asarray(h); N.append(R @ (e / np.linalg.norm(e)))
        I = [q_ for i in range(m) for j in range(n) for q_ in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]; s.add(P, N, None, I, bone, 6, col, gloss=0.75)
    def box(s, c, h, bone, what=4, col=(40, 40, 40), R=None, gloss=0.3, uv=None):
        P, N, U, I = [], [], [], []; R = np.eye(3) if R is None else R
        for ax in range(3):
            for sg in (-1, 1):
                n = np.zeros(3); n[ax] = sg; a, b = [k for k in range(3) if k != ax]; f = len(P)
                for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1)): v = n * h[ax]; v = v.copy(); v[a] = p * h[a]; v[b] = q * h[b]; P.append(R @ v + c); N.append(R @ n); U.append((uv[0] + (p + 1) / 2 * uv[2], uv[1] + (1 - q) / 2 * uv[3]) if uv and ax == 2 and sg == 1 else (0, 0))
                I += [(f, f + 1, f + 2), (f, f + 2, f + 3)]
        s.add(P, N, U, I, bone, what, col, gloss=gloss)
    def cap(s, E, n, bone, col=(22, 18, 16), deep=0.0, what=5):      # the end of a piece, closed
        if len(E) < 3: return
        q = np.array(E).reshape(-1, 3); c = q.mean(0) - np.asarray(n) * deep; P, I = [], []
        for a, b in E: f = len(P); P += [a, b, c]; I.append((f, f + 1, f + 2))
        s.add(P, [n] * len(P), None, I, bone, what, col)

# A FLAT PICTURE OF THEIR FACE FROM THE FRONT, off their own model: px dots a metre. Everything that's added round the eyes and mouth takes its colours from this
def front(m, x0, x1, y0, y1, px, zmin):
    P, U, I = m['P'], m['U'], m['I']; A = np.asarray(Image.open(io.BytesIO(m['pic'])).convert('RGB')).astype(float); hh, ww = A.shape[:2]; W, H = int((x1 - x0) * px), int((y1 - y0) * px); O = np.zeros((H, W, 3)); Z = np.full((H, W), -9.0); T = P[I]
    k = (T[:, :, 0].max(1) > x0) & (T[:, :, 0].min(1) < x1) & (T[:, :, 1].max(1) > y0) & (T[:, :, 1].min(1) < y1) & (T[:, :, 2].mean(1) > zmin)
    for t, uv in zip(T[k], U[I][k]):
        M, w, (c, d, a, b) = tri(np.c_[(t[:, 0] - x0) * px, (y1 - t[:, 1]) * px], W, H)
        if M is None: continue
        z = w @ t[:, 2]; M &= z > Z[c:d, a:b]; Z[c:d, a:b][M] = z[M]; O[c:d, a:b][M] = samp(A, (w @ uv[:, 0])[M] * ww - 0.5, (w @ uv[:, 1])[M] * hh - 0.5)
    Zm = np.max([np.roll(np.roll(Z, a, 0), b, 1) for a in range(-4, 5, 2) for b in range(-4, 5, 2)], 0); f = lambda x, y: samp(O, (np.asarray(x, float) - x0) * px - 0.5, (y1 - np.asarray(y, float)) * px - 0.5); f.z = lambda x, y, wide=False: (Zm if wide else Z)[np.clip(((y1 - np.asarray(y, float)) * px).astype(int), 0, H - 1), np.clip(((np.asarray(x, float) - x0) * px).astype(int), 0, W - 1)]; return f
def tri(q, W, H):      # the dots a triangle covers, and how much of each corner each one is
    a, b, c, d = max(0, int(q[:, 0].min())), min(W, int(np.ceil(q[:, 0].max())) + 1), max(0, int(q[:, 1].min())), min(H, int(np.ceil(q[:, 1].max())) + 1); D = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (q[1, 1] - q[0, 1])
    if b <= a or d <= c or abs(D) < 1e-9: return None, None, (0, 0, 0, 0)
    X, Y = np.meshgrid(np.arange(a, b) + 0.5, np.arange(c, d) + 0.5); w1 = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / D; w2 = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / D; w = np.stack([1 - w1 - w2, w1, w2], -1)
    return w.min(-1) >= -1e-3, w, (c, d, a, b)
def samp(A, u, v):
    hh, ww = A.shape[:2]; u, v = np.clip(u, 0, ww - 1.001), np.clip(v, 0, hh - 1.001); iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = (u - iu)[..., None], (v - iv)[..., None]
    return (A[iv, iu] * (1 - fu) + A[iv, iu + 1] * fu) * (1 - fv) + (A[iv + 1, iu] * (1 - fu) + A[iv + 1, iu + 1] * fu) * fv
# THEIR OWN EYE, as the front of a ball (-1 to 1 each way): what's in the picture between the lids, and what's behind the lids made up from that. No pupil (the game draws it, whatever size it is then) and no lamp in it (the game has its own)
EYE = 256
def eyepic(look, c, er, lids, rng, own=None):
    g = (np.arange(EYE) + 0.5) / EYE * 2 - 1; X, Y = np.meshgrid(g, -g); R = np.hypot(X, Y); an = np.arctan2(Y, X); px = look(c[0] + X * er, c[1] + Y * er); mk = Image.new('L', (EYE, EYE), 0); ImageDraw.Draw(mk).polygon([((q[0] - c[0]) / er * EYE / 2 + EYE / 2, EYE / 2 - (q[1] - c[1]) / er * EYE / 2) for q in lids], fill=255)
    V = np.asarray(mk.filter(ImageFilter.MinFilter(9))) > 0; lum = px @ [0.3, 0.59, 0.11]; I0 = 0.45
    px = px.copy(); ring = V & (Y < 0.16) & (R < I0 * 0.96); rs = np.linspace(0, I0, 24); pf = np.zeros((24, 3)); got = np.zeros(24, bool)
    for i, q in enumerate(rs):
        m = ring & (np.abs(R - q) < 0.016)
        if m.sum() > 6: pf[i] = np.median(px[m], 0); got[i] = True
    for j in range(3): pf[:, j] = np.interp(rs, rs[got], pf[got, j])
    hu_ = np.median(pf[11:19], 0); hu_ = hu_ / (hu_ @ [0.3, 0.59, 0.11]); pf = pf * 0.25 + (pf @ [0.3, 0.59, 0.11])[:, None] * hu_ * 0.75
    if own is not None: o_ = np.array(own, float); pf = pf * 0.45 + o_ / (o_ @ [0.3, 0.59, 0.11]) * (pf @ [0.3, 0.59, 0.11])[:, None] * 0.55      # (seen through his glasses: the blue of the lens off)
    pl = pf @ [0.3, 0.59, 0.11]; mid = np.median(pl[9:18]); pu = 0
    while pu < 11 and pl[pu] < mid * 0.86: pu += 1
    pf[:pu + 2] = pf[min(23, pu + 2)]; P = np.stack([np.interp(R, rs, pf[:, j]) for j in range(3)], -1); det = np.clip(lum / np.maximum(1, P @ [0.3, 0.59, 0.11]), 0.78, 1.20); ok = V & (R > rs[min(23, pu + 1)])
    for fl in (np.s_[::-1, :], np.s_[:, ::-1], np.s_[::-1, ::-1]): o2, d2 = ok[fl], det[fl]; det = np.where(~ok & o2, d2, det); ok = ok | o2
    det = np.where(ok, det, 1.0); det = np.asarray(Image.fromarray((det * 128).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 128
    fib = np.zeros_like(R); nf = 170; am = rng.random((3, nf))      # (and the threads: theirs are only as sharp as the picture)
    for h_, k_ in ((0, 1.0), (1, 0.53), (2, 0.29)): t = (an / (2 * np.pi) + 0.5) * nf * k_ + 0.8 * np.sin(R * 30 + h_ * 2); i0 = np.floor(t).astype(int); f = t - i0; f = f * f * (3 - 2 * f); n_ = max(2, int(nf * k_)); fib += am[h_][i0 % n_] * (1 - f) + am[h_][(i0 + 1) % n_] * f
    fib = (fib / 3 - 0.5) * 2; iris = P * (det * (1 + 0.34 * fib * np.clip(R / 0.12, 0, 1)))[..., None]; iris *= (1 + 0.16 * np.exp(-((R - 0.20) / 0.06) ** 2))[..., None]; iris *= (1 - 0.45 * np.clip((R - 0.375) / 0.07, 0, 1) ** 1.5)[..., None]
    sm = V & (R > I0 * 1.12); L_ = lum[sm]; base = px[sm][L_ > np.percentile(L_, 50)].mean(0); base = base * 0.62 + base.mean() * np.array([1.03, 1.0, 0.96]) * 0.38; base = base * (max(1, 140 / base.mean()) if own is not None else 1); w = np.asarray(Image.fromarray((V * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)))[..., None] / 255.0 * 0.30; wh = np.broadcast_to(base, px.shape) * (1 - w) + np.clip(px, base * 0.72, base * 1.12) * w
    wh = wh * (1 - 0.30 * np.clip((R - 0.62) / 0.38, 0, 1) ** 1.3)[..., None] * (1 - np.clip((R - 0.55) / 0.45, 0, 1)[..., None] * np.array([0.0, 0.26, 0.24]))
    ve = Image.new('L', (EYE * 2, EYE * 2), 0); dv = ImageDraw.Draw(ve)      # (veins: in from the corners, forking, thinner as they go)
    def run(x, y, a, wd, left):
        for _ in range(left):
            x2, y2 = x + math.cos(a) * 9, y + math.sin(a) * 9
            if math.hypot(x2 / EYE - 1, y2 / EYE - 1) < 0.50: return
            dv.line((x, y, x2, y2), fill=int(70 + 110 * wd / 3), width=max(1, int(round(wd)))); x, y = x2, y2; a += rng.normal(0, 0.33); wd *= 0.94
            if rng.random() < 0.16: run(x, y, a + rng.choice([-1, 1]) * 0.6, wd * 0.7, left // 2)
    for i in range(26): b = (0 if i % 2 else math.pi) + rng.normal(0, 0.62); q = 0.86 + 0.12 * rng.random(); run(EYE * (1 + math.cos(b) * q), EYE * (1 + math.sin(b) * q), b + math.pi + rng.normal(0, 0.5), 1.2 + 1.6 * rng.random(), 15)
    vv = np.asarray(ve.resize((EYE, EYE), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6)))[..., None] / 255.0; wh = wh * (1 - vv * np.array([0.25, 0.72, 0.70])); k = np.clip((R - 0.428) / 0.05, 0, 1)[..., None]; k = k * k * (3 - 2 * k)
    iris = (iris * 0.78 + (iris @ [0.3, 0.59, 0.11])[..., None] * np.array([1.0, 1.0, 0.94]) * 0.22) * 1.20; wh = wh * np.array([1.12, 1.10, 1.05])
    return np.clip(iris * (1 - k) + wh * k, 0, 255), rs[pu], base

# A HAND, MENDED: any hole in it closed, the torn points at the ends of the fingers rounded off, the lumps smoothed. T: its triangles (points, ways out, picture places); xc: where it's cut at the wrist (left alone)
def mend(T, sx, xc):
    V = T.reshape(-1, 8); _, f, inv = np.unique(np.round(V[:, :3] * 5000).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); P = V[f, :3].copy(); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]; UV = V[:, 6:8].reshape(-1, 3, 2)[ok]; n = len(P)
    E_ = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); key = set(map(tuple, E_)); nx = {}
    for a, b in key:
        if (b, a) not in key: nx.setdefault(b, []).append(a)      # (round the hole the other way)
    done, add, au, ncl = set(), [], [], 0
    for st in list(nx):
        if st in done: continue
        lp, q = [st], st
        while True:
            done.add(q); w = [x for x in nx.get(q, []) if x not in done or x == st]
            if not w or len(lp) > 400: break
            q = w[0]
            if q == st: break
            lp.append(q)
        if q != st or len(lp) < 3: continue
        L = P[lp]
        if (L[:, 0] * sx).min() < xc + 0.02: continue      # (the wrist's own open end)
        lp_ = list(lp); ncl += 1      # (closed an ear at a time, the shortest way across first)
        while len(lp_) > 3: k = min(range(len(lp_)), key=lambda i: np.linalg.norm(P[lp_[i - 1]] - P[lp_[(i + 1) % len(lp_)]])); add.append((lp_[k - 1], lp_[k], lp_[(k + 1) % len(lp_)])); lp_.pop(k)
        add.append(tuple(lp_))
    uv0 = np.zeros((n, 2)); uv0[F.reshape(-1)] = UV.reshape(-1, 2); F2 = np.concatenate([F, np.array(add, int).reshape(-1, 3)]); UV2 = np.concatenate([UV, np.repeat(uv0[np.array(add, int).reshape(-1, 3)[:, :1]], 3, 1)])
    e = np.concatenate([F2[:, [0, 1]], F2[:, [1, 2]], F2[:, [2, 0]]]); e = np.unique(np.concatenate([e, e[:, ::-1]]), axis=0); dg = np.maximum(1, np.bincount(e[:, 0], minlength=n))[:, None]; mean = lambda Q: np.stack([np.bincount(e[:, 0], Q[e[:, 1], k], n) for k in range(3)], 1) / dg; hold = smooth(xc + 0.015, xc + 0.05, P[:, 0] * sx)[:, None]
    for _ in range(3): d = mean(P) - P; l = np.linalg.norm(d, axis=1, keepdims=True); P = P + d * hold * np.clip((l - 0.0016) / 0.0016, 0, 1) * 0.9      # (what sticks out on its own)
    for _ in range(5):
        for k in (0.55, -0.57): P = P + (mean(P) - P) * k * hold
    for _ in range(9): d = mean(P) - P; l = np.linalg.norm(d, axis=1, keepdims=True); P = P + d * hold * np.clip((l - 0.0005) / 0.0008, 0, 1) * 0.75      # (round ends to the fingers, not points)
    N = np.zeros_like(P); fn = np.cross(P[F2[:, 1]] - P[F2[:, 0]], P[F2[:, 2]] - P[F2[:, 0]]); [np.add.at(N, F2[:, k], fn) for k in range(3)]
    for _ in range(2): N = N * 0.5 + mean(N) * 0.5
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; return np.concatenate([P[F2], N[F2], UV2], 2), ncl, len(F)
# (Lewis's and Aidan's hands are in ribbons between the fingers, past mending: theirs are cast off Ben's good one, to their own size and in their own skin)
def cast(L, wr, sx, skin):
    m = glb.read('assets/squad/ben_rig.glb'); at = dict(zip(m['names'], m['at'])); w = at['hand_l']; T = np.concatenate([m['P'], m['N'], m['U']], 1)[m['I']]; w0 = BEN_WR; T = T[T[:, :, 0].min(1) > w0[0] - 0.012]; h_, _, _ = Soup(T).cut([1, 0, 0], w0[0] + 0.004); T = h_.T if isinstance(h_, Soup) else h_; T, nc, _ = mend(T, 1, w0[0]); A = np.asarray(Image.open(io.BytesIO(m['pic'])).convert('RGB')).astype(float); c = samp(A, T[:, :, 6] * A.shape[1], T[:, :, 7] * A.shape[0]); far = T[:, :, 0] > w0[0] + 0.045; lum = c @ [0.3, 0.59, 0.11]; md = np.median(c[far], 0); ml = md @ [0.3, 0.59, 0.11]; bad = (lum < ml * 0.55) | ((c.max(2) - c.min(2)) / (c.max(2) + 1) < 0.14); c[bad] = md * 0.86; c = np.clip(c / md, 0.72, 1.22) * skin
    k = L / (T[:, :, 0].max() - w0[0]); P = (T[:, :, :3] - w0) * k; P[:, :, 0] *= sx; N = T[:, :, 3:6].copy(); N[:, :, 0] *= sx; P = P + [wr[0] * sx, wr[1], wr[2]]
    if sx < 0: P, N, c = P[:, ::-1], N[:, ::-1], c[:, ::-1]
    return P, N, c
# what colour each one's teeth are, by the light their own picture's in; who's got a gold one, and which (side, along)
TEETH = {'ronnie': (226, 198, 168), 'lewis': (228, 202, 176), 'aidan': (226, 199, 173), 'ben': (230, 203, 176), 'dylan': (236, 218, 196)}; GOLD_ = {'ronnie': (1, 3), 'ben': (-1, 2)}
import re as _re; _sq = open('js/squad.js').read(); _i = _sq.index('./assets/squad/ben_rig.glb'); BEN_WR = np.array([float(x) for x in _re.search(r'wr: \[(.*?)\]', _sq[_i:_i + 900]).group(1).split(',')])
def make(who):
    m = glb.read(f'assets/squad/{who}_rig.glb'); X = INFO[who]; at = dict(zip(m['names'], m['at'])); at.update({k: np.array(v) for k, v in BONES.get(who, {}).items()}); P, N, U = m['P'], m['N'], m['U']; N = N / np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True))
    # (the creases in the shading round their lips evened out: with the mouth open they look like nicks)
    k_ = np.where((np.abs(P[:, 0] - at['lip_upper_01'][0]) < 0.040) & (np.abs(P[:, 1] - at['lip_upper_01'][1]) < 0.020) & (P[:, 2] > at['lip_upper_01'][2] - 0.035) & (N[:, 2] > -0.2))[0]; N = N.copy(); n0 = N[k_].copy(); p0 = P[k_]
    for a in range(0, len(k_), 500): d2 = ((p0[a:a + 500, None] - p0[None]) ** 2).sum(-1); w = np.exp(-d2 / 0.0016 ** 2) * (n0[a:a + 500] @ n0.T > -0.3); q = w @ n0; N[k_[a:a + 500]] = q / np.linalg.norm(q, axis=1, keepdims=True)
    T = np.concatenate([P, N, U], 1)[m['I']]; S = Soup(T); O = Out(); names = m['names']
    import re; sq = open('js/squad.js').read(); i = sq.index(f"./assets/squad/{who}_rig.glb"); bd = re.search(r'bind: \{(.*?)\}', sq[i:i + 900]).group(1); g = lambda k: [float(x) for x in re.search(k + r': \[(.*?)\]', bd).group(1).split(',')]; f1 = lambda k: float(re.search(k + r': (-?[\d.]+)', bd).group(1))
    sh, el, wr, hipY, kneeY, hx = g('sh'), g('el'), g('wr'), f1('hipY'), f1('kneeY'), f1('hipX')
    if who != 'dylan': sh = [0.204, *list(sh)[1:]]; t_ = 0.530; el = [sh[0] + (wr[0] - sh[0]) * t_, *[sh[i] + (wr[i] - sh[i]) * t_ for i in (1, 2)]]; el[2] -= 0.012      # (their scans' elbows were two thirds of the way down the arm: half way, as anybody's is)
    headY, hz = at['head'][1], at['head'][2]; kz, ankX = at['shin_l'][2], f1('ankX')
    cl, cr, lu, ll = at['mouth_corner_l'], at['mouth_corner_r'], at['lip_upper_01'], at['lip_lower_01']; my = (lu[1] + ll[1]) / 2 * 0.5 + (cl[1] + cr[1]) / 2 * 0.5; cx = (cl[0] + cr[0]) / 2; mw = (cl[0] - cr[0]) / 2
    eyes = [np.array([at['lid_upper_02_' + k][0], (at['lid_upper_02_' + k][1] + at['lid_lower_02_' + k][1]) / 2, at['lid_upper_02_' + k][2]]) for k in 'lr']
    chin = at['chin_01'][1]; seams = []      # (each cut, for the wear along it)
    def split(S, n, d, lo, hi, gap=GAP, deep=0.012, col=(22, 18, 16)):      # cut, leave a gap, close both ends. n points at hi
        a, b, e1 = S.cut(n, d + gap); _, b, _ = S.cut(n, d - gap); _, _, e2 = S.cut(n, d - gap); nn = np.asarray(n, float)
        if hi is not None: O.cap(e1, -nn, hi, deep=-deep, col=col)
        if lo is not None: O.cap(e2, nn, lo, deep=deep, col=col)
        return a, b
    near = lambda *pl: (lambda Q: np.min([np.abs(Q @ np.asarray(n, float) - d) for n, d in pl], axis=0) - GAP)
    # the head off: along a line under the chin at the front, up to the hair at the back
    nk = np.array([0, 1.0, -0.42]); nk /= np.linalg.norm(nk); p0 = np.array([0, chin - 0.022, at['chin_01'][2] - 0.02]); dn = nk @ p0; hm = S.T[:, :, 1].mean(1) > headY - 0.16; arm = (np.abs(S.T[:, :, 0]).mean(1) > 0.082) & (S.T[:, :, 1].mean(1) < chin - 0.012); hi = Soup(S.T[hm & ~arm]); rest = S.T[~(hm & ~arm)]; nb = len(O.P); head, nck = split(hi, nk, dn, CHE, HEA); drop_ = list(range(nb, len(O.P)))
    for k in drop_: O.I[k] = O.I[k][:0]      # (nothing across the bottom of the head: it showed under the chin)
    capH = [k for k in range(nb, len(O.P)) if int(O.B[k][0][0]) == HEA]; hc_ = head.T[:, :, :3].mean(1); head = Soup(head.T[~((np.abs(hc_[:, 0]) > 0.070) & (hc_[:, 1] < chin + 0.012))]);      # (bits of shirt collar aren't his head)
    A0 = np.asarray(Image.open(io.BytesIO(m['pic'])).convert('RGB')).astype(float) / 255; hT = head.T; c3 = hT[:, :, :3].mean(1); cu = hT[:, :, 6:8].mean(1); cA = A0[np.clip((cu[:, 1] * A0.shape[0]).astype(int), 0, A0.shape[0] - 1), np.clip((cu[:, 0] * A0.shape[1]).astype(int), 0, A0.shape[1] - 1)]; sat = (cA.max(1) - cA.min(1)) / (cA.max(1) + 1e-3); cloth = ((sat < 0.30) | (cA.max(1) < 0.16)) & (c3[:, 1] < chin + (0.0 if who == 'aidan' else 0.045)) & (np.abs(np.arctan2(c3[:, 0], c3[:, 2] - hz + 0.016)) > np.where(c3[:, 1] < chin - 0.012, 0.0, 0.75)); az_ = np.abs(np.arctan2(c3[:, 0], c3[:, 2] - hz + 0.016)); cloth |= (c3[:, 1] < chin + 0.004) & (c3[:, 2] < at['chin_01'][2] - 0.014) & (sat < 0.30) & (np.hypot(c3[:, 0], c3[:, 2] - hz + 0.016) < 0.1); cloth |= (az_ > 1.1) & (c3[:, 1] < chin + 0.075) & (sat < 0.22) & (np.hypot(c3[:, 0], c3[:, 2] - hz + 0.016) < np.where(c3[:, 1] < chin + 0.03, 0.17, 0.11)) & (np.abs(cA @ [1, 0, -1]) < 0.06) & (cA.max(1) < 0.42); head = Soup(hT[~cloth]); print(who, 'collar off the neck', int(cloth.sum()))
    # (HIS NECK. What the scan has of it is torn where the shirt was: so a whole one just inside that, round, in his own skin, its top on the head and its bottom on the chest, down inside the collar)
    nall = nck.T; tt = np.concatenate([head.T, nck.T]); tc_ = tt[:, :, :3].mean(1); tu = tt[:, :, 6:8].mean(1); tA = A0[np.clip((tu[:, 1] * A0.shape[0]).astype(int), 0, A0.shape[0] - 1), np.clip((tu[:, 0] * A0.shape[1]).astype(int), 0, A0.shape[1] - 1)]; naz = hz - 0.016; tr_ = np.hypot(tc_[:, 0], tc_[:, 2] - naz); ta = np.arctan2(tc_[:, 0], tc_[:, 2] - naz)
    tk = (tc_[:, 1] > chin - 0.075) & (tc_[:, 1] < chin + 0.004) & (tr_ < 0.088) & (tr_ > 0.03) & ((tA.max(1) - tA.min(1)) / (tA.max(1) + 1e-3) > 0.30) & (tA.max(1) > 0.25); nn_ = 48; an_ = np.arange(nn_) / nn_ * 2 * math.pi - math.pi; nr0, nc0 = np.full(nn_, np.nan), np.full((nn_, 3), np.nan)
    for i, a in enumerate(an_):
        k = tk & (np.abs((ta - a + math.pi) % (2 * math.pi) - math.pi) < 0.22)
        if k.sum() > 5: nr0[i] = np.percentile(tr_[k], 40); nc0[i] = np.median(tA[k], 0)
    ok = ~np.isnan(nr0); ix = np.arange(nn_); per = lambda v: np.interp(ix, np.r_[ix[ok] - nn_, ix[ok], ix[ok] + nn_], np.tile(v[ok], 3)); rnd = lambda v, n: sum(np.roll(v, k) for k in range(-n, n + 1)) / (2 * n + 1); nr0 = np.clip(rnd(per(nr0), 2), 0.040, 0.075) - 0.0008; nr1 = nr0.copy()
    tk1 = (tc_[:, 1] > chin + 0.022) & (tc_[:, 1] < chin + 0.050) & (tr_ < 0.088) & (tr_ > 0.03)
    for i, a in enumerate(an_):
        k = tk1 & (np.abs((ta - a + math.pi) % (2 * math.pi) - math.pi) < 0.22); nr1[i] = np.percentile(tr_[k], 45) if k.sum() > 5 and abs(a) > 1.0 else np.nan
    ok1 = ~np.isnan(nr1); ok, ok_ = ok1, ok; nr1 = np.clip(rnd(per(nr1), 2), 0.040, 0.078) - 0.0006; ok = ok_; nc0 = np.stack([rnd(per(nc0[:, j]), 4) for j in range(3)], 1); print(who, 'neck', round(nr0.min() * 1000), 'to', round(nr0.max() * 1000), 'mm, skin all round', int(ok.sum()), 'of', nn_)
    mir = lambda v: np.maximum(v, 0.96 * v[(nn_ - ix) % nn_]); nr0 = mir(nr0); nr1 = np.minimum(nr1, nr0 + 0.006) - (0.007 * smooth(1.6, 2.1, np.abs(an_)) if who == 'aidan' else 0)
    tk2 = (tc_[:, 1] > chin + 0.052) & (tc_[:, 1] < chin + 0.105) & (tr_ < 0.095) & (tr_ > 0.03); skn = ((tA.max(1) - tA.min(1)) / (tA.max(1) + 1e-3) > 0.24) & (tA.max(1) > 0.42); nr2, nc2 = nr1.copy(), nc0.copy()      # (and up the back to the hair, just under what's there)
    for i, a in enumerate(an_):
        near_a = np.abs((ta - a + math.pi) % (2 * math.pi) - math.pi) < 0.22; k = tk2 & near_a; k2 = k & skn
        if abs(a) > 1.6 and k.sum() > 5: nr2[i] = np.percentile(tr_[k], 15) - 0.0015
        if abs(a) > 1.6 and k2.sum() > 5: nc2[i] = np.median(tA[k2], 0)
    nr2 = np.clip(rnd(nr2, 2), 0.040, 0.088); nc2 = np.stack([rnd(nc2[:, j], 3) for j in range(3)], 1)      # (as thick one side as the other)
    NP, NN_, NC, NB, NI = [], [], [], [], []; rr_ = [(0.094, HEA), (0.078, HEA), (0.056, HEA), (0.040, HEA), (0.024, HEA), (0.010, HEA), (-0.006, HEA), (-0.022, HEA), (-0.062, CHE), (-0.090, CHE)]
    for dy, bn_ in rr_:
        for i in range(nn_ + 1): a = an_[i % nn_]; y_ = chin + min(dy, -0.006 + 0.020 * float(smooth(0.25, 0.65, abs(a))) + 0.042 * float(smooth(0.85, 1.25, abs(a))) + 0.038 * float(smooth(1.7, 2.1, abs(a))) * (who != 'aidan')); u_ = float(smooth(-0.01, 0.034, y_ - chin)) * float(smooth(0.9, 1.3, abs(a))); w_ = float(smooth(0.040, 0.074, y_ - chin)); wc_ = float(smooth(-0.02, 0.05, y_ - chin)) * float(smooth(1.5, 2.1, abs(a))); q_r = nr0[i % nn_] * (1 - u_) + nr1[i % nn_] * u_; q_r += (nr2[i % nn_] - q_r) * w_; NP.append([math.sin(a) * q_r, y_, naz + math.cos(a) * q_r]); NN_.append([math.sin(a), 0, math.cos(a)]); NC.append((nc0[i % nn_] * (1 - wc_) + nc2[i % nn_] * wc_) * 255 * (1 - 0.18 * (bn_ == CHE))); NB.append(bn_)
    for g_ in range(len(rr_) - 1):
        for i in range(nn_): a = g_ * (nn_ + 1) + i; NI += [(a, a + nn_ + 2, a + 1), (a, a + nn_ + 1, a + nn_ + 2)]
    oldneck = [len(O.P)]; O.add(NP, NN_, None, NI, np.array(NB), 15, NC, gloss=0.12)
    if who != 'dylan': above, under, _ = head.cut([0, 1, 0], chin + 0.030); hh = under[:, :, :3].mean(1) if not isinstance(under, Soup) else under.T[:, :, :3].mean(1); uT = under.T if isinstance(under, Soup) else under; aT = above.T if isinstance(above, Soup) else above; ha = np.arctan2(hh[:, 0], hh[:, 2] - naz); hr = np.hypot(hh[:, 0], hh[:, 2] - naz); head = Soup(np.concatenate([aT, uT[~((hr < 0.098) & ((np.abs(ha) > 0.95) | ((hh[:, 1] < chin + 0.010) & (np.abs(ha) > 0.50))))]]))      # (and no torn edges: cut straight, behind the jaw)
    if who not in ('aidan', 'dylan'): hh = head.T[:, :, :3]; hm_ = hh.mean(1); ha = np.arctan2(hm_[:, 0], hm_[:, 2] - naz); head = Soup(head.T[~((np.abs(ha) > 1.5) & (hm_[:, 1] < chin + 0.070) & (np.hypot(hh[:, :, 0], hh[:, :, 2] - naz).max(1) > np.interp(ha, an_, nr1) + 0.014))])      # (nor shards of shirt off the back of it)
    if who not in ('aidan', 'dylan'): ht = head.T; hm_ = ht[:, :, :3].mean(1); hu = ht[:, :, 6:8].mean(1); hA = A0[np.clip((hu[:, 1] * A0.shape[0]).astype(int), 0, A0.shape[0] - 1), np.clip((hu[:, 0] * A0.shape[1]).astype(int), 0, A0.shape[1] - 1)]; ha = np.arctan2(hm_[:, 0], hm_[:, 2] - naz); head = Soup(ht[~((np.abs(ha) > 1.5) & (hm_[:, 1] < chin + 0.11) & ((hA.max(1) - hA.min(1)) / (hA.max(1) + 1e-3) < 0.22) & (hA.max(1) > 0.50))])
    if who not in ('aidan', 'dylan'): hup, hdn, _ = head.cut([0, 1, 0], chin + (0.070 if who == 'lewis' else 0.060)); hup, hdn = [q.T if isinstance(q, Soup) else q for q in (hup, hdn)]; hd = hdn[:, :, :3].mean(1); head = Soup(np.concatenate([hup, hdn[~((np.abs(np.arctan2(hd[:, 0], hd[:, 2] - naz)) > 1.75) & (np.hypot(hd[:, 0], hd[:, 2] - naz) < 0.105))]]))      # (the nape: ours, to a straight line)
    if who != 'dylan': hup, hdn, _ = head.cut([0, 1, 0], chin - 0.009); hup, hdn = [q.T if isinstance(q, Soup) else q for q in (hup, hdn)]; hd = hdn[:, :, :3].mean(1); head = Soup(np.concatenate([hup, hdn[np.hypot(hd[:, 0], hd[:, 2] - naz) > 0.10]]))
    # (the bottom edge of the head, all the way round, drawn in till it lies on that neck: no points of it stood out under the jaw)
    if who != 'dylan': hT_ = head.T; hX_, hY_, hz_ = hT_[:, :, 0], hT_[:, :, 1], hT_[:, :, 2] - naz; hr_ = np.hypot(hX_, hz_); ha = np.arctan2(hX_, hz_); rn = np.interp(ha, np.r_[an_, math.pi], np.r_[nr0, nr0[0]]) + 0.0006; k_ = np.clip((chin + 0.016 - hY_) / 0.020, 0, 1) * (hr_ > rn) * (hr_ < 0.12); k_ = k_ * k_ * (3 - 2 * k_); sc_ = (hr_ + (rn - hr_) * k_) / np.maximum(hr_, 1e-5); hT_[:, :, 0] = hX_ * sc_; hT_[:, :, 2] = naz + hz_ * sc_; head = Soup(hT_)
    nh = nck.T[:, :, :3].mean(1); nkeep = nck.T[~((np.hypot(nh[:, 0], nh[:, 2] - naz) < 0.088) & (nh[:, 1] > chin - 0.095)) & (nh[:, 1] < chin - 0.02)]
    rh = rest[:, :, :3]; rest = rest[~((np.hypot(rh[:, :, 0], rh[:, :, 2] - naz).min(1) < 0.14) & (rh[:, :, 1].max(1) > chin - 0.020) & (rh[:, :, 2].mean(1) < naz))]      # (nor shirt stood up over the collar behind)
    nh = nkeep[:, :, :3]; nkeep = nkeep[~((nh[:, :, 1].max(1) > chin - 0.020) & (nh[:, :, 2].mean(1) < naz) & (np.hypot(nh[:, :, 0], nh[:, :, 2] - naz).min(1) < 0.16))]
    S = Soup(np.concatenate([nkeep, rest])); hp = (nk, dn)
    r_neck = 0.052 if who != 'ronnie' else 0.058; cn = np.array([0, headY - 0.045, hz - 0.03])
    # THE CLOTHES ARE ONE PIECE (the owner's chief of staff, 2027-01-02: torn up close when it was cut at every joint): they bend at the shoulder, elbow, waist, hip and knee, and the steel shows only at the wrists, ankles and neck.
    # each point goes with its own piece and, near a joint, partly with the one before it (folk.js mixes them by way of a half turn, so nothing pinches)
    chef = who == 'ben'; cut = who != 'dylan'; WH = np.array([8.6, 8.45, 7.2]) if chef else 1.0      # (Ben's the cook: whites)
    hands = []; hc = hipY - 0.13; steelshin = 'shin' in X['skip']
    # (how much goes with what: the game's own rig says, each of its little bones counted with the big one it hangs off, then smoothed along the cloth itself so there's never a step between one point and the next)
    big = {'hips': 0, 'pelvis': 0, 'spine_01': 1, 'spine_02': 1, 'spine_03': 1, 'chest': 1, 'neck': 1, 'head': 1}; big.update({k + s: v for s in ('_l', '_r') for k, v in (('clavicle', 1), ('upperarm', 2), ('forearm', 3), ('hand', 3), ('thigh', 4), ('shin', 5), ('foot', 5))})
    def grp(i):
        while i >= 0 and names[i] not in big: i = m['parent'][i]
        return big[names[i]] if i >= 0 else 1
    gp = np.array([grp(i) for i in range(len(names))]); GW = np.stack([(m['W'] * (gp[m['J']] == k)).sum(1) for k in range(6)], 1); _, wf_, wi_ = np.unique(np.round(P * 4000).astype(np.int64), axis=0, return_index=True, return_inverse=True); wi_ = wi_.reshape(-1); WP = P[wf_]; WW_ = np.stack([np.bincount(wi_, GW[:, k]) / np.bincount(wi_) for k in range(6)], 1); tw = wi_[m['I']]; ed_ = np.concatenate([tw[:, [0, 1]], tw[:, [1, 2]], tw[:, [2, 0]]]); ed_ = np.concatenate([ed_, ed_[:, ::-1]]); dg = np.maximum(1, np.bincount(ed_[:, 0], minlength=len(WP)))
    for _ in range(14): WW_ = WW_ * 0.4 + 0.6 * np.stack([np.bincount(ed_[:, 0], WW_[ed_[:, 1], k], len(WP)) for k in range(6)], 1) / dg[:, None]
    wk_ = WP[:, 1] < chin + 0.02; WP, WW_ = WP[wk_], WW_[wk_] / WW_[wk_].sum(1, keepdims=True)
    def cloth(Q):
        W = np.zeros((len(Q), 6))
        for a in range(0, len(Q), 600): d = ((Q[a:a + 600, None] - WP[None]) ** 2).sum(-1); nn = np.argpartition(d, 3, 1)[:, :4]; k = 1 / (np.take_along_axis(d, nn, 1) + 1e-7); W[a:a + 600] = (WW_[nn] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
        lf = Q[:, 0] >= 0; bo, w = np.full(len(Q), CHE), W[:, 0].copy(); arm, leg = W[:, 2] + W[:, 3], W[:, 4] + W[:, 5]
        k = w > 0.97; bo[k] = PEL; w[k] = 0
        for g, sub, (l, r), (l2, r2) in ((arm, W[:, 3], (UAL, UAR), (FAL, FAR)), (leg, W[:, 5], (THL, THR), (THL, THR) if steelshin else (SHL, SHR))): k = g > 0.01; bo = np.where(k, np.where(lf, l, r), bo); w = np.where(k, 1 - g, w); k = (sub > 0.01) & (not (steelshin and l2 == THL)); bo = np.where(k, np.where(lf, l2, r2), bo); w = np.where(k, 1 - sub, w)
        return bo, np.where(w < 0.004, 0, w)
    for s_, (FA, HA, SH, FO) in ((1, (FAL, HAL, SHL, FOL)), (-1, (FAR, HAR, SHR, FOR))):
        ax = np.array([s_, 0, 0.]); far_ = (S.T[:, :, 0].mean(1) * s_ > el[0]) & (S.T[:, :, 1].mean(1) > sh[1] - 0.26); hand, fa = split(Soup(S.T[far_]), ax, wr[0], None if cut else FA, None if cut else HA); S = Soup(np.concatenate([S.T[~far_], fa.T])); hk = 'hand_r' in X['skip'] and s_ < 0; M = lambda p: np.array([p[0] * s_, p[1], p[2]])
        if not hk:
            if who in ('lewis', 'aidan'):
                hv = hand.T.reshape(-1, 8); hA = A0[np.clip((hv[:, 7] * A0.shape[0]).astype(int), 0, A0.shape[0] - 1), np.clip((hv[:, 6] * A0.shape[1]).astype(int), 0, A0.shape[1] - 1)] * 255; fa2 = (hv[:, 0] * s_ > wr[0] + 0.045) & (hA @ [0.3, 0.59, 0.11] > 60) & ((hA.max(1) - hA.min(1)) / (hA.max(1) + 1) > 0.16); CP, CN, CCo = cast(0.5 * ((hand.T[:, :, 0] * s_).max() - wr[0]) + 0.098, wr, s_, np.median(hA[fa2], 0)); _, f_, i_ = np.unique(np.round(CP.reshape(-1, 3) * 20000).astype(np.int64), axis=0, return_index=True, return_inverse=True); O.add(CP.reshape(-1, 3)[f_], CN.reshape(-1, 3)[f_], None, i_.reshape(-1, 3), HA, 15, CCo.reshape(-1, 3)[f_], gloss=0.34); hand = Soup(np.concatenate([CP, CN, np.zeros((len(CP), 3, 2))], 2)); print(who, 'hand: cast,', len(CP), 'triangles, skin', np.median(hA[fa2], 0).round())
            else: hand, nc_, nf_ = mend(hand.T, s_, wr[0]); print(who, 'hand: holes closed', nc_); hand = Soup(hand); hands.append((hand.T, s_)); O.soup(hand.T, HA, near((ax, wr[0])))

            hp_ = hand.T[:, :, :3].reshape(-1, 3); cu_ = []      # (a cuff: straight, where the scan's sleeve was torn off)
            for dx, gr_ in ((-0.004, 0.94), (-0.002, 1.04), (0.010, 1.05), (0.030, 1.05), (0.0345, 1.055), (0.036, 1.03), (0.034, 0.97)): k = np.abs(hp_[:, 0] * s_ - wr[0] - np.clip(dx, 0.008, 0.032)) < 0.010; q = hp_[k]; lo3, hi3 = np.percentile(q[:, 1:], 1, 0), np.percentile(q[:, 1:], 99, 0); cu_.append((dx, (lo3 + hi3) / 2, (hi3 - lo3) / 2 * gr_ + 0.0030))
            PP, NN, II = [], [], []
            for i, (dx, c_, r_) in enumerate(cu_):
                for j in range(33): a = j / 32 * 2 * math.pi; PP.append([(wr[0] + dx) * s_, c_[0] + math.cos(a) * r_[0], c_[1] + math.sin(a) * r_[1]]); NN.append([(0.9 if i > 4 else 0) * s_, math.cos(a) / r_[0], math.sin(a) / r_[1]] if i < 5 else [s_, math.cos(a) * 0.5, math.sin(a) * 0.5])
            NN = np.array(NN, float); NN /= np.linalg.norm(NN, axis=1, keepdims=True); II = [q for i in range(len(cu_) - 1) for j in range(32) for q in ((i * 33 + j, i * 33 + j + 1, i * 33 + j + 33), (i * 33 + j + 1, i * 33 + j + 34, i * 33 + j + 33))]; O.add(PP, NN, None, II, HA, 4, np.array((24, 24, 27)) * WH, gloss=0.2)
        O.ball(M(wr), 0.023, HA); O.lathe(M(wr) + [-0.05 * s_, 0, 0], M(wr) + [0.03 * s_, 0, 0], [(0, 0.012), (1, 0.012)], FA, 2, (110, 112, 116), 10)
        if hk: cook.spatula(O, M(wr), s_)      # (Ben's right hand's been off for repair since 2019: something out of the kitchen drawer)
        n = [0, -1, 0]; lo_ = (S.T[:, :, 1].mean(1) < (kneeY + 0.06 if steelshin else 0.20)) & (S.T[:, :, 0].mean(1) * s_ > 0); leg, keep = Soup(S.T[lo_]), S.T[~lo_]; ks = np.array([ankX * s_ * 0.98, kneeY, kz]); an = np.array([ankX * s_, 0.098, at['foot_l'][2]])
        if steelshin: below, th = split(leg, n, -kneeY, THL if s_ > 0 else THR, SH); foot, _ = split(below, n, -0.098, SH, FO); keep = np.concatenate([keep, th.T]); O.ball(ks, 0.042, SH)
        else: foot, shin = split(leg, n, -0.098, None if cut else SH, None if cut else FO); keep = np.concatenate([keep, shin.T])
        S = Soup(keep)
        if steelshin: O.lathe(ks, an, [(0, 0.02), (0.06, 0.03), (0.1, 0.017), (0.85, 0.014), (0.92, 0.026), (1, 0.02)], SH, 2, (126, 128, 132), 14); O.lathe(ks + [0.026, -0.02, 0.022], an + [0.024, 0.02, 0.022], [(0, 0.007), (0.45, 0.007), (0.46, 0.0115), (1, 0.0115)], SH, 2, (150, 120, 70), 10); O.lathe(ks + [-0.026, -0.02, 0.022], an + [-0.024, 0.02, 0.022], [(0, 0.007), (0.45, 0.007), (0.46, 0.0115), (1, 0.0115)], SH, 2, (150, 120, 70), 10)
        if who == 'dylan': O.soup(foot.T, FO, near((n, -0.098)))
        O.ball(an, 0.03, FO)
    clT = S.T
    O.lathe(cn + [0, -0.09, -0.012], cn + [0, 0.0, 0.0], [(0, 0.026)] + [(k / 12, 0.024 + 0.005 * (k % 2)) for k in range(1, 12)] + [(1, 0.026)], CHE, 2, (92, 94, 98), 20)
    # (a shirt collar, stood up round their own neck however thick it is there: low at the front so the chin's clear, high round the back, where a head dropping over shows what's under it)
    nq = np.concatenate([head.T[:, :, :3].reshape(-1, 3), nck.T[:, :, :3].reshape(-1, 3)]); az = hz - 0.016; nr_ = np.hypot(nq[:, 0], nq[:, 2] - az); na = np.arctan2(nq[:, 0], nq[:, 2] - az); nt_ = 40; cr = []
    for i in range(nt_):
        a = i / nt_ * 2 * math.pi - math.pi; df = np.abs((na - a + math.pi) % (2 * math.pi) - math.pi); top_ = chin - 0.024 + 0.038 * smooth(0.35, 1.5, abs(a)); k = (df < 0.16) & (nq[:, 1] > chin - 0.085) & (nq[:, 1] < top_ + 0.004) & (nr_ < 0.095); cr.append((np.percentile(nr_[k], 98) if k.sum() > 3 else np.nan, top_))
    cr = np.array(cr); bad = np.isnan(cr[:, 0]); cr[bad, 0] = np.nanmedian(cr[:, 0]); q_ = np.maximum.reduce([np.roll(cr[:, 0], k) for k in (-1, 0, 1)]); q_ = sum(np.roll(q_, k) * w for k, w in ((-2, 0.1), (-1, 0.2), (0, 0.4), (1, 0.2), (2, 0.1))); q_ = np.minimum(q_, np.interp(np.arange(nt_) / nt_ * nn_, np.arange(nn_ + 1), np.r_[np.maximum(nr0, nr1), max(nr0[0], nr1[0])]) + 0.0015); q_ = np.maximum(q_, np.interp(np.arange(nt_) / nt_ * nn_, np.arange(nn_ + 1), np.r_[nr0, nr0[0]]) + 0.0035) + (0.0015 if cut else 0); PP, NN, II, CC = [], [], [], []; rows_ = [(-0.100, 0.026, 1), (-0.060, 0.010, 1), (-0.0165, 0.0072, 1), (-0.0150, 0.0060, 1), (-0.0135, 0.0086, 1), (-0.003, 0.0092, 1), (0, 0.0072, 1), (-0.002, 0.0055, 0), (-0.030, 0.0035, 0), (-0.060, 0.0045, 0), (-0.098, 0.012, 0)]
    for dy, dr_, out_ in rows_:
        for i in range(nt_ + 1): a = (i % nt_) / nt_ * 2 * math.pi - math.pi; R_ = q_[i % nt_] + dr_; PP.append([math.sin(a) * R_, max(chin - 0.115, cr[i % nt_, 1] + dy), az + math.cos(a) * R_]); sg = 1 if out_ else -1; NN.append([math.sin(a) * sg, 0.25, math.cos(a) * sg]); CC.append(np.array((26, 26, 30) if out_ else (21, 21, 24)) * WH)
    for g_ in range(len(rows_) - 1):
        for i in range(nt_): a = g_ * (nt_ + 1) + i; II += [(a, a + 1, a + nt_ + 2), (a, a + nt_ + 2, a + nt_ + 1)]
    O.add(PP, NN, None, II, CHE, 4, CC, gloss=0.2)
    cq_, cr_t, caz = q_.copy(), cr.copy(), az      # (kept: the bib goes round it)
    # (THE YOKE: the top of the shirt, off the collar and over the shoulders, whole. What the scan has there is torn where its own neck and hood were: this lies over that, the shape of it, measured from a point inside the chest, with a hem)
    yc = np.array([0, chin - 0.215, az - 0.005]); vq = clT[:, :, :3].reshape(-1, 3); vq = np.concatenate([vq, clT[:, :, :3].mean(1)]) - yc; vr = np.linalg.norm(vq, axis=1); va = np.arctan2(vq[:, 0], vq[:, 2]); ve = np.arcsin(vq[:, 1] / vr); na_, ne_ = 72, 22; gr = np.full((ne_ + 1, na_), np.nan); ek = lambda i, a: (1.22 - (1.22 - (0.44 + 0.34 * abs(math.sin(a)) ** 3)) * i / ne_)
    for i in range(ne_ + 1):
        for j in range(na_):
            a = j / na_ * 2 * math.pi - math.pi; e = ek(i, a); k = (np.abs((va - a + math.pi) % (2 * math.pi) - math.pi) * math.cos(e) < 0.075) & (np.abs(ve - e) < 0.06) & (vr < 0.34)
            if k.sum() > 2: gr[i, j] = np.percentile(vr[k], 92)
    for j in range(na_):      # (up by the collar there's nothing to go by: from its foot to the first of the cloth)
        ok = np.where(~np.isnan(gr[:, j]))[0]; c_ = float(np.interp(j / na_ * nt_, np.arange(nt_ + 1), np.r_[cq_, cq_[0]])) + 0.012; top0 = math.hypot(c_, 0.215 - 0.070); ok = ok[ok >= 4]; gr[:, j] = np.interp(np.arange(ne_ + 1), np.r_[0, ok], np.r_[top0, gr[ok, j]]) if len(ok) else top0
    g0 = gr.copy()
    for _ in range(1): gr = np.maximum.reduce([gr, np.roll(gr, 1, 1) * 0.997, np.roll(gr, -1, 1) * 0.997, np.r_[gr[:1], gr[:-1]] * 0.995, np.r_[gr[1:], gr[-1:]] * 0.995])
    for _ in range(7): gr = gr * 0.4 + 0.15 * (np.roll(gr, 1, 1) + np.roll(gr, -1, 1) + np.r_[gr[:1], gr[:-1]] + np.r_[gr[1:], gr[-1:]])
    PP, CC = [], []
    for i in range(ne_ + 4):
        for j in range(na_ + 1):
            a = (j % na_) / na_ * 2 * math.pi - math.pi; i_ = min(i, ne_); e = ek(i_, a); c_ = float(np.interp((j % na_) / na_ * nt_, np.arange(nt_ + 1), np.r_[cq_, cq_[0]])) + 0.0075; hr = gr[i_, j % na_] + 0.0035; x = yc + hr * np.array([math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)]); k = float(smooth(5, 0, i)); x = x * (1 - k) + k * np.array([math.sin(a) * c_, chin - 0.064, az + math.cos(a) * c_]); d_ = x - yc; d_ /= np.linalg.norm(d_); dn__ = np.array([-math.sin(a) * math.sin(e), math.cos(e), -math.cos(a) * math.sin(e)])
            if i == ne_ - 1: x = x - d_ * 0.0012
            if i > ne_: x = x + [d_ * 0.0003 - dn__ * 0.002, -d_ * 0.0016 - dn__ * 0.0026, -d_ * 0.014 - dn__ * 0.001][i - ne_ - 1]
            PP.append(x); CC.append(np.array((22, 22, 25)) * WH * (0.72 if i == ne_ - 1 else 1.12 if ne_ <= i < ne_ + 2 else 1))
    PP = np.array(PP); II = np.array([q for i in range(ne_ + 3) for j in range(na_) for q in ((i * (na_ + 1) + j, (i + 1) * (na_ + 1) + j, i * (na_ + 1) + j + 1), (i * (na_ + 1) + j + 1, (i + 1) * (na_ + 1) + j, (i + 1) * (na_ + 1) + j + 1))]); NN = np.zeros_like(PP); fn = np.cross(PP[II[:, 1]] - PP[II[:, 0]], PP[II[:, 2]] - PP[II[:, 0]]); [np.add.at(NN, II[:, k], fn) for k in range(3)]; nr__ = NN.reshape(ne_ + 4, na_ + 1, 3); nr__[:, 0] += nr__[:, -1]; nr__[:, -1] = nr__[:, 0]; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-12; yb, yw_ = cloth(PP); yokeP = PP
    if cut: cP_, girth, front_ = cook.coat(O, cloth, sh, el, wr, hipY, chin, np.array((22, 22, 25)) * WH if chef else CLOTH[who][0], CLOTH[who][2], chef, 1.0 if chef else 0.86); yokeP = np.concatenate([cP_, cook.trousers(O, cloth, hipY, kneeY, kz, ankX, at['foot_l'][2], CLOTH[who][1])]); cook.shoes(O, ankX, at['foot_l'][2], CLOTH[who][3]); cook.frame(O, sh, el, wr, hipY, chin, kneeY, kz, ankX, at['foot_l'][2], girth)      # (cut for him: none of what his scan had on)
    else: O.add(PP, NN, None, II, yb, 4, CC, gloss=0.22, W=yw_)
    cq3 = clT[:, :, :3].mean(1) - yc; c_r = np.linalg.norm(cq3, axis=1); c_a = np.arctan2(cq3[:, 0], cq3[:, 2]); under_ = (np.arcsin(cq3[:, 1] / c_r) > 0.44 + 0.34 * np.abs(np.sin(c_a)) ** 3 + 0.07) & (c_r < 0.34); clT = clT[~under_]; print(who, 'under the yoke, gone:', int(under_.sum()))
    cut or O.soup(clT, cloth, near(([1, 0, 0], wr[0]), ([-1, 0, 0], wr[0]), ([0, -1, 0], -0.098), hp))
    LP_ = [[math.sin(i / nt_ * 2 * math.pi - math.pi) * q_[i % nt_] * f_ + 0, max(chin - 0.060, cr[i % nt_, 1] - 0.014 - (0.006 if f_ < 1 else 0)), az + math.cos(i / nt_ * 2 * math.pi - math.pi) * q_[i % nt_] * f_] for f_ in (0.99 if cut else 1.07, 0.66) for i in range(nt_ + 1)]; O.add(LP_, [[0, 0.35, 0.94]] * len(LP_), None, [t_ for i in range(nt_) for t_ in ((i, i + 1, i + nt_ + 2), (i, i + nt_ + 2, i + nt_ + 1))], CHE, 4, np.array((24, 24, 27)) * (WH * 0.62 if chef else 1), gloss=0.1)      # (and across, between that and the neck: nothing to see down there)
    fr_ = float(q_[nt_ // 2]); O.lathe([0.004, chin - 0.036, az + fr_ + 0.0098], [0.004, chin - 0.112, az + fr_ + 0.030], [(0, 0.0007), (1, 0.0007)], CHE, 4, (9, 9, 11) if not chef else (150, 147, 140), 6, 0.1)      # (the front of the shirt: where it does up, and its buttons)
    for y_ in (0.046, 0.074): u_ = (y_ - 0.036) / 0.076; O.ball([-0.004, chin - y_, az + fr_ + 0.0102 + 0.020 * u_ ** 1.3], 1, CHE, 4, (60, 60, 66) if not chef else (200, 197, 188), 12, 0.7, (0.0042, 0.0042, 0.0016))
    # ---- the face. the sockets first: cut out as a twelve-sided hole from the front, a rim set in each
    RNG = np.random.default_rng(len(who) * 7 + ord(who[0])); H = head; FC = FACE[who]; fx = at['head'][0]; LOOK = front(m, fx - 0.085, fx + 0.085, chin - 0.03, FC['e0'][1] + 0.02, 7000, hz); EP = []; look1 = lambda x, y: LOOK(np.array([x]), np.array([y]))[0]; hairc = np.array({'ben': (96, 66, 44)}.get(who, (26, 19, 16)), float)
    er = FC['ri'] / 8000 / 0.45; Rz = []; exy = lambda q: np.array([FC['e0'][0] + q[0] / 8000, FC['e0'][1] - q[1] / 8000])
    for k, side in enumerate('lr'):
        ic = exy(FC[side]['iris']); L = np.array([exy(q) for q in FC[side]['lids']]); cn_ = {int(np.argmin(L[:, 0])), int(np.argmax(L[:, 0]))}; L = [(q, i in cn_) for i, q in enumerate(L)]
        for _ in range(2):      # (round, as a lid is: every corner taken off but the two at the ends)
            o_ = []
            for i, (q, k2) in enumerate(L): pr_, nx_ = L[i - 1][0], L[(i + 1) % len(L)][0]; o_ += [(q, True)] if k2 else [(q * 0.75 + pr_ * 0.25, False), (q * 0.75 + nx_ * 0.25, False)]
            L = o_
        L = np.array([q for q, _ in L]); e = np.array([ic[0], ic[1], eyes[k][2]])
        # (the hole: round the edge of his own lids, its corners rounded off outwards so it's all planes)
        def cr_(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        def half(Q):
            h = []
            for q in Q:
                while len(h) > 1 and cr_(h[-2], h[-1], q) <= 0: h.pop()
                h.append(q)
            return h[:-1]
        Q = sorted(map(tuple, L)); hull = np.array(half(Q) + half(Q[::-1])); mid_ = hull.mean(0); pl = []; fr = (H.T[:, :, 2].mean(1) > e[2] - 0.045) & (np.abs(H.T[:, :, 0] - e[0]).min(1) < 0.05) & (np.abs(H.T[:, :, 1] - e[1]).min(1) < 0.05)
        for p_, q_ in zip(hull, np.roll(hull, -1, 0)): t_ = (q_ - p_) / np.linalg.norm(q_ - p_); nn = np.array([-t_[1], t_[0], 0]); nn = nn if nn[:2] @ (mid_ - p_) > 0 else -nn; pl.append((nn, float(nn[:2] @ p_)))
        inn, oth, ed = Soup(H.T[fr]).carve(pl); out = [H.T[~fr], oth.T]; edge = [q for k_ in ed for q in k_]
        VV = inn.T[:, :, :3].reshape(-1, 3); w_ = np.hypot(*(VV[:, :2] - ic).T); z = float(np.median(VV[w_ < max(0.005, np.sort(w_)[min(len(w_) - 1, 8)])][:, 2])); Rz.append(z); H = Soup(np.concatenate(out)); c = np.array([e[0], e[1], z - er - 0.0006])
        EV = np.array(edge); EV = np.r_[EV.reshape(-1, 3), EV.mean(1)]; near_s = np.r_[EV, oth.T.reshape(-1, 8)[:, :3]]; rr = np.hypot(*(near_s[:, :2] - c[:2]).T); kp = (rr < er * 0.97) & (near_s[:, 2] > z - 0.009); need = near_s[kp, 2] - 0.0005 - np.sqrt(np.maximum(0, er * er - rr[kp] ** 2)); push = float(np.clip(c[2] - need.min(), 0, 0.0032)) if len(need) else 0; c[2] -= push; eyes[k] = c; print(who, side, 'eye back', round(push * 1000, 2), 'mm')      # (never out through their own lids)
        # (the rim: from the edge of the lids back onto the eye; the upper one dark, with the lashes)
        PP, NN, II, CC = [], [], [], []
        def onto(q): d2 = er * er - (q[0] - c[0]) ** 2 - (q[1] - c[1]) ** 2; return np.array([q[0], q[1], min(q[2] - 0.0008, c[2] + math.sqrt(max(d2, (er * 0.25) ** 2)) - 0.0012)])
        pic_, pu_, wh_ = eyepic(LOOK, c, er, L, RNG, X['iris'] if who in ('aidan', 'dylan') else None); EP.append(pic_); nas = L[np.argmin(np.abs(L[:, 0] - fx))]
        # (the edge of each lid: their own skin to where it turns in, a wet pink edge with a thickness to it, and back onto the eye)
        for a, b in edge:
            f = len(PP); up_ = (a[1] + b[1]) / 2 > mid_[1] + 0.001; rows = []
            for q in (a, b):
                w = mid_ - q[:2]; w = w / (np.linalg.norm(w) + 1e-9); sk_ = look1(*(q[:2] - w * 0.0009)); n_ = np.array([w[0] * 0.55, w[1] * 0.55, 0.83]); q1 = np.array([q[0] + w[0] * 0.0006, q[1] + w[1] * 0.0006, q[2] - 0.0005]); q2 = onto(np.array([q1[0] + w[0] * 0.0007, q1[1] + w[1] * 0.0007, q1[2]])); wet = sk_ * 0.45 + np.array([196, 116, 104]) * 0.55
                rows.append([(q, n_, sk_ * (0.50 if up_ else 1.0)), (q1, n_ * [1, 1, 0.7], sk_ * 0.24 if up_ else wet), (q2, [w[0], w[1], 0.3], wet * 0.30 if up_ else wet * 0.86)])
            for g_ in range(3): PP += [rows[0][g_][0], rows[1][g_][0]]; NN += [rows[0][g_][1], rows[1][g_][1]]; CC += [rows[0][g_][2], rows[1][g_][2]]
            II += [(f, f + 1, f + 3), (f, f + 3, f + 2), (f + 2, f + 3, f + 5), (f + 2, f + 5, f + 4)]
        O.add(PP, NN, None, II, HEA, 12, CC, gloss=0.55); O.ball(c, er, EYL + k, 3, wh_, 36, 1.0); O.ball(c - [0, 0, 0.010], er * 1.10, HEA, 5, (16, 12, 11), 16)
        # (the pink in the corner by the nose)
        en = min((q for ab in edge for q in ab), key=lambda q: np.hypot(*(q[:2] - nas))); dn_ = (mid_ - nas) / np.linalg.norm(mid_ - nas); q = nas + dn_ * 0.0021; O.ball([q[0], q[1], en[2] - 0.0022], 1, HEA, 12, look1(*q) * 0.62 + np.array([170, 84, 78]) * 0.38, 14, 0.9, (0.0022, 0.0013, 0.0015))
        # (the lashes: out, and round upwards; short ones under)
        LP, LN_, LI_ = [], [], []
        for top in (1,):
            sg_ = [(a, b) for a, b in edge if ((a[1] + b[1]) / 2 > mid_[1] + 0.0008) == bool(top)]; wl = np.array([np.linalg.norm(b - a) for a, b in sg_]); cs = np.r_[0, np.cumsum(wl)]
            for t in np.sort(RNG.random(120)) * cs[-1]:
                i_ = min(len(wl) - 1, np.searchsorted(cs, t, 'right') - 1); a, b = sg_[i_]; q = a + (b - a) * ((t - cs[i_]) / max(wl[i_], 1e-9)); fan = (q[0] - mid_[0]) / 0.014 + RNG.normal(0, 0.16); ln = (0.0024 if top else 0.0013) * (0.7 + 0.5 * RNG.random()) * (0.75 + 0.35 * min(1, abs(fan))); up = 1 if top else -1; d = np.array([fan * 0.55, 0.05, 1.0]); d /= np.linalg.norm(d); side = np.array([1.0, 0, -fan * 0.3]); f = len(LP); wd = 0.00007; q = q + np.array([0, -0.0003, 0.0003])
                for h_ in range(4): u_ = h_ / 3; c_ = q + d * ln * u_ + np.array([fan * 0.15, up * 0.75, -0.25]) * ln * u_ * u_; LP += [c_ - side * wd * (1 - u_ * 0.9), c_ + side * wd * (1 - u_ * 0.9)]; LN_ += [[0, 0.4, 0.9]] * 2
                for h_ in range(3): g_ = f + h_ * 2; LI_ += [(g_, g_ + 1, g_ + 3), (g_, g_ + 3, g_ + 2)]
        O.add(LP, LN_, None, LI_, HEA, 4, hairc, gloss=0.12)
        # a lid: half a shell, just outside the eye, turned down to shut
        L, LN, LI = [], [], []; nu, nv = 18, 7
        for i in range(nv + 1):
            for j in range(nu + 1): a, b = i / nv * math.pi * 0.5, j / nu * math.pi; d = np.array([-math.cos(b), math.sin(b) * math.cos(a), math.sin(b) * math.sin(a)]); L.append(c + d * er * 1.06); LN.append(d)
        for i in range(nv):
            for j in range(nu): f = i * (nu + 1) + j; LI += [(f, f + 1, f + nu + 1), (f + 1, f + nu + 2, f + nu + 1)]
        O.add(L, LN, None, LI, LIL + k, 4, None or (150, 112, 92), gloss=0.35); O.lidcol = len(O.C) - 1; O.lids = getattr(O, 'lids', []) + [O.lidcol]
    # the mouth: cut along where his own lips meet and nowhere else. Under it the skin goes down with the jaw, all of it at the chin, less and less out to the cheeks, half at the corners: it opens like a mouth
    sm_ = np.array([(FC['m0'][0] + a / 6000, FC['m0'][1] - b / 6000) for a, b in FC['seam']]); xg_ = np.linspace(sm_[0, 0], sm_[-1, 0], 60); dy_ = np.linspace(-0.0032, 0.0032, 65); y0_ = np.interp(xg_, sm_[:, 0], sm_[:, 1]); lm_ = LOOK(xg_[:, None] * np.ones(65), y0_[:, None] + dy_) @ [0.3, 0.59, 0.11]; sh_y = dy_[np.argmin(lm_ + (dy_ / 0.0032) ** 2 * 22, 1)]; sh_y = np.array([np.median(np.pad(sh_y, 4, 'edge')[i:i + 9]) for i in range(60)]); sh_y = np.convolve(np.pad(sh_y, 3, 'edge'), np.ones(7) / 7, 'valid') * np.minimum(1, np.minimum(np.arange(60), 59 - np.arange(60)) / 4); print(who, 'lips meet, off by', (sh_y[::8] * 1000).round(1))      # (then the darkest line near that: where they really meet)
    sm_ = np.stack([xg_, y0_ + sh_y], 1); seam = lambda x: np.interp(x, sm_[:, 0], sm_[:, 1]); xa, xb = sm_[0, 0], sm_[-1, 0]; cx, mw = (xa + xb) / 2, (xb - xa) / 2; my = float(seam(cx)); hinge = np.array([cx, my + 0.036, hz + 0.012]); zb = hz + 0.035; T_ = H.T
    def jawed(Q, side=0):      # how much goes with the jaw. side: which lip, for the two edges of the cut
        u = np.abs(Q[:, 0] - cx) - mw; y = Q[:, 1] - seam(Q[:, 0]); sg = np.where(y < 0, 1.0, -1.0) if not side else np.full(len(Q), float(side)); s_ = 0.020 + 0.55 * np.maximum(u, 0); v = smooth(0, 1, np.abs(y) / s_); v = np.where(u < 0, np.maximum(v, np.sqrt(1 - (1 - np.clip(-u / mw, 0, 1)) ** 2)), v); w = 0.5 + 0.5 * sg * v; return w * smooth(hz - 0.005, hz + 0.045, Q[:, 2]) * (1 - smooth(0.052, 0.078, np.abs(Q[:, 0])) * 0.8)
    for k in capH: O.W[k] = jawed(O.P[k])      # (what closes the neck goes down with the chin, or it comes out through it)
    W_ = T_.copy(); W_[:, :, 1] -= seam(W_[:, :, 0]); fr = (W_[:, :, 2].min(1) > zb) & (np.abs(W_[:, :, 0] - cx).max(1) < mw + 0.004) & (np.abs(W_[:, :, 1]).min(1) < 0.012); U_, L_, ed = Soup(W_[fr]).cut([0, 1, 0], 0.0); back_ = lambda T: np.concatenate([T[:, :, :1], T[:, :, 1:2] + seam(T[:, :, 0])[..., None], T[:, :, 2:]], 2)
    eh_ = near(hp); rest_ = T_[~fr]; yr = rest_[:, :, 1].mean(1) - seam(rest_[:, :, 0].mean(1)); in_ = np.abs(rest_[:, :, 0].mean(1) - cx) < mw; fz_ = rest_[:, :, 2].min(1) > zb; hi_ = rest_[in_ & fz_ & (yr > 0)]; lo_ = rest_[in_ & fz_ & (yr <= 0)]; ot_ = rest_[~(in_ & fz_)]
    ed = [(a + [0, seam(a[0]), 0], b + [0, seam(b[0]), 0]) for a, b in ed]; ed = [(a, b) for a, b in ed if abs((a[0] + b[0]) / 2 - cx) < mw]; ed = [(a, b) for a, b in ed if (a[2] + b[2]) / 2 > max(LOOK.z((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + t_) for t_ in (-0.0002, 0, 0.0002)) - 0.0012]; E_ = np.array([q for e in ed for q in e]); near_ = E_[np.abs(E_[:, 0] - cx) < 0.012]; zf = float(np.percentile(near_[:, 2], 70)); lipz = max(lu[2], ll[2])
    ft_ = lambda x: np.array([np.max([a[2] for e in ed for a in e if abs(a[0] - q) < 0.003] or [9]) for q in x]); fg_ = np.linspace(cx - mw, cx + mw, 60); fv_ = ft_(fg_)
    def tuck(T):      # (and what runs back from the edge of a lip is laid flat against the back of it, or it'd come through the teeth)
        T = T.copy(); x, y, z = T[:, :, 0], T[:, :, 1], T[:, :, 2]; d = np.abs(y - seam(x)); k_ = (np.abs(x - cx) < mw - 0.001) & (d < 0.012) & (z > zb); lim_ = LOOK.z(x, y, True) - 0.0024 - 0.25 * d; T[:, :, 2] = np.where(k_ & (z < lim_), lim_, z); return T
    def inside(T):      # (folded in behind their own lips, where you can't see it from the front)
        c_ = T[:, :, :3].mean(1); k_ = (np.abs(c_[:, 0] - cx) < mw + 0.002) & (np.abs(c_[:, 1] - seam(c_[:, 0])) < 0.014) & (T[:, :, 2].min(1) > zb); Q_ = np.concatenate([T[:, :, :3] * 0.8 + c_[:, None] * 0.2, c_[:, None]], 1); return k_ & (Q_[:, :, 2] < LOOK.z(Q_[:, :, 0], Q_[:, :, 1], True) - 0.0015).all(1)
    for T, sd in ((back_(U_.T), -1), (back_(L_.T), 1), (hi_, 0), (lo_, 0), (ot_, 0)): T = tuck(T[~inside(T)]); O.soup(T, HEA, eh_, lambda Q, sd=sd: jawed(Q, sd))
    # (the inside of each lip: their own lip's colour, rolled in over the edge, wetter and darker as it goes. Smoothed along, or every dot of the picture would be a stripe)
    gx = np.linspace(cx - mw, cx + mw, 90); lipc = {}
    for sd in (-1, 1): q = np.mean([LOOK(gx, np.array([seam(x) for x in gx]) - sd * d_) for d_ in (0.0022, 0.0028, 0.0034)], 0); q = np.stack([np.convolve(np.pad(q[:, k_], 4, 'edge'), np.ones(9) / 9, 'valid') for k_ in range(3)], 1); lipc[sd] = q
    lipat = lambda x, sd: np.array([np.interp(x, gx, lipc[sd][:, k_]) for k_ in range(3)])
    rx_ = np.linspace(cx - mw + 0.0002, cx + mw - 0.0002, 84); rz_ = np.array([max([a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]) for a, b in ed if min(a[0], b[0]) <= x <= max(a[0], b[0]) and abs(a[0] - b[0]) > 1e-7] or [np.nan]) for x in rx_]); ok_ = ~np.isnan(rz_); rz_ = np.interp(rx_, rx_[ok_], rz_[ok_]); pad = np.pad(rz_, 3, 'edge'); rz_ = np.array([np.median(pad[i:i + 7]) for i in range(84)]); rz_ = np.convolve(np.pad(rz_, 1, 'edge'), [0.25, 0.5, 0.25], 'valid'); ring_ = np.stack([rx_, seam(rx_), rz_], 1)
    for sd in (-1, 1):
        PP, NN, CC, WW, II = [], [], [], [], []
        for a, b in zip(ring_, ring_[1:]):
            f = len(PP); wa, wb = jawed(np.array([a, b]), sd)
            for g_, (dy, dz, ny, nz, dk) in enumerate(((-0.0013, -0.0004, 0.02, 1.0, 1.0), (-0.0006, 0.00012, 0.16, 0.98, 1.0), (0.0001, 0.00012, 0.45, 0.9, 1.0), (0.0006, -0.0005, 0.62, 0.78, 0.97), (0.0015, -0.0011, 0.90, 0.40, 0.88), (0.0028, -0.0019, 0.8, -0.3, 0.70), (0.0060, -0.0032, 0.3, -0.95, 0.42), (0.0110, -0.0040, 0.1, -1.0, 0.26))):
                for q in (a, b): k_ = 0.12 + 0.88 * min(1, max(0, (mw - abs(q[0] - cx)) / 0.009)); PP.append(q + [0, -sd * dy * k_, dz * k_]); NN.append([0, sd * ny, nz]); CC.append((np.asarray(LOOK(np.array([q[0]]), np.array([seam(q[0]) - sd * (0.0021 if g_ == 0 else 0.0017)])))[0] * (1 - 0.35 * g_) + lipat(q[0], sd) * 0.35 * g_ if g_ < 3 else lipat(q[0], sd)) * dk * np.array([1, 1 - 0.05 * max(0, g_ - 1), 1 - 0.05 * max(0, g_ - 1)]))
                WW += [wa, wb]
            for g_ in range(7): h_ = f + g_ * 2; II += [(h_, h_ + 1, h_ + 3), (h_, h_ + 3, h_ + 2)]
        O.add(PP, NN, None, II, HEA, 12, CC, gloss=0.62, W=WW)
    for s_ in (-1, 1):      # (the two corners: a bit of lip behind where the skin parts, or there's a slit there when it's wide open)
        q = ring_[0 if s_ < 0 else -1]; n0_ = len(O.W); O.ball([q[0] - s_ * 0.0016, q[1], q[2] - 0.0062], 1, HEA, 12, (lipat(q[0], -1) + lipat(q[0], 1)) / 2 * 0.72, 14, 0.35, (0.0034, 0.0064, 0.0022))
        for k in range(n0_, len(O.W)): O.W[k] = np.clip(0.5 - (O.P[k][:, 1] - q[1]) / 0.0128, 0, 1)
    fl_ = (lipat(cx, -1) + lipat(cx, 1)) / 2; fl_ = fl_ * 0.55 + np.array([176, 84, 82]) * 0.45      # (the wet parts further in: theirs, and redder)
    # (behind them: cheeks, roof, floor and throat, in one sleeve from the back of the lips, its floor on the jaw, darker all the way down)
    PP, NN, CC, WW, II = [], [], [], [], []; nu, nv = 30, 16
    for i in range(nv + 1):
        v = i / nv; z_ = zf - 0.0040 - 0.072 * v; sh_ = math.sqrt(max(0, 1 - (max(0, v - 0.45) / 0.55) ** 2)); rx, ry = mw * (1.02 + 0.03 * math.sin(min(1, v * 2) * math.pi)) * sh_, (0.0110 + 0.0110 * smooth(0, 0.35, v)) * sh_
        for j in range(nu + 1): b = j / nu * 2 * math.pi; cb, sb = math.cos(b), math.sin(b); x_ = cx + rx * cb; PP.append([x_, seam(x_) * (1 - v) + my * v + ry * sb, min(z_, float(np.interp(x_, fg_, fv_)) - 0.0042 - 0.002 * abs(cb) ** 3)]); NN.append([-cb, -sb, 0.25 + 0.6 * v]); CC.append(fl_ * (0.34 + 0.40 * (1 - v) ** 1.6) * (1 + 0.10 * math.cos(v * 46) * (sb > 0.3))); WW.append(float(smooth(0.45, -0.45, sb)))
    II = [q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j))]; O.add(PP, NN, None, II, HEA, 12, CC, gloss=0.2, W=WW)
    O.ball([cx, my + 0.0085, zf - 0.060], 1, HEA, 12, fl_ * 0.95, 12, 0.5, (0.0034, 0.0075, 0.0034))      # (the bit that hangs down at the back)
    # TEETH: a whole set, fourteen up and fourteen down, touching, round an arch; each its own shape and lean, in gums that come up between them
    wU, hU = [0.00860, 0.00665, 0.00770, 0.00700, 0.00680, 0.0100, 0.0095], [0.0106, 0.0092, 0.0104, 0.0086, 0.0078, 0.0074, 0.0070]; wL, hL = [0.00530, 0.00590, 0.00680, 0.00700, 0.00710, 0.0108, 0.0102], [0.0088, 0.0092, 0.0104, 0.0086, 0.0080, 0.0074, 0.0070]; axx, azz = 0.0270, 0.0400; tc = np.array(TEETH[who], float)
    sm2 = np.linspace(0, 1.45, 400); al = np.r_[0, np.cumsum(np.hypot(np.diff(axx * np.sin(sm2)), np.diff(azz * (1 - np.cos(sm2)))))]
    for row in (0, 1):
        W_w, Hh, bone, up = (wU, hU, HEA, 1) if row == 0 else (wL, hL, JAW, -1); z0 = zf - (0.0066 if row == 0 else 0.0106); ks = 1.0 if row == 0 else 0.965
        def arch(t): p_ = np.interp(abs(t), al, sm2); sg = 1 if t >= 0 else -1; q = np.array([cx + sg * axx * ks * math.sin(p_), 0, z0 - azz * ks * (1 - math.cos(p_))]); n_ = np.array([sg * math.sin(p_) / axx, 0, math.cos(p_) / azz]); return q, n_ / np.linalg.norm(n_)
        bite = my + (-0.0026 if row == 0 else -0.0022); edgeY = lambda t: bite + up * 0.0 + (abs(t) / 0.03) ** 2 * 0.0008 + (seam(cx + np.clip(t, -mw, mw)) - my) * 0.35; TT = []
        for sg in (1, -1):
            t = 0.0
            for i in range(7): w_ = W_w[i]; TT.append((t + w_ / 2, w_, Hh[i] * (0.96 + 0.08 * RNG.random()), i, sg)); t += w_ * 0.978
        mg = []
        for t, w_, h_, i, sg in TT:
            gold = row == 0 and (sg, i) == GOLD_.get(who, (0, 0)); nu, nv = 14, 11; VS = [0, 0.12, 0.24, 0.38, 0.52, 0.66, 0.78, 0.87, 0.93, 0.965, 0.988, 1.0]; PP, NN, UU, CC = [], [], [], []; lean, turn = RNG.normal(0, 0.022), RNG.normal(0, 0.045); off = RNG.normal(0, 0.00022); ht = h_ + RNG.normal(0, 0.00018); cen, nn = arch(sg * t); tx = np.array([nn[2], 0, -nn[0]]); th = [0.0021, 0.0020, 0.0027, 0.0034, 0.0036, 0.0045, 0.0045][i]; cusp = [0, 0.0002, 0.0011, 0.0007, 0.0005, 0.0004, 0.0004][i]; lft = [0, 0.0005, -0.0001, 0.0002, 0.0005, 0.0008, 0.0010][i]; shade = 1 - 0.026 * i - 0.10 * RNG.random() - (0.05 if i == 2 else 0); ty = np.array([1, 0.985 - 0.012 * i, 0.965 - 0.026 * i - 0.10 * RNG.random()])
            for a in range(nv + 1):
                v = VS[a]      # (0 where it goes into the gum, 1 the edge it bites with)
                wv = w_ / 2 * (0.76 + 0.245 * math.sin(min(1, v / 0.72) * math.pi / 2)) * (1 - 0.10 * max(0, (v - 0.86) / 0.14) ** 2); tv = th * (1.15 - 0.72 * v if i < 3 else 1.1 - 0.25 * v)
                for b in range(nu + 1):
                    ph = b / nu * 2 * math.pi; cu, su = math.cos(ph), math.sin(ph); ex = math.copysign(abs(cu) ** 0.62, cu); ez = math.copysign(abs(su) ** 0.80, su); rd = 1 if v < 0.9 else math.sqrt(max(0.02, 1 - ((v - 0.9) / 0.1) ** 2 * 0.93)); x_ = ex * wv * (1 - 0.07 * max(0, (v - 0.9) / 0.1) ** 3); y_ = (1 - v) * ht - (cusp * (1 - abs(ex)) * 1.0 if v > 0.8 else 0) * (v - 0.8) / 0.2 + 0.0004 * abs(ex) ** 3 * (v > 0.95); z_ = ez * tv * rd + (0.0006 * math.sin(v * math.pi) if su > 0 else 0)
                    p_ = cen + off * nn + tx * (x_ * math.cos(turn) - 0) + nn * (z_ + x_ * math.sin(turn)) ; p_ = p_ + tx * (y_ * lean) - nn * (1 - v) * 0.0009 * (1 if row == 0 else -0.2); p_[1] = edgeY(sg * t) + up * (y_ + lft); PP.append(p_); n_ = tx * (math.copysign(abs(cu) ** 1.4, cu)) + nn * (math.copysign(abs(su) ** 0.9, su)) * 1.25; n_[1] -= up * (1.3 * max(0, (v - 0.9) / 0.1) - 0.12); NN.append(n_ / np.linalg.norm(n_)); UU.append(((ex + 1) / 2 * 0.98 + 0.01, v)); CC.append((198, 148, 58) if gold else tc * shade * ty)
            PP.append(cen + [0, 0, 0]); PP[-1][1] = edgeY(sg * t) + up * (lft - 0.0001 - cusp * 0.8); NN.append([0, -up, 0.3]); UU.append((0.5, 1)); CC.append(CC[-1]); II = [q for a in range(nv) for b in range(nu) for q in ((a * (nu + 1) + b, a * (nu + 1) + b + 1, (a + 1) * (nu + 1) + b), (a * (nu + 1) + b + 1, (a + 1) * (nu + 1) + b + 1, (a + 1) * (nu + 1) + b))] + [(nv * (nu + 1) + b, nv * (nu + 1) + b + 1, len(PP) - 1) for b in range(nu)]
            O.add(PP, NN, UU, II, bone, 14 if gold else 6, CC, gloss=0.85); mg.append((sg * t, w_, edgeY(sg * t) + up * (lft + ht * (0.80 if i < 3 else 0.74))))
        # (gums: over the root of each, down between them)
        mg.sort(); PP, NN, CC, II = [], [], [], []; ts = np.linspace(mg[0][0] - mg[0][1] / 2, mg[-1][0] + mg[-1][1] / 2, 170); nr = 8; mt = np.array([q[0] for q in mg]); mh = np.array([q[2] for q in mg])
        for t in ts:
            i_ = int(np.argmin(np.abs(mt - t) / np.array([q[1] for q in mg]))); u_ = min(1, abs(t - mt[i_]) / (mg[i_][1] / 2)); y0 = np.interp(t, mt, mh) * 0.5 + mh[i_] * 0.5 - up * (0.0036 * u_ ** 2.4) + RNG.normal(0, 0.00003); q, n_ = arch(t); rt = 0.0011 * (0.5 + 0.5 * math.cos(u_ * math.pi))
            for g_ in range(nr): h_ = g_ / (nr - 1); o_ = [0.0012, 0.0029, 0.0034, 0.0036, 0.0036, 0.0034, 0.0030, 0.0020][g_] + rt * math.sin(min(1, h_ * 1.6) * math.pi) - 0.0009 * u_ * (g_ < 4); y_ = y0 + up * [-0.0001, 0.0001, 0.0008, 0.0022, 0.0045, 0.0075, 0.0120, 0.0190][g_]; p_ = q + n_ * o_; p_[1] = y_; PP.append(p_); nn = n_ * 1.0 + np.array([0, -up * [1.2, 0.7, 0.3, 0.05, -0.1, -0.2, -0.3, -0.3][g_], 0]); NN.append(nn / np.linalg.norm(nn)); k_ = [0.80, 1.0, 1.05, 1.0, 0.94, 0.84, 0.70, 0.5][g_] * (1 - 0.10 * u_); CC.append(fl_ * k_ * np.array([1.02, 1.0, 1.0]))
        for i in range(len(ts) - 1):
            for g_ in range(nr - 1): a = i * nr + g_; II += [(a, a + nr, a + nr + 1), (a, a + nr + 1, a + 1)]
        O.add(PP, NN, None, II, bone, 13, CC, gloss=0.75)
    # (a tongue: flat on top, a line down it, rough)
    PP, NN, CC, II = [], [], [], []; nu, nv = 20, 20; tz0, tz1 = zf - 0.0125, zf - 0.060
    for i in range(nv + 1):
        v = i / nv; z_ = tz0 + (tz1 - tz0) * v; W2 = 0.0165 * min(1, math.sqrt(1 - (1 - min(1, v / 0.34)) ** 2) + 0.02); top = my - 0.0092 + 0.0052 * math.sin(min(1, v * 1.25) * math.pi * 0.62) - 0.0035 * (1 - min(1, v / 0.16)) ** 2
        for j in range(nu + 1): u_ = j / nu * 2 - 1; gr = 0.0011 * math.exp(-(u_ / 0.13) ** 2) * smooth(0.06, 0.3, v); y_ = top - 0.0032 * abs(u_) ** 2.6 - gr; PP.append([cx + u_ * W2, y_ - (0.004 if abs(u_) > 0.999 else 0), z_]); nx = u_ * 1.0 * abs(u_) ** 1.2 - (u_ / 0.13) * math.exp(-(u_ / 0.13) ** 2) * -0.55 * -1; NN.append(np.array([nx, 1.0, 0.45 * max(0, 1 - v / 0.25)])); k_ = (1 - 0.55 * v) * (0.94 + 0.06 * abs(u_)); CC.append((fl_ * 0.8 + np.array([168, 104, 98]) * 0.28) * k_)
    for i in range(nv):
        for j in range(nu): a = i * (nu + 1) + j; II += [(a, a + 1, a + nu + 2), (a, a + nu + 2, a + nu + 1)]
    NN = np.array(NN); NN /= np.linalg.norm(NN, axis=1, keepdims=True); O.add(PP, NN, None, II, JAW, 12, CC, edge=np.zeros(len(PP)), gloss=0.35)
    cook.neck(O, who, oldneck, chin, naz, an_, nr0, nc0, A0 / 255 if A0.max() > 2 else A0, my)
    if cut: ga_ = np.arange(41) / 40 * 2 * math.pi - math.pi; cook.tuck(O, chin, caz, ga_, np.r_[cr_t[:, 1], cr_t[0, 1]], np.interp(ga_, np.r_[an_, math.pi], np.r_[nr0, nr0[0]]) - 0.003)
    if cut: cook.pokes(O, sh)
    rip = cook.skull(O, who, eyes, er, cx, my, hz) if cut else []
    # ---- what they wear over it: an apron off the shape of their own front, a badge, a bow tie, something to carry
    fz = np.full((120, 60), -9.0); V = P[(np.abs(P[:, 0]) < 0.30) & (P[:, 1] > 0.3) & (P[:, 1] < 1.5)]
    V = np.concatenate([V[:0] if cut else V, yokeP[(np.abs(yokeP[:, 0]) < 0.29) & (yokeP[:, 1] < 1.49) & (yokeP[:, 1] > 0.3)]])
    for p in V: i, j = int((p[1] - 0.3) / 0.01), int((p[0] + 0.3) / 0.01); i < 120 and j < 60 and fz.__setitem__((i, j), max(fz[i, j], p[2]))
    for _ in range(40):      # (holes filled from round about)
        b_ = fz < -5
        if not b_.any(): break
        q = np.stack([np.roll(fz, s, a_) for a_ in (0, 1) for s in (1, -1)]); fz = np.where(b_, q.max(0), fz)
    low = int((hipY - 0.02 - 0.3) / 0.01)
    for i in range(low): fz[i] = fz[low] * 0.6 + np.maximum(fz[low], fz[i]) * 0.4
    K3 = np.array([1, 4, 6, 4, 1]) / 16
    raw = np.where(fz < -5, fz.max(), fz); g3 = fz
    for _ in range(3): g3 = np.maximum.reduce([np.roll(np.roll(raw if _ == 0 else g3, a_, 0), b_, 1) for a_ in (-1, 0, 1) for b_ in (-1, 0, 1)])
    for _ in range(4): g3 = sum(k * np.roll(g3, s - 2, 0) for s, k in enumerate(K3)); g3 = sum(k * np.roll(g3, s - 2, 1) for s, k in enumerate(K3))
    fz = g3; yt, yw, yh = sh[1] - 0.14, hipY + 0.085, kneeY + 0.09; yt = yw - 0.002 if chef else yt; PP, UU, BB = [], [], []; nu, nv = 24, 40
    for i in range(nv + 1):
        v = i / nv; y = yt + (yh - yt) * v; W = 0.105 + (0.205 - 0.105) * min(1, max(0, (yt - y) / (yt - yw))) ** 1.5 if y > yw else 0.205 + 0.02 * (yw - y) / (yw - yh)
        for j in range(nu + 1): u = j / nu * 2 - 1; x = u * W; gi, gj = min(118, max(0, (y - 0.3) / 0.01)), min(58, max(0, (x + 0.3) / 0.01)); a0, b0 = int(gi), int(gj); fa_, fb = gi - a0, gj - b0; z = (fz[a0, b0] * (1 - fa_) + fz[a0 + 1, b0] * fa_) * (1 - fb) + (fz[a0, b0 + 1] * (1 - fa_) + fz[a0 + 1, b0 + 1] * fa_) * fb; z += 0.014 + (0.012 * math.sin(u * 7 + v * 2) * max(0, (yw - y) / (yw - yh)) if y < yw else 0); PP.append([x, y, z]); UU.append([0.02 + (u * W / 0.23 * 0.5 + 0.5) * 0.60, 0.02 + v * 0.96]); BB.append(0)
    PP = np.array(PP); I = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, (i + 1) * (nu + 1) + j, i * (nu + 1) + j + 1), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j, (i + 1) * (nu + 1) + j + 1))]); NN = np.zeros_like(PP); fn = np.cross(PP[I[:, 1]] - PP[I[:, 0]], PP[I[:, 2]] - PP[I[:, 0]])
    for k in range(3): np.add.at(NN, I[:, k], fn)
    NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; BB, BW = cloth(PP * [0.5, 1, 1]); tr = X['trim']
    if chef: cook.apron(O, cloth, girth, yw + 0.01, yh, X['apron'])
    else: O.add(PP, NN, UU, I, BB, 1, gloss=0.12, W=BW)
    zc = lambda x, y: float(fz[min(119, max(0, int((y - 0.3) / 0.01))), min(59, max(0, int((x + 0.3) / 0.01)))])
    if cut: zc = lambda x, y: max(front_(x + a, y + b) for a in (-0.006, 0, 0.006) for b in (-0.006, 0, 0.006))
    for s_ in (-1, 1):
        L = [np.array([s_ * (0.1 - 0.0 * t), yt + t * ((chin - 0.055 if cut else headY - 0.07) - yt), 0]) for t in np.linspace(0, 1, 15 if cut else 7)]
        for i, q in enumerate(L): q[0] = s_ * (0.1 - (0.034 if cut else 0.02) * (i / (len(L) - 1)) ** 2); q[2] = (zc(q[0], min(q[1], chin - 0.072)) + 0.0065 - max(0, q[1] - chin + 0.072) * 1.2) if cut else zc(q[0], min(q[1], sh[1] + 0.02)) + 0.011 - max(0, q[1] - sh[1]) * 0.9
        for p, q in zip(L, L[1:] if not chef else []): O.lathe(p, q, [(0, 0.0075), (1, 0.0075)], CHE, 4, X['apron'], 8, 0.1)
        y = hipY + 0.09; L = [np.array([s_ * (0.2 + 0.03 * math.sin(t * 1.5)), y, zc(0.19 * s_, y) + 0.008 - t * 0.2]) for t in np.linspace(0, 1, 5)]
        for p, q in zip(L, L[1:] if not cut else []): O.lathe(p, q, [(0, 0.008), (1, 0.008)], CHE, 4, X['apron'], 8, 0.1)
    if cut and not chef: cook.ties(O, cloth, girth, hipY + 0.085, 0.196, [v * 0.9 for v in X['apron']])
    by = sh[1] - 0.085; bx = 0.172 if who == 'aidan' else 0.140; bz = zc(bx, by) + (0.012 if not cut else 0.005); nb = np.array([-(zc(bx + .02, by) - zc(bx - .02, by)) / .04, -(zc(bx, by + .02) - zc(bx, by - .02)) / .04, 1]); nb /= np.linalg.norm(nb); rx = np.cross([0, 1, 0], nb); rx /= np.linalg.norm(rx); O.box(np.array([bx, by, bz]), [0.034, 0.0140, 0.0022], CHE, 1, (255, 255, 255), np.stack([rx, np.cross(nb, rx), nb], 1), 0.7, uv=(0.645, 0.02, 0.335, 0.135))
    ty = sh[1] + 0.022; tz = zc(0, min(1.49, ty)) + 0.014
    if who == 'ronnie':
        for s_ in (-1, 1): O.ball([s_ * 0.034, ty, tz], 0.03, CHE, 4, tr if who == 'ronnie' else (150, 30, 40), 12, 0.3, (1, 0.62, 0.36))
        O.ball([0, ty, tz + 0.005], 0.0125, CHE, 4, [c * 0.8 for c in (tr if who == 'ronnie' else (150, 30, 40))], 10)
    w = np.array([wr[0], wr[1], wr[2]])
    if who == 'ronnie': c = w * [-1, 1, 1] + [-0.078, 0.004, 0.030]; O.lathe(c + [0, -0.10, 0.006], c + [0, 0.085, -0.005], [(0, 0.0), (0, 0.012), (1, 0.017)], HAR, 4, (30, 30, 32), 14, 0.6); O.ball(c + [0, 0.11, -0.0066], 0.031, HAR, 2, (120, 122, 128), 16)
    if who == 'aidan':      # (what he carries is drawn by stout.js. Here: the bib, tied round his neck over the lot: what 9, so the spare can go without)
        nu, nv = 30, 22; PP, UU, II = [], [], []; bt, bh = sh[1] + 0.045, 0.225; q_, cr, az, nt_ = cq_, cr_t, caz, 40; cf = float(q_[nt_ // 2]); zs = lambda x, y: zc(x, min(y, 1.48))
        for i in range(nv + 1):
            v = i / nv; wb = (0.068 + 0.060 * math.sin(min(1, v / 0.42) * math.pi / 2)) * (1 - max(0, (v - 0.42) / 0.58) ** 2.7 * 0.985) ** 0.5
            for j in range(nu + 1):
                u = j / nu * 2 - 1; x = u * wb; y = bt - bh * v + 0.036 * u * u * (1 - v) ** 2; r_ = math.sqrt(max(0, (cf + 0.017 + 0.05 * v) ** 2 - x * x)); z = max(zs(x, y) + 0.0265, az + r_ * (1 - smooth(0.10, 0.42, v)) - 9 * smooth(0.10, 0.42, v)); z += 0.0035 * math.sin(u * 5.2 + 0.6) * v + 0.0025 * math.sin(u * 11 + v * 3) * v; PP.append([x, y, z]); UU.append([0.648 + (x / 0.262 + 0.5) * 0.334, 0.492 + (bt + 0.036 - y) / (bh + 0.036) * 0.49])
        PP = np.array(PP); II = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, (i + 1) * (nu + 1) + j, i * (nu + 1) + j + 1), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j, (i + 1) * (nu + 1) + j + 1))]); g_ = PP.reshape(nv + 1, nu + 1, 3)
        for _ in range(26): g_[1:-1, 1:-1, 2] = (g_[1:-1, 1:-1, 2] * 2 + g_[2:, 1:-1, 2] + g_[:-2, 1:-1, 2] + g_[1:-1, 2:, 2] + g_[1:-1, :-2, 2]) / 6
        PP = g_.reshape(-1, 3); NN = np.zeros_like(PP); fn = np.cross(PP[II[:, 1]] - PP[II[:, 0]], PP[II[:, 2]] - PP[II[:, 0]]); [np.add.at(NN, II[:, k], fn) for k in range(3)]; NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; bv = lambda Q: np.clip((bt + 0.02 - Q[:, 1]) / bh, 0.001, 1); bibz = float(g_[2, nu // 2][2]); O.add(PP, NN, UU, II, CHE, 9, gloss=0.10, W=bv(PP))
        rim = [g_[i, 0] for i in range(nv + 1)] + [g_[nv, j] for j in range(1, nu)] + [g_[i, nu] for i in range(nv, -1, -1)] + [g_[0, j] for j in range(nu - 1, -1, -1)]      # (its hem, piped in purple)
        for p_, q2 in zip(rim, rim[1:]): pass
        O.tape([r_ for i, r_ in enumerate(rim) if i == 0 or np.linalg.norm(r_ - rim[i - 1]) > 1e-4], 0.0021, CHE, 9, (122, 62, 168), W=bv)
        for s_ in (-1, 1):      # (the ties: from its two corners, round over the collar to the back)
            a0 = math.atan2(g_[0, nu if s_ > 0 else 0][0], g_[0, nu if s_ > 0 else 0][2] - az); Ls = [g_[0, nu if s_ > 0 else 0]]
            for t in np.linspace(0.08, 1, 14): a = a0 + (s_ * math.pi - a0) * t; rr2 = float(np.interp((a + math.pi) / (2 * math.pi) * nt_, np.arange(nt_ + 1), np.r_[q_, q_[0]])) + 0.0125; y0 = float(np.interp((a + math.pi) / (2 * math.pi) * nt_, np.arange(nt_ + 1), np.r_[cr[:, 1], cr[0, 1]])) - 0.024; Ls.append(np.array([math.sin(a) * rr2, Ls[0][1] * (1 - t) ** 3 + y0 * (1 - (1 - t) ** 3), az + math.cos(a) * rr2]))
            O.tape(Ls, 0.0042, CHE, 9, (214, 209, 198))
    if who == 'lewis':      # (a bar towel over his shoulder)
        pth = [(-0.150, sh[1] - 0.26), (-0.145, sh[1] - 0.12), (-0.136, sh[1] + 0.0)]; PP, NN, II, CC = [], [], [], []
        L = [np.array([x, y, zc(x, y) + 0.016]) for x, y in pth]; L += [np.array([-0.132, sh[1] + 0.068, sh[2] + 0.03]), np.array([-0.134, sh[1] + 0.055, sh[2] - 0.05]), np.array([-0.14, sh[1] - 0.06, sh[2] - 0.135])]; L = [L[0]] + [L[i] * (1 - t) + L[i + 1] * t for i in range(len(L) - 1) for t in (0.25, 0.5, 0.75, 1)]
        L0 = list(L)
        for i, q in enumerate(L0):
            d = L0[min(len(L) - 1, i + 1)] - L0[max(0, i - 1)]; nn = np.cross(d, [1, 0, 0]); nn /= np.linalg.norm(nn) + 1e-9; nn = nn if nn[2] + nn[1] * 1.5 > 0 or i > len(L) * 0.7 else -nn
            L[i] = (q, nn, i)
        ac = (-1, -0.86, -0.62, 0, 0.62, 0.86, 1); at_ = lambda e, s_: e[0] + [s_ * 0.047, 0, 0.0] + e[1] * 0.004 * math.sin(s_ * 4 + e[2])
        for i in range(len(L) - 1):      # (each stripe its own, so its edge is sharp)
            for j in range(6): f = len(PP); PP += [at_(L[i], ac[j]), at_(L[i], ac[j + 1]), at_(L[i + 1], ac[j]), at_(L[i + 1], ac[j + 1])]; NN += [L[i][1]] * 2 + [L[i + 1][1]] * 2; CC += [(176, 48, 42) if j in (1, 4) or i in (1, 3) else (206, 198, 180)] * 4; II += [(f, f + 1, f + 2), (f + 1, f + 3, f + 2)]
        O.add(PP, NN, None, II, CHE, 4, CC, gloss=0.05); cook.over(O, len(O.P) - 1, 0.009)
    if chef:      # (THE COOK: the flap of his jacket with two rows of buttons, a red scarf knotted at the neck, and the hat)
        y0_, y1_ = yw + 0.012, chin - 0.118; nu, nv = 20, 26; PP, UU = [], []; fl = lambda v: (-0.118 + 0.022 * v, 0.085 - 0.020 * v)
        for i in range(nv + 1):
            v = i / nv; y = y0_ + (y1_ - y0_) * v; a, b = fl(v)
            for j in range(nu + 1): x = a + (b - a) * j / nu; PP.append([x, y, zc(x, y) + 0.0075 + 0.0015 * math.sin(y * 60 + x * 20)])
        PP = np.array(PP); g_ = PP.reshape(nv + 1, nu + 1, 3)
        for _ in range(10): z_ = np.pad(g_[:, :, 2], 1, 'edge'); g_[:, :, 2] = np.maximum(g_[:, :, 2], (z_[1:-1, 1:-1] * 2 + z_[2:, 1:-1] + z_[:-2, 1:-1] + z_[1:-1, 2:] + z_[1:-1, :-2]) / 6)
        II = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j))]); nrm = lambda PP, II: (lambda N: N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12))(sum(np.stack([np.bincount(II[:, k], np.cross(PP[II[:, 1]] - PP[II[:, 0]], PP[II[:, 2]] - PP[II[:, 0]])[:, c], len(PP)) for c in range(3)], 1) for k in range(3))); PP = g_.reshape(-1, 3); bb_, bw_ = cloth(PP); white = np.array((22, 22, 25)) * WH; O.add(PP, nrm(PP, II), None, II, bb_, 4, white, gloss=0.12, W=bw_); O.tape([g_[i, 0] + [0, 0, -0.001] for i in range(nv + 1)] , 0.0032, CHE, 4, white * 0.86, W=lambda Q: cloth(Q)[1] * (cloth(Q)[0] == CHE)); O.tape([g_[i, 2] + [0, 0, 0.0003] for i in range(nv + 1)], 0.0009, CHE, 4, white * 0.62, W=lambda Q: cloth(Q)[1] * (cloth(Q)[0] == CHE))
        for k in range(5):
            i = int(round(2 + k * (nv - 5) / 4))
            for j in (4, 16): q = g_[i, j]; n0_ = len(O.W); O.ball(q + [0, 0, 0.0035], 1, CHE, 4, (34, 32, 36), 16, 0.8, (0.0098, 0.0098, 0.0048)); w_ = float(cloth(np.array([q]))[1][0]); O.W[n0_:] = [np.full(len(w), w_) for w in O.W[n0_:]]
        # (the scarf: a roll round the collar, a knot, two ends)
        q_, cr, az, nt_ = cq_, cr_t, caz, 40; red = (158, 34, 38); Lp = []
        for i in range(49): a = i / 48 * 2 * math.pi; rr2 = float(np.interp((a + math.pi) % (2 * math.pi) / (2 * math.pi) * nt_, np.arange(nt_ + 1), np.r_[q_, q_[0]])) + 0.017; Lp.append([math.sin(a) * rr2, chin - 0.054 + 0.024 * float(smooth(0.5, 2.2, min(a, 2 * math.pi - a))), az + math.cos(a) * rr2])
        for dy, r_ in ((0, 0.0105), (-0.011, 0.0090), (0.0095, 0.0075)): O.tape(np.array(Lp) + [0, dy, 0.001 if dy else 0.003], r_, CHE, 4, np.array(red) * (1 if not dy else 0.88), 12)
        kz_ = Lp[0][2] + 0.012; ky = chin - 0.062; O.ball([0.004, ky, kz_], 1, CHE, 4, red, 20, 0.15, (0.019, 0.016, 0.014))
        for s_, ln in ((1, 0.085), (-1, 0.070)):
            PP = []; nu, nv = 8, 10
            for i in range(nv + 1):
                v = i / nv; y = ky - 0.006 - ln * v; cx_ = 0.004 + s_ * (0.006 + 0.028 * v); w_ = 0.007 + 0.019 * v
                for j in range(nu + 1): u = j / nu * 2 - 1; x = cx_ + u * w_; PP.append([x, y - 0.006 * u * s_ * v, max(zc(x, y) + 0.0205, kz_ - 0.002 - 0.9 * ln * v) + 0.004 * math.cos(u * 5) * (1 - 0.5 * v)])
            PP = np.array(PP); II = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, (i + 1) * (nu + 1) + j, i * (nu + 1) + j + 1), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j, (i + 1) * (nu + 1) + j + 1))]); O.add(PP, nrm(PP, II), None, II, CHE, 4, red, gloss=0.12)
        # (the hat: a band that fits his own head, and the tall part pleated into it, puffed out and flopping a bit over one side)
        ht = head.T[:, :, :3].reshape(-1, 3); by = eyes[0][1] + 0.052; tilt = 0.10; na_ = 120; hcx = float(np.median(ht[np.abs(ht[:, 1] - by) < 0.01, 0])); k = (ht[:, 1] > by - 0.004) & (ht[:, 1] < by + 0.050); hcz = (np.percentile(ht[k, 2], 1) + np.percentile(ht[k, 2], 99)) / 2; hq = ht[k] - [hcx, 0, hcz]; hr_, ha_ = np.hypot(hq[:, 0], hq[:, 2]), np.arctan2(hq[:, 0], hq[:, 2]); sec = np.array([np.percentile(hr_[np.abs((ha_ - a + math.pi) % (2 * math.pi) - math.pi) < 0.2], 98) for a in np.arange(na_) / na_ * 2 * math.pi]); sec = sum(np.roll(sec, k) for k in range(-7, 8)) / 15 + 0.0055
        rw = [(0.0, 0.000, 0), (0.001, 0.0022, 0), (0.030, 0.0030, 0), (0.056, 0.0034, 0), (0.058, 0.0010, 0.1), (0.064, 0.0030, 0.6), (0.080, 0.0130, 1), (0.105, 0.0230, 1), (0.135, 0.0290, 0.8), (0.165, 0.0280, 0.6), (0.190, 0.0180, 0.5), (0.206, 0.0000, 0.5), (0.212, -0.030, 0.4), (0.211, -0.060, 0.3), (0.209, -0.2, 0)]; PP, CC = [], []
        for y, dr_, pl_ in rw:
            for j in range(na_ + 1): a = (j % na_) / na_ * 2 * math.pi; r_ = max(0.0, sec[j % na_] + dr_) + pl_ * 0.0042 * math.cos(a * 20); fl_h = float(smooth(0.06, 0.21, y)); PP.append([hcx + math.sin(a) * r_ + 0.030 * fl_h, by + y - tilt * (math.cos(a) * -r_) * 0.9 * (1 - 0.4 * fl_h) - 0.020 * fl_h * math.sin(a) + 0.004 * pl_ * math.sin(a * 3 + 1), hcz + math.cos(a) * r_ - 0.012 * fl_h]); CC.append(np.array((214, 211, 202)) * (1 - 0.20 * pl_ * (0.5 - 0.5 * math.cos(a * 20))) * (0.80 if 0.0575 < y < 0.0645 else 1))
        PP = np.array(PP); m_ = na_ + 1; II = np.array([q for i in range(len(rw) - 1) for j in range(na_) for q in ((i * m_ + j, i * m_ + j + 1, (i + 1) * m_ + j), (i * m_ + j + 1, (i + 1) * m_ + j + 1, (i + 1) * m_ + j))]); N_ = nrm(PP, II).reshape(len(rw), m_, 3); N_[:, 0] += N_[:, -1]; N_[:, -1] = N_[:, 0]; O.add(PP, N_.reshape(-1, 3), None, II, HEA, 4, CC, gloss=0.08)
    # ---- the picture: their own, with the top painted black and the bottoms dark, never the skin
    im = Image.open(io.BytesIO(m['pic'])).convert('RGB'); A = np.asarray(im).astype(float) / 255; hh, ww = A.shape[:2]; mk = Image.new('L', (ww, hh), 0); dr = ImageDraw.Draw(mk); cen = P[m['I']].mean(1); uv = U[m['I']] * [ww, hh]; lim = chin - 0.03
    # (the dark line where their lips were shut goes: it'd be a black edge round an open mouth. Each lip's own colour, from a bit further up it)
    ep_ = np.concatenate([EP[0], EP[1]], 1); Image.fromarray(ep_.round().astype(np.uint8)).save(f'{OUT}/{who}_e.webp', quality=92, method=6); TP = P[m['I']]; A = A.copy(); dn = np.zeros((hh, ww), bool)
    for t_, q_ in zip(TP[mk_ := (TP[:, :, 2].mean(1) > zb) & (np.abs(cen[:, 0] - cx) < mw + 0.003) & (np.abs(cen[:, 1] - my) < 0.016)], uv[mk_]):
        M, w, (c0, d0, a0, b0) = tri(q_, ww, hh)
        if M is None: continue
        M = np.asarray(Image.fromarray((M * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0; x_, y_ = w @ t_[:, 0], w @ t_[:, 1]; dy_ = y_ - seam(x_); k_ = np.clip((0.0022 - np.abs(dy_)) / 0.0008, 0, 1) * np.clip((mw - 0.002 - np.abs(x_ - cx)) / 0.008, 0, 1); M &= (k_ > 0) & ~dn[c0:d0, a0:b0]
        if not M.any(): continue
        src = LOOK(x_, seam(x_) + np.where(dy_ > 0, 1, -1) * (0.0024 + np.abs(dy_) * 0.3)) / 255; dn[c0:d0, a0:b0][M] = True; A[c0:d0, a0:b0][M] = (A[c0:d0, a0:b0] * (1 - k_[..., None]) + src * k_[..., None])[M]
    for t, c in zip(uv, cen):
        z = 1 if (c[1] < lim or (abs(c[0]) > 0.07 and c[1] < chin + 0.015) or (c[2] < hz - 0.03 and c[1] < chin - 0.005)) and (c[1] > hipY + 0.02 or abs(c[0]) > 0.24) and abs(c[0]) < wr[0] + 0.02 else 2 if c[1] <= hipY + 0.02 and c[1] > 0.1 else 3 if c[1] <= 0.1 else 0
        if z: dr.polygon([tuple(q) for q in t], fill=z * 80, outline=z * 80)
    for z in (80, 160, 240):
        for _ in range(3): q = np.asarray(mk); w_ = np.asarray(Image.fromarray(np.where(q == z, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))); mk = Image.fromarray(np.where((q == 0) & (w_ > 0), z, q).astype(np.uint8))
    dr = ImageDraw.Draw(mk); hm_ = ((cen[:, 1] >= chin - 0.012) & ((np.abs(cen[:, 0]) <= 0.07) | (cen[:, 1] >= chin + 0.015))) | ((cen[:, 1] > lim) & (np.abs(cen[:, 0]) < 0.07) & (cen[:, 2] > hz))
    for t in uv[hm_]: dr.polygon([tuple(q) for q in t], fill=0)
    fs = Image.new('L', (ww, hh), 0); df = ImageDraw.Draw(fs)
    for t in uv[(cen[:, 1] < chin + 0.015) & (np.abs(cen[:, 0]) > 0.07) & (np.abs(cen[:, 0]) < el[0] * 0.72) | (cen[:, 1] < chin - 0.035) & (cen[:, 1] > sh[1] - 0.1) & (np.abs(cen[:, 0]) < 0.1)]: df.polygon([tuple(q) for q in t], fill=255, outline=255)
    # (a pale shirt collar stood up round the back of the neck: too pale and too grey to be skin. Black, like the rest of the shirt)
    cu = uv.mean(1).astype(int); cA = A[np.clip(cu[:, 1], 0, hh - 1), np.clip(cu[:, 0], 0, ww - 1)]; pale = (cA @ [0.3, 0.59, 0.11] > 0.30) & ((cA.max(1) - cA.min(1)) / (cA.max(1) + 1e-4) < 0.36) & (cen[:, 1] < chin + 0.065) & (cen[:, 1] > sh[1] - 0.1) & (cen[:, 2] < hz + 0.03) & (np.abs(cen[:, 0]) < 0.2); print('collar', int(pale.sum()))
    for t in uv[pale]: dr.polygon([tuple(q) for q in t], fill=80, outline=80); df.polygon([tuple(q) for q in t], fill=255, outline=255)
    for t in head.T[:, :, 6:8] * [ww, hh]: dr.polygon([tuple(q) for q in t], fill=0); df.polygon([tuple(q) for q in t], fill=0)      # (what's left of the neck is skin, all of it)
    force = np.asarray(fs) > 0; Z = np.asarray(mk) // 80; fc = [tuple((U[i] * [ww, hh]).astype(int)) for i in np.where((P[:, 1] > my + 0.02) & (P[:, 1] < eyes[0][1] - 0.012) & (np.abs(P[:, 0] - cx) < 0.05) & (P[:, 2] > hz + 0.07))[0]]; sk = np.median(np.array([A[min(hh - 1, y), min(ww - 1, x)] for x, y in fc]), 0); lum = A @ [0.3, 0.59, 0.11]
    ch = lambda q: np.stack([q[..., 0] / (q.sum(-1) + 1e-4), q[..., 1] / (q.sum(-1) + 1e-4)], -1); d = np.linalg.norm(ch(A) - ch(sk), axis=-1); skin = np.clip(1 - (d - 0.045) / 0.03, 0, 1) * np.clip((lum - 0.16) / 0.1, 0, 1); skin = np.asarray(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
    skin = np.where(force, 0, skin)
    bl = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))) / 255.0; rel = np.clip(lum / (bl + 0.04), 0.4, 1.7)
    cl_ = {1: [0.085, 0.085, 0.095] if not chef else [0.70, 0.69, 0.655], 2: [0.12, 0.125, 0.15], 3: [0.10, 0.085, 0.08]}; B = A.copy()
    for z, c in cl_.items(): q = (Z == z)[..., None] * (1 - skin)[..., None] if z != 3 else (Z == 3)[..., None] * 1.0; B = B * (1 - q) + np.array(c) * (rel if not (chef and z == 1) else 0.52 + 0.48 * np.clip(rel, 0.4, 1.15))[..., None] * q
    # (what's between their fingers in the picture is the dark of the room it was taken in: their own skin there, a bit in the shade)
    if hands:
      hm = Image.new('L', (ww, hh), 0); dh = ImageDraw.Draw(hm); ht_ = np.concatenate([q for q, _ in hands]); hu = ht_[:, :, 6:8] * [ww, hh]; hx_ = np.abs(ht_[:, :, 0]).mean(1); hc2 = A[np.clip(hu.mean(1)[:, 1].astype(int), 0, hh - 1), np.clip(hu.mean(1)[:, 0].astype(int), 0, ww - 1)]; hl = hc2 @ [0.3, 0.59, 0.11]; hsk = np.median(hc2[(hx_ > wr[0] + 0.045) & (hl > np.median(hl))], 0); hz_ = hx_ > wr[0] + 0.022
      for t in hu[hz_]: dh.polygon([tuple(q) for q in t], fill=255, outline=255)
      hm = np.asarray(hm.filter(ImageFilter.MaxFilter(3))) > 0; hL = hsk @ [0.3, 0.59, 0.11]; hr = A @ [0.3, 0.59, 0.11]; hs_ = (A.max(2) - A.min(2)) / (A.max(2) + 1e-3); bad = hm & ((hr < hL * 0.55) | (hs_ < 0.14)); bad = np.asarray(Image.fromarray((bad * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.5))) / 255.0; bad = np.where(hm, bad, 0)[..., None]; B = np.where(hm[..., None], A * (1 - bad) + hsk * 0.86 * bad, B); print(who, 'between the fingers', int((bad > 0.5).sum()))
    if who == 'dylan': import dylan; B = dylan.rosy(B, m, tri, cx)
    Image.fromarray((np.clip(B, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{who}.webp', quality=88, method=6)
    for i in O.lids: O.C[i] = np.broadcast_to(np.clip(sk * 255 * 0.86, 0, 255), O.C[i].shape)
    # ---- the printed bits: the apron's front, the badge, a beer mat
    F = lambda px, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), px); pr = Image.new('RGB', (1024, 1024), tuple(X['apron'])); d = ImageDraw.Draw(pr); rn = np.random.rand(1024, 1024); tx = np.asarray(pr).astype(float) * (0.86 + 0.16 * rn[..., None]) * (1 + 0.05 * np.sin(np.arange(1024) * 1.6))[None, :, None]; pr = Image.fromarray(np.clip(tx, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pr); cxp = 327
    def mid(t, y, f, fill, x=cxp): w_ = d.textlength(t, font=f); d.text((x - w_ / 2, y), t, font=f, fill=fill)
    tr = tuple(tr); mid('THE', 250, F(26), tr); mid('OYSTERFLEET', 282, F(40), tr); d.ellipse((cxp - 46, 150, cxp + 46, 236), outline=tr, width=5); d.arc((cxp - 30, 162, cxp + 30, 250), 200, 340, fill=tr, width=4); d.ellipse((cxp - 9, 196, cxp + 9, 214), fill=(236, 230, 214)); d.line((cxp - 120, 336, cxp + 120, 336), fill=tr, width=3); mid('PROPER PUB', 346, F(20), tr); d.rectangle((150, 560, 505, 720), outline=tuple(int(c * 0.6) for c in X['apron']), width=4); d.line((cxp, 560, cxp, 720), fill=tuple(int(c * 0.6) for c in X['apron']), width=4)
    for _ in range(26): x, y, r = np.random.randint(60, 590), np.random.randint(380, 1000), np.random.randint(6, 40); q = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(q).ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=np.random.randint(12, 46)); pr.paste(Image.new('RGB', (1024, 1024), (46, 34, 22)), (0, 0), q.filter(ImageFilter.GaussianBlur(4)))
    d = ImageDraw.Draw(pr); d.rectangle((660, 20, 1004, 158), fill=(232, 226, 208)); d.rectangle((666, 26, 998, 152), outline=(150, 120, 50), width=5); nm_ = {'aidan': 'AIDAN O'}.get(who, who.upper()); mid(nm_, 34, F(62), (28, 26, 30), 832); mid(X['words'], 110, F(26), (140, 30, 34), 832)
    if who == 'aidan':      # (his bib: white, flecks of every colour, fat yellow letters edged in purple)
        Bx, By, Bw, Bh = 663, 503, 342, 502; BS = 3; bi = Image.new('RGB', (Bw * BS, Bh * BS), (238, 235, 226)); e_ = ImageDraw.Draw(bi); rg = np.random.default_rng(12)
        for _ in range(150): x, y, r, a = rg.random() * Bw * BS, rg.random() * Bh * BS, rg.uniform(5, 11), rg.random() * 3.14; c_ = [(220, 52, 66), (52, 128, 214), (62, 172, 92), (240, 150, 40), (150, 80, 190)][rg.integers(5)]; e_.polygon([(x + math.cos(a + k_) * r * m_, y + math.sin(a + k_) * r * m_) for k_, m_ in ((0, 1.6), (1.57, .6), (3.14, 1.6), (4.71, .6))], fill=c_)
        for t_, y_, px_, tl in (("LET'S", 128, 92, 5), ('DRINK!!!', 236, 80, -3)):
            fo = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', px_ * BS); wd = e_.textlength(t_, font=fo); k_ = min(1, (Bw - 62) * BS / wd); fo = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(px_ * BS * k_)); wd = e_.textlength(t_, font=fo); ly = Image.new('RGBA', (Bw * BS, 160 * BS), (0, 0, 0, 0)); el2 = ImageDraw.Draw(ly); el2.text(((Bw * BS - wd) / 2, 30 * BS), t_, font=fo, fill=(250, 206, 40), stroke_width=int(6.5 * BS), stroke_fill=(98, 42, 150)); el2.text(((Bw * BS - wd) / 2, 30 * BS), t_, font=fo, fill=(252, 212, 48), stroke_width=int(1.2 * BS), stroke_fill=(252, 212, 48)); ly = ly.rotate(tl, Image.BICUBIC); bi.paste(ly, (0, (y_ - 36) * BS), ly)
        pr.paste(bi.resize((Bw, Bh), Image.LANCZOS), (Bx, By)); d = ImageDraw.Draw(pr)
    d.rectangle((676, 205, 983, 471), fill=(206, 176, 120)); d.ellipse((690, 214, 970, 462), outline=(150, 30, 34), width=12); mid('BEST', 262, F(56), (150, 30, 34), 830); mid('BITTER', 322, F(56), (150, 30, 34), 830); pr.resize((1024, 1024) if who == 'aidan' else (768, 768), Image.LANCZOS).save(f'{OUT}/{who}_p.webp', quality=84)
    # ---- out
    if who == 'dylan': O, jd, dy_ = dylan.body(O, Out, dict(chin=chin, cx=at['head'][0], naz=naz, skin=sk)); dylan.prints(f'{OUT}/{who}_p.webp')
    PP = np.concatenate(O.P); NN = np.concatenate(O.N); NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; UU = np.concatenate(O.U); BB = np.concatenate(O.B); CC = np.concatenate(O.C); II = np.concatenate(O.I); nv = len(PP)
    jt = {**({'trunk': [[round(float(v), 4) for v in (y_, *girth(y_))] for y_ in np.linspace(hipY - 0.13, sh[1] - 0.02, 14)], 'rip': rip} if cut else {}), 'neck': cn.tolist(), 'sh': sh, 'el': el, 'wr': wr, 'waist': [0, hipY + 0.10, hz - 0.02], 'hip': [hx, hc, hz - 0.02], 'knee': [ankX * 0.98, kneeY, kz], 'ank': [ankX, 0.098, at['foot_l'][2]], 'jaw': hinge.tolist(), 'eyes': [e.tolist() for e in eyes], 'mouth': [cx, my, lipz], 'mw': mw, 'er': er, **({'bib': [bt - 0.01, bibz]} if who == 'aidan' else {}), 'top': float(P[:, 1].max()), 'head': [0, (eyes[0][1] + my) / 2, hz]}
    if who == 'dylan': jt.update(jd); up_ = lambda q: [q[0], q[1] + dy_, q[2]]; jt.update(jaw=up_(jt['jaw']), eyes=[up_(e) for e in jt['eyes']], mouth=up_(jt['mouth']), head=up_(jt['head']), top=float(PP[:, 1].max()))
    hdr = json.dumps({'who': who, 'nv': nv, 'ni': int(II.size), 'at': jt}).encode(); hdr += b' ' * (-len(hdr) % 4); body = struct.pack('<I', len(hdr)) + hdr + np.round(np.concatenate([PP, np.zeros((nv, 1))], 1) * 16000).astype('<i2').tobytes() + np.round(np.clip(np.concatenate([NN, np.zeros((nv, 1))], 1), -1, 1) * 127).astype(np.int8).tobytes() + np.round(np.clip(UU, 0, 1) * 65535).astype('<u2').tobytes() + np.clip(BB, 0, 255).astype(np.uint8).tobytes() + np.clip(np.concatenate([CC, np.round(np.concatenate(O.W)[:, None] * 255)], 1), 0, 255).astype(np.uint8).tobytes() + II.astype('<u4').tobytes()
    open(f'{OUT}/{who}.bin', 'wb').write(gzip.compress(body, 9)); print(who, nv, 'points', II.size // 3, 'triangles', os.path.getsize(f'{OUT}/{who}.bin') // 1024, 'KB', os.path.getsize(f'{OUT}/{who}.webp') // 1024, 'KB', 'mouth', round(mw * 2000), 'mm skin', (sk * 255).round().tolist())
if __name__ == "__main__":
    for w in sys.argv[1:] or INFO: make(w)
