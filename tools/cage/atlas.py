#!/usr/bin/env python3
"""THE CAGE's pictures: assets/cage/atlas.webp (1024 x 1536: the sponsors' boards, the hut's signs, what things are made of) and
assets/cage/turf.webp (512: the grass from above, and it repeats; how tall each bit is in how light it is). Then tools/cage/build.mjs. Needs Pillow and numpy.  python3 tools/cage/atlas.py"""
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

# ---------------------------------------------------------------- what things are made of
def planks(c, n, w=128, h=128, gap=0.55, up=False):
    im = new(w, h, c); W, H = im.size; k = np.ones((H, W))
    for i in range(n):
        a, b = int(H * i / n), int(H * (i + 1) / n); g = noise(W, b - a, 40)[:, :]; g2 = np.repeat(rng.random((b - a, 1)), W, 1); k[a:b] = (0.86 + 0.2 * rng.random()) * (0.86 + 0.18 * g + 0.1 * g2); k[a:a + 2] = gap; k[a + 2:a + 4] *= 1.12
    im = mul(im, k); return im.rotate(90) if up else im
def corr(c):
    im = new(128, 128, c); W, H = im.size; X = np.arange(W) / W * 8 * 2 * math.pi; k = np.repeat((0.72 + 0.34 * np.sin(X) + 0.08 * np.sin(2 * X))[None], H, 0) * (0.86 + 0.24 * noise(W, H, 60)); im = mul(im, k); m = np.clip((noise(W, H, 34) - 0.6) * 5, 0, 1); return lay(im, (112, 62, 34), m * 0.6)
def brick():
    im = new(128, 128, (150, 142, 130)); d = ImageDraw.Draw(im); h = 16 * S
    for j in range(8):
        for i in range(-1, 5): x = (i * 32 + (16 if j % 2 else 0)) * S; c = random.randint(-16, 16); d.rectangle((x + S, j * h + S, x + 31 * S, (j + 1) * h - S), fill=(142 + c, 74 + c // 2, 54 + c // 2))
    return mul(im, 0.84 + 0.26 * noise(*im.size, 20))
def concrete(): im = new(128, 128, (158, 156, 148)); return mul(im, 0.78 + 0.36 * noise(*im.size, 50, 6))
def paint(): im = new(128, 128, (206, 208, 204)); W, H = im.size; im = mul(im, 0.9 + 0.14 * noise(W, H, 50)); return lay(im, (120, 84, 58), np.clip((noise(W, H, 16) - 0.66) * 6, 0, 1) * 0.6)
def plain(w=96, h=96): im = new(w, h, (250, 250, 250)); return mul(im, 0.94 + 0.06 * noise(*im.size, 24))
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
def window():
    im = new(128, 128, (255, 214, 140)); W, H = im.size; Y, X = np.mgrid[0:H, 0:W]; im = mul(im, 1.0 - 0.42 * np.hypot(X / W - 0.5, Y / H - 0.35)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 26 * S, H), fill=(196, 96, 70)); d.rectangle((102 * S, 0, W, H), fill=(196, 96, 70))
    for x in (6, 13, 20, 108, 115, 122): d.line((x * S, 0, x * S, H), fill=(150, 66, 50), width=2 * S)
    for q in ((0, 0, W, 5 * S), (0, H - 6 * S, W, H), (0, 0, 5 * S, H), (W - 5 * S, 0, W, H), (W / 2 - 2 * S, 0, W / 2 + 2 * S, H), (0, 46 * S, W, 50 * S)): d.rectangle(q, fill=(236, 236, 230))
    return im
def door(): im = planks((60, 88, 110), 5, 128, 96, up=False).rotate(90, expand=True); d = ImageDraw.Draw(im); d.rectangle((8 * S, 14 * S, 88 * S, 20 * S), fill=(36, 50, 62)); d.rectangle((8 * S, 104 * S, 88 * S, 110 * S), fill=(36, 50, 62)); d.ellipse((78 * S, 62 * S, 86 * S, 70 * S), fill=(200, 190, 150)); return im
def sign(w, h, bg, f, dirt=0.5):
    im = new(w, h, bg); d = ImageDraw.Draw(im); f(d); n = noise(*im.size, 40); return lay(mul(im, 0.88 + 0.16 * n), (70, 64, 48), np.clip((noise(*im.size, 26) - 0.62) * 4, 0, 1) * dirt)

R = {}; HS = 1536; sheet = Image.new('RGB', (1024 * S, HS * S), (128, 128, 128))
def put(name, im, x, y):
    w, h = im.size[0] // S, im.size[1] // S; assert x + w <= 1024 and y + h <= HS, name
    for o, (a, b, c, e) in R.items(): assert x >= a + c or a >= x + w or y >= b + e or b >= y + h, (name, o)
    sheet.paste(im, (x * S, y * S)); R[name] = [x, y, w, h]
for i, im in enumerate(boards()): put('b%d' % i, im, (i % 2) * 512, (i if i < 10 else i + 6) // 2 * 128)
def hut(d):
    d.rectangle((6 * S, 6 * S, 506 * S, 90 * S), outline=(246, 214, 120), width=3 * S); say(d, 'THE HALF-TIME TEA HUT', 'serif', 18, 12, 494, 58, (255, 236, 180), shadow=(40, 6, 8)); say(d, 'CASH ONLY. NO CARDS, RED OR YELLOW.', 'bold', 24, 64, 488, 82, (246, 214, 120))
put('hutsign', sign(512, 96, (120, 22, 26), hut, 0.2), 0, 640)
def bov(d): d.rounded_rectangle((3 * S, 3 * S, 253 * S, 61 * S), 8 * S, fill=(24, 14, 10), outline=(250, 190, 40), width=2 * S); say(d, 'BOVRONNIE', 'black', 12, 6, 244, 42, (255, 60, 40), shadow=(90, 10, 8)); say(d, 'BEEF. IN A MUG. FOR SOME REASON.', 'bold', 14, 45, 242, 57, (255, 214, 110))
put('brand', sign(256, 64, (250, 190, 40), bov, 0.15), 0, 736)
put('home', sign(128, 64, (22, 60, 130), lambda d: say(d, 'HOME', 'black', 10, 12, 118, 52, (255, 255, 255)), 0.3), 256, 736); put('away', sign(128, 64, (190, 40, 40), lambda d: say(d, 'AWAY', 'black', 10, 12, 118, 52, (255, 255, 255)), 0.3), 384, 736)
def menu(d):
    d.rectangle((0, 0, 160 * S, 224 * S), outline=(150, 104, 56), width=7 * S); say(d, 'HALF TIME', 'round', 20, 14, 140, 36, (255, 236, 140)); y = 46
    for a, b in (('PIE', '2.00'), ('PIE IN A BAP', '2.60'), ('TWO PIES (DIET)', '4.00'), ("RONNIE'S USUAL", 'ASK BANK'), ('BOVRONNIE', '1.20'), ('TEA', '0.80'), ('GOOD TEA', 'NO')): say(d, a, 'round', 14, y, 100, y + 13, (246, 246, 240), align='l'); say(d, b, 'round', 104, y, 146, y + 12, (160, 226, 255), align='r'); y += 21
    say(d, 'ORANGES: FOR THE KIDS', 'round', 16, 198, 144, 211, (255, 170, 90))
put('menu', sign(160, 224, (30, 36, 34), menu, 0.1), 0, 800)
def nbg(d): d.rounded_rectangle((3 * S, 3 * S, 125 * S, 125 * S), 7 * S, outline=(20, 20, 20), width=3 * S); say(d, 'NO', 'black', 34, 12, 94, 46, (200, 20, 26)); say(d, 'BALL GAMES', 'black', 11, 54, 117, 74, (20, 20, 20)); say(d, '(we asked nicely)', 'semi', 18, 84, 110, 98, (60, 60, 60)); say(d, 'LOVE, THE COUNCIL', 'bold', 14, 105, 114, 115, (60, 60, 60))
put('nogames', sign(128, 128, (244, 244, 236), nbg, 0.6), 160, 800)
def gate(d): say(d, 'KEEP GATE', 'black', 10, 8, 118, 28, (20, 20, 20)); say(d, 'SHUT', 'black', 24, 32, 104, 62, (20, 20, 20)); say(d, "LEWIS'S DOGS GET THE BALL", 'bold', 8, 72, 120, 86, (150, 20, 20))
put('gate', sign(128, 96, (250, 204, 40), gate, 0.5), 160, 928)
put('window', window(), 288, 800); put('lamps', lamps(), 288, 928); put('door', door(), 416, 800); put('plain', plain(), 416, 928)
put('planks', planks((92, 104, 78), 3), 512, 640); put('timber', planks((214, 206, 190), 8, gap=0.5), 640, 640); put('corr', corr((150, 158, 160)), 768, 640); put('brick', brick(), 896, 640)
put('concrete', concrete(), 512, 768); put('paint', paint(), 640, 768); put('shelf', shelf(), 768, 768)
def cage(d): say(d, 'THE CAGE', 'black', 10, 6, 246, 42, (255, 212, 0), shadow=(0, 0, 0)); say(d, 'CANVEY ISLAND SIX-A-SIDE (SEVEN, IF RONNIE STANDS SIDEWAYS)', 'bold', 8, 47, 248, 57, (240, 240, 240))
put('cage', sign(256, 64, (22, 26, 34), cage, 0.25), 512, 896)
def rules(d): say(d, 'NO DOGS. NO GLASS. NO SULKING.', 'black', 8, 8, 248, 26, (255, 255, 255)); say(d, 'LOST BALLS: ASK THE ESTUARY', 'bold', 14, 36, 242, 54, (190, 230, 255))
put('rules', sign(256, 64, (26, 84, 140), rules, 0.4), 512, 960)
def bin_(d): d.rectangle((0, 0, 128 * S, 36 * S), fill=(236, 190, 20)); say(d, 'SIN BIN', 'black', 10, 7, 118, 31, (20, 20, 20)); say(d, '2 MINS.', 'black', 16, 44, 112, 68, (240, 60, 50)); say(d, 'PIE PROVIDED.', 'black', 10, 76, 118, 92, (30, 30, 30)); say(d, 'NO SWEARING AT THE PIE.', 'bold', 10, 102, 118, 114, (60, 60, 60))
put('sinbin', sign(128, 128, (244, 242, 232), bin_, 0.4), 768, 896)
def kiosk(d): say(d, 'LUCKY', 'blacki', 14, 10, 114, 34, (255, 240, 120)); say(d, 'NUMBER 5', 'blacki', 10, 40, 118, 66, (255, 255, 255)); say(d, 'half-time raffle', 'semi', 14, 76, 114, 92, (255, 255, 255)); say(d, 'PRIZE: A PIE', 'black', 12, 98, 116, 116, (255, 240, 120))
put('raffle', sign(128, 128, (40, 120, 70), kiosk, 0.4), 896, 896)
# ---- the stands' own: the sign along the main stand's roof, seats, banners, the backs of the terraces (31 Dec 2026)
def fascia(d): d.rectangle((0, 0, 1024 * S, 5 * S), fill=(255, 212, 0)); d.rectangle((0, 59 * S, 1024 * S, 64 * S), fill=(255, 212, 0)); say(d, 'THE CAGE', 'black', 330, 9, 694, 56, (255, 255, 255)); say(d, 'UP THE CAGE', 'bold', 40, 20, 260, 44, (255, 212, 0)); say(d, 'DOWN THE PUB', 'bold', 764, 20, 984, 44, (255, 212, 0))
put('fascia', sign(1024, 64, (20, 44, 92), fascia, 0.18), 0, 1408)
def seats():
    """a row of tip-up seats from in front, four across: it repeats"""
    im = new(128, 64, (34, 38, 46)); d = ImageDraw.Draw(im)
    for i in range(4): x = i * 32; c = (24, 74, 160); d.rounded_rectangle(((x + 3) * S, 4 * S, (x + 29) * S, 40 * S), 5 * S, fill=c, outline=(12, 40, 96), width=S); d.rounded_rectangle(((x + 6) * S, 7 * S, (x + 26) * S, 13 * S), 3 * S, fill=(62, 118, 210)); d.rounded_rectangle(((x + 3) * S, 40 * S, (x + 29) * S, 52 * S), 3 * S, fill=(18, 56, 124)); d.rectangle(((x + 14) * S, 52 * S, (x + 18) * S, 64 * S), fill=(70, 74, 80))
    return mul(im, 0.86 + 0.2 * noise(*im.size, 24))
put('seats', seats(), 0, 1472); put('steps', mul(new(128, 64, (142, 140, 132)), np.repeat(np.concatenate([np.full(10, 1.35), np.linspace(1.0, 0.7, 64 * S - 10)])[:, None], 128 * S, 1) * (0.8 + 0.34 * noise(128 * S, 64 * S, 30))), 128, 1472)
def ban(a, b, bg, fg, k='black'): return lambda d: (say(d, a, k, 8, 6, 184, 34, fg), say(d, b, 'bold', 10, 40, 182, 57, fg))
for i, (a, b, bg, fg) in enumerate([("RONNIE'S BARMY ARMY", 'WE FOLLOW HIM. SLOWLY.', (250, 206, 40), (150, 20, 26)), ('ONE MORE PINT', 'AWAY DAYS DEPT.', (18, 58, 40), (236, 214, 130)), ("IAN'S LEFT FOOT", "IT'S ON THE WRONG LEG", (240, 240, 236), (22, 96, 150)), ('ESTUARY END', 'BRING A COAT', (176, 24, 30), (255, 255, 255))]): put('ban%d' % i, sign(192, 64, bg, ban(a, b, bg, fg), 0.25), 256 + i * 192, 1472)
sheet.resize((1024, HS), Image.LANCZOS).save(os.path.join(OUT, 'atlas.webp'), quality=88, method=6)
json.dump(R, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'atlas.json'), 'w'))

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
for f in ('atlas.webp', 'turf.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
