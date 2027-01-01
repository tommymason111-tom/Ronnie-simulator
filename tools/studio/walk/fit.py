# A movement put on ONE PERSON's own bones: their arms, legs, neck and body keep their lengths exactly; only turns change.
# What comes in (tracks.py) is turns, and places counted in leg lengths, so the same movement fits anybody. What's worked out here is what
# depends on the person: where each foot lands and rolls (heel, flat, ball, toe: the point on the floor never moves), how high the hips can
# be with the knees never locked, and both legs reaching from one to the other.
import numpy as np
from take import *
SOFT = 9.0                                      # the straightest a knee ever gets, degrees
class Person:
    """joints by name (a rig's own, metres, standing on y = 0) and the shoe: how far the back of the heel, the ball and the tip are from the ankle"""
    def __init__(o, J, heel=None, tip=None):
        o.J = {k: np.array(v, float) for k, v in J.items()}; j = o.J; o.thigh = np.linalg.norm(j['shin_l'] - j['thigh_l']); o.shin = np.linalg.norm(j['foot_l'] - j['shin_l']); o.leg = o.thigh + o.shin; o.half = j['thigh_l'][0]
        t = j['toe_l'] - j['foot_l']; o.splay = np.degrees(np.arctan2(t[0], t[2])); o.ah = j['foot_l'][1]; o.ball = np.array([np.hypot(t[0], t[2]), j['toe_l'][1]]); o.heel = -.42 * o.ball[0] if heel is None else heel; o.tip = 1.5 * o.ball[0] if tip is None else tip
def rx(d): return axis('X', d)
def ry(d): return axis('Y', d)
def roll(p, th, bend=34.):
    """a foot on the floor, tipped th degrees (+ toes up on the back of the heel, - heel up on the ball and then the tip): where the ankle is from where it stands flat (forward, up), and the toes' own tip"""
    th = np.asarray(th, float); up = np.maximum(th, 0); dn = np.maximum(-th, 0); ta = 6 * np.logaddexp(0, (dn - bend) / 6) - 6 * np.logaddexp(0, -bend / 6)
    R = lambda d, v: np.stack([np.cos(np.radians(d)) * v[0] - np.sin(np.radians(d)) * v[1], np.sin(np.radians(d)) * v[0] + np.cos(np.radians(d)) * v[1]], -1)      # (d degrees toes up, on (forward, up))
    A0 = np.array([0, p.ah]); H, B, T = np.array([p.heel, 0]), p.ball, np.array([p.tip, 0]); a = H + R(up, A0 - H); b = T + R(-ta, B - T); c = b + R(-dn, A0 - B); return np.where((th > 0)[..., None], a, c) - A0, np.where(th > 0, th, -ta)
def foot_low(p, ank, th, toe):
    """the lowest point of the shoe, given the ankle's height and both tips"""
    s, c = np.sin(np.radians(th)), np.cos(np.radians(th)); h = ank + p.heel * s - p.ah * c; b = ank + p.ball[0] * s + (p.ball[1] - p.ah) * c; t = b + (p.tip - p.ball[0]) * np.sin(np.radians(toe)) - p.ball[1] * np.cos(np.radians(toe)); return np.minimum(h, np.minimum(t, b - p.ball[1] * np.cos(np.radians(toe)))), h, t
def ease(t): t = np.clip(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def bases(a, h):
    """a limb's own axes: along it, across it (the hinge), and the third"""
    a = unit(a); h = unit(h - (h * a).sum(-1, keepdims=True) * a); return np.stack([a, h, np.cross(a, h)], -1)
ELBOW = 6.5                                     # and an elbow
def bent(a, f, q):
    """the forearm, its elbow never straighter than ELBOW: eased off as it comes near"""
    el = np.degrees(np.arccos(np.clip((a * f).sum(1), -1, 1))); want = ELBOW + 2.5 * np.logaddexp(0, (el - ELBOW) / 2.5); h = np.cross(a, f); h0 = np.tile(-LF, (len(a), 1)); w = np.clip((el - 5) / 12, 0, 1)[:, None]; h = unit(unit(h) * w + h0 * (1 - w)); h = unit(h - (h * a).sum(1, keepdims=True) * a); return np.einsum('nij,nj->ni', Ro.from_rotvec(np.radians(want)[:, None] * h).as_matrix(), a)
def feet(p, c):
    """c: hip (n x 3: across, up, along), per foot ank (from the hips, its height from where it is stood flat), pitch, yaw, and stands: [(first, last frame, x, z, yaw)]; places in leg lengths. -> each ankle (m), how the foot and toes tip, its yaw, and when it's down"""
    n = len(c['hip']); o = {}; t = np.arange(n); hip = c['hip'] * p.leg; k = np.exp(-.5 * (np.arange(-8, 9) / 2.5) ** 2); k /= k.sum()
    for s in 'LR':
        q = 1 if s == 'L' else -1; src = c['ank' + s] * p.leg + hip * [1, 0, 1] + [0, p.ah, 0]; th = c['pitch' + s]; S = c['stands' + s]; d, flat = roll(p, th); lab = np.full(n, -1); ends = []; M = []
        for i, (a, b, x, z, yaw) in enumerate(S):      # (stood on: the ankle goes round the point of the shoe that's on the floor)
            m = np.array([x * p.leg, p.ah, z * p.leg]) + d[:, :1] * np.array([np.sin(np.radians(yaw)) * q, 0, np.cos(np.radians(yaw))]) + d[:, 1:] * UP; M.append(m); lab[(t >= a) & (t <= b)] = i; e = m - src; i0, i1 = int(np.clip(np.ceil(a), 0, n - 2)), int(np.clip(np.floor(b), 1, n - 1)); ends.append((i0, e[i0], e[i0 + 1] - e[i0], i1, e[i1], e[i1] - e[i1 - 1]))
        A, yaw, toe, u = src.copy(), np.zeros(n), th.copy(), np.zeros(n)
        for i, (a, b, x, z, yw) in enumerate(S):
            ss = lab == i; A[ss] = M[i][ss]; yaw[ss] = yw; toe[ss] = flat[ss]
            if i + 1 < len(S):      # (in the air: the recorded path, led from where, and how fast, this foot left to where and how fast it lands)
                a2, yw2 = S[i + 1][0], S[i + 1][4]; ss = (t > b) & (t < a2); u[ss] = (t[ss] - b) / (a2 - b); e = ease(u[ss])[:, None]; _, _, _, i1, e1, v1 = ends[i]; i0, e0, v0 = ends[i + 1][:3]; s1, s0 = (t[ss] - i1)[:, None], (i0 - t[ss])[:, None]; A[ss] += (e1 + v1 * s1 * np.exp(-s1 / 3.)) * (1 - e) + (e0 - v0 * s0 * np.exp(-s0 / 3.)) * e; yaw[ss] = yw + (yw2 - yw) * e[:, 0]; g0 = 1 - ease((t[ss] - b) / 9.); toe[ss] = th[ss] * (1 - g0) + flat[ss] * g0
        low = foot_low(p, A[:, 1], th, toe)[0]; need = np.maximum(0, .014 * np.sin(np.pi * u) ** .5 - low) * (lab < 0); need = np.maximum(need, np.convolve(need, k, 'same') * np.sin(np.pi * u) ** .5 * 1.2); A[:, 1] += need
        o['A' + s], o['th' + s], o['toe' + s], o['yaw' + s], o['stand' + s], o['low' + s] = A, th, toe, yaw, lab, low + need
    return o
def solve(p, c):
    """every part's turn from the person's own bind pose, and where the hips are (m)"""
    F = feet(p, c); n = len(c['hip']); hip = c['hip'] * p.leg; R = c['pelvis']; top = np.full(n, 9.); hj = {}
    for s in 'LR':      # (each hip joint, from the middle of the hips)
        q = 1 if s == 'L' else -1; hj[s] = np.einsum('nij,j->ni', R, np.array([q * p.half, 0, 0])); d = np.sqrt(p.thigh ** 2 + p.shin ** 2 + 2 * p.thigh * p.shin * np.cos(np.radians(SOFT))); h = hip + hj[s] - F['A' + s]; top = np.minimum(top, F['A' + s][:, 1] + np.sqrt(np.maximum(1e-6, d * d - h[:, 0] ** 2 - h[:, 2] ** 2)) - hj[s][:, 1])
    want = c['hip'][:, 1] * p.leg + p.ah; over = np.maximum(0, want - top); k = np.exp(-.5 * (np.arange(-24, 25) / 5.) ** 2); k /= k.sum(); cut = over.copy()
    for _ in range(12): cut = np.maximum(cut, over); cut = np.convolve(np.pad(cut, 24, mode='edge'), k, 'valid')
    e = np.maximum(0, over - cut); 
    for _ in range(40):
        if e.max() < 5e-4: break
        cut += np.convolve(np.pad(e, 24, mode='edge'), k, 'valid') * 1.6; e = np.maximum(0, over - cut)
    y = np.minimum(want - cut, top + .0004); o = dict(root=np.stack([hip[:, 0], y, hip[:, 2]], 1), F=F, cut=cut, over=over); C = o['root']
    for s in 'LR':
        q = 1 if s == 'L' else -1; h = C + hj[s]; A = F['A' + s]; v = A - h; D = np.linalg.norm(v, axis=1); D = np.minimum(D, p.thigh + p.shin - 1e-6); cosk = (D * D - p.thigh ** 2 - p.shin ** 2) / (2 * p.thigh * p.shin); kn = np.arccos(np.clip(cosk, -1, 1)); al = np.arctan2(p.shin * np.sin(kn), p.thigh + p.shin * np.cos(kn)); u = unit(v)
        py = np.degrees(np.arctan2(R[:, 0, 2], R[:, 2, 2])); ky = .55 * F['yaw' + s] * q + .45 * py; lat = np.stack([np.cos(np.radians(ky)), 0 * ky, -np.sin(np.radians(ky))], 1); lat = unit(lat - (lat * u).sum(1, keepdims=True) * u); f = np.cross(u, lat)
        T = u * np.cos(al)[:, None] + f * np.sin(al)[:, None]; K = h + T * p.thigh; Sh = unit(A - K); o['knee' + s] = np.degrees(kn); o['K' + s], o['H' + s] = K, h
        jt = {k: p.J[f'{k}_l'] * [q, 1, 1] for k in ('thigh', 'shin', 'foot')}; h0 = ry(4.) @ LF if q > 0 else ry(-4.) @ LF
        o['uLeg' + s] = bases(T, lat) @ bases(jt['shin'] - jt['thigh'], h0).T; o['lLeg' + s] = bases(Sh, lat) @ bases(jt['foot'] - jt['shin'], h0).T
        fb = ry(q * p.splay).T; o['foot' + s] = ry(q * F['yaw' + s]) @ rx(-F['th' + s]) @ fb; o['toe' + s] = ry(q * F['yaw' + s]) @ rx(-F['toe' + s]) @ fb
    o['pelvis'], o['chest'], o['head'] = R, c['chest'], c['head']
    for s in 'LR':      # (arms: where each half points, the elbow's hinge, the palm)
        q = 1 if s == 'L' else -1; a, f = c['uArm' + s], bent(c['uArm' + s], c['lArm' + s], q); el = np.degrees(np.arccos(np.clip((a * f).sum(1), -1, 1))); inn = c.get('turn', 16.); h0 = np.tile(-(ry(-q * inn) @ LF), (n, 1)); h1 = np.cross(a, f); w = np.clip((el - 6) / 18, 0, 1)[:, None]; w = w * w * (3 - 2 * w); h = unit(h0 * (1 - w) + w * unit(h1)); o['elbow' + s] = el
        aT = np.array([q, 0, 0.]); hT = np.array([0, -q, 0.]); o['uArm' + s] = bases(a, h) @ bases(aT, hT).T; o['lArm' + s] = bases(f, h) @ bases(aT, hT).T
        hd = c.get('hang', {}).get(s, dict(roll=14., bend=4., side=6.)); b = bases(f, h); turned = lambda v, d: Ro.from_rotvec(np.radians(np.broadcast_to(d, (n,)))[:, None] * v).as_matrix(); pr = q * hd['roll']; full = turned(b[:, :, 0], pr); hh = np.einsum('nij,nj->ni', full, b[:, :, 1])      # (forearm rolled, then the wrist: towards the little finger, towards the palm, and its bit of swing)
        o['hand' + s] = turned(np.cross(b[:, :, 0], q * hh), hd['bend']) @ turned(hh, c['wrist' + s] - hd['side']) @ full @ o['lArm' + s]; o['roll' + s] = turned(b[:, :, 0], pr * .5) @ o['lArm' + s]
    return o
