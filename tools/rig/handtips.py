# Each hand's five fingertips, off the model's own skin (the owner, 2026-12-12: Lewis's fingers "should not be in
# groups"): the hand swept from its fingertips back towards the wrist, each separate piece of skin that rises to a point
# of its own is a digit; the five that stand out furthest (by how far below its tip a piece runs before it joins
# another: its persistence) are the thumb and the four fingers. The thumb: the one that leaves the hand furthest out to
# the side and soonest; the fingers named in order across the hand from it. Written to chars.json "hand_tips" (game
# frame, metres), which tools/rig/detail.py carries into the rig and js/handrig.js takes as given (no guessing).
#   python3 tools/rig/handtips.py <who,...> [--write] [--show dir]
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC
from handmesh import hand_frames


def tips_of(P, T, f, side):
    q = P - f['wr']; t = q @ f['ax']; r = np.linalg.norm(q - np.outer(t, f['ax']), axis=1)
    hv = np.where((t > 0.01) & (t < f['L'] + 0.04) & (r < 0.11))[0]
    if len(hv) < 100: return None
    key = np.round(P / 2e-6).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    nW = inv.max() + 1; W = np.zeros((nW, 3)); W[inv] = P
    hw = np.zeros(nW, bool); hw[inv[hv]] = True
    TW = inv[T]; TW = TW[hw[TW].all(1)]
    adj = [[] for _ in range(nW)]
    for a, b in np.concatenate([TW[:, [0, 1]], TW[:, [1, 2]], TW[:, [2, 0]]]): adj[a].append(b); adj[b].append(a)
    tw = (W - f['wr']) @ f['ax']; order = [v for v in np.argsort(-tw) if hw[v]]
    par = {}; peak = {}; tips = []
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for v in order:
        par[v] = v; peak[v] = v; roots = {find(u) for u in adj[v] if u in par}
        if not roots: continue
        rs = sorted(roots, key=lambda x: -tw[peak[x]]); keep = rs[0]
        for x in rs[1:]: tips.append((tw[peak[x]] - tw[v], peak[x])); par[x] = keep
        par[v] = keep
    roots = {find(v) for v in par}
    for x in roots: tips.append((9.0, peak[x]))
    hp = np.where(hw)[0]; tmax = tw[hp].max()
    q = W - f['wr']; lat = q - np.outer(q @ f['ax'], f['ax'])
    # the thumb: of the tips that stand apart, the one that points furthest off the hand's line, seen from the middle of
    # the palm (a cuff's or a watch's edge is never one: it sits back by the wrist)
    pz = hp[(tw[hp] > 0.2 * tmax) & (tw[hp] < 0.45 * tmax)]; pc = W[pz].mean(0)
    fz = hp[tw[hp] > 0.8 * tmax]; fd = W[fz].mean(0) - pc; fd /= np.linalg.norm(fd)
    best = None
    for pers, v in tips:
        if pers < 0.012 or pers > 5 or tw[v] < 0.35 * tmax: continue
        d = W[v] - pc; ang = np.degrees(np.arccos(np.clip(d @ fd / np.linalg.norm(d), -1, 1)))
        if best is None or ang > best[0]: best = (ang, v)
    globals()['THUMB'] = None if best is None else round(best[0])
    if best is None or best[0] < 20: return None
    th = best[1]
    # the fingers: the outline of the hand's far end, across its width (even fingers that touch end in rounded tips,
    # so the outline dips between them); the width: the spread of the finger zone, square to the hand's line. The
    # thumb's own skin kept out (all within its reach of its tip)
    thr = np.linalg.norm(W[th] - pc) * 0.55
    away = np.linalg.norm(W - W[th], axis=1) > thr
    hp = hp[away[hp]]
    fz = hp[tw[hp] > 0.6 * tmax]; c0 = lat[fz].mean(0)
    w = np.linalg.svd(lat[fz] - c0, full_matrices=False)[2][0]
    u = (lat - c0) @ w; bins = np.round(u[hp] / 0.002).astype(int); lo = bins.min()
    prof = np.full(bins.max() - lo + 1, -1.0); arg = np.zeros_like(prof, dtype=int)
    for v, k in zip(hp, bins - lo):
        if tw[v] > prof[k]: prof[k] = tw[v]; arg[k] = v
    ok = prof > 0; sm = prof.copy()
    for k in range(len(prof)):
        win = [prof[j] for j in range(max(0, k - 1), min(len(prof), k + 2)) if ok[j]]; sm[k] = np.mean(win) if win else -1
    peaks = []
    for k in range(len(sm)):
        if sm[k] < 0.55 * tmax or sm[k] < max(sm[max(0, k - 3):k + 4]): continue
        def dip(side):
            m = sm[k]
            for x in side:
                if x > sm[k]: break
                m = min(m, x)
            return sm[k] - m
        l = sm[:k][::-1]; r_ = sm[k + 1:]
        peaks.append((min(dip(l), dip(r_)) if len(l) and len(r_) else 0, k))
    peaks = [pk for pk in peaks if pk[0] > 0.0008]
    peaks.sort(key=lambda z: -z[0]); fk = []
    for pr, k in peaks:                                     # (the most marked first; never two on one finger: 1cm apart)
        if all(abs(k - j) * 0.002 >= 0.01 for j in fk): fk.append(k)
        if len(fk) == 4: break
    fk.sort()
    if len(fk) < 4: return None
    fing = [arg[k] for k in fk]
    fu = u[fing]
    if abs(u[th] - fu.min()) > abs(u[th] - fu.max()): fing = fing[::-1]      # (index: the finger nearest the thumb)
    globals()['PROF'] = (u, tw, hp, fing, th, w)
    return {'thumb': W[th].round(4).tolist(), 'index': W[fing[0]].round(4).tolist(), 'middle': W[fing[1]].round(4).tolist(), 'ring': W[fing[2]].round(4).tolist(), 'little': W[fing[3]].round(4).tolist()}


def main():
    C = json.load(open(os.path.join(RC.ROOT, 'tools/rig/chars.json')))
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; who = args[0].split(',') if args else [k for k, v in C.items() if isinstance(v, dict) and 'src' in v]
    for w in who:
        js, b = RC.read_glb(os.path.join(RC.ROOT, C[w]['src'])); pr = js['meshes'][0]['primitives'][0]
        P = RC.accessor(js, b, pr['attributes']['POSITION']).astype(float); T = RC.accessor(js, b, pr['indices']).astype(np.int64).reshape(-1, 3)
        HF = hand_frames(C[w]['joints']); out = {}
        for s in ('l', 'r'):
            tp = tips_of(P, T, HF[s], s); out[s.upper()] = tp
            print(w, s.upper(), 'tips' if tp else 'NOT FOUND', '' if not tp else ' '.join('%s %s' % (k, np.round(np.array(v) * 1000).astype(int).tolist()) for k, v in tp.items()))
        if '--write' in sys.argv and all(out.values()): C[w]['hand_tips'] = out
    if '--write' in sys.argv: json.dump(C, open(os.path.join(RC.ROOT, 'tools/rig/chars.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
