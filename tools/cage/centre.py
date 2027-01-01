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
pic('sign', 512, 0, 256, 265, (160, 165, 166), sign)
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
    box(d, 0, 0, w, 124, (118, 172, 44)); say(d, 'every Sunday', 'bold', 6, 6, 62, 15, (236, 246, 220)); say(d, 'rain or rain', 'bold', 82, 6, w - 6, 15, (236, 246, 220)); wrap(d, ['BOOT SALE:', 'bring a boot,', 'take a boot', 'home'], 'round', 12, w - 12, 24, 19, (38, 64, 30), 4)
    wrap(d, ['Left boots', '2 pounds', 'Right boots', '2 pounds', 'Both boots:', 'ask Ron'], 'semi', 18, w - 18, 134, 13, (88, 78, 112), 7); box(d, 14, 262, w - 14, 292, (118, 172, 44)); say(d, 'NO DOGS', 'black', 20, 266, 70, 288, (30, 60, 30)); say(d, 'or cats in boots', 'semi', 74, 270, w - 18, 284, (30, 60, 30))
    wrap(d, ['Set up from six.', 'Packed away by', 'five past, if it rains.', 'Tea: one pound.', 'Good tea: two.'], 'semi', 14, w - 14, 304, 9, (96, 88, 116), 5); box(d, 0, 384, w, h, (118, 172, 44)); oval(d, 34, 416, 20, 12, (214, 232, 196)); oval(d, 30, 412, 9, 5, (118, 172, 44)); say(d, 'mind the', 'bold', 62, 398, w - 8, 410, (240, 248, 230)); say(d, 'puddles', 'bold', 62, 416, w - 8, 430, (240, 248, 230))
pic('ban1', 0, 420, 128, 448, (198, 192, 208), ban1)
def ban2(im, d, w, h):
    oval(d, 64, 72, 54, 54, (206, 222, 232)); oval(d, 64, 72, 48, 48, (44, 108, 160)); oval(d, 64, 50, 12, 12, (238, 200, 104)); [oval(d, 64 + math.cos(a) * 19, 50 + math.sin(a) * 19, 1.8, 1.8, (238, 200, 104)) for a in (3.5, 4.2, 4.7, 5.2, 5.9)]; d.polygon([(44 * S, 66 * S), (84 * S, 66 * S), (78 * S, 80 * S), (50 * S, 80 * S)], fill=(214, 96, 70)); [wave(d, 22 + i * 4, 106 - i * 4, 84 + i * 12, 4, 4, (206, 222, 232), i) for i in range(3)]
    box(d, 0, 142, w, 212, (122, 184, 62)); say(d, 'WADERS', 'black', 8, 150, w - 8, 182, (240, 248, 236)); say(d, 'ankle deep since 1974', 'bold', 10, 190, w - 10, 202, (240, 248, 236))
    for y in range(212, 352): t = (y - 212) / 140; box(d, 0, y, w, y + 1, (int(158 - 50 * t), int(172 - 40 * t), int(176 - 60 * t)))
    for i in range(70): x, y = random.uniform(0, w), random.uniform(282, 350); box(d, x, y, x + random.uniform(8, 30), y + 1.4, random.choice([(150, 162, 152), (94, 112, 100)]))
    d.polygon([(0, 276 * S), (40 * S, 262 * S), (84 * S, 272 * S), (w * S, 258 * S), (w * S, 284 * S), (0, 286 * S)], fill=(96, 112, 88)); oval(d, 70, 300, 38, 21, (208, 216, 150)); oval(d, 70, 300, 35, 18, (172, 190, 92)); say(d, 'armbands', 'bold', 42, 286, 98, 299, (44, 70, 40)); say(d, 'welcome', 'bold', 46, 301, 94, 313, (44, 70, 40)); box(d, 0, 352, w, 374, (122, 184, 62)); say(d, 'Shallow end. Always.', 'bold', 8, 356, w - 8, 370, (240, 248, 236))
    for k in range(5): wave(d, -14 + k * 9, 62 + k * 18, 398 + k * 11, 7, 9, (226, 236, 242), k * 1.3)
    for _ in range(50): oval(d, random.uniform(4, w - 20), random.uniform(380, 420), 1.4, 1.4, (226, 236, 242))
pic('ban2', 128, 420, 128, 448, (30, 104, 168), ban2)
def ban4(im, d, w, h):
    for y in range(140): t = y / 140; box(d, 0, y, w, y + 1, (int(140 + 60 * t), int(176 + 36 * t), int(212 + 16 * t)))
    d.polygon([(0, 140 * S), (0, 120 * S), (36 * S, 112 * S), (80 * S, 118 * S), (w * S, 108 * S), (w * S, 140 * S)], fill=(92, 116, 84)); SK, NV, MR = (206, 158, 128), (40, 42, 78), (164, 36, 50)
    def limb(P, t, c): d.line([(x * S, y * S) for x, y in P], fill=c, width=int(t * S), joint='curve'); [oval(d, x, y, t / 2, t / 2, c) for x, y in P]
    for x, y, k, up, hair in [(24, 72, 0.85, ((14, 8), (30, -14)), (70, 48, 34)), (76, 60, 1.1, ((-22, -22), (18, -36)), (190, 150, 90)), (106, 88, 0.75, ((-12, -24), (12, -20)), (40, 34, 32))]:
        for (ex, ey), sd in zip(up, (-1, 1)): limb([(x + sd * 11 * k, y + 16 * k), (x + sd * 11 * k + ex * 0.55 * k, y + 16 * k + ey * 0.3 * k), (x + sd * 6 * k + ex * k, y + 8 * k + ey * k)], 6.5 * k, SK); limb([(x + sd * 11 * k, y + 16 * k), (x + sd * 11 * k + ex * 0.4 * k, y + 16 * k + ey * 0.22 * k)], 9 * k, MR)
        d.polygon([((x - 14 * k) * S, (y + 12 * k) * S), ((x + 14 * k) * S, (y + 12 * k) * S), ((x + 11 * k) * S, (y + 48 * k) * S), ((x - 11 * k) * S, (y + 48 * k) * S)], fill=MR); [box(d, x - 12 * k, y + (18 + i * 10) * k, x + 12 * k, y + (23 + i * 10) * k, NV) for i in range(3)]; box(d, x - 11 * k, y + 48 * k, x + 11 * k, y + 62 * k, (238, 238, 240)); oval(d, x, y, 8.5 * k, 10 * k, SK); d.pieslice([(x - 9 * k) * S, (y - 11.5 * k) * S, (x + 9 * k) * S, (y + 6 * k) * S], 180, 360, fill=hair)
    oval(d, 92, 16, 13, 8, (176, 112, 70)); box(d, 84, 15, 100, 17, (238, 232, 220)); im = im.filter(ImageFilter.GaussianBlur(0.5 * S)); d = ImageDraw.Draw(im); box(d, 0, 140, w, 350, (232, 233, 234))
    say(d, 'WATERSIDE WARTHOGS', 'black', 8, 146, w - 8, 158, (150, 40, 62)); say(d, 'LOOKING FOR', 'black', 12, 162, w - 12, 176, (150, 40, 62)); say(d, 'NEW PLAYERS', 'black', 12, 180, w - 12, 194, (150, 40, 62))
    wrap(d, ['(the old ones hurt)', 'All sizes. All shapes.', 'One minibus.', 'Clubhouse with bar,', 'bar with clubhouse'], 'bold', 14, w - 14, 200, 10, (52, 56, 92), 5); wrap(d, ['Training Tuesdays,', 'limping Wednesdays.', 'Ask for Big Keith,', 'or Bigger Keith'], 'bold', 14, w - 14, 280, 9, (150, 40, 62), 5); oval(d, 14, 338, 6, 9, (110, 150, 60)); oval(d, w - 14, 338, 6, 9, (110, 150, 60)); box(d, 40, 338, 88, 346, (60, 84, 140)); box(d, 0, 350, w, h, (72, 84, 66))
    for r in range(4):
        for i in range(8):
            x = 8 + i * 16 + (r % 2) * 7 + random.uniform(-2, 2); y = 366 + r * 20 + random.uniform(-2, 2); c = random.choice([(164, 36, 50), (164, 36, 50), (40, 42, 78), (226, 228, 232), (110, 80, 120)]); d.rounded_rectangle([(x - 8) * S, (y + 5) * S, (x + 8) * S, (y + 24) * S], 4 * S, fill=c); box(d, x - 7, y + 11, x + 7, y + 14, (40, 42, 78)); oval(d, x, y, 5, 6.2, random.choice([(206, 158, 128), (190, 140, 112), (150, 104, 80)])); d.pieslice([(x - 5.4) * S, (y - 7) * S, (x + 5.4) * S, (y + 4) * S], 180, 360, fill=random.choice([(60, 44, 34), (150, 116, 74), (34, 30, 30), (176, 170, 164)]))
    return im
pic('ban4', 256, 420, 128, 448, (232, 233, 234), ban4)
# (the two fixed doors: glass with the daylight on it, the garden waste poster stuck up behind, over the join)
def doors(im, d, w, h):
    for y in range(h): t = y / h; box(d, 0, y, w, y + 1, (int(46 + 44 * t), int(56 + 42 * t), int(64 + 42 * t)))
    box(d, 168, 96, w, 300, (112, 120, 126)); box(d, 168, 300, w, 372, (150, 156, 160)); box(d, 168, 372, w, h, (58, 70, 84)); [box(d, 168, y, w, y + 2, (136, 146, 154)) for y in (150, 158, 206)]; d.polygon([(40 * S, 0), (136 * S, 0), (136 * S, 120 * S), (40 * S, 120 * S)], fill=(112, 158, 70)); im = im.filter(ImageFilter.GaussianBlur(6 * S)); d = ImageDraw.Draw(im)
    for y in range(118, h): t = (y - 118) / (h - 118); box(d, 40, y, 164, y + 1, (int(56 + 12 * t), int(120 + 30 * t), int(62 - 6 * t)))
    W = (226, 240, 222); say(d, 'GARDEN WASTE', 'bold', 48, 128, 162, 142, W); say(d, 'Now with more garden', 'bold', 48, 148, 162, 160, W); say(d, 'Starting sprout', 'bold', 48, 166, 150, 180, W)
    for y, t in [(198, 'NEW: the same bin'), (224, 'NEW: but brown'), (262, 'Lid shuts. Mostly.')]: oval(d, 54, y + 6, 5, 5, W); say(d, t, 'semi', 64, y, 158, y + 12, W, 'l')
    say(d, 'Ask inside', 'bold', 48, 326, 122, 344, W, 'l'); say(d, 'they love being asked', 'semi', 48, 350, 156, 361, W, 'l'); box(d, 50, 384, 98, 416, W); wave(d, 56, 92, 404, 4, 5, (70, 150, 60)); oval(d, 136, 400, 11, 11, W); oval(d, 136, 400, 7, 7, (62, 140, 58))
    box(d, 212, 116, 244, 176, (232, 234, 234)); oval(d, 228, 132, 10, 10, (196, 44, 48)); oval(d, 228, 132, 7, 7, (240, 240, 240)); box(d, 219, 130.5, 237, 133.5, (196, 44, 48)); say(d, 'NO SMOKING', 'bold', 214, 148, 242, 154, (180, 40, 40)); say(d, 'NO CHIPS', 'bold', 216, 158, 240, 165, (180, 40, 40))
    a = Image.new('RGB', im.size, (150, 172, 190)); m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m); q.polygon([(0, 60 * S), (w * S, 20 * S), (w * S, 110 * S), (0, 170 * S)], fill=46); q.polygon([(150 * S, 0), (200 * S, 0), (120 * S, h * S), (70 * S, h * S)], fill=30); return Image.composite(a, im, m.filter(ImageFilter.GaussianBlur(5 * S)))
BOTH = Image.new('RGB', (256 * S, 448 * S)); BOTH = doors(BOTH, ImageDraw.Draw(BOTH), 256, 448); [pic(k, x, 420, 128, 448, (0, 0, 0), lambda im, d, w, h, i=i: BOTH.crop((i * w * S, 0, (i + 1) * w * S, h * S))) for i, (k, x) in enumerate((('bins', 512), ('ban5', 384)))]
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
def club(im, d, w, h): box(d, 0, 0, w, 3, (60, 60, 64)); say(d, 'PIE', 'serif', 5, 8, 31, 22, (222, 222, 218)); say(d, 'CLUB', 'serif', 4, 24, 32, 37, (222, 222, 218)); say(d, 'rule one:', 'semi', 6, 46, 30, 52, (190, 190, 188)); say(d, 'pies', 'bold', 9, 55, 27, 63, (222, 222, 218)); oval(d, 18, 80, 11, 6, (176, 128, 70)); oval(d, 18, 77, 11, 5, (206, 160, 96))
pic('club', 640, 318, 36, 98, (24, 24, 28), club)
def card(im, d, w, h): say(d, 'LOST', 'bold', 6, 6, w - 6, 18, (60, 96, 90)); say(d, 'PROPERTY', 'bold', 4, 20, w - 4, 29, (60, 96, 90)); wrap(d, ['one sock', 'one nan', 'found: nan'], 'semi', 5, w - 5, 38, 7, (96, 104, 106), 5); box(d, 6, 78, w - 6, 90, (150, 176, 170))
pic('card', 678, 318, 40, 98, (214, 222, 222), card)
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
pic('stain', 0, 870, 256, 154, (140, 139, 131), streaks(0.75, 0.95, 0.42, 0)); pic('stain2', 258, 870, 160, 154, (166, 166, 160), streaks(0.8, 0.9, 0.5, 0)); pic('wall1', 420, 870, 210, 154, (178, 181, 182), streaks(0.5, 0.26, 0.07, 0, 0.9, 7))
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
