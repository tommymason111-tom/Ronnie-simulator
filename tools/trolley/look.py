# RACE A MATE's country (js/trolley/look.js): the ground, walls and bark (ground.webp, a strip of 512 squares), the leaves (leaves.webp) and the sky (sky.webp), made from Poly Haven's CC0 photographs
# (assets/trolley/look/CREDITS.md). The sun never moves in this mode, so how each stone and rut catches it is put into the pictures here, and a phone reads one picture where it'd read three.
#   python3 -I tools/trolley/look.py <a folder to keep the downloads in> [ground] [leaves] [sky]
import json, os, subprocess, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; WHAT = sys.argv[2:] or ['ground', 'leaves', 'sky']; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/trolley/look'); os.makedirs(D, exist_ok=True)
SUN = np.array([-0.609, 0.669, 0.426]); SUN /= np.linalg.norm(SUN)      # (js/trolley/look.js SUN: east, up, south)
LOW_ = np.array([-0.774, 0.326, 0.542])      # (the ground's relief is picked out by a lower one, from the same side: straight down on it, every stone goes flat)
def get(url, name):
    p = os.path.join(D, name)
    if not os.path.exists(p) or not os.path.getsize(p): subprocess.run(['curl', '-sf', '-m', '90', '-o', p, url], check=True)
    return p
def files(k): return json.load(open(get('https://api.polyhaven.com/files/' + k, k + '.files')))
def pic(k, m, size=None, mode='RGB'):
    j = files(k)[m]['1k']; e = 'png' if 'png' in j and 'lpha' in m else 'jpg'; u = j[e]['url']; I = Image.open(get(u, k + '__' + m + '.' + e)); I = Image.fromarray((np.asarray(I, np.float32) / 257).astype(np.uint8)) if I.mode.startswith('I') else I; I = I.convert(mode); I = I.resize((size, size), Image.LANCZOS) if size else I; return np.asarray(I, np.float32) / 255
lin = lambda a: np.where(a < 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
srgb = lambda a: np.clip(np.where(a < 0.0031308, a * 12.92, 1.055 * np.clip(a, 1e-6, None) ** (1 / 2.4) - 0.055), 0, 1)
def blur(a, r):      # (a soft blur, of a plain picture of numbers)
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum(); n = 3 * r; f = lambda q: np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, mode='edge'), k, 'valid'), 1, q); return f(f(a).T).T
save = lambda a, n, q, **o: (Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, n), quality=q, method=6, **o), print(n, os.path.getsize(os.path.join(OUT, n)) // 1000, 'KB'))

# ---------------------------------------------------------------- the ground and the walls. (name, picture, how much of its relief the sun picks out, which way up: 'g' lying down or 'w' stood up, its colour pushed to, how much of that)
G = [('tarmac', 'asphalt_04', 0.5, 'g', (0.088, 0.086, 0.088), 0.9), ('track', 'forest_ground_04', 0.75, 'g', (0.24, 0.175, 0.115), 0.7), ('grass', 'forrest_ground_01', 0.5, 'g', (0.115, 0.150, 0.030), 0.9), ('mud', 'brown_mud_03', 0.9, 'g', (0.115, 0.078, 0.050), 0.7), ('shingle', 'ganges_river_pebbles', 0.8, 'g', (0.33, 0.29, 0.24), 0.6), ('litter', 'leaves_forest_ground', 0.5, 'g', (0.19, 0.115, 0.045), 0.6), ('rough', 'grass_path_2', 0.7, 'g', (0.235, 0.205, 0.100), 0.7), ('soil', 'brown_mud', 0.9, 'g', (0.125, 0.082, 0.055), 0.8),
     ('brick', 'castle_brick_07', 0.6, 'w', (0.27, 0.115, 0.068), 0.6), ('brick2', 'red_brick_03', 0.6, 'w', (0.30, 0.15, 0.10), 0.6), ('rock', 'rock_wall_02', 0.8, 'w', (0.26, 0.235, 0.20), 0.8), ('wood', 'weathered_brown_planks', 0.6, 'w', (0.24, 0.185, 0.135), 0.6), ('bark', 'bark_brown_02', 0.8, 'w', (0.17, 0.125, 0.085), 0.7), ('slate', 'roof_slates_02', 0.7, 'w', (0.12, 0.12, 0.135), 0.7)]
def ground():
    L = []
    for n, k, r, way, to, much in G:
        a = lin(pic(k, 'Diffuse', 512)); nm = pic(k, 'nor_gl', 512) * 2 - 1; nm /= np.linalg.norm(nm, axis=2, keepdims=True) + 1e-6; S = np.array([LOW_[0], -LOW_[2], LOW_[1]]) if way == 'g' else np.array([0.55, 0.42, 0.72]); S = S / np.linalg.norm(S)
        f = np.clip((nm * S).sum(2) / S[2], 0, 2.6); f = 1 + (f - 1) * r; f /= f.mean(); a = a * f[..., None]; m = a.reshape(-1, 3).mean(0); t = np.array(to); a = a * (1 + (t / m - 1) * much); L.append(srgb(np.clip(a, 0, 1)))
    print([g[0] for g in G]); save(np.concatenate(L, 0), 'ground.webp', 80)

# ---------------------------------------------------------------- leaves: sprays put together out of single leaves, clumps of grass, reeds, ferns
def spr(k, d, a, box, h, cut=1.0):      # (one leaf cut out of a sheet: a box in it, 0 to 1 (comps), how tall it's wanted; cut: how much of it down from the top)
    C = pic(k, d); A = pic(k, a, None, 'L'); lab, q = box[4]; m = lab == q; m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1); A = A * np.kron(m, np.ones((4, 4))) * 1.0; H, W = A.shape; x0, y0, x1, y1 = [int(v * W) for v in box[:4]]; y1 = int(y0 + (y1 - y0) * cut); c, al = C[y0:y1, x0:x1], A[y0:y1, x0:x1]; ys, xs = np.where(al > 0.3); c, al = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1], al[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    I = Image.fromarray((np.dstack([c, al]) * 255).astype(np.uint8), 'RGBA'); return I.resize((max(2, int(I.width * h / I.height)), h), Image.LANCZOS)
def comps(k, d, a, n, h0=60):      # (every separate thing on a sheet, biggest first)
    A = pic(k, a, None, 'L') > 0.6; H, W = A.shape; s = 4; B = A[:H // s * s, :W // s * s].reshape(H // s, s, W // s, s).any((1, 3)); lab = np.zeros(B.shape, int); L = []; q = 0
    for y, x in zip(*np.where(B)):
        if lab[y, x]: continue
        q += 1; st = [(y, x)]; lab[y, x] = q; b = [x, y, x, y]; c = 0
        while st:
            i, j = st.pop(); c += 1; b = [min(b[0], j), min(b[1], i), max(b[2], j), max(b[3], i)]
            for e, f in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                if 0 <= e < B.shape[0] and 0 <= f < B.shape[1] and B[e, f] and not lab[e, f]: lab[e, f] = q; st.append((e, f))
        if (b[3] - b[1]) * s >= h0 or (b[2] - b[0]) * s >= h0: L.append((c, [b[0] * s / W, b[1] * s / H, (b[2] + 1) * s / W, (b[3] + 1) * s / H, (lab, q)]))
    L.sort(key=lambda t: -t[0]); return [b for _, b in L[:n]]
def tint(I, m, sat=1.0):
    a = np.asarray(I, np.float32) / 255; c = lin(a[..., :3]) * np.array(m); g = c.mean(2, keepdims=True); c = g + (c - g) * sat; return Image.fromarray((np.dstack([srgb(np.clip(c, 0, 1)), a[..., 3]]) * 255).astype(np.uint8), 'RGBA')
def spray(W, H, leaves, n, size, R, seed, twig=(74, 58, 40), spread=1.0, wide=1.0):      # (a bough: twigs out from the bottom middle, leaves both sides of each, the back ones darker)
    from PIL import ImageDraw
    r = np.random.default_rng(seed); I = Image.new('RGBA', (W, H), (0, 0, 0, 0)); tips = []
    for i in range(R): a = (i / max(1, R - 1) - 0.5) * 2.5 * spread + r.normal(0, 0.1); l = H * (0.93 - 0.32 * abs(a) / 1.3) * r.uniform(0.82, 1.0); tips.append((a, l))
    P = []
    for a, l in tips:
        x, y = W / 2, H * 0.99
        for t in range(26): u = t / 25; q = a * (0.45 + 0.75 * u); x += np.sin(q) * l / 26 * wide; y -= np.cos(q) * l / 26; P.append((x, y, q, u, a))
    d = ImageDraw.Draw(I)
    for i in range(len(P) - 1):
        if P[i][4] == P[i + 1][4]: d.line([P[i][:2], P[i + 1][:2]], fill=twig + (255,), width=int(1 + 4 * (1 - P[i][3])))
    pick = [P[i] for i in r.integers(0, len(P), n) if P[i][3] > 0.16]; pick.sort(key=lambda p: r.random())
    for i, (x, y, q, u, _) in enumerate(pick):
        k = i / len(pick); s = r.choice([-1, 1]); L = leaves[r.integers(len(leaves))]; z = size * r.uniform(0.65, 1.15); L = L.resize((max(3, int(L.width * z / L.height)), max(4, int(z))), Image.LANCZOS); sh = 0.42 + 0.62 * k + r.normal(0, 0.09); L = tint(L, (sh * r.uniform(0.92, 1.12), sh, sh * r.uniform(0.8, 1.05)))
        J = Image.new('RGBA', (L.height * 2 + 6,) * 2, (0, 0, 0, 0)); J.alpha_composite(L, (L.height + 3 - L.width // 2, 3)); an = -np.degrees(q + s * r.uniform(0.4, 1.25)); J = J.rotate(an, Image.BICUBIC); px, py = int(x - J.width / 2), int(y - J.height / 2)
        if px < -J.width or py < -J.height: continue
        T = Image.new('RGBA', (W, H), (0, 0, 0, 0)); T.paste(J, (px, py)); I.alpha_composite(T)
    a = np.asarray(I).copy(); a[:2] = a[:, :2] = a[:, -2:] = 0; return Image.fromarray(a, 'RGBA')
def bleed(I):      # (the colour carried out past the edges, so a leaf far away hasn't a dark rim)
    a = np.asarray(I, np.float32) / 255; al = a[..., 3:]; c = a[..., :3] * al; w = al.copy(); oc, ow = c.copy(), w.copy()
    for r in (2, 4, 8, 16, 40): B = np.asarray([blur(q, r) for q in np.moveaxis(np.dstack([c, w]), 2, 0)]); B = np.moveaxis(B, 0, 2); m = (ow < 0.02); f = np.where(m & (B[..., 3:] > 1e-4), B[..., :3] / np.maximum(B[..., 3:], 1e-4), 0); oc = np.where(m, f, oc); ow = np.where(m & (B[..., 3:] > 1e-4), 1, ow)
    c = np.where(al > 0.02, a[..., :3], oc); return np.dstack([c, al[..., 0]])
def leaves():
    A = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); isl = [spr('island_tree_01', 'leaves_diff', 'leaves_alpha', b, 90) for b in comps('island_tree_01', 'leaves_diff', 'leaves_alpha', 8)]
    oak = [tint(b, (0.95, 1.25, 0.85), 0.92) for b in isl]; haw = [tint(b, (0.72, 1.12, 0.8), 0.85) for b in isl]; gold = [tint(b, (1.5, 1.2, 0.6), 1.0) for b in isl]
    A.paste(spray(512, 512, oak, 900, 46, 10, 3), (0, 0)); A.paste(spray(512, 512, oak + oak + gold, 620, 48, 9, 8, spread=1.1), (512, 0)); A.paste(spray(512, 256, haw, 1500, 21, 17, 5, spread=1.3, wide=1.75), (0, 512))
    # (grass: five or so real clumps, side by side and in front of each other)
    k = 'grass_medium_01'; C = [b for b in comps(k, 'Diffuse', 'Alpha', 40) if b[1] > 0.72 and 0.12 < b[2] - b[0] < 0.36 and b[3] - b[1] < 0.2]; r = np.random.default_rng(4); S = Image.new('RGBA', (512, 256), (0, 0, 0, 0)); print('clumps', len(C)); cl = [tint(spr(k, 'Diffuse', 'Alpha', b, 200, 0.86), (1.25, 1.1, 0.7)) for b in C]
    for i in range(15): g = cl[i % len(cl)]; h = int(r.uniform(120, 236)); g = g.resize((int(g.width * h / g.height * 0.8), h), Image.LANCZOS); g = tint(g, (0.55 + i * 0.045,) * 3); x = int(r.uniform(-20, 512 - g.width + 20)); U = Image.new('RGBA', S.size, (0, 0, 0, 0)); U.paste(g, (x, 256 - h + 6)); S.alpha_composite(U)
    A.paste(S, (0, 768))
    # (reeds: long blades, and a brown head or two)
    k = 'grass_medium_02'; bl = [spr(k, 'dry_diff', 'Alpha', b, 480) for b in comps(k, 'Diffuse', 'Alpha', 14) if b[3] - b[1] > 0.5]; S = Image.new('RGBA', (256, 512), (0, 0, 0, 0)); print('blades', len(bl))
    for i in range(34): g = bl[i % len(bl)]; h = int(r.uniform(250, 500)); g = g.resize((max(5, int(g.width * h / g.height * r.uniform(0.35, 0.6))), h), Image.LANCZOS); g = tint(g, tuple((0.5 + i * 0.022) * v for v in (1.1, 0.98, 0.62))).rotate(r.normal(0, 7), Image.BICUBIC, expand=True); x = int(r.normal(128, 38) - g.width / 2); U = Image.new('RGBA', S.size, (0, 0, 0, 0)); U.paste(g, (x, 512 - g.height + 14)); S.alpha_composite(U)
    A.paste(S, (512, 512))
    F = [b for b in comps('fern_02', 'Diffuse', 'Alpha', 8) if b[3] - b[1] > 0.3]; S = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); print('ferns', len(F))
    for i in range(9): g = spr('fern_02', 'Diffuse', 'Alpha', F[i % len(F)], 215); g = tint(g, tuple((0.75 + i * 0.05) * v for v in (1.7, 1.5, 0.8))); a = (i * 37 % 100) / 50 - 1; J = Image.new('RGBA', (440, 440), (0, 0, 0, 0)); J.paste(g, (220 - g.width // 2, 10)); J = J.rotate(-a * 72, Image.BICUBIC); S.alpha_composite(Image.fromarray(np.asarray(J)[220 - 250 if False else 0:246, 92:348]) if False else J.crop((92, 0, 348, 232)), (0, 24))
    A.paste(S, (768, 512))
    N = [spr('nettle_plant', 'Diffuse', 'Alpha', b, 90) for b in comps('nettle_plant', 'Diffuse', 'Alpha', 24) if b[2] - b[0] < 0.4]; A.paste(spray(256, 256, [tint(b, (1.25, 1.15, 0.7)) for b in N], 110, 58, 6, 12, twig=(70, 84, 40)), (768, 768)); W = [spr('weed_plant_02', 'Diffuse', 'Alpha', b, 90) for b in comps('weed_plant_02', 'Diffuse', 'Alpha', 6)]; del W
    a = bleed(A); a[..., 3] = np.clip((a[..., 3] - 0.12) * 1.35, 0, 1); save(a, 'leaves.webp', 82, alpha_quality=70, exact=True); Image.alpha_composite(Image.new('RGBA', A.size, (150, 170, 190, 255)), A).convert('RGB').save(os.path.join(D, 'leaves_seen.jpg'))

# ---------------------------------------------------------------- the sky: a real day's, white cloud on plain blue, turned so its sun's where ours is and stood up a bit so it's as high, with the hills across the way along the bottom
def hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); s = b[i:j].split(); H, W = int(s[1]), int(s[3]); d = b[j + 1:]; o = np.zeros((H, W, 4), np.uint8); q = 0
    for y in range(H):
        q += 4
        for c in range(4):
            x = 0
            while x < W:
                n = d[q]; q += 1
                if n > 128: n -= 128; o[y, x:x + n, c] = d[q]; q += 1
                else: o[y, x:x + n, c] = np.frombuffer(d, np.uint8, n, q); q += n
                x += n
    e = o[..., 3:].astype(np.float32); return o[..., :3].astype(np.float32) * np.exp2(e - 136) * (e > 0)
SKIES = (('kloofendal_38d_partly_cloudy_puresky', 0.4), ('syferfontein_18d_clear_puresky', 0.6)); SW, SH, LOW, TOP = 2048, 640, -3.0, 66.0      # (degrees)
def one(SKY):
    a = hdr(get(files(SKY)['hdri']['2k']['hdr']['url'], SKY + '_2k.hdr')); H, W = a.shape[:2]; q = a[: H // 2].sum(2); q = blur(q, 12); y, x = np.unravel_index(q.argmax(), q.shape); el0 = 90 - 180 * y / H; print('its sun', el0, 'up, at', x / W)
    el = TOP - (np.arange(SH) + 0.5) / SH * (TOP - LOW); want = np.degrees(np.arcsin(SUN[1])); k = el0 / want; src = np.where(el < want, el * k, el0 + (el - want) * (90 - el0) / (90 - want)); src = np.maximum(src, 0.7); row = np.clip((90 - src) / 180 * H, 0, H - 1.01)
    az = np.degrees(np.arctan2(SUN[0], SUN[2])) % 360; col = (x + (np.arange(SW) / SW * 360 - az) / 360 * W * 1.0) % W      # (across: which way as three.js turns it, 0 is south, on round to the east)
    r0, c0 = row.astype(int), col.astype(int); fr, fc = (row - r0)[:, None, None], (col - c0)[None, :, None]; g = lambda r, c: a[r % H][:, c % W]; b = (g(r0, c0) * (1 - fc) + g(r0, c0 + 1) * fc) * (1 - fr) + (g(np.minimum(r0 + 1, H - 1), c0) * (1 - fc) + g(np.minimum(r0 + 1, H - 1), c0 + 1) * fc) * fr
    return b / np.median(b), el, az
def sky():
    L = [(one(k), w) for k, w in SKIES]; b = sum(np.minimum(o[0], 14) * w for o, w in L); el, az = L[0][0][1:]
    D3 = np.stack(np.broadcast_arrays(np.cos(np.radians(el))[:, None] * np.sin(np.arange(SW) / SW * 2 * np.pi)[None], np.sin(np.radians(el))[:, None], np.cos(np.radians(el))[:, None] * np.cos(np.arange(SW) / SW * 2 * np.pi)[None]), 2); cs = np.clip((D3 * SUN).sum(2), 0, 1); b = b / (1 + 1.5 * cs ** 3)[..., None]; b = b / (1 + b * 0.10) * 0.43; lum = b.mean(2, keepdims=True); b = np.maximum(lum + (b - lum) * np.where(b[..., 2:] > b[..., :1], 1.65 + 1.5 * cs[..., None] ** 3, 0.15), 0.02)      # (the blue properly blue, nothing in it gold)
    low = np.exp(-np.maximum(el, 0) / 9)[:, None, None]; b = b * (1 - low * 0.35) + np.array([0.42, 0.56, 0.70]) * low * 0.35; b += np.array([1.0, 0.99, 0.96]) * (cs ** 2500 * 9 + cs ** 260 * 0.35)[..., None]
    f = lambda v: np.clip(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0, 1); b = f(b * 0.86)
    # (hills: three lines of them, each further off and more the colour of the air)
    rnd = np.random.default_rng(11); th = np.arange(SW) / SW * 2 * np.pi; hz = b[np.argmin(np.abs(el - 1.2))]; hz = np.asarray([np.convolve(np.r_[c[-200:], c, c[:200]], np.ones(401) / 401, 'valid') for c in hz.T]).T
    def line(amp, base, fs, seed): r = np.random.default_rng(seed); return base + amp * sum(np.sin(th * n + r.uniform(0, 6.3)) / n ** 0.75 for n in fs)
    for amp, base, air, seed, tr in ((0.55, 2.7, 0.72, 1, 0.05), (0.40, 1.65, 0.50, 2, 0.12), (0.26, 0.85, 0.30, 3, 0.26)):
        h = line(amp, base, (2, 3, 5, 7, 11, 17), seed) + tr * np.convolve(np.r_[rnd.random(SW), np.zeros(6)], np.ones(7) / 3, 'valid') * (line(0.5, 0.5, (3, 7, 13), seed + 9) > 0.35); m = np.clip((h[None] - el[:, None]) / 0.10, 0, 1)[..., None]; c = hz * air + np.array([0.045, 0.070, 0.060]) * (1 - air) * (1 + 1.2 * np.clip(-np.cos(th - np.radians(az)), 0, 1))[:, None]; b = b * (1 - m) + c[None] * m
    print('the air, away from the sun and towards it', [srgb(hz[int((az + d) % 360 / 360 * SW)]).round(3).tolist() for d in (180, 90, 45, 0)]); save(srgb(b), 'sky.webp', 86)
for w in WHAT: globals()[w]()
