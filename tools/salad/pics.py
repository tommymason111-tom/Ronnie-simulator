"""ROCKET LEAGUE's drawing kit (tools/salad/atlas.py, decals.py): lettering that fits its box, noise, sheets. Needs Pillow and numpy"""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(ROOT, 'assets/salad'); HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
S = 2  # drawn at twice the size
I = '/usr/share/fonts/opentype/inter/'
def find(*names):
    for d, _, fs in os.walk('/usr/share/fonts'):
        for f in fs:
            if f in names: return os.path.join(d, f)
    return I + 'Inter-Black.otf'
F = {'black': I + 'Inter-Black.otf', 'blacki': I + 'Inter-BlackItalic.otf', 'bold': I + 'Inter-Bold.otf', 'boldi': I + 'Inter-BoldItalic.otf', 'serif': find('Caladea-Bold.ttf'), 'serifi': find('Caladea-BoldItalic.ttf'), 'round': find('Carlito-Bold.ttf'), 'roundi': find('Carlito-BoldItalic.ttf'), 'mono': find('JetBrainsMono-Bold.ttf', 'LiberationMono-Bold.ttf')}
rng = np.random.default_rng(5); random.seed(5)
def font(k, px): return ImageFont.truetype(F[k], int(px))
def fit(text, k, w, h):
    lo, hi = 4, 500
    while hi - lo > 1:
        m = (lo + hi) // 2; b = font(k, m).getbbox(text)
        if b[2] - b[0] <= w and b[3] - b[1] <= h: lo = m
        else: hi = m
    return font(k, lo)
def say(d, text, k, x0, y0, x1, y1, fill, align='c', shadow=None, stroke=0, sfill=None):
    """text as big as fits in the box"""
    x0, y0, x1, y1 = [v * S for v in (x0, y0, x1, y1)]; f = fit(text, k, x1 - x0 - 2 * stroke * S, y1 - y0 - 2 * stroke * S); b = f.getbbox(text); w, h = b[2] - b[0], b[3] - b[1]
    x = {'c': (x0 + x1 - w) / 2, 'l': x0, 'r': x1 - w}[align] - b[0]; y = (y0 + y1 - h) / 2 - b[1]
    if shadow: d.text((x + 2 * S, y + 2 * S), text, font=f, fill=shadow, stroke_width=int(stroke * S), stroke_fill=shadow)
    d.text((x, y), text, font=f, fill=fill, stroke_width=int(stroke * S), stroke_fill=sfill)
def noise(w, h, cell, oct=4, wrap=False):
    a = np.zeros((h, w)); k = 1.0; t = 0
    for _ in range(oct):
        n, m = max(2, round(h / cell)), max(2, round(w / cell)); g = rng.random((n, m))
        if wrap: g = np.pad(g, 2, mode='wrap'); im = Image.fromarray((g * 255).astype('uint8')).resize((round((m + 4) * w / m), round((n + 4) * h / n)), Image.BICUBIC); ox, oy = round(2 * w / m), round(2 * h / n); im = im.crop((ox, oy, ox + w, oy + h))
        else: im = Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        a += np.asarray(im, float) / 255 * k; t += k; k *= 0.55; cell = max(2, cell / 2)
    return a / t
def new(w, h, c, mode='RGB'): return Image.new(mode, (w * S, h * S), c)
def mul(im, k):
    a = np.asarray(im, float); k = np.asarray(k, float); k = k[..., None] if k.ndim == 2 else k
    return Image.fromarray(np.clip(a * k, 0, 255).astype('uint8'))
class Sheet:
    """pictures set out on one sheet; where each is goes in <name>.json next to the tools: [x, y, w, h]"""
    def __init__(s, w, h, mode='RGB', bg=(0, 0, 0)): s.im = Image.new(mode, (w * S, h * S), bg); s.at = {}; s.w = w; s.h = h
    def put(s, k, im, x, y): s.im.paste(im, (x * S, y * S)); s.at[k] = [x, y, im.size[0] // S, im.size[1] // S]
    def plain(s, name):
        """at the size it's drawn, for signs.mjs to put the signs on"""
        d = os.path.join(HERE, 'made'); os.makedirs(d, exist_ok=True); s.im.save(os.path.join(d, name + '.png')); json.dump({'size': [s.w, s.h], **s.at}, open(os.path.join(HERE, name + '.json'), 'w'))
    def save(s, name, q=84):
        im = s.im.resize((s.w, s.h), Image.LANCZOS); p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6, alpha_quality=80); json.dump({'size': [s.w, s.h], **s.at}, open(os.path.join(HERE, name + '.json'), 'w')); print(name, im.size, os.path.getsize(p) // 1024, 'KB')
def gradient(w, h, a, b):
    Y = np.linspace(0, 1, h * S)[:, None, None]; return Image.fromarray((np.array(a) * (1 - Y) + np.array(b) * Y).repeat(w * S, 1).astype('uint8'))
