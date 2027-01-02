# THE OWNER'S SHEET OF HIS WALKING BODY: python3 tools/rig/body/tommy_sheet.py <pictures folder (hand_pics.py's, and cup.png from like_photo.py)> <the approved picture: still.py's _white.png> <out .jpg>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../studio')
from PIL import Image, ImageDraw; import sheet as Sh
F, INK, text, BLUE = Sh.F, Sh.INK, Sh.text, Sh.BLUE; P, OK, out = sys.argv[1:4]; op = lambda n: Image.open(f'{P}/{n}.png').convert('RGB'); W, g = 2100, 24; w3 = (W - 4 * g) // 3
def cut(im, box, w): im = im.crop(box); return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
a = Image.open(OK).convert('RGB'); k = a.width / 1012; a = a.crop(tuple(round(v * k) for v in (98, 672, 318, 810))); c = Image.open(P + '/cup.png').convert('RGBA'); bg = Image.new('RGBA', c.size, 'white'); bg.alpha_composite(c); K = c.width / 240; c = bg.convert('RGB').crop(tuple(round(v * K) for v in (3, 7, 223, 145))); w2 = (W - 3 * g) // 2; pair = [x.resize((w2, round(x.height * w2 / x.width)), Image.LANCZOS) for x in (a, c)]
rows = [("HIS BODY, HANDS AT REST", [(cut(op(f'stand_l_{d}'), (95, 20, 665, 1490), w3), t) for d, t in ((0, 'FRONT'), (90, 'SIDE'), (180, 'BACK'))]), ('HIS HAND AT REST', [(cut(op(f'rest_l_{v}'), b, w3), t) for v, t, b in (('front', 'FROM THE FRONT', (120, 0, 880, 760)), ('out', 'FROM THE SIDE', (60, 0, 820, 760)), ('back', 'FROM BEHIND', (120, 0, 880, 760)))]), ('ROUND THE CUP', [(pair[0], 'THE PICTURE YOU SAID YES TO'), (pair[1], 'ON HIS WALKING BODY')]), ('A FIST', [(cut(op(f'fist_l_{v}'), b, w3), t) for v, t, b in (('front', 'FROM THE FRONT', (150, 60, 750, 620)), ('out', 'FROM THE SIDE', (150, 60, 750, 620)), ('palm', 'THE INSIDE', (150, 60, 750, 620)))])]
H = 190 + sum(110 + max(i.height for i, _ in r) + 130 for _, r in rows); im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im); text(d, W // 2, 40, "TOMMY'S NEW BODY AND HANDS", F(112)); y = 190
for t, r in rows:
    text(d, W // 2, y + 8, t, F(72), BLUE); y += 110; h = max(i.height for i, _ in r); n = len(r); w = r[0][0].width; x0 = (W - n * w - (n - 1) * g) // 2
    for i, (p, l) in enumerate(r): im.paste(p, (x0 + i * (w + g), y)); text(d, x0 + i * (w + g) + w // 2, y + h + 16, l, F(54 if n == 3 else 58))
    y += h + 130
im.save(out, quality=90); print(im.size)
