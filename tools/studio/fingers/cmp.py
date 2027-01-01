import sys, numpy as np; from PIL import Image, ImageDraw
def rgba(p): return Image.open(p).convert('RGBA')
def edge(im): a = np.asarray(im.getchannel('A')) > 128; return a & ~(np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1)), a
names = sys.argv[2:]; o = Image.new('RGB', (450 * len(names), 1800), 'white')
for i, n in enumerate(names):
    for j, v in enumerate(('front', 'side')):
        im = rgba(f'{n}_{v}.png'); w = Image.new('RGBA', im.size, 'white'); w.alpha_composite(im); p = np.asarray(w.convert('RGB')).copy()
        if n != 'orig': e, _ = edge(rgba(f'orig_{v}.png')); e |= np.roll(e, 1, 1); p[e] = [0, 200, 60]
        o.paste(Image.fromarray(p), (450 * i, 900 * j))
o.save(sys.argv[1], quality=88)
for n in names:
    for v in ('front', 'side'):
        A = edge(rgba(f'{n}_{v}.png'))[1]; r = []
        for h in (145, 135, 125, 115, 105, 95, 85, 75, 65, 55, 45, 35, 25, 15): y = int(round(450 - (h / 100 - .87) * 500)); x = np.where(A[y])[0]; r.append(round((x.max() - x.min()) / 5, 1) if len(x) else 0)
        print(n.ljust(6), v, 'width cm at 145..15:', r)
