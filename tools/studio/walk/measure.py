# The same numbers for before, now and the real person: python3 measure.py <out (make.py's)> <before's bones.json (walk.mjs)> <07_01.bvh>
import sys, json, pickle, numpy as np
from take import *
from tracks import N
out, before, real = sys.argv[1:4]; ang = lambda a, b: np.degrees(np.arccos(np.clip((unit(a) * unit(b)).sum(-1), -1, 1)))
def table(P, fps, name, stride=None):
    """P: joints in the world, metres, walking along +z"""
    out_ = [np.degrees(np.arctan2(np.abs(P['el' + s][:, 0] - P['sh' + s][:, 0]), P['sh' + s][:, 1] - P['el' + s][:, 1])).mean() for s in 'lr']; el = [ang(P['el' + s] - P['sh' + s], P['ha' + s] - P['el' + s]) for s in 'lr']; hip = (P['hipl'] + P['hipr']) / 2; dz = np.abs(P['ankl'][:, 2] - P['ankr'][:, 2]); sl = []
    share = []
    for s in 'lr':      # (down: the ball of the foot, or the heel, still: under .35 m/s along the floor)
        v = np.min([np.linalg.norm(np.gradient(P[k + s][:, [0, 2]], axis=0), axis=1) * fps for k in ('ball', 'ank')], axis=0); on = v < .35; share.append(on.mean()); b = P['ball' + s]; still = np.linalg.norm(np.gradient(b[:, [0, 2]], axis=0), axis=1) * fps < .35; i = 0
        while i < len(on):
            if still[i]:
                e = i
                while e + 1 < len(on) and still[e + 1]: e += 1
                if e - i > .12 * fps and i > 0 and e < len(on) - 1: q = b[i:e + 1][:, [0, 2]]; sl.append(np.linalg.norm(q[-1] - q[0]))
                i = e
            i += 1
    kn = np.concatenate([ang(P['knee' + s] - P['hip' + s], P['ank' + s] - P['knee' + s]) for s in 'lr']); z = np.polyfit(np.arange(len(hip)) / fps, hip[:, 2], 1)[0]; y = hip[:, 1] - np.polyval(np.polyfit(np.arange(len(hip)), hip[:, 1], 1), np.arange(len(hip))); w = int(1.05 * fps); sm = np.convolve(np.pad(y, 1, mode='edge'), [.25, .5, .25], 'valid'); up = np.median([np.ptp(sm[i:i + w]) for i in range(max(1, len(sm) - w))])
    r = dict(arms_out=round(float(np.mean(out_)), 0), elbow=f'{min(e.min() for e in el):.0f} to {max(e.max() for e in el):.0f}', step_cm=round(100 * float(dz.max()), 0), hips_cm=round(100 * float(up), 1), slide_mm=round(1000 * float(np.median(sl)), 0) if sl else None, down_pct=round(100 * float(np.mean(share))), knee=f'{kn.min():.0f} to {kn.max():.0f}', speed=round(float(z), 2)); print(name, r); return r
B = json.load(open(before)); P = {k: np.array([f[k] for f in B]) for k in B[0]}; P.update({'ball' + s: P['toe' + s] for s in 'lr'}); T = dict(before=table(P, 30, 'before'))
d = pickle.load(open(out + '/fit.pkl', 'rb')); r, c = d['R']['walk'], d['C']['walk']; F = json.load(open(out + '/film.json')); nm = F['names']; M = np.fromfile(out + '/walk.f32', '<f4').reshape(-1, len(nm), 3, 4)[:N]; st = F['stride']; X = np.concatenate([M[:, :, :, 3] + [0, 0, st * i] for i in range(4)]); j = lambda n: X[:, nm.index(n)]; P = {}
for s in 'lr': P.update({'sh' + s: j('upperarm_' + s), 'el' + s: j('forearm_' + s), 'ha' + s: j('hand_' + s), 'hip' + s: j('thigh_' + s), 'knee' + s: j('shin_' + s), 'ank' + s: j('foot_' + s), 'ball' + s: j('toe_' + s)})
T['now'] = table(P, 60, 'now')
W = read(real); W = {k: v[1][1:] for k, v in W.items()}; h = W['Hips']; dd = h[-1] - h[0]; H = axis('Y', -np.degrees(np.arctan2(dd[0], dd[2]))); leg = np.linalg.norm(np.diff([W[k] for k in ('LeftUpLeg', 'LeftLeg', 'LeftFoot')], axis=0), axis=2).mean(1).sum(); sc = .491 * 1.68 / leg; P = {}      # (at Tommy's height, with an ordinary person's legs)
for s, S in (('l', 'Left'), ('r', 'Right')): P.update({a + s: W[S + b] @ H.T * sc for a, b in dict(sh='Arm', el='ForeArm', ha='Hand', hip='UpLeg', knee='Leg', ank='Foot', ball='ToeBase').items()})
T['real'] = table(P, 60, 'real'); json.dump(T, open(out + '/table.json', 'w'))
