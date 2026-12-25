// ROCKET SALAD: EVERYBODY'S OWN CAR, and the ball (docs/salad.md; who has what: data.js CARS). Each one's made ahead, its driver sat in it and the light baked on
// (tools/salad/cars.mjs -> assets/salad/<id>.car), and moves on the chip: wheels, a turning doner, a flapping lid, hair in the wind. Two draws a car: itself, and what
// shines or is seen through (the glass, the flames, the glow under it).
//   await prefetch(ids)          their files. Before make(), or it's made of nothing
//   const c = make(id, side)     { obj, set(car, dt), side(s), dispose() }: set reads the match's own car (sim.js), every frame it's drawn
//   const b = ball()             { obj, set(ball), dispose() }       (nothing to fetch: it's drawn here)
//   picture(id, w, h)            an <img> of it, for the menus: made ahead too (assets/salad/<id>.webp)
//   warm(renderer)               everything prefetched on the chip, a piece a turn
//   drop()                       all of it let go of, as the game ends
import * as THREE from 'three';
import { room, out, CAR, BOWL } from './sim.js';
import { load, open, geometry, bytes, ready, picture as decode } from './packed.js';
import { breath } from '../breath.js';
import { trail } from './trail.js'; export { trail };

const MADE = { aidan: 'f4d3c1a8', aidanw: 'b8ddb5ef', alfie: '043515b6', ben: 'c777b79c', chloe: '5d858044', connor: '4d944d92', decals: '550fa9f8', dylan: 'ccc645b6', ethan: '91085f49', harry: '0b4897aa', ian: '9d6bc83e', joe: '8f6cea04', lewis: '5f26dc8e', noah: 'e6cc6744', oliver: 'ebd8ebe7', p_aidan: '42b7419a', p_aidanw: '0ade1fa0', p_alfie: '9dda7a7c', p_ben: 'fe99168c', p_chloe: 'baeca127', p_connor: '1510c36c', p_dylan: '3e0b6dd7', p_ethan: '8b06b072', p_harry: 'f3aa7e95', p_ian: 'e94b7fde', p_joe: '99e81ff9', p_lewis: '2edf7014', p_noah: '8a63af81', p_oliver: '67620d16', p_ronnie: 'a7ce4a4e', p_spare: '6b0163e8', p_tommy: '9e02a8fc', ronnie: 'ddebd408', spare: '8d599e24', tommy: 'b7e4062d' };      // (tools/salad/cars.mjs writes it: each file's own mark, so a changed one's fetched again)
export const SIDES = [0xff7a0a, 0x12a5ff];      // (as the bowl's halves)
const OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// what's shiny shows the place it's in: sky, a band of bright glass all round, grass. L: where the light's from
const LOOK = `
  const vec3 LK = vec3(-0.412, 0.824, 0.389);
  vec3 env(vec3 r) { vec3 c = mix(vec3(0.12, 0.15, 0.085), vec3(0.62, 0.44, 0.42), smoothstep(-0.12, 0.06, r.y)); c = mix(c, vec3(0.16, 0.19, 0.42), smoothstep(0.05, 0.75, r.y)); c += vec3(0.9, 0.86, 0.8) * smoothstep(0.035, 0.0, abs(r.y - 0.2)) * 0.5; float s = dot(r, LK); return c + vec3(1.0, 0.92, 0.78) * (smoothstep(0.93, 0.965, s) * 2.6 + smoothstep(0.5, 1.0, s) * 0.35); }
`;
const VERT = `
  attribute vec4 aN, aC, aM; attribute vec2 aU; uniform vec4 uW[6], uPv, uLean, uMv; uniform vec3 uNeck; uniform vec2 uWave; varying vec3 vN, vP; varying vec4 vC, vM; varying vec2 vU; varying float vA; varying vec4 vL;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() { vec3 p = position / 8192.0, n = aN.xyz; float m = floor(aM.w * 255.0 + 0.5), k = floor(m / 4.0), w = aN.w; vA = 0.0; vL = vec4(p, k < 0.5 ? n.y : 0.0);      // (aM.w: which part it is, and which picture)
    // (uMv: how far it's rolled, m; steering, radians; the time; how fast, 0 to 1)
    if (k > 0.5 && k < 6.5) { vec4 W = uW[int(k) - 1]; vec3 q = p - W.xyz; mat2 r = rot(uMv.x / abs(W.w)); q.yz = r * q.yz; n.yz = r * n.yz; if (W.w < 0.0) { mat2 s = rot(-uMv.y); q.xz = s * q.xz; n.xz = s * n.xz; } p = q + W.xyz + vec3(0.0, uLean.w, 0.0); }
    else {
      if (k > 6.5 && k < 7.5) { mat2 r = rot(uMv.z * uPv.w); p.xz = r * (p.xz - uPv.xz) + uPv.xz; n.xz = r * n.xz; }                       // (turns: a doner)
      else if (k > 7.5 && k < 8.5) { float a = uPv.w * (0.35 + 0.65 * uMv.w) * (0.5 + 0.5 * sin(uMv.z * (7.0 + 9.0 * uMv.w))); mat2 r = rot(a); p.yz = r * (p.yz - uPv.yz) + uPv.yz; n.yz = r * n.yz; }      // (flaps: a lid)
      else if (k > 8.5 && k < 9.5) { float s = 0.35 + 0.65 * uMv.w, t = uMv.z * (5.0 + 7.0 * uMv.w), h = p.x * 9.0 + p.z * 7.0; p += w * vec3(0.022 * sin(t + h) + uLean.x * 0.25, 0.014 * sin(t * 1.3 + h * 1.4) - 0.03 * uMv.w, -0.05 * s - 0.03 * s * sin(t * 0.8 + p.z * 5.0)); }      // (blows: hair)
      else if (k > 9.5 && k < 10.5) { mat2 r = rot(-uMv.y * 0.9 * w); p.xz = r * (p.xz - uNeck.xz) + uNeck.xz; n.xz = r * n.xz; }              // (looks where it's going)
      else if (k > 10.5 && k < 11.5) { float t = uMv.z * 4.5 + w * 9.0; p += vec3(0.016 * sin(t * 0.7), 0.022 * sin(t), 0.02 * cos(t * 0.9) - 0.04 * uMv.w); }      // (bobs: hearts on springs)
      else if (k > 11.5) vA = 0.5 + 0.5 * sin(uMv.z * 9.0 + w * 6.283);                                                                     // (flashes)
      p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; n.xy = rot(uLean.x) * n.xy; n.yz = rot(uLean.y) * n.yz; p.y += uLean.z; }
    if (uWave.x > 0.0) { float a = p.z * uWave.y - uMv.z * (5.0 + 6.0 * uMv.w), g = uWave.x * smoothstep(0.75, -0.45, p.z); p.x += g * sin(a); float d = g * uWave.y * cos(a); n = normalize(vec3(n.x, n.y, n.z - n.x * d)); }      // (wriggles: a worm)
`;
const BODY = [VERT + `
    vN = mat3(modelMatrix) * n; vec4 q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = vec4(aM.xyz, mod(m, 4.0)); vU = aU; gl_Position = projectionMatrix * viewMatrix * q; }`,
`uniform sampler2D uPics, uWho; uniform vec3 uSide; varying vec3 vN, vP; varying vec4 vC, vM; varying vec2 vU; varying float vA; varying vec4 vL;` + LOOK + `
  // (the underneath: two rails, the axles, a gearbox and its exhaust, off its own metres)
  vec4 under(vec3 p) { float x = abs(p.x); vec3 c = vec3(0.055, 0.06, 0.075); float h = 0.0; h = max(h, smoothstep(0.030, 0.022, abs(x - 0.17))); h = max(h, smoothstep(0.034, 0.026, abs(abs(p.z - 0.02) - 0.33)) * step(x, 0.36)); h = max(h, smoothstep(0.018, 0.012, abs(abs(p.z) - 0.12)) * step(x, 0.17)); c = mix(c, vec3(0.19, 0.20, 0.23), h);
    float e = smoothstep(0.034, 0.024, abs(p.x - 0.075)) * step(p.z, 0.14), g = smoothstep(0.085, 0.075, x) * smoothstep(0.17, 0.16, abs(p.z - 0.27)); c = mix(c, vec3(0.42, 0.40, 0.38) * (0.75 + 0.35 * smoothstep(0.03, 0.0, abs(p.x - 0.068))), e); c = mix(c, vec3(0.28, 0.29, 0.31) * (0.8 + 0.2 * step(0.5, fract(p.z * 22.0))), g); c = mix(c, uSide * 0.75, smoothstep(0.016, 0.010, abs(x - 0.30)) * step(abs(p.z), 0.24)); return vec4(c, max(max(e, g), h)); }
  void main() { vec3 b = vC.rgb; float t = vM.w, gl = vM.x, em = vM.z; if (t > 2.5) b = uSide; else if (t > 1.5) b *= texture2D(uWho, vU).rgb; else if (t > 0.5) { vec4 d = texture2D(uPics, vU); b = mix(b, d.rgb, d.a); }
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V, N); float ao = vC.a, un = smoothstep(-0.80, -0.95, vL.w) * step(abs(vL.y + 0.2), 0.22); if (un > 0.0) { vec4 u = under(vL.xyz); b = mix(b, u.rgb, un); ao = mix(ao, 0.62 + 0.30 * u.a, un); gl = mix(gl, 0.25 * u.a, un); } float nl = max(0.0, dot(N, LK)), up = N.y * 0.5 + 0.5, fr = pow(1.0 - max(0.0, dot(N, V)), 5.0);
    vec3 li = mix(vec3(0.16, 0.30, 0.12), vec3(0.62, 0.62, 0.86), up) * ao * ao + vec3(1.75, 1.55, 1.25) * nl * smoothstep(0.12, 0.75, ao) + vec3(0.30, 0.36, 0.5) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao;
    vec3 e = env(normalize(mix(N, R, 0.35 + 0.65 * gl))) * (0.25 + 0.75 * ao); vec3 c = b * li * (1.0 - 0.62 * vM.y) + e * mix(vec3((0.035 + 0.8 * fr) * gl * gl), b * (0.55 + 0.45 * gl) + fr * 0.4, vM.y); c = mix(c, b * 2.6 * (vA > 0.0 ? 0.25 + 1.3 * vA : 1.0), em);
    gl_FragColor = vec4(c, 1.0);` + OUT];
// what shines and what's seen through. Its parts: 0 the glow on the ground under it, 1 a flame (aN: which way out from its middle, aU.y: how far along), 2 glass, 3 a round glow (aU: its corner, aN.w: its size, half a metre at most), 4 the same, flashing
const SHINE = [`attribute vec4 aN, aC, aM; attribute vec2 aU; uniform vec4 uLean, uMv; uniform vec3 uGp, uGn, uGf; uniform vec2 uFire; uniform vec2 uWave; varying vec4 vC; varying vec3 vN, vP, vQ;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() { float k = floor(aM.w * 63.75 + 0.5); vC = vec4(aC.rgb * aC.rgb, aC.a); vN = vec3(0.0); vQ = vec3(aU * 2.0 - 1.0, k); vec4 q; if (k < 0.5) { vec3 x = normalize(cross(uGn, uGf)), z = cross(x, uGn); vP = uGp + x * vQ.x * 1.0 + z * (vQ.y * 1.25 + 0.12) + uGn * 0.02; vN.x = step(0.0, dot(cameraPosition - uGp, uGn));      // (vN.x 0: seen from behind the glass it's on, so no shadow on it: it hid the car)
      gl_Position = uFire.y > 0.01 ? projectionMatrix * viewMatrix * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = position / 8192.0; if (k > 0.5 && k < 1.5) { float a = aU.y, f = uFire.x * (0.86 + 0.14 * sin(uMv.z * 61.0 + aU.x * 17.0)); p += aN.xyz * 0.16 * f * (a < 0.01 ? 0.55 : 1.0); p.z -= a * 0.85 * f; }
    p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; p.y += uLean.z; if (uWave.x > 0.0) p.x += uWave.x * smoothstep(0.75, -0.45, p.z) * sin(p.z * uWave.y - uMv.z * (5.0 + 6.0 * uMv.w));
    q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vN = mat3(modelMatrix) * aN.xyz; q = viewMatrix * q; if (k > 2.5) { q.xy += vQ.xy * aN.w * 0.5; q.z += 0.05; if (k > 3.5) vC.a *= 0.15 + 0.85 * step(0.0, sin(uMv.z * 9.0)); } gl_Position = (k < 1.5 && uFire.x < 0.02) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * q; }`,
`uniform vec3 uSide; uniform vec2 uFire; uniform vec4 uMv; varying vec4 vC; varying vec3 vN, vP, vQ;` + LOOK + `
  void main() { float k = vQ.z; vec4 o;
    if (k < 0.5) { vec2 p = vQ.xy; vec2 b = abs(p * vec2(1.0, 1.25)) - vec2(0.30, 0.50); float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0), s = smoothstep(0.20, -0.10, d) * vN.x, g = smoothstep(0.62, 0.0, d) * smoothstep(-0.12, 0.10, d); float e = (1.0 - smoothstep(0.8, 1.0, abs(p.x))) * (1.0 - smoothstep(0.8, 1.0, abs(p.y))); o = vec4(uSide * pow(g, 3.2) * 0.55, s * 0.72 + g * 0.10) * uFire.y * e; }
    else if (k < 1.5) { float a = vQ.y * 0.5 + 0.5, e = abs(dot(normalize(vN), normalize(cameraPosition - vP))), f = (1.0 - a) * smoothstep(0.0, 0.5, e + 0.25); vec3 c = mix(vec3(3.2, 2.6, 1.9), mix(vC.rgb, uSide, 0.35) * 2.4, smoothstep(0.02, 0.45, a)); o = vec4(c * f, f * 0.3) * min(1.0, uFire.x * 1.5); }
    else if (k < 2.5) { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float fr = pow(1.0 - max(0.0, dot(N, V)), 4.0); vec3 e = env(reflect(-V, N)); o = vec4(e * (0.10 + 0.7 * fr) + vC.rgb * vC.a * 0.5, vC.a * 0.5 + 0.45 * fr); }
    else { float d = min(1.0, length(vQ.xy)), a = 1.0 - d; o = vec4(vC.rgb * (pow(a, 3.4) * 0.20 + pow(a, 9.0) * 0.9) * vC.a, 0.0); }
    gl_FragColor = o;` + OUT];

const GOT = new Map(), KEEP = { pics: null, bits: null, all: null }, num = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const texture = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const fetchOne = (id) => { let g = GOT.get(id); if (!g) { g = { id, p: null, c: null }; g.p = Promise.all([load(id + '.car', MADE[id] || 0), ready()]).then(async ([b]) => { const h = open(b); g.head = h; g.pic = h.pic ? await decode(new Blob([bytes(h, h.pic)], { type: 'image/webp' })) : null; return g; }).catch(e => { GOT.delete(id); throw e; }); GOT.set(id, g); } return g.p; };
const shared = () => KEEP.all || (KEEP.all = Promise.all([load('decals.webp', MADE.decals || 0).then(im => { KEEP.pics = texture(im); trail.use(KEEP.pics); })]).catch(e => { KEEP.all = null; throw e; }));
export const prefetch = (ids = []) => Promise.all([shared(), ...[...new Set(ids)].map(id => fetchOne(id).catch(e => { console.warn('salad car', id, e && e.message); return id === 'spare' ? null : fetchOne('spare').then(g => { GOT.set(id, g); }); }))]).then(() => true);
// a car's shapes, opened the first time one of it's made and shared by any more (js/salad/packed.js)
function shapes(id) { const g = GOT.get(id) || GOT.get('spare'); if (!g || !g.head) throw new Error('salad: ' + id + ' not fetched'); if (!g.geo) { g.geo = {}; for (const k in g.head.meshes) { g.geo[k] = geometry(g.head, k)[0]; } g.tex = g.pic ? texture(g.pic) : null; g.pic = null; g.head.buf = null; } return g; }
let blank = null; const none = () => blank || (blank = (() => { const t = new THREE.DataTexture(Uint8Array.of(255, 255, 255, 255), 1, 1); t.needsUpdate = true; return t; })());
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 1)), CLEAR = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
function mesh(g, k, U, src, o, order) { const m = new THREE.ShaderMaterial({ vertexShader: src[0], fragmentShader: src[1], uniforms: U, ...o }); m.name = 'salad ' + k; const x = new THREE.Mesh(g.geo[k], m); x.name = 'salad ' + k + ' ' + g.id; x.renderOrder = order; x.frustumCulled = false; x.raycast = () => {}; return x; }

const N = [0, 0, 0], clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function make(id, side = 0) {
  const g = shapes(id), H = g.head, i = H.info || {}, W = V4(6); (i.wheels || []).forEach((w, k) => W[k].set(...w)); g.uses = (g.uses || 0) + 1;
  const U = { uW: { value: W }, uPv: { value: new THREE.Vector4(...(i.pivot || [0, 0, 0, 0])) }, uNeck: { value: new THREE.Vector3(...(i.neck || [0, 0, 0])) }, uWave: { value: new THREE.Vector2(...(i.wave || [0, 0])) }, uLean: { value: new THREE.Vector4() }, uMv: { value: new THREE.Vector4() }, uSide: { value: num(SIDES[side ? 1 : 0]) }, uPics: { value: KEEP.pics || none() }, uWho: { value: g.tex || none() }, uGp: { value: new THREE.Vector3() }, uGn: { value: new THREE.Vector3(0, 1, 0) }, uGf: { value: new THREE.Vector3(0, 0, 1) }, uFire: { value: new THREE.Vector2(0, 1) } };
  const obj = new THREE.Group(); obj.name = 'salad car ' + id; const a = mesh(g, 'body', U, BODY, {}, 0), b = mesh(g, 'shine', U, SHINE, CLEAR, 8); obj.add(a, b);
  let roll = 0, st = 0, t = (id.charCodeAt(0) * 7 + id.length * 3) % 60, vf0 = 0, ac = 0, fire = 0, sp = 0, y = 0, vy = 0, on = true, last = 0; const L = U.uLean.value, M = U.uMv.value, q = new THREE.Quaternion(), f = new THREE.Vector3();
  return { obj, id,
    // c: the match's car (or anything with its x y z q, vx vy vz, steer, on, burn, slip, sup, out)
    set(c, dt = 1 / 60) {
      obj.visible = !(c.out > 0); if (!obj.visible) { vf0 = 0; return; } dt = Math.min(0.1, Math.max(0, dt)); obj.position.set(c.x, c.y, c.z); q.set(c.q[0], c.q[1], c.q[2], c.q[3]); obj.quaternion.copy(q); f.set(0, 0, 1).applyQuaternion(q); const v = (c.vx || 0) * f.x + (c.vy || 0) * f.y + (c.vz || 0) * f.z, k = 1 - Math.exp(-dt * 12);
      t = (t + dt) % 628.3185; roll = (roll + (c.on === false ? v * 0.8 : v) * dt) % 1000; st += ((c.steer || 0) * 0.5 - st) * k; if (dt > 0) { const x = clamp((v - vf0) / dt, -40, 40); ac += (x - ac) * k * 0.5; } vf0 = v; sp += (Math.min(1, Math.abs(v) / 20) - sp) * k; fire += ((c.burn ? 1 : 0) - fire) * (1 - Math.exp(-dt * 22));
      if (c.on && !on) vy -= Math.min(1.6, 0.25 + Math.abs(last) * 0.12); on = !!c.on; last = c.vy || 0; vy += (-y * 420 - vy * 17) * dt; y = clamp(y + vy * dt, -0.05, 0.05);      // (it comes down on its springs)
      L.set(-st * sp * 0.16 * (on ? 1 : 0.3), clamp(-ac * 0.0035, -0.07, 0.07), y + (on ? 0.004 * Math.sin(t * 31) * sp : 0), 0); M.set(roll, st, t, sp);
      const d = room(c.x, c.y, c.z); out(c.x, c.y, c.z, N); const h = Math.max(0, d - CAR.RIDE); U.uGp.value.set(c.x - N[0] * d, c.y - N[1] * d, c.z - N[2] * d); U.uGn.value.set(N[0], N[1], N[2]); const w = f.x * N[0] + f.y * N[1] + f.z * N[2]; U.uGf.value.set(f.x - N[0] * w, f.y - N[1] * w, f.z - N[2] * w); if (U.uGf.value.lengthSq() < 0.05) U.uGf.value.set(N[1], N[2], N[0]); U.uGf.value.normalize(); U.uFire.value.set(fire, Math.max(0, 1 - h / 5));
    },
    side(s) { U.uSide.value.copy(num(SIDES[s ? 1 : 0])); },
    dispose() { if (obj.parent) obj.parent.remove(obj); a.material.dispose(); b.material.dispose(); if (--g.uses <= 0) free(g); } };
}
// THE BALL: a white football, twelve dark panels sewn in with twenty light ones. The panels are worked out for every pixel, so a seam's as sharp on the end of your nose as
// it is from the other end, and each one's puffed up and goes down into the stitching. d: which way a spot is from the middle; the eighth of the ball it's in stands for the lot
const PANELS = (() => { const p = (1 + Math.sqrt(5)) / 2, q = 1 / p, put = (v, r) => { const l = Math.hypot(...v) * r; return `F(${v.map(x => (x / l).toFixed(6)).join(', ')})`; };
  return [...[[0, 1, p], [1, p, 0], [p, 0, 1]].map(v => put(v, 2.32744)), ...[[1, 1, 1], [q, 0, p], [-q, 0, p], [0, p, q], [0, p, -q], [p, q, 0], [p, -q, 0]].map(v => put(v, 2.26728))].join(' '); })();
const BALL = [`varying vec3 vL, vP; void main() { vL = position; vec4 q = modelMatrix * vec4(position, 1.0); vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
`uniform mat3 uR; uniform vec4 uGap; varying vec3 vL, vP;` + LOOK + `
  float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
  float cover(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }
  void main() { vec3 d = normalize(vL), a = abs(d); vec4 B = vec4(0.0), C = vec4(0.0); float px = max(length(dFdx(vL)), length(dFdy(vL))) + 1e-5;
    #define F(x, y, z) { vec3 v = vec3(x, y, z); float s = dot(a, v); if (s > B.w) { C = B; B = vec4(v, s); } else if (s > C.w) C = vec4(v, s); }
    ${PANELS}
    // e: how far off the nearest seam, m; to: which way that is; dark: which sort of panel
    vec3 g = C.xyz - B.xyz; float e = ${BOWL.BR} * (B.w - C.w) / length(g), pb = step(length(B.xyz), 0.4354), pc = step(length(C.xyz), 0.4354), dark = clamp((pb > 0.5 ? e : pc > 0.5 ? -e : -9.0) / px + 0.5, 0.0, 1.0); vec3 to = normalize(g - a * dot(g, a)) * (step(0.0, d) * 2.0 - 1.0);
    float sew = cover(e, 0.013, px), dip = smoothstep(0.085, 0.0, e) * clamp(0.06 / px, 0.0, 1.0), pin = cover(abs(e - 0.075), 0.007, px) * pb;
    vec3 n = d + to * (0.62 * dip + 0.10 * smoothstep(0.34, 0.0, e)); float grit = 0.5; if (px < 0.012) { float k = smoothstep(0.012, 0.004, px); grit = n3(vL * 105.0); vec3 x = dFdx(vL), y = dFdy(vL), r1 = cross(y, d), r2 = cross(d, x); float w = dot(x, r1); vec3 up = sign(w) * (dFdx(grit) * r1 + dFdy(grit) * r2); n -= up * 0.0012 * k / max(abs(w), 1e-9); grit = mix(0.5, grit, k); }      // (the leather's grain, close to)
    vec3 b = mix(vec3(0.80, 0.815, 0.84), vec3(0.012, 0.015, 0.028), dark); b = mix(b, vec3(0.42, 0.46, 0.55), pin); b = mix(b, mix(vec3(0.05, 0.055, 0.075), vec3(0.10, 0.11, 0.14), dark), sew);
    vec3 N = normalize(uR * n), V = normalize(cameraPosition - vP), R = reflect(-V, N); float gl = mix(0.62, 0.80, dark) - 0.12 * grit, near = mix(1.0, smoothstep(-1.15, 0.25, dot(N, uGap.xyz)), exp(-uGap.w * 1.1)), ao = near * (1.0 - 0.45 * dip), nl = max(0.0, dot(N, LK)), up = N.y * 0.5 + 0.5, fr = pow(1.0 - max(0.0, dot(N, V)), 5.0);
    vec3 li = mix(vec3(0.27, 0.36, 0.24), vec3(0.62, 0.64, 0.84), up) * ao + vec3(1.02, 0.95, 0.84) * nl + vec3(0.30, 0.36, 0.5) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao + 0.10;
    vec3 c = b * li + env(R) * (0.035 + 0.75 * fr) * gl * gl * (0.3 + 0.7 * near) * (1.0 - 0.7 * sew);
    gl_FragColor = vec4(c, 1.0);` + OUT];
// (1,620 triangles: one more ring of them and nobody could tell)
function round_() { const g0 = new THREE.IcosahedronGeometry(BOWL.BR, 8), p = g0.attributes.position, at = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 4096)).join(); let j = at.get(k); if (j === undefined) { at.set(k, j = v.length / 3); v.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(j); } g0.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; }
export function ball() {
  const g = round_(), U = { uR: { value: new THREE.Matrix3() }, uGap: { value: new THREE.Vector4(0, 1, 0, 9) } }, a = mesh({ id: 'ball', geo: { ball: g } }, 'ball', U, BALL, {}, 0), obj = new THREE.Group(), M4 = new THREE.Matrix4(); obj.name = 'salad ball'; obj.add(a);
  return { obj, set(b) { obj.visible = b.y > -10; obj.position.set(b.x, b.y, b.z); obj.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); U.uR.value.setFromMatrix4(M4.makeRotationFromQuaternion(obj.quaternion)); if (obj.visible) { out(b.x, b.y, b.z, N); U.uGap.value.set(N[0], N[1], N[2], Math.max(0, room(b.x, b.y, b.z) - BOWL.BR)); } }, dispose() { if (obj.parent) obj.parent.remove(obj); a.material.dispose(); g.dispose(); } };
}
function free(g) { if (g.geo) for (const k in g.geo) g.geo[k].dispose(); if (g.tex) g.tex.dispose(); g.geo = g.tex = null; for (const [k, v] of GOT) if (v === g) GOT.delete(k); }
export function drop() { for (const g of new Set(GOT.values())) free(g); if (KEEP.pics) KEEP.pics.dispose(); KEEP.pics = KEEP.all = null; }
export async function warm(renderer) { if (KEEP.pics) { renderer.initTexture(KEEP.pics); await breath(); } for (const g of new Set(GOT.values())) { if (!g.head) continue; shapes(g.id); await breath(); if (g.tex) { renderer.initTexture(g.tex); await breath(); } } }
export function picture(id, w = 320, h = 200) { const i = new Image(); i.width = w; i.height = h; i.alt = ''; i.decoding = 'async'; i.src = './assets/salad/' + (MADE[id] ? id : 'spare') + '.webp?v=' + (MADE['p_' + id] || 0); return i; }
