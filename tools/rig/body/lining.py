# WHAT'S WORN UNDER THE CLOTHES, IN THE CLOTHES' COLOUR: python3 lining.py <in.glb> <out.glb> [r,g,b [plug]]
# (31 December 2026: Chloe's dark vest showed as a black, ragged edge inside her white T-shirt's sleeve as her arm came up.) The vest and shorts painted on a body are the
# dark blue in the lower half of its picture; they stay exactly where they are, in the colour of what's over them, so up a sleeve or past a collar it reads as its lining.
# With `plug`, the body's picture is left alone (a man's dark trunks) and only the plug inside a sleeve changes: Ronnie's, in his T-shirt's light blue.
import sys, io, json, struct, numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, gaussian_filter
Image.MAX_IMAGE_PIXELS = None
def vest(D, k, to):
    im = np.asarray(Image.open(io.BytesIO(D[k])).convert('RGB')).astype(np.float32); h = len(im); low = im[h // 2:]; r, gr, bl = low[..., 0], low[..., 1], low[..., 2]
    m = binary_opening((low.max(2) < 84) & (bl > r + 5) & (bl >= gr), iterations=2); w = np.clip(gaussian_filter(binary_dilation(m, iterations=5).astype(np.float32), 1.6), 0, 1)[..., None]
    lum = low.mean(2); weave = (lum - lum[m].mean())[..., None] * .5 * m[..., None]; im[h // 2:] = low * (1 - w) + (np.array(to, np.float32) + weave) * w; o = io.BytesIO(); Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(o, 'JPEG', quality=95, subsampling=0); D[k] = o.getvalue(); return m.mean() * 50
def lining(src, dst, to=(226, 226, 228), plug=False):
    b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]; V = g['bufferViews']; D = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in V]
    k = g['images'][g['textures'][g['materials'][g['meshes'][0]['primitives'][0]['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']
    worn = 0 if plug else vest(D, k, to)
    for q in {g['textures'][x['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for x in g['materials'] if 'baseColorTexture' in x['pbrMetallicRoughness']}:      # (and the plug inside a sleeve, a dot of the same blue in the clothes' own picture)
        e = g['images'][q]['bufferView']
        if e == k: continue
        a = np.asarray(Image.open(io.BytesIO(D[e])).convert('RGB')).astype(int); m2 = binary_opening((abs(a - [36, 40, 51]) < 12).all(2), iterations=2)
        if m2.any(): a[binary_dilation(m2, iterations=4)] = to; o = io.BytesIO(); Image.fromarray(a.astype(np.uint8)).save(o, 'JPEG', quality=95, subsampling=0); D[e] = o.getvalue()
    out = bytearray()
    for v, d in zip(V, D): out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); g['buffers'][0]['byteLength'] = len(out); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(out)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)); print(f'{dst.split("/")[-1]}: {worn:.1f}% of the picture was what\'s worn underneath, now {to}')
if __name__ == '__main__': lining(*sys.argv[1:3], *([tuple(map(int, sys.argv[3].split(',')))] if len(sys.argv) > 3 else []), plug='plug' in sys.argv[4:])
