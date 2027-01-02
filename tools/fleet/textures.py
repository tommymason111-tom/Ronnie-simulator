"""THE OYSTERFLEET'S OUTSIDE, ITS MATERIALS (assets/fleet/*.webp): the brick, the black boards, the roof tiles, the porch's old red brick, the car park's concrete and its tarmac.
Each is laid out here at its real size (a 75 mm course, a 150 mm board, a 200 x 250 mm tile: measured off the owner's pictures, which are never in them), every brick, board and tile its own colour, and its
grain, pits and stones come from Poly Haven's scans (CC0: assets/fleet/CREDITS.md). A picture and its relief (a normal map) for each.
    python3 -I tools/fleet/textures.py <folder of Poly Haven 1k _diff pictures, as name.jpg> assets/fleet [brick boards ...]
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3:]
R = np.random.default_rng(1961)

def scan(n, size=1024, rot=False):      # a scan's own light and dark, its big blotches taken out: mean 0, about -1..1
    a = np.asarray(Image.open(os.path.join(SRC, n + '.jpg')).convert('RGB').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    if rot: a = np.rot90(a).copy()
    g = a.mean(2); g = g - nd.gaussian_filter(g, size / 40, mode='wrap'); return g / (g.std() * 2.5 + 1e-6), a
def clay(seed):      # burnt clay close to: sandy grain, pits, a smear or two
    a, _ = scan('granular_concrete'); b, _ = scan('gravel_embedded_concrete'); n = 0.5 * a + 0.34 * b + 0.3 * noise(1024, 1024, 0.9, seed) + 0.28 * noise(1024, 1024, 2.4, seed + 1) + 0.16 * nd.gaussian_filter1d(noise(1024, 1024, 1.2, seed + 2), 9, axis=1, mode='wrap') * 3; pit = noise(1024, 1024, 1.3, seed + 3); return n / n.std() * 0.62 - 1.5 * (pit > 2.5), None
def noise(h, w, cell, seed=0):      # soft blotches that join up at the edges
    r = np.random.default_rng(seed + 77).standard_normal((h, w)).astype(np.float32); n = nd.gaussian_filter(r, cell, mode='wrap'); return n / n.std()
def save(name, col, hgt, strength, nsize, q=86):
    c = Image.fromarray((np.clip(col, 0, 1) * 255 + 0.5).astype(np.uint8)); c.save(f'{OUT}/{name}.webp', quality=q, method=6)
    H, W = hgt.shape; f = H // nsize[1]; h = hgt.reshape(nsize[1], f, nsize[0], W // nsize[0]).mean((1, 3)) if f > 1 else hgt
    nx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * strength; ny = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength      # (rows run down the picture, up the wall)
    l = np.sqrt(nx * nx + ny * ny + 1); n = np.stack([nx / l, ny / l, 1 / l], 2) * 0.5 + 0.5
    Image.fromarray((n * 255 + 0.5).astype(np.uint8)).save(f'{OUT}/{name}_n.webp', quality=90, method=6)
    print(name, c.size, 'mean', (col.reshape(-1, 3).mean(0) * 255).round(), os.path.getsize(f'{OUT}/{name}.webp') // 1024, os.path.getsize(f'{OUT}/{name}_n.webp') // 1024, 'KB')
S = lambda *c: np.array(c, np.float32) / 255
def faces(W, H, rects, mort, cols, weights, grain, seed, gap=4.4, tone=0.09, rough=1.0):      # bricks laid at these places: each its own colour and its own bit of the scan
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = np.random.default_rng(seed); w1 = noise(H, W, 5, seed); w2 = noise(H, W, 2, seed + 1)
    g, _ = grain; col = np.zeros((H, W, 3), np.float32); col[:] = mort; col *= (1 + 0.05 * noise(H, W, 1.1, seed + 2) + 0.05 * noise(H, W, 9, seed + 3))[..., None]; hgt = np.full((H, W), 0.12, np.float32) + 0.03 * noise(H, W, 1.5, seed + 4)
    for (x0, y0, x1, y1) in rects:
        c = np.array(cols[r.choice(len(cols), p=weights)]) * (1 + r.normal(0, tone)) * (1 + r.normal(0, 0.018, 3)); X0, X1, Y0, Y1 = int(x0) - 3, int(x1) + 4, int(y0) - 3, int(y1) + 4
        ix, iy = np.arange(X0, X1), np.arange(Y0, Y1); mx, my = ix % W, iy % H; sel = np.ix_(my, mx)
        fx = np.minimum(ix + 0.5 - x0, x1 - ix - 0.5)[None, :]; fy = np.minimum(iy + 0.5 - y0, y1 - iy - 0.5)[:, None]; cr = 3.0; qx, qy = np.maximum(cr - (fx - gap / 2), 0), np.maximum(cr - (fy - gap / 2), 0)
        d = np.minimum(np.minimum(fx, fy) - gap / 2, cr - np.hypot(qx, qy)) + 0.55 * w2[sel] + 0.35 * w1[sel]; a = np.clip(d + 0.5, 0, 1)      # (its edge, rounded at the corners, a bit ragged)
        ox, oy = r.integers(0, g.shape[1]), r.integers(0, g.shape[0]); gg = g[np.ix_((iy + oy) % g.shape[0], (ix + ox) % g.shape[1])]
        patch = 0.03 * w1[sel] + r.normal(0, 0.05) * np.linspace(-1, 1, len(ix))[None, :]; lit = 1 + rough * (0.11 * np.clip(gg, -1.6, 1.6) + patch) - 0.15 * np.exp(-np.maximum(d, 0) / 1.3)
        col[sel] = col[sel] * (1 - a[..., None]) + (c[None, None, :] * lit[..., None]) * a[..., None]
        hh = 0.55 + 0.3 * np.clip(d / 4, 0, 1) + 0.09 * np.clip(gg, -2, 1) + 0.03 * w1[sel] + r.normal(0, 0.05); hgt[sel] = hgt[sel] * (1 - a) + hh * a
    return col, hgt

def brick():      # 2.25 m x 2.4 m: ten bricks along, thirty-two courses; buff going olive, about a third of it orange-red in ones and twos, a few burnt grey
    W = H = 1024; bw, ch = W / 10, H / 32; rc = [((i + (0.5 if j % 2 else 0)) * bw, j * ch, (i + 1 + (0.5 if j % 2 else 0)) * bw, (j + 1) * ch) for j in range(32) for i in range(10)]
    cols = [S(186, 150, 106), S(178, 144, 98), S(190, 154, 116), S(170, 140, 96), S(182, 142, 104), S(190, 136, 104), S(194, 122, 92), S(184, 108, 82), S(198, 130, 94), S(152, 132, 100), S(192, 162, 128)]; w = np.array([17, 15, 13, 11, 11, 7, 8, 6, 3, 5, 3])
    mid = S(182, 142, 102); cols = [mid + (c - mid) * 0.8 for c in cols]
    c, h = faces(W, H, rc, S(184, 152, 114), cols, w / w.sum(), clay(61), 5, gap=3.0, tone=0.03, rough=0.7); L = c.mean(2, keepdims=True); c = c * (L.mean() + (L - L.mean()) * 0.68) / L; L = c.mean(2, keepdims=True); k = c - L; k = k.mean((0, 1)) + (k - k.mean((0, 1))) * 0.74; c = L + k; st = 1 + 0.03 * noise(H, W, 60, 9); pale = np.clip(noise(H, W, 34, 17) - 1.2, 0, 1)[..., None] * 0.14; c = c * st[..., None] * (1 - pale) + S(206, 198, 190) * pale; save('brick', c, h, 0.62, (512, 512))
def yardwall():      # 1.125 m x 1.2 m: five bricks along, sixteen courses; the low wall by the road: tan going pink, a few redder, the joints raked out and dark, sooty in patches
    W = H = 512; bw, ch = W / 5, H / 16; rc = [((i + (0.5 if j % 2 else 0)) * bw, j * ch, (i + 1 + (0.5 if j % 2 else 0)) * bw, (j + 1) * ch) for j in range(16) for i in range(5)]
    cols = [S(178, 142, 108), S(184, 146, 114), S(170, 134, 104), S(186, 138, 110), S(176, 130, 102), S(190, 152, 116), S(160, 128, 100), S(180, 124, 96), S(168, 140, 104)]; w = np.array([18, 16, 14, 13, 11, 9, 8, 5, 6])
    c, h = faces(W, H, rc, S(112, 90, 70), cols, w / w.sum(), clay(71), 15, gap=4.0, tone=0.045, rough=0.9); soot = np.clip(noise(H, W, 22, 41) - 0.5, 0, 1)[..., None]; c = c * (1 - 0.14 * soot); save('yardwall', c, h, 1.1, (512, 512))
def porch():      # 1.35 m x 1.05 m: old reds in blocks, three laid flat then three stood on end, a pale stub let in here and there
    W, H = 768, 600; m = W / 1.35; L, T = 0.225 * m, 0.075 * m; rc = []; sq = []
    for j in range(5):
        y = j * 0.21 * m
        for i in range(6):
            x = i * L; k = (i + j) % 2; t = 0.21 * m / 3
            if (i * 5 + j * 3) % 11 == 4: q = 0.075 * m; sq.append((x, y, x + q, y + q)); rc += [(x, y + q, x + q, y + 0.21 * m)] + [(x + q, y + a * t, x + L, y + (a + 1) * t) for a in range(3)]
            elif k: rc += [(x, y + a * t, x + L, y + (a + 1) * t) for a in range(3)]
            else: rc += [(x + a * L / 3, y, x + (a + 1) * L / 3, y + 0.21 * m) for a in range(3)]
    cols = [S(176, 92, 72), S(160, 78, 60), S(190, 106, 84), S(146, 70, 56), S(182, 98, 66), S(128, 70, 60), S(196, 122, 96)]; w = np.array([6, 5, 5, 4, 3, 2, 2]); g = clay(71)
    c, h = faces(W, H, rc + sq, S(150, 118, 88), cols, w / w.sum(), g, 21, gap=4.6, tone=0.13); c2, _ = faces(W, H, sq, S(150, 118, 88), [S(214, 190, 160)], [1.0], g, 22, gap=5)
    for (x0, y0, x1, y1) in sq: ix, iy = np.arange(int(x0), int(x1)) % W, np.arange(int(y0), int(y1)) % H; c[np.ix_(iy, ix)] = c2[np.ix_(iy, ix)]
    bloom = np.clip(noise(H, W, 26, 31) - 0.3, 0, 1)[..., None]; c = c * (1 - 0.2 * bloom) + S(205, 176, 158) * 0.2 * bloom; save('porch', c, h, 3.0, (768 // 2, 600 // 2))
def boards():      # 2.4 m x 1.2 m: eight black boards, each lapped over the one below; the grain standing up through the stain, butt joints, nail heads, bleached at the lip
    W, H = 1024, 512; n = 8; bh = H / n; g1, _ = scan('weathered_plank_siding', 1024); g2, _ = scan('black_painted_planks', 1024, True); base = nd.gaussian_filter1d(R.standard_normal((H * 2, W)).astype(np.float32), 60, axis=1, mode='wrap'); base /= base.std(); base2 = nd.gaussian_filter(R.standard_normal((H * 2, W)).astype(np.float32), (7, 90), mode='wrap'); base2 /= base2.std()
    col = np.zeros((H, W, 3), np.float32); hgt = np.zeros((H, W), np.float32); yy = np.arange(H)
    for i in range(n):
        y0, y1 = int(i * bh), int((i + 1) * bh); joints = [0] if R.random() < 0.25 else [int(R.integers(80, W - 80))]; segs = [(joints[0], joints[0] + W)]
        for (xa, xb) in segs:
            k = R.normal(1, 0.05); ix = np.arange(xa, xb) % W; rows = np.arange(y0, y1); sel = np.ix_(rows, ix); o1, o2 = R.integers(0, 1024, 2); q = (rows - y0) / (bh - 1)      # q: 0 at its top, under the next board's lip
            ga = g1[np.ix_((rows + o1) % 1024, (np.arange(xb - xa) + o2) % 1024)]; gb = g2[np.ix_((rows + o2) % 1024, (np.arange(xb - xa) + o1) % 1024)]; gs = base[np.ix_(rows + R.integers(0, H), ix)]; worn = np.clip(0.5 + 0.3 * base2[np.ix_(rows + R.integers(0, H), ix)] + R.normal(0, 0.2), 0, 1)
            v = 82 * k * (1 + 0.085 * np.clip(ga, -1.5, 1.8) + 0.085 * np.clip(gb, -1.4, 2.0) + 0.045 * gs) * (0.92 + 0.16 * q[:, None]) * (0.92 + 0.16 * worn); v[-4:, :] *= 1.16; v[:9, :] *= np.array([0.02, 0.02, 0.03, 0.06, 0.14, 0.32, 0.56, 0.76, 0.9])[:, None]
            warm = np.array([1.03, 0.998, 0.97]) * (1 - worn[..., None]) + np.array([0.985, 0.998, 1.02]) * worn[..., None]; col[sel] = v[..., None] * warm / 255; hgt[sel] = 0.1 + 0.8 * q[:, None] ** 0.9 + 0.045 * np.clip(ga, -1.5, 1.5) + 0.035 * gs + 0.02 * gb
        if joints[0]:
            j = joints[0]; col[y0:y1, j:j + 2] *= 0.3; hgt[y0:y1, j:j + 2] -= 0.3
            for s in (-9, 10): col[y1 - 22:y1 - 19, (j + s) % W:(j + s) % W + 3] *= 0.5
        for _ in range(3): x = int(R.integers(0, W - 3)); col[y1 - 21:y1 - 18, x:x + 3] = S(38, 36, 36)
    for _ in range(14): x, y = int(R.integers(4, W - 8)), int(R.integers(4, H - 14)); col[y:y + int(R.integers(2, 7)), x:x + 2] += 0.16      # (a few pale specks: gulls)
    save('boards', col, hgt, 2.6, (1024, 512), 94)
def tiles():      # 2 m x 2 m: ten tiles across, eight courses, in straight lines up the roof; a roll down each one's side, its foot standing off the course below
    W = H = 1024; tw, th = W / 10, H / 8; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); g1, _ = clay(81); g2, _ = clay(91); col = np.zeros((H, W, 3), np.float32); hgt = np.zeros((H, W), np.float32); wob = noise(H, W, 6, 12)
    cols = [S(198, 104, 70), S(192, 98, 68), S(206, 112, 74), S(186, 94, 68), S(180, 102, 80), S(204, 122, 86), S(174, 92, 70), S(184, 116, 94), S(150, 100, 86)]; w = np.array([8, 7, 6, 5, 2.4, 3, 3, 1.4, 1.0]); w /= w.sum()
    for j in range(8):
        for i in range(10):
            c = np.array(cols[R.choice(len(cols), p=w)]) * (1 + R.normal(0, 0.03)); c = S(194, 102, 70) + (c - S(194, 102, 70)) * 0.55; x0, y0 = i * tw, j * th; X = np.arange(int(round(x0)), int(round(x0 + tw))); Y = np.arange(int(round(y0)), int(round(y0 + th))); u = (X - x0) / tw; v = (Y - y0) / th; sel = np.ix_(Y, X)      # v: 1 at its foot
            foot = R.normal(0, 1.2); ox, oy = R.integers(0, 900, 2); ga = g1[np.ix_((Y + oy) % 1024, (X + ox) % 1024)]; gb = g2[np.ix_((Y + ox) % 1024, (X + oy) % 1024)]
            roll = np.exp(-((u - 0.12) / 0.09) ** 2); dish = 0.16 * np.sin(np.pi * np.clip((u - 0.22) / 0.78, 0, 1)); hh = (0.3 + 0.42 * v[:, None]) + 0.5 * roll[None, :] - 0.3 * dish[None, :]
            lit = 1 + 0.1 * np.clip(ga, -1.5, 1.5) + 0.07 * np.clip(gb, -1.5, 1.5) + 0.05 * wob[sel] + 0.34 * np.exp(-((u - 0.1) / 0.06) ** 2)[None, :] - 0.3 * np.exp(-((u - 0.26) / 0.06) ** 2)[None, :] - 0.24 * np.exp(-((u - 0.0) / 0.025) ** 2)[None, :] - 0.24 * np.exp(-((u - 1.0) / 0.025) ** 2)[None, :] + 0.12 * np.exp(-((u - 0.62) / 0.16) ** 2)[None, :]
            pxf = (1 - v[:, None]) * th + foot; lit = lit * np.where(pxf < 2.5, 1.12, 1.0); top = v[:, None] * th - R.normal(0, 1.0) - (15 * np.exp(-((u - 0.1) / 0.13) ** 2) + 9 * np.exp(-((u - 0.62) / 0.3) ** 2))[None, :]; lit = lit * np.clip(0.16 + top / 7, 0.14, 1) ** 0.8 * (0.84 + 0.16 * np.clip(top / 40, 0, 1))      # (the lip catches the light; the shade under the course above)
            col[sel] = c[None, None, :] * lit[..., None]; hgt[sel] = hh + 0.03 * np.clip(ga, -1.5, 1.5)
    dirt = np.clip(noise(H, W, 30, 14) * 0.38 + 0.12 * noise(H, W, 2, 15), 0, 1)[..., None]; col = col * (1 - 0.34 * dirt) + col.mean(2, keepdims=True) * S(250, 232, 218) * 0.34 * dirt; lich = np.clip(noise(H, W, 3.2, 16) - 1.9, 0, 1)[..., None]; col = col * (1 - 0.7 * lich) + S(176, 168, 132) * 0.7 * lich; save('tiles', col, hgt, 4.2, (512, 512))
def concrete():      # 2 m x 2 m: the yard's old concrete, worn till its stones show
    g, a = scan('gravel_embedded_concrete'); p, b = scan('pebble_cemented_floor'); W = H = 1024; f = np.clip(0.62 * g + 0.62 * p + 0.25 * noise(H, W, 1.2, 44), -2, 2.4); c = S(166, 152, 136) * (1 + 0.23 * f + 0.022 * noise(H, W, 9, 42))[..., None]
    tint = b - b.mean(2, keepdims=True); tint -= tint.mean((0, 1)); save('concrete', c + 0.9 * tint * np.array([1.0, 0.95, 0.9], np.float32), 0.5 + 0.2 * f, 1.6, (512, 512), 82)
def tarmac():      # 2 m x 2 m: grey and open, bleached by the weather
    g, a = scan('asphalt_01'); p, b = scan('gravel_embedded_concrete'); W = H = 1024; f = np.clip(0.5 * g + 0.7 * p + 0.3 * noise(H, W, 1.1, 52), -2, 2.4); c = S(146, 142, 137) * (1 + 0.21 * f + 0.015 * noise(H, W, 12, 51))[..., None]; save('tarmac', c, 0.5 + 0.16 * f, 1.4, (512, 512), 80)
for f in (brick, yardwall, porch, boards, tiles, concrete, tarmac):
    if not ONLY or f.__name__ in ONLY: f()
