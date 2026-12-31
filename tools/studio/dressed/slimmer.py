# SOMEBODY A TOUCH SLIMMER, clothes and all: python3 slimmer.py <body.glb> <clothes.pkl> <by, .036> <out body.glb> <out clothes.pkl>
# Their ribs, waist, hips, seat, thighs and upper arms drawn in towards their own middles by the same share, body and clothes by the one rule, so everything fits as it did and the shape stays theirs.
# Nothing moves at the neck, shoulders' ends, elbows, hands, shins' lower ends or shoes; no joint moves, so no limb is longer or shorter. Done on the model as it's bound (arms half way out).
import sys; from finish import *
def drawn_in(p, w, by, J, T, L):
    """where each point p goes. w: how much it's the arm's, not the trunk's; J: the joints; T: rows (how high, half as wide, back, front) of the trunk; L: rows (how high, a leg's middle across, front to back, ...)"""
    x, y, z = p.T; a = np.abs(x); T, L = np.array(T), np.array(L); f = gaussian_filter1d; ys = np.arange(0, 1.6, .01); mid = np.where(ys < .74, np.interp(ys, L[:, 0], L[:, 2]), np.interp(ys, T[:, 0], (T[:, 2] + T[:, 3]) / 2)); mid = f(np.where((ys > .70) & (ys < .80), np.interp(ys, (.70, .80), (np.interp(.70, L[:, 0], L[:, 2]), np.interp(.80, T[:, 0], (T[:, 2] + T[:, 3]) / 2))), mid), 4)
    s = by * np.interp(y, ys, f(np.interp(ys, (.12, .30, .52, .62, 1.25, 1.36), (0, .7, .85, 1, 1, 0)), 3)); x0 = np.interp(y, L[:, 0], L[:, 1]) * ease((.86 - y) / .18); dx = -s * (a - x0) * ease(a / .025); dz = -s * (z - np.interp(y, ys, mid))      # (above her legs to the middle of her, below to the middle of each leg)
    o = np.stack([(1 - w) * dx * np.sign(x), 0 * x, (1 - w) * dz], 1)
    for q in ('_l', '_r'): S_, E = np.array(J['upperarm' + q]), np.array(J['forearm' + q]); u = unit(E - S_); v = p - S_; t = v @ u; k = by * w * (1 - ease((t / np.linalg.norm(E - S_) - .70) / .35)) * (x * S_[0] > 0); o -= (v - np.outer(t, u)) * k[:, None]      # (each upper arm towards its own bone)
    return p + o
def body_in(src, dst, move):
    """a body's .glb with its points moved, all else as it was"""
    b = bytearray(open(src, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(bytes(b[20:20 + n])); o = 28 + n
    for m in g['meshes']:
        for pr in m['primitives']: a = g['accessors'][pr['attributes']['POSITION']]; v = g['bufferViews'][a['bufferView']]; at = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); k = a['count'] * 12; P = move(np.frombuffer(bytes(b[at:at + k]), '<f4').reshape(-1, 3).astype(float), None).astype('<f4'); b[at:at + k] = P.tobytes(); a['min'], a['max'] = P.min(0).tolist(), P.max(0).tolist()
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); rest = bytes(b[20 + n:]); open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + len(j) + len(rest)) + struct.pack('<I4s', len(j), b'JSON') + j + rest)
if __name__ == '__main__':
    from scipy.ndimage import gaussian_filter1d; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../rig/body'); import people; who, body, src, by, b2, dst = sys.argv[1:7]; C = people.PEOPLE[who]; man = Man(body); arm = lambda W: W[:, man.arms].sum(1) / W.sum(1); move = lambda p, W: drawn_in(p, arm(man.W if W is None else W), float(by), man.J, C['trunk'], C['legs']); body_in(body, b2, move); new = Man(b2); d = pickle.load(open(src, 'rb')); M = d['M']; d['Q'] = new.wear(new.P, new.W, M)
    for k, o in d['out'].items():
        if not o.get('stiff'): o['B'] = move(o['B'], o['W']); o['x'] = Piece(new, o['B'], o['W'], o['F']).at(M)[0]
    from scipy.spatial import cKDTree; same = cKDTree(man.P[man.one]).query(man.P)[1]
    for o in d['out'].values():      # (which of her hangs outside a cloth is told by the points' order, and that has changed)
        if 'over' in o: o['over'] = np.asarray(o['over'])[same][new.one]
    pickle.dump(d, open(dst, 'wb')); m = np.linalg.norm(new.P - man.P, axis=1); print('drawn in by up to %.1f mm' % (1000 * m.max()))
