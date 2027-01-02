"""(OLD: most of these cars have gone. Do not run it: crests.py keeps the ones still used and puts the clubs' badges in the room.) ROCKET LEAGUE: everything written or patterned on everybody's 2nd, 3rd and 4th cars, on a sheet of its own (assets/salad/decals2.webp), so the first cars stay as they were baked and a match with none of
these in it never gets it.   python3 tools/salad/decals2.py   Where each is: decals2.json (tools/salad/garage.mjs sheet(2))"""
from pics import *
O = 255; L = []; WHITE, INK, RED, GOLD, CREAM = (255, 255, 255, O), (22, 22, 26, O), (206, 30, 36, O), (240, 180, 40, O), (255, 246, 226, O)
def pic(k, w, h, bg=(0, 0, 0, 0)):
    def f(fn): L.append((k, w, h, fn, bg)); return fn
    return f
def words(k, w, h, rows, bg=(0, 0, 0, 0), edge=None, r=6):      # rows: (what, font, y0, y1, colour)
    def f(d, im):
        if edge: d.rounded_rectangle((S, S, (w - 1) * S, (h - 1) * S), r * S, fill=bg, outline=edge, width=2 * S)
        for t, fo, a, b, c, *s in rows: say(d, t, fo, 5, a, w - 5, b, c, shadow=s[0] if s else None)
    L.append((k, w, h, f, (0, 0, 0, 0) if edge else bg))
def e(d, x, y, rx, ry, c, o=None, w=1): d.ellipse(((x - rx) * S, (y - ry) * S, (x + rx) * S, (y + ry) * S), fill=c, outline=o, width=w * S)
def p(d, P, c): d.polygon([(x * S, y * S) for x, y in P], fill=c)
def ln(d, P, c, w): d.line([(x * S, y * S) for x, y in P], fill=c, width=int(w * S), joint='curve')
def R(d, x0, y0, x1, y1, c): d.rectangle((x0 * S, y0 * S, x1 * S - 1, y1 * S - 1), fill=c)
def heart(d, x, y, r, c): d.polygon([(x * S + 16 * math.sin(t) ** 3 * r * S / 16, y * S - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * r * S / 16) for t in np.linspace(0, 2 * math.pi, 60)], fill=c)

words('ices', 192, 48, [("RONNIE'S ICES", 'blacki', 3, 45, (232, 60, 120, O), WHITE)]); words('mind', 144, 24, [('MIND THAT CONE', 'black', 2, 22, RED)])
@pic('lollies', 96, 64, (255, 252, 240, O))
def _(d, im):
    for i, (a, b) in enumerate((((255, 90, 60), (255, 200, 40)), ((90, 50, 30), (250, 240, 220)), ((250, 120, 180), (255, 255, 255)), ((60, 190, 120), (240, 250, 120)), ((60, 130, 255), (255, 60, 90)), ((250, 160, 30), (250, 90, 30)))): x, y = 6 + i % 3 * 30, 4 + i // 3 * 30; d.rounded_rectangle((x * S, y * S, (x + 13) * S, (y + 19) * S), 6 * S, fill=(*a, O)); R(d, x, y + 9, x + 13, y + 14, (*b, O)); R(d, x + 5, y + 19, x + 8, y + 25, (222, 184, 130, O)); R(d, x + 16, y + 8, x + 25, y + 11, (60, 60, 70, O))
words('greens', 192, 40, [("TOMMY'S GREENS", 'serif', 3, 37, CREAM)]); words('five', 96, 32, [('5 A DAY', 'black', 3, 29, INK)], GOLD); words('older', 208, 40, [('A DAY OLDER', 'roundi', 2, 38, (190, 40, 96, O))]); words('mine', 96, 44, [('MINE', 'black', 5, 39, (60, 34, 6, O))], (236, 178, 60, O), (120, 76, 14, O))
@pic('swirl', 256, 28, (250, 244, 226, O))
def _(d, im): c = (206, 34, 30, O); R(d, 0, 0, 256, 3, c); R(d, 0, 25, 256, 28, c); [ln(d, [(x + 2, 22), (x + 2, 7), (x + 24, 7), (x + 24, 18), (x + 11, 18), (x + 11, 12), (x + 17, 12)], c, 3) for x in range(2, 256, 32)]
words('wrong', 56, 72, [('TABLE 9', 'mono', 4, 15, INK), ('1 NOODLES', 'mono', 20, 31, INK), ('NO PRAWNS', 'mono', 34, 45, INK), ('WRONG', 'black', 50, 68, RED)], (252, 252, 246, O))
@pic('chester', 56, 56)
def _(d, im): e(d, 28, 28, 27, 27, (242, 186, 60, O), (150, 96, 16, O), 2); say(d, 'CHESTER', 'black', 6, 20, 50, 36, (70, 40, 8, O))
@pic('whey', 256, 104, (24, 25, 30, O))
def _(d, im): R(d, 0, 0, 256, 8, (229, 57, 53, O)); R(d, 0, 96, 256, 104, (229, 57, 53, O)); say(d, 'WHEY', 'blacki', 10, 12, 246, 56, WHITE); say(d, 'TOO MUCH', 'blacki', 10, 56, 170, 78, (240, 190, 50, O), align='l'); say(d, 'LEGS SOLD SEPARATELY', 'bold', 10, 81, 246, 93, (210, 214, 224, O), align='l')
@pic('oioi', 128, 32)
def _(d, im): d.rounded_rectangle((S, S, 127 * S, 31 * S), 4 * S, fill=(255, 206, 20, O), outline=(20, 20, 20, O), width=2 * S); say(d, 'OI OI', 'black', 12, 5, 116, 27, (12, 12, 12, O))
@pic('flowers', 208, 64)
def _(d, im): say(d, "HARRY'S", 'serifi', 30, 2, 178, 32, (216, 27, 96, O)); say(d, 'FLOWERS', 'serif', 30, 32, 178, 62, (216, 27, 96, O)); heart(d, 15, 32, 12, (216, 27, 96, O)); heart(d, 193, 32, 12, (216, 27, 96, O))
@pic('call', 128, 56)
def _(d, im): d.rounded_rectangle((0, 0, 128 * S, 56 * S), 20 * S, fill=(120, 108, 90, 90)); say(d, 'CALL ME x', 'roundi', 10, 10, 118, 46, (252, 252, 250, O))
@pic('seven', 48, 48)
def _(d, im): e(d, 24, 24, 23, 23, WHITE, (20, 60, 140, O), 3); say(d, '7', 'black', 12, 8, 36, 40, (20, 60, 140, O))
words('fortwo', 64, 44, [('TABLE', 'serif', 4, 18, (150, 20, 40, O)), ('FOR 2', 'serif', 20, 40, (150, 20, 40, O))], CREAM, (190, 150, 90, O), 3)
@pic('gingham', 96, 96, (255, 250, 244, O))
def _(d, im): a = Image.new('RGBA', im.size, (0, 0, 0, 0)); q = ImageDraw.Draw(a); [R(q, i * 24, 0, i * 24 + 12, 96, (206, 30, 46, 130)) for i in range(4)]; im.alpha_composite(a); a = Image.new('RGBA', im.size, (0, 0, 0, 0)); q = ImageDraw.Draw(a); [R(q, 0, i * 24, 96, i * 24 + 12, (206, 30, 46, 130)) for i in range(4)]; im.alpha_composite(a)
words('orders', 160, 32, [('LAST ORDERS', 'serif', 4, 28, (250, 214, 120, O))], (30, 60, 40, O), (230, 180, 70, O), 4)
@pic('clip', 48, 48)
def _(d, im): e(d, 24, 24, 23, 23, (170, 30, 34, O), (240, 200, 90, O), 3); say(d, 'JUST', 'black', 9, 12, 39, 23, WHITE); say(d, 'ONE', 'black', 9, 25, 39, 37, WHITE)
words('retn', 96, 40, [('RETURN', 'black', 3, 20, WHITE), ('ME', 'black', 21, 37, (255, 220, 60, O))], (30, 99, 200, O)); words('scrum', 160, 44, [('NOAH 80', 'blacki', 4, 40, (255, 244, 224, O))]); words('toes', 176, 32, [('MIND YOUR TOES', 'black', 4, 28, INK)], (250, 190, 40, O)); words('fragile', 160, 44, [('FRAGILE', 'black', 3, 41, RED)])
@pic('ways', 56, 48)
def _(d, im): [(p(d, [(x, 4), (x + 11, 18), (x + 4, 18), (x + 4, 36), (x - 4, 36), (x - 4, 18), (x - 11, 18)], INK)) for x in (14, 42)]; R(d, 2, 40, 54, 44, INK)
@pic('tape', 256, 24, (236, 222, 180, O))
def _(d, im): [say(d, 'OPEN ON CAMERA', 'black', x, 5, x + 122, 19, RED) for x in (3, 131)]
@pic('rec', 72, 48, (12, 14, 20, O))
def _(d, im): R(d, 3, 3, 69, 45, (70, 120, 190, O)); R(d, 3, 30, 69, 45, (70, 140, 70, O)); e(d, 36, 22, 8, 9, (236, 190, 150, O)); R(d, 24, 32, 48, 45, (120, 70, 200, O)); e(d, 10, 10, 3, 3, (255, 40, 40, O)); say(d, 'REC', 'black', 15, 6, 34, 14, WHITE)
words('sec', 176, 32, [('SECURITY', 'black', 3, 29, (26, 63, 158, O))]); words('cctv', 128, 28, [('SMILE. POSTED', 'bold', 4, 24, WHITE)], (26, 63, 158, O))
@pic('cloth', 96, 96, (34, 32, 34, O))
def _(d, im): [[R(d, x * 4 + (y % 2) * 2, y * 4, x * 4 + 2 + (y % 2) * 2, y * 4 + 2, ((150, 140, 116, O), (96, 90, 78, O))[(x + y) % 2]) for x in range(24)] for y in range(24)]
@pic('knobs', 224, 28, (222, 186, 96, O))
def _(d, im): [(e(d, x, 13, 8, 8, INK), ln(d, [(x, 13), (x + 5, 8)], WHITE, 2)) for x in range(14, 130, 20)]; say(d, 'GOES TO 11', 'black', 134, 7, 220, 21, INK)
@pic('keys', 256, 32, (250, 248, 240, O))
def _(d, im): [R(d, x * 8 - 0.5, 0, x * 8 + 0.5, 32, (90, 90, 96, O)) for x in range(33)]; [R(d, x * 8 + 5.5, 0, x * 8 + 10.5, 20, INK) for x in range(32) if x % 7 not in (2, 6)]
words('champs', 224, 36, [('CHAMPIONS AGAIN', 'black', 3, 33, (255, 220, 80, O))]); words('every', 176, 24, [('EVERY STREET. TWICE', 'bold', 3, 21, (255, 206, 40, O))], (14, 14, 16, O))
@pic('topban', 64, 44)
def _(d, im): e(d, 32, 22, 31, 21, (28, 90, 200, O), WHITE, 2); say(d, 'TOP', 'black', 14, 7, 50, 19, WHITE); say(d, 'BANANA', 'black', 7, 21, 57, 34, (255, 220, 40, O))
words('goon', 160, 40, [('GO ON THEN,', 'black', 3, 19, INK), ('OVERTAKE', 'black', 20, 37, RED)], WHITE)
@pic('bucket', 256, 96, WHITE)
def _(d, im): [R(d, i * 32, 0, i * 32 + 16, 96, (216, 31, 42, O)) for i in range(8)]
@pic('pieces', 96, 64)
def _(d, im): e(d, 48, 32, 47, 31, WHITE, (216, 31, 42, O), 3); say(d, '14', 'black', 26, 6, 70, 38, (216, 31, 42, O)); say(d, 'PIECES', 'black', 18, 40, 78, 54, INK)
@pic('ports', 192, 14)
def _(d, im): [d.rounded_rectangle((x * S, 2 * S, (x + 6) * S, 12 * S), 2 * S, fill=(30, 50, 84, O)) for x in range(3, 190, 11)]
@pic('scales', 96, 96, (232, 144, 42, O))
def _(d, im): [[e(d, x * 12 + (y % 2) * 6, y * 8, 7, 8, ((246, 176, 76, O), (236, 150, 48, O), (224, 128, 30, O))[(x * 7 + y * 3) % 3], (176, 92, 18, O), 1) for x in range(-1, 10)] for y in range(13, -2, -1)]
words('near', 176, 28, [('NEARLY THERE', 'serifi', 3, 25, (122, 90, 58, O))]); words('sunday', 144, 32, [('SUNDAY LEAGUE', 'blacki', 3, 29, WHITE)])
@pic('tatt', 128, 64)
def _(d, im): [p(d, [(x, 64), (x + 6, 30 - k % 3 * 9), (x + 11, 44), (x + 18, 14 + k % 2 * 14), (x + 24, 64)], c) for c, o in (((224, 72, 42, O), 0), ((255, 190, 50, O), 9)) for k, x in enumerate(range(-6 + o, 128, 20))]
@pic('one', 56, 56)
def _(d, im): e(d, 28, 28, 27, 27, WHITE); say(d, '1', 'blacki', 14, 9, 40, 47, (11, 47, 158, O))
words('retail', 192, 24, [('RETAIL PARK RACING', 'blacki', 2, 22, WHITE)]); words('honours', 160, 28, [('HONOURS', 'serif', 3, 25, (250, 210, 110, O))]); words('fifth', 48, 28, [('5TH', 'black', 4, 24, (70, 40, 8, O))], GOLD)
@pic('batten', 256, 48, (232, 240, 60, O))
def _(d, im): [R(d, x * 32, y * 24, x * 32 + 32, y * 24 + 24, (30, 140, 66, O)) for x in range(8) for y in range(2) if (x + y) % 2]
words('ambu', 176, 28, [('AMBULANCE', 'black', 3, 25, (24, 120, 56, O))])
@pic('ambur', 176, 28)
def _(d, im): t = Image.new('RGBA', im.size, (0, 0, 0, 0)); say(ImageDraw.Draw(t), 'AMBULANCE', 'black', 4, 3, 172, 25, (24, 120, 56, O)); im.paste(t.transpose(Image.FLIP_LEFT_RIGHT))
@pic('towel', 72, 72, (250, 250, 246, O))
def _(d, im): [R(d, x, 0, x + 3, 72, (40, 90, 180, O)) for x in (4, 11, 58, 65)]; say(d, 'FULL', 'black', 17, 14, 55, 32, (40, 90, 180, O)); say(d, 'ENGLISH', 'black', 17, 36, 55, 50, (40, 90, 180, O))
@pic('dials', 192, 24, (34, 36, 42, O))
def _(d, im): [(e(d, x, 12, 8, 8, (214, 218, 224, O)), ln(d, [(x, 12), (x, 5)], RED, 2)) for x in (14, 38, 62, 130, 154, 178)]; R(d, 80, 4, 112, 20, (10, 30, 16, O)); say(d, '10:30', 'mono', 82, 6, 110, 18, (90, 255, 120, O))
@pic('carpet', 128, 192, (150, 26, 52, O))
def _(d, im):
    for i, c in enumerate(((230, 177, 58, O), (24, 40, 92, O), (240, 220, 170, O), (150, 26, 52, O))): R(d, 4 + i * 4, 4 + i * 4, 124 - i * 4, 188 - i * 4, c)
    [p(d, [(64, 96 - r * 1.35), (64 + r * 0.8, 96), (64, 96 + r * 1.35), (64 - r * 0.8, 96)], c) for r, c in ((52, (230, 177, 58, O)), (45, (24, 40, 92, O)), (33, (240, 220, 170, O)), (26, (176, 34, 60, O)), (12, (230, 177, 58, O)))]
    for sx in (1, -1):
        for sy in (1, -1): x, y = 64 + sx * 36, 96 + sy * 66; [e(d, x, y, r, r, c) for r, c in ((9, (230, 177, 58, O)), (6, (24, 40, 92, O)), (3, (240, 220, 170, O)))]; [e(d, 64 + sx * 38, 96 + sy * k, 3, 3, (240, 220, 170, O)) for k in (12, 28, 44)]
@pic('wet', 64, 88, (255, 210, 26, O))
def _(d, im): say(d, 'WET', 'black', 8, 4, 56, 22, INK); say(d, 'FLOOR', 'black', 8, 68, 56, 84, INK); e(d, 40, 31, 5, 5, INK); ln(d, [(37, 37), (27, 48), (40, 52), (50, 44)], INK, 5); ln(d, [(27, 48), (16, 58)], INK, 5); ln(d, [(35, 40), (22, 34)], INK, 4); ln(d, [(12, 62), (52, 62)], INK, 2)
words('aisle', 176, 32, [('CLEAN UP, AISLE 4', 'black', 4, 28, INK)]); words('prep', 144, 28, [('BE PREPARED', 'serif', 3, 25, (240, 226, 184, O))])
@pic('badges', 96, 28)
def _(d, im): [(e(d, 12 + i * 24, 14, 11, 11, c, (240, 226, 184, O), 2), e(d, 12 + i * 24, 14, 5, 5, (255, 240, 190, O))) for i, c in enumerate(((200, 40, 40, O), (40, 90, 190, O), (230, 160, 30, O), (90, 50, 130, O)))]
@pic('worms', 64, 40)
def _(d, im): e(d, 32, 20, 31, 19, (250, 240, 200, O), (30, 110, 40, O), 2); say(d, 'ONE WORM', 'black', 9, 7, 55, 19, (30, 110, 40, O)); say(d, 'NO REFUNDS', 'bold', 9, 21, 55, 31, INK)
words('meals', 160, 28, [('ONE FOR THE ROAD', 'black', 3, 25, (255, 214, 60, O))]); words('snooze', 128, 32, [('DO NOT DISTURB', 'black', 4, 28, RED)], WHITE, RED, 4)

@pic('duvet', 160, 64, (52, 74, 168, O))
def _(d, im):
    for i in range(24): x, y = 10 + i % 8 * 20 + (i // 8 % 2) * 10, 11 + i // 8 * 21; r = 7; p(d, [(x + (r if k % 2 == 0 else r * 0.42) * math.sin(k * math.pi / 5), y - (r if k % 2 == 0 else r * 0.42) * math.cos(k * math.pi / 5)) for k in range(10)], (255, 214, 82, O))

# (added since: put in where there's room once the rest are where they've always been, or every car there is would have to be baked again)
OLD = len(L)
@pic('mayer', 128, 88, (245, 176, 18, O))
def _(d, im):
    d.rounded_rectangle((S, S, 127 * S, 87 * S), 16 * S, fill=(196, 22, 30, O)); d.rounded_rectangle((6 * S, 6 * S, 122 * S, 82 * S), 12 * S, fill=(255, 212, 60, O)); d.rounded_rectangle((11 * S, 11 * S, 117 * S, 77 * S), 8 * S, fill=(24, 48, 130, O)); d.rounded_rectangle((13 * S, 13 * S, 115 * S, 75 * S), 7 * S, fill=(196, 22, 30, O))
    say(d, 'Oliver', 'serifi', 17, 15, 111, 45, WHITE); say(d, 'Mayer', 'serifi', 17, 44, 111, 75, WHITE)

# (Lewis's four, 2027-01-01: the badges on them, drawn here)
def bat(k, x, y, w, h): return [(x + a * w, y + b * h) for a, b in [(-0.5, -0.30), (-0.30, -0.42), (-0.16, -0.40), (-0.13, -0.16), (-0.055, -0.14), (-0.045, -0.40), (-0.015, -0.28), (0.015, -0.28), (0.045, -0.40), (0.055, -0.14), (0.13, -0.16), (0.16, -0.40), (0.30, -0.42), (0.5, -0.30), (0.40, -0.02), (0.36, 0.20), (0.24, 0.10), (0.13, 0.22), (0.0, 0.48), (-0.13, 0.22), (-0.24, 0.10), (-0.36, 0.20), (-0.40, -0.02)]]
@pic('bat', 64, 40)
def _(d, im): p(d, bat(0, 32, 20, 62, 38), (226, 229, 234, O))
@pic('bmw', 48, 48)
def _(d, im):
    e(d, 24, 24, 23.5, 23.5, (226, 229, 234, O)); e(d, 24, 24, 22, 22, (12, 13, 16, O)); e(d, 24, 24, 13.6, 13.6, (226, 229, 234, O)); b = (30, 120, 205, O)
    for a in (180, 0): d.pieslice((11.5 * S, 11.5 * S, 36.5 * S, 36.5 * S), a, a + 90, fill=b)
    for a in (270, 90): d.pieslice((11.5 * S, 11.5 * S, 36.5 * S, 36.5 * S), a, a + 90, fill=WHITE)
    for t, x in (('B', 9.5), ('M', 24), ('W', 38.5)): say(d, t, 'bold', x - 4, 3.0 if t == 'M' else 6.5, x + 4, 9.6 if t == 'M' else 13, WHITE)
@pic('mpower', 56, 20)
def _(d, im): [p(d, [(4 + i * 7, 18), (11 + i * 7, 18), (17 + i * 7, 2), (10 + i * 7, 2)], c) for i, c in enumerate(((70, 170, 230, O), (24, 50, 130, O), (220, 40, 44, O)))]; p(d, [(25, 18), (31, 2), (37, 2), (39, 10), (45, 2), (52, 2), (46, 18), (41, 18), (44, 9), (38, 16), (35, 16), (33.5, 9), (30, 18)], (232, 234, 238, O))
@pic('gt3', 192, 32)
def _(d, im): k = (14, 14, 16, O); p(d, [(0, 10), (62, 10), (58, 20), (0, 20)], k); say(d, 'GT3', 'blacki', 64, 2, 118, 30, k); p(d, [(124, 10), (192, 10), (192, 20), (120, 20)], k)
@pic('crest', 40, 48)
def _(d, im):
    g, r, k = (226, 178, 62, O), (190, 26, 34, O), (20, 18, 18, O); sh = lambda m: [(1 + m, 5 + m), (20, 1 + m), (39 - m, 5 + m), (38 - m, 30), (20, 47 - m), (2 + m, 30)]; p(d, sh(0), (120, 84, 20, O)); p(d, sh(1.5), g)
    for i in range(3): R(d, 21, 9 + i * 3.4, 36, 10.7 + i * 3.4, r if i % 2 == 0 else k); R(d, 5, 27 + i * 3.4, 19, 28.7 + i * 3.4, r if i % 2 == 0 else k)
    p(d, [(13, 15), (27, 15), (26, 28), (20, 33), (14, 28)], (246, 206, 92, O)); ln(d, [(17, 29), (18, 23), (17, 18), (20, 17), (22, 20), (20, 24), (23, 29)], k, 2.2)

# (Ronnie's F40, the same day: the yellow shield on its wings, drawn here)
@pic('ferrari', 48, 64)
def _(d, im):
    sh = lambda m: [(1 + m, 3 + m), (24, 0.5 + m), (47 - m, 3 + m), (47 - m, 26), (41 - m * 0.8, 44), (24, 63.5 - m * 1.3), (7 + m * 0.8, 44), (1 + m, 26)]; p(d, sh(0), (16, 14, 12, O)); p(d, sh(1.6), (255, 214, 22, O))
    for i, c in enumerate(((20, 130, 66, O), WHITE, (214, 24, 30, O))): R(d, 4, 4.6 + i * 2.2, 44, 6.8 + i * 2.2, c)
    h = [(0.35, 0.02), (0.52, 0.00), (0.62, 0.10), (0.60, 0.22), (0.80, 0.12), (0.86, 0.20), (0.70, 0.32), (0.66, 0.42), (0.84, 0.46), (0.82, 0.54), (0.62, 0.52), (0.50, 0.62), (0.62, 0.72), (0.56, 0.98), (0.42, 0.98), (0.46, 0.78), (0.30, 0.68), (0.16, 0.80), (0.06, 0.76), (0.20, 0.58), (0.10, 0.44), (0.00, 0.30), (0.06, 0.16), (0.14, 0.34), (0.26, 0.42), (0.36, 0.30)]
    p(d, [(24 + (0.45 - a) * 31, 13 + b * 37) for a, b in h], (14, 12, 12, O))

T = Sheet(1024, 512, 'RGBA', (0, 0, 0, 0)); top = [0] * 1024      # (each one as high up as it'll go, the tallest first)
for k, w, h, fn, bg in sorted(L[:OLD], key=lambda q: (-q[2], -q[1])) + L[OLD:]:
    y, x = min((max(top[x:x + w + 2]), x) for x in range(0, 1024 - w + 1, 2)); assert y + h <= T.h, (k, 'no room'); im = new(w, h, bg, 'RGBA'); fn(ImageDraw.Draw(im), im); T.put(k, im, x, y); top[x:x + w + 2] = [y + h + 2] * len(top[x:x + w + 2])
print(len(L), 'pictures, down to', max(top)); T.save('decals2', 86)
