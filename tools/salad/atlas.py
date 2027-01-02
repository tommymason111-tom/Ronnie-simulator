#!/usr/bin/env python3
"""THE SALAD BOWL's pictures: assets/salad/bowl.webp (what the salad's made of; the boards are everybody's: ads.mjs) and grass.webp (512, it repeats).
Then tools/salad/bowl.mjs. Needs Pillow and numpy.   python3 tools/salad/atlas.py"""
from pics import *
T = Sheet(1024, 320)

def crouton():
    w = h = 128 * S; n = noise(w, h, 60); f = noise(w, h, 9); im = Image.fromarray(np.clip(np.stack([232 - 62 * n - 26 * f, 170 - 84 * n - 30 * f, 88 - 62 * n - 20 * f], -1), 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    for _ in range(70): x, y, r = random.uniform(0, w), random.uniform(0, h), random.uniform(1, 5) * S; d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=(150, 92, 40)); d.arc((x - r, y - r * 0.8, x + r, y + r * 0.8), 20, 160, fill=(255, 214, 140), width=S)
    for _ in range(26): x, y, a = random.uniform(0, w), random.uniform(0, h), random.uniform(0, 6.3); d.line((x, y, x + math.cos(a) * 9 * S, y + math.sin(a) * 9 * S), fill=(70, 120, 40), width=2 * S)      # (herbs)
    T.put('crouton', im, 256, 0)
crouton()
def cuke():      # a slice, seen from the far side of the bowl: a dark skin, wet green flesh, and the seeds in three lots
    n = 192 * S; Y, X = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(X, Y); a = np.arctan2(Y, X); k = np.clip(noise(n, n, 40), 0, 1); mix = lambda A, B, t: A * (1 - t[..., None]) + np.array(B, float) * t[..., None]; ss = lambda e0, e1, v: np.clip((v - e0) / (e1 - e0), 0, 1)
    base = np.stack([150 + 26 * k, 202 + 14 * k, 92 + 26 * k], -1); base = mix(base, (112, 176, 62), ss(0.74, 0.93, r)); base = mix(base, (204, 230, 146), ss(0.62, 0.56, r + 0.03 * np.cos(3 * a)) * 0.75); base = mix(base, (120, 182, 74), np.exp(-((r - 0.60 + 0.03 * np.cos(3 * a)) / 0.018) ** 2) * 0.8); base = mix(base, (120, 178, 74), np.exp(-(np.sin(1.5 * (a - 0.0)) * r / 0.035) ** 2) * ss(0.60, 0.50, r) * 0.8); skin = ss(0.915, 0.935, r); base = mix(base, (22, 74, 26), skin)
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8')); d = ImageDraw.Draw(im)
    for q in range(3):
        for i in range(8): t = q * 2 * math.pi / 3 + math.pi / 3 + (i - 3.5) * 0.225; R = (0.43 - 0.010 * (i - 3.5) ** 2) * n / 2; x, y = n / 2 + math.cos(t) * R, n / 2 + math.sin(t) * R; e = Image.new('RGBA', (30 * S, 15 * S), (0, 0, 0, 0)); f = ImageDraw.Draw(e); f.ellipse((0, 0, 30 * S - 1, 15 * S - 1), fill=(104, 158, 58, 255)); f.ellipse((3 * S, 2.5 * S, 27 * S, 12.5 * S), fill=(250, 246, 206, 255)); e = e.rotate(-math.degrees(t), expand=True, resample=Image.BICUBIC); im.paste(e, (int(x - e.size[0] / 2), int(y - e.size[1] / 2)), e)
    T.put('cuke', im, 384, 0)
cuke()
def leaf():
    n = 192 * S; Y, X = np.mgrid[0:n, 0:n] / n; k = noise(n, n, 34); f = noise(n, n, 8); im = Image.fromarray(np.clip(np.stack([70 + 90 * k + 30 * Y, 150 + 70 * k + 30 * Y, 40 + 50 * k + 40 * Y], -1) * (0.86 + 0.24 * f)[..., None], 0, 255).astype('uint8')); d = ImageDraw.Draw(im); c = (206, 236, 160); d.polygon([(n * 0.47, n), (n * 0.53, n), (n * 0.505, 0), (n * 0.495, 0)], fill=c)
    for i in range(9):
        y = n * (0.95 - i * 0.1)
        for s in (-1, 1): d.line([(n / 2 + s * t * n * 0.5, y - t * n * 0.26 - math.sin(t * 5) * n * 0.02) for t in np.linspace(0, 1, 12)], fill=c, width=max(1, int((3.4 - i * 0.25) * S)))
    T.put('leaf', im, 576, 0)
leaf()
T.put('white', new(64, 64, (255, 255, 255)), 768, 0); T.put('wood', mul(new(64, 128, (204, 150, 92)), 0.8 + 0.35 * noise(64 * S, 128 * S, 8)[:, :] * 0.6 + 0.2 * np.sin(np.mgrid[0:128 * S, 0:64 * S][1] / 5.0) * 0.4), 832, 0)
def sign():
    im = new(512, 128, (18, 74, 34)); d = ImageDraw.Draw(im); d.rectangle((6 * S, 6 * S, 506 * S, 122 * S), outline=(236, 246, 214), width=4 * S); say(d, 'THE SALAD BOWL', 'black', 22, 16, 490, 82, (250, 255, 236), shadow=(6, 34, 12)); say(d, 'WASH YOUR CAR BEFORE EATING', 'bold', 60, 90, 452, 112, (180, 240, 110)); T.put('sign', im, 0, 192)
sign()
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
