# THE HAND SHEETS: python3 handpics.py <ronnie|tommy> <work folder> <pictures folder> [pixels a square, 700]. After hands_ronnie.py or hands_tommy.py. NORMAL HAND above NOW, and (Ronnie) BEFORE above NOW and him standing.
import sys, os, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import handshow as SH, hands as HD, show
from geo import *
from PIL import Image
who, X, OUT = sys.argv[1:4]; size = int(sys.argv[4]) if len(sys.argv) > 4 else 700; ROOT = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..'); R = who == 'ronnie'; load = lambda n: pickle.load(open(f'{X}/{n}.pkl', 'rb')); w = load('body_hands' if R else 'tommy_hands'); h = load('hands' if R else 'tommy_fit'); XP = X if R else X + '/t'; wide = .243 if R else .205; i = w['hands']['l']; tip = i['bones']['middle_tip']
class Strip: pass
im = Image.open(XP + '/pic.png'); pic = Strip(); pic.size = im.size; pic.tile = [(k * (TILE + OVER), im.size[1] - TILE - OVER) for k in range(4)]; long = lambda J: sum(np.linalg.norm(J['middle'][k + 1] - J['middle'][k]) for k in range(3)) + np.linalg.norm(J['middle'][0])
m, t = SH.ordinary(h['T'], h['B'], h['W'], h['K_'], HD.RELAXED['left'], i['frame'], i['wrist'], 1, long(h['hs']['l']['J']) / long(h['T']['J']), V3(.66, .40, .285), pic); six = lambda m, Q, tip: SH.six(m, Q, i['wrist'], tip, 1, XP, size, wide, 32); normal, now = six(m, m['P'], t), six(w['m'], w['Q'], tip); name = who.upper(); SH.labelled(f"{name}'S HAND", [(normal, 'NORMAL HAND'), (now, f'{name} NOW')], f'{OUT}/{who}_hands.jpg', size=size)
if R:
    b = load('body'); SH.labelled(f"{name}'S HAND", [(six(b['m'], b['Q'], i['wrist'] + unit(i['wrist'] - i['elbow']) * .17), 'BEFORE'), (now, 'NOW')], f'{OUT}/{who}_hands_before.jpg', size=size); s = show.Studio(X, ROOT); a = ((0, 'FRONT', 385), (38, 'THREE-QUARTER', 1075), (90, 'SIDE', 1720)); s.sheet(f'{name} STANDING', [(s.row([([(w['m'], w['Q'])], d, x, 0) for d, _, x in a], 960, 1.82, 2100, 20), [(x, t) for _, t, x in a])], f'{OUT}/{who}_stand.jpg')
