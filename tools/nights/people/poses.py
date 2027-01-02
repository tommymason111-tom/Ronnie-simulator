# poses.py: a punter (punters.py made them) stood in each of their poses, worked out here so the game only goes from one to the next, and packed: assets/nights/intro/<id>.pz and .jpg (js/nights/guest.js)
#   python poses.py <folder punters.py wrote to> <out folder> <picture size> <id> [<id> ...]         -s: only a sheet of them to look at (<folder>/<id>_poses.jpg)
# .pz, gzipped: 'PNT1', points, triangles x 3, poses; then a column at a time, each as what it is more than the one before: for each pose x y z (half millimetres) and the way out (two bytes), then the place on the picture, then the list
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
SETS = dict(trev=list(POSE)); ALSO = list(POSE)[:6] + ['tell0', 'tell1']
def posed(z, J, o):
    P, W_ = z['P'], z['w']; j = {b: np.array(J[b]) for b in BONES if b in J}; G, T = {}, {}; E = lambda k: eu(*o.get(k, (0, 0, 0))); f = o.get('face', (0, 0, 0)); M = z['morph']; P = P + M[:, :3] * f[0] + M[:, 3:6] * f[1] + M[:, 6:9] * f[2]
    j['tipL'], j['tipR'] = np.array(J['tipL']), np.array(J['tipR'])
    G['hips'] = E('hips'); T['hips'] = j['hips'] + [0, o.get('up', 0), 0]
    def hang(b, R): u = UP[b]; G[b] = R; T[b] = T[u] + G[u] @ (j[b] - j[u])
    for b in ('spine', 'chest', 'neck', 'head'): hang(b, G[UP[b]] @ E(b))
    for e in 'LR': hang('eye' + e, G['head'] @ eu(0, o.get('eye', 0)))
    for s, sg in (('L', 1), ('R', -1)):
        a = o.get(s, LAX); d = lambda v: G['chest'] @ (np.array(v, float) * [sg, 1, 1]); lift = max(0, a['u'][1] / np.linalg.norm(a['u'])); hang('clav' + s, G['chest'] @ ax([0, 0, 1], sg * .45 * lift)); C = G['clav' + s]
        ru = j['farm' + s] - j['uarm' + s]; rf = j['hand' + s] - j['farm' + s]; hang('uarm' + s, to(C @ ru, d(a['u'])) @ C); U = G['uarm' + s]; hang('farm' + s, to(U @ rf, d(a['f'])) @ U); F = G['farm' + s]; n = F @ rf; n = n / np.linalg.norm(n); t = np.radians(a.get('tw', 0)) * sg
        hang('hand' + s, ax(n, t) @ F); H = G['hand' + s]; c = a.get('curl', .3); rh = j['tip' + s] - j['hand' + s]; across = np.cross(rh, j['th' + s] - j['hand' + s]) * -sg; across = np.cross(across, rh); across /= np.linalg.norm(across); k = -sg
        pal = np.cross(rh, j['th' + s] - j['hand' + s]); pal = pal / np.linalg.norm(pal) * sg; side = np.cross(rh / np.linalg.norm(rh), pal); hang('fa' + s, H @ ax(side, 1.5 * c)); hang('fb' + s, G['fa' + s] @ ax(side, 1.75 * c)); hang('th' + s, H @ ax(side, .5 * c))
        q = np.trace(C.T @ U); G['sho' + s] = C @ half(C.T @ U); T['sho' + s] = T['uarm' + s]; G['elb' + s] = U @ half(U.T @ F); T['elb' + s] = T['farm' + s]; j['sho' + s], j['elb' + s] = j['uarm' + s], j['farm' + s]
        l = o.get('l' + s); rt, rs = j['shin' + s] - j['thigh' + s], j['foot' + s] - j['shin' + s]; dl = lambda v: G['hips'] @ (np.array(v, float) * [sg, 1, 1]); Hp = G['hips']
        if l: hang('thigh' + s, to(Hp @ rt, dl(l[0])) @ Hp); hang('shin' + s, to(G['thigh' + s] @ rs, dl(l[1])) @ G['thigh' + s]); hang('foot' + s, G['shin' + s])
        else:      # (stood: the foot stays where it is, and the leg turns from the hip to meet it)
            hang('thigh' + s, np.eye(3)); v = (j['foot' + s] - j['thigh' + s]); w = j['foot' + s] - T['thigh' + s]; R = to(v, w); hang('thigh' + s, R); hang('shin' + s, R); hang('foot' + s, np.eye(3)); T['foot' + s] = j['foot' + s]
    R = np.stack([G[b] for b in BONES]); O = np.stack([T[b] - G[b] @ j[b] for b in BONES])
    if any(o.get(s, {}).get('pt') for s in 'LR'): pass
    Q = np.einsum('ij,jkl,il->ik', W_, R, P) + W_ @ O
    for s, sg in (('L', 1), ('R', -1)):      # (pointing: what's of the first finger goes with the hand, straight. The fingers go as one otherwise: it's told by being the nearest the thumb)
        if not o.get(s, {}).get('pt'): continue
        h, tp, th = j['hand' + s], j['tip' + s], j['th' + s]; rh = (tp - h) / np.linalg.norm(tp - h); sd = (th - h) - ((th - h) @ rh) * rh; sd /= np.linalg.norm(sd); wf = W_[:, BI['fa' + s]] + W_[:, BI['fb' + s]]; a = (P - h) @ sd; m = wf > .3
        if m.any(): c0 = np.percentile(a[m], 97) - .021; on = np.clip((a - c0) / .003 + .5, 0, 1) * np.minimum(1, wf * 2); S_ = P @ G['hand' + s].T + (T['hand' + s] - G['hand' + s] @ j['hand' + s]); Q = Q * (1 - on[:, None]) + S_ * on[:, None]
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
        z = np.load(f'{d}/{id}.npz'); J = json.loads(str(z['J']))['J']; F, U = z['F'], z['U']; names = SETS.get(id, ALSO); pic = picture(d, id, z, PEOPLE[id]['dyes'], size); _, same = np.unique(np.round(z['P'] * 20000).astype(int), axis=0, return_inverse=True); same = same.ravel(); pz = dict(z); Q = [posed(pz, J, POSE[n]) for n in names]; N = [ways(q, F, same) for q in Q]
        if sheet:
            import peek; c = np.asarray(pic.resize((1024, 1024))).astype('f4') / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); g = [peek.draw(q * 10, F, U, c, np.zeros_like(c), at=[0, 9.6, 1], frm=f, h=20.5, size=(330, 560), ss=1, cull=False) for q in Q for f in ([.35, .05, 1],)]; W_ = 6; s = Image.new('RGB', (330 * W_, 560 * -(-len(g) // W_)))
            for i, x in enumerate(g): s.paste(x, (i % W_ * 330, i // W_ * 560))
            s.save(f'{d}/{id}_poses.jpg', quality=85); continue
        key = np.column_stack([F.ravel(), np.round(U.reshape(-1, 2) * 65535).astype(int)]); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); first = np.unique(inv, return_index=True)[1]; od = np.argsort(np.argsort(first)); u = u[np.argsort(first)]; I = od[inv]; v = u[:, 0]; n = len(u); assert n < 65536, n
        col = []; dl = lambda a, t: col.append(np.diff(np.asarray(a).astype(np.int64), prepend=0).astype(t).tobytes())
        for q, w in zip(Q, N):
            for c in range(3): dl(np.clip(np.round(q[v, c] * 2000), -32000, 32000), '<i2')
            w = w[v]; w = w / np.abs(w).sum(1, keepdims=True); lo = w[:, 2] < 0; x, y = w[:, 0].copy(), w[:, 1].copy(); x[lo], y[lo] = ((1 - np.abs(w[:, 1])) * np.where(w[:, 0] < 0, -1, 1))[lo], ((1 - np.abs(w[:, 0])) * np.where(w[:, 1] < 0, -1, 1))[lo]
            dl(np.round(x * 127), 'i1'); dl(np.round(y * 127), 'i1')
        dl(u[:, 1], '<u2'); dl(u[:, 2], '<u2'); dl(I, '<u2'); raw = b'PNT1' + np.array([n, len(I), len(Q)], '<u4').tobytes() + b''.join(col); b = gzip.compress(raw, 9, mtime=0); os.makedirs(out, exist_ok=True); open(f'{out}/{id}.pz', 'wb').write(b); pic.save(f'{out}/{id}.jpg', quality=86, optimize=True); print(id, n, 'points', len(I) // 3, 'triangles', len(Q), 'poses', len(b) // 1024, 'KB, picture', os.path.getsize(f'{out}/{id}.jpg') // 1024, 'KB')
if __name__ == '__main__': a = [x for x in sys.argv[1:] if x != '-s']; main(a[0], a[1], int(a[2]), a[3:], '-s' in sys.argv)
