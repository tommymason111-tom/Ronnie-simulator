# The face's bones placed on the face's own features: 68 landmarks (the usual layout: jaw 0-16, brows 17-26, nose
# 27-35, eyes 36-47, mouth 48-67) found on a straight-on picture of the head, in metres (x, y). Each pair of sides is
# averaged with its mirror, so both sides' bones sit alike and an expression moves both the same.
# Returns {bone name (the left side's, x >= 0): (x, y)} and how far the mouth sits from Ronnie's (for the chin and jaw rows).
import numpy as np

def _mirror(L):
    L = np.asarray(L, float).copy(); xm = float(np.mean(L[[27, 28, 29, 30, 33, 51, 57, 62, 66, 8], 0])); L[:, 0] -= xm
    M = L.copy(); M[:, 0] *= -1
    # (the 68-point layout's left/right partners)
    pairs = list(zip(range(0, 8), range(16, 8, -1))) + list(zip(range(17, 22), range(26, 21, -1))) + [(31, 35), (32, 34)] + \
        [(36, 45), (37, 44), (38, 43), (39, 42), (40, 47), (41, 46)] + [(48, 54), (49, 53), (50, 52), (60, 64), (61, 63), (59, 55), (58, 56), (67, 65)]
    perm = list(range(68))
    for a, b in pairs: perm[a], perm[b] = b, a
    S = (L + M[perm]) / 2
    for i in (8, 27, 28, 29, 30, 33, 51, 57, 62, 66): S[i, 0] = 0.0
    return S, xm

def _at(poly, x):      # the polyline's height at x (its points sorted by x)
    p = np.asarray(sorted(poly, key=lambda q: q[0])); return float(np.interp(x, p[:, 0], p[:, 1]))

def layout(L, FS, FY, seam_pts=None):
    S, xm = _mirror(L); P = lambda *ix: [S[i] for i in ix]
    # (the left side: x > 0 in the picture is the man's left, landmarks 22-26, 42-47, 52-56 ...)
    side = 1 if S[45, 0] > 0 else -1; X = lambda q: (abs(q[0]), q[1])
    out = {}
    # the mouth: the corners, the lips' middle lines (between the outer and inner edges)
    c = (S[48] + S[54]) / 2; xc = abs(S[54, 0] - S[48, 0]) / 2; yc = (S[48, 1] + S[54, 1] + S[60, 1] + S[64, 1]) / 4
    up_o = [X(q) for q in P(51, 52, 53, 54)]; up_i = [X(q) for q in P(62, 63, 64)] + [(xc, yc)]
    lo_o = [X(q) for q in P(57, 56, 55, 54)]; lo_i = [X(q) for q in P(66, 65, 64)] + [(xc, yc)]
    for i, t in enumerate((0.0, 0.35, 0.7)):
        x = t * xc
        # (on each lip, between its outer edge and where the lips meet, but never nearer that line than 2.5mm: lips
        # closed in the scan are one surface, and a bone either side of the line must stay on its own lip)
        seam = 0.5 * (_at(up_i, x) + _at(lo_i, x)); g = 0.003 * FS
        if seam_pts is not None:      # (the line the mouth is cut along, both sides averaged)
            sp = np.asarray(sorted(seam_pts)); seam = 0.5 * (np.interp(xm + x, sp[:, 0], sp[:, 1]) + np.interp(xm - x, sp[:, 0], sp[:, 1]))
        out['lip_upper_%02d' % (i + 1)] = (x, max(0.5 * (_at(up_o, x) + seam), seam + g))
        out['lip_lower_%02d' % (i + 1)] = (x, min(0.5 * (_at(lo_o, x) + seam), seam - g))
    out['mouth_corner'] = (xc * 0.97, yc)
    # the nose
    out['nose_tip'] = (0.0, S[30, 1]); out['nose_bridge'] = (0.0, S[28, 1])
    out['nostril'] = (abs(S[32, 0]) * 1.05, 0.5 * (S[32, 1] + S[30, 1]))
    # the eyes (the left eye, 42 inner corner .. 45 outer): lids just off the lash lines, inner / middle / outer
    e = [X(q) for q in P(42, 43, 44, 45, 46, 47)]; xi, xo = e[0][0], e[3][0]
    eu = [e[0], e[1], e[2], e[3]]; el = [e[0], e[5], e[4], e[3]]; eh = abs(S[43, 1] - S[47, 1]) + abs(S[44, 1] - S[46, 1])
    for i, t in enumerate((0.2, 0.5, 0.8)):
        x = xi + t * (xo - xi)
        out['lid_upper_%02d' % (i + 1)] = (x, _at(eu, x) + 0.0015 * FS)
        out['lid_lower_%02d' % (i + 1)] = (x, _at(el, x) - 0.0015 * FS)
    # the brows (22 inner .. 26 outer), a little up from their lower edge, which the landmarks follow
    b = [X(q) for q in P(22, 23, 24, 25, 26)]; bi, bo = b[0][0], b[-1][0]
    for i, t in enumerate((0.1, 0.45, 0.8)):
        x = bi + t * (bo - bi); out['brow_%02d' % (i + 1)] = (x, _at(b, x) + 0.002 * FS)
    by = out['brow_02'][1]
    out['forehead_01'] = (0.0, by + 0.03 * FS); out['forehead_02'] = (out['brow_02'][0], by + 0.028 * FS)
    out['temple'] = (bo + 0.014 * FS, by - 0.002 * FS)
    # the cheeks: under the eye beside the nose, under the outer eye, beside the mouth, below that
    ylo = _at(el, 0.5 * (xi + xo)); yn = S[33, 1]
    out['cheek_01'] = (0.5 * (xi + xo) * 1.25, 0.45 * ylo + 0.55 * yn)
    out['cheek_02'] = (xo * 1.08, ylo - 0.012 * FS)
    out['cheek_03'] = (xc + 0.024 * FS, yc + 0.002 * FS)
    out['cheek_04'] = (xc + 0.03 * FS, yc - 0.018 * FS)
    dy = yc - FY(1.605)      # (the chin and jaw rows move with the mouth)
    return out, dy, xm
