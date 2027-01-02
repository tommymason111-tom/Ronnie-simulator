// ROCKET LEAGUE: what comes out of the back of everybody's car on the boost (data.js CARS[id].trail: chilli, hearts, gold, froth...). One draw for the lot
//   scene.add(trail.obj) once;  trail.puff(id, side, x, y, z, vx, vy, vz) as often as you like;  trail.update(dt) each frame;  trail.dispose()
// (id: one of KIND, or a car, for the one it comes with.) The pictures: assets/salad/trails.webp (tools/salad/trails.py draws them, in KIND's order), handed over by js/salad/cars.js once it's here
import * as THREE from 'three';
import { carOf } from './garage.js';

const MOST = 640, LIFE = 0.8, KIND = ['smoke', 'chilli', 'petals', 'gold', 'hearts', 'froth', 'dust', 'likes', 'notes', 'clover', 'fizz', 'bubbles', 'flames', 'sparks', 'hair', 'slime',
  'confetti', 'chips', 'popcorn', 'feathers', 'snow', 'stars', 'leaves', 'ghosts', 'ducks', 'bolts', 'cash', 'lettuce', 'doughnuts', 'skulls', 'pizza', 'crowns'], N = KIND.length, AT = Object.fromEntries(KIND.map((k, i) => [k, i]));
// each: how it falls (m/s², up is more), how big it starts and ends (m), how it spins (radians/s); how much it glows, how far it's thrown about (m/s), how solid it is, 1 if it stays up the right way
const HOW = [[1.2, 0.12, 0.40, 0.8, -0.16, 0.5, 0.5, 0], [-3.4, 0.13, 0.11, 7, 0.25, 1.3, 1, 0], [-1.0, 0.11, 0.10, 5, 0.1, 1.4, 1, 0], [-3.6, 0.10, 0.10, 6, 0.6, 1.2, 1, 0], [1.6, 0.09, 0.19, 0.6, 0.35, 0.9, 1, 1], [-0.6, 0.13, 0.24, 1.2, 0.1, 0.9, 0.95, 0], [0.5, 0.16, 0.40, 1.6, 0, 1.0, 0.9, 0], [1.8, 0.10, 0.17, 0, 0.4, 0.9, 1, 1], [1.4, 0.11, 0.18, 0.4, 0.5, 1.1, 1, 1], [-1.4, 0.10, 0.15, 3, 0.25, 1.2, 1, 0], [1.6, 0.12, 0.20, 1.0, 0.3, 1.0, 0.9, 0], [1.3, 0.07, 0.21, 0.3, 0.3, 1.0, 0.9, 1], [1.4, 0.24, 0.06, 2, 1.6, 0.5, 0.25, 0], [-4.0, 0.12, 0.05, 9, 1.8, 2.2, 0.3, 0], [-1.6, 0.11, 0.14, 8, 0, 1.3, 1, 0], [-4.6, 0.13, 0.10, 2, 0.2, 1.1, 1, 0],
  [-1.6, 0.17, 0.19, 7, 0.15, 1.8, 1, 0], [-3.8, 0.15, 0.14, 6, 0.05, 1.3, 1, 0], [-2.6, 0.13, 0.15, 4, 0.1, 1.5, 1, 0], [-0.5, 0.14, 0.17, 1.6, 0.1, 1.3, 1, 0], [-0.5, 0.11, 0.15, 1.2, 0.4, 1.3, 1, 0], [0.6, 0.11, 0.18, 2, 0.5, 1.1, 1, 0], [-0.9, 0.13, 0.16, 3, 0.1, 1.4, 1, 0], [1.5, 0.12, 0.21, 0, 0.25, 0.9, 0.9, 1],
  [-2.4, 0.13, 0.16, 0, 0.1, 1.3, 1, 1], [0.0, 0.17, 0.14, 0, 1.2, 1.4, 0.7, 1], [-0.8, 0.15, 0.17, 3, 0.05, 1.4, 1, 0], [-1.6, 0.14, 0.16, 4, 0.05, 1.3, 1, 0], [-3.0, 0.13, 0.15, 5, 0.05, 1.2, 1, 0], [1.0, 0.11, 0.18, 0, 0.15, 1.0, 1, 1], [-2.8, 0.15, 0.16, 4, 0.05, 1.2, 1, 0], [1.2, 0.12, 0.18, 0, 0.4, 1.0, 1, 1]];
const list = (k) => `vec4[${N}](${HOW.map(h => 'vec4(' + h.slice(k, k + 4).map(v => v.toFixed(2)).join(', ') + ')').join(', ')})`;
const VS = `attribute vec4 aA, aB; uniform float uT, uNear; varying vec2 vQ, vU; varying vec4 vH; varying vec3 vS;
  const vec4 K0[${N}] = ${list(0)}; const vec4 K1[${N}] = ${list(4)};
  float h1(float n) { return fract(sin(n) * 43758.5453); }
  void main() { float t = uT - aB.w, k = t / ${LIFE.toFixed(2)}; if (t < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } float i = mod(aA.w, 32.0); int q = int(i + 0.5); vec4 a = K0[q], b = K1[q]; float s = aB.w * 91.7 + aA.x * 3.1 + aA.z * 1.7; vec3 r = vec3(h1(s), h1(s + 7.0), h1(s + 13.0)) * 2.0 - 1.0;
    vec3 p = aA.xyz + (aB.xyz * (1.0 - 0.45 * k) + r * b.y) * t + vec3(0.0, 0.5 * a.x * t * t, 0.0); float z = mix(a.y, a.z, sqrt(k)) * (0.8 + 0.5 * h1(s + 21.0)) * smoothstep(0.0, 0.09, k) * smoothstep(1.0, 0.72, k); p.y = max(p.y, z * 0.8); float g = b.w > 0.5 ? sin(t * 5.0 + s) * 0.3 : s + a.w * t * sign(r.x), c = cos(g), n = sin(g);
    vec4 m = viewMatrix * vec4(p, 1.0); m.xy += mat2(c, n, -n, c) * position.xy * z; vQ = position.xy; vU = vec2((mod(i, 16.0) + 0.5 + position.x * 0.48) / 16.0, (step(15.5, i) + 0.5 - position.y * 0.48) * 0.5); vH = vec4(b.x, b.z, k, uNear > 0.0 ? smoothstep(uNear * 0.45, uNear, -m.z) : 1.0); vS = aA.w > 31.5 ? vec3(0.006, 0.376, 1.0) : vec3(1.0, 0.195, 0.003); gl_Position = projectionMatrix * m; }`;
const FS = `uniform sampler2D uPics; uniform float uLit; varying vec2 vQ, vU; varying vec4 vH; varying vec3 vS;
  void main() { vec4 t = texture2D(uPics, vU); float d = min(1.0, length(vQ)), f = 1.0 - vH.z * vH.z, h = (1.0 - d) * (1.0 - d) * 0.28 * f; vec3 c = t.rgb * t.a * (0.92 + 1.5 * vH.x) * f + vS * h * (1.0 - t.a * vH.y); float a = t.a * vH.y * f; if (a + h < 0.006) discard; gl_FragColor = vec4(c * uLit, a) * vH.w;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
let O = null, at = 0, top = 1, T = 0, hot = 0, pics = null;
function made() {
  const g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of ['aA', 'aB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < MOST; i++) g.attributes.aB.setW(i, -99); g.instanceCount = MOST;
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uT: { value: 0 }, uLit: { value: 1 }, uNear: { value: 0 }, uPics: { value: pics } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), o = new THREE.Mesh(g, m); m.name = 'salad trail'; o.name = 'salad trail'; o.frustumCulled = false; o.renderOrder = 9; o.raycast = () => {}; return o;
}
export const trail = {
  get obj() { return O || (O = made()); },
  use(t) { pics = t; if (O) O.material.uniforms.uPics.value = t; },
  puff(id, side, x, y, z, vx = 0, vy = 0, vz = 0) { const g = this.obj.geometry.attributes, k = AT[id] ?? AT[carOf(id).trail] ?? 0, w = g.aB.array; { let i = 0; while (i < MOST && T - w[i * 4 + 3] < LIFE) i++; if (i < MOST) at = i; } if (at >= top) top = at + 1; g.aA.setXYZW(at, x, y, z, k + (side ? 32 : 0)); g.aB.setXYZW(at, vx, vy, vz, T); at = (at + 1) % MOST; g.aA.needsUpdate = g.aB.needsUpdate = true; hot = LIFE + 0.3; },
  update(dt) { if (!O) return; dt = Math.min(0.1, Math.max(0, dt || 0)); T += dt; if (T > 900 && hot <= 0) T = 0, O.geometry.attributes.aB.array.fill(-99), O.geometry.attributes.aB.needsUpdate = true; O.material.uniforms.uT.value = T; hot -= dt; O.visible = hot > 0; { const w = O.geometry.attributes.aB.array; while (top > 1 && T - w[top * 4 - 1] >= LIFE) top--; O.geometry.instanceCount = top; } },      // (only as many as there are: a puff goes in the first place that's free, and the last one still about is where the drawing stops)
  dispose() { if (!O) return; if (O.parent) O.parent.remove(O); O.geometry.dispose(); O.material.dispose(); O = null; at = 0; top = 1; T = 0; },
};
