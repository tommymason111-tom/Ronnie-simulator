// RACE A MATE: EVERYBODY'S CARS (docs/modes/trolley.md). They're ROCKET LEAGUE's (js/salad/cars.js: the same files, shapes, wheels, flames and driver, whichever of theirs somebody's picked in DYLAN'S
// DINGERS), stood on this road and in this sun instead of the bowl's: LAND is what's different, handed to make(). Two draws each
//   await fetchCars(ids) (car ids); new Cars(n): seat(slot, who, colour, car id), put(slot, ...), hide(slot), dispose(); R[slot].info: how tall it is and where its driver's eyes are
import * as THREE from 'three';
import { make, forMatch, warm, drop, trail, SRC, LOOK } from '../salad/cars.js';
import { SRC as MEN } from '../salad/men.js';
import { CAR } from '../salad/sim.js';
import { U, SUN, CARLIGHT } from './look.js';
import { groundY } from './track.js';
export { forMatch as fetchCars, warm, drop, trail };
export const RIDE = CAR.RIDE; const { abs } = Math;

// what a shiny panel shows: the sky over the fields with the sun in it, or Lidl's ceiling lights
const HERE = `
  const vec3 LK = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)}); ${CARLIGHT}
  uniform float uNd, uGo; float rmS = 1.0; bool rmI = false;
  vec3 env(vec3 r) { if (rmI) { vec3 c = mix(vec3(0.20, 0.19, 0.18), vec3(0.62, 0.64, 0.66), smoothstep(-0.2, 0.5, r.y)); return c + vec3(1.0, 1.02, 1.05) * smoothstep(0.10, 0.03, abs(abs(r.x) - 0.32)) * smoothstep(0.35, 0.8, r.y) * 1.3; }
    vec3 c = mix(vec3(0.15, 0.15, 0.12), vec3(0.72, 0.77, 0.82), smoothstep(-0.16, 0.05, r.y)); c = mix(c, vec3(0.22, 0.39, 0.70), smoothstep(0.03, 0.7, r.y)); float s = dot(r, LK); return c + vec3(1.0, 0.98, 0.95) * (smoothstep(0.955, 0.985, s) * 3.0 + smoothstep(0.55, 1.0, s) * 0.5) * rmS; }
`, AFTER = `#include <colorspace_fragment>\n    gl_FragColor.rgb = rmAir(gl_FragColor.rgb, vP);`;
const swap = (s, L) => L.reduce((a, [x, y]) => { if (!a.includes(x)) throw new Error('race cars: ' + x.slice(0, 60)); return a.replace(x, () => y); }, s);
const DOTS = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))', LAND = {
  body: [SRC.body[0], swap(SRC.body[1], [[LOOK, HERE], ['float nl = max(0.0, dot(N, LK)),', 'rmI = rmIn(vP); rmS = rmI ? rmBeam(vP) * 0.9 : rmVis(vP + N * 0.10 + uSun * 0.08); float nl = max(0.0, dot(N, LK)) * rmS,'],
    // (somebody coming past the camera goes to nothing as they reach it: you'd be looking out of the inside of their car)
    ['void main() {', `void main() { if (${DOTS} >= uGo) discard; { float nd = distance(vP, cameraPosition); if (nd < 1.3 * uNd && ${DOTS} > (nd - 0.7) / 0.6) discard; }`],
    ['vec3 li = mix(vec3(0.16, 0.30, 0.12), vec3(0.62, 0.62, 0.86), up) * ao * ao + vec3(1.75, 1.55, 1.25) * nl', 'vec3 li = (rmI ? mix(vec3(0.34, 0.33, 0.32), vec3(1.25, 1.27, 1.30), up) : mix(vec3(0.23, 0.22, 0.19), vec3(0.55, 0.63, 0.80), up)) * ao * ao + vec3(1.95, 1.91, 1.85) * nl'], ['#include <colorspace_fragment>', AFTER]])],
  shine: [SRC.shine[0], swap(SRC.shine[1], [[LOOK, HERE], ['void main() { float k = vQ.z; vec4 o;', `void main() { float k = vQ.z; vec4 o; rmI = rmIn(vP); rmS = rmI ? 0.0 : rmVis(vP); if (${DOTS} >= uGo) discard; { float nd = distance(vP, cameraPosition); if (nd < 1.3 * uNd && ${DOTS} > (nd - 0.7) / 0.6) discard; }`], ['vec3 c = mix(vec3(3.2, 2.6, 1.9), mix(vC.rgb, uSide, 0.35) * 2.4,', 'vec3 c = mix(vec3(1.10, 0.46, 0.08), mix(vC.rgb, uSide, 0.35) * 0.9,'], ['o = vec4(gl, s * 0.72 + g * 0.10) * uFire.y * e;', 'o = vec4(0.0, 0.0, 0.0, (s * 0.62 + g * 0.12) * pow(uFire.y, 9.0) * e);']])],
  // (whoever's driving: js/salad/men.js. Their skin and clothes, in the same light)
  man: swap(MEN[1], [['const vec3 LK = vec3(-0.412, 0.824, 0.389);', `const vec3 LK = vec3(${SUN.x.toFixed(4)}, ${SUN.y.toFixed(4)}, ${SUN.z.toFixed(4)}); ${CARLIGHT}\n  uniform float uNd, uGo;`], ['void main() {', `void main() { if (${DOTS} >= uGo) discard; { float nd = distance(vP, cameraPosition); if (nd < 1.3 * uNd && ${DOTS} > (nd - 0.7) / 0.6) discard; } bool rmI = rmIn(vP);`],
    ['sh = smoothstep(0.12, 0.75, ao);', 'sh = smoothstep(0.12, 0.75, ao) * (rmI ? rmBeam(vP) * 0.9 : rmVis(vP + N * 0.10 + uSun * 0.08));'], ['mix(vec3(0.27, 0.28, 0.24), vec3(0.60, 0.61, 0.70), up)', '(rmI ? mix(vec3(0.34, 0.33, 0.32), vec3(1.10, 1.12, 1.15), up) : mix(vec3(0.27, 0.26, 0.23), vec3(0.55, 0.61, 0.72), up))'], ['#include <colorspace_fragment>', AFTER]]),
  U: { uShade: U.uShade, uShM: U.uShM, uSun: U.uSun },
  // how far up it is, and which way the ground faces there
  ground(x, y, z, n) { const g = groundY(x, z), e = 0.35; let a = groundY(x + e, z) - groundY(x - e, z), b = groundY(x, z + e) - groundY(x, z - e); if (abs(a) > 0.5) a = 0; if (abs(b) > 0.5) b = 0; const l = Math.hypot(a, 2 * e, b); n[0] = -a / l; n[1] = 2 * e / l; n[2] = -b / l; return y - g; },
};

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), CC = new THREE.Color(), FR = new THREE.Frustum(), PV = new THREE.Matrix4(), SP = new THREE.Sphere(new THREE.Vector3(), 1.5), CP = new THREE.Vector3(), CD = new THREE.Vector3();
// The same car for further off than FAR: corners within 3 cm of each other that face the same way, move together and are the same colour (and the same bit of a picture) are one corner, and what's left of no size isn't drawn (about a third of it: a detail of two pixels at most). It's more of the same list of corners, on the end of it, so there's nothing else to send; whoever else draws this car gets the first part, as ever
const FAR = 14, CELL = 8192 * 0.03;
function lighter(g) {
  if (g.userData.far || !g.index || !g.index.array || !g.index.array.length || !g.attributes.position.array || !g.attributes.position.array.length) return; const I = g.index.array, A = g.attributes, p = A.position, n = A.aN, m = A.aM, c = A.aC, u = A.aU, at = new Map(), to = new Int32Array(p.count).fill(-1), O = [];
  const one = (v) => { if (to[v] >= 0) return to[v]; const x = n.getX(v), y = n.getY(v), z = n.getZ(v), a = Math.abs(x), b = Math.abs(y), d = Math.abs(z), f = a > b && a > d ? (x > 0 ? 0 : 1) : b > d ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5, k = [Math.round(p.getX(v) / CELL), Math.round(p.getY(v) / CELL), Math.round(p.getZ(v) / CELL), f, m.getW(v), Math.round(n.getW(v) * 4), Math.round(c.getX(v) * 6), Math.round(c.getY(v) * 6), Math.round(c.getZ(v) * 6), Math.round(m.getW(v) * 255) % 4 ? Math.round(u.getX(v) * 24) + '/' + Math.round(u.getY(v) * 24) : ''].join(); let r = at.get(k); if (r === undefined) at.set(k, r = v); return to[v] = r; };
  for (let i = 0; i < I.length; i += 3) { const a = one(I[i]), b = one(I[i + 1]), d = one(I[i + 2]); if (a !== b && b !== d && a !== d) O.push(a, b, d); }
  const X = new I.constructor(I.length + O.length); X.set(I); X.set(O, I.length); g.setIndex(new THREE.BufferAttribute(X, 1)); g.setDrawRange(0, I.length); g.userData.far = [I.length, O.length]; }
export class Cars {
  constructor(n) { this.n = n; this.obj = new THREE.Group(); this.obj.name = 'race cars'; this.R = new Array(n).fill(null); this.key = ''; this.obj.add(trail.obj); trail.obj.material.uniforms.uLit.value = 0.6; trail.obj.material.uniforms.uNear.value = 3; trail.ground = groundY;      /* (in the sun they burnt out to white blobs, and they filled the bottom of the picture as the camera went through them) */ }
  // who's in it (null: nobody), their colour, and which of their cars it is
  seat(i, who, col, id) {
    const was = this.R[i]; if (was && (!who || was.id !== id)) { this.R[i] = null; was.car.obj.removeFromParent(); was.car.dispose(true); } if (!who) return;
    if (!this.R[i]) { const car = make(id, 0, null, false, LAND), k = car.neck; car.obj.visible = false; this.obj.add(car.obj); { const b = car.obj.children[0], g = b.geometry; lighter(g); if (g.userData.far) { const [n, f] = g.userData.far, r = b.userData; b.onBeforeRender = () => { if (r.off) g.setDrawRange(n, f); }; b.onAfterRender = () => g.setDrawRange(0, n); } } const go = { value: 1.01 }; for (const m of car.obj.children) { m.material.uniforms.uNd = { value: 1 }; m.material.uniforms.uGo = go; } this.R[i] = { id, who, car, go, look: 0, to: { x: 0, y: 0, z: 0 }, lt: 2 + i % 5, lk: 0, S: { x: 0, y: 0, z: 0, q: [0, 0, 0, 1], vx: 0, vy: 0, vz: 0, steer: 0, on: true, burn: 0, roll: 0, out: 0 }, info: { top: car.top + RIDE, neck: k } }; }
    this.R[i].who = who; if (col !== undefined) this.colour(i, col); }
  colour(i, c) { CC.set(c); const r = this.R[i]; if (r) r.car.colour(CC); }
  // (you're sat in it: it doesn't go to nothing for being close)
  inside(i, on) { const r = this.R[i]; if (r) for (const m of r.car.obj.children) m.material.uniforms.uNd.value = on ? 0 : 1; }
  hide(i) { const r = this.R[i]; if (r) r.car.obj.visible = false; }
  // h: { roll: out of the bend, pitch, tilt: the ground's under it; vx, vy, vz, steer, air, burn }
  put(i, x, y, z, a, h, dt) { const r = this.R[i]; if (!r) return; const s = r.S; r.a = a; E.set(h.pitch || 0, a, h.tilt || 0); Q.setFromEuler(E); s.q[0] = Q.x; s.q[1] = Q.y; s.q[2] = Q.z; s.q[3] = Q.w; s.x = x; s.y = y + RIDE; s.z = z; s.vx = h.vx; s.vy = h.vy; s.vz = h.vz; s.steer = h.steer; s.on = !h.air; s.burn = h.burn; s.roll = h.roll; /* (who's next to them, or up the road and round the bend) */ { const a2 = a + r.look - s.steer * 0.35, o = r.to; o.x = x + Math.sin(a2) * 8; o.y = y + 0.8; o.z = z + Math.cos(a2) * 8; } r.car.set(s, dt, r.to); }
  // who's next to them: a look across now and then, held, and back to the road for a good few seconds. Never a shake
  glance(dt) { this.R.forEach((r, i) => { if (!r) return; r.lt -= dt; if (r.lt < 0) { if (r.lk) { r.lk = 0; r.lt = 2.5 + Math.random() * 4; } else { let b = 0, bd = 2.3; const s = Math.sin(r.a || 0), k = Math.cos(r.a || 0); this.R.forEach((q, j) => { if (!q || j === i) return; const x = q.S.x - r.S.x, z = q.S.z - r.S.z, u = x * s + z * k, v = x * k - z * s; if (Math.abs(v) > 0.5 && Math.abs(v) < bd && u > -1.1 && u < 1.6) { bd = Math.abs(v); b = Math.sign(v) * Math.min(1.15, Math.atan2(Math.abs(v), Math.max(0.4, u + 0.3))); } }); r.lk = b; r.lt = b ? 0.9 + Math.random() * 0.7 : 0.4; } } r.look += (r.lk - r.look) * (1 - Math.exp(-dt * 7)); }); }
  // whoever's out of the picture isn't drawn: about 10,000 triangles each (a metre and a half round them: the car, its flames and its glow)
  // me, k: whoever's dropping back past your own car goes to nothing before they fill the picture under it (as the names do): all there level with you, gone a metre behind. k: how much of that there is (none while the camera's going round somebody)
  cull(cam, me = -1, k = 0) { cam.getWorldDirection(CD); CP.setFromMatrixPosition(cam.matrixWorld); const o = this.R[me], own = o ? (o.S.x - CP.x) * CD.x + (o.S.z - CP.z) * CD.z : 0; this.R.forEach((r, i) => { if (!r) return; const d = (r.S.x - CP.x) * CD.x + (r.S.z - CP.z) * CD.z, u = Math.min(1, Math.max(0, (d - own + 1.15) / 0.4)); r.go.value = i === me || !o ? 1.01 : 1.01 - k * (1 - u * u * (3 - 2 * u)) * 1.01; if (r.go.value < 0.02) r.car.obj.visible = false; });
    this.out(cam); }
  gone(i) { const r = this.R[i]; return !!r && r.go.value < 0.5; }
  out(cam) { cam.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const r of this.R) if (r && r.car.obj.visible) { SP.center.set(r.S.x, r.S.y + 0.3, r.S.z); r.car.obj.visible = FR.intersectsSphere(SP); const u = r.car.obj.children[0].userData, d = CP.setFromMatrixPosition(cam.matrixWorld).distanceTo(SP.center); u.off = d > (u.off ? FAR - 0.7 : FAR); } }
  dispose() { for (const r of this.R) if (r) { r.car.obj.removeFromParent(); r.car.dispose(); } this.R.fill(null); trail.dispose(); this.obj.removeFromParent(); }
}
