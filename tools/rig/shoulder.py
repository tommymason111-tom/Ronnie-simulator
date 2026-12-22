#!/usr/bin/env python3
"""Where a person's shoulder joints really are, measured from their own scan (js/squad.js rig.bind `sh`).

The rig tool put the squad's shoulder joints at one share of their height (0.243 x height apart), whoever they are, and
on most of them well under the middle of the arm: a scan stands in a T-pose, its arms' line level with the tops of its
shoulders. An arm swung down about a point 5cm under its own middle line ends up 5cm further out: shoulders like pads.
Measured here, a cut across the arm every 5mm from the chest outwards:
  - x: over the armpit (the first cut where the arm is clear of the ribs), which is where the ball joint sits;
  - y, z: the middle of the arm there, on the line of the arm's middle (the median over its first 10cm, away from the
    elbow), so the arm turns about its own line and hangs under its joint, not beside it.
Under a loose sleeve the first clear cut is the sleeve's armpit, well past the person's (a shirt's is 5 to 8cm further
out), so x is never more than 1cm past their own trunk just under the arms (0.68 of their height up), nor more than
0.115 of their height: a broad man is a quarter of his height across the tips of his shoulder bones, and the joints'
middles are 2 to 3cm in from those.

And how far out the arms hang (`rest.uArmOut`, degrees): as close in as that person's own hips let them, the wrist 4cm
clear of the hips' widest (js/rig.js restPose turns the forearm out six tenths as much).

  python3 tools/rig/shoulder.py [who ...]        (reads assets/squad/<who>_rig.glb; prints, changes nothing)
"""
import json, os, struct, sys
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CHARS = json.load(open(os.path.join(ROOT, 'tools/rig/chars.json')))


def mesh(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); b = d[28 + n:]
    def acc(i):
        a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; c = {'SCALAR': 1, 'VEC3': 3}[a['type']]
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or np.dtype(t).itemsize * c
        return np.ndarray((a['count'], c), t, b, o, (s, np.dtype(t).itemsize)).copy()
    p = js['meshes'][0]['primitives'][0]
    return acc(p['attributes']['POSITION']), acc(p['indices']).reshape(-1, 3)


def cut(P, T, x):      # the points where the skin crosses the plane x
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a, b = P[E[:, 0], 0] - x, P[E[:, 1], 0] - x; m = a * b < 0; f = (a[m] / (a[m] - b[m]))[:, None]
    return P[E[m, 0]] + (P[E[m, 1]] - P[E[m, 0]]) * f


def spans(P, T, x):      # the heights the skin covers on the plane x, each unbroken stretch (lowest, highest), top first
    d = P[T][:, :, 0] - x; t = T[(d.min(1) < 0) & (d.max(1) > 0)]; lo, hi = np.full(len(t), 9.0), np.full(len(t), -9.0)
    for i, j in ((0, 1), (1, 2), (2, 0)):
        a, b = P[t[:, i]], P[t[:, j]]; k = (a[:, 0] - x) * (b[:, 0] - x) < 0; y = a[:, 1] + (b[:, 1] - a[:, 1]) * (a[:, 0] - x) / np.where(k, a[:, 0] - b[:, 0], 1)
        lo = np.where(k, np.minimum(lo, y), lo); hi = np.where(k, np.maximum(hi, y), hi)
    out = []
    for h, l in sorted(zip(hi, lo), reverse=True):
        if out and h > out[-1][0] - 0.005: out[-1][0] = min(out[-1][0], l)
        else: out.append([l, h])
    return out


def measure(who):
    P, T = mesh(os.path.join(ROOT, f'assets/squad/{who}_rig.glb')); J = CHARS[who]['joints']; H = P[:, 1].max(); out = []
    for s in (1, -1):
        Q = P * [s, 1, 1]; pit = None; mid = []
        for x in np.arange(0.5 * J['shoulder'][0], J['elbow'][0], 0.005):
            q = cut(Q, T, x); q = q[q[:, 1] > J['shoulder'][1] - 0.3 * J['elbow'][0]]      # (not the hips)
            if not len(q): break
            # the arm: from its top down to where the skin ends (the ribs' side, or nothing, is under it)
            Y = [v for v in spans(Q, T, x) if v[1] > J['shoulder'][1] - 0.3 * J['elbow'][0] and v[1] - v[0] > 0.02 * H]      # (not a loose sliver)
            if not Y: continue
            lo, top = Y[0]
            if top - lo > 0.13 * H: pit = None; mid = []; continue      # (still the chest)
            if pit is None: pit = x
            a = q[q[:, 1] >= lo - 1e-6]; mid.append((x, (top + lo) / 2, (a[:, 2].min() + a[:, 2].max()) / 2, (top - lo) / 2, top))
        m = np.array(mid); n = m[m[:, 0] < pit + 0.1]; out.append((pit, *np.median(n[:, 1:4], 0), n[0, 4], np.polyfit(n[:, 0], n[:, 1], 1)[0], np.median(n[:, 0])))
    a = np.mean(out, 0); pit = a[0]; trunk = float(np.abs(cut(P[:, [1, 0, 2]], T, 0.68 * H)[:, 1]).max())
    a[0] = min(pit, trunk + 0.01, 0.115 * H)
    # (an arm that droops in the scan: its middle line followed back in to the joint, which is higher than out along it)
    a[1] += np.clip(a[5] * (a[0] - a[6]), 0, 0.35 * a[3])
    el, wr = np.array(J['elbow']), np.array(J['wrist']); U = np.linalg.norm(el - a[:3]); F = np.linalg.norm(wr - el); y = a[1] - U - F
    hip = [np.abs(cut(P[:, [1, 0, 2]], T, v)[:, 1]).max() for v in np.arange(y - 0.1, y + 0.1, 0.02)]
    turn = float(np.degrees(np.arcsin(np.clip((max(hip) + 0.04 - a[0]) / (U + 0.6 * F), 0, 0.5))))
    return dict(pit=float(pit), trunk=trunk, hip=float(max(hip)), out=turn, H=H, sh=[round(float(v), 3) for v in a[:3]], r=float(a[3]), top=float(a[4]), was=J['shoulder'], sides=abs(out[0][0] - out[1][0]))


if __name__ == '__main__':
    print('who      height   joint now               measured                apart/height now -> measured   under the arm\'s middle by')
    for w in sys.argv[1:] or [w for w in CHARS if os.path.exists(os.path.join(ROOT, f'assets/squad/{w}_rig.glb'))]:
        try: m = measure(w)
        except Exception as e: print(f'{w:8} {e}'); continue
        print(f"{w:8} {m['H']:.2f}   {str(m['was']):22}  {str(m['sh']):22}  {2 * m['was'][0] / m['H']:.3f} -> {2 * m['sh'][0] / m['H']:.3f}   {(m['sh'][1] - m['was'][1]) * 1000:5.0f} mm   (armpit {m['pit']:.3f}, trunk {m['trunk']:.3f}, L/R {m['sides'] * 1000:.0f} mm apart, hips {m['hip']:.3f})  sh: {m['sh']}, shR: {m['r']:.3f}, rest: {{ uArmOut: {m['out']:.0f} }}")
