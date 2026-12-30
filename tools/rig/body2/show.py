# The three pictures of each person: the body from four sides; the clothes apart, front and back; the original model in clothes by the new body, with what was measured. On white, for a phone held upright.
import sys, pickle, numpy as np, skin, draw, pic as PC
from whole import *
from PIL import Image, ImageDraw
W = 2100; LIGHT = dict(sky=.27, key=(2.75, -1.1, 1.1, 9), fill=(.35, 1.1, .3, 50))
def across(P, deg): r = np.radians(-deg); return np.cos(r) * P[:, 0] + np.sin(r) * P[:, 2]
class Studio:
    def __init__(s, X, root): sys.path.insert(0, root + '/tools/studio'); import sheet; s.X, s.F, s.INK, s.text = X, sheet.F, sheet.INK, sheet.text
    def row(s, cells, ppm, tall, width=W, samples=20, feet=.02):
        """cells: [([(mesh, points, or None for the material's own normals)], turned, middle in pixels, lifted)], all to one scale on one floor line"""
        draw.scene(samples); clay, mt = PC.mats(s.X)
        for ms, deg, px, up in cells:
            x = np.concatenate([across(P, deg) for m, P in ms]); dx = px / ppm - (x.min() + x.max()) / 2
            for m, P in ms: PC.put(m, P, mt, deg, dx, up, N=facing(m, P))
        draw.camera('front', 0, width / ppm, -feet, tall, ppm, s.X + '/r.png', **LIGHT); im = Image.open(s.X + '/r.png').convert('RGB'); return im
    def sheet(s, title, rows, path, gap=36):
        """rows: [(picture, [(x, words)])], one under the other, the words under each"""
        f, g = s.F(120), s.F(92); h = 210 + sum(im.height + (150 if words else 40) + gap for im, words in rows); o = Image.new('RGB', (W, h), 'white'); d = ImageDraw.Draw(o); s.text(d, W // 2, 44, title, f); y = 200
        for im, words in rows:
            o.paste(im, ((W - im.width) // 2, y)); y += im.height
            for x, t in words: s.text(d, x, y + 16, t, g, s.INK)
            y += (150 if words else 40) + gap
        o.crop((0, 0, W, y)).save(path, quality=90); return path
def wide(P, F, y, keep=None, at=None):
    q = section(P, F if keep is None else F[keep[F].all(1)], V3(0, y, 0), Y); q = q if at is None else q[at(q)]; return 100 * float(np.ptp(q[:, 0]))
def make(who, C, X, OUT, root):
    s = Studio(X, root); w = pickle.load(open(X + '/body.pkl', 'rb')); O = pickle.load(open(X + '/wear.pkl', 'rb')); b, Q = w['m'], w['Q']; n = C['name']; his = C['his']
    ppm = 1010; tall = C['height'] + .02; cell = [W // 4, 3 * W // 4]; rows = []
    for pair in (((0, 'FRONT'), (38, 'THREE-QUARTER')), ((90, 'SIDE'), (180, 'BACK'))): rows.append((s.row([([(b, Q)], a, x, 0) for (a, _), x in zip(pair, cell)], ppm, tall), [(x, t) for (_, t), x in zip(pair, cell)]))
    s.sheet(f'{n}: {his} BODY', rows, f'{OUT}/{who}_body.jpg')
    rows = []
    for names, k, turns in C['sheet']:
        g = [O[i] for i in names]; P = np.concatenate([m['P'] for m in g]); lo, hi = P[:, 1].min(), P[:, 1].max(); rows.append((s.row([([(m, m['P']) for m in g], a, x, -lo) for a, x in zip(turns, cell)], k, hi - lo + .02, feet=.012), [(x, C['words'][names[0]] + t) for x, t in zip(cell, (' FRONT', ' BACK'))]))
    s.sheet(f'{n}: {his} CLOTHES', rows, f'{OUT}/{who}_clothes.jpg')
    _, _, m = original(f"{root}/assets/squad/{who}.glb"); g = skin.load_glb(f"{root}/assets/squad/{who}.glb"); im = Image.open(X + '/orig_1.jpg'); m['uv'] = m['uv'] * [1, im.size[1] / Image.open(X + '/pic.png').size[1]]; m['tag'][:] = 'own'; P0 = m['P']; dress = [(b, Q)] + [(O[k], O[k]['P']) for k in C['worn']]; ppm = 690; span = np.ptp(P0[:, 0]) * ppm; x1, x2 = 50 + span / 2, 50 + span + 60 + .31 * ppm
    r1 = s.row([([(m, P0)], 0, x1, 0), ([(b, Q)], 0, x2, 0)], ppm, tall); r2 = s.row([([(m, P0)], 90, 330, 0), ([(b, Q)], 90, 960, 0), (dress, 0, 1660, 0)], ppm, tall)
    noarm = b['W'][:, ARMCOLS].sum(1) < .5; one = lambda y: lambda q: q[:, 0] > 0; near = lambda q: np.abs(q[:, 0]) < .13; ny = C['neck'][1] + .03; F0 = m['F']; t = [('', 'IN CLOTHES', 'NEW BODY')]
    for name, y0, y1, a0, a1 in C['table']:
        v0 = y0 if isinstance(y0, str) else '%.1f' % wide(P0, F0, y0, None, dict(neck=near, one=one(0), trunk=lambda q: np.abs(q[:, 0]) < .28)[a0]); v1 = '%.1f' % wide(Q, b['F'], y1, noarm if a1 == 'trunk' else None, dict(neck=near, one=one(0), trunk=None, all=None)[a1]); t.append((name, v0, v1))
    f = s.F(84); hh = 118; tb = Image.new('RGB', (W, hh * len(t) + 70), 'white'); d = ImageDraw.Draw(tb)
    for i, r in enumerate(t):
        for x, v, an in ((90, r[0], 'la'), (1230, r[1], 'ma'), (1790, r[2], 'ma')): s.text(d, x, i * hh + 14, v, f, (112, 118, 130) if i == 0 else s.INK, an)
        d.line((90, (i + 1) * hh, W - 90, (i + 1) * hh), fill=(222, 225, 230), width=3)
    s.text(d, 90, len(t) * hh + 10, 'Widths in cm', s.F(60, False), (112, 118, 130), 'la')
    s.sheet(f'{n}: THE CHECK', [(r1, [(x1, 'THE ORIGINAL'), (x2, 'NEW BODY')]), (r2, [(330, 'ORIGINAL'), (960, 'NEW BODY'), (1660, f'{his} CLOTHES ON')]), (tb, [])], f'{OUT}/{who}_check.jpg'); print(t)
