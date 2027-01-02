# A recording (CMU motion capture, free to use) read at 60 a second with nothing but numpy: where every joint is (P) and how it's turned (M)
import numpy as np, os, sys
SRC = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/%03d/%s.bvh'
def R(ax, d):
    a = np.radians(d); c, s = np.cos(a), np.sin(a); o = np.zeros_like(a); e = np.ones_like(a)
    return np.moveaxis(np.array({'X': [[e, o, o], [o, c, -s], [o, s, c]], 'Y': [[c, o, s], [o, e, o], [-s, o, c]], 'Z': [[c, -s, o], [s, c, o], [o, o, e]]}[ax]), -1, 0)
def load(name, folder, fps=60):
    f = os.path.join(folder, name + '.bvh')
    if not os.path.exists(f): os.system(f'curl -s -f -o "{f}" ' + SRC % (int(name.split('_')[0]), name))
    L = open(f).read().split('\n'); J, st, i, cur = [], [], 0, -1
    while 'MOTION' not in L[i]:
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT'): J.append(dict(n=t[1], p=st[-1] if st else -1, ch=[])); cur = len(J) - 1
        elif t and t[0] == 'End': cur = -9
        elif t and t[0] == '{': st.append(cur)
        elif t and t[0] == '}': st.pop()
        elif t and t[0] == 'OFFSET' and st[-1] >= 0: J[st[-1]]['o'] = np.array([float(a) for a in t[1:4]])
        elif t and t[0] == 'CHANNELS': J[st[-1]]['ch'] = t[2:]
        i += 1
    dt = float(L[i + 2].split()[2]); D = np.array([[float(a) for a in l.split()] for l in L[i + 3:] if l.strip()])[1:][::max(1, round(1 / fps / dt))]; n = len(D); P, M, W, k = {}, {}, [], 0
    for j in J:
        r = np.repeat(np.eye(3)[None], n, 0); t = np.zeros((n, 3))
        for c in j['ch']:
            v = D[:, k]; k += 1
            if 'pos' in c: t[:, 'XYZ'.index(c[0])] = v
            else: r = r @ R(c[0], v)
        if j['p'] < 0: m, p = r, t + j['o']
        else: m0, p0 = W[j['p']]; m = m0 @ r; p = p0 + np.einsum('nij,nj->ni', m0, j['o'] + t)
        W.append((m, p)); P[j['n']] = p; M[j['n']] = m
    return P, M, n
def unit(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def soft(x, sec, fps=60):
    k = int(sec * fps) // 2 * 2 + 1; w = np.hanning(k + 2)[1:-1]; w /= w.sum(); y = x.reshape(len(x), -1)
    return np.stack([np.convolve(np.pad(c, (k // 2, k // 2), mode='edge'), w, 'valid') for c in y.T], 1).reshape(x.shape)
def ypr(M):
    """a turn as: turned to the left, tipped forward, left side up... (Y, then X, then Z), degrees"""
    return np.degrees(np.unwrap(np.arctan2(M[:, 0, 2], M[:, 2, 2]))), np.degrees(np.arcsin(np.clip(-M[:, 1, 2], -1, 1))), np.degrees(np.arctan2(M[:, 1, 0], M[:, 1, 1]))
