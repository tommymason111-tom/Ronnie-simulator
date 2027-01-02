# A NEW BODY'S HANDS, OPEN, AT REST AND IN A FIST: python3 fist.py <folder made by body.py> [--pic]  ->  the shapes, into <folder>/body.json (and a picture, fist_<S>.jpg). `--solve [L|R]`: works the fist out again (45 s) and prints its angles
# The owner, 31 December 2026: "for the middle fingers the other fingers should bend back properly and tuck in more but not overlap". Every finger is closed on its own skin: the
# middle joint as far as a real one goes, the end joint tucked, the knuckle on until the fingertip presses into the palm by about a millimetre (skin gives that much); then
# they're brought side by side until they touch; then the thumb's laid over the first two (or over the first alone while the middle one's up). Inside or outside is worked out
# exactly (how much of the sky round a point the other's skin covers). Angles are real ones, from straight.
import sys, json, struct, numpy as np, time
from scipy.spatial import cKDTree
from scipy.optimize import minimize
DIG = ('thumb', 'index', 'middle', 'ring', 'little'); R_ = np.pi / 180
def unit(v): return v / np.linalg.norm(v)
def qa(ax, a): ax = np.asarray(ax, float); return np.r_[ax / np.linalg.norm(ax) * np.sin(a / 2), np.cos(a / 2)]
def qm(a, b): x, y, z, w = a; X, Y, Z, W = b; return np.array([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z])
def mat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def quat(M):
    t = np.trace(M)
    if t > 0: w = np.sqrt(1 + t) / 2; return np.array([M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1], 4 * w * w]) / (4 * w)
    i = int(np.argmax(np.diag(M))); j, k = (i + 1) % 3, (i + 2) % 3; r = np.sqrt(1 + M[i, i] - M[j, j] - M[k, k]); q = np.zeros(4); q[i] = r / 2; q[j] = (M[j, i] + M[i, j]) / (2 * r); q[k] = (M[k, i] + M[i, k]) / (2 * r); q[3] = (M[k, j] - M[j, k]) / (2 * r); return q if q[3] >= 0 else -q
def half(q): q = q if q[3] >= 0 else -q; h = q + [0, 0, 0, 1]; return h / np.linalg.norm(h)
class Hand:
    def __init__(s, d, S):
        b = open(d + '/game.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; pr = g['meshes'][0]['primitives'][0]
        def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'VEC2': 2}[a['type']]; return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
        P, Jo, W, F = acc(pr['attributes']['POSITION']).astype(float), acc(pr['attributes']['JOINTS_0']).astype(int), acc(pr['attributes']['WEIGHTS_0']).astype(float), acc(pr['indices']).reshape(-1, 3); W = W / W.sum(1, keepdims=True)
        J = json.load(open(d + '/body.json')); h = s.h = J['hands'][S]; fr = s.fr = J['found'][S]['frame']; roles = J['found'][S]['roles']; a, e = h['v']; s.P, s.HL = P[a:e], h['HL']; F = F[(F >= a).all(1) & (F < e).all(1)] - a
        part = {}; [part.update({roles[f'{k}{q}']: 1 + d_ * 3 + q, h['half'][d_ * 3 + q]: 16 + d_ * 3 + q}) for d_, k in enumerate(DIG) for q in range(3)]
        s.W = np.zeros((e - a, 31)); np.add.at(s.W, (np.arange(e - a)[:, None], np.vectorize(lambda j: part.get(j, 0))(Jo[a:e])), W[a:e]); s.F = F
        th = h['thumb']; s.piv = [[np.array(th[k]) for k in ('cmc', 'mcp', 'ip')]] + [[np.array(h['fingers'][k][q]) for q in ('mcp', 'pip', 'dip')] for k in DIG[1:]]; s.ax = [np.array(th['fx'])] + [np.array(h['fingers'][k]['fx']) for k in DIG[1:]]; s.tip = [np.array(th['tip'])] + [np.array(h['fingers'][k]['tip']) for k in DIG[1:]]
        s.palm, s.along, s.across = (np.array(fr[k], float) for k in ('palm', 'along', 'across')); s.wr = np.array(fr['wrist'])
        s.own = []; s.t = np.full(len(s.P), -9.)
        for d_ in range(5): w = s.W[:, [1 + d_ * 3, 2 + d_ * 3, 3 + d_ * 3, 16 + d_ * 3, 17 + d_ * 3, 18 + d_ * 3]].sum(1); o = np.where(w > .55)[0]; p0, p1 = s.piv[d_][0], s.piv[d_][1]; s.t[o] = (s.P[o] - p0) @ (p1 - p0) / ((p1 - p0) @ (p1 - p0)); s.own.append(o)
        s.pal = np.where(s.W[:, 0] > .6)[0]; lab = np.full(len(s.P), -1); lab[s.pal] = 9; [lab.__setitem__(o, i) for i, o in enumerate(s.own)]; s.lab = lab; s.faces = lambda k, lo: F[(lab[F] == k).all(1) & ((s.t[F] > lo).all(1) if k != 9 else True)]
        s.FF = {(k, lo): s.faces(k, lo) for k in (0, 1, 2, 3, 4, 9) for lo in (.35, .75)}; s.fine = {}
        x = unit(s.along); y = unit(s.across - x * (s.across @ x)); s.B = np.stack([x, y, unit(s.palm)], 1); s.seg = []
        for d_ in range(5): p = [s.B.T @ (v - s.wr) for v in (*s.piv[d_], s.tip[d_])]; s.seg.append([unit(p[k + 1] - p[k]) for k in range(3)])
    def turns(s, d, x):
        """a digit from its joints' real angles, degrees from straight, as the relaxed hand's file has them (tools/studio/walk/wear.py). A finger: (knuckle, middle, end, spread, turn); the thumb: (out, forward, turn, knuckle, end)"""
        z3 = np.array([0, 0, 1.]); fr = lambda a: np.stack([unit(a), np.cross(unit(z3 - (z3 @ unit(a)) * unit(a)), unit(a)), unit(z3 - (z3 @ unit(a)) * unit(a))], 1); ax = lambda k, a: mat(qa(np.eye(3)[k], a * R_)); flex = lambda a: ax(1, -a)
        if d: R = ax(2, x[3]) @ ax(0, x[4]) @ flex(x[0]); bend = x[1:3]
        else: R = ax(2, x[0]) @ flex(x[1]) @ ax(0, x[2]); bend = x[3:5]
        C, last = [], np.eye(3)
        for k in range(3):
            if k: R = R @ flex(bend[k - 1])
            if d: D = R @ fr(s.seg[d][k]).T
            else: a = unit(last @ s.seg[0][k]); t = R[:, 0]; v = np.cross(a, t); c = a @ t; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); D = (np.eye(3) + K + K @ K / (1 + c)) @ last
            last = D; C.append(s.B @ D @ s.B.T)
        return [quat(C[0]), quat(C[0].T @ C[1]), quat(C[1].T @ C[2])]
    def pose(s, Q):
        """the hand's points with each digit's three turns Q[d]; dual quaternions, as page.js draws them"""
        D = np.zeros((31, 8)); D[0] = [0, 0, 0, 1, 0, 0, 0, 0]
        def dq(q, t): x, y, z, w = q; X, Y, Z = t; return np.r_[q, .5 * np.array([X * w + Y * z - Z * y, -X * z + Y * w + Z * x, X * y - Y * x + Z * w, -(X * x + Y * y + Z * z)])]
        for d in range(5):
            G, T = np.array([0, 0, 0, 1.]), np.zeros(3)      # (so far: x -> G x + T)
            for k in range(3): p = s.piv[d][k]; at = mat(G) @ p + T; h = qm(G, half(Q[d][k])); D[16 + d * 3 + k] = dq(h, at - mat(h) @ p); G = qm(G, Q[d][k]); T = at - mat(G) @ p; D[1 + d * 3 + k] = dq(G, T)
        top = s.W.argmax(1); sg = np.sign((D[:, :4] @ D[top, :4].T).T); sg[sg == 0] = 1; B = (s.W * sg) @ D; B /= np.linalg.norm(B[:, :4], axis=1, keepdims=True); v, w, e, ew = B[:, :3], B[:, 3:4], B[:, 4:7], B[:, 7:]; P = s.P
        return P + 2 * np.cross(v, np.cross(v, P) + w * P) + 2 * (w * e - ew * v + np.cross(v, e))
    def bone(s, Q, d, k, p):
        G, T = np.array([0, 0, 0, 1.]), np.zeros(3)
        for i in range(k + 1): c = s.piv[d][i]; at = mat(G) @ c + T; G = qm(G, Q[d][i]); T = at - mat(G) @ c
        return mat(G) @ p + T, mat(G)
    def into(s, P, a, b, lo=None):
        """how deep a's skin is inside b's, mm (minus: how far off)"""
        F = s.FF[b, .35 if 0 in (a, b) else .75]; v = s.own[a]; v = P[v[s.t[v] > (.75 if a else .9)]]; q = P[F]; c = np.concatenate([q.mean(1), q[:, 0] * .6 + q[:, 1] * .2 + q[:, 2] * .2, q[:, 1] * .6 + q[:, 2] * .2 + q[:, 0] * .2, q[:, 2] * .6 + q[:, 0] * .2 + q[:, 1] * .2]); d, _ = cKDTree(c).query(v); m = -d.min(); k = np.where(d < .009)[0]
        if len(k):
            A_ = q[None] - v[k][:, None, None]; l = np.linalg.norm(A_, axis=3); A, B, C = A_[:, :, 0], A_[:, :, 1], A_[:, :, 2]; det = (A * np.cross(B, C)).sum(2); den = l.prod(2) + (A * B).sum(2) * l[:, :, 2] + (B * C).sum(2) * l[:, :, 0] + (C * A).sum(2) * l[:, :, 1]; g = np.abs(2 * np.arctan2(det, den).sum(1) / (4 * np.pi)) > .5
            if g.any(): m = d[k][g].max()
        return 1000 * m
PRESS = 3.2      # (mm a fingertip goes into the palm's skin: it gives, and the finger hides it)
SIDE = [None, (2, -2.7), (.5, -.8), (-2.5, -1.2), (-3, -6)]      # (each finger's spread and turn in a fist: the owner's approved finger film, tools/studio/fingers)
OPEN = [None, (0, 3, 2, 4, 2), (0, 3, 2, 0, 0), (0, 3, 2, -4, -4), (0, 3, 2, -9, -9)]      # (straight, side by side: the same film's)
def fingers(h, say):
    I = [np.array([0, 0, 0, 1.])] * 3; X = [None] * 5; t0 = time.time()
    for d in range(1, 5):
        for m, e in ((104, 76), (102, 72), (100, 68), (98, 64), (96, 60), (94, 56)):
            def dep(k): q = [list(I) for _ in range(5)]; q[d] = h.turns(d, (k, m, e, *SIDE[d])); return h.into(h.pose(q), d, 9)
            lo, hi = 66., 88.
            if dep(88.) < PRESS: lo = 88.
            else:
                for _ in range(5): k = (lo + hi) / 2; lo, hi = (k, hi) if dep(k) < PRESS else (lo, k)
            if lo > 80: break
        X[d] = [lo, m, e, *SIDE[d]]
    say('alone', [[round(v) for v in x] for x in X[1:]], round(time.time() - t0, 1))
    # closed alike, as a real fist's are (half its own, half its neighbours')
    Y = np.array([x[:3] for x in X[1:]]); Z = np.array([Y[d] * .5 + np.mean([Y[k] for k in (d - 1, d + 1) if 0 <= k < 4], axis=0) * .5 for d in range(4)]); X = [None] + [[*z, *SIDE[d + 1]] for d, z in enumerate(Z)]
    def gap(d, ref, a, b): q = [list(I) for _ in range(5)]; q[d] = h.turns(d, (*X[d][:3], a, b)); q[ref] = h.turns(ref, X[ref]); P = h.pose(q); return max(h.into(P, d, ref), h.into(P, ref, d))
    # side by side: out from the middle finger, each spread and turned a little until it just touches the next
    for d, ref in ((1, 2), (3, 2), (4, 3)):
        f = lambda u: (lambda g: (g - .6 if g > .6 else (.2 - g) * .5 if g < .2 else 0))(gap(d, ref, u[0], u[1])) ** 2 + .03 * ((u[0] - SIDE[d][0]) ** 2 + (u[1] - SIDE[d][1]) ** 2 * .5); b = minimize(f, SIDE[d], method='Nelder-Mead', options=dict(maxfev=40, xatol=.2, fatol=.02, initial_simplex=np.array([SIDE[d], (SIDE[d][0] + 3, SIDE[d][1]), (SIDE[d][0], SIDE[d][1] + 5)], float))); X[d][3:] = [float(v) for v in b.x]; say(DIG[d], 'to', DIG[ref], 'spread, turn', np.round(b.x, 1).tolist(), 'in by', round(float(gap(d, ref, *b.x)), 1), 'mm')
    say('fingers', [[round(v) for v in x] for x in X[1:]], round(time.time() - t0, 1)); return X
def thumb(h, X, name, say):
    """the thumb over the fingers: its last bone across the backs of their middle bones, its pad on them; first by its bones, then by its skin. Kept inside a real thumb's limits (tools/rig/limits.json)"""
    t0 = time.time(); q = [[np.array([0, 0, 0, 1.])] * 3] + [h.turns(d, X[d]) for d in range(1, 5)]
    if name == 'index': q[2] = h.turns(2, OPEN[2])      # (the middle one up)
    on = ((1, .55), (2, .45)) if name == 'across' else ((1, 1.),); L = h.tip[0] - h.piv[0][2]; aim, face = np.zeros(3), np.zeros(3)
    for d, w in on: e = h.piv[d][2] - h.piv[d][1]; at, G = h.bone(q, d, 1, h.piv[d][1] + e * .5); bk = unit(np.cross(unit(G @ e), h.across)); bk *= np.sign(bk @ h.palm); aim += w * at; face += w * bk
    face = unit(face); aim = aim + face * (h.h['fingers']['index']['r'] + h.h['thumb']['r'] * 1.0); go = -h.across + .45 * h.along; go = unit(go - face * (go @ face)); lo, hi = np.array([5, 0, 40, 0, 5.]), np.array([60, 45, 140, 58, 76.]); padB = unit(np.array(h.h['thumb']['pad']))
    def geo(u): q[0] = h.turns(0, u); at, G = h.bone(q, 0, 2, h.piv[0][2] + L * .55); return 1000 * np.linalg.norm(at - aim), float((G @ padB) @ -face), float(unit(G @ L) @ go)
    def c0(u): off, p, g = geo(u); return .06 * off ** 2 + 10 * (1 - p) + 5 * (1 - g) + .02 * (np.maximum(0, u - hi) ** 2 + np.maximum(0, lo - u) ** 2).sum()
    rng = np.random.default_rng(1); best = min((minimize(c0, lo + (hi - lo) * rng.random(5), method='Nelder-Mead', options=dict(maxfev=400)) for _ in range(10)), key=lambda b: b.fun); off, p, g = geo(best.x); say(name, 'by its bones', round(best.fun, 1), 'off', round(off, 1), 'mm, pad', round(p, 2), 'way', round(g, 2), np.round(best.x).tolist(), round(time.time() - t0, 1))
    def skin(u): q[0] = h.turns(0, u); P = h.pose(q); return {o: max(h.into(P, 0, o), h.into(P, o, 0)) for o in (1, 2, 3)}
    def c1(u): t = skin(u); return c0(u) + 2 * sum(max(0, v - 1.4) ** 2 for v in t.values()) + .6 * max(0, -max(t.values()) + .1) ** 2
    b = minimize(c1, best.x, method='Nelder-Mead', options=dict(maxfev=130, xatol=.3, fatol=.02, initial_simplex=np.array([best.x] + [best.x + np.eye(5)[i] * 8 for i in range(5)]))); off, p, g = geo(b.x); say(name, 'by its skin', round(b.fun, 1), {DIG[k]: round(float(v), 1) for k, v in skin(b.x).items()}, 'off', round(off, 1), 'mm, pad', round(p, 2), 'way', round(g, 2), np.round(b.x).tolist(), round(time.time() - t0, 1)); q[0] = h.turns(0, b.x); return q, b.x
def picture(h, qs, out, W=300):
    """each pose from five sides, drawn here (a second or two): the thumb's side, the front of the fingers, the little finger's side, the palm from the tips, the back"""
    from PIL import Image; rows = []; U, A, N = unit(h.along), unit(h.across - h.along * (h.across @ h.along)), None; N = np.cross(U, A); N *= np.sign(N @ h.palm)
    for q in qs:
        P = h.pose(q); row = []
        for d in (A, unit(N * 1. + A * .25), -A, unit(U + N * .55), unit(A * .8 + N * .8 - U * .1), -N):
            z = d; up = unit(U - z * (U @ z)) if abs(U @ z) < .9 else unit(-N - z * (-N @ z)); x = np.cross(up, z); c = h.piv[2][0] + N * .02 - U * .012; S = W / .165; V = np.stack([(P - c) @ x * S + W / 2, W / 2 - (P - c) @ up * S, (P - c) @ z], 1); T = V[h.F]; n = np.cross(P[h.F][:, 1] - P[h.F][:, 0], P[h.F][:, 2] - P[h.F][:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); vn = np.zeros_like(P); [np.add.at(vn, h.F[:, k], n) for k in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9); lit = unit(z + up * .7 - x * .5); sh = np.clip(vn @ lit, 0, 1) * .75 + .25; im = np.full((W, W, 3), 255.); zb = np.full((W, W), -9.)
            for t, f in zip(T, h.F):
                a, b = np.floor(t[:, :2].min(0)).astype(int), np.ceil(t[:, :2].max(0)).astype(int); a = np.maximum(a, 0); b = np.minimum(b, W - 1)
                if (a > b).any(): continue
                X_, Y_ = np.meshgrid(np.arange(a[0], b[0] + 1), np.arange(a[1], b[1] + 1)); de = (t[1, 1] - t[2, 1]) * (t[0, 0] - t[2, 0]) + (t[2, 0] - t[1, 0]) * (t[0, 1] - t[2, 1])
                if abs(de) < 1e-9: continue
                l0 = ((t[1, 1] - t[2, 1]) * (X_ - t[2, 0]) + (t[2, 0] - t[1, 0]) * (Y_ - t[2, 1])) / de; l1 = ((t[2, 1] - t[0, 1]) * (X_ - t[2, 0]) + (t[0, 0] - t[2, 0]) * (Y_ - t[2, 1])) / de; l2 = 1 - l0 - l1; Z = l0 * t[0, 2] + l1 * t[1, 2] + l2 * t[2, 2]; k = (l0 >= -.001) & (l1 >= -.001) & (l2 >= -.001) & (Z > zb[a[1]:b[1] + 1, a[0]:b[0] + 1])
                s_ = l0 * sh[f[0]] + l1 * sh[f[1]] + l2 * sh[f[2]]; zb[a[1]:b[1] + 1, a[0]:b[0] + 1][k] = Z[k]; im[a[1]:b[1] + 1, a[0]:b[0] + 1][k] = (s_[:, :, None] * [226, 172, 148])[k]
            row.append(im)
        rows.append(np.concatenate(row, 1))
    Image.fromarray(np.concatenate(rows).clip(0, 255).astype(np.uint8)).save(out, quality=92)
def solve(h, say=print, pic=None):
    X = fingers(h, say); two = [thumb(h, X, k, say) for k in ('across', 'index')]; P = h.pose(two[0][0]); say('fist', {f'{DIG[a]}>{DIG[b] if b < 9 else "palm"}': round(float(h.into(P, a, b)), 1) for a in range(1, 5) for b in (1, 2, 3, 4, 9) if a != b and h.into(P, a, b) > -.4})
    rest = [[np.array(x) for x in q] for q in h.h['relax']]; op = [h.turns(0, (45, 15, 78, 5, 5))] + [h.turns(d, OPEN[d]) for d in range(1, 5)]
    if pic: picture(h, [two[0][0], two[1][0], rest, op], pic)
    f = lambda q: [np.round(x, 5).tolist() for x in q]; return dict(real=[[round(float(v), 1) for v in x] for x in X[1:]], thumbs={k: np.round(x, 1).tolist() for k, (_, x) in zip(('across', 'index'), two)}, open=[f(q) for q in op], rest=[f(q) for q in rest], fist=[f(q) for q in two[0][0]], over=f(two[1][0][0]))
# What it came to on Ronnie's new hand (31 December 2026), in angles that fit any hand of the same make (tools/rig/body/hands.py: everybody's), so nobody else needs it worked out again
FIST = [None, (90, 112, 84, 2.1, -3.3), (89, 110, 80, .5, -.8), (90, 108, 78, -2.6, -1.2), (90, 107, 76, -3, -6)]; ACROSS, OVER, WAIT, THUMB = (49, 43, 59, 45, 67), (52, 44, 58, 40, 62), (58, 24, 66, 12, 20), (45, 15, 78, 5, 5)      # (coiled tighter than --solve's: with the tips only resting on the palm you could see daylight through the curl from the side; this has none, `daylight.py`) (the thumb: over the first two; over the first while the middle one's up; out of the way while they close; on an open hand)
def keys(d, S):
    """the five shapes the game goes between, each a digit's three turns [x, y, z, w]: open (straight, side by side), rest (the relaxed hand the owner approved), fist; and the thumb's `over` and `wait`"""
    h = Hand(d, S); f = lambda q: [np.round(x, 5).tolist() for x in q]; fg = [h.turns(k, FIST[k]) for k in range(1, 5)]
    def clear(x, up):      # (the same angles on thicker fingers put the thumb into the first one: it comes out and opens a little at a time until it only presses on it)
        best = None
        for n in range(7):
            y = np.array(x, float) + n * np.array([2.5, 0, -1, -1.5, -3]); q = [h.turns(0, y), *fg]; q[2] = h.turns(2, OPEN[2]) if up else q[2]; P = h.pose(q); v = max(h.into(P, 0, k) for k in (1, 2)); best = min(best or (99, 0), (v, tuple(y)))
            if v < 3: break
        return best[1] if v >= 3 else tuple(y)
    AC, OV = clear(ACROSS, False), clear(OVER, True); return h, dict(open=[f(h.turns(0, THUMB))] + [f(h.turns(k, OPEN[k])) for k in range(1, 5)], rest=h.h['relax'], fist=[f(h.turns(0, AC))] + [f(h.turns(k, FIST[k])) for k in range(1, 5)], over=f(h.turns(0, OV)), wait=f(h.turns(0, WAIT)))
if __name__ == '__main__':
    d = sys.argv[1]
    if '--solve' in sys.argv:
        S = 'L' if 'L' in sys.argv[2:] else 'R'; print(json.dumps(solve(Hand(d, S), pic=f'{d}/fist_{S}.jpg'))[:400]); sys.exit()
    J = json.load(open(d + '/body.json'))
    for S in 'LR':
        h, k = keys(d, S); J['hands'][S]['keys'] = k; A = lambda q: [np.array(x) for x in q]; Q = [A(x) for x in k['fist']]; up = [A(k['over']), Q[1], A(k['open'][2]), Q[3], Q[4]]; P, P2 = h.pose(Q), h.pose(up); print(S, 'a fist, mm in:', {f'{DIG[a]}>{DIG[b] if b < 9 else "palm"}': round(float(h.into(P, a, b)), 1) for a in range(5) for b in (0, 1, 2, 3, 4, 9) if a != b and (a, b) != (0, 9) and h.into(P, a, b) > .3}, '| thumb over', round(max(float(h.into(P2, 0, 1)), float(h.into(P2, 1, 0))), 1))
        if '--pic' in sys.argv: picture(h, [Q, up, [A(x) for x in k['rest']], [A(x) for x in k['open']]], f'{d}/fist_{S}.jpg', 220)
    json.dump(J, open(d + '/body.json', 'w'))
