#!/usr/bin/env python3
"""The town map's little pictures of the four places (assets/home/tn_<place>.webp, 360 x 244): cut from the lobby's wide streets
(wd_*) with their skies behind. Run it again if a street's redrawn: python3 tools/home/town.py  (needs Pillow)"""
import os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'home')
# how far across and down the middle of each cut is, and how wide it is (0-1 of the street's picture)
CUT = {'pub': (.5, .5, .86), 'garden': (.5, .52, .86), 'shop': (.5, .52, .86), 'restaurant': (.5, .5, .86)}
for p, (x, y, w) in CUT.items():
    st = Image.open(f'{D}/wd_{p}.webp').convert('RGBA'); W, H = st.size
    sky = Image.open(f'{D}/sk_{p}.webp').convert('RGBA'); k = W / sky.width; sky = sky.resize((W, round(sky.height * k))).crop((0, 0, W, H)); sky.alpha_composite(st)
    cw = w * W; ch = cw * 244 / 360; box = (x * W - cw / 2, y * H - ch / 2, x * W + cw / 2, y * H + ch / 2); f = f'{D}/tn_{p}.webp'
    sky.convert('RGB').crop(tuple(map(round, box))).resize((360, 244), Image.LANCZOS).save(f, quality=82, method=6); print(os.path.basename(f), os.path.getsize(f))
