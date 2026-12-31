# HIS ARMS AND HANDS from the base body (MakeHuman, CC0): from half way down the upper arm to the fingertips, laid along his own standing bones. Points in the standing model's own place, weights by bone.
import sys, os, pickle; S = (__import__('os').environ['WORK'] + '/'); sys.path.insert(0, S + 'cam/tools/rig/body'); sys.path.insert(0, S + 'cam/tools/rig')
import numpy as np
def source():
    if os.path.exists('mh.pkl'): return pickle.load(open('mh.pkl', 'rb'))
    from body import mh, tris, finer
    V, Q, J, W, b = mh(S + 'studio/mh'); keep = sum((a for n, a in W.items() if n.endswith('.L') and n.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))), np.zeros(len(V))) > .3
    Q = [q for q in Q if all(keep[i] for i in q)]; names = [n for n in W if n.endswith('.L') and n.startswith(('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal'))]; V, Q, W = finer(V, Q, {n: W[n] for n in names}); F = tris(Q); u, i = np.unique(F, return_inverse=True); r = dict(V=V[u], F=i.reshape(-1, 3), W={n: a[u] for n, a in W.items()}, J={n: v for n, v in J.items() if n in names}); pickle.dump(r, open('mh.pkl', 'wb')); return r
u_ = lambda v: v / np.linalg.norm(v)
DIG = {'1': 'thumb', '2': 'index', '3': 'middle', '4': 'ring', '5': 'little'}
def own(n):
    n = n[:-2]
    if n.startswith('finger'): return f"{DIG[n[6]]}_0{n[8]}"
    return {'upperarm01': 'upperarm_twist', 'upperarm02': 'upperarm', 'lowerarm01': 'forearm', 'lowerarm02': 'forearm_twist'}.get(n, 'hand')
def place(a, axis, up, fo, hand=1., thick=1., fthick=1.):
    """a: name -> where his left arm's joints stand; axis: his elbow's hinge; up, fo: his arm's lengths; hand: its size against the base body's. -> points, faces, {bone: weights}, joints"""
    s = source(); V, J = s['V'], s['J']; A, B, C = J['upperarm01.L'][0], J['lowerarm01.L'][0], J['wrist.L'][0]; h = np.cross(B - A, C - B); bend = np.degrees(np.arcsin(np.linalg.norm(h) / np.linalg.norm(B - A) / np.linalg.norm(C - B))); h = u_(h)
    SH, EL = a['upperarm_l'], a['forearm_l']; d1 = u_(EL - SH); EL = SH + d1 * up; d2 = u_(a['hand_l'] - a['forearm_l']); WR = EL + d2 * fo; fr = lambda d, k: np.c_[u_(k - d * (d @ k)), d, np.cross(u_(k - d * (d @ k)), d)]; R1, R2 = fr(d1, axis) @ fr(u_(B - A), h).T, fr(d2, axis) @ fr(u_(C - B), h).T
    e1, e2 = u_(B - A), u_(C - B); t1 = (V - A) @ e1; t2 = (V - B) @ e2; k1, k2 = up / np.linalg.norm(B - A), fo / np.linalg.norm(C - B)
    P1 = SH + (t1 * k1)[:, None] * d1 + ((V - A - t1[:, None] * e1) @ R1.T) * thick; L = np.linalg.norm(C - B); ta = np.where(t2 < L, t2 * k2, fo + (t2 - L) * hand); g = np.clip((t2 - L + .06) / .06, 0, 1); g = g * g * (3 - 2 * g); th = fthick * (1 - g) + hand * g; P2 = EL + ta[:, None] * d2 + ((V - B - t2[:, None] * e2) @ R2.T) * th[:, None]
    wf = sum(w for n, w in s['W'].items() if not n.startswith('upperarm')); wf = wf / np.maximum(sum(s['W'].values()), 1e-9); Wn = {}
    for n, w in s['W'].items(): k = own(n); Wn[k] = Wn.get(k, 0) + w
    tot = sum(Wn.values()); Wn = {k: w / np.maximum(tot, 1e-9) for k, w in Wn.items()}; to = lambda p: WR + R2 @ (p - C) * hand; jt = {'forearm': EL, 'forearm_twist': EL, 'hand': WR}
    for n, (p, q) in J.items():
        if n.startswith('finger'): jt[own(n)] = to(p); 
        if n.startswith('finger') and n[8] == '3': jt[own(n)[:-3] + '_tip'] = to(q)
    keep = (t1 * k1 > up * .60); F = s['F'][keep[s['F']].all(1)]; return (P1, P2), F, Wn, jt, bend

def moved(PP, W, G, ix):
    """the arm's points where the bones' moving matrices G put them: straight from the base body's own pose to the new one"""
    out = 0; h = lambda P: np.c_[P, np.ones(len(P))]; a, b = map(h, PP)
    for k, w in W.items(): out = out + w[:, None] * (((a if k.startswith('upperarm') else b) @ G[ix[k]].T)[:, :3])
    return out
