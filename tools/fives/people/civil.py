# civil.py: the ordinary people of Sandy Bay (js/xmas/npc.js), made with the police's own workshop (person.py, paint.py, atlas.py...): older faces, hair and
# clothes. All made up: nobody here is, or is meant to look like, anyone real. One body here does for two or three people in the game: their clothes and hair are
# painted pale, the folds and the pattern as light and dark only, and each point says what it is (DYE), so the game dyes them: a different coat, a different head of hair.
#   python civil.py <id> [dir] [size]        makes one (its pictures, its points, a sheet to look at)
#   python civil.py pack <id> <dir> <raw>    packs it for pack.mjs (the same as pack.py, and which part's which in _HEADW's fourth number)
import sys, os; sys.path.insert(0, os.environ.get('T2') or os.path.dirname(os.path.abspath(__file__)))
import json, pickle, numpy as np, mh, person, paint, make, pack, cast
from geo import *; from person import *; from paint import *; from kit import tache, bun
R = lambda c, a, e: dict(caucasian=c, african=a, asian=e); EX = 'expression/units/'; SMILE = {EX + 'mouth-corner-puller': .55, EX + 'eyebrows-left-up': .22, EX + 'eyebrows-right-up': .22}
DYE = dict(top=1, under=2, legs=3, hair=4, shoes=5)      # (_HEADW's fourth number, in eighths; 0 is left as it's painted)
PALE = (.56, .56, .56)
# which bits of each of the project's outfits (its isles, in order) are what
SUITS = dict(shirt=('male_casualsuit01', dict(top=[0, 1, 4, 5])), jumper=('male_casualsuit02', dict(top=[2, 3, 4, 5])), check=('male_casualsuit03', dict(top=range(9))), coat=('male_casualsuit05', dict(top=[*range(15)], under=[15, 16, 17, 18])),
  suit=('male_elegantsuit01', dict(top=[2, 4, 5, 7, 8, 9, 10, *range(11, 23)], under=[3, 6], legs=[0, 1])), blouse=('female_elegantsuit01', dict(top=range(1, 10))), trousers=('male_casualsuit01', dict(legs=[2, 3])), slacks=('female_casualsuit01', dict(legs=[4, 5])))
CIVIL = {
 # a small round lady with her hair set: a warm coat, a blouse under it
 'myrtle': dict(girth=1.12, h=1.56, build=dict(w=[1.12, 1.10, 1.08, 1.12, 1.12, 1.20, 1.22, 1.12, 1.02, 1.08], d=[1.12, 1.10, 1.08, 1.12, 1.12, 1.18, 1.18, 1.10, 1.06, 1.10], belly=.22, arm=(1.20, 1.12, 1.08), hand=1.04, head=1.13, legs=.94), body=dict(gender=0, cup=.5, firm=.35, age=.86, muscle=.42, weight=.66, race=R(1, 0, 0), detail={**SMILE, 'neck/neck-double-incr': .35, 'head/head-round': .5, 'head/head-age-incr': .7, 'nose/nose-scale-horiz-decr': .45, 'nose/nose-volume-decr': .3, 'chin/chin-width-decr': .4, 'cheek/l-cheek-volume-incr': .35, 'cheek/r-cheek-volume-incr': .35}),
   skin=dict(mix=[('old_lightskinned_female_diffuse', .6), ('old_lightskinned_female_diffuse2', .4)], tone=(.520, .270, .180), red=.34, keep=.85, lip=(.42, .11, .10), lipk=.85, lines=.60, eyeshadow=.08),
   hair=dict(col=(.52, .51, .50), light=(.72, .71, .70), groove=1.5, shine=.30, soft=.07, wave=.55, curl=1, clump=.075, thick=lambda a, e, f: .22 + .12 * np.clip((e - 0) / 50, 0, 1) + .05 * np.exp(-((np.abs(a) - 90) / 40) ** 2), line=[(0, .78), (22, .84), (40, .70), (52, .44), (60, .10), (66, -.22), (78, -.40), (95, -.50), (112, -.62), (135, -.78), (180, -.84)]),
   brow='eyebrow010', brows=.65, browcol=(.33, .29, .25), eye=dict(iris=(.10, .16, .22), white=.96), lash=(.03, .02, .015), lashk=.85, wear=['coat', 'slacks'], shoes='shoes04', cloth=dict(top='wool', under='plain', legs='plain')),
 # tall and slim, a chin-length bob, glasses, a fine jumper
 'hazel': dict(girth=.98, h=1.68, build=dict(w=[1.08, 1.06, 1.04, 1.06, 1.05, 1.12, 1.14, 1.08, 1.00, 1.04], d=[1.10, 1.08, 1.06, 1.08, 1.06, 1.12, 1.12, 1.06, 1.04, 1.06], belly=.10, arm=(1.14, 1.08, 1.05), hand=1.03, head=1.10, legs=.96), body=dict(gender=0, cup=.42, firm=.4, age=.80, muscle=.45, weight=.48, race=R(1, 0, 0), detail={**SMILE, 'head/head-oval': .5, 'head/head-age-incr': .5, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3}),
   skin=dict(mix=[('old_lightskinned_female_diffuse2', .55), ('middleage_lightskinned_female_diffuse', .45)], tone=(.550, .300, .205), red=.22, keep=.85, lip=(.45, .10, .11), lipk=.8, lines=.5, eyeshadow=.15),
   hair=dict(cut='bob', col=(.50, .49, .48), light=(.70, .69, .68), groove=.8, shine=.40, soft=.06, wave=.05, clump=.012, pole=(0.10, .97, -.12), line=[(0, .74), (20, .80), (38, .62), (50, .30), (56, -.05), (60, -.50), (66, -1.4), (180, -1.6)]),
   brow='eyebrow010', brows=1.1, browcol=(.22, .19, .165), eye=dict(iris=(.075, .125, .085), white=.96), lash=(.02, .014, .01), lashk=.9, wear=['jumper', 'slacks'], shoes='shoes04', cloth=dict(top='knit', legs='plain'), glasses=(.030, .022, .040)),
 # sixty-odd, dark hair going silver in a bun, a blouse with a little pattern
 'jasmine': dict(girth=1.06, h=1.60, build=dict(w=[1.10, 1.08, 1.06, 1.10, 1.10, 1.18, 1.20, 1.12, 1.01, 1.06], d=[1.10, 1.10, 1.08, 1.10, 1.10, 1.16, 1.18, 1.08, 1.05, 1.08], belly=.18, arm=(1.18, 1.10, 1.06), hand=1.03, head=1.11, legs=.95), body=dict(gender=0, cup=.48, firm=.4, age=.90, muscle=.45, weight=.58, race=R(.55, .25, .20), detail={**SMILE, 'neck/neck-double-incr': .3, 'head/head-age-incr': .8, 'breast/nipple-point-decr': 1, 'breast/nipple-size-decr': 1, 'cheek/l-cheek-volume-incr': .3, 'cheek/r-cheek-volume-incr': .3}),
   skin=dict(mix=[('middleage_lightskinned_female_diffuse', .45), ('old_darkskinned_female_diffuse', .55)], tone=(.270, .125, .068), red=.10, keep=.85, lip=(.25, .06, .055), lipk=.8, lines=.60, eyeshadow=.2),
   hair=dict(col=(.46, .45, .44), light=(.68, .67, .66), pole=(0, -.28, -.96), shine=.5, soft=.07, wave=.03, bun=dict(at=(0, -.10, -.99), r=.44), thick=lambda a, e, f: .11 + 0 * a, line=[(0, .80), (25, .86), (44, .66), (56, .32), (64, .02), (70, -.10), (76, -.02), (82, .13), (90, .16), (98, -.06), (106, -.36), (118, -.60), (140, -.74), (180, -.80)]),
   brow='eyebrow010', brows=1.0, browcol=(.07, .06, .055), eye=dict(iris=(.045, .023, .012), white=.95), lash=(.010, .008, .007), lashk=.95, wear=['blouse', 'slacks'], shoes='shoes04', nape=.15, cloth=dict(top='print', legs='plain')),
 # big and round, bald on top, a moustache, a proper suit and tie on: it's Christmas Day
 'basil': dict(girth=1.24, h=1.76, build=dict(w=[1.14, 1.14, 1.14, 1.18, 1.16, 1.30, 1.36, 1.20, 1.05, 1.18], d=[1.14, 1.14, 1.14, 1.18, 1.16, 1.32, 1.36, 1.20, 1.10, 1.16], belly=.50, arm=(1.30, 1.22, 1.14), hand=1.08, head=1.13, legs=.94), body=dict(gender=1, age=.88, muscle=.50, weight=.76, race=R(1, 0, 0), detail={**SMILE, 'neck/neck-double-incr': .5, 'cheek/l-cheek-volume-incr': .4, 'cheek/r-cheek-volume-incr': .4}),
   skin=dict(mix=[('old_lightskinned_male_diffuse', .55), ('old_lightskinned_male_diffuse2', .45)], tone=(.500, .240, .155), red=.42, keep=.85, lip=(.40, .15, .12), lipk=.45, lines=.45, beard=.20, spots=.18),
   hair=dict(col=(.50, .49, .48), light=(.70, .69, .68), groove=1.0, shine=.2, soft=.12, wave=.10, clump=.03, bald=.86, thick=lambda a, e, f: .07 + 0 * a, line=[(0, 1.9), (40, 1.9), (56, 1.4), (62, .55), (66, .10), (71, -.22), (77, -.26), (82, -.02), (86, .16), (92, .13), (97, -.18), (103, -.44), (112, -.62), (135, -.74), (180, -.79)]),
   brow='eyebrow012', brows=1.0, browcol=(.36, .34, .32), eye=dict(iris=(.10, .15, .20)), tache=dict(wide=.40, deep=.19, thick=.080, droop=.05), wear=['suit'], shoes='shoes03', cloth=dict(top='tweed', legs='tweed', under='tie')),
 # lean, a full head of hair swept back, a checked shirt
 'rowan': dict(girth=1.04, h=1.78, build=dict(w=[1.10, 1.10, 1.08, 1.10, 1.08, 1.14, 1.16, 1.12, 1.04, 1.14], d=[1.12, 1.12, 1.10, 1.12, 1.10, 1.12, 1.14, 1.10, 1.10, 1.12], belly=.16, arm=(1.20, 1.14, 1.10), hand=1.08, head=1.11, legs=.96), body=dict(gender=1, age=.84, muscle=.52, weight=.46, race=R(1, 0, 0), detail={**SMILE, 'head/head-rectangular': .35, 'nose/nose-scale-vert-incr': .3}),
   skin=dict(mix=[('old_lightskinned_male_diffuse2', .6), ('middleage_lightskinned_male_diffuse', .4)], tone=(.470, .235, .145), red=.26, keep=.9, lip=(.38, .16, .125), lipk=.4, lines=.50, beard=.28, spots=.2),
   hair=dict(col=(.50, .49, .48), light=(.72, .71, .70), groove=1.2, shine=.35, soft=.12, wave=.12, clump=.03, thick=lambda a, e, f: .10 + .20 * np.clip((e - 18) / 40, 0, 1) + .10 * np.exp(-(a / 45) ** 2) * np.clip((e - 22) / 20, 0, 1), pole=(0, .30, -.95), line=[(0, .84), (22, .98), (38, .90), (50, .66), (59, .30), (66, .02), (71, -.26), (77, -.28), (82, -.02), (86, .16), (92, .13), (97, -.18), (103, -.44), (112, -.62), (135, -.74), (180, -.79)]),
   brow='eyebrow012', brows=1.1, browcol=(.24, .22, .20), eye=dict(iris=(.085, .13, .10)), wear=['check', 'trousers'], shoes='shoes01', cloth=dict(top='tartan', legs='plain')),
 # broad and solid, close-cropped hair and a short beard, a Christmas jumper
 'alder': dict(girth=1.16, h=1.73, build=dict(w=[1.14, 1.14, 1.12, 1.16, 1.13, 1.22, 1.26, 1.18, 1.06, 1.20], d=[1.14, 1.16, 1.14, 1.16, 1.14, 1.20, 1.22, 1.16, 1.12, 1.18], belly=.24, arm=(1.32, 1.22, 1.14), hand=1.08, head=1.12, legs=.95), body=dict(gender=1, age=.78, muscle=.60, weight=.62, race=R(0, 1, 0), detail={**SMILE, 'cheek/l-cheek-volume-incr': .2, 'cheek/r-cheek-volume-incr': .2}),
   skin=dict(mix=[('old_darkskinned_male_diffuse', .6), ('middleage_darkskinned_male_diffuse', .4)], tone=(.145, .064, .035), red=.05, beard=.75, keep=.8, lip=(.150, .055, .042), lipk=.5, lines=.25),
   hair=dict(col=(.46, .45, .44), crop=1, soft=.20, shine=.10, clump=.01, thick=lambda a, e, f: .035 + 0 * a, line=[(0, .84), (30, .92), (48, .82), (57, .62), (60, .30), (66, .05), (71, -.18), (77, -.20), (82, .02), (86, .18), (92, .15), (97, -.12), (103, -.42), (112, -.62), (135, -.76), (180, -.80)]),
   brow='eyebrow008', brows=1.1, browcol=(.05, .048, .046), eye=dict(iris=(.030, .016, .009), white=.90), lash=(.008, .006, .005), wear=['jumper', 'trousers'], shoes='shoes01', cloth=dict(top='nordic', legs='plain')),
}
cast.CAST.update(CIVIL)
class Civil(Person):
    def pocket(s, P, k): z = np.zeros(len(P)); return z, z + 9, z + 9
    def outfit(s):
        """each of the project's outfits they've got on, sorted into what's what; the shoes; the skin that shows"""
        o = s.o; s.k = (s.Vt[:, 1].max() - s.Vt[:, 1].min()) / 17.6; k = s.k; L = []; s.maps = {}
        for w in o['wear']:
            n, isles = SUITS[w]; su, P = s.cloth(f'clothes/{n}/{n}.mhclo'); T, U, ch, I = charted(P, su.F, su.FT, su.VT); s.maps[w] = f'{X}/clothes/{n}/{n}'
            for kind, ls in isles.items(): q = tidy(Part('trousers' if kind == 'legs' else kind, P, T, U, ch, f'{w}-{kind}', 1, .85 if kind == 'legs' else 1.05), np.isin(I, list(ls))); L.append(q)
        legs = [p for p in L if p.name == 'trousers'][0]; tops = [p for p in L if p is not legs]; s.legs = legs; s.waist = np.sort(legs.P[:, 1])[-20:].mean() - .18
        if legs.mat[:8] in ('trousers', 'slacks-l'): s.o.setdefault('loose', .55); s.loosen()
        # (the coat's or the jumper's hem over the trousers, never in them)
        tr = Rays(legs.P, legs.F)
        for p in tops:
            if p.name != 'top': continue
            if s.o['body']['gender'] == 0 and 'coat' not in s.o['wear']: y = (p.P[:, 1] - s.J['neck01'][0][1]) / k; E = np.sort(np.concatenate([p.F[:, [0, 1]], p.F[:, [1, 2]], p.F[:, [2, 0]]]), 1); E, n_ = np.unique(E, axis=0, return_counts=True); inn = np.ones(len(p.P)); inn[E[n_ == 1].ravel()] = 0; inn = np.minimum(inn, smooth(inn, p.F, 2, .5) * 1.3).clip(0, 1); p.P = smooth(p.P, p.F, 14, .5, inn * np.clip((-y - .9) / .4, 0, 1) * np.clip((4.6 + y) / .4, 0, 1) * (np.abs(p.P[:, 0]) < 1.5 * k) * (p.P[:, 2] > s.J['neck01'][0][2])); p.N = None      # (a good thick blouse: nothing shows through it)
            N = normals(p.P, p.F); lo = np.nonzero(p.P[:, 1] < s.waist + .5 * k)[0]; mv = np.zeros(len(p.P))
            for i in lo:
                a, n, _ = tr.near(p.P[i]); e = (p.P[i] - a) @ n
                if np.linalg.norm(p.P[i] - a) < .5 * k and e < .09 * k: mv[i] = .09 * k - e
            p.P = p.P + N * np.minimum(.35 * k, smooth(mv, p.F, 3, .5) * 1.4)[:, None]; p.N = None
        n = o['shoes']; sh, Q = s.cloth(f'clothes/{n}/{n}.mhclo'); T, U, ch, I = charted(Q, sh.F, sh.FT, sh.VT); s.maps['shoe'] = f'{X}/clothes/{n}/{n}'; s.boots = tidy(Part('boots', Q, T, U, ch, 'shoe', 1, .9), Q[T].mean(1)[:, 1] < s.J['foot.L'][0][1] + .55 * k); L.append(s.boots); s.tops = tops; return L
    def skinshows(s):
        """the head and neck, and the hands: whatever the clothes' own patterns don't say is covered"""
        T, U, ch, I = charted(s.Vt, s.F, s.FT, s.b.VT); mid = s.Vt[T].mean(1); k = s.k; bare = np.abs(s.J['wrist.L'][0][0]) - .55 * k; keep = (I != 1) & (I != 3) & (I != 6); neck = s.J['neck01'][0][1]
        head = (np.abs(mid[:, 0]) < 1.35 * k) & (mid[:, 1] > neck - 1.25 * k) & ((mid[:, 2] > s.J['neck01'][0][2] - .1 * k) | (mid[:, 1] > neck - s.o.get('nape', .45) * k)); hand = np.abs(mid[:, 0]) > bare
        return tidy(Part('head', s.Vt, T, U, ch, 'skin', 0, 2.5), keep & head), tidy(Part('hands', s.Vt, T, U, ch, 'skin', 0, 1.35), keep & hand)
    def hairline(s, p):
        f = super().hairline(p); b = s.o['hair'].get('bald'); y = (p[:, 1] - s.ey) / s.k; return np.minimum(f, y + .46) if s.o['hair'].get('cut') == 'bob' else f if b is None else np.minimum(f, b - y)
    def bob(s):
        """a bob: the crown's own roundness, then straight down past the ears to the jaw, turned in a touch at the ends"""
        from scipy.interpolate import RectBivariateSpline as RB
        a, e, Rr = s.sk; k = s.k; rb = RB(e, np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]), np.concatenate([Rr, Rr, Rr], 1), kx=1, ky=1)
        def th(A, E, f):
            A, E = np.radians(A), np.radians(E); r = rb.ev(E, A); wide = np.where(np.abs(A) > np.pi / 2, 1.10, 1.0); cyl = np.sqrt((np.sin(A) * 1.08) ** 2 + (np.cos(A) * wide) ** 2) * k; out = cyl / np.maximum(.35, np.cos(E)); y = np.sin(E) * out; inn = 1 - .26 * np.clip((-y / k - .40) / .55, 0, 1) ** 1.5; crown = r + .17 * k
            b = step(y / k, .20, -.50); t = np.maximum(r + .05 * k, crown * (1 - b) + b * out * inn * .97); return (t - r) / k
        return s.hair(th, clump=.012, fade=.16, only=lambda P: (P[..., 1] - s.ey) / k + .42 + .02 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 23))
    def specs(s, col):
        """glasses: two rims, a bridge, an arm back to each ear"""
        k = s.k; L = []; z = max(s.eye[sd][0][2] + s.eye[sd][1] for sd in 'LR') + .16 * k; wx = .305 * k; hy = .235 * k; ey = s.ey - .03 * k
        for sg, sd in ((1, 'L'), (-1, 'R')):
            cx = s.eye[sd][0][0] + sg * .02 * k; t = np.linspace(0, 2 * np.pi, 33); q = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .8; w = np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .8
            L.append(tube('specs', np.stack([cx + q * wx, ey + w * hy, z - .10 * k * np.abs(cx + q * wx) ** 2 / (k * k)], 1), .021 * k, 5, 'specs', caps=False)); ex = cx + sg * wx; ear = s.Vt[s.earV]; e = ear[ear[:, 0] * sg > 0]; top = e[e[:, 1].argmax()]
            L.append(tube('specs', [[ex, ey + .07 * k, z - .10 * k * ex * ex / (k * k)], [ex + sg * .05 * k, ey + .08 * k, z - .22 * k], [top[0] * 1.02, top[1] - .02 * k, top[2]], [top[0] * .98, top[1] - .25 * k, top[2] - .22 * k]], .018 * k, 5, 'specs'))
        a, b = s.eye['R'][0][0] + wx, s.eye['L'][0][0] - wx; L.append(tube('specs', [[a, ey + .06 * k, z], [0, ey + .09 * k, z + .03 * k], [b, ey + .06 * k, z]], .021 * k, 5, 'specs')); return L
def dressed(id, base, rig):
    o = cast.CAST[id]; p = Civil(base, rig, o); L = p.outfit(); p.eyes_ = p.eyes(); p.skull(); p.face(); head, hands = p.skinshows(); head.at['share'] = p.share(head); ho = o['hair']; L = [head, hands] + L + p.eyes_
    if o.get('tache') is not None: L.append(tache(p, **o['tache']))
    if ho.get('bun'): L += bun(p, **ho['bun'])
    b = ho.get('bald'); L.append(p.bob() if ho.get('cut') == 'bob' else p.hair(ho['thick'], clump=ho.get('clump', .03), top=None if b is None else p.ey + b * p.k))
    if o.get('glasses'): L += p.specs(o['glasses'])
    return p, L
# ---- what they've got on: pale, so the game can dye it
def pattern(kind, D, P, sleeve):
    """light and dark only: ribs, a weave, a print. Down the body, or along the arm"""
    k = P.k; p = D.p; ax = np.abs(p[:, 0]); al = np.where(sleeve, ax, p[:, 1]) / k; ro = np.where(sleeve, np.arctan2(p[:, 2] - .1 * k, p[:, 1] - P.J['upperarm01.L'][0][1]) * .55, np.arctan2(p[:, 0], p[:, 2]) * 1.45); g = noise(p, .9, 5) * .05 + noise(p, .014, 3, 1) * .06; h = .0006 * noise(p, .02, 3, 1)
    if kind == 'knit': r = np.abs(np.sin(ro / .036 * np.pi)); return 1 + g + .22 * (r - .6), .010 * r + h
    if kind == 'wool': n = noise(p, .035, 31, 2); return 1 + g + .16 * n, .008 * n + h
    if kind == 'tweed': n = noise(p, (.02, .05, .02), 33, 2); z = np.sin((ro + np.abs((al / .10) % 2 - 1) * .05) / .030 * np.pi); return .92 + g + .10 * n + .06 * z, .002 * n + h
    if kind == 'print': d, w = spots(p, .20 * k, 41); f = step(d, .34 + .1 * w, .26 + .1 * w); return .72 + g + .55 * f * (w > .25), h
    if kind == 'tartan':
        b = lambda v, s, w: step(np.abs((v / s) % 1 - .5), w, w - .04); u = b(ro, .34, .24) * .5 + b(al, .34, .24) * .5; q = b(ro + .17, .34, .05) + b(al + .17, .34, .05); return 1.08 + g - .52 * u + .25 * q * (1 - u) + .04 * np.sin((ro + al) / .012 * np.pi), h
    if kind == 'nordic':      # (a Christmas jumper: rows of snowflakes, zigzags and dots, white on the colour)
        r = np.abs(np.sin(ro / .040 * np.pi)); y = ((al / .92) % 1) * .92; w = np.zeros(len(p)); c = lambda s: ((ro / s) % 1 - .5) * s
        x, z = c(.46), y - .30; ang = np.arctan2(z, x); rr = np.hypot(x, z); w = np.maximum(w, step(rr, .19, .17) * step(np.abs(np.sin(ang * 3)) * rr, .030, .018)); w = np.maximum(w, step(np.abs(rr - .11), .024, .014) * (np.abs(np.sin(ang * 3)) < .75))
        w = np.maximum(w, step(np.abs(y - .62 - .05 * (np.abs(((ro / .16) % 1) - .5) * 4 - 1)), .026, .016)); w = np.maximum(w, step(np.hypot(c(.12), y - .80), .030, .020)); return .42 * (1 + g + .16 * (r - .6)) + 1.10 * w, .010 * r + h
    return 1 + g, h
def cloth_(w, kind):
    def f(D, P):
        N = P.maps[w]; k = P.k; src = lambda e: pic(f'{N}_{e}.png'); has = lambda e: os.path.exists(f'{N}_{e}.png'); wool = P.o['cloth'].get(kind, 'plain'); sl = np.zeros(len(D.p), bool) if kind == 'legs' else np.abs(D.p[:, 0]) > P.J['upperarm01.L'][0][0] + .35 * k
        if wool == 'tie':
            L_ = lum(lin(look(src('diffuse'), D.s))); tie = np.abs(D.p[:, 0]) < .30 * k; st = np.sin((D.p[:, 0] + D.p[:, 1]) / (.05 * k) * np.pi) > .3; c = np.where(tie[:, None], np.asarray(P.o.get('tie', (.30, .012, .020)))[None] * (.75 + .5 * st)[:, None], np.array([[.60, .62, .66]])); return c * np.clip(L_ / np.maximum(1e-3, np.median(L_)), .6, 1.2)[:, None], 0 * L_, None
        m, h = pattern(wool, D, P, sl); c = np.asarray(PALE)[None] * m[:, None]; n = None
        if has('normal'): q = look(folds(f'{N}_normal.png'), D.s); c = c * (1 + .30 * q)[:, None]; n = srcnormal(D, src('normal'), D.p, 1.1)
        if has('ao'): c = c * (.45 + .55 * look(pic(f'{N}_ao.png', 'L'), D.s))[:, None]
        if w in ('suit', 'coat'): L_ = lum(lin(look(src('diffuse'), D.s))); c = c * np.clip(L_ / np.maximum(2e-3, paint._soft(D, f'{N}_diffuse.png')), .35, 1.5)[:, None] ** (.75 if w == 'suit' else .6)      # (its seams, lapels, pockets and buttons, as they're drawn)
        if kind == 'legs' and w != 'suit': e = P.heap(D.p); c = c * np.clip(1 + 2.4 * e, .6, 1.4)[:, None]; h = h + .4 * e * k
        if wool in ('nordic', 'knit'):      # (a plain rib round the hem and the cuffs)
            y0 = D.p[:, 1].min(); x1 = np.abs(D.p[:, 0]).max(); t = np.where(sl, step(np.abs(D.p[:, 0]), x1 - .42 * k, x1 - .38 * k), step(D.p[:, 1], y0 + .44 * k, y0 + .40 * k)); c = c * (1 - .18 * t)[:, None]
        return c, h, n
    return f
def shoe(D, P):
    n = P.maps['shoe']; L_ = lum(lin(look(pic(n + '_diffuse.png'), D.s))); c = np.asarray(PALE)[None] * .8 * np.clip(L_ / np.median(L_), .3, 1.7)[:, None]; y0 = D.p[:, 1].min(); sole = step(D.p[:, 1], y0 + .20 * P.k, y0 + .15 * P.k); return mix(c, np.array([.05, .045, .04]), sole), 0 * L_, srcnormal(D, pic(n + '_normal.png'), D.p) if os.path.exists(n + '_normal.png') else None
def curls(D, P):
    """hair that's been set: little curls, each one lit on its top"""
    c, h, n = paint.hair(D, P)
    if not P.o['hair'].get('curl'): return c, h, n
    k = P.k; d, w = spots(D.p + .05 * k * noise(D.p, .3, 5, 2)[:, None], .165 * k, 77); t = 1 - np.clip(d, 0, 1); f = step(D.at['f'], 0, .1); a = np.sin((d * 9 + w * 6)); c = c * (1 + f * (.55 * (t - .42) + .10 * a))[:, None]; return c, h + f * k * (.050 * t + .006 * a), n
for w, (n, isles) in SUITS.items():
    for kind in isles: make.PAINT[f'{w}-{kind}'] = cloth_(w, kind)
make.PAINT.update(shoe=shoe, hair=curls, specs=lambda D, P: (np.repeat(np.asarray(P.o['glasses'], float)[None], len(D.p), 0) * (1 + .1 * noise(D.p, .1, 3))[:, None], 0 * D.p[:, 0], None))
_skin = make.PAINT['skin']
def tucked(P, p): j = P.J['neck01'][0]; return step(p[:, 1], j[1] + .02 * P.k, j[1] - .08 * P.k) * step(p[:, 2], j[2] + .10 * P.k, j[2] - .05 * P.k)
def skin(D, P):
    c, h, n = _skin(D, P); b = P.o['hair'].get('bald')
    if P.o.get('nape'): c = mix(c, np.asarray(PALE), tucked(P, D.p) * (np.abs(D.p[:, 0]) < 3 * P.k))      # (down inside the collar at the back: the blouse, not skin)
    tone = lambda: np.asarray(P.o['skin']['tone'])[None] * (1.02 + .05 * noise(D.p, .12, 11, 3) + .05 * noise(D.p, .4, 12, 2))[:, None]
    if P.o['hair'].get('cut') == 'bob': return mix(c, tone(), step((D.p[:, 1] - P.ey) / P.k, -.38, -.50) * step(super(type(P), P).hairline(D.p), -.3, -.05) * step(D.p[:, 2], P.J['neck01'][0][2] + 1.1 * P.k, P.J['neck01'][0][2] + .8 * P.k)), h, n      # (below the bob: a bare neck)
    if b is None: return c, h, n
    y = (D.p[:, 1] - P.ey) / P.k; w = step(y, .74, .96) * step(P.hairline(D.p), .02, -.12) * step(np.abs(D.p[:, 0]), 1.2 * P.k, 1.1 * P.k); return mix(c, tone(), w), h, n      # (bald on top: the painted head's own cropped hair taken off)
make.PAINT['skin'] = skin
make.dressed = dressed; make.trousers = lambda D, P: make.PAINT[D.mat](D, P); _dots = make.dots_of
def dots_of(D, i, p): q = _dots(D, i, p); q.mat = p.mat; return q
make.dots_of = dots_of
def packed(id, d, raw):
    os.environ.setdefault('LEGS', '1'); pack.CAST = cast.CAST; pack.main(id, d, raw); m = np.load(f'{d}/{id}.mesh.npz'); F, U = m['F'], m['U']; mats = [str(x) for x in m['mat']]; names = [str(x) for x in m['names']]; under = cast.CAST[id]['cloth'].get('under') == 'tie'
    dye = np.array([DYE['hair'] if t == 'hair' else DYE['shoes'] if t == 'shoe' else DYE[t.split('-')[1]] if '-' in t else 0 for t in mats]); dye = np.where((dye == DYE['under']) & under, 0, dye)
    key = np.concatenate([F.reshape(-1, 1), np.round(U.reshape(-1, 2) * 16384)], 1); _, i = np.unique(key, axis=0, return_index=True); hw = np.fromfile(f'{raw}/hw.bin', 'f4').reshape(-1, 4); assert len(hw) == len(i); who = np.repeat(m['part'], 3)[i]
    hw[:, 3] = dye[who] / 8
    if cast.CAST[id].get('nape'): J = pickle.load(open(f'{d}/{id}.marks.pkl', 'rb'))['J']['neck01'][0]; P_ = m['P'][F.reshape(-1)[i]]; hw[(who == names.index('head')) & (P_[:, 1] < J[1] - .03) & (P_[:, 2] < J[2] + .02), 3] = 1 / 8      # (inside the collar, painted as the blouse)
    hw[np.isin(who, [j for j, n in enumerate(names) if n == 'specs']), 0] = 1; hw.astype('f4').tofile(f'{raw}/hw.bin'); B = json.load(open(f'{raw}/body.json')); B['shoulders'] = '../folk/shoulders/' + id; json.dump(B, open(f'{raw}/body.json', 'w')); print('dyed', np.bincount(np.round(hw[:, 3] * 8).astype(int)))
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'pack': packed(*a[1:4])
    elif a[0] == 'shoulders':      # (how their shoulders sit, by the family's own tool, from their skins as the game makes them: civil.py shoulders <dumps> <id ...>)
        root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))); sys.path.insert(0, root + '/tools'); import shoulders as S; S.SRC = a[1]; S.OUT = root + '/js/xmas/folk/shoulders'; os.makedirs(S.OUT, exist_ok=True)
        for id in a[2:]: m = S.load(id); S.write(m, S.solve(m))
    else: b = [x for x in a if x[0] != '-']; make.main(b[0], b[1], int(b[2]) if len(b) > 2 else 2048, '-n' not in a); make.usual(b[0], b[1], f'{b[1]}/{b[0]}.jpg')
