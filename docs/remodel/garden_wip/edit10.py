import sys
p = '/home/user/ronnie-simulator/.claude/worktrees/agent-a4ece7845fb1b8df5/js/levels/garden.js'
s = open(p).read()
def rep(a, b, cnt=1):
    global s
    n = s.count(a)
    if n != cnt: sys.exit('count %d for: %s' % (n, a[:100]))
    s = s.replace(a, b)
rep("sideGate, bistroTable } from './gardenfit.js';", "sideGate, bistroTable, flowerPot, stepStone, solarLight, postCap, looPan, cistern } from './gardenfit.js';")
rep("const pot = (x, z, s, col) => { k.cyl(0.16 * s, 0.11 * s, 0.26 * s, x, 0.13 * s, z, col, 12); k.cyl(0.17 * s, 0.17 * s, 0.03 * s, x, 0.26 * s, z, col, 12); potSoil(",
    "const pot = (x, z, s, col) => { flowerPot(k, x, z, s, col); potSoil(")
rep("{ k.cyl(0.22, 0.16, 0.42, x, 0.21, 1.6, 0xb05a32, 12); potSoil(k, x, 0.41, 1.6, 0.2); leafyCone(k, x, 0.42, 1.6, 0.26, 0.66); }",
    "{ flowerPot(k, x, 1.6, 1.3, 0xb05a32); potSoil(k, x, 0.325, 1.6, 0.18); leafyCone(k, x, 0.335, 1.6, 0.26, 0.66); }")
rep("    k.cyl(r, r + 0.02, 0.05, x, 0.025, z, [0xb8b4aa, 0xa8a49a, 0xc4c0b6][Math.floor(rnd() * 3)], 12);",
    "    stepStone(k, x, z, r, [0xb8b4aa, 0xa8a49a, 0xc4c0b6][Math.floor(rnd() * 3)], x * 7.1 + z);")
rep("{ k.cyl(0.012, 0.012, 0.32, x, 0.16, z, 0x222222, 6); k.cyl(0.04, 0.05, 0.05, x, 0.34, z, 0x111111, 8); k.lamp(x, 0.39, z, 0xfff8e0, 0.03, false); }",
    "{ solarLight(k, x, z); k.lamp(x, 0.34, z, 0xfff8e0, 0.03, false); }")
rep("k.box(0.1, 1.95, 0.1, px, 0.975, pz, DARKWOOD); }", "k.box(0.1, 1.95, 0.1, px, 0.975, pz, DARKWOOD); postCap(k, px, 1.95, pz, 0.1, DARKWOOD); }")
rep("""    k.cyl(0.2, 0.16, 0.42, TX, 0.21, TZ, 0xd8d0b4, 14, { block: true }); k.cyl(0.22, 0.22, 0.035, TX, 0.445, TZ, 0x6a4a2a, 14); k.cyl(0.13, 0.13, 0.04, TX, 0.45, TZ, 0x2a2420, 12);
    k.box(0.03, 0.5, 0.36, TX + 0.23, 0.72, TZ, 0x6a4a2a, { rot: [0, 0, 0.18] });""",
    """    looPan(k, TX, TZ, Math.PI / 2);                                                                     // (pedestal, bowl, water, seat, the lid up, hinges: gardenfit.js)""")
rep("k.box(0.2, 0.24, 0.46, WX, 2.22, TZ, 0x2a3a2e); k.box(0.22, 0.03, 0.48, WX, 2.35, TZ, 0x1e2a22);",
    "cistern(k, WX, 2.22, TZ, Math.PI / 2);")
open(p, 'w').write(s)
print('ok')
