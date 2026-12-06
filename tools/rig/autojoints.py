# Places a squad member's joints for rig_character.py / detail.py from their scan's cross-sections, starting from the
# ragdoll's bind in js/squad.js (passed in as JSON): the arm's centre line from the shoulder to the finger tips, the wrist
# at the narrowest point before the hand, each leg's centre at the hip, knee and ankle, the toes at the front of the shoe.
# T-posed scans (arms out level), or any other pose by the bind's arm guide (arm_any_pose: arms by the sides, forwards).
#   python3 tools/rig/autojoints.py <who> '<bind json>' [--write]     (--write puts it in chars.json)
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC


def arm_any_pose(J, P, idx, bind, hgt):
    """The arm's joints for a scan that isn't T-posed (arms hanging by the sides, or held forwards): along the bind's
    shoulder -> elbow -> hand guide, each joint the centre of the arm's own skin across it. The arm's skin is told from
    the side of the body it lies against by its facing: arm skin faces away from the arm's centre line, the body's side
    faces towards it (they can touch, so nearness alone can't tell them apart)."""
    # (the scan's own facings, per point, from its triangles)
    a, b, c = P[idx[:, 0]], P[idx[:, 1]], P[idx[:, 2]]; fn = np.cross(b - a, c - a); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, idx[:, k], fn)
    N /= np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
    left = P[:, 0] > 0.02
    sh0, el0, ha0 = (np.array(bind[k], float) for k in ('sh', 'el', 'ha'))
    def centre(p, d, r=0.075, w=0.008):
        d = d / np.linalg.norm(d); q = P - p; t = q @ d; rad = q - np.outer(t, d); rl = np.linalg.norm(rad, axis=1)
        m = left & (np.abs(t) < w) & (rl < r) & (np.einsum('ij,ij->i', N, rad) > 0.25 * rl)
        if m.sum() < 6: return p
        e1 = np.cross(d, [0, 0, 1.0]); e1 = e1 / np.linalg.norm(e1) if np.linalg.norm(e1) > 0.1 else np.array([1.0, 0, 0]); e2 = np.cross(d, e1)
        u, v = rad[m] @ e1, rad[m] @ e2
        return p + e1 * (u.min() + u.max()) / 2 + e2 * (v.min() + v.max()) / 2
    dua = el0 - sh0; dfa = ha0 - el0
    r3 = lambda v: [round(float(t), 3) for t in v]
    el = centre(el0, dfa / np.linalg.norm(dfa) + dua / np.linalg.norm(dua))
    sh = centre(sh0 + 0.06 * dua / np.linalg.norm(dua), dua) - 0.06 * dua / np.linalg.norm(dua)
    sh = np.array([sh0[0], sh0[1], sh[2]])             # (the bind's height and width: a cut there takes in the armpit)
    d = ha0 - el; d /= np.linalg.norm(d)
    # (the finger tips: the furthest point of the hand along the forearm)
    q = P - el; t = q @ d; rl = np.linalg.norm(q - np.outer(t, d), axis=1); m = left & (rl < 0.09) & (t > 0) & (t < (ha0 - el) @ d + 0.08)      # (no further than past the bind's hand: a leg can be in line)
    tipT = t[m].max(); tip = el + d * tipT
    wr = centre(el + d * (tipT - 0.2 * hgt / 1.8), d); kn = centre(el + d * (tipT - 0.09 * hgt / 1.8), d)
    tip = centre(el + d * (tipT - 0.01), d, w=0.006); tip = tip + d * 0.01
    J['shoulder'], J['elbow'], J['wrist'], J['knuckle'], J['tip'] = r3(sh), r3(el), r3(wr), r3(kn), r3(tip)


def main():
    who, bind = sys.argv[1], json.loads(sys.argv[2])
    src = 'assets/squad/%s.glb' % who
    if not os.path.exists(os.path.join(RC.ROOT, src)): src = 'assets/%s.glb' % who      # (Tommy's is in assets/)
    js, binb = RC.read_glb(os.path.join(RC.ROOT, src)); prim = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, binb, prim['attributes']['POSITION']).astype(np.float64); x, y, z = P.T
    idx = RC.accessor(js, binb, prim['indices']).reshape(-1, 3).astype(np.int64)
    print('bounds', P.min(0).round(3), P.max(0).round(3))
    shY, hipY, kneeY, neckY, topY = bind['sh'][1], bind['hipY'], bind['kneeY'], bind['neckY'], bind['topY']
    # ---- the arm (his left, +x): centre of each slice across it, above the waist
    arm = (y > hipY + 0.3) & (x > 0)
    def sl(X, w=0.006):
        m = arm & (np.abs(x - X) < w)
        return ((y[m].min() + y[m].max()) / 2, float(np.median(z[m])), np.ptp(z[m]), m.sum()) if m.sum() > 4 else None
    tipX = x[arm].max() - 0.004
    shX, elX = bind['sh'][0], bind['el'][0]
    def cen(X):
        s = sl(X); return [round(X, 3), round(s[0], 3), round(s[1], 3)]
    # (the hand by its length, as a share of his height: the scans' wrists are too soft to find by their shape)
    hgt = float(y.max()); wrX = tipX - 0.2 * hgt / 1.8; knX = tipX - 0.09 * hgt / 1.8
    sh = cen(shX + 0.05); sh[0] = round(shX, 3); sh[1] = round(shY, 3)      # (the bind's height: a slice there takes in the armpit)
    J = {}
    # ---- the trunk's centre front-to-back at a height
    def tz(Y):
        m = (np.abs(y - Y) < 0.008) & (np.abs(x) < 0.12); return round(float((z[m].min() + z[m].max()) / 2), 3) if m.sum() > 4 else 0.0
    head = neckY + 0.02
    # (the spine straight up over the hips, as Ronnie's: a belly's front isn't where the spine is)
    zs = tz(hipY)
    J['pelvis'] = [0, round(hipY - 0.043, 3), zs]
    J['waist'] = [0, round(hipY + 0.15, 3), zs]
    J['spine1'] = [0, round(hipY + 0.27, 3), zs]
    J['spine2'] = [0, round(hipY + 0.40, 3), zs]
    J['neck'] = [0, round(head - 0.07, 3), zs]
    J['head'] = [0, round(head, 3), round((zs + tz(head + 0.08)) / 2, 3)]
    J['top'] = [0, round(topY, 3), J['head'][2]]
    ua = np.array(bind['el'], float) - np.array(bind['sh'], float)
    if abs(ua[0]) / np.linalg.norm(ua) > 0.8:          # (a T-pose: the arm out along x)
        J['shoulder'] = sh
        J['elbow'] = cen(elX)
        J['wrist'] = cen(wrX)
        J['knuckle'] = cen(knX)
        J['tip'] = cen(tipX - 0.01); J['tip'][0] = round(tipX, 3)
    else:
        arm_any_pose(J, P, idx, bind, hgt)
        sh = J['shoulder']
    J['sternoclavicular'] = [0.03, round(sh[1] + 0.02, 3), round(sh[2] + 0.05, 3)]
    J['acromion'] = [round(sh[0] - 0.01, 3), round(sh[1] + 0.05, 3), sh[2]]
    # ---- the leg (his left): the centre of each slice
    # (the right side is the left mirrored, so each joint sits between the two: a scan's feet are rarely placed evenly)
    def leg(Y, w=0.008):
        c = []
        for sd in (1, -1):
            m = (np.abs(y - Y) < w) & (x * sd > 0.01) & (x * sd < 0.3); c.append([(abs(x[m]).min() + abs(x[m]).max()) / 2, (z[m].min() + z[m].max()) / 2])
        return [round(float((c[0][0] + c[1][0]) / 2), 3), round(Y, 3), round(float((c[0][1] + c[1][1]) / 2), 3)]
    J['hip'] = [round(bind['hipX'], 3), round(hipY, 3), zs]
    J['knee'] = leg(kneeY)
    J['ankle'] = leg(0.085); J['ankle'][2] = round(J['ankle'][2] - 0.03, 3)
    m = (y < 0.05) & (np.abs(x) > 0.01) & (np.abs(x) < 0.3); zf = float(z[m].max()); xf = float(np.median(np.abs(x[m & (z > zf - 0.03)])))
    J['toe'] = [round(xf, 3), 0.02, round(zf - 0.01, 3)]
    # (the ball of the foot 72% of the way from the heel to the toes, where ragdoll.js and gait.js put it: the foot rolls
    # over it, so a toe bone hinged anywhere else shakes as the heel comes up)
    zh = float(z[m].min()); J['ball'] = [round(xf - 0.005, 3), 0.02, round(zh + 0.72 * (zf - zh), 3)]
    out = {'src': src, 'out': 'assets/squad/%s_rig.glb' % who, 'joints': J}
    print(json.dumps(out))
    if '--write' in sys.argv:
        f = os.path.join(os.path.dirname(__file__), 'chars.json'); C = json.load(open(f)); C[who] = out
        open(f, 'w').write(json.dumps(C, indent=1) + '\n')


if __name__ == '__main__':
    main()
