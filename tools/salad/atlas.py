#!/usr/bin/env python3
"""THE SALAD BOWL's pictures: assets/salad/bowl.webp (the squad's boards, the cans, what the salad's made of) and grass.webp (512, it repeats).
Then tools/salad/bowl.mjs. Needs Pillow and numpy.   python3 tools/salad/atlas.py"""
from pics import *
T = Sheet(1024, 1344)

# ---------------------------------------------------------------- the boards: one each, 512 by 128
N = [0]
def b(bg, f):
    im = new(512, 128, bg); d = ImageDraw.Draw(im); f(d, im); w, h = im.size; Y = np.mgrid[0:h, 0:w][0] / h; im = mul(im, 1.05 - 0.12 * Y); d = ImageDraw.Draw(im); d.rectangle((0, 0, w - 1, h - 1), outline=(250, 250, 246), width=3 * S); T.put('b%d' % N[0], im, N[0] % 2 * 512, N[0] // 2 * 128); N[0] += 1
def stripes(d, x0, x1, a, c, w=22):
    for i in range(-8, 40):
        if i % 2 == 0: d.polygon([((x0 + i * w) * S, 128 * S), ((x0 + (i + 1) * w) * S, 128 * S), ((x0 + (i + 1) * w + 46) * S, 0), ((x0 + i * w + 46) * S, 0)], fill=c)
def burger(d, x, y, r):
    x, y, r = x * S, y * S, r * S; d.pieslice((x - r, y - r, x + r, y + r * 0.7), 180, 360, fill=(232, 156, 62)); d.rounded_rectangle((x - r * 1.06, y - r * 0.12, x + r * 1.06, y + r * 0.1), r * 0.1, fill=(96, 190, 60)); d.rounded_rectangle((x - r, y + r * 0.08, x + r, y + r * 0.36), r * 0.12, fill=(104, 52, 26)); d.rounded_rectangle((x - r, y + r * 0.36, x + r, y + r * 0.7), r * 0.18, fill=(226, 148, 58))
    for i, j in ((-0.45, -0.5), (0, -0.7), (0.42, -0.48), (-0.1, -0.35)): d.ellipse((x + i * r - 4 * S, y + j * r - 2.5 * S, x + i * r + 4 * S, y + j * r + 2.5 * S), fill=(255, 236, 190))
def heart(d, x, y, r, c):
    p = []
    for i in range(60): t = i / 60 * 2 * math.pi; p.append((x * S + 16 * math.sin(t) ** 3 * r * S / 16, y * S - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * r * S / 16))
    d.polygon(p, fill=c)
def ronnie(d, im): burger(d, 66, 68, 44); say(d, 'SALAD?', 'black', 132, 12, 330, 74, (255, 236, 60), shadow=(80, 6, 6)); say(d, 'NO THANKS.', 'black', 338, 22, 500, 66, (255, 255, 255)); say(d, 'RONNIE. EATING ROUND IT SINCE BIRTH.', 'bold', 134, 84, 500, 110, (255, 214, 190))
b((196, 24, 30), ronnie)
def aidan(d, im):
    d.rectangle((9 * S, 9 * S, 503 * S, 119 * S), outline=(224, 184, 70), width=2 * S); d.rounded_rectangle((34 * S, 26 * S, 84 * S, 108 * S), 6 * S, fill=(232, 160, 30)); d.rounded_rectangle((28 * S, 16 * S, 90 * S, 42 * S), 12 * S, fill=(255, 250, 236)); d.arc((74 * S, 46 * S, 108 * S, 92 * S), -90, 90, fill=(255, 250, 236), width=7 * S)
    say(d, 'JUST THE ONE LAP', 'serif', 126, 20, 492, 74, (238, 200, 92)); say(d, '"I\'m walking home." - Aidan, driving a barrel', 'serifi', 128, 84, 490, 108, (246, 240, 216))
b((66, 34, 16), aidan)
def ian(d, im):
    d.rectangle((0, 96 * S, 512 * S, 128 * S), fill=(8, 60, 110)); [d.arc((x * S, 88 * S, (x + 32) * S, 108 * S), 180, 360, fill=(255, 255, 255), width=3 * S) for x in range(0, 512, 32)]; d.polygon([(22 * S, 54 * S), (118 * S, 54 * S), (100 * S, 88 * S), (38 * S, 88 * S)], fill=(255, 255, 255)); d.rectangle((58 * S, 30 * S, 84 * S, 54 * S), fill=(255, 150, 40)); d.line((100 * S, 54 * S, 128 * S, 12 * S), fill=(60, 40, 20), width=3 * S)
    say(d, "IAN'S BOATYARD", 'black', 140, 10, 500, 62, (255, 255, 255), shadow=(6, 40, 80)); say(d, 'EVERY BOAT AS DRY AS THE DAY WE SOLD IT', 'bold', 140, 68, 500, 90, (255, 206, 110))
b((24, 112, 184), ian)
def noah(d, im): stripes(d, -40, 0, 0, (24, 24, 24)); d.rectangle((84 * S, 0, 512 * S, 128 * S), fill=(250, 176, 14)); say(d, 'NOAH PARKING', 'black', 98, 12, 500, 66, (22, 22, 22)); say(d, 'THERE WAS A WALL THERE. NOW THERE\'S A SPACE.', 'bold', 98, 80, 500, 106, (22, 22, 22))
b((250, 176, 14), noah)
def lewis(d, im):
    say(d, 'OI OI', 'blacki', 16, 14, 206, 86, (232, 190, 60)); say(d, "LEWIS'S TYRES", 'black', 226, 18, 500, 58, (255, 255, 255)); say(d, 'PUMPED EVERY DAY', 'bold', 226, 66, 500, 88, (232, 190, 60)); say(d, 'legs not included', 'bold', 18, 96, 494, 116, (170, 174, 182))
b((18, 19, 24), lewis)
def ben(d, im):
    x, y = 64 * S, 78 * S; d.ellipse((x - 34 * S, y - 34 * S, x + 34 * S, y + 38 * S), fill=(255, 206, 150))
    for i in range(46): a = math.pi * (1.08 + 0.84 * i / 45); r0 = 30 * S; r1 = (50 + 12 * math.sin(i * 2.1)) * S; d.line((x + math.cos(a) * r0, y + math.sin(a) * r0 * 0.9, x + math.cos(a - 0.35) * r1, y + math.sin(a - 0.35) * r1), fill=[(74, 44, 28), (110, 66, 40), (52, 30, 20)][i % 3], width=5 * S)
    say(d, "BEN'S CONVERTIBLES", 'serif', 128, 14, 500, 66, (74, 40, 26)); say(d, 'ROOF DOWN. HAIR UP. 4,000 GRAFTS A GALLON.', 'bold', 130, 82, 500, 106, (186, 60, 40))
b((255, 232, 196), ben)
def dylan(d, im):
    w, h = im.size; X = np.linspace(0, 1, w)[None, :, None]; im.paste(Image.fromarray(((np.array([14, 60, 30]) * (1 - X) + np.array([120, 20, 140]) * X) * np.ones((h, 1, 1))).astype('uint8'))); d = ImageDraw.Draw(im)
    say(d, 'DYLAN', 'blacki', 14, 14, 226, 82, (190, 255, 90), shadow=(6, 20, 8)); say(d, 'LIVE FROM THE BIN', 'black', 240, 18, 500, 48, (255, 255, 255)); say(d, 'EVERY THURSDAY', 'black', 240, 54, 500, 82, (255, 255, 255)); say(d, 'it gets collected. the set doesn\'t go on long.', 'bold', 18, 92, 494, 115, (226, 214, 246))
b((14, 60, 30), dylan)
def joe(d, im):
    p = [((22 + i * 3.0) * S, (72 + math.sin(i * 0.25) * 20) * S) for i in range(38)]; d.line(p, fill=(150, 214, 70), width=24 * S, joint='curve'); [d.ellipse((q[0] - 12 * S, q[1] - 12 * S, q[0] + 12 * S, q[1] + 12 * S), fill=(150, 214, 70)) for q in (p[0], p[-1])]
    for i in range(3, 36, 5): d.rectangle((p[i][0] - 4 * S, p[i][1] - 7 * S, p[i][0] + 4 * S, p[i][1] + 1 * S), fill=(20, 40, 14))
    x, y = p[-1]; d.ellipse((x + 1 * S, y - 7 * S, x + 7 * S, y - 1 * S), fill=(10, 20, 8)); say(d, "JOE'S LIMOS", 'round', 160, 8, 502, 72, (255, 255, 240), shadow=(16, 40, 10)); say(d, 'BEST IN IRELAND. CORNERS IN SECTIONS.', 'bold', 160, 82, 498, 108, (206, 246, 140))
b((42, 100, 34), joe)
def tommy(d, im):
    d.rectangle((0, 100 * S, 512 * S, 128 * S), fill=(242, 194, 48)); say(d, "TOMMY'S CAR HIRE", 'black', 16, 12, 330, 62, (20, 50, 130)); say(d, 'NO.', 'black', 350, 8, 500, 90, (214, 30, 36)); say(d, 'they\'re all his', 'boldi', 18, 68, 330, 92, (70, 76, 90)); say(d, 'BRING IT BACK', 'bold', 18, 104, 494, 124, (30, 30, 30))
b((240, 243, 248), tommy)
def harry(d, im): heart(d, 52, 58, 34, (255, 255, 255)); heart(d, 92, 76, 24, (120, 10, 50)); say(d, 'HARRY & WHOEVER', 'round', 126, 10, 502, 70, (255, 255, 255), shadow=(120, 10, 50)); say(d, 'LIFTS HOME. THE BACK SEAT\'S BEEN HOOVERED.', 'bold', 128, 82, 500, 106, (255, 220, 232))
b((226, 34, 104), harry)
def chloe(d, im):
    for i, c in enumerate([(110, 200, 70), (70, 160, 50), (150, 226, 96)]): [d.ellipse(((-30 + j * 34 + i * 11) * S, (92 + (j * 7 + i * 5) % 12) * S, (14 + j * 34 + i * 11) * S, 150 * S), fill=c) for j in range(17)]
    say(d, "CHLOE'S SALADS", 'roundi', 16, 8, 330, 66, (255, 255, 255), shadow=(150, 30, 90)); say(d, 'YOU\'RE IN IT.', 'black', 344, 22, 498, 58, (255, 255, 255)); say(d, 'DRESSING ON THE SIDE. PLEASE.', 'bold', 60, 70, 452, 92, (255, 240, 246), stroke=2, sfill=(170, 40, 100))
b((255, 116, 176), chloe)
def connor(d, im):
    d.rounded_rectangle((16 * S, 24 * S, 110 * S, 66 * S), 8 * S, fill=(255, 196, 40)); say(d, 'TAXI', 'black', 22, 30, 104, 60, (20, 20, 20)); [d.polygon([((16 + i * 16) * S, (72 + (i % 2) * 12) * S), ((32 + i * 16) * S, (72 + (i % 2) * 12) * S), ((32 + i * 16) * S, (84 + (i % 2) * 12) * S), ((16 + i * 16) * S, (84 + (i % 2) * 12) * S)], fill=(255, 255, 255)) for i in range(6)]
    say(d, "CONNOR'S CABS", 'serif', 126, 12, 500, 68, (246, 240, 216)); say(d, 'WE GO THE LONG WAY. VIA THE PUB.', 'bold', 128, 82, 498, 106, (150, 230, 170))
b((12, 92, 56), connor)
def ethan(d, im):
    d.ellipse((18 * S, 18 * S, 110 * S, 110 * S), fill=(255, 255, 255)); d.pieslice((22 * S, 22 * S, 106 * S, 106 * S), 180, 360, fill=(214, 24, 44)); d.pieslice((22 * S, 22 * S, 106 * S, 106 * S), 0, 180, fill=(14, 70, 190)); d.line([(18 * S + i * 0.92 * S, (64 + math.sin(i / 100 * 2 * math.pi) * 9) * S) for i in range(101)], fill=(255, 255, 255), width=12 * S)
    say(d, 'PEPSI MAX', 'blacki', 128, 10, 500, 70, (255, 255, 255)); say(d, 'ETHAN\'S HAD SIX. IT\'S TEN PAST NINE.', 'bold', 130, 82, 498, 106, (150, 200, 255))
b((8, 22, 60), ethan)
def alfie(d, im): d.polygon([(0, 0), (120 * S, 0), (60 * S, 128 * S), (0, 128 * S)], fill=(255, 255, 255)); say(d, 'A', 'blacki', 12, 16, 74, 108, (10, 61, 189)); say(d, "ALFIE'S SPOILERS", 'blacki', 116, 12, 500, 68, (255, 255, 255)); say(d, 'IT DIES IN THE END. OH, THE OTHER SORT.', 'bold', 98, 82, 500, 106, (176, 208, 255))
b((10, 61, 189), alfie)
def aidanw(d, im):
    e = new(110, 40, (0, 0, 0, 0), 'RGBA'); q = ImageDraw.Draw(e); q.rounded_rectangle((2 * S, 2 * S, 108 * S, 38 * S), 18 * S, fill=(236, 172, 120)); q.rectangle((36 * S, 2 * S, 74 * S, 38 * S), fill=(250, 214, 176)); [q.ellipse((x * S, y * S, (x + 3) * S, (y + 3) * S), fill=(196, 130, 84)) for x in (12, 20, 28, 80, 88, 96) for y in (10, 18, 26)]; e = e.rotate(35, expand=True, resample=Image.BICUBIC); im.paste(e, (4 * S, 14 * S), e); say(d, "AIDAN W'S KNEES", 'round', 126, 8, 500, 70, (180, 20, 32)); say(d, 'GOOD AS NEW. DON\'T TOUCH IT. AAGH.', 'bold', 128, 82, 498, 106, (60, 66, 78))
b((236, 242, 246), aidanw)
def oliver(d, im):
    w, h = im.size; X = np.linspace(0, 1, w)[None, :, None]; im.paste(Image.fromarray(((np.array([246, 246, 250]) * (1 - X) + np.array([196, 160, 255]) * X) * np.ones((h, 1, 1))).astype('uint8'))); d = ImageDraw.Draw(im); d.ellipse((18 * S, 18 * S, 110 * S, 110 * S), outline=(255, 255, 255), width=16 * S); d.ellipse((14 * S, 14 * S, 114 * S, 114 * S), outline=(150, 90, 240), width=3 * S); d.rounded_rectangle((52 * S, 42 * S, 76 * S, 86 * S), 4 * S, fill=(26, 20, 40))
    say(d, 'OLIVER', 'black', 128, 10, 340, 66, (40, 24, 74)); say(d, 'IS LIVE', 'black', 354, 20, 498, 56, (226, 30, 70)); say(d, '3 watching. one\'s his mum. two are his mum.', 'bold', 128, 82, 498, 106, (92, 60, 150))
b((246, 246, 250), oliver)

# ---------------------------------------------------------------- the can of MONSTER, all the way round (drawn by us)
def monster():
    im = new(256, 192, (8, 9, 10)); w, h = im.size; X = np.mgrid[0:h, 0:w][1] / w; im = mul(im, 1 + 0.6 * noise(w, h, 30)); d = ImageDraw.Draw(im); g = (150, 255, 30)
    for c in (64, 192):      # three claw marks down it, front and back
        for x, y0, y1, k in ((-24, 26, 118, -4), (0, 14, 132, 0), (24, 22, 112, 5)):
            p = [((c + x) * S, y0 * S), ((c + x + 13) * S, (y0 + 6) * S)] + [((c + x + 11 + k * t + 2.5 * math.sin(t * 9)) * S, (y0 + 6 + (y1 - y0) * t) * S) for t in (0.2, 0.4, 0.6, 0.8)] + [((c + x + 6 + k) * S, y1 * S)] + [((c + x + 1 + k * t + 2.5 * math.sin(t * 9 + 1)) * S, (y0 + 6 + (y1 - y0) * t) * S) for t in (0.8, 0.6, 0.4, 0.2)]; d.polygon(p, fill=g)
        say(d, 'MONSTER', 'black', c - 50, 138, c + 50, 158, (255, 255, 255)); say(d, 'FILL HER UP', 'bold', c - 40, 164, c + 40, 176, g)
    d.rectangle((0, 0, w, 5 * S), fill=(60, 66, 60)); d.rectangle((0, h - 5 * S, w, h), fill=(60, 66, 60)); T.put('monster', im, 0, 1024)
monster()
def crouton():
    w = h = 128 * S; n = noise(w, h, 60); f = noise(w, h, 9); im = Image.fromarray(np.clip(np.stack([232 - 62 * n - 26 * f, 170 - 84 * n - 30 * f, 88 - 62 * n - 20 * f], -1), 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    for _ in range(70): x, y, r = random.uniform(0, w), random.uniform(0, h), random.uniform(1, 5) * S; d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=(150, 92, 40)); d.arc((x - r, y - r * 0.8, x + r, y + r * 0.8), 20, 160, fill=(255, 214, 140), width=S)
    for _ in range(26): x, y, a = random.uniform(0, w), random.uniform(0, h), random.uniform(0, 6.3); d.line((x, y, x + math.cos(a) * 9 * S, y + math.sin(a) * 9 * S), fill=(70, 120, 40), width=2 * S)      # (herbs)
    T.put('crouton', im, 256, 1024)
crouton()
def cuke():      # a slice, seen from the far side of the bowl: a dark skin, wet green flesh, and the seeds in three lots
    n = 192 * S; Y, X = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(X, Y); a = np.arctan2(Y, X); k = np.clip(noise(n, n, 40), 0, 1); mix = lambda A, B, t: A * (1 - t[..., None]) + np.array(B, float) * t[..., None]; ss = lambda e0, e1, v: np.clip((v - e0) / (e1 - e0), 0, 1)
    base = np.stack([150 + 26 * k, 202 + 14 * k, 92 + 26 * k], -1); base = mix(base, (112, 176, 62), ss(0.74, 0.93, r)); base = mix(base, (204, 230, 146), ss(0.62, 0.56, r + 0.03 * np.cos(3 * a)) * 0.75); base = mix(base, (120, 182, 74), np.exp(-((r - 0.60 + 0.03 * np.cos(3 * a)) / 0.018) ** 2) * 0.8); base = mix(base, (120, 178, 74), np.exp(-(np.sin(1.5 * (a - 0.0)) * r / 0.035) ** 2) * ss(0.60, 0.50, r) * 0.8); skin = ss(0.915, 0.935, r); base = mix(base, (22, 74, 26), skin)
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    for q in range(3):
        for i in range(8): t = q * 2 * math.pi / 3 + math.pi / 3 + (i - 3.5) * 0.225; R = (0.43 - 0.010 * (i - 3.5) ** 2) * n / 2; x, y = n / 2 + math.cos(t) * R, n / 2 + math.sin(t) * R; e = Image.new('RGBA', (30 * S, 15 * S), (0, 0, 0, 0)); f = ImageDraw.Draw(e); f.ellipse((0, 0, 30 * S - 1, 15 * S - 1), fill=(104, 158, 58, 255)); f.ellipse((3 * S, 2.5 * S, 27 * S, 12.5 * S), fill=(250, 246, 206, 255)); e = e.rotate(-math.degrees(t), expand=True, resample=Image.BICUBIC); im.paste(e, (int(x - e.size[0] / 2), int(y - e.size[1] / 2)), e)
    T.put('cuke', im, 384, 1024)
cuke()
def leaf():
    n = 192 * S; Y, X = np.mgrid[0:n, 0:n] / n; k = noise(n, n, 34); f = noise(n, n, 8); im = Image.fromarray(np.clip(np.stack([70 + 90 * k + 30 * Y, 150 + 70 * k + 30 * Y, 40 + 50 * k + 40 * Y], -1) * (0.86 + 0.24 * f)[..., None], 0, 255).astype('uint8')); d = ImageDraw.Draw(im); c = (206, 236, 160); d.polygon([(n * 0.47, n), (n * 0.53, n), (n * 0.505, 0), (n * 0.495, 0)], fill=c)
    for i in range(9):
        y = n * (0.95 - i * 0.1)
        for s in (-1, 1): d.line([(n / 2 + s * t * n * 0.5, y - t * n * 0.26 - math.sin(t * 5) * n * 0.02) for t in np.linspace(0, 1, 12)], fill=c, width=max(1, int((3.4 - i * 0.25) * S)))
    T.put('leaf', im, 576, 1024)
leaf()
T.put('white', new(64, 64, (255, 255, 255)), 768, 1024); T.put('wood', mul(new(64, 128, (204, 150, 92)), 0.8 + 0.35 * noise(64 * S, 128 * S, 8)[:, :] * 0.6 + 0.2 * np.sin(np.mgrid[0:128 * S, 0:64 * S][1] / 5.0) * 0.4), 832, 1024)
def sign():
    im = new(512, 128, (18, 74, 34)); d = ImageDraw.Draw(im); d.rectangle((6 * S, 6 * S, 506 * S, 122 * S), outline=(236, 246, 214), width=4 * S); say(d, 'THE SALAD BOWL', 'black', 22, 16, 490, 82, (250, 255, 236), shadow=(6, 34, 12)); say(d, 'WASH YOUR CAR BEFORE EATING', 'bold', 60, 90, 452, 112, (180, 240, 110)); T.put('sign', im, 0, 1216)
sign()
def tray():      # the chips' tray: red and white stripes
    im = new(128, 64, (250, 246, 236)); d = ImageDraw.Draw(im); [d.rectangle((x * S, 0, (x + 8) * S, 64 * S), fill=(214, 30, 34)) for x in range(0, 128, 16)]; T.put('tray', im, 512, 1216)
tray()
def lid():      # the can's top
    n = 128 * S; Y, X = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(X, Y); a = np.arctan2(Y, X); v = 176 + 34 * np.cos(a * 2 + 1) * (r < 0.98); v = np.where(np.abs(r - 0.86) < 0.03, 120, v); im = Image.fromarray(np.clip(np.stack([v, v + 2, v + 6], -1), 0, 255).astype('uint8')); d = ImageDraw.Draw(im); d.ellipse((44 * S, 20 * S, 84 * S, 58 * S), outline=(110, 114, 120), width=3 * S); d.rounded_rectangle((50 * S, 50 * S, 78 * S, 98 * S), 12 * S, fill=(120, 240, 20), outline=(70, 150, 10), width=2 * S); d.ellipse((56 * S, 72 * S, 72 * S, 92 * S), fill=(150, 154, 160)); T.put('lid', im, 640, 1216)
lid()
if __name__ == '__main__': T.save('bowl', 84)

# ---------------------------------------------------------------- the grass: short, clean, all one length. Repeats
def grass():
    n = 512; big = noise(n, n, 90, 3, True); f = noise(n, n, 10, 3, True); a = np.zeros((n, n)); im = Image.new('L', (n, n), 90); d = ImageDraw.Draw(im)
    for i in range(9000):
        x, y = random.uniform(0, n), random.uniform(0, n); t = random.gauss(-math.pi / 2, 0.5); l = random.uniform(5, 13); v = random.randint(70, 215)
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if -20 < x + ox < n + 20 and -20 < y + oy < n + 20: d.line((x + ox, y + oy, x + ox + math.cos(t) * l, y + oy + math.sin(t) * l), fill=v, width=1 if i % 3 else 2)
    a = np.asarray(im, float) / 255 * (0.72 + 0.3 * big + 0.24 * f); o = np.stack([a * 0.82 + 0.03, a * 1.0 + 0.05, a * 0.62 + 0.02], -1); im = Image.fromarray(np.clip(o * 255, 0, 255).astype('uint8')); p = os.path.join(OUT, 'grass.webp'); im.save(p, quality=70, method=6); print('grass', os.path.getsize(p) // 1024, 'KB')
if __name__ == '__main__': grass()
