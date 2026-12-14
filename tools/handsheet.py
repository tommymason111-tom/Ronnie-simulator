# Contact sheets of tests/handpose.test.mjs's close-ups: one a character (every shape, both hands, back and palm) and
# an overview of everyone in a few shapes.   python3 tools/handsheet.py <shots dir> <out dir> [tag]
import os, sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]; tag = sys.argv[3] if len(sys.argv) > 3 else ''
os.makedirs(out, exist_ok=True)
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
files = [f[:-4] for f in os.listdir(src) if f.endswith('.jpg')]
who = sorted({f.split('_')[0] for f in files})
SH = ['open', 'fist', 'point', 'finger', 'peace', 'ok', 'grip', 'thumb-only', 'index-only', 'middle-only', 'ring-only', 'little-only']
C = [('R', 'back'), ('R', 'palm'), ('L', 'back'), ('L', 'palm')]
w = 150
for wh in who:
    S = Image.new('RGB', (110 + 4 * w, 40 + len(SH) * w), (24, 24, 24)); d = ImageDraw.Draw(S)
    d.text((6, 8), f'{wh} {tag}', fill=(255, 220, 0), font=F(20))
    for c, (sd, fc) in enumerate(C): d.text((112 + c * w, 20), f"{'right' if sd == 'R' else 'left'} {fc}", fill=(200, 200, 200), font=F(13))
    for r, sh in enumerate(SH):
        d.text((6, 40 + r * w + w // 2 - 8), sh.replace('-', ' '), fill=(220, 220, 220), font=F(14))
        for c, (sd, fc) in enumerate(C):
            p = os.path.join(src, f'{wh}_{sd}_{sh}_{fc}.jpg')
            if os.path.exists(p): S.paste(Image.open(p).resize((w, w)), (110 + c * w, 40 + r * w))
    S.save(os.path.join(out, f'{wh}_hands{("_" + tag) if tag else ""}.jpg'), quality=85)
# overview: everyone, right hand: open (back), open (palm), fist (back), finger (back), grip (palm)
OV = [('open', 'back'), ('open', 'palm'), ('fist', 'back'), ('finger', 'back'), ('grip', 'palm')]; w = 130
S = Image.new('RGB', (90 + len(OV) * w, 30 + len(who) * w), (24, 24, 24)); d = ImageDraw.Draw(S)
for c, (sh, fc) in enumerate(OV): d.text((92 + c * w, 8), f'{sh} {fc}', fill=(255, 220, 0), font=F(13))
for r, wh in enumerate(who):
    d.text((4, 30 + r * w + w // 2 - 8), wh, fill=(220, 220, 220), font=F(14))
    for c, (sh, fc) in enumerate(OV):
        p = os.path.join(src, f'{wh}_R_{sh}_{fc}.jpg')
        if os.path.exists(p): S.paste(Image.open(p).resize((w, w)), (90 + c * w, 30 + r * w))
S.save(os.path.join(out, f'Everyone_right_hand{("_" + tag) if tag else ""}.jpg'), quality=85)
print(len(who), 'characters')
