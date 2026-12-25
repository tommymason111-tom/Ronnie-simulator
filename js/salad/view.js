// ROCKET SALAD: what's seen (docs/salad.md): everybody's car and the tomato put where the match says, the names over them, the camera and
// the replays. The cars' own shapes are js/salad/cars.js, the place is js/levels/bowl.js. Nothing's made here while it's being played.
import * as THREE from 'three';
import * as CARS_ from './cars.js';
import { shown } from './net.js';
import { BOWL, room, out } from './sim.js';
import { bowl } from '../levels/bowl.js';
const { min, max, abs, hypot, exp, atan2, asin, sin, cos, PI, tan } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), N3 = [0, 0, 0], RAD = PI / 180;
export const prefetch = (ids) => CARS_.prefetch(ids), warm = (r) => CARS_.warm(r), drop = () => CARS_.drop();

// ---- everybody's name over their car: one picture, one draw
class Names {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = 256; c.height = 480; this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter; this.said = '';
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = new THREE.InstancedBufferAttribute(new Float32Array(40), 4); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.at); g.instanceCount = 10;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, uniforms: { uT: { value: this.t }, uA: { value: 1 } },
      vertexShader: 'attribute vec4 aP; uniform float uA; varying vec2 vU; void main(){ vec4 p = viewMatrix * vec4(aP.xyz, 1.0); float s = clamp(-p.z * .034, .16, 1.3) * step(.0, aP.w); vU = vec2(position.x * .5 + .5, (9.0 - aP.w + position.y) / 10.0); p.xy += vec2(position.x * 2.67, position.y) * s * step(0.0, aP.w); gl_Position = aP.w < 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * p; }',
      fragmentShader: 'uniform sampler2D uT; varying vec2 vU; void main(){ vec4 c = texture2D(uT, vU); if (c.a < .02) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n\n }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.name = 'salad names'; this.mesh.raycast = () => {};
  }
  say(names, col) { const k = names.join('|'); if (k === this.said) return; this.said = k; const x = this.c.getContext('2d'); x.clearRect(0, 0, 256, 480); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; names.forEach((n, i) => { if (!n) return; let s = 30; do { x.font = `900 ${s}px "Archivo Black", "Arial Black", sans-serif`; s -= 2; } while (x.measureText(n).width > 236 && s > 12); x.lineWidth = 8; x.strokeStyle = 'rgba(6,8,32,.85)'; x.strokeText(n, 128, i * 48 + 25); x.fillStyle = col[i < 5 ? 0 : 1]; x.fillText(n, 128, i * 48 + 25); }); this.t.needsUpdate = true; }
  put(i, p, on) { this.at.setXYZW(i, p.x, p.y + 1.15, p.z, on ? i : -1); }
  // (cam: two that'd be on top of each other: only the nearer one's shown)
  done(cam) { const A = this.at.array, S = this.S || (this.S = new Float32Array(30)), M = cam.matrixWorldInverse.elements, f = 1 / tan(cam.fov * RAD / 2), g = f / cam.aspect; for (let i = 0; i < 10; i++) { const x = A[i * 4], y = A[i * 4 + 1], z = A[i * 4 + 2], d = -(M[2] * x + M[6] * y + M[10] * z + M[14]); S[i * 3 + 2] = A[i * 4 + 3] < 0 || d < 0.3 ? 0 : d; S[i * 3] = (M[0] * x + M[4] * y + M[8] * z + M[12]) / d * g; S[i * 3 + 1] = (M[1] * x + M[5] * y + M[9] * z + M[13]) / d * f; }
    for (let i = 0; i < 10; i++) { const d = S[i * 3 + 2]; if (!d) continue; const s = clamp(d * 0.034, 0.16, 1.3); for (let j = 0; j < 10; j++) { const e = S[j * 3 + 2]; if (!e || e >= d || j === i) continue; const t = clamp(e * 0.034, 0.16, 1.3); if (abs(S[i * 3] - S[j * 3]) < (s / d + t / e) * 1.5 * g && abs(S[i * 3 + 1] - S[j * 3 + 1]) < (s / d + t / e) * 0.42 * f) { A[i * 4 + 3] = -1; break; } } }
    this.at.needsUpdate = true; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.t.dispose(); }
}

// ---- the last six seconds, thirty times a second: every car and the tomato, for the replay
const REC = 180, CAR_N = 13, ROW = 8 + 10 * CAR_N;
class Tape {
  constructor() { this.d = new Float32Array(REC * ROW); this.n = 0; this.t = 0; }
  put(m, dt) { this.t += dt; if (this.t < 1 / 30) return; this.t %= 1 / 30; const d = this.d, o = (this.n++ % REC) * ROW, b = m.ball; d[o] = b.x; d[o + 1] = b.y; d[o + 2] = b.z; for (let i = 0; i < 4; i++) d[o + 3 + i] = b.q[i]; for (let s = 0; s < 10; s++) { const c = m.cars[s], p = o + 8 + s * CAR_N; if (!c || c.out > 0) { d[p] = 0; continue; } d[p] = 1; d[p + 1] = c.x; d[p + 2] = c.y; d[p + 3] = c.z; for (let i = 0; i < 4; i++) d[p + 4 + i] = c.q[i]; d[p + 8] = c.steer; d[p + 9] = c.burn ? 1 : 0; d[p + 10] = hypot(c.vx, c.vy, c.vz); d[p + 11] = c.sup ? 1 : 0; d[p + 12] = c.on ? 1 : 0; } }
  clear() { this.n = 0; this.t = 0; }
  // how things were `ago` seconds before the last one kept, into P: { ball, cars }
  get(ago, P) { const f = this.n - 1 - ago * 30; if (f < max(0, this.n - REC)) return false; const i = Math.floor(f), k = f - i, d = this.d, a = (i % REC) * ROW, b = (min(this.n - 1, i + 1) % REC) * ROW, L = (j) => d[a + j] + (d[b + j] - d[a + j]) * k; const q = (o, j) => { let s = 0; for (let e = 0; e < 4; e++) s += d[a + j + e] * d[b + j + e]; let l = 0; for (let e = 0; e < 4; e++) { o[e] = d[a + j + e] * (1 - k) + d[b + j + e] * k * (s < 0 ? -1 : 1); l += o[e] * o[e]; } l = Math.sqrt(l) || 1; for (let e = 0; e < 4; e++) o[e] /= l; };
    P.ball.x = L(0); P.ball.y = L(1); P.ball.z = L(2); q(P.ball.q, 3); for (let s = 0; s < 10; s++) { const c = P.cars[s], j = 8 + s * CAR_N; c.out = d[a + j] && d[b + j] ? 0 : 1; if (c.out) continue; c.x = L(j + 1); c.y = L(j + 2); c.z = L(j + 3); q(c.q, j + 4); c.steer = L(j + 8); c.burn = d[a + j + 9] > 0; c.v = L(j + 10); c.sup = d[a + j + 11] > 0; c.on = d[a + j + 12] > 0; c.vx = c.v; c.vy = c.vz = 0; } return true; }
}

export class View {
  constructor(g) {
    this.g = g; this.scene = g.scene; this.root = new THREE.Group(); this.root.name = 'salad'; this.scene.add(this.root); this.cars = new Array(10).fill(null); this.tom = CARS_.tomato(); this.root.add(this.tom.obj); this.names = new Names(); this.root.add(this.names.mesh); this.fx = CARS_.trail; this.root.add(this.fx.obj);
    this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.sh = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1], steer: 0, on: true, burn: false, slip: 0, sup: false, out: 0, flip: -1 })); this.sb = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1] }; this.tape = new Tape(); this.play = { ball: { x: 0, y: 0, z: 0, q: [0, 0, 0, 1] }, cars: Array.from({ length: 10 }, () => ({ q: [0, 0, 0, 1], f: [0, 0, 1], slip: 0, flip: -1, out: 1 })) }; this.rep = null;
    this.last = { x: 0, y: 1, z: 0 }; this.dir = new THREE.Vector3(0, 0, -1); this.pos = new THREE.Vector3(0, 6, 20); this.look = 0; this.pitch = -0.2; this.yaw = PI; this.fresh = true; this.shake = 0; this.wide = 0; this.in = 1; this.off = 0; this.fov = 70; this.arrow = 0; this.pt = 0;
  }
  // who's in what: a car's only made again if it's somebody else's
  crew(m, names, col) { const old = []; for (let s = 0; s < 10; s++) { const c = m.cars[s], h = this.cars[s]; if (h && (!c || h.id !== c.id)) { old.push(h); this.cars[s] = null; } if (c && !this.cars[s]) { const car = CARS_.make(c.id, c.side); this.root.add(car.obj); this.cars[s] = { id: c.id, car }; } } for (const h of old) { h.car.obj.removeFromParent(); h.car.dispose(); } this.names.say(names, col); }      // (the old ones go last: a car that's only changed seats keeps its shapes)
  dispose() { for (const h of this.cars) if (h) { h.car.obj.removeFromParent(); h.car.dispose(); } this.cars.fill(null); this.tom.obj.removeFromParent(); if (this.tom.dispose) this.tom.dispose(); this.names.dispose(); this.fx.dispose(); this.root.removeFromParent(); CARS_.drop(); }

  // a frame. me: whose car you're in (-1: watching), o: { ball: look at the tomato, cam, tall }
  update(dt, m, me, o) {
    const live = !this.rep; if (live && (m.phase === 'play' || m.phase === 'goal' && m.pt < 0.05)) this.tape.put(m, dt); let src = m; if (this.rep) { const r = this.rep; r.t += dt * r.k; if (r.t >= r.len || !this.tape.get(max(0, r.from - r.t), this.play)) { this.rep = null; this.fresh = true; } else src = this.play; }
    // (ah: what's left over since the match's last step, driven on in a straight line, so nothing judders when the screen's not in step with it)
    const P = this.p, Q = this.q, ah = o.ahead || 0; for (let s = 0; s < 10; s++) { const h = this.cars[s], c = src.cars[s]; if (!h) { this.names.put(s, P, false); continue; } const on = !!c && !(c.out > 0); h.car.obj.visible = on; if (!on) { this.names.put(s, P, false); continue; } const d = this.sh[s]; shown(c, P, Q); if (live && ah) { P.x += c.vx * ah; P.y += c.vy * ah; P.z += c.vz * ah; } d.x = P.x; d.y = P.y; d.z = P.z; d.q[0] = Q.x; d.q[1] = Q.y; d.q[2] = Q.z; d.q[3] = Q.w; d.vx = c.vx || 0; d.vy = c.vy || 0; d.vz = c.vz || 0; d.steer = c.steer || 0; d.on = c.on; d.burn = !!c.burn; d.slip = c.slip || 0; d.sup = !!c.sup; d.flip = c.flip; h.car.set(d, dt); this.names.put(s, P, live ? s !== me : true); if (d.burn) this.smoke(s, h, d, dt); }
    this.names.done(o.cam); { const b = src.ball; shown(b, P, Q); if (live && ah && b.y > -5) { P.x += b.vx * ah; P.y = Math.max(BOWL.BR * 0.97, P.y + b.vy * ah); P.z += b.vz * ah; } const d = this.sb; d.x = P.x; d.y = P.y; d.z = P.z; d.q[0] = Q.x; d.q[1] = Q.y; d.q[2] = Q.z; d.q[3] = Q.w; this.tom.obj.visible = b.y > -5; if (b.y > -5) { this.tom.set(d); this.last.x = d.x; this.last.y = d.y; this.last.z = d.z; } bowl.ring(d.x, d.y, d.z, b.y > -5, live && m.phase === 'play' ? m.path : null); }
    this.fx.update(dt); bowl.pads(m.pads); this.rep ? this.repCam(dt, o.cam) : this.chase(dt, m, me, o); bowl.eye(o.cam.position);
  }
  smoke(s, h, d, dt) { h.pt = (h.pt || 0) + dt; if (h.pt < 0.016) return; h.pt = 0; const [x, y, z, w] = d.q, fx = 2 * (x * z + y * w), fy = 2 * (y * z - x * w), fz = 1 - 2 * (x * x + y * y); this.fx.puff(h.id, s < 5 ? 0 : 1, d.x - fx * 0.62, d.y - fy * 0.62 + 0.12, d.z - fz * 0.62, d.vx * 0.35 - fx * 3, d.vy * 0.35 - fy * 3 + 0.4, d.vz * 0.35 - fz * 3); }

  // ---- the camera. Behind your car on the line from the tomato through it, so both are always in sight: your car low in the picture, the tomato up in it. Looking ahead, it's
  // behind the way you're going. It never leaves the bowl, and nothing about it jumps
  chase(dt, m, me, o) {
    const cam = o.cam, tall = innerHeight > innerWidth, c = me >= 0 && this.cars[me] ? this.sh[me] : null, b = this.sb, gone = me >= 0 && m.cars[me] && m.cars[me].out > 0; const V = tall ? { fov: 76, D: 5.4, H: 1.75, low: 16, top: 29, under: 20, sink: 30 } : { fov: 58, D: 4.7, H: 1.5, low: 14, top: 21, under: 12, sink: 28 };
    if (!c || m.ball.y < -5 || gone) { this.stand(dt, m, cam, V, c); return; }
    // which way it looks along the floor: at the tomato, or the way you're going
    const v = hypot(c.vx, c.vz), q = c.q, fx = 2 * (q[0] * q[2] + q[1] * q[3]), fy = 2 * (q[1] * q[2] - q[0] * q[3]), fz = 1 - 2 * (q[0] * q[0] + q[1] * q[1]); let dx, dz, dy, far; const bx = b.x - c.x, by = b.y - c.y, bz = b.z - c.z, bd = hypot(bx, bz);
    if (o.ball) { dx = bx; dz = bz; far = bd; dy = by; } else { const k = v > 3 ? 1 : 0; dx = k ? c.vx + fx * 2 : fx; dz = k ? c.vz + fz * 2 : fz; far = 14; dy = c.on ? fy * 14 : 0; if (hypot(dx, dz) < 0.35) { dx = this.dir.x; dz = this.dir.z; } }
    const want = atan2(dx, dz); let a = want - this.yaw; a = atan2(sin(a), cos(a)); const rate = o.ball ? clamp((bd - 0.6) * 2.2, 0.6, 9) : 5; this.yaw += this.fresh ? a : clamp(a * (1 - exp(-dt * rate)), -dt * 6, dt * 6); const X = sin(this.yaw), Z = cos(this.yaw); this.dir.set(X, 0, Z);
    // how high it sits: lower as the tomato goes up, so it looks up past the car at it
    const up = clamp(atan2(dy, max(2.5, far)), -0.5, 1.15), rise = V.H - clamp(up, -0.35, 0.8) * 2.1, D = V.D - max(0, up) * 0.7 + (c.sup ? 0.5 : 0) + this.wide * 0.05; let n = 1, px, py, pz; const put = (n) => { px = c.x - X * D * n; py = c.y + max(0.35, rise) + (1 - n) * D * 0.45; pz = c.z - Z * D * n; };
    // (a wall's in the way: it comes in and goes up, and looks down at you, so you're never off to one side)
    put(1); if (room(px, py, pz) < 0.45) { let lo = 0, hi = 1; for (let i = 0; i < 6; i++) { n = (lo + hi) / 2; put(n); room(px, py, pz) < 0.45 ? hi = n : lo = n; } this.in += (lo - this.in) * (this.fresh ? 1 : 1 - exp(-dt * 14)); } else this.in += (1 - this.in) * (this.fresh ? 1 : 1 - exp(-dt * 6));
    put(this.in); { const d = room(px, py, pz); if (d < 0.45) { out(px, py, pz, N3); const e = 0.45 - d; px += N3[0] * e; py += N3[1] * e; pz += N3[2] * e; } }
    const k = this.fresh ? 1 : 1 - exp(-dt * 16); this.pos.x += (px - this.pos.x) * k; this.pos.y += (py - this.pos.y) * (this.fresh ? 1 : 1 - exp(-dt * (9 + min(12, abs(c.vy) * 0.8)))); this.pos.z += (pz - this.pos.z) * k; const E = this.pos;
    // where it points: your car this many degrees under the middle, unless that'd put the tomato off the top
    const cd = hypot(c.x - E.x, c.z - E.z), pc = atan2(c.y + 0.35 - E.y, max(0.8, cd)), pb = o.ball ? atan2(b.y - E.y, max(1, hypot(b.x - E.x, b.z - E.z))) : pc; let pt = pc + V.low * RAD; if (o.ball) pt = pb > pc ? clamp(pb - V.top * RAD, pt, pc + V.sink * RAD) : max(pc - V.top * RAD, min(pt, pb + V.under * RAD)); this.wide += ((o.ball ? clamp((abs(pb - pc) / RAD - (pb > pc ? V.top + V.sink : V.top + V.under) + 6) * 1.25, 0, 24) : 0) - this.wide) * (1 - exp(-dt * 5)); this.pitch += (clamp(pt, -1.25, 1.35) - this.pitch) * (this.fresh ? 1 : 1 - exp(-dt * 10)); this.fresh = false;
    const wide = (c.sup ? 7 : c.burn ? 3 : 0) + this.wide;      // (the two of them a long way apart, up and down: it takes in more)
    this.fov += (V.fov + wide - this.fov) * (1 - exp(-dt * 5)); let ay = this.yaw; if (o.ball) { const yc = atan2(c.x - E.x, c.z - E.z), yb = atan2(b.x - E.x, b.z - E.z), g = atan2(sin(yb - yc), cos(yb - yc)), w = clamp((cd - 0.5) / 1.5, 0, 1) * clamp((hypot(b.x - E.x, b.z - E.z) - 1) / 2, 0, 1), t = atan2(sin(yc + g * 0.6 - this.yaw), cos(yc + g * 0.6 - this.yaw)); this.off += (clamp(t * w, -0.6, 0.6) - this.off) * (1 - exp(-dt * 10)); } else this.off *= exp(-dt * 6); ay += this.off;
    // (whatever else: never your own car out of the picture. Turned just as far as it takes, about the camera's own spot)
    { const h = this.fov * RAD / 2, HY = h - 0.12, HX = Math.atan(tan(h) * cam.aspect) * 0.8, ux = c.x - E.x, uy = c.y + 0.35 - E.y, uz = c.z - E.z; for (let i = 0; i < 2; i++) { const z = max(0.05, ux * sin(ay) + uz * cos(ay)), x = ux * cos(ay) - uz * sin(ay), p = atan2(uy, z); this.pitch = clamp(this.pitch, max(-1.5, p - HY), min(1.5, p + HY)); const zz = max(0.05, z * cos(this.pitch) + uy * sin(this.pitch)), y = atan2(x, zz); if (abs(y) > HX) ay += (y - (y > 0 ? HX : -HX)) * clamp(cd / 1.2, 0, 1); } }
    this.aim(cam, E, ay, this.pitch, dt);
    // is it off to one side? (looking ahead only: looking at it, it's always there)
    if (o.ball) this.arrow = 0; else { let r = atan2(bx, bz) - this.yaw; r = atan2(sin(r), cos(r)); const h = Math.atan(tan(this.fov * RAD / 2) * cam.aspect) * 0.92; this.arrow = abs(r) < h ? 0 : r > 0 ? -1 : 1; }
  }
  // no car of your own in it (watching, or written off): from up at the side, following the tomato
  stand(dt, m, cam, V, c) { const b = this.last, s = this.fresh ? 1 : 1 - exp(-dt * 2.4), k = b.z > 0 ? 1 : -1, tx = clamp(b.x * 0.55, -16, 16), tz = clamp(b.z - (c ? k * 13 : 14 * (this.pos.z >= b.z ? -1 : 1)), -33, 33), ty = 7.5; this.pos.x += (tx - this.pos.x) * s; this.pos.y += (ty - this.pos.y) * s; this.pos.z += (tz - this.pos.z) * s; const E = this.pos; let a = atan2(b.x - E.x, b.z - E.z) - this.yaw; a = atan2(sin(a), cos(a)); const r = this.fresh ? 1 : 1 - exp(-dt * 5); this.yaw += a * r; this.pitch += (atan2(b.y - E.y, max(2, hypot(b.x - E.x, b.z - E.z))) - this.pitch) * r; this.fresh = false; this.fov += (V.fov - this.fov) * (1 - exp(-dt * 5)); this.arrow = 0; this.aim(cam, E, this.yaw, this.pitch, dt); }
  aim(cam, E, yaw, pitch, dt) { let x = 0, y = 0; if (this.shake > 0.002) { this.shake *= exp(-dt * 6); x = (Math.random() - 0.5) * this.shake; y = (Math.random() - 0.5) * this.shake; } cam.position.set(E.x + x, E.y + y, E.z); cam.rotation.set(pitch, yaw + PI, 0, 'YXZ'); if (abs(cam.fov - this.fov) > 0.05) { cam.fov = this.fov; cam.updateProjectionMatrix(); } }

  // ---- the goal again: the last `from` seconds of the tape, from beside the net it went in, k times as quick
  replay(side, from = 2.8, len = 2.9, k = 0.85) { if (this.tape.n < 40) return false; this.rep = { side, from: min(from, (min(this.tape.n, REC) - 2) / 30), t: 0, len, k }; const s = side ? 1 : -1, P = this.play; if (!this.tape.get(this.rep.from, P)) { this.rep = null; return false; } this.pos.set((P.ball.x >= 0 ? -1 : 1) * 10.5, 4.2, s * (BOWL.L - 5)); this.fresh = true; return true; }
  repCam(dt, cam) { const b = this.sb, E = this.pos, r = this.fresh ? 1 : 1 - exp(-dt * 7); let a = atan2(b.x - E.x, b.z - E.z) - this.yaw; a = atan2(sin(a), cos(a)); this.yaw += a * r; const d = hypot(b.x - E.x, b.z - E.z); this.pitch += (atan2(b.y - E.y, max(1, d)) - this.pitch) * r; this.fov += (clamp(1500 / max(12, d), 34, 72) - this.fov) * (this.fresh ? 1 : 1 - exp(-dt * 4)); this.fresh = false; this.arrow = 0; this.aim(cam, E, this.yaw, this.pitch, dt); }
  get replaying() { return !!this.rep; }
  endReplay() { this.rep = null; this.fresh = true; }
  bang(x, y, z, far = 30) { const E = this.pos, d = hypot(E.x - x, E.y - y, E.z - z); this.shake = max(this.shake, 0.6 * max(0, 1 - d / far)); }
}
