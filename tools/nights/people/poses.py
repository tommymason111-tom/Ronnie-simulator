# poses.py: a punter (punters.py made them) packed for the game with the bones they move by: assets/nights/intro/<id>.pz and .jpg (js/nights/guest.js turns the bones: these poses, and how real people move, moves.py)
#   python poses.py <folder punters.py wrote to> <out folder> <picture size> <id> [<id> ...]         -s: only a sheet of them in their poses, to look at (<folder>/<id>_poses.jpg)
# .pz, gzipped: 'PNT2', points, triangles x 3, how long the list is, the list (JSON: where the joints are, how thick they are, their poses); then a column at a time, each as what it is more than the one before: x y z (tenths of a millimetre), the way out (two bytes), which four bones and how much of each, the face's three shapes (eyes shut, shout, grin), then the place on the picture, then the list
import os, sys, json, gzip, numpy as np; W = os.environ.get('WORKSHOP') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fives/people'); sys.path.insert(0, W); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from scipy import ndimage as nd
BONES = ['hips', 'spine', 'chest', 'neck', 'head', *[b + s for s in 'LR' for b in ('clav', 'uarm', 'farm', 'hand', 'fa', 'fb', 'th', 'thigh', 'shin', 'foot')], 'eyeL', 'eyeR', 'shoL', 'elbL', 'shoR', 'elbR']; BI = {b: i for i, b in enumerate(BONES)}
UP = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'eyeL': 'head', 'eyeR': 'head', **{f'{a}{s}': (b if b in ('hips', 'chest') else b + s) for s in 'LR' for a, b in (('clav', 'chest'), ('uarm', 'clav'), ('farm', 'uarm'), ('hand', 'farm'), ('fa', 'hand'), ('fb', 'fa'), ('th', 'hand'), ('thigh', 'hips'), ('shin', 'thigh'), ('foot', 'shin'))}}
def ax(a, t):
    a = np.asarray(a, float); a = a / np.linalg.norm(a); c, s = np.cos(t), np.sin(t); x, y, z = a; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s * K + (1 - c) * K @ K
def eu(p=0, y=0, r=0): return ax([0, 1, 0], np.radians(y)) @ ax([1, 0, 0], np.radians(p)) @ ax([0, 0, 1], np.radians(r))      # (down, to their left, over to their right)
def to(a, b): a, b = (np.asarray(v, float) / np.linalg.norm(v) for v in (a, b)); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-6 else ax(c, np.arctan2(s, a @ b))
def half(R): t = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); return np.eye(3) if t < 1e-5 else ax([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]], t / 2)
# a pose: hips spine chest neck head: (down, left, over); L R: the upper arm's way, the forearm's (x out from the body, y up, z forwards, in the chest's own frame), tw: the hand turned about the forearm, curl: fingers, pt: the first finger left out;
# lL lR: thigh's way and shin's; up: how much the hips are lifted; face: (eyes shut, shout, grin)
LAX = dict(u=(.22, -1, .05), f=(.10, -1, .34), curl=.35); HIP = dict(u=(.75, -.75, -.25), f=(-.62, -.50, .55), curl=.5, tw=30)
CL = lambda x: dict(u=(.34, -.80, .46), f=(-.42 + x, .38, .95), curl=.06, tw=10)
CK = lambda x: CL(x) | dict(hy=42, tw=-32)
POSE = dict(
  lookl=dict(head=(2, 20, 3), chest=(0, 5, 0), L=LAX, R=HIP, face=(0, 0, .35)), lookr=dict(head=(3, -16, -4), chest=(0, -4, 1), hips=(0, 0, 1), L=LAX, R=HIP, face=(0, .08, .7)),
  clap0=dict(head=(-2, 4, 4), L=CL(.30), R=CL(.30), face=(0, .25, .8)), clap1=dict(head=(1, 2, -2), chest=(2, 0, 0), L=CL(-.05), R=CL(-.05), face=(0, .10, 1)),
  hop0=dict(head=(-8, 0, 5), chest=(-4, 0, 0), L=dict(u=(.62, .35, .30), f=(.15, 1, .25), curl=.9), R=dict(u=(.62, .35, .30), f=(.15, 1, .25), curl=.9), face=(0, .7, .4)), hop1=dict(head=(-12, 0, -5), chest=(-8, 0, 0), L=dict(u=(.50, .85, .15), f=(.10, 1, .10), curl=.9), R=dict(u=(.50, .85, .15), f=(.10, 1, .10), curl=.9), face=(.1, 1, .3)),
  # (at him: a finger going, right up close, talking; then a tug at his sleeve, looking up at him; then both hands out, explaining)
  poke0=dict(hips=(3, 0, 0), spine=(5, 0, 0), chest=(4, 8, 0), neck=(4, 0, 0), head=(-6, -6, 5), L=LAX, R=dict(u=(.28, -.50, .75), f=(-.10, .42, .90), curl=1, pt=1, tw=40), face=(0, .55, .2)),
  poke1=dict(hips=(4, 0, 0), spine=(7, 0, 0), chest=(5, 16, 0), neck=(5, 0, 0), head=(-8, -12, -4), L=LAX, R=dict(u=(.20, -.25, .95), f=(-.06, .06, 1), curl=1, pt=1, tw=40), face=(0, .10, .6)),
  tell0=dict(spine=(3, 0, 0), chest=(2, -5, 0), head=(-4, 5, -8), L=dict(u=(.45, -.80, .35), f=(.50, .25, .85), curl=.15, tw=-60), R=dict(u=(.45, -.80, .35), f=(.50, .25, .85), curl=.15, tw=-60), face=(0, .6, .4)),
  tell1=dict(spine=(5, 0, 0), chest=(4, 6, 0), head=(-6, -6, 8), L=dict(u=(.40, -.80, .45), f=(.10, .55, .85), curl=.3, tw=-40), R=dict(u=(.55, -.70, .40), f=(.75, .05, .75), curl=.1, tw=-70), face=(.1, .2, .9)),
  # (his cheek: a prod; then doing a robot, badly: one arm up, one down, and the other way about)
  cheek0=dict(hips=(3, 0, 0), spine=(4, 0, 0), chest=(3, 6, 0), head=(-10, -6, 6), L=HIP, R=dict(u=(.26, .20, .80), f=(-.08, .85, .45), curl=1, pt=1, tw=40), face=(0, .5, .3)),
  cheek1=dict(hips=(4, 0, 0), spine=(6, 0, 0), chest=(4, 14, 0), head=(-12, -10, 2), L=HIP, R=dict(u=(.20, .42, .90), f=(-.08, .62, .80), curl=1, pt=1, tw=40), face=(.1, .05, .8)),
  robo0=dict(chest=(0, 9, 5), head=(0, 16, 0), L=dict(u=(1, .02, .05), f=(.05, 1, .05), curl=.05), R=dict(u=(1, .02, .05), f=(.05, -1, .05), curl=.05), face=(0, .6, .5)),
  robo1=dict(chest=(0, -9, -5), head=(0, -16, 0), L=dict(u=(1, .02, .05), f=(.05, -1, .05), curl=.05), R=dict(u=(1, .02, .05), f=(.05, 1, .05), curl=.05), face=(0, .15, 1)),
  # (on his back, one leg held by the ankle: arms going, mouth going)
  drag0=dict(neck=(18, 0, 0), head=(20, 14, 0), chest=(6, 10, 0), L=dict(u=(.75, .75, .25), f=(.20, .70, .75), curl=.2), R=dict(u=(.95, .10, .55), f=(.35, .30, 1), curl=.2), lL=((.10, -1, .06), (.02, -1, -.02)), lR=((.16, -1, .62), (.05, -1, -.62)), face=(0, 1, 0)),
  drag1=dict(neck=(14, 0, 0), head=(16, -16, 4), chest=(4, -10, 0), L=dict(u=(.95, .10, .60), f=(.35, .25, 1), curl=.1), R=dict(u=(.75, .80, .20), f=(.25, .75, .70), curl=.1), lL=((.10, -1, .04), (.02, -1, .0)), lR=((.22, -1, .18), (.10, -1, -.12)), face=(.2, .55, 0)),
)
# the children (punters.py KIDS): the same six, looking up at somebody far taller; then up for a balloon, chasing, pointing at it, and being a robot. look: how far up the eyes go; toe: on tiptoe by so much; floor: whatever's lowest is stood on the floor; bL bR: how far the foot's bent at the ankle
STR = lambda a, b: dict(lL=(a[0], a[1]), lR=(b[0], b[1])); FWD, BACK = ((.06, -1, .72), (.03, -1, -.10)), ((.06, -1, -.42), (.03, -.62, -1)); PUMP = dict(u=(.34, -.80, .62), f=(-.10, .62, 1), curl=.75), dict(u=(.50, -.80, -.62), f=(.14, -.55, 1), curl=.75)
LOW = dict(u=(.35, -1, .05), f=(.20, -1, .30), curl=.35); ARM = lambda y, f, c=.08: dict(u=(1, y, .10), f=(1, y * f, .14), curl=c)
KID = dict(
  lookl=dict(neck=(-7, 3, 0), head=(-15, 16, 4), chest=(-2, 5, 0), look=-7, L=LOW, R=LOW, face=(0, .05, .8)), lookr=dict(neck=(-7, -3, 0), head=(-14, -14, -6), chest=(-2, -5, 1), look=-7, L=LOW, R=dict(u=(.40, -1, .30), f=(-.02, .10, 1), curl=.4), face=(0, .35, .6)),
  clap0=dict(neck=(-6, 0, 0), head=(-13, 4, 5), chest=(-2, 0, 0), look=-7, L=CK(.34), R=CK(.34), meet=.045, face=(0, .45, .6)), clap1=dict(neck=(-6, 0, 0), head=(-12, 2, -3), look=-7, L=CK(.02), R=CK(.02), meet=.002, face=(0, .15, 1)),
  hop0=dict(neck=(-6, 0, 0), head=(-14, 0, 5), chest=(-3, 0, 0), look=-6, L=dict(u=(.70, -.10, .40), f=(.15, 1, .35), curl=.9), R=dict(u=(.70, -.10, .40), f=(.15, 1, .35), curl=.9), face=(0, .6, .5)),
  hop1=dict(neck=(-7, 0, 0), head=(-15, 0, -5), chest=(-5, 0, 0), look=-6, toe=26, L=dict(u=(.62, .70, .20), f=(.22, 1, .12), curl=.9), R=dict(u=(.62, .70, .20), f=(.22, 1, .12), curl=.9), face=(.15, .9, .4)),
  reach0=dict(neck=(-10, 0, 0), head=(-20, -4, 3), chest=(-4, -6, -3), look=-8, L=dict(u=(.38, -1, .12), f=(.25, -1, .35), curl=.3), R=dict(u=(.42, .80, .42), f=(.10, 1, .30), curl=.25), face=(0, .35, .6)),
  reach1=dict(neck=(-10, 0, 0), head=(-23, -5, 5), chest=(-6, -8, -6), spine=(-2, 0, -2), look=-9, toe=34, L=dict(u=(.75, -.75, -.05), f=(.60, -.75, .35), curl=.15), R=dict(u=(.30, 1, .30), f=(.06, 1, .16), curl=.05), face=(0, .7, .4)),
  run0=dict(hips=(6, -5, 0), spine=(4, 0, 0), chest=(2, 12, 0), neck=(-6, 0, 0), head=(-12, -8, 3), look=-3, floor=1, **STR(FWD, BACK), bL=-8, bR=10, L=PUMP[1], R=PUMP[0], face=(0, .8, .6)), run1=dict(hips=(6, 5, 0), spine=(4, 0, 0), chest=(2, -12, 0), neck=(-6, 0, 0), head=(-12, 8, -3), look=-3, floor=1, **STR(BACK, FWD), bL=10, bR=-8, L=PUMP[0], R=PUMP[1], face=(.15, .6, .8)),
  poin0=dict(neck=(-10, 0, 0), head=(-19, -8, 3), chest=(-3, -5, 0), look=-8, L=LOW, R=dict(u=(.36, .62, .72), f=(.14, .80, .72), curl=1, pt=1, tw=30), face=(0, .6, .5)), poin1=dict(neck=(-2, 8, 0), head=(-3, 34, 5), chest=(-2, 2, 0), L=dict(u=(.42, -1, .25), f=(.35, -.35, 1), curl=.25, tw=-40), R=dict(u=(.36, .66, .68), f=(.14, .86, .66), curl=1, pt=1, tw=30), face=(0, .35, .9)),
  mim0=dict(neck=(-4, 0, 0), head=(-8, 0, 9), chest=(0, 0, 6), hips=(0, 0, 3), look=-5, L=ARM(.16, 1), R=ARM(-.10, 1), face=(0, .55, .6)), mim1=dict(neck=(-4, 0, 0), head=(-8, 0, -9), chest=(0, 0, -6), hips=(0, 0, -3), look=-5, L=ARM(-.10, 1), R=ARM(.16, 1), face=(0, .15, 1)),
)
SETS = dict(trev=list(POSE), mia=list(KID), theo=list(KID), ade=list(KID)); ALSO = list(POSE)[:6] + ['tell0', 'tell1']
def under(z, same):
    """the skin under their clothes drawn in a little, a way in from the edge of the cloth: so that it stays under it, whatever they're doing"""
    from scipy.spatial import cKDTree; P, F, part = z['P'], z['F'], z['part']; nm = [str(n) for n in z['names']]; N = ways(P, F, same); Q = P.copy(); skin = np.unique(F[np.isin(part, [i for i, n in enumerate(nm) if n in ('head', 'hands', 'under', 'vest')])])
    for c in [i for i, n in enumerate(nm) if n in ('top', 'legs', 'coat')]:
        f = same[F[part == c]]; v = np.unique(F[part == c]); e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, k = np.unique(e, axis=0, return_counts=True); first = np.zeros(same.max() + 1, int); first[same[::-1]] = np.arange(len(same))[::-1]; edge = P[first[np.unique(u[k == 1])]]
        C = P[v]; d, i = cKDTree(C).query(P[skin]); ins = (((P[skin] - C[i]) * N[v][i]).sum(1) < .004) & (d < .05); b = cKDTree(edge).query(P[skin])[0] if len(edge) else np.full(len(skin), 1.); t = np.clip((b - .012) / .03, 0, 1) * ins; Q[skin] -= N[skin] * (t * .011)[:, None]
    return Q
def posed(z, J, o):
    if 'meet' in o:      # (clapping: the forearms in until the hands are that far from the middle, whoever's arms they are)
        m = z['w'][:, [BI[b + 'L'] for b in ('hand', 'fa', 'fb', 'th')]].sum(1) > .6; a, b = -.7, .6; n = {k: v for k, v in o.items() if k != 'meet'}
        for _ in range(9): c = (a + b) / 2; q = posed(z, J, n | dict(L=CK(c), R=CK(c))); a, b = (a, c) if q[m, 0].min() > o['meet'] else (c, b)
        return q
    P, W_ = z['P'], z['w']; j = {b: np.array(J[b]) for b in BONES if b in J}; G, T = {}, {}; E = lambda k: eu(*o.get(k, (0, 0, 0))); f = o.get('face', (0, 0, 0)); M = z['morph']; P = P + M[:, :3] * f[0] + M[:, 3:6] * f[1] + M[:, 6:9] * f[2]
    j['tipL'], j['tipR'] = np.array(J['tipL']), np.array(J['tipR'])
    G['hips'] = E('hips'); toe, lift = {}, 0
    for s in 'LR':      # (up on the ball of the foot: the heel goes up and forwards about it)
        m = W_[:, BI['foot' + s]] > .5; a = P[m, 2]; ball = np.array([j['foot' + s][0], P[m, 1].min(), a.min() + .72 * (a.max() - a.min())]); R = eu(o.get('toe', 0)); toe[s] = R, ball + R @ (j['foot' + s] - ball), ball; lift = toe[s][1][1] - j['foot' + s][1]
    T['hips'] = j['hips'] + [0, o.get('up', 0) + lift, (toe['L'][1] - j['footL'])[2]]
    def hang(b, R): u = UP[b]; G[b] = R; T[b] = T[u] + G[u] @ (j[b] - j[u])
    for b in ('spine', 'chest', 'neck', 'head'): hang(b, G[UP[b]] @ E(b))
    for e in 'LR': hang('eye' + e, G['head'] @ eu(o.get('look', 0), o.get('eye', 0)))
    for s, sg in (('L', 1), ('R', -1)):
        a = o.get(s, LAX); d = lambda v: G['chest'] @ (np.array(v, float) * [sg, 1, 1]); lift = max(0, a['u'][1] / np.linalg.norm(a['u'])); hang('clav' + s, G['chest'] @ ax([0, 0, 1], sg * .45 * lift)); C = G['clav' + s]
        ru = j['farm' + s] - j['uarm' + s]; rf = j['hand' + s] - j['farm' + s]; hang('uarm' + s, to(C @ ru, d(a['u'])) @ C); U = G['uarm' + s]; hang('farm' + s, to(U @ rf, d(a['f'])) @ U); F = G['farm' + s]; n = F @ rf; n = n / np.linalg.norm(n); t = np.radians(a.get('tw', 0)) * sg
        hang('hand' + s, ax(n, t) @ eu(0, a.get('hy', 0) * sg) @ F); H = G['hand' + s]; c = a.get('curl', .3); rh = j['tip' + s] - j['hand' + s]; across = np.cross(rh, j['th' + s] - j['hand' + s]) * -sg; across = np.cross(across, rh); across /= np.linalg.norm(across); k = -sg
        pal = np.cross(rh, j['th' + s] - j['hand' + s]); pal = pal / np.linalg.norm(pal) * sg; side = np.cross(rh / np.linalg.norm(rh), pal); hang('fa' + s, H @ ax(side, 1.5 * c)); hang('fb' + s, G['fa' + s] @ ax(side, 1.75 * c)); hang('th' + s, H @ ax(side, .5 * c))
        q = np.trace(C.T @ U); G['sho' + s] = C @ half(C.T @ U); T['sho' + s] = T['uarm' + s]; G['elb' + s] = U @ half(U.T @ F); T['elb' + s] = T['farm' + s]; j['sho' + s], j['elb' + s] = j['uarm' + s], j['farm' + s]
        l = o.get('l' + s); rt, rs = j['shin' + s] - j['thigh' + s], j['foot' + s] - j['shin' + s]; dl = lambda v: G['hips'] @ (np.array(v, float) * [sg, 1, 1]); Hp = G['hips']
        if l: hang('thigh' + s, to(Hp @ rt, dl(l[0])) @ Hp); hang('shin' + s, to(G['thigh' + s] @ rs, dl(l[1])) @ G['thigh' + s]); hang('foot' + s, G['shin' + s] @ eu(o.get('b' + s, 0)))
        else:      # (stood: the foot stays where it is, and the leg turns from the hip to meet it)
            hang('thigh' + s, np.eye(3)); v = (j['foot' + s] - j['thigh' + s]); w = toe[s][1] - T['thigh' + s]; R = to(v, w); hang('thigh' + s, R); hang('shin' + s, R); hang('foot' + s, toe[s][0]); T['foot' + s] = toe[s][1]
    R = np.stack([G[b] for b in BONES]); O = np.stack([T[b] - G[b] @ j[b] for b in BONES])
    if any(o.get(s, {}).get('pt') for s in 'LR'): pass
    Q = np.einsum('ij,jkl,il->ik', W_, R, P) + W_ @ O
    for s, sg in (('L', 1), ('R', -1)):      # (pointing: what's of the first finger goes with the hand, straight. The fingers go as one otherwise: it's told by being the nearest the thumb)
        if not o.get(s, {}).get('pt'): continue
        h, tp, th = j['hand' + s], j['tip' + s], j['th' + s]; rh = (tp - h) / np.linalg.norm(tp - h); sd = (th - h) - ((th - h) @ rh) * rh; sd /= np.linalg.norm(sd); wf = W_[:, BI['fa' + s]] + W_[:, BI['fb' + s]]; a = (P - h) @ sd; m = wf > .3
        if m.any(): c0 = np.percentile(a[m], 97) - .021 * min(1, np.linalg.norm(tp - h) / .175); on = np.clip((a - c0) / .003 + .5, 0, 1) * np.minimum(1, wf * 2); S_ = P @ G['hand' + s].T + (T['hand' + s] - G['hand' + s] @ j['hand' + s]); Q = Q * (1 - on[:, None]) + S_ * on[:, None]
    for s in 'LR':      # (and the toes stay flat on the floor in front of it)
        if o.get('toe'): t = np.clip((P[:, 2] - toe[s][2][2]) / .03 + .5, 0, 1); t = (t * t * (3 - 2 * t) * np.clip(W_[:, BI['foot' + s]] * 2, 0, 1))[:, None]; Q = Q * (1 - t) + P * t
    if o.get('floor'): Q[:, 1] -= Q[:, 1].min()
    return Q
def ways(P, F, same):
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n = np.zeros((same.max() + 1, 3))
    for c in range(3): np.add.at(n, same[F[:, c]], f)
    n = n[same]; return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))
def picture(d, id, z, dyes, size):
    """their own picture: dyed, and the folds the shape hasn't got put in as light and dark"""
    from watch import DYE; im = np.asarray(Image.open(f'{d}/{id}.col.png')).astype('f4') / 255; n = np.asarray(Image.open(f'{d}/{id}.nrm.png')).astype('f4') / 255 * 2 - 1; lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); c = lin(im[:, :, :3]); who = z['own']; S = c.shape[0]
    for k, (a, b) in dyes.items(): m = who == DYE[k]; t = im[:, :, 3:][m]; c[m] = c[m] / .56 * .9 * (np.asarray(a) * t + np.asarray(b) * (1 - t))
    s = S / 2048 * 22; low = np.stack([nd.gaussian_filter(n[:, :, i], s) for i in range(3)], 2); e = n - low; c *= np.clip(1 + .75 * e[:, :, 1:2] + .35 * np.abs(low[:, :, 2:]) ** .5 * 0, .5, 1.6)
    c = np.clip(c, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); return Image.fromarray((c * 255 + .5).astype('u1')).resize((size, size), Image.LANCZOS) if S != size else Image.fromarray((c * 255 + .5).astype('u1'))
def main(d, out, size, ids, sheet):
    from punters import PEOPLE
    for id in ids:
        z = np.load(f'{d}/{id}.npz'); J = json.loads(str(z['J']))['J']; F, U = z['F'], z['U']; names = SETS.get(id, ALSO); pic = picture(d, id, z, PEOPLE[id]['dyes'], size); _, same = np.unique(np.round(z['P'] * 20000).astype(int), axis=0, return_inverse=True); same = same.ravel(); pz = dict(z)
        if sheet:
            Q = [posed(pz, J, (KID if PEOPLE[id].get('kid') else POSE)[n]) for n in names]; import peek; KH = PEOPLE[id]['h'] / 1.66 if PEOPLE[id].get('kid') else 1; c = np.asarray(pic.resize((1024, 1024))).astype('f4') / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); g = [peek.draw(q * 10, F, U, c, np.zeros_like(c), at=[0, 9.6 * KH, 1], frm=f, h=20.5 * KH, size=(330, 560), ss=1, cull=False) for q in Q for f in ([.35, .05, 1],)]; W_ = 6; s = Image.new('RGB', (330 * W_, 560 * -(-len(g) // W_)))
            for i, x in enumerate(g): s.paste(x, (i % W_ * 330, i // W_ * 560))
            s.save(f'{d}/{id}_poses.jpg', quality=85); continue
        key = np.column_stack([F.ravel(), np.round(U.reshape(-1, 2) * 65535).astype(int)]); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); first = np.unique(inv, return_index=True)[1]; od = np.argsort(np.argsort(first)); u = u[np.argsort(first)]; I = od[inv]; v = u[:, 0]; n = len(u); assert n < 65536, n
        P, W_, M = z['P'], z['w'], z['morph']; W_ = np.column_stack([W_, np.zeros((len(P), 4))])
        for q_, (s, sg) in enumerate((('L', 1), ('R', -1))):      # (the first finger has bones of its own, so that they can point: it's told by being the nearest the thumb)
            h, tp, th = (np.array(J[b + s]) for b in ('hand', 'tip', 'th')); rh = (tp - h) / np.linalg.norm(tp - h); sd = (th - h) - ((th - h) @ rh) * rh; sd /= np.linalg.norm(sd); wf = W_[:, BI['fa' + s]] + W_[:, BI['fb' + s]]; a = (P - h) @ sd; m = wf > .3; c0 = np.percentile(a[m], 97) - .021 * min(1, np.linalg.norm(tp - h) / .175); on = np.clip((a - c0) / .003 + .5, 0, 1)
            for i_, b in enumerate(('fa', 'fb')): W_[:, len(BONES) + q_ * 2 + i_] = W_[:, BI[b + s]] * on; W_[:, BI[b + s]] *= 1 - on
        P = under(z, same)
        col = []; dl = lambda a, t: col.append(np.diff(np.asarray(a).astype(np.int64), prepend=0).astype(t).tobytes())
        for c in range(3): dl(np.round(P[v, c] * 10000), '<i2')      # (tenths of a millimetre: nobody's 3.2 m)
        w = ways(P, F, same)[v]; w = np.where(np.abs(w).sum(1, keepdims=True) < .5, [0, 1., 0], w); w = w / np.abs(w).sum(1, keepdims=True); lo = w[:, 2] < 0; x, y = w[:, 0].copy(), w[:, 1].copy(); x[lo], y[lo] = ((1 - np.abs(w[:, 1])) * np.where(w[:, 0] < 0, -1, 1))[lo], ((1 - np.abs(w[:, 0])) * np.where(w[:, 1] < 0, -1, 1))[lo]; dl(np.round(x * 127), 'i1'); dl(np.round(y * 127), 'i1')
        top = np.argsort(-W_, axis=1)[:, :4]; tw = np.take_along_axis(W_, top, 1); tw = tw / tw.sum(1, keepdims=True); q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        for c in range(4): col.append(top[v, c].astype('u1').tobytes()); col.append(q[v, c].astype('u1').tobytes())
        ms = float(np.abs(M).max()) or 1e-3
        for c in range(9): dl(np.round(M[v, c] / ms * 127), 'i1')
        dl(u[:, 1], '<u2'); dl(u[:, 2], '<u2'); dl(I, '<u2')
        # (how thick they are, up from the hips: [how high, how far out to the side, how far front and back, where the middle is]: what an arm mustn't go into. And their soles: heel, toe)
        arms = W_[:, [BI[b + s] for s in 'LR' for b in ('uarm', 'farm', 'hand', 'fa', 'fb', 'th', 'sho', 'elb')]].sum(1); tk = []; hp, sh = J['hips'][1], J['uarmL'][1]
        for h in np.linspace(hp - .16 * sh / 1.38, sh - .02, 12): m = (np.abs(P[:, 1] - h) < .025) & (arms < .25) & (W_[:, [BI['thighL'], BI['thighR']]].sum(1) < .98); X = P[m]; tk.append([round(float(h), 3), *([round(float(v_), 3) for v_ in (np.percentile(np.abs(X[:, 0]), 99), (X[:, 2].max() - X[:, 2].min()) / 2, (X[:, 2].max() + X[:, 2].min()) / 2)] if len(X) > 8 else [.1, .1, 0])])
        f = P[W_[:, BI['footL']] > .5]; h = dict(h=PEOPLE[id]['h'], kid=int(bool(PEOPLE[id].get('kid'))), J={k: [round(float(c), 4) for c in J[k]] for k in J}, ms=ms, trunk=tk, sole=[round(float(f[:, 1].min()), 4), round(float(f[:, 2].min()), 4), round(float(f[:, 2].max()), 4)], poses={k: (KID if PEOPLE[id].get('kid') else POSE)[k] for k in names}); h = json.dumps(h, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
        raw = b'PNT2' + np.array([n, len(I), len(h)], '<u4').tobytes() + h + b''.join(col); b = gzip.compress(raw, 9, mtime=0); os.makedirs(out, exist_ok=True); open(f'{out}/{id}.pz', 'wb').write(b); pic.save(f'{out}/{id}.jpg', quality=86, optimize=True); print(id, n, 'points', len(I) // 3, 'triangles', len(b) // 1024, 'KB, picture', os.path.getsize(f'{out}/{id}.jpg') // 1024, 'KB')
if __name__ == '__main__': a = [x for x in sys.argv[1:] if x != '-s']; main(a[0], a[1], int(a[2]), a[3:], '-s' in sys.argv)
