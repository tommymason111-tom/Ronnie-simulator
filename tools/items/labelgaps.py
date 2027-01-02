# THE PLAIN BACKGROUND THAT GOT INTO A LABEL, taken out. A label made from a photo (labels.mjs) has the photo's grey
# background down its two sides wherever the can in the picture is narrower than the model: a pale wedge on the can. Run it
# on the finished label after labels.mjs (it needs no raw model or photo):   python3 tools/items/labelgaps.py [key ...]
#   wrap: each side's wedge is filled with the colours either side of it, one running into the other
#   whiskey: the square bottle's two sides (the photo only shows their glass edge-on: white) are the whiskey beside the label
import os, sys
import numpy as np
from PIL import Image, ImageFilter
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/items/labels/')
WRAPS = { 'can_330__fanta': 0.2, 'can_330__pepsimax': 0.5, 'can_500__monster0': 0.2, 'can_500__monster1': 0.2, 'bottle_long__kopparberg': 0.45 }      # (each: how far down its wedge starts)
MARGIN = 0.03      # (of the way round: the soft edge between the can and the background goes too)
def wrap(a, start):
    h, w, _ = a.shape; out = a.copy(); sat = a.max(2) - a.min(2); bg = (sat < 34) & (a.mean(2) > 105); m = int(w * MARGIN); reach = int(w * 0.075); y0 = int(h * start)
    soft = np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)
    for c in (w // 4, w * 3 // 4):
        L = np.zeros(h); R = np.zeros(h)
        for y in range(y0, h):
            near = [x for x in range(c - m, c + m) if bg[y, x]]
            if len(near) < 4: continue
            l = r = near[len(near) // 2]
            while c - l < reach and bg[y, l - 3:l].any(): l -= 1
            while r - c < reach and bg[y, r + 1:r + 4].any(): r += 1
            L[y] = max(1, c - l); R[y] = max(1, r - c)
        for V in (L, R):      # (the wedge only gets wider on the way down)
            V[:] = [np.median(V[max(0, y - 15):y + 16]) for y in range(h)]; V[:] = np.maximum.accumulate(V); V[:] = np.convolve(np.pad(V, 12, 'edge'), np.ones(25) / 25, 'valid')
        for y in range(y0, h):
            k = min(1, (y - y0) / 24, max(L[y], R[y]) / 4)      # (eased in at the wedge's point)
            if k <= 0: continue
            l, r = int(c - L[y] - m), int(c + R[y] + m); x = np.arange(l, r + 1); t = (x - l) / (r - l); t = t * t * (3 - 2 * t)
            fill = soft[y, l - 4] * (1 - t)[:, None] + soft[y, (r + 4) % w] * t[:, None]; e = (np.clip(np.minimum(x - l, r - x) / 10, 0, 1) * k)[:, None]
            out[y, l:r + 1] = a[y, l:r + 1] * (1 - e) + fill * e
    return out
def whiskey(a):
    h, w, _ = a.shape; out = a.copy(); k = w // 2; y0, y1 = int(h * 0.485), h; s0, s1 = int(w * 0.548), int(w * 0.568)      # (the strip of whiskey right of the label)
    strip = a[:, s0:s1]; col = np.asarray(Image.fromarray(strip.mean(1, keepdims=True).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)
    for side in (0, k):
        l, r = side + int(w * 0.075), side + int(w * 0.378)
        for x in range(l, r + 1):
            u = (x - l) / (r - l); edge = min(1, (x - l) / 14, (r - x) / 14); shade = 0.72 + 0.34 * np.sin(np.pi * u) ** 0.6      # (deeper at the bottle's corners)
            top = np.clip((np.arange(y1 - y0)) / 26, 0, 1)[:, None] * edge
            out[y0:y1, x % w] = out[y0:y1, x % w] * (1 - top) + col[y0:y1, 0] * shade * top
    return out
for f in list(WRAPS) + ['bottle_whiskey__jackdaniels']:
    if len(sys.argv) > 1 and f.split('__')[1] not in sys.argv[1:]: continue
    a = np.asarray(Image.open(D + f + '.webp').convert('RGB')).astype(float); o = whiskey(a) if 'whiskey' in f else wrap(a, WRAPS[f])
    print(f, round(float((abs(o - a).max(2) > 8).mean()) * 100, 1), '% changed'); Image.fromarray(o.clip(0, 255).round().astype('uint8')).save((os.environ.get('OUT') or D) + f + '.webp', quality=94, method=6)
