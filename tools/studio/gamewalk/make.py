# THE GAME'S WALK, JOG AND RUN, FROM RECORDED PEOPLE: one stride of each as numbers over the stride (js/strides.js, which js/gait.js plays), and their arms as the walk, jog and run of assets/anim/clips.json (js/rig.js ClipLayer).
#   python3 tools/studio/gamewalk/make.py <folder with 35_17.bvh, 09_01.bvh and 16_45.bvh>       (numpy only)
# The walk is tools/studio/walk/tracks.json's (CMU 07_01, the one the owner liked on Tommy: "walking looks good"), as it is. The jog is CMU 35_17, the run 09_01 with 16_45 (free to use, https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/<035>/<35_17>.bvh).
# Everything's in degrees and leg lengths, so it fits anybody. 0 is the left foot landing, .5 the right.
import sys, os, json, numpy as np; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from mocap import *
ROOT = HERE + '/../../..'; M = 64; G = np.arange(M) / M; D = np.radians
def qm(Q): Q = np.asarray(Q, float); x, y, z, w = np.moveaxis(Q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def mq(R):
    o = np.empty((len(R), 4))
    for i, m in enumerate(R): K = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], np.trace(m)]]) / 3; w, v = np.linalg.eigh(K); q = v[:, -1]; o[i] = q * (1 if q[3] > 0 else -1)
    return o
def four(x, n):
    """x over a stride as a mean and n waves: [mean, cos, sin, cos, sin ...]"""
    o = [x.mean()]
    for k in range(1, n + 1): o += [2 * (x * np.cos(2 * np.pi * k * G)).mean(), 2 * (x * np.sin(2 * np.pi * k * G)).mean()]
    return np.array(o)
def wave(c, g): return c[0] + sum(c[2 * k - 1] * np.cos(2 * np.pi * k * g) + c[2 * k] * np.sin(2 * np.pi * k * g) for k in range(1, (len(c) + 1) // 2))
ODD = ('py', 'pr', 'cy', 'cr', 'hy', 'hr', 'x')          # (these go the other way with the other foot; the rest are the same for both)
TRUNK = ('py', 'pp', 'pr', 'cy', 'cp', 'cr', 'hy', 'hp', 'hr', 'x', 'y', 'z')
def half(k, x): y = np.roll(x, M // 2); return -y if k in ODD else y
def dirs(fw, out, q): return np.stack([q * np.sin(out), -np.cos(out) * np.cos(fw), np.cos(out) * np.sin(fw)], 1)
def arm(u, f, q): return dict(fw=np.degrees(np.arctan2(u[:, 2], -u[:, 1])), ou=np.degrees(np.arcsin(np.clip(q * u[:, 0], -1, 1))), el=np.degrees(np.arccos(np.clip((u * f).sum(1), -1, 1))), cr=np.degrees(np.arctan2(-q * f[:, 0], np.hypot(f[:, 1], f[:, 2]))))
# ---------------------------------------------------------------- the walk: as it is on Tommy, its start put where the left foot lands
def walk():
    d = json.load(open(ROOT + '/tools/studio/walk/tracks.json')); w = d['clips']['walk']; n = w['n'] - 1; T = n / w['fps']; t0 = w['feet']['L'][0][0] / T; src = np.arange(n) / n - t0; c = {}; Q = {k: qm(np.array(w[k]).reshape(-1, 4)[:n]) for k in d['parts']}
    at = lambda x: np.interp(G, np.concatenate([src - 1, src, src + 1]), np.tile(x, 3)); r = np.array(w['root']).reshape(-1, 3)[:n]
    for k, p in (('p', 'pelvis'), ('c', 'chest'), ('h', 'head')): e = ypr(Q[p]); c[k + 'y'], c[k + 'p'], c[k + 'r'] = [at(e[:, i]) for i in range(3)]
    c['x'], c['y'], c['z'] = [at(r[:, i] * 100) for i in range(3)]; L = {}
    for s, q in (('L', 1), ('R', -1)):
        u, f = [Q[k + s] @ np.array([q, 0, 0.]) for k in ('uArm', 'lArm')]; u, f = [unit(np.stack([at(v[:, i]) for i in range(3)], 1)) for v in (u, f)]; c['u' + s], c['f' + s] = u, f
        t, g = [Q[k + s] @ np.array([0, -1, 0.]) for k in ('uLeg', 'lLeg')]; L['th' + s] = at(np.degrees(np.arctan2(t[:, 2], -t[:, 1]))); L['kn' + s] = at(np.degrees(np.arccos(np.clip((t * g).sum(1), -1, 1)))); L['fp' + s] = at(ypr(Q['foot' + s])[:, 1])
    for k in ('th', 'kn', 'fp'): c[k] = (L[k + 'L'] + np.roll(L[k + 'R'], M // 2)) / 2
    F = w['feet']; go = w['go']; land = np.mean([F['L'][0][3], F['R'][1][3] - go * F['R'][1][0] / T]); hand = {s: np.array(w['hand' + s]).reshape(-1, 4)[:n] for s in 'LR'}
    return c, dict(S=go, duty=round((F['L'][0][1] - F['L'][0][0]) / T, 3), v=go / T, land=land / go, wide=np.mean([F['L'][0][2], -F['R'][0][2]])), {k: Q[k] for k in Q}, hand, src
# ---------------------------------------------------------------- a jog or a run: one stride of a take, its end led back into its start, both sides the same
def run(path, a, b, left, duty, side=.5, arms=.35):
    o = take(path); n = np.arange(o['n']); i = a + G * (b - a); c = {}
    def at(x):      # (the little it's drifted by over the stride let out evenly along it)
        v = np.interp(i, n, x); d = np.interp(b, n, x) - np.interp(a, n, x); return v - d * (G - .5)
    S = o['hip'][b, 2] - o['hip'][a, 2]; X = {}
    for k, p in (('p', 'pelvis'), ('c', 'chest'), ('h', 'head')): e = ypr(o[p]); X[k + 'y'], X[k + 'p'], X[k + 'r'] = [at(e[:, j]) for j in range(3)]
    flat = {s: np.sort(o['ank' + s][a:b, 1])[:6].mean() for s in 'LR'}; ah = (flat['L'] + flat['R']) / 2; X['x'], X['y'], X['z'] = at(o['hip'][:, 0]) * 100, (at(o['hip'][:, 1]) - ah - 1) * 100, at(o['hip'][:, 2] - S * (n - a) / (b - a)) * 100; L = {}
    for s in 'LR':
        for k in ('uArm', 'lArm'): X[k[0].replace('l', 'f') + s] = np.stack([at(o[k + s][:, j]) for j in range(3)], 1)
        t = o['th' + s]; L['th' + s], L['kn' + s], L['fp' + s] = at(np.degrees(np.arctan2(t[:, 2], -t[:, 1]))), at(o['kn' + s]), at(-o['pitch' + s]); L['az' + s] = np.interp(i, n, (o['ank' + s] - o['hip'])[:, 2]); L['ax' + s] = np.interp(i, n, (o['ank' + s])[:, 0])
    if not left:      # (it starts as the right foot lands: round by half)
        for k in list(X): X[k] = np.roll(X[k], M // 2, axis=0)
        for k in list(L): L[k] = np.roll(L[k], M // 2, axis=0)
    for k in TRUNK: c[k] = X[k] * (1 - side) + half(k, X[k]) * side
    for k in ('x', 'z', 'py', 'pr', 'cy', 'cr', 'hy', 'hr'): c[k] = c[k] - c[k].mean()
    for s, t in ('LR', 'RL'):
        for k in 'uf': c[k + s] = unit(X[k + s] * (1 - arms) + np.roll(X[k + t], M // 2, axis=0) * [-1, 1, 1] * arms)
    for k in ('th', 'kn', 'fp', 'az'): c[k] = (L[k + 'L'] + np.roll(L[k + 'R'], M // 2)) / 2
    on = slice(int(.07 * M), int(.15 * M)); f0 = np.median(c['fp'][on]); c['fp'] = c['fp'] - f0; land = (c['az'][on] + S * G[on]).mean() / S; w = abs(L['axL'][on].mean() - L['axR'][np.array(range(on.start, on.stop)) + M // 2].mean()) / 2; return c, dict(S=S, duty=duty, v=S / ((b - a) / 60), land=land, wide=w)
def mixed(A, B, w):
    c, m = {}, {}
    for k in A[0]: x = A[0][k] * (1 - w) + B[0][k] * w; c[k] = unit(x) if x.ndim == 2 else x
    for k in A[1]: m[k] = A[1][k] * (1 - w) + B[1][k] * w
    return c, m
def steady(c, pelvis, chest, head=1.):
    """what the recording's own skeleton adds taken out: how the trunk leans on the whole is said here, its movement is the person's"""
    c['pp'] = c['pp'] - c['pp'].mean() + pelvis; c['cp'] = (c['cp'] - c['cp'].mean()) * .7 + chest; c['hp'] = (c['hp'] - c['hp'].mean()) * .25 + head; c['hy'] = c['hy'] * .35; c['hr'] = c['hr'] * .35; return c
def straight(c, m, by, late=99):
    """the recording's skeleton never straightens a knee past 9 or 10 degrees, standing on it: that's where its joints were put, not how they stood. Played as it was on a body whose legs are straight standing, everybody crept along with bent knees.
    by: the degrees taken off (late: and no more bent than this as the body goes on over the foot, .28 to .5 of the stride, where he sagged and people mostly don't). The thigh goes back by half of it (the ankle stays where it was), and the hips ride as much higher as the leg that's down is longer"""
    ln = lambda k: np.sqrt(.53 ** 2 + .47 ** 2 + 2 * .53 * .47 * np.cos(D(k))); k2 = np.maximum(c['kn'] - by, 3); q = np.clip((G - .2) / .1, 0, 1) * np.clip((.58 - G) / .1, 0, 1); k2 = k2 - np.maximum(0, k2 - late) * q * q * (3 - 2 * q); up = (ln(k2) - ln(c['kn'])) * np.cos(D(c['th'] - c['kn'] * .47)); w = np.clip(np.minimum((G + .04) / .08, (m['duty'] + .04 - G) / .08), 0, 1); w = np.maximum(w, np.clip((G - .96) / .08, 0, 1)) + 1e-4
    c['y'] = c['y'] + 100 * (up * w + np.roll(up * w, M // 2)) / (w + np.roll(w, M // 2)); c['th'] = c['th'] - (c['kn'] - k2) * .47; c['kn'] = k2
def opened(c, by, across, out):
    """the elbows opened by this many degrees, the forearms turned this much less across the belly, and the elbows this much further out from the ribs: he ran with them tucked in tighter than most, and on a broader body the hands met in the middle"""
    for s in 'LR': u, f = c['u' + s], c['f' + s]; p = unit(f - (f * u).sum(1, keepdims=True) * u); a = np.arccos(np.clip((u * f).sum(1), -1, 1)) - D(by); c['f' + s] = u * np.cos(a)[:, None] + p * np.sin(a)[:, None]; q = 1 if s == 'L' else -1; c['f' + s] = c['f' + s] @ axis('Y', np.array([q * across]))[0].T; R = axis('Z', np.array([q * out]))[0].T; c['u' + s], c['f' + s] = c['u' + s] @ R, c['f' + s] @ R
def bases(a, h): a = unit(a); h = unit(h - (h * a).sum(-1, keepdims=True) * a); return np.stack([a, h, np.cross(a, h)], -1)
def turns(c):
    """the arms as turns from a T-pose (fit.py's way): each half along its line, the elbow's hinge across both"""
    o = {}
    for s, q in (('L', 1), ('R', -1)):
        a, f = c['u' + s], c['f' + s]; h = unit(np.cross(a, f)); aT, hT = np.array([q, 0, 0.]), np.array([0, -q, 0.]); o['uArm' + s] = bases(a, h) @ bases(aT, hT).T; o['lArm' + s] = bases(f, h) @ bases(aT, hT).T
    return o
if __name__ == '__main__':
    B = sys.argv[1]; wc, wm, WQ, hand, src = walk(); jc, jm = run(B + '/35_17.bvh', 17, 62, True, .335); rc, rm = mixed(run(B + '/09_01.bvh', 21, 65, False, .275), run(B + '/16_45.bvh', 7, 50, False, .27), .5); steady(jc, 4.5, 7.); steady(rc, 6., 10.); opened(jc, 15, 10, 5); opened(rc, 10, 5, 4); straight(wc, wm, 6, 9); straight(jc, jm, 5); straight(rc, rm, 5); jc['y'] = jc['y'] + .8
    out = {}; kk = dict(walk=(wc, wm), jog=(jc, jm), run=(rc, rm))
    for n, (c, m) in kk.items():
        o = {k: (round(float(v), 4)) for k, v in m.items()}; o['t'] = {k: [round(float(x), 2) for x in four(c[k], 5 if n == 'walk' else 4)] for k in TRUNK}
        for s, q in (('L', 1), ('R', -1)): A = arm(c['u' + s], c['f' + s], q); o['a' + s] = {k: [round(float(x), 1) for x in four(A[k], 3)] for k in ('fw', 'ou', 'el', 'cr')}
        o['leg'] = {k: [round(float(x), 1) for x in c[k]] for k in ('th', 'kn', 'fp')}; out[n] = o
    say = lambda o: json.dumps(o, separators=(', ', ': ')).replace('"', '')
    with open(ROOT + '/js/strides.js', 'w') as f:
        f.write("// ONE STRIDE OF A REAL PERSON WALKING, JOGGING AND RUNNING, as numbers: made by tools/studio/gamewalk/make.py (which says whose), played by js/gait.js. Nothing to change by hand.\n// Degrees, and hundredths of a leg for places; 0 is the left foot landing, .5 the right. S: how far a stride goes (legs), v: how fast they were going (legs a second), duty: how much of a stride a foot's down, land: how far ahead of the middle of the hips it lands (strides), wide: and out to its side (legs).\n// t: the trunk, a mean and waves [mean, cos, sin, cos 2, sin 2 ...]: pelvis, chest and head turned to their left (y), tipped forward (p), left side up (r); the middle of the hips to their left (x), up (y, from legs straight) and ahead (z) of steady.\n// aL, aR: an arm: how far forward and out the upper one points, how bent the elbow is, and the forearm in across them. leg: the left one at 64 moments: its thigh forward, its knee's bend, its foot's toes down.\n")
        for n, o in out.items(): f.write(f"export const {n.upper()} = {say(o)};\n")
    P = ROOT + '/assets/anim/clips.json'; C = json.load(open(P)); N = 32; g = np.arange(N + 1) / N; at = lambda x: np.stack([wave(four(x[:, j], 8), g) for j in range(x.shape[1])], 1); I = [0, 0, 0, 1]
    for n, (c, m) in kk.items():
        X = turns(dict({k: unit(at(c[k])) for k in ('uL', 'fL', 'uR', 'fR')})) if n != 'walk' else None; T = m['S'] / m['v']; e = dict(n=N + 1, loop=True, own=1, secs=round(float(T), 3))
        def quat(p):
            if n == 'walk': q = mq(WQ[p]); i = ((g[:, None] - src[None]) % 1); q = np.array([slerpat(q, src, x) for x in g]); return q
            return mq(X[p])
        def slerpat(q, s, x):
            s = s % 1; i = np.argsort(s); s, q = s[i], q[i]; x = x % 1; j = np.searchsorted(s, x) - 1; a, b = q[j], q[(j + 1) % len(q)]; da = (x - s[j]) % 1; db = (s[(j + 1) % len(s)] - s[j]) % 1; w = da / db; b = b if (a * b).sum() > 0 else -b; v = a * (1 - w) + b * w; return v / np.linalg.norm(v)
        eul = lambda k: [wave(out[n]['t'][k + a], g) for a in 'ypr']
        for p, k in (('pelvis', 'p'), ('chest', 'c'), ('head', 'h')): y, x, z = eul(k); e[p] = mq(axis('Y', y) @ axis('X', x) @ axis('Z', z))
        for p in ('uArmL', 'lArmL', 'uArmR', 'lArmR'): e[p] = quat(p)
        for p in ('uLegL', 'lLegL', 'uLegR', 'lLegR'): s = 0 if p[-1] == 'L' else .5; th, kn = [np.interp((g + s) % 1, np.r_[G, 1], np.r_[c[k], c[k][0]]) for k in ('th', 'kn')]; e[p] = mq(axis('X', -(th if p[0] == 'u' else th - kn)))
        for s in 'LR': h = hand[s].mean(0); h /= np.linalg.norm(h); e['hand' + s] = np.array([slerpat(hand[s], src, x) for x in g]) if n == 'walk' else np.tile(h, (N + 1, 1))
        for p in C['parts']:
            q = e[p]
            for i in range(1, len(q)): q[i] = q[i] if (q[i] * q[i - 1]).sum() > 0 else -q[i]
            e[p] = [round(float(x), 4) for x in q.reshape(-1)]
        e['root'] = [0] * (3 * (N + 1)); C['clips'][n] = e
    json.dump(C, open(P, 'w'), separators=(',', ':'))
    for n, (c, m) in kk.items(): print(n, {k: round(float(v), 3) for k, v in m.items()}, 'hips side to side +-%.1f, up and down %.1f (hundredths of a leg), height %.1f' % (np.ptp(c['x']) / 2, np.ptp(c['y']), c['y'].mean()), 'pelvis turn/drop +-%.0f/%.0f chest turn +-%.0f' % (np.ptp(c['py']) / 2, np.ptp(c['pr']) / 2, np.ptp(c['cy']) / 2), 'foot at landing %.0f, knee most %.0f' % (c['fp'][0], c['kn'].max()))
