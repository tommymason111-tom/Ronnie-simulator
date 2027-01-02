# daylight through the middle finger hand, square mm (the worst of 15 looks from round the thumb side), for a grid of curls and thumbs: python3 daylight.py . <folder made by body.py> 0 1  ->  daylight, a fingertip into the palm mm, the thumb into the first finger mm, the curl
import sys, itertools, numpy as np; sys.path.insert(0, sys.argv[1]); import fist as X; from PIL import Image, ImageDraw; from scipy.ndimage import binary_fill_holes
h = X.Hand(sys.argv[2], 'R'); part, of = int(sys.argv[3]), int(sys.argv[4]); unit = X.unit
U, A = unit(h.along), unit(h.across - h.along * (h.across @ h.along)); N = np.cross(U, A); N = N * np.sign(N @ h.palm); I = (0, 0, 0, 1.)
dirs = [unit(A + N * n + U * u) for n in (-.55, -.25, 0, .25, .55) for u in (-.3, 0, .3)]; W = 230; Sc = W / .15
def day(q):
    P = h.pose(q); worst = 0
    for z in dirs:
        up = unit(U - z * (U @ z)); x = np.cross(up, z); c = h.piv[2][0]; V = np.stack([(P - c) @ x * Sc + W / 2, W * .6 - (P - c) @ up * Sc], 1); im = Image.new('1', (W, W)); d = ImageDraw.Draw(im); [d.polygon(t, fill=1) for t in V[h.F].reshape(-1, 6).tolist()]; a = np.array(im); worst = max(worst, (binary_fill_holes(a) & ~a).sum() / Sc ** 2 * 1e6)
    return worst
base = X.FIST; grid = list(itertools.product((86, 90), (104, 108, 112), (74, 84), range(7)))
thumbs = {0: X.OVER, 1: (52, 40, 58, 42, 66), 2: (46, 44, 60, 40, 60), 3: (50, 41, 60, 42, 62), 4: (52, 44, 58, 40, 62), 5: (54, 40, 60, 40, 60), 6: (48, 46, 58, 44, 64)}; out = []
for k, m, e, t in grid[part::of]:
    F = [None] + [(k + a, m + b, e + c, *base[i][3:]) for i, (a, b, c) in enumerate(((0, 0, 0), (0, -2, -4), (0, -4, -6), (0, -5, -8)), 1)]; fg = [h.turns(i, F[i]) for i in range(1, 5)]; q = [h.turns(0, thumbs[t]), *fg]; q[2] = h.turns(2, X.OPEN[2]); P = h.pose(q); pal = [h.into(P, i, 9) for i in (1, 3, 4)]; th = max(h.into(P, 0, 1), h.into(P, 1, 0)); out.append((round(day(q), 1), round(float(max(pal)), 1), round(float(th), 1), (k, m, e, t)))
[print(*o) for o in sorted(out)[:14]]
