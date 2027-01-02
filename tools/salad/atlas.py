#!/usr/bin/env python3
"""THE FOOD BOWL's pictures: assets/salad/bowl.webp (the food; the boards are everybody's: ads.mjs) and grass.webp (512, it repeats).
Then tools/salad/bowl.mjs. Needs Pillow and numpy.   python3 tools/salad/atlas.py"""
from pics import *
T = Sheet(1024, 320)

# ---------------------------------------------------------------- THE FOOD BOWL (the owner, 2027-01-02: "all kinds of food like kfc, McDonald's chips, Pepsi max"). Real names, our own drawing
def dims(w, h): Y, X = np.mgrid[0:h * S, 0:w * S]; return X / S, Y / S
def arr(a): return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def lerp3(a, b, t): t = np.clip(t, 0, 1)[..., None]; return np.asarray(a, float) * (1 - t) + np.array(b, float) * t
def pizza():
    X, Y = dims(192, 192); r = np.hypot(X - 96, Y - 96) / 96; n = noise(192 * S, 192 * S, 26); f = noise(192 * S, 192 * S, 7)
    a = lerp3(np.stack([250 - 20 * f, 200 - 46 * n, 78 + 30 * f], -1), (206, 58, 22), (n - 0.56) * 7); a = lerp3(a, (255, 236, 170), (f - 0.60) * 6); a = lerp3(a, (196, 48, 20), (r + 0.03 * n - 0.84) * 30); a = lerp3(a, (222, 158, 82), (r - 0.875) * 40) * (0.86 + 0.24 * f)[..., None]; im = arr(a); d = ImageDraw.Draw(im)
    for k in range(13):
        R, t = (60 if k < 8 else 27 if k < 12 else 0), k * 2 * math.pi / 8 + 0.2 if k < 8 else (k - 8) * math.pi / 2 + 0.5; x, y, q = (96 + math.cos(t) * R) * S, (96 + math.sin(t) * R) * S, 13.5 * S
        d.ellipse((x - q + 2 * S, y - q + 3 * S, x + q + 2 * S, y + q + 3 * S), fill=(150, 78, 20)); d.ellipse((x - q, y - q, x + q, y + q), fill=(150, 26, 16)); d.ellipse((x - q * 0.86, y - q * 0.86, x + q * 0.86, y + q * 0.86), fill=(206, 54, 34))
        for m in range(9): u, v = x + random.uniform(-8, 8) * S, y + random.uniform(-8, 8) * S; d.ellipse((u - 1.6 * S, v - 1.3 * S, u + 1.6 * S, v + 1.3 * S), fill=random.choice([(240, 130, 90), (146, 24, 16), (230, 96, 60)]))
    for _ in range(15): x, y, t = 96 + random.uniform(-62, 62), 96 + random.uniform(-62, 62), random.uniform(0, 6.3); e = new(22, 12, (0, 0, 0, 0), 'RGBA'); g = ImageDraw.Draw(e); g.ellipse((1 * S, 1 * S, 21 * S, 11 * S), fill=(46, 120, 34, 255)); g.line((3 * S, 6 * S, 19 * S, 6 * S), fill=(130, 190, 90, 255), width=S); e = e.rotate(math.degrees(t), expand=True); im.paste(e, (int(x * S - e.size[0] / 2), int(y * S - e.size[1] / 2)), e)
    T.put('pizza', im, 0, 0)
pizza()
def batter():      # fried: nuggets, chicken, onion rings
    w = h = 128 * S; n = noise(w, h, 34, 2); f = np.asarray(arr(noise(w, h, 9, 2) * 255).filter(ImageFilter.GaussianBlur(3 * S)), float) / 255; a = lerp3(np.zeros((h, w, 3)) + (236, 164, 66), (196, 108, 32), (n - 0.38) * 2.6); a = lerp3(a, (252, 202, 112), (f - 0.5) * 4); gy, gx = np.gradient(f); k = 1 + np.clip((gx + gy) * 9, -0.16, 0.16); im = arr(a * k[..., None]); d = ImageDraw.Draw(im)
    for _ in range(60): x, y, r = random.uniform(0, w), random.uniform(0, h), random.uniform(0.6, 1.8) * S; d.ellipse((x - r, y - r, x + r, y + r), fill=random.choice([(120, 62, 20), (70, 40, 16), (255, 214, 130)]))
    T.put('batter', im, 192, 0)
batter()
def arches(d, x, y, w, h, c):      # a yellow M, our own
    for s in (-1, 1):
        cx = x + s * w * 0.25; P = [(cx + math.cos(t) * w * 0.25, y + h * 0.5 - math.sin(t) * h * 0.95) for t in np.linspace(math.pi, 0, 30)]; Q = [(cx + math.cos(t) * w * 0.115, y + h * 0.5 - math.sin(t) * h * 0.80) for t in np.linspace(0, math.pi, 30)]; d.polygon([(a * S, b * S) for a, b in P + Q], fill=c)
def kfc():
    im = new(256, 128, (250, 246, 240)); d = ImageDraw.Draw(im); R = (200, 16, 32)
    for i in range(16):
        if i % 2 == 0: d.rectangle((i * 16 * S, 0, (i + 1) * 16 * S - 1, 128 * S), fill=R)
    d.rectangle((0, 0, 256 * S, 9 * S), fill=(250, 246, 240)); d.rectangle((0, 116 * S, 256 * S, 128 * S), fill=R)
    for x in (0, 128, 256): d.rounded_rectangle(((x - 46) * S, 20 * S, (x + 46) * S, 108 * S), 10 * S, fill=(250, 246, 240), outline=R, width=3 * S); say(d, 'KFC', 'blacki', x - 40, 28, x + 40, 66, R); say(d, 'FAMILY BUCKET', 'black', x - 38, 72, x + 38, 82, (30, 20, 20)); say(d, 'FOR ONE', 'black', x - 30, 87, x + 30, 101, R)
    T.put('kfc', im, 320, 0)
kfc()
def fries():
    im = gradient(128, 128, (226, 22, 30), (176, 6, 16)); d = ImageDraw.Draw(im); arches(d, 64, 46, 84, 62, (150, 4, 12)); arches(d, 62, 43, 84, 62, (255, 200, 20)); say(d, "McDonald's", 'bold', 18, 88, 110, 104, (255, 255, 255)); say(d, 'NOT SHARING', 'black', 30, 110, 98, 119, (255, 214, 90)); T.put('fries', im, 576, 0)
fries()
def pepsi():
    X, Y = dims(256, 128); a = lerp3(np.zeros((128 * S, 256 * S, 3)) + (8, 12, 34), (26, 58, 150), 0.5 + 0.5 * np.sin(X / 128 * 2 * math.pi * 2 + Y / 22)) * 0.9; im = arr(a); d = ImageDraw.Draw(im)
    for _ in range(150): x, y, r = random.uniform(0, 256), random.uniform(4, 124), random.uniform(0.5, 1.7); d.ellipse(((x - r) * S, (y - r) * S, (x + r) * S, (y + r * 1.3) * S), fill=(120, 160, 230))
    for x in (0, 128, 256):
        d.ellipse(((x - 25) * S, 10 * S, (x + 25) * S, 60 * S), fill=(255, 255, 255)); up = [(x + math.cos(t) * 22, 35 - math.sin(t) * 22) for t in np.linspace(0.12, math.pi - 0.30, 24)]; dn = [(x + math.cos(t) * 22, 35 - math.sin(t) * 22) for t in np.linspace(math.pi + 0.12, 2 * math.pi - 0.30, 24)]; wave = [(x + u * 21, 32 + 5 * math.sin(u * 3)) for u in np.linspace(-1, 1, 16)]
        d.polygon([(p * S, q * S) for p, q in up + wave], fill=(222, 24, 44)); d.polygon([(p * S, q * S) for p, q in dn + [(p, q + 7) for p, q in wave[::-1]]], fill=(16, 84, 200)); say(d, 'PEPSI', 'black', x - 44, 66, x + 44, 90, (255, 255, 255)); say(d, 'MAX', 'blacki', x - 36, 93, x + 36, 118, (240, 30, 52))
    T.put('pepsi', im, 704, 0)
pepsi()
def cup():
    im = gradient(256, 128, (255, 252, 244), (238, 228, 210)); d = ImageDraw.Draw(im); d.rectangle((0, 92 * S, 256 * S, 128 * S), fill=(206, 18, 28)); d.rectangle((0, 86 * S, 256 * S, 92 * S), fill=(255, 200, 20))
    for x in (0, 128, 256): arches(d, x, 42, 62, 46, (255, 190, 10)); say(d, 'STRAWBERRY', 'black', x - 40, 72, x + 40, 82, (214, 60, 110)); say(d, 'MACHINE WORKING', 'black', x - 50, 99, x + 50, 109, (255, 255, 255)); say(d, '(NO IT ISN\'T)', 'bold', x - 32, 113, x + 32, 122, (255, 214, 120))
    T.put('cup', im, 512, 192)
cup()
def fanta():
    X, Y = dims(256, 128); im = arr(lerp3(np.zeros((128 * S, 256 * S, 3)) + (255, 140, 10), (240, 84, 0), Y / 128)); d = ImageDraw.Draw(im)
    for x in (0, 128, 256):
        for k, c in ((38, (255, 176, 40)), (31, (255, 206, 90)), (28, (250, 130, 10))): d.ellipse(((x - k) * S, (46 - k) * S, (x + k) * S, (46 + k) * S), fill=c)
        for t in range(8): d.line((x * S, 46 * S, (x + math.cos(t * math.pi / 4) * 28) * S, (46 + math.sin(t * math.pi / 4) * 28) * S), fill=(255, 206, 90), width=3 * S)
        say(d, 'FANTA', 'blacki', x - 52, 34, x + 52, 70, (255, 255, 255), shadow=(0, 50, 130), stroke=3, sfill=(0, 50, 130)); say(d, 'ONE OF YOUR FIVE', 'black', x - 46, 92, x + 46, 103, (255, 255, 255)); say(d, 'IT ISN\'T', 'bold', x - 24, 108, x + 24, 118, (110, 34, 0))
    T.put('fanta', im, 768, 192)
fanta()
T.put('wood', mul(new(64, 128, (204, 150, 92)), 0.8 + 0.35 * noise(64 * S, 128 * S, 8)[:, :] * 0.6 + 0.2 * np.sin(np.mgrid[0:128 * S, 0:64 * S][1] / 5.0) * 0.4), 960, 0)
def sign():
    im = gradient(512, 128, (222, 24, 30), (164, 6, 14)); d = ImageDraw.Draw(im); d.rounded_rectangle((6 * S, 6 * S, 506 * S, 122 * S), 12 * S, outline=(255, 204, 40), width=5 * S); say(d, 'THE FOOD BOWL', 'black', 24, 15, 488, 84, (255, 214, 50), shadow=(84, 0, 6), stroke=2, sfill=(110, 2, 8)); say(d, 'WASH YOUR CAR BEFORE EATING', 'black', 60, 92, 452, 110, (255, 255, 255)); T.put('sign', im, 0, 192)
sign()
if __name__ == '__main__': T.save("bowl", 78)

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
