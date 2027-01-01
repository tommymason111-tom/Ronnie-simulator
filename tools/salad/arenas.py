#!/usr/bin/env python3
"""The other two arenas' pictures (docs/salad.md ARENAS): assets/salad/oyster.webp and waterside.webp, each the squad's boards and the boost's own (just where
atlas.py has them) with that arena's signs in what's left, and their floors, tarmac.webp and turf.webp (512, they repeat): how light a stone or a blade is, and in
the colour, at half the detail, a cloudy pattern (red) and cracks or clods (blue). Then tools/salad/bowl.mjs.   python3 tools/salad/arenas.py"""
from atlas import *
from pics import find, F
F.update(sign=find('Caladea-Bold.ttf'), hand=find('Carlito-BoldItalic.ttf'))
MAROON, GOLD, CREAM = (104, 20, 40), (240, 198, 96), (250, 244, 226)

def words(text, w, h):
    """letters for painting on the ground: how far each spot is to their edge, half grey on it (js/levels/arenas.js word()), so they're sharp from anywhere"""
    from PIL import ImageChops
    k = 4; im = Image.new('L', (w * k, h * k), 0); d = ImageDraw.Draw(im); f = fit(text, 'bold', w * k * 0.965, 999); b = f.getbbox(text); t = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(t).text((-b[0], -b[1]), text, font=f, fill=255)
    t = t.resize((int(w * k * 0.965), int(h * k * 0.86)), Image.LANCZOS); im.paste(t, ((im.width - t.width) // 2, (im.height - t.height) // 2)); a = np.asarray(im) > 127; R = 5 * k; far = np.full(a.shape, R, float)      # (letters pulled up tall, as they are on a road)
    A = np.pad(a, R, mode='edge')
    for y in range(-R, R + 1):
        for x in range(-R, R + 1):
            r = math.hypot(x, y)
            if 0 < r <= R: s = A[R + y:R + y + a.shape[0], R + x:R + x + a.shape[1]] != a; far = np.where(s & (r < far), r, far)
    v = np.clip(0.5 + np.where(a, far - 0.5, -(far - 0.5)) / R * 0.5, 0, 1); v = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055); im = Image.fromarray((v * 255).astype('uint8')).resize((w * S, h * S), Image.BOX); return Image.merge('RGB', (im, im, im))
def gradient(w, h, a, b):
    Y = np.linspace(0, 1, h * S)[:, None, None]; return Image.fromarray((np.array(a) * (1 - Y) + np.array(b) * Y).repeat(w * S, 1).astype('uint8'))
def clean(sheet):
    """what's the salad's own taken off: only the boards, the can, its lid and the tray are everybody's"""
    s = Sheet(1024, 1344); s.im = sheet.im.copy(); d = ImageDraw.Draw(s.im)
    for x0, y0, x1, y1 in ((256, 1024, 1024, 1216), (0, 1216, 512, 1344), (512, 1280, 640, 1344), (768, 1216, 1024, 1344)): d.rectangle((x0 * S, y0 * S, x1 * S - 1, y1 * S - 1), fill=(128, 128, 128))
    s.at = {k: v for k, v in sheet.at.items() if k[0] == 'b' and k[1:].isdigit() or k in ('monster', 'tray', 'lid')}; return s

def motors(s, x0, y0, x1, y1):
    """a parked car's face, and its back end"""
    im = new(128, 64, (46, 48, 54)); d = ImageDraw.Draw(im); [d.rectangle((26 * S, (8 + i * 7) * S, 102 * S, (11 + i * 7) * S), fill=(150, 154, 162)) for i in range(4)]
    for x in (12, 116): d.ellipse(((x - 14) * S, 4 * S, (x + 14) * S, 32 * S), fill=(214, 218, 226)); d.ellipse(((x - 10) * S, 8 * S, (x + 10) * S, 28 * S), fill=(255, 246, 214))
    d.rounded_rectangle((38 * S, 42 * S, 90 * S, 58 * S), 2 * S, fill=(250, 250, 246)); say(d, 'NOT YOURS', 'black', 41, 45, 87, 55, (20, 20, 20)); s.put('face', im, x0, y0)
    im = new(128, 64, (40, 42, 48)); d = ImageDraw.Draw(im)
    for x in (2, 100): d.rounded_rectangle((x * S, 6 * S, (x + 26) * S, 30 * S), 4 * S, fill=(214, 26, 24)); d.rectangle(((x + 3) * S, 20 * S, (x + 23) * S, 27 * S), fill=(255, 150, 30))
    d.rounded_rectangle((38 * S, 14 * S, 90 * S, 31 * S), 2 * S, fill=(255, 212, 40)); say(d, 'BEEP', 'black', 44, 17, 84, 28, (20, 20, 20)); s.put('rear', im, x1, y1)

# ---------------------------------------------------------------- THE OYSTERFLEET
def oyster():
    s = clean(T); s.put('w_games', words('NO BALL GAMES', 512, 64), 256, 1152); s.put('w_clear', words('KEEP CLEAR', 384, 64), 256, 1088)
    # its name, lit, over the roof
    im = gradient(512, 128, (128, 26, 50), (82, 12, 30)); d = ImageDraw.Draw(im); d.rounded_rectangle((5 * S, 5 * S, 507 * S, 123 * S), 10 * S, outline=GOLD, width=4 * S); d.rounded_rectangle((12 * S, 12 * S, 500 * S, 116 * S), 7 * S, outline=(170, 116, 50), width=int(1.5 * S))
    say(d, 'THE OYSTERFLEET', 'sign', 26, 18, 486, 82, (255, 226, 140), shadow=(44, 4, 14)); say(d, 'HOTEL  \u00b7  PUB  \u00b7  RESTAURANT', 'sign', 96, 90, 416, 108, CREAM); s.put('sign', im, 0, 1216)
    # gold letters on black boards, as they are on the tall end
    im = new(256, 128, (22, 21, 22)); a = np.asarray(im, float); Y = np.mgrid[0:128 * S, 0:256 * S][0] / S; im = Image.fromarray(np.clip(a * (0.75 + 0.8 * ((Y / 9.2) % 1))[..., None], 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    for t, y0, y1, x in (('OYSTERFLEET', 8, 50, 8), ('HOTEL', 60, 84, 70), ('PUB & RESTAURANT', 95, 119, 16)): say(d, t, 'sign', x, y0, 256 - x, y1, (252, 210, 112), shadow=(4, 4, 4))
    s.put('gold', im, 768, 1216)
    im = new(128, 64, MAROON); d = ImageDraw.Draw(im); say(d, 'Hotel & Pub', 'serifi', 10, 12, 118, 40, (255, 222, 140)); say(d, 'ENTRANCE', 'sign', 30, 44, 98, 56, CREAM); s.put('porch', im, 512, 1280)
    # small things, 128 by 64: a skip, a quiz, somebody's banner
    motors(s, 256, 1024, 384, 1024)
    im = new(128, 64, (238, 178, 18)); im = mul(im, 0.8 + 0.4 * noise(128 * S, 64 * S, 22)); d = ImageDraw.Draw(im); say(d, "NOAH'S SKIPS", 'black', 6, 8, 122, 34, (24, 24, 24)); say(d, 'IT WAS A WALL', 'bold', 14, 40, 114, 54, (24, 24, 24)); s.put('skip', im, 512, 1024)
    im = new(128, 64, (24, 92, 60)); d = ImageDraw.Draw(im); d.rectangle((3 * S, 3 * S, 125 * S, 61 * S), outline=CREAM, width=2 * S); say(d, 'QUIZ NIGHT', 'black', 8, 9, 120, 33, (255, 226, 90)); say(d, 'NO PHONES, CONNOR', 'bold', 8, 40, 120, 53, CREAM); s.put('quiz', im, 640, 1024)
    im = new(128, 64, (26, 74, 170)); d = ImageDraw.Draw(im); say(d, 'P', 'black', 6, 6, 50, 58, (255, 255, 255)); say(d, 'PATRONS', 'black', 54, 12, 122, 28, (255, 255, 255)); say(d, '& FOOTBALL', 'bold', 54, 36, 122, 52, (200, 222, 255)); s.put('park', im, 768, 1024)
    im = new(128, 64, (242, 242, 238)); d = ImageDraw.Draw(im); d.rectangle((0, 40 * S, 128 * S, 64 * S), fill=(196, 34, 40)); say(d, 'REMOVALS', 'black', 6, 10, 122, 34, (30, 60, 140)); say(d, "we'll have that", 'boldi', 12, 44, 116, 60, (255, 255, 255)); s.put('van', im, 896, 1024)
    im = new(384, 64, (20, 22, 34)); d = ImageDraw.Draw(im); say(d, 'BEER GARDEN', 'black', 12, 8, 250, 40, (255, 200, 80)); say(d, 'ducks get served last', 'boldi', 12, 44, 250, 58, CREAM); [d.ellipse(((262 + i * 24) * S, 16 * S, (278 + i * 24) * S, 32 * S), fill=[(255, 196, 80), (255, 240, 190)][i % 2]) for i in range(5)]; s.put('garden', im, 640, 1088)
    im = new(256, 64, (250, 246, 232)); d = ImageDraw.Draw(im); d.rectangle((3 * S, 3 * S, 253 * S, 61 * S), outline=MAROON, width=3 * S); say(d, 'FREE PARKING', 'black', 10, 8, 246, 38, MAROON); say(d, 'GETTING IT BACK IS EXTRA', 'bold', 16, 43, 240, 56, (40, 40, 40)); s.put('free', im, 768, 1152)
    s.save('oyster', 84)

# ---------------------------------------------------------------- WATERSIDE
def waterside():
    s = clean(T); BLUE, TEAL = (18, 78, 150), (20, 150, 160)
    im = gradient(512, 128, (24, 96, 176), (14, 60, 126)); d = ImageDraw.Draw(im)
    for k, c in ((0, (60, 176, 214)), (9, (150, 222, 236))): d.line([(x * S, (108 + k + 5 * math.sin(x / 17 + k)) * S) for x in range(0, 516, 4)], fill=c, width=5 * S)
    say(d, 'WATERSIDE FARM', 'black', 20, 14, 492, 66, (255, 255, 255), shadow=(8, 34, 80)); say(d, 'LEISURE CENTRE & SPORTS FIELD', 'bold', 40, 76, 472, 94, (206, 238, 255)); s.put('sign', im, 0, 1216)
    # the burger van's side
    im = gradient(384, 128, (255, 206, 40), (246, 168, 20)); d = ImageDraw.Draw(im); [d.rectangle((x * S, 0, (x + 16) * S, 22 * S), fill=(206, 32, 36) if x // 16 % 2 else (255, 250, 240)) for x in range(0, 384, 16)]; burger(d, 46, 74, 30); burger(d, 338, 74, 30); say(d, 'BURGERS', 'black', 92, 32, 292, 78, (186, 22, 30), shadow=(255, 236, 170)); say(d, 'SOLD OUT. RONNIE GOT HERE FIRST.', 'bold', 62, 92, 322, 110, (70, 26, 14)); s.put('burger', im, 256, 1024)
    # what's on, on the centre's wall: 128 by 128 each
    def poster(k, x, y, bg, a, b, f):
        im = new(128, 128, bg); d = ImageDraw.Draw(im); f(d); say(d, a, 'black', 8, 78, 120, 102, (255, 255, 255)); say(d, b, 'bold', 8, 106, 120, 120, (255, 255, 255)); s.put(k, im, x, y)
    poster('swim', 640, 1024, TEAL, 'SWIM', 'pasties off', lambda d: ([d.line([(x * S, (52 + j * 12 + 4 * math.sin(x / 8)) * S) for x in range(8, 121, 3)], fill=(220, 248, 250), width=5 * S) for j in range(2)], d.ellipse((50 * S, 14 * S, 78 * S, 42 * S), fill=(255, 206, 160)), d.pieslice((49 * S, 12 * S, 79 * S, 42 * S), 180, 360, fill=(230, 60, 50))))
    poster('gym', 768, 1024, (206, 60, 40), 'GYM', 'ask for Lewis', lambda d: (d.rectangle((22 * S, 40 * S, 106 * S, 47 * S), fill=(240, 240, 240)), [d.rounded_rectangle((x * S, (43 - h) * S, (x + 9) * S, (44 + h) * S), 2 * S, fill=(30, 30, 36)) for x, h in ((24, 18), (35, 26), (84, 26), (95, 18))]))
    poster('squash', 896, 1024, (86, 52, 150), 'SQUASH', 'the drink', lambda d: (d.polygon([(46 * S, 16 * S), (82 * S, 16 * S), (76 * S, 70 * S), (52 * S, 70 * S)], fill=(255, 160, 40)), d.line((70 * S, 6 * S, 62 * S, 66 * S), fill=(255, 255, 255), width=4 * S)))
    # 256 by 64s and 128 by 64s
    im = new(256, 64, (250, 250, 246)); d = ImageDraw.Draw(im); d.rectangle((3 * S, 3 * S, 253 * S, 61 * S), outline=(24, 110, 60), width=3 * S); say(d, 'SUNDAY LEAGUE', 'black', 10, 8, 246, 38, (24, 110, 60)); say(d, 'DIVISION NINE. THERE ISN\'T A TEN.', 'bold', 12, 43, 244, 56, (40, 40, 40)); s.put('league', im, 640, 1152)
    im = new(128, 64, (26, 110, 62)); d = ImageDraw.Draw(im); say(d, 'CHANGING', 'black', 8, 8, 120, 30, (255, 255, 255)); say(d, 'mind the smell', 'boldi', 10, 38, 118, 56, (190, 240, 190)); s.put('changing', im, 896, 1152)
    im = new(128, 64, (252, 250, 244)); d = ImageDraw.Draw(im); [d.rectangle((x * S, 0, (x + 8) * S, 64 * S), fill=(226, 48, 60)) for x in range(0, 128, 16)]; s.put('stripes', im, 256, 1152); motors(s, 384, 1152, 512, 1152)
    im = new(128, 64, (236, 238, 240)); d = ImageDraw.Draw(im); d.ellipse((6 * S, 6 * S, 58 * S, 58 * S), outline=(210, 30, 36), width=6 * S); d.ellipse((20 * S, 30 * S, 42 * S, 42 * S), fill=(30, 30, 30)); d.ellipse((36 * S, 22 * S, 50 * S, 34 * S), fill=(30, 30, 30)); d.line((14 * S, 14 * S, 50 * S, 50 * S), fill=(210, 30, 36), width=6 * S); say(d, 'NO DOGS', 'black', 62, 10, 122, 30, (30, 30, 30)); say(d, 'except No. 4', 'bold', 62, 38, 122, 52, (210, 30, 36)); s.put('dogs', im, 512, 1280)
    im = gradient(256, 128, (240, 244, 248), (206, 214, 224)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 256 * S, 26 * S), fill=(24, 96, 176)); say(d, 'TEAMSHEET', 'black', 12, 5, 244, 22, (255, 255, 255))
    for i, t in enumerate(('1. WHOEVER TURNS UP', '2. HIS MATE', '3. HIS MATE\'S DAD', '4. A DOG')): say(d, t, 'bold', 14, 34 + i * 22, 242, 50 + i * 22, (30, 40, 70), align='l')
    s.put('team', im, 768, 1216); s.save('waterside', 84)

# ---------------------------------------------------------------- the floors
def floor(name, y, cloud, bits, q):
    """y: how light (0 to 1), every dot; cloud and bits: 0 to 1, at half the detail, in the colour"""
    r = y + 1.402 * (cloud - 0.5) * 0.3; b = y + 1.772 * (bits - 0.5) * 0.3; g = (y - 0.299 * r - 0.114 * b) / 0.587; im = Image.fromarray(np.clip(np.stack([r, g, b], -1) * 255, 0, 255).astype('uint8')); p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6); print(name, os.path.getsize(p) // 1024, 'KB')
def spread(a): a = a - a.min(); return a / a.max()
def wrapblur(a, r): p = 24; im = Image.fromarray((np.pad(a, p, mode='wrap') * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im, float)[p:-p, p:-p] / 255
def cells(n, k):
    """each dot's nearest and next nearest of k spots, on a sheet that repeats"""
    P = rng.random((k, 2)) * n; Y, X = np.mgrid[0:n, 0:n]; a = np.full((n, n), 1e9); b = a.copy(); who = np.zeros((n, n), int)
    for i, (x, y) in enumerate(P): dx = np.abs(X - x); dy = np.abs(Y - y); d = np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)); m = d < a; b = np.where(m, a, np.minimum(b, d)); who = np.where(m, i, who); a = np.where(m, d, a)
    return a, b, who
def tarmac():
    n = 512; im = Image.new('L', (n, n), 62); d = ImageDraw.Draw(im); lit = Image.new('L', (n, n), 0); e = ImageDraw.Draw(lit)      # stones pressed into tar, the light on one side of each
    for i in range(7600):
        x, y, r = random.uniform(0, n), random.uniform(0, n), random.choice((1.4, 1.8, 2.3, 2.9, 3.7)); v = int(random.gauss(128, 34)); a = random.uniform(0, 6.3); P = [(math.cos(a + j * 1.257) * r * random.uniform(0.75, 1.15), math.sin(a + j * 1.257) * r * random.uniform(0.75, 1.15)) for j in range(5)]
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if -6 < x + ox < n + 6 and -6 < y + oy < n + 6: X, Y = x + ox, y + oy; d.polygon([(X + p[0] + 0.7, Y + p[1] + 0.9) for p in P], fill=26); d.polygon([(X + p[0], Y + p[1]) for p in P], fill=max(50, min(228, v))); d.line([(X + P[0][0], Y + P[0][1]), (X + P[1][0], Y + P[1][1])], fill=max(60, min(240, v + 26)))
    y = np.asarray(im, float) / 255 * (0.82 + 0.36 * noise(n, n, 60, 3, True)); y = 0.5 + (y - y.mean()) * 1.15
    a, b, _ = cells(n, 11); wob = noise(n, n, 40, 3, True); crack = np.exp(-((b - a + (wob - 0.5) * 26) / 3.2) ** 2) * (noise(n, n, 120, 2, True) > 0.5); cloud = spread(noise(n, n, 128, 5, True)); floor('tarmac', np.clip(y, 0.08, 0.92), cloud, wrapblur(0.42 + 0.58 * np.clip(crack, 0, 1), 0.8), 74); void = lit, e; del void
def turf():
    n = 512; big = noise(n, n, 100, 3, True); im = Image.new('L', (n, n), 74); d = ImageDraw.Draw(im)      # longer than the bowl's, and every way at once: it's been slept on
    for i in range(7400):
        x, y = random.uniform(0, n), random.uniform(0, n); sway = float(big[int(y) % n, int(x) % n] - 0.5) * 3.2; t = random.gauss(-math.pi / 2 + sway, 0.62); l = random.uniform(8, 21); v = random.randint(64, 226); k = random.gauss(0, 0.5); wd = 3 if i % 7 == 0 else 2 if i % 3 else 1
        P = [(0, 0), (math.cos(t) * l * 0.55, math.sin(t) * l * 0.55), (math.cos(t) * l * 0.55 + math.cos(t + k) * l * 0.45, math.sin(t) * l * 0.55 + math.sin(t + k) * l * 0.45)]
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if -24 < x + ox < n + 24 and -24 < y + oy < n + 24: d.line([(x + ox + p[0], y + oy + p[1]) for p in P], fill=v, width=wd)
    y = np.asarray(im, float) / 255 * (0.74 + 0.5 * big); y = 0.5 + (y - y.mean()) * 1.05
    a, b, who = cells(n, 340); lump = np.clip((b - a) / 11, 0, 1) ** 0.6 * (0.55 + 0.45 * rng.random(340)[who]); mud = np.clip(0.18 + 0.62 * lump + 0.42 * (noise(n, n, 26, 4, True) - 0.5), 0, 1); floor('turf', np.clip(y, 0.08, 0.92), spread(noise(n, n, 128, 5, True)), wrapblur(mud, 0.9), 72)

if __name__ == '__main__': oyster(); waterside(); tarmac(); turf()
