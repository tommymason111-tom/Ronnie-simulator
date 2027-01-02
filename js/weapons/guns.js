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
  if (k.q >= 1) { k.box(w, 0.005, L, { at: [0, y - 0.0025, (z0 + z1) / 2], s, r0: 0.001 }); return; }      // (further off: the ribs are a pixel)
  const n = Math.floor(L / 0.01); for (let i = 0; i < n; i++) k.ext([[0.0026, -0.005], [0.0026, -0.0012, 0.0006], [0.0016, 0], [-0.0016, 0], [-0.0026, -0.0012, 0.0006], [-0.0026, -0.005]].map(p => [p[0] + z1 + (i + 0.5) * L / n, p[1] + y, p[2]]), w, { s, b: 0, rr: 0 });
}
// a pin through the frame (seen both sides)
const pin = (k, y, z, w, r = 0.0016, s = 'stainless') => k.fine(k => k.cyl(r, w, { at: [0, y, z], rot: ACROSS, s, n: 10, ch: 0.0004 }));
// a screw head on a side: x side, its slot
const screw = (k, x, y, z, r = 0.0022, s = 'steel') => k.fine(k => { k.cyl(r, 0.0012, { at: [x, y, z], rot: ACROSS, s, n: 10, ch: 0.0004 }); k.blk(0.0014, r * 1.7, 0.0005, { at: [x + Math.sign(x) * 0.0004, y, z], s: 'steelDk', ao: 0.5 }); });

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
    k.box(0.0215, 0.0094, 0.026, { at: [0, 0.0215, -0.105], s: 'alu', r0: 0.0012 });      // (its clamp, up round the rail)
  }
}

// ------------------------------------------------------------------ long-gun parts
const ALONG = [0, Math.PI / 2, 0];      // (an extrusion's profile drawn across the gun (x, y), run along it: z)
// a cross-section (x, y points) run along the gun from z0 (back) to z1 (front)
const runZ = (k, pts, z0, z1, o = {}) => k.ext(pts, z0 - z1, { ...o, rot: ALONG, at: [0, 0, (z0 + z1) / 2] });
// a rounded box section, w wide, from y0 to y1, its corners r
const sect = (w, y0, y1, r) => [[-w / 2, y0, r], [w / 2, y0, r], [w / 2, y1, r], [-w / 2, y1, r]];
// a long gun's pistol grip: its axis through the origin, raked back by ang (finger grooves at the front, a beavertail)
function lgGrip(k, ang = 0.44, o = {}) {
  const P = [[-0.017, 0.046, 0.002], [-0.0175, 0.022, 0.006], [-0.0205, 0.009, 0.006], [-0.0165, -0.004, 0.006], [-0.0195, -0.019, 0.006], [-0.0165, -0.034, 0.006], [-0.019, -0.05, 0.006],
    [-0.0165, -0.064, 0.005], [-0.012, -0.073, 0.004], [0.015, -0.075, 0.006], [0.0205, -0.06, 0.012], [0.0215, -0.02, 0.012], [0.019, 0.022, 0.01], [0.025, 0.038, 0.006], [0.022, 0.046, 0.002]];
  k.ext(P, o.w || 0.027, { s: o.s || 'polymer', b: 0.0065, rr: 0.002, rot: [-ang, 0, 0] });
  k.fine(k => k.ext([[-0.012, 0.016], [-0.013, -0.058, 0.004], [0.014, -0.06, 0.004], [0.0165, 0.016, 0.004]], (o.w || 0.027) + 0.0012, { s: o.s || 'polymer', t: T.KNURL, b: 0.0012, rr: 0.003, rot: [-ang, 0, 0] }));
}
// a trigger guard under a receiver: from z0 (front) to z1 (back), the receiver's underside at y0, its bottom at y1. One
// U-shaped outline (round the outside, back up the inside): a hole that broke through its top edge made a face that
// doesn't add up (js/weapons/kit.js Kit.faults)
function lgGuard(k, z0, z1, y0, y1, o = {}) {
  k.ext([[z0, y0], [z0 - 0.001, y1 + 0.006, 0.004], [z0 + 0.008, y1, 0.004], [z1 - 0.004, y1, 0.004], [z1, y1 + 0.008, 0.003], [z1, y0],
    [z1 - 0.004, y0], [z1 - 0.004, y1 + 0.009, 0.002], [z1 - 0.007, y1 + 0.0045, 0.003], [z0 + 0.011, y1 + 0.0045, 0.003], [z0 + 0.005, y1 + 0.0075, 0.003], [z0 + 0.005, y0]], o.w || 0.012,
    { s: o.s || 'alu', b: 0.0016 });
}
// a barrel along z at height y, from z0 (its root) to z1 (the muzzle), radius r, the bore br (seen down the end)
const barrel = (k, y, z0, z1, r, br, o = {}) => k.lathe([[br, z1, 0], [r, z1, o.ch ?? 0.0008], [r, z0], [br, z0]], { at: [0, y, 0], s: o.s || 'steel', closed: true, n: o.n || 20 });
// an A2-style birdcage flash hider: the cage, its slots round the top and sides (the bottom left shut)
function birdcage(k, y, z0, len = 0.052, r = 0.0108, br = 0.0045) {
  if (k.q === 2) { k.cyl(r, len, { at: [0, y, z0 - len / 2], s: 'steelDk', n: 12 }); return; }
  k.lathe([[br, z0 - len, 0], [r * 0.9, z0 - len, 0.0008], [r, z0 - len + 0.004], [r, z0 - 0.008], [r * 0.82, z0 - 0.003], [r * 0.82, z0], [br, z0]], { at: [0, y, 0], s: 'steelDk', closed: true, n: 18 });
  k.fine(k => { for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) k.blk(0.0032, 0.0024, len * 0.58, { at: [Math.sin(a) * (r - 0.0006), y + Math.cos(a) * (r - 0.0006), z0 - len * 0.55], rot: [0, 0, -a], s: 'steelDk', c: 0x050506, ao: 0.15 }); }, 1);
}
// a muzzle brake: a block with ports out each side
function brake(k, y, z0, len = 0.06, r = 0.012, br = 0.0045) {
  k.lathe([[br, z0 - len, 0], [r * 0.85, z0 - len, 0.001], [r, z0 - len + 0.004], [r, z0 - 0.004], [r * 0.85, z0], [br, z0]], { at: [0, y, 0], s: 'steelDk', closed: true, n: 18 });
  if (k.q < 2) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) k.blk(0.004, r * 1.1, 0.008, { at: [sx * (r - 0.0012), y, z0 - 0.014 - i * 0.015], s: 'steelDk', c: 0x050506, ao: 0.12 });
}
// a red dot on a riser: rail top at y, centred at z; the tube's axis h above the rail. Its lenses, turrets, the cross-bolt
function redDot(k, y, z, o = {}) {
  const r = o.r || 0.0158, L = o.L || 0.064, cy = y + (o.h || 0.04), ri = r - 0.003, s = o.s || 'alu';
  k.box(0.02, cy - y - r * 0.6, 0.034, { at: [0, y + (cy - y - r * 0.6) / 2, z], s, r0: 0.002 });      // (the riser)
  k.fine(k => { k.cyl(0.0045, 0.006, { at: [0.0125, y + 0.006, z], rot: ACROSS, s: 'steelDk', n: 12 }); k.cyl(0.003, 0.03, { at: [0, y + 0.005, z], rot: ACROSS, s: 'stainless', n: 8 }); }, 1);
  k.lathe([[ri, z - L / 2], [r * 0.96, z - L / 2, 0.0006], [r, z - L / 2 + 0.004], [r, z + L / 2 - 0.004], [r * 0.96, z + L / 2, 0.0006], [ri, z + L / 2]], { at: [0, cy, 0], s, closed: true, n: 22 });
  k.fine(k => k.cyl(ri, 0.002, { at: [0, cy, z - L / 2 + 0.006], s: 'lens', n: 18 }), 1); k.fine(k => k.cyl(ri, 0.002, { at: [0, cy, z + L / 2 - 0.004], s: 'glass', n: 18 }));
  k.fine(k => { k.cyl(0.0068, 0.008, { at: [0, cy + r + 0.003, z], rot: DOWN, s, n: 14 }); k.cyl(0.0068, 0.008, { at: [r + 0.003, cy, z], rot: ACROSS, s, n: 14 });
    k.torus(r * 1.01, 0.0012, { at: [0, cy, z - L / 2 + 0.003], s: 'rubber', n: 22 }); });
  return [0, cy, z];
}
// a low-power prism scope (the battle rifle's): a squared body on its own mount, a ribbed objective bell, an eyepiece
function prism(k, y, z, o = {}) {
  const s = o.s || 'alu', cy = y + 0.032;
  k.box(0.024, 0.0185, 0.05, { at: [0, y + 0.0092, z], s, r0: 0.002 }); k.fine(k => k.cyl(0.0055, 0.008, { at: [-0.014, y + 0.006, z], rot: ACROSS, s: 'steelDk', n: 12 }), 1);
  k.ext([[z + 0.04, cy + 0.018, 0.006], [z - 0.035, cy + 0.018, 0.006], [z - 0.045, cy - 0.016, 0.004], [z + 0.045, cy - 0.016, 0.004]], 0.034, { s, b: 0.004, rr: 0.004 });
  k.lathe([[0.016, z - 0.034], [0.0205, z - 0.045, 0.002], [0.0205, z - 0.088, 0.002], [0.0175, z - 0.09], [0.016, z - 0.09]], { at: [0, cy, 0], s, closed: true, n: k.q === 2 ? 12 : 22 });
  k.fine(k => k.cyl(0.016, 0.002, { at: [0, cy, z - 0.084], s: 'lens', n: 18 }), 1);
  if (k.q === 2) k.cyl(0.0155, 0.032, { at: [0, cy, z + 0.056], s: 'rubber', n: 10 }); else k.lathe([[0.012, z + 0.04], [0.0155, z + 0.042, 0.002], [0.0155, z + 0.07, 0.002], [0.0135, z + 0.072], [0.012, z + 0.072]], { at: [0, cy, 0], s: 'rubber', closed: true, n: 18 });
  k.fine(k => k.cyl(0.012, 0.002, { at: [0, cy, z + 0.064], s: 'glass', n: 16 }));
  k.fine(k => { k.cyl(0.0075, 0.007, { at: [0, cy + 0.022, z], rot: DOWN, s, n: 14 }); k.cyl(0.0075, 0.007, { at: [0.02, cy, z], rot: ACROSS, s, n: 14 }); k.box(0.004, 0.006, 0.03, { at: [0, cy + 0.021, z - 0.02], s, r0: 0.0015 }); }, 1);
  return [0, cy, z];
}
// a curved box magazine from its side profile (the rear edge top to bottom, then the front bottom to top), w wide,
// with a base plate under it and ribs down its sides
function curvedMag(k, P, w, o = {}) {
  k.ext(P, w, { s: o.s || 'polymer', b: o.b ?? 0.002, rr: 0.003 });
  const n = P.length, a = P[Math.floor(n / 2) - 1], b2 = P[Math.floor(n / 2)];      // (the bottom corners: the last of the rear edge, the first of the front)
  const mz = (a[0] + b2[0]) / 2, my = (a[1] + b2[1]) / 2, ang = Math.atan2(a[1] - b2[1], a[0] - b2[0]), L = Math.hypot(a[0] - b2[0], a[1] - b2[1]);
  k.box(w + 0.004, 0.007, L + 0.008, { at: [0, my - 0.0025 * Math.cos(ang), mz + 0.0025 * Math.sin(ang)], rot: [-ang, 0, 0], s: o.plate || o.s || 'polymer', r0: 0.002 });
  if (o.ribs) k.fine(k => { for (const sx of [-1, 1]) for (let i = 0; i < o.ribs.length; i++) { const [z, y, rot, l] = o.ribs[i]; k.blk(0.0012, 0.003, l, { at: [sx * (w / 2 + 0.0004), y, z], rot: [rot, 0, 0], s: o.s || 'polymer' }); } });
}
// an M4-style stock on a buffer tube: the tube from z0 back along the bore line y, the stock body, its butt pad
function m4Stock(k, y, z0, o = {}) {
  const s = o.s || 'polymer', zb = o.zb || 0.3;
  k.lathe([[0, zb - 0.03], [0.0145, zb - 0.03, 0.002], [0.0145, z0], [0.0175, z0, 0.0006], [0.0175, z0 + 0.009, 0.0006], [0, z0 + 0.009]].map(p => [p[0], p[1]]), { at: [0, y, 0], s: 'alu', n: 20 });
  k.fine(k => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.blk(0.004, 0.003, 0.0095, { at: [Math.sin(a) * 0.0172, y + Math.cos(a) * 0.0172, z0 + 0.0045], rot: [0, 0, -a], s: 'alu', c: 0x0a0a0b }); } });
  const top = y + 0.024;
  k.ext([[zb - 0.13, top - 0.002, 0.004], [zb - 0.1, top, 0.002], [zb - 0.035, top + 0.008, 0.01], [zb - 0.012, top + 0.016, 0.004], [zb - 0.012, y - 0.105, 0.004], [zb - 0.03, y - 0.1, 0.006], [zb - 0.085, y - 0.03, 0.01], [zb - 0.125, y - 0.022, 0.006]],
    0.04, { s, b: 0.005, rr: 0.002, holes: k.q === 2 ? [] : [[[zb - 0.075, y - 0.006, 0.004], [zb - 0.032, y - 0.006, 0.006], [zb - 0.032, y - 0.066, 0.006]]] });
  k.box(0.042, top + 0.017 - (y - 0.106), 0.014, { at: [0, (top + 0.017 + y - 0.106) / 2, zb - 0.007], s: 'rubber', r0: 0.004 });      // (the butt pad)
  k.fine(k => { k.box(0.012, 0.006, 0.03, { at: [0, y - 0.024, zb - 0.112], s: 'polymer', r0: 0.002 }); k.torus(0.008, 0.0016, { at: [0, y - 0.088, zb - 0.045], rot: [0, Math.PI / 2, 0], s: 'steelDk', n: 12 }); }, 1);
}

// ------------------------------------------------------------------ the SMG
// a compact 9mm sub-machine gun: a stamped steel receiver with its cocking tube over the barrel (the handle on the left,
// out front), a ribbed polymer handguard, a hooded front sight, a polymer trigger group with its grip, a curved steel
// magazine, a collapsing stock on two rails, a small red dot on a claw rail
function smg(k) {
  const yb = 0.058;
  k.part('body');
  k.ext([[0.07, 0.083, 0.012], [-0.155, 0.083, 0.006], [-0.16, 0.074, 0.003], [-0.16, 0.036, 0.004], [0.07, 0.036, 0.004]], 0.034, { s: 'steel', b: 0.004, rr: 0.002 });      // (the receiver)
  k.lathe([[0, 0.0692], [0.0175, 0.0692, 0.0015], [0.0175, 0.075, 0.0015], [0, 0.0762]], { at: [0, 0.06, 0], s: 'polymer', n: 18 });      // (its rear cap)
  k.lathe([[0, -0.155], [0.0125, -0.155, 0.001], [0.0125, -0.305, 0.002], [0.009, -0.31], [0, -0.31]], { at: [0, 0.074, 0], s: 'steel', n: 18 });      // (the cocking tube)
  k.fine(k => k.blk(0.003, 0.004, 0.06, { at: [-0.0118, 0.074, -0.255], s: 'steelDk', c: 0x060607, ao: 0.2 }), 1);      // (the handle's slot)
  barrel(k, yb, -0.16, -0.322, 0.0085, 0.0045);
  k.lathe([[0.0045, -0.338], [0.0098, -0.338, 0.0008], [0.0098, -0.33], [0.011, -0.328, 0.0006], [0.011, -0.322], [0.0045, -0.322]], { at: [0, yb, 0], s: 'steelDk', closed: true, n: 18 });      // (the three-lug muzzle)
  k.fine(k => { for (const a of [0, 2.1, -2.1]) k.box(0.004, 0.003, 0.007, { at: [Math.sin(a) * 0.0112, yb + Math.cos(a) * 0.0112, -0.325], rot: [0, 0, -a], s: 'steelDk', r0: 0.0008 }); }, 1);
  // the front sight: a ring hood over a post on the tube's nose
  k.box(0.012, 0.012, 0.016, { at: [0, 0.088, -0.298], s: 'steel', r0: 0.003 }); k.torus(0.0095, 0.0018, { at: [0, 0.1, -0.298], s: 'steel', n: 18, rs: 6 }); k.fine(k => k.box(0.0018, 0.008, 0.003, { at: [0, 0.098, -0.298], s: 'steelDk', r0: 0.0006 }));
  // the handguard: ribbed polymer round the barrel and under the tube
  runZ(k, [[-0.0215, 0.052, 0.01], [-0.019, 0.028, 0.009], [0.019, 0.028, 0.009], [0.0215, 0.052, 0.01], [0.0165, 0.068, 0.004], [-0.0165, 0.068, 0.004]], -0.163, -0.288, { s: 'polymer', b: 0.004, rr: 0.002 });
  k.fine(k => { for (let i = 0; i < 6; i++) k.blk(0.0442, 0.0035, 0.0045, { at: [0, 0.046 - (i % 2) * 0.006, -0.18 - i * 0.019], s: 'polymer', c: 0x0b0b0c, ao: 0.4 }); }, 1);
  // the claw rail on top, the red dot; the ejection port (right) and its deflector
  rail(k, 0.093, 0.045, -0.12, 0.02);
  for (const z of [0.03, -0.105]) k.box(0.034, 0.008, 0.012, { at: [0, 0.087, z], s: 'steel', r0: 0.002 });      // (the claw mounts: the rail sits on these)
  redDot(k, 0.093, -0.03, { h: 0.032, L: 0.056, r: 0.0145 });
  k.box(0.002, 0.016, 0.042, { at: [0.0166, 0.066, -0.072], s: 'steelDk', c: 0x070708, ao: 0.25, r0: 0.0012 }); k.fine(k => k.box(0.003, 0.012, 0.03, { at: [0.0158, 0.066, -0.07], s: 'bare', r0: 0.001 }), 1);
  // the trigger group: housing under the receiver, the guard, the grip, the selector; pins through it
  k.ext([[0.045, 0.037], [0.045, 0.024, 0.004], [0.02, 0.018, 0.004], [-0.072, 0.018, 0.003], [-0.072, 0.037]], 0.03, { s: 'polymer', b: 0.003 });
  lgGuard(k, -0.07, -0.016, 0.019, -0.004, { s: 'polymer', w: 0.014 });
  trigger(k, -0.044, 0.0135, { s: 'steel', tab: false });
  lgGrip(k, 0.28, { w: 0.029 });
  k.fine(k => { k.box(0.0025, 0.0055, 0.016, { at: [-0.0165, 0.03, 0.022], rot: [0.6, 0, 0], s: 'steelDk', r0: 0.0012 }); k.cyl(0.0042, 0.003, { at: [-0.0155, 0.03, 0.018], rot: ACROSS, s: 'steelDk', n: 12 }); });
  pin(k, 0.028, 0.035, 0.0312, 0.0022); pin(k, 0.028, -0.062, 0.0312, 0.0022);
  // the magazine well and its release
  k.ext([[-0.072, 0.037], [-0.072, 0.003, 0.002], [-0.116, 0.003, 0.002], [-0.12, 0.037]], 0.03, { s: 'steel', b: 0.0025 });
  k.fine(k => k.box(0.016, 0.005, 0.008, { at: [0, 0.006, -0.068], s: 'steelDk', r0: 0.0015 }), 1);
  // the stock: two rails along the receiver, the butt cap
  for (const sx of [-1, 1]) k.box(0.005, 0.009, 0.17, { at: [sx * 0.0195, 0.064, 0.135], s: 'steel', r0: 0.0025 });
  k.ext([[0.205, 0.1, 0.006], [0.228, 0.1, 0.004], [0.228, 0.005, 0.004], [0.214, 0.0, 0.006], [0.205, 0.03, 0.004]], 0.044, { s: 'rubber', b: 0.005, rr: 0.002 });
  k.box(0.046, 0.016, 0.02, { at: [0, 0.064, 0.205], s: 'polymer', r0: 0.004 });
  // ---- the cocking handle (it's pulled back to load)
  k.part('act');
  k.box(0.015, 0.006, 0.008, { at: [-0.0165, 0.074, -0.27], s: 'steelDk', r0: 0.0015 });
  k.ext([[-0.262, 0.0, 0.003], [-0.284, 0.0, 0.003], [-0.282, 0.012, 0.004], [-0.264, 0.014, 0.004]].map(p => [p[0], p[1] + 0.068, p[2]]), 0.012, { at: [-0.03, 0, 0], s: 'polymer', b: 0.003 });
  // ---- the magazine: curved steel, its base plate; a round on top
  k.part('mag');
  curvedMag(k, [[-0.076, 0.04], [-0.076, 0.0], [-0.08, -0.05, 0.04], [-0.088, -0.1, 0.04], [-0.098, -0.142], [-0.141, -0.136], [-0.128, -0.09, 0.04], [-0.118, -0.045, 0.04], [-0.112, 0.0], [-0.112, 0.04]], 0.0215,
    { s: 'steelDk', plate: 'polymer' });
}

// ------------------------------------------------------------------ the pump shotgun
// a 12 gauge pump: steel receiver (ejection port right, loading port under it), barrel with a bead, the magazine tube
// under it with its cap, the ribbed pump on its action bars, a synthetic stock with a pistol-grip wrist and a rubber pad,
// a shell carrier on the left with spare shells
function pumpGun(k) {
  const yb = 0.056, ym = 0.025;
  k.part('body');
  k.ext([[0.012, 0.081, 0.004], [-0.19, 0.081, 0.004], [-0.192, 0.012, 0.003], [-0.058, 0.012, 0.002], [-0.05, 0.016, 0.003], [0.012, 0.016, 0.002], [0.022, 0.07, 0.01]], 0.034, { s: 'steel', b: 0.0045, rr: 0.002 });
  pin(k, 0.021, -0.006, 0.0345, 0.0021); pin(k, 0.021, -0.05, 0.0345, 0.0021);      // (the trigger plate's pins)
  k.box(0.002, 0.024, 0.07, { at: [0.0166, 0.058, -0.098], s: 'steelDk', c: 0x060607, ao: 0.25, r0: 0.002 }); k.fine(k => k.box(0.003, 0.016, 0.05, { at: [0.0158, 0.058, -0.1], s: 'bare', r0: 0.0015 }), 1);      // (the port, the bolt in it)
  k.box(0.022, 0.002, 0.09, { at: [0, 0.0115, -0.12], s: 'steelDk', c: 0x060607, ao: 0.25, r0: 0.0008 });      // (the loading port)
  barrel(k, yb, -0.19, -0.628, 0.0112, 0.0093, { n: 22 });
  k.fine(k => { k.box(0.0075, 0.0035, 0.4, { at: [0, yb + 0.0132, -0.42], s: 'steelDk', r0: 0.0012 }); for (let i = 0; i < 9; i++) k.blk(0.0045, 0.003, 0.006, { at: [0, yb + 0.0105, -0.25 - i * 0.042], s: 'steelDk' }); }, 1);      // (the vent rib)
  k.sphere(0.0024, { at: [0, yb + (k.q === 2 ? 0.0125 : 0.0155), -0.622], s: 'nickel', n: 10 });      // (the bead: on the rib, or the barrel far off)
  k.lathe([[0, -0.19], [0.0128, -0.19, 0.001], [0.0128, -0.574], [0, -0.574]], { at: [0, ym, 0], s: 'steel', n: 18 });      // (the magazine tube)
  k.lathe([[0, -0.574], [0.0145, -0.574, 0.001], [0.0145, -0.596, 0.003], [0.009, -0.603], [0, -0.603]], { at: [0, ym, 0], s: 'steelDk', n: 18 });      // (its cap)
  k.fine(k => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; k.blk(0.0018, 0.0012, 0.016, { at: [Math.sin(a) * 0.0148, ym + Math.cos(a) * 0.0148, -0.586], rot: [0, 0, -a], s: 'steelDk' }); } });
  k.ext([[-0.555, yb + 0.006, 0.004], [-0.57, yb + 0.006, 0.004], [-0.57, ym - 0.008, 0.006], [-0.555, ym - 0.008, 0.006]], 0.026, { s: 'steelDk', b: 0.003 });      // (the clamp, barrel to tube)
  // the trigger plate, its guard and trigger, the safety, the slide release
  k.ext([[0.012, 0.017], [0.012, 0.0, 0.004], [-0.06, 0.004, 0.004], [-0.062, 0.017]], 0.03, { s: 'alu', b: 0.0025 });
  lgGuard(k, -0.064, -0.012, 0.004, -0.022, { s: 'alu', w: 0.012 });
  trigger(k, -0.042, -0.006, { s: 'steel', tab: false });
  k.fine(k => { k.cyl(0.0042, 0.032, { at: [0, 0.009, 0.0], rot: ACROSS, s: 'steelDk', n: 12 }); k.cyl(0.0043, 0.001, { at: [0.016, 0.009, 0.0], rot: ACROSS, s: 'polyRed', n: 12 }); k.box(0.003, 0.009, 0.004, { at: [-0.0165, 0.0, -0.06], rot: [0.4, 0, 0], s: 'steelDk', r0: 0.001 }); });
  // the stock: wrist and pistol grip, comb, butt; the recoil pad
  k.ext([[0.012, 0.081, 0.002], [0.05, 0.064, 0.02], [0.14, 0.05, 0.04], [0.31, 0.046, 0.006], [0.31, -0.084, 0.006], [0.26, -0.07, 0.04], [0.12, -0.032, 0.03], [0.05, -0.016, 0.012], [0.03, -0.03, 0.01], [0.036, -0.06, 0.008],
    [0.03, -0.072, 0.005], [-0.006, -0.07, 0.005], [-0.012, -0.05, 0.008], [-0.019, -0.022, 0.01], [-0.02, 0.0, 0.006], [-0.012, 0.004, 0.004], [0.012, 0.016, 0.002]], 0.04, { s: 'polymer', b: 0.0125, rr: 0.002 });
  k.fine(k => k.ext([[-0.012, -0.012], [0.024, -0.02, 0.004], [0.03, -0.056, 0.006], [0.022, -0.064, 0.004], [-0.004, -0.064, 0.004], [-0.012, -0.045, 0.006]], 0.0405, { s: 'polymer', t: T.KNURL, b: 0.004, rr: 0.002 }), 1);
  k.ext([[0.308, 0.047, 0.004], [0.33, 0.049, 0.006], [0.334, -0.084, 0.006], [0.31, -0.087, 0.004]], 0.044, { s: 'rubber', b: 0.006 });
  k.fine(k => { k.torus(0.0085, 0.0017, { at: [0, -0.08, 0.27], rot: [0, Math.PI / 2, 0], s: 'steelDk', n: 12 }); }, 1);
  // the shell carrier on the left: a plate, six shells standing in it (brass down)
  k.box(0.0035, 0.05, 0.13, { at: [-0.0192, 0.05, -0.105], s: 'alu', r0: 0.002 });
  if (k.q === 2) k.box(0.0205, 0.066, 0.123, { at: [-0.0298, 0.054, -0.104], s: 'polyRed', r0: 0.005 });      // (far off: the row as one)
  else for (let i = 0; i < 6; i++) { const z = -0.155 + i * 0.0205;
    k.cyl(0.0102, 0.052, { at: [-0.0298, 0.061, z], rot: DOWN, s: 'polyRed', n: 12 }); k.cyl(0.0108, 0.014, { at: [-0.0298, 0.03, z], rot: DOWN, s: 'brass', n: 12 }); }
  // ---- the pump: ribbed, round the tube, on its two action bars
  k.part('act');
  const PR = 0.0228, PP = [[0.0136, -0.212], [0.0205, -0.215, 0.003], [PR, -0.24, 0.006]];
  if (k.q === 0) for (let i = 0; i < 9; i++) { const z = -0.2505 - i * 0.0135; PP.push([PR, z], [PR - 0.0024, z - 0.0016], [PR - 0.0024, z - 0.0054], [PR, z - 0.007]); }      // (its grooves, cut in)
  PP.push([PR, -0.37, 0.006], [0.021, -0.392, 0.004], [0.0145, -0.396], [0.0136, -0.396]);
  k.lathe(PP, { at: [0, ym + 0.004, 0], s: 'polymer', closed: true, n: 22 });
  if (k.q === 0) for (let i = 0; i < 9; i++) { const z = -0.2505 - i * 0.0135; k.lathe([[PR - 0.00234, z - 0.0016], [PR - 0.00234, z - 0.0054]], { at: [0, ym + 0.004, 0], s: 'polymer', c: 0x0a0a0b, ao: 0.4, n: 22 }); }      // (the grooves' floors in shadow)
  for (const sx of [-1, 1]) k.box(0.0024, 0.006, 0.07, { at: [sx * 0.0142, ym + 0.006, -0.18], s: 'steel', r0: 0.001 });
}

// ------------------------------------------------------------------ the assault rifle (and the battle rifle)
// an AR-pattern carbine: flat-top upper (rail, forward assist, ejection port and its deflector), the lower (magazine
// well, bolt catch, selector, release), the pistol grip, a free-float handguard with slots and a full-length rail,
// barrel and birdcage, folding sights, a red dot, a curved polymer magazine, an M4-style stock. v: the battle rifle's
// differences (tan, a longer barrel and handguard, a muzzle brake, a straight 20-round magazine, a prism scope)
function rifle(k, v = {}) {
  const yb = 0.07, top = 0.098, s = v.s || 'alu', sp = v.sp || 'polymer', zf = v.zf || -0.44, zm = v.zm || -0.505;
  k.part('body');
  // the upper: receiver body, its rail, the deflector and forward assist (right), the port; the barrel nut ring
  k.ext([[0.086, top - 0.007, 0.002], [0.086, 0.056, 0.003], [0.064, 0.052], [-0.13, 0.052], [-0.15, 0.057, 0.006], [-0.163, 0.061, 0.002], [-0.163, top - 0.007, 0.002]], 0.032, { s, b: 0.0028, rr: 0.002 });
  rail(k, top, 0.086, -0.163, 0.021, { s });
  k.ext([[-0.05, top - 0.008, 0.003], [-0.03, top - 0.008, 0.003], [-0.027, 0.074, 0.004], [-0.05, 0.072]], 0.006, { at: [0.0175, 0, 0], s, b: 0.0015 });
  k.cyl(0.0068, 0.04, { at: [0.0168, 0.075, 0.052], s, n: 14 }); k.cyl(0.0075, 0.008, { at: [0.0168, 0.075, 0.076], s: 'steelDk', n: 14 });
  k.box(0.002, 0.017, 0.056, { at: [0.0162, 0.074, -0.083], s: 'steelDk', c: 0x060607, ao: 0.25, r0: 0.0015 }); k.fine(k => k.box(0.003, 0.011, 0.045, { at: [0.0154, 0.074, -0.083], s: 'bare', r0: 0.0012 }), 1);
  k.fine(k => k.box(0.0015, 0.02, 0.058, { at: [0.0176, 0.062, -0.083], rot: [0, 0, -0.5], s, r0: 0.001 }), 1);      // (the dust cover, open)
  // the lower: body with the magazine well and its flare, the receiver extension's housing; bolt catch, selector, release
  k.ext([[0.09, 0.052], [0.09, 0.043, 0.005], [0.062, 0.034, 0.006], [0.02, 0.031, 0.004], [-0.084, 0.031, 0.002], [-0.086, -0.003, 0.003], [-0.158, 0.0, 0.004], [-0.152, 0.052, 0.002]], 0.033, { s, b: 0.0028, rr: 0.002 });
  k.ext([[-0.084, 0.006], [-0.083, -0.007, 0.002], [-0.162, -0.004, 0.002], [-0.16, 0.009]], 0.037, { s, b: 0.002 });
  lgGuard(k, -0.086, -0.018, 0.031, 0.005, { s });
  trigger(k, -0.055, 0.0215, { s: 'steel', tab: false });
  k.fine(k => { k.box(0.0026, 0.011, 0.016, { at: [-0.0178, 0.042, -0.094], s: 'steelDk', r0: 0.0012 }); k.box(0.0026, 0.0055, 0.017, { at: [-0.0178, 0.045, 0.004], rot: [0.5, 0, 0], s: 'steelDk', r0: 0.0012 });
    k.cyl(0.0048, 0.003, { at: [0.0175, 0.04, -0.079], rot: ACROSS, s: 'steelDk', n: 12 }); }, 1);
  pin(k, 0.056, -0.148, 0.0335, 0.0022); pin(k, 0.056, 0.072, 0.0335, 0.0022); pin(k, 0.041, -0.05, 0.0335, 0.0018); pin(k, 0.041, -0.032, 0.0335, 0.0018);
  lgGrip(k, 0.44, { s: sp });
  // the barrel, its muzzle device; the handguard (slots each side), its rail, the folding sights
  barrel(k, yb, -0.163, zm, 0.0095, 0.0028);
  if (v.brake) brake(k, yb, zm); else birdcage(k, yb, zm);
  runZ(k, sect(0.044, 0.036, top - 0.006, 0.01), -0.162, zf, { s, b: 0.003, rr: 0.002 });
  rail(k, top, -0.163, zf, 0.021, { s });
  k.fine(k => { const n = Math.floor((-0.2 - zf) / 0.042); for (let i = 0; i < n; i++) for (const sx of [-1, 1]) k.blk(0.0016, 0.0075, 0.03, { at: [sx * 0.0218, 0.062, -0.205 - i * 0.042], s, c: 0x050506, ao: 0.25 });
    if (k.q === 0) for (let i = 0; i < n; i++) k.blk(0.0075, 0.0016, 0.03, { at: [0, 0.0362, -0.205 - i * 0.042], s, c: 0x050506, ao: 0.25 }); }, 1);
  k.box(0.016, 0.009, 0.03, { at: [0, top + 0.0045, zf + 0.022], s, r0: 0.002 }); k.box(0.014, 0.008, 0.028, { at: [0, top + 0.004, 0.066], s, r0: 0.002 });      // (the folded sights)
  // the stock
  m4Stock(k, yb, 0.09, { s: sp, zb: v.zb || 0.3 });
  // the optic
  if (v.prism) prism(k, top, -0.03, { s }); else redDot(k, top, -0.03);
  // ---- the charging handle
  k.part('act');
  k.box(0.008, 0.006, 0.03, { at: [0, top - 0.003, 0.074], s, r0: 0.0012 }); k.ext([[0.086, 0.0], [0.096, 0.0, 0.002], [0.098, 0.009, 0.003], [0.086, 0.009]].map(p => [p[0], p[1] + top - 0.012]), 0.044, { s, b: 0.002, rr: 0.0015 });
  // ---- the magazine
  k.part('mag');
  if (v.straight) curvedMag(k, [[-0.089, 0.05], [-0.089, 0.0], [-0.091, -0.06, 0.03], [-0.096, -0.092], [-0.158, -0.085], [-0.155, -0.055, 0.03], [-0.154, 0.0], [-0.154, 0.05]], 0.026, { s: v.magS || 'steelDk', ribs: [[-0.12, -0.03, 0.05, 0.05]] });
  else curvedMag(k, [[-0.089, 0.05], [-0.089, 0.0], [-0.093, -0.04, 0.05], [-0.102, -0.08, 0.05], [-0.115, -0.115, 0.03], [-0.128, -0.14], [-0.2, -0.125], [-0.185, -0.1, 0.03], [-0.171, -0.068, 0.05], [-0.159, -0.034, 0.05], [-0.154, 0.0], [-0.154, 0.05]], 0.0232,
    { s: v.magS || 'polymer', ribs: [[-0.142, -0.085, 0.42, 0.055], [-0.15, -0.1, 0.42, 0.055]] });
}

// ------------------------------------------------------------------ the flamethrower
// a hand-held flamethrower: an olive valve body (a tube) with a rubber end cap, a rail and folding sights on it, a polymer
// trigger housing and pistol grip (the igniter switch under its red cover on the right), a red fuel tank slung under it
// (its gauge, straps and valve: it drops out to reload; the feed hose stays), a front grip, the stainless wand in a
// slotted heat shield, a brass nozzle, the igniter rod under it. The action is the priming knob on the left
function flamer(k) {
  const yb = 0.062, R = 0.027, ry = yb + R + 0.008, ty = yb - R - 0.033, Rt = 0.033, tz0 = -0.105, tz1 = -0.268;
  k.part('body');
  // the valve body, its end cap (rubber, ribbed), the bands round it, a sling loop
  k.lathe([[0, 0.1], [R - 0.004, 0.1], [R, 0.096, 0.003], [R, -0.305, 0.003], [R - 0.006, -0.32, 0.004], [0.014, -0.32], [0, -0.32]], { at: [0, yb, 0], s: 'aluOD', n: 28 });
  k.lathe([[0, 0.132], [0.025, 0.132, 0.004], [0.0285, 0.126, 0.003], [0.0285, 0.1], [0, 0.1]], { at: [0, yb, 0], s: 'rubber', n: 28 });
  k.fine(k => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; k.blk(0.0024, 0.0016, 0.016, { at: [Math.sin(a) * 0.0288, yb + Math.cos(a) * 0.0288, 0.114], rot: [0, 0, -a], s: 'rubber' }); } });
  k.fine(k => { for (const z of [0.088, -0.29]) k.lathe([[R - 0.001, z - 0.006], [R + 0.0016, z - 0.006], [R + 0.0016, z + 0.006], [R - 0.001, z + 0.006]], { at: [0, yb, 0], s: 'steelDk', n: 28 }); }, 1);
  k.fine(k => k.torus(0.0062, 0.0015, { at: [0, yb - R - 0.0048, 0.075], rot: [0, Math.PI / 2, 0], s: 'steelDk', n: 12 }), 1);
  // on top: the rail's mount and the rail, the folding sights (an aperture at the back, a post between ears at the front)
  k.box(0.018, 0.006, 0.23, { at: [0, ry - 0.0085, -0.125], s: 'aluOD', r0: 0.0015 });
  rail(k, ry, -0.012, -0.24, 0.021, { s: 'alu' });
  k.box(0.018, 0.012, 0.02, { at: [0, ry + 0.006, -0.035], s: 'alu', r0: 0.002 }); k.fine(k => k.torus(0.0046, 0.0016, { at: [0, ry + 0.0165, -0.035], s: 'steelDk', n: 16, rs: 6 }), 1);
  k.box(0.018, 0.012, 0.016, { at: [0, ry + 0.006, -0.225], s: 'alu', r0: 0.002 }); k.fine(k => { for (const sx of [-1, 1]) k.box(0.003, 0.012, 0.01, { at: [sx * 0.0075, ry + 0.016, -0.225], s: 'alu', r0: 0.001 }); }, 1);
  k.box(0.0026, 0.01, 0.003, { at: [0, ry + 0.0115, -0.225], s: 'steelDk', r0: 0.0006 });
  // the trigger housing under it: guard, trigger, grip; the igniter switch (right) under its red cover; pins
  k.ext([[0.062, 0.05], [0.062, 0.04, 0.004], [0.046, 0.026, 0.006], [-0.1, 0.026, 0.004], [-0.106, 0.036, 0.004], [-0.106, 0.05]], 0.03, { s: 'polymer', b: 0.003, rr: 0.002 });
  lgGuard(k, -0.086, -0.018, 0.026, 0.0, { s: 'polymer' });
  trigger(k, -0.055, 0.0165, { s: 'steel', tab: false });
  lgGrip(k, 0.44, { s: 'polymer' });
  k.box(0.005, 0.014, 0.026, { at: [0.0165, 0.038, -0.07], s: 'polymer', r0: 0.0015 }); k.box(0.004, 0.011, 0.021, { at: [0.0205, 0.0385, -0.07], rot: [0.12, 0, 0], s: 'paintRed', r0: 0.0015 });
  pin(k, 0.036, 0.04, 0.0305, 0.0019); pin(k, 0.036, -0.03, 0.0305, 0.0019);
  // its data plate (right), four screws
  k.box(0.004, 0.017, 0.064, { at: [R - 0.0006, yb + 0.002, -0.16], s: 'paintBlk', r0: 0.0015 });
  for (const z of [-0.133, -0.187]) for (const dy of [-0.0045, 0.0085]) screw(k, R + 0.0016, yb + dy, z, 0.0016, 'stainless');
  // the feed hose from the tank's valve up into the housing; the front grip and its clamp
  k.fine(k => { k.cyl(0.0042, 0.02, { at: [0, ty + 0.0185, -0.099], rot: DOWN, s: 'rubber', n: 12 });
    for (const z of [-0.135, -0.24]) k.box(0.03, 0.012, 0.012, { at: [0, yb - R, z], s: 'steelDk', r0: 0.002 }); }, 1);      // (the hose; the tank's saddles)
  k.box(0.022, 0.009, 0.034, { at: [0, yb - R + 0.001, -0.291], s: 'alu', r0: 0.002 });
  k.ext([[-0.277, 0.032, 0.002], [-0.305, 0.032, 0.002], [-0.303, -0.044, 0.01], [-0.28, -0.046, 0.008]], 0.026, { s: 'polymer', b: 0.008 });
  k.fine(k => { for (let i = 0; i < 4; i++) k.torus(0.0128, 0.0012, { at: [0, 0.008 - i * 0.0105, -0.2912], rot: [Math.PI / 2, 0, 0], s: 'polymer', sc: [1, 1.05, 1], n: 16, rs: 5 }); });
  // the wand: its collar, the slotted heat shield round it, the brass nozzle; the igniter rod under it, its clamps, the electrode
  k.fine(k => k.lathe([[0.0095, -0.312], [0.0165, -0.312, 0.001], [0.0165, -0.33, 0.001], [0.0095, -0.33]], { at: [0, yb, 0], s: 'steel', n: 6, closed: true }), 1);
  k.cyl(0.0095, 0.19, { at: [0, yb, -0.415], s: 'stainless', n: 16 });
  k.lathe([[0.0095, -0.335], [0.0186, -0.336, 0.0012], [0.0186, -0.49, 0.0012], [0.0095, -0.491]], { at: [0, yb, 0], s: 'steelDk', n: 22, closed: true });
  k.fine(k => { for (const a of [-1.9, -1.15, -0.4, 0.4, 1.15, 1.9]) for (let i = 0; i < 6; i++) k.blk(0.0068, 0.0016, 0.016, { at: [Math.sin(a) * 0.0182, yb + Math.cos(a) * 0.0182, -0.352 - i * 0.0235], rot: [0, 0, -a], s: 'steelDk', c: 0x050506, ao: 0.2 }); });
  if (k.q === 2) k.cyl(0.0128, 0.046, { at: [0, yb, -0.523], s: 'brass', n: 8 });
  else k.lathe([[0.0036, -0.546, 0], [0.0092, -0.546, 0.0008], [0.0092, -0.538], [0.0078, -0.532], [0.0128, -0.526, 0.001], [0.0128, -0.505, 0.001], [0.0108, -0.5], [0.0036, -0.5]], { at: [0, yb, 0], s: 'brass', n: 12, closed: true });
  const iy = yb - 0.0235;
  k.fine(k => { k.cyl(0.0028, 0.218, { at: [0, iy, -0.421], s: 'stainless', n: 10 }); k.cyl(0.0042, 0.016, { at: [0, iy, -0.522], s: 'white', n: 12 });
    k.blk(0.0016, 0.013, 0.0016, { at: [0, iy + 0.0075, -0.5302], s: 'stainless' }); for (const z of [-0.37, -0.46]) k.box(0.008, 0.0065, 0.008, { at: [0, iy + 0.0045, z], s: 'steelDk', r0: 0.001 }); }, 1);
  // ---- the priming knob (left), in its slot
  k.part('act');
  k.cyl(0.003, 0.009, { at: [-R - 0.0035, yb, -0.03], rot: ACROSS, s: 'steel', n: 10 }); k.cyl(0.0068, 0.011, { at: [-R - 0.0125, yb, -0.03], rot: ACROSS, s: 'polymer', n: 16 });      // (a stem, its knurled head)
  k.part('body'); k.fine(k => k.blk(0.0016, 0.0045, 0.045, { at: [-R + 0.0004, yb, -0.01], s: 'aluOD', c: 0x080808, ao: 0.3 }), 1);
  // ---- the fuel tank (the magazine): domed ends, a white band, two straps, the gauge on its right, the valve at the back
  k.part('mag');
  k.lathe([[0, tz1], [0.02, tz1 + 0.002, 0.008], [Rt, tz1 + 0.016, 0.012], [Rt, tz0 - 0.016, 0.012], [0.02, tz0 - 0.002, 0.008], [0, tz0]], { at: [0, ty, 0], s: 'paintRed', n: 28 });
  k.lathe([[Rt + 0.0003, -0.198], [Rt + 0.0003, -0.176]], { at: [0, ty, 0], s: 'white', n: 28 });
  k.fine(k => { for (const z of [-0.135, -0.24]) k.lathe([[Rt - 0.001, z - 0.005], [Rt + 0.0014, z - 0.005], [Rt + 0.0014, z + 0.005], [Rt - 0.001, z + 0.005]], { at: [0, ty, 0], s: 'fabricBk', n: 28 }); }, 1);
  k.cyl(0.0115, 0.008, { at: [Rt + 0.002, ty, -0.155], rot: ACROSS, s: 'steel', n: 18 });
  k.fine(k => { k.cyl(0.0094, 0.0008, { at: [Rt + 0.0063, ty, -0.155], rot: ACROSS, s: 'white', n: 18 }); k.fine(k => k.torus(0.0103, 0.0013, { at: [Rt + 0.0062, ty, -0.155], rot: [0, Math.PI / 2, 0], s: 'steel', n: 18, rs: 5 }));
    k.blk(0.0006, 0.0072, 0.0012, { at: [Rt + 0.007, ty + 0.0022, -0.1546], rot: [0.6, 0, 0], s: 'paintRed' }); }, 1);
  k.lathe([[0, -0.093], [0.0072, -0.093, 0.001], [0.0072, -0.106], [0, -0.106]], { at: [0, ty + 0.008, 0], s: 'brass', n: 12 });
  k.fine(k => k.torus(0.0085, 0.0016, { at: [0, ty + 0.008, -0.1], s: 'paintRed', n: 14, rs: 5 }), 1);
}

// ------------------------------------------------------------------ the sniper rifle
// a bolt-action precision rifle in an aluminium chassis: a round steel action with its rail, the chassis (magazine well,
// guard, grip), a free-float handguard with slots, a fluted heavy barrel and a brake, a skeleton stock with a cheek riser
// and a butt pad, a folded bipod, a big scope in two rings (its turrets, the bell, the eyepiece). The bolt is the action:
// it turns up and comes back (built round its own axis: actAt), the magazine is a detachable box
function sniper(k) {
  const yb = 0.07, rr = 0.0175, top = yb + rr + 0.0075, ys = top + 0.027, s = 'aluOD';
  k.part('body');
  // the action: the receiver, its port (right), the safety; the rail on its mount
  k.lathe([[0, -0.165], [0.0165, -0.165, 0.002], [rr, -0.158], [rr, 0.066], [0.016, 0.072, 0.002], [0, 0.072]], { at: [0, yb, 0], s: 'steel', n: 26 });
  k.blk(0.002, 0.013, 0.062, { at: [0.0166, yb + 0.004, -0.03], s: 'steelDk', c: 0x060607, ao: 0.25 }); k.fine(k => k.blk(0.003, 0.009, 0.05, { at: [0.0158, yb + 0.004, -0.03], s: 'bare' }), 1);
  k.fine(k => k.box(0.004, 0.006, 0.012, { at: [0.0172, yb + 0.006, 0.058], s: 'steelDk', r0: 0.0012 }), 1);
  k.box(0.018, 0.008, 0.235, { at: [0, yb + rr - 0.002, -0.0475], s: 'steel', r0: 0.002 });
  rail(k, top, 0.07, -0.165, 0.021, { s: 'steel' });
  // the chassis: holds the action (its top up the action's sides), the magazine well, the guard and trigger, the grip
  k.ext([[0.098, yb + 0.006], [0.098, 0.034, 0.004], [0.06, 0.031, 0.006], [-0.086, 0.031, 0.003], [-0.09, 0.025, 0.002], [-0.155, 0.025, 0.003], [-0.16, 0.034, 0.004], [-0.2, 0.04, 0.004], [-0.2, yb + 0.006]], 0.04, { s, b: 0.003, rr: 0.002 });
  lgGuard(k, -0.086, -0.018, 0.031, 0.005, { s });
  trigger(k, -0.055, 0.0215, { s: 'steel', tab: false });
  lgGrip(k, 0.44, { s: 'polymer' });
  k.fine(k => k.box(0.012, 0.004, 0.008, { at: [0, 0.0235, -0.094], rot: [0.5, 0, 0], s: 'steelDk', r0: 0.001 }), 1);      // (the magazine's release paddle)
  pin(k, 0.045, 0.075, 0.0405, 0.0022); pin(k, 0.045, -0.178, 0.0405, 0.0022);
  // the handguard: slots down its sides and under it, a sling cup; the barrel (fluted past it) and the brake
  runZ(k, sect(0.05, yb - 0.034, yb + 0.019, 0.01), -0.2, -0.56, { s, b: 0.003, rr: 0.002 });
  k.fine(k => rail(k, top, -0.205, -0.345, 0.021, { s: 'steel' }), 1);
  k.fine(k => { for (let i = 0; i < 7; i++) { const z = -0.245 - i * 0.045; for (const sx of [-1, 1]) k.blk(0.0016, 0.008, 0.032, { at: [sx * 0.0251, yb - 0.008, z], s, c: 0x050506, ao: 0.25 });
    if (k.q === 0) k.blk(0.008, 0.0016, 0.032, { at: [0, yb - 0.0341, z], s, c: 0x050506, ao: 0.25 }); } }, 1);
  k.fine(k => k.cyl(0.0068, 0.004, { at: [-0.0255, yb - 0.01, -0.53], rot: ACROSS, s: 'steelDk', n: 14 }));
  barrel(k, yb, -0.165, -0.742, 0.0115, 0.0038, { n: 22 });
  k.fine(k => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; k.blk(0.0034, 0.0014, 0.15, { at: [Math.sin(a) * 0.011, yb + Math.cos(a) * 0.011, -0.64], rot: [0, 0, -a], s: 'steelDk', c: 0x0b0b0c, ao: 0.4 }); } });
  brake(k, yb, -0.742, 0.07, 0.0145, 0.0045);
  // the bipod on the handguard's front, its two legs folded back flat under it (their inner tubes, feet)
  k.fine(k => { k.box(0.034, 0.011, 0.026, { at: [0, yb - 0.0385, -0.536], s: 'steelDk', r0: 0.002 });
    for (const sx of [-1, 1]) { k.cyl(0.0045, 0.165, { at: [sx * 0.0115, yb - 0.0385, -0.452], s: 'alu', n: 10 });
      k.fine(k => { k.cyl(0.0033, 0.024, { at: [sx * 0.0115, yb - 0.0385, -0.36], s: 'stainless', n: 8 }); k.cyl(0.0062, 0.012, { at: [sx * 0.0115, yb - 0.0385, -0.342], s: 'rubber', n: 10 }); }); } }, 1);
  // the stock: a skeleton frame, a cheek riser (its wheel, left), the butt pad, a sling cup
  k.ext([[0.095, yb + 0.004], [0.322, yb + 0.004, 0.004], [0.336, yb - 0.004, 0.006], [0.336, -0.072, 0.006], [0.33, -0.08, 0.004], [0.27, -0.068, 0.02], [0.18, -0.03, 0.02], [0.12, 0.004, 0.01], [0.098, 0.03, 0.004], [0.095, 0.04]], 0.036,
    { s, b: 0.005, rr: 0.002, holes: k.q === 2 ? [] : [[[0.15, 0.052], [0.3, 0.052, 0.008], [0.312, 0.035, 0.006], [0.312, -0.045, 0.008], [0.29, -0.052, 0.008], [0.235, -0.025, 0.02], [0.17, 0.01, 0.015]]] });
  k.ext([[0.165, yb + 0.002], [0.165, yb + 0.018, 0.005], [0.18, yb + 0.024, 0.008], [0.318, yb + 0.026, 0.008], [0.322, yb + 0.002]], 0.034, { s: 'polymer', b: 0.005, rr: 0.002 });
  k.fine(k => k.cyl(0.009, 0.006, { at: [-0.0205, yb - 0.006, 0.2], rot: ACROSS, s: 'polymer', n: 16 }), 1);
  k.ext([[0.334, yb + 0.002, 0.004], [0.352, yb + 0.004, 0.006], [0.355, -0.078, 0.006], [0.334, -0.08, 0.004]], 0.044, { s: 'rubber', b: 0.006 });
  k.fine(k => k.cyl(0.0068, 0.004, { at: [0, -0.072, 0.3], rot: [Math.PI / 2 + 0.2, 0, 0], s: 'steelDk', n: 14 }));
  // the scope: two rings on the rail, the tube, its turrets on their saddle, the bell and its lens, the eyepiece
  for (const z of [-0.115, 0.01]) { k.box(0.024, 0.014, 0.016, { at: [0, top + 0.007, z], s: 'alu', r0: 0.002 }); k.fine(k => k.lathe([[0.015, z - 0.008], [0.0188, z - 0.0075], [0.0188, z + 0.0075], [0.015, z + 0.008]], { at: [0, ys, 0], s: 'alu', n: 22 }), 1); }
  k.lathe([[0.015, -0.17], [0.015, 0.052]], { at: [0, ys, 0], s: 'alu', n: 24 });
  if (k.q === 2) { k.lathe([[0, -0.27], [0.028, -0.27], [0.028, -0.215], [0.015, -0.168]], { at: [0, ys, 0], s: 'alu', n: 10 }); k.cyl(0.0195, 0.07, { at: [0, ys, 0.087], s: 'alu', n: 8, ch: 0 }); }
  else { k.lathe([[0.0245, -0.272], [0.028, -0.27, 0.002], [0.028, -0.215, 0.004], [0.016, -0.175, 0.01], [0.015, -0.168]], { at: [0, ys, 0], s: 'alu', n: 24 });
    k.lathe([[0.015, 0.05], [0.0175, 0.065, 0.004], [0.0195, 0.08, 0.002], [0.0195, 0.118, 0.002], [0.017, 0.122], [0.0155, 0.122]], { at: [0, ys, 0], s: 'alu', n: 22 }); }
  k.fine(k => k.cyl(0.0246, 0.002, { at: [0, ys, -0.27], s: 'lens', n: 24, ch: 0 }), 1);
  k.fine(k => k.cyl(0.0156, 0.002, { at: [0, ys, 0.12], s: 'glass', n: 20, ch: 0 }), 1);
  k.fine(k => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; k.blk(0.0026, 0.0014, 0.014, { at: [Math.sin(a) * 0.0198, ys + Math.cos(a) * 0.0198, 0.1], rot: [0, 0, -a], s: 'rubber' }); }
    k.blk(0.004, 0.011, 0.007, { at: [0.022, ys + 0.008, 0.1], rot: [0, 0, -0.5], s: 'alu' }); });      // (the power ring's ribs, its throw lever)
  k.box(0.032, 0.032, 0.042, { at: [0, ys, -0.04], s: 'alu', r0: 0.006 });
  k.cyl(0.0125, 0.02, { at: [0, ys + 0.025, -0.04], rot: DOWN, s: 'alu', n: 18 }); k.fine(k => { k.cyl(0.0125, 0.018, { at: [0.024, ys, -0.04], rot: ACROSS, s: 'alu', n: 18 }); k.cyl(0.011, 0.016, { at: [-0.023, ys, -0.04], rot: ACROSS, s: 'alu', n: 16 }); }, 1);
  k.fine(k => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; k.blk(0.0024, 0.014, 0.0014, { at: [Math.sin(a) * 0.0128, ys + 0.027, -0.04 + Math.cos(a) * 0.0128], rot: [0, -a, 0], s: 'alu' });
    k.blk(0.012, 0.0024, 0.0014, { at: [0.025, ys + Math.sin(a) * 0.0128, -0.04 + Math.cos(a) * 0.0128], rot: [a, 0, 0], s: 'alu' }); } });      // (the turrets' knurled caps)
  // ---- the bolt: its body (inside the action, seen when it's back), the shroud, the handle and its knob
  k.part('act');
  k.cyl(0.0094, 0.17, { at: [0, yb, -0.013], s: 'bare', n: 16 });
  k.lathe([[0.0125, 0.071], [0.0125, 0.084, 0.002], [0.0095, 0.097, 0.003], [0, 0.098]], { at: [0, yb, 0], s: 'steel', n: 20 });
  k.tube([[0.006, yb - 0.002, 0.052], [0.02, yb - 0.01, 0.054], [0.029, yb - 0.024, 0.057]], 0.0038, { s: 'steel', rs: 8, caps: false });
  k.sphere(0.0105, { at: [0.031, yb - 0.03, 0.058], s: 'polymer', sc: [1, 1.15, 1], n: 14 });
  // ---- the magazine: a steel box, its polymer base, ribs down its sides
  k.part('mag');
  k.ext([[-0.093, 0.05], [-0.093, -0.034, 0.003], [-0.152, -0.034, 0.003], [-0.152, 0.05]], 0.026, { s: 'steelDk', b: 0.002 });
  k.box(0.031, 0.009, 0.064, { at: [0, -0.037, -0.1225], s: 'polymer', r0: 0.003 });
  k.fine(k => { for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) k.blk(0.0012, 0.05, 0.004, { at: [sx * 0.0134, 0.004, -0.108 - i * 0.015], s: 'steelDk' }); });
}

// a straight rod from a to b (a string, a cable: an open tube, one segment)
const rod = (k, a, b, r, o = {}) => k.tube([a, b], r, { ...o, n: 1, sharp: true, caps: false });
// a flat piece laid level: its outline in plan [[x, z, fillet?]], h thick, its middle at height y
const plan = (k, pts, y, h, o = {}) => k.ext(pts.map(([x, z, r]) => [z, -x, r]), h, { ...o, rot: [0, 0, Math.PI / 2], at: [0, y, 0] });

// THE CROSSBOW (xbow): a compound crossbow. The trigger box (the string's latch in its front, the safety, a rail on top),
// the flight deck forward to the riser (cut-outs down its sides, the groove the bolt's cock vane rides in), the fore-end
// under it with a finger guard each side; split limbs from the riser back to the cams on their axles, the string drawn
// back to the latch, the cables crossing under the deck through their slide; the foot stirrup; a thumbhole stock and its
// butt pad; a scope. No moving part: the bolt is the magazine (one at a time, lifted off the deck): its carbon shaft,
// the nock, three vanes (the cock vane down in the groove), a broadhead
function crossbow(k) {
  const yb = 0.068, zl = -0.048, s = 'alu', sp = 'polymer', ys = 0.121, C = [0.175, -0.372];
  k.part('body');
  // the trigger box: the latch's slot in its front (the string goes in), the safety each side, the rail
  k.ext([[0.075, 0.031], [0.075, 0.09, 0.004], [-0.04, 0.09, 0.006], [zl, 0.08, 0.004], [zl, 0.056, 0.003], [-0.095, 0.05, 0.006], [-0.1, 0.031, 0.003]], 0.044, { s, b: 0.003, rr: 0.002 });
  k.blk(0.022, 0.014, 0.002, { at: [0, yb, zl - 0.0004], s: 'polymer', c: 0x050506, ao: 0.3 });
  k.fine(k => { for (const sx of [-1, 1]) k.box(0.004, 0.007, 0.016, { at: [sx * 0.0232, 0.081, 0.048], s: 'polymer', r0: 0.0015 }); });
  rail(k, 0.0975, 0.07, -0.035, 0.021, { s: 'steel' });
  lgGuard(k, -0.086, -0.018, 0.031, 0.005, { s });
  trigger(k, -0.055, 0.0215, { s: 'steel', tab: false });
  lgGrip(k, 0.44, { s: 'polymer' });
  pin(k, 0.045, 0.055, 0.0445, 0.0022); pin(k, 0.045, -0.075, 0.0445, 0.0022);
  // the flight deck to the riser: its groove, the cut-outs down its sides
  runZ(k, sect(0.034, 0.03, 0.0635, 0.005), zl + 0.002, -0.42, { s, b: 0.0025, rr: 0.002 });
  k.blk(0.0045, 0.001, 0.37, { at: [0, 0.0632, -0.235], s: 'polymer', c: 0x060607, ao: 0.3 });
  k.fine(k => { for (const z of [-0.085, -0.15, -0.215, -0.28, -0.345]) for (const sx of [-1, 1]) k.blk(0.0016, 0.013, 0.05, { at: [sx * 0.0171, 0.047, z], s, c: 0x050506, ao: 0.25 }); }, 1);
  // the fore-end under it (rubber down its sides), the finger guards each side (a ledge, its lip turned up)
  k.ext([[-0.158, 0.031], [-0.166, 0.006, 0.012], [-0.19, -0.004, 0.02], [-0.3, -0.004, 0.02], [-0.324, 0.006, 0.012], [-0.332, 0.031]], 0.036, { s: sp, b: 0.006, rr: 0.003 });
  k.fine(k => k.ext([[-0.186, 0.024], [-0.19, 0.003, 0.006], [-0.3, 0.003, 0.006], [-0.304, 0.024]], 0.0372, { s: 'rubberSm', b: 0.0012, rr: 0.004 }), 1);
  for (const sx of [-1, 1]) { k.box(0.019, 0.003, 0.15, { at: [sx * 0.026, 0.0345, -0.245], s: sp, r0: 0.0012 }); k.fine(k => k.box(0.003, 0.016, 0.15, { at: [sx * 0.0345, 0.0405, -0.245], s: sp, r0: 0.0012 }), 1); }
  // the riser: a block under the bolt's line, a tower each side (the limbs' pockets); the cable guard under it, its slide
  k.box(0.06, 0.042, 0.055, { at: [0, 0.042, -0.4425], s, r0: 0.006 });
  for (const sx of [-1, 1]) k.box(0.022, 0.076, 0.05, { at: [sx * 0.035, 0.058, -0.445], s, r0: 0.005 });
  k.fine(k => { k.box(0.012, 0.01, 0.014, { at: [0, 0.019, -0.42], s, r0: 0.002 }); k.cyl(0.003, 0.064, { at: [0, 0.016, -0.385], s: 'bare', n: 10 }); k.box(0.016, 0.01, 0.012, { at: [0, 0.016, -0.392], s: 'polymer', r0: 0.002 }); });
  // the limbs: split, a pair each side (above and below the cam), back from the riser to the axles; the cams (their
  // modules, the holes through them) on the axles
  for (const sx of [-1, 1]) {
    for (const dy of [-0.017, 0.017]) plan(k, [[sx * 0.04, -0.467], [sx * 0.04, -0.437], [sx * 0.1805, -0.3577, 0.006], [sx * 0.1902, -0.3741, 0.006]], yb + dy, 0.009, { s: 'polyGrey', b: 0.0025, rr: 0.003 });
    k.cyl(0.028, k.q === 2 ? 0.025 : 0.012, { at: [sx * C[0], yb, C[1]], rot: DOWN, s, n: 20 });
    k.fine(k => k.cyl(0.0035, 0.045, { at: [sx * C[0], yb, C[1]], rot: DOWN, s: 'bare', n: 10 }), 1);
    k.fine(k => { k.cyl(0.017, 0.004, { at: [sx * (C[0] - 0.006), yb + 0.008, C[1] - 0.006], rot: DOWN, s, n: 18 });
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; k.cyl(0.0055, 0.0008, { at: [sx * (C[0] + Math.cos(a) * 0.017), yb + 0.0062, C[1] + Math.sin(a) * 0.017], rot: DOWN, s: 'polymer', c: 0x050506, n: 10, ch: 0 }); } });
  }
  // the string from the cams to the latch; the cables from each cam, under the deck through the slide, to the other
  for (const sx of [-1, 1]) rod(k, [0, yb, zl - 0.001], [sx * 0.1617, yb, -0.3474], 0.0016, { s: 'fabricBk', rs: 6 });
  k.fine(k => { for (const sx of [-1, 1]) for (const dy of [-0.004, 0.004]) rod(k, [sx * 0.168, yb + dy, -0.385], [sx * 0.008, 0.016, -0.392], 0.0012, { s: 'fabricBk', rs: 5 }); });
  // the foot stirrup
  k.tube([[-0.03, 0.03, -0.466], [-0.04, 0.026, -0.51], [-0.035, 0.018, -0.552], [0, 0.014, -0.566], [0.035, 0.018, -0.552], [0.04, 0.026, -0.51], [0.03, 0.03, -0.466]], 0.0045,
    { s, n: k.q === 2 ? 4 : k.q === 1 ? 12 : 24, rs: k.q === 1 ? 6 : 8, caps: false });
  // the stock: a frame round its thumbhole, a rubber cheek pad on its comb, the butt pad, a sling cup
  k.ext([[0.075, 0.09], [0.16, 0.09, 0.006], [0.2, 0.094, 0.012], [0.298, 0.094, 0.006], [0.306, 0.087, 0.004], [0.306, -0.058, 0.006], [0.296, -0.066, 0.004], [0.23, -0.042, 0.025], [0.13, -0.004, 0.02], [0.09, 0.01, 0.006], [0.075, 0.031]], 0.04,
    { s: sp, b: 0.004, rr: 0.002, holes: k.q === 2 ? [] : [[[0.1, 0.07, 0.008], [0.285, 0.074, 0.01], [0.288, -0.04, 0.01], [0.24, -0.026, 0.02], [0.14, 0.012, 0.015], [0.105, 0.03, 0.008]]] });
  k.fine(k => k.ext([[0.15, 0.071], [0.155, 0.0925, 0.004], [0.282, 0.0925, 0.004], [0.287, 0.071]], 0.0436, { s: 'rubberSm', b: 0.0015, rr: 0.004 }), 1);
  k.ext([[0.304, 0.089, 0.004], [0.324, 0.091, 0.006], [0.326, -0.064, 0.006], [0.304, -0.068, 0.004]], 0.044, { s: 'rubber', b: 0.006 });
  k.fine(k => k.cyl(0.0068, 0.004, { at: [0, -0.059, 0.29], rot: [Math.PI / 2 + 0.3, 0, 0], s: 'steelDk', n: 14 }));
  // the scope: two rings on the rail, the tube, its turrets on the saddle (elevation, windage, the reticle's light), the
  // bell and its lens, the eyepiece
  for (const z of [-0.02, 0.05]) { k.box(0.022, 0.013, 0.014, { at: [0, 0.104, z], s, r0: 0.002 }); k.fine(k => k.lathe([[0.0127, z - 0.007], [0.0158, z - 0.0065], [0.0158, z + 0.0065], [0.0127, z + 0.007]], { at: [0, ys, 0], s, n: 20 })); }
  k.lathe([[0.0127, -0.068], [0.0127, 0.08]], { at: [0, ys, 0], s, n: 20 });
  if (k.q === 2) { k.lathe([[0, -0.112], [0.0205, -0.112], [0.0205, -0.09], [0.0127, -0.068]], { at: [0, ys, 0], s, n: 8 }); k.lathe([[0.0127, 0.078], [0.0172, 0.095], [0.0172, 0.128], [0, 0.128]], { at: [0, ys, 0], s, n: 8 }); }
  else { k.lathe([[0.019, -0.112], [0.0205, -0.11, 0.0015], [0.0205, -0.09, 0.003], [0.0127, -0.068, 0.006], [0.0127, -0.066]], { at: [0, ys, 0], s, n: 22 });
  k.fine(k => k.cyl(0.019, 0.002, { at: [0, ys, -0.111], s: 'lens', n: 20, ch: 0 }), 1);
    k.lathe([[0.0127, 0.078], [0.016, 0.09, 0.003], [0.0172, 0.1, 0.002], [0.0172, 0.125, 0.002], [0.0155, 0.128], [0.014, 0.128]], { at: [0, ys, 0], s, n: 20 }); }
  k.fine(k => { k.cyl(0.014, 0.002, { at: [0, ys, 0.127], s: 'glass', n: 18, ch: 0 }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.blk(0.0024, 0.0012, 0.012, { at: [Math.sin(a) * 0.0175, ys + Math.cos(a) * 0.0175, 0.11], rot: [0, 0, -a], s: 'rubber' }); } });
  k.box(0.026, 0.026, 0.032, { at: [0, ys, 0.015], s, r0: 0.005 });
  k.cyl(0.0095, 0.014, { at: [0, ys + 0.019, 0.015], rot: DOWN, s, n: 16 });
  k.fine(k => { k.cyl(0.0095, 0.012, { at: [0.0185, ys, 0.015], rot: ACROSS, s, n: 16 }); k.cyl(0.0085, 0.01, { at: [-0.0175, ys, 0.015], rot: ACROSS, s, n: 14 }); }, 1);
  k.fine(k => { k.cyl(0.002, 0.0008, { at: [-0.0226, ys + 0.004, 0.015], rot: ACROSS, s: 'red', n: 8, ch: 0 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.blk(0.002, 0.012, 0.0012, { at: [Math.sin(a) * 0.0096, ys + 0.0195, 0.015 + Math.cos(a) * 0.0096], rot: [0, -a, 0], s }); } });
  // ---- the bolt: its carbon shaft on the deck, the nock against the string, three vanes, the broadhead
  k.part('mag'); boltParts(k, yb, zl, 0);
}
// a crossbow bolt along z at height yb (zo along z): the carbon shaft, the nock at zl, three vanes (the cock vane white,
// down), the broadhead and its three blades. On the crossbow (its magazine) and in flight (WPN.xbow.round)
function boltParts(k, yb, zl, zo) {
  const at = [0, yb, zo];
  k.cyl(0.0045, 0.39, { at: [0, yb, -0.249 + zo], s: 'plastic', n: 12, ch: 0 });
  k.fine(k => k.lathe([[0, zl + 0.001], [0.004, zl + 0.001, 0.001], [0.0049, zl - 0.005], [0.0049, zl - 0.014], [0.0045, zl - 0.016]], { at, s: 'orange', n: 12 }), 1);      // (the same bolt as the one on the crossbow: tools/weapons/make/xbow.py)
  for (const [z, w, c] of [[-0.168, 0.006, 'white'], [-0.176, 0.003, 'yellow']]) k.fine(k => k.cyl(0.0047, w, { at: [0, yb, z + zo], s: c, n: 12, ch: 0 }), 1);
  for (const [a, c] of [[Math.PI, 'white'], [Math.PI / 3, 'yellow'], [-Math.PI / 3, 'yellow']]) k.fine(k => k.ext([[-0.072, 0.0042], [-0.084, 0.0145, 0.004], [-0.14, 0.012, 0.01], [-0.156, 0.0042]], 0.0009,
    { s: c, b: 0.0003, rr: 0.001, rot: [0, 0, a], at }), a === Math.PI ? 0 : 1);
  k.lathe([[0.0045, -0.442], [0.0052, -0.446, 0.001], [0.0052, -0.458, 0.001], [0.0028, -0.468], [0, -0.478]], { at, s: 'steel', n: 12 });
  k.fine(k => { for (let i = 0; i < 3; i++) k.ext([[-0.447, 0.004], [-0.452, 0.0135, 0.001], [-0.47, 0.004]], 0.0007, { s: 'stainless', b: 0.0002, rr: 0.0005, rot: [0, 0, i / 3 * Math.PI * 2], at }); });
}

// THE MINIGUN (gravy): a hand-held six-barrel rotary gun. The receiver (side plates and their screws; the feeder on its
// left, the chute that drops the empties on its right), the drive motor along its right side (cooling fins, its cable
// from the battery pack behind), a rail and a red dot on top; the pistol grip and trigger under it, a front grip under
// its nose; the bearing housing the barrels turn in. The barrels spin (spin, about spinAt): the drum, six barrels round
// the shaft, two clamp rings and the front plate. The feeder's cover is the act part (it doesn't move). The magazine is
// the ammo box hung on the left (on its bracket) with its link chute up and over into the feeder
function minigun(k) {
  const ya = 0.095, sr = 'park';
  k.part('body');
  // the receiver, its side plates and their screws, the rail and the red dot
  k.ext([[0.12, 0.035, 0.006], [0.12, 0.15, 0.008], [-0.14, 0.15, 0.008], [-0.165, 0.135, 0.006], [-0.165, 0.045, 0.006], [-0.14, 0.035, 0.006]], 0.11, { s: sr, b: 0.005, rr: 0.004 });
  k.fine(k => { k.ext([[0.1, 0.05], [0.1, 0.135, 0.004], [-0.13, 0.135, 0.004], [-0.13, 0.05]], 0.1136, { s: 'steelDk', b: 0.0012, rr: 0.004 });
    k.fine(k => { for (const sx of [-1, 1]) for (const [z, y] of [[0.09, 0.06], [0.09, 0.125], [-0.12, 0.06], [-0.12, 0.125], [-0.015, 0.125]]) { k.cyl(0.0026, 0.0012, { at: [sx * 0.0571, y, z], rot: ACROSS, s: 'steel', n: 8, ch: 0 });
      k.blk(0.0014, 0.0044, 0.0005, { at: [sx * 0.0575, y, z], s: 'steelDk', ao: 0.5 }); } }); }, 1);
  rail(k, 0.1575, 0.1, -0.06, 0.021, { s: 'steel' });
  redDot(k, 0.1575, 0.03);
  // the motor along the right side: its fins, the rear cap, the cable from the battery pack (behind the receiver)
  k.cyl(0.03, 0.17, { at: [0.072, 0.105, -0.03], s: 'alu', n: 22 });
  k.fine(k => { for (let i = 0; i < 6; i++) k.torus(0.0305, 0.0016, { at: [0.072, 0.105, -0.095 + i * 0.025], s: 'alu', n: 18, rs: 4 }); });
  k.fine(k => k.cyl(0.013, 0.012, { at: [0.072, 0.105, 0.061], s: 'steelDk', n: 14 }), 1);
  k.box(0.08, 0.075, 0.072, { at: [0, 0.095, 0.155], s: 'polymer', r0: 0.008 });
  k.fine(k => { k.tube([[0.035, 0.115, 0.135], [0.062, 0.12, 0.1], [0.072, 0.108, 0.066]], 0.0038, { s: 'rubber', rs: 7 });
    k.box(0.05, 0.006, 0.03, { at: [0, 0.1335, 0.16], s: 'steelDk', r0: 0.002 }); k.cyl(0.0022, 0.0008, { at: [0.0406, 0.11, 0.17], rot: ACROSS, s: 'glowGrn', n: 8, ch: 0 }); }, 1);
  // the grip and trigger, the front grip under the nose
  lgGrip(k, 0.44, { s: 'polymer' });
  lgGuard(k, -0.086, -0.018, 0.035, 0.005, { s: 'steelDk' });
  trigger(k, -0.055, 0.0255, { s: 'steel', tab: false });
  k.box(0.026, 0.01, 0.034, { at: [0, 0.031, -0.115], s: 'alu', r0: 0.002 });
  k.ext([[-0.1, 0.027, 0.002], [-0.13, 0.027, 0.002], [-0.128, -0.062, 0.01], [-0.103, -0.064, 0.008]], 0.027, { s: 'polymer', b: 0.008 });
  k.fine(k => { for (let i = 0; i < 4; i++) k.torus(0.0131, 0.0012, { at: [0, 0.006 - i * 0.0115, -0.1153], rot: [Math.PI / 2, 0, 0], s: 'polymer', sc: [1, 1.05, 1], n: 16, rs: 5 }); });
  // the chute the empties drop out of (right, underneath); the ammo box's bracket (left)
  k.box(0.03, 0.04, 0.034, { at: [0.042, 0.03, -0.07], s: 'steelDk', r0: 0.003 });
  k.blk(0.022, 0.001, 0.024, { at: [0.042, 0.0098, -0.07], s: 'polymer', c: 0x050506, ao: 0.3 });
  k.box(0.036, 0.03, 0.06, { at: [-0.07, 0.06, -0.03], s: 'steelDk', r0: 0.003 });
  // the bearing housing at the front (the barrels turn in it)
  k.lathe([[0.04, -0.15], [0.052, -0.155, 0.003], [0.052, -0.2, 0.004], [0.046, -0.21], [0.04, -0.21]], { at: [0, ya, 0], s: sr, n: 24, closed: true });
  // ---- the barrels (they spin): the drum, six barrels round the shaft (their bores), two clamp rings, the front plate
  k.part('spin');
  k.lathe([[0.03, -0.205], [0.044, -0.207, 0.003], [0.044, -0.245, 0.003], [0.03, -0.25]], { at: [0, ya, 0], s: sr, n: 26, closed: true });
  k.cyl(0.008, 0.46, { at: [0, ya, -0.44], s: 'bare', n: 10 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 0.026, y = ya + Math.sin(a) * 0.026;
    k.cyl(0.0085, 0.49, { at: [x, y, -0.455], s: 'steel', n: 12, ch: 0, open: k.q === 2 });
    k.fine(k => k.cyl(0.0042, 0.001, { at: [x, y, -0.7004], s: 'polymer', c: 0x050506, n: 8, ch: 0 }), 1); }
  for (const z of [-0.36, -0.53]) if (k.q < 2) k.lathe([[0.034, z - 0.008], [0.039, z - 0.007, 0.002], [0.039, z + 0.007, 0.002], [0.034, z + 0.008]], { at: [0, ya, 0], s: sr, n: 24 });
  k.cyl(0.039, 0.016, { at: [0, ya, -0.67], s: sr, n: 24 });
  // ---- the feeder's cover on the left (the act part: it doesn't move), its latch
  k.part('act');
  k.box(0.012, 0.042, 0.08, { at: [-0.06, 0.124, -0.04], s: sr, r0: 0.003 });
  k.fine(k => k.box(0.004, 0.012, 0.01, { at: [-0.0672, 0.124, -0.075], s: 'steelDk', r0: 0.001 }), 1);
  // ---- the ammo box (olive, its lid, handle, latches, markings) and the link chute up and over into the feeder
  k.part('mag');
  k.box(0.07, 0.13, 0.17, { at: [-0.123, 0.045, -0.03], s: 'paintOD', r0: 0.006 });
  k.box(0.074, 0.008, 0.174, { at: [-0.123, 0.113, -0.03], s: 'paintOD', r0: 0.003 });
  k.fine(k => { k.tube([[-0.123, 0.116, -0.07], [-0.123, 0.13, -0.055], [-0.123, 0.13, -0.005], [-0.123, 0.116, 0.01]], 0.0035, { s: 'steelDk', rs: 6 });
    for (const z of [-0.09, 0.03]) k.box(0.01, 0.014, 0.012, { at: [-0.1585, 0.1, z], s: 'steelDk', r0: 0.002 });
    k.blk(0.0006, 0.01, 0.09, { at: [-0.1582, 0.06, -0.03], s: 'yellow' }); k.blk(0.0006, 0.006, 0.05, { at: [-0.1582, 0.042, -0.05], s: 'yellow' }); }, 1);
  const L = [[-0.11, 0.116], [-0.106, 0.142], [-0.092, 0.16], [-0.074, 0.163], [-0.063, 0.15], [-0.06, 0.132]];
  for (let i = 0; i + 1 < L.length; i++) { const [x0, y0] = L[i], [x1, y1] = L[i + 1], len = Math.hypot(x1 - x0, y1 - y0);
    const at = [(x0 + x1) / 2, (y0 + y1) / 2, -0.04], rot = [0, 0, Math.atan2(y1 - y0, x1 - x0)];
    k.blk(len + 0.003, 0.012, 0.05, { at, rot, s: 'steelDk' }); k.fine(k => k.blk(0.003, 0.0135, 0.046, { at, rot, s: 'steel' })); }
}

// THE GRENADE LAUNCHER (scotch): a made-up four-shot revolving 40 mm launcher. An olive frame: the receiver over the
// pistol grip, two round plates holding the cylinder between them (its axle through the middle, a strap over the top,
// the axle's nut out front), the barrel out of the front plate inside a vented handguard with a front grip under it; a
// rail all along the top with a red dot on it; a collapsing stock. The cylinder (act, about cylAt: it swings out to
// reload) has four chambers with a round in each (the noses at the front, the case heads at the back) and a flute
// between each pair. The magazine is the one round the hand puts in (only seen in a reload)
const ring = (cx, cy, r, m) => Array.from({ length: m }, (_, i) => { const a = i / m * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0]; });
// a plate end on: a circle r round (its middle at 0, y) and a tab up to top, w each side of the middle; the rim every da
function keyhole(y, r, top, w, da) {
  const a0 = Math.acos(w / r), sw = Math.PI + 2 * a0, m = Math.max(4, Math.round(sw / da)), P = [[w, top, 0.003], [w, y + r * Math.sin(a0), 0.004]];
  for (let i = 1; i < m; i++) { const a = a0 - sw * i / m; P.push([Math.cos(a) * r, y + Math.sin(a) * r, 0]); }
  P.push([-w, y + r * Math.sin(a0), 0.004], [-w, top, 0.003]); return P;
}
// a revolving cylinder end on (its middle at 0, y): a circle r round with a flute between each pair of its n chambers
// (w each side of the flute's middle line, its round bottom c out from the middle, fs steps round it); the rim every da
function fluted(y, r, n, w, c, da, fs) {
  const P = [], a = Math.asin(w / r);
  for (let i = 0; i < n; i++) {
    const f = Math.PI / 2 + (i + 0.5) / n * Math.PI * 2, u = [Math.cos(f), Math.sin(f)], v = [-u[1], u[0]];
    P.push([r * Math.cos(f - a), y + r * Math.sin(f - a), 0.002]);
    for (let j = 0; j <= fs; j++) { const t = j / fs * Math.PI, ct = Math.cos(t), st = Math.sin(t); P.push([c * u[0] - w * (ct * v[0] + st * u[0]), y + c * u[1] - w * (ct * v[1] + st * u[1]), 0]); }
    P.push([r * Math.cos(f + a), y + r * Math.sin(f + a), 0.002]);
    const span = Math.PI * 2 / n - 2 * a, m = Math.max(1, Math.round(span / da));
    for (let j = 1; j < m; j++) { const t = f + a + span * j / m; P.push([r * Math.cos(t), y + r * Math.sin(t), 0]); }
  }
  return P;
}
// a 40 mm round along z at (x, y): the case head at zb (its rim, the primer), the case, the projectile's olive nose
function round40(k, x, y, zb, o = {}) {
  k.lathe([[0, zb], [0.021, zb, 0.0008], [0.021, zb - 0.003], [0.0196, zb - 0.004], [0.0196, zb - 0.047], [0, zb - 0.047]], { at: [x, y, 0], s: 'stainless', n: 18 });
  k.lathe([[0, zb - 0.047], [0.0196, zb - 0.047], [0.0196, zb - 0.07], [0.0186, zb - 0.078], [0.0155, zb - 0.084], [0.011, zb - 0.0885], [0.0055, zb - 0.0912], [0, zb - 0.092]], { at: [x, y, 0], s: 'paintOD', n: 18 });
  k.fine(k => { k.cyl(0.0045, 0.001, { at: [x, y, zb + 0.0004], s: 'brass', n: 10, ch: 0 }); k.lathe([[0.0198, zb - 0.05], [0.0198, zb - 0.056]], { at: [x, y, 0], s: 'yellow', n: 18 }); });
}
function launcher(k) {
  const yb = 0.075, cy = 0.041, cz = -0.15, rc = 0.034, s = 'aluOD', top = 0.115, q2 = k.q === 2;
  k.part('body');
  // the receiver over the grip, the round plates either end of the cylinder, the strap over it, the axle and its nut
  k.ext([[0.065, top, 0.004], [-0.083, top, 0], [-0.083, 0.035, 0], [0.035, 0.035, 0.008], [0.065, 0.055, 0.006]], 0.05, { s, b: 0.003, rr: 0.002 });
  const KH = keyhole(cy, 0.064, top, 0.022, q2 ? 0.7 : k.q === 1 ? 0.4 : 0.2), pb = k.q ? 0 : 0.0015;
  runZ(k, KH, -0.083, -0.094, { s, b: pb, rr: 0 });
  runZ(k, [[0.024, top, 0.003], [0.034, 0.1, 0.006], [0.034, 0.06, 0.012], [0.016, 0.04, 0.008], [0.016, 0.024, 0.008], [-0.016, 0.024, 0.008], [-0.016, 0.04, 0.008],
    [-0.034, 0.06, 0.012], [-0.034, 0.1, 0.006], [-0.024, top, 0.003]], -0.206, -0.218, { s, b: 0.0015, rr: 0 });      // (the front one only round the barrel and the axle: the rounds' noses show)
  k.box(0.04, 0.012, 0.112, { at: [0, 0.109, cz], s, r0: 0.002 });
  k.cyl(0.0075, 0.135, { at: [0, cy, -0.1505], s: 'bare', n: 12 });
  k.cyl(0.012, 0.008, { at: [0, cy, -0.222], s: 'steelDk', n: 6, ch: 0.001 });
  k.fine(k => { for (const x of [-0.0285, 0.0285]) k.cyl(0.0026, 0.0012, { at: [x, 0.101, -0.2184], s: 'steel', n: 10, ch: 0 });
    for (const sx of [-1, 1]) k.blk(0.0008, 0.005, 0.07, { at: [sx * 0.0201, 0.109, cz], s: 'polymer', c: 0x050506, ao: 0.3 }); });
  // the barrel (its bore dark down inside), the barrel nut on the front plate, the handguard round it (vents down its
  // sides), the front grip under it
  k.lathe([[0.0207, -0.48], [0.0275, -0.48, 0.0012], [0.0275, -0.462, 0.001], [0.026, -0.459], [0.026, -0.218], [0.0207, -0.218]], { at: [0, yb, 0], s: 'steel', closed: true, n: 24 });
  k.fine(k => { k.lathe([[0.0193, -0.4786], [0.0206, -0.4786], [0.0206, -0.24], [0.0193, -0.24]], { at: [0, yb, 0], s: 'steelDk', c: 0x101012, ao: 0.4, closed: true, n: 20 });      // (the bore: dark inside)
    k.cyl(0.0193, 0.001, { at: [0, yb, -0.2405], s: 'polymer', c: 0x050506, n: 14, ch: 0 }); }, 1);
  k.lathe([[0.022, -0.218], [0.031, -0.218], [0.031, -0.229, 0.0012], [0.022, -0.229]], { at: [0, yb, 0], s: 'steelDk', closed: true, n: 20 });
  runZ(k, [[-0.035, 0.04, 0.014], [0.035, 0.04, 0.014], [0.035, top, 0.005], [-0.035, top, 0.005]], -0.229, -0.4,
    { s, b: 0.002, rr: 0.002, hr: 0, holes: q2 ? [] : [ring(0, yb, 0.028, k.q === 1 ? 14 : 22)] });
  k.fine(k => { for (const sx of [-1, 1]) for (const z of [-0.262, -0.3, -0.338]) k.blk(0.001, 0.01, 0.026, { at: [sx * 0.0351, yb + 0.004, z], s: 'polymer', c: 0x050506, ao: 0.2 }); }, 1);
  k.box(0.026, 0.01, 0.034, { at: [0, 0.036, -0.32], s: 'alu', r0: 0.002 });
  k.ext([[-0.305, 0.032, 0.002], [-0.335, 0.032, 0.002], [-0.333, -0.058, 0.01], [-0.308, -0.06, 0.008]], 0.027, { s: 'polymer', b: 0.008 });
  k.fine(k => { for (let i = 0; i < 4; i++) k.torus(0.0131, 0.0012, { at: [0, 0.011 - i * 0.0115, -0.3203], rot: [Math.PI / 2, 0, 0], s: 'polymer', sc: [1, 1.05, 1], n: 14, rs: 4 }); });
  // the rail all along the top, the red dot
  rail(k, 0.122, 0.062, -0.214, 0.021, { s: 'alu' });
  redDot(k, 0.122, -0.03);
  // the pistol grip, its guard and trigger, the safety (left), the pins through the receiver
  lgGrip(k, 0.44, { s: 'polymer' });
  lgGuard(k, -0.086, -0.018, 0.035, 0.005, { s });
  trigger(k, -0.055, 0.0255, { s: 'steel', tab: false });
  k.fine(k => { k.box(0.004, 0.01, 0.022, { at: [-0.0265, 0.062, 0.012], rot: [0.3, 0, 0], s: 'steelDk', r0: 0.001 }); k.cyl(0.006, 0.003, { at: [-0.0262, 0.062, 0.022], rot: ACROSS, s: 'steelDk', n: 12, ch: 0 }); }, 1);
  pin(k, 0.048, -0.035, 0.0505); pin(k, 0.048, 0.03, 0.0505);
  // the stock
  m4Stock(k, yb, 0.065, { zb: 0.27 });
  // ---- the cylinder (it swings out to reload): four chambers, a round in each, a flute between each pair
  k.part('act');
  if (q2) k.cyl(0.0605, 0.11, { at: [0, cy, cz], s: 'park', n: 24 });
  else {
    const ch = [0, 1, 2, 3].map(i => { const a = Math.PI / 2 + i * Math.PI / 2; return [Math.cos(a) * rc, cy + Math.sin(a) * rc]; });
    runZ(k, fluted(cy, 0.0605, 4, 0.011, 0.055, k.q ? 0.3 : 0.13, k.q ? 2 : 5), -0.095, -0.205,
      { s: 'park', b: 0.0012, rr: 0, hr: 0, holes: [...ch.map(([x, y]) => ring(x, y, 0.0205, k.q ? 10 : 20)), ring(0, cy, 0.0085, k.q ? 6 : 10)] });
    for (const [x, y] of ch) {
      k.lathe(k.q ? [[0.0196, -0.18], [0.012, -0.193], [0, -0.198]] : [[0.0196, -0.176], [0.0186, -0.184], [0.0155, -0.19], [0.011, -0.1945], [0.0055, -0.1972], [0, -0.198]], { at: [x, y, 0], s: 'paintOD', n: 16 });
      k.fine(k => { k.cyl(0.0198, 0.003, { at: [x, y, -0.097], s: 'stainless', n: 12, ch: 0 }); k.cyl(0.0045, 0.001, { at: [x, y, -0.0955], s: 'brass', n: 8, ch: 0 }); });
    }
  }
  // ---- the round the hand puts in (built where anim.js swings the cylinder's top chamber to: 1.1 rad round)
  k.part('mag');
  const a = Math.PI / 2 + 1.1;
  if (k.q) k.cyl(0.0196, 0.092, { at: [Math.cos(a) * rc, Math.sin(a) * rc, -0.034], s: 'paintOD', n: 10 });
  else round40(k, Math.cos(a) * rc, Math.sin(a) * rc, 0.012);
}

// THE ROCKET LAUNCHER (rpg; the game calls it RPG-7): a made-up reusable shoulder-fired launcher. An olive steel tube
// with a breech housing in the middle (the trigger group and its grip under it, a rail and a prism sight on top), black
// vented heat shields either side of it, a front grip clamped under the front one, a folding front sight near the
// muzzle ring, a blackened exhaust bell at the back. The magazine is the rocket: its warhead out of the front of the
// tube (a yellow band round it, the fuze probe on its nose), gone once it's fired and back as the next one goes in
function rocketLauncher(k) {
  const yt = 0.08, s = 'aluOD', q2 = k.q === 2;
  k.part('body');
  // the tube (dark down its bore), the muzzle ring, the breech housing, the exhaust bell (blackened, open at the back)
  k.lathe([[0.0207, -0.62], [0.0265, -0.62, 0.001], [0.0265, 0.205], [0.0207, 0.205]], { at: [0, yt, 0], s, closed: true, n: 24 });
  k.fine(k => { k.lathe([[0.0193, -0.6186], [0.0206, -0.6186], [0.0206, -0.5], [0.0193, -0.5]], { at: [0, yt, 0], s: 'steelDk', c: 0x101012, ao: 0.4, closed: true, n: 20 });
    k.cyl(0.0193, 0.001, { at: [0, yt, -0.5005], s: 'polymer', c: 0x050506, n: 14, ch: 0 }); }, 1);
  if (!q2) k.lathe([[0.0262, -0.6], [0.031, -0.6, 0.0012], [0.031, -0.623, 0.0012], [0.0262, -0.623]], { at: [0, yt, 0], s: 'steelDk', closed: true, n: 24 });
  k.lathe([[0.0262, -0.125], [0.0345, -0.1, 0.004], [0.0345, 0.11, 0.004], [0.0262, 0.135]], { at: [0, yt, 0], s, closed: true, n: 26 });
  k.lathe(k.q ? [[0.0205, 0.2], [0.0275, 0.2], [0.048, 0.332], [0.0455, 0.332], [0.0205, 0.22]] : [[0.0205, 0.2], [0.0275, 0.2], [0.031, 0.24, 0.012], [0.048, 0.318, 0.004], [0.048, 0.332], [0.0455, 0.332], [0.0455, 0.326], [0.028, 0.252, 0.01], [0.0205, 0.22]],
    { at: [0, yt, 0], s: 'steelDk', closed: true, n: 28 });
  k.fine(k => { k.cyl(0.0205, 0.001, { at: [0, yt, 0.221], s: 'polymer', c: 0x050506, n: 14, ch: 0 });      // (sooty inside: a dark lining down the bell)
    k.lathe([[0.0452, 0.3255], [0.0278, 0.2522], [0.0203, 0.2205], [0.0195, 0.2205], [0.027, 0.2525], [0.0444, 0.3255]], { at: [0, yt, 0], s: 'polymer', c: 0x0c0c0d, ao: 0.5, closed: true, n: k.q ? 16 : 24 }); }, 1);
  // the heat shields (black; the front one vented), the front grip on its clamp under it
  k.lathe([[0.0262, -0.14], [0.036, -0.15, 0.004], [0.036, -0.37, 0.004], [0.0262, -0.38]], { at: [0, yt, 0], s: 'polymer', closed: true, n: 26 });
  k.lathe([[0.0262, 0.135], [0.036, 0.143, 0.003], [0.036, 0.19, 0.003], [0.0262, 0.198]], { at: [0, yt, 0], s: 'polymer', closed: true, n: 26 });
  k.fine(k => { for (const a of k.q ? [-0.6, 0.6] : [-1.25, -0.6, 0.6, 1.25]) for (const z of [-0.175, -0.215, -0.31, -0.345]) k.blk(0.0045, 0.0012, 0.026, { at: [Math.sin(a) * 0.0358, yt + Math.cos(a) * 0.0358, z], rot: [0, 0, -a], s: 'polymer', c: 0x050506, ao: 0.3 }); }, 1);
  k.lathe([[0.0355, -0.245], [0.0378, -0.245, 0.001], [0.0378, -0.275, 0.001], [0.0355, -0.275]], { at: [0, yt, 0], s: 'alu', closed: true, n: 26 });
  k.box(0.022, 0.012, 0.03, { at: [0, 0.0385, -0.26], s: 'alu', r0: 0.002 });
  k.ext([[-0.245, 0.036, 0.002], [-0.275, 0.036, 0.002], [-0.273, -0.054, 0.01], [-0.248, -0.056, 0.008]], 0.027, { s: 'polymer', b: 0.008 });
  k.fine(k => { for (let i = 0; i < 4; i++) k.torus(0.0131, 0.0012, { at: [0, 0.015 - i * 0.0115, -0.2603], rot: [Math.PI / 2, 0, 0], s: 'polymer', sc: [1, 1.05, 1], n: 14, rs: 4 }); });
  // the trigger group under the breech: its housing, the grip, guard and trigger, the hammer behind, the cross-bolt safety
  k.ext([[0.04, 0.056, 0.004], [-0.1, 0.056, 0.004], [-0.1, 0.035, 0.006], [0.04, 0.035, 0.006]], 0.03, { s: 'park', b: 0.003, rr: 0.002 });
  lgGrip(k, 0.44, { s: 'polymer' });
  lgGuard(k, -0.086, -0.018, 0.035, 0.005, { s: 'park' });
  trigger(k, -0.055, 0.0255, { s: 'steel', tab: false });
  k.fine(k => { k.box(0.008, 0.016, 0.01, { at: [0, 0.05, 0.043], rot: [-0.5, 0, 0], s: 'steelDk', r0: 0.002 }); k.cyl(0.004, 0.034, { at: [0, 0.046, 0.018], rot: ACROSS, s: 'steelDk', n: 10 });
    k.cyl(0.0042, 0.001, { at: [0.0168, 0.046, 0.018], rot: ACROSS, s: 'paintRed', n: 10, ch: 0 }); }, 1);
  // the rail on the breech (its pad), the prism sight; the folding front sight on its clamp near the muzzle
  k.box(0.02, 0.008, 0.15, { at: [0, 0.1125, -0.0075], s, r0: 0.002 });
  rail(k, 0.122, 0.0675, -0.0825, 0.021, { s: 'alu' });
  prism(k, 0.122, -0.01);
  if (!q2) { k.lathe([[0.0262, -0.51], [0.029, -0.51, 0.001], [0.029, -0.53, 0.001], [0.0262, -0.53]], { at: [0, yt, 0], s: 'steelDk', closed: true, n: 22 }); k.box(0.004, 0.026, 0.01, { at: [0, yt + 0.04, -0.52], s: 'steelDk', r0: 0.001 }); }
  k.fine(k => { for (const sx of [-1, 1]) k.box(0.003, 0.02, 0.012, { at: [sx * 0.008, yt + 0.036, -0.52], s: 'steelDk', r0: 0.001 }); }, 1);
  // the sling loops under the tube
  k.fine(k => { for (const z of [-0.45, 0.165]) { k.box(0.008, 0.008, 0.016, { at: [0, yt - 0.029, z], s: 'steelDk', r0: 0.002 }); k.torus(0.008, 0.0016, { at: [0, yt - 0.04, z], rot: [0, Math.PI / 2, 0], s: 'steelDk', n: 14, rs: 5 }); } });
  // ---- the rocket: the motor's neck out of the tube, the warhead (its yellow band), the nose cone, the fuze probe
  k.part('mag'); warhead(k, yt, 0);
}
// the rocket's front along z at height yt (zo along z): what shows out of the launcher's tube (its magazine), and the
// front of the rocket in flight (WPN.rpg.round)
function warhead(k, yt, zo) {
  const at = [0, yt, zo];
  k.lathe(k.q === 2 ? [[0, -0.6], [0.0195, -0.6], [0.0195, -0.645], [0.042, -0.69], [0.042, -0.765], [0.014, -0.85], [0, -0.851]] : [[0, -0.6], [0.0195, -0.6], [0.0195, -0.645], [0.042, -0.69, 0.006], [0.042, -0.765, 0.004], [0.031, -0.81], [0.014, -0.85, 0.004], [0, -0.851]], { at, s: 'paintGrn', n: 28 });
  k.fine(k => k.lathe([[0, -0.849], [0.0085, -0.849], [0.0085, -0.895, 0.002], [0.005, -0.905], [0, -0.906]], { at, s: 'stainless', n: 14 }), 1);
  k.fine(k => { k.lathe([[0.0423, -0.7], [0.0423, -0.712]], { at, s: 'yellow', n: 28 }); k.lathe([[0.0198, -0.62], [0.0198, -0.628]], { at, s: 'yellow', n: 16 }); }, 1);
  k.fine(k => { for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; k.blk(0.0012, 0.006, 0.03, { at: [Math.sin(a) * 0.0198, yt + Math.cos(a) * 0.0198, -0.63 + zo], rot: [0, 0, -a], s: 'steel' }); } });
}

// ---- WHAT THE LAUNCHERS AND THE CROSSBOW FIRE, as it flies (WPN[id].round; js/weapons/asset.js wpnRound): the round on
// the gun (its magazine part) and what the gun hides of it, built round its own middle, nose to -z (it flies nose
// first: sndguns.js turns it along its path)
// the rocket: the warhead, then the motor the tube hid, its tail boom, four fins and the nozzle (glowing: it's lit)
function rocketRound(k) {
  const zo = 0.598, at = [0, 0, zo];
  k.part('body'); warhead(k, 0, zo);
  k.lathe([[0.0195, -0.6], [0.0195, -0.372, 0.002], [0.0125, -0.358, 0.001], [0.0125, -0.302], [0.0158, -0.292, 0.001], [0.0158, -0.287], [0.0106, -0.287], [0.0106, -0.297], [0, -0.297]], { at, s: 'park', n: 20 });
  k.fine(k => k.lathe([[0.0197, -0.52], [0.0197, -0.528]], { at, s: 'yellow', n: 20 }), 1);
  k.cyl(0.0104, 0.0008, { at: [0, 0, -0.2955 + zo], s: 'glowAmb', n: 12, ch: 0 });
  for (let i = 0; i < 4; i++) k.ext([[-0.362, 0.011], [-0.338, 0.047, 0.003], [-0.3, 0.047, 0.002], [-0.293, 0.011]], 0.0014, { s: 'steelDk', b: 0.0004, rr: 0.001, rot: [0, 0, Math.PI / 4 + i * Math.PI / 2], at });
}
// the grenade: the 40 mm round's projectile without its case (z 0 = where the case's mouth was): the olive nose, the
// yellow band, the copper driving band round the base, the base itself
function grenadeRound(k) {
  const at = [0, 0, 0.0165];
  k.part('body');
  k.lathe([[0, 0.012], [0.0165, 0.012, 0.001], [0.0186, 0.005], [0.0196, 0.001], [0.0196, -0.023], [0.0186, -0.031], [0.0155, -0.037], [0.011, -0.0415], [0.0055, -0.0442], [0, -0.045]], { at, s: 'paintOD', n: 18 });
  k.fine(k => { k.lathe([[0.0198, -0.003], [0.0198, -0.009]], { at, s: 'yellow', n: 18 }); k.lathe([[0.0199, 0.0045], [0.0199, 0.009]], { at, s: 'copper', n: 18 }); }, 1);
}

// THE REVOLVER (mustard): a made-up big-bore six-shot double-action revolver with a long barrel. A stainless frame (the
// cylinder in its window, the top strap, the latch on the left, the side plate's screws on the right), the barrel with
// a vented rib on top and a full-length lug under it (the ejector rod's shroud), a ramp front sight with a red insert,
// a notched rear sight, the hammer (its spur chequered) and a smooth trigger in a round guard, a walnut grip
// (chequered panels, its screw). The cylinder (act, about cylAt: it swings out to reload) has six chambers with a round
// in each (the bullets' noses at the front, the case heads at the back), a flute between each pair, the ejector rod out
// front. The magazine is the speedloader: six rounds round a knurled knob (only seen in a reload)
function revolver(k) {
  const yb = 0.058, yc = 0.0445, cz = -0.03, rc = 0.0135, q2 = k.q === 2, W = 0x48301e; let s = 'bareWr';
  k.part('body');
  // the frame: the cylinder's window, the top strap, the backstrap down into the grip; the hammer's slot
  k.ext([[-0.076, 0.074], [0.012, 0.074, 0.002], [0.024, 0.071, 0.006], [0.037, 0.05, 0.012], [0.0365, 0.02], [0.0345, 0.004], [0, 0.004], [-0.004, 0.012],
    [-0.06, 0.012, 0.004], [-0.068, 0.02, 0.006], [-0.072, 0.034, 0.004], [-0.076, 0.034]], 0.032,
    { s, b: 0.002, rr: 0.0015, holes: [[[-0.0535, 0.0205, 0.003], [-0.0065, 0.0205, 0.003], [-0.0065, 0.0685, 0.003], [-0.0535, 0.0685, 0.003]]], hr: 0.003 });
  k.fine(k => k.blk(0.009, 0.001, 0.016, { at: [0, 0.0724, 0.019], rot: [-0.2, 0, 0], s: 'polymer', c: 0x050506, ao: 0.3 }), 1);
  // the barrel (dark down its bore), its rib (a rail on posts: you see through the vents between them), the full lug under it
  k.lathe([[0.0056, -0.35], [0.0105, -0.35, 0.0012], [0.0105, -0.07], [0.0056, -0.07]], { at: [0, yb, 0], s, closed: true, n: 22 });
  k.fine(k => k.cyl(0.0056, 0.001, { at: [0, yb, -0.336], s: 'polymer', c: 0x050506, n: 10, ch: 0 }), 1);
  const vents = q2 ? [] : [...Array(8)].map((_, i) => { const z = -0.092 - i * 0.032; return [[z + 0.011, 0.0689], [z - 0.011, 0.0689], [z - 0.011, 0.0717], [z + 0.011, 0.0717]]; });
  k.ext([[-0.346, 0.07375, 0.0008], [-0.072, 0.07375], [-0.072, 0.0655], [-0.346, 0.0655]], 0.009, { s, b: 0.0006, rr: 0, holes: vents, hr: k.q ? 0 : 0.0007 });
  k.ext([[-0.072, 0.058], [-0.3465, 0.058], [-0.3465, 0.041, 0.006], [-0.339, 0.034, 0.004], [-0.072, 0.034]], 0.019, { s, b: 0.006, rr: 0.002 });
  // the sights: the ramp at the muzzle (a red insert), the notched rear one on the top strap
  k.ext([[-0.346, 0.0735], [-0.326, 0.0835, 0.001], [-0.316, 0.0835, 0.001], [-0.316, 0.0735]], 0.0032, { s, b: 0.0006, rr: 0.0006 });
  k.fine(k => k.blk(0.0034, 0.0035, 0.004, { at: [0, 0.081, -0.3195], s: 'paintRed' }), 1);
  for (const sx of [-1, 1]) k.box(0.0055, 0.0072, 0.014, { at: [sx * 0.0045, 0.0772, 0.006], s: 'steelDk', r0: 0.001 });
  k.box(0.016, 0.0035, 0.014, { at: [0, 0.0745, 0.006], s: 'steelDk', r0: 0.001 });
  k.fine(k => { for (const sx of [-1, 1]) k.blk(0.0008, 0.0062, 0.0004, { at: [sx * 0.0028, 0.0776, 0.0132], s: 'white' }); }, 1);
  // the hammer (its spur chequered), the trigger in its round guard
  k.ext([[0.016, 0.046], [0.016, 0.068, 0.004], [0.022, 0.078, 0.004], [0.036, 0.087, 0.003], [0.046, 0.0855, 0.003], [0.045, 0.079, 0.003], [0.035, 0.073, 0.005], [0.03, 0.046]], 0.008, { s: 'blued', b: 0.0012, rr: 0.001 });
  k.fine(k => k.ext([[0.03, 0.081], [0.036, 0.085], [0.044, 0.0838], [0.044, 0.08]], 0.0082, { s: 'blued', t: T.KNURL, b: 0.0005, rr: 0.0005 }));
  k.ext([[-0.055, 0.013], [-0.0565, -0.004, 0.01], [-0.044, -0.019, 0.01], [-0.009, -0.019, 0.008], [-0.001, -0.007, 0.006], [0.0005, 0.013],
    [-0.003, 0.013], [-0.0045, -0.005, 0.005], [-0.0105, -0.015, 0.006], [-0.041, -0.015, 0.008], [-0.0515, -0.003, 0.008], [-0.051, 0.013]], 0.008, { s, b: 0.0014, rr: 0.001 });
  k.ext([[-0.031, 0.014], [-0.0335, 0.002, 0.006], [-0.032, -0.009, 0.004], [-0.0275, -0.0135, 0.002], [-0.0245, -0.011], [-0.0255, 0, 0.006], [-0.0235, 0.014]], 0.0085, { s: 'blued', b: 0.0012, rr: 0.0008 });
  // the cylinder latch (left), the side plate's screws (right)
  k.fine(k => { k.box(0.004, 0.009, 0.016, { at: [-0.0165, 0.05, 0.006], s, r0: 0.0015 }); for (let i = 0; i < 4; i++) k.blk(0.0006, 0.009, 0.0008, { at: [-0.0187, 0.05, 0.0005 + i * 0.0035], s: 'steelDk' }); }, 1);
  k.fine(k => { for (const [z, y] of [[0.022, 0.036], [0.008, 0.026], [0.026, 0.06]]) { k.cyl(0.0025, 0.0008, { at: [0.0161, y, z], rot: ACROSS, s, n: 10, ch: 0 }); k.blk(0.0004, 0.0042, 0.0006, { at: [0.0165, y, z], s: 'steelDk' }); } });
  // the walnut grip: its chequered panels, the grip screw
  k.ext([[-0.004, 0.012], [0.001, -0.015, 0.01], [0.006, -0.04, 0.012], [0.014, -0.068, 0.01], [0.019, -0.08, 0.008], [0.05, -0.08, 0.012], [0.055, -0.068, 0.012],
    [0.044, -0.025, 0.02], [0.039, 0.012, 0.012], [0.0355, 0.038, 0.008], [0.028, 0.047, 0.004], [0.018, 0.04, 0.004], [0.008, 0.026, 0.006], [0, 0.016]], 0.034, { s: 'wood', c: W, b: 0.008, rr: 0.002 });
  k.fine(k => k.ext([[0.01, -0.008, 0.005], [0.021, -0.058, 0.005], [0.039, -0.062, 0.005], [0.032, -0.008, 0.005]], 0.0342, { s: 'wood', c: W, t: T.KNURL, b: 0.0006, rr: 0.002 }), 1);
  k.fine(k => { k.cyl(0.0034, 0.0346, { at: [0, -0.035, 0.027], rot: ACROSS, s, n: 12, ch: 0.0004 }); for (const sx of [-1, 1]) k.blk(0.0004, 0.0052, 0.0007, { at: [sx * 0.0173, -0.035, 0.027], s: 'steelDk' }); });
  // ---- the cylinder (it swings out to reload): six chambers, a round in each, a flute between each pair; the ejector rod
  k.part('act'); s = 'bare';
  const ch = [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 2 + i * Math.PI / 3; return [Math.cos(a) * rc, yc + Math.sin(a) * rc]; });
  if (q2) k.cyl(0.0225, 0.046, { at: [0, yc, cz], s, n: 24 });
  else {
    k.lathe([[0, -0.007], [0.0216, -0.007], [0.0225, -0.0078], [0.0225, -0.014], [0, -0.014]], { at: [0, yc, 0], s, n: 36 });
    runZ(k, fluted(yc, 0.0225, 6, 0.0035, 0.0205, k.q ? 0.3 : 0.12, k.q ? 2 : 4), -0.014, -0.044, { s, b: 0, rr: 0 });
    runZ(k, ring(0, yc, 0.0225, k.q ? 24 : 48), -0.044, -0.053, { s, b: 0.0006, rr: 0, hr: 0, holes: ch.map(([x, y]) => ring(x, y, 0.0056, k.q ? 8 : 14)) });
    for (const [x, y] of ch) {
      k.lathe([[0.0055, -0.044], [0.0055, -0.0472], [0.0041, -0.0506], [0, -0.0514]], { at: [x, y, 0], s: 'copper', n: 10 });
      k.fine(k => { k.cyl(0.0062, 0.0006, { at: [x, y, -0.0069], s: 'brass', n: 12, ch: 0 }); k.cyl(0.0022, 0.0004, { at: [x, y, -0.0064], s: 'nickel', n: 8, ch: 0 }); });
    }
    k.fine(k => k.cyl(0.0055, 0.0008, { at: [0, yc, -0.0068], s: 'steel', n: 6, ch: 0 }));
  }
  k.cyl(0.0032, 0.052, { at: [0, yc, -0.079], s, n: 10 });
  k.fine(k => k.cyl(0.0042, 0.008, { at: [0, yc, -0.1], s, n: 12, ch: 0.0006 }), 1);
  // ---- the speedloader (built where anim.js brings it: the cylinder turned 1.1 rad), six rounds round its knob
  k.part('mag');
  const a0 = Math.PI / 2 + 1.1;
  if (q2) k.cyl(0.022, 0.044, { at: [0, 0, -0.01], s: 'alu', n: 12 });
  else {
    k.lathe([[0, 0.004], [0.021, 0.004, 0.002], [0.021, 0.012, 0.002], [0.009, 0.013], [0.0085, 0.03, 0.002], [0, 0.03]], { at: [0, 0, 0], s: 'alu', n: 24 });
    k.fine(k => k.lathe([[0.0087, 0.016], [0.0087, 0.028]], { at: [0, 0, 0], s: 'alu', t: T.KNURL, n: 20 }));
    for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3, x = Math.cos(a) * rc, y = Math.sin(a) * rc;
      // (further off, the ends hidden in the knob and the case mouth go, and the nose has one step less)
      k.lathe(k.q ? [[0.0066, 0.004], [0.0066, 0.0028], [0.0058, 0.002], [0.0058, -0.027]] : [[0, 0.004], [0.0066, 0.004], [0.0066, 0.0028], [0.0058, 0.002], [0.0058, -0.027], [0, -0.027]], { at: [x, y, 0], s: 'brass', n: 12 });
      k.lathe(k.q ? [[0.0055, -0.0268], [0.0055, -0.033], [0.0042, -0.0375], [0, -0.04]] : [[0, -0.027], [0.0055, -0.027], [0.0055, -0.033], [0.0042, -0.0375], [0.0018, -0.0398], [0, -0.04]], { at: [x, y, 0], s: 'copper', n: 12 }); }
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
  mustard: { name: 'REVOLVER', hold: 'one', wear: 0.45, build: (k) => revolver(k),
    pts: { muzzle: [0, 0.058, -0.35], eject: [-0.045, 0.045, -0.005], sight: [0, 0.0805, 0.006], fore: [-0.022, -0.035, 0.028], magAt: [0, 0.0445, -0.03], magDir: [-0.4, -1, 0.3], actK: 'cyl', actLen: 0.045, cylAt: [0, 0.0445, -0.03], hideMag: true },
    nodes: { grip_R: { p: [0, -0.03, 0.026], rx: -0.3, w: 0.035, d: 0.045, h: 0.09, angle: 0.3 }, grip_L: { p: [-0.022, -0.035, 0.028], rx: -0.3, kind: 'cup', w: 0.035, d: 0.045 },
      mag: { p: [0, 0.0445, -0.03], dir: [-0.4, -1, 0.3] }, sight: { optic: 'iron' }, stock: null },
    fx: { flash: 0.25, kind: 'revolver', casing: '44', smoke: 0.5 } },
  cheese: { name: 'SMG', hold: 'rifle', wear: 0.55,
    build: (k) => smg(k),
    pts: { muzzle: [0, 0.058, -0.338], eject: [0.017, 0.066, -0.072], sight: [0, 0.125, -0.03], fore: [0, 0.026, -0.228], magAt: [0, -0.06, -0.103], magDir: [0, -1, -0.12], actK: 'charge', actLen: 0.05, actAt: [-0.06, 0.075, -0.273] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.28, w: 0.029, d: 0.038, h: 0.11, angle: 0.28 }, grip_L: { p: [0, 0.026, -0.228], kind: 'handguard', w: 0.043, d: 0.04 },
      mag: { p: [0, 0.035, -0.094], dir: [0, -1, -0.12] }, sight: { optic: 'red' }, stock: { p: [0, 0.052, 0.228] } },
    fx: { flash: 0.13, kind: 'smg', casing: '9mm', smoke: 0.35 } },
  beans: { name: 'PUMP SHOTGUN', hold: 'rifle', wear: 0.6,
    build: (k) => pumpGun(k),
    pts: { muzzle: [0, 0.056, -0.628], eject: [0.018, 0.058, -0.098], sight: [0, 0.088, 0.03], fore: [0, 0.004, -0.3], magAt: [0, 0.008, -0.11], magDir: [0, -1, 0], actK: 'pump', actLen: 0.08, shell: true },
    nodes: { grip_R: { p: [0, -0.03, 0.009], rx: -0.2, w: 0.038, d: 0.045, h: 0.075, angle: 0.2 }, grip_L: { p: [0, 0.004, -0.3], kind: 'pump', w: 0.046, d: 0.18 },
      mag: { p: [0, 0.012, -0.11], dir: [0, -1, 0] }, sight: { optic: 'bead' }, stock: { p: [0, -0.018, 0.332] } },
    fx: { flash: 0.2, kind: 'shotgun', casing: '12ga', smoke: 0.7 } },
  monstor: { name: 'ASSAULT RIFLE', hold: 'rifle', wear: 0.55,
    build: (k) => rifle(k),
    pts: { muzzle: [0, 0.07, -0.557], eject: [0.017, 0.074, -0.083], sight: [0, 0.138, -0.03], fore: [0, 0.03, -0.3], magAt: [0, -0.06, -0.13], magDir: [0, -1, -0.05], actK: 'charge', actLen: 0.06, actAt: [-0.03, 0.09, 0.092] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, 0.03, -0.3], kind: 'handguard', w: 0.044, d: 0.06 },
      mag: { p: [0, 0.05, -0.121], dir: [0, -1, -0.05] }, sight: { optic: 'red' }, stock: { p: [0, 0.037, 0.3] } },
    fx: { flash: 0.16, kind: 'rifle', casing: '556', smoke: 0.4 } },
  flamer: { name: 'FLAMETHROWER', hold: 'rifle', wear: 0.5,
    build: (k) => flamer(k),
    pts: { muzzle: [0, 0.062, -0.546], eject: [0.03, 0.062, -0.06], sight: [0, 0.1135, -0.035], fore: [0, -0.004, -0.291], magAt: [0, 0.002, -0.186], magDir: [0, -1, 0], actK: 'charge', actLen: 0.035, actAt: [-0.04, 0.062, -0.03] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, -0.004, -0.291], rx: -0.03, kind: 'vgrip', w: 0.026, d: 0.026 },
      mag: { p: [0, 0.035, -0.186], dir: [0, -1, 0] }, sight: { optic: 'iron' }, stock: { p: [0, 0.062, 0.132] } },
    fx: { flash: 0, kind: 'flame', casing: null, smoke: 0.2 } },
  sausage: { name: 'SNIPER RIFLE', hold: 'rifle', wear: 0.45,
    build: (k) => sniper(k),
    pts: { muzzle: [0, 0.07, -0.812], eject: [0.018, 0.074, -0.03], sight: [0, 0.122, 0.13], fore: [0, 0.03, -0.32], magAt: [0, 0.0, -0.1225], magDir: [0, -1, 0], actK: 'bolt', actLen: 0.07, actAt: [0, 0.07, 0.045] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, 0.03, -0.32], kind: 'handguard', w: 0.05, d: 0.06 },
      mag: { p: [0, 0.031, -0.1225], dir: [0, -1, 0] }, sight: { optic: 'scope' }, stock: { p: [0, 0.0, 0.355] } },
    fx: { flash: 0.2, kind: 'brake', casing: '338', smoke: 0.6 } },
  xbow: { name: 'CROSSBOW', hold: 'rifle', wear: 0.45, round: (k) => { k.part('body'); boltParts(k, 0, -0.048, 0.2625); },
    build: (k) => crossbow(k),
    pts: { muzzle: [0, 0.068, -0.478], eject: [0.02, 0.05, -0.1], sight: [0, 0.121, 0.128], fore: [0, 0.012, -0.245], magAt: [0, 0.068, -0.26], magDir: [0.3, 1, 0], actK: 'none', actLen: 0, shell: true },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, 0.012, -0.245], kind: 'handguard', w: 0.036, d: 0.14 },
      mag: { p: [0, 0.068, -0.26], dir: [0.3, 1, 0] }, sight: { optic: 'scope' }, stock: { p: [0, 0.012, 0.326] } },
    fx: { flash: 0, kind: 'bow', casing: null, smoke: 0 } },
  gravy: { name: 'MINIGUN', hold: 'hip', wear: 0.55,
    build: (k) => minigun(k),
    pts: { muzzle: [0, 0.095, -0.7], eject: [0.042, 0.01, -0.07], sight: [0, 0.1975, 0.03], fore: [0, -0.015, -0.115], magAt: [-0.123, 0.045, -0.03], magDir: [-1, -0.5, 0], actK: 'none', actLen: 0, spinAt: [0, 0.095, -0.44] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, -0.015, -0.1153], kind: 'vgrip', w: 0.027, d: 0.027 },
      mag: { p: [-0.123, 0.045, -0.03], dir: [-1, -0.5, 0] }, sight: { optic: 'red' } },
    fx: { flash: 0.3, kind: 'rotary', casing: '762', smoke: 0.5 } },
  scotch: { name: 'GRENADE LAUNCHER', hold: 'rifle', wear: 0.5, build: (k) => launcher(k), round: (k) => grenadeRound(k),
    pts: { muzzle: [0, 0.075, -0.48], eject: [0.04, 0.06, -0.09], sight: [0, 0.162, -0.03], fore: [0, -0.012, -0.32], magAt: [0, 0.041, -0.15], magDir: [-0.4, -1, 0.3], actK: 'cyl', actLen: 0.06, cylAt: [0, 0.041, -0.15], hideMag: true },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, -0.012, -0.3203], kind: 'vgrip', w: 0.027, d: 0.027 },
      mag: { p: [0, 0.041, -0.15], dir: [-0.4, -1, 0.3] }, sight: { optic: 'red' }, stock: { p: [0, 0.042, 0.27] } },
    fx: { flash: 0.5, kind: 'launcher', casing: null, smoke: 0.6 } },
  rpg: { name: 'ROCKET LAUNCHER', hold: 'shoulder', wear: 0.5, build: (k) => rocketLauncher(k), round: (k) => rocketRound(k),
    pts: { muzzle: [0, 0.08, -0.82], eject: [0.02, 0.06, 0.1], sight: [0, 0.154, -0.01], fore: [0, -0.008, -0.26], magAt: [0, 0.08, -0.72], magDir: [0.3, 1, 0], actK: 'none', actLen: 0, shell: true },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, -0.008, -0.2603], kind: 'vgrip', w: 0.027, d: 0.027 },
      mag: { p: [0, 0.08, -0.72], dir: [0.3, 1, 0] }, sight: { optic: 'scope' } },
    fx: { flash: 0.6, kind: 'rocket', casing: null, smoke: 1, back: [0, 0.08, 0.332] } },
  baguette: { name: 'BATTLE RIFLE', hold: 'rifle', wear: 0.6,
    build: (k) => rifle(k, { s: 'aluTan', sp: 'polyTan', zf: -0.5, zm: -0.58, brake: true, straight: true, prism: true, magS: 'steelDk', zb: 0.31 }),
    pts: { muzzle: [0, 0.07, -0.64], eject: [0.017, 0.074, -0.083], sight: [0, 0.13, -0.03], fore: [0, 0.03, -0.32], magAt: [0, -0.04, -0.122], magDir: [0, -1, -0.03], actK: 'charge', actLen: 0.05, actAt: [-0.03, 0.09, 0.092] },
    nodes: { grip_R: { p: [0, 0, 0], rx: -0.44, w: 0.027, d: 0.038, h: 0.11, angle: 0.44 }, grip_L: { p: [0, 0.03, -0.32], kind: 'handguard', w: 0.044, d: 0.06 },
      mag: { p: [0, 0.05, -0.121], dir: [0, -1, -0.03] }, sight: { optic: 'scope' }, stock: { p: [0, 0.037, 0.31] } },
    fx: { flash: 0.18, kind: 'brake', casing: '762', smoke: 0.55 } },
};
