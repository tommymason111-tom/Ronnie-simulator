# The light a T-posed scan was made in, taken out of its hands' picture (Joe: the backs of his hands his own skin, the
# palms and the insides of the fingers in shadow, dark brown; palmtone.py shifts a bare arm's whole palm side by one step,
# and a sleeve's cuff with it). Every texel of the hands' skin (told from the cuff by its colour) is multiplied, in linear
# light, by what the skin a few millimetres round it lost against the back of the hand: shadow is broad, so it goes, and
# the creases, nails and the skin's own marks, all finer, keep their contrast. Nothing but the hands' skin changes.
#   python3 -I tools/rig/handlight.py <who> <in.glb> <out.glb> [--show out.png]      (before handmesh.py)
import json, os, sys
import numpy as np
import cv2
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rig_character as RC
from handmesh import hand_frames
from palmtone import glb_parts, write_glb

SIGMA = float(os.environ.get('HL_SIGMA', '0.0028'))      # (how far round a texel its light is looked for, m)
EDGE = 3      # (texels at a piece's edge)
EVEN = float(os.environ.get('HL_EVEN', '1.0'))      # (how much of the shadow goes: 1 all of it)


def main():
    who, src, dst = sys.argv[1:4]; C = json.load(open(os.path.join(RC.ROOT, 'tools/rig/chars.json')))[who]
    js, binb = RC.read_glb(src); pr = js['meshes'][0]['primitives'][0]; A = pr['attributes']
    P, N, UV = (RC.accessor(js, binb, A[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); T = RC.accessor(js, binb, pr['indices']).reshape(-1, 3).astype(np.int64)
    js2, b = glb_parts(src); im = js2['images'][js2['textures'][js2['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; bv = im['bufferView']; v = js2['bufferViews'][bv]
    img = cv2.imdecode(np.frombuffer(b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']], np.uint8), cv2.IMREAD_COLOR); H, W = img.shape[:2]
    c = P[T].mean(1); hand = np.zeros(len(T), bool)
    for f in hand_frames(C['joints']).values():
        q = c - f['wr']; t = q @ f['ax']; r = np.linalg.norm(q - np.outer(t, f['ax']), axis=1); hand |= (t > -0.03) & (t < f['L'] + 0.05) & (r < 0.13)
    # each texel of the hands: how far its skin faces up (the points' own normals, across each triangle)
    up = np.full((H, W), np.nan, np.float32); at = np.zeros((H, W, 3), np.float32); fc = np.zeros((H, W, 3), np.float32)      # (and where it is on him, and its facing)
    for k in np.where(hand)[0]:
        p = UV[T[k]] * [W, H] - 0.5; x0, y0 = np.floor(p.min(0)).astype(int) - 1; x1, y1 = np.ceil(p.max(0)).astype(int) + 1
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        a = ((p[1, 0] - X) * (p[2, 1] - Y) - (p[2, 0] - X) * (p[1, 1] - Y)) / d; e = ((p[2, 0] - X) * (p[0, 1] - Y) - (p[0, 0] - X) * (p[2, 1] - Y)) / d; g = 1 - a - e
        m = (np.minimum(np.minimum(a, e), g) > -0.08) & (X >= 0) & (Y >= 0) & (X < W) & (Y < H); n = a[..., None] * N[T[k, 0]] + e[..., None] * N[T[k, 1]] + g[..., None] * N[T[k, 2]]
        n = n / np.maximum(1e-9, np.linalg.norm(n, axis=2))[..., None]; up[Y[m], X[m]] = n[..., 1][m]; fc[Y[m], X[m]] = n[m]
        at[Y[m], X[m]] = (a[..., None] * P[T[k, 0]] + e[..., None] * P[T[k, 1]] + g[..., None] * P[T[k, 2]])[m]
    has = np.isfinite(up); lin = (img.astype(np.float32) / 255) ** 2.2; bl = cv2.GaussianBlur(img, (0, 0), 2).astype(np.float32)
    # the skin: redder than it is blue, and not black (the cuff and what's up the sleeve are neither)
    skin = has & (bl[..., 2] > 1.35 * bl[..., 0]) & (bl[..., 2] > 45)
    ref = np.median(lin[skin & (up > 0.7)], 0)      # (the back of the hand, lit from above: his own skin)
    # the light on each texel: the skin's colour a few millimetres round it on the hand itself (not in the picture, whose
    # pieces meet at seams), of the skin facing much the same way
    # (never read from the last texels at a piece's edge: the scan's picture runs to grey there, a line along every seam)
    inner = cv2.erode(has.astype(np.uint8), np.ones((2 * EDGE + 1,) * 2, np.uint8)) > 0
    ys, xs = np.where(skin & inner); Q, F, K = at[ys, xs], fc[ys, xs], lin[ys, xs]; cell = np.unique(np.round(Q / 0.0006).astype(int) * 4 + np.sign(np.round(F[:, 1:2])).astype(int), axis=0, return_index=True)[1]
    kt = cKDTree(Q[cell]); Qs, Fs = Q[cell], F[cell]; Ks = cv2.GaussianBlur(img, (0, 0), 1.0)[ys[cell], xs[cell]].astype(np.float32); Ks = (Ks / 255) ** 2.2
    g = np.ones((H, W, 3), np.float32); hy, hx = np.where(has); A3, F3 = at[hy, hx], fc[hy, hx]
    for o in range(0, len(hy), 4000):
        d, k = kt.query(A3[o:o + 4000], k=160, distance_upper_bound=3 * SIGMA); ok = np.isfinite(d); k = np.where(ok, k, 0)
        wt = np.exp(-(np.where(ok, d, 9) / SIGMA) ** 2 / 2) * np.clip((Fs[k] * F3[o:o + 4000, None]).sum(2), 0, 1) ** 2 * ok; tot = wt.sum(1); r = ref / np.maximum(1e-4, (Ks[k] * wt[..., None]).sum(1) / np.maximum(1e-9, tot)[:, None])
        g[hy[o:o + 4000], hx[o:o + 4000]] = np.where(tot[:, None] > 1e-6, np.clip(r, 0.6, 60) ** EVEN, 1)
    w = cv2.GaussianBlur(cv2.morphologyEx(skin.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)).astype(np.float32) * has, (0, 0), 1.2)[..., None]
    g = np.where((g != 1).any(2)[..., None], g, cv2.dilate(np.where((g != 1).any(2)[..., None], g, 0).astype(np.float32), np.ones((5, 5), np.uint8))); g[(g == 0).any(2)] = 1      # (the texels at the pieces' edges too)
    out = lin * (1 + (g - 1) * w); on = w > 0.004; q = np.clip(out / ref, 0.02, 9); q = np.where(q > 1, 1 + 0.35 * np.tanh((q - 1) / 0.35), 1 - 0.6 * np.tanh((1 - q) / 0.6)); out = np.where(on, out * (1 - w) + q * ref * w, out)      # (nothing further off his own skin than a crease or a shine is)
    hi = 0.86      # (a highlight never burns out: eased off towards white)
    out = np.where(out > hi, hi + (1 - hi) * np.tanh((out - hi) / (1 - hi)), out); out = np.where(w > 0.004, out, lin)
    # (those edge texels, and the few outside them the smaller copies read, made from the skin beside them on the hand)
    ey, ex = np.where(has & ~inner); iy, ix = np.where(has & inner); d, k = cKDTree(np.c_[at[iy, ix], fc[iy, ix] * 0.002]).query(np.c_[at[ey, ex], fc[ey, ex] * 0.002], k=5); wt = 1 / (d + 2e-4) ** 2
    sk = (skin[iy, ix][k].mean(1) > 0.7) & (d[:, 0] < 0.003); new = (out[iy, ix][k] * wt[..., None]).sum(1) / wt.sum(1)[:, None]; out[ey[sk], ex[sk]] = new[sk]
    done = (has & (w[..., 0] > 0.004)); done[ey[sk], ex[sk]] = True; near = cv2.dilate(done.astype(np.uint8), np.ones((13, 13), np.uint8)).astype(bool) & ~has; ny, nx = np.where(near); dy, dx = np.where(done)
    k = cKDTree(np.c_[dy, dx]).query(np.c_[ny, nx])[1]; out[ny, nx] = out[dy[k], dx[k]]; done |= near
    res = np.where(done[..., None], np.clip(np.maximum(out, 0) ** (1 / 2.2) * 255 + 0.5, 0, 255).astype(np.uint8), img)
    write_glb(dst, js2, b, {bv: cv2.imencode('.jpg', res, [cv2.IMWRITE_JPEG_QUALITY, 95, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])[1].tobytes()})
    print(who, 'skin texels', int(skin.sum()), 'skin', (ref ** (1 / 2.2) * 255).round(), 'before', [(np.median(lin[skin & m], 0) ** (1 / 2.2) * 255).round().tolist() for m in (up > 0.5, abs(up) < 0.4, up < -0.5)], 'after', [(np.median(out[skin & m], 0) ** (1 / 2.2) * 255).round().tolist() for m in (up > 0.5, abs(up) < 0.4, up < -0.5)])
    if '--show' in sys.argv:
        ys, xs = np.where(w[..., 0] > 0.02); s = np.s_[ys.min():ys.max(), xs.min():xs.max()]; cv2.imwrite(sys.argv[sys.argv.index('--show') + 1], np.hstack([img[s], res[s]]))


if __name__ == '__main__':
    main()
