# zoom.py <out.png of shot.py> <pic.jpg> x0 y0 x1 y1 [...]: photo, model and the model's edge over the photo, close up
import sys, numpy as np; from PIL import Image
o, pic = sys.argv[1:3]; B = np.array(sys.argv[3:], int).reshape(-1, 4); ph = Image.open(__import__('os').environ['PHOTO']).convert('RGB'); a = Image.open(o).convert('RGBA').resize(ph.size, 3); w = Image.new('RGBA', a.size, 'white'); w.alpha_composite(a); w = w.convert('RGB'); al = np.asarray(a.getchannel('A')) > 128; ed = al & ~(np.roll(al, 1, 0) & np.roll(al, -1, 0) & np.roll(al, 1, 1) & np.roll(al, -1, 1)); l = np.asarray(ph).copy(); l[ed] = [0, 255, 60]; l = Image.fromarray(l); h = Image.blend(ph, w, .5); R = []
for b in B: k = 560 / (b[2] - b[0]); s = (560, round((b[3] - b[1]) * k)); r = Image.new('RGB', (2240, s[1]), 'white'); [r.paste(q.crop(tuple(b)).resize(s, 3), (560 * i, 0)) for i, q in enumerate((ph, w, l, h))]; R.append(r)
z = Image.new('RGB', (2240, sum(r.height + 8 for r in R)), 'white'); y = 0
for r in R: z.paste(r, (0, y)); y += r.height + 8
z.save(pic, quality=88); print(z.size)
