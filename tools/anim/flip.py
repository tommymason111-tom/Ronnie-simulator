# THE BACKFLIP, from a recorded person doing one on the spot (CMU motion capture, free to use: 87_04, https://mocap.cs.cmu.edu):
#   python3 tools/anim/flip.py <87_04.bvh> js/emotekit/flipdata.js
# In turns and leg lengths, facing +z, left +x, 30 pictures a second, so js/emotekit/moves.js can put it on anybody. The file says 120 pictures a second,
# but his weight falls at 9.8 m/s2 only if it's 60: that's its real speed. What's changed from the recording: he comes down where he went up (it drifts back most of a
# metre: what's taken off grows evenly, so gravity still has him), he tucks tighter, he lands with his back a third as folded and sits deeper into it, his feet stay put on the floor, and both sides are led a little towards each other.
import sys, numpy as np; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../studio/walk')
from take import read, smooth, smooth_rot, axis, unit, SIDE, Ro
from tracks import mix, ease, MIR
SRC, OUT = sys.argv[1:3]; FPS = 60; OFF, ON = 117, 153; A, B = OFF - 40, ON + 46      # (pictures in the file: off the floor, back on it, the first and last used)
W = read(SRC, fps=120); T = {k: (r[0], p[0]) for k, (r, p) in W.items()}; W = {k: (smooth_rot(r[1:], 9), smooth(p[1:], 10)) for k, (r, p) in W.items()}
leg = sum(np.linalg.norm(T[a][1] - T[b][1]) for a, b in (('LeftUpLeg', 'LeftLeg'), ('LeftLeg', 'LeftFoot'))); face = lambda v: axis('Y', -np.degrees(np.arctan2(-v[2], v[0]))); F0 = face(T['LeftUpLeg'][1] - T['RightUpLeg'][1]); d = (W['LeftUpLeg'][1] - W['RightUpLeg'][1])[:90].mean(0); H = face(d)
turn = lambda k: H @ W[k][0] @ T[k][0].T @ F0.T; at = lambda k: W[k][1] @ H.T / leg
o = dict(pelvis=turn('Hips'), chest=turn('Spine1'), head=turn('Head')); hip = (at('LeftUpLeg') + at('RightUpLeg')) / 2
for s, S, q in SIDE:
    o['uArm' + s], o['lArm' + s] = unit(at(S + 'ForeArm') - at(S + 'Arm')), unit(at(S + 'Hand') - at(S + 'ForeArm')); o['ank' + s] = at(S + 'Foot'); o['knee' + s] = at(S + 'Leg') - (at(S + 'UpLeg') + at(S + 'Foot')) / 2; f = at(S + 'ToeBase') - at(S + 'Foot'); o['foot' + s] = f

# ---- told from how he stands (a recording's skeleton has a lean of its own), and both sides led a third of the way to each other
st = slice(20, 66); mean = lambda M: (lambda u, s_, v: u @ v)(*np.linalg.svd(M[st].mean(0))); n = len(hip)
def level(M): e = Ro.from_matrix(mean(M)).as_euler('YXZ'); return Ro.from_euler('YXZ', [e[0], e[1], e[2]]).as_matrix()
for k in ('pelvis', 'chest', 'head'): o[k] = o[k] @ level(o[k]).T
E = .5; m = lambda k: k[:-1] + ('R' if k[-1] == 'L' else 'L'); r = {}
for k, x in o.items(): y = o[m(k)] if k[-1] in 'LR' and k not in ('pelvis', 'chest', 'head') else x; r[k] = mix(x, MIR @ y @ MIR, E) if x.ndim == 3 else x * (1 - E) + y * [-1, 1, 1] * E if not k.startswith('ank') else x
mid = (r['ankL'] + r['ankR']) / 2; f = np.arange(n, dtype=float); tilt = {}
for s in 'LR':      # (how far each foot's tipped, toes down +, counted right round with the shin. In the air the recorded toes can't be trusted: pointed, then ready for the floor)
    k = r['ank' + s] - hip; k = k - (r['knee' + s] + k / 2); sh = np.unwrap(np.arctan2(-k[:, 2], -k[:, 1])); v = r['foot' + s]; a = np.arctan2(-v[:, 1], v[:, 2]); a = np.clip(a - a[st].mean(), 0, .7); g = np.radians(9) * (1 - ease((f - ON) / 5)) - 2 * np.pi
    air = sh + np.radians(30) * ease((f - OFF) / 8) * (1 - ease((f - (ON - 16)) / 14)); a = a + (air - a) * ease((f - OFF) / 7); tilt[s] = smooth(a + (g - a) * ease((f - (ON - 7)) / 7), 12)
tip = (tilt['L'] + tilt['R']) / 2; tip = {s: tip * .7 + tilt[s] * .3 for s in 'LR'}
# ---- where he is: from the spot he's stood on, the drift back taken off evenly while he's in the air (corners rounded)
z0, z1 = mid[A:OFF - 6, 2].mean(), mid[ON + 2:ON + 8, 2].mean(); a0, a1, b0, b1 = OFF - 10, OFF + 4, ON - 4, ON + 10; v = np.clip(np.minimum((f - a0) / (a1 - a0), (b1 - f) / (b1 - b0)), 0, 1); d = np.cumsum(v); d = z0 + (z1 - z0) * d / d[-1]; e = ease((f - 84) / 20); d = mid[:, 2] * (1 - e) + d * e      # (his heels coming up shuffle his feet a little)
x0 = mid[st, 0].mean(); xd = x0 + (mid[ON:ON + 8, 0].mean() - x0) * np.clip((f - OFF) / (ON - OFF), 0, 1); H0 = hip[st].mean(0); hp = hip - np.stack([xd + (H0[0] - x0), np.full(n, H0[1]), d], 1); hp[:, 0] *= .5; hp[:, 2] -= (hip - mid)[st, 2].mean() * (1 - ease((f - 84) / 20))
tuck = 1 - .24 * ease((f - OFF - 6) / 9) * (1 - ease((f - (ON - 17)) / 12)); lift = {s: (r['ank' + s] - hip) * tuck[:, None] for s in 'LR'}      # (tuck: his knees in tighter than the recorded man's)
ank = {s: hp + lift[s] + [0, H0[1], 0] for s in 'LR'}; flat_y = np.mean([r['ank' + s][st, 1].mean() for s in 'LR']); spread = np.mean([abs(r['ank' + s] - mid)[st, 0].mean() for s in 'LR'])
for s, q in (('L', 1), ('R', -1)): ank[s] = ank[s] - [q * spread, flat_y, 0]
# ---- the landing: less folded over, and from there straight up to a stand (the recorded man hops back a step)
up = ease((f - (ON + 7)) / 30.); eye = np.tile(np.eye(3), (n, 1, 1)); less = ease((f - (ON - 9)) / 12.) * .68
for k, w in (('pelvis', less), ('chest', less), ('head', less * 1.6)): r[k] = mix(mix(r[k], eye, w), eye, ease((f - (ON + (7 if k == 'pelvis' else 9 if k == 'chest' else 6))) / 30.))
hp = hp * (1 - up)[:, None]; hp[:, 2] += .05 * less / .5 * (1 - up); hp[:, 1] -= .09 * ease((f - ON) / 7) * (1 - up)      # (sat a little deeper into it)
for s in 'LR':      # (an arm goes about 50 degrees behind a back, not the 70 his bones say as he winds up: eased in, the forearm with it)
    u, l = unit(r['uArm' + s]), unit(r['lArm' + s]); C = r['chest']; c = np.einsum('nji,nj->ni', C, u); a = np.degrees(np.arctan2(c[:, 2], -c[:, 1])); over = 4 * np.logaddexp(0, (-a - 46) / 4) * ((a < 0) & (a > -120)); over = smooth(over, 9); Q = C @ axis('X', -over) @ np.swapaxes(C, 1, 2); r['uArm' + s], r['lArm' + s] = np.einsum('nij,nj->ni', Q, u), np.einsum('nij,nj->ni', Q, l)
# ---- small: 30 a second, whole numbers (1/8192), base64
J = np.arange(A, B + 1, 2); quat = lambda M: (lambda e: np.array([e[0]] + [e.__setitem__(i, e[i] * np.sign(e[i] @ e[i - 1])) or e[i] for i in range(1, len(e))]))(Ro.from_matrix(M[J]).as_quat())
cols = [quat(r[k]) for k in ('pelvis', 'chest', 'head')] + [r[k + s][J] for s in 'LR' for k in ('uArm', 'lArm')] + [hp[J]] + [ank[s][J] for s in 'LR'] + [r['knee' + s][J] for s in 'LR'] + [np.stack([tip[s][J] / 2 for s in 'LR'], 1)]; X = np.concatenate(cols, 1); assert abs(X).max() < 3.99, abs(X).max()
import base64; b = base64.b64encode(np.round(X * 8192).astype('<i2').tobytes()).decode(); meta = dict(n=len(J), w=X.shape[1], fps=30, off=round((OFF - A) / 60, 4), on=round((ON - A) / 60, 4))
open(OUT, 'w').write(f"// THE BACKFLIP as recorded from a real one (made by tools/anim/flip.py: what's in each picture is told there; js/emotekit/moves.js plays it)\nexport const FLIP = {{ {', '.join(f'{k}: {v}' for k, v in meta.items())}, d: '{b}' }};\n"); print(meta, len(b) // 1024, 'KB')
if len(sys.argv) > 3:
    np.set_printoptions(suppress=True, precision=2, linewidth=220); P = lambda M: np.degrees(np.arctan2(M[:, 2, 1], M[:, 1, 1]))
    for i in range(A, B + 1, 4): print(i, 'hip', hp[i], 'pelvis', P(r['pelvis'])[i].round(), 'chest', P(r['chest'])[i].round(), 'head', P(r['head'])[i].round(), 'ankL', ank['L'][i], 'tip', np.degrees(tip['L'][i]).round(), 'uL', r['uArmL'][i], 'lL', r['lArmL'][i])
