#!/usr/bin/env python3
# THE LABEL ON DYLAN'S JACK DANIEL'S (cars/dylan7.mjs), drawn from the photo the owner sent: every letter and scroll's a shape of ours, in metres on the side of the bottle, its middle 0 0.
# python3 tools/salad/whiskey.py <folder> [only] draws each bit big, and trace.mjs turns it into triangles in logos.json: jdname, jdmid, jdten, jdfine, jdframe, jdneck, jdback, jd7 and jdcoke. It says where the middle of each is and how wide, for AT in dylan7.mjs
import sys, os, subprocess, json
from math import sin, cos, pi, hypot, atan2, radians
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]; ONLY = sys.argv[2:]; S = 6000; WHERE = {}
# ---- letters, one high: bits to fill in, and bits (-) to take out again. d: a serif, its foot flat, a bit of a wedge up to the stem
def serif(x0, x1, a, b, y=0, t=.045, k=.085):
    s = 1 if y < .5 else -1; return [(x0, y), (x1, y), (x1, y + s * t), (b, y + s * k), (a, y + s * k), (x0, y + s * t)]
def ell(x, y, a, b, t0=0, t1=360, n=60): return [(x + a * cos(radians(t0 + (t1 - t0) * i / n)), y + b * sin(radians(t0 + (t1 - t0) * i / n))) for i in range(n + 1)]
def spline(L, n=14):
    P = [L[0]] + L + [L[-1]]; R = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(n):
            t = j / n; R.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return R + [tuple(L[-1])]
# a line with a width at each of its spots (x, y, w)
def ribbon(L, n=14, smooth=True):
    M = spline(L, n) if smooth else L; A = []; B = []
    for i, (x, y, w) in enumerate(M):
        a = M[max(0, i - 1)]; b = M[min(len(M) - 1, i + 1)]; l = hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, ny = -(b[1] - a[1]) / l, (b[0] - a[0]) / l; A.append((x + nx * w / 2, y + ny * w / 2)); B.append((x - nx * w / 2, y - ny * w / 2))
    return A + B[::-1]
def stem(a, b, l=.07, r=.07): return [[(a, 0), (b, 0), (b, 1), (a, 1)], serif(a - l, b + r, a, b), serif(a - l, b + r, a, b, 1)]
G = {
 'A': (.80, [[(.27, 1.03), (.43, 1.03), (.73, .03), (.47, .03)], [(.27, 1.03), (.345, .86), (.165, .03), (.065, .03)], [(.14, .27), (.56, .27), (.54, .345), (.16, .345)], serif(-.02, .27, .07, .17), serif(.38, .82, .47, .73)]),
 'C': (.72, [ell(.36, .5, .345, .525), ('-', ell(.42, .5, .165, .445)), ('-', [(.50, .36), (.9, .36), (.9, .64), (.50, .64)]), ('-', [(.66, 0), (.9, 0), (.9, 1.1), (.66, 1.1)]), [(.555, .64), (.665, .64), (.665, 1.0), (.625, 1.0), (.575, .93), (.50, .90)], [(.505, .06), (.60, .13), (.665, .30), (.625, .32), (.53, .17)]]),
 'K': (.84, stem(.08, .33) + [[(.30, .40), (.385, .36), (.70, .94), (.60, .94)], serif(.49, .80, .58, .71, 1), [(.345, .50), (.50, .665), (.80, .04), (.525, .04)], serif(.45, .87, .53, .79)]),
 'D': (.82, [serif(.01, .30, .08, .30), serif(.01, .30, .08, .30, 1), ell(.30, .5, .49, .5, -90, 90), [(.08, 0), (.31, 0), (.31, 1), (.08, 1)], ('-', ell(.325, .5, .215, .425, -90, 90))]),
 'N': (.86, [[(.105, 0), (.195, 0), (.195, 1), (.105, 1)], [(.655, 0), (.745, 0), (.745, 1), (.655, 1)], [(.03, 1), (.32, 1), (.745, .0), (.745, -.03), (.50, -.03), (.105, .90)], serif(.01, .29, .10, .20), serif(.56, .84, .65, .75, 1), serif(-.01, .2, .1, .2, 1)]),
 'I': (.44, stem(.09, .34)),
 'E': (.72, [[(.08, 0), (.32, 0), (.32, 1), (.08, 1)], serif(.01, .34, .08, .32), serif(.01, .34, .08, .32, 1), [(.3, 0), (.655, 0), (.69, .30), (.65, .30), (.56, .12), (.45, .085), (.3, .085)], [(.3, 1), (.635, 1), (.66, .72), (.62, .72), (.54, .88), (.44, .915), (.3, .915)], [(.3, .465), (.40, .465), (.475, .36), (.515, .36), (.515, .66), (.475, .66), (.40, .55), (.3, .55)]]),
 'L': (.68, [[(.08, 0), (.32, 0), (.32, 1), (.08, 1)], serif(.01, .34, .08, .32), serif(.01, .39, .08, .32, 1), [(.3, 0), (.64, 0), (.685, .36), (.64, .36), (.55, .14), (.44, .09), (.3, .09)]]),
 "'": (.20, [[(.03, 1.06), (.05, .97), (.19, .97), (.21, 1.06), (.14, .68), (.09, .68)], ell(.12, 1.0, .092, .085)]),
 'S': (.62, [ribbon([(.50, .80, .05), (.44, .925, .085), (.30, .975, .09), (.165, .90, .15), (.155, .745, .21), (.27, .59, .24), (.40, .44, .245), (.455, .27, .20), (.41, .10, .13), (.27, .03, .09), (.13, .09, .075), (.065, .24, .045)]), [(.465, .68), (.535, .68), (.535, 1.0), (.495, 1.0), (.45, .92)], [(.03, .36), (.10, .36), (.145, .10), (.07, .0), (.03, .0)]]),
 'J': (.60, [[(.25, 1), (.50, 1), (.50, .16), (.25, .16)], serif(.15, .60, .25, .50, 1), ribbon([(.375, .24, .25), (.365, .10, .235), (.30, .0, .17), (.20, -.03, .11), (.12, .01, .10)]), ell(.115, .085, .105, .105)]),
 'W': (1.16, [[(.06, .97), (.31, .97), (.50, -.02), (.33, -.02)], [(.42, -.02), (.50, .10), (.66, .97), (.57, .97)], [(.48, .97), (.72, .97), (.90, -.02), (.73, -.02)], [(.83, -.02), (.90, .10), (1.07, .97), (.98, .97)], serif(-.02, .40, .07, .31, 1), serif(.44, .80, .49, .72, 1), serif(.90, 1.16, .97, 1.08, 1)]),
 'H': (.90, stem(.08, .32) + stem(.56, .80) + [[(.3, .46), (.58, .46), (.58, .55), (.3, .55)]]),
 'Y': (.84, [[(.30, 0), (.54, 0), (.54, .46), (.30, .46)], serif(.22, .62, .30, .54), [(.05, .97), (.32, .97), (.56, .42), (.30, .42)], [(.43, .44), (.53, .40), (.765, .97), (.67, .97)], serif(-.03, .41, .05, .32, 1), serif(.58, .86, .67, .77, 1)]),
 'O': (.76, [ell(.37, .5, .36, .525), ('-', ell(.37, .5, .125, .44))]),
 '7': (.66, [[(.04, 1), (.10, 1), (.62, 1), (.62, .90), (.42, .42), (.38, .16), (.42, .0), (.17, .0), (.15, .20), (.24, .50), (.44, .80), (.17, .80), (.10, .66), (.04, .66)], ell(.28, .09, .135, .10)]),
 'B': (.76, [[(.08, 0), (.31, 0), (.31, 1), (.08, 1)], serif(.01, .3, .08, .30), serif(.01, .3, .08, .30, 1), ell(.30, .75, .36, .25, -90, 90), ell(.30, .27, .42, .27, -90, 90), ('-', ell(.31, .745, .15, .165, -90, 90)), ('-', ell(.31, .275, .19, .185, -90, 90))]),
 'R': (.84, [[(.08, 0), (.31, 0), (.31, 1), (.08, 1)], serif(.01, .39, .08, .31), serif(.01, .3, .08, .30, 1), ell(.30, .735, .385, .265, -90, 90), ('-', ell(.31, .735, .165, .18, -90, 90)), [(.34, .50), (.58, .52), (.80, .03), (.54, .03)], serif(.50, .87, .55, .79)]),
}
class Pic:
    def __init__(s, x0, y0, x1, y1): s.b = (x0, y0, x1, y1); s.im = Image.new('L', (int((x1 - x0) * S), int((y1 - y0) * S)), 0); s.d = ImageDraw.Draw(s.im)
    def px(s, p): return ((p[0] - s.b[0]) * S, (s.b[3] - p[1]) * S)
    def fill(s, L, v=1): s.d.polygon([s.px(p) for p in L], fill=v)
    # a letter's bits through f, its holes cut out of itself only
    def glyph(s, bits, f, v=1):
        m = Image.new('L', s.im.size, 0); d = ImageDraw.Draw(m)
        for b in bits:
            cut = b[0] == '-'; L = b[1] if cut else b; D = []
            for i, p in enumerate(L):
                q = L[(i + 1) % len(L)]; n = max(1, int(hypot(q[0] - p[0], q[1] - p[1]) / .06)); D += [(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n) for j in range(n)]
            d.polygon([s.px(f(*p)) for p in D], fill=0 if cut else 255)
        s.im.paste(v, (0, 0), m)
    # (under: along the bottom of a ring, R out from x y)
    # words: sizes {which letter: (how much bigger, how far down)}; R: on an arch that round (up if more than 0)
    def words(s, t, x, y, h, w=1, gap=.0, R=None, big={}, v=1, under=False):
        q = 0; L = []
        for i, c in enumerate(t):
            if c == ' ': q += .36; continue
            k, dy = big.get(i, (1, 0)); a, bits = G[c]; L.append((q, k, dy, bits)); q += a * k + gap
        W = (q - gap) * h * w
        for o, k, dy, bits in L:
            def f(a, b, o=o, k=k, dy=dy):
                X = (o + a * k) * h * w - W / 2; Y = (b * k + dy) * h
                if R and under: t = X / R; return (x + (R - Y) * sin(t), y - (R - Y) * cos(t))
                if R: t = X / R; return (x + (R + Y) * sin(t), y + (R + Y) * cos(t) - R)
                return (x + X, y + Y)
            s.glyph(bits, f, v)
        return W
    # small print: too small for anybody to see whose letters they are
    def small(s, t, x, y, h, w, v=1, font='DejaVuSerif-Bold', sp=0):
        F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/' + font + '.ttf', 400); W = sum(F.getlength(c) + sp * 400 for c in t); m = Image.new('L', (int(W) + 40, 560), 0); d = ImageDraw.Draw(m); q = 20
        for c in t: d.text((q, 440), c, font=F, fill=255, anchor='ls'); q += F.getlength(c) + sp * 400
        k = h / (.73 * 400); wide = w / W
        m = m.resize((int(m.size[0] * wide * S), int(560 * k * S)), Image.LANCZOS).point(lambda p: 255 if p > 127 else 0); a, b = s.px((x - W * wide / 2, y)); s.im.paste(v, (int(a - 20 * wide * S), int(b - 440 * k * S)), m)
    def save(s, name, hi, lo, cols=('000000', 'f0efe8', 'a9a9a6'), least=60):
        if ONLY and name not in ONLY: return
        x0, y0, x1, y1 = s.im.getbbox(); f = f'{OUT}/{name}.png'; im = s.im.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4)); rgb = Image.new('RGB', im.size); pal = [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in cols]
        rgb.putdata([pal[v] for v in im.tobytes()]); rgb.save(f); w = (x1 - x0) / S; cx = s.b[0] + (x0 + x1) / 2 / S; cy = s.b[3] - (y0 + y1) / 2 / S
        r = subprocess.run(['node', 'tools/salad/trace.mjs', f, name, 'words', '', ','.join(cols)], env={**os.environ, 'FINE': f'{hi / w},{lo / w},{least}', 'PEEK': f'{OUT}/{name}.svg'}, capture_output=True, text=True); print(r.stdout, r.stderr[-400:]); WHERE[name] = [round(cx, 4), round(cy, 4), round(w, 4)]; print(name, WHERE[name])
# ---- the name, on its arch: the J, the D and the S stand bigger than the rest and hang down a bit
BIG = {0: (1.34, -.30), 5: (1.44, -.12), 12: (1.30, -.24)}
def name(p, x, y, h, v=1, R=None): return p.words("JACK DANIEL'S", x, y, h, .80, .015, (R or 6.1) * h, BIG, v)
p = Pic(-.32, -.10, .32, .25); print('name wide', name(p, 0, .1120, .0715)); p.save('jdname', .0008, .0025)
# ---- the oval with OLD No.7 BRAND in it, and the leaves round it
def seven(p, x, y, k, small=True):      # (the No.7 alone)
    p.words('N', x - .048 * k, y, .050 * k, .98); p.glyph(G['O'][1], lambda a, b: (x + (-.014 + a * .034) * k, y + (.0205 + b * .0305) * k)); p.fill([(x + a * k, y + b * k) for a, b in [(-.011, .008), (.0095, .008), (.0095, .0135), (-.011, .0135)]]); p.glyph(G['7'][1], lambda a, b: (x + (.0215 + a * .060) * k, y + b * .050 * k))
def ring(p, x, y, a, b, w, v=1, t0=0, t1=360): p.fill(ell(x, y, a, b, t0, t1, 120) + ell(x, y, a - w, b - w, t1, t0, 120), v)
def leaf(p, x, y, l, w, a, v=2, bend=.25): L = [(0, 0), (.22, .42), (.55, .5), (.85, .28), (1, 0), (.75, -.12), (.4, -.14)]; p.fill([(x + (q * cos(a) - r * sin(a)) * 1, y + q * sin(a) + r * cos(a)) for q, r in [(i * l, (j + bend * i * (1 - i)) * w) for i, j in spline(L, 5)]], v)
def oval(p, x, y, k=1, leaves=False):
    if not leaves: ring(p, x, y, .0985 * k, .0560 * k, .0036 * k); ring(p, x, y, .0915 * k, .0490 * k, .0014 * k)
    for s in (1, -1):
        for i in range(11 if leaves else 0):
            t = radians(-82 + i * 14.2); a, b = .1035 * k, .0610 * k; c = (x + s * a * cos(t), y + b * sin(t)); d = atan2(b * cos(t), -s * a * sin(t)); leaf(p, c[0], c[1], .0205 * k, .0115 * k * (-s), d - s * .30)
        if not leaves: continue
        p.fill(ribbon([(x + s * .128 * k, y + .032 * k, .0012 * k), (x + s * .1365 * k, y + .012 * k, .004 * k), (x + s * .1335 * k, y - .012 * k, .0045 * k), (x + s * .119 * k, y - .034 * k, .0035 * k), (x + s * .096 * k, y - .051 * k, .0010 * k)]), 2); p.fill(ell(x + s * .1265 * k, y + .0345 * k, .0042 * k, .0042 * k, n=14), 2)
p = Pic(-.21, -.20, .21, .11); CY = .0255
oval(p, 0, CY); seven(p, 0, CY - .0245, .92)
# ---- Tennessee, in its own round hand: the way down's thick, the way up's thin
def hand(p, L, x, y, h, v=1, thick=.20, thin=.075, w=1):
    for part in L:
        M = spline(part, 12); R = []
        for i, q in enumerate(M):
            a = M[max(0, i - 2)]; b = M[min(len(M) - 1, i + 2)]; l = hypot(b[0] - a[0], b[1] - a[1]) or 1; k = max(0, -(b[1] - a[1]) / l); k = k * k * (3 - 2 * k); e = min(1, .35 + min(i, len(M) - 1 - i) / 6); R.append((x + q[0] * h * w, y + q[1] * h, (thin + (thick - thin) * k) * h * e))
        p.fill(ribbon(R, smooth=False), v)
e = lambda o: [[(o - .10, .10), (o + .02, .16), (o + .22, .34), (o + .33, .50), (o + .27, .635), (o + .16, .60), (o + .09, .42), (o + .10, .18), (o + .20, .035), (o + .32, .05), (o + .44, .17)]]; n_ = lambda o: [[(o - .08, .14), (o + .02, .42), (o + .10, .62), (o + .115, .45), (o + .115, .0)], [(o + .11, .10), (o + .20, .48), (o + .31, .635), (o + .385, .53), (o + .385, .20), (o + .43, .035), (o + .52, .06), (o + .60, .17)]]; s_ = lambda o: [[(o - .10, .10), (o + .06, .30), (o + .20, .66), (o + .225, .52), (o + .325, .28), (o + .30, .08), (o + .17, .025), (o + .06, .085)], [(o + .22, .035), (o + .32, .06), (o + .42, .17)]]
T = [[(.02, .74), (.0, .90), (.12, 1.04), (.30, 1.0), (.52, .94), (.72, .97), (.84, 1.10)], [(.56, .95), (.47, .70), (.47, .40), (.42, .12), (.26, -.02), (.08, .03), (.02, .17), (.10, .27)], [(.02, .74), (.06, .68), (.13, .71)]]
q = .80; W_ = list(T)
for f, a in ((e, .48), (n_, .64), (n_, .64), (e, .48), (s_, .47), (s_, .47), (e, .48), (e, .48)): W_ += f(q); q += a
TH = .0600
p.words('WHISKEY', 0, -.1585, .0385, 1.55, .07); p.save('jdmid', .00075, .0023)
p = Pic(-.21, -.12, .21, .0); hand(p, W_, -q * TH * 1.24 / 2, -.0955, TH, w=1.24); p.save('jdten', .0008, .0014)
# ---- the small print
p = Pic(-.20, -.24, .20, .12); oval(p, 0, CY, 1, True); p.small('OLD', 0, CY + .0265, .0115, .040, sp=.06); p.small('BRAND', 0, CY - .0405, .0115, .062, sp=.05); p.small('QUALITY', .098, -.0480, .0080, .070, 2, sp=.1); p.small('SOUR MASH', 0, -.1150, .0115, .270, sp=.40); p.small('JACK DANIEL DISTILLERY', 0, -.1735, .0085, .270, sp=.1); p.small('40% Vol.  1 Litre', 0, -.1935, .0120, .128, 2, 'DejaVuSans-Bold'); p.save('jdfine', .00078, .0016)
# ---- the scrolls round the edge: the same quarter four times, turned over
p = Pic(-.325, -.245, .325, .245)
for s in (1, -1):
    for u in (1, -1):
        m = lambda L, k=1: [(s * x, (u * y if k == 1 else -.0875 + u * y * .54), w) for x, y, w in L]; f = lambda L: p.fill(ribbon(m(L)), 2); g = lambda L: p.fill(ribbon(m(L, 2)), 2)
        f([(.012, .2130, .0008), (.060, .2215, .0050), (.125, .2205, .0038), (.185, .2130, .0030), (.240, .2200, .0055), (.283, .2150, .0060), (.3010, .1920, .0048), (.2890, .1730, .0036), (.2700, .1750, .0030), (.2660, .1900, .0028), (.2780, .1965, .0022)])
        f([(.030, .2110, .0008), (.090, .2090, .0036), (.150, .2035, .0050), (.200, .2010, .0034), (.228, .1900, .0026), (.222, .1790, .0026), (.209, .1830, .0022)])
        g([(.3000, .1520, .0008), (.3075, .1180, .0052), (.3010, .0760, .0058), (.2880, .0420, .0042), (.2910, .0160, .0034), (.3030, .0060, .0010)])
        g([(.3080, .1500, .0008), (.2920, .1100, .0038), (.2870, .0780, .0036), (.3000, .0420, .0048), (.3050, .0240, .0032), (.2960, .0020, .0014)])
    p.fill([(s * x, y) for x, y in [(.262, -.0875), (.272, -.082), (.285, -.0875), (.272, -.093)]], 2)
p.save('jdframe', .0009, .0036)
# ---- a 7 for its wheels, and the can of Coke that's along for the ride
p = Pic(-.06, -.06, .06, .06); p.glyph(G['7'][1], lambda a, b: (-.030 + a * .088, -.040 + b * .080)); p.save('jd7', .0008, .0020, ('000000', 'f0efe8'))
p = Pic(-.20, -.08, .20, .08); c_ = [[(.60, .86), (.56, .72), (.52, .88), (.36, 1.0), (.14, .84), (.04, .46), (.14, .10), (.36, .0), (.58, .14)]]; o_ = lambda o: [[(o + .20, .62), (o + .06, .46), (o + .06, .14), (o + .20, .02), (o + .34, .16), (o + .34, .46), (o + .20, .62), (o + .16, .50)]]; d_ = lambda o: [[(o + .34, .50), (o + .22, .63), (o + .07, .44), (o + .07, .14), (o + .20, .02), (o + .36, .18), (o + .46, .24)]]; a_ = lambda o: d_(o)[:0] + [[(o + .36, .56), (o + .20, .63), (o + .06, .42), (o + .07, .12), (o + .20, .02), (o + .36, .26)], [(o + .37, .62), (o + .36, .14), (o + .42, .02), (o + .54, .18)]]; l_ = lambda o: [[(o - .06, .20), (o + .14, .66), (o + .20, .98), (o + .12, 1.02), (o + .07, .70), (o + .07, .16), (o + .16, .02), (o + .28, .16)]]
mv = lambda L, o: [[(x + o, y) for x, y in k] for k in L]; K_ = mv(c_, 0) + o_(.56) + d_(.98) + a_(1.42) + [[(1.98, .36), (2.16, .36)]] + mv(c_, 2.18) + o_(2.74) + l_(3.20) + a_(3.46); hand(p, K_, -2.0 * .075, -.034, .075, thick=.19, thin=.075); p.save('jdcoke', .0016, .0050, ('000000', 'f0efe8'))
# ---- and its neck: OLD No.7 BRAND on its own
p = Pic(-.10, -.10, .10, .10); seven(p, 0, -.0225, .95); p.small('OLD', 0, .0330, .0130, .046, sp=.06); p.small('BRAND', 0, -.0440, .0130, .070, sp=.05); p.save('jdneck', .0006, .0018, least=3500)
# ---- round the boost, on the bottom of it: the name over it, what it is under it
p = Pic(-.20, -.20, .20, .20); BR = .1290; p.words("JACK DANIEL'S", 0, BR, .0440, .80, .06, BR, {0: (1.16, -.10), 5: (1.16, -.06), 12: (1.12, -.08)}); p.words('WHISKEY', 0, 0, .0300, 1.05, .12, .1620, {}, 1, True); p.save('jdback', .0009, .0022)
json.dump(WHERE, open(OUT + '/at.json', 'w'))
