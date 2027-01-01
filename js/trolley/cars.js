// RACE A MATE: EVERYBODY'S CARS (docs/modes/trolley.md). They're ROCKET LEAGUE's (js/salad/cars.js: the same files, shapes, wheels, flames and driver, whichever of theirs somebody's picked in DYLAN'S
// DINGERS), stood on this road and in this sun instead of the bowl's: LAND is what's different, handed to make(). Two draws each
//   await fetchCars(ids) (car ids); new Cars(n): seat(slot, who, colour, car id), put(slot, ...), hide(slot), dispose(); R[slot].info: how tall it is and where its driver's eyes are
import * as THREE from 'three';
import { make, forMatch, warm, drop, trail, SRC, LOOK } from '../salad/cars.js';
import { CAR } from '../salad/sim.js';
import { U, SUN, CARLIGHT } from './look.js';
import { groundY } from './track.js';
export { forMatch as fetchCars, warm, drop, trail };
export const RIDE = CAR.RIDE; const { abs } = Math;

// what a shiny panel shows: the sky over the fields with the sun low in it, or Lidl's ceiling lights
const HERE = `
  const vec3 LK = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)}); ${CARLIGHT}
  uniform float uNd; float rmS = 1.0; bool rmI = false;
  vec3 env(vec3 r) { if (rmI) { vec3 c = mix(vec3(0.20, 0.19, 0.18), vec3(0.62, 0.64, 0.66), smoothstep(-0.2, 0.5, r.y)); return c + vec3(1.0, 1.02, 1.05) * smoothstep(0.10, 0.03, abs(abs(r.x) - 0.32)) * smoothstep(0.35, 0.8, r.y) * 1.3; }
    vec3 c = mix(vec3(0.17, 0.15, 0.10), vec3(0.78, 0.68, 0.52), smoothstep(-0.16, 0.05, r.y)); c = mix(c, vec3(0.24, 0.38, 0.66), smoothstep(0.03, 0.7, r.y)); float s = dot(r, LK); return c + vec3(1.0, 0.84, 0.58) * (smoothstep(0.955, 0.985, s) * 3.0 + smoothstep(0.55, 1.0, s) * 0.5) * rmS; }
`, AFTER = `#include <colorspace_fragment>\n    gl_FragColor.rgb = rmAir(gl_FragColor.rgb, vP);`;
const swap = (s, L) => L.reduce((a, [x, y]) => { if (!a.includes(x)) throw new Error('race cars: ' + x.slice(0, 60)); return a.replace(x, () => y); }, s);
const DOTS = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))', LAND = {
  body: [SRC.body[0], swap(SRC.body[1], [[LOOK, HERE], ['float nl = max(0.0, dot(N, LK)),', 'rmI = rmIn(vP); rmS = rmI ? rmBeam(vP) * 0.9 : rmVis(vP + N * 0.10 + uSun * 0.08); float nl = max(0.0, dot(N, LK)) * rmS,'],
    // (somebody coming past the camera goes to nothing as they reach it: you'd be looking out of the inside of their car)
    ['void main() {', `void main() { { float nd = distance(vP, cameraPosition); if (nd < 1.3 * uNd && ${DOTS} > (nd - 0.7) / 0.6) discard; }`],
    ['vec3 li = mix(vec3(0.16, 0.30, 0.12), vec3(0.62, 0.62, 0.86), up) * ao * ao + vec3(1.75, 1.55, 1.25) * nl', 'vec3 li = (rmI ? mix(vec3(0.34, 0.33, 0.32), vec3(1.25, 1.27, 1.30), up) : mix(vec3(0.26, 0.21, 0.14), vec3(0.50, 0.60, 0.84), up)) * ao * ao + vec3(2.5, 1.95, 1.28) * nl'], ['#include <colorspace_fragment>', AFTER]])],
  shine: [SRC.shine[0], swap(SRC.shine[1], [[LOOK, HERE], ['void main() { float k = vQ.z; vec4 o;', `void main() { float k = vQ.z; vec4 o; rmI = rmIn(vP); rmS = rmI ? 0.0 : rmVis(vP); { float nd = distance(vP, cameraPosition); if (nd < 1.3 * uNd && ${DOTS} > (nd - 0.7) / 0.6) discard; }`], ['o = vec4(uSide * pow(g, 3.2) * 0.55, s * 0.72 + g * 0.10) * uFire.y * e;', 'o = vec4(0.0, 0.0, 0.0, (s * 0.62 + g * 0.12) * uFire.y * e);']])],
  U: { uShade: U.uShade, uShM: U.uShM, uSun: U.uSun },
  // how far up it is, and which way the ground faces there
  ground(x, y, z, n) { const g = groundY(x, z), e = 0.35; let a = groundY(x + e, z) - groundY(x - e, z), b = groundY(x, z + e) - groundY(x, z - e); if (abs(a) > 0.5) a = 0; if (abs(b) > 0.5) b = 0; const l = Math.hypot(a, 2 * e, b); n[0] = -a / l; n[1] = 2 * e / l; n[2] = -b / l; return y - g; },
};

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), CC = new THREE.Color(), FR = new THREE.Frustum(), PV = new THREE.Matrix4(), SP = new THREE.Sphere(new THREE.Vector3(), 1.5);
export class Cars {
  constructor(n) { this.n = n; this.obj = new THREE.Group(); this.obj.name = 'race cars'; this.R = new Array(n).fill(null); this.key = ''; this.obj.add(trail.obj); }
  // who's in it (null: nobody), their colour, and which of their cars it is
  seat(i, who, col, id) {
    const was = this.R[i]; if (was && (!who || was.id !== id)) { this.R[i] = null; was.car.obj.removeFromParent(); was.car.dispose(true); } if (!who) return;
    if (!this.R[i]) { const car = make(id, 0, LAND), i_ = car.info || {}, k = i_.neck || [0, 0.5, -0.1]; car.obj.visible = false; this.obj.add(car.obj); for (const m of car.obj.children) m.material.uniforms.uNd = { value: 1 }; this.R[i] = { id, who, car, S: { x: 0, y: 0, z: 0, q: [0, 0, 0, 1], vx: 0, vy: 0, vz: 0, steer: 0, on: true, burn: 0, roll: 0, out: 0 }, info: { top: car.top + RIDE, neck: k } }; }
    this.R[i].who = who; if (col !== undefined) this.colour(i, col); }
  colour(i, c) { CC.set(c); const r = this.R[i]; if (r) r.car.colour(CC); }
  // (you're sat in it: it doesn't go to nothing for being close)
  inside(i, on) { const r = this.R[i]; if (r) for (const m of r.car.obj.children) m.material.uniforms.uNd.value = on ? 0 : 1; }
  hide(i) { const r = this.R[i]; if (r) r.car.obj.visible = false; }
  // h: { roll: out of the bend, pitch, tilt: the ground's under it; vx, vy, vz, steer, air, burn }
  put(i, x, y, z, a, h, dt) { const r = this.R[i]; if (!r) return; const s = r.S; E.set(h.pitch || 0, a, h.tilt || 0); Q.setFromEuler(E); s.q[0] = Q.x; s.q[1] = Q.y; s.q[2] = Q.z; s.q[3] = Q.w; s.x = x; s.y = y + RIDE; s.z = z; s.vx = h.vx; s.vy = h.vy; s.vz = h.vz; s.steer = h.steer; s.on = !h.air; s.burn = h.burn; s.roll = h.roll; r.car.set(s, dt); }
  // whoever's out of the picture isn't drawn: about 10,000 triangles each (a metre and a half round them: the car, its flames and its glow)
  cull(cam) { cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const r of this.R) if (r && r.car.obj.visible) { SP.center.set(r.S.x, r.S.y + 0.3, r.S.z); r.car.obj.visible = FR.intersectsSphere(SP); } }
  dispose() { for (const r of this.R) if (r) { r.car.obj.removeFromParent(); r.car.dispose(); } this.R.fill(null); trail.dispose(); this.obj.removeFromParent(); }
}
