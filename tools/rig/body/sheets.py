# The pictures the owner looks at. body.jpg: his new body from four sides by the original model, all to one scale. shoulders.jpg: the front, three widths of shoulder.
import pickle, sys, numpy as np, draw, skin, pic as PC, clothes as K
from body import *
from natural import wide
from PIL import Image, ImageDraw
W, PPM, TALL = 2100, 1080, 1.71
def studio(ROOT): sys.path.insert(0, ROOT + '/tools/studio'); import sheet; return sheet
def shot(X, name, people, samples=32, ppm=PPM):
    """people side by side in one picture on one floor line: [(mesh, points, which picture (None: his original's own), degrees, middle of the cell in pixels)]"""
    draw.scene(samples); mats = {}
    for m, P, k, deg, px in people:
        if k not in mats: mats[k] = PC.mats(X, name=k)[1]
        P = P - [0, P[:, 1].min(), 0]; r = np.radians(-deg); x = np.cos(r) * P[:, 0] + np.sin(r) * P[:, 2]; PC.put(m, P, mats[k], deg, px / ppm - (x.min() + x.max()) / 2, N=facing(m, P))
    draw.camera('front', 0, W / ppm, -.02, TALL, ppm, f'{X}/{name}.png'); return Image.open(f'{X}/{name}.png').convert('RGB')
def make(X, OUT_, ROOT, which=('body', 'shoulders')):
    Sh = studio(ROOT); F, INK, text = Sh.F, Sh.INK, Sh.text; GREY = (96, 102, 114); at = (350, 1050, 1750); load = lambda n: pickle.load(open(f'{X}/{n}.pkl', 'rb'))
    if 'body' in which:      # (the original stands with his arms out: he and the front share the first row)
        w = load('body'); b, Q = w['m'], w['Q']; o = K.original(ROOT + '/assets/tommy.glb')['all']; ppm = 980; h = round((TALL + .02) * ppm); top, foot = 180, 200; im = Image.new('RGB', (W, top + 2 * (h + foot) + 470), 'white'); d = ImageDraw.Draw(im); text(d, W // 2, 40, "TOMMY'S BODY", F(100)); new = lambda t, x: (b, Q, 'body', t, x); span = np.ptp(o['P'][:, 0]) * ppm; x0 = 30 + span / 2; x1 = (30 + span + W) / 2
        rows = [([(o, o['P'], None, 0, x0), new(0, x1)], ((x0, 'ORIGINAL'), (x1, 'FRONT'))), ([new(t, x) for t, x in zip((38, 90, 180), at)], tuple(zip(at, ('THREE-QUARTER', 'SIDE', 'BACK'))))]
        for i, (people, words) in enumerate(rows): y = top + i * (h + foot); im.paste(shot(X, 'row', people, ppm=ppm), (0, y)); [text(d, x, y + h + 24, s, F(72), INK) for x, s in words]
        z = wide(w); y = top + 2 * (h + foot) + 10; text(d, W // 2, y, 'Straight across, from the front', F(54, False), GREY)
        for i, (n, v) in enumerate((('Neck', f"{z['neck']:.1f} cm"), ('Shoulders', f"{z['shoulders']:.0f} cm"), ('Chest', f"{z['ribs']:.0f} cm"), ('Waist', f"{z['waist']:.0f} cm"), ('Hips', f"{z['hips']:.0f} cm"), ('Height', f"{np.ptp(Q[:, 1]):.2f} m"))): x, yy = at[i % 3], y + 100 + (i // 3) * 170; text(d, x, yy, n, F(56, False), GREY); text(d, x, yy + 62, v, F(76), INK)
        print(im.size, span); im.save(OUT_ + '/body.jpg', quality=91)
    if 'shoulders' in which:
        ws = [load(f'sh{a}') for a in (43, 45, 47)]; h = round((TALL + .02) * PPM); top, foot = 330, 330; im = Image.new('RGB', (W, top + h + foot), 'white'); d = ImageDraw.Draw(im); text(d, W // 2, 40, 'WHICH SHOULDERS?', F(96)); im.paste(shot(X, 'row', [(w['m'], w['Q'], f'sh{a}', 0, x) for w, a, x in zip(ws, (43, 45, 47), at)]), (0, top))
        for i, (w, x) in enumerate(zip(ws, at)):
            v = wide(w)['shoulders']; r = v / 200 * PPM; y = top - 40; d.line((x - r, y, x + r, y), fill=Sh.BLUE, width=6); [d.line((x + q * r, y - 22, x + q * r, y + 22), fill=Sh.BLUE, width=6) for q in (-1, 1)]; [d.line((x + q * r, yy, x + q * r, yy + 14), fill=Sh.BLUE, width=3) for q in (-1, 1) for yy in range(y + 40, top + round((TALL - 1.33) * PPM), 30)]; text(d, x, top + h + 20, str(i + 1), F(150), INK); text(d, x, top + h + 205, f'{v:.0f} cm', F(84), Sh.BLUE)
        im.save(OUT_ + '/shoulders.jpg', quality=91)
