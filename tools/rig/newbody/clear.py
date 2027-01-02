#!/usr/bin/env python3
"""clear.py <who> [--try=out.png]: thin dark lines taken off a new body's skin (assets/squad/<who>_body.glb), filled from their own skin round them. Only the dots of the lines change: the picture's kept with its own
JPEG tables, so every other dot stays within a shade of what it was. WHERE: boxes in the picture (x0, y0, x1, y1), one for each bit of line (a line over a join in the picture is two).
Run it again if the body's made again; then what's made from the picture: salad/drivers.mjs and cars.mjs, trolley/riders.mjs and made.mjs, fives/crowd.mjs (and --ref), portraits.mjs, stamp.py (README.md)"""
import sys, io, json, struct, os, numpy as np, cv2
from PIL import Image
WHERE = {'chloe': [(1298, 456, 1330, 496), (947, 216, 965, 238)]}      # (two scratches round her right forearm, the owner, 2 January 2027)
who = sys.argv[1]; out = next((a[6:] for a in sys.argv if a.startswith('--try=')), None)
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/squad', who + '_body.glb'); b = open(f, 'rb').read(); L = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + L]); B = b[28 + L:]
k = J['images'][J['textures'][J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']; V = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in J['bufferViews']]
im = Image.open(io.BytesIO(V[k])); I = np.array(im.convert('RGB')); F = I.astype(np.float32); skin = (F[..., 0] > 200) & (F[..., 1] > 130) & (F[..., 2] > 110) & (F[..., 0] - F[..., 2] > 40)
for x0, y0, x1, y1 in WHERE[who]:
    p = 30; X0, Y0, X1, Y1 = x0 - p, y0 - p, x1 + p, y1 + p; f0 = F[Y0:Y1, X0:X1]; box = np.zeros(f0.shape[:2], bool); box[p:-p, p:-p] = True
    # (the line: darker than her skin for 8 dots round it, and redder than hair, cloth or the gaps; 2 dots wider, for its soft edge)
    g = f0[..., 1]; ok = skin[Y0:Y1, X0:X1]; w = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), 7); base = cv2.GaussianBlur(np.where(ok, g, 0), (0, 0), 7) / np.maximum(w, 1e-3)
    gap = f0[..., 0] < 75; cloth = f0[..., 2] > f0[..., 0] - 12; line = box & (g < base - 7) & ~gap & ~cloth; line = cv2.dilate(line.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0; line &= box & ~gap & ~cloth
    # (the tone from the skin round it, smoothly; its fine grain from the skin a little further along the arm)
    good = ok & ~line; M = np.zeros_like(f0); W = np.zeros(g.shape, np.float32) + 1e-6
    for s, m in ((3, 1), (6, .05), (14, .002)): M += m * cv2.GaussianBlur(f0 * good[..., None], (0, 0), s); W += m * cv2.GaussianBlur(good.astype(np.float32), (0, 0), s)
    low = M / W[..., None]; w5 = np.maximum(cv2.GaussianBlur(good.astype(np.float32), (0, 0), 3), 1e-3); fine = np.where(good[..., None], f0 - cv2.GaussianBlur(f0 * good[..., None], (0, 0), 3) / w5[..., None], 0); fill = low + np.clip(np.roll(fine, 14, 1), -6, 6)
    a = cv2.GaussianBlur(line.astype(np.float32), (0, 0), .6)[..., None]; a = np.where(line[..., None], np.maximum(a, .85), 0); f0[:] = f0 * (1 - a) + fill * a; print(who, (x0, y0), int(line.sum()), 'dots')
N = np.clip(F.round(), 0, 255).astype(np.uint8); o = io.BytesIO(); Image.fromarray(N).save(o, 'JPEG', qtables=im.quantization, subsampling={(1, 1): 0, (2, 1): 1, (2, 2): 2}[im.layer[0][1:3]], optimize=True, progressive='progressive' in im.info); V[k] = o.getvalue()
D = np.abs(np.array(Image.open(o).convert('RGB')).astype(int) - I).max(2); far = np.ones(D.shape, bool)
for x0, y0, x1, y1 in WHERE[who]: far[y0 - 16:y1 + 16, x0 - 16:x1 + 16] = False
print('everywhere else: %.3f of a shade on the middling dot, %d at most; the picture %d bytes, was %d' % (D[far].mean(), D[far].max(), len(V[k]), J['bufferViews'][k]['byteLength']))
if out: Image.fromarray(N).save(out); sys.exit()
q = b''
for v, d in zip(J['bufferViews'], V): v['byteOffset'] = len(q); v['byteLength'] = len(d); q += d + b'\0' * (-len(d) % 4)
J['buffers'][0]['byteLength'] = len(q); j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(q)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(q), 0x4E4942) + q)
