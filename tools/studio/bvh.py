# a real person's recorded walk (CMU motion capture, free to use) put on a body of standard proportions, H tall. Out: joints a frame at 60 a second, walking towards +z, feet on the floor
import sys, json, math, numpy as np
src, out, H = sys.argv[1], sys.argv[2], float(sys.argv[3]); L = open(src).read().split('\n'); J = []; st = []; i = 0
while 'MOTION' not in L[i]:
    t = L[i].split()
    if t and t[0] in ('ROOT', 'JOINT'): J.append(dict(n=t[1], p=st[-1] if st else -1, ch=[])); cur = len(J) - 1
    elif t and t[0] == 'End': cur = -9
    elif t and t[0] == '{': st.append(cur)
    elif t and t[0] == '}': st.pop()
    elif t and t[0] == 'OFFSET' and st[-1] >= 0: J[st[-1]]['o'] = np.array([float(a) for a in t[1:4]])
    elif t and t[0] == 'CHANNELS': J[st[-1]]['ch'] = t[2:]
    i += 1
n = int(L[i + 1].split()[1]); dt = float(L[i + 2].split()[2]); D = np.array([[float(a) for a in l.split()] for l in L[i + 3:] if l.strip()]); print(n, dt, [j['n'] for j in J])
def R(ax, d):
    a = math.radians(d); c, s = math.cos(a), math.sin(a)
    return np.array({'X': [[1, 0, 0], [0, c, -s], [0, s, c]], 'Y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'Z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def fk(f):
    P, W, k = {}, [], 0
    for j in J:
        r, t = np.eye(3), np.zeros(3)
        for c in j['ch']:
            v = f[k]; k += 1
            if 'pos' in c: t['XYZ'.index(c[0])] = v
            else: r = r @ R(c[0], v)
        if j['p'] < 0: M, p = r, t + j['o']
        else: M0, p0 = W[j['p']]; M, p = M0 @ r, p0 + M0 @ (j['o'] + t)
        W.append((M, p)); P[j['n']] = p
    return P
step = max(1, round(1 / 60 / dt)); F = [fk(f) for f in D[1::step]]
hp = np.array([f['Hips'] for f in F]); d = hp[-1] - hp[0]; yaw = math.atan2(d[0], d[2]); Q = R('Y', -math.degrees(yaw)); u = lambda v: v / np.linalg.norm(v)
seg = dict(thigh=.245 * H, shin=.246 * H, foot=.075 * H + .06, up=.186 * H, fore=.146 * H, hand=.108 * H); sc = (.53 * H) / np.mean([f['Hips'][1] for f in F]); res = []
for f in F:
    g = {k: Q @ v for k, v in f.items()}; o = {}; root = g['Hips'] * sc; lr = u(g['LeftUpLeg'] - g['RightUpLeg']); hip = (g['LeftUpLeg'] + g['RightUpLeg']) / 2 * sc; o['hipC'] = hip
    for s, a in (('L', 'Left'), ('R', 'Right')):
        sg = 1 if s == 'L' else -1; h = hip + lr * sg * .052 * H; k = h + u(g[a + 'Leg'] - g[a + 'UpLeg']) * seg['thigh']; an = k + u(g[a + 'Foot'] - g[a + 'Leg']) * seg['shin']; o['hip' + s], o['knee' + s], o['ank' + s] = h, k, an; o['toe' + s] = an + u(g[a + 'ToeBase'] - g[a + 'Foot']) * .125 * H
    nk = g['Neck'] if 'Neck' in g else g['LeftShoulder']; up = u(nk - g['Hips']); o['neck'] = hip + up * (.845 - .53) * H; sl = u(g['LeftArm'] - g['RightArm']); shc = hip + up * (.803 - .53) * H; o['waist'] = hip + up * .1 * H
    hd = u(g['Head'] - nk); o['head'] = o['neck'] + u(hd * .5 + np.array([0, 1, 0]) * .5) * .105 * H; o['shC'] = shc
    for s, a in (('L', 'Left'), ('R', 'Right')):
        sg = 1 if s == 'L' else -1; sh = shc + sl * sg * .112 * H; e = sh + u(g[a + 'ForeArm'] - g[a + 'Arm']) * seg['up']; w = e + u(g[a + 'Hand'] - g[a + 'ForeArm']) * seg['fore']; o['sh' + s], o['el' + s], o['wr' + s] = sh, e, w; o['tip' + s] = w + u(w - e) * seg['hand']
    res.append(o)
lo = np.percentile([min(o['ankL'][1], o['ankR'][1]) for o in res], 5)
for o in res:
    for k in o: o[k] = o[k] - np.array([0, lo - (.039 * H + .025), 0])
z = np.array([o['hipC'][2] for o in res]); x = np.array([o['hipC'][0] for o in res]); print('speed m/s', (z[-1] - z[0]) / (len(z) / 60)); a = np.array([o['ankL'][2] - o['hipC'][2] for o in res]); hs = [i for i in range(2, len(a) - 2) if a[i] == max(a[max(0, i - 25):i + 26]) and a[i] > .1]; print('heel strikes', hs)
sm = lambda q: np.convolve(np.pad(q, 30, mode='edge'), np.ones(61) / 61, 'valid'); xs = sm(x)
fl = [(o['ank' + s][1], math.asin(np.clip(-u(o['toe' + s] - o['ank' + s])[1], -1, 1))) for o in res for s in 'LR']; fl.sort(); fp = [a for _, a in fl[:len(fl) // 4]]; print('flat foot angle', np.median(fp))
json.dump(dict(H=H, foot0=float(np.median(fp)), hs=hs, f=[{k: [round(float(v[0] - xs[i]), 4), round(float(v[1]), 4), round(float(v[2] - z[i]), 4)] for k, v in o.items()} | {'z': round(float(z[i]), 4)} for i, o in enumerate(res)]), open(out, 'w'))
arm = lambda o, s: math.degrees(math.atan2(o['wr' + s][2] - o['sh' + s][2], o['sh' + s][1] - o['wr' + s][1])); q = [arm(o, 'L') for o in res]; print('arm swing deg', min(q), max(q)); ab = [math.degrees(math.atan2(abs(o['elL'][0] - o['shL'][0]), o['shL'][1] - o['elL'][1])) for o in res]; print('arm out to the side deg', np.mean(ab), 'elbow', np.mean([math.degrees(math.acos(np.clip(np.dot(u(o['elL'] - o['shL']), u(o['wrL'] - o['elL'])), -1, 1))) for o in res]))
