# make.py: one of them made: python make.py <id> [out dir] [size] [-n: no soft shadows baked (quick)]
import sys, os, time, hashlib, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, mh, person, paint, atlas, peek
from geo import *; from person import *; from paint import *; from atlas import *; from kit import *; from cast import CAST
def dressed(id, base, rig):
    """everything they've got on, in order: skin, shirt, vest, belt, collar and tie, kit, hair, hat"""
    o = CAST[id]; p = Person(base, rig, o); p.clothes(); p.eyes_ = p.eyes(); p.skull(); p.face(); k = p.k; head, hands = p.body(); head.at['share'] = p.share(head); vest = p.vest(**o.get('cut', {})); belt = p.belt(); yk = yoke(p, o.get('vee')); yk, p.sleeves = (p.press(tidy(q, ~p.under_vest(q, .30))) for q in (yk, p.sleeves))      # (the vest's always over them)
    sh, legs = p.cinch(tail(p), p.legs); L = [head, hands, vest, belt, yk, sh, p.sleeves, legs, p.boots] + p.eyes_
    if o.get('collar', 1): L.append(collar(p, **o.get('collarcut', {})))
    if o.get('tie'): t = tie(p); L.append(tidy(t, ~p.hidden(t, .30)))
    for w in vestkit(p, o.get('kit', [])): L.append(w)
    if hasattr(p, 'at_radio') and hasattr(p, 'at_mike'): L += lead(p, p.at_radio[0] + [0, .3 * k, 0], p.at_mike[0] - [0, .15 * k, 0])
    L += beltkit(p, o.get('belt', []))
    hat = o.get('hat'); hy = o.get('hatat', .72); ho = o['hair']; th = ho.get('thick', lambda a, e, f: 0.07 + 0.10 * np.clip((e - 15) / 45, 0, 1))
    if o.get('tache') is not None: L.append(tache(p, **o['tache']))
    if ho.get('bun'): L += bun(p, **ho['bun'])
    if hat: r = p.ring(hy + .05, hair=.10); H = seat({'cap': flatcap, 'helmet': helmet, 'bowler': bowler}[hat](k, r), p, hy, o.get('tip', 5)); L += H; L.append(p.hair(lambda a, e, f: np.minimum(th(a, e, f), .085), top=p.ey + (hy + .12) * k)); top = head.P[head.F].mean(1)[:, 1] > p.ey + (hy + .22) * k; L[0] = tidy(head, ~top)
    else: L.append(p.hair(th))
    return p, L
def boots(D, P): c, h, _ = plain((.016, .015, .015), grain=.12, size=.05, bump=.0008, wear=.5)(D, P); n = X + '/clothes/shoes03/shoes03'; t = lum(lin(look(pic(n + '_diffuse.png'), D.s))); c = c * np.clip(.55 + 2.2 * t, .5, 1.8)[:, None]; sole = step(D.p[:, 1], D.p[:, 1].min() + .24 * P.k, D.p[:, 1].min() + .20 * P.k); c = mix(c, np.array([.010, .010, .010]), sole); return c, h, srcnormal(D, pic(n + '_normal.png'), D.p) if os.path.exists(n + '_normal.png') else None
def top_(D, P): return cloth(D, P.o['top'], dict(fold=.36, bump=1.25, seam=.5, ao=.6))
def trousers(D, P):
    """thick dark cotton: the folds they're made with (person.py's heap) lit and shaded, a pocket on each thigh with its flap and stitching, a seam down the outside, the knees and the seat worn a touch paler"""
    k = P.k; c, h, n = cloth(D, P.o.get('legs', (.027, .031, .045)), dict(fold=.50, bump=1.2, seam=.18, weave=.12, ao=.6)); e = P.heap(D.p); c = c * np.clip(1 + 3.3 * e, .55, 1.5)[:, None]; h = h + .55 * e * k; K = P.J['lowerleg01.L'][0]; pale = np.exp(-((D.p[:, 1] - K[1]) / (.9 * k)) ** 2) * np.clip(D.n[:, 2], 0, 1); c = c * (1 + .22 * pale * (1 + noise(D.p, .4, 33, 3)))[:, None]
    on_, u, v = P.pocket(D.p, k); fr = np.minimum(1 - np.abs(u), (1 - np.abs(v)) * 1.2); fl = v > .34; ed = np.exp(-(np.minimum(np.abs(fr), np.where(np.abs(u) < 1, np.abs(v - .34) * 1.2, 9)) / .05) ** 2); st = np.exp(-(np.abs(fr - .13) / .022) ** 2) * (noise(D.p, .035, 9, 1) > -.4); q = on_ > .5; h = h + .030 * k * (on_ + .6 * (on_ * fl)) - .010 * st * q; c = c * (1 - .45 * ed * (on_ > .05))[:, None] * (1 + .25 * st * q)[:, None] * (1 + .10 * q)[:, None]; mid = np.abs(u) < .10; bt = np.exp(-((u / .075) ** 2 + ((v - .52) / .06) ** 2) ** 2) * q; c = mix(c, np.array([.012, .012, .014]), bt); h = h + .012 * bt
    az = np.interp(D.p[:, 1], [P.J['foot.L'][0][1], K[1], P.J['upperleg01.L'][0][1]], [P.J['foot.L'][0][2], K[2], P.J['upperleg01.L'][0][2]]); s_ = np.exp(-((D.p[:, 2] - az) / (.022 * k)) ** 2) * (np.abs(D.n[:, 0]) > .6) * (1 - on_); c = c * (1 - .40 * s_)[:, None]; h = h - .008 * s_; return c, h, n
def sleeves(D, P):
    c, h, n = top_(D, P); st = P.o.get('stripes')
    if st:      # (a sergeant's three stripes, the point of each towards the hand)
        k = P.k; x = (np.abs(D.p[:, 0]) - P.J['upperarm01.L'][0][0]) / k; z = (D.p[:, 2] - P.J['upperarm01.L'][0][2]) / k; on_ = step(D.n[:, 1], .15, .35); v = x - .95 + 1.05 * np.abs(z); bar = np.max([step(np.abs(v - i * .20), .068, .050) for i in range(3)], 0) * step(np.abs(z), .36, .345) * on_; back = step(np.abs(v - .20), .34, .325) * step(np.abs(z), .41, .395) * on_; c = mix(c, np.array([.015, .016, .022]), back); c = mix(c, np.array([.62, .63, .65]), bar); h = h + .010 * back + .006 * bar; n = unit(n + D.n * (3.0 * back)[:, None])
    return c, h, n
def linen(D, P):
    """the plain cloth of what's made here (the shirt's front, the collar): the same as the rest of the shirt, with soft creases and a line of stitching along the edges"""
    k = P.k; q = D.p.copy(); w = noise(q, (.55, .26, .55), 91, 3); w2 = noise(q + .3 * w[:, None], (.20, .11, .20), 92, 2); c = np.asarray(P.o['top'], float)[None] * (1 + .13 * w + .10 * w2 + .05 * noise(q, .012, 3, 1))[:, None]; h = (.026 * w + .012 * w2) * (.25 if D.name == 'collar' else 1.0) + .0006 * noise(q, .02, 3, 1)
    if 'ed' in D.at: e = D.at['ed']; l = np.exp(-((e - .055) / .012) ** 2); h = h - .004 * l; c = c * (1 - .16 * l * (noise(q, .03, 9, 1) > -.5))[:, None] * (1 - .10 * step(e, .02, 0))[:, None]
    return c, h, None
def silk(D, P):
    w = np.sin((D.p[:, 0] + D.p[:, 1]) / (.016 * P.k) * np.pi); return np.asarray(P.o.get('tiecol', (.012, .012, .016)), float)[None] * (1 + .16 * w + .12 * noise(D.p, .25, 7, 3))[:, None], .0010 * w + .004 * noise(D.p, .3, 8, 2), None
def check(D, P):
    n = 54; u, v = D.s[:, 0] * n, D.at['v'] * 3; q = (np.floor(u) + np.floor(np.clip(v, 0, 2.999))) % 2; g = noise(D.p, .015, 4, 1); return mix(np.array([.62, .63, .65])[None] * (1 + .05 * g)[:, None], np.array(P.o.get('checkcol', (.012, .013, .020)))[None], q), .0008 * g, None
def coil(D, P): t = (D.s[:, 0] / (.030 * P.k)) % 1 if 0 else 0; q = np.abs(((D.p[:, 1] + .6 * D.p[:, 0]) / (.052 * P.k)) % 1 - .5) * 2; return np.array([.018, .018, .019])[None] * (.35 + .9 * q)[:, None], .016 * q, None
def grille(D, P): s_ = np.abs(((D.p[:, 1]) / (.042 * P.k)) % 1 - .5) * 2; q = step(s_, .45, .7); return np.array([.022, .022, .023])[None] * (.25 + .9 * q)[:, None], .010 * q, None
def nylon(D, P): w = np.sin(D.p[:, 0] / (.014 * P.k) * np.pi) * np.sin(D.p[:, 1] / (.014 * P.k) * np.pi); return np.array([.018, .019, .022])[None] * (1 + .28 * w + .15 * noise(D.p, .4, 6, 3))[:, None], .0014 * w + .006 * noise(D.p, .25, 5, 2), None
def felt(D, P):
    c, h, _ = plain((.013, .014, .021), grain=.22, size=.025, bump=.0012)(D, P); return c, h, None
def stab(D, P):
    """the vest: black, or hi-vis yellow with silver bands; POLICE on the front and the back"""
    k = P.k; x, y = D.p[:, 0] / k, (D.p[:, 1] - P.waist) / k; back = D.n[:, 2] < 0; hv = P.o['vest'] == 'hivis'; g = noise(D.p, .8, 17, 3); fine = noise(D.p, .02, 18, 2); w = np.sin(D.p[:, 0] / (.016 * k) * np.pi) * np.sin(D.p[:, 1] / (.016 * k) * np.pi)
    c = np.asarray((.52, .66, .030) if hv else (.028, .030, .036), float)[None] * (1 + .12 * g + .06 * fine + (.05 if hv else .16) * w)[:, None]; cr = noise(D.p, (.9, .30, .9), 19, 3); h = .0010 * w + .022 * cr; c = c * (1 + .16 * cr)[:, None]
    def bandat(d, wide, col, trim=True):      # (a stitched-on band: d how far from its middle)
        nonlocal c, h; m = step(np.abs(d), wide / 2, wide / 2 - .012); sh = 1 + .05 * g + .10 * w; c = mix(c, np.asarray(col, float)[None] * sh[:, None], m); h = h + .006 * m; e = np.exp(-((np.abs(d) - wide / 2 + .035) / .010) ** 2); c = c * (1 - .25 * e * m)[:, None]; h = h - .003 * e
    S = P.J['upperarm01.L'][0]; sx = np.abs(x) - .72 * S[0] / (1.88 * k)
    if hv: bandat(y - .98, .46, (.50, .52, .54)); m0 = y > 1.21; d = np.where(m0, sx, 9); bandat(d, .42, (.50, .52, .54))
    else: z = np.exp(-(x / .012) ** 2) * ~back; h = h - .010 * z; c = c * (1 - .5 * z)[:, None]
    for side, y0, w_, hh in ((False, P.o.get('patch', 2.62), 1.55, .36), (True, 3.28, 2.25, .56)):
        # (no wider than there's vest between the armholes)
        ax, ay, rx, ry = P.cutas[1]; sy = (S[1] - P.waist) / k - ay; dy = max(-1, min(0, y0 + hh / 2 - sy)) / ry; room = 2 * (ax * S[0] / (1.88 * k) - rx * np.sqrt(1 - dy * dy) - .16); hh, w_ = hh * min(1, room / w_), min(w_, room)
        m = back == side; u = np.where(back, -x, x) / w_ + .5; v = (y - y0) / hh + .5; pat = step(np.abs(u - .5), .5, .492) * step(np.abs(v - .5), .5, .47) * m; t = decal(words('POLICE', 1024, int(1024 * hh / w_), size=.72, track=.02), u, v) * m; c = mix(c, np.array([.012, .013, .024]), pat); c = mix(c, np.array([.72, .74, .76])[None] * (1 + .04 * w)[:, None], t); h = h * (1 - .7 * pat) + .012 * pat + .004 * t; ed = pat * (1 - step(np.abs(u - .5), .492, .478) * step(np.abs(v - .5), .46, .42)); c = c * (1 - .35 * ed)[:, None]
    # (made up of panels: the sides strapped across with wide bands, a seam across the shoulders and down each side of the front)
    side = step(np.abs(D.n[:, 0]), .70, .76)
    for yy in (.95, 1.75): b = step(np.abs(y - yy), .25, .235) * side; e = np.exp(-((np.abs(y - yy) - .235) / .014) ** 2) * side; c = mix(c, np.array([.020, .021, .025])[None] * (1 + .3 * w)[:, None], b * (.85 if hv else .55)); c = c * (1 - .4 * e)[:, None]; h = h + .020 * b
    for q_ in (y - 3.96, np.abs(x) - 1.18 * S[0] / (1.88 * k) - .10 * (y - 2)): e = np.exp(-(q_ / .013) ** 2) * (1 - side); c = c * (1 - .38 * e)[:, None]; h = h - .008 * e
    # (along its edge, a bound rim)
    d, _ = P.vrim.query(D.p); d = d / k; e = step(d, .115, .100); c = mix(c, np.array([.014, .015, .018])[None] * (1 + .2 * w)[:, None], e * (.96 if hv else .6)); h = h + .006 * e - .004 * np.exp(-((d - .115) / .012) ** 2); return c, h, None
PLASTIC = plain((.014, .014, .015), grain=.10, size=.03, bump=.0004, wear=.35)
PAINT = dict(skin=skin, eye=eye, hair=hair, cloth=top_, linen=linen, silk=silk, check=check, lead=coil, grille=grille, nylon=nylon, plastic=PLASTIC, leather=plain((.013, .012, .012), grain=.16, size=.035, bump=.0010, wear=.6), metal=plain((.05, .05, .055), grain=.08, wear=.5), glass=plain((.010, .016, .022), grain=.03), boots=boots, vest=stab, belt=plain((.012, .012, .013), grain=.15, size=.03, bump=.0006, wear=.4), felt=felt, patent=plain((.010, .010, .012), grain=.05), silver=plain((.50, .50, .50), grain=.12, size=.05, wear=.1), boss=plain((.012, .013, .02), grain=.2))
def dots_of(D, i, p):
    class Q: pass
    q = Q(); m = np.nonzero(D.part == i)[0]; q.m = m; q.p, q.n, q.s, q.name = D.p[m], D.n[m], D.s[m], p.name; t = D.t[m]; q.src = (D.sT[t], D.sB[t]); off = sum(len(x.P) for x in D.L[:i]); q.at = {k: np.einsum('ij,ij->i', D.b[m], v[D.F[t] - off]) for k, v in p.at.items()}; return q
def main(id, out, size=2048, ao=True):
    t0 = time.time(); base, rig = mh.Base(), mh.Rig(); P, L = dressed(id, base, rig); print('built', round(time.time() - t0, 1)); key = hashlib.md5(b''.join(np.round(p.P * 1e3).astype('i4').tobytes() + p.F.astype('i4').tobytes() + str((p.dens, p.name)).encode() for p in L) + str(size).encode() + open(atlas.__file__, 'rb').read()).hexdigest(); os.makedirs(out, exist_ok=True); cf = f'{out}/{id}.cache.npz'; C = dict(np.load(cf)) if os.path.exists(cf) else {}
    if str(C.get('key')) != key: atlas.layout(L, size); C = dict(key=key, u=np.concatenate([p.u for p in L])); print('laid out', round(time.time() - t0, 1))
    i = 0
    for p in L: p.u = C['u'][i:i + len(p.F)]; i += len(p.F)
    D = Dots(L, size); D.sT, D.sB = D.frame(D.S)
    if ao and 'ao' not in C: C['ao'] = D.shade().astype('f2'); print('shaded', round(time.time() - t0, 1))
    np.savez(cf, **C); sh = C['ao'].astype(float) if 'ao' in C else np.ones(len(D.t)); col = np.zeros((len(D.t), 3)); H = np.zeros(len(D.t)); E = D.n.copy()
    for i, p in enumerate(L):
        q = dots_of(D, i, p)
        if not len(q.m): continue
        P.dotuv = q.s; f = {'trousers': trousers, 'sleeves': sleeves}.get(p.name) or PAINT[p.mat]; c, h, n = f(q, P); col[q.m] = c; H[q.m] = h
        if n is not None: E[q.m] = n
    # (the shadows between things: soft, the way the game's own flat light needs them; a touch of red in the skin's)
    a = np.clip(sh, 0, 1); sk = np.isin(D.part, [i for i, p in enumerate(L) if p.mat == 'skin']); g = (0.42 + 0.58 * np.clip(a / .9, 0, 1)); t = np.where(sk[:, None], np.stack([g ** .72, g, g ** 1.05], 1), g[:, None]); col = col * t; N = D.bumps(H, E); ci, ni = D.spread(D.grid(srgb(col))), D.spread(D.grid(N)); print('painted', round(time.time() - t0, 1))
    Image.fromarray((np.clip(ci, 0, 1) * 255 + .5).astype('u1')).save(f'{out}/{id}.col.png'); Image.fromarray(((ni * .5 + .5) * 255 + .5).astype('u1')).save(f'{out}/{id}.nrm.png')
    np.savez(f'{out}/{id}.mesh.npz', P=D.P, N=D.N, F=D.F, U=D.U, part=D.R, names=[p.name for p in L], piece=[p.piece for p in L], mat=[p.mat for p in L], share=np.concatenate([p.at.get('share', np.zeros(len(p.P))) for p in L])); pickle.dump(dict(top=P.Vt[np.unique(P.F), 1].max(), J=P.J, eye=P.eye, ey=P.ey, k=P.k, waist=P.waist, c=P.c, rim=P.rim), open(f'{out}/{id}.marks.pkl', 'wb')); print({p.name: len(p.F) for p in L}, len(D.F), 'points', len(D.P)); return P, D, ci, ni
def shots(id, out, V, to, cols=3, ss=1):
    m = np.load(f'{out}/{id}.mesh.npz'); c = lin(np.asarray(Image.open(f'{out}/{id}.col.png')).astype('f4') / 255); n = np.asarray(Image.open(f'{out}/{id}.nrm.png')).astype('f4') / 255 * 2 - 1; peek.sheet([peek.draw(m['P'], m['F'], m['U'], c, n, N=m['N'], at=a, frm=f, h=h, size=s, ss=ss, cull=False) for a, f, h, s in V], to, cols)
def usual(id, out, to):
    k = pickle.load(open(f'{out}/{id}.marks.pkl', 'rb')); y = k['ey']; mid = [0, y - 7.4, 0]; q = (700, 700); w = (700, 700)
    shots(id, out, [(mid, [0, .05, 1], 19.6, q), (mid, [-.9, .1, 1], 19.6, q), (mid, [.2, .05, -1], 19.6, q), ([0, y - .15, .6], [0, 0, 1], 3.3, w), ([0, y - .15, .4], [.75, .05, 1], 3.3, w), ([0, y - .15, .1], [-1, 0, -.1], 3.3, w), ([0, y - 3.6, 0], [.45, .15, 1], 6.5, w), ([0, y - 3.6, 0], [-.4, .15, -1], 6.5, w), ([.3, y - .1, 1.2], [.15, 0, 1], 1.5, w)], to, 3)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x[0] != '-']; id, out = a[0], a[1] if len(a) > 1 else os.environ['DW']; main(id, out, int(a[2]) if len(a) > 2 else 2048, '-n' not in sys.argv); usual(id, out, f'{out}/{id}.jpg')
