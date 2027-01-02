#!/usr/bin/env python3
"""sheet.py <out.jpg> a.jpg[=words] b.jpg[=words] ... [-c columns] [-w px each] [--crop x0,y0,x1,y1 (0 to 1)]   pictures side by side in one, with words over them. One look (or one thing sent) instead of ten."""
import sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
    return d
c, w, cr = int(opt('-c', 0)), int(opt('-w', 520)), opt('--crop', '')
if len(a) < 2: sys.exit(__doc__)
I = []
for x in a[1:]:
    f, _, t = x.partition('='); i = Image.open(f).convert('RGB')
    if cr: q = [float(v) for v in cr.split(',')]; i = i.crop((int(q[0] * i.width), int(q[1] * i.height), int(q[2] * i.width), int(q[3] * i.height)))
    I.append((i.resize((w, round(i.height * w / i.width)), Image.LANCZOS), t))
c = c or min(len(I), 4); top = 34 if any(t for _, t in I) else 0; rows = [I[k:k + c] for k in range(0, len(I), c)]; G = 10; H = [max(i.height for i, _ in r) + top for r in rows]; S = Image.new('RGB', (c * w + (c - 1) * G, sum(H) + G * (len(rows) - 1)), (18, 18, 22)); d = ImageDraw.Draw(S); y = 0
try: F = ImageFont.truetype('DejaVuSans-Bold.ttf', 20)
except OSError: F = ImageFont.load_default(20)
for r, h in zip(rows, H):
    for k, (i, t) in enumerate(r): d.text((k * (w + G) + 8, y + 5), t, fill=(240, 240, 240), font=F); S.paste(i, (k * (w + G), y + top))
    y += h + G
S.save(a[0], quality=90); print(a[0], S.size)
