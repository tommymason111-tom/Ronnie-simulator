# DOES ANY SKIN COME THROUGH THE CLOTHES: python3 tools/rig/plain/poke.py <folder of pictures> [who...]   (pictures: wear.py with CHECK=1, then FLAT=1 view.mjs: skin bright green, clothes grey)
# An island of green with nothing but cloth round it is skin through the cloth. Said for each look, in dots (a picture's 1200 tall: a dot is 1.7 mm), and marked in red in <who>_poke.png if there's any.
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as N
d = sys.argv[1]; W = int(os.environ.get('W', 520)); bad = 0
for w in sys.argv[2:] or [f[:-4] for f in sorted(os.listdir(d)) if f.endswith('.jpg')]:
    a = np.asarray(Image.open(f'{d}/{w}.jpg').convert('RGB')).astype(int); sk = (a[..., 1] > a[..., 0] + 70) & (a[..., 1] > a[..., 2] + 70); wh = a.min(2) > 235; cl = ~sk & ~wh; l, n = N.label(sk, np.ones((3, 3))); out = {}; red = a.astype(np.uint8).copy()
    for i, s in enumerate(N.find_objects(l), 1):
        k = l[s] == i; z = int(k.sum())
        if z < 6 or z > 4000: continue
        s2 = tuple(slice(max(0, x.start - 3), x.stop + 3) for x in s); m = l[s2] == i; r = N.binary_dilation(m, iterations=3) & ~m; c = cl[s2][r].mean() if r.any() else 0
        if c > .9: x = s[1].start // W; out[x] = out.get(x, 0) + z; red[s2][m] = (255, 0, 0)
    bad += bool(out); print(w, 'nothing' if not out else ', '.join(f'look {k + 1}: {v} dots' for k, v in out.items())); out and Image.fromarray(red).save(f'{d}/{w}_poke.png')
