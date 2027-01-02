# The owner's picture of the hips: python3 hips_pics.py <work folder> <out .jpg> <before .pkl name> <after .pkl name> [samples]: before and now from the front, then now from three more sides
import sys, os, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sheets import *
X, out, a, b = sys.argv[1:5]; n = int(sys.argv[5]) if len(sys.argv) > 5 else 24; Sh = studio(os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..')); F, INK, text = Sh.F, Sh.INK, Sh.text; load = lambda k: pickle.load(open(f'{X}/{k}.pkl', 'rb')); A, B = load(a), load(b)
ppm = 1000; h = round((TALL + .02) * ppm); top, foot = 190, 190; im = Image.new('RGB', (W, top + 2 * (h + foot)), 'white'); d = ImageDraw.Draw(im); text(d, W // 2, 40, "TOMMY'S BODY, SHORTER", F(100))
rows = [([(A['m'], A['Q'], a, 0, 560), (B['m'], B['Q'], b, 0, 1540)], ((560, 'BEFORE'), (1540, 'NOW'))), ([(B['m'], B['Q'], b, t, x) for t, x in ((38, 350), (90, 1050), (180, 1750))], ((350, 'THREE-QUARTER'), (1050, 'SIDE'), (1750, 'BACK')))]
for i, (people, words) in enumerate(rows): y = top + i * (h + foot); im.paste(shot(X, 'hrow', people, samples=n, ppm=ppm), (0, y)); [text(d, x, y + h + 20, s, F(72), INK) for x, s in words]
low = lambda w: w['Q'][:, 1].min(); hip = lambda w: float((w['T']['thigh_l'] @ np.r_[w['J']['thigh_l'], 1])[1] - low(w)); L = lambda yy, x0, x1, c: [d.line((x, top + (TALL - yy) * ppm, x + 16, top + (TALL - yy) * ppm), fill=c, width=4) for x in range(x0, x1, 30)]
im.save(out, quality=91); print(im.size)
