# bvh.py: a recording (CMU motion capture, free to use; cgspeed's BVH copies, whose first picture is a T-pose facing +z) read whole: every joint's turn from the T-pose, and where it is, in metres
import numpy as np
def read(f):
    L = open(f, errors='ignore').read().replace('\r', '').split('\n'); J, st, i = [], [], 0; cur = -1; end = False
    while not L[i].startswith('MOTION'):
        t = L[i].split(); i += 1
        if not t: continue
        if t[0] in ('ROOT', 'JOINT'): J.append(dict(n=t[1], up=st[-1] if st else -1, o=None, c=[])); cur = len(J) - 1
        elif t[0] == 'End': end = True
        elif t[0] == '{': st.append(-9 if end else cur)
        elif t[0] == '}': end = False if st.pop() == -9 else end
        elif t[0] == 'OFFSET':
            if end: J[st[-2]]['tip'] = [float(v) for v in t[1:4]]
            else: J[cur]['o'] = np.array([float(v) for v in t[1:4]])
        elif t[0] == 'CHANNELS': J[cur]['c'] = t[2:]
    n = int(L[i + 1].split()[1]); dt = float(L[i + 2].split()[-1]); M = np.array([[float(v) for v in l.split()] for l in L[i + 3:i + 3 + n]]); c = 0; k = 0.45 * 2.54 / 100 * 10 / 4.5 / 1.0 if False else 0.0254 / 0.45
    G, P = [], []
    for j in J:
        R = np.tile(np.eye(3), (n, 1, 1)); T = np.tile(j['o'], (n, 1)).astype(float)
        for ch in j['c']:
            v = M[:, c]; c += 1
            if ch.endswith('position'): T[:, 'XYZ'.index(ch[0])] = v; continue
            a = np.radians(v); s, q = np.sin(a), np.cos(a); A = np.zeros((n, 3, 3)); x = 'XYZ'.index(ch[0]); y, z = (x + 1) % 3, (x + 2) % 3; A[:, x, x] = 1; A[:, y, y] = q; A[:, z, z] = q; A[:, y, z] = -s; A[:, z, y] = s; R = R @ A
        if j['up'] < 0: G.append(R); P.append(T)
        else: u = j['up']; G.append(G[u] @ R); P.append(P[u] + np.einsum('nij,nj->ni', G[u], T))
    N = [j['n'] for j in J]; G = np.stack(G, 1); P = np.stack(P, 1); D = G @ np.transpose(G[:1], (0, 1, 3, 2)); h = (P[0, N.index('Head'), 1] - P[0, N.index('LeftToeBase'), 1]); P = P * (1.60 / h)      # (everybody the one height: the head's joint 1.60 m up)
    return dict(n=N, up=[j['up'] for j in J], D=D[1:], P=P[1:], P0=P[0], dt=dt)
