# punters.py: 5 NIGHTS, THE INTRO: THE CUSTOMERS (js/nights/guest.js). Five made-up regulars out of KICK ABOUT's own people workshop (tools/fives/people: MakeHuman's CC0 body, skins and
# clothes, mixed), dressed for indoors in the summer, and as finely made as the squad: nothing thinned by much, a picture of their own each. Nobody here is, or is meant to look like, anyone real.
#   WORKSHOP=<tools/fives/people> MH=.. MHX=.. THINGS_WORK=<any> python punters.py <id> <dir> [size]      then poses.py
import os, sys; W = os.environ.get('WORKSHOP') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fives/people'); sys.path.insert(0, W)
import numpy as np, cast, civil, watch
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
cast.CAST.update(PEOPLE); watch.WATCH.update(PEOPLE)
class Punter(watch.Watcher):
    """(their own clothes off the peg, not a coat made for the touchline)"""
    def outfit(s):
        L = civil.Civil.outfit(s); s.hemy = 1e9; s.coat = s.tops[0]; s.cc = {}
        for q in L: q.dye = 'legs' if q is s.legs else 'shoes' if q is s.boots else 'under' if q.name == 'under' else 'coat'; q.name = 'legs' if q is s.legs else 'shoes' if q is s.boots else q.name
        return L
watch.Watcher = Punter
if __name__ == '__main__': watch.main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)
