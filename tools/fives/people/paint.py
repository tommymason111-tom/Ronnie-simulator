# paint.py: what each thing's made of, worked out dot by dot: colour (as light, 0 to 1), how far it stands out (10 cm units) and, for the skin
# and clothes, the bumps in their own pictures. D is one part's dots: p where, n facing, s where on the piece's own picture
import os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import mh
from geo import *
from atlas import lin, srgb
X = mh.MHX; FONTS = os.environ['THINGS_WORK'] + '/fonts'; _P, _G = {}, {}
def pic(path, mode='RGB'):
    k = (path, mode)
    if k not in _P: _P[k] = np.asarray(Image.open(path).convert(mode)).astype('f4') / 255
    return _P[k]
def look(im, s, order=1):
    """a picture's colour at places s (across, up; 0 to 1)"""
    h, w = im.shape[:2]; x, y = s[:, 0] * w - 0.5, (1 - s[:, 1]) * h - 0.5; f = lambda c: nd.map_coordinates(c, [y, x], order=order, mode='nearest', prefilter=order > 1); return f(im) if im.ndim == 2 else np.stack([f(im[:, :, i]) for i in range(im.shape[2])], 1)
def lattice(seed, n=64):
    if seed not in _G: _G[seed] = np.random.default_rng(seed).random((n, n, n)).astype('f4') * 2 - 1
    return _G[seed]
def noise(p, size, seed=0, oct=3, rough=0.5):
    """cloudy noise through the air, -1 to 1 or so; size: its biggest lumps (10 cm units, or three, for noise stretched one way)"""
    p = np.asarray(p) / np.asarray(size, float); out, a, t = 0, 1.0, 0
    for o in range(oct): g = lattice(seed * 7 + o); q = p * 2 ** o + 17.3 * (o + seed); out = out + a * nd.map_coordinates(g, np.moveaxis(q % 64, -1, 0), order=1, mode='grid-wrap'); t += a; a *= rough
    return out / t * 1.7
def spots(p, size, seed=0, thick=1.0):
    """how far each place is from the nearest of a scatter of points, one to each little box of space: 0 at a point, about 1 between them"""
    q = np.asarray(p) / size; c = np.floor(q).astype(int); best = np.full(len(q), 9.0); who = np.zeros(len(q)); r = np.random.default_rng(seed).random((32, 32, 32, 4)).astype('f4')
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1): b = c + (dx, dy, dz); g = r[b[:, 0] % 32, b[:, 1] % 32, b[:, 2] % 32]; d = np.linalg.norm(b + g[:, :3] - q, axis=1); m = d < best; best[m] = d[m]; who[m] = g[m, 3]
    return best, who
def step(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): k = np.asarray(k)[:, None] if np.ndim(k) else k; return a * (1 - k) + b * k
def lum(c): return c @ np.array([0.2126, 0.7152, 0.0722])
def words(text, w, h, font='x-archivo-black', size=0.8, track=0, bold=0):
    """lettering as a soft-edged picture (1 on the letters), w x h dots; size: how much of the height it fills"""
    f = next(os.path.join(r, n) for r, _, N in os.walk(f'{FONTS}/{font}') for n in sorted(N) if n.endswith(('.ttf', '.otf', '.woff2', '.woff')) and 'latin-ext' not in n); fn = _P.get(f)
    if not fn:
        if f.endswith(('woff', 'woff2')):
            from fontTools.ttLib import TTFont; import io; t = TTFont(f); t.flavor = None; b = io.BytesIO(); t.save(b); fn = _P[f] = b.getvalue()
        else: fn = _P[f] = open(f, 'rb').read()
    import io; ft = ImageFont.truetype(io.BytesIO(fn), int(h * 4)); im = Image.new('L', (w * 6, h * 6)); d = ImageDraw.Draw(im); x = 20
    for ch in text: d.text((x, 20), ch, font=ft, fill=255, stroke_width=bold); x += d.textlength(ch, font=ft) + track * h
    im = im.crop(im.getbbox()); k = min(w * 0.96 / im.width, h * size / im.height); im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS); o = Image.new('L', (w, h)); o.paste(im, ((w - im.width) // 2, (h - im.height) // 2)); return np.asarray(o).astype('f4') / 255
def decal(im, u, v):
    """a picture (1 on it, 0 off) laid at u, v (0 to 1 across it, up it); nothing outside"""
    i = (u > 0) & (u < 1) & (v > 0) & (v < 1); o = np.zeros(len(u)); o[i] = look(im, np.stack([u[i], v[i]], 1)); return o
def srcnormal(D, im, at, k=1.0):
    """the bumps in a piece's own picture, turned to how it lies on the body"""
    n = look(im, D.s) * 2 - 1; n = unit(np.nan_to_num(n)) ; Ts, Bs = D.src; T = unit(Ts - D.n * (Ts * D.n).sum(1, keepdims=True)); B = np.cross(D.n, T); B *= np.sign((B * Bs).sum(1, keepdims=True)); return unit(T * n[:, :1] * k + B * n[:, 1:2] * k + D.n * np.maximum(0.2, n[:, 2:]))
_C = {}
def folds(path, blur=(2, 6, 18)):
    """how much each dot of a cloth's bump picture is on a ridge (+) or down in a fold (-)"""
    if path not in _C:
        n = pic(path) * 2 - 1; c = 0
        for b in blur: x, y = nd.gaussian_filter(n[:, :, 0], b), nd.gaussian_filter(n[:, :, 1], b); c = c + (np.gradient(x, axis=1) - np.gradient(y, axis=0)) * b
        _C[path] = np.clip(c / 0.35, -1, 1).astype('f4')
    return _C[path]
SUIT = X + '/clothes/male_casualsuit01/male_casualsuit01'
def weave(D, size=0.012): return noise(D.p, size, 3, 1)
def cloth(D, col, o):
    """a plain cloth with the folds of the model's: col as light"""
    N = SUIT + '_normal.png'; f = look(folds(N), D.s); ao = look(pic(SUIT + '_ao.png', 'L'), D.s); d = look(pic(SUIT + '_diffuse.png'), D.s); L = lum(lin(d)); seam = np.clip(1 + (L / np.maximum(1e-3, _soft(D, SUIT + '_diffuse.png')) - 1) * o.get('seam', 0.5), 0.45, 1.5)
    a = o.get('ao', 0.45); c = np.asarray(col)[None] * (1 + o.get('fold', 0.22) * f)[:, None] * (1 - a + a * ao)[:, None] * seam[:, None] * (1 + 0.05 * noise(D.p, 0.9, 5) + o.get('weave', 0.05) * weave(D))[:, None]; return c, 0.0006 * weave(D, 0.02), srcnormal(D, pic(N), D.p, o.get('bump', 1.0))
def _soft(D, path):
    k = ('soft', path)
    if k not in _P: _P[k] = nd.gaussian_filter(lum(lin(pic(path)).reshape(-1, 3)).reshape(pic(path).shape[:2]), 22).astype('f4')
    return look(_P[k], D.s)
def plain(col, rough=0.0, grain=0.0, size=0.05, bump=0.0, wear=0.0, seed=1):
    """leather, plastic, metal: a colour, with a little grain and wear"""
    def f(D, P):
        g = noise(D.p, size, seed, 3); c = np.asarray(col, float)[None] * (1 + grain * g)[:, None]
        if wear: c = c * (1 + wear * np.clip(noise(D.p, 0.8, seed + 3, 4), 0, 1))[:, None]
        return c, bump * g, None
    return f
# ---- people: skin, eyes, hair
def skin(D, P):
    """a skin made of the project's painted ones, mixed and toned to this person, with pores, the odd line and blemish, stubble, brows, lips and the hair's shadow"""
    o = P.o['skin']; k = P.k; c = 0; t = sum(w for _, w in o['mix'])
    for nm, w in o['mix']: c = c + lin(look(pic(f'{X}/skins/textures/{nm}.png'), D.s)) * (w / t)
    L = lum(c); g = lum(np.asarray(o['tone'])[None])[0]; m = o.get('keep', 0.75); m0 = o.setdefault('_m', float(np.median(L))); d = c / np.maximum(1e-4, L)[:, None]; dm_ = np.median(d, 0); tone = np.asarray(o['tone'], float); c = tone[None] * np.power(np.maximum(1e-4, L / m0), m)[:, None] * np.power(np.maximum(0.05, d / dm_), o.get('hue', 1.0))
    p = D.p; ey = P.ey; head = p[:, 1] > ey - 2.2 * k; x, y, z = np.abs(p[:, 0]) / k, (p[:, 1] - ey) / k, p[:, 2]; h = np.zeros(len(p)); nose = P.nosetip; face = head & (z > P.c[2] + 0.2 * k)
    # colour that comes and goes under the skin: cheeks, nose and ears redder, a cooler jaw, blotches
    dn = np.linalg.norm((p - nose) / k, axis=1); ch = np.exp(-((x - 0.42) / 0.22) ** 2 - ((y + 0.42) / 0.24) ** 2) * face; red = o.get('red', 0.10) * (ch + o.get('cold', 0.8) * np.exp(-(dn / 0.26) ** 2) + 0.35 * noise(p, 0.5, 3, 3) * head); c = c * (1 + red[:, None] * np.array([0.35, -0.55, -0.6]))
    c = c * (1 + 0.05 * noise(p, 0.12, 11, 3) + 0.035 * noise(p, 0.028, 12, 2))[:, None]
    # pores: a scatter of tiny pits, bigger on the nose and cheeks
    big = 1 + 0.5 * np.exp(-(dn / 0.4) ** 2); s_, _ = spots(p, 0.0125 * o.get('pore', 1.0), 5); pit = step(s_, 0.5, 0.12) * big * head; h -= 0.0008 * pit; c = c * (1 - 0.055 * pit)[:, None]; h += 0.0005 * noise(p, 0.03, 13, 2) + 0.0004 * noise(p, 0.012, 14, 1)
    if o.get('freckles'):
        s_, w = spots(p, 0.055, 9); on = (w < 0.55) * step(s_, 0.34 * (0.5 + w), 0.12 * (0.5 + w)); area = (np.exp(-((x - 0.25) / 0.45) ** 2 - ((y + 0.25) / 0.36) ** 2) * face + 0.25 * ~head) * o['freckles']; c = c * (1 - np.clip(on * area, 0, 0.7)[:, None] * np.array([0.32, 0.52, 0.62]))
    if o.get('spots'): s_, w = spots(p, 0.30, 19); on = (w < 0.25) * step(s_, 0.10, 0.05); c = c * (1 - on * o['spots'] * head)[:, None]
    # lines: across the forehead, crow's feet, from the nose to the mouth (their hollows are in the shape; these are the fine ones)
    if o.get('lines'):
        q = y - 0.62 + 0.05 * np.cos(x * 4) + 0.03 * noise(p, 0.4, 23, 2); f = np.exp(-(np.abs(((q / 0.115) + 0.5) % 1 - 0.5) / 0.09) ** 2) * step(y, 0.36, 0.5) * step(y, 1.0, 0.8) * step(x, 0.62, 0.35) * face; cx, cy = x - 0.50, y - 0.02; a = np.degrees(np.arctan2(cy, cx)); r = np.hypot(cx, cy); f = np.maximum(f, np.exp(-(np.abs(((a / 22) + 0.5) % 1 - 0.5) / 0.10) ** 2) * step(np.abs(a), 60, 35) * step(r, 0.04, 0.10) * step(r, 0.30, 0.2) * face)
        nk = np.exp(-(np.abs((((p[:, 1] + 0.25 * x * k) / (0.26 * k)) + 0.5) % 1 - 0.5) / 0.06) ** 2) * step(y, -1.35, -1.6) * 0.6; f = np.maximum(f, nk); h -= 0.007 * f * o['lines']; c = c * (1 - 0.16 * f * o['lines'])[:, None]
    bh = np.asarray(P.o['hair']['col'], float)
    # stubble: every hair a dot, just under the skin
    if o.get('beard'):
        bm = P.beard(p); s_, w = spots(p, 0.0135, 31); on = step(s_, 0.50, 0.2) * (w < 0.85); a = np.clip(bm * o['beard'], 0, 1); c = mix(c, bh * 0.8 + 0.02, 0.62 * a * on); c = c * (1 - 0.16 * a)[:, None] + (0.10 * a)[:, None] * np.array([0.10, 0.12, 0.14]); h += 0.0015 * on * a
    # the hair's own roots at its edge, thinning out into the skin
    hf = P.hairline(p); near = np.nonzero(head & (hf > -0.16))[0]
    if len(near): H, _ = hairs(P, p[near]); sf = P.o['hair'].get('soft', 0.12); e = atedge(hf[near] + 0.07, H, sf + 0.05); e = step(hf[near] + .06 + .07 * noise(p[near], .020, 73, 2) + .04 * noise(p[near], .09, 74, 2), .0, sf) if P.o['hair'].get('crop') else e; q = np.zeros(len(p)); q[near] = e * step(hf[near], -0.16, 0.02) * (0.55 + 0.35 * H[0][1]); hc = mix(bh[None], np.asarray(P.o['hair'].get('greycol', (.40, .39, .375)))[None] * .8, P.o['hair'].get('grey', 0) * .8); c = mix(c, hc * 0.85, np.clip(q, 0, 0.85)); s_ = step(hf, 0.06, 0.16) * head; c = mix(c, tone[None] * 0.55, 0.6 * s_)
    # (the project's painted heads have somebody else's cropped hair on them, dark down behind the ears: evened out to skin)
    v = p - P.c; av = np.abs(np.degrees(np.arctan2(v[:, 0], v[:, 2]))); back_ = np.maximum(step(av, 66, 88), step(av, 40, 56) * step(y, -.02, .16)) * head * step(y, -1.55, -1.1); cm = step(hf, -0.75, -0.30) * step(hf, 0.16, 0.02) * back_; c = mix(c, tone[None] * (1 + red[:, None] * np.array([.3, -.4, -.4])) * (0.80 + 0.05 * noise(p, 0.12, 11, 3))[:, None], 0.85 * cm * (1 - q if len(near) else 1))
    # brows: the project's own painted ones, laid on in this person's hair colour
    if P.brow:
        a = P.browat(p); bc = np.asarray(P.o.get('browcol', bh), float); c = mix(c, bc * (1 + 0.5 * noise(p, 0.02, 43, 1))[:, None], np.clip(a * P.o.get('brows', 0.9), 0, 0.95)); h += 0.006 * a
    # lips: a touch of colour of their own, with fine creases down them; the wet dark line between
    lp, lm = P.lips(p); lc = o.get('lip'); cr = noise(np.stack([p[:, 0] / 0.018, p[:, 1] / 0.2, p[:, 2] / 0.2], 1), 1.0, 47, 2)
    if lc is not None: c = mix(c, np.asarray(lc, float) * (0.75 + 0.25 * np.clip(L / m0, 0.3, 1.6))[:, None], lp * o.get('lipk', 0.55))
    h -= 0.003 * np.clip(cr, 0, 1) * lp; c = c * (1 - 0.55 * lm)[:, None]
    # the rims of the eyes: lashes' roots along the top one, a wet pink line along the bottom one
    up, lo = P.lids(p); c = mix(c, np.asarray(P.o.get('lash', (0.02, 0.014, 0.01))), np.clip(up * P.o.get('lashk', 0.8), 0, 1)); c = mix(c, np.array([0.42, 0.17, 0.13]) * lum(tone[None])[0] / 0.33 + 0.03, lo * 0.55)
    if o.get('eyeshadow'): e = P.lidtop(p); c = c * (1 - e[:, None] * o['eyeshadow'] * np.array([0.25, 0.45, 0.45]))
    # nails: paler and shinier at the finger ends
    nl = P.nails(p, D.n); c = mix(c, c * np.array([1.12, 1.0, 0.98]) + 0.05 * tone, nl); h += 0.004 * nl
    # (the light a photograph has in it: from above and in front. The family's skins have it, from the photos they were made with; without it a face is a flat mask)
    n = D.n; f = 0.90 + 0.13 * n[:, 1] + 0.05 * np.clip(n[:, 2], 0, 1); f = np.where(head, f, 0.95 + 0.05 * n[:, 1]); c = c * f[:, None] ** np.array([0.85, 1.05, 1.15])
    return np.clip(c, 0.001, 0.95), h, None
def eye(D, P):
    o = P.o['eye']; sd = 'L' if D.p[:, 0].mean() > 0 else 'R'; mid, r = P.eye[sd]; v = (D.p - mid) / r; g = P.gaze[sd]; x = unit(np.cross([0, 1, 0], g)); y = np.cross(g, x); a, b, z = v @ x, v @ y, v @ g; d = np.hypot(a, b); t = np.arctan2(b, a); R = 0.485; q = d / R
    white = np.array([0.66, 0.60, 0.55]) * o.get('white', 1.0) * (1 - 0.30 * step(d, 0.5, 1.0))[:, None]; vein = np.clip(noise(np.stack([a * 7 + 0.6 * noise(v, 0.3, 3), b * 7, z * 7], 1), 1.0, 51, 4), 0, 1) ** 2; white = white * (1 - (vein * step(d, 0.55, 0.95) * 0.5)[:, None] * np.array([0.15, 0.75, 0.75]))
    fib = noise(np.stack([np.cos(t) * 9, np.sin(t) * 9, q * 1.1], 1), 1.0, 53, 4); ir = np.asarray(o['iris'], float)[None] * (1 + 0.55 * fib)[:, None]; ir = mix(ir, np.asarray(o.get('inner', np.asarray(o['iris']) * 1.6), float)[None] * (1 + 0.4 * fib)[:, None], step(q, 0.62, 0.38)); ir = ir * (1 - 0.72 * step(q, 0.78, 1.0))[:, None] * (0.72 + 0.5 * step(b, 0.25, -0.35))[:, None]
    c = mix(ir, white, step(q, 0.93, 1.09)); c = mix(c, np.array([0.004, 0.004, 0.005]), step(q, 0.42, 0.35))
    s1 = np.hypot(a + 0.13, b - 0.19); c = mix(c, np.array([0.95, 0.96, 1.0]), step(s1, 0.105, 0.06)); s2 = np.hypot(a - 0.15, b + 0.17); c = mix(c, np.array([0.55, 0.58, 0.62]), 0.35 * step(s2, 0.10, 0.03))      # (the window's shine: painted, there's no shine in the game's skin)
    lidy = P.lidover(D.p, sd); c = c * (1 - 0.62 * lidy)[:, None]; return c, np.zeros(len(c)), None
def strands(c, y, rr, sl, size, seed, run=0.55):
    """hairs (or locks of them) about size wide, side by side round the crown and running out from it: what each dot's one is like (-1 to 1, changing a little along it), where across it the dot is (1 its middle, 0 between two), and a number of its own (0 to 1)"""
    w = np.arctan2(y, c) / (2 * np.pi) + 0.5; N = np.maximum(3, 2 * np.pi * np.maximum(0.03, rr) / size); l = np.log2(N / 3); l0 = np.floor(l); out = []; r = np.random.default_rng(seed).random(65536).astype('f4')
    for q in (l0, l0 + 1): n = np.round(3 * 2 ** q); v = w * n; i = np.floor(v); J = lambda i: r[(((i % n) * 5531 + q * 271).astype(int)) % 65536] * 0.7 - 0.35; i = np.where(v < i + J(i), i - 1, np.where(v > i + 1 + J(i + 1), i + 1, i)); lo = i + J(i); u = np.clip((v - lo) / (i + 1 + J(i + 1) - lo), 0, 1); j = ((i % n) * 7919 + q * 1013).astype(int) % 65536; out.append((r[j] * 2 - 1, 1 - (2 * u - 1) ** 2, r[(j * 31 + 7) % 65536], nd.map_coordinates(lattice(seed + 500), [(r[j] * 64) % 64, (sl / run + r[j] * 40) % 64, (r[(j + 9) % 65536] * 64) % 64], order=1, mode='grid-wrap')))
    k = step(l - l0, 0.35, 0.65); m = lambda i: out[0][i] * (1 - k) + out[1][i] * k; return np.clip(0.75 * m(0) + 0.45 * m(3), -1, 1), m(1), m(2)
def hairs(P, p, D=None):
    """the three sizes of them at these places: hairs, wisps, locks"""
    if D is not None: q = {k: D.at[k] for k in ('cx', 'cy', 'rr', 'sl')}
    else: v = unit(p - P.c); q = P.strand(v)
    b = P.o['hair'].get('wave', 0.02); r = np.maximum(0.08, q['rr']); t = np.arctan2(q['cy'], q['cx']) + b / r * noise(np.stack([q['cx'] * 5, q['cy'] * 5, q['sl'] * 2.2], 1), 1.0, 61, 3); c, s = np.cos(t), np.sin(t); return [strands(c, s, q['rr'], q['sl'], z, e, u) for z, e, u in ((0.0115, 63, 0.9), (0.034, 65, 1.4), (0.115, 67, 2.2))], q['sl']
def atedge(f, H, soft=0.12): return step(f, soft * (H[0][2] * 0.7 + H[1][2] * 0.3) - 0.03, soft * (H[0][2] * 0.7 + H[1][2] * 0.3) + 0.03)      # (each hair starts somewhere of its own: the edge of it is never a line)
def hair(D, P):
    o = P.o['hair']; col = np.asarray(o['col'], float); H, sl = hairs(P, D.p, D); (a, pa, ha), (b, pb, hb), (l, pl, hl) = H; k = P.k; f = D.at['f']; tone = np.asarray(P.o['skin']['tone'], float)
    base = np.repeat(col[None], len(f), 0); gr = o.get('groove', 1.0)      # (groove: how much the locks stand apart from each other)
    if o.get('grey'):      # (gone grey hair by hair, the sides first)
        side = step(np.abs(D.p[:, 0]) / k, 0.45, 0.8) * step((D.p[:, 1] - P.ey) / k, 0.75, 0.1); g = np.clip(o['grey'] + 0.35 * side + 0.30 * (hb - 0.5) + 0.22 * (ha - 0.5), 0, 1); base = mix(base, np.asarray(o.get('greycol', (.40, .39, .375)), float)[None], g)
    if o.get('light') is not None: base = mix(base, np.asarray(o['light'], float)[None], np.clip(0.18 + 0.35 * (hl - .5) + 0.30 * (hb - .5) + 0.30 * (ha - .5), 0, 0.7))
    c = base * np.clip(1 + 0.15 * a + 0.10 * b + 0.08 * l, 0.4, 1.7)[:, None] * (0.84 + 0.16 * pa)[:, None] * (1 - gr * 0.12 * (1 - np.sqrt(np.clip(pb, 0, 1))))[:, None] * (1 - gr * 0.14 * (1 - np.clip(pl * 2.5, 0, 1)))[:, None]
    sh = np.exp(-((D.n[:, 1] - 0.50) / 0.20) ** 2) * o.get('shine', 0.28) * (0.6 + 0.4 * b) * pa; c = c * (1 + sh)[:, None] + 0.035 * sh[:, None]      # (the light along the top of it)
    if o.get('crop'): c = col[None] * (1 + .30 * noise(D.p, .022, 71, 2) + .12 * noise(D.p, .10, 72, 2))[:, None]      # (cropped close: no strands to see, just the nap of it)
    root = 1 - step(f, 0.0, 0.22); c = c * (1 - 0.28 * root)[:, None]; under = mix(tone[None] * 0.92, col[None] * 0.8, 0.30 + 0.35 * step(f, 0, 0.10)); e = atedge(f, H, o.get('soft', 0.12)); e = step(f + .07 * noise(D.p, .020, 73, 2) + .04 * noise(D.p, .09, 74, 2), .0, o.get('soft', .12)) if o.get('crop') else e; c = mix(under, c, e)
    if o.get('crop'): return np.clip(c, 0.002, 0.95), 0.004 * noise(D.p, .022, 71, 2), None
    return np.clip(c, 0.002, 0.95), 0.0016 * pa + gr * (0.0030 * np.sqrt(np.clip(pb, 0, 1)) + 0.0065 * np.sqrt(np.clip(pl, 0, 1))), None
