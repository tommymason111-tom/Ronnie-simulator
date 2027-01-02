# punters.py: 5 NIGHTS, THE INTRO: THE CUSTOMERS (js/nights/guest.js). Five made-up regulars out of KICK ABOUT's own people workshop (tools/fives/people: MakeHuman's CC0 body, skins and
# clothes, mixed), dressed for indoors in the summer, and as finely made as the squad: nothing thinned by much, a picture of their own each. Nobody here is, or is meant to look like, anyone real.
#   WORKSHOP=<tools/fives/people> MH=.. MHX=.. THINGS_WORK=<any> python punters.py <id> <dir> [size]      then poses.py
import os, sys; W = os.environ.get('WORKSHOP') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fives/people'); sys.path.insert(0, W)
import numpy as np, cast, civil, watch, mh, make, person
from geo import *; from person import charted; from paint import step
from watchers import R, EX, CROP
GR = {EX + 'mouth-corner-puller': .30}
OUT = [(0, .80), (25, .95), (42, .84), (55, .60), (62, .28), (67, -.05), (71, -.26), (77, -.28), (82, -.02), (86, .16), (92, .13), (97, -.18), (103, -.44), (112, -.62), (135, -.74), (180, -.79)]
PEOPLE = {
 # fifty-odd, big, red in the face, hair going: knows everybody, never stops talking. A check shirt
 'trev': dict(sex='m', years=54, girth=1.22, h=1.76, build=dict(w=[1.14, 1.15, 1.14, 1.18, 1.16, 1.30, 1.34, 1.18, 1.05, 1.20], d=[1.14, 1.15, 1.14, 1.18, 1.16, 1.34, 1.38, 1.20, 1.12, 1.18], belly=.58, arm=(1.32, 1.24, 1.16), hand=1.10, head=1.13, legs=.94),
   body=dict(gender=1, age=.80, muscle=.50, weight=.76, race=R(1, 0, 0), detail={**GR, 'head/head-round': .5, 'neck/neck-double-incr': .55, 'cheek/l-cheek-volume-incr': .5, 'cheek/r-cheek-volume-incr': .5, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-volume-incr': .45}),
   skin=dict(mix=[('middleage_lightskinned_male_diffuse2', .55), ('old_lightskinned_male_diffuse', .45)], tone=(.540, .255, .170), red=.42, keep=.95, lip=(.42, .16, .13), lipk=.45, lines=.65, beard=.45, spots=.2),
   hair=dict(col=(.20, .17, .14), light=(.34, .31, .28), groove=.9, shine=.25, soft=.12, clump=.03, thick=lambda a, e, f: .09 + 0 * a, line=CROP), brow='eyebrow012', brows=1.3, browcol=(.16, .12, .09), eye=dict(iris=(.10, .17, .24)), wear=['check', 'trousers'], shoes='shoes05', cloth=dict(top='tartan', legs='plain'),
   dyes=dict(coat=((.50, .085, .060), (.5, .5, .5)), legs=((.060, .085, .140), (.05, .07, .12)), hair=((.17, .135, .105),) * 2, shoes=((.50, .50, .50),) * 2, under=((.6, .6, .6),) * 2)),
 # fifty, blonde bob, a print blouse, always laughing
 'lind': dict(sex='f', years=52, girth=1.08, h=1.63, build=dict(w=[1.10, 1.08, 1.06, 1.10, 1.10, 1.18, 1.20, 1.12, 1.01, 1.06], d=[1.10, 1.10, 1.08, 1.10, 1.10, 1.16, 1.18, 1.08, 1.05, 1.08], belly=.16, arm=(1.18, 1.10, 1.06), hand=1.03, head=1.11, legs=.95),
   body=dict(gender=0, cup=.5, firm=.45, age=.72, muscle=.44, weight=.58, race=R(1, 0, 0), detail={EX + 'mouth-corner-puller': .5, 'head/head-oval': .5, 'cheek/l-cheek-bones-incr': .4, 'cheek/r-cheek-bones-incr': .4}),
   skin=dict(mix=[('middleage_lightskinned_female_diffuse', .7), ('old_lightskinned_female_diffuse2', .3)], tone=(.590, .310, .205), red=.28, keep=.9, lip=(.52, .07, .09), lipk=.9, lines=.35, eyeshadow=.35),
   hair=dict(cut='bob', low=.95, col=(.50, .49, .48), light=(.74, .73, .72), groove=.8, shine=.45, soft=.07, wave=.08, clump=.018, pole=(.10, .97, -.12), line=[(0, .74), (20, .80), (38, .62), (50, .30), (56, -.05), (60, -.50), (66, -1.4), (180, -1.6)]),
   brow='eyebrow010', brows=1.1, browcol=(.20, .13, .07), eye=dict(iris=(.10, .17, .20), white=.97), lash=(.010, .008, .007), lashk=.95, wear=['blouse', 'slacks'], shoes='shoes04', cloth=dict(top='print', legs='plain'),
   dyes=dict(coat=((.08, .32, .36), (.6, .6, .6)), legs=((.70, .68, .62),) * 2, hair=((.62, .44, .22),) * 2, shoes=((.35, .22, .12),) * 2, under=((.7, .7, .7),) * 2)),
 # thirty, a big dark beard, a plain T-shirt
 'kev': dict(sex='m', years=31, girth=1.10, h=1.82, build=dict(w=[1.12, 1.13, 1.12, 1.14, 1.10, 1.18, 1.20, 1.12, 1.03, 1.16], d=[1.12, 1.12, 1.10, 1.12, 1.08, 1.18, 1.18, 1.12, 1.08, 1.12], belly=.16, arm=(1.28, 1.18, 1.10), hand=1.08, head=1.12, legs=.96),
   body=dict(gender=1, age=.55, muscle=.62, weight=.56, race=R(.85, .05, .10), detail={**GR, 'head/head-rectangular': .4, 'nose/nose-hump-incr': .3}),
   skin=dict(mix=[('young_lightskinned_male_diffuse', .6), ('middleage_lightskinned_male_diffuse', .4)], tone=(.500, .275, .185), red=.20, keep=.95, lip=(.40, .17, .14), lipk=.45, lines=.15, beard=1.0),
   hair=dict(col=(.040, .028, .020), light=(.09, .06, .04), groove=.9, shine=.3, soft=.10, clump=.03, wave=.05, thick=lambda a, e, f: .15 + .07 * np.clip((e - 20) / 50, 0, 1), line=CROP), brow='eyebrow012', brows=1.3, browcol=(.035, .025, .018), eye=dict(iris=(.07, .045, .022)), wear=['shirt', 'trousers'], shoes='shoes05', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.055, .16, .33), (.5, .5, .5)), legs=((.030, .040, .065),) * 2, hair=((.050, .034, .024),) * 2, shoes=((.55, .55, .56),) * 2, under=((.6, .6, .6),) * 2)),
 # twenty-six, hair up, a yellow top
 'yas': dict(sex='f', years=27, girth=1.0, h=1.66, build=dict(w=[1.08, 1.06, 1.04, 1.06, 1.05, 1.13, 1.15, 1.08, 1.00, 1.04], d=[1.10, 1.08, 1.06, 1.08, 1.06, 1.12, 1.12, 1.06, 1.04, 1.06], belly=.06, arm=(1.14, 1.08, 1.05), hand=1.02, head=1.11, legs=.97),
   body=dict(gender=0, cup=.42, firm=.65, age=.50, muscle=.50, weight=.50, race=R(.50, .30, .20), detail={EX + 'mouth-corner-puller': .45, 'head/head-oval': .6}),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', .5), ('young_darkskinned_female_diffuse', .5)], tone=(.345, .165, .090), red=.10, keep=.95, lip=(.32, .07, .07), lipk=.8, lines=.02, eyeshadow=.35),
   hair=dict(col=(.030, .022, .018), light=(.07, .045, .030), pole=(0, .10, -1.0), groove=.5, shine=.5, soft=.07, wave=.04, bun=dict(at=(0, .55, -.84), r=.50), thick=lambda a, e, f: .10 + 0 * a, line=[(0, .82), (25, .88), (44, .68), (56, .34), (64, .04), (70, -.10), (76, -.02), (82, .13), (90, .16), (98, -.06), (106, -.36), (118, -.60), (140, -.74), (180, -.80)]),
   brow='eyebrow002', brows=1.5, browcol=(.020, .014, .011), eye=dict(iris=(.045, .024, .012), white=.97), lash=(.008, .006, .005), lashk=.97, wear=['blouse', 'slacks'], shoes='shoes05', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.68, .38, .045), (.6, .6, .6)), legs=((.030, .036, .055),) * 2, hair=((.035, .024, .018),) * 2, shoes=((.60, .60, .60),) * 2, under=((.7, .7, .7),) * 2)),
 # seventy-five, thin, glasses, a jumper whatever the weather
 'sid': dict(sex='m', years=75, girth=1.0, h=1.71, build=dict(w=[1.10, 1.08, 1.06, 1.08, 1.06, 1.12, 1.12, 1.06, 1.04, 1.10], d=[1.12, 1.10, 1.08, 1.10, 1.08, 1.12, 1.12, 1.08, 1.08, 1.10], belly=.14, arm=(1.14, 1.10, 1.08), hand=1.10, head=1.12, legs=.95),
   body=dict(gender=1, age=.97, muscle=.42, weight=.45, race=R(1, 0, 0), detail={EX + 'mouth-corner-puller': .35, 'head/head-rectangular': .5, 'head/head-age-incr': .5, 'nose/nose-scale-vert-incr': .5, 'ears/l-ear-scale-incr': .6, 'ears/r-ear-scale-incr': .6}),
   skin=dict(mix=[('old_lightskinned_male_diffuse2', .6), ('old_lightskinned_male_diffuse', .4)], tone=(.530, .285, .205), red=.34, keep=.9, lip=(.40, .18, .15), lipk=.35, lines=.9, beard=.12, spots=.3),
   hair=dict(col=(.52, .52, .51), light=(.72, .72, .71), groove=1.1, shine=.2, soft=.12, thick=lambda a, e, f: .10 + 0 * a, line=CROP), brow='eyebrow012', brows=1.3, browcol=(.42, .41, .39), eye=dict(iris=(.12, .18, .24)), glasses=(.05, .035, .02), wear=['jumper', 'trousers'], shoes='shoes01', cloth=dict(top='knit', legs='plain'),
   dyes=dict(coat=((.13, .20, .085), (.5, .5, .5)), legs=((.17, .13, .085),) * 2, hair=((.66, .66, .64),) * 2, shoes=((.06, .035, .022),) * 2, under=((.65, .65, .68),) * 2)),
}
# THE CHILDREN, who play with Balloon Dylan in the daytime: just as made up. MakeHuman's own children (age: .19 is about ten; lower is younger), heads as big for them as a child's are, young skins with nothing on them, plain bright clothes
#   (kid: shown with a child's softer smile, thinned to `tris` a part. tee: its sleeves cut short. bunches: hair done up either side)
KW = dict(w=[.98, 1.0, 1.0, .98, .97, .97, .97, .95, .94, 1.16], d=[1.02, 1.02, 1.0, 1.0, 1.0, 1.02, 1.04, 1.0, 1.02, 1.16])
def child(up, ch, nose, rnd): return {EX + 'mouth-corner-puller': .34, EX + 'eyebrows-left-up': up, EX + 'eyebrows-right-up': up, EX + 'eyebrows-left-inner-up': .4, EX + 'eyebrows-right-inner-up': .4, 'cheek/l-cheek-volume-incr': ch, 'cheek/r-cheek-volume-incr': ch, 'eyes/*-eye-scale-incr': .7, 'nose/nose-scale-horiz-decr': nose, 'nose/nose-volume-decr': nose * .6, 'nose/nose-hump-decr': .3, 'nose/nose-point-width-decr': .2, 'nose/nose-trans-down': .12, 'mouth/mouth-trans-up': .25, 'chin/chin-width-decr': .25, 'chin/chin-prominent-decr': .3, 'head/head-round': rnd, 'neck/neck-scale-horiz-decr': .7, 'neck/neck-scale-depth-decr': .6}
KIDS = {
 # seven: a yellow jumper, blue jeans, brown hair with a fringe, in bunches
 'mia': dict(sex='f', years=7, kid=1, girth=1.0, h=1.20, build=dict(**KW, belly=.03, arm=(1.02, 1.02, 1.04), hand=1.02, head=1.28, legs=.98),
   body=dict(gender=0, cup=.5, firm=.5, age=.165, muscle=.46, weight=.48, race=R(1, 0, 0), detail=child(.35, .35, .5, .5)),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', 1)], tone=(.640, .385, .290), red=.22, cold=.25, keep=.5, lip=(.52, .20, .18), lipk=.45, lines=0, freckles=.25),
   hair=dict(col=(.20, .115, .055), light=(.34, .22, .12), groove=.9, shine=.4, soft=.07, wave=.05, clump=.03, bunches=dict(long=1.5, r=.25), thick=lambda a, e, f: .13 + 0 * a, line=[(0, .36), (25, .36), (42, .30), (54, .10), (62, -.08), (70, -.14), (76, -.06), (82, .11), (90, .16), (98, -.06), (106, -.36), (118, -.60), (140, -.74), (180, -.80)]),
   brow='eyebrow010', brows=.8, browcol=(.17, .10, .05), eye=dict(iris=(.09, .17, .20), white=.98), lash=(.03, .02, .015), wear=['jumper', 'trousers'], loose=.35, shoes='shoes05', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.74, .42, .035), (.6, .6, .6)), legs=((.055, .11, .25),) * 2, hair=((.25, .145, .070), (.52, .30, .21)), shoes=((.66, .10, .20), (.72, .72, .70)), under=((.66, .10, .20),) * 2)),
 # eight, the tallest, ginger and freckled: a red T-shirt, dark blue trousers
 'theo': dict(sex='m', years=8, kid=1, girth=1.0, h=1.28, build=dict(**KW, belly=.03, arm=(1.02, 1.02, 1.04), hand=1.03, head=1.24, legs=1.0),
   body=dict(gender=1, age=.185, muscle=.48, weight=.44, race=R(1, 0, 0), detail=child(.30, .2, .4, .2)),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', 1)], tone=(.650, .385, .290), red=.24, cold=.25, keep=.5, lip=(.50, .20, .17), lipk=.4, lines=0, freckles=.8),
   hair=dict(col=(.36, .135, .035), light=(.55, .27, .09), groove=.9, shine=.35, soft=.1, wave=.05, clump=.05, thick=lambda a, e, f: .13 + .05 * np.clip((e - 15) / 45, 0, 1), line=[(0, .46), (30, .50), (48, .40), *CROP[4:]]),
   brow='eyebrow010', brows=.8, browcol=(.30, .13, .05), eye=dict(iris=(.07, .13, .07), white=.98), lash=(.05, .03, .02), wear=['jumper', 'trousers'], tee=1, loose=.35, shoes='shoes05', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.58, .035, .030), (.6, .6, .6)), legs=((.040, .055, .11),) * 2, hair=((.42, .165, .045), (.55, .30, .20)), shoes=((.06, .16, .42), (.72, .72, .70)), under=((.7, .7, .7),) * 2)),
 # six, the smallest, short black hair: a bright blue jumper, sandy trousers
 'ade': dict(sex='m', years=6, kid=1, girth=1.0, h=1.14, build=dict(**KW, belly=.05, arm=(1.03, 1.02, 1.04), hand=1.02, head=1.30, legs=.97),
   body=dict(gender=1, age=.15, muscle=.48, weight=.49, race=R(0, 1, 0), detail={**child(.35, .35, .25, .5)}),
   skin=dict(mix=[('young_darkskinned_female_diffuse', 1)], tone=(.200, .094, .052), red=.05, cold=.2, keep=.5, lip=(.25, .090, .075), lipk=.45, lines=0),
   hair=dict(col=(.50, .49, .48), crop=1, soft=.16, shine=.10, thick=lambda a, e, f: .045 + 0 * a, line=[(0, .62), (30, .66), (48, .60), (57, .46), (62, .26), (68, .08), (74, .02), (79, .14), (84, .26), (94, .26), (101, .08), (108, -.28), (116, -.56), (135, -.74), (180, -.80)]),
   brow='eyebrow008', brows=.8, browcol=(.012, .010, .009), eye=dict(iris=(.035, .018, .010), white=.96), lash=(.008, .006, .005), wear=['jumper', 'trousers'], loose=.35, shoes='shoes05', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.030, .24, .62), (.6, .6, .6)), legs=((.42, .30, .16),) * 2, hair=((.020, .016, .014), (.085, .046, .029)), shoes=((.10, .42, .10), (.72, .72, .70)), under=((.7, .7, .7),) * 2)),
}
PEOPLE.update(KIDS)
cast.CAST.update(PEOPLE); watch.WATCH.update(PEOPLE)
class Punter(watch.Watcher):
    """(their own clothes off the peg, not a coat made for the touchline)"""
    def outfit(s):
        L = civil.Civil.outfit(s); s.kid(L) if s.o.get('kid') else None
        s.hemy = 1e9; s.coat = s.tops[0]; s.cc = {}
        for q in L: q.dye = 'legs' if q is s.legs else 'shoes' if q is s.boots else 'under' if q.name == 'under' else 'coat'; q.name = 'legs' if q is s.legs else 'shoes' if q is s.boots else q.name
        return L
    def heap(s, P): return super().heap(P) * (.55 if s.o.get('kid') else 1)      # (not a grown-up's trousers on them)
    def kid(s, L):
        """a child's clothes: no cloth under a jumper to come through it, the cuffs in at the wrist, or a T-shirt out of it"""
        k = s.k; top = s.tops[0]; J = s.J; P = top.P; y0 = P[:, 1].min(); q = tidy(s.legs, s.legs.P[s.legs.F].mean(1)[:, 1] < y0 + .75 * k); q.P = q.P - unit(normals(q.P, q.F) * [1, 0, 1] + 1e-9) * (.10 * k * step(q.P[:, 1], y0 - .05 * k, y0 + .35 * k))[:, None]; q.N = None; L[L.index(s.legs)] = q; s.legs = q
        sh, wr = J['upperarm01.L'][0], J['wrist.L'][0]; ax = np.abs(P[:, 0]); f = 1 - .16 * step(ax, wr[0] - .7 * k, wr[0] - .15 * k); P = P.copy(); P[:, 1] = sh[1] + (P[:, 1] - sh[1]) * f; P[:, 2] = wr[2] + (P[:, 2] - wr[2]) * f; top.P = P; top.N = None
        if s.o.get('tee'):
            c = sh[0] + 1.25 * k; f = 1 + .10 * step(ax, sh[0] + .3 * k, c); P[:, 1] = sh[1] + (P[:, 1] - sh[1]) * f; P[:, 2] = sh[2] + (P[:, 2] - sh[2]) * f; e = lambda v: np.abs(v[:, 0]).mean() > c - .1; q = clip(top, c - np.abs(P[:, 0])); m = len(q.F); ch = q.ch; q = hem(q, [(0., .05 * k), (-.14 * k, .07 * k)], only=e); q.ch = np.concatenate([ch, np.zeros((len(q.F) - m, 3, 2))]); person.Person.edge(s, q, m); L[L.index(top)] = q; s.tops[0] = q; s.cut = c
    def skinshows(s):
        if not s.o.get('kid'): return super().skinshows()
        h, g = super().skinshows(); T, U, ch, I = charted(s.Vt, s.F, s.FT, s.b.VT); mid = s.Vt[T].mean(1); x = np.abs(mid[:, 0]); k = s.k; nk = s.J['neck01'][0]; ok = (I != 1) & (I != 3) & (I != 6)
        h = tidy(Part('head', s.Vt, T, U, ch, 'skin', 0, 2.5), ok & (x < np.where(mid[:, 1] > nk[1] + .6 * k, 2.6, .85) * k) & (mid[:, 1] > nk[1] - .80 * k) & ((mid[:, 2] > nk[2] - .1 * k) | (mid[:, 1] > nk[1] - .45 * k)))      # (a head this big for them is wider, ears and all, than a grown-up's)
        if s.o.get('tee'): g = tidy(Part('hands', s.Vt, T, U, ch, 'skin', 0, 1.35), ok & (x > s.cut - .35 * s.k))
        return h, g
    def bunches(s, long=1.5, r=.25):
        """hair done up either side behind the ears, hanging clear of the shoulders, a band round each"""
        k = s.k; L = []
        for sg in (1, -1):
            d = unit(np.array([sg * .93, -.02, -.52])); h0 = s.skin.hit(s.c + d * 2.4 * k, -d, 2.4 * k)[0]; n = 15; u = np.linspace(0, 1, n); m = 14; th = np.linspace(0, 2 * np.pi, m + 1)[:-1]
            C = h0 + np.outer(.05 + .42 * np.sin(np.minimum(1, u * 1.7) * 1.57), [sg * .95, .10, -.30]) * k + np.outer(u ** 1.5 * long * k, [0, -1, 0]); t = unit(np.gradient(C, axis=0)); x = unit(np.cross(t, [0, 0, 1.])); y = np.cross(t, x)
            R_ = r * k * np.minimum(1, .42 + np.maximum(0, u - .10) * 3) * np.sqrt(np.clip(1 - np.maximum(0, (u - .55) / .46) ** 2, 0, 1)); RW = [c + (a * np.cos(th)[:, None] + b * np.sin(th)[:, None]) * r_ * (1 + .06 * np.sin(th * 5 + i * .3))[:, None] for i, (c, a, b, r_) in enumerate(zip(C, x, y, R_))]
            q = watch.wrapped(watch.rows('hair', RW, 'hair', 0, 1.3), C); z = np.repeat(u * long, m + 1); w = np.tile(np.r_[th, 0], n); q.at = dict(f=np.ones(len(z)), t=np.full(len(z), .1), cx=np.cos(w), cy=np.sin(w), rr=np.full(len(z), .3), sl=z); q.dye = 'hair'; L.append(q)
            a = np.linspace(0, 2 * np.pi, 19); i = 1; c = C[i] + (C[2] - C[1]) * .2; b = tube('hair', c + (x[i] * np.cos(a)[:, None] + y[i] * np.sin(a)[:, None]) * r * .62 * k, .05 * k, 6, 'band', caps=False); b.at = dict(f=np.ones(len(b.P))); b.dye = 'under'; L.append(b)
        return L
def thin(p, most):
    """fewer triangles, the shape kept: a point drawn along an edge onto its neighbour, the flattest first. Never one on an edge or where two bits of the picture meet, so nothing tears"""
    import heapq
    if len(p.F) <= most: return p
    F = p.F.copy(); ch = p.ch.copy(); P = p.P; n = len(P); N = fnormals(P, F); A = np.linalg.norm(N, axis=1); N = N / np.maximum(1e-12, A)[:, None]; pl = np.column_stack([N, -(N * P[F[:, 0]]).sum(1)]); K = pl[:, :, None] * pl[:, None, :] * A[:, None, None]; Q = np.zeros((n, 4, 4))
    for c in range(3): np.add.at(Q, F[:, c], K)
    E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); E, cnt = np.unique(E, axis=0, return_counts=True); fix = np.zeros(n, bool); fix[E[cnt != 2].ravel()] = True; lo = np.full((n, 2), 1e9); hi = -lo
    for c in range(3): np.minimum.at(lo, F[:, c], ch[:, c]); np.maximum.at(hi, F[:, c], ch[:, c])
    fix |= (hi - lo).max(1) > 1e-4; at = [set() for _ in range(n)]; live = np.ones(len(F), bool); left = len(F); h = np.c_[P, np.ones(n)]; ver = np.zeros(n, int)
    for i, f in enumerate(F.tolist()):
        for v in f: at[v].add(i)
    cost = lambda a, b: float(h[b] @ (Q[a] + Q[b]) @ h[b] + 1e-5 * ((P[a] - P[b]) ** 2).sum()); H = []; put = lambda a, b: None if fix[a] else heapq.heappush(H, (cost(a, b), a, b, ver[a], ver[b]))
    for a, b in E.tolist(): put(a, b); put(b, a)
    while H and left > most:
        _, a, b, va, vb = heapq.heappop(H)
        if va != ver[a] or vb != ver[b] or not at[a]: continue
        both = at[a] & at[b]; na, nb = (set(F[list(at[v])].ravel().tolist()) for v in (a, b))
        if len(both) != 2 or len(na & nb) != 4: continue
        cs = [ch[i, F[i].tolist().index(b)] for i in both]; rest = list(at[a] - both)
        if np.abs(cs[0] - cs[1]).max() > 1e-4: continue
        G = F[rest]; n0 = np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]]); c0 = ch[rest].copy(); w = G == a; G2 = np.where(w, b, G); n1 = np.cross(P[G2[:, 1]] - P[G2[:, 0]], P[G2[:, 2]] - P[G2[:, 0]]); c1 = np.where(w[:, :, None], cs[0], c0); ar = lambda c: (c[:, 1, 0] - c[:, 0, 0]) * (c[:, 2, 1] - c[:, 0, 1]) - (c[:, 1, 1] - c[:, 0, 1]) * (c[:, 2, 0] - c[:, 0, 0])
        if ((n0 * n1).sum(1) < .5 * np.linalg.norm(n0, axis=1) * np.linalg.norm(n1, axis=1)).any() or (ar(c0) * ar(c1) <= 1e-9 * ar(c0) ** 2).any() or (np.linalg.norm(n1, axis=1) < 1e-9).any(): continue
        F[rest] = G2; ch[rest] = c1; live[list(both)] = False; left -= 2
        for i in both:
            for v in F[i].tolist(): at[v].discard(i)
        at[b] |= set(rest); at[a] = set(); Q[b] += Q[a]; ver[a] += 1; ver[b] += 1
        for v in set(F[list(at[b])].ravel().tolist()) - {b}: put(b, v); put(v, b)
    q = p.copy(); q.F, q.ch = F, ch; q.N = None; q.uv = None; r = tidy(q, live); r.uv = None if p.uv is None else np.zeros((len(r.F), 3, 2)); return r
TRIS = dict(hands=3600, top=4600, legs=4200, shoes=2000, hair=4200); dressed0, faces0 = watch.dressed, watch.faces
def dressed(id, base, rig):
    P, L = dressed0(id, base, rig); o = P.o
    if not o.get('kid'): return P, L
    if o['hair'].get('bunches'): L += P.bunches(**o['hair']['bunches'])
    out = []; k = P.k
    for p in L:
        if p.name == 'teeth': u = p.P[:, 0] / (.25 * k); p.P[:, 1] += .07 * k * u ** 4 * (p.P[:, 1] < P.mouth[:, 1].mean() + .2 * k)      # (a small round row, no corners to it)
        if p.name == 'mouth': E = np.sort(np.concatenate([p.F[:, [0, 1]], p.F[:, [1, 2]], p.F[:, [2, 0]]]), 1); E, c = np.unique(E, axis=0, return_counts=True); d = cKDTree(p.P[np.unique(E[c == 1])]).query(p.P)[0]; p.P = p.P + np.stack([-.20 * p.P[:, 0], 0 * d, 0 * d - .03 * k], 1) * (smooth(step(d, 0, .22 * k), p.F, 3, .5) * np.minimum(1, d / (.05 * k)))[:, None]      # (the inside of the mouth kept in from the cheeks, which a laugh would put it through)
        if p.name == 'hair' and 'line' in P.o['hair'] and len(p.P) > 3000:      # (the hair's edge, evened)
            for l in loops(p.F):
                l = np.array(l); m = (p.P[l, 2] > P.c[2] - .4 * k)[:, None]
                for _ in range(5): v = p.P[l]; p.P[l] = np.where(m, .5 * v + .25 * (np.roll(v, 1, 0) + np.roll(v, -1, 0)), v)
        q = thin(p, TRIS.get(p.name, 10 ** 9)) if p.ch is not None else p; q.dye = getattr(p, 'dye', 'none'); out.append(q)
    return P, out
def faces(P, head, L):
    """(a child's: eyes shut, a laugh, a smile: none so wide that it creases)"""
    if not P.o.get('kid'): return faces0(P, head, L)
    def go(d):
        V = P.V.copy()
        for n, w in d.items():
            for r, v in P.o['body']['race'].items():
                if v: i, q = mh.target(f'{EX}{r}/{n}'); V[i] += q * w * v
        return P.grow(mh.apply(V, P.W, P.M)) - P.grow(mh.apply(P.V, P.W, P.M))
    M = [go(d) for d in ({'eye-left-closure': 1, 'eye-right-closure': 1}, {'mouth-open': .46, 'mouth-corner-puller': .36, 'mouth-upward-retraction': .18, 'eyebrows-left-up': .3, 'eyebrows-right-up': .3}, {'mouth-corner-puller': .36, 'mouth-open': .13, 'mouth-upward-retraction': .12, 'eye-left-slit': .22, 'eye-right-slit': .22})]; t = cKDTree(P.Vt); return np.concatenate([np.concatenate([m[t.query(p.P)[1]] for m in M], 1) * (p.name in ('head', 'mouth')) for p in L])
watch.dressed, watch.faces = dressed, faces; make.PAINT['band'] = lambda D, P: (np.full((len(D.p), 3), .56), 0 * D.p[:, 0], None)
watch.Watcher = Punter
if __name__ == '__main__': watch.main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)
