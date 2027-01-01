# 5 NIGHTS: THE FOUR OF THEM, MADE INTO ANIMATRONICS (assets/nights/<who>.bin + <who>.webp). Out of their own models (assets/squad/<who>_rig.glb): their own faces, hair, build and height, cut into stiff
# pieces at the neck, shoulders, elbows, wrists, waist, hips, knees and ankles with a gap at each, and what's in the gap put in: steel balls and rods, dark ends. The mouth's cut across and down from its corners
# like a ventriloquist's dummy's, hung on a hinge, with teeth and a dark inside. Glass eyes in the sockets, with lids. Their tops painted as a black staff shirt (never their skin), an apron, a name badge.
#   python3 tools/nights/build.py [ronnie lewis aidan ben]
# The file: gzip of a header (json: counts, where the joints are) then the arrays. Read by js/nights/folk.js
import sys, os, io, json, gzip, struct, math, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import glb
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = 'assets/nights'; np.random.seed(4)
PEL, CHE, HEA, JAW, UAL, UAR, FAL, FAR, HAL, HAR, THL, THR, SHL, SHR, FOL, FOR, EYL, EYR, LIL, LIR = range(20)
# the gap at a joint, each side (m)
GAP = 0.007
INFO = {
  'ronnie': dict(iris=[86, 120, 150], apron=[32, 60, 46], trim=[214, 176, 84], skip=[], words='THE BOSS'),
  'lewis': dict(iris=[96, 74, 44], apron=[112, 28, 38], trim=[224, 208, 168], skip=[], words='HAPPY TO HELP'),
  'aidan': dict(iris=[70, 56, 40], apron=[36, 52, 92], trim=[220, 190, 120], skip=[], words='SAME AGAIN?'),
  'ben': dict(iris=[96, 110, 90], apron=[74, 40, 100], trim=[214, 176, 84], skip=['shin', 'hand_r'], words='OUT OF ORDER'),
}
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
    def __init__(s): s.P, s.N, s.U, s.B, s.C, s.I, s.n = [], [], [], [], [], [], 0
    # what: 0 their own picture, 1 the printed bits, 2 steel, 3 glass eye, 4 plain paint or cloth, 5 dark inside, 6 teeth
    def add(s, P, N, U, I, bone, what, col=(255, 255, 255), edge=None, gloss=0.3):
        P = np.asarray(P, float).reshape(-1, 3); n = len(P); N = np.asarray(N, float).reshape(-1, 3); U = np.zeros((n, 2)) if U is None else np.asarray(U, float).reshape(-1, 2)
        e = np.full(n, 255) if edge is None else np.clip(edge / 0.03 * 255, 0, 255); s.P.append(P); s.N.append(N); s.U.append(U); bn = np.full(n, bone) if np.isscalar(bone) else bone; s.B.append(np.stack([bn, np.full(n, what), e, np.full(n, gloss * 255)], 1)); c = np.asarray(col, float); s.C.append(np.broadcast_to(c, (n, 3)) if c.ndim == 1 else c); s.I.append(np.asarray(I).reshape(-1, 3) + s.n); s.n += n
    def soup(s, T, bone, edge):
        if not len(T): return
        q = T.reshape(-1, 8); k = np.round(q * [20000, 20000, 20000, 50, 50, 50, 8000, 8000]).astype(np.int64); _, f, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = q[f]; I = inv.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; s.add(v[:, :3], v[:, 3:6], v[:, 6:8], I, bone, 0, edge=edge(v[:, :3]))
    def lathe(s, a, b, prof, bone, what, col, n=18, gloss=0.7):      # turned round the line a to b: prof [(along 0..1, radius)]
        a, b = np.asarray(a, float), np.asarray(b, float); t = b - a; L = np.linalg.norm(t); u, v = frame(t); P, N = [], []; m = len(prof)
        for i, (k, r) in enumerate(prof):
            p0, p1 = prof[max(0, i - 1)], prof[min(m - 1, i + 1)]; dr, dl = p1[1] - p0[1], (p1[0] - p0[0]) * L; ln = math.hypot(dr, dl) or 1
            for j in range(n + 1): w = j / n * 2 * math.pi; d = u * math.cos(w) + v * math.sin(w); P.append(a + t * k + d * r); N.append((d * dl - t / L * dr) / ln)
        I = [q for i in range(m - 1) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]; s.add(P, N, None, I, bone, what, col, gloss=gloss)
    def ball(s, c, r, bone, what=2, col=(150, 152, 156), n=16, gloss=0.8, sq=(1, 1, 1)):
        P, N = [], []; m = n // 2
        for i in range(m + 1):
            for j in range(n + 1): a, b = i / m * math.pi, j / n * 2 * math.pi; d = np.array([math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)]); P.append(np.asarray(c) + d * r * sq); N.append(d)
        I = [q for i in range(m) for j in range(n) for q in ((i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j), (i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j))]; s.add(P, N, None, I, bone, what, col, gloss=gloss)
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

def make(who):
    m = glb.read(f'assets/squad/{who}_rig.glb'); X = INFO[who]; at = dict(zip(m['names'], m['at'])); P, N, U = m['P'], m['N'], m['U']; N = N / np.maximum(1e-6, np.linalg.norm(N, axis=1, keepdims=True))
    T = np.concatenate([P, N, U], 1)[m['I']]; S = Soup(T); O = Out(); names = m['names']
    import re; sq = open('js/squad.js').read(); i = sq.index(f"./assets/squad/{who}_rig.glb"); bd = re.search(r'bind: \{(.*?)\}', sq[i:i + 900]).group(1); g = lambda k: [float(x) for x in re.search(k + r': \[(.*?)\]', bd).group(1).split(',')]; f1 = lambda k: float(re.search(k + r': (-?[\d.]+)', bd).group(1))
    sh, el, wr, hipY, kneeY, hx = g('sh'), g('el'), g('wr'), f1('hipY'), f1('kneeY'), f1('hipX'); headY, hz = at['head'][1], at['head'][2]; kz, ankX = at['shin_l'][2], f1('ankX')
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
    nk = np.array([0, 1.0, -0.42]); nk /= np.linalg.norm(nk); p0 = np.array([0, chin - 0.022, at['chin_01'][2] - 0.02]); dn = nk @ p0; hm = S.T[:, :, 1].mean(1) > headY - 0.16; arm = (np.abs(S.T[:, :, 0]).mean(1) > 0.082) & (S.T[:, :, 1].mean(1) < chin - 0.012); hi = Soup(S.T[hm & ~arm]); rest = S.T[~(hm & ~arm)]; head, nck = split(hi, nk, dn, CHE, HEA); S = Soup(np.concatenate([nck.T, rest])); hp = (nk, dn)
    r_neck = 0.052 if who != 'ronnie' else 0.058; cn = np.array([0, headY - 0.045, hz - 0.03])
    # the arms, a piece at a time, out from the shoulder
    for s_, (UA, FA, HA) in ((1, (UAL, FAL, HAL)), (-1, (UAR, FAR, HAR))):
        ax = np.array([s_, 0, 0.]); low = S.T[:, :, 1].min(1) < sh[1] - 0.26; arms, keep = Soup(S.T[~low]), S.T[low]; arms, body = split(arms, ax, sh[0] - 0.012, CHE, UA); S = Soup(np.concatenate([body.T, keep])); ua, fa_ = None, None; rest_, ua = split(arms, ax, el[0], UA, FA); hand, fa = split(rest_, ax, wr[0], FA, HA)
        UT = ua.T.copy(); t_ = np.clip((UT[:, :, 0] * s_ - sh[0] + 0.012) / 0.078, 0, 1); k_ = 0.34 + 0.66 * np.sqrt(1 - (1 - t_) ** 2); UT[:, :, 1] = sh[1] + (UT[:, :, 1] - sh[1]) * k_; UT[:, :, 2] = sh[2] + (UT[:, :, 2] - sh[2]) * k_; O.soup(UT, UA, near((ax, sh[0] - 0.012), (ax, el[0]))); O.soup(fa.T, FA, near((ax, el[0]), (ax, wr[0]))); hk = 'hand_r' in X['skip'] and s_ < 0
        if not hk: O.soup(hand.T, HA, near((ax, wr[0])))
        M = lambda p: np.array([p[0] * s_, p[1], p[2]]); O.ball(M(sh) + [-0.012 * s_, 0, 0], 0.045, UA); O.ball(M(el), 0.031, FA); O.lathe(M(el) + [0, 0, -0.046], M(el) + [0, 0, 0.046], [(0, 0), (0, 0.014), (0.12, 0.016), (0.88, 0.016), (1, 0.014), (1, 0)], FA, 2, (120, 122, 126)); O.ball(M(wr), 0.023, HA); O.lathe(M(wr) + [-0.05 * s_, 0, 0], M(wr) + [0.03 * s_, 0, 0], [(0, 0.012), (1, 0.012)], FA, 2, (110, 112, 116), 10)
        if hk:      # (Ben's right hand's been off for repair since 2019: a bar hook)
            w = M(wr); O.lathe(w + [0.006 * s_, 0, 0], w + [-0.0 * s_ + 0.06 * s_, 0, 0], [(0, 0.0), (0, 0.036), (0.3, 0.036), (0.8, 0.02), (1, 0.014)], HA, 2, (128, 110, 70)); c = w + np.array([0.125 * s_, 0, 0]); pr = None
            for i in range(15): a = math.pi * (1.0 - 1.5 * i / 14); q = c + np.array([math.cos(a) * 0.065 * s_, math.sin(a) * 0.065, 0]); pr is not None and O.lathe(pr, q, [(0, 0.0095 * (1 - 0.055 * i)), (1, 0.0095 * (1 - 0.055 * (i + 1)))], HA, 2, (176, 178, 182), 10); pr = q
    # waist, hips, knees, ankles
    top, leg = split(S, [0, 1, 0], hipY + 0.10, PEL, CHE); TT = top.T.copy(); t_ = np.clip((np.abs(TT[:, :, 0]) - sh[0] + 0.082) / 0.07, 0, 1); hi_ = TT[:, :, 1] > sh[1] - 0.16; k_ = np.where(hi_, 0.42 + 0.58 * np.sqrt(1 - t_ ** 2), 1); TT[:, :, 1] = sh[1] + (TT[:, :, 1] - sh[1]) * k_; TT[:, :, 2] = sh[2] + (TT[:, :, 2] - sh[2]) * k_; O.soup(TT, CHE, near(([0, 1, 0], hipY + 0.10), ([1, 0, 0], sh[0] - 0.012), ([-1, 0, 0], sh[0] - 0.012), hp)); O.lathe([0, hipY + 0.06, hz - 0.02], [0, hipY + 0.14, hz - 0.02], [(0, 0.055), (0.2, 0.062), (0.4, 0.05), (0.6, 0.062), (0.8, 0.05), (1, 0.06)], PEL, 2, (96, 98, 102), 22)
    hc = hipY - 0.13; legs, _ = S, None; lo, pel = Soup(leg.T), None; n = [0, -1, 0]; lo, pel = split(Soup(leg.T), n, -hc, PEL, THL); O.soup(pel.T, PEL, near((n, -hc), ([0, 1, 0], hipY + 0.10)))
    for s_, (TH, SH, FO) in ((1, (THL, SHL, FOL)), (-1, (THR, SHR, FOR))):
        q = lo.T[(lo.T[:, :, 0].mean(1) * s_) > 0]; below, th = split(Soup(q), n, -kneeY, TH, SH); foot, shin = split(below, n, -0.098, SH, FO); O.soup(th.T, TH, near((n, -kneeY), (n, -hc))); ks = np.array([ankX * s_ * 0.98, kneeY, kz]); an = np.array([ankX * s_, 0.098, at['foot_l'][2]])
        if 'shin' in X['skip']: O.lathe(ks, an, [(0, 0.02), (0.06, 0.03), (0.1, 0.017), (0.85, 0.014), (0.92, 0.026), (1, 0.02)], SH, 2, (126, 128, 132), 14); O.lathe(ks + [0.026, -0.02, 0.022], an + [0.024, 0.02, 0.022], [(0, 0.007), (0.45, 0.007), (0.46, 0.0115), (1, 0.0115)], SH, 2, (150, 120, 70), 10); O.lathe(ks + [-0.026, -0.02, 0.022], an + [-0.024, 0.02, 0.022], [(0, 0.007), (0.45, 0.007), (0.46, 0.0115), (1, 0.0115)], SH, 2, (150, 120, 70), 10)
        else: O.soup(shin.T, SH, near((n, -kneeY), (n, -0.098)))
        O.soup(foot.T, FO, near((n, -0.098))); O.ball(ks, 0.042, SH); O.ball(an, 0.03, FO)
        O.lathe([hx * s_, hc + 0.05, hz - 0.02], [hx * s_, hc - 0.05, hz - 0.02], [(0, 0.03), (1, 0.03)], TH, 2, (110, 112, 116))
    O.lathe(cn + [0, -0.09, -0.012], cn + [0, 0.06, 0.012], [(0, 0.04)] + [(k / 12, 0.036 + 0.008 * (k % 2)) for k in range(1, 12)] + [(1, 0.04)], CHE, 2, (92, 94, 98), 20)
    ca = np.array([0, chin - 0.085, hz - 0.016]); q_ = P[(P[:, 1] > chin - 0.075) & (P[:, 1] < chin - 0.035) & (np.abs(P[:, 0]) < 0.085)]; rn = min(0.083, max(0.062, float(np.percentile(np.abs(q_[:, 0]), 97)) + 0.008)); O.lathe(ca, ca + nk * 0.062, [(0, rn + 0.030), (0.35, rn + 0.014), (0.75, rn + 0.005), (1, rn + 0.003), (1, rn - 0.003), (0.1, rn - 0.003)], CHE, 4, (24, 24, 28), 30, 0.2)      # (a shirt collar, over where it's cut)
    # ---- the face. the sockets first: cut out as a twelve-sided hole from the front, a rim set in each
    H = head; er = 0.0155 if who != 'lewis' else 0.0165; Rz = []; ew, eh = er * 0.97, er * 0.66
    for k, e in enumerate(eyes):
        fr = (H.T[:, :, 2].mean(1) > e[2] - 0.045) & (np.abs(H.T[:, :, 0] - e[0]).min(1) < 0.05) & (np.abs(H.T[:, :, 1] - e[1]).min(1) < 0.05); pl = []
        for a in np.arange(16) / 16 * 2 * math.pi: nn = np.array([math.cos(a) / ew, math.sin(a) / eh, 0]); l = np.linalg.norm(nn); nn /= l; pl.append((-nn, -(nn @ e + 1 / l)))
        inn, oth, ed = Soup(H.T[fr]).carve(pl); out = [H.T[~fr], oth.T]; edge = [q for k_ in ed for q in k_]
        zs = inn.T[:, :, 2] if len(inn.T) else np.array([e[2]]); z = float(np.median(zs)); Rz.append(z); H = Soup(np.concatenate(out)); c = np.array([e[0], e[1], z - er * 0.80]); eyes[k] = c
        # (the rim: along the hole's own edge, back to the eye)
        PP, NN, II = [], [], []
        for a, b in edge: f = len(PP); ca = c + (np.array([a[0], a[1], z - 0.011]) - c) * [0.93, 0.93, 1]; cb = c + (np.array([b[0], b[1], z - 0.011]) - c) * [0.93, 0.93, 1]; w = c - (a + b) / 2; w[2] = 0; w /= np.linalg.norm(w) + 1e-9; PP += [a, b, cb, ca]; NN += [w + [0, 0, 0.5]] * 4; II += [(f, f + 1, f + 2), (f, f + 2, f + 3)]
        O.add(PP, NN, None, II, HEA, 4, (52, 34, 28)); O.ball(c, er, EYL + k, 3, X['iris'], 26, 1.0); O.ball(c - [0, 0, 0.012], er * 1.22, HEA, 5, (16, 12, 11), 16)
        # a lid: half a shell, just outside the eye, turned down to shut
        L, LN, LI = [], [], []; nu, nv = 18, 7
        for i in range(nv + 1):
            for j in range(nu + 1): a, b = i / nv * math.pi * 0.5, j / nu * math.pi; d = np.array([-math.cos(b), math.sin(b) * math.cos(a), math.sin(b) * math.sin(a)]); L.append(c + d * er * 1.06); LN.append(d)
        for i in range(nv):
            for j in range(nu): f = i * (nu + 1) + j; LI += [(f, f + 1, f + nu + 1), (f + 1, f + nu + 2, f + nu + 1)]
        O.add(L, LN, None, LI, LIL + k, 4, None or (150, 112, 92), gloss=0.35); O.lidcol = len(O.C) - 1; O.lids = getattr(O, 'lids', []) + [O.lidcol]
    # the jaw: across at the mouth, down from just outside its corners, back to the throat
    hinge = np.array([cx, my + 0.008, hz + 0.0]); g1 = 0.0012; a, b = cx - mw - 0.006, cx + mw + 0.006; zb = hz + 0.005; fr = (H.T[:, :, 1].min(1) < my + 0.03) & (H.T[:, :, 2].max(1) > zb - 0.03); part, keep = Soup(H.T[fr]), [H.T[~fr]]
    sl = (cl[1] - cr[1]) / (cl[0] - cr[0]) * 0.5; nm = np.array([-sl, 1, 0]); nm /= np.linalg.norm(nm); box5 = lambda g: [(np.array([-1., 0, 0]), -b - g), (np.array([1., 0, 0]), a - g), (np.array([0, 0, 1.]), zb - g), (-nm, -(nm @ [cx, my, 0]) - g)]
    _, oth, Eh = part.carve(box5(g1)); keep.append(oth.T); part, _, Ej = part.carve(box5(-g1)); K = [(nme, -np.asarray(n_), Eh[i], Ej[i]) for i, (nme, (n_, d_)) in enumerate(zip('xxzy', box5(0)))]
    hd = np.concatenate(keep); jaw = part.T; fe = near(([1, 0, 0], a), ([1, 0, 0], b), (nm, nm @ [cx, my, 0])); inj = lambda Q: np.where((Q[:, 0] > a - 0.02) & (Q[:, 0] < b + 0.02) & (Q[:, 1] < my + 0.02) & (Q[:, 2] > zb), fe(Q) + GAP, 1); eh_ = lambda Q: np.minimum(near(hp)(Q), inj(Q)); O.soup(hd, HEA, eh_); O.soup(jaw, JAW, lambda Q: np.minimum(near(hp)(Q), fe(Q) + GAP))
    lipz = max(lu[2], ll[2]); gum, dark = (88, 26, 28), (20, 9, 10); jy0 = jaw[:, :, 1].min()
    # (the cut ends: each closed from its edge in to a line down the middle of the piece, so it's a solid thing from every side)
    for nme, n_, e, e2 in K:
        n_ = np.asarray(n_, float)
        for E, sg, bn in ((e, -1, HEA), (e2, 1, JAW)):
            if not E: continue
            PP, NN, II = [], [], []
            for p, q in E:      # (a wall 16mm deep, in from the edge, away from the front)
                f = len(PP); inw = np.array([0, 0, -0.020]) if nme == 'y' else np.array([0, 0.0, -0.020]) if nme == 'x' else np.array([0, 0.02, 0]); PP += [p, q, q + inw, p + inw]; NN += [n_ * sg] * 4; II += [(f, f + 1, f + 2), (f, f + 2, f + 3)]
            O.add(PP, NN, None, II, bn, 4, gum if nme == 'y' else (60, 30, 26), gloss=0.5)
    w = (b - a) / 2 - 0.003; ht = my - jy0; O.box(np.array([cx, my - 0.006 - ht * 0.42, zb + (lipz - zb) * 0.36]), [w - 0.002, ht * 0.40, (lipz - zb) * 0.34], JAW, 5, (46, 16, 17))      # (the inside of the jaw)
    O.box(np.array([cx, my + 0.012, zb + (lipz - zb) * 0.36]), [w + 0.004, 0.010, (lipz - zb) * 0.36], HEA, 5, gum); O.box(np.array([cx, my + 0.006 - ht * 0.44, zb - 0.012]), [w + 0.006, ht * 0.47, 0.012], HEA, 5, dark)      # (its roof, and the back of it)
    for s_ in (-1, 1): O.box(np.array([cx + s_ * (w + 0.008), my - ht * 0.38, zb + 0.014]), [0.0035, ht * 0.40, 0.022], HEA, 5, dark)
    O.lathe([a + 0.004, hinge[1] - 0.004, hinge[2] + 0.006], [b - 0.004, hinge[1] - 0.004, hinge[2] + 0.006], [(0, 0.007), (1, 0.007)], JAW, 2, (140, 142, 146), 12); O.box(np.array([cx, my - 0.02, zb + (lipz - zb) * 0.30]), [w * 0.62, 0.0085, (lipz - zb) * 0.30], JAW, 4, (126, 44, 46), gloss=0.7)
    # teeth: two rows round the front, pegs, one of them gold
    nt = 9
    for row in (0, 1):
        for i in range(nt):
            u = (i + 0.5) / nt * 2 - 1; x = cx + u * (w - 0.0035); z = lipz - (0.0125 if row == 0 else 0.0145) - (abs(u) ** 2.2) * 0.024; h = (0.0058 if row == 0 else 0.0046) * (1.15 if abs(u) < 0.35 else 1) * (0.97 + 0.06 * np.random.rand()); c = np.array([x, (my + 0.0045 - h) if row == 0 else (my - 0.0062 + h * 0.3), z]); th_ = math.atan(u * 0.9); R = np.array([[math.cos(th_), 0, math.sin(th_)], [0, 1, 0], [-math.sin(th_), 0, math.cos(th_)]]); gold = row == 0 and i == (6 if who == 'ronnie' else 2 if who == 'ben' else -1); O.box(c, [(w - 0.003) / nt * 0.9, h, 0.0042], HEA if row == 0 else JAW, 6, (206, 160, 60) if gold else (214, 204, 176), R, 0.8)
    # ---- what they wear over it: an apron off the shape of their own front, a badge, a bow tie, something to carry
    fz = np.full((120, 60), -9.0); V = P[(np.abs(P[:, 0]) < 0.30) & (P[:, 1] > 0.3) & (P[:, 1] < 1.5)]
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
    fz = g3; yt, yw, yh = sh[1] - 0.14, hipY + 0.085, kneeY + 0.09; PP, UU, BB = [], [], []; nu, nv = 24, 40
    for i in range(nv + 1):
        v = i / nv; y = yt + (yh - yt) * v; W = 0.105 + (0.205 - 0.105) * min(1, max(0, (yt - y) / (yt - yw))) ** 1.5 if y > yw else 0.205 + 0.02 * (yw - y) / (yw - yh)
        for j in range(nu + 1): u = j / nu * 2 - 1; x = u * W; gi, gj = min(118, max(0, (y - 0.3) / 0.01)), min(58, max(0, (x + 0.3) / 0.01)); a0, b0 = int(gi), int(gj); fa_, fb = gi - a0, gj - b0; z = (fz[a0, b0] * (1 - fa_) + fz[a0 + 1, b0] * fa_) * (1 - fb) + (fz[a0, b0 + 1] * (1 - fa_) + fz[a0 + 1, b0 + 1] * fa_) * fb; z += 0.014 + (0.012 * math.sin(u * 7 + v * 2) * max(0, (yw - y) / (yw - yh)) if y < yw else 0); PP.append([x, y, z]); UU.append([0.02 + (u * W / 0.23 * 0.5 + 0.5) * 0.60, 0.02 + v * 0.96]); BB.append(CHE if y > hipY + 0.10 else PEL)
    PP = np.array(PP); I = np.array([q for i in range(nv) for j in range(nu) for q in ((i * (nu + 1) + j, (i + 1) * (nu + 1) + j, i * (nu + 1) + j + 1), (i * (nu + 1) + j + 1, (i + 1) * (nu + 1) + j, (i + 1) * (nu + 1) + j + 1))]); NN = np.zeros_like(PP); fn = np.cross(PP[I[:, 1]] - PP[I[:, 0]], PP[I[:, 2]] - PP[I[:, 0]])
    for k in range(3): np.add.at(NN, I[:, k], fn)
    NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; O.add(PP, NN, UU, I, np.array(BB), 1, gloss=0.12); tr = X['trim']
    zc = lambda x, y: float(fz[min(119, max(0, int((y - 0.3) / 0.01))), min(59, max(0, int((x + 0.3) / 0.01)))])
    for s_ in (-1, 1):
        L = [np.array([s_ * (0.1 - 0.0 * t), yt + t * (headY - 0.07 - yt), 0]) for t in np.linspace(0, 1, 7)]
        for i, q in enumerate(L): q[0] = s_ * (0.1 - 0.02 * (i / 6) ** 2); q[2] = zc(q[0], min(q[1], sh[1] + 0.02)) + 0.011 - max(0, q[1] - sh[1]) * 0.9
        for p, q in zip(L, L[1:]): O.lathe(p, q, [(0, 0.0075), (1, 0.0075)], CHE, 4, X['apron'], 8, 0.1)
        y = hipY + 0.09; L = [np.array([s_ * (0.2 + 0.03 * math.sin(t * 1.5)), y, zc(0.19 * s_, y) + 0.008 - t * 0.2]) for t in np.linspace(0, 1, 5)]
        for p, q in zip(L, L[1:]): O.lathe(p, q, [(0, 0.008), (1, 0.008)], CHE, 4, X['apron'], 8, 0.1)
    by = sh[1] - 0.085; bx = 0.146; bz = zc(bx, by) + 0.012; nb = np.array([-(zc(bx + .02, by) - zc(bx - .02, by)) / .04, -(zc(bx, by + .02) - zc(bx, by - .02)) / .04, 1]); nb /= np.linalg.norm(nb); rx = np.cross([0, 1, 0], nb); rx /= np.linalg.norm(rx); O.box(np.array([bx, by, bz]), [0.041, 0.0165, 0.0025], CHE, 1, (255, 255, 255), np.stack([rx, np.cross(nb, rx), nb], 1), 0.7, uv=(0.645, 0.02, 0.335, 0.135))
    ty = sh[1] + 0.022; tz = zc(0, min(1.49, ty)) + 0.014
    if who in ('ronnie', 'aidan'):
        for s_ in (-1, 1): O.ball([s_ * 0.034, ty, tz], 0.03, CHE, 4, tr if who == 'ronnie' else (150, 30, 40), 12, 0.3, (1, 0.62, 0.36))
        O.ball([0, ty, tz + 0.005], 0.0125, CHE, 4, [c * 0.8 for c in (tr if who == 'ronnie' else (150, 30, 40))], 10)
    w = np.array([wr[0], wr[1], wr[2]])
    if who == 'ronnie': c = w * [-1, 1, 1] + [-0.085, -0.03, 0.01]; O.lathe(c + [0, -0.0, -0.10], c + [0, 0, 0.085], [(0, 0.0), (0, 0.012), (1, 0.017)], HAR, 4, (30, 30, 32), 14, 0.6); O.ball(c + [0, 0, 0.11], 0.031, HAR, 2, (120, 122, 128), 16)
    if who == 'aidan':      # (a tray, two pints and a bag of something: always full, never spilt)
        # (on his palm, which faces down as he's stood with his arms out: so it's all upside down here)
        c = w + [0.10, -0.040, 0.02]; O.lathe(c + [0, 0.006, 0], c + [0, -0.008, 0], [(0, 0), (0, 0.16), (0.3, 0.175), (1, 0.178), (1, 0.168), (0.4, 0.162), (0.4, 0)], HAL, 2, (150, 142, 120), 36, 0.8)
        for q in ((-0.05, 0.05), (0.07, -0.04)): k = c + [q[0], -0.001, q[1]]; O.lathe(k, k - [0, 0.14, 0], [(0, 0.0), (0, 0.029), (0.86, 0.037), (0.86, 0.0)], HAL, 4, (188, 112, 30), 18, 0.9); O.lathe(k - [0, 0.12, 0], k - [0, 0.15, 0], [(0, 0.0375), (0.7, 0.039), (1, 0.03), (1, 0)], HAL, 4, (236, 226, 200), 18, 0.2)
    if who == 'lewis':      # (a bar towel over his shoulder)
        pth = [(-0.17, sh[1] - 0.26), (-0.165, sh[1] - 0.12), (-0.155, sh[1] + 0.0)]; PP, NN, II, CC = [], [], [], []
        L = [np.array([x, y, zc(x, y) + 0.016]) for x, y in pth]; L += [np.array([-0.15, sh[1] + 0.068, sh[2] + 0.03]), np.array([-0.155, sh[1] + 0.055, sh[2] - 0.05]), np.array([-0.16, sh[1] - 0.06, sh[2] - 0.135])]; L = [L[0]] + [L[i] * (1 - t) + L[i + 1] * t for i in range(len(L) - 1) for t in (0.25, 0.5, 0.75, 1)]
        for i, q in enumerate(L):
            d = L[min(len(L) - 1, i + 1)] - L[max(0, i - 1)]; nn = np.cross(d, [1, 0, 0]); nn /= np.linalg.norm(nn) + 1e-9; nn = nn if nn[2] + nn[1] * 1.5 > 0 or i > len(L) * 0.7 else -nn
            for s_ in (-1, -0.72, 0, 0.72, 1): PP.append(q + [s_ * 0.055, 0, 0.0] + nn * 0.004 * math.sin(s_ * 9 + i)); NN.append(nn); CC.append((196, 60, 52) if abs(s_) == 0.72 or i in (2, 3) else (226, 218, 198))
        for i in range(len(L) - 1):
            for j in range(4): f = i * 5 + j; II += [(f, f + 1, f + 5), (f + 1, f + 6, f + 5)]
        O.add(PP, NN, None, II, CHE, 4, CC, gloss=0.05)
    if who == 'ben':      # (a beer mat for a patch)
        c = eyes[1] + [0, 0, er * 1.05 + 0.004]; O.box(c, [0.0225, 0.0235, 0.0016], HEA, 1, (255, 255, 255), None, 0.1, uv=(0.66, 0.2, 0.30, 0.26)); pr = None
        HV = head.T[:, :, :3].reshape(-1, 3); L = []
        for i in range(33):
            a_ = i / 32 * 2 * math.pi; y = c[1] + 0.008 + 0.032 * (1 + math.sin(a_)); d_ = np.array([math.sin(a_), math.cos(a_)]); q = HV[np.abs(HV[:, 1] - y) < 0.008][:, [0, 2]] - [0, hz]; al = q @ d_; ok = np.abs(q @ [d_[1], -d_[0]]) < 0.02; r_ = (al[ok].max() if ok.any() else 0.09) + 0.004; L.append(np.array([d_[0] * r_, y, hz + d_[1] * r_]))
        for p_, q_ in zip(L, L[1:]): not (p_[0] > 0.0 and p_[2] > hz + 0.06 and p_[0] < 0.0) and O.lathe(p_, q_, [(0, 0.0028), (1, 0.0028)], HEA, 4, (24, 20, 20), 6)
    # ---- the picture: their own, with the top painted black and the bottoms dark, never the skin
    im = Image.open(io.BytesIO(m['pic'])).convert('RGB'); A = np.asarray(im).astype(float) / 255; hh, ww = A.shape[:2]; mk = Image.new('L', (ww, hh), 0); dr = ImageDraw.Draw(mk); cen = P[m['I']].mean(1); uv = U[m['I']] * [ww, hh]; lim = chin - 0.03
    for t, c in zip(uv, cen):
        z = 1 if (c[1] < lim or (abs(c[0]) > 0.07 and c[1] < chin - 0.012) or (c[2] < hz - 0.03 and c[1] < chin - 0.005)) and (c[1] > hipY + 0.02 or abs(c[0]) > 0.24) and abs(c[0]) < wr[0] + 0.02 else 2 if c[1] <= hipY + 0.02 and c[1] > 0.1 else 3 if c[1] <= 0.1 else 0
        if z: dr.polygon([tuple(q) for q in t], fill=z * 80, outline=z * 80)
    for z in (80, 160, 240):
        for _ in range(3): q = np.asarray(mk); w_ = np.asarray(Image.fromarray(np.where(q == z, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))); mk = Image.fromarray(np.where((q == 0) & (w_ > 0), z, q).astype(np.uint8))
    dr = ImageDraw.Draw(mk); hm_ = (cen[:, 1] >= chin - 0.012) | ((cen[:, 1] > lim) & (np.abs(cen[:, 0]) < 0.07) & (cen[:, 2] > hz))
    for t in uv[hm_]: dr.polygon([tuple(q) for q in t], fill=0)
    fs = Image.new('L', (ww, hh), 0); df = ImageDraw.Draw(fs)
    for t in uv[(cen[:, 1] < chin - 0.012) & (np.abs(cen[:, 0]) > 0.085) & (np.abs(cen[:, 0]) < el[0] * 0.72) | (cen[:, 1] < chin - 0.035) & (cen[:, 1] > sh[1] - 0.1) & (np.abs(cen[:, 0]) < 0.1)]: df.polygon([tuple(q) for q in t], fill=255, outline=255)
    force = np.asarray(fs) > 0; Z = np.asarray(mk) // 80; fc = [tuple((U[i] * [ww, hh]).astype(int)) for i in np.where((P[:, 1] > my + 0.02) & (P[:, 1] < eyes[0][1] - 0.012) & (np.abs(P[:, 0] - cx) < 0.05) & (P[:, 2] > hz + 0.07))[0]]; sk = np.median(np.array([A[min(hh - 1, y), min(ww - 1, x)] for x, y in fc]), 0); lum = A @ [0.3, 0.59, 0.11]
    ch = lambda q: np.stack([q[..., 0] / (q.sum(-1) + 1e-4), q[..., 1] / (q.sum(-1) + 1e-4)], -1); d = np.linalg.norm(ch(A) - ch(sk), axis=-1); skin = np.clip(1 - (d - 0.045) / 0.03, 0, 1) * np.clip((lum - 0.16) / 0.1, 0, 1); skin = np.asarray(Image.fromarray((skin * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
    skin = np.where(force, 0, skin)
    bl = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))) / 255.0; rel = np.clip(lum / (bl + 0.04), 0.4, 1.7)
    cl_ = {1: [0.085, 0.085, 0.095], 2: [0.12, 0.125, 0.15], 3: [0.10, 0.085, 0.08]}; B = A.copy()
    for z, c in cl_.items(): q = (Z == z)[..., None] * (1 - skin)[..., None] if z != 3 else (Z == 3)[..., None] * 1.0; B = B * (1 - q) + np.array(c) * rel[..., None] * q
    Image.fromarray((np.clip(B, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/{who}.webp', quality=88, method=6)
    for i in O.lids: O.C[i] = np.broadcast_to(np.clip(sk * 255 * 0.86, 0, 255), O.C[i].shape)
    # ---- the printed bits: the apron's front, the badge, a beer mat
    F = lambda px, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf' % ('-Bold' if b else ''), px); pr = Image.new('RGB', (1024, 1024), tuple(X['apron'])); d = ImageDraw.Draw(pr); rn = np.random.rand(1024, 1024); tx = np.asarray(pr).astype(float) * (0.86 + 0.16 * rn[..., None]) * (1 + 0.05 * np.sin(np.arange(1024) * 1.6))[None, :, None]; pr = Image.fromarray(np.clip(tx, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pr); cxp = 327
    def mid(t, y, f, fill, x=cxp): w_ = d.textlength(t, font=f); d.text((x - w_ / 2, y), t, font=f, fill=fill)
    tr = tuple(tr); mid('THE', 250, F(26), tr); mid('OYSTERFLEET', 282, F(40), tr); d.ellipse((cxp - 46, 150, cxp + 46, 236), outline=tr, width=5); d.arc((cxp - 30, 162, cxp + 30, 250), 200, 340, fill=tr, width=4); d.ellipse((cxp - 9, 196, cxp + 9, 214), fill=(236, 230, 214)); d.line((cxp - 120, 336, cxp + 120, 336), fill=tr, width=3); mid('PROPER PUB', 346, F(20), tr); d.rectangle((150, 560, 505, 720), outline=tuple(int(c * 0.6) for c in X['apron']), width=4); d.line((cxp, 560, cxp, 720), fill=tuple(int(c * 0.6) for c in X['apron']), width=4)
    for _ in range(26): x, y, r = np.random.randint(60, 590), np.random.randint(380, 1000), np.random.randint(6, 40); q = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(q).ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=np.random.randint(12, 46)); pr.paste(Image.new('RGB', (1024, 1024), (46, 34, 22)), (0, 0), q.filter(ImageFilter.GaussianBlur(4)))
    d = ImageDraw.Draw(pr); d.rectangle((660, 20, 1004, 158), fill=(232, 226, 208)); d.rectangle((666, 26, 998, 152), outline=(150, 120, 50), width=5); nm_ = {'aidan': 'AIDAN O'}.get(who, who.upper()); mid(nm_, 34, F(62), (28, 26, 30), 832); mid(X['words'], 110, F(26), (140, 30, 34), 832)
    d.rectangle((676, 205, 983, 471), fill=(206, 176, 120)); d.ellipse((690, 214, 970, 462), outline=(150, 30, 34), width=12); mid('BEST', 262, F(56), (150, 30, 34), 830); mid('BITTER', 322, F(56), (150, 30, 34), 830); pr.resize((768, 768), Image.LANCZOS).save(f'{OUT}/{who}_p.webp', quality=84)
    # ---- out
    PP = np.concatenate(O.P); NN = np.concatenate(O.N); NN /= np.linalg.norm(NN, axis=1, keepdims=True) + 1e-9; UU = np.concatenate(O.U); BB = np.concatenate(O.B); CC = np.concatenate(O.C); II = np.concatenate(O.I); nv = len(PP)
    jt = {'neck': cn.tolist(), 'sh': sh, 'el': el, 'wr': wr, 'waist': [0, hipY + 0.10, hz - 0.02], 'hip': [hx, hc, hz - 0.02], 'knee': [ankX * 0.98, kneeY, kz], 'ank': [ankX, 0.098, at['foot_l'][2]], 'jaw': hinge.tolist(), 'eyes': [e.tolist() for e in eyes], 'mouth': [cx, my, lipz], 'er': er, 'top': float(P[:, 1].max()), 'head': [0, (eyes[0][1] + my) / 2, hz]}
    hdr = json.dumps({'who': who, 'nv': nv, 'ni': int(II.size), 'at': jt}).encode(); hdr += b' ' * (-len(hdr) % 4); body = struct.pack('<I', len(hdr)) + hdr + np.round(np.concatenate([PP, np.zeros((nv, 1))], 1) * 16000).astype('<i2').tobytes() + np.round(np.clip(np.concatenate([NN, np.zeros((nv, 1))], 1), -1, 1) * 127).astype(np.int8).tobytes() + np.round(np.clip(UU, 0, 1) * 65535).astype('<u2').tobytes() + np.clip(BB, 0, 255).astype(np.uint8).tobytes() + np.clip(np.concatenate([CC, np.full((nv, 1), 255)], 1), 0, 255).astype(np.uint8).tobytes() + II.astype('<u4').tobytes()
    open(f'{OUT}/{who}.bin', 'wb').write(gzip.compress(body, 9)); print(who, nv, 'points', II.size // 3, 'triangles', os.path.getsize(f'{OUT}/{who}.bin') // 1024, 'KB', os.path.getsize(f'{OUT}/{who}.webp') // 1024, 'KB', 'mouth', round(mw * 2000), 'mm skin', (sk * 255).round().tolist())
for w in sys.argv[1:] or INFO: make(w)
