# A BEFORE-AND-NOW SHEET of somebody's hands on a gun, from tools/weapons/hands.mjs's pictures (run with a python that has Pillow):
#   handsheet.py <before folder> <now folder> <who> <gun> <out.jpg> "<title>"      (the now folder made with STATES=1)
import sys
from PIL import Image, ImageDraw, ImageFont
b, n, who, gun, out, title = sys.argv[1:7]
def font(s):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        try: return ImageFont.truetype(f, s)
        except OSError: pass
    return ImageFont.load_default(s)
W, H, T = 780, 1688, 90; o = Image.new('RGB', (W * 2 + 20 + 2 * 860, T + H + 60 + 520), (24, 27, 32)); d = ImageDraw.Draw(o)
pic = lambda f, v: Image.open(f'{f}/{who}_{gun}_{v}.jpg')
d.text((24, 20), title, font=font(44), fill='white')
def put(im, x, y, w, h, t): o.paste(im.resize((w, h), Image.LANCZOS), (x, y)); f = font(34); l = d.textlength(t, font=f); d.rectangle((x, y, x + l + 28, y + 52), fill=(24, 27, 32)); d.text((x + 14, y + 6), t, font=f, fill='white')
put(pic(b, 'fp'), 0, T, W, H, 'BEFORE'); put(pic(n, 'fp'), W + 10, T, W, H, 'NOW')
x = W * 2 + 20; s = H // 3 - 6
for i, (v, t) in enumerate((('right', 'its right side'), ('left', 'its left side'), ('front', 'from in front'))):
    for j, (f, k) in enumerate(((b, 'BEFORE'), (n, 'NOW'))):
        im = pic(f, v); put(im.resize((852, 852)).crop((0, (852 - s) // 2, 852, (852 + s) // 2)), x + j * 860, T + i * (s + 9), 852, s, k + ', ' + t)
y = T + H + 56; w = (o.width - 40) // 5; d.text((24, T + H + 8), 'Now, as everybody else sees it and from your own eyes:', font=font(34), fill='white')
for i, (k, t) in enumerate((('walk', 'walking'), ('aim', 'aiming'), ('fire', 'firing'), ('reload', 'in the reload'), ('after', 'after it'))):
    a = pic(n, 'fp_' + k); a = a.crop((0, H - 1100, W, H)); hh = 510; aw = int(W * hh / 1100); put(a, i * (w + 10), y, aw, hh, t); r = pic(n, 'right_' + k).resize((hh, hh)); m = (hh - (w - aw)) // 2; o.paste(r.crop((max(0, m), 0, max(0, m) + w - aw, hh)), (i * (w + 10) + aw, y))
o.save(out, quality=88); print(o.size)
