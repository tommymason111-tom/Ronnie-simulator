# THEIR CLOTHES: cut off the original model (one skin, clothes and all) along the clothes' own edges, by colour, at the size they are; what was hidden
# (the top of the shorts under the shirt) made; then hung on the standing body once, by a small cloth simulation, as the arms come down.
import numpy as np, skin
from whole import *
def chroma(m, pic):
    """how warm each point is: about .35 for skin, 0 for grey and white, below 0 for blue"""
    c = SRGB(np.clip(colours(m, pic), 0, 1)); return (c[:, 0] - c[:, 2]) / np.maximum(c.max(1), .05), c
def islands(m, on, least=60):
    """a choice of faces without its specks: small patches either way go with what's round them"""
    for _ in range(2):
        for v in (True, False):
            i = np.where(on == v)[0]
            if not len(i): continue
            l = skin.pieces(len(m['P']), m['F'][i])[m['F'][i][:, 0]]; c = np.bincount(l); on[i[c[l] < least]] = not v
    return on
def original_clothes(C, root, pic):
    """{name: mesh} off the original, nothing moved: shirt, shorts, socks, shoes (each a list of pieces)"""
    _, m, _ = original(f"{root}/assets/squad/{C['who']}.glb"); m['uv'] = m['uv'] * pic.grow; m['W'] = np.zeros((len(m['P']), len(BN))); return CUT[C['who']](m, pic)
def cut_at(m, zone, f, soft=2):
    """the mesh split where f passes 0 within the zone (by point), and f at every point"""
    L = lap(len(f), m['F'])
    for _ in range(soft): f = f + .5 * (L @ f)
    m, f = split(m, np.where(zone(m['P']), f, np.sign(f) + (f == 0)), .12); return m, f
def cut_ronnie(m, pic):
    w = lambda m: chroma(m, pic)[0]; mid = lambda m: m['P'][m['F']].mean(1); out = {}
    m, _ = cut_at(m, lambda P: np.abs(P[:, 0]) > .33, w(m) - .09); m, _ = cut_at(m, lambda P: (P[:, 1] > .82) & (P[:, 1] < .90), w(m) + .085, 1); m, _ = cut_at(m, lambda P: (P[:, 1] > .49) & (P[:, 1] < .60), w(m) - .16); m, _ = cut_at(m, lambda P: (P[:, 1] > .19) & (P[:, 1] < .27), w(m) - .14); m, _ = cut_at(m, lambda P: (P[:, 1] > .085) & (P[:, 1] < .17), w(m) - .018, 3)
    c = mid(m); t = w(m)[m['F']].mean(1); x, y = np.abs(c[:, 0]), c[:, 1]; leg = y < .62; lab = np.where(y > .87, 0, 1); lab[(y < .90) & (y > .82) & (t < -.085)] = 0; lab[(y > .82) & (y <= .90) & (t >= -.085)] = 1; lab[(x > .33) & (y > 1.1) & (t > .09)] = 9; lab[x > .47] = 9; lab[(y < .60) & (t > .16) & (y > .235)] = 9; lab[y < .52] = 9; lab[(y < .27) & (t < .14)] = 2; lab[(y < .165) & (t > .018)] = 3; lab[y < .085] = 3
    for n, k in (('shirt', 0), ('shorts', 1), ('socks', 2), ('shoes', 3)):
        on = islands(m, lab == k, 150); q = take(m, on); l = skin.pieces(len(q['P']), q['F'])[q['F'][:, 0]]; cnt = np.bincount(l); q = take(q, np.isin(l, np.argsort(-cnt)[:1 if k < 2 else 2])); q['tag'][:] = n; out[n] = q
    return out
CUT = dict(ronnie=cut_ronnie)

def unlined(m, mid, x0):
    """the turned-in lining at the sleeves' ends left out (never seen, and it would fight the sleeve as it falls)"""
    P = m['P'][m['F']]; c = P.mean(1); n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); r = c - np.c_[c[:, 0], np.full(len(c), mid[0]), np.full(len(c), mid[1])]; return biggest(take(m, ~((np.abs(c[:, 0]) > x0) & ((n * r).sum(1) < .05 * np.linalg.norm(n, axis=1) * np.linalg.norm(r, axis=1)))))
# ---- cloth
class Cloth:
    """points held at their own distances (Muller's position based dynamics), each set of lengths that share no point put right at once"""
    def __init__(s, P, F, bend=.15, squash=.6):
        s.x = P.copy(); s.v = np.zeros_like(P); E = skin.edge_count(F)[0]; D = {}
        for t in F.tolist():
            for a, b, c in ((t[0], t[1], t[2]), (t[1], t[2], t[0]), (t[2], t[0], t[1])): D.setdefault((min(a, b), max(a, b)), []).append(c)
        B = np.unique(np.array([sorted(v) for v in D.values() if len(v) == 2 and v[0] != v[1]]), axis=0); s.E = np.r_[E, B]; s.L = np.linalg.norm(P[s.E[:, 0]] - P[s.E[:, 1]], axis=1); s.k = np.r_[np.full(len(E), 1.), np.full(len(B), bend)]; s.kc = np.r_[np.full(len(E), squash), np.full(len(B), bend)]; used = [0] * len(P); c = np.zeros(len(s.E), int)
        for i, (a, b) in enumerate(s.E.tolist()):
            k = 0; u = used[a] | used[b]
            while u >> k & 1: k += 1
            c[i] = k; used[a] |= 1 << k; used[b] |= 1 << k
        s.sets = [np.where(c == k)[0] for k in range(c.max() + 1)]
    def step(s, dt, collide, move=None, iters=12, g=9.8, damp=.08, hold=None):
        x0 = s.x.copy(); s.v[:, 1] -= g * dt; x = s.x + s.v * dt
        if move is not None: x = x + move
        for it in range(iters):
            for q in s.sets:
                a, b = s.E[q].T; d = x[a] - x[b]; l = np.linalg.norm(d, axis=1); e = ((l - s.L[q]) / np.maximum(l, 1e-9) * np.where(l > s.L[q], s.k[q], s.kc[q]) / 2)[:, None] * d; x[a] -= e; x[b] += e
            if hold is not None: x[hold[0]] = hold[1]
            if it % 3 == 2 or it == iters - 1: x = collide(x, x0)
        s.v = np.clip((x - x0 - (0 if move is None else move)) / dt * (1 - damp), -1., 1.); s.x = x
class Body:
    """what cloth keeps out of: the trunk with the legs, and the arms, each point by its own direction"""
    def __init__(s, m, P, off, mu=.5):
        use = ~np.isin(m['tag'], ['fill', 'hem']); N = facing(m, P); arm = m['W'][:, ARMCOLS].sum(1) > .5; k = np.isin(np.arange(len(P)), np.unique(m['F'][use])); s.g = [(cKDTree(P[k & a]), P[k & a], N[k & a]) for a in (~arm, arm)]; s.off, s.mu, s.sleeve = off, mu, None
    def __call__(s, x, x0):
        y = x
        for j, (T, P, N) in enumerate(s.g):
            d, i = T.query(y, k=4, workers=-1); w = 1 / (d + 1e-4) ** 2; w /= w.sum(1, keepdims=True); p = (P[i] * w[..., None]).sum(1); n = unit((N[i] * w[..., None]).sum(1) + 1e-9); h = ((y - p) * n).sum(1); on = (h < s.off) & (d[:, 0] < .07); on &= True if j == 0 or s.sleeve is None else s.sleeve > .35; y = y.copy(); y[on] += n[on] * (s.off - h[on])[:, None]; t = y[on] - x0[on]; t -= (t * n[on]).sum(1, keepdims=True) * n[on]; y[on] -= s.mu * t
        return y
def tucked(P, F, s, w, room=.010):
    """the sides of a loose shirt pressed in by the arms that hang against them, the cloth round about going with them"""
    b, Q = w['m'], w['Q']; arm = b['W'][:, ARMCOLS].sum(1) > .5; N = facing(b, Q); P = P.copy(); L = lap(len(P), F)
    for _ in range(12):
        D = np.zeros(len(P))
        for q in (1, -1):
            k = np.where(arm & (Q[:, 0] * q > 0) & (N[:, 0] * q < -.25))[0]; on = np.where((P[:, 0] * q > .08) & (s < .35))[0]; d, i = cKDTree(Q[k][:, 1:]).query(P[on][:, 1:], k=6); x = np.where(d < .02, (Q[k, 0] * q)[i], 9.).min(1); D[on] = -q * np.maximum(P[on, 0] * q - (x - room), 0)
        if np.abs(D).max() < 5e-4: break
        for _ in range(14): D = D + .5 * (L @ D)
        P[:, 0] += 1.25 * D
    return P
def hang(m, w, room=.005, drop=.010, sleeve=(.020, .014), ride=.050, rings=(.075, .175), ends=(.130, .285), held=1.19, steps=110, log=print):
    """the shirt on him, its own size and shape: the front, back, collar and hem stay as they were on the original; each sleeve is turned down round the shoulder and set round the arm that's in it (loose outside and front and
    back, close between the arm and his side), and only the cloth over the shoulder and under the arm settles where it falls. Then whatever's too near him is eased out"""
    b, C, Q = w['m'], w['C'], w['Q']; arm = b['W'][:, ARMCOLS].sum(1) > .5; F = m['F']; P0 = m['P'] - [C['cx'], drop, 0]; n = len(P0); a = np.abs(P0[:, 0]); sg = np.sign(P0[:, 0]); f1 = (a > ends[1]) & (P0[:, 1] > 1.2); f0 = (a < ends[0]) | (P0[:, 1] < held); fx = np.where(f0 | f1)[0]; s = np.clip(spread(n, F, P0, fx, f1[fx, None].astype(float), 1)[:, 0], 0, 1); s = s * s * (3 - 2 * s); el = (w['T']['upperarm_l'] @ np.r_[w['J']['forearm_l'], 1])[:3]; sh = (w['T']['upperarm_l'] @ np.r_[w['J']['upperarm_l'], 1])[:3]; low = w['m0']; el, sh = el - [0, low, 0], sh - [0, low, 0]; da = unit(el - sh); ang = np.degrees(np.arctan2(-da[1], da[0])); ac = unit(np.cross(V3(0, 0, 1), da)); ac = ac * np.sign(ac[0]); az = np.cross(ac, da); x = tucked(P0, F, s, w); hang.t = x.copy()
    for q in (1, -1):
        on = np.where((P0[:, 0] * q > 0) & (s > .001))[0]; p = np.where((s[on] > .35)[:, None], P0[on], x[on]) * [q, 1, 1]; r = p - sh; g = -np.radians(ang) * s[on]; p = sh + np.c_[np.cos(g) * r[:, 0] - np.sin(g) * r[:, 1], np.sin(g) * r[:, 0] + np.cos(g) * r[:, 1], r[:, 2]]; k = p - sh; t = k @ da; u, z = k @ ac, k @ az; B = (Q[arm & (Q[:, 0] * q > 0)] * [q, 1, 1]) - sh; tb = B @ da; ub, zb = B @ ac, B @ az; st = np.arange(*rings, .015); full = s[on] > .93; box = lambda T_, c, sel: np.array([[c[sel & (np.abs(T_ - v) < .02)].min(), c[sel & (np.abs(T_ - v) < .02)].max()] if (sel & (np.abs(T_ - v) < .02)).sum() > 6 else [np.nan] * 2 for v in st]); every = np.ones(len(B), bool); ww = smooth((s[on] - .55) / .4)
        for c, e, lo_, hi_, bc in ((u, ac, room + .002, sleeve[0], ub), (z, az, sleeve[1], sleeve[1], zb)):
            cs, ca = box(t, c, full), box(tb, bc, every); ok = ~np.isnan(cs[:, 0]) & ~np.isnan(ca[:, 0]); at = lambda A_, i: np.interp(t, st[ok], A_[ok, i]); l1, h1, l2, h2 = at(cs, 0), at(cs, 1), at(ca, 0) - lo_, at(ca, 1) + hi_; new = l2 + (c - l1) / (h1 - l1) * (h2 - l2); p = p + ((new - c) * ww)[:, None] * e
        x[on] = (p - (ride * s[on])[:, None] * da) * [q, 1, 1]
    cl = Cloth(P0, F, .10, .45); cl.x = x.copy(); t = ((x * [1, 1, 1] - sh * np.c_[sg, np.ones(n), np.ones(n)]) @ da * 0 + ((np.c_[np.abs(x[:, 0]), x[:, 1:]] - sh) @ da)); hold = np.where((s < .004) | ((s > .97) & (t > .085)))[0]; body = Body(b, Q, room); body.sleeve = s
    for k in range(steps): cl.step(1 / 60, body, None, 20, g=3., damp=.4, hold=(hold, x[hold]))
    y = cl.x; L = lap(n, F); wf = np.ones(n); wf[hold] = 0
    for _ in range(8): y = y + (.5 * wf)[:, None] * (L @ y); y = y - (.52 * wf)[:, None] * (L @ y)
    W = np.zeros((n, len(BN))); W[:, 0] = s
    cap = np.clip(4 * s * (1 - s), 0, 1) * smooth((y[:, 1] - sh[1] + .04) / .05) * wf      # (the corner over the end of the shoulder eased down onto it)
    for _ in range(14): y = y + (.5 * cap)[:, None] * (L @ y)
    out = denser(dict(m, P=y, W=W), np.ones(n, bool), .016, m['tag'][0]); out = settled(out, w, .004); d = cKDTree(Q).query(out['P'])[0]; log('shirt hung: %.0f%% of it resting on him' % (100 * (d < .009).mean())); return out

# ---- what was hidden
def trimmed(m, y, side=1):
    """cut flat at height y and the other side let go (side -1: what's below is kept)"""
    m = keep_side(m, (m['P'][:, 1] - y) * side); return m
def loop_at(m, y): return max([l for l in ringloop(m) if np.abs(m['P'][l][:, 1] - y).max() < 1e-5], key=len)
def waistband(m, w, pic, y0, top, band=.036, room=.007):
    """the top of the shorts, which the shirt hid: from where they show up to his waist, drawn in to him, with a gathered band. In the shorts' own cloth"""
    m = trimmed(m, y0, -1); P = m['P']; l = loop_at(m, y0); q = P[l]; c = np.array([(q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2]); b, Q = w['m'], w['Q']; F = b['F'][(b['W'][:, ARMCOLS].sum(1) < .3)[b['F']].all(1)]; an = np.arctan2(q[:, 2] - c[1], q[:, 0] - c[0]); r0 = np.hypot(q[:, 0] - c[0], q[:, 2] - c[1]); hs = np.linspace(y0, top, int(round((top - y0) / .010)) + 1)[1:]; rows = [l]; Pn = []; n = len(P)
    def reach(y): s = section(Q, F, V3(0, y, 0), Y); a = np.arctan2(s[:, 2] - c[1], s[:, 0] - c[0]); r = np.hypot(s[:, 0] - c[0], s[:, 2] - c[1]); o = np.argsort(a); return np.interp(an, np.r_[a[o] - 2 * np.pi, a[o], a[o] + 2 * np.pi], np.tile(r[o], 3))
    lo = np.array([reach(y) for y in np.arange(y0, top + .001, .010)]).max(0)
    for k, y in enumerate(hs):
        t = smooth((y - y0) / (top - band - y0)); r = r0 * (1 - t) + (lo + room) * t; r = np.maximum(r, reach(y) + room); r = r + np.where(np.arange(len(l)) % 2, .0011, -.0011) * smooth((y - y0) / .03) + (.0022 if y > top - band else 0); Pn.append(np.c_[c[0] + np.cos(an) * r, np.full(len(l), y), c[1] + np.sin(an) * r]); rows.append(n + k * len(l) + np.arange(len(l)))
    T, R = [], []
    for k in range(len(rows) - 1):
        a, b_ = rows[k], rows[k + 1]
        for i in range(len(l)): j = (i + 1) % len(l); T += [[a[i], b_[i], b_[j]], [a[i], b_[j], a[j]]]; R += [k, k]
    T, R = np.array(T), np.array(R); P2 = np.r_[P, np.concatenate(Pn)]; f = np.cross(P2[T[:, 1]] - P2[T[:, 0]], P2[T[:, 2]] - P2[T[:, 0]]); out = P2[T].mean(1) - V3(c[0], 0, c[1]); T = T[:, [0, 2, 1]] if (f * out)[:, [0, 2]].sum() < 0 else T; col = np.median(colours(m, pic)[(P[:, 1] > y0 - .09)], 0); rim = colours(m, pic)[l]; rim = np.median(rim, 0); h = np.r_[np.full(n, y0), np.repeat(hs, len(l))]; k = (.93 - .35 * np.exp(-((h - (top - band)) / .0035) ** 2))[:, None]; t = smooth((h - y0) / .03)[:, None]; cp = (rim * (1 - t) + col * t) * k / MEAN; nt = len(T)
    o = dict(P=P2, F=np.r_[m['F'], T], uv=np.r_[m['uv'], np.zeros((nt, 3, 2))], col=np.r_[m['col'], cp[T]], W=np.r_[m['W'], np.zeros((len(P2) - n, len(BN)))], tag=np.r_[m['tag'], np.array(['shorts'] * nt, object)]); tiled(o, P2, np.arange(len(o['F'])) >= len(m['F']), pic, 3); return o
def footed(socks, M, C, pic, y=.158, long=.262):
    """each sock's foot, which the shoe hid: MakeHuman's own foot, evened as a sock evens it, joined on under the ribbing"""
    V, quads, J, W = M; F = tris(quads); out = []
    for sd, q in (('.L', 1), ('.R', -1)):
        s = take(socks, socks['P'][socks['F']][:, :, 0].mean(1) * q > 0); s = biggest(s); f = biggest(take(mesh(V, F, W=np.zeros((len(V), len(BN)))), (V[F][:, :, 1] < .30).all(1) & (V[F][:, :, 0] * q > 0).all(1))); a = J['foot' + sd][0]; t = J['foot' + sd][1] - a; f['P'] = (f['P'] - a) @ rot([0, 1, 0], np.degrees(-np.arctan2(t[0], t[2])) + 7 * q).T; L = lap(len(f['P']), f['F']); toe = smooth((f['P'][:, 2] - .05) / .06)[:, None]; low = f['P'][:, 1].min()
        for _ in range(60): f['P'] = f['P'] + (.15 + .45 * toe) * (L @ f['P'])
        z = f['P'][:, 2]; f['P'][:, 2] = (z - z.min()) * long / np.ptp(z) - .060; f['P'][:, 1] = (f['P'][:, 1] - f['P'][:, 1].min()); r = section(s['P'], s['F'], V3(0, y, 0), Y); o = (r.min(0) + r.max(0)) / 2; o[1] = y; r = section(f['P'], f['F'], V3(0, y, 0), Y); f['P'] += [o[0] - (r[:, 0].min() + r[:, 0].max()) / 2, 0, o[2] - (r[:, 2].min() + r[:, 2].max()) / 2]; f['tag'][:] = 'socks'
        b, s2, _ = attach(f, s, o, Y, np.ones(len(f['P']), bool), .07, .012, .003); la = max([l for l in ringloop(b) if np.abs(b['P'][l][:, 1] - y + .003).max() < 1e-5], key=len); lb = loop_at(s2, y); n = len(b['P']); m = join([b, s2]); c = np.median(colours(s2, pic)[s2['P'][:, 1] < y + .05], 0); m = zip_rings(m, la, lb + n, o, Y, pic.white, np.ones((len(m['P']), 3))); m['tag'][:] = 'socks'; new = np.zeros(len(m['F']), bool); new[:len(b['F'])] = 1; new[len(b['F']) + len(s2['F']):] = 1; m['col'][new] = c / MEAN; tiled(m, m['P'], new, pic, 2); w = np.clip(1 - np.abs(m['P'][:, 1] - y) / .02, 0, 1)[:, None]; L = lap(len(m['P']), m['F'])
        for _ in range(10): m['P'] = m['P'] + .5 * w * (L @ m['P'])
        out.append(m)
    return join(out)
def settled(m, w, room=.004, n=60):
    """a garment that only has to clear him: what's too near moved out, its neighbours with it"""
    body = Body(w['m'], w['Q'], room, 0.); body.sleeve = m['W'][:, 0]; P = m['P'].copy(); L = lap(len(P), m['F'])
    for _ in range(n):
        d = body(P, P) - P
        if np.linalg.norm(d, axis=1).max() < 3e-4: break
        for _ in range(6): d = d + .5 * (L @ d)
        P = P + 1.3 * d
    return dict(m, P=body(P, P))
def finish_clothes(who, O, w, M, pic, log=print):
    C = w['C']
    if who == 'ronnie':
        s = O['shorts']; P = s['P']; k = np.clip(P[:, 0] / .11, -1, 1); up = smooth((P[:, 1] - .62) / .2); s['P'] = P + np.c_[-.0048 * (1 - up) - .008 * up, np.zeros(len(P)), .012 * k * (1 - .7 * up)]; s = waistband(s, w, pic, .838, C['hip'][1] + .062); O['shorts'] = settled(s, w); O['shirt'] = hang(unlined(O['shirt'], (1.375, -.035), .31), w, log=log)
        O['socks'] = footed(O['socks'], M, C, pic)
    return O
def room(O, w):
    """how far each side of him the clothes stand off his trunk, by height: (each side, front, back) in cm"""
    b, Q = w['m'], w['Q']; F = b['F'][(b['W'][:, ARMCOLS].sum(1) < .3)[b['F']].all(1)]; o = {}
    for n, g in O.items():
        if n not in ('shirt', 'shorts', 'top', 'jeans'): continue
        for y in np.arange(.80, 1.34, .1):
            q = section(g['P'], g['F'], V3(0, y, 0), Y) if g['P'][:, 1].min() < y < g['P'][:, 1].max() else np.zeros((0, 3)); q = q[np.abs(q[:, 0]) < .27]
            if len(q): p = section(Q, F, V3(0, y, 0), Y); o[f'{n} {y:.1f}'] = [round(100 * float(v), 1) for v in ((np.ptp(q[:, 0]) - np.ptp(p[:, 0])) / 2, q[:, 2].max() - p[:, 2].max(), p[:, 2].min() - q[:, 2].min())]
    return o
