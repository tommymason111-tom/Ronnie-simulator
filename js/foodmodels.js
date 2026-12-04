// Detailed fast food: what you see up close (within a few metres; further away the simple versions in foods.js are
// drawn instead, so the Quest keeps its frame rate). Every model is built from shaped pieces with lumpy surfaces,
// toasting and char painted into the vertex colours, and the little things that make food look real: sesame seeds,
// grill marks, melted cheese drooping over the edge, sauce drizzles, sprinkles, crumbs.
// Each one keeps the size and orientation of the simple version (so it sits in the hand the same way).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part as part0, merge as merge0, cyl, sph, box } from './geo.js';
// (each piece remembers the colour it was made in: that's how merge below knows the sauce from the bun)
const part = (g, color, ...rest) => { const q = part0(g, color, ...rest); q.userData.hex = color; return q; };

// ---------------------------------------------------------------- helpers
let SEED = 1;
const rnd = () => { SEED = (SEED * 16807) % 2147483647; return (SEED - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);
// smooth-ish 3D noise from sines (same position -> same value, so shared vertices stay joined)
const noise = (x, y, z, f = 60) => (Math.sin(x * f * 1.3 + y * f * 0.7) * Math.sin(y * f * 1.1 - z * f * 0.9) + Math.sin(z * f * 1.7 + x * f * 0.5) * 0.6) * 0.5;
// push vertices in/out (from a centre point) by noise: lumpy, bumpy, crispy surfaces
function lumpy(geo, amp, f = 60, c = new THREE.Vector3(), mask = null) {
  let g = geo.index ? geo : mergeVertices(geo.deleteAttribute('normal') && geo || geo);
  const p = g.attributes.position, v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = mask ? mask(v) : 1; if (!k) continue; d.copy(v).sub(c); const L = d.length() || 1; v.addScaledVector(d.divideScalar(L), noise(v.x, v.y, v.z, f) * amp * k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// paint a piece: colour per vertex from its position (toasted edges, grill marks, speckles)
function paint(g, fn) {
  const p = g.attributes.position, c = g.attributes.color, v = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); col.setRGB(c.getX(i), c.getY(i), c.getZ(i)); fn(col, v); c.setXYZ(i, col.r, col.g, col.b); }
  return g;
}
const darken = (col, k) => col.multiplyScalar(Math.max(0, 1 - k));
// (a profile listed from the top down is turned round: drawn bottom-up, so its outside faces out once lumpy() works its light out again)
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// a tube along a list of points (sauce drizzles, bacon, cheese strings)
const tube = (pts, r, seg = 24, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs, false);
const S = (seed) => { SEED = seed; };
// an open surface (a taco shell, a paper wrapper) seen from both sides: the same piece again, facing the other way
function twoSided(g) { const b = g.clone(); const idx = b.index; if (idx) { const a = idx.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } } b.computeVertexNormals(); g.computeVertexNormals(); return [g, b]; }
const parts2 = (g, color, pos, rot, scl, fn) => twoSided(g).map((x, i) => { const q = part(x, color, pos, rot, scl); return fn ? paint(q, (c, v) => fn(c, v, i)) : q; });

// THE SURFACE CLOSE UP (foodMat): the detailed food is drawn with a lit, physically based material instead of the flat
// one, still ONE material for every kind (one program, the same batching: foods.js syncDraw). Each piece carries two
// numbers per point (`surf`): how wet/shiny it is (sauce, icing, a glossy apple: 1; bread, crumbs: 0) and how rough
// its surface is (crust pores, peel dimples, crumb: 1; smooth: 0). The shader adds the fine detail no vertex can
// carry: tiny pores and crumb bumps in the light, a faint mottle in the colour, and the shine of sauce against the
// dull bread. Worked out from where the point is on the food (no pictures to load), faded out where it's too small to see.
export const SURF = [0.12, 0.5];
export function surf(g, gloss = SURF[0], bump = SURF[1]) { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = gloss; a[i * 2 + 1] = bump; } g.setAttribute('surf', new THREE.BufferAttribute(a, 2)); return g; }
// (every piece of a detailed food has its surf: the ones not given one get the plain bread-ish default)
// the wet and shiny bits of the fast food, by the colour they're made in: sauces, cheese, icing, sausage, cherries
const SHINE = { 0xff5a1f: [0.8, 0.05], 0xffb81a: [0.55, 0.1], 0xd32f2f: [0.6, 0.05], 0xffcf3a: [0.5, 0.3], 0xb3261e: [0.55, 0.3], 0xff6fae: [0.72, 0.05], 0xa8442a: [0.62, 0.2],
  0xffcf1a: [0.82, 0.02], 0xd42a1e: [0.85, 0.02], 0xffc0d8: [0.45, 0.2], 0xfff3d6: [0.45, 0.2], 0xffb0d8: [0.5, 0.1], 0xc8102e: [0.95, 0], 0x5a2a12: [0.8, 0.1], 0x5a2e14: [0.35, 0.9] };
export const merge = (ps) => merge0(ps.map(g => g.attributes.surf ? g : surf(g, ...(SHINE[g.userData.hex] || SURF))));
export const foodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
foodMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 surf;\nvarying vec2 vSurf;\nvarying vec3 vFP;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vFP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vSurf; varying vec3 vFP;
float fh1(float n) { return fract(sin(n) * 43758.5453); }
float fvn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float n = i.x + i.y * 57.0 + i.z * 113.0;
  return mix(mix(mix(fh1(n), fh1(n + 1.0), f.x), mix(fh1(n + 57.0), fh1(n + 58.0), f.x), f.y), mix(mix(fh1(n + 113.0), fh1(n + 114.0), f.x), mix(fh1(n + 170.0), fh1(n + 171.0), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec3 fq = vFP * 260.0; float fA = fvn(fq), fB = fvn(fq * 3.7 + 7.1);
float fpx = length(fwidth(fq)), fFade = clamp(1.6 - fpx * 1.2, 0.0, 1.0), fFadeB = clamp(1.6 - fpx * 4.4, 0.0, 1.0);
diffuseColor.rgb *= 1.0 + ((fA - 0.5) * 0.16 * fFade + (fB - 0.5) * 0.1 * fFadeB) * vSurf.y;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(0.86, 0.2, vSurf.x) + (fB - 0.5) * 0.14 * fFadeB, 0.08, 1.0);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float bh = (fA * 0.6 * fFade + fB * 0.4 * fFadeB) * vSurf.y * 0.0007;
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float dbx = dFdx(bh), dby = dFdy(bh);
  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dbx * r1 + dby * r2)); }`);
};
foodMat.customProgramCacheKey = () => 'food-surface';
foodMat.userData.keep = true;
// (the helpers, shared with the fruit, veg and bakery in foodveg.js)
export { noise, lumpy, paint, darken, lathe, tube, S, rnd, rr, twoSided, parts2 };

// ---------------------------------------------------------------- BURGER
// (a piece laid on a surface: turned so its up is the surface's normal there, spun, then moved there)
function onSurface(g, at, n, spin = 0) { g.rotateY(spin); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); g.translate(at.x, at.y, at.z); return g; }
// (a lathe profile's height and slope at radius r: for putting seeds on a bun)
function onProfile(prof, r) { for (let i = 1; i < prof.length; i++) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if ((r - r0) * (r - r1) <= 0 && r0 !== r1) { const t = (r - r0) / (r1 - r0); return [y0 + (y1 - y0) * t, (y1 - y0) / (r1 - r0)]; } } return [prof[prof.length - 1][1], 0]; }
export function burgerHi() {
  S(11); const p = [], V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
  // bottom bun: a flat floury underside, a rounded golden edge, the cut face on top toasted on the griddle
  const bot = lumpy(lathe([[0, -0.0208], [0.04, -0.0208], [0.0595, -0.0215], [0.063, -0.025], [0.0645, -0.031], [0.0635, -0.038], [0.059, -0.0435], [0.052, -0.0458], [0.04, -0.0462], [0, -0.046]].reverse(), 56), 0.0005, 170);
  p.push(surf(paint(part(bot, 0xd99447), (c, v) => { const r = Math.hypot(v.x, v.z);
    if (v.y < -0.044) { c.lerp(C(0xf0d6a0), 0.55); if (noise(v.x, 0, v.z, 700) > 0.55) c.lerp(C(0xfbf3e2), 0.7); }      // floury base
    else if (v.y > -0.0225) { c.setHex(0xc88a48); darken(c, 0.18 + Math.max(0, (0.06 - r) / 0.06) * 0.25 + noise(v.x, 0, v.z, 260) * 0.1); }      // toasted face
    else c.lerp(C(0xe8a85a), Math.max(0, (v.y + 0.03) / 0.008) * 0.5);
    darken(c, noise(v.x, v.y, v.z, 900) * 0.05); }), 0.15, 0.85));
  // the patty: thick and craggy, a seared crust top and bottom with grill bars, juicy darker sides with fat flecks
  const patty = lumpy(lumpy(new THREE.CylinderGeometry(0.0655, 0.067, 0.021, 72, 6), 0.0022, 140), 0.0007, 520);
  p.push(surf(paint(part(patty, 0x5a2e14, [0, -0.011, 0]), (c, v) => { const n = noise(v.x, v.y, v.z, 260), dy = Math.abs(v.y + 0.011);
    c.lerp(C(0x7a4022), Math.max(0, n) * 0.55); darken(c, Math.max(0, -n) * 0.3);
    if (dy > 0.0085) { darken(c, 0.25); if (Math.abs(Math.sin((v.x * 0.8 + v.z * 0.6) * 140)) > 0.88) darken(c, 0.6); }
    if (noise(v.x, v.y, v.z, 1300) > 0.62) c.lerp(C(0xb07a52), 0.5); }), 0.45, 0.95));
  // the cheese: a melted square slice, its corners sagging down over the patty in drips (both sides drawn)
  const ch = new THREE.PlaneGeometry(0.11, 0.11, 32, 32); ch.rotateX(-Math.PI / 2); ch.rotateY(0.5);
  { const pp = ch.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), r = Math.hypot(x, z), o = Math.max(0, r - 0.058);
    pp.setXYZ(i, x * (1 - o * 4), -o * 0.55 - o * o * 14 + noise(x, 0, z, 140) * 0.0007, z * (1 - o * 4)); } ch.computeVertexNormals(); }
  p.push(...parts2(ch, 0xffb81a, [0, 0.0008, 0], [0, 0, 0], [1, 1, 1], (c, v) => { darken(c, -0.06 + noise(v.x, 0, v.z, 90) * 0.06); if (v.y < -0.006) c.lerp(C(0xffcc40), 0.4); }).map(q => surf(q, 0.75, 0.08)));
  for (const a of [0.5, 2.07, 3.64, 5.21]) { const r = 0.064; p.push(surf(part(lumpy(sph(0.003, 10, 8), 0.0004, 400), 0xffb81a, [Math.cos(a) * r, -0.0105, -Math.sin(a) * r], [0, 0, 0], [1, 1.8, 1]), 0.8, 0.05)); }
  // tomato: two slices, red skin, paler flesh, jelly pockets with seeds
  for (const [x, z, rot] of [[0.02, 0.012, 0.3], [-0.024, -0.008, 1.4]]) {
    p.push(surf(paint(part(new THREE.CylinderGeometry(0.031, 0.031, 0.0055, 40, 1), 0xd32f2f, [x, 0.0055, z], [0, rot, 0]), (c, v) => { const dx = v.x - x, dz = v.z - z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + rot;
      if (r < 0.027) { c.setHex(0xe8463a); if (r > 0.008 && r < 0.022 && Math.cos(a * 4) > 0.1) c.setHex(0xf07a5a); if (r < 0.006) c.setHex(0xf09a80); } }), 0.85, 0.05));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2 - rot; p.push(surf(part(sph(0.0016, 6, 4), 0xfff0b0, [x + Math.cos(a) * 0.016, 0.0083, z + Math.sin(a) * 0.016], [0, -a, 0], [1.6, 0.5, 1]), 0.6, 0)); }
  }
  // red onion rings, pickles with a bumpy skin and a ring of seeds
  for (const [x, z, s] of [[0.0, 0.03, 0.022], [-0.03, 0.02, 0.018], [0.03, -0.012, 0.015]]) p.push(surf(paint(part(new THREE.TorusGeometry(s, 0.002, 8, 40), 0x9c4a8a, [x, 0.0094, z], [Math.PI / 2, 0, 0], [1, 1, 0.6]), (c, v) => { if (v.y < 0.0094) c.lerp(C(0xf0e0f0), 0.6); }), 0.7, 0.05));
  for (const [x, z] of [[0.03, -0.022], [-0.008, -0.03], [-0.03, 0.0]]) {
    const pk = lumpy(new THREE.CylinderGeometry(0.0135, 0.0135, 0.0032, 28, 1), 0.0006, 600);
    p.push(surf(paint(part(pk, 0x5a7e1e, [x, 0.0105, z], [rnd() * 0.2, 0, rnd() * 0.2]), (c, v) => { const r = Math.hypot(v.x - x, v.z - z); if (r < 0.0115) c.setHex(0xb5c860); if (r < 0.0085) c.setHex(0xc8d878); if (Math.abs(r - 0.0055) < 0.0012 && Math.cos(Math.atan2(v.z - z, v.x - x) * 7) > 0.3) c.setHex(0xe8e8b0); }), 0.8, 0.1));
  }
  // lettuce: a ruffled frill round the edge, pale ribs, darker tips (both sides drawn)
  const lt = new THREE.RingGeometry(0.032, 0.076, 120, 6); lt.rotateX(-Math.PI / 2);
  { const pp = lt.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = (r - 0.032) / 0.044;
    const fr = Math.sin(a * 17) * 0.0045 + Math.sin(a * 41 + r * 300) * 0.0018; pp.setXYZ(i, x * (1 + Math.sin(a * 9) * 0.04 * k), fr * k - k * k * 0.006, z * (1 + Math.sin(a * 9) * 0.04 * k)); } lt.computeVertexNormals(); }
  p.push(...parts2(lt, 0x5cb83a, [0, 0.0135, 0], [0, 0, 0], [1, 1, 1], (c, v) => { const r = Math.hypot(v.x, v.z), a = Math.atan2(v.z, v.x);
    c.lerp(C(0xc8ec8a), Math.max(0, 1 - (r - 0.032) / 0.02) * 0.6); if (Math.abs(Math.sin(a * 13)) < 0.08) c.lerp(C(0xe8f6c8), 0.6); if (r > 0.07) darken(c, 0.15); }).map(q => surf(q, 0.55, 0.15)));
  // the sauce oozing out of the side and running down
  for (let i = 0; i < 6; i++) { const a = i * 1.07 + 0.3, r = 0.064, col = i % 3 ? 0xff5a1f : 0xffcf1a, L = rr(0.006, 0.014);
    p.push(surf(part(tube([[Math.cos(a) * (r - 0.004), 0.0035, Math.sin(a) * (r - 0.004)], [Math.cos(a) * (r + 0.0015), 0.002, Math.sin(a) * (r + 0.0015)], [Math.cos(a) * (r + 0.0025), 0.002 - L * 0.6, Math.sin(a) * (r + 0.0025)], [Math.cos(a) * (r + 0.002), 0.002 - L, Math.sin(a) * (r + 0.002)]], 0.0022, 12, 8), col), 0.9, 0.02));
    p.push(surf(part(sph(0.0028, 8, 6), col, [Math.cos(a) * (r + 0.002), 0.002 - L, Math.sin(a) * (r + 0.002)], [0, 0, 0], [1, 1.3, 1]), 0.9, 0.02)); }
  // the top bun: a glossy golden dome, darker on the crown, a pale band where it rose, the soft cut face underneath;
  // sesame seeds sat on its surface (each lying on the curve, a little sunk in), a few toasted darker
  const prof = [[0, 0.016], [0.064, 0.016], [0.067, 0.022], [0.067, 0.028], [0.063, 0.04], [0.056, 0.05], [0.045, 0.059], [0.03, 0.065], [0.015, 0.0675], [0, 0.068]];
  const top = lumpy(lathe(prof, 64), 0.0007, 90);
  p.push(surf(paint(part(top, 0xe39a45), (c, v) => { const r = Math.hypot(v.x, v.z);
    if (v.y < 0.0168) { c.setHex(0xf2dcb0); darken(c, noise(v.x, 0, v.z, 700) * 0.08); return; }      // the soft cut face
    darken(c, Math.max(0, (v.y - 0.04) / 0.028) * 0.3); if (v.y < 0.026) c.lerp(C(0xf0c27a), (0.026 - v.y) / 0.01 * 0.8);
    darken(c, noise(v.x, v.y, v.z, 140) * 0.06 + Math.max(0, noise(v.x, v.y, v.z, 40)) * 0.08); }), 0.38, 0.35));
  for (let i = 0; i < 58; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.056, [y, sl] = onProfile(prof.slice(3), r), n = V(-Math.cos(a) * sl, 1, -Math.sin(a) * sl).normalize();
    const s = sph(0.0022, 8, 5); s.scale(1.75, 0.5, 1); p.push(surf(part(onSurface(s, V(Math.cos(a) * r, y + 0.0004, Math.sin(a) * r), n, rnd() * 6), rnd() < 0.2 ? 0xe8c890 : 0xfff2cc), 0.25, 0)); }
  return merge(p);
}

// ---------------------------------------------------------------- PIZZA SLICE (tip towards -z, crust along x at +z)
export function pizzaHi() {
  S(21); const p = [], C = (h) => new THREE.Color(h);
  const sh = new THREE.Shape(); sh.moveTo(0, -0.092); sh.lineTo(-0.074, 0.064); sh.quadraticCurveTo(0, 0.078, 0.074, 0.064); sh.lineTo(0, -0.092);
  // the base: bready edges, the underside baked on the stone (charred leopard spots, a dusting of flour)
  const base = new THREE.ExtrudeGeometry(sh, { depth: 0.007, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, curveSegments: 24 });
  base.rotateX(Math.PI / 2);
  p.push(surf(paint(part(base, 0xe8c070, [0, -0.002, 0]), (c, v) => { const n = noise(v.x, 0, v.z, 160);
    if (v.y < -0.006) { darken(c, 0.2 + n * 0.1); if (noise(v.x, 0, v.z, 420) > 0.5) c.lerp(C(0x3a2210), 0.7); if (noise(v.x, 1, v.z, 900) > 0.6) c.lerp(C(0xf8f0e0), 0.6); }
    else if (v.y < 0.0005) { c.setHex(0xf0d090); darken(c, noise(v.x, v.y, v.z, 600) * 0.1); } }), 0.12, 0.9));
  // the cheese: a fine sheet over the whole slice, bubbling, browned blisters, oil pooling, tomato showing through at
  // the edges; it hangs a touch over the sides
  const halfW = (z) => (z + 0.092) / 0.156 * 0.074, NU = 70, NV = 36, cpos = [], cidx = [];
  for (let i = 0; i <= NU; i++) { const u = i / NU, z = -0.0905 + u * 0.15, hw = halfW(z) + 0.0012;
    for (let j = 0; j <= NV; j++) { const w = j / NV * 2 - 1, x = w * hw, edge = Math.max(0, Math.abs(w) - 0.9) / 0.1;
      const bub = Math.max(0, noise(x, 0, z, 110)) * 0.0028 + Math.max(0, noise(x, 2, z, 330)) * 0.0012; cpos.push(x * (1 + edge * 0.02), 0.0036 + bub * (1 - edge) - edge * 0.004, z); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; cidx.push(a, a + 1, b, b, a + 1, b + 1); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cpos, 3)); cg.setIndex(cidx); cg.computeVertexNormals();
  p.push(...parts2(cg, 0xffcf3a, [0, 0, 0], [0, 0, 0], [1, 1, 1], (c, v) => { const n = noise(v.x, 0, v.z, 170), m = noise(v.x, 1, v.z, 520), hw = halfW(v.z);
    c.lerp(C(0xfff0a0), Math.max(0, -n) * 0.35); if (n > 0.42) c.lerp(C(0xc07018), (n - 0.42) * 1.6); if (m > 0.6) c.lerp(C(0x8a4a10), 0.5);
    if (Math.abs(v.x) > hw * 0.86 && noise(v.x, 3, v.z, 260) > -0.1) c.lerp(C(0xc8301c), 0.8);      // the sauce at the edge
    if (noise(v.x, 4, v.z, 140) > 0.55) c.lerp(C(0xff9a1a), 0.35); }).map(q => surf(q, 0.62, 0.25)));
  // the crust: puffed and bubbly, browned with charred blisters, floury
  const crust = tube([[-0.078, 0.003, 0.063], [-0.06, 0.006, 0.069], [-0.03, 0.0075, 0.075], [0, 0.008, 0.078], [0.03, 0.0075, 0.075], [0.06, 0.006, 0.069], [0.078, 0.003, 0.063]], 0.0115, 80, 22);
  p.push(surf(paint(part(lumpy(lumpy(crust, 0.0018, 70), 0.0006, 300), 0xd9933f), (c, v) => { darken(c, Math.max(0, v.y - 0.008) * 16); darken(c, noise(v.x, v.y, v.z, 220) * 0.1);
    if (noise(v.x, v.y, v.z, 160) > 0.55) c.lerp(C(0x2a1608), 0.75); if (v.y < 0.0 && noise(v.x, v.y, v.z, 700) > 0.3) c.lerp(C(0xf6ead0), 0.5); }), 0.12, 0.85));
  for (let i = 0; i < 7; i++) { const x = rr(-0.065, 0.065), z = 0.078 - (x / 0.074) ** 2 * 0.014; p.push(surf(paint(part(lumpy(sph(rr(0.004, 0.006), 12, 8), 0.0006, 300), 0xc98538, [x, 0.0135, z], [0, 0, 0], [1.3, 0.7, 1]), (c, v) => { if (v.y > 0.016) c.lerp(C(0x2a1608), 0.6); }), 0.15, 0.8)); }
  // pepperoni: cupped, crisp dark rims, little pools of orange fat inside, pale fat flecks
  for (const [x, z, s] of [[0, -0.04, 0.0135], [-0.026, 0.012, 0.016], [0.028, 0.02, 0.015], [0.002, 0.046, 0.014], [-0.012, -0.012, 0.012], [0.024, -0.012, 0.011]]) {
    const pep = lathe([[0, 0.0], [s * 0.6, 0.0009], [s, 0.0028], [s * 1.04, 0.0038], [s * 0.98, 0.0042], [s * 0.6, 0.0022], [0, 0.0016]], 32);
    p.push(surf(paint(part(pep, 0xb3261e, [x, 0.0062, z]), (c, v) => { const r = Math.hypot(v.x - x, v.z - z); if (r > s * 0.82) darken(c, 0.45); else if (noise(v.x, 0, v.z, 900) > 0.45) c.lerp(C(0xe89080), 0.6); }), 0.7, 0.3));
    p.push(surf(part(new THREE.CylinderGeometry(s * 0.3, s * 0.3, 0.0004, 20), 0xd8581c, [x + s * 0.15, 0.0076, z - s * 0.1]), 0.98, 0));
  }
  // basil leaves (veined), black olive rings, oregano and chilli flakes
  for (const [x, z, a] of [[0.018, -0.03, 0.5], [-0.036, 0.04, 2.1], [0.04, 0.045, 4]]) {
    const lf = sph(0.01, 16, 8); lf.scale(1.7, 0.18, 0.9); { const q = lf.attributes.position; for (let k = 0; k < q.count; k++) { const lx = q.getX(k); q.setY(k, q.getY(k) + (lx / 0.017) ** 2 * 0.002 - Math.abs(q.getZ(k)) * 0.08); } lf.computeVertexNormals(); }
    p.push(surf(paint(part(lf, 0x2e7d32, [x, 0.0092, z], [0, a, 0]), (c, v) => { const lx = (v.x - x) * Math.cos(a) - (v.z - z) * Math.sin(a), lz = (v.x - x) * Math.sin(a) + (v.z - z) * Math.cos(a); if (Math.abs(lz) < 0.0007 || Math.abs(Math.abs(lz) - Math.abs(lx) * 0.6) < 0.0005) c.lerp(C(0x7ab85a), 0.6); }), 0.6, 0.1)); }
  for (const [x, z] of [[-0.012, 0.03], [0.04, 0.052], [0.01, -0.062], [-0.03, -0.01]]) p.push(surf(part(new THREE.TorusGeometry(0.0045, 0.0018, 8, 20), 0x1a1a1a, [x, 0.0078, z], [Math.PI / 2, 0, 0], [1, 1, 0.7]), 0.85, 0.05));
  for (let i = 0; i < 60; i++) { const t = rnd(), w = (rnd() - 0.5) * 1.8, z = -0.085 + t * 0.14; p.push(part(box(0.0016, 0.0005, 0.0012), i % 4 ? 0x3a5a1a : 0xc8201a, [w * halfW(z) * 0.95, 0.0068 + Math.max(0, noise(w * halfW(z), 0, z, 110)) * 0.0028, z], [0, rnd() * 3, 0])); }
  // strings of cheese drooping off the tip
  p.push(surf(part(tube([[0, 0.004, -0.086], [0.002, -0.004, -0.094], [0.001, -0.018, -0.097], [0, -0.026, -0.096]], 0.0022, 16, 8), 0xffd34d), 0.7, 0.05));
  p.push(surf(part(tube([[0.006, 0.004, -0.082], [0.008, -0.002, -0.09], [0.009, -0.011, -0.092]], 0.0014, 12, 6), 0xffd34d), 0.7, 0.05));
  return merge(p);
}

// ---------------------------------------------------------------- DOUGHNUT (flat, in the x-z plane)
export function doughnutHi() {
  S(31); const p = [];
  const dough = lumpy(new THREE.TorusGeometry(0.04, 0.021, 18, 48), 0.0008, 90); dough.rotateX(Math.PI / 2);
  p.push(paint(part(dough, 0xd9a05b), (c, v) => { const r = Math.hypot(v.x, v.z); if (Math.abs(v.y) < 0.004) c.lerp(new THREE.Color(0xf5d8a0), 0.7); else if (r > 0.055 || r < 0.026) darken(c, 0.1); darken(c, noise(v.x, v.y, v.z, 160) * 0.06); }));
  // icing on the top half, with drips down the outside and inside
  const ic = new THREE.TorusGeometry(0.0402, 0.0222, 16, 64, Math.PI * 2); ic.rotateX(Math.PI / 2);
  { const pp = ic.attributes.position; const keep = []; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), a = Math.atan2(z, x), drip = 0.004 + Math.max(0, Math.sin(a * 7) * Math.sin(a * 3 + 1)) * 0.009; if (y < -drip + 0.003) pp.setY(i, Math.max(y, -drip + 0.003)); } ic.computeVertexNormals(); }
  p.push(paint(part(ic, 0xff6fae, [0, 0.0012, 0]), (c, v) => { if (v.y > 0.012) c.lerp(new THREE.Color(0xffa8cf), 0.4); }));
  const cols = [0xffffff, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xff4040, 0xff9a1a, 0xb070ff];
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = 0.04 + (rnd() - 0.5) * 0.03, y = 0.021 * Math.sqrt(Math.max(0, 1 - ((r - 0.04) / 0.022) ** 2)) + 0.0035;
    p.push(part(new THREE.CapsuleGeometry(0.0011, 0.0055, 2, 4), cols[i % cols.length], [Math.cos(a) * r, y, Math.sin(a) * r], [Math.PI / 2, rnd() * 6, rnd() * 6])); }
  return merge(p);
}

// ---------------------------------------------------------------- HOT DOG (along x)
export function hotdogHi() {
  S(41); const p = [];
  // a split, toasted bun: two halves either side of the sausage
  for (const sd of [-1, 1]) {
    const half = new THREE.CapsuleGeometry(0.02, 0.115, 6, 16); half.rotateZ(Math.PI / 2);
    p.push(paint(part(lumpy(half, 0.0008, 70), 0xe2a24e, [0, -0.008, sd * 0.012], [0, 0, 0], [1, 0.95, 0.9]), (c, v) => { if (v.y > 0.004 && v.z * sd < 0.012) c.lerp(new THREE.Color(0xf6dfae), 0.6); else darken(c, Math.max(0, v.y + 0.006) * 4); }));
  }
  // the sausage: glossy, ends rounded, grill marks across it
  const dog = new THREE.CapsuleGeometry(0.0135, 0.14, 8, 18); dog.rotateZ(Math.PI / 2);
  p.push(paint(part(dog, 0xa8442a, [0, 0.01, 0]), (c, v) => { if (Math.abs(Math.sin(v.x * 140 + v.z * 40)) > 0.9 && v.y > 0.012) darken(c, 0.55); if (v.y > 0.02) c.lerp(new THREE.Color(0xc86a40), 0.3); }));
  // fried onions, a mustard zig-zag and a line of ketchup
  for (let i = 0; i < 26; i++) p.push(part(tube([[0, 0, 0], [rr(-0.004, 0.004), 0.0015, 0.004], [rr(-0.006, 0.006), 0.0005, 0.009]], 0.0011, 4, 4), 0xc88a3a, [rr(-0.06, 0.06), 0.02 + rr(0, 0.004), rr(-0.008, 0.004)], [0, rnd() * 6, 0]));
  const zig = []; for (let i = 0; i <= 14; i++) zig.push([-0.065 + i * 0.0093, 0.0245 + (i % 2) * 0.0008, (i % 2 ? 0.007 : -0.007)]);
  p.push(part(tube(zig, 0.0019, 80, 6), 0xffcf1a));
  p.push(part(tube([[-0.06, 0.024, 0.0015], [-0.02, 0.0252, -0.001], [0.02, 0.0252, 0.001], [0.06, 0.024, -0.0015]], 0.0016, 30, 6), 0xd42a1e));
  return merge(p);
}

// ---------------------------------------------------------------- CHIPS (a carton of fries, upright)
export function friesHi() {
  S(51); const p = [];
  // the carton: a flared paper tub, rounded-square, scooped down at the front and back, a rolled lip, red with a
  // yellow arch and a fold crease down each side (both sides drawn: you see inside it over the chips)
  const cart = new THREE.CylinderGeometry(0.042, 0.031, 0.075, 48, 12, true);
  { const pp = cart.attributes.position; for (let i = 0; i < pp.count; i++) { let x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const a = Math.atan2(z, x), sq = 1 / Math.pow(Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4, 0.25) * 0.86;
    x *= sq; z *= sq * 0.62; if (y > 0.0) y += (Math.abs(x) * 0.3 - 0.004) * (y / 0.0375); pp.setXYZ(i, x, y, z); } cart.computeVertexNormals(); }
  p.push(...parts2(cart, 0xd32f2f, [0, -0.02, 0], [0, 0, 0], [1, 1, 1], (c, v, i) => {
    if (i) { c.setHex(0xf4ece0); darken(c, Math.max(0, -v.y - 0.01) * 6); return; }                                  // the inside: plain card, darker down in it
    const dy = v.y + 0.02; if (Math.abs(v.z) > 0.01 && Math.abs((dy - 0.002) - Math.cos(v.x * 30) * 0.008) < 0.0045) c.setHex(0xffcf1a);
    if (Math.abs(Math.abs(v.x) - 0.033) < 0.0012) darken(c, 0.18);                                                    // the folds
    darken(c, Math.max(0, noise(v.x, v.y, v.z, 300) - 0.6) * 0.3); }).map(q => surf(q, 0.3, 0.2)));
  p.push(surf(part(new THREE.CylinderGeometry(0.031, 0.031, 0.002, 24), 0xb71c1c, [0, -0.057, 0], [0, 0, 0], [0.86, 1, 0.53]), 0.3, 0.2));
  // ~50 chips, crinkle-cut, each its own length, thickness and lean (fanning out of the tub), pale gold going to
  // crisp brown at the tips, a few flecks of salt
  const gold = new THREE.Color(0xe0a028), pale = new THREE.Color(0xf0c04a), tip = new THREE.Color(0xa05a14);
  for (let i = 0; i < 52; i++) {
    const L = rr(0.055, 0.1), x = rr(-0.027, 0.027), z = rr(-0.012, 0.012), th = rr(0.0038, 0.005), crinkle = rnd() < 0.7;
    const f = new THREE.BoxGeometry(th, L, th * rr(0.8, 1), 2, 24, 2);
    { const q = f.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k), X = q.getX(k), Z = q.getZ(k);
        const w = crinkle ? 1 + 0.22 * Math.sin(y * 900) : 1, e = Math.min(1, (L / 2 - Math.abs(y)) / 0.003 + 0.55);       // ridges, and rounded-off ends
        q.setXYZ(k, X * w * e, y + Math.sin(y * 40 + i) * 0.0004, Z * w * e); } f.computeVertexNormals(); }
    const base = rnd(), lift = rr(-0.006, 0.018), y0 = -0.03 + L / 2 + lift;
    const g = paint(part(f, 0xf2c24a, [x, y0, z], [rr(-0.22, 0.22) + z * 6, rr(0, 3), rr(-0.25, 0.25) - x * 5]), (c, v) => {
      const t = (v.y - (y0 - L / 2)) / L; c.copy(gold).lerp(pale, base * 0.6); if (t > 0.82) c.lerp(tip, (t - 0.82) / 0.18 * (0.5 + base * 0.5));
      if (noise(v.x, v.y, v.z, 500) > 0.55) darken(c, 0.12); });
    p.push(surf(g, 0.42, 0.45));
    if (rnd() < 0.5) for (let k = 0; k < 2; k++) p.push(surf(part(new THREE.BoxGeometry(0.0011, 0.0011, 0.0011), 0xffffff, [x + th * 0.5, y0 + rr(0.1, 0.45) * L, z], [rnd(), rnd(), rnd()]), 0.7, 0));
  }
  // a dab of ketchup on top
  p.push(surf(part(lumpy(sph(0.008, 16, 12), 0.0012, 300), 0xc81e14, [0.008, 0.056, 0.002], [0.2, 0, 0.3], [1.4, 0.7, 1.1]), 0.92, 0.02));
  return merge(p);
}

// ---------------------------------------------------------------- DONER KEBAB in pitta, in its paper (upright)
export function kebabHi() {
  S(61); const p = [];
  // the paper wrapper (open top) with a blue stripe, and foil peeking out
  const paper = new THREE.CylinderGeometry(0.041, 0.032, 0.085, 28, 4, true);
  { const pp = paper.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), a = Math.atan2(z, x); pp.setY(i, y + (y > 0 ? Math.sin(a * 3) * 0.006 : 0)); pp.setZ(i, z * 0.72); } paper.computeVertexNormals(); }
  p.push(...parts2(paper, 0xf5f5f0, [0, -0.032, 0], [0, 0, 0], [1, 1, 1], (c, v) => { if (Math.abs(v.y + 0.012) < 0.005) c.setHex(0x1565c0); if (noise(v.x, v.y, v.z, 200) > 0.7) darken(c, 0.06); }));
  p.push(part(new THREE.CylinderGeometry(0.0415, 0.04, 0.008, 28, 1, true), 0xc8ccd0, [0, -0.074, 0], [0, 0, 0], [1, 1, 0.72]));
  // the pitta: a puffy half-moon pocket, opened at the top
  // the pitta: two curved, toasted sides standing up out of the paper, the filling packed in between
  for (const th of [0, Math.PI]) { const side = lumpy(new THREE.CylinderGeometry(0.05, 0.05, 0.095, 24, 6, true, th - 0.75, 1.5), 0.0012, 90);
    p.push(...parts2(side, 0xf0d8a0, [0, 0.026, 0], [0, 0, 0], [1, 1, 0.42], (c, v, i) => { darken(c, Math.max(0, noise(v.x, v.y, v.z, 120)) * 0.18 + (i ? 0.08 : 0)); if (noise(v.x, v.y, v.z, 300) > 0.72) darken(c, 0.35); if (v.y > 0.068) darken(c, 0.12); })); }
  // the meat: dozens of thin curled shavings, browned edges
  for (let i = 0; i < 46; i++) {
    const a = rr(-1.2, 1.2), w = rr(0.014, 0.026), y = rr(0.03, 0.068), z = rr(-0.012, 0.012), x = rr(-0.026, 0.026);
    const sl = new THREE.PlaneGeometry(w, rr(0.008, 0.014), 4, 2); { const pp = sl.attributes.position; for (let k = 0; k < pp.count; k++) pp.setZ(k, Math.sin(pp.getX(k) / w * 3) * 0.003); sl.computeVertexNormals(); }
    p.push(paint(part(sl, 0x8a4a28, [x, y, z], [rr(-1.2, 1.2), a, rr(-0.6, 0.6)]), (c, v) => { if (noise(v.x, v.y, v.z, 400) > 0.3) darken(c, 0.3); else c.lerp(new THREE.Color(0xb0703c), 0.4); }));
  }
  // salad: shredded lettuce, red cabbage, onion, tomato
  for (let i = 0; i < 30; i++) p.push(part(box(rr(0.012, 0.022), 0.0012, 0.003), [0x7cc84a, 0x9fdc6a, 0x6a2a6e, 0xf2eef0][i % 4], [rr(-0.028, 0.028), rr(0.058, 0.078), rr(-0.012, 0.012)], [rr(0, 3), rr(0, 3), rr(0, 3)]));
  for (let i = 0; i < 5; i++) p.push(part(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 14), 0xd8352a, [rr(-0.022, 0.022), rr(0.064, 0.074), rr(-0.01, 0.01)], [rr(-1, 1), 0, rr(-1, 1)]));
  // chilli sauce and garlic sauce drizzled over the top
  for (const [col, off] of [[0xd8261a, 0], [0xfaf6e8, 0.006]]) { const pts = []; for (let i = 0; i <= 10; i++) pts.push([-0.03 + i * 0.006, 0.077 + Math.sin(i * 1.3 + off * 300) * 0.003, Math.sin(i * 1.9 + off * 500) * 0.009]); p.push(part(tube(pts, 0.0018, 40, 5), col)); }
  return merge(p);
}

// ---------------------------------------------------------------- FRIED CHICKEN drumstick (meat at +z, bone to -z)
export function chickenHi() {
  S(71); const p = [];
  const meat = lumpy(new THREE.SphereGeometry(0.035, 40, 30), 0.0035, 150);
  p.push(paint(part(meat, 0xc7782a, [0, 0, 0.02], [0, 0, 0], [1, 0.85, 1.42]), (c, v) => { const n = noise(v.x, v.y, v.z, 220); if (n > 0.3) darken(c, 0.25); else if (n < -0.4) c.lerp(new THREE.Color(0xe8a050), 0.5); }));
  // crispy bits stuck on
  for (let i = 0; i < 26; i++) { const th = rnd() * Math.PI, ph = rnd() * Math.PI * 2; const v = new THREE.Vector3(Math.sin(th) * Math.cos(ph) * 0.035, Math.cos(th) * 0.03, Math.sin(th) * Math.sin(ph) * 0.048 + 0.02); p.push(part(new THREE.IcosahedronGeometry(rr(0.003, 0.006), 0), rnd() < 0.5 ? 0xa85d1c : 0xd08a3a, [v.x, v.y, v.z])); }
  // the bone, with its knobbly end
  p.push(part(lathe([[0.0075, 0], [0.0068, 0.02], [0.0072, 0.04], [0.0095, 0.055], [0, 0.056]], 14), 0xf3ead8, [0, 0, -0.03], [-Math.PI / 2, 0, 0]));
  p.push(part(sph(0.009, 12, 8), 0xf6efe2, [0.004, 0, -0.084]), part(sph(0.008, 12, 8), 0xf6efe2, [-0.004, 0.001, -0.083]));
  return merge(p);
}

// ---------------------------------------------------------------- TACO (a hard shell folded along x, open at the top)
export function tacoHi() {
  // the shell: a round tortilla folded into a U (a rounded bottom, sides flaring a little), so its rim is high in the
  // middle and comes down to the ends; crunchy: bubbled, toasted spots, a thin rim. Packed with the filling in layers:
  // mince at the bottom, shredded lettuce, diced tomato, grated cheese, a dollop of soured cream, some of it spilling
  // over the edge. All touching (one solid piece) and the same size as before.
  S(81); const p = [], Rd = 0.064, rho = 0.03, wc = rho * Math.PI / 2, fl = 0.3, y0 = 0.014;
  const fold = (x, w) => { const s = Math.sign(w) || 1, aw = Math.abs(w); let y, z;
    if (aw <= wc) { const ph = aw / rho; y = -rho * Math.cos(ph); z = rho * Math.sin(ph) * s; } else { const d = aw - wc; y = d * Math.cos(fl); z = (rho + d * Math.sin(fl)) * s; }
    const bub = noise(x, w, 0, 260) * 0.0007 + noise(x, w, 1, 700) * 0.0004; return [x, y + y0 + bub * Math.sign(y || -1) * 0, z + bub * s]; };
  const NX = 64, NW = 48, pos = [], idx = [];
  for (let i = 0; i <= NX; i++) { const x = -Rd * 0.98 + 1.96 * Rd * i / NX, W = Math.sqrt(Math.max(0, Rd * Rd - x * x)) * (1 + 0.04 * Math.sin(x * 130));
    for (let j = 0; j <= NW; j++) pos.push(...fold(x, -W + 2 * W * j / NW)); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sh.setIndex(idx); sh.computeVertexNormals();
  p.push(...parts2(sh, 0xf0c050, [0, 0, 0], [0, 0, 0], [1, 1, 1], (c, v, i) => {
    const n = noise(v.x, v.y, v.z, 240), m = noise(v.x, v.y, v.z, 700); c.lerp(new THREE.Color(0xf8d878), Math.max(0, -n) * 0.5);
    if (n > 0.45) c.lerp(new THREE.Color(0xb87828), (n - 0.45) * 1.6); if (m > 0.7) darken(c, 0.2); if (v.y > 0.034) darken(c, (v.y - 0.034) * 8); if (i) darken(c, 0.06); }).map(q => surf(q, 0.2, 1.0)));
  // the rim: a thin rounded edge along both top edges
  for (const sd of [-1, 1]) { const rim = []; for (let k = 0; k <= 24; k++) { const x = -Rd * 0.97 + 1.94 * Rd * k / 24, W = Math.sqrt(Math.max(0, Rd * Rd - x * x)) * (1 + 0.04 * Math.sin(x * 130)); rim.push(fold(x, sd * W)); }
    p.push(surf(paint(part(tube(rim, 0.0012, 60, 5), 0xe0a840), (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.2)), 0.2, 0.8)); }
  const inside = (x) => Math.max(0, Math.sqrt(Math.max(0, Rd * Rd - x * x)) - wc) * Math.cos(fl) + y0;     // how high the shell's sides reach here
  // mince: browned lumps packed into the bottom of the U
  for (let i = 0; i < 80; i++) { const r = rr(0.0042, 0.0068), x = rr(-0.046, 0.046), y = Math.min(y0 - rho * 0.6 + rr(0, 0.026), inside(x) - 0.002), dy = y - y0;
    const zm = Math.max(0, (dy < 0 ? Math.sqrt(Math.max(0, (rho - r) ** 2 - dy * dy)) : rho - r) - 0.002), z = rr(-zm, zm);
    p.push(surf(paint(part(lumpy(new THREE.IcosahedronGeometry(r, 2), r * 0.3, 1400), 0x6a3016, [x, y, z]), (c, v) => { const n = noise(v.x, v.y, v.z, 800); if (n > 0.2) c.setHex(0x8a4a22); else if (n < -0.4) c.setHex(0x4a200e); }), 0.4, 0.8)); }
  // lettuce: curly shreds on top of the mince, a few hanging over the rim
  for (let i = 0; i < 40; i++) { const x = rr(-0.046, 0.046), over = rnd() < 0.2, z = over ? (rnd() < 0.5 ? -1 : 1) * rr(0.026, 0.032) : rr(-0.02, 0.02), y = Math.min(inside(x), y0 + 0.012) + rr(0.0, 0.008) + (over ? 0.004 : 0);
    const len = rr(0.014, 0.026), st = new THREE.PlaneGeometry(len, rr(0.0025, 0.004), 8, 1);
    { const q = st.attributes.position; for (let k = 0; k < q.count; k++) { const u = q.getX(k) / len; q.setZ(k, Math.sin(u * 7 + i) * 0.0025); q.setY(k, q.getY(k) + Math.sin(u * 3) * 0.002); } }
    p.push(...parts2(st, rnd() < 0.5 ? 0x7cc84a : 0xa8e070, [x, y, z], [rr(-1.4, 1.4), rr(0, 3), rr(-0.4, 0.4) + (over ? Math.sign(z) * 0.9 : 0)], [1, 1, 1], (c, v) => c.lerp(new THREE.Color(0xe8f8c8), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.6)).map(q => surf(q, 0.55, 0.1))); }
  // diced tomato
  for (let i = 0; i < 14; i++) { const x = rr(-0.04, 0.04), s = rr(0.004, 0.006);
    p.push(surf(paint(part(new THREE.BoxGeometry(s, s * 0.8, s, 2, 2, 2), 0xd8261a, [x, Math.min(inside(x), y0 + 0.012) + rr(0.004, 0.01), rr(-0.016, 0.016)], [rnd() * 3, rnd() * 3, rnd() * 3]), (c, v) => { if (noise(v.x, v.y, v.z, 1500) > 0.4) c.setHex(0xf06a4a); }), 0.85, 0.05)); }
  // grated cheese, scattered over and spilling
  for (let i = 0; i < 46; i++) { const x = rr(-0.046, 0.046), over = rnd() < 0.15;
    p.push(surf(part(new THREE.CapsuleGeometry(0.0008, rr(0.008, 0.014), 2, 4), rnd() < 0.7 ? 0xffb81a : 0xffd04a, [x, Math.min(inside(x), y0 + 0.014) + rr(0.006, 0.013), over ? Math.sign(rnd() - 0.5) * rr(0.024, 0.03) : rr(-0.02, 0.02)], [rr(0, 3), rr(0, 3), Math.PI / 2 + rr(-0.6, 0.6)]), 0.45, 0.1)); }
  // a dollop of soured cream
  p.push(surf(part(lumpy(sph(0.011, 20, 14), 0.0012, 220), 0xfaf8f0, [0.01, y0 + 0.026, 0.002], [0, 0.4, 0], [1.4, 0.55, 1]), 0.6, 0.05));
  return merge(p);
}
// ---------------------------------------------------------------- CRISPS (a pillowy bag, upright)
// (one crisp: a thin wavy disc, ridged, golden with darker blistered spots and flecks of seasoning)
function crisp(r, seed) { const g = new THREE.CylinderGeometry(r, r, 0.0012, 28, 1, false); g.scale(1, 1, rr(0.75, 0.95));
  const q = g.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), z = q.getZ(k), a = Math.atan2(z, x), d = Math.hypot(x, z) / r; q.setY(k, q.getY(k) + Math.sin(a * 3 + seed) * 0.003 * d + d * d * 0.0025 * Math.sin(a * 2 + seed * 2)); }
  g.computeVertexNormals(); return g; }
export function crispsHi() {
  S(91); const p = [], C = (h) => new THREE.Color(h);
  // the bag: puffed full of air, creased in fans from the crimped seals, shiny foil film; printed: a sky-blue to navy
  // front, the name on a white wave, a big golden pile of crisps, the flavour flash, a red "NEW" sticker
  const bag = new THREE.BoxGeometry(0.09, 0.11, 0.03, 48, 56, 6);
  { const pp = bag.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / 0.045, y = pp.getY(i) / 0.055, z = pp.getZ(i);
    const puff = (1 - x * x) * (1 - y * y * y * y), cr = (1 - puff) * (Math.sin(x * 26 + y * 3) * 0.0011 + Math.sin(x * 61) * 0.0004) + Math.abs(y) ** 5 * Math.sin(x * 40) * 0.0012;
    pp.setZ(i, z * (0.35 + puff * 1.2) + Math.sign(z) * cr + noise(x, y, z, 6) * 0.001); pp.setX(i, pp.getX(i) * (1 - Math.abs(y) ** 6 * 0.04)); } bag.computeVertexNormals(); }
  p.push(surf(paint(part(bag, 0x1565c0), (c, v) => { const fx = v.x, fy = v.y, back = v.z < 0;
    c.lerp(C(0x0b2a6a), Math.max(0, -fy / 0.055) * 0.6); c.lerp(C(0x3a8ae0), Math.max(0, fy / 0.055) * 0.35);
    const wave = 0.034 + Math.sin(fx * 70) * 0.004;
    if (fy > wave - 0.006 && fy < wave + 0.008 && Math.abs(fx) < 0.04) { c.setHex(0xffffff); if (Math.abs(fy - wave - 0.001) < 0.0022 && Math.abs(fx) < 0.03 && Math.sin(fx * 900) > -0.2) c.setHex(0xd32f2f); }      // the name
    if (!back) { for (let k = 0; k < 6; k++) { const cx = Math.sin(k * 2.1) * 0.018, cy = -0.012 + Math.cos(k * 1.7) * 0.012, rr2 = 0.012 + (k % 3) * 0.002, d = Math.hypot(fx - cx, (fy - cy) * 1.3);
        if (d < rr2) { c.setHex(0xf2c232); if (Math.sin(d * 900 + k) > 0.6) c.setHex(0xe0a420); if (noise(fx, fy, k, 900) > 0.5) c.setHex(0xb8781c); if (d > rr2 - 0.0012) c.setHex(0xc08a20); } }
      if (fy > -0.05 && fy < -0.038 && Math.abs(fx) < 0.034) { c.setHex(0x2e9a3a); if (Math.abs(fy + 0.044) < 0.002 && Math.sin(fx * 700) > 0) c.setHex(0xffffff); }      // flavour band
      if (Math.hypot(fx - 0.028, fy - 0.014) < 0.008) { c.setHex(0xe53935); if (Math.hypot(fx - 0.028, fy - 0.014) < 0.0045 && Math.sin(fx * 1200) > 0) c.setHex(0xffeb3b); } }      // NEW!
    else if (Math.abs(fy) < 0.03 && Math.abs(fx) < 0.03 && Math.abs(Math.sin(fy * 600)) < 0.25) c.lerp(C(0xffffff), 0.7);      // the small print
    if (Math.abs(v.z) < 0.004) darken(c, 0.15); darken(c, Math.max(0, noise(v.x, v.y, v.z, 300) - 0.5) * 0.3); }), 0.78, 0.04));
  // crimped seals top and bottom: ridged, with zigzag cut edges, silver foil showing at the cut
  for (const sy of [-1, 1]) { const g = new THREE.BoxGeometry(0.092, 0.012, 0.004, 92, 6, 1);
    { const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, pp.getZ(i) + Math.sin(x * 1600) * 0.0007 * (y * sy > -0.004 ? 1 : 0.4)); if (y * sy > 0.005) pp.setY(i, y + sy * Math.abs(((x * 500) % 2 + 2) % 2 - 1) * 0.0018); } g.computeVertexNormals(); }
    p.push(surf(paint(part(g, 0x0d47a1, [0, sy * 0.061, 0]), (c, v) => { if ((v.y - sy * 0.061) * sy > 0.0052) c.setHex(0xd8dce0); else if (Math.sin(v.x * 1600) > 0.6) c.lerp(C(0x4a7ad0), 0.4); }), 0.85, 0.05)); }
  // torn open at one top corner, crisps poking out
  for (let i = 0; i < 5; i++) { const g = crisp(rr(0.009, 0.013), i * 1.7);
    p.push(surf(paint(part(g, 0xf2c840, [0.018 + i * 0.006, 0.062 + (i % 2) * 0.004, rr(-0.005, 0.005)], [rr(0.8, 1.4), rnd() * 3, rr(-0.6, 0.6)]), (c, v) => { const n = noise(v.x, v.y, v.z, 500); if (n > 0.35) c.lerp(C(0xc8841a), 0.6); if (noise(v.x, v.y, v.z, 1600) > 0.55) c.lerp(C(0xa8381a), 0.6); }), 0.35, 0.6)); }
  return merge(p);
}

// ---------------------------------------------------------------- CHOCOLATE BAR (along x), wrapper peeled back
export function chocHi() {
  S(101); const p = [], C = (h) => new THREE.Color(h);
  // the slab under the chunks, glossy milk chocolate
  p.push(surf(part(new THREE.BoxGeometry(0.13, 0.0065, 0.045, 26, 1, 9), 0x4e2f16, [0, -0.003, 0]), 0.55, 0.1));
  // the chunks: moulded blocks with sloped sides, a sunk panel and a raised logo ring on each, the end one snapped off
  // with a rough broken face
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    const bx = new THREE.BoxGeometry(0.0195, 0.0072, 0.0198, 8, 3, 8), last = i === 0;
    { const pp = bx.attributes.position; for (let k = 0; k < pp.count; k++) { const x = pp.getX(k), y = pp.getY(k), z = pp.getZ(k), top = y > 0.003;
      if (y > 0) { const sc = 1 - (y / 0.0036) * 0.16; pp.setX(k, x * sc); pp.setZ(k, z * sc); }
      if (top) { const m = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z); if (m < 0.0062) pp.setY(k, y - 0.0007); if (Math.abs(r - 0.0035) < 0.0011) pp.setY(k, y + 0.0004); }
      if (last && x < -0.004) pp.setX(k, x + noise(x, y, z, 900) * 0.0012 - 0.001); } bx.computeVertexNormals(); }
    p.push(surf(paint(part(bx, 0x5e3a1c, [-0.054 + i * 0.0215, 0.0036, -0.011 + j * 0.022]), (c, v) => { if (v.y > 0.006) c.lerp(C(0x7a4c26), 0.35); if (last && v.x < -0.0585) c.lerp(C(0x8a5a32), 0.35); darken(c, noise(v.x, v.y, v.z, 1200) * 0.04); }), last ? 0.4 : 0.62, last ? 0.6 : 0.05));
  }
  // the wrapper: purple paper sleeve round the held end, its open end crumpled, printed with a cream logo and a gold
  // stripe; gold foil inside, torn and crinkled, folded back over the chocolate
  const wr = new THREE.BoxGeometry(0.075, 0.016, 0.048, 30, 6, 16);
  { const pp = wr.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), k = Math.max(0, (-x - 0.025) / 0.0125);
    pp.setXYZ(i, x + noise(x, y, z, 400) * 0.0015 * k, y * (1 + noise(x, y, z, 300) * 0.25 * k) + Math.sin(z * 300) * 0.0006 * k, z * (1 + noise(z, x, y, 260) * 0.1 * k)); } wr.computeVertexNormals(); }
  p.push(surf(paint(part(wr, 0x6a1b9a, [0.03, 0.002, 0]), (c, v) => {
    if (v.y > 0.008 && Math.abs(v.z) < 0.013 && v.x > 0.012 && v.x < 0.058) { c.setHex(0xf6ead0); if (Math.abs(v.z) < 0.006 && Math.sin(v.x * 900) > 0.1) c.setHex(0x6a1b9a); }
    if (Math.abs(Math.abs(v.z) - 0.0235) < 0.0012 || Math.abs(v.x - 0.062) < 0.0012) c.setHex(0xffd400);
    c.lerp(C(0x9a4aca), Math.max(0, noise(v.x, v.y, v.z, 200)) * 0.25); }), 0.55, 0.15));
  const foil = new THREE.PlaneGeometry(0.03, 0.05, 24, 32); { const pp = foil.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, noise(x, y, 0, 200) * 0.003 + noise(x, y, 1, 700) * 0.0012); if (x < -0.012) pp.setX(i, x + Math.sin(y * 400) * 0.0015); } foil.computeVertexNormals(); }
  p.push(...parts2(foil, 0xd4c070, [-0.012, 0.012, 0], [-Math.PI / 2 + 0.5, 0, 0.15], [1, 1, 1], (c, v, i) => { c.lerp(C(0xfff0a0), Math.max(0, noise(v.x, v.y, v.z, 500)) * 0.6); if (i) c.lerp(C(0xd8d8d8), 0.6); }).map(q => surf(q, 0.95, 0.3)));
  return merge(p);
}

// ---------------------------------------------------------------- COOKIE (flat disc)
export function cookieHi() {
  S(111); const p = [];
  const dome = lathe([[0, 0.0075], [0.025, 0.007], [0.04, 0.0045], [0.046, 0.0], [0.044, -0.0055], [0, -0.006]].reverse(), 40);
  { const pp = dome.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 5) * 0.04 + Math.sin(a * 11) * 0.02; pp.setX(i, x * k); pp.setZ(i, z * k); } }
  p.push(paint(part(lumpy(dome, 0.0012, 130), 0xc98b4a), (c, v) => { const r = Math.hypot(v.x, v.z); c.lerp(new THREE.Color(0x9a5a28), Math.max(0, (r - 0.034) / 0.012) * 0.6); if (Math.abs(noise(v.x, 0, v.z, 160)) < 0.04 && v.y > 0.004) darken(c, 0.35); }));
  for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.036, s = rr(0.0025, 0.0045); p.push(part(lumpy(new THREE.IcosahedronGeometry(s, 1), s * 0.2, 600), 0x3b2412, [Math.cos(a) * r, 0.0068 - (r / 0.046) ** 2 * 0.003, Math.sin(a) * r], [rnd(), rnd(), rnd()], [1, 0.6, 1])); }
  for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, r = 0.045; p.push(part(sph(0.0015, 4, 3), 0xb07a3a, [Math.cos(a) * r, -0.006, Math.sin(a) * r])); }   // crumbs
  return merge(p);
}

// ---------------------------------------------------------------- ICE CREAM cone (upright)
export function icecreamHi() {
  S(121); const p = [];
  const cone = new THREE.ConeGeometry(0.026, 0.095, 24, 10, true); cone.rotateX(Math.PI);
  p.push(paint(part(cone, 0xd9a05b, [0, -0.028, 0]), (c, v) => { const a = Math.atan2(v.z, v.x), t = v.y * 140; if (Math.abs(Math.sin(a * 6 + t)) > 0.9 || Math.abs(Math.sin(a * 6 - t)) > 0.9) darken(c, 0.32); }));   // waffle diamonds
  p.push(part(new THREE.TorusGeometry(0.0255, 0.003, 8, 28), 0xc48a4a, [0, 0.019, 0], [Math.PI / 2, 0, 0]));
  // two scoops, textured, with a melting drip
  for (const [y, s, col] of [[0.032, 0.03, 0xffc0d8], [0.062, 0.026, 0xfff3d6]]) p.push(paint(part(lumpy(sph(s, 28, 20), s * 0.07, 160), col, [0, y, 0]), (c, v) => darken(c, noise(v.x, v.y, v.z, 300) * 0.05)));
  p.push(part(tube([[0.026, 0.024, 0.006], [0.028, 0.012, 0.007], [0.0265, 0.004, 0.0075]], 0.004, 10, 8), 0xffc0d8));
  // chocolate sauce over the top, sprinkles, a flake and a cherry
  { const pts = []; for (let i = 0; i <= 18; i++) { const a = i * 0.7; pts.push([Math.cos(a) * 0.016 * (1 - i / 30), 0.084 - i * 0.0012, Math.sin(a) * 0.016 * (1 - i / 30)]); } p.push(part(tube(pts, 0.0028, 60, 6), 0x5a2a12)); }
  for (let i = 0; i < 26; i++) { const th = rnd() * 1.1, ph = rnd() * 6.28; p.push(part(new THREE.CapsuleGeometry(0.001, 0.004, 2, 4), [0xff4040, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xffffff][i % 5], [Math.sin(th) * Math.cos(ph) * 0.026, 0.062 + Math.cos(th) * 0.026, Math.sin(th) * Math.sin(ph) * 0.026], [rnd() * 3, rnd() * 3, 0])); }
  const flake = new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8, 6); { const pp = flake.attributes.position; for (let i = 0; i < pp.count; i++) { const a = Math.atan2(pp.getZ(i), pp.getX(i)), r = 0.006 * (0.75 + Math.abs(Math.sin(a * 4 + pp.getY(i) * 300)) * 0.35); pp.setX(i, Math.cos(a) * r); pp.setZ(i, Math.sin(a) * r); } flake.computeVertexNormals(); }
  p.push(part(flake, 0x6a3a1a, [0.012, 0.085, -0.004], [0.1, 0, -0.35]));
  p.push(part(sph(0.0075, 14, 10), 0xc8102e, [-0.004, 0.091, 0.004]), part(tube([[-0.004, 0.098, 0.004], [-0.002, 0.106, 0.002], [0.003, 0.112, 0.001]], 0.0009, 8, 4), 0x3a5a1a));
  return merge(p);
}

// ---------------------------------------------------------------- SAUSAGE ROLL (along x)
export function sausageRollHi() {
  // one solid piece: flaky pastry (layered, glazed, with the scored slashes painted into the top), cut flat at both
  // ends showing the sausagemeat inside a ring of pastry layers
  S(131); const p = [], CUT = 0.068, R0 = 0.0275;
  const body = new THREE.CylinderGeometry(R0, R0, CUT * 2, 32, 60, false); body.rotateZ(Math.PI / 2);
  { const pp = body.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pp.count; i++) { v.fromBufferAttribute(pp, i); const e = Math.max(0, Math.abs(v.x) - (CUT - 0.006)) / 0.006;
      const k = 1 - 0.12 * e * e; v.y *= k; v.z *= k; pp.setXYZ(i, v.x, v.y, v.z); } body.computeVertexNormals(); }        // (rounded edges at the ends)
  p.push(paint(part(lumpy(body, 0.0006, 140), 0xe8b25a, [0, 0, 0], [0, 0, 0], [1, 0.86, 1]), (c, v) => {
    if (Math.abs(v.x) > CUT - 0.0005) return;
    c.setHex(noise(v.x, v.y, v.z, 300) > 0.4 ? 0xf0c070 : 0xe8b25a);
    if (v.y > 0.012) darken(c, (v.y - 0.012) * 9);
    if (v.y > 0.015 && Math.abs(((v.x + 0.05 + v.z * 0.35) % 0.02 + 0.02) % 0.02 - 0.01) < 0.0018 && Math.abs(v.x) < 0.052) c.setHex(0x9a5e22); }));     // the slashes
  const rCut = R0 * 0.88;
  for (const sd of [-1, 1]) {
    const disc = new THREE.RingGeometry(0.0001, rCut, 32, 10);
    p.push(paint(part(disc, 0xc98a70, [sd * (CUT + 0.0003), 0.0006, 0], [0, sd * Math.PI / 2, 0], [1, 0.86, 1]), (c, v) => { const r = Math.hypot(v.y, v.z) / rCut;
      if (r > 0.66) { c.setHex(0xf6dca0); if (Math.floor(r * 14) % 2) darken(c, 0.12); } else if (noise(v.x, v.y, v.z, 500) > 0.5) c.setHex(0x8a5a40); }));
  }
  return merge(p);
}

// ================================================================ NEW FOODS
// ---------------------------------------------------------------- CHICKEN NUGGETS in a box with a dip (upright box)
export function nuggetsHi() {
  S(141); const p = [];
  const bx = new THREE.BoxGeometry(0.09, 0.05, 0.06, 6, 4, 4); p.push(paint(part(bx, 0xd32f2f, [0, -0.025, 0]), (c, v) => { if (v.y > -0.006) c.setHex(0xffd21a); if (Math.abs(v.z) > 0.029 && Math.abs(v.y + 0.025) < 0.008 && Math.abs(v.x) < 0.03) c.setHex(0xffffff); }));
  const lid = new THREE.BoxGeometry(0.09, 0.003, 0.06); p.push(part(lid, 0xd32f2f, [0, 0.02, -0.042], [-1.1, 0, 0]));
  for (let i = 0; i < 6; i++) { const n = lumpy(new THREE.SphereGeometry(0.016, 20, 14), 0.0018, 260); p.push(paint(part(n, 0xd9902e, [-0.028 + (i % 3) * 0.028, 0.006 + Math.floor(i / 3) * 0.008, -0.012 + Math.floor(i / 3) * 0.022], [rnd(), rnd() * 3, rnd()], [1.25, 0.65, 1]), (c, v) => { if (noise(v.x, v.y, v.z, 400) > 0.35) darken(c, 0.25); })); }
  p.push(part(new THREE.CylinderGeometry(0.014, 0.012, 0.014, 20), 0xffffff, [0.052, -0.04, 0.032]), part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.002, 20), 0xc0521a, [0.052, -0.0335, 0.032]));
  return merge(p);
}
// ---------------------------------------------------------------- CORNISH PASTY (flat, crimp along the top)
export function pastyHi() {
  S(151); const p = [];
  const body = new THREE.SphereGeometry(0.05, 40, 24, 0, Math.PI); body.rotateX(-Math.PI / 2); body.rotateY(Math.PI / 2);
  { const pp = body.attributes.position; for (let i = 0; i < pp.count; i++) { pp.setY(i, pp.getY(i) * 0.62); pp.setZ(i, pp.getZ(i) * 0.6); } }
  p.push(paint(part(lumpy(body, 0.0012, 90), 0xe0a050, [0, -0.012, 0], [0, 0, 0], [1.25, 1, 1]), (c, v) => { darken(c, Math.max(0, v.y + 0.0) * 6 + noise(v.x, v.y, v.z, 180) * 0.08); if (v.y < -0.008) c.lerp(new THREE.Color(0xf2cf90), 0.4); }));
  // the crimp: a rope of little twisted folds along the top
  for (let i = 0; i < 22; i++) { const t = i / 21, a = Math.PI * t, x = Math.cos(a) * 0.06, y = -0.012 + Math.sin(a) * 0.032;
    p.push(paint(part(lumpy(new THREE.SphereGeometry(0.0065, 10, 8), 0.0006, 400), 0xd08a3a, [x, y + 0.004, 0], [0, 0, a + 0.8], [1.3, 0.75, 0.9]), (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.25))); }
  p.push(part(new THREE.CircleGeometry(0.003, 10), 0x5a3418, [0.012, 0.012, 0.0305]));    // steam hole
  return merge(p);
}
// ---------------------------------------------------------------- ONION RINGS in a paper tray (flat)
export function onionringsHi() {
  S(161); const p = [], C = (h) => new THREE.Color(h);
  // the tray: a paper boat, red and white check on the outside, a grease-spotted card inside, a rolled rim (both sides drawn)
  const tray = lathe([[0.057, 0.005], [0.056, 0.003], [0.05, -0.012], [0, -0.012]].reverse(), 48);
  p.push(...parts2(tray, 0xf5f0e0, [0, 0, 0], [0, 0, 0], [1.2, 1, 0.85], (c, v, i) => { const a = Math.atan2(v.z, v.x);
    if (!i) { if ((Math.floor(a * 6) + Math.floor((v.y + 0.02) * 400)) % 2 === 0) c.setHex(0xd32f2f); }
    else { c.setHex(0xf4ead4); if (noise(v.x, v.y, v.z, 300) > 0.45) c.lerp(C(0xd8b878), 0.5); } }).map(q => surf(q, 0.25, 0.2)));
  p.push(surf(part(new THREE.TorusGeometry(0.057, 0.0012, 6, 64), 0xf5f0e0, [0, 0.005, 0], [Math.PI / 2, 0, 0], [1.2, 0.85, 1]), 0.25, 0.1));
  // the rings: thick craggy batter, golden with darker crisp peaks and pale crevices, a few crumbs stuck on; one has
  // cracked open to show the soft white onion inside
  const place = [[-0.026, 0.0, -0.008, 0.019], [0.022, 0.0, 0.01, 0.021], [0.004, 0.0, -0.016, 0.017], [-0.006, 0.009, 0.006, 0.02], [0.03, 0.009, -0.012, 0.016], [-0.03, 0.01, 0.014, 0.017], [0.006, 0.018, -0.002, 0.018]];
  place.forEach(([x, y, z, R], i) => { const ring = lumpy(lumpy(new THREE.TorusGeometry(R, 0.0072, 20, 64), 0.0017, 200), 0.0007, 700);
    p.push(surf(paint(part(ring, 0xe0a040, [x, y - 0.002, z], [Math.PI / 2 + rr(-0.3, 0.3), rr(0, 3), rr(-0.25, 0.25)]), (c, v) => { const n = noise(v.x, v.y, v.z, 350), m = noise(v.x, v.y, v.z, 900);
      if (n > 0.3) c.lerp(C(0xa8601c), (n - 0.3) * 1.4); else if (n < -0.35) c.lerp(C(0xf6d080), 0.55); if (m > 0.55) c.lerp(C(0x7a4010), 0.5); }), 0.45, 1.0));
    if (i === 6) p.push(surf(part(new THREE.TorusGeometry(R, 0.004, 10, 16, 0.5), 0xf4f0dc, [x, y - 0.002 + 0.0045, z], [Math.PI / 2, 0, 0.3]), 0.7, 0.05)); });
  for (let i = 0; i < 24; i++) { const [x, y, z, R] = place[i % place.length], a = rnd() * Math.PI * 2; p.push(surf(part(lumpy(new THREE.IcosahedronGeometry(rr(0.0012, 0.002), 1), 0.0004, 900), 0xc88a30, [x + Math.cos(a) * R, y + 0.004, z + Math.sin(a) * R * 0.9]), 0.3, 1)); }
  // salt flakes
  for (let i = 0; i < 30; i++) { const [x, y, z, R] = place[i % place.length], a = rnd() * Math.PI * 2; p.push(surf(part(box(0.0009, 0.0009, 0.0009), 0xffffff, [x + Math.cos(a) * R, y + 0.0055, z + Math.sin(a) * R], [rnd(), rnd(), rnd()]), 0.8, 0)); }
  return merge(p);
}
// ---------------------------------------------------------------- BURRITO in foil (along x)
export function burritoHi() {
  // one solid piece: the rolled tortilla (cut flat at the bitten end), foil wrapped tight round the back half, and the
  // filling showing across the cut end, painted on (rice, beans, beef, peppers, sour cream)
  S(171); const p = [];
  const tort = new THREE.CapsuleGeometry(0.028, 0.12, 8, 24); tort.rotateZ(Math.PI / 2);
  const CUT = 0.068;
  { const pp = tort.attributes.position; for (let i = 0; i < pp.count; i++) if (pp.getX(i) > CUT) pp.setX(i, CUT); tort.computeVertexNormals(); }
  p.push(paint(part(lumpy(tort, 0.0006, 60), 0xf2dcae), (c, v) => { if (noise(v.x, v.y, v.z, 220) > 0.7) c.lerp(new THREE.Color(0x9a6a30), 0.5);
  }));
  const foil = new THREE.CylinderGeometry(0.0292, 0.0292, 0.075, 28, 10, true); foil.rotateZ(Math.PI / 2);
  { const pp = foil.attributes.position; for (let i = 0; i < pp.count; i++) { const n = noise(pp.getX(i), pp.getY(i), pp.getZ(i), 260) * 0.0012; pp.setY(i, pp.getY(i) * (1 + n * 25)); pp.setZ(i, pp.getZ(i) * (1 + n * 25)); } foil.computeVertexNormals(); }
  p.push(paint(part(foil, 0xcfd4d8, [-0.04, 0, 0]), (c, v) => darken(c, -0.1 + noise(v.x, v.y, v.z, 300) * 0.15)));
  // the cut end: a slightly domed disc of filling exactly over the cut
  const rCut = Math.sqrt(Math.max(0, 0.028 ** 2 - Math.max(0, CUT - 0.06) ** 2));
  const end = new THREE.RingGeometry(0.0001, rCut * 0.98, 32, 12); { const pp = end.attributes.position; for (let i = 0; i < pp.count; i++) { const r = Math.hypot(pp.getX(i), pp.getY(i)); pp.setZ(i, (1 - (r / rCut) ** 2) * 0.004 + noise(pp.getX(i), pp.getY(i), 0, 500) * 0.0008); } end.computeVertexNormals(); }
  p.push(paint(part(end, 0xffffff, [CUT + 0.0004, 0, 0], [0, Math.PI / 2, 0]), (c, v) => { const k = noise(v.y, v.z, 0.3, 1400), j = noise(v.z, v.y, 1, 1900);
    c.setHex(k > 0.35 ? 0x5a2a1a : k < -0.35 ? 0x7a3b1a : j > 0.4 ? 0xd8352a : j < -0.45 ? 0x6fbf3f : 0xfaf3e0); }));
  return merge(p);
}
// ---------------------------------------------------------------- BELGIAN WAFFLE with strawberries and cream (flat)
export function waffleHi() {
  S(181); const p = [];
  p.push(paint(part(new THREE.BoxGeometry(0.1, 0.012, 0.1, 1, 1, 1), 0xe0a050, [0, -0.006, 0]), (c, v) => darken(c, 0.1)));
  // the grid: raised walls round deep pockets
  for (let i = 0; i <= 5; i++) { p.push(part(box(0.1, 0.006, 0.006), 0xe8ac58, [0, 0.003, -0.05 + i * 0.02])); p.push(part(box(0.006, 0.006, 0.1), 0xe8ac58, [-0.05 + i * 0.02, 0.003, 0])); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) p.push(part(box(0.014, 0.001, 0.014), 0xc0803a, [-0.04 + i * 0.02, 0.0002, -0.04 + j * 0.02]));
  // cream, strawberries, a dusting of sugar, maple syrup running into the squares
  p.push(paint(part(lumpy(new THREE.ConeGeometry(0.018, 0.024, 18, 4), 0.0012, 300), 0xfffcf4, [0.012, 0.017, 0.01]), (c, v) => darken(c, noise(v.x, v.y, v.z, 400) * 0.04)));
  for (const [x, z] of [[-0.025, -0.02], [0.03, -0.028], [-0.015, 0.03]]) { const s = lathe([[0, -0.009], [0.006, -0.006], [0.0085, 0.001], [0.007, 0.006], [0, 0.008]], 16); p.push(paint(part(s, 0xd8102e, [x, 0.013, z], [0, 0, 1.4]), (c, v) => { if (noise(v.x, v.y, v.z, 900) > 0.6) c.setHex(0xffe080); })); p.push(part(new THREE.ConeGeometry(0.006, 0.004, 6), 0x3a8a2a, [x - 0.009, 0.013, z], [0, 0, 1.4])); }
  for (let i = 0; i < 9; i++) p.push(part(box(0.016, 0.0014, 0.016), 0xa04a10, [-0.04 + (i % 3) * 0.04, 0.0014, -0.04 + Math.floor(i / 3) * 0.04]));
  for (let i = 0; i < 60; i++) p.push(part(sph(0.0009, 3, 2), 0xffffff, [rr(-0.048, 0.048), 0.0065, rr(-0.048, 0.048)]));
  return merge(p);
}
// ---------------------------------------------------------------- PANCAKE STACK with butter, syrup, blueberries (flat)
export function pancakesHi() {
  S(191); const p = [];
  for (let k = 0; k < 4; k++) { const pc = lumpy(new THREE.CylinderGeometry(0.046, 0.046, 0.009, 36, 2), 0.0012, 70);
    p.push(paint(part(pc, 0xe8b060, [rr(-0.002, 0.002), -0.02 + k * 0.0095, rr(-0.002, 0.002)]), (c, v) => { const y = v.y - (-0.02 + k * 0.0095); if (Math.abs(y) > 0.003) darken(c, 0.25 + noise(v.x, 0, v.z, 160) * 0.15); else c.lerp(new THREE.Color(0xf6dca8), 0.4); })); }
  p.push(part(lumpy(new THREE.BoxGeometry(0.018, 0.009, 0.016, 2, 2, 2), 0.0006, 300), 0xfff2a0, [0.002, 0.0215, 0], [0.1, 0.4, 0.05]));
  // syrup over the top and running down the sides
  const sy = new THREE.CylinderGeometry(0.04, 0.04, 0.0015, 36); p.push(part(sy, 0x9a4a10, [0, 0.0185, 0]));
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, L = rr(0.008, 0.03); p.push(part(tube([[Math.cos(a) * 0.043, 0.018, Math.sin(a) * 0.043], [Math.cos(a) * 0.047, 0.018 - L / 2, Math.sin(a) * 0.047], [Math.cos(a) * 0.047, 0.018 - L, Math.sin(a) * 0.047]], 0.0022, 8, 6), 0x9a4a10)); }
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, r = rr(0.01, 0.034); p.push(part(sph(0.0045, 10, 8), 0x2a2a6a, [Math.cos(a) * r, 0.022, Math.sin(a) * r])); }
  return merge(p);
}
// ---------------------------------------------------------------- CHURROS in a cup with chocolate (upright cup)
export function churrosHi() {
  S(201); const p = [], C = (h) => new THREE.Color(h);
  // the paper cup: red and white stripes printed on, a rolled lip, plain card inside and a base (both sides drawn)
  const cup = new THREE.CylinderGeometry(0.03, 0.024, 0.055, 120, 8, true);
  p.push(...parts2(cup, 0xffffff, [0, -0.03, 0], [0, 0, 0], [1, 1, 1], (c, v, i) => { if (i) { c.setHex(0xf0e8d8); darken(c, Math.max(0, -0.02 - v.y) * 5); return; }
    if (((Math.atan2(v.z, v.x) / (Math.PI * 2) * 12 + 12) % 2) < 1) c.setHex(0xd32f2f); if (Math.abs(v.y + 0.03) < 0.0065) { c.setHex(0xffd21a); if (Math.abs(v.y + 0.03) < 0.0022 && Math.sin(Math.atan2(v.z, v.x) * 90) > 0.2) c.setHex(0x8a1a12); } }).map(q => surf(q, 0.3, 0.15)));
  p.push(surf(part(new THREE.TorusGeometry(0.0302, 0.0013, 8, 48), 0xffffff, [0, -0.0025, 0], [Math.PI / 2, 0, 0]), 0.3, 0.1));
  p.push(surf(part(new THREE.CylinderGeometry(0.024, 0.024, 0.0015, 40), 0xe8e0d0, [0, -0.0572, 0]), 0.2, 0.2));
  // the churros: star-ridged sticks, a little bent, rounded fried ends, golden with darker ridge tips, rolled in
  // cinnamon sugar
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.0052 : 0.0074; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let i = 0; i < 5; i++) { const L = rr(0.095, 0.118), st = new THREE.ExtrudeGeometry(star, { depth: L, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0015, bevelSegments: 3, steps: 24 }); st.rotateX(-Math.PI / 2);
    const bend = rr(-1, 1), ph = rnd() * 6;
    { const pp = st.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); pp.setX(k, pp.getX(k) + Math.sin(y / L * Math.PI) * 0.006 * bend + Math.sin(y * 30 + ph) * 0.0008); pp.setZ(k, pp.getZ(k) + Math.sin(y * 21 + ph) * 0.0006); } st.computeVertexNormals(); }
    const a = i / 5 * Math.PI * 2 + 0.3, ox = Math.cos(a) * 0.011, oz = Math.sin(a) * 0.009;
    p.push(surf(paint(part(st, 0xdc9e4c, [ox, -0.052, oz], [Math.sin(a) * 0.14, rnd() * 3, -Math.cos(a) * 0.14]), (c, v) => { const r = Math.hypot(v.x - ox, v.z - oz);
      c.lerp(C(0xe0a852), Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.6); if (r > 0.0071) darken(c, 0.14); if (v.y > 0.05) darken(c, (v.y - 0.05) * 3);
      if (noise(v.x, v.y, v.z, 900) > 0.25) c.lerp(C(0xf4e6c8), 0.55); if (noise(v.x, v.y, v.z, 1400) > 0.6) c.lerp(C(0x8a4a1a), 0.5); }), 0.3, 0.9)); }
  for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, y = rr(0.0, 0.05); p.push(surf(part(box(0.0011, 0.0011, 0.0011), 0xfff8e8, [Math.cos(a) * 0.016, y, Math.sin(a) * 0.014], [rnd(), rnd(), rnd()]), 0.7, 0)); }
  // a pot of chocolate to dip in: glossy, a swirl on top, a drip down the side
  p.push(...parts2(new THREE.CylinderGeometry(0.0145, 0.012, 0.017, 32, 1, true), 0xffffff, [0.041, -0.0505, 0.01], [0, 0, 0], [1, 1, 1], (c, v, i) => { if (i) c.setHex(0xe8e0d0); else if (Math.abs(v.y + 0.046) < 0.002) c.setHex(0xd32f2f); }).map(q => surf(q, 0.3, 0.1)));
  p.push(surf(part(new THREE.CylinderGeometry(0.012, 0.012, 0.0015, 32), 0xe8e0d0, [0.041, -0.0587, 0.01]), 0.2, 0.2));
  const choc = lathe([[0, -0.0455], [0.006, -0.0448], [0.0105, -0.045], [0.0138, -0.0435], [0.0136, -0.05], [0.0115, -0.058], [0, -0.058]].reverse(), 40);
  { const q = choc.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k); if (y > -0.046) { const a = Math.atan2(q.getZ(k), q.getX(k)), r = Math.hypot(q.getX(k), q.getZ(k)); q.setY(k, y + Math.sin(a * 2 + r * 900) * 0.0006); } } choc.computeVertexNormals(); }
  p.push(surf(part(choc, 0x3a1a08, [0.041, 0, 0.01]), 0.92, 0.02));
  p.push(surf(part(tube([[0.041 + 0.0138, -0.0438, 0.01], [0.041 + 0.0148, -0.046, 0.01], [0.041 + 0.0146, -0.051, 0.01]], 0.0016, 10, 6), 0x3a1a08), 0.92, 0.02));
  return merge(p);
}
// ---------------------------------------------------------------- CUPCAKE (upright)
export function cupcakeHi() {
  S(211); const p = [];
  const case_ = new THREE.CylinderGeometry(0.03, 0.024, 0.032, 48, 1, true); { const pp = case_.attributes.position; for (let i = 0; i < pp.count; i++) { const a = Math.atan2(pp.getZ(i), pp.getX(i)), k = 1 + (Math.floor(a / (Math.PI * 2) * 48) % 2) * 0.05; pp.setX(i, pp.getX(i) * k); pp.setZ(i, pp.getZ(i) * k); } case_.computeVertexNormals(); }
  p.push(part(case_, 0x3fa3ff, [0, -0.022, 0]), part(new THREE.CircleGeometry(0.024, 24), 0x2a80d0, [0, -0.038, 0], [Math.PI / 2, 0, 0]));
  p.push(paint(part(lumpy(sph(0.031, 28, 14), 0.0015, 120), 0xc98a4a, [0, -0.004, 0], [0, 0, 0], [1, 0.45, 1]), (c, v) => darken(c, 0.1)));
  // a piped swirl of frosting: stacked, shrinking rings, ending in a peak
  for (let k = 0; k < 5; k++) p.push(part(new THREE.TorusGeometry(0.025 - k * 0.0045, 0.0085 - k * 0.0008, 12, 32), 0xffb0d8, [0, 0.008 + k * 0.0085, 0], [Math.PI / 2, 0, k * 0.6]));
  p.push(part(new THREE.ConeGeometry(0.007, 0.014, 12), 0xffb0d8, [0, 0.054, 0]));
  for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, y = rr(0.01, 0.045), r = 0.03 - (y - 0.01) * 0.6; p.push(part(new THREE.CapsuleGeometry(0.001, 0.004, 2, 4), [0xff4040, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xffffff][i % 5], [Math.cos(a) * r, y, Math.sin(a) * r], [rnd() * 3, rnd() * 3, 0])); }
  p.push(part(sph(0.0065, 14, 10), 0xc8102e, [0, 0.064, 0]), part(tube([[0, 0.07, 0], [0.002, 0.078, 0.001], [0.006, 0.084, 0]], 0.0008, 8, 4), 0x3a5a1a));
  return merge(p);
}

export const HI = { burger: burgerHi, pizza: pizzaHi, doughnut: doughnutHi, hotdog: hotdogHi, fries: friesHi, kebab: kebabHi, chicken: chickenHi, taco: tacoHi, crisps: crispsHi, choc: chocHi, cookie: cookieHi, icecream: icecreamHi, sausageroll: sausageRollHi,
  nuggets: nuggetsHi, pasty: pastyHi, onionrings: onionringsHi, burrito: burritoHi, waffle: waffleHi, pancakes: pancakesHi, churros: churrosHi, cupcake: cupcakeHi };
