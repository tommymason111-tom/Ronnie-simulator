# 5 NIGHTS: THE NEW HANDS AND ARMS (the owner, 2027-01-02: no sausage hands, everybody off the newest models). Off assets/squad/<who>_body.glb; from the neck up they're still off <who>_rig.glb, as approved (the new ones' heads sit a few millimetres over, and the cuts for the mouth and the eyes are measured to a tenth of one). Read for the builder, with what js/bodies.js says of their arms and where each finger's joints are
# A hand's point knows which finger it's on and how far along it is (level: 0 the palm, 1 past the knuckle, 2 past the middle joint, 3 past the last; in between, in the crease), so a finger bends at its own three
# joints and the skin goes half way in each: here (bend), and the same sum live in js/nights/folk.js
import json, math, re, struct, numpy as np
import glb
FING = ('index', 'middle', 'ring', 'little', 'thumb')
def read(who):
    p = f'assets/squad/{who}_body.glb'; m = glb.read(p); b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); m['rig'] = next(nd['extras']['rig'] for nd in j['nodes'] if 'rig' in nd.get('extras', {}))
    s = open('js/bodies.js').read(); i = re.search(r'^  ' + who + r': \{', s, re.M).start(); g = lambda k: [float(x) for x in re.search(k + r': \[(.*?)\]', s[i:i + 600]).group(1).split(',')]; m['arm'] = [g(k) for k in ('sh', 'el', 'wr')]
    m['fid'], m['lev'] = fingers(m); return m
def arm(m, s):      # one side's triangles, from just before the wrist out: points, ways out, picture places
    I = m['I'][(m['P'][m['I']][:, :, 0] * s > m['arm'][2][0] - 0.03).all(1)]; N = m['N'] / np.maximum(1e-6, np.linalg.norm(m['N'], axis=1, keepdims=True)); return np.concatenate([m['P'], N, m['U']], 1)[I]
def dye(m, U):      # its own picture's colour at each of these places (0 to 255)
    from PIL import Image; import io
    if 'px' not in m: m['px'] = np.asarray(Image.open(io.BytesIO(m['pic'])).convert('RGB')).astype(float)
    A = m['px']; return A[np.clip((U[:, 1] % 1 * A.shape[0]).astype(int), 0, A.shape[0] - 1), np.clip((U[:, 0] % 1 * A.shape[1]).astype(int), 0, A.shape[1] - 1)]
def joints(m, side='L'):      # 5 fingers: three joints each, and the line they hinge on (bent round it, they shut)
    H = m['rig']['hands'][side]['made']; out = []
    for f in FING:
        q = H['thumb'] if f == 'thumb' else H['fingers'][f]; out.append([q[k] for k in (('cmc', 'mcp', 'ip') if f == 'thumb' else ('mcp', 'pip', 'dip'))] + [q['fx']])
    return np.array(out, float)
def fingers(m):
    n = len(m['P']); best, lev = np.zeros((n, 5)), np.zeros((n, 5))
    for side in 'LR':
        h = m['rig']['hands'][side]; half = set(h['made']['half'])
        for f, name in enumerate(FING):
            for k in range(3):
                b = h['roles'].get(f'{name}{k}')
                if b is None: continue
                for bone, v in ((b, k + 1), (b + 1, k + 0.5)):
                    if bone != b and bone not in half: continue
                    w = (m['W'] * (m['J'] == bone)).sum(1); best[:, f] += w; lev[:, f] += w * v
    return best.argmax(1), lev.sum(1)      # (between two fingers: the one it's most on, and by then it's hardly moving)
def nails(m, side, hT, hf, hl):      # (their picture has none on their fingers, and close to, in a jump, you look for them: a small shape of its own on each, lying on the fingertip as it is) -> points, ways out, colours, triangles, which finger
    J = joints(m, side); V, F_, LV = hT.reshape(-1, 8), hf.reshape(-1), hl.reshape(-1); h = m['rig']['hands'][side]['made']; out = [[], [], [], [], []]; n0 = 0; NA = 28; RR = (0, 0.35, 0.65, 0.84, 0.94, 1.0, 1.09)
    for f in range(5):
        k = (F_ == f) & (LV > 2.2); tip = np.array((h['thumb'] if f == 4 else h['fingers'][FING[f]])['tip'], float); a = tip - J[f, 2]; a /= np.linalg.norm(a); c = J[f, 3] - a * (J[f, 3] @ a); c /= np.linalg.norm(c); b = -np.cross(c, a); L = lambda q: np.stack([(q - J[f, 2]) @ c, (q - J[f, 2]) @ a, (q - J[f, 2]) @ b], -1)
        T = L(hT[k.reshape(-1, 3).all(1)][:, :, :3]); Q = L(V[k & (LV > 2.6), :3]); end = Q[:, 1].max(); mid = np.median(Q[:, 0]); R = (np.percentile(Q[:, 0], 97) - np.percentile(Q[:, 0], 3)) / 2; hw, ln = R * (0.66 if f < 4 else 0.64), R * (1.42 if f < 4 else 1.30)
        def top(x, y):
            p, q, r = T[:, 0], T[:, 1], T[:, 2]; d = (q[:, 0] - p[:, 0]) * (r[:, 1] - p[:, 1]) - (r[:, 0] - p[:, 0]) * (q[:, 1] - p[:, 1]); d = np.where(np.abs(d) < 1e-12, 1e-12, d); w1 = ((x - p[:, 0]) * (r[:, 1] - p[:, 1]) - (r[:, 0] - p[:, 0]) * (y - p[:, 1])) / d; w2 = ((q[:, 0] - p[:, 0]) * (y - p[:, 1]) - (x - p[:, 0]) * (q[:, 1] - p[:, 1])) / d; g = (w1 > -0.02) & (w2 > -0.02) & (1 - w1 - w2 > -0.02); return ((1 - w1 - w2) * p[:, 2] + w1 * q[:, 2] + w2 * r[:, 2])[g].max() if g.any() else None
        y0 = end - R * 0.42 - ln / 2; px, hh, vv, rr = [], [], [], []
        for r in RR:
            for t in np.arange(NA) / NA * 2 * math.pi: e = 2 / 2.7; x = hw * r * np.sign(math.cos(t)) * abs(math.cos(t)) ** e; y = ln / 2 * r * np.sign(math.sin(t)) * abs(math.sin(t)) ** e; px.append((mid + x, y0 + y)); rr.append(r); vv.append((y / ln + 0.5)); hh.append(top(mid + x, y0 + y))
        px, rr, vv = np.array(px), np.array(rr), np.array(vv); hc = top(mid, y0 - ln * 0.10); sl = (top(mid, y0 - ln * 0.35) - top(mid, y0 + ln * 0.10)) / (ln * 0.45); ux = (px[:, 0] - mid) / hw; flat = hc - sl * (px[:, 1] - y0 + ln * 0.10) - 0.22 * hw * ux ** 2; hh = np.array([fl if v is None else v for v, fl in zip(hh, flat)]); z = np.minimum(np.maximum(hh * 0.6 + flat * 0.4, hh), hh + 0.0007) + 0.00018;      # (a bit flatter than the fingertip, and never far off it)
        z = np.where(rr > 1.01, np.minimum(z, hh) - 0.0005, z); q = J[f, 2] + px[:, :1] * c + px[:, 1:] * a + z[:, None] * b
        I = np.array([x for i in range(len(RR) - 1) for j in range(NA) for x in ((i * NA + j, (i + 1) * NA + j, (i + 1) * NA + (j + 1) % NA), (i * NA + j, (i + 1) * NA + (j + 1) % NA, i * NA + (j + 1) % NA))]); I = I[(I[:, 0] >= NA) | (I[:, 1] != I[:, 2])]; fn = np.cross(q[I[:, 1]] - q[I[:, 0]], q[I[:, 2]] - q[I[:, 0]]); I = I if (fn @ b).sum() > 0 else I[:, ::-1]; fn = np.cross(q[I[:, 1]] - q[I[:, 0]], q[I[:, 2]] - q[I[:, 0]]); N = np.zeros_like(q); [np.add.at(N, I[:, i], fn) for i in range(3)]; N[:NA] = N[:NA].sum(0); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        u = V[k & (LV > 2.5) & (V[:, 3:6] @ b > 0.2), 6:8]; skin = np.median(dye(m, u), 0); sm = lambda p, q_, x: (lambda t_: t_ * t_ * (3 - 2 * t_))(np.clip((x - p) / (q_ - p), 0, 1))[:, None]
        C = np.tile(skin * [1.02, 1.03, 1.03] + [10, 7, 7], (len(q), 1)); mo = sm(0.34, 0.16, np.hypot(ux * 0.6, vv)) * 0.35; C = C * (1 - mo) + np.array([232, 200, 186]) * mo; fe = sm(0.90, 0.95, vv) * 0.6; C = C * (1 - fe) + np.array([228, 206, 186]) * fe; ed = sm(0.95, 1.0, rr) * (1 - fe); C = C * (1 - ed) + skin * 0.80 * ed
        out[0].append(q); out[1].append(N); out[2].append(C); out[3].append(I + n0); out[4].append(np.full(len(q), f)); n0 += len(q)
    return [np.concatenate(o) for o in out]
def turn(P, c, a, t): a = a / np.linalg.norm(a); q = P - c; k, s = np.cos(t)[..., None], np.sin(t)[..., None]; return c + q * k + np.cross(np.broadcast_to(a, q.shape), q) * s + (q @ a)[..., None] * a * (1 - k)
def bend(P, N, fid, lev, J, A, up=None):      # A: 5 x 3 angles; and a fourth and a fifth: the whole finger swung across the palm at its root (round up, out of the back of the hand), and rolled about itself
    P, N = P.copy(), N.copy()
    for f in range(5):
        k = (fid == f) & (lev > 1e-4)
        for i in (2, 1, 0): t = A[f][i] * np.clip(lev[k] - i, 0, 1); P[k] = turn(P[k], J[f, i], J[f, 3], t); N[k] = turn(N[k], np.zeros(3), J[f, 3], t)
        for a, ax in zip(A[f][3:], (up, J[f, 1] - J[f, 0])): t = a * np.clip(lev[k], 0, 1); P[k] = turn(P[k], J[f, 0], ax, t); N[k] = turn(N[k], np.zeros(3), ax, t)
    return P, N
LIM = np.array([[[-0.45, 1.6], [0, 1.9], [0, 1.2], [-0.16, 0.16], [0, 0]]] * 4 + [[[-0.5, 0.9], [-0.2, 1.0], [-0.3, 1.1], [-0.9, 0.9], [-0.9, 0.9]]])
def grasp(P, N, fid, lev, J, up, solid, want, seed=3, n=2600):
    # SHUT ROUND SOMETHING (a card machine, a stick). solid(points): how far off it each is, less than nothing inside it. want(points, finger): how far that finger's pad is from where it ought to be. Each finger's tried every way it goes, and the best of them kept: its pads on the thing, none of it inside, and no harder bent than a hand would be
    rg = np.random.default_rng(seed); out = np.zeros((5, 5)); u = up / np.linalg.norm(up)
    for f in range(5):
        k = (fid == f) & (lev > 1e-3); p, q, l = P[k], N[k], lev[k]; one = np.zeros(len(p), int); Jf = np.repeat(J[f][None], 5, 0); w_ = np.cross(J[f, 3], J[f, 2] - J[f, 1]); inn = q @ (w_ / np.linalg.norm(w_)) > 0.45; pad = [inn & (l > 2.7), inn & (l > 1.35) & (l < 2.1), inn & (l > 0.6) & (l < 1.2)]; lo, hi = LIM[f, :, 0], LIM[f, :, 1]
        def cost(a):
            A = np.zeros((5, 5)); A[0] = a; r, _ = bend(p, q, one, l, Jf, A, up); e = solid(r); c = (np.minimum(e + 0.0004, 0) ** 2).sum() * 4e6 / len(p) * 12
            for w, b in zip((1.0, 0.45, 0.15), pad): c += w * (np.abs(np.partition(e[b], max(0, len(e[b]) // 4))[:max(1, len(e[b]) // 4)]).mean() * 1000) ** 1.3 if b.any() else 0
            return c + want(r[pad[0]], f) + 1.2 * ((a[0] - a[1] * 0.55) ** 2 + (a[2] - a[1] * 0.55) ** 2) * (f < 4) + 0.6 * (a[3] ** 2 * 3 + a[4] ** 2)
        best = (lo + hi) / 2 * 0; cb = cost(best)
        for i in range(n):
            a = rg.uniform(lo, hi) if i < n * 0.35 else np.clip(best + rg.normal(size=5) * (hi - lo) * 0.16 * (1 - i / n) ** 1.5, lo, hi); c = cost(a)
            if c < cb: best, cb = a, c
        out[f] = best; A = np.zeros((5, 5)); A[0] = best; r, _ = bend(p, q, one, l, Jf, A, up); print('  ', FING[f], np.degrees(best).round().astype(int), 'nearest', round(float(solid(r).min()) * 1000, 1), 'mm, pad', round(float(np.median(solid(r[pad[0]]))) * 1000, 1), 'cost', round(float(cb), 2))
    return out
def hand(m, T, s, cut=1):      # T: a hand's triangles (n, 3, 8), cut off at the wrist. Cut: every triangle in four, rounded (close to, in a jump, the new ones' 12 mm flats showed); and where each point is on its fingers -> (T, fid, lev)
    P0 = m['P']; k0 = np.where(P0[:, 0] * s > m['arm'][2][0] - 0.03)[0]; V = T[:, :, :3].reshape(-1, 3); i = np.concatenate([((V[a:a + 2000, None] - P0[k0][None]) ** 2).sum(-1).argmin(1) for a in range(0, len(V), 2000)]); fid, lev = m['fid'][k0][i].reshape(-1, 3), m['lev'][k0][i].reshape(-1, 3)
    # (one way out at each place, whatever the seams in the picture say, or it comes open along them)
    _, iv = np.unique(np.round(V * 40000).astype(np.int64), axis=0, return_inverse=True); iv = iv.reshape(-1); N = T[:, :, 3:6].reshape(-1, 3); q = np.stack([np.bincount(iv, N[:, a]) for a in range(3)], 1); q /= np.linalg.norm(q, axis=1, keepdims=True) + 1e-12; T = T.copy(); T[:, :, 3:6] = q[iv].reshape(-1, 3, 3)
    for _ in range(cut):
        def mid(a, b):      # (half way along an edge, out on the curve its two ends lie on)
            A, B = T[:, a], T[:, b]; M = (A + B) / 2; d = B[:, :3] - A[:, :3]; M[:, :3] += ((d * B[:, 3:6]).sum(1, keepdims=True) * B[:, 3:6] - (d * A[:, 3:6]).sum(1, keepdims=True) * A[:, 3:6]) * 0.125; M[:, 3:6] /= np.linalg.norm(M[:, 3:6], axis=1, keepdims=True) + 1e-12; k = lev[:, a] >= lev[:, b]; return M, np.where(k, fid[:, a], fid[:, b]), (lev[:, a] + lev[:, b]) / 2
        a, b, c = [(T[:, i], fid[:, i], lev[:, i]) for i in range(3)]; ab, bc, ca = mid(0, 1), mid(1, 2), mid(2, 0); new = [np.stack([np.concatenate([q[i][e] for q in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))]) for i in range(3)], 1) for e in range(3)]; T, fid, lev = new
    return T, fid, lev
def weld(P, N):      # (one way out at each place again)
    _, iv = np.unique(np.round(P * 40000).astype(np.int64), axis=0, return_inverse=True); iv = iv.reshape(-1); q = np.stack([np.bincount(iv, N[:, a]) for a in range(3)], 1); return (q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-12))[iv]
def closed(m, side, solid, want, n=2600):      # a hand shut round something (or laid flat on it), for good -> what puts any of its points where they go
    w = np.array(m['rig']['hands'][side]['frame']['wrist']); d = np.array(m['rig']['hands'][side]['frame']['palm'], float); k = (m['P'][:, 0] - w[0]) * np.sign(w[0]) > 0; J = joints(m, side); A = grasp(m['P'][k], m['N'][k], m['fid'][k], m['lev'][k], J, -d, solid, want, n=n)
    def go(P, N, fid, lev):
        q, N = bend(P, N, fid, lev, J, A, -d)
        for _ in range(12):      # (what's left in it, a millimetre or two of soft skin, lies flat against it)
            e = solid(q); k = e < 0.0003
            if not k.any(): break
            g = np.stack([(solid(q[k] + np.eye(3)[i] * 1e-4) - solid(q[k] - np.eye(3)[i] * 1e-4)) / 2e-4 for i in range(3)], -1); q[k] += g * (0.0005 - e[k])[:, None]
        return q, weld(q, N)
    return go
code = lambda fid, lev: np.where(lev > 1e-3, fid * 4 + np.clip(lev, 0, 3), 0) * 1600      # (both in one number: js/nights/folk.js fin)
