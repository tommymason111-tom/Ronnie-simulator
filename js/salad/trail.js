// ROCKET SALAD: what comes out of the back of everybody's car on the boost (data.js CARS[id].trail: chilli, hearts, gold, froth...). One draw for the lot
//   scene.add(trail.obj) once;  trail.puff(id, side, x, y, z, vx, vy, vz) as often as you like;  trail.update(dt) each frame;  trail.dispose()
import * as THREE from 'three';
import { CARS } from './data.js';

const MOST = 600, KIND = ['smoke', 'chilli', 'petals', 'gold', 'hearts', 'froth', 'dust', 'likes', 'notes', 'clover', 'fizz', 'bubbles', 'flames', 'sparks', 'hair', 'slime'];
const V = [`attribute vec4 aA, aB; uniform float uT; varying vec2 vQ; varying vec4 vC; varying float vK; void main() { float t = uT - aB.w, L = 0.75, k = t / L; vQ = position.xy; vK = aA.w; vC = vec4(1.0, 0.8, 0.5, 1.0 - k); vec4 m = viewMatrix * vec4(aA.xyz + aB.xyz * t * (1.0 - 0.4 * k), 1.0); m.xy += position.xy * (0.08 + 0.22 * k); gl_Position = t >= 0.0 && k < 1.0 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec4 vC; varying float vK; void main() { float a = smoothstep(1.0, 0.2, length(vQ)) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * a, a * 0.5); }`];
let O = null, at = 0, T = 0, hot = 0;
function made() {
  const g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of ['aA', 'aB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } for (let i = 0; i < MOST; i++) g.attributes.aB.setW(i, -99); g.instanceCount = MOST;
  const m = new THREE.ShaderMaterial({ vertexShader: V[0], fragmentShader: V[1], uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), o = new THREE.Mesh(g, m); o.name = 'salad trail'; o.frustumCulled = false; o.renderOrder = 9; o.raycast = () => {}; return o;
}
export const trail = {
  get obj() { return O || (O = made()); },
  puff(id, side, x, y, z, vx = 0, vy = 0, vz = 0) { const g = this.obj.geometry.attributes, k = Math.max(0, KIND.indexOf((CARS[id] || {}).trail)); g.aA.setXYZW(at, x, y, z, k + (side ? 32 : 0)); g.aB.setXYZW(at, vx, vy, vz, T); at = (at + 1) % MOST; g.aA.needsUpdate = g.aB.needsUpdate = true; hot = 1.2; },
  update(dt) { if (!O) return; T += Math.min(0.1, Math.max(0, dt || 0)); O.material.uniforms.uT.value = T; hot -= dt; O.visible = hot > 0; },
  dispose() { if (!O) return; if (O.parent) O.parent.remove(O); O.geometry.dispose(); O.material.dispose(); O = null; at = 0; T = 0; },
};
