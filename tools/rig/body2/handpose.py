# A REAL HAND AND HOW IT BENDS: MakeHuman's hand (CC0) as a template, its joints put where a real hand's are, and a pose given as joint angles, so one pose fits
# anybody's own finger lengths. Everything is a left hand in its own frame: x from the wrist to the middle finger, y towards the thumb, z out of the palm. A right hand is a left one in a mirror.
import json, numpy as np, skin
from geo import *
FING = ('index', 'middle', 'ring', 'little'); DIG = ('thumb',) + FING; KEYS = ['fore', 'hand'] + [f'{d}{i}' for d in DIG for i in (1, 2, 3)]; K = {k: i for i, k in enumerate(KEYS)}
sstep = lambda x: smooth(np.asarray(x, float))
def frame(x, z): x = unit(np.asarray(x, float)); z = np.asarray(z, float); z = unit(z - (z @ x) * x); return np.stack([x, np.cross(z, x), z], 1)      # (columns: along the bone, towards the thumb, towards the palm side)
flex = lambda d: rot([0, -1, 0], d) if d else np.eye(3); yaw = lambda d: rot([0, 0, 1], d) if d else np.eye(3); roll = lambda d: rot([1, 0, 0], d) if d else np.eye(3)
def template(M, back=.015):
    """from whole.parent's man: the left hand and wrist, finer, in the hand's own frame, with real joints and weights: dict(P, F, J, B, W, nail)"""
    V, quads, J, W = M; hb = [k for k in W if k.endswith('.L') and k.startswith(('finger', 'metacarpal', 'wrist', 'lowerarm02', 'lowerarm01'))]; a = sum(W[k] for k in hb); Q = [q for q in quads if min(a[i] for i in q) > .5]; u = np.unique(np.concatenate(Q)); mp = -np.ones(len(V), int); mp[u] = np.arange(len(u)); V, Q, W = finer(V[u], [[mp[i] for i in q] for q in Q], {k: W[k][u] for k in hb})
    w = J['wrist.L'][0]; x = unit(J['finger3-1.L'][0] - w); y = J['finger2-1.L'][0] - J['finger5-1.L'][0]; y = unit(y - (y @ x) * x); R = np.stack([x, y, np.cross(x, y)], 1); f = lambda p: (p - w) @ R; P = f(V); F = tris(Q); N = skin.normals(P, F); j = lambda n, e=0: f(J[n + '.L'][e]); jt = {}
    for k, d in enumerate(FING, 2):
        m, p1, p2, tip = j(f'finger{k}-1'), j(f'finger{k}-2'), j(f'finger{k}-3'), j(f'finger{k}-3', 1); mc = j(f'metacarpal{k - 1}'); jt[d] = np.array([m + unit(mc - m) * back + [0, 0, -.001], p1, p2, tip])
    a, b, c, t = j('finger1-1'), j('finger1-2'), j('finger1-3'), j('finger1-3', 1); jt['thumb'] = np.array([[.014, .023, .010], b + (c - b) * .12, c, t]); W['thumb'] = sum(W[f'finger1-{i}.L'] for i in (1, 2, 3))
    c_ = np.stack([W[f'metacarpal{k - 1}.L'] + sum(W[f'finger{k}-{i}.L'] for i in (1, 2, 3)) for k in (2, 3, 4, 5)], 1); fin = np.stack([sum(W[f'finger{k}-{i}.L'] for i in (1, 2, 3)) for k in (2, 3, 4, 5)], 1)
    T = dict(P=P, F=F, J=jt, share=c_, fin=fin, thumb=W['thumb'], quads=Q)
    for i, d in enumerate(DIG):      # (the ends: where the skin ends, in the middle of the digit)
        on = np.where((T['thumb'] if d == 'thumb' else fin[:, i - 1]) > .6)[0]; q = jt[d]; x = unit(q[3] - q[2])
        for _ in range(4): t = (P[on] - q[2]) @ x; l = t.max(); s_ = on[(t > l - .010) & (t < l - .005)]; c = (P[s_].max(0) + P[s_].min(0)) / 2; x = unit(c - q[2])
        q[3] = q[2] + x * ((P[on] - q[2]) @ x).max()
    for _ in range(3):      # (and the joints past the knuckle in the middle of the flesh, so an angle read off the bones is the angle seen)
        for i, d in enumerate(DIG):
            on = ((T['thumb'] if d == 'thumb' else fin[:, i - 1]) > .5)[F].all(1); q = jt[d]
            for k in (1, 2): x = unit(unit(q[k] - q[k - 1]) + unit(q[k + 1] - q[k])); c = section(P, F[on], q[k], x); c = (c.max(0) + c.min(0)) / 2; q[k] = q[k] + (c - q[k]) - ((c - q[k]) @ x) * x
    return T
def nails(T):
    """which way each digit's nail faces: off the skin on the back of its last bone, by the skin's own directions"""
    N = skin.normals(T['P'], T['F']); o = {}
    for i, d in enumerate(DIG):
        on = (T['thumb'] if d == 'thumb' else T['fin'][:, i - 1]) > .6; a, b = T['J'][d][2:]; x = unit(b - a); r = T['P'] - a; t = r @ x / np.linalg.norm(b - a); o[d] = (np.where(on & (t > .35) & (t < .95))[0], x)
    return o
def rests(T, dorsal):
    """the frame of every bone as the template stands"""
    B = {'fore': np.eye(3), 'hand': np.eye(3)}
    for d in DIG:
        p = T['J'][d]
        for i in range(3): B[f'{d}{i + 1}'] = frame(p[i + 1] - p[i], -dorsal[d])
    return B
def weigh(T, B):
    """each point's share of every bone, from the joints: a band as wide as the digit is thick, the first joint's wider"""
    P, F, J = T['P'], T['F'], T['J']; n = len(P); W = np.zeros((n, len(KEYS))); L = lap(n, F); c = T['share'].copy(); 
    for _ in range(6): c += .5 * (L @ c)
    c = c / np.maximum(c.sum(1, keepdims=True), 1e-6); th = T['thumb'].copy(); band = dict(thumb=(None, .0095, .0085), finger=(.015, .0085, .0070)); tot = np.zeros(n)
    # the thumb: all its own past its knuckle; its ball by how near the first bone, dying away before the wrist's crease and across the palm
    p = J['thumb']; x = unit(p[1] - p[0]); r = P - p[0]; t = r @ x / np.linalg.norm(p[1] - p[0]); q = P - (p[0] + np.clip(t, 0, 1)[:, None] * (p[1] - p[0])); far = np.linalg.norm(q, axis=1); own = th > .9; fix1 = own & (t > .85); zero = (P[:, 0] < -.012) | ((far > .036) & ~own) | (T['fin'].sum(1) > .5) | (P[:, 1] < -.012); fx = np.where(fix1 | zero)[0]; g = spread(n, F, P, fx, fix1[fx][:, None].astype(float), 1)[:, 0]
    for _ in range(25): g += .5 * (L @ g)
    g = np.where(fix1 & (t > 1.05), 1, np.clip(g, 0, 1)); thu = g
    s = [np.ones(n)] + [sstep(((P - J['thumb'][i]) @ unit(B[f'thumb{i}'][:, 0] + B[f'thumb{i + 1}'][:, 0]) + band['thumb'][i]) / (2 * band['thumb'][i])) * (th > .2) for i in (1, 2)] + [np.zeros(n)]; s[1] *= sstep((th - .3) / .5)
    W[:, K['thumb1']] = thu * (1 - s[1]); W[:, K['thumb2']] = thu * s[1] * (1 - s[2]); W[:, K['thumb3']] = thu * s[1] * s[2]
    for i, d in enumerate(FING):
        p = J[d]; h = np.eye(3); b0 = unit(unit(p[0]) + B[f'{d}1'][:, 0]); u1 = sstep(((P - p[0]) @ b0 + band['finger'][0]) / (2 * band['finger'][0])); u = [sstep(((P - p[k]) @ unit(B[f'{d}{k}'][:, 0] + B[f'{d}{k + 1}'][:, 0]) + band['finger'][k]) / (2 * band['finger'][k])) for k in (1, 2)]; me = c[:, i] * u1 * (1 - thu); W[:, K[d + '1']] = me * (1 - u[0]); W[:, K[d + '2']] = me * u[0] * (1 - u[1]); W[:, K[d + '3']] = me * u[0] * u[1]
    left = np.clip(1 - W.sum(1), 0, 1); f = 1 - sstep((P[:, 0] + .014) / .028); W[:, K['fore']] = left * f; W[:, K['hand']] = left * (1 - f); return W / W.sum(1, keepdims=True)
def solve(J, A, wrist=np.eye(3)):
    """where every bone goes for the angles A (degrees): {bone: (its frame, where it starts)}, from that hand's own bone lengths"""
    o = {'fore': (np.eye(3), np.zeros(3)), 'hand': (wrist, np.zeros(3))}
    for d in DIG:
        a = A[d]; p = wrist @ J[d][0]; l = [np.linalg.norm(J[d][i + 1] - J[d][i]) for i in range(3)]
        if d == 'thumb': R = wrist @ yaw(a['out']) @ flex(a['forward']) @ roll(a['turn'])
        else: R = wrist @ yaw(a['spread']) @ roll(a['turn'])
        for i, k in enumerate(('knuckle', 'middle', 'end') if d != 'thumb' else (None, 'knuckle', 'end')): R = R @ flex(a[k]) if k else R; o[f'{d}{i + 1}'] = (R, p); p = p + R[:, 0] * l[i]
        o[d + '_tip'] = p
    return o
def wristed(a): return yaw(-a['side']) @ flex(a['bend'])
def angles(T, B):
    """the angles a hand is at, read off its own bones (the opposite of solve)"""
    o = {}
    for d in DIG:
        f = [B[f'{d}{i}'] for i in (1, 2, 3)]; deg = np.degrees
        if d == 'thumb': x = f[0][:, 0]; out = deg(np.arctan2(x[1], x[0])); fwd = deg(np.arcsin(np.clip(x[2], -1, 1))); r = (yaw(out) @ flex(fwd)).T @ f[0]; o[d] = dict(out=out, forward=fwd, turn=deg(np.arctan2(r[2, 1], r[1, 1])))
        else:      # (first bone = yaw, roll, flex: x = yaw·roll·(cos, 0, sin))
            z = f[0]; yx = z[:, 1]; r = deg(np.arcsin(np.clip(yx[2], -1, 1))); yw = deg(np.arctan2(-yx[0], yx[1])); m = (yaw(yw) @ roll(r)).T @ z; o[d] = dict(spread=yw, turn=r, knuckle=deg(np.arctan2(m[2, 0], m[0, 0])))
        for a, b, k in ((0, 1, 'middle' if d != 'thumb' else 'knuckle'), (1, 2, 'end')): m = f[a].T @ f[b]; o[d][k] = deg(np.arctan2(m[2, 0], m[0, 0]))
    return o
def bend(P, F, W, B, J, S, mush=14, wrist0=np.zeros(3)):
    """the skin carried by its bones from where they are (B, J) to S; then the small folds eased (delta mush: the skin's own detail put back on a smoothed, bent surface)"""
    def go(P):
        o = np.zeros_like(P)
        for k, i in K.items():
            R = S[k][0] @ B[k].T; p0 = np.zeros(3) if k in ('fore', 'hand') else J[k[:-1]][int(k[-1]) - 1]; o += W[:, i:i + 1] * ((P - p0) @ R.T + S[k][1])
        return o
    Q = go(P)
    if not mush: return Q
    L = lap(len(P), F); u, c = skin.edge_count(F); e = np.unique(u[c == 1]); w = np.ones((len(P), 1)); w[e] = 0
    def soft(P):
        for _ in range(mush): P = P + .5 * w * (L @ P)
        return P
    def tang(P): N = skin.normals(P, F); a = np.zeros_like(P); nb = F[:, [1, 2, 0]]; np.add.at(a, F.ravel(), P[nb.ravel()]); c_ = np.bincount(F.ravel(), minlength=len(P))[:, None]; t = a / np.maximum(c_, 1) - P; return N, t
    s0, s1 = soft(P), soft(Q); D = P - s0; N0 = skin.normals(s0, F); N1 = skin.normals(s1, F)
    # (the turn at each point: its bones' own, then lined up with the smoothed skin)
    R = np.zeros((len(P), 3, 3))
    for k, i in K.items(): R += W[:, i][:, None, None] * (S[k][0] @ B[k].T)
    U, _, Vt = np.linalg.svd(R); R = U @ Vt; d1 = np.einsum('vij,vj->vi', R, D); n1 = np.einsum('vij,vj->vi', R, N0); v = np.cross(n1, N1); cs = (n1 * N1).sum(1)[:, None]; d1 = d1 * cs + np.cross(v, d1) + v * ((v * d1).sum(1)[:, None] / (1 + np.maximum(cs, -.5))); return s1 + d1
