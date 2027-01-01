# watchers.py: who they are. All made up. dyes: (the first, the second) for each thing they've got on, as light; js/fives/folk.js gives others
import numpy as np
R = lambda c, a, e: dict(caucasian=c, african=a, asian=e); EX = 'expression/units/'
CROP = [(0, .80), (25, .95), (42, .84), (55, .60), (62, .28), (67, -.05), (71, -.26), (77, -.28), (82, -.02), (86, .16), (92, .13), (97, -.18), (103, -.44), (112, -.62), (135, -.74), (180, -.79)]
WATCH = {
 # forty-odd, heavy in the shoulders and the middle, broken nose, stubble: a navy puffer, a beanie, his scarf
 'gaz': dict(girth=1.2, h=1.78, build=dict(w=[1.14, 1.15, 1.14, 1.18, 1.15, 1.26, 1.28, 1.12, 1.04, 1.24], d=[1.14, 1.15, 1.14, 1.16, 1.14, 1.26, 1.30, 1.20, 1.14, 1.20], belly=.34, arm=(1.34, 1.24, 1.16), hand=1.10, head=1.12, legs=.95),
   body=dict(gender=1, age=.74, muscle=.60, weight=.66, race=R(1, 0, 0), detail={'head/head-square': .45, 'nose/nose-scale-horiz-incr': .45, 'nose/nose-hump-incr': .5, 'chin/chin-width-incr': .4, 'neck/neck-double-incr': .25, 'cheek/l-cheek-volume-incr': .25, 'cheek/r-cheek-volume-incr': .25}),
   skin=dict(mix=[('middleage_lightskinned_male_diffuse2', .6), ('old_lightskinned_male_diffuse', .4)], tone=(.480, .250, .168), red=.26, keep=.95, lip=(.40, .16, .13), lipk=.45, lines=.60, beard=.95, spots=.1),
   hair=dict(col=(.060, .042, .030), crop=1, painted=1, soft=.16, thick=lambda a, e, f: .035 + 0 * a, line=CROP), brow='eyebrow012', brows=1.2, browcol=(.055, .038, .028), eye=dict(iris=(.095, .135, .165)), legwear='trousers', loose=.5, shoes='shoes05',
   coat=dict(kind='puffer', puff=.30, band=.66, deep=.15, drop=.55, pinch=.18, high=.62, hang=.8), hat=dict(cuff=.40, ribs=36, edge=[.60, .56, .30, .00, -.30, -.40]), scarf=dict(stripe=.50),
   dyes=dict(coat=((.022, .034, .075), (.016, .024, .050)), legs=((.060, .085, .140), (.05, .07, .12)), hair=((.10, .07, .05),) * 2, shoes=((.55, .55, .56),) * 2, hat=((.030, .032, .038),) * 2, scarf=((.62, .17, .02), (.62, .62, .60)))),
 # thirty-odd, slim, a strong nose and high cheeks, a dark bob under a bobble hat: an olive parka with fur round the hood, gloves
 'deb': dict(girth=1.0, h=1.67, build=dict(w=[1.08, 1.06, 1.04, 1.06, 1.06, 1.14, 1.16, 1.08, 1.00, 1.04], d=[1.10, 1.08, 1.06, 1.08, 1.06, 1.12, 1.12, 1.06, 1.04, 1.06], belly=.08, arm=(1.14, 1.08, 1.05), hand=1.03, head=1.10, legs=.97),
   body=dict(gender=0, cup=.45, firm=.6, age=.57, muscle=.48, weight=.50, race=R(.9, .1, 0), detail={'head/head-oval': .5, 'cheek/l-cheek-bones-incr': .5, 'cheek/r-cheek-bones-incr': .5, 'nose/nose-scale-vert-incr': .25, 'nose/nose-hump-incr': .2, EX + 'mouth-corner-puller': .25}),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', .5), ('middleage_lightskinned_female_diffuse', .5)], tone=(.560, .305, .215), red=.22, keep=.95, lip=(.42, .12, .11), lipk=.65, lines=.12, eyeshadow=.25, freckles=.25),
   hair=dict(cut='bob', col=(.50, .49, .48), light=(.74, .73, .72), groove=.8, shine=.45, soft=.07, wave=.06, clump=.018, pole=(.10, .97, -.12), line=[(0, .74), (20, .80), (38, .62), (50, .30), (56, -.05), (60, -.50), (66, -1.4), (180, -1.6)]),
   brow='eyebrow010', brows=1.2, browcol=(.085, .055, .038), eye=dict(iris=(.085, .060, .030), white=.97), lash=(.010, .008, .007), lashk=.95, legwear='slacks', loose=0, shoes='shoes05', gloves=1,
   coat=dict(kind='parka', puff=.24, drop=1.75, flare=.006, hood=1.1, collar='hood', fur=1, high=.50, hang=.75, pockets=(), flaps=((1.15, 1.75, .55, .50), (1.05, 4.05, .42, .36))), hat=dict(cuff=.36, ribs=30, bobble=.44, edge=[.62, .58, .36, .06, -.22, -.30], bands='rings'),
   dyes=dict(coat=((.075, .080, .038), (.05, .055, .028)), legs=((.028, .034, .055),) * 2, hair=((.105, .055, .030),) * 2, shoes=((.05, .05, .055),) * 2, hat=((.62, .17, .02), (.60, .60, .58)), hat2=((.60, .60, .58), (.50, .50, .48)), gloves=((.035, .035, .04),) * 2, trim=((.42, .31, .20), (.28, .19, .11)))),
}
