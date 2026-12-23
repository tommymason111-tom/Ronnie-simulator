# DARK CLOTHES THAT STILL SHOW THEIR FOLDS: a scan's near-black jacket (13 of 255) is right in a flat viewer, but the game's
# film-like tones crush it to solid black. This lifts the dark cloth on the body's half of the picture by a gain that fades
# out as it gets lighter (so quilting, seams and denim keep their contrast); skin, the head's half and light cloth stay as they are.
#   python3 -I tools/rig/clothlift.py <in.glb> <out.glb> [gain 1.3]      (after handlight.py, before handmesh.py)
import os, sys
import numpy as np
import cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from palmtone import glb_parts, write_glb
src, dst = sys.argv[1:3]; K = float(sys.argv[3]) if len(sys.argv) > 3 else 1.3; TOP = 90.0
js, b = glb_parts(src); i = js['images'][js['textures'][js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']; v = js['bufferViews'][i]
im = cv2.imdecode(np.frombuffer(b[v.get('byteOffset', 0):][:v['byteLength']], np.uint8), 1); w = im.shape[1] // 2; c = im[:, w:].astype(np.float32)
s = cv2.GaussianBlur(c, (0, 0), 3)                       # (how dark it is round about, so that a fold keeps its own shade)
t = np.clip(1 - s.mean(2) / TOP, 0, 1); t = t * t * (3 - 2 * t)
t *= np.clip((1.4 - (s[..., 2] + 8) / (s[..., 1] + 8)) / 0.15, 0, 1)      # (not skin in shadow: reddish)
q = np.clip((s.max(2) - s.min(2) - 8) / 12, 0, 1)[..., None]      # (black cloth gains light, not a tint: only a colour that's there, denim's, is lifted as a colour)
im[:, w:] = np.clip(c + (K * t)[..., None] * (c * q + c.mean(2, keepdims=True) * (1 - q)), 0, 255).round().astype(np.uint8)
write_glb(dst, js, b, {i: cv2.imencode('.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 95, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])[1].tobytes()})
print('cloth lifted: %.0f%% of the body\'s picture' % (100 * (t > 0.3).mean()))
