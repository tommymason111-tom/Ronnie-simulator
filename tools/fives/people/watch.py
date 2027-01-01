# watch.py: the people who come to watch KICK ABOUT (js/fives/folk.js). Made with the owner's own workshop from the Christmas game (person.py, civil.py, paint.py ...: MakeHuman's CC0 body,
# skins and clothes, mixed), dressed here for a cold touchline: puffers, parkas, hoods, scarves, bobble hats. All made up: nobody here is, or is meant to look like, anyone real.
# Cloth and hair are painted pale, and the picture's alpha says which of a part's two dyes each dot takes, so the game dyes them and no two near each other match.
#   python watch.py <id> <dir> [size] [-n: no soft shadows (quick)]     its mesh, bones, moving face and picture (<dir>/<id>.npz, .col.png), and a sheet to look at (<id>.jpg)
# MH, MHX: MakeHuman's data (mh.py). THINGS_WORK: any folder.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import time, json, hashlib, numpy as np, mh, person, paint, make, cast, civil, atlas, peek
from geo import *; from person import charted; from paint import *; from atlas import srgb, lin, Dots; from kit import tache, bun
from civil import R, EX, SMILE, SUITS
from PIL import Image
from watchers import WATCH
for o_ in WATCH.values(): o_.setdefault('cloth', dict(legs='plain'))
cast.CAST.update(WATCH)
make.PAINT.setdefault('leggings-legs', civil.cloth_('slacks', 'legs'))
# the dyes (two a part: where the picture's alpha is full the first, where it's nothing the second)
DYE = dict(none=0, coat=1, under=2, legs=3, hair=4, shoes=5, hat=6, scarf=7, gloves=8, trim=9, eye=10)
BONES = ['hips', 'spine', 'chest', 'neck', 'head', *[b + s for s in 'LR' for b in ('clav', 'uarm', 'farm', 'hand', 'fa', 'fb', 'th', 'thigh', 'shin', 'foot')], 'eyeL', 'eyeR', 'shoL', 'elbL', 'shoR', 'elbR']; BI = {b: i for i, b in enumerate(BONES)}
def boneof(n):
    b, s = (n[:-2], n[-1]) if n[-2:] in ('.L', '.R') else (n, '')
    if b in ('root', 'pelvis'): return 'hips'
    if b in ('spine05', 'spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b[:4] == 'neck': return 'neck'
    for a, q in (('clavicle', 'clav'), ('shoulder', 'clav'), ('upperarm', 'uarm'), ('lowerarm', 'farm'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger1', 'th'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'foot')):
        if b.startswith(a): return q + s
    if b.startswith('finger'): return ('fa' if b.endswith('-1') else 'fb') + s
    return 'head'
def subdiv(p):
    """every triangle into four, its picture places and numbers with it"""
    F = p.F; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, i = np.unique(E, axis=0, return_inverse=True); i = i.ravel().reshape(3, -1) + len(p.P); a, b, c = F.T; x, y, z = i; q = p.copy(); q.N = None
    q.P = np.concatenate([p.P, p.P[u].mean(1)]); q.at = {k: np.concatenate([v, v[u].mean(1)]) for k, v in p.at.items()}; q.F = np.concatenate([np.stack(t, 1) for t in ((a, x, z), (x, b, y), (z, y, c), (x, y, z))])
    def s4(U): m = [(U[:, j] + U[:, (j + 1) % 3]) / 2 for j in range(3)]; return np.concatenate([np.stack(t, 1) for t in ((U[:, 0], m[0], m[2]), (m[0], U[:, 1], m[1]), (m[2], m[1], U[:, 2]), (m[0], m[1], m[2]))])
    q.uv, q.ch = (None if U is None else s4(U) for U in (p.uv, p.ch)); return q
_OFF = [0]
def pattern_(G):
    """a sheet of points laid flat: how far round, how far along"""
    _OFF[0] += 1; u = np.linalg.norm(np.diff(G, axis=1), axis=2); u = np.concatenate([np.zeros((len(G), 1)), np.cumsum(u, 1)], 1); v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]; w = np.maximum(u[:, -1:], .25 * u[:, -1].max()); u = (u / np.maximum(1e-6, u[:, -1:]) - .5) * w; return np.stack([u + 50.0 * _OFF[0], np.repeat(v[:, None], G.shape[1], 1)], 2).reshape(-1, 2)
def rows(name, L, mat, piece=1, dens=1.0, closed=True, **at):
    """rings of points one after another, sewn into a sheet"""
    G = np.stack([np.concatenate([r, r[:1]]) if closed else r for r in L]); F = sheet_f(G.shape); q = Part(name, G.reshape(-1, 3), F, None, pattern_(G)[F], mat, piece, dens); n = G.shape[1]; q.at = {k: np.repeat(np.asarray(v, float), n) for k, v in at.items()}; return q
def roll(name, C, r, m, mat, **at):
    """a rope along C, r thick"""
    C = np.asarray(C, float); t = unit(np.gradient(C, axis=0)); up = np.array([.13, .97, .2]); x = unit(np.cross(t, up)); y = np.cross(t, x); th = np.linspace(0, 2 * np.pi, m + 1)[:-1]; e = np.minimum(1, np.minimum(np.arange(len(C)), np.arange(len(C))[::-1]) / 1.0 + .25); return wrapped(rows(name, [c + (x_ * np.cos(th)[:, None] + y_ * np.sin(th)[:, None]) * r * k_ for c, x_, y_, k_ in zip(C, x, y, e)], mat, **at), C)
def outward(p, mid): d = (fnormals(p.P, p.F) * (p.P[p.F].mean(1) - mid)).sum(); return p if d > 0 else p.copy(F=p.F[:, ::-1], ch=None if p.ch is None else p.ch[:, ::-1])
def eased(p, it, a=.5, **o):
    """smooth(), with the two edges of a seam kept together"""
    _, ix, inv = np.unique(np.round(p.P * 2000).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[p.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; return smooth(p.P[ix], F, it, a, **o)[inv]
def wrapped(p, mids):
    """a roll of something, its outside outwards: mids: the line down its middle"""
    t = cKDTree(np.array(mids)); c = p.P[p.F].mean(1); return p if (fnormals(p.P, p.F) * (c - t.data[t.query(c)[1]])).sum() > 0 else p.copy(F=p.F[:, ::-1], ch=None if p.ch is None else p.ch[:, ::-1])
class Watcher(civil.Civil):
    # ---- what they've got on
    def outfit(s):
        o = s.o; s.k = k = (s.Vt[:, 1].max() - s.Vt[:, 1].min()) / 17.6; s.maps = {}; L = []; c = o['coat']; w = o.get('legwear', 'trousers')
        n, isles = SUITS[w] if w in SUITS else ('female_sportsuit01', dict(legs=[4, 5])); su, P = s.cloth(f'clothes/{n}/{n}.mhclo'); T, U, ch, I = charted(P, su.F, su.FT, su.VT); s.maps[w] = f'{X}/clothes/{n}/{n}'
        s.legs = tidy(Part('legs', P, T, U, ch, f'{w}-legs', 1, .8), np.isin(I, list(isles['legs']))); s.legs.dye = 'legs'; s.waist = np.sort(s.legs.P[:, 1])[-20:].mean() - .18
        if o.get('loose', .5) > 0: s.o.setdefault('loose', .5); nm = s.legs.name; s.legs.name = 'trousers'; s.loosen(); s.legs.name = nm
        n = o['shoes']; sh, Q = s.cloth(f'clothes/{n}/{n}.mhclo'); T, U, ch, I = charted(Q, sh.F, sh.FT, sh.VT); s.maps['shoe'] = f'{X}/clothes/{n}/{n}'; s.boots = tidy(Part('shoes', Q, T, U, ch, 'shoe', 1, 1.15), Q[T].mean(1)[:, 1] < s.J['foot.L'][0][1] + .50 * k); s.boots.dye = 'shoes'
        s.coat = s.garment(c); hem_ = s.hemy + .35 * k; m = s.legs.P[s.legs.F].mean(1)[:, 1] < hem_; s.legs = tidy(s.legs, m); s.legs.dye = 'legs'; L = [s.coat, *s.extra, s.legs, s.boots]; return L
    def garment(s, c):
        """a coat or a top out of the project's long-sleeved one: its creases smoothed off, filled out as thick as it is, its hem let down, a collar stood up or a hood lying at the back"""
        k = s.k; J = s.J; n = 'male_casualsuit02'; su, P = s.cloth(f'clothes/{n}/{n}.mhclo'); T, U, ch, I = charted(P, su.F, su.FT, su.VT); s.maps['coat'] = f'{X}/clothes/{n}/{n}'; q = tidy(Part('coat', P, T, U, ch, 'coat', 1, .9), np.isin(I, [2, 3, 4, 5])); q = subdiv(q); q.P = smooth(q.P, q.F, c.get('ease', 8), .5, back=.3)
        sh, el, wr = (J[b][0] for b in ('upperarm01.L', 'lowerarm01.L', 'wrist.L')); X_ = np.abs(q.P[:, 0]); arm = step(X_, sh[0] + .05 * k, sh[0] + .75 * k); cuff = step(X_, wr[0] - .10 * k, wr[0] - .75 * k); nk = J['neck01'][0]
        dn = np.linalg.norm((q.P - nk) * [1, 1, 1], axis=1) / k; neck = step(dn, 1.15, 2.3); t = c.get('puff', .12) * ((1 - arm) * neck + arm * c.get('sleeve', .85) * (.30 + .70 * cuff)); pit = np.exp(-(((X_ - sh[0] - .1 * k) / (.55 * k)) ** 2 + ((q.P[:, 1] - sh[1] + .85 * k) / (.6 * k)) ** 2)); t = t * (1 - .45 * pit)
        N = normals(q.P, q.F); q.P = q.P + N * (t * k)[:, None]; q.P = smooth(q.P, q.F, 3, .5)
        # (in at the waist it hangs straight instead: a coat's no second skin)
        y0, y1 = s.J['upperleg01.L'][0][1] + .6 * k, sh[1] - 1.6 * k; cz = (J['spine03'][0][2] + J['upperleg01.L'][0][2]) / 2 + .15 * k; ang = np.arctan2(q.P[:, 0], q.P[:, 2] - cz); b = arm < .02; r = np.hypot(q.P[:, 0], q.P[:, 2] - cz); nb = 48; ia = ((ang + np.pi) / (2 * np.pi) * nb).astype(int) % nb; mx = np.zeros(nb)
        for i in range(nb): m = b & (ia == i) & (q.P[:, 1] < y1); mx[i] = r[m].max() if m.any() else 0
        mx = np.maximum(mx, np.roll(mx, 1) * .97); mx = np.maximum(mx, np.roll(mx, -1) * .97); mx = .5 * mx + .25 * (np.roll(mx, 1) + np.roll(mx, -1)); tgt = np.interp((ang + np.pi) / (2 * np.pi) * nb - .5, np.arange(-1, nb + 1), np.r_[mx[-1], mx, mx[0]]); w = c.get('hang', .6) * b * step(q.P[:, 1], y1 + .9 * k, y1 - .4 * k); f = 1 + w * np.maximum(0, tgt / np.maximum(.1, r) - 1); q.P[:, 0] *= f; q.P[:, 2] = cz + (q.P[:, 2] - cz) * f; s.cz = cz
        L = sorted(loops(q.F), key=lambda l: q.P[l][:, 1].mean()); hem, top = np.array(L[0]), np.array(L[-1]); s.extra = []; cuffs = [l for l in L[1:-1] if len(l) > 8]
        # the hem let down: as far out as whatever's under it, never in
        H = q.P[hem]; c0 = np.array([0, 0, cz]); th = np.arctan2(H[:, 0], H[:, 2] - cz); r0 = np.hypot(H[:, 0], H[:, 2] - cz); drop = c.get('drop', .5) * k; nr = max(3, int(round(drop / (.22 * k)))); RW = [H]; rr = r0; yb = H[:, 1].mean()
        body = np.concatenate([s.legs.P, s.Vt[np.unique(s.F)]]); body = body[np.abs(body[:, 0]) < 3.2 * k]
        for i in range(1, nr + 1):
            v = i / nr; y = H[:, 1] + (yb - drop - H[:, 1]) * v; yy = y.mean(); B = body[np.abs(body[:, 1] - yy) < .22 * k]; d = np.stack([np.sin(th), np.cos(th)], 1); sup = (d @ np.stack([B[:, 0], B[:, 2] - cz])).max(1); sup = .5 * sup + .25 * (np.roll(sup, 2) + np.roll(sup, -2)); rr = np.maximum(rr * (1 + c.get('flare', .004)), sup * .97 + .10 * k); rr = .6 * rr + .2 * (np.roll(rr, 1) + np.roll(rr, -1)); RW.append(np.stack([np.sin(th) * rr, y, cz + np.cos(th) * rr], 1))
        pin = c.get('pinch', .0); e = RW[-1]; rr_ = np.hypot(e[:, 0], e[:, 2] - cz); mk = lambda a, dy: np.stack([np.sin(th) * (rr_ - a * k), e[:, 1] + dy * k, cz + np.cos(th) * (rr_ - a * k)], 1)
        if pin: RW[-1] = mk(pin * .5, 0); RW.append(mk(pin, -.14)); e = RW[-1]; rr_ = np.hypot(e[:, 0], e[:, 2] - cz)
        RW += [mk(.07, -.05), mk(.16, .02), mk(.20, .45)]; s.hemy = e[:, 1].mean(); sk = rows('coat', RW, 'coat', 1, .9); sk = outward(sk, np.array([0, yb - drop / 2, cz])); q.uv = None; parts = [q, sk]
        # the collar
        kind = c.get('collar', 'stand'); Q = q.P[top]; cn = Q.mean(0); a = np.arctan2(Q[:, 0] - cn[0], Q[:, 2] - cn[2]); rc = np.hypot(Q[:, 0] - cn[0], Q[:, 2] - cn[2]); back = (1 - np.cos(a)) / 2; dirn = np.stack([np.sin(a), 0 * a, np.cos(a)], 1)
        if kind in ('stand', 'hood'): hgt = (c.get('high', .48) * (.55 + .45 * back)) * k; lean = c.get('lean', .10) * k; up = lambda v, o: cn + dirn * (rc + o)[:, None] * [1, 0, 1] + np.stack([0 * a, Q[:, 1] - cn[1] + hgt * v, 0 * a + .0], 1); R_ = [Q, up(.25, .08 * k + 0 * a), up(.6, .07 * k + lean * back), up(.92, .05 * k + lean * back), up(1.0, -.02 * k + lean * back), up(.95, -.09 * k + lean * back), up(.5, -.10 * k + .5 * lean * back), up(.0, -.06 * k + 0 * a)]
        else: R_ = [Q, Q + dirn * -.03 * k + [0, .10 * k, 0], Q - dirn * .10 * k + [0, .08 * k, 0], Q - dirn * .12 * k - [0, .10 * k, 0]]      # (a plain ribbed neck)
        cl = outward(rows('coat', R_, 'coat', 1, 1.0), cn); parts.append(cl); s.neckring = (cn, a, rc, kind)
        for l in cuffs:      # (the cuffs, gathered in: a rib that holds the wrist)
            l = np.array(l); Q = q.P[l]; cc = Q.mean(0); sg = np.sign(cc[0]); R_ = [Q] + [cc + (Q - cc) * [1, a_, a_] + [sg * x * k, 0, 0] for x, a_ in ((.06, .98), (.13, .86), (.34, .84), (.40, .78), (.20, .70))]; parts.append(outward(rows('coat', R_, 'coat', 1, .9), cc))
        for i_, z_ in enumerate(parts): z_.uv = None; z_.at = dict(bit=np.full(len(z_.P), 0. if i_ < 2 else 1. if z_ is cl else 2.))
        g = join('coat', parts, 'coat'); g.dye = 'coat'; pc = g.at['bit']; g.P, g.at = s.quilt(g, c, sh, wr); s.cc = c; g = s.blocked(g, c, pc)
        if kind == 'hood' or c.get('hood'): s.hood(c)
        return g
    def blocked(s, g, c, pc):
        """cloth of two colours: cut along the line between them, so the line stays straight however few triangles are left; the top one stands a little proud, over the other's edge
        pc: 0 the body and sleeves, 1 the collar, 2 the cuffs. kit: 1 the first dye, 0 the second; rim: how far in from its edge the top one is"""
        k = s.k; J = s.J; p = g.P; kind = c.get('kind'); b = c.get('blocks'); sh = J['upperarm01.L'][0]; el, sh_, y, ax = J['lowerarm01.L'][0][0] / k, sh[0] / k, (p[:, 1] - s.hemy) / k, np.abs(p[:, 0]) / k; dn = np.linalg.norm(p - J['neck01'][0], axis=1) / k; sl = g.at['sl']; low = lambda *v: np.min(np.broadcast_arrays(*v), 0); any_ = lambda *v: np.max(np.broadcast_arrays(*v), 0)
        if kind == 'bib': d, up, top, rest = low(sh_ - .10 - ax, y - .55, dn - 1.28), .060, 1, (-1, -1)
        elif kind == 'shirt': d, up, top, rest = low(el - .75 - ax, y - .42, dn - 1.15), .035, 1, (-1, -1)
        elif kind == 'wax': d, up, top, rest = 1.42 - dn, .030, 0, (1, -1)
        elif kind == 'hivis': bd, ar = (.5 - sl) * .6, (sl - .5) * .6; d, up, top, rest = any_(low(.20 - np.abs(y - 2.15), bd), low(.20 - np.abs(y - 3.15), bd), low(.16 - np.abs(ax - .82), bd, y - 3.15), low(.18 - np.abs(ax - el + .55), ar), low(.18 - np.abs(ax - el - .75), ar)), .035, 0, (-1, -1)
        elif b == 'yoke': d, up, top, rest = (p[:, 1] - sh[1]) / k + .92, .030, 0, (1, 1)
        else: return g
        d = np.where(pc == 1, rest[0], np.where(pc == 2, rest[1], d)); n = len(g.P); N = normals(g.P, g.F); a = g.copy(P=g.P + N * up * k); a.at = {**a.at, 'kit': np.full(n, float(top)), 'rim': d}; u = g.copy(); u.at = {**u.at, 'kit': np.full(n, 1. - top), 'rim': np.full(n, 9.)}
        a.ch = a.ch + 977.0; g = join('coat', [clip(a, d), clip(u, .05 - d)], 'coat'); g.uv = None; g.dye = 'coat'; return g
    def quilt(s, g, c, sh, wr):
        """the channels of a puffer: pillows between stitched lines, across the body and round the sleeves"""
        k = s.k; b = c.get('band'); ax = np.abs(g.P[:, 0]); w = step(ax, sh[0] + .0 * k, sh[0] + .5 * k); v = np.zeros(len(g.P))
        if not b: return g.P, dict(v=v + .5, sl=w)
        vt, va = (g.P[:, 1] - s.hemy) / (b * k), (wr[0] - ax) / (b * 1.05 * k) + .2; f = lambda v: np.abs(((v % 1) - .5) * 2); pil = lambda v: np.sqrt(np.maximum(0, 1 - f(v) ** 2.6)); h = pil(vt) * (1 - w) + pil(va) * w; near = f(vt) * (1 - w) + f(va) * w; gp = smooth(g.P, g.F, 2, .5) * 0 + normals(g.P, g.F); return g.P + gp * (c.get('deep', .11) * k * (h - .55))[:, None], dict(v=near, sl=w)
    def hood(s, c):
        """a hood lying down at the back: a thick roll of cloth round from one collarbone to the other, hanging lower behind, with (a parka) fur along its edge"""
        k = s.k; cn, a0, rc, _ = s.neckring; r0 = np.percentile(rc, 70); n, m = 41, 18; A = np.linspace(-2.25, 2.25, n); th = np.linspace(0, 2 * np.pi, m + 1)[:-1]; big = c.get('hood', 1.0) if not isinstance(c.get('hood'), bool) else 1.0; RW, FU = [], []
        ry = Rays(s.coat_(), s.coatF); 
        for a in A:      # (a: round from the middle of the back)
            b = np.cos(a / 2.45 * np.pi / 2) ** .8; d = np.array([np.sin(a), 0, -np.cos(a)]); wx, wy = (.16 + .26 * b) * k * big, (.20 + .52 * b) * k * big; mid = cn + d * (r0 + .10 * k + wx * .75) + [0, (.10 - .22 * b) * k - .22 * k * step(abs(a), 1.7, 2.25), 0]
            if abs(a) > 1.5: h = ry.near(mid); e = (mid - h[0]) @ h[1]; mid = mid + h[1] * max(0, .55 * wx - e)
            ca, sa = np.cos(th), np.sin(th); R_ = mid + d * (ca * wx * (1 + .25 * (sa < 0) * -sa * b))[:, None] + np.array([0, 1, 0]) * (sa * wy)[:, None]; RW.append(R_); e = th[3]; FU.append(mid + d * (np.cos(1.15) * wx) + np.array([0, np.sin(1.15) * wy + .02 * k, 0]))
        lump = lambda P, a: P + unit(P - P.mean(0)) * (a * k * noise(P, .55, 71, 3))[:, None]; h = rows('hood', [lump(r, .05) for r in RW], 'coat', 1, .8); h = tidy(h); h.P = eased(h, 2); h.at = dict(v=np.full(len(h.P), .5), sl=np.zeros(len(h.P))); h.at.update(dict(kit=np.zeros(len(h.P)), rim=np.full(len(h.P), 9.)) if c.get('kind') == 'shirt' else {}); h = wrapped(h, [r.mean(0) for r in RW]); h.dye = 'coat'; s.extra.append(h)
        if c.get('fur'): C_ = np.array(FU); t = roll('fur', C_, .17 * k, 9, 'fur'); t = subdiv(t); N = normals(t.P, t.F); t.P = t.P + N * (k * (.05 * noise(t.P, .10, 5, 2) + .04 * noise(t.P, .3, 6, 2)))[:, None]; t.dye = 'trim'; t.dens = .8; s.extra.append(t)
    def coat_(s): su = mh.Proxy('clothes/male_casualsuit02/male_casualsuit02.mhclo'); P = s.on(su); s.coatF = tris(su.F)[0]; return P
    def scarf(s):
        """a football scarf: once round the neck, lumpy, the two ends down the front"""
        k = s.k; o = s.o['scarf']; cn, a0, rc, _ = s.neckring; r = Rays(s.coat.P, s.coat.F); n, m = 44, 12; A = np.linspace(-np.pi, np.pi, n + 1)[:-1]; th = np.linspace(0, 2 * np.pi, m + 1)[:-1]; srt = np.argsort(a0); RW = []; y0 = cn[1] + o.get('y', .12) * k
        for a in A:
            d = np.array([np.sin(a), 0, np.cos(a)]); rr = np.interp(a, a0[srt], rc[srt], period=2 * np.pi) + .10 * k; f = (1 + np.cos(a)) / 2; wy, wx = (.30 + .07 * np.sin(a * 3 + 1)) * k * o.get('fat', 1), (.17 + .03 * np.sin(a * 5)) * k * o.get('fat', 1); mid = cn + d * (rr + wx * .55 + .20 * k * f) + [0, y0 - cn[1] + (.12 * (1 - f) - .27 * f) * k, 0]; RW.append(mid + d * (np.cos(th) * wx)[:, None] + np.array([0, 1, 0]) * (np.sin(th) * wy)[:, None])
        RW.append(RW[0]); al = np.linspace(0, 2 * np.pi * (r0 := rc.mean()) / k, n + 1); w = rows('scarf', RW, 'scarf', 1, 1.0, along=al); w = wrapped(w, [q.mean(0) for q in RW]); w.P = w.P + normals(w.P, w.F) * (.035 * k * noise(w.P, (.9, .25, .9), 12, 3))[:, None]; L = [w]
        for sd, ln, x0, tilt in ((1, o.get('long', (3.1, 2.6))[0], .34, .05), (-1, o.get('long', (3.1, 2.6))[1], -.30, -.10)):      # (the ends, lying on the coat)
            nv, nu = 20, 7; G = np.zeros((nv, nu, 3)); u = np.linspace(-1, 1, nu); wd = .36 * k * o.get('wide', 1)
            for i in range(nv):
                v = i / (nv - 1); y = y0 - .30 * k - v * ln * k; xc = (x0 + tilt * v + .05 * np.sin(v * 5 + sd)) * k; sq = .62 + .38 * min(1, v * 4)
                for j in range(nu): x = xc + u[j] * wd * sq; h = r.hit([x, y, 9], (0, 0, -1)); z = h[0][2] if h else cn[2] + 1.6 * k; G[i, j] = [x, y, z]
            z = G[:, :, 2]; z[:] = np.maximum(z, z.mean(1, keepdims=True) - .03 * k)
            for i in range(1, nv): z[i] = np.maximum(z[i], z[i - 1] - .22 * k * ln / nv * 1.1)
            z += (.165 + .03 * sd) * k + .02 * k * np.cos(u * 4.5)[None] * np.linspace(1, .4, nv)[:, None]; z += .16 * k * np.exp(-np.arange(nv) / 2.2)[:, None]; th_ = .085 * k; back = G.copy(); back[:, :, 2] -= th_; ring = [np.concatenate([G[i], back[i, ::-1]]) for i in range(nv)]; e = rows('scarf', ring, 'scarf', 1, .9, along=np.linspace(0, ln, nv) + 7.3 + sd); e = outward(e, back.reshape(-1, 3).mean(0)); L.append(e); fr = []
            for j in range(9): x = -wd + 2 * wd * j / 8; b = np.array([G[-1, :, 0].mean() + x, G[-1, 0, 1], np.interp(x, u * wd, G[-1, :, 2]) - th_ / 2]); fr.append(roll('scarf', [b, b + [.02 * k * np.sin(j * 9), -.16 * k, .01 * k], b + [.04 * k * np.sin(j * 5), -.34 * k, 0]], .035 * k, 3, 'scarf', along=np.full(3, ln + 8.3 + sd)))
            L += fr
        q = join('scarf', L, 'scarf'); q.dye = 'scarf'; return q
    # ---- hats
    def edge(s, a): h = s.o['hat']; a = np.abs(a); from scipy.interpolate import PchipInterpolator as Pc; e = h.get('edge', [.66, .62, .34, .02, -.30, -.42]); return Pc([-40, 0, 40, 70, 95, 125, 180, 235], [e[1], e[0], *e[1:], e[4]])(a)
    def fuzz(s, head, thick=.10, low=.10):
        """a real beard: the jaw's own skin stood off it, thicker at the chin, ragged at its edge"""
        k = s.k; q = Part('beard', head.P, head.F, None, head.ch, 'hair', 0, 1.6); b = s.beard(q.P) / (.75 + .35 * noise(q.P, .35, 77, 2)); b = smooth(np.repeat(b[:, None], 3, 1), head.F, 5, .5)[:, 0]; N = normals(head.P, head.F); q.at = dict(b=b); q = clip(q, b - .34); d, i = cKDTree(head.P).query(q.P); b = q.at['b']; ch = np.exp(-((q.P[:, 0] / k) / .42) ** 2) * step((q.P[:, 1] - s.ey) / k, -.95, -1.25); t = (thick * step(b, .34, .85) + low * ch * step(b, .3, .7)) * k * (1 + .35 * noise(q.P, .10 * k, 41, 2)); q.P = q.P + unit(N[i] * [1, .6, 1]) * (t + .004 * k)[:, None] - [0, 1, 0] * (.5 * low * ch * k)[:, None]
        w = np.arctan2(q.P[:, 0], q.P[:, 2] - s.c[2]); q.uv = None; q.at = dict(f=np.maximum(0, b - .30) * .9, t=t / k, cx=np.cos(w), cy=np.sin(w), rr=np.full(len(w), .8), sl=(s.ey - q.P[:, 1]) / k); q.dye = 'hair'; return q
    def cap(s):
        """a flat cap: cloth over the top of the head, full at the front, where it's stitched down on a short peak"""
        from scipy.interpolate import RectBivariateSpline as RB
        h = s.o['hat']; k = s.k; a, e, R_ = s.sk; na, ne = 96, 40; A = np.linspace(-np.pi, np.pi, na + 1); E = np.radians(np.linspace(-40, 89.5, ne)); r = RB(e, np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]), np.concatenate([R_] * 3, 1), kx=2, ky=2, s=.03)(E, A); ga, ge = np.meshgrid(A, E); D = np.stack([np.cos(ge) * np.sin(ga), np.sin(ge), np.cos(ge) * np.cos(ga)], -1); dg = np.degrees(ga); y = (s.c[1] + D[..., 1] * r - s.ey) / k; f = y - s.edge(dg); fr = np.exp(-(dg / 52) ** 2); up = step(f, 0, .5); t = (.075 + .15 * up * (1 - .4 * fr) + .30 * fr * np.exp(-((f - .18) / .26) ** 2) - .07 * step(ge, .9, 1.4) + .03 * noise((s.c + D).reshape(-1, 3), .45, 91, 2).reshape(f.shape) * up) * k
        P = s.c + D * (r + t)[..., None]; q = Part('hat', P.reshape(-1, 3), sheet_f(P.shape), None, None, 'tweed_', 1, 1.0, f=f.ravel(), ga=ga.ravel()); q = clip(q, f.ravel()); q = q if (fnormals(q.P, q.F) * (q.P[q.F].mean(1) - s.c)).sum() > 0 else q.copy(F=q.F[:, ::-1]); q = welded(q); n0 = len(q.P); q = hem(q, [(-.01 * k, .06 * k), (-.16 * k, .07 * k)], only=lambda l: l[:, 1].mean() < s.c[1] + .6 * k); v = q.P - s.c; an = np.arctan2(v[:, 0], v[:, 2]); el = np.arccos(np.clip(unit(v)[:, 1], -1, 1)) * 1.02 * k; nr = (len(q.P) - n0) // 2; el[n0:] = np.tile(el[n0:n0 + nr], 2) + np.repeat([.07, .22], nr) * k; q.ch = (np.stack([np.sin(an), np.cos(an)], 1) * el[:, None] - [90, 90])[q.F]; q.uv = None; q.dye = 'hat'
        th = np.radians(np.linspace(-60, 60, 25)); rf = RB(e, a, R_, kx=1, ky=1); ys = s.ey + s.edge(np.degrees(th)) * k + .05 * k; es = np.arcsin(np.clip((ys - s.c[1]) / (1.0 * k), -.9, .9)); rr = rf.ev(es, th) * np.cos(es) + .10 * k; ln = .52 * k * np.cos(th * 1.5) ** .6; RW = []
        for u, dy in ((0, .02), (.5, .03), (.95, .0), (1.0, -.02), (.95, -.045), (.5, -.03), (0, -.04)): R2 = rr + ln * u; RW.append(np.stack([s.c[0] + np.sin(th) * R2, ys + (dy - .34 * u * np.cos(th * 1.5) * .52) * k, s.c[2] + np.cos(th) * R2], 1))
        pk = rows('peak', RW, 'tweed_', 1, 1.0, closed=False, f=np.zeros(7), ga=np.zeros(7)); pk = outward(pk, np.concatenate(RW).mean(0)); pk.name = 'hat'; pk.dye = 'hat'; return [q, pk]
    def tail(s):
        """a ponytail: gathered at the back, down between the shoulders"""
        o = s.o['hair']['tail']; k = s.k; d = unit(np.array(o.get('at', (0, .15, -1)), float)); h0 = s.skin.hit(s.c + d * 2.4 * k, -d, 2.4 * k)[0]; n = 16; u = np.linspace(0, 1, n); ln = o.get('long', 2.2) * k; C_ = h0 + np.outer(.05 + .34 * np.sin(np.minimum(1, u * 2.2) * 1.57), d) * k + np.outer(np.maximum(0, u - .08) ** 1.15 * ln, [0, -1, 0]) + np.outer(np.sin(u * 4) * .05 * k, [1, 0, 0]); C_[:, 2] = np.minimum(C_[:, 2], s.J['neck01'][0][2] - (.75 + .55 * u) * k); m = 14; t = unit(np.gradient(C_, axis=0)); x = np.array([1., 0, 0]); y = unit(np.cross(t, x)); th = np.linspace(0, 2 * np.pi, m + 1)[:-1]; R_ = o.get('r', .26) * k * (np.minimum(1, .35 + u * 3) * (1 - .75 * np.maximum(0, u - .55) / .45)); RW = [c + (x * np.cos(th)[:, None] * 1.15 + b * np.sin(th)[:, None]) * r_ * (1 + .07 * np.sin(th * 5 + i * .3))[:, None] for i, (c, b, r_) in enumerate(zip(C_, y, R_))]; z = np.repeat(u * ln / k, m + 1); w = np.tile(np.r_[th, 0] * 1.0, n); q = wrapped(rows('hair', RW, 'hair', 0, 1.3), C_); q.at = dict(f=np.ones(len(z)), t=np.full(len(z), .1), cx=np.cos(w), cy=np.sin(w), rr=np.full(len(z), .3), sl=z); q.dye = 'hair'; return q
    def hat(s):
        if s.o['hat'].get('flat'): return s.cap()
        return s.knitted()
    def knitted(s):
        """a knitted hat: a shell over the skull and the tops of the ears, a turn-up, ribs, perhaps a bobble"""
        from scipy.interpolate import RectBivariateSpline as RB
        h = s.o['hat']; k = s.k; a, e, R_ = s.sk; na, ne = 120, 46; A = np.linspace(-np.pi, np.pi, na + 1); E = np.radians(np.linspace(-58, 89.5, ne)); aa = np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]); r = RB(e, aa, np.concatenate([R_] * 3, 1), kx=2, ky=2, s=.03)(E, A); ga, ge = np.meshgrid(A, E); D = np.stack([np.cos(ge) * np.sin(ga), np.sin(ge), np.cos(ge) * np.cos(ga)], -1); dg = np.abs(np.degrees(ga)); y = (s.c[1] + D[..., 1] * r - s.ey) / k; f = y - s.edge(np.degrees(ga))
        ear = np.exp(-((dg - 98) / 24) ** 2) * np.exp(-((y + .02) / .34) ** 2) * .075; cuff = h.get('cuff', .42); turn = step(f, cuff + .05, cuff - .02) * (cuff > 0); slouch = h.get('slouch', .06) * step(y, .7, 1.5); rib = np.abs(np.sin(ga * h.get('ribs', 34) / 2)) ** .7; t = (.060 + .055 * turn + ear + slouch - .05 * step(f, .10, 0) + .030 * (rib - .5) * step(ge, 1.45, 1.1)) * k; P = s.c + D * (r + t)[..., None]
        q = Part('hat', P.reshape(-1, 3), sheet_f(P.shape), None, None, 'hat', 1, 1.0, f=f.ravel(), rib=rib.ravel(), ga=ga.ravel(), turn=turn.ravel()); q = clip(q, f.ravel()); q = q if (fnormals(q.P, q.F) * (q.P[q.F].mean(1) - s.c)).sum() > 0 else q.copy(F=q.F[:, ::-1]); q = welded(q); n0 = len(q.P); q = hem(q, [(.0, .05 * k), (-.04 * k, .12 * k), (-.20 * k, .13 * k)], only=lambda l: l[:, 1].mean() < s.c[1] + .6 * k); v = q.P - s.c; an = np.arctan2(v[:, 0], v[:, 2]); el = np.arccos(np.clip(unit(v)[:, 1], -1, 1)) * 1.02 * k; nr = (len(q.P) - n0) // 3; el[n0:] = np.tile(el[n0:n0 + nr], 3) + np.repeat([.05, .13, .30], nr) * k; q.ch = (np.stack([np.sin(an), np.cos(an)], 1) * el[:, None] - [90, 90])[q.F]; q.uv = None; q.dye = 'hat'; L = [q]
        if h.get('bobble'): rb = h['bobble'] * k; c = s.c + np.array([0, 1, -.10]) * (r[-1].mean() + .12 * k + rb * .78); T_, F_ = np.meshgrid(np.linspace(0, np.pi, 17), np.linspace(0, 2 * np.pi, 29), indexing='ij'); d = np.stack([np.sin(T_) * np.cos(F_), np.cos(T_), np.sin(T_) * np.sin(F_)], -1).reshape(-1, 3); q = Part('bobble', c + d * rb * (1 + .10 * noise(d, .28, 3, 2) + .07 * noise(d, .11, 4, 1))[:, None], sheet_f((17, 29)), None, pattern_((c + d * rb).reshape(17, 29, 3))[sheet_f((17, 29))], 'fur', 1, .7); q = tidy(q); q = outward(q, c); q.dye = 'hat2'; L.append(q)
        return L
    def eyes(s):      # (more of each ball than the workshop keeps: these ones move)
        e = mh.Proxy('eyes/high-poly/high-poly.mhclo', mh.MH); P = s.on(e); T, U, ch, L = charted(P, e.F, e.FT, e.VT); C = pieces(T, len(P))[T[:, 0]]; out = []; s.eye = {}
        for c in np.unique(C):
            m = C == c; z = P[T[m]].reshape(-1, 3)
            if U[m][:, :, 0].min() > 0.85: continue
            mid = (z.min(0) + z.max(0)) / 2; r = (z[:, 0].max() - z[:, 0].min()) / 2; mid[2] = z[:, 2].max() - r; sd = 'L' if mid[0] > 0 else 'R'; s.eye[sd] = (mid, r); q = tidy(Part('eye' + sd, P, T, None, None, 'eye', 0, 2.4), m & (P[T].mean(1)[:, 2] > mid[2] - 0.15 * r)); q.dye = 'eye'; out.append(q)
        return out
    def hairline(s, p): return person.Person.hairline(s, p) if not s.o['hair'].get('cut') else np.minimum(person.Person.hairline(s, p), (p[:, 1] - s.ey) / s.k + 1.05)
    def bob(s, low=1.15):
        from scipy.interpolate import RectBivariateSpline as RB
        a, e, Rr = s.sk; k = s.k; rb = RB(e, np.concatenate([a - 2 * np.pi, a, a + 2 * np.pi]), np.concatenate([Rr, Rr, Rr], 1), kx=1, ky=1)
        def th(A, E, f):
            A, E = np.radians(A), np.radians(E); r = rb.ev(E, A); wide = np.where(np.abs(A) > np.pi / 2, 1.08, 1.0); cyl = np.sqrt((np.sin(A) * 1.05) ** 2 + (np.cos(A) * wide) ** 2) * k; out = cyl / np.maximum(.35, np.cos(E)); y = np.sin(E) * out; inn = 1 - .20 * np.clip((-y / k - .55) / .7, 0, 1) ** 1.5; crown = r + .15 * k; b = step(y / k, .20, -.50); t = np.maximum(r + (.05 + (.20 if s.o.get('hat') else .27) * np.exp(-((np.abs(np.degrees(A)) - 98) / 26) ** 2) * np.exp(-((y / k + .15) / .5) ** 2)) * k, crown * (1 - b) + b * out * inn * .95); return (t - r) / k
        return s.hair(th, clump=.018, fade=.16, only=lambda P: np.minimum((P[..., 1] - s.ey) / k + low + .03 * np.sin(np.arctan2(P[..., 0], P[..., 2]) * 23), s.edge(np.degrees(np.arctan2(P[..., 0], P[..., 2] - s.c[2]))) + .05 - (P[..., 1] - s.ey) / k if s.o.get('hat') else 9))
def ends(P):      # (which point each is the same as: the lowest numbered within a hair, or a millimetre down the middle of the back)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    a = cKDTree(P).query_pairs(1.2e-2, output_type='ndarray'); d = np.linalg.norm(P[a[:, 0]] - P[a[:, 1]], axis=1); a = a[(d < 2e-3) | (np.abs(P[a]).max(1)[:, 0] < .02)]; _, l = cc(coo_matrix((np.ones(len(a)), (a[:, 0], a[:, 1])), shape=(len(P),) * 2), directed=False); _, i, inv = np.unique(l, return_index=True, return_inverse=True); return i, inv.ravel()
def whole3(F): return F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
def welded(q):      # (a shell's two ends, that meet down the back, made one)
    i, inv = ends(q.P); w = q.copy(F=whole3(inv[q.F])); w.P = q.P[i]; w.at = {k: v[i] for k, v in q.at.items()}; w.N = None; return w
def combed(h, n):      # (smoothed with those two ends as one: no gap opens there)
    i, inv = ends(h.P); return smooth(h.P[i], whole3(inv[h.F]), n, .5, w=step(h.at['f'][i], .02, .15))[inv]
def dressed(id, base, rig):
    o = cast.CAST[id]; p = Watcher(base, rig, o); L = p.outfit(); ey = p.eyes(); p.skull(); p.face(); head, hands = p.skinshows(); head.at = {}; hands.at = {}; head.dens = 2.6; hands.dens = 1.1; head.dye = hands.dye = 'none'; ho = o['hair']; k = p.k
    mo = tidy(Part('mouth', p.Vt, *(lambda q: (q[0], q[1], q[2]))(charted(p.Vt, p.F, p.FT, p.b.VT)), 'mouth', 0, 1.2), charted(p.Vt, p.F, p.FT, p.b.VT)[3] == 1); mo.dye = 'none'
    zf, ym = p.mouth[:, 2].max(), p.mouth[:, 1].mean(); u = np.linspace(-1, 1, 11); te = rows('teeth', [np.stack([u * .25 * k, ym + (y - .03 * u ** 2) * k, zf - (.15 + b + .17 * u ** 2) * k], 1) for y, b in ((.30, .05), (.10, .0), (-.03, .01), (-.035, .06))], 'teeth', 0, 1.2, closed=False); te = te if fnormals(te.P, te.F)[:, 2].mean() > 0 else te.copy(F=te.F[:, ::-1], ch=te.ch[:, ::-1]); te.dye = 'none'
    if o.get('gloves'): hands.P = hands.P + normals(hands.P, hands.F) * .055 * k; hands.P = smooth(hands.P, hands.F, 2, .5); hands.mat = 'glove'; hands.dye = 'gloves'; hands.ch = hands.ch; hands.piece = 1
    for q in L:      # (the trousers a little slimmer where the coat's over them, so a leg that swings doesn't come through its hem)
        if q.name == 'legs': q.P = q.P - unit(normals(q.P, q.F) * [1, 0, 1] + 1e-9) * (.15 * k * step(q.P[:, 1], p.hemy - .05 * k, p.hemy + .45 * k))[:, None]
    L = [head, mo, hands, te] + L + ey; X_ = []
    if o.get('scarf'): X_.append(p.scarf())
    if o.get('tache') is not None: t = tache(p, **o['tache']); t.dye = 'hair'; X_.append(t)
    if o.get('full'): X_.append(p.fuzz(head, **o['full']))
    if ho.get('bun'):
        for q in bun(p, **ho['bun']): q.dye = 'hair'; q.name = 'hair'; X_.append(q)
    if o.get('hat'): X_ += p.hat()
    under = (lambda P: p.edge(np.degrees(np.arctan2(P[..., 0], P[..., 2] - p.c[2]))) + .10 - (P[..., 1] - p.ey) / k) if o.get('hat') else None
    if ho.get('tail'): X_.append(p.tail())
    if ho.get('painted'): return p, L + X_ + (p.specs(o['glasses']) if o.get('glasses') else [])
    h = p.bob(ho.get('low', 1.15)) if ho.get('cut') == 'bob' else p.hair(ho['thick'], clump=ho.get('clump', .03), only=under); h.P = combed(h, 4 if ho.get('curl') else 2); h.dye = 'hair'; h.P = h.P + (normals(h.P, h.F) * (ho['rough'] * k * (noise(h.P, .20 * k, 91, 2) + .6 * noise(h.P, .11 * k, 92, 2)) * step(h.at['f'], .0, .12))[:, None] if ho.get('rough') else 0); v = h.P - p.c; an = np.arctan2(v[:, 0], v[:, 2]); el = np.arccos(np.clip(unit(v)[:, 1], -1, 1)) * 1.1 * k; h.ch = (np.stack([np.sin(an), np.cos(an)], 1) * el[:, None] + [-300, 300])[h.F]; X_.append(h)
    if o.get('glasses'):
        for q in p.specs(o['glasses']): q.dye = 'none'; X_.append(q)
    return p, L + X_
# ---- paint: pale, two dyes, folds and stitching as light and dark
PALE = .56
def crease(p, k, seed, big=.55, a=1.0): r = lambda v: 1 - np.clip(np.abs(v) * 2.2, 0, 1) ** .7; return a * (.6 * (r(noise(p, (big * k, big * .5 * k, big * k), seed, 3)) - .35) + .4 * (r(noise(p, (big * .35 * k, big * .2 * k, big * .35 * k), seed + 1, 2)) - .35))
def coat(D, P):
    c = P.cc; k = P.k; p = D.p; kind = c.get('kind', 'puffer'); v, sl = D.at['v'], D.at['sl']; g = .05 * noise(p, .9 * k, 5) + .04 * noise(p, .02 * k, 3, 1); m = np.ones(len(p)); h = np.zeros(len(p)); sh, wr = P.J['upperarm01.L'][0], P.J['wrist.L'][0]; x = p[:, 0] / k; y = (p[:, 1] - P.hemy) / k; front = (D.n[:, 2] > .2) & (np.abs(p[:, 0]) < .8 * sh[0]); L_ = 1 + g; cn = P.neckring[0]
    if c.get('band'):      # (stitched lines, and the little puckers running off them)
        s_ = step(v, .80, .99); q = noise(np.stack([np.where(sl > .5, p[:, 1] * 1.2 + p[:, 2], np.arctan2(p[:, 0], p[:, 2]) * 2 * k) / (.11 * k), v * .7, p[:, 1] / (1.4 * k)], 1), 1.0, 61, 2); L_ = L_ * (1 - .50 * step(v, .93, 1.0)) * (1 + .30 * q * step(v, .25, .95)) * (1.10 - .22 * v); h += .020 * q * step(v, .3, .9) - .03 * s_; cr = crease(p, k, 66, .5, .5)
    else: cr = crease(p, k, 66, .9, 1.0 if kind != 'knit' else .6)
    bend = np.exp(-((np.abs(p[:, 0]) - P.J['lowerarm01.L'][0][0]) / (.55 * k)) ** 2) * sl; L_ = L_ * (1 + (.20 + .30 * bend) * cr); h += .03 * cr
    if kind == 'fleece': n = noise(p, .05 * k, 31, 2); L_ = L_ * (1 + .12 * n); h += .01 * n
    rib = np.abs(np.sin((np.where(sl > .5, np.arctan2(p[:, 2] - sh[2], p[:, 1] - sh[1]) * 9, np.arctan2(p[:, 0], p[:, 2] - P.cz) * 28)))); edge_ = np.where(sl > .5, step(np.abs(p[:, 0]), wr[0] - .02 * k, wr[0] + .03 * k), step(y, .22, .17) if kind in ('hoodie', 'bomber') else 0); L_ = L_ * (1 - .28 * edge_ * (1 - rib)); m = m * (1 - edge_ * c.get('ribdye', 1))
    if c.get('zip', 1):
        z = front & (np.abs(x) < .6); e = np.exp(-(np.abs(x) / .030) ** 2) * z; fl = np.exp(-((np.abs(x) - .17) / .018) ** 2) * z; L_ = L_ * (1 - .75 * e) * (1 - .35 * fl); h += .012 * step(np.abs(x), .18, .15) * z
        for px, py in c.get('pockets', ((1.15, 1.35),)):      # (a slanting pocket each side)
            u, w = (np.abs(x) - px) + .32 * (y - py), y - py; l = np.exp(-(u / .035) ** 2) * step(np.abs(w), .62, .56) * front; L_ = L_ * (1 - .60 * l); h -= .02 * l
    if c.get('flaps'):
        for px, py, w_, h_ in c['flaps']: u, w = (np.abs(x) - px) / w_, (y - py) / h_; d = np.maximum(np.abs(u), np.abs(w)); on = front & (d < 1.05); e = np.exp(-((d - 1) / .05) ** 2) * on; fl = np.exp(-((w - .45) / .06) ** 2) * (np.abs(u) < 1) * on; L_ = L_ * (1 - .45 * np.maximum(e, fl)); h += .02 * step(d, 1.02, .96) * on
    if c.get('blocks') == 'stripe': b = step(np.abs(np.abs((np.arctan2(p[:, 1] - sh[1], p[:, 2] - sh[2]) - 1.57)) - .17), .10, .07) * sl; m = m * (1 - b)
    ax = np.abs(p[:, 0]) / k; el_, sh_ = P.J['lowerarm01.L'][0][0] / k, sh[0] / k; line = lambda d: np.exp(-(d / .030) ** 2); dn = np.linalg.norm(p - P.J['neck01'][0], axis=1) / k
    if kind == 'wax': L_ = L_ * np.where(D.at['kit'] < .5, .75 + .3 * np.abs(np.sin(ax * 60)), 1)
    if 'kit' in D.at: m = (D.at['kit'] > .5) * 1.0; r = D.at['rim']; w = .055 if kind != 'hivis' else .022; L_ = L_ * (1 - .44 * step(r, w + .01, w - .01)) * (1 - .30 * np.exp(-((r - w) / .012) ** 2)); h += .012 * step(r, w + .01, w - .01); L_ = np.where((kind == 'hivis') & (m < .5), L_ * 1.15, L_)
    return (PALE * np.clip(L_, .12, 1.7))[:, None] * np.ones(3), h * k, None, m
def rooted(D, P):      # (hair: where it starts, and where a beard thins out, it's the second dye, which is nearly the skin's)
    c, h, n = civil.curls(D, P); f = D.at.get('f'); k = P.k
    if f is None or D.name == 'tache': return c, h, n, np.ones(len(c))
    w = .30 if D.name == 'beard' else .20 if P.o['hair'].get('curl') else .09; z = noise(D.p, (.018 * k, .06 * k, .018 * k), 78, 2) * .5 + noise(D.p, .10 * k, 79, 2) * .5; A = step(f + .45 * w * z, .0, w); return mix(c, np.full((1, 3), PALE * .97), 1 - A), h * A, n, A
def shoe(D, P):      # (a sole with its line, a toe cap, eyelets and laces: sole and laces the second dye)
    k = P.k; p = D.p; y = (p[:, 1] - p[:, 1].min()) / k; L_ = 1 + .05 * noise(p, .10 * k, 5) + .03 * noise(p, .015 * k, 6, 1); m = np.ones(len(p)); h = np.zeros(len(p))
    for sg in (1, -1):
        on = p[:, 0] * sg > 0; q = p[on][:, [0, 2]]; c = q.mean(0); e = np.linalg.eigh(np.cov((q - c).T))[1][:, 1]; e = e * np.sign(e[1]); u = (p[:, [0, 2]] - c) @ e / k; v = (p[:, [0, 2]] - c) @ np.array([e[1], -e[0]]) / k; u1, u0 = np.percentile(u[on], [99.7, .3]); l = u1 - u0; t = (u - u0) / l; top = D.n[:, 1] > .15
        toe = t + .9 * v ** 2 - .80; L_ = np.where(on, L_ * (1 - .55 * np.exp(-(toe / .012) ** 2) * (y > .2)) * (1 + .10 * (toe > 0)), L_); la = on & top & (t > .44) & (t < .76); tg = np.abs(v) - .15; L_ = np.where(la, L_ * (1 - .45 * np.exp(-(tg / .016) ** 2)) * np.where(tg < 0, .78, 1), L_)
        r = (t - .44) / .32 * 5; lc = la & (np.abs(v) < .19) & (np.abs((r + np.abs(v) * .9) % 1 - .5) < .20); m = np.where(lc, 0, m); L_ = np.where(lc, 1.05, L_); h += .02 * lc; L_ = np.where(on, L_ * (1 - .40 * np.exp(-((t - .26 - .25 * y) / .010) ** 2) * (y > .25)), L_)
    so = step(y, .215, .20); m = m * (1 - so); L_ = np.where(so > .5, 1.0 + .06 * np.sign(np.sin(y * 90)), L_) * (1 - .6 * np.exp(-((y - .215) / .018) ** 2)) * np.where(y < .03, .5, 1); return (PALE * np.clip(L_, .15, 1.6))[:, None] * np.ones(3), h * k, None, m
def knit(D, P):
    k = P.k; p = D.p; ga, r = np.arctan2(p[:, 0] - P.c[0], p[:, 2] - P.c[2]), D.at['rib']; h = P.o['hat']; f = D.at['f']; st = np.abs(np.sin(f / .035 * np.pi + 1.6 * np.abs(np.sin(ga * h.get('ribs', 34))))); L_ = (.70 + .42 * r) * (.86 + .22 * st) * (1 + .05 * noise(p, .5 * k, 4)); cuff = h.get('cuff', .42); L_ = L_ * (1 - .55 * np.exp(-((f - cuff - .02) / .035) ** 2) * (cuff > 0)); m = np.ones(len(p)); q = h.get('bands')
    if q == 'cuff': m = step(f, cuff - .02, cuff + .02)
    if q == 'rings': m = 1 - (np.floor((f - cuff) / .30) % 2 == 0) * (f > cuff) * 1.0
    return (PALE * L_)[:, None] * np.ones(3), .02 * k * (r + .4 * st), None, m
def woolly(D, P):      # (fur, and a bobble's threads)
    k = P.k; n = noise(D.p, (.03 * k, .07 * k, .03 * k), 8, 3); b = noise(D.p, .16 * k, 9, 2); return (PALE * np.clip(1 + .30 * n + .16 * b, .5, 1.5))[:, None] * np.ones(3), .02 * k * n, None, np.ones(len(n))
def scarf(D, P):
    k = P.k; a = D.at['along']; w = P.o['scarf'].get('stripe', .52); m = ((a / w) % 2 < 1) * 1.0; n = noise(D.p, .022 * k, 5, 1); cr = crease(D.p, k, 21, .45, 1); r = np.abs(np.sin(a * k / .03)); return (PALE * np.clip((1 + .22 * cr + .12 * n) * (.90 + .12 * r), .2, 1.6))[:, None] * np.ones(3), .02 * k * cr + .006 * k * r, None, m
def glove(D, P): k = P.k; n = noise(D.p, .03 * k, 5, 2); cr = crease(D.p, k, 23, .25, 1); return (PALE * np.clip(1 + .18 * cr + .10 * n, .3, 1.5))[:, None] * np.ones(3), .01 * k * cr, None, np.ones(len(D.p))
def mouth(D, P):      # (dark inside, a row of teeth behind each lip, the tongue)
    k = P.k; mo = P.mouth; ym = mo[:, 1].mean(); zf = mo[:, 2].max(); d = (zf - D.p[:, 2]) / k; y = (D.p[:, 1] - ym) / k; x = D.p[:, 0] / k; c = np.repeat(np.array([[.16, .035, .03]]), len(D.p), 0) * np.clip(1.0 - .9 * d, .12, 1)[:, None]; t = step(np.abs(y - .075), .065, .045) * step(np.abs(x), .30, .24) * step(d, .36, .28) * step(d, .07, .11); gp = .75 + .25 * np.abs(np.sin(x / .105 * np.pi)) ** .3; return mix(c, np.array([.50, .46, .38]) * gp[:, None], t), 0 * d, None, np.ones(len(d))
def tweed(D, P): k = P.k; n = noise(D.p, .02 * k, 5, 1); u = np.abs(np.sin(D.p[:, 0] / (.05 * k) + D.p[:, 1] / (.05 * k))) * np.abs(np.sin(D.p[:, 2] / (.05 * k) - D.p[:, 1] / (.05 * k))); f = D.at['f']; return (PALE * np.clip(.86 + .22 * n + .25 * u, .3, 1.5))[:, None] * np.ones(3), .008 * k * n, None, np.clip(.5 + .16 * noise(D.p, .03 * k, 8, 2) + .10 * np.sign(np.sin(D.p[:, 0] / (.10 * k) * np.pi)), 0, 1)
def teeth(D, P): x = D.p[:, 0] / P.k; g = np.abs(np.sin(x / .085 * np.pi + 1.57)) ** .35; return np.array([.60, .55, .45]) * (.55 + .45 * g)[:, None], 0 * x, None, np.ones(len(x))
make.PAINT.update(hair=rooted, shoe=shoe, teeth=teeth, coat=coat, hat=knit, fur=woolly, scarf=scarf, glove=glove, mouth=mouth, tweed_=tweed)
# ---- bones: each point's share of each, from the skin under it; the shoulders and elbows with one more that turns half way, so a bent arm keeps its width
def weights(P, L, D):
    n = P.rig.names; G = np.zeros((len(n), len(BONES)))
    for i, b in enumerate(n): G[i, BI[boneof(b)]] = 1
    ix = np.unique(P.F); W = (P.W @ G)[ix]; V = P.Vt[ix]; k = P.k; out = []; side = lambda a: np.where(np.array([b.endswith(a) for b in BONES]))[0]
    for p in L:
        q = p.P
        if p.name in ('hat', 'bobble', 'hair', 'tache', 'beard', 'specs', 'mouth', 'teeth', 'eyeL', 'eyeR'): w = np.zeros((len(q), len(BONES))); w[:, BI[p.name if p.name[:3] == 'eye' else 'head']] = 1; out.append(w); continue
        near = p.name in ('head', 'hands'); arm = np.abs(q[:, 0]) > P.J['upperarm01.L'][0][0] + .3 * k; d, i = cKDTree(V).query(q, 3 if near else 8); f = 1 / np.maximum(1e-4, d) ** 2; w = np.einsum('ij,ijk->ik', f, W[i]); w /= w.sum(1, keepdims=True)
        if not near: _, ii, inv = np.unique(np.round(q * 200).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); Fw = inv[p.F]; Fw = Fw[(Fw[:, 0] != Fw[:, 1]) & (Fw[:, 1] != Fw[:, 2]) & (Fw[:, 0] != Fw[:, 2])]; w = smooth(w[ii], Fw, 6 if p.name == 'coat' else 3, .5)[inv]
        if p.name in ('scarf', 'hood', 'fur'): z = np.zeros_like(w); nk = .35 * step((q[:, 1] - P.neckring[0][1]) / k, -.3, .4) * (p.name == 'scarf'); z[:, BI['chest']] = 1 - nk; z[:, BI['neck']] = nk; lo = step((P.neckring[0][1] - q[:, 1]) / k, 2.0, 3.6); z[:, BI['chest']] -= lo * (1 - nk); z[:, BI['spine']] += lo * (1 - nk); w = z
        if p.name == 'coat':      # (the skirt of it: with the hips, and each side half with its own leg)
            t = step(q[:, 1], P.J['upperleg01.L'][0][1] + .9 * k, P.J['upperleg01.L'][0][1] - .9 * k) * ~arm; leg = .42 * step(q[:, 1], P.J['upperleg01.L'][0][1] + .3 * k, P.J['upperleg01.L'][0][1] - 2.2 * k); r_ = step(q[:, 0] / k, -.9, .9); z = np.zeros_like(w); z[:, BI['hips']] = 1 - leg; z[:, BI['thighL']] = leg * r_; z[:, BI['thighR']] = leg * (1 - r_); w = w * (1 - t)[:, None] + z * t[:, None]
        if p.name == 'shoes': z = np.zeros_like(w); z[:, BI['footL']] = q[:, 0] > 0; z[:, BI['footR']] = q[:, 0] <= 0; up = step((q[:, 1] - P.J['foot.L'][0][1]) / k, .05, .5) * .6; w = z * (1 - up)[:, None]; w[:, BI['shinL']] += up * (q[:, 0] > 0); w[:, BI['shinR']] += up * (q[:, 0] <= 0)
        out.append(w)
    w = np.concatenate(out); w /= w.sum(1, keepdims=True)
    for s in 'LR':      # a part of two bones becomes the half-way one's: none of it on a straight arm
        for a, b, h in (('clav', 'uarm', 'sho'), ('uarm', 'farm', 'elb')): a, b, h = BI[a + s], BI[b + s], BI[h + s]; x = np.minimum(w[:, a] + (w[:, BI['chest']] if h in (BI['shoL'], BI['shoR']) else 0), w[:, b]); m = 2 * x; w[:, b] -= x; t = np.minimum(x, w[:, a]); w[:, a] -= t; w[:, BI['chest']] -= x - t; w[:, h] += m
    return np.clip(w, 0, 1)
CLAV, ARM = np.radians(15), np.radians(50)
def swing(P, s, q, tc, ta):
    """a place let down with the shoulder (tc of it) and then the arm (ta of it)"""
    sg = 1 if s == 'L' else -1; rot = lambda q, o, a: np.stack([o[0] + np.cos(a) * (q[..., 0] - o[0]) - np.sin(a) * (q[..., 1] - o[1]), o[1] + np.sin(a) * (q[..., 0] - o[0]) + np.cos(a) * (q[..., 1] - o[1]), q[..., 2]], -1)
    c, u = P.J['clavicle.' + s][0], P.J['upperarm01.' + s][0]; u2 = rot(u, c, -sg * CLAV); q1 = rot(q, c, -sg * CLAV * tc); o = np.where(np.asarray(tc)[..., None] > .5, 1.0, 1.0) * u2; return np.stack([o[..., 0] + np.cos(-sg * ARM * ta) * (q1[..., 0] - o[..., 0]) - np.sin(-sg * ARM * ta) * (q1[..., 1] - o[..., 1]), o[..., 1] + np.sin(-sg * ARM * ta) * (q1[..., 0] - o[..., 0]) + np.cos(-sg * ARM * ta) * (q1[..., 1] - o[..., 1]), q1[..., 2]], -1)
def hang(P, V, w):
    """the arms let down to where they mostly are, each point turned about the shoulder by as much as it's the arm's: the shoulder stays round"""
    Q = V.copy()
    for s in 'LR': t = sum(w[:, BI[b + s]] for b in ('uarm', 'farm', 'hand', 'fa', 'fb', 'th', 'elb')) + .5 * w[:, BI['sho' + s]]; tc = np.clip(t + w[:, BI['clav' + s]] + .5 * w[:, BI['sho' + s]], 0, 1); on = tc > 1e-4; Q[on] = swing(P, s, V[on], tc[on], t[on])
    return Q
def faces(P, head, L):
    """the face's three movements, as how far each point goes: eyes shut, a shout, a grin"""
    def go(d):
        V = P.V.copy()
        for n, w in d.items(): i, q = mh.target(n); V[i] += q * w
        return P.grow(mh.apply(V, P.W, P.M)) - P.grow(mh.apply(P.V, P.W, P.M))
    U = 'expression/units/caucasian/'; U = U if os.path.exists(f'{mh.MH}/targets/{U}mouth-open.target') else 'expression/units/'; C = P.o.get('face', {}); blink = go({U + 'eye-left-closure': C.get('blink', 1), U + 'eye-right-closure': C.get('blink', 1)}); shout = go({U + 'mouth-open': .68, U + 'eyebrows-left-up': .35, U + 'eyebrows-right-up': .35, U + 'mouth-part-later': .12}); grin = go({U + 'mouth-corner-puller': .9, U + 'mouth-retraction': .35, U + 'mouth-upward-retraction': .25, U + 'eye-left-slit': .35, U + 'eye-right-slit': .35}); t = cKDTree(P.Vt); out = []
    for p in L:
        if p.name not in ('head', 'mouth', 'tache', 'beard'): out.append(np.zeros((len(p.P), 9))); continue
        d, i = t.query(p.P); out.append(np.concatenate([m[i] for m in (blink, shout, grin)], 1) * (1 if p.name != 'tache' else [0, 0, 0, .3, .3, .3, 1, 1, 1]))
    return np.concatenate(out)
def main(id, out, size=1024, ao=True):
    t0 = time.time(); base, rig = mh.Base(), mh.Rig(); P, L = dressed(id, base, rig); print('built', round(time.time() - t0, 1), {p.name: len(p.F) for p in L}); key = hashlib.md5(b''.join(np.round(p.P * 1e3).astype('i4').tobytes() + p.F.astype('i4').tobytes() + (b'' if p.ch is None else np.round(p.ch * 100).astype('i4').tobytes()) + str((p.dens, p.name)).encode() for p in L) + str(size).encode()).hexdigest(); cf = f'{out}/{id}.cache.npz'; C = dict(np.load(cf)) if os.path.exists(cf) else {}
    if str(C.get('key')) != key: atlas.layout(L, size); C = dict(key=key, u=np.concatenate([p.u for p in L])); print('laid out', round(time.time() - t0, 1))
    i = 0
    for p in L: p.u = C['u'][i:i + len(p.F)]; i += len(p.F)
    D = Dots(L, size); D.sT, D.sB = D.frame(D.S)
    if ao and 'ao' not in C: C['ao'] = D.shade().astype('f2'); print('shaded', round(time.time() - t0, 1))
    np.savez(cf, **C); sh = C['ao'].astype(float) if 'ao' in C else np.ones(len(D.t)); col = np.zeros((len(D.t), 3)); H = np.zeros(len(D.t)); E = D.n.copy(); A = np.ones(len(D.t))
    for i, p in enumerate(L):
        q = make.dots_of(D, i, p)
        if not len(q.m): continue
        P.dotuv = q.s; hc = P.o['hair']['col']; P.o['hair']['col'] = tuple(P.o['dyes']['hair'][0]) if p.mat == 'skin' else hc; r = make.PAINT[p.mat](q, P); P.o['hair']['col'] = hc; col[q.m] = r[0]; H[q.m] = r[1]
        if r[2] is not None: E[q.m] = r[2]
        if len(r) > 3: A[q.m] = r[3]
    a = np.clip(sh, 0, 1); a = np.where(np.isin(D.part, [i for i, p in enumerate(L) if p.name == 'teeth']), .52, a); sk = np.isin(D.part, [i for i, p in enumerate(L) if p.mat == 'skin']); g = (.34 + .66 * np.clip(a / .9, 0, 1)); t = np.where(sk[:, None], np.stack([g ** .72, g, g ** 1.05], 1), g[:, None]); col = col * t; N = D.bumps(H, E); G = lambda v: D.spread(D.grid(v)); ci, ni, ai = G(srgb(col)), G(N), G(np.repeat(A[:, None], 3, 1))
    im = np.concatenate([np.clip(ci, 0, 1), np.clip(ai[:, :, :1], 0, 1)], 2); Image.fromarray((im * 255 + .5).astype('u1'), 'RGBA').save(f'{out}/{id}.col.png'); Image.fromarray(((ni * .5 + .5) * 255 + .5).astype('u1')).save(f'{out}/{id}.nrm.png')
    w = weights(P, L, D); V = D.P; Q = hang(P, V, w); M = faces(P, L[0], L); lo = Q[:, 1].min(); z0 = P.J['foot.L'][0][2] + .55 * P.k; m = lambda q: (np.asarray(q) - [0, lo, z0]) * .1; part = D.R; dye = np.array([DYE.get(getattr(p, 'dye', 'none'), 0) if getattr(p, 'dye', '') != 'hat2' else 11 for p in L])
    J = {}; one = lambda b, e=0: P.J[b][e]
    for b, n in (('hips', 'spine05'), ('spine', 'spine04'), ('chest', 'spine02'), ('neck', 'neck01'), ('head', 'head')): J[b] = one(n)
    J['hips'] = (one('upperleg01.L') + one('upperleg01.R')) / 2
    for s in 'LR':
        for b, n, e in (('clav', 'clavicle.', 0), ('uarm', 'upperarm01.', 0), ('farm', 'lowerarm01.', 0), ('hand', 'wrist.', 0), ('fa', 'finger3-1.', 0), ('fb', 'finger3-2.', 0), ('th', 'finger1-1.', 0), ('thigh', 'upperleg01.', 0), ('shin', 'lowerleg01.', 0), ('foot', 'foot.', 0)): J[b + s] = one(n + s, e)
        J['tip' + s] = one('finger3-3.' + s, 1); J['eye' + s] = P.eye[s][0]; J['palm' + s] = (one('finger3-1.' + s) + one('wrist.' + s)) / 2
    for s in 'LR':
        for b in ('uarm', 'farm', 'hand', 'fa', 'fb', 'th', 'tip', 'palm'): J[b + s] = swing(P, s, J[b + s], np.float64(1), np.float64(0 if b == 'uarm' else 1))
    Jm = {b: [round(float(x), 4) for x in m(v)] for b, v in J.items()}; face = dict(mouth=[round(float(x), 4) for x in m([0, P.mouth[:, 1].mean(), P.mouth[:, 2].max()])], chin=0, top=round(float(m(Q)[:, 1].max()), 3), eyer=round(float(P.eye['L'][1] * .1), 4))
    np.savez(f'{out}/{id}.npz', P=m(Q), T=m(V), F=D.F, U=D.U, part=D.R, w=w, morph=M * .1, dye=dye, own=owner(D, dye), names=[p.name for p in L], J=json.dumps(dict(J=Jm, face=face, h=P.o['h'], eye=P.ey))); print('painted', round(time.time() - t0, 1), 'points', len(V), 'triangles', len(D.F)); look(id, out)
def owner(D, dye):
    """which dye each dot of the picture is for"""
    from scipy import ndimage as nd
    g = np.full((D.size, D.size), -1, int); g[D.r, D.c] = dye[D.part]; ix = nd.distance_transform_edt(g < 0, return_distances=False, return_indices=True); return g[ix[0], ix[1]].astype('u1')
def look(id, out, name=''):
    z = np.load(f'{out}/{id}.npz'); im = np.asarray(Image.open(f'{out}/{id}.col.png')).astype('f4') / 255; n = np.asarray(Image.open(f'{out}/{id}.nrm.png')).astype('f4') / 255 * 2 - 1; P, F, U = z['P'] * 10, z['F'], z['U']; c = lin(im[:, :, :3]); S = c.shape[0]; o = cast.CAST[id]; dy = z['dye']; names = z['names']; who = np.zeros((S, S), int) - 1; J = json.loads(str(z['J'])); pt = z['part'] if len(z['part']) == len(F) else None
    D2 = {DYE[k_] if k_ in DYE else 11: v for k_, v in o['dyes'].items()}; who = z['own']
    for d, (a, b) in D2.items(): m = who == d; k_ = im[:, :, 3:][m]; c[m] = c[m] / .56 * .9 * (np.asarray(a, float) * k_ + np.asarray(b, float) * (1 - k_))
    y = J['J']['eyeL'][1] * 10; zc = J['J']['head'][2] * 10; top = J['face']['top'] * 10; q = (640, 960); w = (640, 640); sh = lambda P_, at, frm, h, s_: peek.draw(P_, F, U, c, n, at=at, frm=frm, h=h, size=s_, ss=1, cull=False); mid = [0, top / 2, 0]; M = z['morph'] * 10
    L = [sh(P, mid, f, top * 1.06, q) for f in ([0, .05, 1], [-.9, .1, 1], [.3, .05, -1])] + [sh(P, [0, y - .1, zc], f, 4.2, w) for f in ([0, 0, 1], [.75, .05, 1], [-1, 0, .1])] + [sh(P + M[:, 0:3], [0, y - .3, zc], [0, 0, 1], 3.2, w), sh(P + M[:, 3:6], [0, y - .3, zc], [.3, 0, 1], 3.2, w), sh(P + M[:, 6:9], [0, y - .3, zc], [-.3, 0, 1], 3.2, w)]
    W = 640 * 3; s = Image.new('RGB', (W, 960 + 1280))
    for i, g in enumerate(L): s.paste(g, (i % 3 * 640, 0 if i < 3 else 960 + (i // 3 - 1) * 640))
    s.save(f'{out}/{id}{name}.jpg', quality=88)
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x[0] != '-']; look(a[0], a[1]) if '-l' in sys.argv else main(a[0], a[1], int(a[2]) if len(a) > 2 else 1024, '-n' not in sys.argv)
