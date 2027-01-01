# KICK ABOUT's movement: real people (the CMU motion capture set, free to use) running, stopping, cutting, side-stepping, backing off and kicking
# a ball, cut into one small file the match searches as it's played (js/fives/moves.js). Everything's in leg lengths and turns, so any body can wear it.
#   python3 tools/fives/moves.py <folder of .bvh> assets/fives/moves.bin      (get=1 as a third word fetches the recordings first)
# Nothing here is loaded by the game.
import sys, os, json, struct, urllib.request, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../studio/walk'))
import take as T
from scipy.spatial.transform import Rotation as Ro
SRC, OUT = sys.argv[1], sys.argv[2]; URL = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/%03d/%s.bvh'
# name, from, to (seconds, None: the end), what it's for: r running and standing about, d low and square on (the keeper on his line, somebody jockeying), k a kick
# (k: the foot, and near when it meets the ball: found from how fast the foot's going)
LIST = [('09_01', 0, None, 'r'), ('09_03', 0, None, 'r'), ('09_05', 0, None, 'r'), ('141_01', 0, None, 'r'), ('141_02', 0, None, 'r'), ('143_01', 0, None, 'r'),
  ('143_02', 0, None, 'r'), ('143_03', 0.5, None, 'r'), ('143_04', 0.4, None, 'r'), ('78_12', 0, None, 'r'),
  ('16_08', 0, None, 'r'), ('16_35', 0, None, 'r'), ('16_37', 0, None, 'r'), ('16_38', 0, None, 'r'), ('16_39', 0, None, 'r'), ('16_41', 0, None, 'r'), ('16_42', 0, None, 'r'), ('16_43', 0, None, 'r'), ('16_44', 0, None, 'r'),
  ('16_48', 0, None, 'r'), ('16_49', 0, None, 'r'), ('16_51', 0, None, 'r'), ('16_52', 0, None, 'r'), ('16_53', 0, None, 'r'), ('16_54', 0, None, 'r'), ('16_55', 0, None, 'r'), ('16_57', 0, None, 'r'),
  ('35_17', 0, None, 'r'), ('35_22', 0, None, 'r'), ('38_03', 0, None, 'r'), ('104_06', 0.3, None, 'r'), ('104_09', 0, None, 'r'), ('104_10', 0, None, 'r'), ('104_53', 0.3, None, 'r'), ('104_54', 0.2, None, 'r'), ('104_56', 0, None, 'r'), ('104_57', 0, None, 'r'),
  ('127_05', 0, None, 'r'), ('127_06', 0, None, 'r'), ('127_09', 0, None, 'r'), ('127_10', 0, None, 'r'), ('127_11', 0, None, 'r'), ('127_12', 0, None, 'r'), ('127_13', 0, None, 'r'), ('127_14', 0, None, 'r'), ('127_15', 0, None, 'r'), ('127_16', 0, None, 'r'), ('127_17', 0, None, 'r'), ('127_18', 0, None, 'r'), ('127_19', 0, None, 'r'), ('127_20', 0, None, 'r'),
  ('128_02', 0, None, 'r'), ('128_03', 0, None, 'r'), ('128_05', 0, None, 'r'), ('128_07', 0, None, 'r'), ('77_13', 0, None, 'r'),
  ('141_31', 0.2, None, 'r'), ('113_01', 1, 5, 'r'), ('141_33', 0, None, 'r'), ('111_28', 2, 5, 'r'), ('69_16', 1, 7, 'r'), ('41_02', 2, 9, 'r'),
  ('78_24', 0, None, 'd'), ('78_25', 0, None, 'd'), ('78_26', 0, None, 'd'), ('78_27', 0, None, 'd'), ('78_28', 0, None, 'd'), ('78_29', 0, None, 'd'), ('78_30', 0, None, 'd'),
  ('10_01', 0, None, 'k'), ('10_02', 0, None, 'k'), ('10_03', 0, None, 'k'), ('10_05', 0, None, 'k'), ('10_06', 0, None, 'k'), ('11_01', 0, None, 'k'),
  # the warm-up before a match (js/fives/warmup.js), never picked in one: up on their toes and down to touch them, twice; a knee up and round; a wave up at the stand; down to a boot; knee to elbow
  ('14_20', 14.9, 22.4, 'w'), ('42_01', 4.2, 9.3, 'w'), ('13_26', 20.2, 24.3, 'w'), ('26_09', 0.4, 3.9, 'w'), ('14_06', 13.6, 19.2, 'w')]
# (w=1: only those read again, the rest as the file already has them)
FPS = 60; D2 = np.pi / 180; PRINT = os.environ.get('PRINT')
rotx = lambda a, y, z: (np.cos(a) * y - np.sin(a) * z, np.sin(a) * y + np.cos(a) * z)
def rocker_inv(ax, ay, az, pitch, yaw, A, ball, heel):
    """where the ankle would be with the foot flat, and how far off the floor its lowest end is (js/gait.js rocker, backwards)"""
    o = np.where(pitch > 0, ball, heel); y, z = rotx(pitch, -A, o); s, c = np.sin(yaw), np.cos(yaw)
    ex, ez, ey = ax + s * z, az + c * z, ay + y; return ex - s * o, ez - c * o, ey
def runs(b):
    e = np.flatnonzero(np.diff(np.r_[0, b.astype(int), 0])); return list(zip(e[::2], e[1::2]))
def one(name, a, b, tag):
    f = os.path.join(SRC, name + '.bvh')
    if not os.path.exists(f) and 'get=1' in sys.argv: urllib.request.urlretrieve(URL % (int(name.split('_')[0]), name), f)
    W = T.read(f); T0 = {k: (r[0], p[0]) for k, (r, p) in W.items()}; hz = 18 if tag == 'k' else 11
    i0, i1 = 1 + int(a * FPS), len(W['Hips'][1]) if b is None else 1 + int(b * FPS); W = {k: (T.smooth_rot(r[i0:i1], hz), T.smooth(p[i0:i1], hz)) for k, (r, p) in W.items()}; n = i1 - i0
    leg = np.mean([np.linalg.norm(T0[S + 'UpLeg'][1] - T0[S + 'Leg'][1]) + np.linalg.norm(T0[S + 'Leg'][1] - T0[S + 'Foot'][1]) for S in ('Left', 'Right')])
    lr = T0['LeftUpLeg'][1] - T0['RightUpLeg'][1]; F0 = T.axis('Y', -np.degrees(np.arctan2(-lr[2], lr[0]))); turn = lambda k: W[k][0] @ T0[k][0].T @ F0.T; at = lambda k: W[k][1] / leg
    hip = (at('LeftUpLeg') + at('RightUpLeg')) / 2; pel, che, hed = turn('Hips'), turn('Spine1'), turn('Head')
    yaw = np.unwrap(np.arctan2(pel[:, 0, 2], pel[:, 2, 2])); yaw = T.smooth(yaw[:, None], 1.6)[:, 0]; root = np.stack([T.smooth(hip[:, [k]], 1.9)[:, 0] for k in (0, 2)], 1)
    # the feet: how high they sit flat on the floor and how they're tipped then, from this take's own quiet moments
    ft = []
    for S in ('Left', 'Right'):
        an, to = at(S + 'Foot'), at(S + 'ToeBase'); d = to - an; la = turn(S + 'Foot')[:, :, 0]; yw = np.unwrap(np.arctan2(-la[:, 2], la[:, 0])); pit = np.arctan2(-d[:, 1], d[:, 0] * np.sin(yw) + d[:, 2] * np.cos(yw));      # (by which way it's across, not by its toes: a heel kicked right up has them pointing behind)
        sp = np.linalg.norm(np.gradient(an, axis=0), axis=1) * FPS; ft.append([an, to, d, pit, yw, sp])
    ft_len = np.mean([np.linalg.norm(T0[S + 'ToeBase'][1] - T0[S + 'Foot'][1]) for S in ('Left', 'Right')]) / leg
    tl = np.concatenate([f[1][:, 1] for f in ft]); fl = np.percentile(tl, 4)      # (the floor's under the ball of the foot: it's what's down longest)
    A = 0.093; p0 = np.arcsin(np.clip((A - 0.028) / ft_len, 0, 0.95)); ball = np.sqrt(ft_len ** 2 - (A - 0.028) ** 2) + 0.01; heel = -0.06; flo = fl - 0.028      # (an ankle's 8 cm up, the ball joint 2.5; in leg lengths)
    s, c = np.sin(yaw), np.cos(yaw); loc = lambda x, z: (x * c - z * s, x * s + z * c); feet = []
    vr = np.gradient(root, axis=0) * FPS; vrl = np.stack(loc(vr[:, 0], vr[:, 1]), 1); w = np.gradient(yaw) * FPS
    for k, S in enumerate(('Left', 'Right')):
        an, to, d, pit, yw, sp = ft[k]; pt = pit - p0; px, pz, h = rocker_inv(an[:, 0], an[:, 1] - flo, an[:, 2], pt, yw, A, ball, heel); P = np.stack([px, pz], 1); v = np.hypot(*(np.gradient(P, axis=0) * FPS).T)
        on = (h < 0.05) & (v < 1.0) | (h < 0.03) & (v < 1.5); R = [list(r) for r in runs(on)]; M = []
        for r in R:
            if M and r[0] - M[-1][1] <= 2: M[-1][1] = r[1]
            else: M.append(r)
        M = [r for r in M if r[1] - r[0] >= 4]; con = np.zeros(n); P2, h2 = P.copy(), h.copy(); slid = []
        dP, dh = np.zeros((n, 2)), np.zeros(n); wt = np.zeros(n)
        for x0, x1 in M:      # (down: exactly one spot, on the floor; eased in and out of it over the 5 frames either side)
            con[x0:x1] = 1; m = np.median(P[x0:x1], 0); slid.append(np.abs(P[x0:x1] - m).max()); E = 6; dP[x0:x1] = m - P[x0:x1]; dh[x0:x1] = -h[x0:x1]
            for q in range(1, E):
                e = 1 - T.unit(np.array([1.]))[0] * (q / E); e = e * e * (3 - 2 * e)
                for j, g in ((x0 - q, x0), (x1 - 1 + q, x1 - 1)):
                    if 0 <= j < n and not on[j] and e > wt[j]: wt[j] = e; dP[j] = (m - P[g]) * e; dh[j] = -h[g] * e
        P2 += dP; h2 = np.maximum(0, h2 + dh); lx, lz = loc(P2[:, 0] - root[:, 0], P2[:, 1] - root[:, 1]); fr = turn(S + 'UpLeg'); u = T.unit(at(S + 'Leg') - at(S + 'UpLeg'))
        # which way the knee goes, round the leg, as js/jointrules.js legFront counts it (in the body's own frame)
        n_ = T.unit(at(S + 'Foot') - at(S + 'UpLeg')); f = fr[:, :, 2]; nl = np.stack([*loc(n_[:, 0], n_[:, 2])], 1); fl_ = np.stack([*loc(f[:, 0], f[:, 2])], 1); vx, vy, vz = nl[:, 0], n_[:, 1], nl[:, 1]; kk = 1 / np.maximum(1e-3, 1 - vy)
        F = T.unit(np.stack([-vx * vz * kk, vz, 1 - vz * vz * kk], 1)); Rr = T.unit(np.stack([1 - vx * vx * kk, vx, -vx * vz * kk], 1)); fv = np.stack([fl_[:, 0], f[:, 1], fl_[:, 1]], 1); kn = np.arctan2((fv * Rr).sum(1), (fv * F).sum(1)); kn = (kn + np.pi) % (2 * np.pi) - np.pi
        feet.append(dict(x=lx, z=lz, h=h2, p=np.clip(pt, -0.7, 1.95), y=(yw - yaw + np.pi) % (2 * np.pi) - np.pi, k=T.smooth(np.clip(kn, -1.2, 1.2)[:, None], 8)[:, 0], on=con, slid=slid, v=np.linalg.norm(np.gradient(an, axis=0), axis=1) * FPS))
    Yi = T.axis('Y', -np.degrees(yaw)); q = lambda M: Ro.from_matrix(Yi @ M).as_quat(); hx, hz_ = loc(hip[:, 0] - root[:, 0], hip[:, 2] - root[:, 1]); ob = np.linalg.norm(T0['LeftUpLeg'][1] - T0['RightUpLeg'][1]) / leg / 2
    arms = [];
    for S in ('Left', 'Right'):
        for u, v in (('Arm', 'ForeArm'), ('ForeArm', 'Hand')): arms.append(np.einsum('nij,nj->ni', Yi, T.unit(at(S + v) - at(S + u))))
    cols = [q(pel), q(che), q(hed), *arms, np.stack([hx, hip[:, 1] - flo - A, hz_], 1)]
    for f, sg in zip(feet, (1, -1)): cols.append(np.stack([f['x'] - sg * ob, f['z'], f['h'], f['p'], f['y'], f['k']], 1))      # (sideways from under its own hip)
    cols.append(np.stack([vrl[:, 0], vrl[:, 1], w], 1)); X = np.concatenate(cols, 1); C = feet[0]['on'] + 2 * feet[1]['on']; o = dict(name=name, tag=tag, X=X, C=C, leg=leg)
    if tag == 'k':      # the moment of it: the foot at its fastest, a frame before (it slows on the ball)
        k = int(np.argmax([f['v'].max() for f in feet])); f = feet[k]; o['foot'] = k; o['hit'] = int(np.argmax(f['v'])); i = o['hit']; o['at'] = [float(f['x'][i]), float(f['z'][i]), float(f['h'][i])]; o['fast'] = float(f['v'][i] * 0.85)
    if PRINT: print(name.ljust(7), tag, n, 'down %.2f' % (np.mean(C > 0)), 'slid cm %.1f' % (85 * max([0] + feet[0]['slid'] + feet[1]['slid'])), 'hip %.2f..%.2f' % (X[:, 25].min(), X[:, 25].max()), 'foot low %.3f %.3f' % (np.percentile(feet[0]['h'], 5), np.percentile(feet[1]['h'], 5)), {k: o[k] for k in ('foot', 'hit', 'at', 'fast') if k in o})
    return o
# the scale each number's kept at (int16): turns and directions to 1, places to 4 leg lengths, how quick to 16
SC = np.array([1] * 12 + [1] * 12 + [2] * 3 + ([4, 4, 4, 2, 4, 2]) * 2 + [16, 16, 16]) / 32767
def main():
    clips, X, C, at = [], [], [], 0; W1 = 'w=1' in sys.argv
    if W1:
        b = open(OUT, 'rb').read(); hl = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + hl]); N, w = h['n'], h['w']; A = np.frombuffer(b, '<i2', N * w, 8 + hl).reshape(N, w) * SC; B = np.frombuffer(b, np.uint8, N, 8 + hl + N * w * 2)
        for c in h['clips']:
            if c['tag'] != 'w': X.append(A[c['at']:c['at'] + c['len']]); C.append(B[c['at']:c['at'] + c['len']]); clips.append(dict(c, at=at)); at += c['len']
    for L in LIST:
        if W1 and L[3] != 'w': continue
        o = one(*L); k = o['tag'] == 'k'; st = 1 if k else 2; x, c = o['X'][::st], o['C'][::st]; lo, hi = (0, len(x)) if k else (1, len(x) - 1)
        if k: lo, hi = max(0, o['hit'] - 75), min(len(x), o['hit'] + 55)
        for q in (0, 4, 8):      # (one way round all along, so two frames next to each other mix)
            for i in range(lo + 1, hi):
                if (x[i, q:q + 4] * x[i - 1, q:q + 4]).sum() < 0: x[i, q:q + 4] *= -1
        e = dict(n=o['name'], tag=o['tag'], at=at, len=hi - lo, fps=60 // st)
        if k: e.update(foot=o['foot'], hit=o['hit'] - lo)
        clips.append(e); X.append(x[lo:hi]); C.append(c[lo:hi]); at += hi - lo
    X = np.concatenate(X); C = np.concatenate(C).astype(np.uint8); I = np.clip(np.round(X / SC), -32767, 32767).astype('<i2'); head = json.dumps(dict(v=1, n=len(X), w=X.shape[1], sc=[float(a) for a in SC * 32767], clips=clips), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 8) % 4)
    with open(OUT, 'wb') as f: f.write(b'KAMV' + struct.pack('<I', len(head)) + head + I.tobytes() + C.tobytes())
    print(len(X), 'frames', X.shape[1], 'numbers', os.path.getsize(OUT) // 1024, 'KB', len(clips), 'takes; clipped', int((np.abs(X / SC) > 32767).sum()))
main()
