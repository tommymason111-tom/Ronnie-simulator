# One even skin on a character's arms, in the texture (2026-12-21, the owner: Chloe's arms far too red underneath and at
# the back, Dylan's and Aidan W's in pink and pale blotches, Ben's jacket sleeves pink). Two causes, both here:
#   1. The scans' own paint (assets/squad/<who>.glb has it too, the rig tools didn't add it): the arm made up of pieces
#      painted in different lights, brick red underneath, pale on top, with a hard edge between them and pale cracks along
#      the texture's seams.
#   2. The game then tinted the arms towards the face (js/anatomy.js skinTone, up to x1.09 red, x0.70 green and blue),
#      which made those red pieces redder still, and took any warm-coloured cloth for skin: Ben's beige sleeves, Dylan's.
# So for a character with `armtone` in tools/rig/chars.json the arms' skin is evened out and given its tone HERE, in the
# picture, from the sleeve's edge (found on the arm) to the fingertips, and the model says so (extras rig.tone = 1): the
# game's own arm tint is then off for it, and no cloth is ever touched.
#   - the skin's tone round each point: the middle (median) of the skin within MED of it on the arm's surface, which keeps
#     the edge between two painted pieces where it is and leaves out thin things (tattoos, hairs, freckles, creases)
#   - what's finer than that (each texel less its tone) is put back as it was on the new tone; thin dark lines whole,
#     the rest held to a few levels, so the ghost of a piece's edge and the pale cracks along the seams go
#   - the tone it's given: `to: 'top'` the arm's own upper side, at that place along the arm, where it's already right
#     (Chloe: her upper side isn't changed), then the game's tint as it was; `to: 'face'` (an arm with no right side,
#     Dylan, Aidan W) the hue of his own face and neck, halfway in lightness from his face to his arm as scanned
#   - `flat` off (Ben): only the tint, on the skin alone
#   python3 tools/rig/armtone.py <who> <in.glb> <out.glb>
# Run it last (after detail.py, handmesh.py, palmtone.py and texshrink.py), once: a model that has it already is refused.
# Only the base colour picture changes (and only the arms' skin in it; the JPEG is written with its own tables again).
import io, json, os, sys
import numpy as np
import cv2
from PIL import Image, JpegImagePlugin
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC
from palmtone import glb_parts, write_glb
from texpad import used, pad

MED = 0.010            # the size of the patch a point's tone is the middle of (metres)
FINE = 3.0             # how far a texel may sit from its tone (Lab levels), other than a thin dark line
LINE = 7.0             # darker than what's round it by this much, and thin: a tattoo, a hair, a crease


def texels(P, UV, T, shape, keep):
    """Every texel under the kept triangles (and half a texel round them): its row, column, place and normal."""
    H, W = shape[:2]; pos = np.full((H, W, 3), np.nan, np.float32); nor = np.zeros((H, W, 3), np.float32)
    N = np.zeros_like(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(N, T[:, k], fn)
    # (a point on a seam is there twice: one normal for both)
    _, inv = np.unique(np.round(P * 1e5).astype(np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1)
    S = np.zeros((inv.max() + 1, 3)); np.add.at(S, inv, N); N = S[inv]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    # (a scan's stray triangles, a sliver stretched across other pieces of the picture, are left out)
    side = np.linalg.norm(P[T] - P[np.roll(T, 1, 1)], axis=2).max(1); span = np.linalg.norm((UV[T] - UV[np.roll(T, 1, 1)]) * [W, H], axis=2).max(1)
    keep = keep & (span < 6 * np.maximum(side, 0.004) * np.median(span / np.maximum(side, 1e-6)))
    for t in T[keep]:
        u = UV[t, 0] * W - 0.5; v = UV[t, 1] * H - 0.5
        x0, x1 = max(int(np.floor(u.min() - 0.7)), 0), min(int(np.ceil(u.max() + 0.7)), W - 1); y0, y1 = max(int(np.floor(v.min() - 0.7)), 0), min(int(np.ceil(v.max() + 0.7)), H - 1)
        d = (u[1] - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (v[1] - v[0])
        if abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        a = ((gx - u[0]) * (v[2] - v[0]) - (u[2] - u[0]) * (gy - v[0])) / d; b = ((u[1] - u[0]) * (gy - v[0]) - (gx - u[0]) * (v[1] - v[0])) / d
        e = 0.7 * max(np.hypot(u[1] - u[0], v[1] - v[0]), np.hypot(u[2] - u[0], v[2] - v[0])) / abs(d)
        m = (a >= -1e-6) & (b >= -1e-6) & (a + b <= 1 + 1e-6) | (a >= -e) & (b >= -e) & (a + b <= 1 + e) & np.isnan(pos[y0:y1 + 1, x0:x1 + 1, 0])
        if not m.any(): continue
        w = np.stack([1 - a[m] - b[m], a[m], b[m]], 1); w = np.clip(w, 0, 1); w /= w.sum(1)[:, None]
        pos[gy[m], gx[m]] = w @ P[t]; nor[gy[m], gx[m]] = w @ N[t]
    ty, tx = np.where(~np.isnan(pos[..., 0])); return ty, tx, pos[ty, tx].astype(float), nor[ty, tx].astype(float)


def along(p, A):
    """How far along the arm's line (shoulder, elbow, wrist, fingertip) each point is, its angle round it (90 = up) and how far off it."""
    best = np.full(len(p), 1e9); t = np.zeros(len(p)); ph = np.zeros(len(p)); o = 0
    for i, (a, b) in enumerate(zip(A[:-1], A[1:])):
        d = b - a; L = np.linalg.norm(d); d = d / L; q = p - a; s = q @ d
        sc = np.clip(s, -9 if i == 0 else 0, 9 if i == len(A) - 2 else L); r = q - sc[:, None] * d; R = np.linalg.norm(r, axis=1); m = R < best
        t[m] = (o + sc)[m]; ph[m] = np.degrees(np.arctan2(r[:, 1], r[:, 2]))[m]; best[m] = R[m]; o += L
    return t, ph, best


def cuff(t, ph, lab, win, bare):
    """The sleeve's edge round the arm: for each angle, the place in the window where the colour steps the most (bare: onto
    skin with no tattoo, so to a stronger colour; a step in the skin's own paint isn't taken for the sleeve)."""
    bins = np.arange(-180, 180, 5); at = np.full(len(bins), np.nan); ts = np.arange(win[0], win[1], 0.001)
    for i, b in enumerate(bins):
        m = np.abs((ph - b + 180) % 360 - 180) < 5; tt, ll = t[m], lab[m]; best = 0
        for x in ts:
            A, B = ll[(tt > x - 0.012) & (tt <= x)], ll[(tt > x) & (tt < x + 0.012)]
            if len(A) < 6 or len(B) < 6: continue
            A, B = np.median(A, 0), np.median(B, 0); d = np.linalg.norm(A - B) if not bare else np.hypot(*B[1:]) - np.hypot(*A[1:])
            if d > best: best = d; at[i] = x
    ok = ~np.isnan(at); at = np.interp(bins, bins[ok], at[ok], period=360)
    at = np.array([np.median(np.take(at, range(i - 3, i + 4), mode='wrap')) for i in range(len(at))])
    return lambda q: np.interp(q, bins, at, period=360), at


# (sRGB 0-1 <-> linear, and the game's own tint with its test for skin: js/ragdoll.js map_fragment)
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
step = lambda a, b, x: (lambda k: k * k * (3 - 2 * k))(np.clip((x - a) / (b - a), 0, 1))
def tint(rgb, gain):
    c = lin(rgb); l = c @ [0.299, 0.587, 0.114]; k = step(0.015, 0.05, c[:, 0] - c[:, 2]) * (c[:, 1] <= c[:, 0]) * step(0.015, 0.04, l)
    return srgb(np.clip(c * (1 + (np.array(gain) - 1) * k[:, None]), 0, 1))
toLab = lambda rgb: cv2.cvtColor(rgb.astype(np.float32)[None], cv2.COLOR_RGB2LAB)[0].astype(float)      # (L 0-100, a, b)
toRGB = lambda lab: np.clip(cv2.cvtColor(lab.astype(np.float32)[None], cv2.COLOR_LAB2RGB)[0].astype(float), 0, 1)


def skinMid(rgb):
    """The skin's colour from a set of texels, as the game takes it (js/anatomy.js skinLike, skinStat)."""
    r, g, b = rgb.T; m = (r > 0.14) & (r >= g) & (g >= b * 0.95) & (b / np.maximum(r, 1e-3) > 0.28) & (g / np.maximum(r, 1e-3) > 0.45) & (g / np.maximum(r, 1e-3) < 0.93)
    s = rgb[m]; s = s[np.argsort(s.sum(1))]; return srgb(lin(s[int(len(s) * 0.35): int(len(s) * 0.8)]).mean(0))


def main():
    who, src, dst = sys.argv[1:4]
    C = json.load(open(os.path.join(RC.ROOT, 'tools/rig/chars.json')))[who]; J, K = C['joints'], C['armtone']
    js, b = glb_parts(src); node = next(n for n in js['nodes'] if 'mesh' in n); rig = node['extras']['rig']
    if rig.get('tone'): sys.exit(f'{who}: this model has its arms toned already')
    pr = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, b, pr['attributes']['POSITION']).astype(float); UV = RC.accessor(js, b, pr['attributes']['TEXCOORD_0']).astype(float)
    T = RC.accessor(js, b, pr['indices']).astype(np.int64).reshape(-1, 3)
    ii = js['textures'][js['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; bv = js['images'][ii]['bufferView']
    v = js['bufferViews'][bv]; kb = v['byteLength'] / 1e3; im = Image.open(io.BytesIO(b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]))
    tables, samp = im.quantization, JpegImagePlugin.get_sampling(im); px = np.asarray(im.convert('RGB')); out = px.astype(float) / 255; H, W = px.shape[:2]
    fc = P[T].mean(1); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]
    # the face's and neck's skin (for `to: 'face'`)
    hy, hh = J['head'][1], J['top'][1] - J['head'][1]
    face = skinMid(out[tuple(texels(P, UV, T, px.shape, (fc[:, 1] > hy + 0.08 * hh) & (fc[:, 1] < hy + 0.6 * hh) & (fn[:, 2] > 0.3) & (fc[:, 2] > J['head'][2]) & (abs(fc[:, 0]) < 0.12))[:2])])
    neck = skinMid(out[tuple(texels(P, UV, T, px.shape, (fc[:, 1] > hy - 0.05) & (fc[:, 1] < hy) & (abs(fc[:, 0]) < 0.08))[:2])])
    arms = []
    for sd in (1, -1):
        A = [np.array([J[k][0] * sd, J[k][1], J[k][2]], float) for k in ('shoulder', 'elbow', 'wrist', 'tip')]
        keep = (fc[:, 0] * sd > A[0][0] * sd - 0.05) & (fc[:, 1] > J['elbow'][1] - 0.2)
        ty, tx, p, n = texels(P, UV, T, px.shape, keep); t, ph, far = along(p, A); lab = toLab(out[ty, tx])
        if K.get('white'):      # (a white sleeve with the arm's skin going on inside it, Chloe's: skin and cloth told apart by colour)
            skin = np.hypot(lab[:, 1], lab[:, 2]) > 12; nb = cKDTree(p).query(p, k=25, distance_upper_bound=0.003)[1]; ok = nb < len(p)
            skin = (t > K['cuff'][0]) & ((np.where(ok, skin[np.where(ok, nb, 0)], 0).sum(1) / ok.sum(1) > 0.5) | (t > K['cuff'][1])); at = np.array(K['cuff'])
        else: f, at = cuff(t, ph, lab, K['cuff'], K.get('flat')); skin = t > f(ph) + 0.002
        skin &= far < 0.11      # (the arm, not the body beside it)
        arms.append(dict(ty=ty[skin], tx=tx[skin], p=p[skin], n=n[skin], t=t[skin], ph=ph[skin], lab=lab[skin], wr=np.linalg.norm(A[1] - A[0]) + np.linalg.norm(A[2] - A[1])))
        print(who, 'LR'[sd < 0], 'sleeve edge %d-%d mm along the arm, %d skin texels' % (at.min() * 1000, at.max() * 1000, skin.sum()))
    if K.get('flat'):
        mid = np.median(np.concatenate([a['lab'][a['t'] < a['wr']] for a in arms]), 0); F, Nk = toLab(face[None])[0], toLab(neck[None])[0]
        for a in arms:
            lab, t, wr = a['lab'], a['t'], a['wr']; q = np.c_[a['p'], a['n'] * 0.006]; tree = cKDTree(q)
            # what isn't skin among it (a bracelet) in the stretch `band` along the arm, and 3 mm round it: left alone
            on = np.ones(len(t), bool)
            if K.get('band'):
                off = (t > K['band'][0]) & (t < K['band'][1]) & ((lab[:, 1] < 6.5) | (lab[:, 2] > 32) | (lab[:, 0] < 45))
                on = cKDTree(a['p'][off]).query(a['p'], distance_upper_bound=0.003)[0] > 0.003
            # each texel's tone: the middle of the skin round it
            _, nb = tree.query(q, k=160, distance_upper_bound=MED, workers=-1); real = nb < len(t); nb = np.where(real, nb, 0); real &= on[nb]
            med = np.stack([np.nanmedian(np.where(real, lab[nb, k], np.nan), 1) for k in range(3)], 1); med = np.where(np.isnan(med), lab, med)
            fine = lab - med
            # thin dark lines (a closing, less the picture itself: the lightest round it, then the darkest of those)
            _, n4 = tree.query(q, k=60, distance_upper_bound=0.004, workers=-1); r4 = n4 < len(t); n4 = np.where(r4, n4, 0)
            hi = np.where(r4, lab[n4, 0], -1).max(1); clo = np.where(r4, hi[n4], 1e3).min(1); line = step(LINE * 0.6, LINE, clo - lab[:, 0])
            # (by the edge between two painted pieces, where the tone jumps, nothing finer is kept: it's the edge's own blur)
            edge = np.where(r4, np.linalg.norm(med[n4] - med[:, None], axis=2), 0).max(1); hand = step(wr - 0.01, wr + 0.04, t)
            thin = fine if K['to'] == 'top' else np.where(hand[:, None] > 0.5, fine, np.clip(fine, [-6, -3, -3], 3))      # (a tattoo whole; hairs on an arm held to a few levels: there the thin dark wedges are slivers of the painted pieces)
            fine = np.clip(fine, -FINE, FINE) * ((1 - line) * (1 - 0.85 * step(4, 12, edge)))[:, None] + thin * line[:, None]
            # the tone it should have
            if K['to'] == 'top':
                top = on & (a['ph'] > 50) & (a['ph'] < 130); ts = np.arange(0, wr + 0.3, 0.01)
                run = np.array([np.median(med[top & (np.abs(t - x) < 0.04)], 0) if (top & (np.abs(t - x) < 0.04)).sum() > 50 else [np.nan] * 3 for x in ts]); good = ~np.isnan(run[:, 0])
                to = np.stack([np.interp(t, ts[good], run[good, k]) for k in range(3)], 1)
                w = step(3, 9, np.linalg.norm(med - to, axis=1)) * (1 - step(wr - 0.01, wr + 0.05, t))      # (already right, or the hand: left as it is)
            else:
                tone = np.array([(F[0] + mid[0]) / 2, (F[1] + Nk[1]) / 2, (F[2] + Nk[2]) / 2]); to = np.repeat(tone[None], len(t), 0); w = np.ones(len(t)); a['tone'] = tone
            # (a little of the arm's own soft light and shade stays; on a hand, more, for its knuckles and nails)
            vox = np.unique(np.round(a['p'] / 0.006).astype(int), axis=0, return_index=True)[1]
            tv = cKDTree(a['p'][vox]); nbv = tv.query_ball_point(a['p'][vox], 0.045, workers=-1); mv = med[vox]
            soft = np.array([mv[i].mean(0) for i in nbv]); _, near = tv.query(a['p'], k=4, workers=-1); soft = soft[near].mean(1)
            shade = np.clip(0.25 * (soft - np.median(soft, 0)), -3, 3) * (K['to'] != 'top') + (np.clip(0.45 * (med - soft), -9, 5) * hand[:, None] if K['to'] != 'top' else 0)
            new = to + shade + fine; a['lab'] = np.where((on & (w > 0))[:, None], lab + (new - lab) * w[:, None], lab)
        if K['to'] != 'top': print(who, 'face Lab', F.round(1), 'neck', Nk.round(1), 'arm', mid.round(1), '-> tone', arms[0]['tone'].round(1))
    for a in arms:
        rgb = toRGB(a['lab']) if K.get('flat') else out[a['ty'], a['tx']]
        if K.get('gain'): rgb = tint(rgb, K['gain'])
        out[a['ty'], a['tx']] = rgb
    M = used(js, b, ii, H, W); new = np.clip(np.round(out * 255), 0, 255).astype(np.uint8)
    # (the unused texels round the arms' pieces padded again with their new colours, texpad.py; the rest of the picture as it was)
    Z = np.zeros((H, W), np.uint8)
    for a in arms: Z[a['ty'], a['tx']] = 1
    Z = cv2.dilate(Z, np.ones((49, 49), np.uint8)); res = np.where(((Z > 0) & (M == 0))[..., None], pad(new, M), new)
    buf = io.BytesIO(); Image.fromarray(res).save(buf, 'JPEG', qtables=tables, subsampling=samp, optimize=True); rig['tone'] = 1
    write_glb(dst, js, b, {bv: buf.getvalue()}); print(who, os.path.basename(dst), 'picture %.0f -> %.0f KB' % (kb, len(buf.getvalue()) / 1e3))


if __name__ == '__main__':
    main()
