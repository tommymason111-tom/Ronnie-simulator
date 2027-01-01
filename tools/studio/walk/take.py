# A recorded person (a CMU take, BVH with a T-pose for its first frame) -> how each part of them is turned, 60 times a second,
# in one plain way that any body can wear: every part's turn away from a T-pose, facing +z, left is +x, up is +y.
import numpy as np
from scipy.signal import butter, filtfilt
from scipy.spatial.transform import Rotation as Ro, Slerp
unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
UP, FW, LF = np.array([0, 1., 0]), np.array([0, 0, 1.]), np.array([1., 0, 0])
def axis(ax, d):
    a = np.radians(np.asarray(d, float)); c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a)
    m = {'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[ax]; return np.moveaxis(np.array(m), (0, 1), (-2, -1))
def read(path, fps=60):
    """every joint's turn and place in the world: name -> (n x 3 x 3, n x 3). Frame 0 is the T-pose"""
    L = open(path).read().split('\n'); J, st, i, cur = [], [], 0, -1
    while 'MOTION' not in L[i]:
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT', 'End'): J.append(dict(n=t[1] if t[0] != 'End' else J[cur]['n'] + '_end', p=st[-1] if st else -1, ch=[], o=np.zeros(3))); cur = len(J) - 1
        elif t and t[0] == '{': st.append(cur)
        elif t and t[0] == '}': st.pop()
        elif t and t[0] == 'OFFSET': J[st[-1]]['o'] = np.array([float(a) for a in t[1:4]])
        elif t and t[0] == 'CHANNELS': J[st[-1]]['ch'] = t[2:]
        i += 1
    dt = float(L[i + 2].split()[2]); D = np.array([[float(a) for a in l.split()] for l in L[i + 3:] if l.strip()]); D = np.concatenate([D[:1], D[1::max(1, round(1 / fps / dt))]]); W, k, n = [], 0, len(D)
    for j in J:
        r, t = np.tile(np.eye(3), (n, 1, 1)), np.zeros((n, 3))
        for c in j['ch']:
            if 'pos' in c: t[:, 'XYZ'.index(c[0])] = D[:, k]
            else: r = r @ axis(c[0], D[:, k])
            k += 1
        W.append((r, t + j['o']) if j['p'] < 0 else (W[j['p']][0] @ r, W[j['p']][1] + np.einsum('nij,nj->ni', W[j['p']][0], j['o'] + t)))
    return {j['n']: w for j, w in zip(J, W)}
def smooth(x, hz=6., fps=60):
    b, a = butter(2, hz / (fps / 2)); return filtfilt(b, a, x, axis=0, padlen=min(len(x) - 1, 30))
def smooth_rot(M, hz=6., fps=60):
    u, _, v = np.linalg.svd(smooth(M.reshape(len(M), 9), hz, fps).reshape(-1, 3, 3)); return u @ v
def between(a, b):
    """the smallest turn taking direction a onto b"""
    a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float)); c = np.cross(a, b); s = np.linalg.norm(c, axis=-1, keepdims=True); return Ro.from_rotvec(np.where(s > 1e-9, c / np.maximum(s, 1e-9), 0) * np.arctan2(s, (a * b).sum(-1, keepdims=True))).as_matrix()
ARM = dict(uArm=('Arm', 'ForeArm'), lArm=('ForeArm', 'Hand')); SIDE = (('L', 'Left', 1), ('R', 'Right', -1))
def take(path, heading=None):
    """the parts, turned: pelvis, chest, head (n x 3 x 3), arms as directions, feet as pitch and yaw, places in leg lengths. heading: (from, to) frames it's facing or walking straight over"""
    W = read(path); T = {k: (r[0], p[0]) for k, (r, p) in W.items()}; W = {k: (smooth_rot(r[1:]), smooth(p[1:], 8)) for k, (r, p) in W.items()}; n = len(W['Hips'][1])
    leg = np.linalg.norm(T['LeftUpLeg'][1] - T['LeftLeg'][1]) + np.linalg.norm(T['LeftLeg'][1] - T['LeftFoot'][1]); lr = T['LeftUpLeg'][1] - T['RightUpLeg'][1]; F0 = axis('Y', -np.degrees(np.arctan2(-lr[2], lr[0])))
    a, b = heading or (0, n - 1); d = W['Hips'][1][b] - W['Hips'][1][a]; H = axis('Y', -np.degrees(np.arctan2(d[0], d[2]))); o = dict(n=n, leg=leg, go=np.linalg.norm(d[[0, 2]]) / leg)
    turn = lambda k: H @ W[k][0] @ T[k][0].T @ F0.T; at = lambda k: W[k][1] @ H.T / leg
    o['pelvis'], o['chest'], o['head'] = turn('Hips'), turn('Spine1'), turn('Head'); o['hip'] = (at('LeftUpLeg') + at('RightUpLeg')) / 2
    for s, S, q in SIDE:
        for k, (u, v) in ARM.items(): o[k + s] = unit(at(S + v) - at(S + u))
        o['hand' + s] = unit(at(S + 'Hand_end') - at(S + 'Hand')) if S + 'Hand_end' in W else o['lArm' + s]
        o['hipj' + s], o['knee' + s], o['ank' + s], o['toe' + s] = at(S + 'UpLeg'), at(S + 'Leg'), at(S + 'Foot'), at(S + 'ToeBase'); f = o['toe' + s] - o['ank' + s]; o['pitch' + s] = np.degrees(np.arctan2(f[:, 1], np.hypot(f[:, 0], f[:, 2]))); o['yaw' + s] = np.degrees(np.arctan2(f[:, 0] * q, f[:, 2]))
    return o
def tilt(M):
    """a turn as yaw (to his left), pitch (forward), roll (to his right), in degrees"""
    e = Ro.from_matrix(M).as_euler('YXZ', degrees=True); return e
