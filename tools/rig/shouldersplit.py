#!/usr/bin/env python3
"""Shoulders with enough skin to bend (tools/rig/shoulder.py, js/ragdoll.js THE SHOULDER GIRDLE).

A scan simplified in its T-pose has the flat tops of its shoulders in a few long triangles: on Chloe strips 15cm long and
2mm wide, from her collar to her sleeve. Fine while the shoulder's as flat as they are; when it slopes down they can't
bend and stand off the shirt like torn paper. Every edge longer than --max (25mm) round each shoulder is halved until
none is. The surface, its normals and its picture are exactly as they were in the T-pose; both sides of an edge are
always split at the same point, so nothing opens. A new point goes with the skin bones it lies among (its ends', far
apart, would only keep it on the straight line between them).

  python3 tools/rig/shouldersplit.py <who> <in.glb> <out.glb> [--max 0.025]
Then remake that model's hands file (node tools/hands/build.mjs <who>): it's checked against the model's points.
"""
import argparse, base64, json, os, re, struct, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shoulder import measure


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('who'); ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('--max', type=float, default=0.025); a = ap.parse_args()
    d = open(a.inp, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); raw = d[28 + n:]
    pr = js['meshes'][0]['primitives'][0]; at = pr['attributes']; TY = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i):
        c = js['accessors'][i]; v = js['bufferViews'][c['bufferView']]; t = np.dtype(TY[c['componentType']]); k = NC[c['type']]
        return np.ndarray((c['count'], k), t, raw, v.get('byteOffset', 0) + c.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)).copy()
    if set(at) != {'POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'}: sys.exit(f'more to split than this knows: {sorted(at)}')
    P, N, U, J, W = (acc(at[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')); T = acc(pr['indices']).reshape(-1, 3).astype(np.int64); n0, t0 = len(P), len(T)
    rig = js['nodes'][0]['extras']['rig']; part = np.frombuffer(base64.b64decode(rig['tpart']), np.uint8).copy(); sh = np.array(measure(a.who)['sh'])
    # (round each shoulder: from the side of the neck to 12cm down the arm, from 7cm under the joint up, never the hair or head)
    near = lambda m: (abs(m[:, 0]) > 0.035) & (abs(m[:, 0]) < sh[0] + 0.12) & (m[:, 1] > sh[1] - 0.07) & (m[:, 1] < rig['joints']['head'][1])
    P = list(map(tuple, P.astype(np.float64))); N, U, J, W = [list(x) for x in (N.astype(np.float64), U.astype(np.float64), J, W)]
    for _ in range(6):
        A = np.array(P); mids = {}
        def cut(i, j):      # a new point halfway (one for each pair: a seam's two sides each have their own, at the same place)
            k = (min(i, j), max(i, j))
            if k not in mids:
                mids[k] = len(P); P.append(tuple((A[k[0]] + A[k[1]]) / 2)); m = N[k[0]] + N[k[1]]; N.append(m / max(1e-9, np.linalg.norm(m))); U.append((U[k[0]] + U[k[1]]) / 2); J.append(None); W.append(None)
            return mids[k]
        E = np.stack([T, np.roll(T, -1, 1)], 2); ln = np.linalg.norm(A[E[:, :, 0]] - A[E[:, :, 1]], axis=2); md = (A[E[:, :, 0]] + A[E[:, :, 1]]) / 2; long = (ln > a.max) & near(md.reshape(-1, 3)).reshape(-1, 3)
        if not long.any(): break
        T2, p2 = [], []
        for t, l, q in zip(T, long, part):
            c = int(l.sum())
            if not c: T2.append(t); p2.append(q); continue
            if c == 3: m = [cut(t[i], t[(i + 1) % 3]) for i in range(3)]; new = [[t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m]
            elif c == 1: i = int(np.where(l)[0][0]); x, y, z = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; m = cut(x, y); new = [[x, m, z], [m, y, z]]
            else: i = int(np.where(~l)[0][0]); x, y, z = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; m, o = cut(y, z), cut(z, x); new = [[x, y, m], [x, m, o], [o, m, z]]
            T2 += [np.array(v) for v in new]; p2 += [q] * len(new)
        T = np.array(T2); part = np.array(p2, np.uint8)
    # the new points' bones: the four nearest skin bones of the trunk, neck, shoulder and upper arm on their side
    ND = rig['drivers']; B = [(ND + i, b['head']) for i, b in enumerate(rig['bones'][ND:]) if re.match(r'(trunk|neck|deltoid|shoulder_corr|upperarm|armpit)', b['name'])]; bi = np.array([b[0] for b in B]); bh = np.array([b[1] for b in B])
    A = np.array(P)
    for v in range(n0, len(P)):
        D = np.linalg.norm(bh - A[v], axis=1); o = np.argsort(D)[:4]; w = 1 / np.maximum(D[o], 0.004) ** 2 - 1 / max(0.0041, np.sort(D)[4]) ** 2; w = np.maximum(w, 0) / np.maximum(w, 0).sum(); q = np.round(w * 255).astype(int); q[0] += 255 - q.sum(); J[v] = np.where(q > 0, bi[o], 0); W[v] = q
    put = {at['POSITION']: A.astype('<f4'), at['NORMAL']: np.array(N, '<f4'), at['TEXCOORD_0']: np.array(U, '<f4'), at['JOINTS_0']: np.array(J).astype('<u2'), at['WEIGHTS_0']: np.array(W).astype('u1'), pr['indices']: T.reshape(-1, 1).astype('<u2' if len(P) < 65536 else '<u4')}
    views = [raw[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in js['bufferViews']]
    for i, x in put.items():
        c = js['accessors'][i]; c['count'] = len(x); views[c['bufferView']] = x.tobytes(); c['byteOffset'] = 0; c.pop('byteOffset'); js['bufferViews'][c['bufferView']].pop('byteStride', None)
        if i == pr['indices'] and len(P) >= 65536: c['componentType'] = 5125
    out = bytearray()
    for v, b in zip(js['bufferViews'], views): out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(b); out += b
    out += b'\0' * (-len(out) % 4); js['buffers'][0]['byteLength'] = len(out); rig['tpart'] = base64.b64encode(part.tobytes()).decode()
    j = json.dumps(js, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    open(a.out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out))
    print(f'{a.who}: {t0} -> {len(T)} triangles, {n0} -> {len(P)} points')


if __name__ == '__main__': main()
