# Places a squad member's joints for rig_character.py / detail.py from their scan's cross-sections, starting from the
# ragdoll's bind in js/squad.js (passed in as JSON): the arm's centre line from the shoulder to the finger tips, the wrist
# at the narrowest point before the hand, each leg's centre at the hip, knee and ankle, the toes at the front of the shoe.
# T-posed scans only (arms out level).
#   python3 tools/rig/autojoints.py <who> '<bind json>' [--write]     (--write puts it in chars.json)
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import rig_character as RC


def main():
    who, bind = sys.argv[1], json.loads(sys.argv[2])
    src = 'assets/squad/%s.glb' % who
    js, binb = RC.read_glb(os.path.join(RC.ROOT, src)); prim = js['meshes'][0]['primitives'][0]
    P = RC.accessor(js, binb, prim['attributes']['POSITION']).astype(np.float64); x, y, z = P.T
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
    J['shoulder'] = sh
    J['elbow'] = cen(elX)
    J['wrist'] = cen(wrX)
    J['knuckle'] = cen(knX)
    J['tip'] = cen(tipX - 0.01); J['tip'][0] = round(tipX, 3)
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
