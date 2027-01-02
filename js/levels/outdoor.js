// Outdoor pieces that need to look real: a sky dome (blue gradient, soft drifting clouds, a bright sun),
// moving water (ripples, sky reflections that get stronger at a glancing angle, sun glints), and leafy
// foliage (hedges and trees covered in hundreds of overlapping leaf clumps, not smooth shapes).
import * as THREE from './three.js';
import { part } from '../geo.js';
import { canvasGone } from '../textures.js';
import { tag, GLAZE, STONE } from './surface.js';
import { groundPatch } from './ground.js';
import { MODE, made, track, onReseed } from './standin.js';

// ---- the sky: a big sphere that follows the camera, drawn behind everything
const SKY_VS = `varying vec3 vDir; void main() { vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;
const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  float fbm3(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }`;
// (the skyline's painted 1024 rows high, 0.38 of a radian, and nothing's more than 278 up: only the bottom 288 are held, 5MB on the chip, not 17)
const PANO_H = 288;
const SKY_FS = `uniform float uTime; uniform vec3 uSun; uniform sampler2D uPano; varying vec3 vDir;` + NOISE + `
  void main() {
    vec3 d = normalize(vDir); float h = max(d.y, 0.0);
    vec3 zen = vec3(0.13, 0.33, 0.78), hor = vec3(0.74, 0.86, 0.97), ground = vec3(0.42, 0.5, 0.4);
    vec3 col = mix(hor, mix(vec3(0.42, 0.62, 0.9), zen, smoothstep(0.15, 0.8, h)), smoothstep(0.0, 0.25, h));   // a clear blue overhead, pale only near the horizon
    if (d.y < 0.0) col = mix(hor, ground, min(1.0, -d.y * 1.5));
    float sd = max(dot(d, normalize(uSun)), 0.0);
    col += vec3(1.0, 0.84, 0.58) * (pow(sd, 900.0) * 6.0 + pow(sd, 40.0) * 0.4 + pow(sd, 6.0) * 0.12);   // the sun and its warm glow
    if (d.y > 0.0) {                                                       // clouds: flattened onto a high layer, drifting
      vec2 uv = d.xz / (d.y + 0.12) * 1.6 + vec2(uTime * 0.012, uTime * 0.004);
      float c = fbm(uv * 0.9), c2 = fbm(uv * 2.3 + 7.0);
      float cov = smoothstep(0.46, 0.66, c * 0.75 + c2 * 0.35);           // fair-weather cumulus: crisp edges, blue between
      vec3 cloud = mix(vec3(0.62, 0.66, 0.74), vec3(1.0, 0.98, 0.95), smoothstep(0.25, 0.85, c2)) + vec3(1.0, 0.9, 0.7) * pow(sd, 8.0) * 0.45;
      col = mix(col, cloud, cov * smoothstep(0.0, 0.18, d.y) * 0.92);
    }
    // the distant world painted all the way round: hills, the town, trees, the estuary (hazed by distance)
    float az = atan(d.x, d.z) / 6.2831853 + 0.5, el = asin(clamp(d.y, -1.0, 1.0)), pv = (el + 0.08) / 0.38 * ${(1024 / PANO_H).toFixed(8)};
    if (pv >= 0.0 && pv <= 1.0) { vec4 pc = texture2D(uPano, vec2(az, pv)); col = mix(col, pc.rgb, pc.a); }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;
export const HAZE = new THREE.Color().setRGB(0.74, 0.86, 0.97, THREE.LinearSRGBColorSpace);
export function skyDome(scene, sunDir = [-0.4, 0.55, 0.7]) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(...sunDir) }, uPano: { value: panoramaTex() } }, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = 1000; m.matrixAutoUpdate = false;   // drawn after the solid things, so only the sky you can actually see is worked out
  const v = new THREE.Vector3();
  m.onBeforeRender = (r, sc, cam) => { v.setFromMatrixPosition(cam.matrixWorld); m.position.copy(v); m.updateMatrix(); m.updateMatrixWorld(true); };
  m.userData.keep = true; scene.add(m);
  return { mesh: m, update(t) { mat.uniforms.uTime.value = t; } };
}

// ---- water: rippling, reflecting the sky, sun glints, darker where you look straight down into it
const WATER_VS = `varying vec3 vW;
#include <fog_pars_vertex>
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const WATER_FS = `uniform float uTime; uniform vec3 uDeep, uShallow, uSun, uSkyH, uSkyZ; uniform float uFlow, uScale, uGlint, uDim, uRipple, uSkyK; varying vec3 vW;      // (uSkyH/Z, uGlint, uDim: the sky it reflects, the sun glints, the light on it: weather.js)
#include <fog_pars_fragment>
` + NOISE + `
  void main() {
    vec2 p = vW.xz * uScale; float t = uTime;
    vec2 q = p + vec2(t * uFlow, t * 0.07);
    float e = 0.06;
    vec2 q2 = q * 1.7 + vec2(-t * 0.13, t * 0.05);                     // two layers of ripples drifting across each other
    float h0 = fbm3(q * 1.7) + 0.5 * fbm3(q2 * 2.4);
    float hx = fbm3((q + vec2(e, 0.0)) * 1.7) + 0.5 * fbm3((q2 + vec2(e, 0.0)) * 2.4);
    float hz = fbm3((q + vec2(0.0, e)) * 1.7) + 0.5 * fbm3((q2 + vec2(0.0, e)) * 2.4);
    vec3 n = normalize(vec3((h0 - hx) * uRipple, 1.0, (h0 - hz) * uRipple));
    vec3 v = normalize(cameraPosition - vW);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 r = reflect(-v, n);
    vec3 sky = mix(uSkyH, uSkyZ, pow(max(r.y, 0.0), 0.6));
    vec3 body = mix(uDeep, uShallow, 0.35 + 0.4 * h0) * uDim;
    vec3 col = mix(body, sky, clamp(fres * 1.15 * uSkyK, 0.0, 0.85));
    float spec = pow(max(dot(r, normalize(uSun)), 0.0), 220.0);
    col += vec3(1.0, 0.95, 0.8) * spec * 2.2 * uGlint;
    col += vec3(0.9) * smoothstep(0.72, 0.9, h0) * 0.06;                  // a few bright crests
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
const waters = [];
export function waterMaterial({ deep = 0x1e3a3a, shallow = 0x4a7a72, flow = 0.05, scale = 0.6, sun = [-0.4, 0.55, 0.7], ripple = 1.6, sky = 1 } = {}) {
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: { value: 0 }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) }, uSun: { value: new THREE.Vector3(...sun) }, uFlow: { value: flow }, uScale: { value: scale },
      uSkyH: { value: new THREE.Color().setRGB(0.74, 0.86, 0.97, THREE.LinearSRGBColorSpace) }, uSkyZ: { value: new THREE.Color().setRGB(0.3, 0.52, 0.86, THREE.LinearSRGBColorSpace) }, uGlint: { value: 1 }, uDim: { value: 1 }, uRipple: { value: ripple }, uSkyK: { value: sky } },
    vertexShader: WATER_VS, fragmentShader: WATER_FS, side: THREE.DoubleSide });
  waters.push(m); m.addEventListener('dispose', () => { const i = waters.indexOf(m); if (i >= 0) waters.splice(i, 1); });      // (let go of with its game)
  return m;
}
export function updateOutdoor(t) { for (const m of waters) m.uniforms.uTime.value = t; }

// ---- foliage: a dark core with a skin of see-through leaf cards (painted leaf clusters, two-sided) in mixed greens.
// Every card in every level comes from ONE small picture (four leaf clusters, painted pale so each card's colour tints
// it), all drawn in one material that sways a little in the wind (Kit.finish merges them into a few meshes)
const GREENS = [0x2e5a1e, 0x3a6a24, 0x4a7a2c, 0x56883a, 0x3e7030, 0x6a9a42, 0x2a4e1c], CLEAN = [0x467a2c, 0x4a7e30, 0x52863a];
let seed = 1; onReseed(() => { seed = 1; }); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
let LEAF_MAT = null, CARD0 = null;
const WIND = { value: 0 };
function leafMat() {
  if (LEAF_MAT && !canvasGone(LEAF_MAT.map)) return LEAF_MAT;      // (canvasGone: gone with an earlier game on this page: drawn again. The same for each picture below)
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s0 = 77; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * 128, oy = Math.floor(cell / 2) * 128, broad = cell < 2;
    // (shared pass, docs/remodel/shared.md: the twigs the leaves grow on, showing in the gaps; each leaf folded on its
    // midrib, one half lit and one in shade, with side veins and a serrated edge on the small ones; the odd yellowed or
    // browned leaf and a nibbled one. Same picture size: no more memory.)
    g.lineCap = 'round';
    for (let t = 0; t < 7; t++) { let x = ox + 64, y = oy + 64, a = r() * 6.283; g.lineWidth = 2.4; g.strokeStyle = 'rgb(92,74,56)'; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 5; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); g.lineWidth = Math.max(0.8, 2.4 - s * 0.4); }
      g.stroke(); }
    for (let i = 0; i < (broad ? 95 : 140); i++) {
      const a = r() * 6.283, rr = Math.sqrt(r()) * 50, cx = ox + 64 + Math.cos(a) * rr, cy = oy + 64 + Math.sin(a) * rr * 0.9;
      const len = broad ? 11 + r() * 9 : 8 + r() * 6, wid = broad ? 5 + r() * 4 : 2.5 + r() * 2, v = 175 + Math.floor(r() * 80), ang = a + (r() - 0.5) * 1.8, odd = r();
      const col = odd < 0.04 ? [v, v * 0.92, v * 0.45] : odd < 0.06 ? [v * 0.95, v * 0.72, v * 0.42] : [v - 10, v, v - 30];      // (yellowed, browned, green)
      g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = `rgb(${col.map(c => c | 0).join(',')})`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.45, 0, len); g.quadraticCurveTo(-wid, len * 0.45, 0, 0); g.fill();
      g.fillStyle = 'rgba(20,40,10,0.22)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.45, 0, len); g.lineTo(0, 0); g.fill();        // (the half in shade)
      if (!broad) { g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out'; for (let q = 0.25; q < 0.9; q += 0.2) for (const s of [-1, 1]) { g.beginPath(); g.arc(s * wid * 0.62 * Math.sin(q * Math.PI), len * q, 0.7, 0, 7); g.fillStyle = '#000'; g.fill(); } g.globalCompositeOperation = 'source-over'; }   // (serrations)
      if (odd > 0.97) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(wid * 0.5, len * 0.55, wid * 0.45, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }    // (nibbled)
      g.strokeStyle = 'rgba(40,60,20,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, len - 1); g.stroke();
      g.strokeStyle = 'rgba(40,60,20,0.2)'; g.lineWidth = 0.5; for (let q = 0.3; q < 0.85; q += 0.18) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, len * q); g.lineTo(s * wid * 0.55, len * (q + 0.12)); g.stroke(); }   // (side veins)
      g.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, vertexColors: true, side: THREE.DoubleSide });
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  // wind: the tops of the cards drift a few centimetres (the same program for every card, built while the level loads)
  m.onBeforeCompile = (sh) => { sh.uniforms.uWind = WIND; sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float top = fract(uv.y * 2.0); float ph = uWind * 1.7 + position.x * 0.8 + position.z * 0.6; transformed.xz += vec2(sin(ph), cos(ph * 0.8)) * 0.025 * top; }`); };
  m.customProgramCacheKey = () => 'leafcards';
  m.userData.tick = () => { WIND.value = performance.now() / 1000; };
  return (LEAF_MAT = m);
}
const _cq = new THREE.Quaternion(), _ce = new THREE.Euler(), _cv = new THREE.Vector3(), _cn = new THREE.Vector3(), _cm = new THREE.Matrix4();
const _cc = new THREE.Color(), CARD = new THREE.BufferAttribute(Uint16Array.of(0, 2, 1, 2, 3, 1), 1);      // (every card's two triangles: the one list, only ever read)
// one leaf card at (x,y,z), size s, facing a random way, lit as if its normal were n (out of the crown, a bit up)
// (its four corners written straight in, as three.js's plane has them: there are 31,000 in a pub, and each was several shapes and lists thrown away)
function card(k, x, y, z, s, col, nx, ny, nz, tip = 0) {
  if (MODE.on === 2) { rnd(); rnd(); rnd(); rnd(); if (CARD0) MODE.n++; else CARD0 = made(['position', 'uv', 'normal', 'color'], true); const m = leafMat(); k.cards = k.cards || new Map(); (k.cards.get(m) || k.cards.set(m, []).get(m)).push(CARD0); return; }      // (a place that's saved ready made: one stand-in for them all, standin.js) (kept: it's empty)
  const cell = Math.floor(rnd() * 4), u0 = (cell % 2) * 0.5, v0 = Math.floor(cell / 2) * 0.5, h = s / 2, g = new THREE.BufferGeometry(), P = Float32Array.of(-h, h, 0, s - h, h, 0, -h, -(s - h), 0, s - h, -(s - h), 0);
  g.index = CARD; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.of(u0, v0 + 0.5, u0 + 0.5, v0 + 0.5, u0, v0, u0 + 0.5, v0), 2));
  _cm.compose(_cv.set(x, y, z), _cq.setFromEuler(_ce.set((rnd() - 0.5) * 1.2, rnd() * 6.283, (rnd() - 0.5) * 1.2)), _cn.set(1, 1, 1)); g.applyMatrix4(_cm);
  const N = new Float32Array(12), C = new Float32Array(12), { r, g: gr, b } = _cc.set(col);
  _cn.set(nx, ny + 0.45, nz).normalize();
  for (let i = 0; i < 12; i += 3) { N[i] = _cn.x; N[i + 1] = _cn.y; N[i + 2] = _cn.z;
    const t = tip ? THREE.MathUtils.clamp(((P[i] - x) * nx + (P[i + 1] - y) * ny + (P[i + 2] - z) * nz) / (s * 0.5), -1, 1) : 0, f = 1 + tip * t;   // (tip: the corner out of the clump lighter, the one into it darker)
    C[i] = r * f; C[i + 1] = gr * f; C[i + 2] = b * f; }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (MODE.on) track(g); const m = leafMat(); k.cards = k.cards || new Map(); (k.cards.get(m) || k.cards.set(m, []).get(m)).push(g);
}
function clump(k, x, y, z, r, greens = GREENS, cx = x, cy = y - 1, cz = z, jit = 0.4, tone = 1, tip = 0) {
  const col = shade(greens[Math.floor(rnd() * greens.length)], (1.35 + rnd() * jit) * tone);      // (the picture's leaves are pale and gappy: a brighter tint gives the old clumps' green)
  const dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1;
  card(k, x, y, z, r * 2.7, col, dx / l, dy / l, dz / l, tip);
  card(k, x + (rnd() - 0.5) * r * 0.5, y + (rnd() - 0.5) * r * 0.4, z + (rnd() - 0.5) * r * 0.5, r * 2.3, shade(col, 0.9), dx / l, dy / l, dz / l, tip);
}
// the inside of a hedge, seen in the gaps between the leaf cards: packed leaves, lit and shaded, over dark twigs and
// shadow (one shared picture for every hedge with no picture of its own; grey-green, tinted per hedge)
let HEDGE_CORE = null;
function hedgeCoreTex() {
  if (HEDGE_CORE && !canvasGone(HEDGE_CORE)) return HEDGE_CORE;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s0 = 41; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgb(46,54,40)'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgb(70,58,44)'; g.lineCap = 'round';
  for (let t = 0; t < 30; t++) { let x = r() * 256, y = r() * 256, a = -Math.PI / 2 + (r() - 0.5) * 1.2; g.lineWidth = 1 + r() * 1.5; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 4; q++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 1400; i++) { const x = 6 + r() * 244, y = 6 + r() * 244, v = 80 + r() * 110, len = 5 + r() * 5, wid = 2 + r() * 2, rot = r() * 6.283;
    { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = `rgb(${v * 0.82 | 0},${v | 0},${v * 0.7 | 0})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.45, 0, len); g.quadraticCurveTo(-wid, len * 0.45, 0, 0); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.45, 0, len); g.lineTo(0, 0); g.fill(); g.restore(); } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return (HEDGE_CORE = tex);
}
// a clipped hedge: box x0..x1, z0..z1, up to height h (base hidden by its own skirt of leaves)
export function leafyHedge(k, x0, z0, x1, z1, h, opts = {}) {
  const step = opts.step || 0.22, r = opts.r || 0.15, core = opts.core ?? 0x2c5420;
  // (coreTex: the core is printed with packed little leaves, so the gaps between the cards read as more hedge, not a green block)
  // (shared pass: a hedge with no picture of its own gets the shared one, packed leaves on twigs, tinted its core colour)
  const box = k.texBox(x1 - x0 - 0.12, h - 0.1, z1 - z0 - 0.12, (x0 + x1) / 2, (h - 0.1) / 2, (z0 + z1) / 2, opts.coreTex || hedgeCoreTex(), opts.coreTex ? { tile: 0.8 } : { tile: 0.6, color: shade(core, 2.4) });
  if (opts.mixed) { const C = box && box.geometry && !box.geometry.isStandIn && box.geometry.attributes.color; if (C) { const c = new THREE.Color(opts.mixed); for (let i = 0; i < C.count; i++) C.setXYZ(i, c.r, c.g, c.b); } }      // (mixed: a hedge of several plants: the one picture, each stretch in its own colour)
  const J = () => (rnd() - 0.5) * step * 0.7, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, S = 1.0;
  const G = opts.greens || (opts.clean ? CLEAN : GREENS), jt = opts.clean ? 0.06 : 0.4, tip = opts.clean ? 0.32 : 0.2;      // clean: a clipped hedge in one even green (no light and dark speckle)
  // tone: darker toward the foot (baked occlusion), a touch lighter on the sunlit top, in soft patches a metre or so across (not per-leaf noise)
  const tone = (x, y, z) => (0.62 + 0.38 * Math.pow(THREE.MathUtils.clamp(y / h, 0, 1), 0.7)) * (1 + 0.07 * Math.sin(x * 2.3 + z * 1.7) * Math.sin(z * 2.9 - x * 0.8));
  for (let x = x0 + step * S / 2; x < x1; x += step * S) for (let z = z0 + step * S / 2; z < z1; z += step * S) clump(k, x + J(), h - 0.05 + rnd() * 0.08, z + J(), r * (0.8 + rnd() * 0.5), G, x, -5, z, jt, tone(x, h, z) * 1.08, tip);    // the top
  for (let y = 0.12; y < h - 0.05; y += step * 0.9 * S) {
    for (let x = x0 + step * S / 2; x < x1; x += step * S) for (const z of [z0 + 0.03, z1 - 0.03]) clump(k, x + J(), y + J(), z + J() * 0.3, r * (0.8 + rnd() * 0.5), G, x, y - 0.3, mz, jt, tone(x, y, z), tip);
    for (let z = z0 + step * S / 2; z < z1; z += step * S) for (const x of [x0 + 0.03, x1 - 0.03]) clump(k, x + J() * 0.3, y + J(), z + J(), r * (0.8 + rnd() * 0.5), G, mx, y - 0.3, z, jt, tone(x, y, z), tip);
  }
  k.blockers.push({ x0, x1, z0, z1, y1: h }); (k.foliage = k.foliage || []).push([x0, z0, x1, z1]);      // (foliage footprints: tests/foliagewalls checks none pokes through a wall)
}
// a round bush / tree crown: a ball of leaf cards round a dark core
export function leafyBall(k, x, y, z, R, opts = {}) {
  const n = Math.round((opts.n || Math.round(R > 1.2 ? 34 * R * R + 12 : 60 * R * R + 12)) * 0.75), r = opts.r || Math.max(0.12, R > 1.2 ? R * 0.27 : R * 0.22);   // (big crowns: fewer, larger clumps)
  if (opts.core !== 0) k.parts.push(part(new THREE.IcosahedronGeometry(R * 0.78, 1), opts.core || shade((opts.greens || GREENS)[0], 0.75), [x, y, z])); (k.foliage = k.foliage || []).push([x - R, z - R, x + R, z + R]);
  for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = R * (0.82 + rnd() * 0.22);
    clump(k, x + Math.cos(a) * s * rr, y + u * rr * 0.85, z + Math.sin(a) * s * rr, r * (0.7 + rnd() * 0.6), opts.greens || GREENS, x, y, z); }
}

// a clipped cone (a topiary in a pot): leaf cards over a cone of radius R, height H, its base at y0
export function leafyCone(k, x, y0, z, R, H) {
  k.parts.push(part(new THREE.ConeGeometry(R * 0.8, H * 0.92, 10), shade(GREENS[0], 0.75), [x, y0 + H * 0.46, z])); (k.foliage = k.foliage || []).push([x - R, z - R, x + R, z + R]);
  const n = Math.round(70 * R * H + 10), r = Math.max(0.06, R * 0.24);
  for (let i = 0; i < n; i++) { const t = 1 - Math.sqrt(rnd()), a = rnd() * Math.PI * 2, rr = R * (1 - t) * (0.85 + rnd() * 0.2), y = y0 + t * H;
    clump(k, x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, r * (0.7 + rnd() * 0.5), CLEAN, x, y - R * 0.6, z, 0.2); }
}
// ---- grass: tufts of blades on see-through cards (one small picture, the same swaying material as the leaves: no new
// shader, and every tuft in the level in one draw). Scattered over the rectangle, skipping where keep(x, z) says no.
let GRASS_MAT = null;
function grassMat() {
  if (GRASS_MAT && !canvasGone(GRASS_MAT.map)) return GRASS_MAT;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  let s0 = 31; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const x = 8 + r() * 112, h = 50 + r() * 76, lean = (r() - 0.5) * 34, w = 2 + r() * 2.5, v = 150 + Math.floor(r() * 100);
    g.fillStyle = `rgb(${v - 30},${v},${v - 60})`; g.beginPath(); g.moveTo(x - w, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - h * 0.6, x + lean, 128 - h); g.quadraticCurveTo(x + lean * 0.3 + w * 0.5, 128 - h * 0.6, x + w, 128); g.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = leafMat().clone(); m.map = tex; m.side = THREE.FrontSide; m.userData = { depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }), tick: leafMat().userData.tick };      // (FrontSide: both windings are built, each lit from above; a back face would be lit as if facing down)
  m.onBeforeCompile = leafMat().onBeforeCompile; m.customProgramCacheKey = leafMat().customProgramCacheKey;
  return (GRASS_MAT = m);
}
export function grassTufts(k, x0, z0, x1, z1, n, { y = 0, keep = () => true, col = 0x6a9a3a } = {}) {
  const m = grassMat(); k.cards = k.cards || new Map(); const list = k.cards.get(m) || k.cards.set(m, []).get(m), cc = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (!keep(x, z)) continue;
    const s = 0.12 + rnd() * 0.12, a0 = rnd() * Math.PI; cc.set(col).multiplyScalar(1.2 + rnd() * 0.35);
    for (const a of [a0, a0 + Math.PI / 2]) {     // two crossed cards a tuft, their feet just in the lawn
      const g = new THREE.PlaneGeometry(s * 1.3, s); g.deleteAttribute('normal'); g.translate(0, s / 2 - 0.01, 0); g.rotateY(a); g.translate(x, typeof y === 'function' ? y(x, z) : y, z);
      const nv = g.attributes.position.count; g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(nv * 3).map((_, j) => j % 3 === 1 ? 1 : 0), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(nv * 3).map((_, j) => [cc.r, cc.g, cc.b][j % 3]), 3)); const g2 = g.clone(); g2.index.array.reverse(); list.push(g, g2); } }
}

// a glazed pot (2.31.193): a turned body with a foot, a rolled rim in its own colour, a saucer under it, soil with bark
// chips; ph its height, pr its radius at the top, s the scale of the details
function potParts(k, x, z, ph, pr, s, pot, rim) {
  const L = (pts, col, gl) => k.parts.push(tag(part(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20), col, [x, 0, z]), GLAZE, gl));
  L([[0, 0], [pr * 0.86, 0], [pr * 0.9, 0.004], [pr * 0.92, 0.028 * s], [pr * 0.89, 0.03 * s], [pr * 0.87, 0.0135], [0, 0.0135]], shade(pot, 0.85), 0.5);   // the saucer (its inside 1cm up at least: any nearer the floor, pulled forward, was drawn over it)
  L([[0, 0.0135], [pr * 0.74, 0.0135], [pr * 0.76, 0.0135 + 0.025 * s], [pr * 0.74, 0.0135 + 0.035 * s], [pr * 0.97, ph - 0.07 * s], [pr * 1.0, ph - 0.06 * s], [pr * 0.94, ph - 0.06 * s]], pot, 0.6);   // the body on its foot
  L([[pr * 1.0, ph - 0.062 * s], [pr * 1.05, ph - 0.05 * s], [pr * 1.065, ph - 0.025 * s], [pr * 1.055, ph - 0.006 * s], [pr * 1.03, ph], [pr * 0.95, ph], [pr * 0.94, ph - 0.03 * s], [pr * 0.94, ph - 0.062 * s]], rim, 0.65);   // the rolled rim
  k.parts.push(tag(part(new THREE.CylinderGeometry(pr * 0.94, pr * 0.94, 0.02, 16), 0x3a2a1c, [x, ph - 0.03, z]), STONE, 0.05));   // the soil
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = pr * (0.3 + (i % 3) * 0.2); k.parts.push(part(new THREE.BoxGeometry(0.03 * s, 0.008, 0.018 * s), i % 2 ? 0x6a4a2a : 0x5a3e24, [x + Math.cos(a) * r, ph - 0.018, z + Math.sin(a) * r], [0, a, 0])); }   // bark chips
}

// ---- a full potted plant (a kentia-palm / fern sort: arching fronds thick with leaflets) in a pot with soil
export function pottedPlant(k, x, z, { s = 1, pot = 0x2a2420, rim = null, fronds = 18, kind = 'palm' } = {}) {
  const ph = 0.46 * s, pr = 0.22 * s;
  potParts(k, x, z, ph, pr, s, pot, rim ?? shade(pot, 1.25));
  k.blockers.push({ x0: x - pr, x1: x + pr, z0: z - pr, z1: z + pr, y1: ph });
  const pottedPlantLeaf = (make) => make();      // (fronds and leaflets are made through this: foliage, which the map audit leaves be)
  const LEAF = [0x2e6a26, 0x3a7a2e, 0x2a5e22, 0x468a34, 0x356e28];
  if (kind === 'bush') { leafyBall(k, x, ph + 0.35 * s, z, 0.42 * s, { n: 90, r: 0.07 * s }); return; }
  for (let f = 0; f < fronds; f++) {
    const a = f * 2.39996 + rnd() * 0.3, e = 0.95 + (f % 4) * 0.15 + rnd() * 0.15, L = (0.85 + rnd() * 0.5) * s, gr = (0.42 + rnd() * 0.25) / s;
    const dx = Math.cos(a), dz = Math.sin(a), sx = -dz, sz = dx, y0 = ph - 0.02;
    const at = (t) => { const d = L * t; return [x + dx * (d * Math.cos(e) + 0.03), y0 + d * Math.sin(e) - gr * d * d, z + dz * (d * Math.cos(e) + 0.03)]; };
    const N = 8; let prev = at(0);
    for (let i = 1; i <= N; i++) { const p = at(i / N), m = [(p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, (p[2] + prev[2]) / 2], len = Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
      const g = pottedPlantLeaf(() => new THREE.CylinderGeometry(0.004 * s, 0.006 * s, len, 4)); const dir = new THREE.Vector3(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]).normalize();
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); k.parts.push(part(g, 0x4a6a2a, m)); prev = p; }
    for (let i = 3; i <= 22; i++) { const t = i / 23, p = at(t), ll = (0.16 - 0.08 * t) * s * (0.9 + rnd() * 0.2), col = LEAF[(f + i) % LEAF.length];
      for (const sd of [-1, 1]) {   // a pair of leaflets, swept forward and drooping
        const fw = 0.55, lx = sx * sd * Math.cos(fw) + dx * Math.sin(fw), lz = sz * sd * Math.cos(fw) + dz * Math.sin(fw);
        const g = pottedPlantLeaf(() => new THREE.SphereGeometry(1, 4, 2)); g.scale(ll / 2, 0.003, 0.016 * s); g.rotateZ(-0.35 - t * 0.3); g.rotateY(Math.atan2(-lz, lx));
        k.parts.push(part(g, shade(col, 0.9 + rnd() * 0.2), [p[0] + lx * ll * 0.45, p[1] - 0.01, p[2] + lz * ll * 0.45])); } }
  }
}

// ---- the painted distance (sampled by the sky): u = compass bearing (+z at the middle, -x at a quarter: the river),
// v = height above the horizon, -0.08 to +0.30 radians. Layers from far (very hazy) to near (less hazy).
function panoramaTex() {
  const W = 4096, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = PANO_H; const g = c.getContext('2d'); g.translate(0, PANO_H - H);
  const E0 = -0.08, E1 = 0.30, PXR = H / (E1 - E0), HZ = (1 - (0 - E0) / (E1 - E0)) * H;      // pixels per radian, the horizon line
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const hz = [223, 239, 251];
  const mixc = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255; return `rgb(${Math.round(r + (hz[0] - r) * k)},${Math.round(gg + (hz[1] - gg) * k)},${Math.round(b + (hz[2] - b) * k)})`; };
  const bump = (x, a) => a.reduce((t, [f, amp, ph]) => t + amp * Math.sin(x * f + ph), 0);
  const riverW = (u) => { const d = Math.abs(((u - 0.25) % 1 + 1.5) % 1 - 0.5); return Math.max(0, Math.min(1, (0.16 - d) / 0.05)); };   // 1 looking out over the river
  // below the horizon: hazy fields, or the estuary on the river side
  for (let x = 0; x < W; x += 4) { const w = riverW(x / W);
    const gr = g.createLinearGradient(0, HZ, 0, H); gr.addColorStop(0, `rgb(${hz})`); gr.addColorStop(1, w > 0.5 ? mixc('#6f8a96', 0.35) : mixc('#7a8c62', 0.45));
    g.fillStyle = gr; g.fillRect(x, HZ, 4, H - HZ); }
  for (let i = 0; i < 260; i++) { const x = R() * W, y = HZ + 4 + R() * (H - HZ - 8), w = riverW(x / W);   // hedgerows between fields / light on the water
    g.fillStyle = w > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(60,80,50,0.25)'; g.fillRect(x, y, 30 + R() * 160, w > 0.5 ? 1 : 2); }
  // 1. the far hills (wooded hills inland, the low Kent shore across the estuary)
  g.beginPath(); g.moveTo(0, HZ);
  for (let x = 0; x <= W; x += 8) { const u = x / W, rw = riverW(u), h = (1 - rw) * (14 + 26 * Math.max(0, Math.cos((u - 0.5) * 6.28)) + bump(x, [[0.004, 8, 1], [0.011, 4, 2], [0.03, 1.5, 0]])) + rw * (8 + bump(x, [[0.006, 3, 4], [0.02, 1, 1]])); g.lineTo(x, HZ - Math.max(3, h)); }
  g.lineTo(W, HZ); g.closePath(); g.fillStyle = mixc('#5d7686', 0.62); g.fill();
  // 2. the middle distance: rooftops, trees, a church spire, flats, pylons; oil tanks, cranes and ships along the estuary
  const midCol = (hex) => mixc(hex, 0.45);
  for (let x = 0; x < W;) { const u = x / W, rw = riverW(u);
    if (rw > 0.5) {
      const r = R();
      if (r < 0.12) { for (let t = 0; t < 4; t++) { const tw = 14 + R() * 8, th = 9 + R() * 4; g.fillStyle = midCol('#c8ccd0'); g.fillRect(x + t * (tw + 3), HZ - th, tw, th); g.fillStyle = midCol('#9aa0a6'); g.fillRect(x + t * (tw + 3), HZ - th, tw, 2); } x += 80; }      // the oil terminal's tanks
      else if (r < 0.2) { g.fillStyle = midCol('#6a7078'); g.fillRect(x, HZ - 34, 2, 34); g.fillRect(x - 10, HZ - 34, 34, 2); g.fillRect(x + 20, HZ - 34, 1, 14); x += 50; }                       // a crane
      else if (r < 0.3) { g.fillStyle = midCol('#4a5058'); g.fillRect(x, HZ - 6, 44, 5); g.fillRect(x + 8, HZ - 11, 14, 5); g.fillStyle = midCol('#c84a3a'); g.fillRect(x + 26, HZ - 13, 4, 7); x += 70; }   // a ship on the Thames
      else { g.fillStyle = midCol('#5a6a50'); g.fillRect(x, HZ - 3, 40, 3); x += 40; }                                                                                                    // the sea wall
      continue; }
    const r = R(), shade = ['#7a5a4a', '#8a6a52', '#6a4e44', '#9a7a62'][Math.floor(R() * 4)];
    if (r < 0.5) { const hw = 26 + R() * 30, hh = 14 + R() * 8; g.fillStyle = midCol(shade); g.fillRect(x, HZ - hh, hw, hh);                    // a house: walls, roof, chimneys, windows
      g.fillStyle = midCol(['#4a3a36', '#5a4038', '#3e3a3a'][Math.floor(R() * 3)]); g.beginPath(); g.moveTo(x - 2, HZ - hh); g.lineTo(x + hw / 2, HZ - hh - 9 - R() * 4); g.lineTo(x + hw + 2, HZ - hh); g.fill();
      g.fillRect(x + hw * 0.25, HZ - hh - 12, 3, 6); g.fillStyle = midCol('#e8eef2'); for (let w2 = 4; w2 < hw - 4; w2 += 9) g.fillRect(x + w2, HZ - hh + 4, 4, 3); x += hw + 1; }
    else if (r < 0.85) { const n = 2 + Math.floor(R() * 4); for (let t = 0; t < n; t++) { const tr = 9 + R() * 12; g.fillStyle = midCol(['#3e5a32', '#4a6438', '#36502c'][t % 3]); g.beginPath(); g.arc(x + t * tr * 1.2, HZ - tr - 4, tr, 0, 7); g.fill(); g.fillRect(x + t * tr * 1.2 - tr, HZ - tr - 4, tr * 2, tr + 4); } x += n * 14; }
    else if (r < 0.9) { g.fillStyle = midCol('#8a8478'); g.fillRect(x, HZ - 26, 12, 26); g.beginPath(); g.moveTo(x - 1, HZ - 26); g.lineTo(x + 6, HZ - 62); g.lineTo(x + 13, HZ - 26); g.fill(); x += 20; }   // a church spire
    else if (r < 0.94) { g.fillStyle = midCol('#a8a49c'); g.fillRect(x, HZ - 48, 30, 48); g.fillStyle = midCol('#6a7078'); for (let yy = 6; yy < 46; yy += 7) g.fillRect(x + 3, HZ - 48 + yy, 24, 2); x += 36; }   // a block of flats
    else { g.strokeStyle = midCol('#5a5e62'); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, HZ); g.lineTo(x + 6, HZ - 50); g.lineTo(x + 12, HZ); g.moveTo(x - 4, HZ - 40); g.lineTo(x + 16, HZ - 40); g.moveTo(x + 6, HZ - 50); g.quadraticCurveTo(x + 60, HZ - 30, x + 120, HZ - 52); g.stroke(); x += 30; }   // a pylon and its wires
  }
  // 3. a nearer tree line (less hazy), with gaps; reed beds along the river side
  for (let x = 0; x < W; x += 6) { const u = x / W, rw = riverW(u), h = (1 - rw) * Math.max(0, 22 + bump(x, [[0.013, 14, 0], [0.041, 7, 2], [0.11, 3, 1]])) ;
    if (h > 4) { g.fillStyle = mixc(['#2e4a26', '#36542c', '#2a4422'][Math.floor(x / 6) % 3], 0.3); g.beginPath(); g.arc(x + 3, HZ - h + 4, 6 + (h % 5), 0, 7); g.fill(); g.fillRect(x, HZ - h + 4, 6, h - 4); }
    if (rw > 0.3) { g.fillStyle = mixc('#8a8a5a', 0.4); g.fillRect(x, HZ - 2 - R() * 3, 6, 5); } }
  c.__once = true;      // (drawn once, a new one for every world: its 5MB let go of as soon as it's on the chip, main.js uploadShaderPics)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

// ---- a terrace of houses seen from the back: brick or render, uPVC windows with curtains, back doors, kitchen
// extensions, gutters and downpipes, a tiled roof with chimney stacks and pots, and long back gardens with fences,
// lawns, sheds, washing lines and shrubs. The back wall faces local -z, at (ox, oz), turned by ry; houses run along local +x.
export function terrace(k, scene, { ox, oz, ry = 0, n = 5, w = 5.0, D = 7.5, eave = 5.4, garden = 8, brick, seed: sd0 = 3, lawn = {} }) {
  seed = sd0 * 977 + 13;
  const M4 = new THREE.Matrix4().compose(new THREE.Vector3(ox, 0, oz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
  const P = (geo, col, lx, ly, lz, rx = 0, rz = 0) => { geo.rotateZ(rz); geo.rotateX(rx); geo.translate(lx, ly, lz); geo.applyMatrix4(M4); k.parts.push(part(geo, col)); };
  const B = (w2, h2, d2, lx, ly, lz, col) => P(new THREE.BoxGeometry(w2, h2, d2), col, lx, ly, lz);
  const tex = (geo, t, lx, ly, lz, rx = 0) => { const m = new THREE.Mesh(geo, texMatOf(t)); const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(M4); m.position.copy(v); m.rotation.order = 'YXZ'; m.rotation.set(rx, ry, 0); scene.add(m); (k.texMeshes = k.texMeshes || []).push(m); return m; };
  const uvBox = (w2, h2, d2, tile) => { const g = new THREE.BoxGeometry(w2, h2, d2), uv = g.attributes.uv, dims = [[d2, h2], [d2, h2], [w2, d2], [w2, d2], [w2, h2], [w2, h2]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const q = f * 4 + i; uv.setXY(q, uv.getX(q) * dims[f][0] / tile, uv.getY(q) * dims[f][1] / tile); } return g; };
  const L = n * w, ROOFT = roofTex(), pitch = 0.65, rise = Math.tan(pitch) * D / 2;
  const RENDER = [0xefe6d2, 0xf4f1ea, 0xe8dcc0, 0xdcd4c8], DOORS = [0xf4f4f0, 0x1a1a1a, 0x2e4a3a, 0x3a3a44, 0x7a1a24], CURT = [0xc8b89a, 0x7a2a2a, 0x3a4a6a, 0xe8e0d0, 0x6a7a5a];
  // the window: white frame, a mullion and a top opener, dark glass with the sky in its top half, curtains, a sill
  const win = (lx, ly, ww, hh) => {
    B(ww, hh, 0.04, lx, ly, -0.005, 0x26323c); B(ww * 0.96, hh * 0.32, 0.03, lx, ly + hh * 0.3, -0.012, 0x8ea6ba);
    for (const sx of [-1, 1]) B(ww * 0.16, hh * 0.9, 0.02, lx + sx * ww * 0.38, ly - 0.02, -0.008, CURT[Math.floor(rnd() * CURT.length)]);
    for (const [a, b, c2, d] of [[ww + 0.1, 0.06, 0, hh / 2 + 0.02], [ww + 0.1, 0.06, 0, -hh / 2 - 0.02], [0.06, hh, -ww / 2 - 0.02, 0], [0.06, hh, ww / 2 + 0.02, 0], [0.045, hh, 0, 0], [ww, 0.045, 0, hh * 0.18]]) B(a, b, 0.06, lx + c2, ly + d, -0.03, 0xf6f6f2);
    B(ww + 0.22, 0.06, 0.12, lx, ly - hh / 2 - 0.08, -0.06, 0xd8d4cc);
  };
  const door = (lx, kind) => { if (kind === 'patio') { B(1.7, 2.1, 0.04, lx, 1.05, -0.005, 0x26323c); B(1.65, 0.6, 0.03, lx, 1.8, -0.012, 0x8ea6ba); for (const [a, b, c2, d] of [[1.8, 0.07, 0, 2.12], [0.07, 2.12, -0.88, 1.05], [0.07, 2.12, 0.88, 1.05], [0.06, 2.1, 0, 1.05], [1.8, 0.06, 0, 0.03]]) B(a, b, 0.07, lx + c2, d, -0.035, 0xf6f6f2); return; }
    const c = DOORS[Math.floor(rnd() * DOORS.length)];
    B(0.95, 2.12, 0.06, lx, 1.06, -0.03, 0xf6f6f2); B(0.82, 2.0, 0.05, lx, 1.02, -0.05, c); B(0.5, 0.6, 0.02, lx, 1.55, -0.08, 0x8ea6ba); B(0.04, 0.16, 0.04, lx + 0.32, 1.0, -0.1, 0xc0c0c0); B(1.1, 0.12, 0.35, lx, 0.06, -0.18, 0xb8b4ac); };
  for (let i = 0; i < n; i++) {
    const x0 = i * w, cx = x0 + w / 2, isBrick = rnd() < 0.55;
    if (isBrick) tex(uvBox(w, eave, D, 1.0), brick, cx, eave / 2, D / 2); else B(w, eave, D, cx, eave / 2, D / 2, RENDER[Math.floor(rnd() * RENDER.length)]);
    B(w, 0.2, 0.06, cx, 0.1, -0.03, 0x5a5650);                                                                                         // the plinth
    win(cx - w * 0.22, eave - 1.45, 1.0, 1.15); win(cx + w * 0.24, eave - 1.45, rnd() < 0.5 ? 0.6 : 1.0, rnd() < 0.5 ? 0.8 : 1.15);   // upstairs (a bathroom sometimes)
    const ext = rnd() < 0.4 && garden > 3;
    if (ext) {   // a single-storey kitchen extension with a lean-to roof and a roof light
      const ew = w * 0.62, ed = 2.6, ex = x0 + ew / 2 + 0.02, eh = 2.7;      // (built up to the fence)
      if (isBrick) tex(uvBox(ew, eh, ed, 1.0), brick, ex, eh / 2, -ed / 2); else B(ew, eh, ed, ex, eh / 2, -ed / 2, 0xf4f1ea);
      const rl = Math.hypot(ed + 0.2, 0.5), rg = new THREE.PlaneGeometry(ew + 0.2, rl), uv = rg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (ew + 0.2) / 1.2, uv.getY(q) * rl / 1.2);
      tex(rg, ROOFT, ex, eh + 0.25, -ed / 2 - 0.05, -Math.PI / 2 - Math.atan2(0.5, ed + 0.2));
      B(0.7, 0.03, 0.9, ex, eh + 0.3, -ed / 2, 0x8ea6ba);
      // its own window and door (on the garden side)
      const sv = -ed; const keep = (fn) => { const save = M4.clone(); M4.multiply(new THREE.Matrix4().makeTranslation(0, 0, sv)); fn(); M4.copy(save); };
      keep(() => { win(ex - ew * 0.2, 1.5, 1.1, 1.0); door(ex + ew * 0.3, 'door'); });
      win(x0 + w * 0.82, 1.5, 0.9, 1.1);
    } else { win(cx - w * 0.2, 1.5, 1.5, 1.2); door(cx + w * 0.28, rnd() < 0.4 ? 'patio' : 'door'); }
    if (rnd() < 0.3) { B(0.06, 0.4, 0.06, x0 + 0.6, eave - 0.5, -0.05, 0x333333); P(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), 0xe8e8e8, x0 + 0.6, eave - 0.2, -0.12, Math.PI / 2 - 0.4); }   // a satellite dish
    // the back garden: lawn, a patio by the house, the fences, a shed or a trampoline, a washing line, shrubs
    { const a = new THREE.Vector3(x0 + 0.05, 0, 0).applyMatrix4(M4), b = new THREE.Vector3(x0 + w - 0.05, 0, -garden).applyMatrix4(M4), t = [0xffffff, 0xeef4e4, 0xf8f4ea][Math.floor(rnd() * 3)];   // the lawn (ground.js: it only rises, so nothing standing on it shows a gap)
      groundPatch(k, { x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z), y: 0.022, step: 0.25, amp: 0.035, bias: 0, seed: 20 + i + Math.round(ox), edge: 0.25, tint: t, tile: 1.4, ...lawn,
        flat: [(() => { const c = new THREE.Vector3(x0, 0, -2.2 - (ext ? 2.6 : 0)).applyMatrix4(M4), d = new THREE.Vector3(x0 + w, 0, 0).applyMatrix4(M4); return { x0: Math.min(c.x, d.x), z0: Math.min(c.z, d.z), x1: Math.max(c.x, d.x), z1: Math.max(c.z, d.z), pad: 0.4 }; })()] }); }   // (flat by the patio and the extension)
    { const pd = Math.min(2.2, garden - 0.1); B(w - 0.1, 0.03, pd, cx, 0.02, -pd / 2 - (ext ? 2.6 : 0), 0xb0a89a); }      // (the patio: no deeper than the garden)
    for (let z = -garden + 0.1; z < -0.3; z += 1.83) { B(0.04, 1.8, 1.8, x0, 0.92, z + 0.9, 0x7a5a3a); if (!(ext && z > -2.65)) B(0.1, 1.9, 0.1, x0, 0.95, z, 0x5a4028); for (let s = 0.1; s < 1.8; s += 0.15) if (!(ext && z + s > -2.6)) B(0.06, 1.75, 0.012, x0 + 0.03, 0.9, z + s, 0x6a4c30); }      // (no posts or pales alongside the extension: the panel's fixed to its wall)
    const r = rnd() + (garden > 4 ? 0 : 1);      // (a shed or a trampoline only in a garden long enough to hold one)
    if (r < 0.45) { const sx = cx + (rnd() - 0.5) * 1.6, sz = -garden + 1.6; B(1.8, 1.9, 1.4, sx, 0.95, sz, [0x5a6a4a, 0x7a5a3a, 0x3a4a5a][Math.floor(rnd() * 3)]); P(new THREE.CylinderGeometry(0.01, 1.3, 0.5, 4, 1), 0x2a2a2a, sx, 2.15, sz, 0, 0); B(0.7, 1.6, 0.03, sx, 0.85, sz - 0.71, 0x4a3a2a); }   // a shed
    else if (r < 0.65) { const tx = cx, tz = -garden * 0.55; P(new THREE.CylinderGeometry(1.6, 1.6, 0.05, 24), 0x111111, tx, 0.75, tz); P(new THREE.TorusGeometry(1.65, 0.05, 6, 24), 0x2a6ad8, tx, 0.77, tz, Math.PI / 2); for (let q = 0; q < 6; q++) B(0.04, 0.75, 0.04, tx + Math.cos(q) * 1.6, 0.37, tz + Math.sin(q) * 1.6, 0x888888); }   // a trampoline
    if (rnd() < 0.5) { B(0.05, 1.9, 0.05, cx - 1.6, 0.95, -garden * 0.4, 0x999999); B(0.05, 1.9, 0.05, cx + 1.6, 0.95, -garden * 0.4, 0x999999); for (let q = 0; q < 5; q++) B(0.64, 0.012, 0.012, cx - 1.28 + q * 0.64, 1.85, -garden * 0.4, 0xdddddd);      // (the line, in a length over each thing pegged on it)
      for (let q = 0; q < 5; q++) { const h = 0.5 + rnd() * 0.3; B(0.4, h, 0.02, cx - 1.2 + q * 0.6, 1.852 - h / 2, -garden * 0.4, [0xffffff, 0x2a4a8a, 0xc83a3a, 0xf2d24a, 0x7aa0c8][q]); } }   // washing out on the line (hung from it)
    for (let q = 0; q < 3; q++) { const bx = x0 + 0.5 + rnd() * (w - 1.0), bz = -0.8 - rnd() * (garden - 1.6); leafyBall(k, ...new THREE.Vector3(bx, 0.45, bz).applyMatrix4(M4).toArray(), 0.4 + rnd() * 0.3, { n: 40, r: 0.12 }); }
    // gutter, downpipe, a stack on the party wall, the pots
    B(w, 0.1, 0.12, cx, eave + 0.02, -0.08, 0x2a2a2a); P(new THREE.CylinderGeometry(0.04, 0.04, eave, 8), 0x2a2a2a, x0 + 0.15, eave / 2, -0.06);
    if (i % 2 === 0) { B(0.55, 1.4, 0.9, x0 + 0.02, eave + rise + 0.5, D / 2, 0x8a4a32); B(0.65, 0.1, 1.0, x0 + 0.02, eave + rise + 1.2, D / 2, 0x6a3a28); for (const dz of [-0.22, 0.22]) P(new THREE.CylinderGeometry(0.09, 0.1, 0.35, 10), 0xb8603a, x0 + 0.02, eave + rise + 1.42, D / 2 + dz); }
  }
  // the roof (both slopes), ridge tiles, the gable ends, chimney at the far end
  for (const sdn of [-1, 1]) { const rl = Math.hypot(D / 2 + 0.35, rise + 0.25), rg = new THREE.PlaneGeometry(L + 0.4, rl), uv = rg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (L + 0.4) / 1.5, uv.getY(q) * rl / 1.5);
    tex(rg, ROOFT, L / 2, eave + rise / 2 - 0.08, D / 2 + sdn * (D / 4 + 0.1), sdn < 0 ? -(Math.PI / 2 + pitch) : -(Math.PI / 2 - pitch)); }
  P(new THREE.CylinderGeometry(0.11, 0.11, L + 0.4, 8), 0x4a2a20, L / 2, eave + rise + 0.03, D / 2, 0, Math.PI / 2);
  for (const ex of [0, L]) { const sh = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise)]); const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(ex - 0.1, eave, D / 2); gg.applyMatrix4(M4); k.parts.push(part(gg, 0x9a5a3e)); }
  // the whole block is solid
  const c = new THREE.Vector3(L / 2, 0, D / 2).applyMatrix4(M4), hx = Math.abs(Math.cos(ry)) * L / 2 + Math.abs(Math.sin(ry)) * D / 2, hz = Math.abs(Math.sin(ry)) * L / 2 + Math.abs(Math.cos(ry)) * D / 2;
  k.blockers.push({ x0: c.x - hx, x1: c.x + hx, z0: c.z - hz, z1: c.z + hz, y1: eave });
}
const texMats = new WeakMap();      // (by the picture itself, never its uuid: two pictures can have the same one if the dice are the same, tests/gamefree, and an old one goes with its picture)
function texMatOf(t) { let m = texMats.get(t); if (!m) { t.wrapS = t.wrapT = THREE.RepeatWrapping; texMats.set(t, m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); } return m; }
let ROOF = null;
function roofTex() {
  if (ROOF && !canvasGone(ROOF)) return ROOF;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6a3a2c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16 % 2) * 12; x < 256 + 24; x += 24) { g.fillStyle = ['#7a4232', '#5e3226', '#86503a', '#6a3a2c', '#704030'][(x * 7 + y * 3) % 5]; g.fillRect(x + 1, y + 1, 22, 13); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + 13, 24, 3); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '90,100,60' : '200,200,180'},0.18)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 2); }   // lichen
  ROOF = new THREE.CanvasTexture(c); ROOF.colorSpace = THREE.SRGBColorSpace; return ROOF;
}

// ---- a tall indoor fig (ficus) in a pot: braided trunks, branches arching out, a dense crown of broad glossy leaves,
// each one a curved oval with a midrib, darker underneath, angled every which way
export function figTree(k, x, z, { h = 2.1, pot = 0x2a2420, rim = 0xc9a24a } = {}) {
  seed = (Math.abs(Math.round(x * 1000 + z * 77)) % 2147483646) + 1;
  const ph = 0.44, pr = 0.24;
  potParts(k, x, z, ph, pr, 1, pot, rim);
  for (let i = 0; i < 7; i++) k.parts.push(part(new THREE.SphereGeometry(0.02, 5, 3), 0x8a8478, [x + Math.cos(i * 2.3) * 0.15, ph - 0.015, z + Math.sin(i * 2.3) * 0.15], [0, 0, 0], [1, 0.5, 1]));   // pebbles on the soil
  k.blockers.push({ x0: x - pr, x1: x + pr, z0: z - pr, z1: z + pr, y1: ph });
  const BARK = 0x7a6a58, seg = (p, q, r0, r1, col = BARK) => { const d = new THREE.Vector3().subVectors(q, p), L = d.length(); const g = new THREE.CylinderGeometry(r1, r0, L, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); k.parts.push(part(g, col, [(p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2])); };
  const LEAF = [0x1f4a1a, 0x2a5a20, 0x346a26, 0x2e6224, 0x3e7a2c, 0x264e1c];
  const leafAt = (p, dir) => {            // a leaf on a short stalk, pointing out and drooping
    const a = Math.atan2(dir.z, dir.x) + (rnd() - 0.5) * 1.6, droop = -0.2 - rnd() * 0.7, len = 0.07 + rnd() * 0.035;
    const tip = new THREE.Vector3(Math.cos(a) * Math.cos(droop), Math.sin(droop), Math.sin(a) * Math.cos(droop));
    const c = p.clone().addScaledVector(tip, len * 0.6 + 0.015);
    const g = new THREE.SphereGeometry(1, 6, 3); g.scale(len, 0.004, len * 0.48);
    const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / len; pos.setY(i, pos.getY(i) - 0.012 * u * u + (Math.abs(pos.getZ(i)) / (len * 0.48)) * 0.006); }   // curl down at the tip, cupped
    g.rotateX((rnd() - 0.5) * 0.9); g.rotateZ(droop); g.rotateY(-a);
    const col = LEAF[Math.floor(rnd() * LEAF.length)];
    k.parts.push(part(g, col, c.toArray()));
    const mr = new THREE.BoxGeometry(len * 1.6, 0.002, 0.003); mr.rotateZ(droop); mr.rotateY(-a); k.parts.push(part(mr, new THREE.Color(col).multiplyScalar(1.5).getHex(), [c.x, c.y + 0.003, c.z]));   // the midrib
  };
  // three trunks twisting round each other
  const tops = [];
  for (let t = 0; t < 3; t++) { let prev = new THREE.Vector3(x + Math.cos(t * 2.1) * 0.03, ph, z + Math.sin(t * 2.1) * 0.03);
    for (let i = 1; i <= 8; i++) { const yy = ph + (h * 0.62) * i / 8, a = t * 2.1 + i * 0.7, q = new THREE.Vector3(x + Math.cos(a) * 0.035, yy, z + Math.sin(a) * 0.035); seg(prev, q, 0.024 - i * 0.0015, 0.023 - i * 0.0016); prev = q; }
    tops.push(prev); }
  // branches: arching out and up from the upper trunks, each splitting into twigs thick with leaves
  const branch = (from, dir, len, depth) => {
    const N = 5; let p = from.clone(); const d = dir.clone().normalize();
    for (let i = 0; i < N; i++) { const q = p.clone().addScaledVector(d, len / N); q.y += (len / N) * (0.25 - i * 0.12); seg(p, q, 0.011 - depth * 0.003 - i * 0.001, 0.01 - depth * 0.003 - i * 0.001);
      const nl = depth === 0 ? 3 : 6; for (let l = 0; l < nl; l++) leafAt(q.clone().lerp(p, rnd()), d);
      if (depth < 1 && i >= 1 && rnd() < 0.7) { const nd = d.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (rnd() - 0.5) * 2.2); nd.y += 0.2 + rnd() * 0.3; branch(q, nd, len * 0.55, depth + 1); }
      p = q; }
    for (let l = 0; l < 10; l++) leafAt(p.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06)), d);   // a tuft at the tip
  };
  for (let b = 0; b < 14; b++) { const t = tops[b % 3], from = new THREE.Vector3(t.x, ph + h * (0.3 + 0.32 * (b / 14)) + rnd() * 0.08, t.z), a = b * 2.39996, up = 0.25 + rnd() * 0.5;
    branch(from, new THREE.Vector3(Math.cos(a), up, Math.sin(a)), 0.32 + rnd() * 0.28, 0); }
  for (const t of tops) branch(t, new THREE.Vector3((rnd() - 0.5) * 0.4, 1, (rnd() - 0.5) * 0.4), 0.38, 0);   // the leaders at the top
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28; leafAt(new THREE.Vector3(x + Math.cos(a) * 0.04, ph + 0.05, z + Math.sin(a) * 0.04), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); }   // a couple of fallen leaves... on the soil
}
