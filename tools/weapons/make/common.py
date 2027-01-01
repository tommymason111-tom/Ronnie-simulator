# WHAT GUNS ARE MADE OF, and what time does to it: the same few finishes and habits for all of them (each gun's own _look.py calls these)
import ast, os, numpy as np, math
mm = 1e-3
def pieces_of(gun): return [(x[0], x[1]) for x in list_of(gun)]
def list_of(gun):
    """each piece's name, what it's made of, (nothing), what it moves with: read from the gun's own list (without needing Blender)"""
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), gun + '.py')).read(); t = ast.parse(src)
    for n in t.body:
        if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'PIECES': return [(e.elts[0].value, e.elts[2].value, None, e.elts[3].value) for e in n.value.elts]
BARE = {'anodised': ((0.50, 0.51, 0.53), 0.36), 'satin': ((0.48, 0.49, 0.51), 0.34), 'phosphate': ((0.40, 0.40, 0.41), 0.34), 'blued': ((0.42, 0.42, 0.43), 0.28), 'paint': ((0.34, 0.34, 0.35), 0.4)}
def base(c, S, table):
    """every piece its finish: colour, how shiny, its own unevenness, and its edges gone through to the metal"""
    p, e = c.p, c.edge; big = c.fbm(38, 3, 1); mid = c.fbm(210, 3, 2); tiny = c.noise(2600, 3); S.kind = np.empty(len(p), object)
    scr = c.scratches(2600 if c.TIER == 0 else 500, 2, 34, 0.10, 11) if c.TIER == 0 else np.zeros(len(p), np.float32); scr2 = c.scratches(520, 5, 60, 0.20, 12, 0.05) if c.TIER == 0 else scr; S.scr, S.scr2 = scr, scr2
    for m, (kind, hexc) in table.items():
        k = c.mat == m
        if not k.any(): continue
        S.kind[k] = kind; C = c.lin(hexc); b, md, tn, ed = big[k], mid[k], tiny[k], e[k]; v = (1 + (b - 0.5) * 0.36 + (md - 0.5) * 0.20)[:, None]
        if kind in ('anodised', 'satin'):
            col = C * v; r = (0.43 if kind == 'anodised' else 0.34) + (b - 0.5) * 0.16 + (md - 0.5) * 0.12; met = 0.0; h = 0; lo, hi = 0.30, 0.56
        elif kind == 'phosphate':
            col = C * v * np.array([1.0, 1.0, 0.985], np.float32); r = 0.60 + (md - 0.5) * 0.18 + (b - 0.5) * 0.1; met = 0.15; h = 0; lo, hi = 0.30, 0.56
        elif kind == 'moulded':
            col = C * v; r = 0.56 + (b - 0.5) * 0.14 + (md - 0.5) * 0.1; met = 0.0; h = 0; lo = hi = None
        elif kind == 'rubber':
            col = C * v; r = 0.86 + (md - 0.5) * 0.1; met = 0.0; h = 0; lo = hi = None
        elif kind in ('steel', 'brass', 'copper'):
            turn_ = c.noise((60, 60, 5200), 7)[k] if kind == 'steel' else c.noise((80, 80, 3600), 7)[k]; col = C * (1 + (b - 0.5) * 0.3 + (turn_ - 0.5) * 0.12)[:, None]; r = {'steel': 0.30, 'brass': 0.27, 'copper': 0.30}[kind] + (turn_ - 0.5) * 0.12 + (md - 0.5) * 0.22; met = 1.0; h = (turn_ - 0.5) * 0.008 * mm; lo = hi = None
            if kind == 'brass': t = c.ss(0.5, 0.8, md)[:, None]; col = col * (1 - t * np.array([0.25, 0.38, 0.55], np.float32))
        elif kind == 'coated': col = np.tile(C, (k.sum(), 1)); r = np.full(k.sum(), 0.045); met = 1.0; h = np.zeros(k.sum()); lo = hi = None
        else: raise ValueError(kind)
        S.col[k] = col; S.rough[k] = r; S.metal[k] = met; S.hgt[k] += h
        if lo is not None:      # a bright edge, patchy, and a soft paler rub either side of it
            rag = c.fbm((700, 700, 420), 3, 21)[k] - 0.5; patch = c.ss(0.30, 0.72, c.fbm(75, 2, 22)[k]); t = ed + rag * 0.34; wr = c.ss(hi, hi + 0.16, t) * (0.25 + 0.75 * patch); halo = c.ss(lo, hi, t) * (0.35 + 0.65 * patch); wear_(c, S, k, wr, halo, kind)
        elif kind in ('moulded', 'rubber'):
            rag = c.fbm(600, 3, 23)[k] - 0.5; h2 = c.ss(0.36, 0.8, ed + rag * 0.4); S.col[k] = S.col[k] * (1 + h2 * 0.55)[:, None] + (h2 * 0.008)[:, None]; S.rough[k] -= h2 * 0.10
        elif kind == 'steel': S.rough[k] -= c.ss(0.35, 0.7, ed) * 0.08; S.col[k] *= (1 + c.ss(0.35, 0.7, ed) * 0.15)[:, None]
    # scratches: pale hairlines on what's finished, scuffs on what's moulded; only where something could have reached
    open_ = c.ss(0.55, 0.9, c.shade) * c.ss(0.35, 0.65, c.fbm(28, 2, 31)); hard = np.isin(S.kind, ['anodised', 'satin', 'phosphate', 'blued', 'paint']); soft = S.kind == 'moulded'; s = np.clip(scr * 0.55 + scr2 * 0.9, 0, 1) * open_
    S.col += ((hard * s * 0.055) + soft * s * 0.022)[:, None]; S.rough -= hard * s * 0.06; S.hgt -= (hard * 0.010 + soft * 0.022) * s * mm; S.worn = np.maximum(S.worn, hard * s * 0.35)
def wear_(c, S, k, wr, halo, kind):
    C, r = BARE[kind if kind in BARE else 'anodised']; C = np.array(C, np.float32); S.col[k] = S.col[k] * (1 + halo * 0.75)[:, None] + (halo * 0.012)[:, None]; S.rough[k] -= halo * 0.07; S.col[k] = S.col[k] + (C - S.col[k]) * wr[:, None]; S.rough[k] += (r - S.rough[k]) * wr; S.metal[k] += (1 - S.metal[k]) * wr; S.worn[k] = np.maximum(S.worn[k], np.maximum(wr, halo * 0.3))
def polish(c, S, k):
    """rubbed by fingers or by another part: its edges and high spots right through, its flats smooth"""
    k = np.asarray(k, np.float32); on = k > 0.02
    if not on.any(): return
    rag = c.fbm((900, 900, 500), 3, 41)[on] - 0.5; t = c.edge[on] + rag * 0.5 + k[on] * 0.55; wr = c.ss(0.60, 0.86, t) * np.minimum(1, k[on] * 2); halo = c.ss(0.25, 0.7, t) * np.minimum(1, k[on] * 1.6); wear_(c, S, on, wr, halo, S.kind[on][0] if S.kind[on][0] in BARE else 'phosphate'); S.rough[on] -= k[on] * 0.12
def seam(c, S, who, d, where):
    """where the two halves of the mould met: a fine raised line"""
    k = who * where * c.ss(0.00036, 0.00012, d); S.hgt += k * 0.09 * mm; S.col *= (1 + k * 0.25)[:, None]
def soot(c, S, k): S.col[:] = c.mix(S.col, np.array([0.010, 0.0095, 0.009], np.float32), k * 0.82); S.rough += (0.82 - S.rough) * k * 0.8; S.metal *= 1 - k * 0.85; S.worn *= 1 - k * 0.7
def mark(c, S, m):
    a = c.decal(m); 
    if not a.any(): return
    S.hgt -= a * m.get('cut', 0) * mm
    if m.get('ink'): chip = c.ss(0.16, 0.34, c.fbm(900, 3, 51)) ; k = a * m['ink'] * (0.25 + 0.75 * chip); S.col[:] = c.mix(S.col, c.lin(m.get('col', 0xd9d6cc)), k); S.rough += (0.6 - S.rough) * k; S.metal *= 1 - k
    elif m.get('cut', 0) > 0: S.col *= (1 - a * 0.35)[:, None]
    else: S.col *= (1 + a * 0.25)[:, None]
def finish(c, S):
    """dust in the corners, darkness in the deep ones, the grease of hands"""
    up = np.clip(c.nh[:, 1], 0, 1); cr = c.ss(0.30, 0.78, c.crev + (c.fbm(420, 3, 61) - 0.5) * 0.45) * c.ss(0.12, 0.5, c.shade); glass = S.kind == 'coated'; d = np.clip(cr * 0.30 + up * c.ss(0.45, 0.8, c.fbm(160, 3, 62)) * 0.07, 0, 1) * ~glass; S.col[:] = c.mix(S.col, np.array([0.135, 0.120, 0.098], np.float32), d); S.rough += (0.88 - S.rough) * d; S.metal *= 1 - d * 0.9
    g = c.ss(0.5, 0.75, c.fbm(55, 3, 63)) * ~glass; S.rough -= g * 0.055; S.col *= (0.55 + 0.45 * c.ss(0.0, 0.45, c.shade))[:, None]; S.rough[:] = np.clip(S.rough, 0.035, 1)
