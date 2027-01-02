# The new body's knees bend in the skin 3 cm below the joint, over 6 cm: past 40 degrees that folds into a ledge behind the knee. Here they bend at the joint, over 11 cm. A copy for the film: python3 knees.py <in.glb> <out.glb>
import sys, json, struct, numpy as np
from glb import load
def fix(src, dst, half=.058, down=.0):
    g = load(src); b = bytearray(open(src, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); a = j['meshes'][0]['primitives'][0]['attributes']; at = {k: i for i, k in enumerate(g['names'])}; Jo, W = g['Jo'].copy(), g['W'] / g['W'].sum(1, keepdims=True); P = g['P']
    for s in 'lr':
        th, tw, sh = at['thigh_' + s], at['thigh_twist_' + s], at['shin_' + s]; K, A, H = (g['J'][k + '_' + s] for k in ('shin', 'foot', 'thigh')); ax = (H - A) / np.linalg.norm(H - A); t = (P - K) @ ax + down; leg = (np.isin(Jo, [th, tw, sh]) * W).sum(1); v = np.where((leg > .5) & (np.abs(t) < half * 1.6))[0]; u = np.clip((half - t[v]) / (2 * half), 0, 1); want = u * u * (3 - 2 * u)
        for i, w in zip(v, want): k = Jo[i]; o = W[i]; on = np.isin(k, [th, tw, sh]); d = {}; [d.__setitem__(x, d.get(x, 0) + y) for x, y in zip(k[~on], o[~on]) if y > 0]; m = o[on].sum(); q = {x: y for x, y in zip(k[on], o[on]) if x != sh and y > 0}; tot = sum(q.values()); q = {x: y / tot for x, y in q.items()} if tot > 0 else {th: 1.}; [d.__setitem__(x, m * (1 - w) * y) for x, y in q.items()]; d[sh] = m * w; e = sorted(d.items(), key=lambda z: -z[1])[:4]; e += [(0, 0.)] * (4 - len(e)); Jo[i] = [x for x, _ in e]; W[i] = np.array([y for _, y in e]) / sum(y for _, y in e)
    wb = np.round(W * 255).astype(int); r = 255 - wb.sum(1); wb[np.arange(len(wb)), wb.argmax(1)] += r
    for k, x in (('JOINTS_0', Jo), ('WEIGHTS_0', wb)): ac = j['accessors'][a[k]]; assert ac['componentType'] == 5121; o = 28 + n + j['bufferViews'][ac['bufferView']].get('byteOffset', 0); b[o:o + len(x) * 4] = x.astype(np.uint8).tobytes()
    open(dst, 'wb').write(b)
if __name__ == '__main__': fix(*sys.argv[1:3])
