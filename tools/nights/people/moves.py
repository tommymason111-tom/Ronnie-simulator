# moves.py: HOW REAL PEOPLE MOVE: recordings (CMU motion capture, free to use; bvh.py reads them) cut to what the intro wants, as turns from a T-pose, so that they fit anybody: the customers (js/nights/guest.js) and, made stop-start, the machines (js/nights/intro.js)
#   python moves.py <folder of .bvh> <out: assets/nights/intro/moves.bin>      the recordings: https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/<018>/<18_08>.bvh
# moves.bin, gzipped: 'MOV1', how long the list is, the list (JSON: { bones, fps, clips: { name: { n, at, loop, v } } }), then for every picture of every clip: each bone's turn (x y z of it, w never below 0; int16) and where the hips are (mm, int16 x 3, for somebody whose hips are 1 m up)
import sys, json, gzip, numpy as np; from bvh import read
B = ['Hips', 'Spine', 'Spine1', 'Neck1', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']; FPS = 20
# name: (recording, from, to, kind): s stays where it is, goes there and back again; w goes somewhere, round and round; a list of parts is one after another
CUT = dict(chat=('19_08', .5, 16.6, 's'), tale=('18_10', .5, 5.7, 's'), hear=('18_08', 1.0, 10.0, 's'), laugh=('80_44', .7, 7.0, 's'), roar=('14_17', 2.0, 9.4, 's'), wait=('40_10', 1.0, 6.0, 's'), hip=('40_10', 20.5, 26.0, 's'), stool=('14_27', 3.9, 8.7, 's'), sit=('114_05', 1.0, 12.6, 's'), chin=('14_30', 14.6, 19.9, 's'), jump=('13_11', .7, 3.3, 's'), chick=('19_15', .2, 9.3, 's'), wave=('111_37', .1, 2.3, 's'), pull=('18_05', .9, 3.5, 's'), held=('19_05', 1.4, 3.5, 's'), shake=('79_06', 1.1, 4.0, 's'), stir=('79_13', .9, 4.7, 's'),
    walk=('82_11', 1.7, 5.4, 'w'), stroll=('82_12', .4, 3.2, 'w'), run=('35_17', .0, 1.42, 'w'), carry=('111_36', 7.8, 11.4, 'w'))
def quat(R):
    K = np.zeros((len(R), 4, 4)); m = lambda i, j: R[:, i, j]; K[:, 0, 0] = m(0, 0) - m(1, 1) - m(2, 2); K[:, 1, 1] = m(1, 1) - m(0, 0) - m(2, 2); K[:, 2, 2] = m(2, 2) - m(0, 0) - m(1, 1); K[:, 3, 3] = m(0, 0) + m(1, 1) + m(2, 2)
    for i, j, a in ((0, 1, m(1, 0) + m(0, 1)), (0, 2, m(2, 0) + m(0, 2)), (1, 2, m(2, 1) + m(1, 2)), (0, 3, m(2, 1) - m(1, 2)), (1, 3, m(0, 2) - m(2, 0)), (2, 3, m(1, 0) - m(0, 1))): K[:, i, j] = K[:, j, i] = a
    v = np.linalg.eigh(K)[1][:, :, -1]; return v * np.where(v[:, 3:] < 0, -1, 1)
def to_(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float); c = np.cross(a, b); w = 1 + a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / w
def main(d, out):
    L, raw, at = {}, [], 0; seen = {}
    for name, (f, a, b, kind) in CUT.items():
        m = seen.get(f) or seen.setdefault(f, read(f'{d}/{f}.bvh')); n = m['n']; i0, i1 = int(a / m['dt']), min(len(m['P']) - 1, int(b / m['dt'])); ix = [n.index(x) for x in B]; D, P = m['D'][:, ix], m['P']; hp = P[:, n.index('Hips')]; leg = m['P0'][n.index('Hips'), 1] - m['P0'][n.index('LeftFoot'), 1] + .08
        F = np.einsum('nij,j->ni', D[:, 0], [0, 0, 1.]); ft = (P[:, n.index('LeftFoot')] + P[:, n.index('RightFoot')]) / 2; v = 0
        if kind == 'w':      # (one stride: from when the left foot passes the right, to when it does again; which way it's going is straight ahead)
            g = hp[i1] - hp[i0]; h = np.arctan2(g[0], g[2]); u = np.array([np.sin(h), 0, np.cos(h)]); q = (P[:, n.index('LeftFoot')] - P[:, n.index('RightFoot')]) @ u; z = max(([i for i in range(i0 + 1, i1) if s_ * q[i - 1] < 0 <= s_ * q[i]] for s_ in (1, -1)), key=len); assert len(z) > 1, (name, len(z)); i0, i1 = z[0], z[1]; v = float((hp[i1] - hp[i0]) @ u / ((i1 - i0) * m['dt'])); org = lambda i: hp[i0] + (hp[i1] - hp[i0]) * (i - i0) / (i1 - i0)
        else: h = np.arctan2(F[i0:i1, 0].mean(), F[i0:i1, 2].mean()); mid = ft[i0:i1].mean(0); org = lambda i: mid
        c, s = np.cos(-h), np.sin(-h); Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); k = max(2, round((i1 - i0) * m['dt'] * FPS)); t = i0 + np.arange(k) * (i1 - i0) / (k if kind == 'w' else k - 1); w = max(1, int(.5 / FPS / m['dt']))
        R = []; H = []
        for x in t: i = int(round(x)); R.append([Y @ r for r in D[i]]); H.append(Y @ (hp[max(0, i - w):i + w + 1].mean(0) - np.asarray(org(i)) * np.array([1, 0, 1])))      # (and turned to face straight ahead)
        R, H = np.array(R), np.array(H) / leg
        for b, e, to in [(x, y, [1. if x[0] == 'L' else -1., 0, 0]) for x, y in (('LeftArm', 'LeftForeArm'), ('LeftForeArm', 'LeftHand'), ('LeftHand', 'LeftHandIndex1'), ('RightArm', 'RightForeArm'), ('RightForeArm', 'RightHand'), ('RightHand', 'RightHandIndex1'))] + [(x, y, [0, -1., 0]) for x, y in (('LeftUpLeg', 'LeftLeg'), ('LeftLeg', 'LeftFoot'), ('RightUpLeg', 'RightLeg'), ('RightLeg', 'RightFoot'))]:      # (a limb's turn is from straight out, or straight down, however they really stood for the T)
            j = B.index(b); v0 = m['P0'][n.index(e)] - m['P0'][n.index(b)]; L0 = np.linalg.norm(v0); R[:, j] = R[:, j] @ to_(to, v0 / L0) if L0 > 1e-4 else R[:, j]
        Q = np.stack([quat(R[:, j]) for j in range(len(B))], 1)
        q = np.clip(np.round(Q[:, :, :3] * 32767), -32767, 32767).astype('<i2').reshape(k, -1); p = np.clip(np.round(H * 1000), -32767, 32767).astype('<i2'); raw.append(np.concatenate([q, p], 1)); L[name] = dict(n=k, at=at, loop=int(kind == 'w'), v=round(v / leg, 3)); at += k; print(name, f, k, 'pictures', f'{k / FPS:.1f} s', f'{v:.2f} m/s' if v else '', 'hips', H.mean(0).round(2), 'from', H.min(0).round(2), 'to', H.max(0).round(2))
    a = np.concatenate(raw); d_ = np.diff(a, axis=0, prepend=0).astype('<i2').T; h = json.dumps(dict(bones=B, fps=FPS, clips=L), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); b = gzip.compress(b'MOV1' + np.uint32(len(h)).tobytes() + h + d_.tobytes(), 9, mtime=0); open(out, 'wb').write(b); print(len(a), 'pictures', len(b) // 1024, 'KB')
if __name__ == '__main__': main(*sys.argv[1:])
