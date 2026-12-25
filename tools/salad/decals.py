#!/usr/bin/env python3
"""What's printed on the cars: assets/salad/decals.webp (seen through where there's nothing). Then tools/salad/cars.mjs.   python3 tools/salad/decals.py"""
from pics import *
T = Sheet(512, 512, 'RGBA', (0, 0, 0, 0))
def pic(k, w, h, x, y, f, bg=(0, 0, 0, 0)): im = new(w, h, bg, 'RGBA'); f(ImageDraw.Draw(im), im); T.put(k, im, x, y)
def ripe(d, im): d.ellipse((2 * S, 2 * S, 126 * S, 126 * S), fill=(250, 246, 226, 255), outline=(30, 120, 50, 255), width=6 * S); say(d, 'RONNIE\'S', 'black', 22, 26, 106, 46, (200, 30, 30, 255)); say(d, 'NO THANKS', 'black', 14, 50, 114, 72, (24, 100, 44, 255)); say(d, '1 OF 5 A DAY', 'bold', 26, 78, 102, 92, (24, 100, 44, 255))
pic('ripe', 128, 128, 0, 0, ripe)
def oioi(d, im): d.rounded_rectangle((1 * S, 1 * S, 127 * S, 31 * S), 4 * S, fill=(255, 206, 20, 255), outline=(20, 20, 20, 255), width=2 * S); say(d, 'OI OI', 'black', 12, 5, 116, 27, (12, 12, 12, 255))
pic('oioi', 128, 32, 128, 0, oioi)
T.save('decals', 88)
