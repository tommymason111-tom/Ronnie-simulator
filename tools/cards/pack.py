# THE ATTACK CARDS' PICTURES, step 2 (run by bake.mjs): each piece trimmed, a person's packed into one webp, the list of where they are.
import json, os, re, sys
from PIL import Image, ImageOps
TMP, ROOT = sys.argv[1], sys.argv[2]
D = json.load(open(TMP + 'list.json')); OUT = ROOT + 'assets/cards/'; ART = ROOT + 'js/attackcardart.js'; os.makedirs(OUT, exist_ok=True)
old = {}
if os.path.exists(ART):
    m = re.search(r'export const ART = (\{.*?\n\});', open(ART).read(), re.S)
    if m: old = json.loads(re.sub(r',\n\}', '\n}', m.group(1)))
G = 2
def pack(P, W):      # shelves, tallest first; each new piece on the shelf with the least room to spare
    shelves, y = [], 0
    for q in sorted(P, key=lambda q: -q['im'].height):
        w, h = q['im'].width + G, q['im'].height + G; best = None
        for s in shelves:      # (a shelf's columns: a shorter piece can go under another in the same column)
            for c in s['cols']:
                if w <= c['w'] and c['y'] + h <= s['h'] and (best is None or c['w'] - w < best[0]): best = (c['w'] - w, s, c)
            if best is None and s['x'] + w <= W: best = (1e6, s, None)
        if best is None: s = {'y': y, 'h': h, 'x': 0, 'cols': []}; shelves.append(s); y += h; best = (0, s, None)
        _, s, c = best
        if c is None: c = {'x': s['x'], 'w': w, 'y': 0}; s['cols'].append(c); s['x'] += w
        q['ax'], q['ay'] = c['x'], s['y'] + c['y']; c['y'] += h
    return max(q['ax'] + q['im'].width for q in P), y - G
r2 = lambda v: (lambda s: int(s) if s == int(s) else s)(round(v, 2))
rows = dict(old)
for key, L in D['cards'].items():
    P = []
    for q in L:
        im = Image.open(q['f']).convert('RGBA')
        if q.get('flip'): im = ImageOps.mirror(im); q['x'] = -(im.width - q['ax']) * q['k']
        b = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
        if q.get('exact'): b = (0, b[1], im.width, b[3])
        q['im'] = im.crop(b); q['x'] += b[0] * q['k']; q['y'] += b[1] * q['k']; P.append(q)
    W, H = min((pack(P, w) for w in range(max(max(q['im'].width for q in P) + G, 900), 1700, 50)), key=lambda s: s[0] * s[1])
    W, H = pack(P, W + G); A = Image.new('RGBA', (W, H))
    for q in P: A.paste(q['im'], (q['ax'], q['ay']))
    q, al = (62, 40) if key in ('jig', 'rod', 'oasis', 'worm') else (74, 60)      # (the four with a photo or the most drawing in them: no difference to see at 3x)
    f = OUT + key + '.webp'; A.save(f, quality=q, method=6, alpha_quality=al, use_sharp_yuv=True)
    rows[key] = {q['n']: [q['ax'], q['ay'], q['im'].width, q['im'].height, r2(q['x']), r2(q['y']), 0 if abs(q['k'] - 1 / 3) < 1e-6 else round(q['k'], 5)] + ([r2(q['at'][0]), r2(q['at'][1])] if q['at'] else []) for q in P}
    print(f"{key:8} {W}x{H} {W * H * 4 / 1e6:.1f}MB {os.path.getsize(f) / 1024:.0f}KB  {len(P)} pieces")
tidy = lambda s: re.sub(r'(\d+\.\d{3,})', lambda m: str(round(float(m.group(1)), 2)), re.sub(r'\s+', ' ', s)).replace("'", '"')
open(ART, 'w').write('// THE ATTACK CARDS\' PIECES (made by tools/cards/bake.mjs: don\'t edit). ART: for each card, its picture is assets/cards/<key>.webp and each piece\n// is [left, top, width, height in it, where its corner goes on the card (x, y), its size (card units a pixel, 0: a third), the point it turns about].\n// MINI: the one thing on the small card, a 48x48 drawing with its middle at 0, 0.\n'
    + 'export const ART = {\n' + ',\n'.join(f'"{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in rows.items()) + '\n};\nexport const MINI = {\n' + ',\n'.join(f"  {k}: '{tidy(v)}'" for k, v in D['mini'].items()) + ',\n};\n')
print('all', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB; the list', os.path.getsize(ART) // 1024, 'KB')
