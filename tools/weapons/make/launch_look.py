# WHAT THE TWO LAUNCHERS' SURFACES SHARE: thick olive paint over black, knocked through to the metal; hand grime; mud; burnt-on soot (scotch_look.py, rpg_look.py)
import numpy as np, math
import common
mm = 1e-3
def near(c, a, r): return c.ss(r, r * 0.25, np.linalg.norm(c.p - np.array(a, np.float32), axis=1))
def lacquer(c, S, E, chips=1.0, seed=42):
    """brushed-on paint: an orange peel, sags of a darker coat, chipped at the corners to black and there to bare metal, chalky where the sun's had it"""
    S.hgt += E * (c.noise(1000, seed) - 0.5) * 0.030 * mm; S.rough += E * 0.17; t = c.fbm((480, 480, 360), 3, seed) * 0.66 + np.clip(c.edge, 0, 1) * 0.50 * (0.50 + 0.75 * c.fbm((75, 75, 60), 2, seed + 1)); lo = 0.605 - 0.03 * chips
    pat = c.ss(0.36, 0.66, c.fbm((34, 34, 26), 3, seed + 2)); t = t - (1 - pat) * 0.10      # (whole corners left alone, others gone through)
    nick = E * c.ss(0.735, 0.765, c.noise((210, 210, 150), seed + 3) * 0.72 + c.noise((900, 900, 700), seed + 4) * 0.28) * c.ss(0.50, 0.60, c.fbm((26, 26, 18), 2, seed + 5)) * min(1, chips); deep = nick * c.ss(0.5, 0.62, c.noise((420, 420, 300), seed + 8))      # (and knocks out in the open)
    chip = np.maximum(E * c.ss(lo, lo + 0.035, t), nick); core = np.maximum(E * c.ss(lo + 0.070, lo + 0.115, t) * (0.35 + 0.65 * c.fbm((300, 300, 300), 2, seed + 15)), deep * 0.8); S.col[:] = c.mix(S.col, np.array([0.021, 0.021, 0.022], np.float32), chip * 0.92); S.col[:] = c.mix(S.col, np.array([0.24, 0.24, 0.245], np.float32), core); S.metal += (1 - S.metal) * core; S.hgt -= chip * 0.055 * mm; S.rough -= chip * 0.14; S.worn[:] = np.maximum(S.worn, core)
    st = E * c.ss(0.55, 0.80, c.fbm((60, 420, 60), 4, seed + 9)) * c.ss(0.4, 0.7, c.fbm((20, 20, 12), 2, seed + 10)); S.col *= (1 - st * 0.30)[:, None]
    sc = E * np.clip(c.ss(0.80, 0.90, c.noise((1600, 1600, 14), seed + 11)) * c.ss(0.5, 0.7, c.fbm((40, 40, 30), 2, seed + 12)) + c.ss(0.82, 0.92, c.noise((90, 1900, 900), seed + 13)) * c.ss(0.52, 0.72, c.fbm((50, 50, 40), 2, seed + 14)), 0, 1); S.col[:] = c.mix(S.col, S.col * 0.45 + 0.02, sc * 0.7); S.hgt -= sc * 0.02 * mm
    fade = E * c.ss(0.42, 0.78, c.fbm((34, 34, 20), 3, seed + 6)); S.col *= (1 + fade * 0.16)[:, None]; S.rough += fade * 0.08
    wipe = E * c.ss(0.50, 0.82, c.fbm((260, 130, 30), 4, seed + 7)); S.col += (wipe * 0.012)[:, None] * np.array([1.05, 1.0, 0.86], np.float32); S.rough -= wipe * 0.08
def grime(c, S, E, k, seed=46):
    """where hands have been, and oil"""
    k = E * np.clip(k, 0, 1) * (0.25 + 0.75 * c.fbm((110, 110, 70), 4, seed)); S.col *= (1 - k * 0.45)[:, None]; S.rough -= k * 0.12
def mud(c, S, E, k, seed=61):
    m = E * k * c.ss(0.56, 0.78, c.fbm((420, 420, 300), 3, seed)) * c.ss(0.46, 0.72, c.fbm((26, 26, 14), 2, seed + 1)); S.col[:] = c.mix(S.col, c.lin(0x5e5240), np.clip(m, 0, 1) * 0.65); S.rough += (0.92 - S.rough) * m * 0.7; S.metal *= 1 - m * 0.8
def stipple(c, S):
    """the grip: a fine stud pattern, smoother and darker in the palm"""
    p, nh = c.p, c.nh; x, y, z = p.T; a = 0.44; gy, gz = y * math.cos(a) - z * math.sin(a), z * math.cos(a) + y * math.sin(a); G = c.piece('grip'); palm = np.clip(near(c, (0.012, -0.005, 0.012), 0.05) * 0.6 + near(c, (-0.012, -0.01, 0.0), 0.05) * 0.6, 0, 1); f = 1 / (1.5 * mm); q = np.where(np.abs(nh[:, 0]) > 0.62, gz, x); cu, cv = (gy + q) * f * 0.72, (gy - q) * f * 0.72; stud = c.ss(0.42, 0.20, np.hypot(cu - np.round(cu), cv - np.round(cv))); k = G * c.ss(0.0, 0.0012, np.minimum(0.014 - gy, gy + 0.060))
    S.hgt += k * (stud * 0.34 - 0.24) * mm * (1 - 0.4 * palm); S.col *= (1 - k * (1 - stud) * 0.24)[:, None]; S.rough += G * 0.10 - palm * k * 0.08; gr = G * palm * (0.5 + 0.5 * c.fbm(190, 3, 16)); S.col *= (1 - gr * 0.25)[:, None]; return G
def handle(c, S, who, ax):
    """the front grip: rubber gone shiny where the fingers sit, a mould line down it, grey dust in its ribs"""
    G = c.piece(who); x, y, z = c.p.T; common.seam(c, S, G, np.abs(x), np.abs(c.nh[:, 0]) < 0.5); S.hgt += G * (c.noise(1900, 44) - 0.5) * 0.05 * mm; sh = G * c.ss(0.45, 0.75, c.fbm((130, 130, 130), 3, 47)) * c.ss(0.4, 0.05, c.crev); S.rough -= sh * 0.24; S.col *= (1 + sh * 0.25)[:, None]
    du = G * c.ss(0.30, 0.7, c.crev) * (0.35 + 0.65 * c.fbm(160, 3, 52)); S.col[:] = c.mix(S.col, c.lin(0x5a544a), du * 0.13)
def tinplate(c, S, T):
    """a maker's plate: dull tin, darker round its rivets and its rim, a few scratches"""
    S.rough += T * (0.20 + 0.16 * (c.fbm(200, 3, 71) - 0.5)); S.col *= (1 - T * (0.12 + 0.16 * c.ss(0.5, 0.8, c.fbm((180, 180, 180), 3, 72)) + 0.4 * c.ss(0.2, 0.7, c.crev)))[:, None]
