// THE PINT: one Guinness for the whole game. Every pint you see is built here:
// the food item (and so the squad's props, Run the Pub's punters and shelves, Prop Hunt's pint and Imposter's kit), the
// emotes and Aidan's attack.
//   - a nonic pint glass: the bulge near the top, a thick heavy base, a real rim with glass thickness, a lighter rim band
//     and highlights down the side (the see-through glass look, done with vertex colours: no new material)
//   - near-black stout with a ruby glow where the light gets through at the bottom
//   - a thick creamy head with a slight dome, and the tan line where it meets the stout
//   - the real Guinness print: the gold harp and the cream GUINNESS wordmark, drawn on the brand atlas (brands.js) and
//     laid on the glass as two thin curved sheets; the pint's material (brandLambert) lays the atlas over the vertex
//     colours, so it's still one geometry, one draw (each sheet is stout-coloured where the print is clear)
//   - condensation beads, and a drip running down to the base
// pintGeo(): the whole pint as ONE merged, vertex-coloured geometry (one draw, in pintMat(): brands.js brandLambert,
// vcLambert with the print laid over it).
// pintGeoLow(): the same pint with fewer pieces (far away: Run the Pub has a lot of pints about).
// pintModel(): the same pint in parts that move (the stout's level, the head sliding when it tips): emotes, attacks.
// Sizes are in metres, centred on the glass (base at y = -0.075, rim at +0.075), as the pint always was.
import * as THREE from 'three';
import { part, merge, vcLambert, sph } from './geo.js';
import { atlasUV, setPrintUV, brandLambert, brandCutout, NULL_UV, WHITE_UV } from './brands.js';

const SEG = 22;
// the glass, outside: (radius, height) from the base up. A nonic: straight taper, the bulge 2.5cm below the rim
const OUT = [[0.0300, -0.0750], [0.0318, -0.0742], [0.0322, -0.0700], [0.0390, 0.0330], [0.0418, 0.0470], [0.0425, 0.0520], [0.0414, 0.0590], [0.0404, 0.0680], [0.0406, 0.0750]];
const WALL = 0.0022, FLOOR = -0.0655;          // (glass thickness; the top of the heavy base)
const HEAD0 = 0.046, HEAD1 = 0.0685;           // (where the head starts, where it meets the glass: 2.25cm of cream)
export const PINT = { bottom: -0.075, top: 0.075, floor: FLOOR, head0: HEAD0, head1: HEAD1, logoY: 0.006, gY: -0.0185 };
// the outside radius at a height (straight lines between the profile points)
export function pintRadius(y) {
  if (y <= OUT[0][1]) return OUT[0][0];
  for (let i = 1; i < OUT.length; i++) if (y <= OUT[i][1]) { const [r0, y0] = OUT[i - 1], [r1, y1] = OUT[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); }
  return OUT[OUT.length - 1][0];
}
const inner = (y) => pintRadius(y) - WALL;

// colours
const C = {
  stoutTop: 0x120b08, stout: 0x0d0806, ruby: 0x4a0f09, rubyDeep: 0x2a0806,
  tan: 0xb08a5a, head: 0xf1e4c2, headTop: 0xf7eed6,
  glass: 0xd4e6ea, glassLit: 0xf2fbfc, glassBase: 0x7d9396, glassBaseLit: 0xb7cdd0,
  shine: 0x6c6a6a, shine2: 0xa9a7a4, gold: 0xd4a937, goldLit: 0xf2cf5c, word: 0xf3ead2, bead: 0x9aa3aa, beadLit: 0xd6e2e8,
};

// a lathe from (radius, height) points, painted with a colour per height (a gradient up the glass)
function lathe(pts, colAt, seg = SEG, phi0 = 0, phiLen = Math.PI * 2) {
  let g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, phi0, phiLen);
  g = part(g, 0xffffff);
  const pos = g.attributes.position, col = g.attributes.color, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.set(colAt(pos.getY(i), pos.getX(i), pos.getZ(i))); col.setXYZ(i, c.r, c.g, c.b); }
  g.computeVertexNormals();
  return g;
}
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, k))).getHex();
// a flat bit stuck on the glass's surface (wrapped round it): u = across (metres round the front), y = up
function onGlass(geo, color, u, y, rz = 0, lift = 0.0007, rOver = null, front = 0) {
  const r = (rOver ?? pintRadius(y)) + lift, th = front + u / r;
  return part(geo, color, [Math.sin(th) * r, y, Math.cos(th) * r], [0, th, rz]);
}

// ---- the parts
function glassBase(seg = SEG) {          // the thick heavy base: pale glass round the side, the stout's ruby showing through on top
  return lathe([[0, -0.075], [0.0296, -0.075], [0.0318, -0.0742], [0.0322, -0.07], [0.0324, FLOOR], [0.028, FLOOR + 0.0004], [0, FLOOR + 0.0004]],
    (y, x, z) => { const k = (y + 0.075) / 0.0095, side = Math.atan2(x, z); return mix(C.glassBaseLit, mix(C.glassBase, C.rubyDeep, k * 0.8), 0.4 + 0.5 * Math.abs(Math.sin(side * 1.5))); }, seg);
}
function stoutBody(top = HEAD0, seg = SEG, rows = 8) {         // the stout, just inside the glass: ruby at the very bottom, near-black above
  const pts = [[0, FLOOR + 0.0004]]; for (let k = 0; k <= rows; k++) { const y = FLOOR + 0.0004 + (top - FLOOR - 0.0004) * k / rows; pts.push([pintRadius(y) - 0.0004, y]); }
  pts.push([0, top]);
  return lathe(pts, (y) => { const k = (y - FLOOR) / (top - FLOOR); return k < 0.12 ? mix(C.ruby, C.rubyDeep, k / 0.12) : k < 0.3 ? mix(C.rubyDeep, C.stout, (k - 0.12) / 0.18) : mix(C.stout, C.stoutTop, (k - 0.3) / 0.7); }, seg);
}
function headBand(seg = SEG) {  // the head seen through the glass: a tan line at the bottom, cream above
  const pts = []; for (let k = 0; k <= 4; k++) { const y = HEAD0 + (HEAD1 - HEAD0) * k / 4; pts.push([pintRadius(y) - 0.0004, y]); }
  return lathe(pts, (y) => { const k = (y - HEAD0) / (HEAD1 - HEAD0); return k < 0.15 ? mix(C.tan, C.head, k / 0.15) : C.head; }, seg);
}
function headDome(seg = SEG, at = HEAD1) {          // the top of the head: a gentle dome, sitting just inside the rim
  const r = inner(at) - 0.0002;
  return lathe([[r, at - 0.0006], [r * 0.93, at + 0.0016], [r * 0.7, at + 0.0034], [r * 0.38, at + 0.0044], [0, at + 0.0047]], (y) => mix(C.head, C.headTop, (y - at) / 0.0047), seg);
}
function rimBand(seg = SEG) {   // the empty glass above the head: out, over the lip, back down inside
  const y0 = HEAD1 - 0.0005, ro = (y) => pintRadius(y);
  return lathe([[ro(y0) + 0.00005, y0], [ro(0.072), 0.072], [ro(0.075), 0.075], [ro(0.075) - WALL * 0.5, 0.0757], [ro(0.075) - WALL, 0.075], [inner(0.072), 0.072], [inner(y0), y0]],
    (y, x, z) => { const th = Math.atan2(x, z), lit = Math.max(0, Math.cos(th - 0.6)) ** 6; return mix(y > 0.0745 ? C.glassLit : C.glass, C.glassLit, lit); }, seg);
}
function shine(y0, y1, th, w, col, lift = 0.0005) {      // a highlight down the glass (the light catching it)
  const pts = []; for (let k = 0; k <= 6; k++) { const y = y0 + (y1 - y0) * k / 6; pts.push([pintRadius(y) + lift, y]); }
  return lathe(pts, () => col, 3, th - w / 2, w);
}
function bulgeLine() { return shine(0.0505, 0.0535, 0, Math.PI * 2, C.glassLit, 0.0003); }
// the stout's colour at a height (as stoutBody paints it)
function stoutCol(y, top = HEAD0) { const k = (y - FLOOR) / (top - FLOOR); return k < 0.12 ? mix(C.ruby, C.rubyDeep, k / 0.12) : k < 0.3 ? mix(C.rubyDeep, C.stout, (k - 0.12) / 0.18) : mix(C.stout, C.stoutTop, (k - 0.3) / 0.7); }
// a picture from the atlas (region) on the glass: a thin sheet curved round it, w x h metres, centred on (front, y).
// cut: the drinkable pint's (white, brandCutout: no stout behind it); otherwise stout-coloured under the print
function sheet(region, w, h, y, cols, rows, cut = false, front = 0, lift = 0.0003) {
  const g = new THREE.PlaneGeometry(1, 1, cols, rows), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const sx = p.getX(i), sy = p.getY(i), Y = y + sy * h, r = pintRadius(Y) + lift, th = front + sx * w / r, dr = (pintRadius(Y + 0.001) - pintRadius(Y - 0.001)) / 0.002;
    p.setXYZ(i, Math.sin(th) * r, Y, Math.cos(th) * r); const l = Math.hypot(1, dr); n.setXYZ(i, Math.sin(th) / l, -dr / l, Math.cos(th) / l);
    const [u, v] = atlasUV(region, sx + 0.5, 0.5 - sy); uv.setXY(i, u, v); }
  const q = g.toNonIndexed(); g.dispose(); const P = q.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { c.set(cut ? 0xffffff : stoutCol(P.getY(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return q;
}
// the Guinness harp (2.7cm tall) and the GUINNESS wordmark (5.6cm across, round the glass)
function harp(parts, cut = false, cols = 6) { parts.push(sheet('harp', 0.0203, 0.027, PINT.logoY + 0.0005, cols, cols, cut)); }
function word(parts, cut = false, cols = 16) { parts.push(sheet('word', 0.056, 0.0103, PINT.gY, cols, 2, cut)); }
// (every other piece points at the atlas's clear corner, or for the cut-out its white patch)
const uvd = (parts, none = NULL_UV) => { for (const g of parts) if (!g.attributes.uv) setPrintUV(g, null, none); return parts; };
// condensation: beads on the cold glass, and one drip running down to the base
const BEADS = [[2.2, -0.04], [2.6, 0.0], [2.9, -0.055], [3.3, 0.02], [3.7, -0.02], [4.1, 0.035], [-1.2, -0.035], [-1.6, 0.015], [-2.0, -0.058], [-2.4, 0.03], [1.25, 0.03], [1.5, -0.048], [-0.95, 0.04], [0.95, -0.06], [3.0, 0.042], [-2.8, -0.01]];
function condensation(parts, n = BEADS.length) {
  for (let i = 0; i < n; i++) { const [th, y] = BEADS[i], r = pintRadius(y) + 0.0005, s = 0.0011 + (i % 3) * 0.0004;
    parts.push(part(new THREE.IcosahedronGeometry(s, 0), i % 4 ? C.bead : C.beadLit, [Math.sin(th) * r, y, Math.cos(th) * r], [0, th, 0], [1, 1.25, 0.45])); }
  // the drip: a trail down the side and a bead hanging at the bottom of it
  const th = 0.55, y0 = 0.03, y1 = -0.068;
  for (let k = 0; k < 6; k++) { const y = y0 + (y1 - y0) * k / 6, yN = y0 + (y1 - y0) * (k + 1) / 6, r = pintRadius((y + yN) / 2) + 0.0005;
    parts.push(part(new THREE.CylinderGeometry(0.0006 + k * 0.00008, 0.0006 + k * 0.00008, Math.abs(yN - y) + 0.001, 4), C.bead, [Math.sin(th) * r, (y + yN) / 2, Math.cos(th) * r], [0, th, 0], [1, 1, 0.5])); }
  parts.push(part(sph(0.0019, 6, 5), C.beadLit, [Math.sin(th) * (pintRadius(y1) + 0.0012), y1 + 0.001, Math.cos(th) * (pintRadius(y1) + 0.0012)], [0, th, 0], [1, 1.35, 0.6]));
}

// ---- the whole pint (one geometry)
let _hi = null, _low = null;
export function pintGeo() {
  if (_hi) return _hi;
  const p = [glassBase(), stoutBody(), headBand(), headDome(), rimBand(), bulgeLine(),
    shine(-0.066, 0.066, 0.75, 0.1, C.shine), shine(-0.05, 0.045, 0.83, 0.035, C.shine2, 0.0006), shine(-0.06, 0.06, -2.3, 0.07, C.shine)];
  harp(p); word(p); condensation(p);
  _hi = merge(uvd(p)); _hi.userData.shared = true; _hi.userData.pint = 'hi'; return _hi;
}
export function pintGeoLow() {
  if (_low) return _low;
  const p = [glassBase(10), stoutBody(HEAD0, 10, 4), headBand(10), headDome(10), rimBand(10), shine(-0.066, 0.066, 0.75, 0.12, C.shine)];
  harp(p, false, 3); word(p, false, 8);      // (the same print: the atlas's smaller copies take over with distance)
  _low = merge(uvd(p)); _low.userData.shared = true; _low.userData.pint = 'low'; return _low;
}
// (every pint geometry is tagged userData.pint, so tests can find every pint in a scene)
// (how many vertices each has: tests keep them sensible)
export const pintMat = () => brandLambert();      // (every pint shape's material: pintGeo, pintGeoLow)
export const pintStats = () => ({ hi: pintGeo().attributes.position.count, low: pintGeoLow().attributes.position.count });

// ---- a pint that drinks: the glass (see-through), the stout whose level drops, the head riding on top
// (the see-through glass is a plain transparent two-sided Lambert, a kind the shader warm-up already makes: 'Ldt')
let GLASS_MAT = null, _deco = null, _shell = null, _hb = null, _hd = null, _rest = null, _restCol = null;
function decoGeo() {             // everything that stays put: base, rim, highlights, harp, word, beads
  if (_deco) return _deco;
  const p = [glassBase(), rimBand(), bulgeLine(), shine(-0.066, 0.066, 0.75, 0.1, C.shine2), shine(-0.06, 0.06, -2.3, 0.07, C.shine)];
  harp(p, true); word(p, true); condensation(p);
  _deco = merge(uvd(p, WHITE_UV)); _deco.userData.shared = true; _deco.userData.pint = 'model'; return _deco;
}
function shellGeo() {
  if (_shell) return _shell;
  const pts = []; for (let k = 0; k <= 12; k++) { const y = FLOOR + (HEAD1 - FLOOR) * k / 12; pts.push(new THREE.Vector2(pintRadius(y) - 0.0001, y)); }
  _shell = new THREE.LatheGeometry(pts, SEG); _shell.userData.shared = true; return _shell;
}
// (the see-through glass material: a pint's (0.2), and the empty pint glass's and the wine glass's (a little more there, to be seen
// by their own shape, foods.js glassShell). All the same kind of shader, 'Ldt', so no new one is built)
const GLASS_BY = new Map();
export function glassMaterial(op = 0.2) {
  let m = op === 0.2 ? GLASS_MAT : GLASS_BY.get(op);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: 0xe4f2f5, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }); m.userData.keep = true; if (op === 0.2) GLASS_MAT = m; else GLASS_BY.set(op, m); }
  return m;
}
export function pintModel() {
  glassMaterial();
  const g = new THREE.Group(); g.name = 'pint';
  const stoutGeo = stoutBody(HEAD0, SEG); const P = stoutGeo.attributes.position, rest = _rest || (_rest = new Float32Array(P.array));      // (every pint's stout starts the same: one copy of it at rest)
  const stout = new THREE.Mesh(stoutGeo, vcLambert); stout.name = 'stout'; stout.userData.rest = rest; g.add(stout);
  const head = new THREE.Group(); head.name = 'head'; g.add(head);
  if (!_hb) { _hb = headBand(SEG); _hd = headDome(SEG); _hb.userData.shared = _hd.userData.shared = true; }      // (the head's shape never changes, only its place and size: one for every pint)
  const hb = new THREE.Mesh(_hb, vcLambert), hd = new THREE.Mesh(_hd, vcLambert), hin = new THREE.Group(); hin.position.y = -HEAD0; hin.add(hb, hd); head.add(hin);      // (its pivot: the bottom of the head)
  const deco = new THREE.Mesh(decoGeo(), brandCutout()); deco.name = 'deco'; g.add(deco);
  const shell = new THREE.Mesh(shellGeo(), GLASS_MAT); shell.name = 'glass'; shell.renderOrder = 1; g.add(shell);
  g.userData.level = 1; setPintLevel(g, 1);
  return g;
}
// the stout at rest (every pint's the same), as rings: the few heights its points are at, which one each point's on, and
// how far out from the middle each one is (worked out once)
let _rings = null;
function stoutRings(rest) {
  if (_rings && _rings.rest === rest) return _rings; const N = rest.length / 3, ys = [], of = new Uint16Array(N), r0 = new Float64Array(N);
  for (let i = 0; i < N; i++) { const y = rest[i * 3 + 1]; let j = ys.indexOf(y); if (j < 0) { j = ys.length; ys.push(y); } of[i] = j; r0[i] = Math.hypot(rest[i * 3], rest[i * 3 + 2]); }
  return (_rings = { rest, y: new Float64Array(ys), of, r0, ny: new Float64Array(ys.length), r: new Float64Array(ys.length) }); }
// lvl: 1 full, 0 empty. tilt: how far the glass is tipped (radians), the head slides down the high side and the surface
// tries to stay level
export function setPintLevel(g, lvl, tilt = 0) {
  lvl = Math.min(1, Math.max(0, lvl)); g.userData.level = lvl;
  const stout = g.getObjectByName('stout'), head = g.getObjectByName('head'); if (!stout || !head) return;
  // the stout's top drops (the head goes down with it); its sides keep to the glass all the way
  const span = HEAD0 - FLOOR, top = FLOOR + span * lvl, P = stout.geometry.attributes.position, rest = stout.userData.rest;
  if (stout.userData.lvlAt !== lvl) { stout.userData.lvlAt = lvl;      // (only when it's changed: a pint held still keeps its shape, most frames)
    const A = P.array, ring = stoutRings(rest), n = ring.y.length;      // (a ring at a time: all the way round it, the same height)
    for (let j = 0; j < n; j++) { const ny = FLOOR + (top - FLOOR) * Math.max(0, (ring.y[j] - FLOOR) / span); ring.ny[j] = Math.max(FLOOR + 0.0004, ny); ring.r[j] = pintRadius(ny) - 0.0004; }
    for (let i = 0; i < P.count; i++) { const j = ring.of[i], r0 = ring.r0[i], s = r0 < 1e-5 ? 0 : ring.r[j] / r0; A[i * 3] = rest[i * 3] * s; A[i * 3 + 1] = ring.ny[j]; A[i * 3 + 2] = rest[i * 3 + 2] * s; }
    P.needsUpdate = true; const bs = stout.geometry.boundingSphere || (stout.geometry.boundingSphere = new THREE.Sphere());      // (round it, worked out: it's round)
    bs.center.set(0, (FLOOR + top) / 2, 0); bs.radius = Math.hypot(0.043, (top - FLOOR) / 2 + 0.001); }
  stout.visible = lvl > 0.015;
  // the head: thinner as it goes (what's left clings on as a lace at the bottom), narrower lower down the glass
  const thick = 0.25 + 0.75 * Math.min(1, lvl * 2.2), w = pintRadius(top + 0.01) / pintRadius(HEAD0 + 0.01);
  head.visible = lvl > 0.02;
  head.scale.set(w, thick, w); head.position.set(0, top, 0);
  // tipped: the surface stays (roughly) level and slides to the low side
  head.rotation.x = -tilt * 0.55; head.position.z = Math.sin(tilt) * 0.006 * Math.min(1, lvl * 3);
}

// ---- someone else's hand round a pint (Aidan's, bringing it to your lips: his attack): the glass, and his right hand
// round it, made to match (skin, sleeve, cuff). The palm on the glass's right side (+x), four fingers wrapped round the
// front (+z, towards you), the thumb round the back, the wrist and forearm (in his sleeve) going off down and away.
// Two meshes, 'farHand' (behind the glass) and 'nearHand' (in front), so it can be drawn in the right order on top of
// everything (attackfx camProp draws without the depth test).
export function pintInHand({ skin = 0xf3cdb4, sleeve = 0x7ec8e3, cuff = 0x7a1f3d } = {}) {
  const g = new THREE.Group(); g.name = 'pint in hand';
  const pint = pintModel(); g.add(pint);
  const near = [], far = [], nail = mix(skin, 0xffffff, 0.45), knuckle = mix(skin, 0x9a5a3a, 0.18);
  const fy = [-0.006, -0.024, -0.041, -0.057], fr = [0.0088, 0.0092, 0.0088, 0.0076], reach = [1.95, 2.05, 1.95, 1.7];
  fy.forEach((y, i) => { const R = pintRadius(y) + fr[i] * 0.85, arc = reach[i];
    // (a finger: three bones' worth of curve round the glass, a knuckle where it leaves the palm, a nail at the tip)
    const t = new THREE.TorusGeometry(R, fr[i], 7, 16, arc); t.rotateX(Math.PI / 2); near.push(part(t, skin, [0, y, 0]));
    near.push(part(sph(fr[i] * 1.12, 8, 6), knuckle, [R, y, 0]));
    const ex = Math.cos(arc) * R, ez = Math.sin(arc) * R; near.push(part(sph(fr[i] * 0.98, 8, 6), skin, [ex, y, ez]));
    near.push(part(sph(fr[i] * 0.62, 6, 4), nail, [ex + Math.cos(arc) * fr[i] * 0.55, y + 0.002, ez + Math.sin(arc) * fr[i] * 0.55], [0, -arc, 0], [1, 0.6, 1])); });
  // the thumb: round the back of the glass, a bit higher than the first finger
  { const y = 0.012, R = pintRadius(y) + 0.0095, t = new THREE.TorusGeometry(R, 0.0102, 7, 12, 1.25); t.rotateX(-Math.PI / 2); far.push(part(t, skin, [0, y, 0]));
    const ex = Math.cos(-1.25) * R, ez = Math.sin(-1.25) * R; far.push(part(sph(0.0104, 8, 6), skin, [ex, y, ez])); far.push(part(sph(0.0066, 6, 4), nail, [ex, y + 0.003, ez], [0, 1.25, 0], [1, 0.6, 1])); }
  // the palm, flat on the glass's side, and the heel of the hand
  { const x = pintRadius(-0.03) + 0.014; far.push(part(new THREE.BoxGeometry(0.024, 0.082, 0.07, 1, 3, 3), skin, [x, -0.03, -0.006]));
    far.push(part(sph(0.03, 10, 8), skin, [x + 0.004, -0.06, -0.014], [0, 0, 0], [0.55, 0.75, 1])); }
  // the wrist and forearm, in his sleeve, off down to the right and away from you
  { const dir = new THREE.Vector3(0.55, -0.62, -0.56).normalize(), base = new THREE.Vector3(pintRadius(-0.05) + 0.02, -0.075, -0.012), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), e = new THREE.Euler().setFromQuaternion(q);
    const at = (d) => base.clone().addScaledVector(dir, d).toArray();
    far.push(part(new THREE.CylinderGeometry(0.024, 0.026, 0.07, 12), skin, at(0.03), e.toArray().slice(0, 3)));
    far.push(part(new THREE.CylinderGeometry(0.036, 0.034, 0.03, 14), cuff, at(0.075), e.toArray().slice(0, 3)));
    far.push(part(new THREE.CylinderGeometry(0.041, 0.037, 0.36, 14), sleeve, at(0.26), e.toArray().slice(0, 3))); }
  const nm = new THREE.Mesh(merge(near), vcLambert), fm = new THREE.Mesh(merge(far), vcLambert); nm.name = 'nearHand'; fm.name = 'farHand';
  g.add(fm, nm); return g;
}

// ---- the surge: a fresh pint at the tap is a cloud of tan bubbles that settles from the bottom up into black stout
// under its head (Run the Pub's tap). k: 0 just poured .. 1 settled
const SURGE = new THREE.Color(0x8a6446), SURGE2 = new THREE.Color(0xa88462);
export function setPintSurge(g, k) {
  const stout = g.getObjectByName('stout'); if (!stout) return; const col = stout.geometry.attributes.color, pos = stout.geometry.attributes.position;
  const rest = stout.userData.restCol || (stout.userData.restCol = _restCol || (_restCol = new Float32Array(col.array))), C = col.array, Y = pos.array;
  const line = FLOOR + (HEAD0 - FLOOR) * Math.min(1, Math.max(0, k)) * 1.05;      // (the settled stout rises up the glass)
  for (let i = 0; i < pos.count; i++) { const y = Y[i * 3 + 1], j = i * 3;
    const a = Math.min(1, Math.max(0, (y - line) / 0.012)), n = 0.5 + 0.5 * Math.sin(i * 12.9898 + k * 9), w = a * (0.75 + 0.25 * n);      // (above the line: the surge, mottled)
    let r = rest[j] + (SURGE.r - rest[j]) * w, gg = rest[j + 1] + (SURGE.g - rest[j + 1]) * w, b = rest[j + 2] + (SURGE.b - rest[j + 2]) * w;
    if (a > 0.5 && n > 0.8) { r += (SURGE2.r - r) * 0.4; gg += (SURGE2.g - gg) * 0.4; b += (SURGE2.b - b) * 0.4; }
    C[j] = r; C[j + 1] = gg; C[j + 2] = b; }
  col.needsUpdate = true;
}
