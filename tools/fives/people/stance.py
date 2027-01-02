# stance.py: how people really stand about: the weight going from foot to foot, hips, back and shoulders, off CMU's free recordings of people waiting for a bus and talking
# (mocap.cs.cmu.edu: "free for all uses"). Only the stretches where both feet stay where they are: js/fives/folk.js holds the feet still itself and bends the knees to suit.
#   python -I stance.py <folder of .bvh> <out.json>      ->  clips of nine numbers a sample, 15 a second: the hips' place (x y z, mm, for somebody 1.75 m) and turn, and the chest's turn on them (thousandths of a radian)
import sys, json, os, numpy as np
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as soft
TAKES = ['40_10', '40_11', '40_12', '41_10', '41_11', '18_08', '13_16']
def read(f):
    L = open(f, errors='replace').read().split('\n'); J, st, i = [], [], 0
    while not L[i].startswith('MOTION'):
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT'): J.append(dict(n=t[1], p=st[-1] if st else -1)); cur = len(J) - 1
        elif t and t[0] == 'End': J.append(dict(n=J[cur]['n'] + '_end', p=cur, ch=[])); cur = len(J) - 1
        elif t and t[0] == '{': st.append(cur)
        elif t and t[0] == '}': st.pop()
        elif t and t[0] == 'OFFSET': J[cur]['o'] = np.array(t[1:4], float)
        elif t and t[0] == 'CHANNELS': J[cur]['ch'] = t[2:]
        i += 1
    D = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()][1:]); return J, D
def solve(J, D):
    c = 0; R, P = [], []
    for j in J:
        ch = j['ch']; v = D[:, c:c + len(ch)]; c += len(ch); o = np.repeat(j['o'][None], len(D), 0); rot = [k for k in range(len(ch)) if 'rot' in ch[k]]
        if len(ch) == 6: o = v[:, [ch.index('Xposition'), ch.index('Yposition'), ch.index('Zposition')]]
        r = Ro.from_euler(''.join(ch[k][0] for k in rot), v[:, rot], degrees=True) if rot else Ro.identity(len(D))
        if j['p'] < 0: R.append(r); P.append(o)
        else: R.append(R[j['p']] * r); P.append(P[j['p']] + R[j['p']].apply(o))
    return {j['n']: i for i, j in enumerate(J)}, R, np.array(P)
out = []
for t in TAKES:
    f = f'{sys.argv[1]}/{t}.bvh'
    if not os.path.exists(f): print('no', t); continue
    J, D = read(f); D = D[::8]; n, R, P = solve(J, D); leg = np.linalg.norm(P[n['LeftUpLeg']] - P[n['LeftLeg']], axis=1).mean() + np.linalg.norm(P[n['LeftLeg']] - P[n['LeftFoot']], axis=1).mean(); P = P * (.80 / leg); F = np.stack([P[n['LeftFoot']], P[n['RightFoot']]]); N = len(D); a = 0
    while a < N - 60:      # (as long as neither foot has gone 3.5 cm from where it was)
        b = a + 1
        while b < N and np.linalg.norm(F[:, b] - F[:, a:b].mean(1), axis=1).max() < .035: b += 1
        if b - a >= 75:
            mid = F[:, a:b].mean(1); yaw = np.arctan2(*(mid[0] - mid[1])[[0, 2]]) - np.pi / 2; wide = np.linalg.norm((mid[0] - mid[1])[[0, 2]]); U = Ro.from_euler('y', -yaw); c = mid.mean(0); h = U.apply(P[n['Hips'], a:b] - c); q = U * R[n['Hips']][a:b]; s = U * R[n['Spine1']][a:b]; hr = q.as_rotvec(); cr = (q.inv() * s).as_rotvec()
            if np.abs(hr[:, 1]).mean() < .5 and .03 < wide < .6: h[:, 1] -= np.percentile(h[:, 1], 95); V = soft(np.concatenate([h * 1000, hr * 1000, cr * 1000], 1), 1.0, axis=0); out.append(dict(take=t, wide=round(float(wide), 3), v=np.round(V).astype(int).tolist())); print(t, a, b, 'secs', round((b - a) / 15, 1), 'wide', round(wide, 2), 'sway mm', np.ptp(V[:, 0]).round(), np.ptp(V[:, 2]).round(), 'turn', np.ptp(V[:, 3:6], 0).round(), 'chest', np.ptp(V[:, 6:], 0).round(), 'mean', V.mean(0).round())
            else: print('  left out', t, a, b, 'wide', round(wide, 2), 'yaw', round(np.abs(hr[:, 1]).mean(), 2))
            a = b
        else: a += 8
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
