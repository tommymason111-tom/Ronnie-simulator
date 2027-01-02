# punters.py: 5 NIGHTS, THE INTRO: THE CUSTOMERS (js/nights/guest.js). Five made-up regulars out of KICK ABOUT's own people workshop (tools/fives/people: MakeHuman's CC0 body, skins and
# clothes, mixed), dressed for indoors in the summer, and as finely made as the squad: nothing thinned by much, a picture of their own each. Nobody here is, or is meant to look like, anyone real.
#   WORKSHOP=<tools/fives/people> MH=.. MHX=.. THINGS_WORK=<any> python punters.py <id> <dir> [size]      then poses.py
import os, sys; W = os.environ.get('WORKSHOP') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fives/people'); sys.path.insert(0, W)
import numpy as np, cast, civil, watch, mh, make, person
from geo import *; from person import charted; from paint import step, noise, mix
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
# SIX MORE, so the pub's busy, as made up as the rest. (slim: thinned to TRIS a part, a softer laugh and grin, the skin kept in under what they've got on. tee: sleeves cut that far down from the shoulder. mane: long hair on down the back)
up = lambda a, b=.25: {EX + 'eyebrows-left-up': a, EX + 'eyebrows-right-up': a, EX + 'eyebrows-left-inner-up': b, EX + 'eyebrows-right-inner-up': b}
cheeks = lambda v=0, b=0: {**({f'cheek/{s}-cheek-volume-incr': v for s in 'lr'} if v else {}), **({f'cheek/{s}-cheek-bones-incr': b for s in 'lr'} if b else {})}
NAPE = [(64, .04), (70, -.10), (76, -.02), (82, .13), (90, .16), (98, -.06), (106, -.36), (118, -.60), (140, -.74), (180, -.80)]; PALEHAIR = dict(col=(.50, .49, .48), light=(.74, .73, .72))
PEOPLE.update({
 # seventy-two, small and neat, white hair just set, a lilac cardigan done up to the neck
 'dot': dict(sex='f', years=72, slim=1, girth=1.04, h=1.55, build=dict(w=[1.10, 1.08, 1.06, 1.10, 1.10, 1.17, 1.19, 1.11, 1.01, 1.06], d=[1.10, 1.08, 1.06, 1.10, 1.10, 1.16, 1.16, 1.09, 1.05, 1.08], belly=.16, arm=(1.16, 1.10, 1.07), hand=1.04, head=1.14, legs=.94),
   body=dict(gender=0, cup=.45, firm=.35, age=.90, muscle=.42, weight=.55, race=R(1, 0, 0), detail={EX + 'mouth-corner-puller': .42, **up(.30), **cheeks(.40), 'neck/neck-double-incr': .2, 'head/head-round': .45, 'head/head-age-incr': .5, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-volume-decr': .25, 'chin/chin-width-decr': .35, 'ears/l-ear-scale-decr': .5, 'ears/r-ear-scale-decr': .5}),
   skin=dict(mix=[('old_lightskinned_female_diffuse', .6), ('old_lightskinned_female_diffuse2', .4)], tone=(.575, .325, .240), red=.30, keep=.85, lip=(.50, .13, .14), lipk=.75, lines=.55, eyeshadow=.10),
   hair=dict(**PALEHAIR, groove=1.4, shine=.30, soft=.07, wave=.55, curl=1, clump=.075, rough=.030, thick=lambda a, e, f: .20 + .09 * np.clip((e - 0) / 50, 0, 1) + .14 * np.exp(-((np.abs(a) - 92) / 34) ** 2), line=[(0, .66), (22, .70), (40, .56), (52, .32), (60, .0), (66, -.36), (78, -.60), (95, -.70), (112, -.78), (135, -.86), (180, -.92)]),
   brow='eyebrow010', brows=.7, browcol=(.36, .31, .26), eye=dict(iris=(.11, .19, .27), white=.96), lash=(.03, .02, .015), lashk=.85, wear=['jumper', 'slacks'], loose=.35, shoes='shoes04', cloth=dict(top='cardi', legs='plain'),
   dyes=dict(coat=((.40, .29, .56), (.80, .76, .84)), legs=((.155, .160, .175),) * 2, hair=((.80, .80, .79),) * 2, shoes=((.07, .045, .05),) * 2, under=((.7, .7, .7),) * 2)),
 # thirty-eight, goes to the gym, hair clipped close, a short beard: a navy polo, stone chinos
 'mo': dict(sex='m', years=38, slim=1, girth=1.12, h=1.79, build=dict(w=[1.13, 1.14, 1.13, 1.16, 1.11, 1.15, 1.20, 1.18, 1.07, 1.22], d=[1.13, 1.14, 1.13, 1.15, 1.11, 1.13, 1.17, 1.17, 1.11, 1.18], belly=.08, arm=(1.36, 1.24, 1.14), hand=1.08, head=1.11, legs=.96),
   body=dict(gender=1, age=.62, muscle=.76, weight=.54, race=R(0, 1, 0), detail={EX + 'mouth-corner-puller': .40, **up(.25, .15), 'head/head-square': .3, 'nose/nose-scale-horiz-incr': .15, **cheeks(.15)}),
   skin=dict(mix=[('young_darkskinned_male_diffuse', 1)], tone=(.150, .068, .037), red=.05, keep=.85, lip=(.21, .082, .066), lipk=.6, lines=.08, beard=.9),
   hair=dict(col=(.50, .49, .48), crop=1, soft=.20, shine=.10, clump=.01, thick=lambda a, e, f: .040 + 0 * a, line=[(0, .68), (30, .72), (48, .66), (57, .50), (60, .26), (66, .05), (71, -.18), (77, -.20), (82, .02), (86, .18), (92, .15), (97, -.12), (103, -.42), (112, -.62), (135, -.76), (180, -.80)]),
   full=dict(thick=.035, low=.03), tache=dict(wide=.43, deep=.145, thick=.032, droop=.11), brow='eyebrow008', brows=1.15, browcol=(.014, .011, .010), eye=dict(iris=(.040, .020, .011), white=.93), lash=(.008, .006, .005), wear=['shirt', 'trousers'], tee=1.75, loose=.40, shoes='shoes05', cloth=dict(top='polo', legs='plain'),
   dyes=dict(coat=((.014, .022, .062), (.42, .42, .42)), legs=((.50, .42, .31),) * 2, hair=((.020, .016, .014), (.062, .032, .020)), shoes=((.30, .17, .085), (.62, .60, .56)), under=((.6, .6, .6),) * 2)),
 # twenty-seven, long dark hair down her back, a coral top, jeans
 'priya': dict(sex='f', years=27, slim=1, girth=1.0, h=1.60, build=dict(w=[1.08, 1.06, 1.04, 1.07, 1.06, 1.13, 1.15, 1.08, 1.00, 1.04], d=[1.09, 1.07, 1.05, 1.08, 1.06, 1.12, 1.12, 1.06, 1.04, 1.05], belly=.05, arm=(1.13, 1.07, 1.05), hand=1.02, head=1.11, legs=.96),
   body=dict(gender=0, cup=.42, firm=.65, age=.51, muscle=.48, weight=.49, race=R(.60, .10, .30), detail={EX + 'mouth-corner-puller': .40, **up(.35), **cheeks(.15, .25), 'head/head-oval': .6, 'eyes/*-eye-scale-incr': .35, 'nose/nose-scale-horiz-decr': .15, 'chin/chin-width-decr': .3, 'ears/l-ear-scale-decr': .7, 'ears/r-ear-scale-decr': .7}),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', .55), ('young_darkskinned_female_diffuse', .45)], tone=(.385, .195, .110), red=.12, keep=.9, lip=(.38, .085, .080), lipk=.75, lines=0, eyeshadow=.30),
   hair=dict(cut='bob', low=1.25, mane=dict(long=3.3), **PALEHAIR, groove=.9, shine=.6, soft=.06, wave=.06, clump=.018, pole=(.05, .98, -.12), line=[(0, .96), (7, .90), (18, .76), (34, .52), (46, .18), (54, -.1), (60, -.60), (66, -1.9), (180, -2.3)]),
   brow='eyebrow010', brows=1.35, browcol=(.022, .015, .012), eye=dict(iris=(.050, .026, .013), white=.97), lash=(.008, .006, .005), lashk=.97, wear=['jumper', 'slacks'], tee=1.35, fit=.10, loose=.18, shoes='shoes05', cloth=dict(top='plain', legs='denim'),
   dyes=dict(coat=((.72, .155, .095), (.6, .6, .6)), legs=((.075, .135, .255),) * 2, hair=((.034, .023, .018),) * 2, shoes=((.62, .62, .60),) * 2, under=((.7, .7, .7),) * 2)),
 # sixty-two, all arms and legs, grey and going back at the temples: a bottle-green jumper over a white shirt, brown trousers
 'glen': dict(sex='m', years=62, slim=1, girth=.96, h=1.88, build=dict(w=[1.07, 1.05, 1.03, 1.03, 1.01, 1.02, 1.02, 1.01, 1.00, 1.09], d=[1.09, 1.07, 1.05, 1.05, 1.03, 1.05, 1.05, 1.04, 1.04, 1.08], belly=.08, arm=(1.14, 1.10, 1.08), hand=1.10, head=1.07, legs=.99),
   body=dict(gender=1, age=.86, muscle=.46, weight=.36, race=R(1, 0, 0), detail={EX + 'mouth-corner-puller': .42, **up(.28, .2), 'head/head-rectangular': .6, 'nose/nose-scale-vert-incr': .35, 'nose/nose-hump-incr': .35, 'ears/l-ear-scale-incr': .3, 'ears/r-ear-scale-incr': .3, **cheeks(0, .35), 'chin/chin-height-incr': .3}),
   skin=dict(mix=[('middleage_lightskinned_male_diffuse', .5), ('old_lightskinned_male_diffuse2', .5)], tone=(.560, .315, .225), red=.26, keep=.9, lip=(.42, .18, .145), lipk=.4, lines=.55, beard=.18, spots=.12),
   hair=dict(**PALEHAIR, groove=1.1, shine=.25, soft=.12, clump=.03, wave=.08, pole=(.25, .55, -.80), thick=lambda a, e, f: .09 + .07 * np.clip((e - 20) / 40, 0, 1), line=[(0, .88), (10, .96), (22, 1.08), (34, 1.12), (44, 1.00), (54, .66), (61, .28), (66, .0), (71, -.24), (77, -.27), *CROP[8:]]),
   brow='eyebrow012', brows=1.15, browcol=(.20, .18, .16), eye=dict(iris=(.085, .125, .085)), wear=['jumper', 'trousers'], collar=1, fit=.10, loose=.45, shoes='shoes01', cloth=dict(top='knit', legs='plain'),
   dyes=dict(coat=((.010, .085, .045), (.5, .5, .5)), legs=((.125, .066, .034),) * 2, hair=((.37, .36, .35),) * 2, shoes=((.05, .028, .018),) * 2, under=((.60, .66, .74),) * 2)),
 # twenty-three, ginger and freckled, a ponytail: a pale pink top, dark jeans
 'jade': dict(sex='f', years=23, slim=1, girth=.98, h=1.70, build=dict(w=[1.07, 1.05, 1.03, 1.05, 1.04, 1.10, 1.12, 1.07, 1.00, 1.04], d=[1.08, 1.06, 1.04, 1.06, 1.04, 1.09, 1.10, 1.05, 1.03, 1.05], belly=.03, arm=(1.11, 1.06, 1.04), hand=1.02, head=1.09, legs=.99),
   body=dict(gender=0, cup=.38, firm=.7, age=.47, muscle=.50, weight=.44, race=R(1, 0, 0), detail={EX + 'mouth-corner-puller': .40, **up(.30), **cheeks(.25), 'head/head-oval': .35, 'eyes/*-eye-scale-incr': .45, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-volume-decr': .3, 'nose/nose-point-up': .25, 'chin/chin-width-decr': .5, 'mouth/mouth-scale-horiz-decr': .3, 'mouth/mouth-lowerlip-volume-incr': .35, 'mouth/mouth-upperlip-volume-incr': .35}),
   skin=dict(mix=[('young_lightskinned_female_diffuse2', .7), ('young_lightskinned_female_diffuse', .3)], tone=(.655, .400, .305), red=.22, keep=.85, lip=(.54, .15, .15), lipk=.75, lines=0, eyeshadow=.15, freckles=.6),
   hair=dict(**PALEHAIR, pole=(0, -.10, -.99), groove=.9, shine=.45, soft=.07, wave=.05, clump=.025, pony=dict(at=(0, .30, -.95), long=2.5, r=.31), thick=lambda a, e, f: .12 + .05 * np.clip((e - 20) / 40, 0, 1), line=[(0, .68), (25, .70), (44, .54), (56, .27), *NAPE]),
   brow='eyebrow010', brows=.9, browcol=(.24, .11, .05), eye=dict(iris=(.075, .155, .105), white=.98), lash=(.010, .007, .006), lashk=.97, wear=['jumper', 'slacks'], fit=.10, loose=.12, shoes='shoes05', cloth=dict(top='plain', legs='denim'),
   dyes=dict(coat=((.76, .47, .49), (.6, .6, .6)), legs=((.024, .033, .060),) * 2, hair=((.43, .155, .045),) * 2, shoes=((.60, .60, .60),) * 2, under=((.30, .05, .11),) * 2)),
 # forty-five, a big man, black hair combed back, a moustache he's had since he was twenty: a pale blue shirt, charcoal trousers
 'hass': dict(sex='m', years=45, slim=1, girth=1.20, h=1.74, build=dict(w=[1.14, 1.15, 1.14, 1.18, 1.15, 1.25, 1.29, 1.20, 1.06, 1.22], d=[1.14, 1.15, 1.14, 1.17, 1.15, 1.27, 1.31, 1.20, 1.12, 1.19], belly=.36, arm=(1.33, 1.24, 1.16), hand=1.10, head=1.13, legs=.94),
   body=dict(gender=1, age=.73, muscle=.56, weight=.68, race=R(.80, .05, .15), detail={EX + 'mouth-corner-puller': .46, **up(.28, .15), **cheeks(.30), 'head/head-square': .35, 'neck/neck-double-incr': .35, 'nose/nose-scale-vert-incr': .25, 'nose/nose-hump-incr': .45, 'nose/nose-volume-incr': .25}),
   skin=dict(mix=[('middleage_lightskinned_male_diffuse', .6), ('middleage_darkskinned_male_diffuse', .4)], tone=(.395, .205, .122), red=.16, keep=.9, lip=(.33, .13, .10), lipk=.45, lines=.25, beard=.75),
   hair=dict(**PALEHAIR, groove=1.1, shine=.45, soft=.12, wave=.10, clump=.04, pole=(0, .30, -.95), thick=lambda a, e, f: .11 + .16 * np.clip((e - 18) / 40, 0, 1), line=[(0, .74), (20, .82), (36, .78), (50, .56), (59, .26), *CROP[5:]]),
   tache=dict(wide=.40, deep=.19, thick=.070, droop=.03), brow='eyebrow012', brows=1.45, browcol=(.022, .017, .014), eye=dict(iris=(.045, .025, .013)), lash=(.010, .008, .006), wear=['check', 'trousers'], loose=.50, shoes='shoes01', cloth=dict(top='plain', legs='plain'),
   dyes=dict(coat=((.38, .54, .76), (.6, .6, .6)), legs=((.045, .046, .052),) * 2, hair=((.026, .020, .017),) * 2, shoes=((.03, .024, .02),) * 2, under=((.6, .6, .6),) * 2)),
})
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
        L = civil.Civil.outfit(s); s.kid(L) if s.o.get('kid') else s.grown(L) if s.o.get('slim') else None
        s.hemy = 1e9; s.coat = s.tops[0]; s.cc = {}
        for q in L: q.dye = 'legs' if q is s.legs else 'shoes' if q is s.boots else 'under' if q.name == 'under' else 'coat'; q.name = 'legs' if q is s.legs else 'shoes' if q is s.boots else q.name
        return L
    def heap(s, P): return super().heap(P) * (.55 if s.o.get('kid') else 1)      # (not a grown-up's trousers on them)
    def kid(s, L):
        """a child's clothes: no cloth under a jumper to come through it, the cuffs in at the wrist, or a T-shirt out of it"""
        k = s.k; top = s.tops[0]; J = s.J; P = top.P; y0 = P[:, 1].min(); q = tidy(s.legs, s.legs.P[s.legs.F].mean(1)[:, 1] < y0 + .75 * k); q.P = q.P - unit(normals(q.P, q.F) * [1, 0, 1] + 1e-9) * (.10 * k * step(q.P[:, 1], y0 - .05 * k, y0 + .35 * k))[:, None]; q.N = None; L[L.index(s.legs)] = q; s.legs = q
        sh, wr = J['upperarm01.L'][0], J['wrist.L'][0]; ax = np.abs(P[:, 0]); f = 1 - .16 * step(ax, wr[0] - .7 * k, wr[0] - .15 * k); P = P.copy(); P[:, 1] = sh[1] + (P[:, 1] - sh[1]) * f; P[:, 2] = wr[2] + (P[:, 2] - wr[2]) * f; top.P = P; top.N = None
        if s.o.get('tee'): s.short(L, 1.25)
    def short(s, L, by):
        """sleeves cut, by so far down from the shoulder, and hemmed"""
        k = s.k; top = s.tops[0]; sh = s.J['upperarm01.L'][0]; P = top.P; ax = np.abs(P[:, 0]); c = sh[0] + by * k; f = 1 + .10 * step(ax, sh[0] + .3 * k, c); P[:, 1] = sh[1] + (P[:, 1] - sh[1]) * f; P[:, 2] = sh[2] + (P[:, 2] - sh[2]) * f; e = lambda v: np.abs(v[:, 0]).mean() > c - .1; q = clip(top, c - np.abs(P[:, 0])); m = len(q.F); ch = q.ch; q = hem(q, [(0., .05 * k), (-.14 * k, .07 * k)], only=e); q.ch = np.concatenate([ch, np.zeros((len(q.F) - m, 3, 2))]); person.Person.edge(s, q, m); L[L.index(top)] = q; s.tops[0] = q; s.cut = c
    def grown(s, L):
        """a grown-up's: no trousers up under the top to come through it; short sleeves; a shirt's collar out of the neck of a jumper"""
        k = s.k; top = s.tops[0]; y0 = top.P[:, 1].min(); q = tidy(s.legs, s.legs.P[s.legs.F].mean(1)[:, 1] < y0 + .75 * k); q.P = q.P - unit(normals(q.P, q.F) * [1, 0, 1] + 1e-9) * (.10 * k * step(q.P[:, 1], y0 - .05 * k, y0 + .35 * k))[:, None]; q.N = None; L[L.index(s.legs)] = q; s.legs = q
        if s.o['wear'][0] == 'jumper': top.P = smooth(top.P, top.F, 8, .5, step(top.P[:, 1], y0 + 1.6 * k, y0 + .9 * k) * inner(top)); top.N = None
        if s.o.get('fit'): P = top.P; a = s.J['upperarm01.L'][0]; ya, yb = a[1] - 1.5 * k, y0 + 1.1 * k; w = s.o['fit'] * step(P[:, 1], a[1] - 1.2 * k, a[1] - 2.6 * k) * (1 - .8 * step(P[:, 1], y0 + 1.5 * k, y0)) * (np.abs(P[:, 0]) < a[0] + .6 * k); P[:, 0] *= 1 - w; P[:, 2] -= w * .8 * (P[:, 2] - s.J['spine03'][0][2]); top.N = None
        if s.o.get('tee'): s.short(L, s.o['tee'])
        s.tuck(s.legs, Rays(s.tops[0].P, s.tops[0].F), s.legs.P[:, 1] > y0 + .02 * k) if s.o['wear'][0] == 'jumper' else None; s.tuck(s.boots, Rays(s.legs.P, s.legs.F), s.boots.P[:, 1] > s.legs.P[:, 1].min() + .02 * k)
        if s.o.get('collar'): L.append(s.collar_())
    def collar_(s):
        """a shirt's collar, done up, stood in the neck of a jumper and turned down over it: round the neck's own edge, a stand, a fold, then a leaf that comes to a point either side of the front"""
        k = s.k; top = s.tops[0]; l = max((np.array(x) for x in loops(top.F)), key=lambda x: top.P[x, 1].mean()); Q = top.P[l]; c = np.array([0, 0, Q[:, 2].mean()]); a = np.arctan2(Q[:, 0], Q[:, 2] - c[2]); o = np.argsort(a); g = np.linspace(-np.pi, np.pi, 97); per = lambda v: np.interp(g, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(v[o], 3)); R_, Y = per(np.hypot(Q[:, 0], Q[:, 2] - c[2])), per(Q[:, 1])
        for _ in range(6): R_, Y = (np.r_[v[-2], v, v[1]] for v in (R_, Y)); R_, Y = (.5 * v[1:-1] + .25 * (v[:-2] + v[2:]) for v in (R_, Y))
        d = np.stack([np.sin(g), 0 * g, np.cos(g)], 1); A = np.abs(np.degrees(g)); hs = np.interp(A, [0, 25, 90, 180], [.05, .13, .22, .26]) * k; leaf = np.interp(A, [0, 3.5, 5, 17, 21, 42, 180], [.03, .03, .08, .52, .48, .17, .17]) * k; r = Rays(top.P, top.F); at = lambda q, y: c + d * q[:, None] + np.stack([0 * y, y, 0 * y], 1); neck = []
        for i in range(len(g)): h = s.skin.hit(at(R_ * 0 + 3 * k, Y + hs)[i], -d[i], 3 * k); neck.append(0 if h is None else np.hypot(h[0][0], h[0][2] - c[2]))
        rn = np.maximum(R_ - .09 * k, np.array(neck) + .035 * k); L = [at(rn - .01 * k, Y - .22 * k), at(rn, Y), at(rn, Y + hs), at(rn + .025 * k, Y + hs + .025 * k), at(rn + .065 * k, Y + hs * .9)]; n = 5
        for u in np.linspace(1 / n, 1, n):
            q = at(rn + .065 * k + leaf * u * .62, Y + hs * .9 * (1 - u) - leaf * u * .55 * (1 - .4 * np.cos(g))); w = []
            for x in q: b, m, _ = r.near(x); e = (x - b) @ m; w.append(x + m * max(0, .055 * k - e) if m[1] > 0 else x)
            w = np.array(w)
            for _ in range(1): w[1:-1, 1] = .5 * w[1:-1, 1] + .25 * (w[:-2, 1] + w[2:, 1]); w[1:-1, [0, 2]] = .6 * w[1:-1, [0, 2]] + .2 * (w[:-2, [0, 2]] + w[2:, [0, 2]])
            L.append(w)
        G = np.stack(L); F = sheet_f(G.shape); q = Part('under', G.reshape(-1, 3), F, None, watch.pattern_(G)[F], 'collar', 1, 1.1); q.P = smooth(q.P, q.F, 1, .4, inner(q)); f = q.P[q.F].mean(1); v = fnormals(q.P, q.F); m = np.isin(q.F // len(g), (1, 2)).all(1); return q if (v[m] * (f[m] - [0, 0, c[2]]) * [1, 0, 1]).sum() < 0 else q.copy(F=q.F[:, ::-1], ch=q.ch[:, ::-1])
    def skinshows(s):
        if s.o.get('slim'): return s.under_(s.o.get('open', .95))
        if not s.o.get('kid'): return super().skinshows()
        h, g = super().skinshows(); T, U, ch, I = charted(s.Vt, s.F, s.FT, s.b.VT); mid = s.Vt[T].mean(1); x = np.abs(mid[:, 0]); k = s.k; nk = s.J['neck01'][0]; ok = (I != 1) & (I != 3) & (I != 6)
        h = tidy(Part('head', s.Vt, T, U, ch, 'skin', 0, 2.5), ok & (x < np.where(mid[:, 1] > nk[1] + .6 * k, 2.6, .85) * k) & (mid[:, 1] > nk[1] - .80 * k) & ((mid[:, 2] > nk[2] - .1 * k) | (mid[:, 1] > nk[1] - .45 * k)))      # (a head this big for them is wider, ears and all, than a grown-up's)
        if s.o.get('tee'): g = tidy(Part('hands', s.Vt, T, U, ch, 'skin', 0, 1.35), ok & (x > s.cut - .35 * s.k))
        return h, g
    def under_(s, wide):
        """the head and neck, the hands (and the arms, out of short sleeves), none of it out through the cloth: what's under any is put a little way under it"""
        T, U, ch, I = charted(s.Vt, s.F, s.FT, s.b.VT); mid = s.Vt[T].mean(1); x = np.abs(mid[:, 0]); k = s.k; nk = s.J['neck01'][0]; ok = (I != 1) & (I != 3) & (I != 6); y = mid[:, 1] - nk[1]; bare = s.cut - .35 * k if s.o.get('tee') else np.abs(s.J['wrist.L'][0][0]) - .55 * k
        h = tidy(Part('head', s.Vt, T, U, ch, 'skin', 0, 2.5), ok & (x < np.where(y > .6 * k, 1.6, wide) * k) & (y > -1.10 * k) & ((mid[:, 2] > nk[2] - .1 * k) | (y > -.45 * k))); g = tidy(Part('hands', s.Vt, T, U, ch, 'skin', 0, 1.35), ok & (x > bare)); r = Rays(s.tops[0].P, s.tops[0].F)
        for q in (h, g):
            s.tuck(q, r, q.P[:, 1] < nk[1] + .5 * k)
        return h, g
    def tuck(s, q, r, which):
        """what's under any cloth (r) put a little way under it, and what's next to it eased in after it"""
        k = s.k; m = np.zeros(len(q.P)); N = normals(q.P, q.F)
        for i in np.nonzero(which)[0]:
            a, n, _ = r.near(q.P[i]); d = q.P[i] - a; e = d @ n
            if np.linalg.norm(d - e * n) < .03 * k and -.06 * k < e < .30 * k and N[i] @ n > .3: m[i] = e + .06 * k
        z = m.copy()
        for _ in range(10): z = np.maximum(m, smooth(np.repeat(z[:, None], 3, 1), q.F, 1, .5)[:, 0] * .97)
        q.P = q.P - unit(smooth(N, q.F, 5, .5)) * z[:, None]; q.N = None
    def lipfar(s, p):
        """how far out from the middle of the mouth, as an oval with the lips just inside it at 1"""
        k = s.k; m = s.mouth; w = np.abs(m[:, 0]).max(); y0, y1 = (m[np.abs(m[:, 0]) < .15 * w, 1].mean(), m[np.abs(m[:, 0]) > .9 * w, 1].mean()); x = np.abs(p[:, 0]) / w; return np.hypot(x / 1.10, (p[:, 1] - y0 - (y1 - y0) * np.minimum(1.2, x) ** 2 + .012 * k) / (.118 * k))
    def fuzz(s, head, **o):
        """(a beard, and no beard over the lips; the moustache is its own)"""
        q = super().fuzz(head, **o)
        if not s.o.get('slim'): return q
        e = s.lipfar(q.P); near = q.P[:, 2] > s.mouth[:, 2].max() - .5 * s.k; e = np.where(near, e, 9); e = np.where(near & (q.P[:, 1] > s.mouth[:, 1].mean() + .02 * s.k) & (np.abs(q.P[:, 0]) < .36 * s.k), 0, e) if s.o.get('tache') else e; q.at['f'] = np.minimum(q.at['f'], np.maximum(0, e - 1.) * .5); q.P[:, 2] -= .030 * s.k * step(e, 1.45, 1.); q.dye = 'hair'; r = clip(q, e - 1.); r.dye = 'hair'; return r
    def beard(s, p):
        """(a beard that's kept: it stops at the jaw, not down the neck, and the moustache comes down either side of the mouth to meet it)"""
        f = super().beard(p)
        if not s.o.get('slim'): return f
        k = s.k; y = (p[:, 1] - s.ey) / k; mo = np.minimum(9, s.far('mouth', s.mouth, p)) / k; tp = np.interp(np.abs(p[:, 0]) / k, [0, .24, .40, .55], [-.61, -.63, -.76, -.95]); f = np.maximum(f, step(s.lipfar(p), 1., 1.25) * step(mo, .34, .24) * step(y, tp + .05, tp - .05) * step(np.abs(p[:, 0]) / k, .62, .50) * (p[:, 2] > s.c[2]) * (.80 + .30 * noise(p, .35, 77, 2))); lo = -1.44 + .46 * np.clip((s.mouth[:, 2].max() - .10 * k - p[:, 2]) / (1.05 * k), 0, 1); return f * step(y, lo - .06, lo + .08)
    def bob(s, low=1.15):
        """(and long hair: a bob at the front, the rest of it let on down the back, clear of what's there, thinner to its ends)"""
        o = s.o['hair'].get('mane')
        if not o: return super().bob(low)
        from scipy.interpolate import RectBivariateSpline as RB
        a, e, Rr = s.sk; k = s.k; long = o['long']; rb = RB(e, np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]), np.concatenate([Rr, Rr, Rr], 1), kx=1, ky=1); ang = lambda P: np.degrees(np.arctan2(P[..., 0], P[..., 2] - s.c[2]))
        A, E = np.meshgrid(np.linspace(-np.pi, np.pi, 113), np.radians(np.linspace(-66, 89.5, 90))); D = np.stack([np.cos(E) * np.sin(A), np.sin(E), np.cos(E) * np.cos(A)], -1); r = rb.ev(np.maximum(E, e[0]), A); f = s.lined(np.degrees(A), ((s.c + D * r[..., None])[..., 1] - s.ey) / k); at = s.strand(D); w = np.arctan2(at['cy'], at['cx']); f = f + .022 * noise((s.c + D * r[..., None]), .16, 8, 2); cl = noise(np.stack([np.cos(w) * 7, np.sin(w) * 7, at['sl'] * .9], -1).reshape(-1, 3), 1., 21, 3).reshape(f.shape)
        wide = np.where(np.abs(A) > np.pi / 2, 1.06, 1.0); cyl = np.sqrt((np.sin(A) * 1.04) ** 2 + (np.cos(A) * wide) ** 2) * k; out = cyl / np.maximum(.35, np.cos(E)); y = np.sin(E) * out / k; b = step(y, .25, -.60); ear = .17 * np.exp(-((np.abs(np.degrees(A)) - 96) / 30) ** 2) * np.exp(-((y + .10) / .55) ** 2); tk = np.maximum(r + (.05 + ear) * k, (r + .15 * k) * (1 - b) + b * out * .96) - r; tk = tk * (1 - .60 * np.exp(-((D[..., 0] * r / k - .02) / .045) ** 2) * step(D[..., 2], -.25, .05)); Q = s.c + D * (r + tk * step(f, -.02, .16) * (1 + .18 * cl) - .012 * k)[..., None]
        q = Part('hair', Q.reshape(-1, 3), sheet_f(Q.shape), None, None, 'hair', 0, 1.7, f=f.ravel(), t=tk.ravel(), **{n: v.ravel() for n, v in at.items()}); an = ang(q.P); q = clip(q, np.minimum(f.ravel(), (q.P[:, 1] - s.ey) / k + np.interp(np.abs(an), [55, 112], [low, 1.55]) + .014 * np.sin(np.radians(an) * 23)))
        P = q.P; y = (P[:, 1] - s.ey) / k; A = ang(P); g = step(np.abs(A), 74, 118); ext = g * np.maximum(0, -.30 - y) * (long - 1.55) / 1.25; q.at['el'] = np.arccos(np.clip(unit(P - s.c)[:, 1], -1, 1)) * 1.1 + ext; q.at['sl'] = q.at['sl'] + ext; y = y - ext; P[:, 1] = s.ey + y * k; P[:, 0] *= 1 - g * np.interp(-y, [.3, 1.5, long], [0, .04, .30]); m = np.zeros(len(P)); L = [Rays(s.tops[0].P, s.tops[0].F), s.skin]
        for i in np.nonzero((y < -1.1) & (g > 0))[0]:
            for r in L:
                h = r.hit([P[i, 0], P[i, 1], s.c[2] - 8 * k], [0, 0, 1], 8.6 * k)
                if h is not None: m[i] = max(m[i], (P[i, 2] - h[0][2] + .24 * k) * g[i])
        i, inv = watch.ends(P); F = watch.whole3(inv[q.F]); m = np.maximum.reduceat(m[np.argsort(inv, kind='stable')], np.r_[0, np.cumsum(np.bincount(inv))[:-1]]); z = m.copy()
        for _ in range(30): z = np.maximum(m, smooth(np.repeat(z[:, None], 3, 1), F, 1, .5)[:, 0] * .985)
        P[:, 2] -= z[inv]; n = np.stack([np.sin(np.radians(A)), 0 * A, np.cos(np.radians(A))], 1); P += n * (step(y, -.6, -1.6) * .05 * k * noise(np.stack([np.cos(np.radians(A)) * 4, np.sin(np.radians(A)) * 4, y * .2], 1), 1., 52, 2))[:, None]; return q
    def pony(s, at=(0, .25, -.97), long=2.4, r=.30):
        """a ponytail: high at the back, a band round it, full, down behind to a soft end"""
        k = s.k; d = unit(np.array(at, float)); h0 = s.skin.hit(s.c + d * 2.4 * k, -d, 2.4 * k)[0]; n = 22; u = np.linspace(0, 1, n); m = 16; th = np.linspace(0, 2 * np.pi, m + 1)[:-1]; C = h0 + np.outer(.05 + .46 * np.sin(np.minimum(1, u * 2.4) * 1.57), d) * k + np.outer(u ** 1.35 * long * k, [0, -1, 0]) + np.outer(np.sin(u * 3.4) * .05 * k, [1, 0, 0]); rr = r * k * np.minimum(1, .40 + np.maximum(0, u - .06) * 4) * np.sqrt(np.clip(1 - np.maximum(0, (u - .40) / .61) ** 2, .004, 1)); L_ = [Rays(s.tops[0].P, s.tops[0].F), s.skin]
        for i in range(4, n):
            for q in L_:
                h = q.hit([0, C[i, 1], -9 * k], [0, 0, 1], 9 * k)
                if h is not None: C[i, 2] = min(C[i, 2], h[0][2] - rr[i] - .16 * k)
        for _ in range(8): C[4:-1, 2] = np.minimum(C[4:-1, 2], .5 * C[4:-1, 2] + .25 * (C[3:-2, 2] + C[5:, 2]))
        t = unit(np.gradient(C, axis=0)); x = unit(np.cross(t, [0, 0, 1.]) + [1e-9, 0, 0]); x[0] = x[1]; y = np.cross(t, x); RW = [c + (a * np.cos(th)[:, None] * 1.12 + b * np.sin(th)[:, None]) * q * (1 + .07 * np.sin(th * 5 + i * .22) + .04 * np.sin(th * 9 - i * .3))[:, None] for i, (c, a, b, q) in enumerate(zip(C, x, y, rr))]; q = watch.wrapped(watch.rows('hair', RW, 'hair', 0, 1.3), C); z = np.repeat(u * long, m + 1); w = np.tile(np.r_[th, 0], n); q.at = dict(f=np.ones(len(z)), t=np.full(len(z), .1), cx=np.cos(w), cy=np.sin(w), rr=np.full(len(z), .3), sl=z); q.dye = 'hair'; q.fall = (s.ey - 1.2 * k, s.ey - 3.4 * k)
        a = np.linspace(0, 2 * np.pi, 21); b = tube('hair', C[1] + (x[1] * np.cos(a)[:, None] * 1.12 + y[1] * np.sin(a)[:, None]) * rr[1] * 1.04, .055 * k, 6, 'band', caps=False); b.at = dict(f=np.ones(len(b.P))); b.dye = 'under'; return [q, b]
    def covered(s, head, hair):
        """no ear, nor any of the head, out through the hair that's over it"""
        k = s.k; r = Rays(hair.P, hair.F); m = np.zeros((len(head.P), 3)); up = head.P[:, 1] > s.ey - 1.1 * k; v = head.P - s.c; f = s.lined(np.degrees(np.arctan2(v[:, 0], v[:, 2])), (head.P[:, 1] - s.ey) / k)
        for i in np.nonzero(up & (head.P[:, 2] < s.c[2] + .75 * k))[0]:
            p = head.P[i]; h = r.hit(s.c + [0, min(0, p[1] - s.c[1]) * .7, 0], unit(p - s.c - [0, min(0, p[1] - s.c[1]) * .7, 0]), 3 * k)
            if h is None: continue
            o = s.c + [0, min(0, p[1] - s.c[1]) * .7, 0]; e = np.linalg.norm(p - o) - np.linalg.norm(h[0] - o)
            if -.08 * k < e < (.70 if f[i] > .12 else .10) * k: m[i] = -(e + .08 * k) * unit(p - o)
        head.P = head.P + m; head.N = None
    def lining(s, q):
        """(the inside of it, where it hangs clear)"""
        f = (s.ey - q.P[:, 1]) / s.k - .45; w = clip(q, f); N = normals(w.P, w.F); w.P = w.P - N * (.02 + .08 * s.k * step((s.ey - w.P[:, 1]) / s.k, .45, .9))[:, None]; w.F = w.F[:, ::-1]; w.ch = w.ch[:, ::-1] + [0, 900.]; w.N = None; w.dens = .8; return w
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
def inner(p):
    """1 for each point that's not on an edge"""
    E = np.sort(np.concatenate([p.F[:, [0, 1]], p.F[:, [1, 2]], p.F[:, [2, 0]]]), 1); E, n = np.unique(E, axis=0, return_counts=True); w = np.ones(len(p.P)); w[E[n == 1].ravel()] = 0; return w
TRIS = dict(hands=3600, top=4600, legs=4200, shoes=2000, hair=4200); dressed0, faces0 = watch.dressed, watch.faces
def dressed(id, base, rig):
    P, L = dressed0(id, base, rig); o = P.o
    if not (o.get('kid') or o.get('slim')): return P, L
    if o['hair'].get('bunches'): L += P.bunches(**o['hair']['bunches'])
    if o['hair'].get('pony'): L += P.pony(**o['hair']['pony'])
    if o.get('slim'): P.covered(L[0], [p for p in L if p.name == 'hair' and 'line' in o['hair'] and len(p.P) > 2000][0])
    if o['hair'].get('mane'):
        h = [p for p in L if p.name == 'hair'][-1]; v = h.P - P.c; an = np.arctan2(v[:, 0], v[:, 2]); h.ch = (np.stack([np.sin(an), np.cos(an)], 1) * (h.at['el'] * P.k)[:, None] + [-300, 300])[h.F]; b = P.lining(h); b.dye = 'hair'; L.append(b); h.fall = b.fall = (P.ey - .9 * P.k, P.ey - 2.9 * P.k)
    for i, p in enumerate(L):      # (a jumper with few points to it: more, so it's rounder)
        if o.get('slim') and p.name == 'top' and len(p.F) < 3000: q = watch.subdiv(p); cu = getattr(P, 'cut', 99); q.P = smooth(q.P, q.F, 2, .5, inner(q) * step(np.abs(q.P[:, 0]), cu - .25 * P.k, cu - .45 * P.k)); q.dye = p.dye; L[i] = q; P.tops[0] = q
    out = []; k = P.k
    for p in L:
        if p.name == 'teeth': u = p.P[:, 0] / (.25 * k); p.P[:, 1] += .07 * k * u ** 4 * (p.P[:, 1] < P.mouth[:, 1].mean() + .2 * k)      # (a small round row, no corners to it)
        if p.name == 'mouth': E = np.sort(np.concatenate([p.F[:, [0, 1]], p.F[:, [1, 2]], p.F[:, [2, 0]]]), 1); E, c = np.unique(E, axis=0, return_counts=True); d = cKDTree(p.P[np.unique(E[c == 1])]).query(p.P)[0]; p.P = p.P + np.stack([-.20 * p.P[:, 0], 0 * d, 0 * d - .03 * k], 1) * (smooth(step(d, 0, .22 * k), p.F, 3, .5) * np.minimum(1, d / (.05 * k)))[:, None]      # (the inside of the mouth kept in from the cheeks, which a laugh would put it through)
        if p.name == 'hair' and 'line' in P.o['hair'] and len(p.P) > 3000:      # (the hair's edge, evened)
            for l in loops(p.F):
                l = np.array(l); m = (p.P[l, 2] > P.c[2] - .4 * k)[:, None]
                for _ in range(5): v = p.P[l]; p.P[l] = np.where(m, .5 * v + .25 * (np.roll(v, 1, 0) + np.roll(v, -1, 0)), v)
        q = thin(p, TRIS.get(p.name, 10 ** 9)) if p.ch is not None else p; q.dye = getattr(p, 'dye', 'none'); q.fall = getattr(p, 'fall', None); out.append(q)
    return P, out
def faces(P, head, L):
    """(a child's: eyes shut, a laugh, a smile: none so wide that it creases)"""
    if not (P.o.get('kid') or P.o.get('slim')): return faces0(P, head, L)
    def go(d):
        V = P.V.copy()
        for n, w in d.items():
            for r, v in P.o['body']['race'].items():
                if v: i, q = mh.target(f'{EX}{r}/{n}'); V[i] += q * w * v
        return P.grow(mh.apply(V, P.W, P.M)) - P.grow(mh.apply(P.V, P.W, P.M))
    kid = ({'eye-left-closure': 1, 'eye-right-closure': 1}, {'mouth-open': .46, 'mouth-corner-puller': .36, 'mouth-upward-retraction': .18, 'eyebrows-left-up': .3, 'eyebrows-right-up': .3}, {'mouth-corner-puller': .36, 'mouth-open': .13, 'mouth-upward-retraction': .12, 'eye-left-slit': .22, 'eye-right-slit': .22})
    own = {'eye-left-closure': 1, 'eye-right-closure': 1}, {'mouth-open': .52, 'mouth-corner-puller': .16, 'mouth-upward-retraction': .12, 'eyebrows-left-up': .3, 'eyebrows-right-up': .3}, {'mouth-corner-puller': .46, 'mouth-open': .12, 'mouth-upward-retraction': .12, 'eye-left-slit': .25, 'eye-right-slit': .25}
    M = [go(d) for d in (kid if P.o.get('kid') else own)]; t = cKDTree(P.Vt); much = dict(head=1, mouth=1, beard=1, tache=np.repeat([0, .3, 1], 3)); return np.concatenate([np.concatenate([m[t.query(p.P)[1]] for m in M], 1) * much.get(p.name, 0) for p in L])
weights0 = watch.weights
def weights(P, L, D):
    """(long hair: less the head's and more the back's, the further down it is)"""
    w = weights0(P, L, D); i = 0; P.L_ = L
    for p in L:
        f = getattr(p, 'fall', None); n = len(p.P)
        if f: a = .80 * step(p.P[:, 1], *f); w[i:i + n] *= (1 - a)[:, None]; w[i:i + n, watch.BI['chest']] += a
        i += n
    return w
hang0 = watch.hang
def hang(P, V, w):
    """(and the cloth under the arms eased, where letting them down folds it up)"""
    Q = hang0(P, V, w); i = 0
    for p in P.L_ if P.o.get('slim') else []:
        n = len(p.P)
        if p.name == 'top':
            k = P.k; q = Q[i:i + n]
            for s, sg in (('L', 1), ('R', -1)): c = P.J['upperarm01.' + s][0]; d = np.abs(q - [c[0] - .30 * k * sg, c[1] - 1.05 * k, c[2]]) / k; a = np.clip(1.5 - np.sqrt((d[:, 0] / .75) ** 2 + (d[:, 1] / 1.0) ** 2 + (d[:, 2] / 1.1) ** 2), 0, 1) * step(np.abs(p.P[:, 0]), getattr(P, 'cut', 99) - .3 * k, getattr(P, 'cut', 99) - .6 * k); q = smooth(q, p.F, 14, .5, a * inner(p))
            Q[i:i + n] = q
        i += n
    return Q
watch.weights, watch.hang = weights, hang
# what a few of them have on: a cardigan's band and buttons, a polo's placket, denim
pattern0 = civil.pattern
def pattern(kind, D, P, sleeve):
    if kind not in ('cardi', 'polo', 'denim'): return pattern0(kind, D, P, sleeve)
    k = P.k; p = D.p; m, h = pattern0('knit' if kind == 'cardi' else 'plain', D, P, sleeve)
    if kind == 'denim':
        K, H = P.J['lowerleg01.L'][0], P.J['upperleg01.L'][0]; sd = np.abs(p[:, 0]); az = np.interp(p[:, 1], [K[1], H[1]], [K[2], H[2]]); fr = step(p[:, 2] - az, -.1 * k, .7 * k); w = noise(p, (.010, .045, .010), 61, 2); th = np.exp(-((p[:, 1] - .55 * H[1] - .45 * K[1]) / (1.5 * k)) ** 2) + .7 * np.exp(-((p[:, 1] - K[1]) / (.55 * k)) ** 2)
        return m * (.94 + .10 * w + .30 * th * fr + .05 * noise(p, .25 * k, 62, 2)), h + .0005 * w
    half, drop = (.17, 99) if kind == 'cardi' else (.13, 1.25); y = (P.J['neck01'][0][1] - p[:, 1]) / k; f = (p[:, 2] > P.J['neck01'][0][2]) & ~sleeve; x = np.abs(p[:, 0]) / k; b = step(x, half + .012, half - .012) * f * step(y, drop + .01, drop - .01); ln = np.exp(-((x - half) / .014) ** 2) * f * (y < drop) + np.exp(-((y - drop) / .014) ** 2) * f * (x < half)
    bt = P.at_ = f * step(np.hypot(p[:, 0] / k, ((y + .05) / (.62 if kind == 'cardi' else .42) % 1 - .5) * (.62 if kind == 'cardi' else .42)), .066 if kind == 'cardi' else .040, .052 if kind == 'cardi' else .030) * (y < drop); m = m * (1 - .30 * np.clip(ln, 0, 1)) * (1 + .06 * b); return m * (1 - bt) + 1.05 * bt, h * (1 - b) + .012 * k * b + .02 * k * bt
civil.pattern = pattern
def buttoned(f):
    def g(D, P): P.at_ = None; c, h, n = f(D, P); return c, h, n, (np.ones(len(c)) if P.at_ is None else 1 - P.at_)
    return g
for m_ in ('jumper-top', 'shirt-top'): make.PAINT[m_] = buttoned(make.PAINT[m_])
skin0 = make.PAINT['skin']
def skin(D, P):
    """(where hair's gone back: skin, not the painted head's own cropped hair; and the neck and the hands the face's own colour: the painted ones don't quite agree)"""
    r = skin0(D, P)
    if not P.o.get('slim'): return r
    c = r[0]; k = P.k; v = D.p - P.c; x, y = np.abs(D.p[:, 0]) / k, (D.p[:, 1] - P.ey) / k; to = lambda m: np.clip(P.cheek / np.maximum(1e-4, np.median(c[m], 0)), .7, 1.5)
    if D.name != 'head': return (c * to(slice(None)), *r[1:])
    P.cheek = np.median(c[(y < -.20) & (y > -.50) & (x > .25) & (x < .50) & (v[:, 2] > .3 * k)], 0); c = c * (1 + (to((y < -1.6) & (y > -2.2)) - 1) * step(y, -1.25, -1.65)[:, None])
    f = P.lined(np.degrees(np.arctan2(v[:, 0], v[:, 2])), y); a = np.abs(np.degrees(np.arctan2(v[:, 0], v[:, 2]))); lo = np.interp(a, [34, 50], [.58, .0]); w = .85 * step(y, lo, lo + .22) * step(f, .04, -.10) * np.maximum(step(f, -.50, -.25), step(y, .58, .80)) * (D.p[:, 2] > P.c[2] - .3 * k); return (mix(c, np.asarray(P.o['skin']['tone'])[None] * (1.0 + .05 * noise(D.p, .12, 11, 3) + .05 * noise(D.p, .4, 12, 2))[:, None], w), *r[1:])
make.PAINT['skin'] = skin
watch.dressed, watch.faces = dressed, faces; make.PAINT['collar'] = lambda D, P: ((.56 * (1 + .05 * noise(D.p, .014, 3, 1)))[:, None] * np.ones(3), .0006 * noise(D.p, .02, 3, 1), None); make.PAINT['band'] = lambda D, P: (np.full((len(D.p), 3), .56), 0 * D.p[:, 0], None)
watch.Watcher = Punter
if __name__ == '__main__': watch.main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)
