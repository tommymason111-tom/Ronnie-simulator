#!/usr/bin/env python3
"""THE LEISURE CENTRE's own pictures (tools/cage/centre.mjs): assets/cage/centre.webp, 1024 x 1024, only there in KICK ABOUT's opening: its signs, what's in the windows, the
posters (ours: made-up clubs and jokes), the bins. Every one painted here; centre.json says where each is. Then tools/cage/build.mjs.   python3 tools/cage/centre.py"""
import json, math, os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/cage'); S = 2; N = 1024; random.seed(8)
D = '/usr/share/fonts/'; F = {'black': D + 'opentype/inter/Inter-Black.otf', 'bold': D + 'opentype/inter/Inter-Bold.otf', 'semi': D + 'opentype/inter/Inter-SemiBold.otf', 'round': D + 'truetype/crosextra/Carlito-Bold.ttf', 'roundi': D + 'truetype/crosextra/Carlito-BoldItalic.ttf', 'serif': D + 'truetype/dejavu/DejaVuSerif-Bold.ttf'}
sheet = Image.new('RGB', (N * S, N * S), (120, 120, 118)); R = {}
def font(k, px): return ImageFont.truetype(F[k], max(4, int(px)))
def say(d, text, k, x0, y0, x1, y1, fill, align='c'):
    x0, y0, x1, y1 = [v * S for v in (x0, y0, x1, y1)]; lo, hi = 4, 400
    while hi - lo > 1:
        m = (lo + hi) // 2; b = font(k, m).getbbox(text); lo, hi = (m, hi) if b[2] - b[0] <= x1 - x0 and b[3] - b[1] <= y1 - y0 else (lo, m)
    f = font(k, lo); b = f.getbbox(text); w, h = b[2] - b[0], b[3] - b[1]; d.text(({'c': (x0 + x1 - w) / 2, 'l': x0, 'r': x1 - w}[align] - b[0], (y0 + y1 - h) / 2 - b[1]), text, font=f, fill=fill)
def pic(name, x, y, w, h, bg, draw):
    im = Image.new('RGB', (w * S, h * S), bg); d = ImageDraw.Draw(im); r = draw(im, d, w, h); im = r if r is not None else im; sheet.paste(im, (x * S, y * S)); R[name] = [x, y, w, h]
def box(d, x0, y0, x1, y1, c): d.rectangle([v * S for v in (x0, y0, x1, y1)], fill=c)
def oval(d, x, y, rx, ry, c): d.ellipse([(x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S], fill=c)
def wave(d, x0, x1, y, amp, th, c, ph=0.0):
    P = []; n = 40
    for i in range(n + 1): t = i / n; P.append(((x0 + (x1 - x0) * t) * S, (y - amp * math.sin(t * 2 * math.pi + ph) - th * math.sin(t * math.pi)) * S))
    for i in range(n, -1, -1): t = i / n; P.append(((x0 + (x1 - x0) * t) * S, (y - amp * math.sin(t * 2 * math.pi + ph)) * S))
    d.polygon(P, fill=c)
# ---- the signs
def cafe(im, d, w, h):
    box(d, 0, 0, w, h * 0.66, (22, 116, 184)); box(d, 0, h * 0.64, w, h * 0.87, (98, 184, 46)); box(d, 0, h * 0.87, w, h, (22, 116, 184)); say(d, 'The Centre Cafe', 'serif', 36, 20, w - 36, 82, (224, 234, 240)); say(d, 'Hot drinks  |  Snacks  |  Sandwiches  |  Takeaway  |  Free Wi-Fi', 'semi', 16, 101, w - 16, 121, (236, 244, 226))
pic('cafe', 0, 0, 512, 148, (22, 116, 184), cafe)
def sign(im, d, w, h):
    wave(d, 48, w - 44, 52, 11, 15, (88, 164, 58)); wave(d, 62, w - 34, 60, 9, 8, (44, 112, 120)); say(d, 'Waterside', 'round', 30, 92, w - 30, 140, (74, 80, 80)); say(d, 'Farm', 'round', 76, 142, w - 76, 184, (74, 80, 80)); say(d, 'Leisure Centre', 'roundi', 40, 200, w - 40, 232, (84, 90, 90))
pic('sign', 512, 0, 256, 265, (176, 180, 180), sign)
# ---- what's in the windows
def gym(im, d, w, h):
    for y in range(h): v = 70 + 34 * y / h; box(d, 0, y, w, y + 1, (int(v), int(v * 1.02), int(v * 1.02)))
    box(d, 0, 0, w, h * 0.22, (58, 62, 64))
    for x, y, l, t in [(6, 92, 86, 5), (128, 80, 150, 6), (230, 116, 110, 5), (372, 104, 118, 6), (20, 128, 70, 3), (190, 146, 96, 3), (420, 136, 76, 4), (330, 88, 60, 3)]: d.polygon([(x * S, y * S), ((x + l) * S, (y + l * 0.13) * S), ((x + l) * S, (y + l * 0.13 + t) * S), (x * S, (y + t) * S)], fill=(250, 232, 192))
    im = im.filter(ImageFilter.GaussianBlur(1.6 * S)); d = ImageDraw.Draw(im); box(d, 0, h * 0.80, w, h, (172, 186, 190)); box(d, 0, h * 0.885, w, h * 0.905, (88, 98, 102)); return im
pic('gym', 0, 152, 512, 256, (70, 74, 76), gym)
def blind(im, d, w, h):
    for i in range(30):
        v = random.uniform(0.82, 1.1); x = i * w / 30; box(d, x, 0, x + w / 30, h, (int(56 * v), int(112 * v), int(132 * v))); box(d, x, 0, x + 0.8, h, (36, 76, 92))
    a = Image.new('RGB', im.size, (128, 158, 172)); m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m); q.ellipse((20 * S, 82 * S, 120 * S, 140 * S), fill=70); q.ellipse((140 * S, 84 * S, 244 * S, 138 * S), fill=84); q.rectangle((0, 120 * S, w * S, h * S), fill=34); return Image.composite(a, im, m.filter(ImageFilter.GaussianBlur(7 * S)))
pic('blind', 768, 0, 256, 170, (60, 112, 130), blind)
def inside(seed):
    def f(im, d, w, h):
        random.seed(seed)
        for y in range(h): t = y / h; box(d, 0, y, w, y + 1, (int(62 - 24 * t), int(70 - 24 * t), int(68 - 20 * t)))
        for _ in range(6): x = random.uniform(-10, w); y = random.uniform(0.05, 0.4) * h; box(d, x, y, x + random.uniform(14, 50), y + random.uniform(8, 30), random.choice([(74, 80, 76), (52, 58, 54), (84, 88, 84)]))
        for _ in range(3): x = random.uniform(10, w - 20); y = h * random.uniform(0.46, 0.58); oval(d, x, y, 8, 10, (92, 78, 70)); box(d, x - 13, y + 9, x + 13, y + 40, random.choice([(66, 70, 88), (82, 62, 62), (70, 78, 74)]))
        box(d, -4, h * 0.66, w * 0.5, h * 0.93, (58, 64, 82)); x = random.uniform(0.45, 0.62) * w if w > 120 else w * 0.2; d.rounded_rectangle([x * S, h * 0.67 * S, (x + 62) * S, h * 0.95 * S], 10 * S, fill=(104, 186, 52)); box(d, 0, h * 0.95, w, h, (48, 50, 52))
        im = im.filter(ImageFilter.GaussianBlur(3.2 * S)); a = Image.new('RGB', im.size, (150, 166, 172)); m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m)
        for _ in range(9): x, y = random.uniform(0, w), random.uniform(0.04, 0.5) * h; q.line((x * S, y * S, (x + random.uniform(20, 90)) * S, (y + random.uniform(-10, 10)) * S), fill=random.randint(40, 120), width=int(random.uniform(1, 4) * S))
        q.ellipse((int(w * 0.05) * S, int(h * 0.1) * S, int(w * 1.05) * S, int(h * 0.34) * S), outline=90, width=3 * S); return Image.composite(a, im, m.filter(ImageFilter.GaussianBlur(3 * S)))
    return f
pic('cafe1', 768, 600, 192, 212, (40, 44, 48), inside(3)); pic('cafe2', 768, 814, 192, 210, (40, 44, 48), inside(12)); pic('cafe3', 640, 814, 96, 210, (40, 44, 48), inside(21))
def grille(im, d, w, h):
    box(d, 0, 0, w, h * 0.3, (120, 128, 126))
    for i in range(7): x = 8 + i * (w - 16) / 6; box(d, x - 1.2, 0, x + 1.2, h, (214, 218, 216))
    for i in range(6):
        x = 8 + (i + 0.5) * (w - 16) / 6
        for y in (h * 0.34, h * 0.7): d.polygon([(x * S, (y - 11) * S), ((x + 8) * S, y * S), (x * S, (y + 11) * S), ((x - 8) * S, y * S)], outline=(214, 218, 216), width=2 * S)
pic('grille', 512, 340, 128, 76, (62, 68, 70), grille)
# ---- the posters: ours
def wrap(d, lines, k, x0, x1, y, h, c, gap=4):
    for t in lines: say(d, t, k, x0, y, x1, y + h, c); y += h + gap
def ban1(im, d, w, h):
    box(d, 0, 0, w, 120, (120, 176, 40)); say(d, 'BOOT SALE', 'black', 8, 14, w - 8, 44, (18, 40, 14)); say(d, 'Every Sunday', 'round', 8, 50, w - 8, 76, (18, 40, 14)); say(d, 'bring a boot', 'roundi', 14, 82, w - 14, 106, (18, 40, 14)); wrap(d, ['Left boots £2', 'Right boots £2', 'Both boots', 'ask Ron'], 'semi', 12, w - 12, 140, 22, (60, 50, 90), 12); box(d, 14, 290, w - 14, 350, (120, 176, 40)); say(d, 'NO DOGS', 'black', 22, 296, w - 22, 320, (30, 50, 20)); say(d, 'except Biscuit', 'round', 22, 322, w - 22, 344, (30, 50, 20)); box(d, 0, 390, w, h, (120, 176, 40))
pic('ban1', 0, 420, 128, 448, (206, 200, 216), ban1)
def ban2(im, d, w, h):
    oval(d, w / 2, 62, 50, 50, (232, 240, 246)); oval(d, w / 2, 62, 44, 44, (28, 104, 176)); [wave(d, 24, w - 24, 62 + i * 13, 4, 4, (232, 240, 246), i) for i in range(3)]; oval(d, w / 2, 46, 9, 9, (244, 196, 84)); box(d, 0, 140, w, 300, (126, 190, 60)); say(d, 'WADERS', 'black', 10, 158, w - 10, 192, (240, 248, 236)); wrap(d, ['The Waterside', 'Waders:', 'ankle deep since 1974'], 'round', 10, w - 10, 204, 24, (240, 248, 236)); oval(d, w / 2, 350, 46, 26, (196, 206, 150)); say(d, 'armbands', 'round', 26, 336, w - 26, 352, (80, 100, 40)); say(d, 'welcome', 'round', 30, 352, w - 30, 368, (80, 100, 40)); [wave(d, -4, w + 4, 424 + i * 12, 6, 6, (236, 244, 250), i * 1.4) for i in range(3)]
pic('ban2', 128, 420, 128, 448, (30, 110, 182), ban2)
def ban4(im, d, w, h):
    box(d, 0, 0, w, 150, (170, 198, 222))
    for x, y, t in [(36, 74, 0.4), (72, 56, -0.3), (98, 84, 0.2)]:
        oval(d, x, y, 9, 11, (196, 148, 118)); box(d, x - 14, y + 11, x + 14, y + 58, (168, 30, 42)); [box(d, x - 14, y + 20 + i * 14, x + 14, y + 26 + i * 14, (26, 26, 34)) for i in range(3)]; d.line([((x - 12)) * S, (y + 16) * S, (x - 24) * S, (y - 22) * S], fill=(196, 148, 118), width=7 * S); d.line([(x + 12) * S, (y + 16) * S, (x + 22) * S, (y - 26) * S], fill=(196, 148, 118), width=7 * S)
    wrap(d, ['WATERSIDE', 'WARTHOGS RFC'], 'black', 8, w - 8, 160, 18, (160, 28, 40)); wrap(d, ['LOOKING FOR', 'NEW PLAYERS'], 'black', 8, w - 8, 208, 18, (160, 28, 40)); wrap(d, ['(the old ones hurt)', 'All sizes', 'All shapes', 'One minibus'], 'semi', 14, w - 14, 262, 15, (70, 70, 84), 6); box(d, 0, 350, w, h, (70, 90, 60))
    for i in range(34): oval(d, 8 + (i % 9) * 14 + (i // 9) * 5, 366 + (i // 9) * 20, 6, 7, (196, 150, 122)); box(d, 2 + (i % 9) * 14 + (i // 9) * 5, 373 + (i // 9) * 20, 14 + (i % 9) * 14 + (i // 9) * 5, 386 + (i // 9) * 20, random.choice([(168, 30, 42), (34, 34, 44), (220, 220, 226)]))
pic('ban4', 256, 420, 128, 448, (236, 236, 234), ban4)
def ban5(im, d, w, h):
    box(d, 0, 0, w, h, (196, 200, 198)); box(d, 0, 0, 22, h, (70, 140, 60)); say(d, 'NO SMOKING', 'bold', 50, 190, w - 8, 204, (180, 40, 40)); say(d, 'NO CHIPS', 'bold', 50, 208, w - 8, 222, (180, 40, 40)); oval(d, 92, 160, 18, 18, (196, 40, 44)); oval(d, 92, 160, 13, 13, (240, 240, 238)); box(d, 78, 157, 106, 163, (196, 40, 44)); box(d, 30, 250, w, h, (150, 156, 154))
pic('ban5', 384, 420, 128, 448, (196, 200, 198), ban5)
def bins(im, d, w, h):
    box(d, 0, 0, w, 60, (24, 96, 52)); say(d, 'GARDEN WASTE', 'black', 8, 72, w - 8, 100, (236, 246, 232)); wrap(d, ['New this spring:', 'the same bin,', 'but brown'], 'semi', 10, w - 10, 112, 20, (226, 240, 220), 8); box(d, 0, 250, w, 262, (236, 246, 232)); say(d, 'Ask inside', 'round', 14, 276, w - 14, 304, (236, 246, 232)); say(d, '(they love it)', 'roundi', 20, 308, w - 20, 328, (226, 240, 220)); box(d, 14, 384, w - 14, 424, (220, 232, 214)); wave(d, 30, w - 30, 404, 6, 7, (88, 164, 58))
pic('bins', 512, 420, 128, 448, (38, 132, 66), bins)
def swim1(im, d, w, h):
    box(d, 0, 0, w, h, (120, 186, 70)); d.polygon([(0, 0), (w * S, 0), (w * S, 46 * S), (0, 84 * S)], fill=(60, 130, 190)); oval(d, 52, 66, 19, 23, (224, 176, 146)); oval(d, 52, 52, 20, 14, (240, 210, 70)); box(d, 28, 90, 78, h, (70, 96, 160)); oval(d, 44, 64, 3, 3, (40, 40, 50)); oval(d, 60, 64, 3, 3, (40, 40, 50)); say(d, 'LEARN TO', 'black', 82, 88, w - 4, 104, (255, 255, 255)); say(d, 'FLOAT', 'black', 82, 106, w - 4, 124, (255, 255, 255))
pic('swim1', 640, 420, 128, 176, (120, 186, 70), swim1)
def swim2(im, d, w, h):
    box(d, 0, 0, w, h, (120, 168, 208)); [wave(d, -4, w + 4, 20 + i * 22, 6, 7, (196, 220, 238), i) for i in range(5)]; oval(d, 40, 40, 12, 8, (224, 176, 146)); oval(d, 88, 72, 12, 8, (224, 176, 146)); oval(d, 40, 34, 11, 6, (200, 60, 70)); oval(d, 88, 66, 11, 6, (240, 210, 70)); say(d, 'armbands provided', 'bold', 6, 104, w - 6, 122, (30, 60, 110))
pic('swim2', 640, 600, 124, 128, (120, 168, 208), swim2)
def swimtop(im, d, w, h): d.polygon([(0, h * S), (w * S, h * S), (w * S, 30 * S)], fill=(110, 180, 60)); say(d, 'SWIMMING', 'black', 6, 6, 110, 30, (240, 246, 252)); say(d, 'LESSONS', 'black', 6, 32, 92, 54, (240, 246, 252))
pic('swimtop', 640, 732, 124, 62, (28, 86, 168), swimtop)
def door1(im, d, w, h): box(d, 0, 0, w, h, (150, 158, 158)); box(d, 14, 20, 74, 104, (236, 238, 234)); say(d, 'KEEP FIT', 'black', 20, 28, 68, 44, (190, 40, 60)); wrap(d, ['or keep', 'fat.', 'Up to you.'], 'semi', 22, 66, 50, 13, (60, 60, 70), 3); box(d, 82, 50, 118, 100, (250, 214, 70)); wrap(d, ['LOST:', 'one', 'sock'], 'bold', 86, 114, 54, 12, (50, 50, 50), 2)
pic('door1', 768, 420, 128, 176, (150, 158, 158), door1)
# ---- the small ones
def notice(im, d, w, h): say(d, 'Please LOCK your BIKE', 'bold', 20, 6, w - 20, 24, (60, 64, 68)); [oval(d, 60 + i * 68, 44, 15, 15, c) or oval(d, 60 + i * 68, 44, 10, 10, (236, 238, 236)) for i, c in enumerate([(206, 60, 50), (60, 90, 170), (206, 120, 50)])]; say(d, 'No ball games. Except the big ones, over there.', 'semi', 14, 62, w - 14, 73, (90, 94, 98))
pic('notice', 768, 172, 256, 76, (226, 229, 228), notice)
def warn(im, d, w, h): d.polygon([(w / 2 * S, 4 * S), ((w - 4) * S, 38 * S), (4 * S, 38 * S)], fill=(20, 20, 20)); d.polygon([(w / 2 * S, 10 * S), ((w - 9) * S, 35 * S), (9 * S, 35 * S)], fill=(246, 206, 40)); d.polygon([(26 * S, 15 * S), (20 * S, 27 * S), (24 * S, 27 * S), (22 * S, 34 * S), (29 * S, 23 * S), (25 * S, 23 * S)], fill=(20, 20, 20)); say(d, 'DANGER', 'black', 5, 43, w - 5, 52, (20, 20, 20)); say(d, 'Do not lick', 'bold', 5, 54, w - 5, 63, (20, 20, 20))
pic('warn', 512, 268, 48, 68, (246, 206, 40), warn)
def nosmoke(im, d, w, h): oval(d, 24, 22, 17, 17, (200, 40, 40)); oval(d, 24, 22, 12, 12, (240, 240, 238)); box(d, 12, 20, 36, 24, (200, 40, 40))
pic('nosmoke', 564, 268, 48, 48, (240, 240, 238), nosmoke)
def push(im, d, w, h): oval(d, 24, 24, 18, 20, (30, 60, 150)); box(d, 21, 12, 27, 30, (240, 240, 240)); box(d, 21, 33, 27, 38, (240, 240, 240)); oval(d, 70, 24, 20, 20, (30, 60, 150)); say(d, 'PUSH', 'black', 54, 16, 86, 24, (240, 240, 240)); say(d, '(no, pull)', 'bold', 54, 26, 86, 33, (240, 240, 240))
pic('push', 616, 268, 96, 48, (236, 238, 238), push)
def bin1(im, d, w, h): box(d, 16, 12, 50, 22, (24, 12, 18)); say(d, 'RECYCLING', 'bold', 8, 34, w - 8, 42, (244, 220, 234)); say(d, 'ONLY', 'bold', 18, 44, w - 18, 52, (244, 220, 234)); box(d, 12, 60, w - 12, 90, (96, 168, 206)); box(d, 20, 64, 30, 86, (230, 240, 246)); box(d, 36, 68, 46, 86, (230, 240, 246)); [box(d, 10, 98 + i * 9, 50 - i * 6, 102 + i * 9, (244, 220, 234)) for i in range(3)]
pic('bin1', 896, 252, 64, 144, (184, 28, 108), bin1)
def bin2(im, d, w, h): box(d, 8, 10, w - 8, 28, (6, 6, 8)); say(d, 'PIE TINS', 'bold', 10, 36, w - 10, 45, (220, 222, 224)); say(d, 'ONLY', 'bold', 20, 47, w - 20, 54, (220, 222, 224)); d.rounded_rectangle([20 * S, 62 * S, 44 * S, 104 * S], 5 * S, outline=(210, 212, 214), width=3 * S); [box(d, 24, 72 + i * 8, 40, 74 + i * 8, (210, 212, 214)) for i in range(4)]; box(d, 16, 116, 48, 130, (196, 200, 202))
pic('bin2', 960, 252, 64, 144, (28, 30, 32), bin2)
# the tower's old concrete: streaks down from the top edge, heavy at both corners and under the sign; grime and green
def streaks(top, edge, mid, base, foot=1.0, soft=2.6):
    def f(im, d, w, h):
        px = Image.new('L', im.size, 0); q = ImageDraw.Draw(px)
        for _ in range(int(w * 1.1)):
            x = random.random() ** 1.0 * w; e = min(x, w - x) / w; k = edge * math.exp(-e * 16) + mid * (0.4 + 0.6 * math.sin(x * 0.21 + 2) ** 2); l = h * random.uniform(0.12, 1.0) ** (1.4 if e > 0.12 else 0.5) * (top if e > 0.12 else 1); q.line((x * S, 0, (x + random.uniform(-2, 2)) * S, l * S), fill=int(min(235, 255 * k * random.uniform(0.3, 1))), width=int(random.uniform(1, 5) * S))
        for _ in range(int(40 * mid + 8)): x = random.choice((random.uniform(0, 0.14), random.uniform(0.84, 1), random.random())) * w; y = h * random.uniform(0.6, 0.98) * foot; oval(q, x, y, random.uniform(3, 12), random.uniform(2, 9), random.randint(50, 130))
        q.rectangle((0, 0, w * S, 5 * S), fill=int(190 * edge)); a = Image.composite(Image.new('RGB', im.size, (92, 88, 74)), im, px.filter(ImageFilter.GaussianBlur(soft * S))); n = Image.effect_noise((w * S // 2, h * S // 2), 26).resize(im.size).convert('L'); return Image.composite(a, Image.new('RGB', im.size, (70, 70, 62)), n.point(lambda v: 255 - max(0, 128 - v) // 2))
    return f
pic('stain', 0, 870, 256, 154, (154, 153, 145), streaks(0.75, 0.95, 0.42, 0)); pic('stain2', 258, 870, 160, 154, (166, 166, 160), streaks(0.8, 0.9, 0.5, 0)); pic('wall1', 420, 870, 210, 154, (178, 181, 182), streaks(0.5, 0.26, 0.07, 0, 0.9, 7))
# the willows' strands: thin stems hung from the top, narrow leaves down both sides; nothing between them
def hang(name, x, y, w, h, n, seed):
    rd = random.Random(seed); K = 4; im = Image.new('RGB', (w * K, h * K), (112, 118, 92)); al = Image.new('L', im.size, 0); d, q = ImageDraw.Draw(im), ImageDraw.Draw(al)
    for i in range(n):
        x0 = w * (0.12 + 0.76 * (i + rd.random()) / n); l = h * rd.uniform(0.55, 0.985); ph = rd.uniform(0, 6); sw = rd.uniform(0.02, 0.06) * w; v0 = rd.uniform(0.72, 1.12); P = lambda t: (x0 + (x0 - w / 2) * 0.14 * t + math.sin(ph + t * 3.2) * sw * t, t * l)
        pts = [tuple(c * K for c in P(t / 24)) for t in range(25)]; c = tuple(int(v * v0) for v in (146, 144, 108)); d.line(pts, fill=c, width=5); q.line(pts, fill=255, width=5); m = int(l / 3.1)
        for j in range(m):
            t = (j + rd.random()) / m; X, Y = P(t); s = rd.choice((-1, 1)); L = rd.uniform(6, 11) * (1 - 0.3 * t); a = rd.uniform(0.25, 0.8) * s; ex, ey = X + math.sin(a) * L, Y + math.cos(a) * L; nx, ny = math.cos(a) * 1.15, -math.sin(a) * 1.15; mx, my = (X + ex) / 2, (Y + ey) / 2; v = v0 * rd.uniform(0.62, 1.3); g = tuple(int(min(255, k * v)) for k in rd.choice(((146, 156, 112), (132, 146, 106), (162, 166, 122)))); R_ = [(a_ * K, b_ * K) for a_, b_ in ((X, Y), (mx + nx, my + ny), (ex, ey), (mx - nx, my - ny))]; d.polygon(R_, fill=g); q.polygon(R_, fill=255)
    im, al = im.resize((w * S, h * S), Image.LANCZOS), al.resize((w * S, h * S), Image.LANCZOS); sheet.paste(im, (x * S, y * S)); ALPHA.paste(al, (x * S, y * S)); R[name] = [x, y, w, h]
ALPHA = Image.new('L', sheet.size, 0); [ALPHA.paste(255, tuple(v * S for v in (x - 2, y - 2, x + w + 2, y + h + 2))) for x, y, w, h in R.values()]; hang('hang1', 962, 600, 60, 420, 7, 4); hang('hang2', 898, 420, 124, 176, 13, 9)
# a loose handful of leaves, small ones, and the sky between them: the big trees are made of these
def spray(name, x, y, w, h, n, seed):
    rd = random.Random(seed); K = 4; im = Image.new('RGB', (w * K, h * K), (106, 116, 84)); al = Image.new('L', im.size, 0); d, q = ImageDraw.Draw(im), ImageDraw.Draw(al); C = [(rd.uniform(0.2, 0.8), rd.uniform(0.2, 0.8), rd.uniform(0.09, 0.165)) for _ in range(13)]
    for i in range(n):
        cx, cy, cr = C[i % len(C)]; a, k = rd.uniform(0, 6.283), math.sqrt(rd.random()); X, Y = (cx + math.cos(a) * k * cr) * w, (cy + math.sin(a) * k * cr) * h; t = i / n; v = 0.55 + 0.5 * t + rd.uniform(-0.14, 0.14) - 0.28 * k * math.sin(a); L, b = rd.uniform(2.6, 5.0), rd.uniform(0, 3.1416); ca, sa = math.cos(b), math.sin(b)
        P = [((X + p * L * ca - e * L * 0.42 * sa) * K, (Y + p * L * sa + e * L * 0.42 * ca) * K) for p, e in ((-1, 0), (-0.2, 0.9), (0.5, 0.65), (1, 0), (0.5, -0.65), (-0.2, -0.9))]; d.polygon(P, fill=tuple(int(max(0, min(255, c * v))) for c in (150, 164, 122))); q.polygon(P, fill=255)
    im, al = im.resize((w * S, h * S), Image.LANCZOS), al.resize((w * S, h * S), Image.LANCZOS); sheet.paste(im, (x * S, y * S)); ALPHA.paste(al, (x * S, y * S)); R[name] = [x, y, w, h]
spray('spray', 720, 270, 168, 146, 820, 5)
sheet.putalpha(ALPHA); sheet.resize((N, N), Image.LANCZOS).save(os.path.join(OUT, 'centre.webp'), quality=86, alpha_quality=80, exact=True, method=6); json.dump({'size': N, 'pics': R}, open(os.path.join(HERE, 'centre.json'), 'w')); print('centre.webp', os.path.getsize(os.path.join(OUT, 'centre.webp')) // 1024, 'KB,', len(R), 'pictures')
