# THE FOUR MOVEMENTS, made from recorded people: the stand, the walk (a loop), the first steps, the last steps. In turns and leg lengths, so they fit anybody (fit.py).
#   python3 tracks.py <folder with 07_01.bvh, 82_08.bvh and 16_33.bvh> <out.npz>
import sys, numpy as np
from take import *
FPS, N = 60, 62                                  # a stride: 62 pictures at 60 a second (31 at 30): 116 steps a minute
PART = ('pelvis', 'chest', 'head'); LIMB = tuple(k + s for k in ('uArm', 'lArm') for s in 'LR')
MIR = np.diag([-1., 1, 1])
def mean_rot(M): u, _, v = np.linalg.svd(M.mean(0)); return u @ v
def mix(A, B, w):
    """turns (n x 3 x 3) part way from A to B"""
    w = np.broadcast_to(np.asarray(w, float), (len(A),)); d = Ro.from_matrix(np.swapaxes(A, 1, 2) @ B).as_rotvec(); return A @ Ro.from_rotvec(d * w[:, None]).as_matrix()
def part_of(R, k): return Ro.from_rotvec(Ro.from_matrix(R).as_rotvec() * k).as_matrix()
def ease(t): t = np.clip(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def ypr(y, p, r): return Ro.from_euler('YXZ', np.stack(np.broadcast_arrays(np.asarray(y, float), p, r), -1), degrees=True).as_matrix()
def at(x, i):
    """x at fractional places i (turns are made square again)"""
    i = np.asarray(i, float); a = np.clip(np.floor(i).astype(int), 0, len(x) - 2); f = np.clip(i - a, 0, 1).reshape(-1, *[1] * (x.ndim - 1)); y = x[a] * (1 - f) + x[a + 1] * f
    if x.ndim == 3: u, _, v = np.linalg.svd(y); return u @ v
    return unit(y) if x.ndim == 2 and x.shape[1] == 3 and np.allclose(np.linalg.norm(x, axis=1), 1, atol=1e-3) else y
def flat(t, s, lo, hi):
    """how a foot reads when it's flat: its tip and its height"""
    return np.median(t['pitch' + s][lo:hi]), np.median(t['ank' + s][lo:hi, 1])
def pack(t, f, leg=1.):
    """a take as channels: turns, the hips' place, each ankle from the hips"""
    c = {k: t[k] for k in PART + LIMB}; c['hip'] = t['hip'] / leg
    for s in 'LR': c['ank' + s] = np.stack([(t['ank' + s] - t['hip'])[:, 0], t['ank' + s][:, 1] - f[s][1], (t['ank' + s] - t['hip'])[:, 2]], 1) / leg; c['pitch' + s] = t['pitch' + s] - f[s][0]; c['yaw' + s] = t['yaw' + s]
    return c
# ---------------------------------------------------------------- the walk
def walk(src):
    t = take(src + '/07_01.bvh'); a, T = 27, 65; c = pack(t, {s: flat(t, s, *((36, 52) if s == 'L' else (68, 84))) for s in 'LR'}); go = np.polyfit(np.arange(t['n']), t['hip'][:, 2], 1)[0]; pace = (t['hip'][a + T, 2] - t['hip'][a, 2]); c['hip'] = c['hip'] - np.outer(np.arange(t['n']) - a, [0, 0, pace / T]) - [0, 0, t['hip'][a, 2]]; ph = np.arange(N) / N; w = ease((ph - .62) / .38); o = {}
    for k, x in c.items():      # (one stride, its end led into the stride before so it goes round with no join)
        i = a + ph * T; A, B = at(x, i), at(x, np.maximum(0, i - T)); o[k] = mix(A, B, w) if x.ndim == 3 else (A * (1 - w.reshape(-1, *[1] * (A.ndim - 1))) + B * w.reshape(-1, *[1] * (A.ndim - 1))); o[k] = unit(o[k]) if k in LIMB else o[k]
    o['hip'][:, 0] -= o['hip'][:, 0].mean(); o['hip'][:, 2] -= o['hip'][:, 2].mean(); h = N // 2; E = .36; r = {}      # (E: how far each side goes to meet the other: .5 would make them the same)
    for k, x in o.items():
        m = k[:-1] + ('R' if k[-1] == 'L' else 'L') if k[-1] in 'LR' else k; y = np.roll(o[m], h, axis=0); y = MIR @ y @ MIR if x.ndim == 3 else y * [-1, 1, 1] if x.ndim == 2 else y; r[k] = mix(x, y, E) if x.ndim == 3 else unit(x * (1 - E) + y * E) if k in LIMB else x * (1 - E) + y * E
    o = r; stride = pace; e = {k: tilt(o[k]) for k in PART}
    for s in 'LR': v = o['pitch' + s]; o['pitch' + s] = np.where(v > 0, v * .78, v)      # (the recorded shoe's toes come up more than the foot in it)
    # (what the recording's own bones add: a lean and a tilted head that are the skeleton's, not the walk's, taken out. The head is held by the neck: a part of its turns only)
    y, p, q = e['pelvis'].T; o['pelvis'] = ypr(y - y.mean(), 3. + (p - p.mean()), (q - q.mean()) * .85); y, p, q = e['chest'].T; o['chest'] = ypr(y - y.mean(), 2.5 + (p - p.mean()), q - q.mean()); y, p, q = e['head'].T; cut = lambda v: v - v.mean(); o['head'] = ypr(cut(y) * .35, 1. + cut(p) * .25, cut(q) * .35)
    return o, stride
ON1, ON2 = 34 / N, 1 + 3 / N                     # the moments one movement hands over to another: just after the right lands, just after the left lands
def tile(o, stride, ph):
    """the loop at phases ph (strides gone by)"""
    ph = np.asarray(ph, float); x2 = {k: np.concatenate([x, x[:1]]) for k, x in o.items()}; r = {k: at(x, (ph % 1) * N) for k, x in x2.items()}; r['hip'] = r['hip'] + np.outer(ph * stride, FW); return r
DOWN, OFF, WIDE, BACK = .040, .645, 1.42, .024                # when in the stride a foot lands and leaves (its own stride: the right's is half a stride later), and how much wider than recorded he walks, and the hips that much further back over his feet
OUT = 6.                                         # feet turned out, walking
def plants(o, stride, off=0., k0=-3, k1=6):
    """where the loop's feet come down: [(phase down, phase off, across, along, turned out)] per foot"""
    r = {}
    for s in 'LR':
        i = (np.arange(int(.14 * N), int(.38 * N)) + (0 if s == 'L' else N // 2)) % N; j = np.arange(int(.14 * N), int(.38 * N)); h = 0 if s == 'L' else .5; x = (o['hip'][i, 0] + o['ank' + s][i, 0]).mean() * WIDE; z = (o['hip'][i, 2] + o['ank' + s][i, 2] + (j / N + h) * stride).mean(); y = OUT + o['yaw' + s][i].mean() * .5; r[s] = [(k + h + DOWN, k + h + OFF, x, z + BACK + k * stride + off, y) for k in range(k0, k1)]
    return r
def lift(D, up): return unit(np.einsum('ij,nj->ni', up, D))
def arms_out(c, up=3.5, fore=2.):
    for s, q in (('L', 1), ('R', -1)): c['uArm' + s] = unit(c['uArm' + s] @ axis('Z', q * up).T); c['lArm' + s] = unit(c['lArm' + s] @ axis('Z', q * fore).T)
    return c
# ---------------------------------------------------------------- standing, and the first steps out of it: one recording, so they're one movement
STILL = dict(pelvis=(0, 1., 2.0), chest=(0, -.5, -1.4), head=(1.5, .5, 0))      # yaw, forward, left side up
HANG = dict(L=(8.5, -1., 3., 12.), R=(9., 2., 3.5, 17.))                        # upper arm out and forward, forearm out and forward
FEET = dict(L=(.150, 0., 13.), R=(-.150, .055, 17.))                            # across, along (leg lengths), turned out
LEAN, HIGH, LOW = .30, .988, .967                                               # weight on his left leg (0 the middle, 1 all of it); how high the hips are, standing and (the middle of it) walking
def hang(out, fw, q): return unit(np.array([q * np.tan(np.radians(out)), -1, np.tan(np.radians(fw))]))
def settle(t, quiet, gain=dict(pelvis=.8, chest=.5, head=.3)):
    """a take's turns and arms, moved so its quiet moments are the stand above"""
    c = {}
    for k in PART: m = mean_rot(t[k][quiet]); c[k] = part_of(t[k] @ m.T, gain[k]) @ ypr(*STILL[k])[None] if k != 'x' else 0
    for s, q in (('L', 1), ('R', -1)):
        a, f, b, g = HANG[s]; c['uArm' + s] = lift(t['uArm' + s], between(t['uArm' + s][quiet].mean(0), hang(a, f, q))); c['lArm' + s] = lift(t['lArm' + s], between(t['lArm' + s][quiet].mean(0), hang(b, g, q)))
    return c
from scipy.interpolate import PchipInterpolator as Pchip
def join(A, B, w):
    """channels A led into channels B"""
    r = {}
    for k in A: v = w.reshape(-1, *[1] * (A[k].ndim - 1)); r[k] = mix(A[k], B[k], w) if A[k].ndim == 3 else unit(A[k] * (1 - v) + B[k] * v) if k in LIMB else A[k] * (1 - v) + B[k] * v
    return r
def stand_and_start(src, o, stride):
    t = take(src + '/82_08.bvh', (560, 760)); q = slice(12, 480); f = {s: flat(t, s, 100, 480) for s in 'LR'}; leg = np.mean([np.linalg.norm((t['ank' + s] - t['hipj' + s])[q], axis=1).mean() for s in 'LR']) / .996; c = pack(t, f, leg); c.update(settle(t, q)); mid = ((t['ankL'] + t['ankR'])[q].mean(0) / 2) / leg; h = c['hip'] - mid * [1, 0, 1]; wide = (FEET['L'][0] - FEET['R'][0]) / ((t['ankL'] - t['ankR'])[q, 0].mean() / leg); x0 = h[q, 0].mean(); h[:, 0] = (h[:, 0] - x0) * wide * .9 + LEAN * FEET['L'][0] * .8
    h[:, 2] = h[:, 2] - h[q, 2].mean() + FEET['R'][1] / 2 + .035; h[:, 1] = h[:, 1] - h[q, 1].mean() + HIGH; c['hip'] = h      # (the middle of the hips a little ahead of the ankles: over the middle of the feet)
    M, X, E = 480, 100, 492; k = np.arange(M); keep = E + 8 * (1 - np.exp(-k / 8.)); st = join({a: at(x, keep) for a, x in c.items()}, {a: at(x, E - M + k) for a, x in c.items()}, ease(k / X)); g = np.full(M, HIGH); st['hip'][:, 1] = g
    for s in 'LR': a, b, y = FEET[s]; st['stands' + s] = [(-1e6, 1e6, a, b, y)]; st['ank' + s] = np.array([a, 0, b]) - st['hip'] * [1, 0, 1]; st['pitch' + s] = np.zeros(M); st['yaw' + s] = np.full(M, y)
    st['breath'] = .5 - .5 * np.cos(2 * np.pi * (k / M * 2 - .08)); st['breath'] = st['breath'] - st['breath'][0] * 0
    # the first steps: right foot first (the weight goes over the left), then into the walk as the left lands
    R0, R1, L0, L1 = 45, 68, 78, 104; n = L1 + N * 2 + 40; j = np.arange(n); s_ = Pchip([-40, 0, R0, R1, L0, L1, n + 60], [E - 40, E, 543, 565, 579, 610, 610 + (n + 60 - L1) * .8])(j); s_ = np.minimum(s_, len(c['hip']) - 2); A = {a: at(x, s_) for a, x in c.items()}; ph = np.where(j < L1, ON1 + Pchip([-90, 0, L1 - R1, L1 - R1 + N], [-1.0, 0, .5, 1.5])(j - R1), ON2 + (j - L1) / N); B = tile(o, stride, ph); w = ease((j - 50.) / (L1 - 50)); r = join(A, B, w)
    v = np.gradient(A['hip'][:, 2]) * (1 - w) + np.gradient(B['hip'][:, 2]) * w; r['hip'][:, 2] = A['hip'][0, 2] + np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2)]; off = r['hip'][L1 + 5, 2] - B['hip'][L1 + 5, 2]; P = plants(o, stride, off); S = {}
    x, z, y = P['R'][3][2:]
    f_ = lambda p: L1 + (p - ON2) * N; S['R'] = [(-1e6, R0, *FEET['R']), (R1, f_(1.145), x, z, y)] + [(f_(a), f_(b), *e) for a, b, *e in P['R'] if a > 1.4]; S['L'] = [(-1e6, L0, *FEET['L'])] + [(f_(a), f_(b), *e) for a, b, *e in P['L'] if a > 1.]
    for s in 'LR': r['stands' + s] = S[s]; r['pitch' + s] = r['pitch' + s] - r['pitch' + s][0] * (1 - ease(j / 40.))      # (flat on the floor, as it stood)
    r['breath'] = np.zeros(n) + st['breath'][0] * (1 - ease(j / 60.)); r['hip'][:, 1] = A['hip'][:, 1] * 0 + HIGH * (1 - w) + (1 - w) * np.minimum(0, A['hip'][:, 1] - A['hip'][0, 1]) * .6 + w * B['hip'][:, 1]
    return st, r, dict(n=L1, phase=ON2 % 1, off=off, go=r['hip'][L1, 2], steps=(z - FEET['R'][1], S['L'][1][3] - z))
def stop(src, o, stride, st):
    t = take(src + '/16_33.bvh', (0, 80)); f = {'L': flat(t, 'L', 42, 62), 'R': flat(t, 'R', 78, 130)}; q = slice(118, 142); leg = np.mean([np.linalg.norm((t['ank' + s] - t['hipj' + s])[q], axis=1).mean() for s in 'LR']) / .996; c = pack(t, f, leg); m = {}
    for k, x in c.items(): y = c[k[:-1] + ('R' if k[-1] == 'L' else 'L') if k[-1] in 'LR' else k]; m[k] = MIR @ y @ MIR if x.ndim == 3 else y * [-1, 1, 1] if x.ndim == 2 else y      # (the other way about: the left lands, the right comes up beside it)
    u = settle(m, q, dict(pelvis=.9, chest=.8, head=.3)); m.update(u); m['hip'] = m['hip'] - [m['hip'][-1, 0], np.median(m['hip'][q, 1]) - HIGH, 0]
    # from the right foot landing: left lands (34), right comes up beside it (68), and he settles
    P0 = N * 2; L0, L1, R0, R1 = P0 + (OFF - ON1) * N, P0 + 33, P0 + 47, P0 + 70; END = P0 + 126; n = END + 1; j = np.arange(n); s_ = np.minimum(Pchip([P0 - 40, P0, L0, L1, R0, R1, P0 + 110, n + 40], [-4, 36, 48.5, 70, 84, 104, 141, 141.5])(np.maximum(j, P0 - 34)), 141); A = {a: at(x, np.maximum(0, s_)) for a, x in m.items()}; ph = np.where(j < L1, ON1 + (j - P0) / N, ON1 + (L1 - P0) / N + 12 * (1 - np.exp(-(j - L1) / 12.)) / N); B = tile(o, stride, ph); w = ease((j - P0 + 4.) / (L1 - P0 + 6)); r = join(B, A, w); v = np.gradient(B['hip'][:, 2]) * (1 - w) + np.gradient(A['hip'][:, 2]) * w; r['hip'][:, 2] = B['hip'][0, 2] + np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2)]
    P = plants(o, stride); f_ = lambda p: P0 + (p - ON1) * N; fl = slice(L1 + 9, R0 + 14); zl = (r['hip'][:, 2] + r['ankL'][:, 2])[fl].mean() + BACK / 3; s0 = {k: x[0] for k, x in st.items() if not k.startswith('stands')}; cx = P['L'][3][2] * 1.35 - FEET['L'][0]; S = {'R': [(f_(a), f_(b) if b < 1.3 else 0, *e) for a, b, *e in P['R'] if a < .6], 'L': [(f_(a), f_(b), *e) for a, b, *e in P['L'] if a < .5]}; S['R'][-1] = (S['R'][-1][0], R0, *S['R'][-1][2:]); S['L'][-1] = (S['L'][-1][0], L0, *S['L'][-1][2:]); S['L'].append((L1, 1e6, cx + FEET['L'][0], zl, FEET['L'][2])); S['R'].append((R1, 1e6, cx + FEET['R'][0], zl + FEET['R'][1], FEET['R'][2]))
    # (and into the very moment the stand begins with)
    end = s0['hip'] + [cx, 0, zl]; e = ease((j - L1 + 4.) / (P0 + 104 - L1)); r['hip'][:, [0, 2]] += e[:, None] * (end - r['hip'][-1])[[0, 2]]; e2 = ease((j - R1 + 8.) / (END - R1 + 8)); r['hip'][:, 1] = w * HIGH + (1 - w) * B['hip'][:, 1] + w * (1 - e2) * np.minimum(0, A['hip'][:, 1] - HIGH) * .6
    for s in 'LR': r['pitch' + s] = r['pitch' + s] - r['pitch' + s][-1] * ease((j - R1 - 2.) / 24)
    for k in PART + LIMB: X = np.repeat(s0[k][None], n, 0); r[k] = mix(r[k], X, e2) if r[k].ndim == 3 else unit(r[k] * (1 - e2[:, None]) + X * e2[:, None])
    for s in 'LR': r['stands' + s] = S[s]
    r['breath'] = s0['breath'] * ease((j - R1) / 40.); return r, dict(first=P0, n=END - P0, phase=ON1, go=end[2] - r['hip'][P0, 2], side=cx, steps=(zl - S['R'][-2][3], zl + FEET['R'][1] - S['R'][-2][3]))
def loop(o, stride):
    """three strides on end: the middle one is the loop"""
    n = 3 * N + 1; ph = np.arange(n) / N - 1; r = tile(o, stride, ph); P = plants(o, stride)
    for s in 'LR': r['stands' + s] = [((a + 1) * N, (b + 1) * N, *e) for a, b, *e in P[s]]
    r['breath'] = np.zeros(n); return r
TURN = 8.                                        # the elbow's hinge, turned in a little (degrees)
def loose(c):
    """wrists that follow the arm a moment late (how the hand itself hangs is hands.py's)"""
    for s in 'LR': f = c['lArm' + s]; an = np.unwrap(np.arctan2(f[:, 2], -f[:, 1])); g = np.degrees(np.gradient(an)) * FPS; k = np.exp(-np.arange(30) / 5.); k /= k.sum(); lag = np.convolve(np.pad(g, (29, 0), mode='edge'), k, 'valid'); c['wrist' + s] = -8 * np.tanh(lag * .035 / 8)
    c['turn'] = TURN; return c
def make(src):
    o, stride = walk(src); arms_out(o); o['hip'][:, 1] += LOW - o['hip'][:, 1].mean(); st, sa, si = stand_and_start(src, o, stride); so, ti = stop(src, o, stride, st); return dict(stand=loose(st), start=loose(sa), walk=loose(loop(o, stride)), stop=loose(so)), dict(stride=stride, start=si, stop=ti)
