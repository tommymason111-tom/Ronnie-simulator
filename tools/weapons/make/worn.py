# FOR THE CROSSBOW, THE FLAMETHROWER AND THE MINIGUN (their *_look.py use these, over common.py's finishes): what a close look at real kit shows that soft noise doesn't
import numpy as np
import common
mm = 1e-3
def steady(c, S, who, k=0.8):
    """the big soft clouds out of a finish (common.base puts them in): a real coat's one colour, and it's handling that marks it"""
    who = np.asarray(who, bool); b = c.fbm(38, 3, 1)[who] - 0.5; md = c.fbm(210, 3, 2)[who] - 0.5; v = 1 + b * 0.36 + md * 0.20; w = 1 + (b * 0.36 + md * 0.20) * (1 - k)
    S.col[who] *= (w / v)[:, None]; S.rough[who] -= (b * 0.24 + md * 0.08) * k
def blasted(c, S, who, k=1.0):
    """bead-blasted then coated: a fine even tooth you only see where the light catches it"""
    if c.TIER: return
    who = np.asarray(who, np.float32); g = c.noise(2300, 131) * 0.6 + c.noise(1150, 132) * 0.4 - 0.5; S.hgt += who * g * 0.030 * mm * k; S.col *= (1 + who * g * 0.16 * k)[:, None]; S.rough += who * (0.04 + g * 0.10) * k
def handled(c, S, who, k=1.0, seed=140, pale=0.045):
    """carried, leant on walls, slid along shelves: short runs of fine parallel scrapes in a few places, most of it untouched"""
    who = np.asarray(who, np.float32); patch = c.ss(0.60, 0.74, c.fbm((26, 30, 20), 2, seed)); x, y, z = c.p.T; t = z + 0.35 * y
    q = np.stack([x, y - 0.35 * z, t], 1); run = c.ss(0.70, 0.84, c.noise((1500, 1500, 42), seed + 1, q)) * c.ss(0.42, 0.62, c.noise((210, 210, 60), seed + 2, q)); s = who * patch * run * k * (c.shade > 0.5)
    S.col += (s * pale)[:, None]; S.rough -= s * 0.10; S.hgt -= s * 0.008 * mm
def lens(c, S, who, axis=2):
    """coated glass: nearly black looking in, its coating's colour coming up towards the rim on one side, the barrel's dark round it"""
    w = np.asarray(who, bool)
    if not w.any(): return
    q = np.delete(c.p[w], axis, 1); lo, hi = q.min(0), q.max(0); u = (q - (lo + hi) / 2) / ((hi - lo).max() / 2); r = np.hypot(*u.T); C = S.col[w]
    k = 0.55 + 1.9 * c.ss(0.35, 0.95, r) * c.ss(-0.5, 0.9, u[:, 1] * 0.8 - u[:, 0] * 0.55) + 0.8 * c.ss(0.16, 0.02, np.hypot(u[:, 0] + 0.30, u[:, 1] - 0.34)); S.col[w] = C * (k * c.ss(1.0, 0.90, r) + 0.03)[:, None]
def groove(c, S, who, a, b, wide=0.5, deep=0.35):
    """a line cut or a joint between two parts: who, and the two coordinates' distance from it (metres), already worked out, as `a`; only where b"""
    k = np.asarray(who, np.float32) * b * c.ss(wide * mm, wide * 0.35 * mm, a); S.hgt -= k * deep * mm; S.col *= (1 - k * 0.55)[:, None]; S.rough += k * 0.2; e = np.asarray(who, np.float32) * b * c.ss(wide * 2.1 * mm, wide * 1.3 * mm, a) * (1 - k) * c.ss(0.45, 0.7, c.fbm(260, 2, 135)); S.col += (e * 0.030)[:, None]
def box2(u, v, u0, u1, v0, v1, r=0.003):
    """how far from the outline of a round-cornered box"""
    cu, cv = (u0 + u1) / 2, (v0 + v1) / 2; du, dv = np.abs(u - cu) - (u1 - u0) / 2 + r, np.abs(v - cv) - (v1 - v0) / 2 + r; return np.abs(np.hypot(np.maximum(du, 0), np.maximum(dv, 0)) + np.minimum(np.maximum(du, dv), 0) - r)
def screws(c, S, who, u, v, at, r=2.3, seed=0):
    """countersunk six-sided screws, flush: a dark ring, a bright worn head, the socket"""
    who = np.asarray(who, np.float32)
    for i, (a, b) in enumerate(at):
        du, dv = u - a, v - b; d = np.hypot(du, dv) / mm; hd = who * c.ss(r, r - 0.25, d); ring = who * c.ss(r + 0.45, r + 0.1, d) * (1 - hd); t = np.arctan2(dv, du) + i * 1.3 + seed; hx = d * np.cos((t + np.pi / 6) % (np.pi / 3) - np.pi / 6); so = who * c.ss(1.18, 0.98, hx)
        S.col[:] = c.mix(S.col, np.array([0.055, 0.056, 0.058], np.float32), hd); S.metal += (0.9 - S.metal) * hd; S.rough += (0.40 - S.rough) * hd; lip = hd * c.ss(r - 0.7, r - 0.2, d); S.col += (lip * 0.10 + hd * c.ss(1.7, 1.25, hx) * (1 - so) * 0.10)[:, None]
        S.hgt -= (ring * 0.35 + so * 0.9) * mm; S.col *= (1 - ring * 0.75 - so * 0.85)[:, None]; S.rough += so * 0.3
