// ROCKET LEAGUE: SOMEBODY'S BEEN WRITTEN OFF (the owner, 2026-12-25: "more impressive ... you don't really see anything"): a flash, a ring along the ground, a ball of fire,
// sparks, smoke, and the car in bits: its wheels, doors, bonnet and bumpers in its own two colours, bouncing about till they're gone. It's thrown on the way whoever hit it was
// going, so it goes off in front of them, not behind. Everything's worked out on the graphics chip from when and where it started: two draws while there's one about, none otherwise
//   scene.add(wreck.obj) once;  wreck.go(id, side, x, y, z, vx, vy, vz)  (the last three: how fast whoever did it was going);  wreck.update(dt) each frame;  wreck.dispose()
import * as THREE from 'three';
import { carOf } from './garage.js';
import { BOWL } from './sim.js';

const AT_ONCE = 3, LIFE = 3, BITS = 22, PUFFS = 46, R = Math.random, V = (v) => v.toFixed(2);
const HEAD = `attribute vec4 aA, aB, aC; uniform float uT; float h1(float n) { return fract(sin(n) * 43758.5453); }\n`;
// ---- the bits. aA: where, when; aB: which way, how it tumbles; aC: its colour, which bit it is. (aS: this corner's of the box, 0, or the wheel, 1)
const BIT_VS = HEAD + `attribute float aS; varying vec3 vN, vC; varying float vW;
  vec3 size(float k) { return k < 0.5 ? vec3(0.075, 0.125, 0.125) : k < 1.5 ? vec3(0.34, 0.018, 0.24) : k < 2.5 ? vec3(0.016, 0.13, 0.24) : k < 3.5 ? vec3(0.36, 0.05, 0.03) : k < 4.5 ? vec3(0.19, 0.10, 0.12) : vec3(0.055, 0.02, 0.075); }
  void main() { float t = uT - aA.w, k = aC.w, w = step(k, 0.5); if (t < 0.0 || t > ${V(LIFE)} || abs(aS - w) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    // (up, down, a bounce, a smaller one, and it lies there. The floor's where it lands wherever it started)
    float g = 11.0, f = 0.07, v = aB.y, y0 = max(0.0, aA.y - f), t1 = (v + sqrt(v * v + 2.0 * g * y0)) / g, v1 = 0.45 * abs(v - g * t1), t2 = 2.0 * v1 / g, v2 = 0.4 * v1, t3 = 2.0 * v2 / g, y, h, a = t;
    if (t < t1) { y = y0 + v * t - 0.5 * g * t * t; h = t; } else if (t < t1 + t2) { float q = t - t1; y = v1 * q - 0.5 * g * q * q; h = t1 + 0.62 * q; } else if (t < t1 + t2 + t3) { float q = t - t1 - t2; y = v2 * q - 0.5 * g * q * q; h = t1 + 0.62 * t2 + 0.4 * q; } else { float q = t - t1 - t2 - t3; y = 0.0; h = t1 + 0.62 * t2 + 0.4 * t3 + (1.0 - exp(-q * 3.0)) * 0.12; a = t1 + t2 + t3; }
    vec3 p = vec3(aA.x + aB.x * h, f + y, aA.z + aB.z * h); p.xz = clamp(p.xz, vec2(${V(-BOWL.W + 0.4)}, ${V(-BOWL.L + 0.4)}), vec2(${V(BOWL.W - 0.4)}, ${V(BOWL.L - 0.4)}));
    float s = aB.w, an = a * (6.0 + 9.0 * h1(s)) + s, c = cos(an), n = sin(an); vec3 x = normalize(vec3(h1(s + 3.0) - 0.5, h1(s + 5.0) - 0.5, h1(s + 9.0) - 0.5)), q = position * size(k) * smoothstep(${V(LIFE)}, ${V(LIFE - 0.5)}, t), m = normal;
    q = q * c + cross(x, q) * n + x * dot(x, q) * (1.0 - c); m = m * c + cross(x, m) * n + x * dot(x, m) * (1.0 - c); vN = m; vC = aC.rgb; vW = w * step(abs(position.x), 0.99) + w * step(0.55, length(position.yz)) * 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`;
const BIT_FS = `varying vec3 vN, vC; varying float vW; void main() { vec3 n = normalize(vN), b = vW > 0.25 ? vec3(0.02, 0.02, 0.025) : vC; float l = max(0.0, dot(n, vec3(-0.412, 0.824, 0.389))); gl_FragColor = vec4(b * (vec3(0.62, 0.66, 0.72) * (n.y * 0.28 + 0.72) + vec3(1.7, 1.5, 1.2) * l), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// ---- the fire. aC: which (0 the flash, 1 the ring, 2 fire, 3 smoke, 4 a spark), how big, how long it lasts, whose colour (0 orange, 1 blue)
const FIRE_VS = HEAD + `varying vec2 vQ; varying vec4 vK; varying float vZ, vY;
  void main() { float t = uT - aA.w, k = t / max(0.01, aC.z), i = aC.x; if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vQ = position.xy; vK = vec4(i, k, aC.w, aB.w); vec3 p = aA.xyz; float z = aC.y; vec4 m; vY = 9.0;
    if (i < 0.5) { m = viewMatrix * vec4(p, 1.0); m.xy += position.xy * z * (0.55 + 0.45 * k); }
    else if (i < 1.5) { m = viewMatrix * vec4(p.x + position.x * z * sqrt(k), 0.09, p.z + position.y * z * sqrt(k), 1.0); }
    else if (i < 3.5) { float e = (1.0 - exp(-t * 3.2)) / 3.2; p += aB.xyz * e + vec3(0.0, (i > 2.5 ? 1.5 : 0.9) * t * k, 0.0); p.y = max(p.y, 0.25); float a = aB.w * 6.0 + t * (h1(aB.w) - 0.5) * 2.0, c = cos(a), n = sin(a); z *= i > 2.5 ? 0.45 + 0.75 * sqrt(k) : 0.35 + 0.65 * sqrt(min(1.0, k * 1.6)); m = viewMatrix * vec4(p, 1.0); vec2 f = mat2(c, n, -n, c) * position.xy * z; m.xy += f; vY = p.y + f.x * viewMatrix[1][0] + f.y * viewMatrix[1][1]; }
    else { vec3 v = aB.xyz * exp(-t * 1.1) - vec3(0.0, 9.0 * t, 0.0); p += aB.xyz * (1.0 - exp(-t * 1.1)) / 1.1 - vec3(0.0, 4.5 * t * t, 0.0); p.y = max(p.y, 0.03); m = viewMatrix * vec4(p, 1.0); vec3 d = mat3(viewMatrix) * v; vec2 u = length(d.xy) > 0.1 ? normalize(d.xy) : vec2(0.0, 1.0); m.xy += u * position.y * (0.05 + 0.02 * length(d.xy)) + vec2(-u.y, u.x) * position.x * z * (1.0 - 0.6 * k); }
    vZ = -m.z; gl_Position = projectionMatrix * m; if (i < 0.5) gl_Position.z = -0.9 * gl_Position.w; }`;      // (the flash is over everything: the grass cut it off in a line. vY: how high off the grass this bit of it is, to fade into it)
const FIRE_FS = `varying vec2 vQ; varying vec4 vK; varying float vZ, vY;
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() { float i = vK.x, k = vK.y, d = length(vQ); vec3 s = vK.z > 0.5 ? vec3(0.006, 0.376, 1.0) : vec3(1.0, 0.195, 0.003); vec4 o;
    if (i < 0.5) { float r = max(0.0, 1.0 - d), f = (1.0 - k) * (1.0 - k); o = vec4((vec3(1.5, 1.15, 0.7) * pow(r, 6.0) + s * 0.30 * r * r) * f, 0.0); }
    else if (i < 1.5) { float w = 0.05 + 0.10 * (1.0 - k), r = smoothstep(w, 0.0, abs(d - 0.90)) + 0.12 * smoothstep(0.45, 0.90, d) * step(d, 0.90); o = vec4(mix(s, vec3(1.0), 0.25) * r * (1.0 - k) * (1.0 - k) * 0.75, r * (1.0 - k) * 0.10); }
    else if (i < 3.5) { vec2 q = vQ * 2.1 + vK.w * 17.0; float n = vn(q + vec2(0.0, -k * 1.6)) * 0.62 + vn(q * 2.3 + vec2(k, 3.0)) * 0.38, b = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.75);
      if (i < 2.5) { float e = b * smoothstep(0.0, 0.06, k), h = clamp(e * 1.35 - k * 1.05 + n * 0.35, 0.0, 1.0); vec3 c = mix(vec3(0.05, 0.035, 0.03), vec3(1.0, 0.16, 0.01), smoothstep(0.05, 0.30, h)); c = mix(c, vec3(1.35, 0.50, 0.04), smoothstep(0.30, 0.66, h)); c = mix(c, vec3(1.75, 1.15, 0.38), smoothstep(0.74, 1.0, h)); float a = e * smoothstep(1.0, 0.55, k); o = vec4(c * a, a * 0.95); }
      else { float a = b * smoothstep(0.0, 0.18, k) * (1.0 - k) * 0.62; o = vec4(mix(vec3(0.05, 0.048, 0.055), vec3(0.17, 0.165, 0.18), n) * a, a); } }
    else { float r = max(0.0, 1.0 - abs(vQ.x)) * smoothstep(1.0, 0.2, abs(vQ.y)); o = vec4(mix(vec3(3.0, 2.2, 1.0), vec3(1.6, 0.35, 0.03), k) * r * (1.0 - k * k), 0.0); }
    if (i > 1.5 && i < 3.5) o *= pow(smoothstep(1.8, 4.6, vZ), 2.0) * smoothstep(0.0, 0.55, vY); else if (i > 0.5) o *= smoothstep(0.8, 3.0, vZ);      // (what's nearer the camera than your own car thins out: driving through it isn't a white screen)
    if (o.a + max(o.r, o.b) < 0.006) discard; gl_FragColor = o;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
let O = null, T = 0, hot = 0, at = 0;
const inst = (g, n) => { for (const k of ['aA', 'aB', 'aC']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < n; i++) g.attributes.aA.setW(i, -99); g.instanceCount = n; g.userData.keepCPU = true; };
function made() {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(2, 2, 2).toNonIndexed(), w = new THREE.CylinderGeometry(1, 1, 2, 14).rotateZ(Math.PI / 2).toNonIndexed(), n = b.attributes.position.count, N = n + w.attributes.position.count, S = new Float32Array(N).fill(1, n);
  for (const k of ['position', 'normal']) { const a = new Float32Array(N * 3); a.set(b.attributes[k].array); a.set(w.attributes[k].array, n * 3); g.setAttribute(k, new THREE.BufferAttribute(a, 3)); } g.setAttribute('aS', new THREE.BufferAttribute(S, 1)); inst(g, AT_ONCE * BITS); b.dispose(); w.dispose();
  const f = new THREE.InstancedBufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); f.setIndex([0, 1, 2, 0, 2, 3]); inst(f, AT_ONCE * PUFFS);
  const U = { uT: { value: 0 } }, bits = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BIT_VS, fragmentShader: BIT_FS, uniforms: U, side: THREE.DoubleSide })), fire = new THREE.Mesh(f, new THREE.ShaderMaterial({ vertexShader: FIRE_VS, fragmentShader: FIRE_FS, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  O = new THREE.Group(); O.name = 'salad wreck'; for (const [m, k, r] of [[bits, 'bits', 0], [fire, 'fire', 10]]) { m.name = m.material.name = 'salad wreck ' + k; m.frustumCulled = false; m.renderOrder = r; m.raycast = () => {}; O.add(m); } O.visible = false; O.U = U; O.G = [g.attributes, f.attributes]; return O;
}
const col = new THREE.Color();
// (them there's no car round: a bike's two wheels, and otherwise only sparks and scraps. Nobody's in bits)
const PEOPLE = { oliver6: [0, 0], oliver7: [], ronnie6: [] };
export const wreck = {
  dx: 0, dz: 0,      // (how far off the spot the last one's fire drifts: the camera looks there)
  get obj() { return O || made(); }, get on() { return hot > 0; },
  go(id, side, x, y, z, vx = 0, vy = 0, vz = 0) {
    const [B, F] = this.obj.G, c = carOf(id).c, q = Math.min(1, 15 / (Math.hypot(vx, vz) || 1)), X = vx * q, Z = vz * q; let i = at * BITS, j = at * PUFFS; at = (at + 1) % AT_ONCE; y = Math.max(0.2, y); this.dx = X * 0.22; this.dz = Z * 0.22;
    // the bits: four wheels, the bonnet, the boot, two doors, two bumpers, the engine, and what's left of the trim
    const P = PEOPLE[id], KIND = P || [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4]; for (let n = 0; n < BITS; n++, i++) { const k = n < KIND.length ? KIND[n] : 5, a = R() * 6.283, s = 2 + R() * (k === 5 ? 7 : 4.5); B.aA.setXYZW(i, x + Math.cos(a) * 0.3, y + 0.1, z + Math.sin(a) * 0.3, T); B.aB.setXYZW(i, X * (0.35 + R() * 0.45) + Math.cos(a) * s, 3.4 + R() * (k === 5 ? 6 : 4.6), Z * (0.35 + R() * 0.45) + Math.sin(a) * s, R() * 50); col.set(P && k === 5 ? '#c9ced6' : k === 0 ? '#c9ced6' : k === 4 ? '#4a4d55' : k === 3 ? '#aeb4bd' : n % 2 ? c[1] : c[0]); B.aC.setXYZW(i, col.r, col.g, col.b, k); }
    const put = (k, size, life, dx, dy, dz, wait = 0, r = 0) => { const a = R() * 6.283; F.aA.setXYZW(j, x + Math.cos(a) * r, y + R() * r, z + Math.sin(a) * r, T + wait); F.aB.setXYZW(j, dx, dy, dz, R() * 10); F.aC.setXYZW(j, k, size, life, side); j++; }, way = (s, lift, along) => { const a = R() * 6.283, u = R(), w = s * (0.35 + 0.65 * R()); return [X * along + Math.cos(a) * w * Math.sqrt(1 - u * u), lift + u * w, Z * along + Math.sin(a) * w * Math.sqrt(1 - u * u)]; };
    put(0, 7, 0.32, 0, 0, 0); put(1, 7.5, 0.7, 0, 0, 0); for (let n = 0; n < 12; n++) put(2, 0.9 + R() * 1.0, 0.65 + R() * 0.45, ...way(6.5, 1.2, 0.75), R() * 0.06, 0.35); for (let n = 0; n < 10; n++) put(3, 1.1 + R() * 1.1, 1.5 + R() * 1.2, ...way(3.2, 1.8, 0.55), 0.18 + R() * 0.35, 0.5); for (let n = 24; n < PUFFS; n++) put(4, 0.022 + R() * 0.02, 0.5 + R() * 0.8, ...way(15, 2.5, 0.7));
    for (const A of [B, F]) for (const k of ['aA', 'aB', 'aC']) A[k].needsUpdate = true; hot = LIFE + 0.1; O.visible = true;
  },
  update(dt) { if (!O) return; dt = Math.min(0.1, Math.max(0, dt || 0)); if (hot <= 0) { if (T > 900) { T = 0; for (const A of O.G) { for (let i = 0; i < A.aA.count; i++) A.aA.setW(i, -99); A.aA.needsUpdate = true; } } O.visible = false; T += dt; return; } T += dt; hot -= dt; O.U.uT.value = T; O.visible = true; },
  dispose() { if (!O) return; O.removeFromParent(); for (const m of O.children) { m.geometry.dispose(); m.material.dispose(); } O = null; T = hot = at = 0; },
};
