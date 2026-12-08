// THE GUNS, as game assets (js/weapons; the real-looking ones, the game's default. FOOD WEAPONS keeps its own models in
// sndkit.js). One entry per gun id in sndkit.js GUNS, all read by the same code (asset.js): nothing here is a one-off.
//   build(k)  its pieces, in its moving parts (body, mag, act, spin), with what each is made of (kit.js, mat.js)
//   pts       the points the game's animation uses (as before): muzzle, eject, sight, fore (the other hand), magAt /
//             magDir (the magazine and the way it comes out), actK (slide, charge, pump, bolt, cyl) and actLen,
//             actAt / cylAt / spinAt (what the moving part turns about)
//   nodes     the named attachment points (NODES: docs/weapons/README.md): grip_R, grip_L, sight's optic, stock...
//   hold      how it's held (pistol, one, rifle, hip, shoulder); wear: how used it looks (0 new .. 1 well used)
//   fx        its effects: flash size and shape, the empty it throws, smoke
// Sizes are real (metres). Plain made-up guns: no makes, no copied designs.
import { T } from './mat.js';

const X = [0, Math.PI / 2, 0], ACROSS = [0, Math.PI / 2, 0];      // (a lathe's z axis turned to lie across the gun: x)
const DOWN = [Math.PI / 2, 0, 0];                                  // (a lathe's z axis turned to point up/down: y)

// ------------------------------------------------------------------ shared bits
// a round: case, its neck, the bullet (along -z, base at z=0), r the case's radius
function round(k, at, r = 0.0048, len = 0.019, o = {}) {
  k.lathe([[0, -len - r * 1.3], [r * 0.55, -len - r * 0.95], [r * 0.93, -len + r * 0.2], [r * 0.93, -len + r * 0.9], [0, -len + r * 0.9]], { at, s: 'copper', n: 12, ...o });
  k.lathe([[0, -len + r * 0.9], [r * 0.95, -len + r * 0.9], [r, -0.0015], [r * 1.02, -0.0012, 0.0003], [r * 1.02, 0], [0, 0]], { at, s: 'brass', n: 12, ...o });
}
// the trigger: a curved blade (side profile), its safety tab
function trigger(k, z, y, o = {}) {
  const P = [[0.0015, 0.0105], [-0.0015, 0.002, 0.003], [-0.0052, -0.009, 0.003], [-0.0035, -0.0135, 0.0015], [0, -0.0115], [0.0015, -0.003, 0.004], [0.0035, 0.0105]].map(p => [p[0] + z, p[1] + y, p[2]]);
  k.ext(P, 0.0062, { s: o.s || 'polymer', b: 0.001, rr: 0.0008, ao: 0.8 });
  if (o.tab !== false) k.fine(k => k.box(0.0024, 0.009, 0.0026, { at: [0, y - 0.004, z - 0.0035], s: 'steelDk', r0: 0.0008 }));
}
// a picatinny-style rail along z (z0 back, z1 front), its top at y, w wide: a base and the cross ribs
function rail(k, y, z0, z1, w = 0.021, o = {}) {
  const L = z0 - z1, s = o.s || 'alu';
  k.box(w * 0.78, 0.004, L, { at: [0, y - 0.0055, (z0 + z1) / 2], s, r0: 0.0008 });
  if (k.q === 2) { k.box(w, 0.005, L, { at: [0, y - 0.0025, (z0 + z1) / 2], s, r0: 0.001 }); return; }
  const n = Math.floor(L / 0.01); for (let i = 0; i < n; i++) k.ext([[0.0026, -0.005], [0.0026, -0.0012, 0.0006], [0.0016, 0], [-0.0016, 0], [-0.0026, -0.0012, 0.0006], [-0.0026, -0.005]].map(p => [p[0] + z1 + (i + 0.5) * L / n, p[1] + y, p[2]]), w, { s, b: 0.0008, rr: 0.0005 });
}
// a pin through the frame (seen both sides)
const pin = (k, y, z, w, r = 0.0016, s = 'stainless') => k.fine(k => k.cyl(r, w, { at: [0, y, z], rot: ACROSS, s, n: 10, ch: 0.0004 }), 1);
// a screw head on a side: x side, its slot
const screw = (k, x, y, z, r = 0.0022, s = 'steel') => k.fine(k => { k.cyl(r, 0.0012, { at: [x, y, z], rot: ACROSS, s, n: 10, ch: 0.0004 }); k.box(0.0014, r * 1.7, 0.0005, { at: [x + Math.sign(x) * 0.0004, y, z], s: 'steelDk', r0: 0.0002, ao: 0.5 }); });

// ------------------------------------------------------------------ the pistol family
// a polymer-framed striker pistol: steel slide (serrations, ejection port with the barrel hood in it, three-dot
// sights), barrel with its bore, the frame's dust cover and rail, trigger guard, a textured raked grip with a
// beavertail, slide stop, takedown lever, magazine release, pins; the magazine up the grip (its base plate, the top
// round showing when it's out). v: comp (a ported compensator), mag (extra magazine length), vgrip, selector
function pistol(k, v = {}) {
  const R = 0.255, tr = Math.tan(R), yb = 0.056;      // (the grip's rake; the bore's height)
  k.part('body');
  // the frame: rails and dust cover, the trigger guard (a hole in it), the grip with its beavertail
  k.ext([[0.047, 0.0405, 0.0015], [-0.139, 0.0405, 0.0015], [-0.1405, 0.0262, 0.003], [-0.03, 0.0262, 0], [0.047, 0.0262, 0.002]], 0.0215, { s: 'polymer', b: 0.0016 });
  k.ext([[-0.024, 0.0268, 0], [-0.083, 0.0268, 0.003], [-0.0858, 0.01, 0.004], [-0.0795, -0.004, 0.006], [-0.034, -0.0065, 0.006], [-0.0215, 0.001, 0.003], [-0.019, 0.0268, 0]], 0.0125,
    { s: 'polymer', b: 0.002, holes: [[[-0.031, 0.0215, 0.002], [-0.0765, 0.0215, 0.003], [-0.0798, 0.009, 0.004], [-0.0745, 0.0005, 0.005], [-0.037, -0.0005, 0.004], [-0.029, 0.005, 0.003]]] });
  k.ext([[-0.02, 0.031, 0.002], [-0.0215, 0.001, 0.004], [-0.019, -0.02, 0.01], [-0.011, -0.045, 0.01], [-0.004, -0.061, 0.004], [-0.007, -0.066, 0.002], [0.042, -0.0705, 0.003], [0.0445, -0.062, 0.004],
    [0.031, -0.03, 0.018], [0.027, -0.006, 0.012], [0.04, 0.018, 0.008], [0.0515, 0.026, 0.003], [0.05, 0.033, 0.002], [0.04, 0.034, 0]], 0.0295, { s: 'polymer', b: 0.0052, rr: 0.002 });
  // the grip's textured panels (each side), a palm swell, the magazine well's flare
  k.fine(k => k.ext([[-0.0165, -0.008, 0.004], [-0.0145, -0.022, 0.01], [-0.0075, -0.043, 0.008], [-0.0005, -0.056, 0.004], [0.04, -0.058, 0.004], [0.028, -0.028, 0.012], [0.0235, -0.01, 0.004]], 0.0303, { s: 'polymer', t: T.KNURL, b: 0.0012, ao: 0.92 }), 1);
  // the rail under the dust cover: three ribs and their slots
  k.fine(k => { for (let i = 0; i < 3; i++) k.box(0.0195, 0.0058, 0.0072, { at: [0, 0.0233, -0.122 + i * 0.0135], s: 'polymer', r0: 0.0009 }); }, 1);
  // the trigger, the slide stop (left), the takedown lever, the magazine release (left), the pins
  trigger(k, -0.0335, 0.0155);
  k.fine(k => k.ext([[-0.004, 0.0352], [-0.044, 0.0352, 0.002], [-0.0485, 0.0295, 0.0025], [-0.041, 0.0262, 0.002], [-0.004, 0.0302]], 0.0018, { at: [-0.0115, 0, 0], s: 'steel', b: 0.0006, rr: 0.0006 }), 1);
  k.box(0.0226, 0.0042, 0.0085, { at: [0, 0.0318, -0.057], s: 'steel', r0: 0.001, ao: 0.85 });
  k.fine(k => k.box(0.0035, 0.0075, 0.0085, { at: [-0.0146, 0.012, -0.0185], s: 'polymer', t: T.KNURL, r0: 0.0012 }));
  pin(k, 0.031, -0.031, 0.0222); pin(k, 0.0335, -0.0655, 0.0222); pin(k, 0.019, 0.026, 0.0222, 0.0013);
  // the barrel (it stays when the slide goes back): its bore, the crown at the front, the hood in the ejection port
  k.lathe([[0.0066, -0.1438, 0.0005], [0.0066, 0.004], [0.0045, 0.004], [0.00452, -0.1438]], { at: [0, yb, 0], s: 'bare', closed: true, n: 18 });
  k.box(0.0148, 0.0128, 0.034, { at: [0, 0.0625, -0.012], s: 'bare', r0: 0.0012, ao: 0.75 });
  // ---- the slide (it moves): front section with the port cut through its top, the rear section with its serrations
  k.part('act');
  k.ext([[0.0105, 0.0405], [0.0105, 0.0712], [0.0022, 0.0712, 0.0008], [0.0022, 0.0605, 0.0008], [-0.031, 0.0605, 0.0008], [-0.031, 0.0712, 0.0008], [-0.136, 0.0712, 0.007], [-0.143, 0.065, 0.002], [-0.143, 0.0425, 0.002], [-0.139, 0.0405, 0.001]],
    0.0245, { s: 'steel', b: 0.0024, rr: 0.0008 });
  k.box(0.005, 0.0107, 0.0332, { at: [-0.00975, 0.06585, -0.0144], s: 'steel', r0: 0.0006 });      // (the port's left wall: it's only open on the right)
  k.ext([[0.0475, 0.0405, 0.0012], [0.0475, 0.0712, 0.0035], [0.0095, 0.0712], [0.0095, 0.0405]], 0.0221, { s: 'steel', b: 0.0016 });
  if (k.q === 0) { k.ext([[0.0475, 0.066], [0.0475, 0.0712, 0.0035], [0.0095, 0.0712], [0.0095, 0.066]], 0.0245, { s: 'steel', b: 0.0022, rr: 0.0006 });
    k.ext([[0.0475, 0.0405, 0.0012], [0.0475, 0.0462], [0.0095, 0.0462], [0.0095, 0.0405]], 0.0245, { s: 'steel', b: 0.0015, rr: 0.0005 });
    for (let i = 0; i < 7; i++) k.box(0.0245, 0.0198, 0.0021, { at: [0, 0.0561, 0.0145 + i * 0.0048], s: 'steel', r0: 0.0007, b: 0.0009 }); }
  else k.ext([[0.0475, 0.0405, 0.0012], [0.0475, 0.0712, 0.0035], [0.0095, 0.0712], [0.0095, 0.0405]], 0.0245, { s: 'steel', b: 0.0022 });
  // the sights: a rear sight with two glowing dots, the front post with one; the extractor, the striker's cover plate
  k.box(0.0175, 0.003, 0.0082, { at: [0, 0.0727, 0.04], s: 'steelDk', r0: 0.0008 });
  for (const sx of [-1, 1]) k.box(0.0056, 0.0046, 0.0062, { at: [sx * 0.0058, 0.0765, 0.0405], s: 'steelDk', r0: 0.0008 });
  k.box(0.0034, 0.0058, 0.0056, { at: [0, 0.0741, -0.1295], s: 'steelDk', r0: 0.0008 });
  k.fine(k => { for (const [x, y, z] of [[-0.0058, 0.0768, 0.0437], [0.0058, 0.0768, 0.0437], [0, 0.0752, -0.1266]]) { k.torus(0.0017, 0.0005, { at: [x, y, z], s: 'white', n: 12, rs: 5 }); k.sphere(0.0012, { at: [x, y, z - 0.0002], s: 'glowGrn', n: 8 }); } });
  k.fine(k => k.box(0.0014, 0.0045, 0.0145, { at: [0.0126, 0.0645, 0.005], s: 'steel', r0: 0.0004 }));
  k.box(0.0158, 0.022, 0.0014, { at: [0, 0.0556, 0.0479], s: 'steelDk', r0: 0.0006 });
  k.fine(k => k.torus(0.0071, 0.0007, { at: [0, yb, -0.1433], s: 'steelDk', n: 18, ao: 0.6 }));
  if (v.comp) {      // a compensator on the front of the slide: ported on top
    k.ext([[-0.142, 0.0712, 0.001], [-0.168, 0.0712, 0.004], [-0.172, 0.066, 0.003], [-0.172, 0.0425, 0.003], [-0.142, 0.0425, 0.001]], 0.0245, { s: 'steelDk', b: 0.0024 });
    k.fine(k => { for (let i = 0; i < 3; i++) k.box(0.0062, 0.0025, 0.0042, { at: [0, 0.0712, -0.148 - i * 0.0075], s: 'steelDk', ao: 0.15, r0: 0.0008 }); });
    k.lathe([[0.0062, -0.1725, 0.0006], [0.0062, -0.168], [0.0047, -0.168], [0.0047, -0.1725]], { at: [0, yb, 0], s: 'bare', closed: true, n: 16 });
  }
  if (v.selector) { k.part('body'); k.fine(k => { k.cyl(0.0042, 0.0022, { at: [-0.0122, 0.051, 0.036], rot: ACROSS, s: 'polymer', n: 12 }); k.box(0.0026, 0.0024, 0.009, { at: [-0.0136, 0.051, 0.031], s: 'polyRed', r0: 0.0008 }); }, 1); }
  // ---- the magazine up the grip: steel body, polymer base plate, the top round
  k.part('mag');
  const ml = 0.09 + (v.mag || 0), cy = 0.026 - ml / 2, cz = 0.003 - cy * tr + 0.004;
  k.box(0.0212, ml, 0.031, { at: [0, cy, cz], rot: [-R, 0, 0], s: 'steelDk', r0: 0.003, ao: 0.8 });
  if (!v.mag) k.ext([[-0.0075, -0.0655], [0.0425, -0.07, 0.0015], [0.044, -0.0745, 0.002], [-0.009, -0.0702, 0.002]], 0.0285, { s: 'polymer', b: 0.0016 });      // (flush with the grip)
  else { const h = ml / 2 + 0.003; k.box(0.0255, 0.006, 0.0365, { at: [0, cy - h * Math.cos(R), cz + h * Math.sin(R)], rot: [-R, 0, 0], s: 'polymer', r0: 0.0018 }); }      // (an extended one's own plate, square to it)
  k.fine(k => { k.box(0.0108, 0.002, 0.018, { at: [0, 0.0262, -0.004], rot: [-R, 0, 0], s: 'polyGrey', r0: 0.0006 }); round(k, [0, 0.0315, 0.009], 0.0049, 0.0195); });
  if (v.vgrip) {      // a short vertical grip on the rail
    k.part('body'); k.ext([[-0.094, 0.021, 0.002], [-0.116, 0.021, 0.002], [-0.114, -0.028, 0.009], [-0.097, -0.03, 0.006]], 0.022, { s: 'polymer', b: 0.006 });
    k.fine(k => { for (let i = 0; i < 4; i++) k.torus(0.0118, 0.0011, { at: [0, -0.002 - i * 0.0072, -0.1055], rot: [Math.PI / 2, 0, 0], s: 'polymer', sc: [1, 0.95, 1], n: 16, rs: 5 }); });
    k.box(0.0215, 0.006, 0.026, { at: [0, 0.0198, -0.105], s: 'alu', r0: 0.0012 });
  }
}

// ------------------------------------------------------------------ the guns
// every gun's entry: the same fields, read the same way
export const WPN = {
  ketchup: { name: '9MM PISTOL', hold: 'pistol', wear: 0.5,
    build: (k) => pistol(k),
    pts: { muzzle: [0, 0.056, -0.1445], eject: [0.013, 0.064, -0.0145], sight: [0, 0.0785, 0.044], fore: [-0.02, -0.035, 0.012], magAt: [0, -0.045, 0.02], magDir: [0, -1, 0.26], actK: 'slide', actLen: 0.032, rackAt: [0, 0.066, 0.03] },
    nodes: { grip_R: { p: [0, -0.025, 0.012], rx: -0.255, w: 0.0295, d: 0.0485, h: 0.072, angle: 0.255 }, grip_L: { p: [-0.021, -0.032, 0.012], rx: -0.255, kind: 'cup', w: 0.03, d: 0.05 },
      mag: { p: [0, 0.026, -0.004], dir: [0, -1, 0.26] }, sight: { optic: 'iron' }, stock: null },
    fx: { flash: 0.1, kind: 'pistol', casing: '9mm', smoke: 0.3 } },
  brown: { name: 'MACHINE PISTOL', hold: 'pistol', wear: 0.65,
    build: (k) => pistol(k, { comp: true, mag: 0.05, vgrip: true, selector: true }),
    pts: { muzzle: [0, 0.056, -0.1735], eject: [0.013, 0.064, -0.0145], sight: [0, 0.0785, 0.044], fore: [0, -0.012, -0.1055], magAt: [0, -0.075, 0.03], magDir: [0, -1, 0.26], actK: 'slide', actLen: 0.03, rackAt: [0, 0.066, 0.03] },
    nodes: { grip_R: { p: [0, -0.025, 0.012], rx: -0.255, w: 0.0295, d: 0.0485, h: 0.072, angle: 0.255 }, grip_L: { p: [0, -0.006, -0.1055], rx: -0.08, kind: 'vgrip', w: 0.022, d: 0.022 },
      mag: { p: [0, 0.026, -0.004], dir: [0, -1, 0.26] }, sight: { optic: 'iron' }, stock: null },
    fx: { flash: 0.12, kind: 'comp', casing: '9mm', smoke: 0.35 } },
};
