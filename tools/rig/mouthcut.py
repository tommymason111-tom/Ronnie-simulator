# THE MOUTH, CUT OPEN: a scan's lips are one skin, so the jaw's bones can only tear at them. This cuts that skin along the
# line between the lips (tools/rig/face/<who>_seam.json) and puts a small dark pocket behind it, joined to both lips, as
# the rest of the squad's have: shut it can't be seen; talking, the lips part and it's the inside of his mouth.
#   python3 -I tools/rig/mouthcut.py <who> <in.glb> <out.glb>      (after handmesh.py, before detail.py)
import json, os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig_character as RC
from palmtone import glb_parts, write_glb
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
GAP = 0.00005                                     # half the gap between the lips (so that they stay two edges when points are joined)
RINGS = [(0.006, 0.00143), (0.016, 0.00402)]      # the pocket: how far back, half its height (m)
FADE = 0.0146                                     # it closes towards the corners over this far
DARK = (34, 12, 14)
PATCH = 24                                        # its spot in the picture (texels each way)


def patch_spot(U, T, w, h):
    """An empty square of the picture (no triangle on it), as (x, y) of its corner."""
    m = np.zeros((h, w), np.uint8); q = np.round(U[T] * [w, h] * 16).astype(np.int32)
    for t in q: cv2.fillConvexPoly(m, t, 255, shift=4)
    k = PATCH + 24; free = cv2.dilate(m, np.ones((k, k), np.uint8)) == 0; free[:k] = free[-k:] = False; free[:, :k] = free[:, -k:] = False
    ys, xs = np.where(free)
    if not len(ys): raise SystemExit('no empty spot in the picture for the inside of the mouth')
    return xs[0] - PATCH // 2, ys[0] - PATCH // 2


def main():
    who, src, dst = sys.argv[1:4]
    js, b = glb_parts(src); pr = js['meshes'][0]['primitives'][0]; at = pr['attributes']
    P, N, U = [RC.accessor(js, b, at[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')]
    T = RC.accessor(js, b, pr['indices']).reshape(-1, 3).astype(np.int64)
    sm = np.array(sorted(json.load(open(os.path.join(ROOT, 'tools/rig/face', who + '_seam.json')))['seam']))
    x0, x1 = sm[0, 0], sm[-1, 0]; f = P[:, 1] - np.interp(P[:, 0], sm[:, 0], sm[:, 1]); f[f == 0] = 1e-9
    _, wid = np.unique(np.round(P * 1e5).astype(np.int64), axis=0, return_inverse=True); wid = wid.reshape(-1)
    # the front of the face's triangles the line goes through
    A = P[T]; zf = A[(np.abs(A[:, 0, 1] - sm[:, 1].mean()) < 0.02) & (np.abs(A[:, 0, 0]) < 0.03)][:, 0, 2].max()
    s = f[T] > 0; cr = (s.any(1) & ~s.all(1)) & (A[:, :, 2].min(1) > zf - 0.04) & (A[:, :, 0].max(1) > x0 - 0.01) & (A[:, :, 0].min(1) < x1 + 0.01)
    cut = np.where(cr)[0]; edge = {}      # (welded edge -> where on it, from its lower point)
    for t in cut:
        for i, j in ((0, 1), (1, 2), (2, 0)):
            a, c = T[t, i], T[t, j]
            if (f[a] > 0) == (f[c] > 0): continue
            lo, hi = (a, c) if f[a] < 0 else (c, a); k = f[lo] / (f[lo] - f[hi])
            for _ in range(4):      # (the line bends: found on the line itself)
                q = P[lo] + (P[hi] - P[lo]) * k; d = q[1] - np.interp(q[0], sm[:, 0], sm[:, 1]); k = np.clip(k - d / max(1e-6, P[hi, 1] - P[lo, 1]), 0.03, 0.97) if P[hi, 1] - P[lo, 1] > 1e-5 else k
            q = P[lo] + (P[hi] - P[lo]) * k
            if x0 <= q[0] <= x1: edge.setdefault((wid[lo], wid[hi]), (k, q))
    # in order along the lips: neighbours share a triangle
    link = {e: set() for e in edge}
    ekey = lambda a, c: (wid[a], wid[c]) if f[a] < 0 else (wid[c], wid[a])
    for t in cut:
        es = [ekey(T[t, i], T[t, j]) for i, j in ((0, 1), (1, 2), (2, 0)) if (f[T[t, i]] > 0) != (f[T[t, j]] > 0)]; es = [e for e in es if e in edge]
        if len(es) == 2: link[es[0]].add(es[1]); link[es[1]].add(es[0])
    ends = [e for e in link if len(link[e]) == 1]
    start = min(ends, key=lambda e: edge[e][1][0]); path = [start]; seen = {start}
    while True:
        nx = [e for e in link[path[-1]] if e not in seen]
        if not nx: break
        path.append(nx[0]); seen.add(nx[0])
    if len(path) != len(edge): print('%d crossings off the line left alone' % (len(edge) - len(path)))
    pts = np.array([edge[e][1] for e in path]); print('mouth: %d points, x %.4f to %.4f, depth %.4f to %.4f' % (len(path), pts[0, 0], pts[-1, 0], pts[:, 2].min(), pts[:, 2].max()))
    order = {e: i for i, e in enumerate(path)}
    nP, nN, nU, nT = [], [], [], []; base = len(P); made = {}; kill = np.zeros(len(T), bool)
    def add(p, n, u): nP.append(p); nN.append(n); nU.append(u); return base + len(nP) - 1
    def on_edge(a, c, up):      # (this triangle's own copy of the lip's point: its texture's side of it)
        lo, hi = (a, c) if f[a] < 0 else (c, a); i = order[(wid[lo], wid[hi])]; end = i in (0, len(path) - 1); key = (lo, hi, up and not end)
        if key not in made:
            k, q = edge[path[i]]; n = N[lo] + (N[hi] - N[lo]) * k
            made[key] = add(q + (0 if end else GAP if up else -GAP) * np.array([0, 1, 0]), n / max(1e-9, np.linalg.norm(n)), U[lo] + (U[hi] - U[lo]) * k)
        return made[key]
    for t in cut:
        v = list(T[t]); has = [ekey(v[i], v[(i + 1) % 3]) in order if (f[v[i]] > 0) != (f[v[(i + 1) % 3]] > 0) else False for i in range(3)]
        if not any(has): continue
        kill[t] = True
        if sum(has) == 1:      # (a corner of the mouth, inside this triangle: only joined to the point on its edge)
            i = has.index(True); a, c, o = v[i], v[(i + 1) % 3], v[(i + 2) % 3]; m = on_edge(a, c, True); nT += [[a, m, o], [m, c, o]]; continue
        i = next(i for i in range(3) if (f[v[i]] > 0) != (f[v[(i + 1) % 3]] > 0) and (f[v[i]] > 0) != (f[v[(i + 2) % 3]] > 0))
        a, c, o = v[i], v[(i + 1) % 3], v[(i + 2) % 3]; u = f[a] > 0; m, n = on_edge(a, c, u), on_edge(a, o, u); m2, n2 = on_edge(a, c, not u), on_edge(a, o, not u)
        nT += [[a, m, n], [m2, c, o], [m2, o, n2]]
    # the pocket, behind the lips
    iv = {k: js['images'][js['textures'][j['index']]['source']]['bufferView'] for k, j in (('col', js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']), ('nor', js['materials'][0]['normalTexture']))}
    pic = lambda i: cv2.imdecode(np.frombuffer(b[js['bufferViews'][i].get('byteOffset', 0):][:js['bufferViews'][i]['byteLength']], np.uint8), 1)
    col, nor = pic(iv['col']), pic(iv['nor']); h, w = col.shape[:2]; px, py = patch_spot(U, T, w, h)
    cv2.rectangle(col, (int(px), int(py)), (int(px + PATCH), int(py + PATCH)), DARK[::-1], -1); r = nor.shape[1] / w
    cv2.rectangle(nor, (int(px * r), int(py * r)), (int((px + PATCH) * r), int((py + PATCH) * r)), (255, 128, 128), -1)
    uv = np.array([(px + PATCH / 2) / w, (py + PATCH / 2) / h]); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; rows = []
    for i, q in enumerate(pts):
        if i in (0, len(pts) - 1): m = add(q, np.array([0, 0, 1.0]), uv); rows.append([m] * 6); continue
        t = np.sqrt(min(1, min(arc[i], arc[-1] - arc[i]) / FADE)); row = [add(q + [0, GAP, 0], np.array([0, -0.97, -0.22]), uv)]
        for (dz, dy), nz in zip(RINGS, (-0.22, 0.6)): row.append(add(q + [0, dy * t, -dz * (0.35 + 0.65 * t)], np.array([0, -0.8, nz]) / np.hypot(0.8, nz), uv))
        for (dz, dy), nz in zip(RINGS[::-1], (0.6, -0.22)): row.append(add(q + [0, -dy * t, -dz * (0.35 + 0.65 * t)], np.array([0, 0.8, nz]) / np.hypot(0.8, nz), uv))
        row.append(add(q - [0, GAP, 0], np.array([0, 0.97, -0.22]), uv)); rows.append(row)
    for r0, r1 in zip(rows, rows[1:]):
        for k in range(5):
            for t in ([r0[k], r0[k + 1], r1[k + 1]], [r0[k], r1[k + 1], r1[k]]):
                if len(set(t)) == 3: nT.append(t)
    P2, N2, U2 = np.vstack([P, nP]), np.vstack([N, nN]), np.vstack([U, nU]); T2 = np.vstack([T[~kill], nT])
    rep = {}
    for k, a in (('POSITION', P2), ('NORMAL', N2), ('TEXCOORD_0', U2)):
        ac = js['accessors'][at[k]]; ac['count'] = len(a); rep[ac['bufferView']] = a.astype('<f4').tobytes()
        if 'min' in ac: ac['min'], ac['max'] = a.astype(np.float32).min(0).tolist(), a.astype(np.float32).max(0).tolist()
    ac = js['accessors'][pr['indices']]; ac['count'] = T2.size; rep[ac['bufferView']] = T2.astype('<u4').tobytes()
    enc = lambda i: cv2.imencode('.jpg', i, [cv2.IMWRITE_JPEG_QUALITY, 95, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])[1].tobytes()
    rep[iv['col']] = enc(col); rep[iv['nor']] = enc(nor); write_glb(dst, js, b, rep)
    print('%d -> %d points, %d -> %d triangles; the dark at %d,%d of the picture' % (len(P), len(P2), len(T), len(T2), px, py))


if __name__ == '__main__': main()
