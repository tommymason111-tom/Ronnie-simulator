# EACH PERSON'S OWN NUMBERS. Metres, y up, facing +z, read off their original model standing with the arms straight out (assets/squad/<who>.glb) and tools/rig/chars.json.
import numpy as np
V3 = lambda *a: np.array(a, float)
RONNIE = dict(who='ronnie', name='RONNIE', height=1.80,
    parent=dict(sex='male', muscle=.40, weight=.80),      # (the ordinary man of his height whose neck, forearms and calves are the size of his own: 13.1, 30.5 and 41.5 cm; his are 13.1, 30.6 and 42.5)
    shoulder=V3(.183, 1.405, -.012), hip=V3(.099, .900, -.004), knee=V3(.1127, .490, -.029), ankle=V3(.108, .100, -.058),      # (as he stands)
    elbow=V3(.462, 1.395, -.048), wrist=V3(.696, 1.397, -.0865),      # (on the original, his left; the right the same turned over)
    neck=V3(.0135, 1.540, .018), tilt=25., cx=.0135,      # (where his own neck starts: a slanted plane just over his collar; how far his head and shirt sit off the middle)
    cut_arm=.474, cut_leg=.522, leg_shift={1: V3(-.0048, 0, .012), -1: V3(-.0047, 0, -.012)}, sock_top=.240, sock_shoe=3.6, sock_thick=0.,
    hand=dict(palm=V3(.0716, -.3885, .9187), along=V3(.98, .02, .08), knuckle=V3(.806, 1.405, -.078), wide=.034, mid=.002, curl=((.004, 16, 24), (.042, 26, 36), (.066, 14, 20)), thumb=V3(.732, 1.418, -.052), web=(.014, .034, .803), thumb_in=44., thumb_over=24.),
    tone=V3(.60, .315, .205), cloth=V3(.017, .019, .026), trunks=(.052, .150), tiles=dict(mottle=.028, hairs=.45), belly=.012)
RONNIE.update(his='HIS', words=dict(shirt='T-SHIRT', shorts='SHORTS', socks='SOCKS', shoes='SHOES'), worn=('shirt', 'shorts'), sheet=((('shirt',), 1500, (0, 180)), (('shorts',), 1500, (0, 180)), (('socks',), 2500, (30, 210)), (('shoes',), 2500, (30, 210))),
    # (the 46 is read by eye off a close-up of the shirt's sleeve seams; everything else in the table is measured)
    table=(('Neck', 1.57, 1.57, 'neck', 'neck'), ('Shoulders', '46 seams', 1.355, '', 'all'), ('Chest', 1.22, 1.27, 'trunk', 'trunk'), ('Waist', 1.10, 1.10, 'trunk', 'trunk'), ('Hips', .80, .80, 'trunk', 'trunk'), ('Calf', .37, .37, 'one', 'one')))
PEOPLE = dict(ronnie=RONNIE)
