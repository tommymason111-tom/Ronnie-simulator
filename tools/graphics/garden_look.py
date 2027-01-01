# LEWIS'S GARDEN'S PICTURES (js/levels/gardenlook.js): real leaves put together into sprays, strands and climbers (leaves.webp), and the ground, the boards, brick and tiles (ground.webp, a strip of 512 squares, how
# high each bit stands in its see-through channel), from Poly Haven's CC0 photographs and scans (assets/garden/look/CREDITS.md). After tools/trolley/look.py's way of doing it.
#   python3 -I tools/graphics/garden_look.py <a folder to keep the downloads in> [ground] [leaves]
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
D = sys.argv[1]; WHAT = sys.argv[2:] or ['ground', 'leaves']; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/garden/look'); os.makedirs(D, exist_ok=True); os.makedirs(OUT, exist_ok=True)
def get(url, name):
    p = os.path.join(D, name)
    if not os.path.exists(p) or not os.path.getsize(p): subprocess.run(['curl', '-sf', '-m', '90', '-o', p, url], check=True)
    return p
def pic(k, m, size=None, mode='RGB'):
    j = json.load(open(get('https://api.polyhaven.com/files/' + k, k + '.files')))[m]['1k']; e = 'png' if 'png' in j and 'lpha' in m else 'jpg'; I = Image.open(get(j[e]['url'], k + '__' + m + '.' + e))
    if I.mode.startswith('I'): I = Image.fromarray((np.asarray(I, np.float32) / 257).astype(np.uint8))
    I = I.convert(mode); return np.asarray(I.resize((size, size), Image.LANCZOS) if size else I, np.float32) / 255
lin = lambda a: np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.clip(np.where(a < 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - 0.055), 0, 1)
def blur(a, r):
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum(); n = 3 * r; f = lambda q: np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, mode='edge'), k, 'valid'), 1, q); return f(f(a).T).T
def save(a, n, q): p = os.path.join(OUT, n); Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(p, quality=q, method=6, exact=True); print(n, a.shape, os.path.getsize(p) // 1000, 'KB')

# ---------------------------------------------------------------- lying down and stood up: (what for, picture, its colour pushed to (linear), how much of that, turned a quarter)
G = [('lawn', 'forrest_ground_01', (0.072, 0.108, 0.026), 0.94, 0), ('soil', 'farm_soil', (0.070, 0.048, 0.031), 0.8, 0), ('fence', 'wood_planks_grey', (0.20, 0.155, 0.11), 0.75, 0), ('loglap', 'weathered_plank_siding', (0.20, 0.105, 0.055), 0.7, 0),
     ('brick', 'red_brick_03', (0.235, 0.105, 0.070), 0.7, 0), ('tiles', 'clay_roof_tiles_02', (0.115, 0.070, 0.054), 0.85, 0), ('bark', 'bark_willow', (0.120, 0.095, 0.068), 0.8, 0), ('concrete', 'concrete_pavement', (0.235, 0.225, 0.205), 0.8, 0)]
def ground():
    L = []
    for n, k, to, much, turn in G:
        a = lin(pic(k, 'Diffuse', 512)); m = a.reshape(-1, 3).mean(0); a = a * (1 + (np.array(to) / m - 1) * much); h = pic(k, 'Displacement', 512, 'L'); lo, hi = np.percentile(h, 1), np.percentile(h, 99); h = np.clip((h - lo) / (hi - lo + 1e-6), 0, 1)
        if n == 'lawn': a = a * (0.55 + 0.9 * h[..., None])      # (dark down between the blades)
        q = np.dstack([srgb(a), 0.5 + 0.5 * h]); L.append(np.rot90(q, turn) if turn else q)
    print([g[0] for g in G]); save(np.concatenate(L, 0), 'ground.webp', 78)

# ---------------------------------------------------------------- leaves
def comps(k, d, a, n, h0=60, box=(0, 0, 1, 1)):      # (every separate thing on a sheet, biggest first, cut out)
    C = pic(k, d); A = pic(k, a, None, 'L') if a else (C.max(2) > 0.07) * 1.0; H, W = A.shape; s = 4; B = (A > 0.6)[:H // s * s, :W // s * s].reshape(H // s, s, W // s, s).any((1, 3)); lab = np.zeros(B.shape, int); L = []; q = 0
    for y, x in zip(*np.where(B)):
        if lab[y, x]: continue
        q += 1; st = [(y, x)]; lab[y, x] = q; b = [x, y, x, y]; c = 0
        while st:
            i, j = st.pop(); c += 1; b = [min(b[0], j), min(b[1], i), max(b[2], j), max(b[3], i)]
            for e, f in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= e < B.shape[0] and 0 <= f < B.shape[1] and B[e, f] and not lab[e, f]: lab[e, f] = q; st.append((e, f))
        b = [b[0] * s, b[1] * s, (b[2] + 1) * s, (b[3] + 1) * s]
        if (b[3] - b[1] >= h0 or b[2] - b[0] >= h0) and b[0] >= box[0] * W and b[1] >= box[1] * H and b[2] <= box[2] * W and b[3] <= box[3] * H: L.append((c, b, q))
    L.sort(key=lambda t: -t[0]); out = []
    for c, (x0, y0, x1, y1), q in L[:n]:
        m = np.kron(lab[y0 // s:y1 // s, x0 // s:x1 // s] == q, np.ones((s, s))); al = A[y0:y1, x0:x1] * m; out.append(Image.fromarray((np.dstack([C[y0:y1, x0:x1], al]) * 255).astype(np.uint8), 'RGBA'))
    return out
def up(I):      # (stood up on its stalk: its long way turned upright, stalk down: the thin end's the bottom)
    a = np.asarray(I, np.float32)[..., 3] / 255; y, x = np.nonzero(a > 0.5); p = np.stack([x - x.mean(), y - y.mean()]); w, v = np.linalg.eigh(np.cov(p)); d = v[:, 1]; an = np.degrees(np.arctan2(d[0], -d[1])); J = I.rotate(an, Image.BICUBIC, expand=True); J = J.crop(J.getbbox())
    b = np.asarray(J)[..., 3] > 128; r = b.sum(1); n = len(r); return J.rotate(180) if r[:n // 4].sum() > r[-n // 4:].sum() else J
def tint(I, m, sat=1.0):
    a = np.asarray(I, np.float32) / 255; c = lin(a[..., :3]) * np.array(m); g = c.mean(2, keepdims=True); c = g + (c - g) * sat; return Image.fromarray((np.dstack([srgb(np.clip(c, 0, 1)), a[..., 3]]) * 255).astype(np.uint8), 'RGBA')
def to(Ls, c, much=0.8):      # (a set of leaves brought to one colour, each keeping some of its own)
    out = []
    for I in Ls: a = np.asarray(I, np.float32) / 255; w = a[..., 3:] > 0.5; m = (lin(a[..., :3]) * w).sum((0, 1)) / max(1, w.sum()); out.append(tint(I, 1 + (np.array(c) / np.maximum(m, 1e-3) - 1) * much))
    return out
def drop(I, L, x, y, size, ang, k, r, hang=True):      # (one leaf laid on, hung by its stalk at x, y; ang: 0 points up, clockwise)
    z = max(4, size); L = L.resize((max(3, int(L.width * z / L.height)), int(z)), Image.LANCZOS); L = tint(L, (k * r.uniform(0.88, 1.12), k, k * r.uniform(0.75, 1.1))); n = L.height * 2 + 6; J = Image.new('RGBA', (n, n), (0, 0, 0, 0)); J.alpha_composite(L, (n // 2 - L.width // 2, n // 2 - L.height if hang else n // 2 - L.height // 2))
    J = J.rotate(-np.degrees(ang), Image.BICUBIC); px, py = int(x - n / 2), int(y - n / 2); sx, sy = max(0, -px), max(0, -py)
    if px + n <= 0 or py + n <= 0 or px >= I.width or py >= I.height: return
    I.alpha_composite(J, (max(0, px), max(0, py)), (sx, sy, min(n, I.width - px), min(n, I.height - py)))
def edge(I): a = np.asarray(I).copy(); a[:3] = a[-3:] = 0; a[:, :3] = a[:, -3:] = 0; return Image.fromarray(a, 'RGBA')
def spray(W, H, leaves, n, size, R, seed, twig=(74, 58, 40), spread=1.0, wide=1.0, arch=0.75):      # (a bough: twigs out from the bottom middle, leaves both sides of each, the back ones darker)
    r = np.random.default_rng(seed); I = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(I); P = []
    for i in range(R):
        a = (i / max(1, R - 1) - 0.5) * 2.5 * spread + r.normal(0, 0.1); l = H * (0.93 - 0.32 * abs(a) / 1.3) * r.uniform(0.82, 1.0); x, y = W / 2, H * 0.985; was = None
        for t in range(30):
            u = t / 29; q = a * (0.45 + arch * u); x += np.sin(q) * l / 30 * wide; y -= np.cos(q) * l / 30; P.append((x, y, q, u))
            if was: d.line([was, (x, y)], fill=twig + (255,), width=int(1 + 4 * (1 - u)))
            was = (x, y)
    pick = [P[i] for i in r.integers(0, len(P), n) if P[i][3] > 0.14]
    for i, (x, y, q, u) in enumerate(pick): k = i / len(pick); drop(I, leaves[r.integers(len(leaves))], x, y, size * r.uniform(0.65, 1.15), q + r.choice([-1, 1]) * r.uniform(0.35, 1.3), 0.40 + 0.66 * k + r.normal(0, 0.09), r)
    return edge(I)
def mat(W, H, leaves, n, size, seed, flowers=(), nf=0, fs=60, vine=True):      # (a climber: leaves hanging all over, like tiles on a roof, thinning out at the edge, flowers on top)
    r = np.random.default_rng(seed); I = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(I)
    if vine:
        for _ in range(9):
            x, y, q = W / 2 + r.normal(0, W * 0.1), H * 0.97, r.normal(0, 0.45)
            for t in range(40): X, Y = x + np.sin(q) * H / 42, y - np.cos(q) * H / 42; d.line([(x, y), (X, Y)], fill=(70, 54, 38, 255), width=3 if t < 20 else 2); x, y = X, Y; q += r.normal(0, 0.16)
    def at(): 
        while True:
            x, y = r.uniform(0.04, 0.96), r.uniform(0.03, 0.93); e = ((x - 0.5) / 0.47) ** 2 + ((y - 0.5) / 0.48) ** 2
            if e < 1 - 0.35 * r.random() ** 2: return x * W, y * H
    for i in range(n): k = i / n; x, y = at(); drop(I, leaves[r.integers(len(leaves))], x, y, size * r.uniform(0.6, 1.15), np.pi + r.normal(0, 0.8), 0.34 + 0.72 * k + r.normal(0, 0.1), r)
    for i in range(nf): x, y = at(); drop(I, flowers[r.integers(len(flowers))], x, y, fs * r.uniform(0.75, 1.15), r.uniform(0, 6.28), r.uniform(0.82, 1.08), r, False)
    return edge(I)
def strand(W, H, leaves, seed, size=88):      # (a willow's hanging stem: narrow leaves both sides all the way down, shorter to the tip)
    r = np.random.default_rng(seed); I = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(I); X = lambda y: W / 2 + np.sin(y / 120 + seed) * W * 0.05; P = [(X(y), y) for y in range(0, H - 20, 8)]; d.line(P, fill=(104, 104, 48, 255), width=3)
    L = [(y, s) for y in np.arange(0, H - 46, 11.0) for s in (-1, 1)]; r.shuffle(L)
    for i, (y, s) in enumerate(L): t = y / H; drop(I, leaves[r.integers(len(leaves))], X(y), y, min(size * r.uniform(0.7, 1.1) * (1.05 - 0.45 * t), H - 4 - y), np.pi - s * r.uniform(0.18, 0.62), 0.5 + 0.55 * i / len(L) + r.normal(0, 0.08), r)
    return edge(I)
def bleed(I):      # (the colour carried out past the edges, so a leaf far away hasn't a dark rim)
    a = np.asarray(I, np.float32) / 255; al = a[..., 3:]; c = a[..., :3] * al; w = al.copy(); oc, ow = c.copy(), w.copy()
    for r in (2, 4, 8, 16, 40): B = np.asarray([blur(q, r) for q in np.moveaxis(np.dstack([c, w]), 2, 0)]); B = np.moveaxis(B, 0, 2); m = (ow < 0.02); f = np.where(m & (B[..., 3:] > 1e-4), B[..., :3] / np.maximum(B[..., 3:], 1e-4), 0); oc = np.where(m, f, oc); ow = np.where(m, B[..., 3:], ow)
    return np.dstack([np.where(al > 0.02, a[..., :3], oc), al[..., 0]])
# where each picture is in the sheet, 2048 x 1024: js/levels/gardenlook.js UV says the same
CELLS = {'willow': (0, 0, 512, 512), 'hedge': (512, 0, 512, 512), 'ivy': (1024, 0, 512, 512), 'clem': (1536, 0, 512, 512), 'rose': (0, 512, 512, 512), 'strand': (512, 512, 128, 512), 'strand2': (640, 512, 128, 512), 'fir': (768, 512, 256, 512), 'shrub': (1024, 512, 512, 512), 'bloom': (1536, 512, 512, 256), 'grass': (1536, 768, 384, 256), 'fern': (1920, 768, 128, 256)}
def leaves():
    A = Image.new('RGBA', (2048, 1024), (0, 0, 0, 0)); put = lambda n, I: A.paste(I.resize(CELLS[n][2:], Image.LANCZOS) if I.size != CELLS[n][2:] else I, CELLS[n][:2])
    wil = [up(I) for I in comps('shrub_02', 'Diffuse', 'Alpha', 12, 150, (0.2, 0, 1, 0.9)) if I.width < 260]; wil = to([I for I in wil if I.height / max(1, I.width) > 3.2], (0.135, 0.190, 0.045), 0.85); print('willow', len(wil))
    per = comps('periwinkle_plant', 'Diffuse', None, 30, 40, (0.13, 0, 1, 1)); fl = [I for I in per if (lambda a, w: a[..., 2][w].mean() > 0.4)(np.asarray(I, np.float32) / 255, np.asarray(I)[..., 3] > 128)]; pl = [up(I) for I in per if I not in fl]; pl = [I for I in pl if 1.5 < I.height / max(1, I.width) < 3.3]
    print('periwinkle', len(pl), 'flowers', len(fl)); prv = to(pl, (0.050, 0.098, 0.022), 0.85); prl = to(pl, (0.085, 0.140, 0.030), 0.8)
    isl = [up(I) for I in comps('island_tree_01', 'leaves_diff', 'leaves_alpha', 8)]; isl = to(isl, (0.060, 0.105, 0.026), 0.8)
    bir = [up(I) for I in comps('shrub_01', 'Diffuse', 'Alpha', 12, 120, (0, 0, 1, 0.9)) if 1.1 < I.height / max(1, I.width) < 2.2 and (np.asarray(I)[..., 3] > 128).mean() > 0.5 and (lambda a: a[..., 1][a[..., 3] > 0.5].mean() > a[..., 0][a[..., 3] > 0.5].mean())(np.asarray(I, np.float32) / 255)]; hrt = [up(I) for I in comps('shrub_03', 'Diffuse', 'Alpha', 9, 110, (0, 0, 0.72, 0.95))]; hrt = [I for I in hrt if 0.8 < I.height / max(1, I.width) < 1.8]; print('birch', len(bir), 'heart', len(hrt))
    ivy = to(hrt, (0.038, 0.078, 0.022), 0.85); clm = to(bir, (0.052, 0.100, 0.026), 0.85); ros = to(bir, (0.058, 0.092, 0.030), 0.85)
    put('willow', spray(512, 512, wil, 560, 92, 11, 3, twig=(112, 98, 52), arch=1.0)); put('hedge', spray(512, 512, prv + prl, 1500, 40, 15, 5, spread=1.15)); put('ivy', mat(512, 512, ivy, 330, 58, 7)); put('shrub', spray(512, 512, isl + prv, 760, 56, 11, 9, spread=1.05))
    pur = [tint(I, (0.42, 0.34, 1.0), 1.0) for I in fl]; pink = [tint(I, (1.0, 0.85, 0.82), 0.9) for I in fl]; whi = [tint(I, (0.9, 3.2, 1.3), 0.35) for I in fl]
    put('clem', mat(512, 512, clm, 380, 72, 11, pur, 17, 84)); put('rose', mat(512, 512, ros, 400, 66, 12, pink, 19, 70)); B = spray(512, 256, prl, 620, 30, 15, 15, spread=1.25, wide=1.7); r = np.random.default_rng(5)
    for i in range(46): a = np.asarray(B)[..., 3]; ys, xs = np.nonzero(a[:190] > 200); j = r.integers(len(ys)); drop(B, (whi + pink)[r.integers(len(whi + pink))], xs[j], ys[j], r.uniform(20, 31), r.uniform(0, 6.28), r.uniform(0.8, 1.05), r, False)
    put('bloom', edge(B)); put('strand', strand(128, 512, [I for I in wil], 1, 64)); put('strand2', strand(128, 512, [I for I in wil], 2, 58))
    tw = [I for I in comps('fir_tree_01', 'twig_diff', 'twig_alpha', 8, 90, (0.2, 0, 1, 0.85))]; tw = to(tw, (0.034, 0.064, 0.026), 0.8); print('fir', len(tw)); F = Image.new('RGBA', (256, 512), (0, 0, 0, 0)); d = ImageDraw.Draw(F); d.line([(128, 508), (128, 30)], fill=(74, 56, 40, 255), width=5); r = np.random.default_rng(8)
    N = 46
    for i in range(N): t = i / (N - 1); s = 1 if i % 2 else -1; drop(F, tw[r.integers(len(tw))], 128, 500 - 440 * t, 150 * (1 - 0.55 * t), s * r.uniform(0.75, 1.15) * (1 - 0.45 * t), 0.55 + 0.5 * r.random(), r)
    put('fir', edge(F))
    k = 'grass_medium_01'; cl = [I for I in comps(k, 'Diffuse', 'Alpha', 40, 60, (0, 0.72, 1, 1)) if 122 < I.width < 369 and I.height < 205]; cl = to(cl, (0.095, 0.145, 0.034), 0.85); print('clumps', len(cl)); S = Image.new('RGBA', (384, 256), (0, 0, 0, 0)); r = np.random.default_rng(4)
    for i in range(13): g = cl[i % len(cl)]; h = int(r.uniform(120, 236)); g = tint(g.resize((int(g.width * h / g.height * 0.7), h), Image.LANCZOS), (0.55 + i * 0.045,) * 3); x = int(r.uniform(-20, max(-10, 384 - g.width + 20))); U = Image.new('RGBA', S.size, (0, 0, 0, 0)); U.paste(g, (x, 254 - h)); S.alpha_composite(U)
    put('grass', edge(S)); fe = comps('fern_02', 'Diffuse', 'Alpha', 6, 200); fe = [up(I) for I in fe]; fe = to([I for I in fe if I.height / max(1, I.width) > 1.8] or fe, (0.065, 0.125, 0.028), 0.8); F = Image.new('RGBA', (128, 256), (0, 0, 0, 0)); drop(F, fe[0], 64, 252, 248, 0, 1.0, r); put('fern', edge(F))
    save(bleed(A), 'leaves.webp', 84)
for w in WHAT: globals()[w]()
