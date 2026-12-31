# DO THE FINGERS GO INTO EACH OTHER? python3 tools/rig/body/clearance.py <body .pkl> [rest flat fist ...]: for each shape (hand_pics.py's), the least gap between every two fingers, and between each finger and the palm, in mm; less than 0: that far inside. Measured past the web, where they're no longer one skin
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hands as H, skin
from body import posed, facing, unit
def gaps(w, M, sd='l'):
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    m, BN = w['m'], w['BN']; P = posed(m, BN, M); N = facing(m, P); F = m['F']; W = m['W']; of = lambda *k: W[:, [i for i, b in enumerate(BN) if b.startswith(k) and b.endswith('_' + sd)]].sum(1); o = {}; part = {f: of(f) for f in H.ALL}; far = {f: of(f + '_02', f + '_03', f + '_j3') for f in H.ALL}; T, Fk = {}, {}
    J = w['J']; al_ = {f: ((m['P'] - J[f'{f}_01_{sd}']) @ unit(J[f'{f}_02_{sd}'] - J[f'{f}_01_{sd}'])) / np.linalg.norm(J[f'{f}_02_{sd}'] - J[f'{f}_01_{sd}']) for f in H.ALL}; past = {f: v > (.62 if f != 'thumb' else 1.05) for f, v in al_.items()}      # (past the web)
    part['palm'] = of('hand')
    for f, a in part.items(): k = (a[F] > .5).all(1) & ((al_[f][F] > (.8 if f == 'thumb' else .35)).all(1) if f != 'palm' else True); Fk[f] = F[k]; T[f] = BVHTree.FromPolygons(P.tolist(), F[k].tolist())
    def inside(p, f):      # (how much of all round the point that finger's skin covers: 1 in it, 0 outside; its open root hardly counts)
        A, B_, C = (P[Fk[f][:, k]] - p for k in range(3)); a, b, c = (np.linalg.norm(x, axis=1) for x in (A, B_, C)); return np.arctan2((A * np.cross(B_, C)).sum(1), a * b * c + (A * B_).sum(1) * c + (B_ * C).sum(1) * a + (C * A).sum(1) * b).sum() / (2 * np.pi)
    def near(pts, f):
        best = 9.
        for i in pts:
            h = T[f].find_nearest(Vector(P[i].tolist()), .03)
            if h[0] is not None: best = min(best, -h[3] if (np.array(P[i] - np.array(h[0])) @ np.array(h[1]) < 0 and h[3] > .0001 and inside(P[i], f) > .5) else h[3])
        return round(1000 * best, 1)
    for i, a in enumerate(H.ALL):
        for b in H.ALL[i + 1:]: o[f'{a}-{b}'] = min(near(np.where((part[a] > .75) & past[a])[0], b), near(np.where((part[b] > .75) & past[b])[0], a))
    for a in H.ALL: o[f'{a}-palm'] = near(np.where((far[a] > .9) & past[a])[0], 'palm')
    return {k: v for k, v in o.items() if v < 30}
if __name__ == '__main__':
    import hand_pics as HP; w = pickle.load(open(sys.argv[1], 'rb'))
    for s in sys.argv[2:] or ['rest', 'flat', 'fist']:
        for sd in 'lr': print(s, sd, gaps(w, HP.shape(w, s), sd))
