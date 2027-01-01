// Detailed fast food: what you see up close (within a few metres; further away the simple versions in foods.js are
// drawn instead, so the Quest keeps its frame rate). Every model is built from shaped pieces with lumpy surfaces,
// toasting and char painted into the vertex colours, and the little things that make food look real: sesame seeds,
// grill marks, melted cheese drooping over the edge, sauce drizzles, sprinkles, crumbs.
// Each one keeps the size and orientation of the simple version (so it sits in the hand the same way).
import * as THREE from 'three';
import './drysky.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part as part0, merge as merge0, cyl, sph, box } from './geo.js';
import { specks, capsule } from './foodfx.js';
import { brandPrint, printColor, cadburyWrapper, CADBURY, brandAtlas, overlayPatch, setPrintUV, atlasUV } from './brands.js';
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
export const foodPatch = (sh) => {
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
foodMat.onBeforeCompile = foodPatch;
// ...and the same with a print laid over it (brands.js: the atlas over the colours by its alpha): the foods in PRINTED
export const PRINTED = new Set(['crisps']);
let _fpm = null;
export function foodPrintMat() {
  if (_fpm) return _fpm;
  _fpm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, map: brandAtlas() }); _fpm.onBeforeCompile = (sh) => { overlayPatch(sh); foodPatch(sh); }; _fpm.userData.keep = true;
  return _fpm;
}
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
  S(31); const p = [], C = (h) => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
  // the dough: a soft fried ring, the pale proving band round its middle, golden top and bottom, little air bubbles
  const dough = lumpy(lumpy(new THREE.TorusGeometry(0.04, 0.021, 36, 96), 0.0008, 90), 0.0003, 420); dough.rotateX(Math.PI / 2);
  p.push(surf(paint(part(dough, 0xd9a05b), (c, v) => { const r = Math.hypot(v.x, v.z);
    if (Math.abs(v.y) < 0.0045 + noise(v.x, 0, v.z, 200) * 0.0015) c.lerp(C(0xf8e2b0), 0.75); else { c.lerp(C(0xb87430), Math.max(0, Math.abs(v.y) - 0.012) * 40); if (r > 0.055 || r < 0.026) darken(c, 0.08); }
    if (noise(v.x, v.y, v.z, 900) > 0.6) darken(c, 0.12); }), 0.2, 0.7));
  // strawberry icing on the top half: thick, glossy, a rounded edge with drips down the outside and into the hole
  const ic = new THREE.TorusGeometry(0.0404, 0.0224, 32, 128); ic.rotateX(Math.PI / 2);
  { const pp = ic.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), out = r > 0.04 ? 1 : -1;
    const lim = 0.004 - Math.max(0, Math.sin(a * 7) * Math.sin(a * 3 + 1)) * 0.011 * (out > 0 ? 1 : 0.5); if (y < lim) { const ox = x - Math.cos(a) * 0.0404, oz = z - Math.sin(a) * 0.0404, L = Math.hypot(ox, y, oz) || 1, k = 0.0178 / L; pp.setXYZ(i, Math.cos(a) * 0.0404 + ox * k, y * k, Math.sin(a) * 0.0404 + oz * k); } } ic.computeVertexNormals(); }      // (below its edge the icing tucks inside the dough: a real thickness, never a sheet)
  p.push(surf(paint(part(ic, 0xff6fae, [0, 0.0012, 0]), (c, v) => { if (v.y > 0.014) c.lerp(C(0xffa8cf), 0.35); darken(c, noise(v.x, v.y, v.z, 300) * 0.04); }), 0.85, 0.03));
  // a zig-zag of chocolate across it, then sprinkles lying on the icing
  { const pts = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, r = 0.04 + (i % 2 ? 0.012 : -0.012); pts.push([Math.cos(a) * r, 0.0236 * Math.sqrt(Math.max(0, 1 - ((r - 0.04) / 0.0236) ** 2)) + 0.0014, Math.sin(a) * r]); }
    p.push(surf(part(tube(pts, 0.0012, 260, 6), 0x4a2410), 0.9, 0.02)); }
  const cols = [0xffffff, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xff4040, 0xff9a1a, 0xb070ff];
  for (let i = 0; i < 130; i++) { const a = rnd() * Math.PI * 2, d = (rnd() - 0.5) * 0.036, r = 0.04 + d, h = 0.0236 * Math.sqrt(Math.max(0, 1 - (d / 0.0236) ** 2)) + 0.0013;
    const n = V(Math.cos(a) * d, Math.sqrt(Math.max(0, 0.0236 ** 2 - d * d)), Math.sin(a) * d).normalize(), s = new THREE.CapsuleGeometry(0.0009, rr(0.003, 0.006), 2, 5); s.rotateZ(Math.PI / 2);
    p.push(surf(part(onSurface(s, V(Math.cos(a) * r, h, Math.sin(a) * r), n, rnd() * 6), cols[i % cols.length]), 0.6, 0)); }
  // the dough's open fried pores below the icing, and tiny bubbles set in the icing
  p.push(...specks(p[0], 90, 0.0007, 0xa86a2a, (v) => v.y < 0.004, rnd, 0.4).map(q => surf(q, 0.2, 0.7)));
  p.push(...specks(p[1], 45, 0.0006, 0xff9ac8, (v) => v.y > 0.006, rnd, 0.5).map(q => surf(q, 0.9, 0.02)));
  return merge(p);
}
// ---------------------------------------------------------------- HOT DOG (along x)
export function hotdogHi() {
  S(41); const p = [], C = (h) => new THREE.Color(h);
  // a soft finger roll split along the top and opened out: golden crust, pale floury ends, the soft white inside
  for (const sd of [-1, 1]) {
    const half = capsule(0.02, 0.115, 10, 32, 24); half.rotateZ(Math.PI / 2);
    p.push(surf(paint(part(lumpy(lumpy(half, 0.0008, 70), 0.0003, 400), 0xe2a24e, [0, -0.008, sd * 0.012], [sd * 0.08, 0, 0], [1, 0.95, 0.9]), (c, v) => {
      if (v.y > 0.002 && v.z * sd < 0.012) { c.setHex(0xf8e8c8); darken(c, noise(v.x, v.y, v.z, 800) * 0.08); return; }
      c.lerp(C(0xc8782a), Math.max(0, v.y + 0.008) * 30 * 0.4); if (Math.abs(v.x) > 0.068) c.lerp(C(0xf0d8a8), 0.5); darken(c, noise(v.x, v.y, v.z, 200) * 0.06); }), 0.25, 0.6));
  }
  // the sausage: a gentle curve, tight glossy skin, browned with grill bars, twisted ends
  const dog = capsule(0.0135, 0.14, 12, 32, 40); dog.rotateZ(Math.PI / 2);
  { const q = dog.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), e = Math.max(0, Math.abs(x) - 0.072) / 0.012; q.setY(k, q.getY(k) * (1 - e * 0.25) + (x / 0.08) ** 2 * -0.004 + 0.004); q.setZ(k, q.getZ(k) * (1 - e * 0.25)); } dog.computeVertexNormals(); }
  p.push(surf(paint(part(dog, 0xa8442a, [0, 0.01, 0]), (c, v) => { c.lerp(C(0x7a2a18), Math.max(0, noise(v.x, v.y, v.z, 120)) * 0.5); if (v.y > 0.02) c.lerp(C(0xc86a40), 0.25);
    if (Math.abs(Math.sin(v.x * 150 + v.z * 40)) > 0.94 && v.y > 0.012) darken(c, 0.45); if (Math.abs(v.x) > 0.078) darken(c, 0.3); }), 0.62, 0.15));
  // fried onions, a zig-zag of mustard and a line of ketchup with blobs
  const dogTop = (x, z) => 0.014 - (x / 0.08) ** 2 * 0.004 + Math.sqrt(Math.max(0, 0.0135 ** 2 - z * z));
  for (let i = 0; i < 40; i++) { const x0 = rr(-0.06, 0.06), z0 = rr(-0.009, 0.007), pts = []; for (let k = 0; k <= 5; k++) { const x = x0 + Math.cos(k * 1.3 + i) * 0.004 + k * 0.0015, z = z0 + Math.sin(k * 1.7 + i) * 0.002; pts.push([x, dogTop(x, z) + 0.0006 + rr(0, 0.0008), z]); }
    p.push(surf(paint(part(tube(pts, 0.0011, 12, 5), 0xc88a3a), (c, v) => { if (noise(v.x, v.y, v.z, 900) > 0.2) c.setHex(0x9a5a1a); }), 0.55, 0.2)); }
  const zig = []; for (let i = 0; i <= 16; i++) { const x = -0.066 + i * 0.00825, z = i % 2 ? 0.0075 : -0.0075; zig.push([x, dogTop(x, z) + 0.0009 + (i % 2) * 0.0008, z]); }
  p.push(surf(part(tube(zig, 0.0019, 120, 8), 0xffcf1a), 0.85, 0.02));
  p.push(surf(part(tube([[-0.062, 0.0015], [-0.03, -0.001], [0, 0.001], [0.03, -0.001], [0.062, -0.0015]].map(([x, z]) => [x, dogTop(x, z) + 0.0008, z]), 0.0017, 60, 8), 0xd42a1e), 0.9, 0.02));
  for (const x of [-0.064, 0.064]) p.push(surf(part(sph(0.0028, 10, 8), 0xd42a1e, [x, dogTop(x, 0) + 0.0012, 0]), 0.9, 0.02));
  // flour dusted on the roll's ends, a few toasted freckles on its crust
  for (const k of [0, 1]) { p.push(...specks(p[k], 40, 0.0008, 0xf8f2e4, (v) => Math.abs(v.x) > 0.055 && v.y < 0.004, rnd).map(q => surf(q, 0.05, 0.9))); p.push(...specks(p[k], 30, 0.0011, 0x9a5a20, (v) => v.y < 0.002 && v.y > -0.02, rnd, 0.3).map(q => surf(q, 0.2, 0.6))); }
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
  S(61); const p = [], C = (h) => new THREE.Color(h);
  // the paper wrapper (open top, a wavy torn edge) printed with a blue band and a little red star, crinkled, foil inside it
  const paper = new THREE.CylinderGeometry(0.041, 0.032, 0.085, 64, 12, true);
  { const pp = paper.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), a = Math.atan2(z, x), cr = noise(x, y, z, 260) * 0.0012;
    pp.setXYZ(i, x + Math.cos(a) * cr, y + (y > 0 ? Math.sin(a * 3) * 0.006 + Math.sin(a * 17) * 0.0008 : 0), (z + Math.sin(a) * cr) * 0.72); } paper.computeVertexNormals(); }
  p.push(...parts2(paper, 0xf5f5f0, [0, -0.032, 0], [0, 0, 0], [1, 1, 1], (c, v, i) => { if (i) { c.setHex(0xe8e4dc); return; }
    if (Math.abs(v.y + 0.012) < 0.005) c.setHex(0x1565c0); if (Math.abs(v.y + 0.012) < 0.0012) c.setHex(0xffffff);
    if (Math.hypot(v.x - 0.0, v.y + 0.032) < 0.007 && v.z > 0) c.setHex(0xd32f2f); if (noise(v.x, v.y, v.z, 200) > 0.6) darken(c, 0.07); if (noise(v.x, v.y, v.z, 70) > 0.5) c.lerp(C(0xd8cca0), 0.35); }).map(q => surf(q, 0.25, 0.3)));
  const foil = new THREE.CylinderGeometry(0.0418, 0.0405, 0.01, 64, 2, true); { const q = foil.attributes.position; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getZ(k), q.getX(k)); q.setY(k, q.getY(k) + (q.getY(k) > 0 ? Math.sin(a * 23) * 0.0015 : 0)); } foil.computeVertexNormals(); }
  p.push(...parts2(foil, 0xc8ccd0, [0, -0.074, 0], [0, 0, 0], [1, 1, 0.72], (c, v) => c.lerp(C(0xf4f6f8), Math.max(0, noise(v.x, v.y, v.z, 400)) * 0.7)).map(q => surf(q, 0.95, 0.4)));
  // the pitta: two curved, toasted sides standing up out of the paper, charred spots, puffed edges
  for (const th of [0, Math.PI]) { const side = lumpy(new THREE.CylinderGeometry(0.05, 0.05, 0.095, 48, 14, true, th - 0.75, 1.5), 0.0012, 90);
    p.push(...parts2(side, 0xf0d8a0, [0, 0.026, 0], [0, 0, 0], [1, 1, 0.42], (c, v, i) => { if (i) { c.setHex(0xf6e8c8); return; } darken(c, Math.max(0, noise(v.x, v.y, v.z, 120)) * 0.2); if (noise(v.x, v.y, v.z, 300) > 0.68) c.lerp(C(0x5a3014), 0.6); if (v.y > 0.066) darken(c, 0.15); }).map(q => surf(q, 0.15, 0.8))); }
  // the meat: curled shavings off the spit, thick in the middle, crisp charred edges, glistening
  for (let i = 0; i < 64; i++) {
    const w = rr(0.014, 0.026), h = rr(0.008, 0.014), y = rr(0.028, 0.07), z = rr(-0.012, 0.012), x = rr(-0.027, 0.027);
    const sl = new THREE.BoxGeometry(w, h, 0.0016, 8, 4, 1); { const pp = sl.attributes.position; for (let k = 0; k < pp.count; k++) { const u = pp.getX(k) / w, t = pp.getY(k) / h; pp.setZ(k, pp.getZ(k) * (1 - Math.abs(t) * 0.6) + Math.sin(u * 3) * 0.003 + t * t * 0.002); } sl.computeVertexNormals(); }
    p.push(surf(paint(part(sl, 0x8a4a28, [x, y, z], [rr(-1.2, 1.2), rr(-1.2, 1.2), rr(-0.6, 0.6)]), (c, v) => { const n = noise(v.x, v.y, v.z, 400); if (n > 0.3) c.lerp(C(0x3a1a0a), 0.6); else c.lerp(C(0xb0703c), 0.45); }), 0.55, 0.6));
  }
  // salad: curly lettuce shreds, red cabbage, white onion rings, tomato slices, cucumber, and pickled green chillies
  for (let i = 0; i < 34; i++) { const len = rr(0.012, 0.022), st = new THREE.PlaneGeometry(len, rr(0.0022, 0.0035), 6, 1); { const q = st.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(q.getX(k) / len * 7 + i) * 0.0018); }
    p.push(...parts2(st, [0x7cc84a, 0x9fdc6a, 0x6a2a6e, 0x8a3a8e][i % 4], [rr(-0.028, 0.028), rr(0.06, 0.078), rr(-0.012, 0.012)], [rr(0, 3), rr(0, 3), rr(0, 3)], [1, 1, 1], (c, v) => c.lerp(C(0xf0f8e8), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.4)).map(q => surf(q, 0.55, 0.1))); }
  for (let i = 0; i < 4; i++) p.push(surf(part(new THREE.TorusGeometry(rr(0.006, 0.009), 0.0011, 6, 24), 0xf6f0f4, [rr(-0.022, 0.022), rr(0.068, 0.078), rr(-0.01, 0.01)], [rr(0.8, 2.2), rr(0, 3), 0]), 0.6, 0.05));
  for (let i = 0; i < 5; i++) { const x = rr(-0.022, 0.022), y = rr(0.064, 0.075), z = rr(-0.01, 0.01), rx = rr(-1, 1), rz = rr(-1, 1);
    p.push(surf(paint(part(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 24), 0xd8352a, [x, y, z], [rx, 0, rz]), (c, v) => { const r = Math.hypot(v.x - x, v.z - z); if (r < 0.0065 && r > 0.002) c.setHex(0xf06a4a); }), 0.85, 0.05)); }
  for (let i = 0; i < 3; i++) { const x = rr(-0.02, 0.02), y = rr(0.066, 0.076); p.push(surf(paint(part(new THREE.CylinderGeometry(0.0075, 0.0075, 0.0025, 24), 0x2e6a1e, [x, y, rr(-0.008, 0.008)], [rr(-1, 1), 0, rr(-1, 1)]), (c, v) => { if (Math.hypot(v.x - x, v.y - y) < 0.0062) c.setHex(0xd8ecb0); }), 0.8, 0.05)); }
  for (let i = 0; i < 2; i++) p.push(surf(paint(part(lumpy(new THREE.CapsuleGeometry(0.0035, 0.022, 4, 10), 0.0005, 400), 0x8ab02a, [rr(-0.015, 0.015), 0.072, rr(-0.006, 0.006)], [rr(1, 2), rr(0, 3), 0]), (c, v) => { if (noise(v.x, v.y, v.z, 500) > 0.4) c.lerp(C(0xc8d860), 0.5); }), 0.8, 0.1));
  // chilli sauce and garlic sauce drizzled over the top
  for (const [col, off] of [[0xd8261a, 0], [0xfaf6e8, 0.006]]) { const pts = []; for (let i = 0; i <= 14; i++) pts.push([-0.031 + i * 0.0044, 0.078 + Math.sin(i * 1.3 + off * 300) * 0.003, Math.sin(i * 1.9 + off * 500) * 0.009]); p.push(surf(part(tube(pts, 0.0019, 70, 8), col), 0.88, 0.02)); }
  // chilli flakes and chopped parsley scattered over the top
  for (let i = 0; i < 60; i++) { const s = rr(0.0008, 0.0016); p.push(surf(part(new THREE.BoxGeometry(s, 0.0003, s * 0.7), i % 3 ? 0xb0200e : 0x2e7a1e, [rr(-0.028, 0.028), rr(0.074, 0.082), rr(-0.011, 0.011)], [rnd() * 3, rnd() * 3, rnd() * 3]), 0.3, 0.3)); }
  return merge(p);
}
// ---------------------------------------------------------------- FRIED CHICKEN drumstick (meat at +z, bone to -z)
export function chickenHi() {
  S(71); const p = [], C = (h) => new THREE.Color(h);
  // the drumstick: thick at the meaty end, narrowing to the bone; deep craggy crunchy coating, golden to red-brown,
  // with glistening oily patches and loose crunchy flakes stuck all over
  const meat = new THREE.SphereGeometry(0.035, 72, 54);
  { const q = meat.attributes.position; for (let k = 0; k < q.count; k++) { const z = q.getZ(k), t = Math.max(0, -z / 0.035); q.setX(k, q.getX(k) * (1 - t * 0.45)); q.setY(k, q.getY(k) * (1 - t * 0.45)); } }
  const coat = lumpy(lumpy(lumpy(meat, 0.0035, 150), 0.0014, 420), 0.0005, 1100);
  p.push(surf(paint(part(coat, 0xc7782a, [0, 0, 0.02], [0, 0, 0], [1, 0.85, 1.42]), (c, v) => { const n = noise(v.x, v.y, v.z, 220), m = noise(v.x, v.y, v.z, 700);
    if (n > 0.3) c.lerp(C(0x8a3e14), (n - 0.3) * 1.5); else if (n < -0.4) c.lerp(C(0xe8a858), 0.55); if (m > 0.5) c.lerp(C(0xf0b860), 0.4); if (m < -0.6) darken(c, 0.25); }), 0.5, 1.0));
  for (let i = 0; i < 46; i++) { const th = rnd() * Math.PI, ph = rnd() * Math.PI * 2, s = rr(0.0025, 0.0055), sx = Math.sin(th) * Math.cos(ph), sy = Math.cos(th), sz = Math.sin(th) * Math.sin(ph), t = Math.max(0, -sz);
    p.push(surf(paint(part(lumpy(new THREE.IcosahedronGeometry(s, 1), s * 0.3, 900), rnd() < 0.5 ? 0xa85d1c : 0xd08a3a, [sx * 0.035 * (1 - t * 0.45), sy * 0.0297 * (1 - t * 0.45), sz * 0.0497 + 0.02], [rnd(), rnd(), rnd()], [1.3, 0.6, 1]), (c, v) => darken(c, noise(v.x, v.y, v.z, 900) * 0.2)), 0.45, 1)); }
  // the bone: ivory, a little rough, a knobbly knuckle of two lumps with cartilage
  p.push(surf(paint(part(lumpy(lathe([[0.0075, 0], [0.0068, 0.02], [0.0066, 0.03], [0.0072, 0.04], [0.0095, 0.055], [0, 0.056]], 28), 0.0003, 500), 0xf3ead8, [0, 0, -0.03], [-Math.PI / 2, 0, 0]), (c, v) => { c.lerp(C(0xd8c8a8), Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.5); }), 0.3, 0.5));
  p.push(surf(part(lumpy(sph(0.009, 20, 14), 0.0005, 400), 0xf6efe2, [0.004, 0, -0.084]), 0.45, 0.3), surf(part(lumpy(sph(0.008, 20, 14), 0.0005, 400), 0xf6efe2, [-0.004, 0.001, -0.083]), 0.45, 0.3));
  p.push(surf(part(sph(0.0045, 12, 8), 0xeae2f0, [0, 0.003, -0.09]), 0.7, 0.1));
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
  // the bag: puffed full of air, creased in fans from the crimped seals, shiny foil film: Walkers Cheese & Onion, the
  // blue going navy; its front printed from the brand atlas (brands.js: the logo, a pile of crisps, the flavour)
  const bag = new THREE.BoxGeometry(0.09, 0.11, 0.03, 48, 56, 6);
  { const pp = bag.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / 0.045, y = pp.getY(i) / 0.055, z = pp.getZ(i);
    const puff = (1 - x * x) * (1 - y * y * y * y), cr = (1 - puff) * (Math.sin(x * 26 + y * 3) * 0.0011 + Math.sin(x * 61) * 0.0004) + Math.abs(y) ** 5 * Math.sin(x * 40) * 0.0012;
    pp.setZ(i, z * (0.35 + puff * 1.2) + Math.sign(z) * cr + noise(x, y, z, 6) * 0.001); pp.setX(i, pp.getX(i) * (1 - Math.abs(y) ** 6 * 0.04)); } bag.computeVertexNormals(); }
  p.push(surf(paint(part(bag, 0x1565c0), (c, v) => { const fx = v.x, fy = v.y, back = v.z < 0;
    c.lerp(C(0x0b2a6a), Math.max(0, -fy / 0.055) * 0.6); c.lerp(C(0x3a8ae0), Math.max(0, fy / 0.055) * 0.35);
    if (back && Math.abs(fy) < 0.03 && Math.abs(fx) < 0.03 && Math.abs(Math.sin(fy * 600)) < 0.25) c.lerp(C(0xffffff), 0.7);      // the small print
    if (Math.abs(v.z) < 0.004) darken(c, 0.15); darken(c, Math.max(0, noise(v.x, v.y, v.z, 300) - 0.5) * 0.3); }), 0.78, 0.04));
  setPrintUV(p[0], (v, n) => (v.z > 0 && n.z > 0.3 ? atlasUV('bag', (v.x + 0.045) / 0.09, (0.055 - v.y) / 0.11) : null));      // (the front: printed)
  // crimped seals top and bottom: ridged, with zigzag cut edges, silver foil showing at the cut
  for (const sy of [-1, 1]) { const g = new THREE.BoxGeometry(0.092, 0.012, 0.004, 92, 6, 1);
    { const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, pp.getZ(i) + Math.sin(x * 1600) * 0.0007 * (y * sy > -0.004 ? 1 : 0.4)); if (y * sy > 0.005) pp.setY(i, y + sy * Math.abs(((x * 500) % 2 + 2) % 2 - 1) * 0.0018); } g.computeVertexNormals(); }
    p.push(surf(paint(part(g, 0x0d47a1, [0, sy * 0.061, 0]), (c, v) => { if ((v.y - sy * 0.061) * sy > 0.0052) c.setHex(0xd8dce0); else if (Math.sin(v.x * 1600) > 0.6) c.lerp(C(0x4a7ad0), 0.4); }), 0.85, 0.05)); }
  // torn open at one top corner, crisps poking out
  for (let i = 0; i < 5; i++) { const g = crisp(rr(0.009, 0.013), i * 1.7);
    p.push(surf(paint(part(g, 0xf2c840, [0.018 + i * 0.006, 0.062 + (i % 2) * 0.004, rr(-0.005, 0.005)], [rr(0.8, 1.4), rnd() * 3, rr(-0.6, 0.6)]), (c, v) => { const n = noise(v.x, v.y, v.z, 500); if (n > 0.35) c.lerp(C(0xc8841a), 0.6); if (noise(v.x, v.y, v.z, 1600) > 0.55) c.lerp(C(0xa8381a), 0.6); }), 0.35, 0.6)); }
  for (const g of p) if (!g.attributes.uv) setPrintUV(g);      // (the rest: nothing printed)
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
  // the wrapper: Cadbury Dairy Milk, the purple paper sleeve round the held end, its open end crumpled, a gold stripe;
  // printed on top (brands.js, into the colours): the glass and a half pouring, Cadbury, Dairy Milk; gold foil inside,
  // torn and crinkled, folded back over the chocolate
  const wr = new THREE.BoxGeometry(0.075, 0.016, 0.048, 30, 6, 16);
  { const pp = wr.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), k = Math.max(0, (-x - 0.025) / 0.0125);
    pp.setXYZ(i, x + noise(x, y, z, 400) * 0.0015 * k, y * (1 + noise(x, y, z, 300) * 0.25 * k) + Math.sin(z * 300) * 0.0006 * k, z * (1 + noise(z, x, y, 260) * 0.1 * k)); } wr.computeVertexNormals(); }
  const PURPLE = new THREE.Color(CADBURY).getHex();
  p.push(surf(paint(part(wr, PURPLE, [0.03, 0.002, 0]), (c, v) => {
    if (Math.abs(Math.abs(v.z) - 0.0235) < 0.0012 || Math.abs(v.x - 0.062) < 0.0012) c.setHex(0xffd400);
    c.lerp(C(0x5a2a9a), Math.max(0, noise(v.x, v.y, v.z, 200)) * 0.25); }), 0.55, 0.15));
  // (the print: a fine sheet just on the flat top of the sleeve, 4.6 x 2.8cm, reading along the bar)
  { const pr = brandPrint('cadbury', 230, 140, cadburyWrapper), PW = 0.046, PD = 0.028, X0 = 0.035, top = new THREE.PlaneGeometry(PW, PD, 92, 56); top.rotateX(-Math.PI / 2);
    p.push(surf(paint(part(top, PURPLE, [X0, 0.0102, 0]), (c, v) => { printColor(c, pr.sample((v.x - X0 + PW / 2) / PW, (v.z + PD / 2) / PD)); c.lerp(C(0x5a2a9a), Math.max(0, noise(v.x, v.y, v.z, 200)) * 0.12); }), 0.55, 0.15)); }
  const foil = new THREE.PlaneGeometry(0.03, 0.05, 24, 32); { const pp = foil.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, noise(x, y, 0, 200) * 0.003 + noise(x, y, 1, 700) * 0.0012); if (x < -0.012) pp.setX(i, x + Math.sin(y * 400) * 0.0015); } foil.computeVertexNormals(); }
  p.push(...parts2(foil, 0xd4c070, [-0.012, 0.012, 0], [-Math.PI / 2 + 0.5, 0, 0.15], [1, 1, 1], (c, v, i) => { c.lerp(C(0xfff0a0), Math.max(0, noise(v.x, v.y, v.z, 500)) * 0.6); if (i) c.lerp(C(0xd8d8d8), 0.6); }).map(q => surf(q, 0.95, 0.3)));
  return merge(p);
}

// ---------------------------------------------------------------- COOKIE (flat disc)
export function cookieHi() {
  S(111); const p = [], C = (h) => new THREE.Color(h);
  // a chunky chocolate-chip cookie: domed and cracked on top, golden in the middle, browned crisp edges, half-melted
  // chocolate chunks pushing up through it, flakes of sea salt
  const dome = lathe([[0, 0.0078], [0.012, 0.0077], [0.025, 0.007], [0.035, 0.0055], [0.042, 0.003], [0.046, 0.0], [0.0455, -0.003], [0.044, -0.0055], [0, -0.006]].reverse(), 96);
  { const pp = dome.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 5) * 0.04 + Math.sin(a * 11) * 0.02 + Math.sin(a * 23) * 0.006; pp.setX(i, x * k); pp.setZ(i, z * k);
    if (pp.getY(i) > 0.002) { const cr = Math.abs(noise(x, 0, z, 160)); if (cr < 0.05) pp.setY(i, pp.getY(i) - (0.05 - cr) * 0.03); } } }
  p.push(surf(paint(part(lumpy(lumpy(dome, 0.0011, 130), 0.0004, 500), 0xc98b4a), (c, v) => { const r = Math.hypot(v.x, v.z);
    c.lerp(C(0xe0a860), Math.max(0, 1 - r / 0.03) * 0.4); c.lerp(C(0x8a4a1c), Math.max(0, (r - 0.034) / 0.012) * 0.65); if (v.y < -0.004) c.lerp(C(0x7a4018), 0.5);
    if (Math.abs(noise(v.x, 0, v.z, 160)) < 0.04 && v.y > 0.003) c.lerp(C(0xf0c888), 0.55); darken(c, noise(v.x, v.y, v.z, 900) * 0.07); }), 0.15, 0.9));
  for (let i = 0; i < 18; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.038, s = rr(0.0028, 0.005);
    p.push(surf(paint(part(lumpy(new THREE.IcosahedronGeometry(s, 2), s * 0.22, 600), [0x6a3c1c, 0x7a4622, 0x5a3218][i % 3], [Math.cos(a) * r, 0.0068 - (r / 0.046) ** 2 * 0.004, Math.sin(a) * r], [rnd(), rnd(), rnd()], [1.2, 0.6, 1]), (c, v) => { if (noise(v.x, v.y, v.z, 900) > 0.3) c.setHex(0x52301a); }), 0.8, 0.1)); }
  for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.03; p.push(surf(part(box(0.0016, 0.0009, 0.0014), 0xffffff, [Math.cos(a) * r, 0.0079 - (r / 0.046) ** 2 * 0.004, Math.sin(a) * r], [rnd(), rnd(), rnd()]), 0.9, 0)); }
  for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, r = 0.0455; p.push(surf(part(lumpy(new THREE.IcosahedronGeometry(rr(0.0012, 0.002), 1), 0.0004, 900), 0xb07a3a, [Math.cos(a) * r, rr(-0.006, -0.003), Math.sin(a) * r]), 0.1, 1)); }
  // small chips, melted puddles of chocolate, grains of brown sugar and a glitter of sugar crystals
  const yC = (r) => 0.0072 - (r / 0.046) ** 2 * 0.004;
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.04, s = rr(0.0012, 0.002); p.push(surf(part(new THREE.IcosahedronGeometry(s, 1), [0x6a3c1c, 0x58321a][i % 2], [Math.cos(a) * r, yC(r) - s * 0.3, Math.sin(a) * r], [rnd() * 3, rnd() * 3, rnd() * 3], [1.2, 0.7, 1]), 0.7, 0.1)); }
  for (let i = 0; i < 6; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.032; p.push(surf(part(sph(rr(0.004, 0.0055), 14, 8), 0x4a2612, [Math.cos(a) * r, yC(r) - 0.0002, Math.sin(a) * r], [0, rnd() * 3, 0], [1.3, 0.14, 1]), 0.95, 0.02)); }
  p.push(...specks(p[0], 80, 0.0005, 0x7a4418, (v) => v.y > 0.001, rnd).map(q => surf(q, 0.3, 0.4)));
  p.push(...specks(p[0], 50, 0.0006, 0xfff8e8, (v) => v.y > 0.003, rnd, 0.6).map(q => surf(q, 0.95, 0.05)));
  return merge(p);
}
// ---------------------------------------------------------------- ICE CREAM cone (upright)
export function icecreamHi() {
  S(121); const p = [], C = (h) => new THREE.Color(h);
  // the wafer cone: a raised diamond grid pressed into it, toasted on the ridges, a rolled rim
  const cone = new THREE.ConeGeometry(0.026, 0.095, 96, 48, true); cone.rotateX(Math.PI);
  { const q = cone.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), a = Math.atan2(z, x), t = y * 140, g = Math.max(Math.abs(Math.sin(a * 6 + t)), Math.abs(Math.sin(a * 6 - t)));
    const r = Math.hypot(x, z), k2 = r > 1e-5 ? (r + (g > 0.88 ? 0.0009 : 0) * (r / 0.026)) / r : 1; q.setX(k, x * k2); q.setZ(k, z * k2); } cone.computeVertexNormals(); }
  p.push(...parts2(cone, 0xd9a05b, [0, -0.028, 0], [0, 0, 0], [1, 1, 1], (c, v, i) => { if (i) { c.setHex(0xe8c088); return; } const a = Math.atan2(v.z, v.x), t = (v.y + 0.028) * 140;
    if (Math.abs(Math.sin(a * 6 + t)) > 0.88 || Math.abs(Math.sin(a * 6 - t)) > 0.88) c.lerp(C(0x9a5a20), 0.55); darken(c, noise(v.x, v.y, v.z, 500) * 0.06); }).map(q => surf(q, 0.15, 0.7)));
  p.push(surf(paint(part(new THREE.TorusGeometry(0.0255, 0.003, 12, 64), 0xc48a4a, [0, 0.019, 0], [Math.PI / 2, 0, 0]), (c, v) => darken(c, noise(v.x, v.y, v.z, 400) * 0.1)), 0.2, 0.6));
  // two scoops with the scoop's ridges in them and a lip where they sit, melting down the side
  for (const [y, s, col] of [[0.032, 0.03, 0xffc0d8], [0.062, 0.026, 0xfff3d6]]) {
    const sc = sph(s, 64, 48); { const q = sc.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), yy = q.getY(k), z = q.getZ(k), a = Math.atan2(z, x), rib = Math.sin(a * 9 + yy * 300) * 0.0007 * Math.max(0, yy / s + 0.2);
      const lip = yy < -s * 0.45 ? 1.06 : 1; q.setXYZ(k, x * lip + Math.cos(a) * rib, yy, z * lip + Math.sin(a) * rib); } }
    p.push(surf(paint(part(lumpy(sc, s * 0.05, 160), col, [0, y, 0]), (c, v) => { darken(c, noise(v.x, v.y, v.z, 300) * 0.05); if (col === 0xfff3d6 && noise(v.x, v.y, v.z, 900) > 0.6) c.setHex(0x2a1a10); }), 0.4, 0.25));
  }
  p.push(surf(part(tube([[0.026, 0.024, 0.006], [0.028, 0.012, 0.007], [0.0265, 0.004, 0.0075]], 0.004, 16, 10), 0xffc0d8), 0.5, 0.1), surf(part(sph(0.0045, 12, 8), 0xffc0d8, [0.0265, 0.003, 0.0075]), 0.5, 0.1));
  // chocolate sauce over the top, sprinkles, a flaky chocolate flake and a glossy cherry
  { const pts = []; for (let i = 0; i <= 24; i++) { const a = i * 0.7; pts.push([Math.cos(a) * 0.018 * (1 - i / 34), 0.085 - i * 0.0011, Math.sin(a) * 0.018 * (1 - i / 34)]); } p.push(surf(part(tube(pts, 0.0028, 120, 8), 0x5a2a12), 0.92, 0.02)); }
  for (let i = 0; i < 40; i++) { const th = rnd() * 1.2, ph = rnd() * 6.28; p.push(surf(part(new THREE.CapsuleGeometry(0.001, 0.004, 2, 5), [0xff4040, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xffffff][i % 5], [Math.sin(th) * Math.cos(ph) * 0.0262, 0.062 + Math.cos(th) * 0.0262, Math.sin(th) * Math.sin(ph) * 0.0262], [rnd() * 3, rnd() * 3, 0]), 0.6, 0)); }
  const flake = new THREE.CylinderGeometry(0.006, 0.006, 0.055, 24, 24); { const pp = flake.attributes.position; for (let i = 0; i < pp.count; i++) { const a = Math.atan2(pp.getZ(i), pp.getX(i)), r0 = Math.hypot(pp.getX(i), pp.getZ(i)), r = r0 * (0.72 + Math.abs(Math.sin(a * 5 + pp.getY(i) * 300)) * 0.38); if (r0 > 1e-5) { pp.setX(i, Math.cos(a) * r); pp.setZ(i, Math.sin(a) * r); } } flake.computeVertexNormals(); }
  p.push(surf(paint(part(flake, 0x6a3a1a, [0.012, 0.085, -0.004], [0.1, 0, -0.35]), (c, v) => { if (noise(v.x, v.y, v.z, 900) > 0.3) c.setHex(0x8a5228); }), 0.35, 0.8));
  p.push(surf(part(sph(0.0075, 24, 16), 0xc8102e, [-0.004, 0.091, 0.004]), 0.95, 0), surf(part(tube([[-0.004, 0.098, 0.004], [-0.002, 0.106, 0.002], [0.003, 0.112, 0.001]], 0.0009, 12, 6), 0x3a5a1a), 0.4, 0.2));
  // the pink scoop's drips running down the cone, and crushed nuts on the top scoop
  for (const [a, len] of [[0.6, 0.016], [2.4, 0.011], [4.1, 0.02]]) { const pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6, y = 0.019 - t * len, r = 0.026 * (y + 0.0755) / 0.095 + 0.0012, b = a + Math.sin(t * 3) * 0.05; pts.push([Math.cos(b) * r, y, Math.sin(b) * r]); }
    p.push(surf(part(tube(pts, 0.0016, 20, 6), 0xffc0d8), 0.55, 0.08), surf(part(sph(0.0021, 10, 8), 0xffc0d8, pts[6]), 0.55, 0.08)); }
  for (let i = 0; i < 30; i++) { const th = rnd() * 1.0, ph = rnd() * 6.28, s = rr(0.0012, 0.0022), d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
    p.push(surf(part(new THREE.BoxGeometry(s, s * 0.7, s * 0.8), i % 3 ? 0xd8b078 : 0xb07a40, [d[0] * 0.0265, 0.062 + d[1] * 0.0265, d[2] * 0.0265], [rnd() * 3, rnd() * 3, rnd() * 3]), 0.2, 0.6)); }
  return merge(p);
}
// ---------------------------------------------------------------- SAUSAGE ROLL (along x)
export function sausageRollHi() {
  // one solid piece: flaky puff pastry (risen in layers you can see down the sides, glazed and shiny on top, scored with
  // three slashes cut into it, the odd flake lifting off), cut flat at both ends showing the sausagemeat, flecked with
  // herbs and pepper, inside a ring of pastry layers
  S(131); const p = [], C = (h) => new THREE.Color(h), CUT = 0.068, R0 = 0.0275;
  const body = new THREE.CylinderGeometry(R0, R0, CUT * 2, 96, 120, false); body.rotateZ(Math.PI / 2);
  { const pp = body.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pp.count; i++) { v.fromBufferAttribute(pp, i); const e = Math.max(0, Math.abs(v.x) - (CUT - 0.006)) / 0.006, k = 1 - 0.12 * e * e;
      const a = Math.atan2(v.y, v.z), side = Math.abs(Math.cos(a)), layers = Math.sin(a * 70) * 0.00035 * side, slash = v.y > 0.015 && Math.abs(((v.x + 0.05 + v.z * 0.35) % 0.03 + 0.03) % 0.03 - 0.015) < 0.002 && Math.abs(v.x) < 0.052 ? -0.0016 : 0;
      const rr0 = Math.hypot(v.y, v.z), kk = rr0 > 1e-6 ? (rr0 + layers + slash) / rr0 : 1; v.y *= k * kk; v.z *= k * kk; pp.setXYZ(i, v.x, v.y, v.z); } body.computeVertexNormals(); }
  p.push(surf(paint(part(lumpy(body, 0.0005, 140), 0xe8b25a, [0, 0, 0], [0, 0, 0], [1, 0.86, 1]), (c, v) => {
    if (Math.abs(v.x) > CUT - 0.0005) return;
    c.setHex(noise(v.x, v.y, v.z, 300) > 0.4 ? 0xf0c070 : 0xe8b25a); const a = Math.atan2(v.y, v.z);
    if (Math.abs(Math.cos(a)) > 0.5 && Math.sin(a * 70) > 0.6) c.lerp(C(0xfae0a8), 0.5);      // the layers
    if (v.y > 0.012) c.lerp(C(0xb86a20), Math.min(1, (v.y - 0.012) * 50)); if (v.y < -0.016) c.lerp(C(0xd89848), 0.5);
    if (v.y > 0.014 && Math.abs(((v.x + 0.05 + v.z * 0.35) % 0.03 + 0.03) % 0.03 - 0.015) < 0.0022 && Math.abs(v.x) < 0.052) c.setHex(0xf6d498); }), 0.42, 0.55));      // the slashes, paler inside
  for (let i = 0; i < 10; i++) { const x = rr(-0.055, 0.055), a = rr(0.3, 2.8); p.push(surf(paint(part(lumpy(new THREE.BoxGeometry(rr(0.004, 0.008), 0.0008, rr(0.003, 0.006), 4, 1, 4), 0.0004, 600), 0xe8b25a, [x, Math.sin(a) * R0 * 0.86 + 0.0003, Math.cos(a) * R0], [Math.cos(a) * 0.6, rnd() * 3, 0]), (c, v) => { if (v.y > 0.012) c.lerp(C(0xb86a20), 0.6); }), 0.4, 0.5)); }
  const rCut = R0 * 0.88;
  for (const sd of [-1, 1]) {
    const disc = new THREE.RingGeometry(0.0001, rCut, 64, 24);
    p.push(paint(part(disc, 0xc98a70, [sd * (CUT + 0.0003), 0.0006, 0], [0, sd * Math.PI / 2, 0], [1, 0.86, 1]), (c, v) => { const r = Math.hypot(v.y, v.z) / rCut;
      if (r > 0.68) { c.setHex(0xf6dca0); if (Math.floor(r * 18) % 2) darken(c, 0.14); if (r > 0.95) c.setHex(0xc87a30); }
      else { const n = noise(v.x, v.y, v.z, 500); if (n > 0.45) c.setHex(0x9a6248); else if (n < -0.5) c.setHex(0xe0a890); if (noise(v.x, v.y, v.z, 1500) > 0.7) c.setHex(0x3a5a1a); if (noise(v.x, v.y, v.z, 1700) > 0.75) c.setHex(0x2a2018); } }));
  }
  return merge(p);
}
// ================================================================ NEW FOODS
// ---------------------------------------------------------------- CHICKEN NUGGETS in a box with a dip (upright box)
export function nuggetsHi() {
  S(141); const p = [], C = (h) => new THREE.Color(h);
  // the box: printed card, red with a yellow band and a white panel, folded edges, the lid flipped open behind
  const bx = new THREE.BoxGeometry(0.09, 0.05, 0.06, 36, 20, 24); { const q = bx.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k); q.setY(k, y + (y > 0.024 ? Math.cos(x * 40) * 0.0012 : 0)); q.setX(k, x * (1 + (y + 0.025) * 0.6)); q.setZ(k, z * (1 + (y + 0.025) * 0.6)); } bx.computeVertexNormals(); }
  p.push(surf(paint(part(bx, 0xd32f2f, [0, -0.025, 0]), (c, v) => { if (v.y > -0.008) c.setHex(0xffd21a); if (Math.abs(v.y + 0.008) < 0.0012) c.setHex(0xffffff);
    if (Math.abs(v.z) > 0.029 && Math.abs(v.y + 0.028) < 0.009 && Math.abs(v.x) < 0.03) { c.setHex(0xffffff); if (Math.abs(v.y + 0.028) < 0.003 && Math.sin(v.x * 800) > 0) c.setHex(0xd32f2f); }
    darken(c, Math.max(0, noise(v.x, v.y, v.z, 300) - 0.6) * 0.3); }), 0.3, 0.2));
  { const lidG = new THREE.BoxGeometry(0.096, 0.06, 0.0016, 24, 16, 1); { const q = lidG.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, q.getZ(k) + Math.cos(q.getX(k) * 40) * 0.0004); lidG.computeVertexNormals(); }
    // (a card lid with thickness: printed red with a yellow band on the side facing you, plain card on the other)
    p.push(surf(paint(part(lidG, 0xd32f2f, [0, 0.027, -0.044], [-0.45, 0, 0]), (c, v) => { const d = (v.y - 0.027) * 0.435 + (v.z + 0.044) * 0.9, h = (v.y - 0.027) * 0.9 - (v.z + 0.044) * 0.435;
      if (d < -0.0004) c.setHex(0xe6d2b0); else if (Math.abs(h - 0.012) < 0.005) c.setHex(0xffd21a); darken(c, Math.max(0, noise(v.x, v.y, v.z, 300) - 0.6) * 0.3); }), 0.3, 0.2)); }
  // the nuggets: six classic shapes (the ball, the bell, the boot, the bow-tie), craggy golden breadcrumb, a few darker bits
  const shapes = [[1.25, 0.65, 1], [1.4, 0.6, 0.9], [1.1, 0.7, 1.25], [1.3, 0.62, 1.05], [1.2, 0.66, 1.15], [1.45, 0.58, 0.95]];
  for (let i = 0; i < 6; i++) { const n = new THREE.SphereGeometry(0.016, 40, 28); { const q = n.attributes.position; for (let k = 0; k < q.count; k++) { const x = q.getX(k), z = q.getZ(k), a = Math.atan2(z, x), w = 1 + Math.sin(a * (2 + i % 3) + i) * 0.12; q.setX(k, x * w); q.setZ(k, z * w); } }
    const g = lumpy(lumpy(n, 0.0018, 260), 0.0006, 800);
    p.push(surf(paint(part(g, 0xd9902e, [-0.028 + (i % 3) * 0.028, 0.006 + Math.floor(i / 3) * 0.008, -0.012 + Math.floor(i / 3) * 0.022], [rnd(), rnd() * 3, rnd()], shapes[i]), (c, v) => { const m = noise(v.x, v.y, v.z, 400);
      if (m > 0.35) c.lerp(C(0xa8601c), 0.55); else if (m < -0.35) c.lerp(C(0xf0c070), 0.5); if (noise(v.x, v.y, v.z, 1200) > 0.6) darken(c, 0.2); }), 0.35, 1)); }
  // a pot of barbecue sauce, its foil lid peeled back
  p.push(...parts2(new THREE.CylinderGeometry(0.014, 0.012, 0.014, 32, 1, true), 0xffffff, [0.052, -0.04, 0.032], [0, 0, 0], [1, 1, 1], (c, v, i) => { if (i) c.setHex(0xf0e8e0); }).map(q => surf(q, 0.4, 0.1)));
  p.push(surf(part(new THREE.CylinderGeometry(0.012, 0.012, 0.0015, 32), 0xf0e8e0, [0.052, -0.0465, 0.032]), 0.3, 0.1));
  const sauce = new THREE.CylinderGeometry(0.0133, 0.0122, 0.008, 32, 1); { const q = sauce.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) > 0) q.setY(k, q.getY(k) + Math.sin(Math.atan2(q.getZ(k), q.getX(k)) * 2 + Math.hypot(q.getX(k), q.getZ(k)) * 600) * 0.0005); sauce.computeVertexNormals(); }
  p.push(surf(part(sauce, 0x5a1e0e, [0.052, -0.0385, 0.032]), 0.92, 0.02));
  const lid = new THREE.CircleGeometry(0.0145, 32); lid.rotateX(-Math.PI / 2); { const q = lid.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, noise(q.getX(k), 0, q.getZ(k), 600) * 0.0008); lid.computeVertexNormals(); }
  p.push(...parts2(lid, 0xd0d4d8, [0.052 + 0.008, -0.03, 0.032 + 0.012], [-0.4, 0, 1.2], [1, 1, 1], (c, v, i) => { if (i) c.setHex(0xe8e8e8); else if (Math.hypot(v.x - 0.06, v.z - 0.044) < 0.006) c.setHex(0xd32f2f); }).map(q => surf(q, 0.9, 0.3)));
  return merge(p);
}
// ---------------------------------------------------------------- CORNISH PASTY (flat, crimp along the top)
export function pastyHi() {
  // a proper Cornish pasty: a closed D of short pastry, egg-washed glossy brown on top fading to pale underneath, blistered,
  // the hand-crimped rope along the top (a twist every fold), a steam slit with gravy bubbled out of it
  S(151); const p = [], C = (h) => new THREE.Color(h);
  const body = new THREE.SphereGeometry(1, 96, 48);
  { const pp = body.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), yy = y < 0 ? y * 0.08 : y;
    pp.setXYZ(i, x * 0.0625, -0.012 + yy * 0.031, z * 0.03 * (1 - 0.3 * Math.max(0, y))); } body.computeVertexNormals(); }
  p.push(surf(paint(part(lumpy(lumpy(body, 0.0011, 90), 0.0004, 420), 0xe0a050), (c, v) => {
    c.lerp(C(0xa8601c), Math.min(1, Math.max(0, v.y + 0.006) * 40) * 0.7); if (v.y > 0.002) { const e = noise(v.x, v.y, v.z, 45); if (e > 0.25) c.lerp(C(0x7a3a10), Math.min(0.6, (e - 0.25) * 0.9)); }   // the egg wash, thicker in places
    if (v.y < -0.009) c.lerp(C(0xf2cf90), 0.55);
    if (noise(v.x, v.y, v.z, 300) > 0.55) darken(c, 0.15); if (noise(v.x, v.y, v.z, 900) > 0.6) c.lerp(C(0xf6d8a0), 0.4); }), 0.42, 0.6));
  for (let i = 0; i < 30; i++) { const t = i / 29, a = Math.PI * (0.04 + 0.92 * t), x = Math.cos(a) * 0.0605, y = -0.012 + 0.031 * Math.sqrt(Math.max(0, 1 - (x / 0.0625) ** 2));
    const f = lumpy(new THREE.SphereGeometry(0.0058, 16, 12), 0.0005, 500); f.scale(1.35, 0.75, 0.9); f.rotateY(0.6);
    p.push(surf(paint(part(f, 0xd08a3a, [x, y + 0.0025, 0], [0, 0, a - Math.PI / 2 + 0.8]), (c, v) => { c.lerp(C(0x9a5418), Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.6); if (v.y > 0.019) darken(c, 0.12); }), 0.4, 0.6)); }
  const slit = new THREE.CapsuleGeometry(0.0014, 0.007, 4, 8); slit.rotateZ(Math.PI / 2); p.push(surf(part(slit, 0x3a1c0a, [0.014, 0.0105, 0.0205], [0.5, 0, 0.25], [1, 1, 0.5]), 0.6, 0.2));
  p.push(surf(part(lumpy(sph(0.0026, 10, 8), 0.0004, 600), 0x5a2a12, [0.018, 0.0085, 0.022], [0, 0, 0], [1.3, 0.8, 0.6]), 0.9, 0.05));
  // blisters where the pastry puffed in the oven, flour on the base, a second steam slit, gravy run down the side
  p.push(...specks(p[0], 70, 0.0017, 0xb86a24, (v) => v.y > -0.006, rnd, 0.45).map(q => surf(paint(q, (c, v) => c.lerp(C(0x8a4614), Math.max(0, noise(v.x, v.y, v.z, 500)) * 0.6)), 0.5, 0.4)));
  p.push(...specks(p[0], 50, 0.0007, 0xf6efe0, (v) => v.y < -0.009, rnd).map(q => surf(q, 0.05, 0.9)));
  { const sl2 = new THREE.CapsuleGeometry(0.0013, 0.006, 4, 8); sl2.rotateZ(Math.PI / 2); p.push(surf(part(sl2, 0x3a1c0a, [-0.016, 0.0105, 0.0205], [0.5, 0, -0.25], [1, 1, 0.5]), 0.6, 0.2)); }
  p.push(surf(part(lumpy(sph(0.002, 10, 8), 0.0003, 700), 0x5a2a12, [0.0185, 0.0055, 0.0195], [0, 0, 0], [0.8, 1.8, 0.5]), 0.9, 0.05));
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
  const r0 = p.length;
  place.forEach(([x, y, z, R], i) => { const ring = lumpy(lumpy(new THREE.TorusGeometry(R, 0.0072, 20, 64), 0.0017, 200), 0.0007, 700);
    p.push(surf(paint(part(ring, 0xe0a040, [x, y - 0.002, z], [Math.PI / 2 + rr(-0.3, 0.3), rr(0, 3), rr(-0.25, 0.25)]), (c, v) => { const n = noise(v.x, v.y, v.z, 350), m = noise(v.x, v.y, v.z, 900);
      if (n > 0.3) c.lerp(C(0xa8601c), (n - 0.3) * 1.4); else if (n < -0.35) c.lerp(C(0xf6d080), 0.55); if (m > 0.55) c.lerp(C(0x7a4010), 0.5); }), 0.45, 1.0));
    if (i === 6) p.push(surf(part(new THREE.TorusGeometry(R, 0.004, 10, 16, 0.5), 0xf4f0dc, [x, y - 0.002 + 0.0045, z], [Math.PI / 2, 0, 0.3]), 0.7, 0.05)); });
  for (const q of p.slice(r0)) p.push(...specks(q, 14, 0.0006, 0x2a1a0a, () => true, rnd).map(s2 => surf(s2, 0.3, 0.4)));   // cracked black pepper
  for (let i = 0; i < 24; i++) { const [x, y, z, R] = place[i % place.length], a = rnd() * Math.PI * 2; p.push(surf(part(lumpy(new THREE.IcosahedronGeometry(rr(0.0012, 0.002), 1), 0.0004, 900), 0xc88a30, [x + Math.cos(a) * R, y + 0.004, z + Math.sin(a) * R * 0.9]), 0.3, 1)); }
  // salt flakes
  for (let i = 0; i < 30; i++) { const [x, y, z, R] = place[i % place.length], a = rnd() * Math.PI * 2; p.push(surf(part(box(0.0009, 0.0009, 0.0009), 0xffffff, [x + Math.cos(a) * R, y + 0.0055, z + Math.sin(a) * R], [rnd(), rnd(), rnd()]), 0.8, 0)); }
  return merge(p);
}
// ---------------------------------------------------------------- BURRITO in foil (along x)
export function burritoHi() {
  // the rolled tortilla (cut flat at the bitten end, toasted on the griddle with brown spots and a flap seam spiralling
  // round), foil wrapped tight and crinkled round the back half, and the filling packed across the cut end: rice, black
  // beans, beef, peppers, sweetcorn, cheese and soured cream
  S(171); const p = [], C = (h) => new THREE.Color(h);
  const CUT = 0.068;
  const tort = capsule(0.028, 0.12, 16, 64, 24); tort.rotateZ(Math.PI / 2);
  { const pp = tort.attributes.position; for (let i = 0; i < pp.count; i++) if (pp.getX(i) > CUT) pp.setX(i, CUT); tort.computeVertexNormals(); }
  p.push(surf(paint(part(lumpy(lumpy(tort, 0.0006, 60), 0.0002, 500), 0xf2dcae), (c, v) => { const ts = noise(v.x, v.y, v.z, 150); if (ts > 0.4) c.lerp(C(0xa86a2c), Math.min(0.7, (ts - 0.4) * 2.5)); if (noise(v.x, v.y, v.z, 220) > 0.62) c.lerp(C(0x9a6a30), 0.55); if (noise(v.x, v.y, v.z, 700) > 0.7) c.lerp(C(0x5a3a18), 0.5);
    const a = Math.atan2(v.y, v.z); if (Math.abs(((a + v.x * 40) % 6.283 + 6.283) % 6.283 - 3) < 0.05) darken(c, 0.25); }), 0.15, 0.6));
  // the foil: a closed skin a touch bigger than the tortilla, crinkled, its open edge across the middle
  const foil = capsule(0.0293, 0.12, 16, 64, 24); foil.rotateZ(Math.PI / 2);
  { const pp = foil.attributes.position; for (let i = 0; i < pp.count; i++) { let x = pp.getX(i); if (x > -0.004) x = -0.004; const n = noise(x, pp.getY(i), pp.getZ(i), 260) * 0.03 + noise(x, pp.getY(i), pp.getZ(i), 900) * 0.012, k = x > -0.006 ? 1 : 1 + n;
    pp.setXYZ(i, x, pp.getY(i) * k, pp.getZ(i) * k); } foil.computeVertexNormals(); }
  p.push(surf(paint(part(foil, 0xcfd4d8), (c, v) => { darken(c, -0.1 + noise(v.x, v.y, v.z, 300) * 0.15); c.lerp(C(0xf8fafc), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.6); if (Math.abs(noise(v.x, v.y, v.z, 120)) < 0.06) darken(c, 0.3); }), 0.95, 0.5));
  const rCut = Math.sqrt(Math.max(0, 0.028 ** 2 - Math.max(0, CUT - 0.06) ** 2));
  // (the filling's face: a closed lens, domed out a little, with plenty of rings so the filling shows as bits, not stripes)
  const RE = rCut * 0.97, end = lathe([[0, 0.0035], ...Array.from({ length: 24 }, (_, k) => { const r = RE * (k + 1) / 24; return [r, 0.0005 + (1 - (r / RE) ** 2) * 0.003]; }), [RE, -0.001], [0, -0.001]], 128); end.rotateZ(-Math.PI / 2);
  p.push(surf(paint(part(lumpy(end, 0.0004, 500), 0xffffff, [CUT - 0.0004, 0, 0]), (c, v) => { if (v.x < CUT) { c.setHex(0xf2dcae); return; }
    const k = noise(v.y, v.z, 0.3, 330), j = noise(v.z, v.y, 1, 470), m = noise(v.y, v.z, 2, 600);
    c.setHex(k > 0.55 ? 0x6a3220 : k < -0.6 ? 0x2a2020 : j > 0.6 ? 0xe0402e : j < -0.65 ? 0x6fbf3f : m > 0.6 ? 0xffd21a : m < -0.6 ? 0xfff8e8 : 0xf6eed8); }), 0.5, 0.4));
  // griddle scorch blisters on the tortilla
  p.push(...specks(p[0], 60, 0.0022, 0x8a5424, (v) => v.x > -0.002 && v.x < CUT - 0.003, rnd, 0.2).map(q => surf(paint(q, (c, v) => c.lerp(C(0x4a2a10), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.7)), 0.1, 0.7)));
  // the foil's rolled, torn edge across the middle, and a marker scrawl on it (what's inside)
  { const rim = new THREE.TorusGeometry(0.0298, 0.0011, 6, 96), q = rim.attributes.position; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getY(k), q.getX(k)); q.setZ(k, q.getZ(k) + Math.sin(a * 9) * 0.0012 + noise(q.getX(k), q.getY(k), 0, 600) * 0.0008); }
    rim.rotateY(Math.PI / 2); p.push(surf(paint(part(lumpy(rim, 0.0003, 900), 0xd8dce0, [-0.004, 0, 0]), (c, v) => c.lerp(C(0xf8fafc), Math.max(0, noise(v.x, v.y, v.z, 700)) * 0.6)), 0.95, 0.5)); }
  for (const [x0, w, t0] of [[-0.052, 0.012, 1.2], [-0.036, 0.008, 1.25], [-0.05, 0.016, 1.55]]) { const r = 0.0309, pts = []; for (let i = 0; i <= 10; i++) { const t = t0 + Math.sin(i * 1.9 + x0 * 300) * 0.1; pts.push([x0 + i / 10 * w, Math.sin(t) * r, Math.cos(t) * r]); } p.push(surf(part(tube(pts, 0.0005, 40, 4), 0x1a1a22), 0.4, 0.1)); }
  // bits of the filling standing proud of the cut: rice, black beans, beef, sweetcorn, peppers
  for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI * 2, r0 = Math.sqrt(rnd()) * rCut * 0.82, kind = i % 5, dome = 0.0005 + (1 - (r0 / RE) ** 2) * 0.003;
    const g = kind === 0 ? new THREE.CapsuleGeometry(0.0007, 0.0022, 2, 6) : kind === 1 ? sph(0.0022, 8, 6) : kind === 2 ? new THREE.BoxGeometry(0.004, 0.003, 0.003) : kind === 3 ? sph(0.0016, 8, 6) : new THREE.BoxGeometry(0.0045, 0.002, 0.0025);
    p.push(surf(part(g, [0xfaf6ec, 0x2a1e22, 0x6a3220, 0xffd84a, 0xe0402e][kind], [CUT + dome + 0.0004, Math.cos(a) * r0, Math.sin(a) * r0], [rnd() * 3, rnd() * 3, rnd() * 3], kind === 1 ? [1.3, 0.8, 0.9] : [1, 1, 1]), kind === 1 || kind === 3 ? 0.7 : 0.3, 0.3)); }
  return merge(p);
}
// ---------------------------------------------------------------- BELGIAN WAFFLE with strawberries and cream (flat)
export function waffleHi() {
  // a Belgian waffle: one solid slab with real deep pockets pressed into it (crisp golden walls, darker toasty pockets,
  // browned edges), icing sugar dusted over, maple syrup pooled glossy in some of the squares, a piped star of whipped
  // cream and halved strawberries
  S(181); const p = [], C = (h) => new THREE.Color(h);
  const g = new THREE.BoxGeometry(0.1, 0.018, 0.1, 100, 2, 100), cell = 0.02, wall = 0.0026;
  const inPocket = (x, z) => { const u = Math.abs(((x + 0.05) % cell + cell) % cell - cell / 2), w = Math.abs(((z + 0.05) % cell + cell) % cell - cell / 2), e = cell / 2 - wall;
    return Math.max(0, Math.min(1, (e - u) / 0.0012)) * Math.max(0, Math.min(1, (e - w) / 0.0012)); };
  { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      if (y > 0.0089 && Math.abs(x) < 0.0499 && Math.abs(z) < 0.0499) y -= inPocket(x, z) * 0.0055;
      const ex = Math.max(0, Math.abs(x) - 0.046) / 0.004, ez = Math.max(0, Math.abs(z) - 0.046) / 0.004, e = Math.max(ex, ez);      // (soft rounded rim)
      if (y > 0) y -= e * e * 0.002; else y += e * e * 0.0015;
      q.setXYZ(i, x * (1 - ex * ez * 0.04), y, z * (1 - ex * ez * 0.04)); } g.computeVertexNormals(); }
  p.push(surf(paint(part(lumpy(g, 0.0003, 500), 0xe8ac58, [0, -0.003, 0]), (c, v) => { const pk = inPocket(v.x, v.z), top = v.y > -0.0005;
    if (top && pk > 0.5) c.lerp(C(0xb8742c), 0.6 * pk); else if (top) c.lerp(C(0xf2c070), 0.35);
    if (Math.max(Math.abs(v.x), Math.abs(v.z)) > 0.046 || v.y < -0.0105) c.lerp(C(0xa8601c), 0.45);
    darken(c, Math.max(0, noise(v.x, v.y, v.z, 400)) * 0.15);
    if (top && pk < 0.4 && noise(v.x, v.y, v.z, 2600) > 0.55) c.lerp(C(0xffffff), 0.8);      // (icing sugar on the walls)
    if (top && pk > 0.5 && noise(v.x * 0.5, 0, v.z * 0.5, 60) > 0.35) c.setHex(0xa04a10); }), 0.35, 0.7));      // (syrup in some squares)
  // syrup pools: thin glossy lenses sitting in those squares
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = i * cell, z = j * cell; if (noise(x * 0.5, 0, z * 0.5, 60) <= 0.35) continue;
    const pool = new THREE.SphereGeometry(0.0072, 16, 8); pool.scale(1, 0.12, 1); p.push(surf(part(pool, 0xa04a10, [x, 0.0009, z]), 0.95, 0.02)); }
  // whipped cream, piped as a star: ridged, swirled, a soft peak
  const cr = new THREE.LatheGeometry(Array.from({ length: 24 }, (_, k) => { const t = k / 23; return new THREE.Vector2(Math.max(0.0005, 0.017 * Math.pow(1 - t, 0.8) * (1 + Math.sin(t * 9) * 0.06)), t * 0.024); }), 64);
  { const q = cr.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), a = Math.atan2(z, x) + y * 120, k = 1 + Math.cos(a * 7) * 0.09; q.setX(i, x * k); q.setZ(i, z * k); } cr.computeVertexNormals(); }
  p.push(surf(paint(part(cr, 0xfffcf4, [0.012, 0.0055, 0.01]), (c, v) => darken(c, Math.max(0, noise(v.x, v.y, v.z, 400)) * 0.08)), 0.45, 0.2));
  // strawberries, halved: red outside with seeds, pale centre and red rim on the cut face
  for (const [x, z, r] of [[-0.026, -0.02, 0.3], [0.03, -0.028, 1.9], [-0.016, 0.03, 3.6], [0.034, 0.03, 5]]) {
    const s = lathe([[0, -0.011], [0.005, -0.0095], [0.0085, -0.004], [0.0092, 0.002], [0.0072, 0.007], [0.0001, 0.0085]], 24); s.scale(1, 1, 0.5);
    { const q = s.attributes.position; for (let i = 0; i < q.count; i++) if (q.getZ(i) < 0) q.setZ(i, 0); s.computeVertexNormals(); }
    p.push(surf(paint(part(s, 0xd8102e, [x, 0.0075, z], [Math.PI / 2 - 0.15, r, 0]), (c, v) => { const lz = (v.x - x) * 0, n = noise(v.x, v.y, v.z, 1500); void lz;
      if (v.y > 0.0068) { const d = Math.hypot(v.x - x, v.z - z); c.setHex(d < 0.0045 ? 0xffd6d0 : d < 0.0062 ? 0xf46a72 : 0xd8102e); } else if (n > 0.55) c.setHex(0xffe080); }), 0.75, 0.1));
    p.push(surf(part(new THREE.ConeGeometry(0.004, 0.003, 7), 0x3a8a2a, [x - Math.sin(r) * 0.0105, 0.008, z - Math.cos(r) * 0.0105], [Math.PI / 2, r, 0]), 0.3, 0.2)); }
  return merge(p);
}
// ---------------------------------------------------------------- PANCAKE STACK with butter, syrup, blueberries (flat)
export function pancakesHi() {
  // a stack of four fluffy American pancakes: soft rounded edges, golden-brown tops with the lacy lighter rings and
  // freckles you get off the griddle, pale cake showing round the sides, a little out of line; maple syrup pooled on top
  // and running down in drips that end in drops, a pat of butter melting into it, fresh blueberries with their crowns
  S(191); const p = [], C = (h) => new THREE.Color(h);
  for (let k = 0; k < 4; k++) { const R = 0.046 - (k % 2) * 0.0012, h = 0.0045, y0 = -0.02 + k * 0.0095, ox = rr(-0.002, 0.002), oz = rr(-0.002, 0.002);
    const pts = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; pts.push([R - h + Math.cos(a) * h, Math.sin(a) * h * (a > 0 ? 1 : 0.8)]); }
    const pc = lathe([[0, -h * 0.8], ...pts, [0, h]], 72);
    p.push(surf(paint(part(lumpy(lumpy(pc, 0.0007, 70), 0.0002, 600), 0xe8b060, [ox, y0, oz], [rr(-0.03, 0.03), 0, rr(-0.03, 0.03)]), (c, v) => {
      const y = v.y - y0, r = Math.hypot(v.x - ox, v.z - oz);
      if (Math.abs(y) > 0.0033 && r < R - 0.002) { c.setHex(0xb8702a); const ring = Math.sin(r * 900 + noise(v.x, 0, v.z, 200) * 4); if (ring > 0.6) c.lerp(C(0xd89a4a), 0.6); if (noise(v.x, 0, v.z, 1400) > 0.6) darken(c, 0.25); }
      else c.lerp(C(0xf6dca8), 0.5 + noise(v.x, v.y, v.z, 500) * 0.1); }), 0.25, 0.7)); }
  // syrup: a glossy domed pool on top, drips down the sides with a drop on the end
  const pool = lathe([[0, 0.0018], [0.028, 0.0016], [0.037, 0.0008], [0.04, 0], [0.0385, -0.0008], [0, -0.0008]], 72);
  { const q = pool.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + Math.sin(a * 5 + 1) * 0.07 + Math.sin(a * 3) * 0.05; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } pool.computeVertexNormals(); }
  p.push(surf(part(pool, 0xa04a10, [0, 0.0172, 0]), 0.95, 0.02));
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, L = rr(0.01, 0.032), r0 = 0.0445;
    p.push(surf(part(tube([[Math.cos(a) * (r0 - 0.004), 0.0175, Math.sin(a) * (r0 - 0.004)], [Math.cos(a) * (r0 + 0.0012), 0.0165, Math.sin(a) * (r0 + 0.0012)], [Math.cos(a) * (r0 + 0.0016), 0.017 - L * 0.6, Math.sin(a) * (r0 + 0.0016)], [Math.cos(a) * (r0 + 0.0014), 0.017 - L, Math.sin(a) * (r0 + 0.0014)]], 0.0017, 16, 8), 0xa04a10), 0.95, 0.02));
    p.push(surf(part(sph(0.0026, 10, 8), 0xa04a10, [Math.cos(a) * (r0 + 0.0014), 0.017 - L - 0.001, Math.sin(a) * (r0 + 0.0014)], [0, 0, 0], [1, 1.3, 1]), 0.95, 0.02)); }
  // the butter: a pat going soft at the bottom edges, a glossy melted puddle round it
  const bt = new THREE.BoxGeometry(0.018, 0.008, 0.016, 8, 4, 8); { const q = bt.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), s = 1 + Math.max(0, -y) * 30; q.setX(i, q.getX(i) * s); q.setZ(i, q.getZ(i) * s); if (y > 0) { q.setX(i, q.getX(i) * 0.92); q.setZ(i, q.getZ(i) * 0.92); } } }
  p.push(surf(part(lumpy(bt, 0.0004, 300), 0xfff0a0, [0.002, 0.023, 0], [0.05, 0.4, 0.03]), 0.6, 0.1));
  const melt = new THREE.SphereGeometry(0.0145, 24, 8); melt.scale(1, 0.08, 1); p.push(surf(part(melt, 0xffe070, [0.002, 0.019, 0]), 0.95, 0.02));
  // blueberries: dusty bloom over deep blue, a star-shaped crown on top
  for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, r = rr(0.014, 0.034), x = Math.cos(a) * r, z = Math.sin(a) * r, b = new THREE.SphereGeometry(0.0046, 20, 14);
    { const q = b.attributes.position; for (let k = 0; k < q.count; k++) { const yy = q.getY(k); if (yy > 0.0034) { const aa = Math.atan2(q.getZ(k), q.getX(k)); q.setY(k, yy - 0.0012 * (1 + Math.cos(aa * 5)) * 0.5); } } b.computeVertexNormals(); }
    p.push(surf(paint(part(b, 0x2a2a6a, [x, 0.0215, z], [rnd(), 0, rnd() * 0.5], [1, 0.88, 1]), (c, v) => { c.lerp(C(0x6a78a8), Math.max(0, noise(v.x, v.y, v.z, 1800)) * 0.5); if (v.y > 0.0245) c.setHex(0x1a1a3a); }), 0.3, 0.2)); }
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
  const c0 = p.length;
  for (let i = 0; i < 5; i++) { const L = rr(0.095, 0.118), st = new THREE.ExtrudeGeometry(star, { depth: L, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.0015, bevelSegments: 3, steps: 24 }); st.rotateX(-Math.PI / 2);
    const bend = rr(-1, 1), ph = rnd() * 6;
    { const pp = st.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); pp.setX(k, pp.getX(k) + Math.sin(y / L * Math.PI) * 0.006 * bend + Math.sin(y * 30 + ph) * 0.0008); pp.setZ(k, pp.getZ(k) + Math.sin(y * 21 + ph) * 0.0006); } st.computeVertexNormals(); }
    const a = i / 5 * Math.PI * 2 + 0.3, ox = Math.cos(a) * 0.011, oz = Math.sin(a) * 0.009;
    p.push(surf(paint(part(st, 0xdc9e4c, [ox, -0.052, oz], [Math.sin(a) * 0.14, rnd() * 3, -Math.cos(a) * 0.14]), (c, v) => { const r = Math.hypot(v.x - ox, v.z - oz);
      c.lerp(C(0xe0a852), Math.max(0, noise(v.x, v.y, v.z, 300)) * 0.6); if (r > 0.0071) darken(c, 0.14); if (v.y > 0.05) darken(c, (v.y - 0.05) * 3);
      if (noise(v.x, v.y, v.z, 900) > 0.25) c.lerp(C(0xf4e6c8), 0.55); if (noise(v.x, v.y, v.z, 1400) > 0.6) c.lerp(C(0x8a4a1a), 0.5); }), 0.3, 0.9)); }
  for (const q of p.slice(c0, c0 + 5)) { p.push(...specks(q, 45, 0.0006, 0xfff8e8, (v) => v.y > -0.004, rnd, 0.7).map(s2 => surf(s2, 0.95, 0.05))); p.push(...specks(q, 30, 0.0005, 0x8a4a1a, (v) => v.y > -0.004, rnd).map(s2 => surf(s2, 0.2, 0.5))); }   // sugar crystals and cinnamon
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
  // a closed pleated paper case (ridged, printed with a pattern, a crisp rolled rim), the sponge risen over the rim with a
  // golden crumb, a tall piped star swirl of strawberry frosting (real ridges, tapering to a peak), rainbow sprinkles, and a
  // glossy cherry with its stalk
  S(211); const p = [], C = (h) => new THREE.Color(h);
  const cs = new THREE.CylinderGeometry(0.03, 0.024, 0.032, 192, 6, false);
  { const q = cs.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z); if (r < 0.02 && Math.abs(q.getY(i)) > 0.0159) continue; const a = Math.atan2(z, x), k = 1 + Math.abs(Math.sin(a * 24)) * 0.05; q.setX(i, x * k); q.setZ(i, z * k); } cs.computeVertexNormals(); }
  p.push(surf(paint(part(cs, 0x3fa3ff, [0, -0.022, 0]), (c, v) => { const a = Math.atan2(v.z, v.x); if (Math.sin(a * 24) > 0) darken(c, 0.12); if (Math.sin(a * 6 + v.y * 300) > 0.85) c.setHex(0xffffff); if (v.y < -0.0375) c.setHex(0x2a80d0); }), 0.2, 0.3));
  p.push(surf(part(new THREE.TorusGeometry(0.0312, 0.0012, 8, 96), 0x2a80d0, [0, -0.0062, 0], [Math.PI / 2, 0, 0]), 0.3, 0.2));
  p.push(surf(paint(part(lumpy(lumpy(sph(0.032, 48, 24), 0.0016, 120), 0.0005, 600), 0xc98a4a, [0, -0.005, 0], [0, 0, 0], [1, 0.45, 1]), (c, v) => { if (noise(v.x, v.y, v.z, 700) > 0.5) c.lerp(C(0xa8642a), 0.5); if (noise(v.x, v.y, v.z, 1800) > 0.55) c.lerp(C(0xe8b878), 0.5); }), 0.2, 0.8));
  // the frosting: a tube spiralling up and in, star nozzle ridges round it, getting thinner to the peak
  const turns = 3.2, pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160, a = t * turns * Math.PI * 2, r = 0.024 * (1 - t) ** 0.9 + 0.001; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.006 + t * 0.042, Math.sin(a) * r)); }
  const RS = 24, TS = 320, fr = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TS, 1, RS, false);
  { const q = fr.attributes.position, nn = fr.attributes.normal; for (let i = 0; i < q.count; i++) { const ti = Math.floor(i / (RS + 1)), j = i % (RS + 1), t = ti / TS, r = (0.0088 - t * 0.0055) * (1 + Math.cos(j / RS * Math.PI * 2 * 8) * 0.12);
      q.setXYZ(i, q.getX(i) - nn.getX(i) + nn.getX(i) * r, q.getY(i) - nn.getY(i) + nn.getY(i) * r, q.getZ(i) - nn.getZ(i) + nn.getZ(i) * r); } fr.computeVertexNormals(); }
  const pink = (c, v) => { c.lerp(C(0xffd0e6), Math.max(0, noise(v.x, v.y, v.z, 900)) * 0.4); };
  p.push(surf(paint(part(fr, 0xffa8d4), pink), 0.55, 0.1));
  p.push(surf(paint(part(sph(0.0088, 16, 12), 0xffa8d4, [pts[0].x, pts[0].y, pts[0].z]), pink), 0.55, 0.1));
  p.push(surf(paint(part(new THREE.ConeGeometry(0.0034, 0.008, 16), 0xffa8d4, [pts[160].x, pts[160].y + 0.0035, pts[160].z]), pink), 0.55, 0.1));
  for (let i = 0; i < 46; i++) { const t = rr(0.05, 0.85), a = t * turns * Math.PI * 2 + rr(-0.3, 0.3), r = 0.024 * (1 - t) ** 0.9 + 0.001 + (0.0088 - t * 0.0055) * 0.9;
    p.push(surf(part(new THREE.CapsuleGeometry(0.0009, 0.004, 2, 6), [0xff4040, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xffffff, 0xff8ad8][i % 6], [Math.cos(a) * r, 0.006 + t * 0.042 + 0.004, Math.sin(a) * r], [rnd() * 3, rnd() * 3, 0]), 0.6, 0.05)); }
  const ch = new THREE.SphereGeometry(0.0066, 24, 16); { const q = ch.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k), r = Math.hypot(q.getX(k), q.getZ(k)); if (y > 0.004) q.setY(k, y - (1 - r / 0.0066) * 0.0018); } ch.computeVertexNormals(); }
  p.push(surf(paint(part(ch, 0xc8102e, [0, 0.0585, 0]), (c, v) => { if (noise(v.x, v.y, v.z, 900) > 0.55) c.lerp(C(0xff5a6a), 0.4); }), 0.92, 0.02));
  p.push(surf(part(tube([[0, 0.063, 0], [0.002, 0.071, 0.001], [0.006, 0.078, 0]], 0.0008, 12, 6), 0x3a5a1a), 0.3, 0.2));
  return merge(p);
}
export const HI = { burger: burgerHi, pizza: pizzaHi, doughnut: doughnutHi, hotdog: hotdogHi, fries: friesHi, kebab: kebabHi, chicken: chickenHi, taco: tacoHi, crisps: crispsHi, choc: chocHi, cookie: cookieHi, icecream: icecreamHi, sausageroll: sausageRollHi,
  nuggets: nuggetsHi, pasty: pastyHi, onionrings: onionringsHi, burrito: burritoHi, waffle: waffleHi, pancakes: pancakesHi, churros: churrosHi, cupcake: cupcakeHi };
