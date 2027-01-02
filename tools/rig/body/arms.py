# HIS ARMS AS THICK AS THE ORIGINAL'S, AND THE BODY LESS BIG BESIDE THEM (the owner, 31 December 2026: "his arms look tiny compared to his body. Is his body too big? I need his arms the same size still as the original model")
# Lengths don't change. slim(w, s): chest, waist, hips and the tops of the thighs s times as wide and deep, the shoulders in with them; head, neck, arms, hands, knees down stay their size.
# python3 tools/rig/body/arms.py <work folder> [the body to start from: hips75] [100 94 88 ...: how big the trunk is left, in hundredths]  -> <work folder>/arms<nnn>.pkl (glb.py writes the model from it, as hips.py does)
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body import *
FAT = Pch([-1, .05, .20, .50, .65, .80, .95, 1.05, 1.10, 1.25, 1.40, 1.60, 1.80, 1.95, 2.1, 4], [1, 1, 1.02, 1.05, 1.065, 1.09, 1.105, 1.105, 1.095, 1.035, 1.02, 1.005, 1.012, 1.025, 1.0, 1.0])      # (0 the shoulder, 1 the elbow, 2 the wrist: how much thicker, from the original's own forearm, measured)
def stood(w): return {n: (w['T'][n] @ np.r_[w['J'][n], 1])[:3] for n in w['J']}
def rebound(w, Q, want):
    """bound again so that he stands at Q with his joints at `want`, every turn as it was"""
    T, J, PA = w['T'], w['J'], w['PA']; tn = {n: (np.linalg.inv(T[PA[n]]) @ T[n] if PA[n] else T[n])[:3, :3] for n in J}; J2 = {n: v.copy() for n, v in J.items()}
    for _ in range(12):
        M = {}; done = lambda n: M[n] if n in M else M.setdefault(n, (done(PA[n]) if PA[n] else np.eye(4)) @ about(J2[n], tn[n])); [done(n) for n in J2]
        for n, p in want.items(): J2[n] = J2[n] + M[n][:3, :3].T @ (p - (M[n] @ np.r_[J2[n], 1])[:3])
    print('joints out by, mm', round(1000 * max(np.linalg.norm((M[n] @ np.r_[J2[n], 1])[:3] - want[n]) for n in want), 3)); m = dict(w['m']); m['P'] = unpose(m, w['BN'], M, Q); return dict(w, m=m, Q=Q, T=M, J=J2)
def thicker(w):
    m, Q = w['m'], w['Q'].copy(); BN = w['BN']; at = stood(w)
    for sd, q in (('l', 1), ('r', -1)):
        S_, E, W = at['upperarm_' + sd], at['forearm_' + sd], at['hand_' + sd]; col = [i for i, b in enumerate(BN) if b.startswith(('upperarm', 'forearm')) and b.endswith('_' + sd)]; hc = [i for i, b in enumerate(BN) if b.startswith(('hand', 'thumb', 'index', 'middle', 'ring', 'little')) and b.endswith('_' + sd)]
        a = m['W'][:, col].sum(1); h = m['W'][:, hc].sum(1); near = (a + h > .02) & (Q[:, 0] * q > 0); d1, d2 = unit(E - S_), unit(W - E); l1, l2 = np.linalg.norm(E - S_), np.linalg.norm(W - E)
        t1, t2 = (Q - S_) @ d1 / l1, (Q - E) @ d2 / l2; k = smooth((t1 - .85 + t2) / .30 + .0); k = np.clip(k, 0, 1); t = t1 * (1 - k) + (1 + t2) * k
        c = np.zeros((61, 3)); ts = np.linspace(.0, 2.1, 61); full = near & (a + h > .9)      # (the middle of the arm all the way down it)
        for i, u in enumerate(ts): on = full & (np.abs(t - u) < .06); c[i] = np.nan if on.sum() < 12 else (Q[on].min(0) + Q[on].max(0)) / 2
        ok = np.isfinite(c[:, 0]); c = np.stack([np.interp(ts, ts[ok], np.convolve(np.pad(c[ok, j], 2, 'edge'), np.ones(5) / 5, 'valid')) for j in range(3)], 1); mid = np.stack([np.interp(t, ts, c[:, j]) for j in range(3)], 1)
        ax = d1 * (1 - k)[:, None] + d2 * k[:, None]; ax /= np.linalg.norm(ax, axis=1, keepdims=True); r = Q - mid; r = r - (r * ax).sum(1)[:, None] * ax; g = (FAT(np.clip(t, -1, 4)) - 1) * smooth((a - .35) / .55) * near * (1 - smooth(h / .8)); Q = Q + g[:, None] * r
    return rebound(w, Q, at)
def slim(w, s):
    m, Q = w['m'], w['Q'].copy(); BN = w['BN']; low = Q[:, 1].min(); at = stood(w); sx = at['upperarm_l'][0]; arm = np.clip(m['W'][:, w['I']['armcols']].sum(1), 0, 1); hd = np.zeros(len(Q), bool); hd[np.unique(m['F'][m['tag'] == 'head'])] = 1
    def move(P, a):
        y = P[:, 1] - low; x = np.abs(P[:, 0]); up = smooth((y - 1.27) / .12); body = smooth((y - .50) / .22) * (1 - s); dx = body * (x * (1 - up) + sx * smooth((x - .058) / (sx - .058)) * up) * (1 - a) + a * (1 - s) * sx
        dz = body * (P[:, 2] - .004) * (1 - smooth((y - 1.30) / .13)) * (1 - a); return P - np.c_[np.sign(P[:, 0]) * dx, 0 * dx, dz]
    Q2 = move(Q, arm); Q2[hd] = Q[hd]; want = {}
    for n, p in at.items(): isarm = n.startswith(('upperarm', 'forearm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little')); want[n] = move(p[None], np.array([1. if isarm else 0.]))[0] if n not in ('neck', 'head') and abs(p[0]) > .001 else p
    return rebound(w, Q2, want)
if __name__ == '__main__':
    X = sys.argv[1]; w = pickle.load(open(f"{X}/{sys.argv[2] if len(sys.argv) > 2 else 'hips75'}.pkl", 'rb')); a = thicker(w)
    for n in [int(k) for k in sys.argv[3:]] or (100, 94, 88): pickle.dump(a if n == 100 else slim(a, n / 100), open(f'{X}/arms{n:03d}.pkl', 'wb'))
