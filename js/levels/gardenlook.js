// LEWIS'S GARDEN: WHAT IT LOOKS LIKE (docs/graphics.md, RACE A MATE's rules brought to the garden). The lawn (a real one's picture, worn and mossy and mown in stripes, with blades stood on it round your feet), everything that
// grows (sprays of real leaves, lit from behind when the sun's on the far side of them, one draw for the lot), and the dark corners under things. All of it's ordinary lit material underneath, so the sun, its shadows, the
// lamps, the rain and the night (weather.js, quality.js) fall on it as they do on everything else. The pictures: assets/garden/look (tools/graphics/garden_look.py)
import * as THREE from 'three';
import { late, breath } from '../breath.js';
import { roomLight, ROOM_PARS, ROOM_MAIN } from './indoorlight.js';
import { vcLambert } from '../geo.js';
const { sin, cos, PI, hypot, min, max, floor, abs, sqrt, atan2 } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LAYER = { lawn: 0, soil: 1, fence: 2, loglap: 3, brick: 4, tiles: 5, bark: 6, concrete: 7 };
// where each plant is in leaves.webp (2048 x 1024; garden_look.py CELLS): left, top, wide, high
const CELL = { willow: [0, 0, 512, 512], hedge: [512, 0, 512, 512], ivy: [1024, 0, 512, 512], clem: [1536, 0, 512, 512], rose: [0, 512, 512, 512], strand: [512, 512, 128, 512], strand2: [640, 512, 128, 512], fir: [768, 512, 256, 512], shrub: [1024, 512, 512, 512], bloom: [1536, 512, 512, 256], grass: [1536, 768, 384, 256], fern: [1920, 768, 128, 256] };
const UVS = Object.fromEntries(Object.entries(CELL).map(([k, [x, y, w, h]]) => [k, [(x + 3) / 2048, (y + h - 3) / 1024, (x + w - 3) / 2048, (y + 3) / 1024]]));

// ---------------------------------------------------------------- the pictures: asked for as soon as the garden's picked
const bmp = async (n) => { const r = await fetch(new URL('../../assets/garden/look/' + n, import.meta.url)); if (!r.ok) throw new Error(n + ' ' + r.status); return r.blob(); }, open = (b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });      // (fetched early, unpacked only when wanted, one at a time)
let asked = null; export const askGardenLook = () => asked || (asked = Promise.all([bmp('ground.webp'), bmp('leaves.webp')]).catch(e => { asked = null; throw e; }));      // (kept: the files as they came, let go of as they're unpacked)
async function pictures() {
  const [gb, lb] = await askGardenLook(), g = await open(gb); asked = null;
  const n = g.height / 512, px = new Uint8Array(512 * 512 * 4 * n), cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < n; i++) { c.clearRect(0, 0, 512, 512); c.drawImage(g, 0, i * 512, 512, 512, 0, 0, 512, 512); px.set(c.getImageData(0, 0, 512, 512).data, i * 512 * 512 * 4); if (late()) await breath(); } cv.width = cv.height = 1; g.close();
  const A = new THREE.DataArrayTexture(px, 512, 512, n); A.colorSpace = THREE.SRGBColorSpace; A.wrapS = A.wrapT = THREE.RepeatWrapping; A.minFilter = THREE.LinearMipmapLinearFilter; A.magFilter = THREE.LinearFilter; A.generateMipmaps = true; A.anisotropy = 4; A.needsUpdate = true; A.onUpdate = () => { A.image.data = null; A.source.dataReady = false; };      // (once it's on the chip the spare copy goes)
  const l = await open(lb), L = new THREE.Texture(l); L.flipY = false; L.colorSpace = THREE.SRGBColorSpace; L.generateMipmaps = true; L.minFilter = THREE.LinearMipmapLinearFilter; L.anisotropy = 4; L.needsUpdate = true; L.onUpdate = () => { L.source.data = { width: l.width, height: l.height }; L.source.dataReady = false; L.onUpdate = null; l.close(); }; return { A, L };
}

// ---------------------------------------------------------------- what every one of them shares: the sun through thin things. (three.js's own way of adding up one light, told about the back of a leaf)
const THIN = (wrap, thru) => `
#undef RE_Direct
void gdDirect(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
  float d = clamp((dot(geometryNormal, directLight.direction) + ${wrap.toFixed(2)}) / ${(1 + wrap).toFixed(2)}, 0.0, 1.0), t = pow(max(0.0, dot(-geometryViewDir, directLight.direction)), 2.5);
  vec3 c = material.diffuseColor, g = c * vec3(0.92, 1.30, 0.58);      // (light that's come through a leaf is yellower than light off the top of it)
  reflectedLight.directDiffuse += directLight.color * (c * d * gdDeep + g * (0.16 + ${thru.toFixed(2)} * t) * gdThin) * RECIPROCAL_PI * material.specularStrength;
}
#define RE_Direct gdDirect`;
const GROUND = `precision highp sampler2DArray; uniform sampler2DArray uGnd; uniform sampler2D uLawn; uniform vec4 uBox;
float gH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float gN(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(gH(i), gH(i + vec2(1, 0)), u.x), mix(gH(i + vec2(0, 1)), gH(i + 1.0), u.x), u.y); }
vec2 gUV(vec2 w) { return (w - uBox.xy) * uBox.zw; }`;
// (what colour the lawn is at a spot: big soft patches, moss and straw, stripes off the mower, bare and muddy where people walk. Both the ground and the blades on it ask this, so they're never two different greens)
const LAWN = `vec3 gTone(vec2 w, vec4 m, out float bare) { float a = gN(w * 0.33 + 4.7), b = gN(w * 1.15 + 9.1), c = gN(w * 3.1);
  vec3 k = mix(vec3(0.90, 0.95, 0.86), vec3(1.00, 1.16, 0.74), smoothstep(0.30, 0.80, a * 0.6 + b * 0.4)); k = mix(k, vec3(0.60, 0.92, 0.42), smoothstep(0.62, 0.80, b * 0.55 + c * 0.45) * 0.55);      // (cool and lush, warm and dry; moss)
  float s = sin(w.x * 5.6 + (a - 0.5) * 0.5); k *= 1.0 + 0.085 * smoothstep(-0.35, 0.35, s) - 0.04;      // (the mower went up and down it)
  bare = smoothstep(0.34, 0.80, m.b + (c - 0.5) * 0.45 + (b - 0.5) * 0.25); return mix(k, vec3(1.15, 1.02, 0.86), 0.4 * smoothstep(0.08, 0.45, m.b)) * vec3(0.52, 0.80, 0.56); }`;
const U = () => ({ uGnd: { value: null }, uLawn: { value: null }, uBox: { value: new THREE.Vector4() }, uEye: { value: new THREE.Vector4() }, uT: { value: 0 } });

// the lawn itself
function lawnMaterial(u) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: false }); m.name = 'garden lawn'; m.userData.flat = true; m.userData.wxSway = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND + LAWN + '\nfloat gdH = 0.0, gdAO = 1.0;').replace('#include <map_fragment>', `{ vec2 w = vWxPos.xz; vec4 m = texture2D(uLawn, gUV(w)); float bare; vec3 k = gTone(w, m, bare);
      vec4 g1 = texture(uGnd, vec3(w * 0.62, 0.0)), g2 = texture(uGnd, vec3(vec2(-w.y, w.x) * 0.29 + 0.37, 0.0)), so = texture(uGnd, vec3(w.yx * 0.9, 1.0)); vec3 c = mix(g1.rgb, g2.rgb, 0.45); c = mix(c, vec3(dot(c, vec3(0.35, 0.5, 0.15))), 0.14) * k * 1.95; float h = mix(g1.a, g2.a, 0.4);
      float e = smoothstep(0.35, 0.65, bare + (0.75 - h) * 0.7 * bare); c = mix(c, so.rgb * vec3(1.35, 1.22, 1.05), e * 0.66); gdH = mix(h * 0.016, so.a * 0.022, e); gdAO = m.a; diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1) * faceDirection, k = 1.0 - smoothstep(5.0, 16.0, vViewPosition.z); vec2 dh = vec2(dFdx(gdH), dFdy(gdH)) * k; if (abs(det) > 0.0) normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(1.0, gdAO, 0.6);'); };
  m.customProgramCacheKey = () => 'gd-lawn-2'; return m;
}
// ...and the blades on it: one patch of them that goes along with you (each one always grows at the same spot), none on a path or under a bench, short where it's trodden
const PATCH = 11, TUFTS = 8200, BLADES = 9;
function bladeMesh(u) {
  const g = new THREE.InstancedBufferGeometry(); let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, P = [], B = [], N = [];
  for (let i = 0; i < BLADES; i++) { const a = r() * TAU, q = sqrt(r()) * 0.062, h = 0.55 + r() * 0.6, l = (r() - 0.3) * 0.5, f = r() * TAU, w = 0.0038 + r() * 0.0026; for (const s of [-1, 1, 0]) { P.push(cos(a) * q, s ? 0 : 1, sin(a) * q); B.push(s * w, h, l, f); N.push(0, 1, 0); } }
  const O = new Float32Array(TUFTS * 4); for (let i = 0; i < TUFTS; i++) O.set([r() * PATCH, r() * PATCH, r(), r()], i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = TUFTS; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.name = 'garden blades'; m.userData.flat = true; m.userData.wxSway = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GROUND + LAWN + '\nattribute vec4 aB, aO; uniform vec4 uEye; uniform float uT; varying vec3 vGc; varying float vGt;')
      .replace('#include <beginnormal_vertex>', `vec2 gO = uEye.xy + uEye.zw * 3.9, gW = gO + mod(aO.xy - gO + ${(PATCH / 2).toFixed(2)}, ${PATCH.toFixed(1)}) - ${(PATCH / 2).toFixed(2)}; float gA = aO.z * 6.2831853, gD = distance(gW, uEye.xy); gW += mat2(cos(gA), sin(gA), -sin(gA), cos(gA)) * position.xz; vec4 gM = textureLod(uLawn, gUV(gW), 0.0); float gBare; vec3 gK = gTone(gW, gM, gBare);
        float gE = max(abs(gW.x - gO.x), abs(gW.y - gO.y)), gS = smoothstep(0.25, 0.5, gM.g) * (1.0 - 0.75 * gBare) * (1.0 - smoothstep(5.6, 8.6, gD)) * (1.0 - smoothstep(4.6, 5.3, gE)); gS *= (0.72 + 0.56 * gN(gW * 2.3)) * (1.0 + 1.5 * smoothstep(0.62, 1.0, gM.g));
        float gF = aB.w + gA; vec2 gV = vec2(cos(gF), sin(gF)), gL = vec2(-gV.y, gV.x); vec3 objectNormal = normalize(vec3(gL.x * 0.45, 1.0, gL.y * 0.45));`)
      .replace('#include <begin_vertex>', `float gHt = aB.y * 0.064 * gS; vec2 gQ = gW + gV * aB.x * (1.0 + gD * 0.42) + gL * (aB.z * gHt * position.y) + vec2(sin(uT * 1.7 + gW.x * 1.9 + gW.y), cos(uT * 1.3 + gW.y * 2.3)) * 0.0045 * position.y; vec3 transformed = vec3(gQ.x, (gM.r - 0.5) * 0.25 + 0.002 + gHt * position.y, gQ.y); if (gS < 0.06) transformed = vec3(0.0, -50.0, 0.0);
        vGt = position.y; vec3 gC = mix(textureLod(uGnd, vec3(gW * 0.62, 0.0), 3.0).rgb, textureLod(uGnd, vec3(vec2(-gW.y, gW.x) * 0.29 + 0.37, 0.0), 3.0).rgb, 0.45); gC = mix(gC, vec3(dot(gC, vec3(0.35, 0.5, 0.15))), 0.14); vGc = gC * gK * (1.75 + 0.6 * aO.w) * mix(0.55, 1.35, position.y); vGc = mix(vGc, vGc * vec3(1.10, 1.08, 0.86), step(0.86, fract(aO.w * 7.3 + aB.w))); vGc *= mix(1.0, gM.a, 0.4);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGc; varying float vGt; float gdDeep = 1.0, gdThin = 1.0;').replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + THIN(0.35, 1.1)).replace('#include <map_fragment>', 'diffuseColor.rgb = vGc; gdThin = vGt;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'gd-blades-2';
  const q = new THREE.Mesh(g, m); q.name = 'garden blades'; q.frustumCulled = false; q.raycast = () => {}; q.userData.foliage = true; q.userData.noCast = true; q.castShadow = false; q.receiveShadow = true; const f = new THREE.Vector3();
  q.onBeforeRender = (R, sc, cam) => { const e = cam.matrixWorld.elements; f.set(-e[8], 0, -e[10]); if (abs(e[9]) > 0.95) f.set(-e[4], 0, -e[6]); f.normalize(); u.uEye.value.set(e[12], e[14], f.x, f.z); m.uniformsNeedUpdate = true; }; return q;
}

// ---------------------------------------------------------------- what grows: cards cut out of the sheet of leaves. Each says which way the whole plant faces there (so a bush is round, not a pile of paper) and how deep in it it is (dark in the middle)
export class Plants {
  constructor(seed = 9) { let s = seed * 1013 + 7; this.r = () => (s = (s * 16807) % 2147483647) / 2147483647; this.P = []; this.N = []; this.U = []; this.C = []; this.S = []; this.I = []; this.n = 0; }
  // a card: foot (the middle of its bottom edge), up (which way it grows), out (which way the plant faces there), twist round its own stalk
  card(cell, fx, fy, fz, ux, uy, uz, w, h, { out = null, twist = this.r() * TAU, deep = 1, tone = 1, tint = null, sway = 1, bend = 0.55 } = {}) {
    const ul = hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; let ax = abs(uy) < 0.9 ? [0, 1, 0] : [1, 0, 0], rx = ax[1] * uz - ax[2] * uy, ry = ax[2] * ux - ax[0] * uz, rz = ax[0] * uy - ax[1] * ux, rl = hypot(rx, ry, rz); rx /= rl; ry /= rl; rz /= rl;
    const fx2 = ry * uz - rz * uy, fy2 = rz * ux - rx * uz, fz2 = rx * uy - ry * ux, c = cos(twist), s = sin(twist), sx = rx * c + fx2 * s, sy = ry * c + fy2 * s, sz = rz * c + fz2 * s;
    const [u0, v0, u1, v1] = UVS[cell], o = out || [ux, uy, uz], flip = this.r() < 0.5, k = tone * (0.86 + this.r() * 0.28), T = tint || [1, 1, 1], i0 = this.n;
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { this.P.push(fx + sx * a * w + ux * b * h, fy + sy * a * w + uy * b * h, fz + sz * a * w + uz * b * h);
      let nx = o[0] + (sx * a * 2 + ux * (b - 0.5)) * bend, ny = o[1] + (sy * a * 2 + uy * (b - 0.5)) * bend, nz = o[2] + (sz * a * 2 + uz * (b - 0.5)) * bend; const nl = hypot(nx, ny, nz) || 1; this.N.push(nx / nl * 127, ny / nl * 127, nz / nl * 127, 0);
      this.U.push((a < 0) === flip ? u1 : u0, b ? v1 : v0); this.C.push(min(255, 180 * k * T[0]), min(255, 180 * k * T[1]), min(255, 180 * k * T[2]), 255); this.S.push(clamp(deep * (b ? 1 : 0.62)) * 255, clamp(sway * (b ? 1 : 0.35)) * 255, 0, 0); }
    this.n += 4; this.I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  // flat against something (a fence, a trellis): the middle of it, which way it faces
  flat(cell, x, y, z, nx, nz, w, h, o = {}) { const t = o.roll ?? (this.r() - 0.5) * 1.2, tx = -nz, tz = nx, ux = tx * sin(t), uy = cos(t), uz = tz * sin(t); const i = this.P.length, k = this.N.length; this.card(cell, x - ux * h / 2, y - uy * h / 2, z - uz * h / 2, ux, uy, uz, w, h, { ...o, twist: 0, out: [nx * 0.8, 0.45, nz * 0.8] });
    void k; const P = this.P, ax = tx * cos(t), ay = -sin(t), az = tz * cos(t), L = o.lift ?? 0.05; for (const [j, a, b] of [[0, -0.5, 0], [1, 0.5, 0], [2, 0.5, 1], [3, -0.5, 1]]) { const e = this.r() * L; P[i + j * 3] = x + ax * a * w + ux * (b - 0.5) * h + nx * e; P[i + j * 3 + 1] = y + ay * a * w + uy * (b - 0.5) * h; P[i + j * 3 + 2] = z + az * a * w + uz * (b - 0.5) * h + nz * e; } }
  // a bush from the ground: boughs out of one spot, leaning all ways (squash: how far it may lean towards -x / +x, -z / +z)
  bush(cell, x, y, z, R, H, n = 9, { lean = [1, 1, 1, 1], tone = 1, tint = null, wide = 1.15 } = {}) { const r = this.r; for (let i = 0; i < n; i++) { const a = (i + r() * 0.7) / n * TAU, c = cos(a), s = sin(a), l = (0.15 + 0.75 * r()) * R / H, dx = c * l * (c < 0 ? lean[0] : lean[1]), dz = s * l * (s < 0 ? lean[2] : lean[3]), h = H * (0.72 + r() * 0.34);
    this.card(cell, x + c * R * 0.12, y - 0.03, z + s * R * 0.12, dx, 1, dz, h * wide * (cell === 'bloom' ? 1.5 : cell === 'fern' ? 0.5 : 1), h, { out: [c * 0.8, 0.75, s * 0.8], deep: 0.95, tone, tint, sway: 0.5 }); } }
  // a clipped hedge: sprays all over the faces of a box, the top brightest
  hedge(x0, z0, x1, z1, y0, y1, { n = 0, cell = 'hedge', s = 0.5, tone = 1, sides = [1, 1, 1, 1] } = {}) { const r = this.r, w = x1 - x0, d = z1 - z0, h = y1 - y0, F = [[sides[0] * d * h, [-1, 0, 0]], [sides[1] * d * h, [1, 0, 0]], [sides[2] * w * h, [0, 0, -1]], [sides[3] * w * h, [0, 0, 1]], [w * d, [0, 1, 0]]];
    for (const [A, q] of F) { const m = n || Math.ceil(A / (s * s) * 2.6); for (let i = 0; i < (A ? m : 0); i++) { const x = q[0] ? (q[0] < 0 ? x0 : x1) : x0 + r() * w, y = q[1] ? y1 : y0 + r() * h, z = q[2] ? (q[2] < 0 ? z0 : z1) : z0 + r() * d, l = [q[0] * 0.55 + (r() - 0.5) * 0.9, q[1] * 0.3 + 0.55 + r() * 0.35, q[2] * 0.55 + (r() - 0.5) * 0.9], k = s * (0.75 + r() * 0.5), L = hypot(...l);
      this.card(cell, x - l[0] / L * k * 0.8, y - l[1] / L * k * 0.8, z - l[2] / L * k * 0.8, ...l, k * 1.1, k, { out: [q[0], q[1] + 0.35, q[2]], deep: 0.45 + 0.55 * (q[1] ? 1 : (y - y0) / h), tone, sway: 0.35 }); } } }
  // a round crown: boughs from inside it out, thickest at the top
  crown(cell, cx, cy, cz, rx, ry, rz, n, s, { tone = 1, tint = null, low = -0.55, droop = 0.15 } = {}) { const r = this.r; for (let i = 0; i < n; i++) { const u = low + (1 - low) * (i + r()) / n, a = i * 2.39996 + r() * 0.6, q = sqrt(max(0, 1 - u * u)), d = 0.50 + 0.42 * r(), nx = cos(a) * q, nz = sin(a) * q, h = s * (0.75 + r() * 0.5);
    this.card(cell, cx + nx * rx * d, cy + u * ry * d, cz + nz * rz * d, nx + (r() - 0.5) * 0.7, u + 0.25 - droop + (r() - 0.5) * 0.6, nz + (r() - 0.5) * 0.7, h * 1.1, h, { out: [nx, u * 0.9 + 0.35, nz], deep: clamp(0.25 + d * 0.55 + u * 0.3), tone: tone * (0.9 + 0.12 * u), tint }); } }
  // a little shrub on a stem or in a pot, and a clipped cone of box
  ball(x, y, z, R) { this.crown('hedge', x, y, z, R, R, R, Math.ceil(18 + R * 70), R * 0.95, { low: -0.85, tone: 1.1 }); }
  cone(x, y, z, R, H) { const r = this.r; for (let i = 0; i < 46; i++) { const t = (i + r()) / 46, q = R * (1 - t) ** 0.9 * 0.62, a = i * 2.39996, c = cos(a), s = sin(a), h = 0.19 + 0.10 * (1 - t); this.card('hedge', x + c * q, y + t * H * 0.86, z + s * q, c * 0.75, 0.9, s * 0.75, h * 1.1, h, { out: [c * 0.9, 0.45, s * 0.9], deep: 0.75 + 0.25 * t, tone: 1.1, sway: 0.2 }); } }
  // a fir: boughs round the trunk in layers, each lying out and hanging at its end
  fir(x, y, z, H, R, { tone = 1 } = {}) { const r = this.r, L = Math.ceil(H / 0.42); for (let i = 0; i < L; i++) { const t = i / (L - 1), q = R * (1 - t) ** 0.85 + 0.15, n = Math.round(6 + 4 * (1 - t)), a0 = r() * TAU; for (let j = 0; j < n; j++) { const a = a0 + j / n * TAU + (r() - 0.5) * 0.3, c = cos(a), s = sin(a), h = q * (0.85 + r() * 0.3) + 0.12; for (const tw of [0.25, -0.5]) this.card('fir', x, y + H * (0.07 + 0.90 * t), z, c, 0.10 + 0.75 * t - 0.32 * (1 - t) * (0.6 + r() * 0.6), s, h * 0.62, h, { twist: PI / 2 * (r() < 0.5 ? 1 : -1) + tw, out: [c * 0.55, 0.8, s * 0.55], deep: 0.8, tone, sway: 0.4 }); } }
    this.card('fir', x, y + H * 0.88, z, 0, 1, 0, 0.5, H * 0.16, { deep: 1, tone }); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.N), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(new Uint8Array(this.S), 4, true)); g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
// where it all goes. The left fence's border, back to front: climbers on the boards (with gaps, so the old wood shows), shrubs, then ferns and low flowers, never more than a foot and a half out. The trellis. Over the fences:
// hedges, firs and big trees, so there's a garden behind every fence and not a row of bare walls
export function growGarden(P, { x0, x1, z0, F, TZ, PZ }) {
  const r = P.r, FX = x0 + 0.06, pick = (...a) => a[floor(r() * a.length)];
  for (const [a, b] of [[F(-16.3), -2.95], [-1.85, 1.25]]) {
    let run = 0, kind = 'ivy'; for (let z = a + 0.25; z < b - 0.15; z += 0.24 + r() * 0.10) { if (run-- <= 0) { run = 3 + r() * 7; kind = pick('ivy', 'ivy', 'rose', 'none', 'ivy', 'clem', 'none'); } if (kind === 'none') continue; const top = 0.7 + 1.15 * sm(0.2, 0.8, 0.5 + 0.5 * sin(z * 1.7 + 2) * (0.6 + 0.4 * sin(z * 4.1)));
      for (let y = 0.28; y < top; y += 0.30 + r() * 0.1) P.flat(r() < 0.25 ? 'ivy' : kind, FX + 0.02 + r() * 0.05, min(y, 1.62), z + (r() - 0.5) * 0.2, 1, 0, 0.58 + r() * 0.2, 0.58 + r() * 0.2, { deep: 0.45 + 0.4 * y / 1.8 + r() * 0.2, lift: 0.14, roll: (r() - 0.5) * 1.6 }); }
    for (let z = a + 0.3; z < b - 0.2; z += 0.42 + r() * 0.5) { const t = r(), H = 0.45 + r() * 0.55, c = t < 0.34 ? 'hedge' : t < 0.62 ? 'shrub' : 'bloom'; P.bush(c, FX + 0.13, 0.05, z, 0.34, c === 'bloom' ? H * 0.75 : H, 8, { lean: [0.1, 0.55, 0.9, 0.9], tone: 0.85 + r() * 0.3, tint: c === 'hedge' ? pick([1, 1, 1], [1.15, 1.05, 0.85], [0.85, 1, 1]) : null }); }
    for (let z = a + 0.15; z < b - 0.1; z += 0.28 + r() * 0.5) { const t = r(); if (t < 0.36) P.bush('fern', FX + 0.2, 0.05, z, 0.3, 0.30 + r() * 0.16, 8, { lean: [0.5, 1.3, 1.5, 1.5] }); else if (t < 0.7) for (let i = 0; i < 2; i++) P.card('grass', FX + 0.22 + r() * 0.06, 0.03, z + r() * 0.1, 0.15, 1, (r() - 0.5) * 0.3, 0.36, 0.22 + r() * 0.1, { out: [0.3, 1, 0], deep: 1, sway: 0.5 }); else P.bush('bloom', FX + 0.22, 0.05, z, 0.25, 0.26 + r() * 0.1, 6, { lean: [0.4, 0.8, 1, 1], tint: pick([1, 1, 1], [1.1, 0.95, 1.15]) }); }
  }
  // the trellis halfway down, and the panel off it across the lawn: clematis and roses both sides, thick at the top, shrubs at the foot
  for (let i = 0; i < 20; i++) P.flat(i % 3 ? 'clem' : 'rose', x0 + 0.20 + r() * 0.03, 0.75 + r() * 1.35, TZ + 0.1 + r() * (PZ - TZ - 0.2), 1, 0, 0.55 + r() * 0.2, 0.55 + r() * 0.2, { deep: 0.6 + r() * 0.4, lift: 0.1 });
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; P.flat(i % 3 ? 'clem' : 'rose', x0 + 0.38 + r() * 1.6, 0.7 + (r() ** 0.7) * 1.45, PZ + s * (0.05 + r() * 0.03), 0, s, 0.5 + r() * 0.22, 0.5 + r() * 0.22, { deep: 0.6 + r() * 0.4, lift: 0.08 }); }
  for (let x = x0 + 0.45; x < x0 + 2.0; x += 0.42 + r() * 0.2) for (const s of [-1, 1]) P.bush(pick('shrub', 'bloom', 'fern', 'hedge'), x, 0, PZ + s * 0.16, 0.26, 0.38 + r() * 0.3, 7, { lean: [1, 1, s < 0 ? 0.8 : 0.1, s < 0 ? 0.1 : 0.8] });
  for (let i = 0; i < 26; i++) { const z = -7.4 + r() * 1.6, y = 0.35 + r() * (2.0 - (z + 7.4) * 0.9); P.flat('ivy', 1.97, y, z, -1, 0, 0.5 + r() * 0.25, 0.5 + r() * 0.25, { deep: 0.5 + r() * 0.5, lift: 0.07 }); }      // (ivy up the back corner of the garage)
  // over the fences
  P.hedge(x0 - 1.15, -8.2, x0 - 0.35, 1.4, 1.2, 2.25, { s: 0.55, sides: [0, 1, 1, 1] }); P.hedge(-4.2, z0 - 1.3, 5.6, z0 - 0.4, 1.2, 2.35, { s: 0.6, sides: [1, 1, 0, 1], tone: 0.92 });      // (none on the right, nor a tree: that's where the evening sun comes over)
  for (const [x, z, H, R, t] of [[-9.6, F(-18.6), 7.6, 1.9, 0.9], [3.4, F(-20.4), 9.2, 2.2, 0.85], [4.9, F(-21.6), 7.4, 1.8, 0.95], [9.6, -2.2, 7.0, 1.7, 1]]) P.fir(x, -0.05, z, H, R, { tone: t });
  for (const [x, y, z, a, b, c, n, s, kind, tint] of [[-3.2, 4.6, F(-20.2), 2.2, 2.0, 2.0, 420, 0.8, 'shrub', [1.05, 1.02, 0.8]], [-9.3, 4.0, -5.0, 1.8, 1.8, 2.0, 360, 0.8, 'hedge', [0.95, 1, 0.9]]]) P.crown(kind, x, y, z, a, b, c, n, s, { tint, low: -0.8 });
}
// the willow: boughs arching out of the crown and hanging, and the long strings of leaves under it (kept up off people's heads, and off the cabin's roof)
export function willow(P, C, tips, floorAt) { const r = P.r, RX = 2.2, RY = 1.25, RZ = 2.6, tint = [1.12, 1.1, 0.82];
  P.crown('willow', C.x, C.y, C.z, RX, RY, RZ, 330, 1.15, { tint, low: -0.25, droop: 0.5 }); for (const t of tips) for (let j = 0; j < 2; j++) { const a = r() * TAU; P.card('willow', t.x, t.y - 0.1, t.z, cos(a), 0.5, sin(a), 0.95, 0.95, { out: [cos(a) * 0.5, 0.8, sin(a) * 0.5], deep: 0.55, tint }); }
  for (let i = 0; i < 300; i++) { const a = r() * TAU, q = sqrt(r()) * 1.04, x = C.x + cos(a) * RX * q, z = C.z + sin(a) * RZ * q, top = C.y - RY * sqrt(max(0, 1 - q * q)) * 0.5 + 0.35, len = min(top - floorAt(x, z), 1.3 + r() * 2.0); if (len < 0.5) continue; P.card(i & 1 ? 'strand' : 'strand2', x, top - len, z, (r() - 0.5) * 0.06, 1, (r() - 0.5) * 0.06, 0.24 + len * 0.05, len, { out: [cos(a) * 0.7, 0.55, sin(a) * 0.7], deep: 0.45 + 0.55 * q, tint, sway: 0.9 }); }
}
const CUT = '\n{ vec2 z = fwidth(vMapUv) * vec2(2048.0, 1024.0); diffuseColor.a *= 1.0 + max(0.0, log2(max(z.x, z.y))) * 0.25; }';      // (a leaf far away keeps its size: an averaged picture of leaves and gaps would thin to nothing)
function leafMaterial(u, tex) {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true }); m.name = 'garden leaves'; m.userData.flat = true; m.userData.wxSway = true;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; uniform float uT; varying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = aS.x; { float t = uT * 1.2 + position.x * 0.5 + position.z * 0.4; transformed.xz += vec2(sin(t), cos(t * 0.83 + 1.7)) * 0.022 * aS.y + vec2(sin(t * 3.1 + position.y * 2.3), 0.0) * 0.007 * aS.y; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep; float gdDeep = 1.0, gdThin = 1.0;').replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + THIN(0.30, 2.1)).replace('#include <map_fragment>', '#include <map_fragment>' + CUT).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.42; gdDeep = mix(0.55, 1.0, vDeep); gdThin = smoothstep(0.15, 0.85, vDeep);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(0.50, 1.18, vDeep);'); };
  m.customProgramCacheKey = () => 'gd-leaves-1';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide }); d.userData.wxSway = true; m.userData.depth = d; return m;
}

// ---------------------------------------------------------------- what the lawn knows about itself, a spot every 9 cm: how high it is, whether anything grows there, how trodden it is, and how much of the sky it can see past what's stood round it
// ---------------------------------------------------------------- what things outside are made of: the level's own shapes and colours (surface.js), with a real piece of it laid over them: old boards, brick, tiles, paving
import { surfMat } from './surface.js';
const WALL_UV = `vec3 gAn = abs(normalize(cross(dFdx(vWxPos), dFdy(vWxPos)))); float gAlong = gAn.x > gAn.z ? vWxPos.z : vWxPos.x;`;
function outside(u, room) {
  const m = surfMat.clone(); m.name = 'garden surface'; m.uniforms = { ...u, ...room.u }; m.userData.flat = true; const was = surfMat.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was(s, r); Object.assign(s.uniforms, u, room.u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND).replace(/void main\(\)\s*\{/, (x) => ROOM_PARS + '\n' + x).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + ROOM_MAIN('rsGl')).replace('#include <normal_fragment_maps>', `{ vec3 w = vWxPos; float out1 = max(step(w.z, 1.99), max(step(6.6, abs(w.x)), step(12.02, w.z))) * step(0.5, rsK); ${WALL_UV} vec2 gDn = vec2(gAlong, w.y); bool flatTop = gAn.y > 0.75;
      if (out1 > 0.5 && rsK < 1.5) {      // wood: one board's worth of an old fence, the way the grain runs; worn silver where the weather gets at it
        vec3 g = normalize(vec3(vSurf.z, sqrt(max(0.0, 1.0 - dot(vSurf.zw, vSurf.zw))), vSurf.w)); vec3 cr = normalize(cross(g, abs(dot(g, normalize(cross(dFdx(w), dFdy(w))))) > 0.9 ? vec3(0.37, 0.61, 0.70) : normalize(cross(dFdx(w), dFdy(w))))); float a = dot(w, cr), t = dot(w, g), id = floor(a / 0.084);
        vec4 x = texture(uGnd, vec3(0.012 + 0.176 * abs(fract(a / 0.352) * 2.0 - 1.0) + 0.2 * mod(floor(gH(vec2(floor(a / 0.352), 3.1)) * 5.0), 5.0), t * 0.85 + gH(vec2(floor(a / 0.352), 7.7)), 2.0)); vec3 q = x.rgb / vec3(0.135, 0.118, 0.095);
        float wear = smoothstep(0.35, 0.85, gN(vec2(gAlong * 0.9, w.y * 1.4)) * 0.7 + x.a * 0.3) * 0.30; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.185, 0.16), wear) * mix(vec3(1.0), q, 0.85); rsH += x.a * 0.0016; rsGl *= 0.6;
      } else if (out1 > 0.5 && rsK > 6.5) { vec3 c0 = diffuseColor.rgb; float red = smoothstep(1.7, 2.4, c0.r / max(c0.b, 0.001));
        if (red > 0.5 && !flatTop && gAn.y < 0.2) { vec4 x = texture(uGnd, vec3(gDn / 1.03, 4.0)); diffuseColor.rgb = mix(c0, vec3(0.20, 0.085, 0.055), 0.35) * x.rgb / vec3(0.155, 0.072, 0.052); rsH += x.a * 0.004; }      // (brick: the neighbours')
        else if (w.y > 4.0 && gAn.y > 0.2) { vec4 x = texture(uGnd, vec3(w.x * 0.62, length(w.yz - vec2(4.0, 0.0)) * 0.62, 5.0)); float l = dot(x.rgb, vec3(0.3, 0.5, 0.2)); diffuseColor.rgb = c0 * mix(vec3(l / 0.085), x.rgb / vec3(0.12, 0.085, 0.075), 0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2))), 0.45) * 0.55; rsH += x.a * 0.006; }      // (their roofs)
        else if (w.y < 3.0) { vec2 f = (flatTop ? w.xz : gDn) * 1.5; vec4 x = texture(uGnd, vec3(0.02 + 0.29 * abs(fract(f.x / 0.58) * 2.0 - 1.0), 0.015 + 0.135 * abs(fract(f.y / 0.27) * 2.0 - 1.0), 7.0)), y = texture(uGnd, vec3((flatTop ? w.xz : gDn) * 0.45, 1.0)); diffuseColor.rgb = c0 * mix(1.0, dot(x.rgb, vec3(0.33)) / 0.22, 0.30) * mix(vec3(1.0), y.rgb / vec3(0.075, 0.055, 0.04), 0.28 * smoothstep(0.4, 0.75, gN(w.xz * 0.8 + w.y))); }      // (concrete, stone: grime in patches)
      } if (out1 > 0.5) diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.040, 0.041, 0.045)); }      // (nothing outdoors is blacker than black paint)
      #include <normal_fragment_maps>`); };
  m.customProgramCacheKey = () => surfMat.customProgramCacheKey() + '|gd-2'; return m;
}
// a wall with its own picture (the cabin's logs, the house's brick): that picture's place taken by a real one, its colour kept
function skin(mat, u, layer, size, tint, mean, bump) {
  const m = mat.clone(); m.name = 'garden skin ' + layer; m.uniforms = u; m.userData.flat = true; m.map = m.bumpMap = null;      /* (its own picture's never sent) */ m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GROUND + '\nfloat gdB = 0.0;').replace('#include <map_fragment>', `{ ${WALL_UV} vec4 x = texture(uGnd, vec3(vec2(gAlong, vWxPos.y) / ${size.toFixed(3)}, ${layer}.0)); float n = gN(vec2(gAlong * 0.7, vWxPos.y * 0.9)); diffuseColor.rgb = vec3(${tint.join()}) * x.rgb / vec3(${mean.join()}) * (0.82 + 0.36 * n) * (0.72 + 0.28 * smoothstep(0.0, 0.5, vWxPos.y)); gdB = x.a * ${bump}; }`).replace('#include <color_fragment>', '')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1) * faceDirection; vec2 dh = vec2(dFdx(gdB), dFdy(gdB)); if (abs(det) > 0.0) normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }'); };
  m.customProgramCacheKey = () => ['gd-skin', layer, size, tint, mean, bump].join(); return m;
}
export const SKINS = { logs: [3, 1.9, [0.17, 0.058, 0.026], [0.082, 0.044, 0.028], '0.010'], brick: [4, 1.03, [0.19, 0.082, 0.055], [0.155, 0.072, 0.052], '0.004'] };

async function lawnMap({ x0, z0, x1, z1, at, grows, worn: W0, tall }) {
  const worn = new Float32Array(W0.flatMap(([a, b, r]) => [a, b, r * 1.25])), nw = worn.length;
  const S = 0.09, nx = Math.ceil((x1 - x0) / S), nz = Math.ceil((z1 - z0) / S), px = new Uint8Array(nx * nz * 4), A = new Float32Array(nx * nz).fill(1), low = tall.filter(b => b.y0 < 0.12);      // (low: what a mower has to go round: the grass is long right up against it)
  for (const b of tall) { const h = b.y1 - b.y0; if (h < 0.08) continue; const R = min(1.5, 0.12 + h * 0.75), i0 = max(0, floor((b.x0 - R - x0) / S)), i1 = min(nx - 1, floor((b.x1 + R - x0) / S)), j0 = max(0, floor((b.z0 - R - z0) / S)), j1 = min(nz - 1, floor((b.z1 + R - z0) / S)), k = min(0.62, 0.22 + h * 0.3) * (b.y0 > 0.25 ? 0.75 : 1); if (late()) await breath();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, d = hypot(max(b.x0 - x, 0, x - b.x1), max(b.z0 - z, 0, z - b.z1)) / R; if (d < 1) A[j * nx + i] *= 1 - k * (1 - d) * (1 - d); } }
  for (let j = 0; j < nz; j++) { if (late()) await breath(); for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * S, z = z0 + (j + 0.5) * S, q = (j * nx + i) * 4; let w = 0; for (let n = 0; n < nw; n += 3) { const a = x - worn[n], b = z - worn[n + 1], r = worn[n + 2], d = (a * a + b * b) / (r * r); if (d < 1 && 1 - d > w) w = 1 - d; } px[q] = clamp(at(x, z) / 0.25 + 0.5) * 255; let e = 9; if (grows(x, z)) { e = min(x - x0 - 0.34, x1 - x, z - z0 - 0.05); for (let n = 0; n < low.length; n++) { const b = low[n], dx = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0; if (dx >= e || dz >= e) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < e) e = d; } px[q + 1] = 150 + 105 * (1 - sm(0.07, 0.26, e)); } px[q + 2] = w * 165; px[q + 3] = max(0.22, A[j * nx + i]) * 255; } }
  const t = new THREE.DataTexture(px, nx, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, box: new THREE.Vector4(x0, z0, 1 / (nx * S), 1 / (nz * S)) };
}

// everything above, put in the garden. o: { lawn: what lawnMap wants, plants: a Plants, full of them }. -> { update(dt) }
export async function gardenLook(scene, o) {
  const u = U(), { A, L } = await pictures(); u.uGnd.value = A; if (late()) await breath(); const M = await lawnMap(o.lawn); u.uLawn.value = M.t; u.uBox.value.copy(M.box);
  const lm = lawnMaterial(u); lm.uniforms = u;      // (so memory.js sees the pictures are in use: one it can't find in the world, it lets go of)
const room = await roomLight(o.rooms), om = outside(u, room), vc = room.wear(vcLambert.clone()), made = new Map(); vc.name = 'garden plain';
  const other = (x) => { if (made.has(x)) return made.get(x); let q = null; const src = x.map && x.map.source; if (src) for (const [t, k] of o.skins || []) if (t.source === src) q = skin(x, u, ...SKINS[k]);      // (kept: for this one build, in here)
    if (!q && (x.isMeshLambertMaterial || x.isMeshPhongMaterial) && !x.transparent && !(x.alphaTest > 0) && (x.name === 'plaster' || !Object.prototype.hasOwnProperty.call(x, 'onBeforeCompile'))) { q = x.clone(); for (const k of ['onBeforeCompile', 'customProgramCacheKey']) if (Object.prototype.hasOwnProperty.call(x, k)) q[k] = x[k]; if (x.name) q.name = x.name; room.wear(q, x.userData.shine || 0); } made.set(x, q); return q; };
  scene.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || Array.isArray(m.material)) return; if (m.name === 'ground: garden') m.material = lm; else if (m.material === surfMat) m.material = om; else if (m.material === vcLambert) m.material = vc; else if (o.inside(m)) { const q = other(m.material); if (q) m.material = q; } }); const bl = bladeMesh(u); scene.add(bl);
   if (late()) await breath();
  const g = o.plants.geometry(), leaf = leafMaterial(u, L), q = new THREE.Mesh(g, leaf); q.name = 'garden leaves'; q.customDepthMaterial = leaf.userData.depth; q.userData.foliage = true; q.castShadow = q.receiveShadow = true; scene.add(q);
  return { u, blades: bl, leaves: q, update(dt) { u.uT.value = (u.uT.value + dt) % 3600; } };
}
