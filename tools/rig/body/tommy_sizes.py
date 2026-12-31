# HIS NEW BODY AGAINST THE ORIGINAL'S OUTLINE: python3 tools/rig/body/tommy_sizes.py <folder with new_front/side/back.png and orig_front/side/back.png> <out.jpg>. The pictures: 500 px a metre, level, the middle 87 cm up, see-through behind him
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
X, out = sys.argv[1:3]; K = 2
def alpha(im): return np.asarray(im.getchannel('A')) > 128
f = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n); o = Image.new('RGB', (3 * 640, 1850), 'white'); d = ImageDraw.Draw(o)
for i, v in enumerate(('front', 'side', 'back')):
    a, b = (Image.open(f'{X}/{n}_{v}.png').convert('RGBA') for n in ('new', 'orig')); H = 900 * a.width // 450; a = a.resize((900, 1800), Image.LANCZOS) if a.width != 900 else a; b = b.resize((900, 1800), Image.LANCZOS); w = Image.new('RGBA', a.size, 'white'); w.alpha_composite(a); p = np.asarray(w.convert('RGB')).copy()
    g = alpha(b); e = np.zeros_like(g)
    for r in (1, 2):
        for ax in (0, 1): e |= g & ~(np.roll(g, r, ax) & np.roll(g, -r, ax))
    p[e] = (0, 190, 60); o.paste(Image.fromarray(p).crop((130, 0, 770, 1800)), (640 * i, 0)); d.text((640 * i + 320, 1818), v.capitalize(), font=f(26), fill=(40, 40, 40), anchor='mm')
d.text((24, 22), 'His new body. Green line: the original model, dressed', font=f(28), fill=(40, 40, 40)); o.save(out, quality=90); print(out)
