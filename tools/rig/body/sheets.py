# The pictures the owner looks at: body.jpg, his new body by the original model, then from four sides in skin and in grey.
import pickle, sys, numpy as np, draw, skin, pic as PC, clothes as K
from body import *
from PIL import Image, ImageDraw
W = 2100
def studio(ROOT): sys.path.insert(0, ROOT + '/tools/studio'); import sheet; return sheet
class Row:
    """people side by side in one picture, all to one scale on one floor line: people = [(mesh, points, material, degrees, middle of the cell in pixels)]"""
    def __init__(s, X, ppm, tall=1.74): s.X, s.ppm, s.tall = X, ppm, tall
    def shot(s, name, people, samples=20):
        draw.scene(samples); clay, mt = PC.mats(s.X); mats = dict(clay=clay, own=mt, blue=draw.material('blue', rgb=(.09, .25, .72)))
        for m, P, k, deg, px in people:
            P = P - [0, P[:, 1].min(), 0]; r = np.radians(-deg); x = np.cos(r) * P[:, 0] + np.sin(r) * P[:, 2]; dx = px / s.ppm - (x.min() + x.max()) / 2
            if 'uv' in m: PC.put(m, P, mats[k], deg, dx, N=facing(m, P) if m.get('N') is None else None)
            else: draw.add('p', np.c_[x, P[:, 1], -np.sin(r) * P[:, 0] + np.cos(r) * P[:, 2]], m['F'], mats[k], dx=dx)
        draw.camera('front', 0, W / s.ppm, -.02, s.tall, s.ppm, f'{s.X}/{name}.png'); return Image.open(f'{s.X}/{name}.png').convert('RGB')
def make(X, OUT_, ROOT, which=('body',)):
    Sh = studio(ROOT); F, INK, text = Sh.F, Sh.INK, Sh.text; GREY = (112, 118, 130); w = pickle.load(open(X + '/body.pkl', 'rb')); b, Q = w['m'], w['Q']
    if 'body' in which:
        ppm = 830; row = Row(X, ppm); o = K.original(ROOT + '/assets/tommy.glb')['all']; h = round((row.tall + .02) * ppm); top, foot = 160, 118; im = Image.new('RGB', (W, top + 3 * (h + foot) + 10), 'white'); d = ImageDraw.Draw(im); text(d, W // 2, 36, 'HIS NEW BODY', F(88)); at = (285, 830, 1330, 1810); turns = (0, 38, 90, 180); names = ('FRONT', 'THREE-QUARTER', 'SIDE', 'BACK')
        rows = [([(o, o['P'], 'own', 0, 660), (b, Q, 'own', 0, 1735)], [(660, 'THE ORIGINAL MODEL'), (1735, 'HIS NEW BODY')]), ([(b, Q, 'own', t, x) for t, x in zip(turns, at)], list(zip(at, names))), ([(b, Q, 'clay', t, x) for t, x in zip(turns, at)], list(zip(at, names)))]
        for i, (people, words) in enumerate(rows):
            y = top + i * (h + foot); im.paste(row.shot(f'row{i}', people), (0, y)); [text(d, x, y + h + 8, s, F(60), INK) for x, s in words]
            if i == 0:      # (the original's shoulder line, across both)
                for n, c in (('', 1.424),): ly = y + round((row.tall - c) * ppm); [d.line((x, ly, x + 16, ly), fill=(38, 104, 214), width=3) for x in range(1330, W - 40, 32)]; [d.line((x, ly, x + 16, ly), fill=(38, 104, 214), width=3) for x in range(40, 20, 32)]
        im.save(OUT_ + '/body.jpg', quality=91)
