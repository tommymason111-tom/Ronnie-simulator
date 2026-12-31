# HARRY'S OWN NUMBERS (people.py says what each is). A navy hoodie with pale blue sleeves pushed up over long dark ones, a neck warmer, shorts over leggings, white socks in his trainers: only his face and hands are skin, so a plain young man of his height between his own head and his own socks.
import numpy as np
V3 = lambda *a: np.array(a, float)
PERSON = dict(who='harry', name='HARRY', height=1.80, long=True, parent=dict(sex='male', muscle=.45, weight=.40),
    shoulder=V3(.210, 1.423, .002), hip=V3(.106, .920, -.002), knee=V3(.106, .500, .004), ankle=V3(.137, .085, -.030),      # (his original's shoulder joint is 22.4 out, some of it bunched sleeve)
    elbow=V3(.474, 1.433, -.026), wrist=V3(.698, 1.440, -.040), roll=(0., 0.), across=V3(0, 0, 1),      # (arms straight out, palms down)
    neck=V3(-.003, 1.565, .012), tilt=25., cx=-.003, cut_leg=.200, sock_top=.72, sock=V3(.011, .011, .013), ball=.045, legs_under=(.88, .58, .72),
    shoe_upto=.20, shoe_top=(.173, .173, .173, .173), shoe_in=((.965, .010), (.93, .018), (.88, .026)), shoe_inside=V3(.012, .012, .013), sock_bend=(.080, .135),      # (his own white socks, as far as his leggings come down)
    broader=.012, fuller=(.010, .008, .008),      # (README, How broad)
    hand=dict(knuckle=V3(.808, 1.439, -.034), along=V3(.99, -.05, .02)), tone=V3(.56, .260, .215), grain_from='ronnie', trunks=(.052, .150), belly=0., grain=.0125,
    arm=dict(up=.264, fore=.224,      # (48.8 in all, the original's own, shared 54 to 46)
         hand=1.05, palm=.936, long=.813, round=((.64, None), (.80, 31.5), (.95, 30.0), (1.05, 29.2), (1.15, 28.8), (1.25, 27.8), (1.37, 26.2), (1.49, 24.2), (1.62, 22.0), (1.75, 20.0), (1.87, 18.6), (1.95, 18.0), (2.05, 17.8), (2.20, 17.6), (2.40, 18.0), (2.65, 19.4), (2.90, 21.0))))
