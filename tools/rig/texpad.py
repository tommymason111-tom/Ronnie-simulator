# Padding round every piece of a character's texture (2026-12-15, the owner: "for Tommy's character, from further away he
# starts getting lines across his model like cracks"). The scans' pictures are cut into hundreds of small pieces with a
# dark (or white) background between them. Close up only the pieces are drawn; further away the graphics chip draws from
# the picture's smaller copies (mipmaps), where each texel is the average of a square of the full picture, so a texel on a
# piece's edge mixes in the background: a dark line along every seam (across his face, his T-shirt, his arms), growing
# with distance. Measured, not a hole: on magenta the lines stay brown, and with the smaller copies turned off they go.
# Here: every texel that no triangle uses is filled from the nearest piece (grown outwards a texel at a time, each new
# texel the average of the used ones next to it), so the smaller copies only ever average a piece's own colours. The
# texels that triangles use are written back exactly as they were (apart from the JPEG's own re-encoding, at 95); the
# surface-detail picture (normal map) is padded the same way. Nothing else in the model changes.
#   python3 tools/rig/texpad.py <in.glb> [out.glb]        pad (in place without out.glb)
#   python3 tools/rig/texpad.py --check <a.glb> [...]     how much background reaches the pieces in the smaller copies
# tests/texpad.test.mjs checks every rigged model in the browser. texshrink.py runs this after shrinking.
import os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(__file__))
from palmtone import glb_parts, write_glb

CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def accessor(js, b, i):
    a = js['accessors'][i]; v = js['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', dt.itemsize * n)
    if st == dt.itemsize * n: return np.frombuffer(b, dt, count=a['count'] * n, offset=off).reshape(a['count'], n)
    return np.stack([np.frombuffer(b, dt, count=n, offset=off + k * st) for k in range(a['count'])])


def used(js, b, tex, h, w):
    """Every texel a triangle of the model touches, for the material slots that use picture `tex` (uint8 0/255)."""
    M = np.zeros((h, w), np.uint8)
    for me in js['meshes']:
        for p in me['primitives']:
            m = js['materials'][p['material']] if 'material' in p else {}
            slots = [m.get('pbrMetallicRoughness', {}).get('baseColorTexture'), m.get('normalTexture'), m.get('occlusionTexture'), m.get('emissiveTexture')]
            if not any(s and js['textures'][s['index']]['source'] == tex for s in slots): continue
            ch = next(s.get('texCoord', 0) for s in slots if s and js['textures'][s['index']]['source'] == tex)
            uv = accessor(js, b, p['attributes']['TEXCOORD_%d' % ch]).astype(np.float64)
            idx = accessor(js, b, p['indices']).reshape(-1, 3) if 'indices' in p else np.arange(len(uv)).reshape(-1, 3)
            pts = np.round(np.stack([uv[idx][..., 0] * w - 0.5, uv[idx][..., 1] * h - 0.5], -1) * 16).astype(np.int32)
            cv2.fillPoly(M, list(pts), 255, lineType=cv2.LINE_8, shift=4)
            cv2.polylines(M, list(pts), True, 255, 1, cv2.LINE_8, shift=4)      # (and every texel an edge runs through)
    return M


def pad(px, M):
    """Fill every unused texel from the nearest used ones; used texels unchanged."""
    f = px.astype(np.float32); have = (M > 0).astype(np.float32)
    if have.sum() == 0: return px
    f *= have[..., None]; k = np.ones((3, 3), np.float32)
    while True:
        todo = have == 0
        if not todo.any(): break
        s = cv2.filter2D(f, -1, k, borderType=cv2.BORDER_CONSTANT); c = cv2.filter2D(have, -1, k, borderType=cv2.BORDER_CONSTANT)
        new = todo & (c > 0)
        if not new.any(): break
        f[new] = s[new] / c[new][:, None]; have[new] = 1
    out = np.clip(np.round(f), 0, 255).astype(np.uint8); out[M > 0] = px[M > 0]
    return out


def bleed(px, M, levels=(2, 3, 4, 5)):
    """Per mip level (box-filtered, as the graphics chip makes them): the share of mostly-used texels whose colour is off by
    more than 24 (of 255) from the average of the used texels under it alone (what a seam should look like there), and the
    99th percentile of that difference."""
    f = px.astype(np.float32); m = (M > 0).astype(np.float32); acc = f * m[..., None]; cnt = m.copy(); out = {}
    def down(a, mean):
        h, w = a.shape[0] // 2, a.shape[1] // 2; r = a[:h * 2, :w * 2].reshape(h, 2, w, 2, *a.shape[2:])
        return r.mean((1, 3)) if mean else r.sum((1, 3))
    for L in range(1, max(levels) + 1):
        f, acc, cnt = down(f, True), down(acc, False), down(cnt, False)
        if L in levels:
            sel = cnt / 4 ** L > 0.5; d = np.abs(f[sel] - acc[sel] / cnt[sel][:, None]).max(1)
            out[L] = (float((d > 24).mean()), float(np.percentile(d, 99)) if d.size else 0.0)
    return out


def images(js, b):
    for ii, im in enumerate(js.get('images', [])):
        v = js['bufferViews'][im['bufferView']]; raw = b[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
        yield ii, im, v, cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED)


def pad_glb(src, dst=None):
    dst = dst or src; js, b = glb_parts(src); rep = {}; normal = set()
    for m in js.get('materials', []):
        if 'normalTexture' in m: normal.add(js['textures'][m['normalTexture']['index']]['source'])
    for ii, im, v, px in images(js, b):
        if px is None: continue
        M = used(js, b, ii, px.shape[0], px.shape[1])
        if M.all() or not M.any(): continue
        out = pad(px, M)
        if im.get('mimeType') == 'image/png': ok, enc = cv2.imencode('.png', out)
        else: ok, enc = cv2.imencode('.jpg', out, [cv2.IMWRITE_JPEG_QUALITY, 95])
        rep[im['bufferView']] = enc.tobytes()
    if rep or dst != src: write_glb(dst, js, b, rep)
    return len(rep)


def check(path):
    js, b = glb_parts(path); res = {}
    m0 = js['materials'][0]; col = js['textures'][m0['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    for ii, im, v, px in images(js, b):
        if px is None or ii != col: continue
        M = used(js, b, ii, px.shape[0], px.shape[1]); res = bleed(px[..., :3], M)
    return res


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--check':
        for p in a[1:]:
            r = check(p); print(os.path.basename(p), '  '.join('mip%d %.1f%% (p99 %d)' % (L, 100 * s, q) for L, (s, q) in r.items()))
    else:
        src = a[0]; dst = a[1] if len(a) > 1 else a[0]; s0 = os.path.getsize(src); n = pad_glb(src, dst)
        print(os.path.basename(dst), '%.2fMB -> %.2fMB' % (s0 / 1e6, os.path.getsize(dst) / 1e6), n, 'pictures padded')
