"""The trails' pictures (js/salad/trail.js): 32 of 64 px, assets/salad/trails.webp, in KIND's order; and each one's picture for the menus.   node tools/salad/trails.mjs   runs it"""
from pics import *
O = 255
def heart(d, x, y, r, c): d.polygon([(x * S + 16 * math.sin(t) ** 3 * r * S / 16, y * S - (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * r * S / 16) for t in np.linspace(0, 2 * math.pi, 60)], fill=c)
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
# ---- the second sixteen
def dot(d, x, y, r, c, w=None, o=None): d.ellipse(((x - r) * S, (y - (w or r)) * S, (x + r) * S, (y + (w or r)) * S), fill=(*c, O), outline=(*o, O) if o else None, width=2 * S if o else 0)
def poly(d, P, c, o=None, w=2): d.polygon([(x * S, y * S) for x, y in P], fill=(*c, O)); o and d.line([(x * S, y * S) for x, y in [*P, P[0]]], fill=(*o, O), width=w * S, joint='curve')
def turned(P, a, x=32, y=32): c, s = math.cos(a), math.sin(a); return [(x + (u - 32) * c - (v - 32) * s, y + (u - 32) * s + (v - 32) * c) for u, v in P]
def t_confetti(d, im):
    for x, y, a, c in ((14, 16, 0.4, (255, 60, 90)), (34, 11, 1.2, (255, 214, 50)), (51, 21, 2.2, (60, 170, 255)), (22, 34, 2.6, (90, 220, 110)), (42, 38, 0.8, (255, 130, 30)), (13, 51, 1.7, (190, 100, 255)), (33, 54, 0.2, (255, 60, 90)), (53, 53, 1.1, (255, 214, 50))): poly(d, turned([(26, 28.5), (38, 28.5), (38, 35.5), (26, 35.5)], a, x, y), c)
def t_chips(d, im):
    for a, x, y, c in ((-0.5, 22, 34, (246, 190, 60)), (0.15, 33, 31, (255, 214, 92)), (0.7, 44, 36, (238, 172, 44))): poly(d, turned([(27, 8), (37, 8), (37, 56), (27, 56)], a, x, y), c, (176, 106, 20), 2)
def t_popcorn(d, im): [dot(d, x, y, r, c, o=(214, 170, 90)) for x, y, r, c in ((20, 26, 12, (255, 244, 210)), (42, 22, 13, (255, 248, 224)), (46, 42, 12, (255, 238, 190)), (22, 45, 12, (255, 246, 216)), (33, 33, 13, (255, 250, 232)))]; dot(d, 34, 36, 4, (226, 160, 50))
def t_feather(d, im):
    P = [(12 + 40 * t, 54 - 44 * t - 7 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 30)]; W = [9.5 * math.sin(math.pi * min(1, t * 0.86 + 0.12)) ** 0.7 for t in np.linspace(0, 1, 30)]; n = (0.68, 0.73); poly(d, [(x - n[0] * w, y - n[1] * w) for (x, y), w in zip(P, W)] + [(x + n[0] * w, y + n[1] * w) for (x, y), w in list(zip(P, W))[::-1]], (252, 250, 244), (190, 186, 200), 1)
    d.line([(x * S, y * S) for x, y in [(7, 60), *P[:27]]], fill=(170, 164, 180, O), width=2 * S); [d.line((P[i][0] * S, P[i][1] * S, (P[i][0] - n[0] * W[i] * 0.95 + 4) * S, (P[i][1] - n[1] * W[i] * 0.95 - 3) * S), fill=(206, 202, 214, O), width=S) for i in range(6, 27, 4)]
def t_snow(d, im):
    for a in range(6):
        c, s = math.cos(a * math.pi / 3 + 0.2), math.sin(a * math.pi / 3 + 0.2); d.line((32 * S, 32 * S, (32 + c * 27) * S, (32 + s * 27) * S), fill=(236, 248, 255, O), width=5 * S)
        for q in (13, 20):
            for e in (-1, 1): x, y = 32 + c * q, 32 + s * q; b = a * math.pi / 3 + 0.2 + e * 0.9; d.line((x * S, y * S, (x + math.cos(b) * 8) * S, (y + math.sin(b) * 8) * S), fill=(236, 248, 255, O), width=4 * S)
def t_star(d, im): star = lambda k: [(32 + math.cos(a * math.pi / 5 - math.pi / 2) * (28 if a % 2 == 0 else 12) * k, 34 + math.sin(a * math.pi / 5 - math.pi / 2) * (28 if a % 2 == 0 else 12) * k) for a in range(10)]; poly(d, star(1), (255, 200, 40), (214, 130, 10), 3); poly(d, star(0.55), (255, 240, 150))
def t_leaf(d, im):
    P = [(32, 5), (37, 17), (47, 12), (45, 24), (58, 24), (50, 34), (55, 42), (41, 42), (34, 49), (30, 49), (23, 42), (9, 42), (14, 34), (6, 24), (19, 24), (17, 12), (27, 17)]; poly(d, P, (232, 104, 26), (160, 54, 10), 2); [d.line((32 * S, 46 * S, x * S, y * S), fill=(160, 54, 10, O), width=2 * S) for x, y in ((32, 14), (50, 27), (14, 27), (45, 39), (19, 39))]; d.line((32 * S, 46 * S, 34 * S, 60 * S), fill=(160, 54, 10, O), width=4 * S)
def t_ghost(d, im):
    P = [(32 + 20 * math.cos(a), 26 + 21 * math.sin(a)) for a in np.linspace(math.pi, 2 * math.pi, 24)] + [(52, 54), (45, 48), (39, 56), (32, 49), (25, 56), (19, 48), (12, 54)]; poly(d, P, (244, 248, 255), (176, 190, 230), 2); [dot(d, x, 27, 4, (30, 34, 60), 5.5) for x in (24, 40)]; dot(d, 32, 39, 4.5, (30, 34, 60), 5)
def t_duck(d, im): dot(d, 30, 42, 21, (255, 214, 30), 15, (214, 150, 10)); poly(d, [(8, 36), (4, 24), (18, 32)], (255, 214, 30)); dot(d, 42, 22, 14, (255, 220, 44), 14, (214, 150, 10)); dot(d, 36, 33, 9, (255, 217, 36)); poly(d, [(53, 20), (63, 25), (53, 30)], (255, 120, 20)); dot(d, 46, 19, 3, (20, 20, 30)); d.arc((16 * S, 32 * S, 38 * S, 50 * S), 20, 170, fill=(226, 160, 14, O), width=3 * S)
def t_bolt(d, im): P = [(38, 3), (13, 36), (29, 36), (22, 61), (51, 25), (34, 25), (44, 3)]; poly(d, P, (255, 236, 90), (255, 160, 20), 3); poly(d, [(38, 9), (22, 32), (34, 32), (29, 48), (43, 29), (29, 29), (39, 9)], (255, 255, 220))
def t_cash(d, im): P = turned([(4, 18), (60, 18), (60, 46), (4, 46)], -0.35); poly(d, P, (120, 200, 120), (40, 110, 54), 3); poly(d, turned([(10, 23), (54, 23), (54, 41), (10, 41)], -0.35), (158, 224, 150)); dot(d, 32, 32, 9, (70, 150, 80)); q = turned([(16, 32), (48, 32)], -0.35); [dot(d, x, y, 3, (70, 150, 80)) for x, y in q]; dot(d, 32, 32, 4, (190, 240, 180))
def t_lettuce(d, im): P = [(32 + (23 + 3.4 * math.sin(a * 11)) * math.sin(a) * (0.86 + 0.14 * math.cos(a)), 33 - (26 + 3 * math.sin(a * 11)) * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 110)]; poly(d, P, (120, 204, 60), (54, 136, 30), 2); d.line((32 * S, 58 * S, 32 * S, 14 * S), fill=(226, 246, 190, O), width=5 * S); [d.line((32 * S, y * S, (32 + e * 14) * S, (y - 11) * S), fill=(206, 238, 160, O), width=3 * S) for y in (30, 42, 52) for e in (-1, 1)]
def t_doughnut(d, im):
    dot(d, 32, 33, 27, (214, 150, 80), o=(150, 90, 40)); P = [(32 + (23.5 + 1.8 * math.sin(a * 7)) * math.cos(a), 31.5 + (22.5 + 1.8 * math.sin(a * 7)) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 90)]; poly(d, P, (255, 130, 180))
    for i in range(14): a = i * 2.4; r = 12 + (i * 37 % 8); x, y = 32 + math.cos(a) * r, 32 + math.sin(a) * r; e = i * 1.9; d.line(((x - math.cos(e) * 2.5) * S, (y - math.sin(e) * 2.5) * S, (x + math.cos(e) * 2.5) * S, (y + math.sin(e) * 2.5) * S), fill=((255, 240, 90, O), (110, 220, 255, O), (255, 255, 255, O))[i % 3], width=3 * S)
    d.ellipse((24 * S, 25 * S, 40 * S, 41 * S), fill=(0, 0, 0, 0), outline=(190, 120, 60, O), width=2 * S)
def t_skull(d, im): d.rounded_rectangle((20 * S, 38 * S, 44 * S, 58 * S), 5 * S, fill=(248, 246, 236, O), outline=(120, 116, 130, O), width=2 * S); dot(d, 32, 27, 24, (250, 248, 240), 21, (120, 116, 130)); d.rectangle((22 * S, 38 * S, 42 * S, 46 * S), fill=(249, 247, 238, O)); [dot(d, x, 28, 7, (26, 24, 36), 7.5) for x in (22, 42)]; poly(d, [(32, 35), (28, 42), (36, 42)], (26, 24, 36)); [d.line((x * S, 48 * S, x * S, 57 * S), fill=(120, 116, 130, O), width=2 * S) for x in (27, 32, 37)]
def t_pizza(d, im): poly(d, [(6, 14), (58, 14), (32, 61)], (255, 206, 84), (190, 116, 30), 3); d.line((8 * S, 13 * S, 56 * S, 13 * S), fill=(206, 134, 50, O), width=10 * S); [dot(d, x, y, 5.5, (214, 40, 30), o=(150, 20, 14)) for x, y in ((22, 25), (42, 24), (32, 40))]; [dot(d, x, y, 2, (60, 140, 40)) for x, y in ((32, 28), (27, 35), (38, 33))]
def t_crown(d, im): poly(d, [(8, 50), (5, 18), (20, 32), (32, 10), (44, 32), (59, 18), (56, 50)], (255, 206, 50), (186, 120, 10), 3); d.rectangle((9 * S, 47 * S, 55 * S, 55 * S), fill=(240, 170, 30, O)); [dot(d, x, y, 4, (255, 236, 150)) for x, y in ((5, 17), (32, 9), (59, 17))]; [dot(d, x, 51, 3, c) for x, c in ((18, (230, 40, 60)), (32, (60, 150, 255)), (46, (230, 40, 60)))]
ONE = (t_smoke, t_chilli, t_petal, t_gold, t_heart, t_froth, t_dust, t_like, t_note, t_clover, t_fizz, t_bubble, t_flame, t_spark, t_hair, t_slime); TWO = (t_confetti, t_chips, t_popcorn, t_feather, t_snow, t_star, t_leaf, t_ghost, t_duck, t_bolt, t_cash, t_lettuce, t_doughnut, t_skull, t_pizza, t_crown)
# a menu's picture of one: a dozen or so of them blowing back from a pipe, small and new by it, bigger as they go
def menu(im, k):
    W = 192; out = Image.new('RGBA', (W * S, W * S), (0, 0, 0, 0)); r = random.Random(k * 7 + 3); L = [(150, 142, 0.34), (128, 120, 0.42), (140, 96, 0.36), (104, 134, 0.5), (106, 88, 0.52), (76, 112, 0.62), (124, 60, 0.42), (80, 62, 0.66), (44, 84, 0.78), (48, 136, 0.62), (52, 38, 0.74)]
    for x, y, s in L: q = im.resize((int(64 * S * s * 1.2),) * 2, Image.LANCZOS); q = q if k in UP else q.rotate(r.uniform(-60, 60), Image.BICUBIC, expand=True); out.alpha_composite(q, (max(0, int(x * S - q.width / 2)), max(0, int(y * S - q.height / 2))))
    return out.resize((W, W), Image.LANCZOS)
UP = {4, 7, 8, 11, 23, 24, 25, 29, 31}
if __name__ == '__main__':
    import io, base64, sys
    T = Sheet(1024, 128, 'RGBA', (0, 0, 0, 0)); P = {}; names = sys.argv[1].split(',')
    for i, f in enumerate(ONE + TWO):
        im = new(64, 64, (0, 0, 0, 0), 'RGBA'); f(ImageDraw.Draw(im), im); T.put('t%d' % i, im, i % 16 * 64, i // 16 * 64); b = io.BytesIO(); menu(im, i).save(b, 'webp', quality=84, method=6, alpha_quality=84); P['t_' + names[i]] = base64.b64encode(b.getvalue()).decode()
    im = T.im.resize((T.w, T.h), Image.LANCZOS); p = os.path.join(OUT, 'trails.webp'); im.save(p, quality=90, method=6, alpha_quality=90); json.dump(P, open(sys.argv[2], 'w')); print(os.path.getsize(p) // 1024, 'KB')
