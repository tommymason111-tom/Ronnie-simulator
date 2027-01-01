#!/usr/bin/env python3
"""THE ASTRO's pictures (place `cage`): assets/cage/atlas.webp (1024 x 1536: the sponsors' boards, signs, windows and doors), leaves.webp (1024 x 768, see-through
round them: bunches of leaves, twigs, reeds), astro.webp (512, 1 m of astroturf from above) and turf.webp (512, real grass); those two repeat.
Then tools/cage/build.mjs. Needs Pillow and numpy.  python3 tools/cage/atlas.py"""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets/cage'); os.makedirs(OUT, exist_ok=True)
S = 2  # drawn at twice the size
F = {'black': '/usr/share/fonts/opentype/inter/Inter-Black.otf', 'blacki': '/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf', 'bold': '/usr/share/fonts/opentype/inter/Inter-Bold.otf', 'semi': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'}
def find(*names):
    for d, _, fs in os.walk('/usr/share/fonts'):
        for f in fs:
            if f in names: return os.path.join(d, f)
    return F['black']
F['serif'] = find('Caladea-Bold.ttf'); F['serifi'] = find('Caladea-BoldItalic.ttf'); F['round'] = find('Carlito-Bold.ttf'); F['roundi'] = find('Carlito-BoldItalic.ttf')
rng = np.random.default_rng(5); random.seed(5)

def font(k, px): return ImageFont.truetype(F[k], int(px))
def fit(text, k, w, h):
    lo, hi = 4, 400
    while hi - lo > 1:
        m = (lo + hi) // 2; b = font(k, m).getbbox(text)
        if b[2] - b[0] <= w and b[3] - b[1] <= h: lo = m
        else: hi = m
    return font(k, lo)
def say(d, text, k, x0, y0, x1, y1, fill, align='c', shadow=None, stroke=0, sfill=None):
    """text as big as fits in the box"""
    x0, y0, x1, y1 = [v * S for v in (x0, y0, x1, y1)]; f = fit(text, k, x1 - x0 - 2 * stroke * S, y1 - y0 - 2 * stroke * S); b = f.getbbox(text); w, h = b[2] - b[0], b[3] - b[1]
    x = {'c': (x0 + x1 - w) / 2, 'l': x0, 'r': x1 - w}[align] - b[0]; y = (y0 + y1 - h) / 2 - b[1]
    if shadow: d.text((x + 2.5 * S, y + 2.5 * S), text, font=f, fill=shadow, stroke_width=int(stroke * S), stroke_fill=shadow)
    d.text((x, y), text, font=f, fill=fill, stroke_width=int(stroke * S), stroke_fill=sfill)
    return w / S, h / S
def noise(w, h, cell, oct=4):
    a = np.zeros((h, w)); k = 1.0; t = 0
    for _ in range(oct):
        g = rng.random((max(2, int(h / cell) + 2), max(2, int(w / cell) + 2))); im = Image.fromarray((g * 255).astype('uint8')).resize((int(g.shape[1] * cell), int(g.shape[0] * cell)), Image.BICUBIC).crop((0, 0, w, h))
        a += np.asarray(im, float) / 255 * k; t += k; k *= 0.55; cell = max(2, cell / 2)
    return a / t
def new(w, h, c): return Image.new('RGB', (w * S, h * S), c)
def mul(im, k):
    a = np.asarray(im, float); k = np.asarray(k, float); k = k[..., None] if k.ndim == 2 else k
    return Image.fromarray(np.clip(a * k, 0, 255).astype('uint8'))
def lay(im, col, m):
    a = np.asarray(im, float); m = np.clip(m, 0, 1)[..., None]
    return Image.fromarray(np.clip(a * (1 - m) + np.array(col, float) * m, 0, 255).astype('uint8'))

def scuff(im, seams=(0.34, 0.67), hard=1.0):
    """years of footballs, boots and rain"""
    w, h = im.size; n = noise(w, h, 90); im = mul(im, 0.86 + 0.22 * n); Y, X = np.mgrid[0:h, 0:w]
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for _ in range(int(15 * hard)):      # the ball: round grey marks
        x, y, r = random.uniform(0, w), random.uniform(h * 0.1, h * 1.02), random.uniform(9, 15) * S * 0.9
        d.ellipse((x - r, y - r, x + r, y + r), fill=random.randint(26, 62)); d.ellipse((x - r * 0.45, y - r * 0.45, x + r * 0.45, y + r * 0.45), fill=random.randint(8, 24))
    im = lay(im, (74, 78, 66), np.asarray(m.filter(ImageFilter.GaussianBlur(2.4 * S)), float) / 255 * (0.5 + 0.9 * noise(w, h, 14)))
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for _ in range(int(46 * hard)):      # boots and studs: short scratches, most of them low
        x, y = random.uniform(0, w), h * (1 - abs(random.gauss(0, 0.33))); a = random.gauss(0.1, 0.5); l = random.uniform(8, 46) * S
        d.line((x, y, x + math.cos(a) * l, y + math.sin(a) * l), fill=random.randint(70, 190), width=random.choice([1, 1, 2, 3]))
    im = lay(im, (212, 208, 196), np.asarray(m, float) / 255 * 0.5 * noise(w, h, 20))
    for s in seams:      # the boards it's painted on
        y = int(h * s); k = np.ones((h, w)); k[y - 1:y + 2] = 0.62; k[y + 2:y + 3] = 1.12; im = mul(im, k)
    mud = np.clip((Y / h - 0.72 + 0.34 * (noise(w, h, 60) - 0.5)) * 3.0, 0, 1) * (0.45 + 0.55 * noise(w, h, 10)); im = lay(im, (52, 50, 34), mud * 0.72)
    e = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)) / S; im = mul(im, 0.62 + 0.38 * np.clip(e / 4, 0, 1))
    d = ImageDraw.Draw(im)
    for x in (9, w / S / 2, w / S - 9):
        for y in (9, h / S - 9): r = 1.7 * S; d.ellipse((x * S - r, y * S - r, x * S + r, y * S + r), fill=(120, 122, 118), outline=(40, 40, 38))
    return im

# ---------------------------------------------------------------- the sponsors
def pie(d, x, y, r):
    x, y, r = x * S, y * S, r * S
    d.pieslice((x - r, y - r * 0.95, x + r, y + r * 0.75), 180, 360, fill=(226, 156, 66), outline=(120, 66, 20), width=2 * S); d.polygon([(x - r, y - r * 0.1), (x + r, y - r * 0.1), (x + r * 0.74, y + r * 0.62), (x - r * 0.74, y + r * 0.62)], fill=(192, 118, 44), outline=(120, 66, 20))
    for i in range(-3, 4): d.line((x + i * r * 0.26, y - r * 0.02, x + i * r * 0.2, y + r * 0.55), fill=(140, 80, 26), width=2 * S)
    for i in (-0.35, 0, 0.35): d.line((x + i * r - 3 * S, y - r * 0.42, x + i * r + 3 * S, y - r * 0.6), fill=(120, 66, 20), width=2 * S)
def boards():
    L = []
    def b(bg, f):
        im = new(512, 128, bg); d = ImageDraw.Draw(im); f(d, im); L.append(scuff(im))
    def ronnie(d, im):
        d.polygon([(0, 0), (150 * S, 0), (112 * S, 128 * S), (0, 128 * S)], fill=(250, 206, 40)); pie(d, 62, 70, 44)
        say(d, "RONNIE'S PIES", 'black', 146, 14, 500, 74, (255, 236, 190), shadow=(70, 8, 10)); say(d, 'WHO ATE ALL THE PIES? HIM.', 'bold', 150, 84, 498, 108, (250, 206, 40))
    b((176, 24, 30), ronnie)
    def aidan(d, im):
        d.rectangle((8 * S, 8 * S, 504 * S, 120 * S), outline=(212, 175, 55), width=3 * S); say(d, 'THE OYSTERFLEET', 'serif', 24, 20, 488, 76, (222, 186, 70), shadow=(6, 22, 14)); say(d, '"Just the one." - Aidan, 11 hours ago', 'serifi', 30, 84, 482, 110, (238, 232, 208))
    b((18, 58, 40), aidan)
    def ian(d, im):
        x, y = 74 * S, 62 * S; d.ellipse((x - 42 * S, y - 22 * S, x + 34 * S, y + 22 * S), fill=(255, 150, 40)); d.polygon([(x + 26 * S, y), (x + 56 * S, y - 24 * S), (x + 56 * S, y + 24 * S)], fill=(255, 150, 40)); d.ellipse((x - 28 * S, y - 9 * S, x - 18 * S, y + 1 * S), fill=(20, 30, 40))
        say(d, "IAN'S TACKLE SHOP", 'black', 142, 16, 502, 68, (255, 255, 255), shadow=(6, 40, 70)); say(d, "HARD IN THE TACKLE. SOFT ON CARP.", 'bold', 146, 80, 498, 106, (255, 196, 90))
    b((22, 96, 150), ian)
    def noah(d, im):
        for i in range(-2, 16): d.polygon([(i * 40 * S, 128 * S), ((i * 40 + 20) * S, 128 * S), ((i * 40 + 44) * S, 104 * S), ((i * 40 + 24) * S, 104 * S)], fill=(24, 24, 24))
        say(d, 'NOAH DEMOLITION', 'black', 16, 12, 496, 66, (22, 22, 22)); say(d, 'WALLS. DOORS. MIDFIELDS.', 'bold', 30, 74, 482, 98, (22, 22, 22))
    b((246, 190, 20), noah)
    def lewis(d, im):
        say(d, 'LEG DAY', 'blacki', 14, 12, 300, 88, (190, 255, 60)); say(d, 'EVERY DAY', 'blacki', 310, 20, 500, 60, (255, 255, 255)); say(d, "LEWIS'S GYM. ARMS BY APPOINTMENT.", 'bold', 18, 94, 496, 114, (200, 204, 210))
        d.rectangle((318 * S, 72 * S, 496 * S, 78 * S), fill=(190, 255, 60))
        for x in (330, 344, 470, 484): d.rectangle((x * S - 4 * S, 64 * S, x * S + 4 * S, 86 * S), fill=(190, 255, 60))
    b((28, 30, 36), lewis)
    def ben(d, im):
        for i in range(0, 14): c = [(222, 40, 50), (250, 250, 250), (36, 70, 170)][i % 3]; d.polygon([((i * 14 - 60) * S, 128 * S), ((i * 14 - 46) * S, 128 * S), ((i * 14 - 4) * S, 0), ((i * 14 - 18) * S, 0)], fill=c)
        d.polygon([(118 * S, 0), (512 * S, 0), (512 * S, 128 * S), (76 * S, 128 * S)], fill=(238, 232, 220)); say(d, "BEN'S BARNETS", 'serif', 132, 14, 500, 72, (30, 50, 120)); say(d, 'NEW HAIR. SAME BEN.', 'bold', 132, 82, 492, 108, (200, 40, 48))
    b((238, 232, 220), ben)
    def dylan(d, im):
        w, h = im.size; X = np.linspace(0, 1, w)[None, :, None]; a = (np.array([96, 20, 120]) * (1 - X) + np.array([226, 70, 90]) * X) * np.ones((h, 1, 1)); im.paste(Image.fromarray(a.astype('uint8'))); d = ImageDraw.Draw(im)
        for i in range(5): d.line((0, (20 + i * 22) * S, 512 * S, (8 + i * 26) * S), fill=(255, 255, 255, 40), width=1)
        say(d, 'DYLAN', 'blacki', 14, 14, 232, 84, (255, 240, 120), shadow=(60, 6, 70)); say(d, 'THE SECOND ALBUM', 'black', 246, 18, 500, 48, (255, 255, 255)); say(d, 'OUT ANY YEAR NOW', 'black', 246, 54, 500, 82, (255, 255, 255)); say(d, 'stream the first one. please.', 'bold', 18, 92, 494, 116, (255, 226, 236))
    b((120, 20, 120), dylan)
    def joe(d, im):
        pts = [((20 + i * 3.1) * S, (74 + math.sin(i * 0.23) * 22) * S) for i in range(40)]; d.line(pts, fill=(236, 120, 130), width=20 * S, joint='curve'); [d.ellipse((p[0] - 10 * S, p[1] - 10 * S, p[0] + 10 * S, p[1] + 10 * S), fill=(236, 120, 130)) for p in (pts[0], pts[-1])]; x, y = pts[-1]; d.ellipse((x - 1 * S, y - 6 * S, x + 5 * S, y), fill=(20, 20, 20))
        say(d, "JOE'S WORM FARM", 'round', 158, 10, 502, 72, (255, 255, 240), shadow=(20, 50, 16)); say(d, "BEST IN IRELAND (HE SAYS)", 'bold', 160, 80, 498, 106, (190, 240, 130))
    b((50, 112, 44), joe)
    def tommy(d, im):
        for i, c in enumerate([(255, 212, 0), (0, 80, 180)]): d.rectangle((0, (96 + i * 16) * S, 512 * S, (112 + i * 16) * S), fill=c)
        x, y, r = 58 * S, 48 * S, 38 * S; d.ellipse((x - r, y - r, x + r, y + r), fill=(250, 250, 250), outline=(20, 20, 20), width=2 * S)
        for a in range(5): q = a * 2 * math.pi / 5 - math.pi / 2; px, py = x + math.cos(q) * r * 0.78, y + math.sin(q) * r * 0.78; d.regular_polygon((px, py, r * 0.27), 5, rotation=a * 72 + 180, fill=(20, 20, 20))
        d.regular_polygon((x, y, r * 0.36), 5, fill=(20, 20, 20))
        say(d, "TOMMY'S BALL HIRE", 'black', 112, 12, 502, 56, (0, 60, 150)); say(d, "IT'S HIS BALL. BRING IT BACK.", 'bold', 114, 64, 498, 88, (30, 34, 44))
    b((236, 240, 246), tommy)
    def harry(d, im):
        def heart(x, y, r, c): d.ellipse((x - r, y - r, x, y), fill=c); d.ellipse((x, y - r, x + r, y), fill=c); d.polygon([(x - r * 0.95, y - r * 0.3), (x + r * 0.95, y - r * 0.3), (x, y + r)], fill=c)
        heart(50 * S, 62 * S, 34 * S, (255, 255, 255)); heart(76 * S, 78 * S, 24 * S, (150, 14, 60)); say(d, 'HARRY & CO.', 'round', 116, 10, 400, 66, (255, 255, 255), align='l', shadow=(120, 10, 50)); say(d, 'DATING ADVICE. NO REFUNDS.', 'bold', 118, 78, 496, 104, (255, 230, 238))
    b((232, 50, 104), harry)
    # the six who hadn't one (31 Dec 2026: a bigger pitch)
    def chloe(d, im):
        d.rectangle((0, 0, 512 * S, 9 * S), fill=(255, 150, 60)); d.rectangle((0, 119 * S, 512 * S, 128 * S), fill=(255, 150, 60)); say(d, 'CHLOE COUNTS', 'black', 16, 16, 350, 74, (255, 255, 255), align='l'); say(d, 'THAT PIE? 540. THE CHIPS? DON\'T.', 'bold', 18, 84, 496, 108, (255, 214, 170), align='l')
        for i in range(3): d.rounded_rectangle(((372 + i * 44) * S, 24 * S, (410 + i * 44) * S, 72 * S), 5 * S, fill=(12, 40, 44)); say(d, '999'[i], 'black', 378 + i * 44, 30, 404 + i * 44, 66, (255, 90, 60))
    b((14, 118, 122), chloe)
    def connor(d, im):
        for i, c in enumerate([(22, 155, 98), (246, 246, 240), (255, 136, 62)]): d.polygon([((i * 34 - 20) * S, 128 * S), ((i * 34 + 14) * S, 128 * S), ((i * 34 + 46) * S, 0), ((i * 34 + 12) * S, 0)], fill=c)
        say(d, "CONNOR'S JIG SCHOOL", 'round', 146, 10, 500, 70, (22, 100, 60)); say(d, 'ARMS STILL. FEET LETHAL.', 'bold', 150, 80, 494, 106, (220, 100, 30))
    b((246, 244, 232), connor)
    def ethan(d, im):
        w, h = im.size; X = np.linspace(0, 1, w)[None, :, None]; a = (np.array([14, 30, 110]) * (1 - X) + np.array([30, 120, 235]) * X) * np.ones((h, 1, 1)); im.paste(Image.fromarray(a.astype('uint8'))); d = ImageDraw.Draw(im)
        say(d, "ETHAN'S RAGE ROOM", 'blacki', 14, 12, 498, 72, (255, 255, 255), shadow=(6, 12, 60)); say(d, 'BRING YOUR OWN CONTROLLER. YOU\'LL NEED A SPARE.', 'bold', 18, 84, 494, 106, (150, 230, 255))
    b((14, 30, 110), ethan)
    def oliver(d, im):
        d.rounded_rectangle((16 * S, 22 * S, 128 * S, 70 * S), 9 * S, fill=(230, 24, 50)); d.ellipse((28 * S, 40 * S, 41 * S, 53 * S), fill=(255, 255, 255)); say(d, 'LIVE', 'black', 48, 30, 120, 62, (255, 255, 255)); say(d, 'OLIVER IS FILMING THIS', 'black', 142, 16, 500, 72, (255, 255, 255)); say(d, '3 WATCHING. TWO OF THEM ARE HIM.', 'bold', 18, 84, 494, 108, (200, 200, 214))
    b((22, 18, 30), oliver)
    def alfie(d, im):
        d.arc((22 * S, 18 * S, 122 * S, 200 * S), 180, 360, fill=(255, 236, 214), width=15 * S); x, y = 72 * S, 102 * S; d.ellipse((x - 15 * S, y - 15 * S, x + 15 * S, y + 15 * S), fill=(255, 255, 255)); d.regular_polygon((x, y, 6 * S), 5, fill=(20, 20, 20))
        say(d, "ALFIE'S NUTMEGS", 'black', 142, 12, 500, 70, (255, 226, 60), shadow=(60, 20, 0)); say(d, 'SHUT YOUR LEGS. TOO LATE.', 'bold', 146, 80, 496, 106, (255, 255, 255))
    b((158, 70, 22), alfie)
    def aidanw(d, im):
        d.rectangle((26 * S, 46 * S, 102 * S, 82 * S), fill=(255, 255, 255)); d.rectangle((46 * S, 26 * S, 82 * S, 102 * S), fill=(255, 255, 255)); d.rectangle((30 * S, 50 * S, 98 * S, 78 * S), fill=(30, 140, 90)); d.rectangle((50 * S, 30 * S, 78 * S, 98 * S), fill=(30, 140, 90))
        say(d, "AIDAN W. KNEE CLINIC", 'round', 124, 12, 500, 68, (20, 70, 130)); say(d, "THE KNEE'S FINE. THE KNEE'S NOT FINE.", 'bold', 128, 80, 498, 104, (214, 40, 48))
    b((226, 238, 244), aidanw)
    return L

# ---------------------------------------------------------------- windows, doors, the lit hatch
def planks(c, n, w=128, h=128, gap=0.55, up=False):
    im = new(w, h, c); W, H = im.size; k = np.ones((H, W))
    for i in range(n):
        a, b = int(H * i / n), int(H * (i + 1) / n); g = noise(W, b - a, 40)[:, :]; g2 = np.repeat(rng.random((b - a, 1)), W, 1); k[a:b] = (0.86 + 0.2 * rng.random()) * (0.86 + 0.18 * g + 0.1 * g2); k[a:a + 2] = gap; k[a + 2:a + 4] *= 1.12
    im = mul(im, k); return im.rotate(90) if up else im
def shelf():
    """inside the hut: the urn, mugs, crisps, a pie warmer. It's lit"""
    im = new(256, 128, (196, 140, 74)); d = ImageDraw.Draw(im); W, H = im.size
    im.paste(mul(im, np.repeat(np.linspace(1.15, 0.72, H)[:, None], W, 1))); d = ImageDraw.Draw(im)
    for y in (44, 84): d.rectangle((0, y * S, W, (y + 4) * S), fill=(98, 62, 30))
    cols = [(210, 30, 40), (30, 110, 200), (40, 150, 70), (240, 180, 30), (120, 50, 150), (230, 110, 30)]
    for i in range(13): x = 6 + i * 11; c = cols[i % 6]; d.rounded_rectangle((x * S, 22 * S, (x + 9) * S, 44 * S), 2 * S, fill=c); d.rectangle((x * S, 30 * S, (x + 9) * S, 35 * S), fill=(250, 246, 230))
    for i in range(9): x = 10 + i * 15; d.rounded_rectangle((x * S, 72 * S, (x + 9) * S, 84 * S), 2 * S, fill=(246, 244, 236)); d.arc(((x + 6) * S, 74 * S, (x + 13) * S, 81 * S), -90, 90, fill=(246, 244, 236), width=2 * S)
    d.rounded_rectangle((164 * S, 24 * S, 196 * S, 84 * S), 5 * S, fill=(206, 212, 216), outline=(120, 126, 130), width=S); d.rectangle((170 * S, 30 * S, 175 * S, 78 * S), fill=(250, 252, 252)); d.ellipse((172 * S, 16 * S, 188 * S, 28 * S), fill=(60, 60, 60)); d.rectangle((176 * S, 68 * S, 184 * S, 76 * S), fill=(40, 40, 40))
    d.rounded_rectangle((204 * S, 30 * S, 250 * S, 84 * S), 3 * S, fill=(255, 214, 110), outline=(150, 156, 160), width=2 * S); d.line((204 * S, 58 * S, 250 * S, 58 * S), fill=(150, 156, 160), width=2 * S)
    for y in (50, 76):
        for x in (212, 227, 242): pie(d, x, y, 7)
    d.rectangle((0, 100 * S, W, H), fill=(120, 74, 34)); d.rectangle((0, 98 * S, W, 102 * S), fill=(226, 190, 130)); return im.filter(ImageFilter.GaussianBlur(0.8))
def lamps():
    im = new(128, 96, (24, 26, 30)); d = ImageDraw.Draw(im)
    for j in range(3):
        for i in range(4): x, y = (6 + i * 30) * S, (5 + j * 30) * S; d.rounded_rectangle((x, y, x + 26 * S, y + 26 * S), 3 * S, fill=(255, 255, 252)); [d.line((x + k * 26 * S / 4, y, x + k * 26 * S / 4, y + 26 * S), fill=(214, 226, 240), width=S) for k in (1, 2, 3)]
    return im
def pane(n=2, rows=2):
    """a window by day: a white frame, dark glass with the sky in the top of it"""
    im = new(128, 128, (70, 88, 112)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mul(im, 1.5 - 1.05 * (Y / H) + 0.25 * np.clip(1 - np.abs((X - Y * 0.5) / W - 0.3) * 5, 0, 1)); im = lay(im, (196, 176, 140), np.clip((Y / H - 0.62) * 2, 0, 1) * np.clip(1 - np.abs(X / W - 0.5) * 2.4, 0, 1) * 0.28); d = ImageDraw.Draw(im)
    for q in [(0, 0, W, 8 * S), (0, H - 8 * S, W, H), (0, 0, 7 * S, H), (W - 7 * S, 0, W, H)] + [(W * i / n - 3 * S, 0, W * i / n + 3 * S, H) for i in range(1, n)] + ([(0, H * 0.3 - 3 * S, W, H * 0.3 + 3 * S)] if rows > 1 else []): d.rectangle(q, fill=(232, 234, 234))
    return im
def doors():
    """a pair of glass doors with push bars"""
    im = pane(2, 1); d = ImageDraw.Draw(im); W, H = im.size
    for x in (0.28, 0.72): d.rectangle((W * x - 20 * S, H * 0.56, W * x + 20 * S, H * 0.59), fill=(210, 214, 216))
    d.rectangle((0, H - 22 * S, W, H), fill=(178, 184, 188)); return im
def door():
    im = planks((64, 92, 116), 4, 128, 64, gap=0.7).rotate(90, expand=True); d = ImageDraw.Draw(im); d.rectangle((0, 0, 63 * S, 127 * S), outline=(226, 228, 228), width=4 * S); d.rectangle((16 * S, 16 * S, 48 * S, 48 * S), fill=(96, 116, 136), outline=(40, 56, 70), width=2 * S); d.ellipse((51 * S, 68 * S, 57 * S, 74 * S), fill=(214, 206, 170)); return im
def sign(w, h, bg, f, dirt=0.5):
    im = new(w, h, bg); d = ImageDraw.Draw(im); f(d); n = noise(*im.size, 40); return lay(mul(im, 0.88 + 0.16 * n), (70, 64, 48), np.clip((noise(*im.size, 26) - 0.62) * 4, 0, 1) * dirt)

R = {}; HS = 1536; sheet = Image.new('RGB', (1024 * S, HS * S), (128, 128, 128))
def put(name, im, x, y):
    w, h = im.size[0] // S, im.size[1] // S; assert x + w <= 1024 and y + h <= HS, name
    for o, (a, b, c, e) in R.items(): assert x >= a + c or a >= x + w or y >= b + e or b >= y + h, (name, o)
    sheet.paste(im, (x * S, y * S)); R[name] = [x, y, w, h]
for i, im in enumerate(boards()): put('b%d' % i, im, (i % 2) * 512, (i if i < 10 else i + 6) // 2 * 128)
def astro(d):
    d.rectangle((0, 0, 512 * S, 7 * S), fill=(250, 206, 40)); d.rectangle((0, 121 * S, 512 * S, 128 * S), fill=(250, 206, 40)); x, y, r = 62 * S, 64 * S, 40 * S; d.ellipse((x - r, y - r, x + r, y + r), fill=(250, 250, 250), outline=(12, 40, 30), width=3 * S)
    for a in range(5): q = a * 2 * math.pi / 5 - math.pi / 2; d.regular_polygon((x + math.cos(q) * r * 0.78, y + math.sin(q) * r * 0.78, r * 0.27), 5, rotation=a * 72 + 180, fill=(20, 24, 24))
    d.regular_polygon((x, y, r * 0.36), 5, fill=(20, 24, 24)); say(d, 'THE ASTRO', 'black', 118, 14, 498, 82, (255, 255, 255), shadow=(4, 30, 20)); say(d, 'WATERSIDE FARM', 'bold', 122, 90, 494, 114, (250, 206, 40))
put('astro', sign(512, 128, (16, 78, 54), astro, 0.16), 0, 640)
def centre(d): d.rectangle((0, 0, 12 * S, 64 * S), fill=(200, 74, 40)); say(d, 'WATERSIDE FARM', 'black', 24, 12, 286, 52, (22, 58, 104), align='l'); say(d, 'SPORTS CENTRE', 'bold', 300, 14, 500, 50, (200, 74, 40), align='r')
put('centre', sign(512, 64, (244, 246, 248), centre, 0.08), 512, 640)
def cafe(d): d.rectangle((3 * S, 3 * S, 253 * S, 61 * S), outline=(246, 226, 180), width=2 * S); say(d, 'CAFE', 'serif', 70, 8, 186, 56, (255, 244, 214)); [d.rounded_rectangle((x * S, 24 * S, (x + 20) * S, 44 * S), 4 * S, fill=(246, 226, 180)) for x in (26, 208)]; [d.arc(((x + 15) * S, 27 * S, (x + 27) * S, 39 * S), -90, 90, fill=(246, 226, 180), width=3 * S) for x in (26, 208)]
put('cafe', sign(256, 64, (40, 62, 92), cafe, 0.12), 512, 704)
put('menu', sign(256, 64, (26, 32, 30), lambda d: (say(d, 'CAFE PRICES', 'bold', 8, 4, 100, 16, (255, 216, 112)), [say(d, t, 'bold', x, y, x + 84, y + 11, (236, 236, 226)) for t, x, y in (('TEA', 8, 20), ('TEA, GOOD', 8, 34), ('CHIPS', 8, 48), ('CHEESY CHIPS', 134, 20), ('PIES', 134, 34), ('WATER', 134, 48))], [say(d, t, 'bold', x, y, x + 30, y + 11, c) for t, x, y, c in (('1.00', 92, 20, (255, 216, 112)), ('NO', 92, 34, (255, 120, 90)), ('2.50', 92, 48, (255, 216, 112)), ('3.00', 222, 20, (255, 216, 112)), ('GONE', 222, 34, (255, 120, 90)), ('WHY?', 222, 48, (255, 216, 112)))]), 0.5), 768, 960)
put('skate', sign(256, 64, (28, 30, 40), lambda d: (say(d, 'SKATEPARK', 'blacki', 12, 6, 244, 42, (255, 110, 60), shadow=(0, 0, 0)), say(d, 'WEAR A LID. MIND THE RONNIE.', 'bold', 16, 45, 240, 57, (220, 226, 236))), 0.5), 768, 704)
put('home', sign(128, 64, (22, 60, 130), lambda d: say(d, 'HOME', 'black', 10, 12, 118, 52, (255, 255, 255)), 0.3), 0, 768); put('away', sign(128, 64, (190, 40, 40), lambda d: say(d, 'AWAY', 'black', 10, 12, 118, 52, (255, 255, 255)), 0.3), 128, 768)
put('rules', sign(256, 64, (26, 84, 140), lambda d: (say(d, 'NO DOGS. NO GLASS. NO SULKING.', 'black', 8, 8, 248, 26, (255, 255, 255)), say(d, 'LOST BALLS: ASK THE SKATERS', 'bold', 14, 36, 242, 54, (190, 230, 255))), 0.4), 256, 768)
put('tea', sign(256, 64, (120, 22, 26), lambda d: (say(d, 'HALF-TIME TEAS', 'serif', 12, 6, 244, 38, (255, 236, 180), shadow=(40, 6, 8)), say(d, 'CASH ONLY. NO CARDS, RED OR YELLOW.', 'bold', 12, 43, 244, 56, (246, 214, 120))), 0.2), 512, 768)
put('bikes', sign(256, 64, (250, 204, 40), lambda d: (say(d, 'MOTORBIKE TRAINING', 'black', 8, 8, 248, 34, (20, 20, 20)), say(d, 'WOBBLING IS FINE. AT FIRST.', 'bold', 14, 40, 242, 55, (60, 40, 10))), 0.35), 768, 768)
def bin_(d): d.rectangle((0, 0, 128 * S, 36 * S), fill=(236, 190, 20)); say(d, 'SIN BIN', 'black', 10, 7, 118, 31, (20, 20, 20)); say(d, '2 MINS.', 'black', 16, 44, 112, 68, (240, 60, 50)); say(d, 'PIE PROVIDED.', 'black', 10, 76, 118, 92, (30, 30, 30)); say(d, 'NO SWEARING AT THE PIE.', 'bold', 10, 102, 118, 114, (60, 60, 60))
def gate(d): say(d, 'KEEP GATE', 'black', 10, 8, 118, 28, (20, 20, 20)); say(d, 'SHUT', 'black', 24, 32, 104, 62, (20, 20, 20)); say(d, "LEWIS'S DOGS GET THE BALL", 'bold', 8, 72, 120, 86, (150, 20, 20))
def badge(d): d.ellipse((4 * S, 4 * S, 60 * S, 60 * S), fill=(22, 58, 104)); [d.arc((10 * S, (22 + i * 9) * S, 34 * S, (34 + i * 9) * S), 180, 360, fill=(120, 196, 240), width=3 * S) or d.arc((30 * S, (22 + i * 9) * S, 54 * S, (34 + i * 9) * S), 0, 180, fill=(120, 196, 240), width=3 * S) for i in range(3)]
put('pane', pane(), 0, 832); put('door', door(), 128, 832); put('doors', doors(), 192, 832); put('hatch', shelf(), 320, 832); put('sinbin', sign(128, 128, (244, 242, 232), bin_, 0.4), 576, 832); put('gate', sign(128, 96, (250, 204, 40), gate, 0.5), 704, 832); put('lamps', lamps(), 832, 832); put('badge', sign(64, 64, (232, 238, 242), badge, 0.05), 960, 832)
def ban(a, b, bg, fg, k='black'): return lambda d: (say(d, a, k, 8, 6, 184, 34, fg), say(d, b, 'bold', 10, 40, 182, 57, fg))
for i, (a, b, bg, fg) in enumerate([("RONNIE'S BARMY ARMY", 'WE FOLLOW HIM. SLOWLY.', (250, 206, 40), (150, 20, 26)), ('ONE MORE PINT', 'AWAY DAYS DEPT.', (18, 58, 40), (236, 214, 130)), ("IAN'S LEFT FOOT", "IT'S ON THE WRONG LEG", (240, 240, 236), (22, 96, 150)), ('SKATEPARK END', 'BRING A HELMET', (176, 24, 30), (255, 255, 255))]): put('ban%d' % i, sign(192, 64, bg, ban(a, b, bg, fg), 0.3), i * 192, 960)
# ---- the way in, and the centre's front (only seen from close to: tools/cage/wayin.mjs)
def farm(d):
    d.rectangle((0, 96 * S, 512 * S, 128 * S), fill=(250, 206, 40)); say(d, 'WATERSIDE FARM', 'black', 92, 12, 500, 84, (255, 255, 255), shadow=(8, 24, 48)); say(d, 'SPORTS CENTRE  -  THE ASTRO  -  SKATEPARK  -  CAFE', 'black', 12, 103, 500, 121, (22, 44, 84))
    for i in range(3): y = 26 + i * 17; d.arc((14 * S, y * S, 50 * S, (y + 20) * S), 180, 360, fill=(120, 196, 240), width=6 * S); d.arc((44 * S, y * S, 80 * S, (y + 20) * S), 0, 180, fill=(120, 196, 240), width=6 * S)
def lobby():
    im = new(256, 64, (214, 186, 142)); d = ImageDraw.Draw(im); W, H = im.size; im.paste(mul(im, np.repeat(np.linspace(1.15, 0.8, H)[:, None], W, 1))); d = ImageDraw.Draw(im); d.rectangle((0, 50 * S, W, H), fill=(116, 92, 74)); [d.rectangle((x * S, 2 * S, (x + 22) * S, 4 * S), fill=(255, 252, 236)) for x in (14, 62, 110, 158, 206)]
    d.rectangle((84 * S, 34 * S, 158 * S, 54 * S), fill=(38, 66, 110)); d.rectangle((80 * S, 31 * S, 162 * S, 35 * S), fill=(232, 222, 200)); d.ellipse((112 * S, 12 * S, 123 * S, 24 * S), fill=(206, 156, 120)); d.rounded_rectangle((107 * S, 23 * S, 128 * S, 33 * S), 4 * S, fill=(30, 130, 110)); d.rectangle((135 * S, 20 * S, 150 * S, 31 * S), fill=(36, 40, 46))
    for x, c in ((176, (190, 36, 40)), (200, (30, 90, 170))): d.rectangle((x * S, 14 * S, (x + 20) * S, 55 * S), fill=c); d.rectangle(((x + 3) * S, 18 * S, (x + 14) * S, 46 * S), fill=(236, 244, 250)); [d.rectangle(((x + 4 + k % 3 * 3.4) * S, (20 + k // 3 * 6.4) * S, (x + 6.4 + k % 3 * 3.4) * S, (24 + k // 3 * 6.4) * S), fill=[(230, 60, 40), (250, 200, 40), (60, 160, 80), (70, 120, 210)][k % 4]) for k in range(12)]
    for x in (18, 236): d.rectangle(((x - 5) * S, 44 * S, (x + 5) * S, 56 * S), fill=(150, 90, 60)); [d.ellipse(((x - 9 + k % 3 * 5) * S, (20 + k // 3 * 8) * S, (x + 1 + k % 3 * 5) * S, (34 + k // 3 * 8) * S), fill=(60 + k * 6, 110 + k * 5, 60)) for k in range(6)]
    for x in (40, 52, 64): d.rectangle((x * S, 38 * S, (x + 9) * S, 42 * S), fill=(220, 90, 40)); d.rectangle((x * S, 42 * S, (x + 1.5) * S, 52 * S), fill=(60, 64, 70))
    d.rectangle((36 * S, 12 * S, 74 * S, 28 * S), fill=(246, 246, 240)); [d.rectangle(((40 + k * 11) * S, 15 * S, (48 + k * 11) * S, 25 * S), fill=c) for k, c in enumerate(((60, 130, 200), (236, 180, 40), (210, 70, 60)))]; return im.filter(ImageFilter.GaussianBlur(1.2))
def gym():
    im = new(128, 128, (120, 112, 96)); d = ImageDraw.Draw(im); W, H = im.size; im.paste(mul(im, np.repeat(np.linspace(0.8, 1.15, H)[:, None], W, 1))); d = ImageDraw.Draw(im); [d.rectangle((x * S, 0, (x + 30) * S, 5 * S), fill=(255, 250, 228)) for x in (8, 50, 92)]; d.rectangle((0, 104 * S, W, H), fill=(176, 120, 66)); d.line((0, 112 * S, W, 118 * S), fill=(240, 236, 220), width=2 * S)
    d.rectangle((14 * S, 26 * S, 50 * S, 52 * S), fill=(240, 242, 244), outline=(200, 60, 40), width=2 * S); d.rectangle((26 * S, 36 * S, 38 * S, 46 * S), outline=(200, 60, 40), width=S); d.ellipse((24 * S, 47 * S, 40 * S, 53 * S), outline=(240, 110, 40), width=2 * S); [d.line(((25 + k * 3.5) * S, 52 * S, (28 + k * 2) * S, 62 * S), fill=(236, 236, 236), width=S) for k in range(5)]
    for k in range(13): y = 18 + k * 7; d.rectangle((74 * S, y * S, 120 * S, (y + 2) * S), fill=(206, 156, 96)); [d.rectangle((x * S, 16 * S, (x + 3) * S, 104 * S), fill=(176, 124, 70)) for x in (72, 95, 118)]; return im.filter(ImageFilter.GaussianBlur(1.6))
def notice(d):
    d.rectangle((0, 0, 128 * S, 128 * S), fill=(150, 108, 70)); d.rectangle((0, 0, 128 * S, 18 * S), fill=(22, 58, 104)); say(d, 'NOTICES', 'black', 20, 3, 108, 15, (255, 255, 255))
    for x, y, w, h, c, L in ((5, 23, 56, 46, (255, 244, 170), ('LOST', 'ONE KEEPER.', 'ANSWERS TO', 'TOMMY')), (67, 22, 55, 40, (250, 250, 250), ('YOGA', 'CANCELLED.', 'RONNIE SAT', 'ON THE MATS')), (6, 75, 50, 46, (196, 226, 250), ('SWIMMING', 'NO POOL.', 'SORRY.')), (62, 68, 60, 53, (255, 200, 190), ('BOOTS OFF', 'IN THE CAFE.', 'YES, DYLAN.', 'BOTH.'))):
        d.rectangle((x * S, y * S, (x + w) * S, (y + h) * S), fill=c); n = len(L); [say(d, t, 'black' if i == 0 else 'bold', x + 3, y + 3 + i * (h - 5) / n, x + w - 3, y + 1 + (i + 1) * (h - 5) / n, (30, 34, 44)) for i, t in enumerate(L)]; d.ellipse(((x + w / 2 - 2) * S, (y - 1) * S, (x + w / 2 + 2) * S, (y + 3) * S), fill=(200, 40, 40))
put('farm', sign(512, 128, (22, 58, 104), farm, 0.16), 0, 1408); put('sports', sign(256, 64, (22, 44, 84), lambda d: say(d, 'SPORTS CENTRE', 'black', 12, 12, 244, 52, (255, 255, 255)), 0.1), 512, 1408); put('lobby', lobby(), 512, 1472); put('notice', sign(128, 128, (150, 108, 70), notice, 0.1), 768, 1408); put('gym', gym(), 896, 1408)
sheet.resize((1024, HS), Image.LANCZOS).save(os.path.join(OUT, 'atlas.webp'), quality=88, method=6)

# ---------------------------------------------------------------- leaves, see-through round them: each a bunch on a card (tools/cage/place.mjs stands them about). Nearly grey: the card says what colour
LR = {}; LW, LH = 1024, 768; leaf = Image.new('RGBA', (LW * S, LH * S), (90, 96, 80, 0))
def spray(w, h, size, lumps, per, lo=34, hi=228, boughs=9):
    """a ragged end of a bush: boughs going up and out, a lump of leaves on each, dark at the back and under every lump, light where the sky gets to. Never round, or a row of them's popcorn"""
    im = Image.new('RGBA', (w * S, h * S), (70, 76, 60, 0)); d = ImageDraw.Draw(im); cx = w * S / 2; B = h * S * 0.93
    Q = []
    for i in range(lumps):
        a = random.uniform(-1.25, 1.25); l = random.uniform(0.16, 0.93) ** 0.8; r = random.uniform(0.07, 0.17) * (1.25 - 0.5 * l); Q.append((min(0.99 - r, max(r + 0.01, 0.5 + math.sin(a) * l * 0.50)), min(0.99 - r, max(r + 0.01, 0.93 - math.cos(a * 0.9) * l * 0.92)), r, random.random()))
    Q.sort(key=lambda q: q[3])
    for x, y, r, z in random.sample(Q, min(boughs, len(Q))): mx, my = (cx + x * w * S) / 2 + random.uniform(-8, 8) * S, (B + y * h * S) / 2; d.line((cx, B, mx, my, x * w * S, y * h * S), fill=(70, 62, 52, 255), width=2 * S)
    for x, y, r, z in Q:
        L = []
        for _ in range(per): a = random.uniform(0, 2 * math.pi); k = math.sqrt(random.random()) * (1 + 0.28 * math.sin(a * 3 + x * 40)); L.append((random.random(), math.cos(a) * k, math.sin(a) * k * 0.86))
        for t, u, v in sorted(L):
            b = lo + (hi - lo) * min(1, max(0, 0.10 + 0.34 * z + 0.30 * t - 0.36 * v + random.gauss(0, 0.06))); k = random.uniform(0.6, 1.35) * size * S; a = random.uniform(0, math.pi); X, Y = (x + u * r) * w * S, (y + v * r) * h * S; ca, sa = math.cos(a), math.sin(a); tint = random.uniform(-9, 9)
            d.polygon([(X + ca * p * k - sa * e * k * 0.45, Y + sa * p * k + ca * e * k * 0.45) for p, e in ((-1, 0), (-0.3, 0.9), (0.45, 0.7), (1, 0), (0.45, -0.7), (-0.3, -0.9))], fill=(int(max(0, min(255, b * 0.96 + tint))), int(min(255, b * 1.03)), int(b * 0.84), 255))
    return im
def sprig(w, h, lumps=15, per=46, size=5.6):
    """a loose end of a broad-leaved tree (a sycamore): lumps of five-pointed leaves on thin twigs, more gaps than leaf, no light side or dark side to it. A random of its own, so nothing else in here moves"""
    q = random.Random(11); im = Image.new('RGBA', (w * S, h * S), (70, 76, 60, 0)); d = ImageDraw.Draw(im); C = []; M = w * S / 2
    for i in range(lumps): a = i * 2.39996 + q.uniform(-0.4, 0.4); l = 0.40 * math.sqrt((i + 0.6) / lumps) * q.uniform(0.85, 1.1); C.append((M + math.cos(a) * l * w * S, M + math.sin(a) * l * h * S, q.uniform(0.055, 0.105) * w * S, q.uniform(-18, 18)))
    for x, y, r, v in C: d.line((M + q.uniform(-20, 20), M + q.uniform(-20, 20), (M + x) / 2 + q.uniform(-16, 16), (M + y) / 2 + q.uniform(-16, 16), x, y), fill=(84, 74, 62, 255), width=S + 1)
    L = []
    for x, y, r, v in C:
        for _ in range(per): a = q.uniform(0, 2 * math.pi); k = math.sqrt(q.random()) * (1.1 if q.random() < 0.8 else 1.5); L.append((q.random(), x + math.cos(a) * r * k, y + math.sin(a) * r * k, v))
    for t, x, y, v in sorted(L):
        b = 112 + 62 * t + v + q.gauss(0, 9); s = q.uniform(0.75, 1.25) * size * S; a0 = q.uniform(0, 2 * math.pi); sq = q.uniform(0.55, 1.0); P = []
        for j, rr in enumerate((1.0, 0.52, 0.92, 0.48, 0.66, 0.34, 0.66, 0.48, 0.92, 0.52)): g = a0 + j / 10 * 2 * math.pi; P.append((x + math.cos(g) * rr * s, y + math.sin(g) * rr * s * sq))
        d.polygon(P, fill=(int(min(255, b * 0.98)), int(min(255, b * 1.04)), int(b * 0.82), 255))
    return im
def twigs(w, h):
    im = Image.new('RGBA', (w * S, h * S), (110, 98, 86, 0)); d = ImageDraw.Draw(im)
    # (every twig ends inside the picture, in a rough round: one that ran off it was cut dead straight, and it showed. on: this one's drawn)
    def go(x, y, a, l, k, on=True):
        if k == 0 or l < 4 * S: return
        x1, y1 = x + math.cos(a) * l, y + math.sin(a) * l; v = random.randint(110, 205); u, q = x1 / w / S * 2 - 1, y1 / h / S * 2 - 1.04; on = on and math.hypot(u, q) < 0.93 + 0.05 * math.sin(math.atan2(q, u) * 7) or k >= 6
        if on: d.line((x, y, x1, y1), fill=(v, int(v * 0.95), int(v * 0.88), 255), width=max(2, int(k * 0.95 * S * 0.62)))
        for _ in range(random.choice((2, 3))): go(x1, y1, a + random.uniform(-0.62, 0.62), l * random.uniform(0.62, 0.86), k - 1, on)
    for i in range(9): go(w * S / 2 + random.uniform(-16, 16) * S, h * S * 0.96, -math.pi / 2 + (i - 4) * 0.24 + random.uniform(-0.1, 0.1), h * S * 0.24, 6)
    return im
def reeds(w, h):
    im = Image.new('RGBA', (w * S, h * S), (120, 124, 84, 0)); d = ImageDraw.Draw(im)
    for i in range(330): x = random.uniform(0.06, 0.94) * w * S; t = i / 330; l = h * S * random.uniform(0.35, 0.95) * (1 - 0.6 * abs(x / w / S - 0.5)); a = random.gauss(0, 0.22); v = 90 + 140 * t; pts = [(x + math.sin(a * u) * l * u, h * S - l * u) for u in (0, 0.35, 0.7, 1)]; c = (int(v), int(v), int(v * 0.72), 255); d.line(pts[:3], fill=c, width=3 * S); d.line(pts[2:], fill=c, width=2 * S)
    return im
def line_(w, h):
    """a hedge or a wood a long way off: it repeats sideways"""
    im = Image.new('RGBA', (w * S, h * S), (100, 106, 92, 0)); d = ImageDraw.Draw(im); W, H = im.size
    T = [(random.uniform(0, W), random.random()) for _ in range(150)]
    for i, (x, big) in enumerate(T):      # (the tall ones first, the low ones in front of them, all the way down)
        f = i / len(T); r = random.uniform(24, 42) * S * (1.1 - 0.5 * f); top = H * (random.uniform(0.04, 0.3) + 0.55 * f); v0 = random.uniform(95, 190) * (1 - 0.25 * f)
        for _ in range(110):
            a, k = random.uniform(0, 2 * math.pi), math.sqrt(random.random()); px, py = x + math.cos(a) * r * k, top + r * 1.3 + math.sin(a) * r * 1.3 * k; q = random.uniform(2.2, 6) * S; v = v0 * (1.2 - 0.6 * (py - top) / (2.6 * r)) + random.uniform(-18, 18)
            for ox in (-W, 0, W): d.ellipse((px + ox - q, py - q, px + ox + q, py + q), fill=(int(v), int(v), int(v * 0.88), 255))
    return im
def lput(name, im, x, y): leaf.paste(im, (x * S, y * S)); LR[name] = [x, y, im.size[0] // S, im.size[1] // S]
lput('leafA', spray(256, 256, 4.6, 46, 130), 0, 0); lput('leafB', spray(256, 256, 3.3, 64, 130, lo=28, hi=205), 256, 0); lput('twigs', twigs(256, 256), 512, 0); lput('reeds', reeds(256, 256), 768, 0); lput('line', line_(1024, 192), 0, 256); lput('sprig', sprig(256, 256), 0, 512)
c = Image.new('RGBA', (32 * S, 32 * S), (150, 152, 140, 255)); lput('core', c, 0, 464)
# (what's see-through keeps the colour of what's next to it, or its edges go pale as it gets small)
lf = leaf.resize((LW, LH), Image.LANCZOS); a = np.asarray(lf, float); al = a[..., 3:] / 255; rgb = a[..., :3] * al; w = al.copy()
for r in (1, 2, 4, 8, 16): f = lambda q: sum(np.roll(q, (j * r, i * r), (0, 1)) for j in (-1, 0, 1) for i in (-1, 0, 1)) / 9; m = np.clip(w * 4, 0, 1); b, bw = f(rgb), f(w); rgb = rgb * m + b * (1 - m); w = w * m + bw * (1 - m)
rgb = np.where(w > 1e-3, rgb / np.maximum(w, 1e-3), 110); out = np.concatenate([np.clip(rgb, 0, 255), a[..., 3:]], -1).astype('uint8'); Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'leaves.webp'), quality=80, alpha_quality=80, method=6, exact=True)
json.dump({'atlas': R, 'leaves': LR, 'high': HS, 'leafHigh': LH}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'atlas.json'), 'w'))

# ---------------------------------------------------------------- the astroturf, from above: short flat fibres in their rows, mostly lying one way, black rubber and sand between them. 1 m of it, and it repeats. Grey: how light it is
def astro_turf(N=512, K=3):
    n = N * K; im = Image.new('L', (n, n), 34); d = ImageDraw.Draw(im)
    def every(x, y, r, f):
        for ox in ((0, n) if x < r else (0, -n) if x > n - r else (0,)):
            for oy in ((0, n) if y < r else (0, -n) if y > n - r else (0,)): f(x + ox, y + oy)
    rows = 64
    for i in range(52000):
        t = i / 52000; x = (random.randrange(rows) + 0.5 + random.gauss(0, 0.3)) * n / rows; y = random.uniform(0, n); a = math.pi / 2 * (1 if random.random() < 0.8 else -1) + random.gauss(0, 0.5); l = random.uniform(9, 22) * K * 0.8; v = int(max(20, min(255, (0.34 + 0.52 * t + random.gauss(0, 0.1)) * 235))); w = random.choice((2, 3, 3, 4))
        every(x, y, 80, lambda X, Y: d.line((X, Y, X + math.cos(a) * l, Y + math.sin(a) * l), fill=v, width=w))
    for i in range(5200): x, y = random.uniform(0, n), random.uniform(0, n); r = random.uniform(1.2, 2.8); every(x, y, 6, lambda X, Y: d.ellipse((X - r, Y - r, X + r, Y + r), fill=18 if i % 7 else 210))
    a = np.asarray(im.resize((N, N), Image.LANCZOS), float); f = np.fft.fftfreq(N) * N; q = np.exp(-(f[:, None] ** 2 + f[None] ** 2) / (2 * 7.0 ** 2)); low = np.real(np.fft.ifft2(np.fft.fft2(a) * q)); a *= a.mean() / low; return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
t = astro_turf(); t.convert('RGB').save(os.path.join(OUT, 'astro.webp'), quality=72, method=6); print('astroturf mean', np.asarray(t, float).mean())

# ---------------------------------------------------------------- the grass, from above: blades lying all ways over the soil, lit at the tips. It repeats
def turf(N=512, K=2):
    n = N * K; im = Image.new('RGB', (n, n), (34, 38, 16)); d = ImageDraw.Draw(im)
    def every(x, y, r, f):
        for ox in ((0, n) if x < r else (0, -n) if x > n - r else (0,)):
            for oy in ((0, n) if y < r else (0, -n) if y > n - r else (0,)): f(x + ox, y + oy)
    B = 30000
    for i in range(B):
        t = i / B; x, y = random.uniform(0, n), random.uniform(0, n); a = random.uniform(0, 2 * math.pi); l = random.uniform(16, 40) * (0.7 + 0.5 * t); b = a + random.gauss(0, 0.55); g = 0.42 + 0.72 * t + random.gauss(0, 0.09); h = random.random()
        c = (74, 112, 36) if h < 0.5 else (92, 124, 42) if h < 0.8 else (54, 98, 36) if h < 0.95 else (138, 138, 78); w = random.choice([3, 3, 4, 5]) if t < 0.7 else random.choice([2, 3, 4])
        def blade(x, y):
            x1, y1 = x + math.cos(a) * l * 0.55, y + math.sin(a) * l * 0.55; x2, y2 = x1 + math.cos(b) * l * 0.45, y1 + math.sin(b) * l * 0.45
            d.line((x, y, x1, y1), fill=tuple(int(min(255, v * g * 0.82)) for v in c), width=w); d.line((x1, y1, x2, y2), fill=tuple(int(min(255, v * g * 1.12)) for v in c), width=max(1, w - 1))
        every(x, y, 60, blade)
    a = np.asarray(im.resize((N, N), Image.LANCZOS), float)
    # (no big light or dark patches: they'd show as a pattern when it repeats)
    f = np.fft.fftfreq(N) * N; q = np.exp(-(f[:, None] ** 2 + f[None] ** 2) / (2 * 6.0 ** 2)); L = a.mean(2); low = np.real(np.fft.ifft2(np.fft.fft2(L) * q)); a *= (L.mean() / low)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
t = turf(); t.save(os.path.join(OUT, 'turf.webp'), quality=80, method=6); print('turf mean', np.asarray(t, float).mean((0, 1)))
for f in ('atlas.webp', 'leaves.webp', 'astro.webp', 'turf.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
