#!/usr/bin/env python3
"""What's printed on the cars: assets/salad/decals.webp (seen through where there's nothing). Then tools/salad/cars.mjs.   python3 tools/salad/decals.py"""
from pics import *
T = Sheet(1024, 512, 'RGBA', (0, 0, 0, 0)); O = 255
def pic(k, w, h, x, y, f, bg=(0, 0, 0, 0)): im = new(w, h, bg, 'RGBA'); f(ImageDraw.Draw(im), im); T.put(k, im, x, y)
def heart(d, x, y, r, c): d.polygon([(x * S + 16 * math.sin(t) ** 3 * r * S / 16, y * S - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * r * S / 16) for t in np.linspace(0, 2 * math.pi, 60)], fill=c)
def ripe(d, im): d.ellipse((2 * S, 2 * S, 126 * S, 126 * S), fill=(250, 246, 226, 255), outline=(30, 120, 50, 255), width=6 * S); say(d, 'RONNIE\'S', 'black', 22, 26, 106, 46, (200, 30, 30, 255)); say(d, 'NO THANKS', 'black', 14, 50, 114, 72, (24, 100, 44, 255)); say(d, '1 OF 5 A DAY', 'bold', 26, 78, 102, 92, (24, 100, 44, 255))
pic('ripe', 128, 128, 0, 0, ripe)
# (a plate, only Lewis's: OI OI)
def oioi(d, im): d.rounded_rectangle((1 * S, 1 * S, 127 * S, 31 * S), 4 * S, fill=(255, 206, 20, O), outline=(20, 20, 20, O), width=2 * S); say(d, 'OI OI', 'black', 12, 5, 116, 27, (12, 12, 12, O))
pic('oioi', 128, 32, 128, 0, oioi)
def haz(d, im): d.rectangle((0, 0, 128 * S, 32 * S), fill=(250, 180, 10, O)); [d.polygon([(x * S, 32 * S), ((x + 11) * S, 32 * S), ((x + 27) * S, 0), ((x + 16) * S, 0)], fill=(18, 18, 18, O)) for x in range(-32, 140, 22)]
pic('haz', 128, 32, 128, 32, haz)
def taxi(d, im): d.rectangle((0, 0, 128 * S, 40 * S), fill=(255, 186, 20, O)); say(d, 'TAXI', 'black', 10, 5, 118, 35, (20, 16, 6, O))
pic('taxi', 128, 40, 128, 64, taxi)
def check(d, im): [d.rectangle((x * 8 * S, y * 8 * S, (x * 8 + 8) * S, (y * 8 + 8) * S), fill=(245, 240, 220, O)) for x in range(16) for y in range(3) if (x + y) % 2]
pic('check', 128, 24, 128, 104, check)
def kebab(d, im): say(d, "RONNIE'S", 'blacki', 10, 3, 246, 36, (255, 236, 60, O), shadow=(90, 0, 0, O)); say(d, 'KEBABS', 'black', 10, 38, 246, 78, (255, 255, 255, O), shadow=(90, 0, 0, O)); [d.line((x0 * S, 84 * S, (x0 + 100) * S, 84 * S), fill=(255, 236, 60, O), width=4 * S) for x0 in (20, 136)]
pic('kebab', 256, 90, 256, 0, kebab, (198, 40, 40, 255))
def extra(d, im): say(d, 'EXTRA CHILLI', 'black', 4, 2, 188, 30, (198, 40, 40, O))
pic('extra', 192, 32, 256, 92, extra)
def his(d, im): say(d, "TOMMY'S", 'black', 4, 2, 188, 34, (30, 30, 34, O)); say(d, 'NOT YOURS', 'bold', 20, 38, 172, 60, (200, 30, 30, O))
pic('his', 192, 64, 512, 0, his)
def hands(d, im): say(d, 'HANDS OFF', 'blacki', 2, 2, 158, 30, (30, 30, 34, O))
pic('hands', 160, 32, 512, 64, hands)
def flower(d, im):
    for a in range(6): x, y = 32 + math.cos(a * math.pi / 3) * 17, 32 + math.sin(a * math.pi / 3) * 17; d.ellipse(((x - 12) * S, (y - 12) * S, (x + 12) * S, (y + 12) * S), fill=(255, 255, 255, O))
    d.ellipse((22 * S, 22 * S, 42 * S, 42 * S), fill=(255, 200, 40, O))
pic('flower', 64, 64, 704, 0, flower)
def love(d, im): heart(d, 32, 30, 28, (255, 255, 255, O)); heart(d, 32, 30, 22, (216, 27, 96, O))
pic('love', 64, 64, 768, 0, love)
def taken(d, im): say(d, 'JUST MATCHED', 'roundi', 4, 2, 188, 40, (255, 255, 255, O)); say(d, 'again', 'roundi', 60, 38, 132, 62, (255, 209, 220, O))
pic('taken', 192, 64, 832, 0, taken)
def best(d, im):
    d.ellipse((3 * S, 3 * S, 125 * S, 125 * S), outline=(60, 26, 8, O), width=4 * S); say(d, 'OYSTERFLEET', 'serif', 18, 30, 110, 50, (60, 26, 8, O)); say(d, 'BEST', 'serif', 30, 50, 98, 82, (60, 26, 8, O)); say(d, 'just the one', 'serifi', 26, 86, 102, 102, (60, 26, 8, O))
pic('best', 128, 128, 0, 128, best)
def demo(d, im): say(d, 'NOAH', 'black', 6, 2, 186, 38, (24, 24, 24, O)); say(d, 'DEMOLITION', 'black', 6, 40, 186, 62, (24, 24, 24, O))
pic('demo', 192, 64, 128, 128, demo)
def link(d, im): say(d, 'LINK IN BIO', 'black', 4, 3, 188, 29, (120, 70, 220, O))
pic('link', 192, 32, 128, 192, link)
def live(d, im): d.rounded_rectangle((1 * S, 1 * S, 95 * S, 31 * S), 8 * S, fill=(232, 26, 62, O)); d.ellipse((9 * S, 10 * S, 21 * S, 22 * S), fill=(255, 255, 255, O)); say(d, 'LIVE', 'black', 28, 6, 88, 26, (255, 255, 255, O))
pic('live', 96, 32, 128, 224, live)
def bin_(d, im): say(d, 'NO HOT ASHES', 'black', 6, 4, 186, 30, (240, 246, 236, O)); say(d, 'NO REQUESTS', 'black', 6, 34, 186, 60, (190, 255, 90, O))
pic('bin', 192, 64, 320, 128, bin_)
def loop(d, im):      # three arrows chasing each other round
    for k in range(3):
        a = k * 2 * math.pi / 3 - 0.35; d.arc((10 * S, 10 * S, 54 * S, 54 * S), math.degrees(a), math.degrees(a) + 82, fill=(240, 246, 236, O), width=8 * S); e = a + math.radians(84); x, y = 32 + math.cos(e) * 18, 32 + math.sin(e) * 18; t = e + math.pi / 2; d.polygon([((x + math.cos(t) * 11) * S, (y + math.sin(t) * 11) * S), ((x + math.cos(e) * 10) * S, (y + math.sin(e) * 10) * S), ((x - math.cos(e) * 10) * S, (y - math.sin(e) * 10) * S)], fill=(240, 246, 236, O))
pic('loop', 64, 64, 512, 128, loop)
def onemore(d, im): say(d, 'JUST THE ONE MORE', 'serif', 4, 3, 252, 37, (10, 56, 32, O))
pic('onemore', 256, 40, 576, 128, onemore)
def round_(d, im): say(d, 'VIA THE PUB', 'serifi', 4, 3, 156, 29, (245, 240, 220, O))
pic('via', 160, 32, 576, 168, round_)
def pmax(d, im): say(d, 'PEPSI', 'blacki', 6, 3, 158, 60, (255, 255, 255, O)); say(d, 'MAX', 'blacki', 164, 3, 250, 60, (90, 190, 255, O))
pic('pmax', 256, 64, 0, 256, pmax)
def globe(d, im):
    d.ellipse((2 * S, 2 * S, 94 * S, 94 * S), fill=(255, 255, 255, O)); d.pieslice((6 * S, 6 * S, 90 * S, 90 * S), 180, 360, fill=(214, 24, 44, O)); d.pieslice((6 * S, 6 * S, 90 * S, 90 * S), 0, 180, fill=(14, 80, 200, O)); d.line([((2 + i * 0.92) * S, (48 + math.sin(i / 100 * 2 * math.pi) * 8) * S) for i in range(101)], fill=(255, 255, 255, O), width=13 * S)
pic('globe', 96, 96, 0, 324, globe)
def boat(d, im): say(d, 'DRY DOCK', 'serif', 4, 3, 156, 33, (21, 70, 140, O))
pic('boat', 160, 36, 352, 192, boat)
def carp(d, im): d.ellipse((8 * S, 8 * S, 70 * S, 40 * S), fill=(255, 150, 40, O)); d.polygon([(62 * S, 24 * S), (92 * S, 6 * S), (92 * S, 42 * S)], fill=(255, 150, 40, O)); d.polygon([(30 * S, 10 * S), (56 * S, 10 * S), (46 * S, 0)], fill=(236, 120, 20, O)); d.ellipse((18 * S, 17 * S, 26 * S, 25 * S), fill=(255, 255, 255, O)); d.ellipse((20 * S, 19 * S, 24 * S, 23 * S), fill=(10, 10, 10, O)); [d.arc(((34 + i * 9) * S, 14 * S, (44 + i * 9) * S, 34 * S), 90, 270, fill=(210, 100, 14, O), width=2 * S) for i in range(3)]
pic('carp', 96, 48, 352, 232, carp)
def tats(d, im):      # a sleeve's worth, down the side of a car: blades, curling, each fat in its middle and sharp at both ends
    c = (255, 255, 255, O)
    def blade(x0, y0, x1, y1, bend, w):
        n = 30; P, Q = [], []; dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy); nx, ny = -dy / l, dx / l
        for i in range(n + 1): t = i / n; b = math.sin(math.pi * t) * bend; k = w * math.sin(math.pi * t ** 0.8) ** 1.2 / 2; x, y = x0 + dx * t + nx * b, y0 + dy * t + ny * b; P.append(((x + nx * k) * S, (y + ny * k) * S)); Q.append(((x - nx * k) * S, (y - ny * k) * S))
        d.polygon(P + Q[::-1], fill=c)
    for s, o in ((1, 128), (-1, 128)):
        for a in ((14, 32, 118, 20, -13, 11), (30, 44, 122, 52, 12, 10), (24, 30, 66, 6, -8, 8), (60, 34, 104, 60, 10, 8), (74, 24, 112, 4, -8, 7), (40, 46, 16, 60, 7, 7), (92, 36, 124, 34, 5, 7)): blade(o + s * a[0], a[1], o + s * a[2], a[3], s * a[4], a[5])
    heart(d, 128, 33, 13, c); say(d, 'MUM', 'black', 119, 27, 137, 37, (10, 61, 189, O))
pic('tats', 256, 64, 576, 200, tats)
def bigA(d, im): say(d, 'A', 'blacki', 4, 4, 60, 60, (255, 255, 255, O))
pic('bigA', 64, 64, 832, 64, bigA)
def knee(d, im): say(d, "THE KNEE'S FINE", 'black', 4, 3, 188, 27, (255, 255, 255, O))
pic('knee', 192, 30, 832, 128, knee)
def tartan(d, im):
    d.rectangle((0, 0, 64 * S, 64 * S), fill=(24, 70, 50, O))
    for a, w, c in ((8, 14, (150, 24, 30)), (40, 14, (150, 24, 30)), (28, 3, (240, 210, 90)), (60, 3, (240, 210, 90)), (14, 2, (240, 240, 230)), (46, 2, (240, 240, 230))):
        for v in (0, 1): e = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(e).rectangle(((a * S, 0, (a + w) * S, 64 * S) if v else (0, a * S, 64 * S, (a + w) * S)), fill=(*c, 190)); im.alpha_composite(e)
pic('tartan', 64, 64, 896, 64, tartan)
def plaster(d, im): d.rounded_rectangle((2 * S, 6 * S, 62 * S, 26 * S), 10 * S, fill=(238, 180, 130, O)); d.rectangle((22 * S, 6 * S, 42 * S, 26 * S), fill=(252, 222, 190, O))
pic('plaster', 64, 32, 960, 64, plaster)
def grafts(d, im): say(d, '4,000 GRAFTS', 'black', 4, 3, 188, 33, (93, 50, 30, O))
pic('grafts', 192, 36, 832, 160, grafts)
def limo(d, im): say(d, 'BEST IN IRELAND', 'black', 4, 3, 220, 29, (255, 255, 240, O))
pic('limo', 224, 32, 576, 264, limo)
def hire(d, im): say(d, 'EXCESS APPLIES', 'bold', 4, 3, 188, 27, (40, 44, 52, O))
pic('hire', 192, 30, 832, 200, hire)

# ---- what comes out of the back of them (js/salad/trail.js): sixteen little pictures in a row along the bottom, in KIND's order
def blob(im, L, c, blur=5):      # soft puffs: (x, y, r) each
    m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m); [q.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=int(a)) for x, y, r, a in L]; m = m.filter(ImageFilter.GaussianBlur(blur * S)); g = Image.new('RGBA', im.size, (*c, 0)); g.putalpha(m); im.alpha_composite(g)
def t_smoke(d, im): blob(im, [(26, 34, 15, 210), (39, 28, 13, 210), (36, 40, 12, 190)], (214, 214, 220), 4)
def t_chilli(d, im):
    P = [(16 + t * 36, 40 - math.sin(t * 2.4) * 15 + t * 12) for t in np.linspace(0, 1, 30)]; [d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=(226, 24, 14, O)) for i, (x, y) in enumerate(P) for r in [1.2 + 8 * math.sin(math.pi * min(1, (i + 4) / 33)) ** 0.8 * (1 - i / 42)]]; d.line([(16 * S, 38 * S), (9 * S, 29 * S)], fill=(60, 150, 40, O), width=5 * S); d.ellipse((12 * S, 32 * S, 24 * S, 44 * S), fill=(60, 150, 40, O)); d.line([(x * S, (y - 4) * S) for x, y in P[7:17]], fill=(255, 130, 110, O), width=2 * S)
def t_petal(d, im): d.polygon([((32 + math.sin(t) * 17 * (0.7 + 0.3 * math.cos(t))) * S, (32 - math.cos(t) * 24) * S) for t in np.linspace(0, 2 * math.pi, 50)], fill=(255, 150, 200, O)); d.line((32 * S, 14 * S, 32 * S, 52 * S), fill=(255, 205, 226, O), width=3 * S)
def t_gold(d, im): d.ellipse((8 * S, 8 * S, 56 * S, 56 * S), fill=(214, 150, 26, O)); d.ellipse((13 * S, 13 * S, 51 * S, 51 * S), fill=(255, 214, 84, O)); d.ellipse((25 * S, 25 * S, 39 * S, 39 * S), fill=(150, 98, 12, O)); d.arc((17 * S, 17 * S, 47 * S, 47 * S), 200, 280, fill=(255, 250, 214, O), width=4 * S)
def t_heart(d, im): heart(d, 32, 30, 26, (255, 40, 92, O)); d.ellipse((17 * S, 14 * S, 27 * S, 24 * S), fill=(255, 176, 196, O))
def t_froth(d, im): [(d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=(255, 246, 222, O), outline=(232, 206, 156, O), width=S)) for x, y, r in ((22, 38, 13), (42, 38, 14), (32, 24, 14), (32, 44, 11), (47, 24, 6), (15, 22, 5))]
def t_dust(d, im): blob(im, [(24, 34, 15, 190), (40, 30, 14, 190), (34, 42, 11, 170)], (214, 166, 108), 4); [d.rectangle((x * S, y * S, (x + w) * S, (y + w * 0.7) * S), fill=(176, 74, 44, O)) for x, y, w in ((16, 22, 9), (38, 40, 11), (42, 16, 7))]
def t_like(d, im): d.rounded_rectangle((6 * S, 10 * S, 58 * S, 46 * S), 12 * S, fill=(255, 54, 96, O)); d.polygon([(24 * S, 44 * S), (40 * S, 44 * S), (32 * S, 56 * S)], fill=(255, 54, 96, O)); heart(d, 32, 28, 13, (255, 255, 255, O))
def t_note(d, im): c = (190, 255, 90, O); d.ellipse((10 * S, 40 * S, 28 * S, 54 * S), fill=c); d.ellipse((36 * S, 34 * S, 54 * S, 48 * S), fill=c); d.line((26 * S, 46 * S, 26 * S, 14 * S), fill=c, width=5 * S); d.line((52 * S, 40 * S, 52 * S, 8 * S), fill=c, width=5 * S); d.polygon([(24 * S, 12 * S), (54 * S, 6 * S), (54 * S, 17 * S), (24 * S, 23 * S)], fill=c)
def t_clover(d, im): [heart(d, 32 + math.cos(a) * 13, 28 + math.sin(a) * 13, 12, (66, 190, 74, O)) for k, a in enumerate((-math.pi / 2, math.pi / 6, math.pi * 5 / 6))]; d.line([(32 * S, 32 * S), (34 * S, 46 * S), (40 * S, 57 * S)], fill=(40, 140, 52, O), width=5 * S)
def ringy(d, x, y, r, c, a=70): d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=(*c, a), outline=(*c, O), width=max(2, int(r * 0.16 * S))); d.ellipse(((x - r * 0.55) * S, (y - r * 0.6) * S, (x - r * 0.15) * S, (y - r * 0.2) * S), fill=(255, 255, 255, O))
def t_fizz(d, im): [ringy(d, x, y, r, (150, 214, 255), 120) for x, y, r in ((22, 40, 11), (42, 30, 9), (26, 18, 7), (44, 50, 6), (50, 14, 5))]
def t_bubble(d, im): ringy(d, 32, 32, 27, (176, 236, 255), 46)
def t_flame(d, im): blob(im, [(32, 38, 20, 255)], (255, 110, 10), 5); blob(im, [(32, 42, 12, 255)], (255, 220, 90), 3)
def t_spark(d, im): d.polygon([((32 + math.cos(a * math.pi / 4) * r) * S, (32 + math.sin(a * math.pi / 4) * r) * S) for a in range(8) for r in [29 if a % 2 == 0 else 6]], fill=(255, 226, 130, O)); blob(im, [(32, 32, 7, 255)], (255, 255, 240), 2)
def t_hair(d, im):      # a tuft, every strand from the one root and curling over at the end
    for k in range(9):
        a, c = (k - 4) * 0.17, ((93, 60, 48), (134, 92, 72), (70, 44, 35))[k % 3]; P = [(28 + (k - 4) * (0.8 + 2.6 * t) + 16 * t ** 3, 57 - (50 - abs(k - 4) * 3.4) * t + 9 * t ** 4, 4.2 * (1 - t) ** 0.6 + 0.5) for t in np.linspace(0, 1, 40)]; [d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=(*c, O)) for x, y, r in P]
def t_slime(d, im): c = (140, 214, 46, O); [d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S), fill=c) for x, y, r in ((32, 34, 17), (18, 26, 7), (48, 28, 8), (24, 50, 6), (43, 50, 5), (36, 14, 5))]; d.ellipse((23 * S, 24 * S, 33 * S, 31 * S), fill=(232, 255, 176, O))
for i, f in enumerate((t_smoke, t_chilli, t_petal, t_gold, t_heart, t_froth, t_dust, t_like, t_note, t_clover, t_fizz, t_bubble, t_flame, t_spark, t_hair, t_slime)): pic('t%d' % i, 64, 64, i * 64, 448, f)
T.save('decals', 88)
