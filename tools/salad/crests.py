#!/usr/bin/env python3
"""The clubs' badges that have a lot of colours, as pictures on the cars' second sheet (assets/salad/decals2.webp), for a match, where the shapes (logos.json, crests.sh) would lose their small letters: two triangles and all of it.
python3 tools/salad/crests.py   draws them from logos.json. What's on the sheet that a car still uses stays where it is (KEEP), so no car has to be made again; the rest was cars that have gone. logos.mjs crest() lays one on"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.dirname(os.path.abspath(__file__)) + '/'; F = R + '../../assets/salad/decals2.webp'; J = json.load(open(R + 'decals2.json')); W, H = J['size']
KEEP = ['topban', 'sec', 'cctv', 'mayer', 'bat', 'bmw', 'mpower', 'crest', 'ferrari']; old = Image.open(F).convert('RGBA'); new = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out = {'size': [W, H]}
for k in KEEP: x, y, w, h = out[k] = J[k]; new.paste(old.crop((x, y, x + w, y + h)), (x, y))
L = json.load(open(R + 'logos.json')); Q = 6; TALL = 212; x = 2
for k in ['chelsea', 'westham', 'manutd', 'norwich', 'real']:
    a = L[k]['tall']; h = TALL; w = round(h / a); p = 3; im = Image.new('RGBA', (w * Q, h * Q), (0, 0, 0, 0)); d = ImageDraw.Draw(im); s = (w - 2 * p) * Q / 2
    for q in sorted(L[k]['hi'], key=lambda q: q['k']):
        P = [(w * Q / 2 + u * s, h * Q / 2 - v * s) for u, v in q['p']]
        for i in range(0, len(q['t']), 3): T = [P[j] for j in q['t'][i:i + 3]]; d.polygon(T, fill=q['c'], outline=q['c'])
    im = im.resize((w, h), Image.LANCZOS)
    # (what's outside it takes its edge's colour, seen through: no dark line round it far off)
    A = np.array(im).astype(float); c = A[..., :3]; m = A[..., 3] > 128
    for g in range(8):
        n = np.zeros(m.shape); t = np.zeros(c.shape)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): r = np.roll(m, (dy, dx), (0, 1)); n += r; t += np.roll(c, (dy, dx), (0, 1)) * r[..., None]
        e = ~m & (n > 0); c[e] = t[e] / n[e][:, None]; m = m | e
    A[..., :3] = c; new.paste(Image.fromarray(A.round().astype('uint8'), 'RGBA'), (x, 0)); out[k] = [x, 0, w, h]; x += w + 6
assert x <= W + 6, x
# Spurs', in white, and Liverpool's, in gold and in white, in the gaps under them (where it's see-through a car's own paint shows: logos.mjs onflat(), badgepic.mjs)
for k, club, x, most, c in (('spurswhite', 'spurs', 4, 210, (246, 245, 241)), ('lfcgold', 'lfc', 283, 394, (248, 203, 101)), ('lfcwhite', 'lfc', 395, 506, (246, 245, 241))):
    a = L[club]['tall']; h = 202; w = round(h / a); p = 3; im = Image.new('L', (w * Q, h * Q), 0); d = ImageDraw.Draw(im); s = (w - 2 * p) * Q
    for q in L[club]['hi']:
        P = [(w * Q / 2 + u * s, h * Q / 2 - v * s) for u, v in q['p']]
        for i in range(0, len(q['t']), 3): T = [P[j] for j in q['t'][i:i + 3]]; d.polygon(T, fill=255, outline=255)
    assert x + w <= most; new.paste(c + (0,), (x - 3, 213, x + w + 1, 421)); t = Image.new('RGBA', (w, h), c + (0,)); t.putalpha(im.resize((w, h), Image.LANCZOS)); new.paste(t, (x, 216)); out[k] = [x, 216, w, h]      # (its colour goes on past it, seen through: no dark edge far off)
new.save(F, quality=92, method=6, exact=True); open(R + 'decals2.json', 'w').write(json.dumps(out)); print(os.path.getsize(F), out)
