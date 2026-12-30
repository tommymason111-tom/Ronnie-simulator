# IS EVERY JOINT OF A HANGING HAND WHERE A REAL ONE RESTS? Read off the finished skin (the middle of the flesh at each joint), not off the numbers it was posed with, against tools/rig/limits.json's
# `easy` range. (The bends of the fingers and thumb come off the skin; the wrist, the forearm's roll and a hinge's sideways turn off the bones the skin was hung on.) python3 handcheck.py <body_hands.pkl> [limits.json]
import sys, os, json, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skin, handpose as H
from geo import *
def seen(P, F, wdig, info, q):
    """angles in degrees off the skin P: wdig(digit) -> each point's share of that digit; info: the hand's own bones as put (for where the knuckles are and which way the palm faces)"""
    e = V3(q, 1, 1); f = info['frame']; P = (P * e - info['wrist'] * e) @ f; F = F if q > 0 else F[:, ::-1]; b = {k: ((v[1] * e - info['wrist'] * e) @ f) if isinstance(v, tuple) else (v * e - info['wrist'] * e) @ f for k, v in info['bones'].items()}; R = {k: f.T @ (v[0] * e[:, None]) for k, v in info['bones'].items() if isinstance(v, tuple)}; o = {}; mid = lambda c: (c.max(0) + c.min(0)) / 2
    arm = []
    for t in (-.10, -.05):
        s = section(P, F, V3(t, 0, 0), V3(1, 0, 0)); s = s[np.linalg.norm(s[:, 1:], axis=1) < .062]; arm.append(mid(s))
    J = {}
    for d in H.DIG:
        on = (wdig(d) > .6)[F].all(1); p = [b[d + '1'], b[d + '2'], b[d + '3'], b[d + '_tip']]; p = [np.array(x) for x in p]
        for _ in range(3):
            for k in (1, 2): x = unit(unit(p[k] - p[k - 1]) + unit(p[k + 1] - p[k])); c = mid(section(P, F[on], p[k], x)); c = c - p[k]; p[k] = p[k] + c - (c @ x) * x
        J[d] = p
    hx = R['hand'][:, 0]; Rh = R['hand']; o['wrist'] = dict(bend=np.degrees(np.arctan2(hx[2], hx[0])), side=-np.degrees(np.arctan2(hx[1], hx[0])))
    palm = f @ Rh[:, 2]; o['forearm'] = dict(roll=np.degrees(np.arctan2(-palm[2], -palm[0])))
    for d in H.DIG:
        p = [Rh.T @ x for x in J[d]]; v = [unit(p[i + 1] - p[i]) for i in range(3)]; A = [Rh.T @ R[f'{d}{i}'] for i in (1, 2, 3)]; bend = lambda i: np.degrees(np.arctan2(v[i + 1] @ A[i][:, 2], v[i + 1] @ A[i][:, 0])) - np.degrees(np.arctan2(v[i] @ A[i][:, 2], v[i] @ A[i][:, 0])); side = lambda i: np.degrees(np.arcsin(np.clip((A[i + 1][:, 0]) @ A[i][:, 1], -1, 1)))
        if d == 'thumb': o[d] = dict(out=np.degrees(np.arctan2(v[0][1], v[0][0])), forward=np.degrees(np.arcsin(v[0][2])), knuckle=bend(0), end=bend(1), end_side=side(1))
        else: s = np.degrees(np.arctan2(v[0][1], v[0][0])); o[d] = dict(knuckle=np.degrees(np.arctan2(v[0][2], np.hypot(v[0][0], v[0][1]))), side=s, middle=bend(0), end=bend(1), middle_side=side(0), end_side=side(1))
    return o
def against(o, L, index_bone=8.):
    """[(joint, angle, easy range, inside?)] by the table's names"""
    r = lambda j, a: L[j][a]['easy'] if isinstance(L[j][a], dict) else L[j][a]; row = [('forearm roll', o['forearm']['roll'], r('forearm', 'roll')), ('wrist bend', o['wrist']['bend'], r('wrist', 'bend')), ('wrist side', o['wrist']['side'], r('wrist', 'side')), ('thumb base out', o['thumb']['out'] - index_bone, r('thumb_base', 'out')), ('thumb base across', o['thumb']['forward'], r('thumb_base', 'across')), ('thumb knuckle', o['thumb']['knuckle'], r('thumb_knuckle', 'bend')), ('thumb end', o['thumb']['end'], r('thumb_end', 'bend'))]
    for d in H.FING: row += [(d + ' knuckle', o[d]['knuckle'], r('finger_knuckle', 'bend')), (d + ' knuckle side', o[d]['side'], r('finger_knuckle', 'side')), (d + ' middle', o[d]['middle'], r('finger_middle', 'bend')), (d + ' end', o[d]['end'], r('finger_end', 'bend'))]
    row += [('hinges, most sideways', max((abs(o[d][k]) for d in H.DIG for k in ('middle_side', 'end_side') if k in o[d]), default=0), [0, .5])]; return [(n, float(a), e, e[0] <= a <= e[1]) for n, a, e in row]
def table(w, L):
    from whole import BN as BN0
    BN = w.get('BN', BN0); m, Q = w['m'], w['Q']; rows = {}
    for sd, q in (('l', 1), ('r', -1)):
        i = w['hands'][sd]; near = np.linalg.norm(Q - i['wrist'], axis=1) < .28; k = near[m['F']].all(1); u = np.unique(m['F'][k]); mp = np.full(len(Q), -1); mp[u] = np.arange(len(u)); W = m['W'][u]; wd = lambda d: W[:, [BN.index(f'{d}_0{x}_{sd}') for x in (1, 2, 3)]].sum(1); rows[sd] = against(seen(Q[u], mp[m['F'][k]], wd, i, q), L)
    return rows
if __name__ == '__main__':
    L = json.load(open(sys.argv[2])); t = table(pickle.load(open(sys.argv[1], 'rb')), L); bad = 0
    for a, b in zip(t['l'], t['r']): print('%-22s left %5.1f  right %5.1f  easy %4g to %g%s' % (a[0], a[1], b[1], *a[2], '' if a[3] and b[3] else '   OUTSIDE')); bad += not (a[3] and b[3])
    print('outside:', bad)
