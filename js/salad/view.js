// ROCKET LEAGUE: what's seen (docs/salad.md): everybody's car and the ball put where the match says, the names over them, the camera and
// the replays. The cars' own shapes are js/salad/cars.js, the place is js/levels/bowl.js. Nothing's made here while it's being played.
import { outdoors } from '../levels/bowlsky.js';
import * as THREE from 'three';
import * as CARS_ from './cars.js';
import { ball } from './balls.js';
import { shown } from './net.js';
import { BOWL, room, out } from './sim.js';
import { Aura } from './aura.js';
import { Podium } from './podium.js';
import { bowl } from '../levels/bowl.js';
import { wreck } from './wreck.js';
const { min, max, abs, hypot, exp, atan2, asin, sin, cos, PI, tan } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), N3 = [0, 0, 0], RAD = PI / 180;
const HI = 2.1, BACK = 4.2, LOW = 1.4, FAR = 4.4;      // (the camera, m: how far over your car and how far behind it (1 and 2.7 on the real one's own settings; the owner, 2026-12-25: "slightly too low", and 2026-12-27: "still seems a bit low and too close"), the lowest it goes with a ball in the air (it went down to 0.34, on the grass), and how far out through the glass)
const NEAR = 5.5, PUSH = [26, 12], SPIN_ = 4.2;      // (on the ball: it looks no more steeply at one nearer than NEAR m than it would from there; how hard it may be pushed round, and up and down, rad/s/s, and the quickest it goes, rad/s)
const SOFT = 12, TURNS = 4, D = { x: 'vx', y: 'vy', z: 'vz' };      // (how stiff the spring to your car is, a second; the quickest it turns looking ahead, rad/s)
export const prefetch = (ids) => CARS_.prefetch(ids), forMatch = (ids) => CARS_.forMatch(ids), warm = (r) => CARS_.warm(r), drop = () => CARS_.drop();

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

// ---- the last six seconds, thirty times a second: every car and the ball, for the replay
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
    this.g = g; this.scene = g.scene; this.root = new THREE.Group(); this.root.name = 'salad'; this.scene.add(this.root); this.cars = new Array(10).fill(null); this.ball = ball(); this.root.add(outdoors(this.ball.obj)); this.names = new Names(); this.root.add(this.names.mesh); this.fx = CARS_.trail; this.root.add(this.fx.obj); this.wk = wreck; this.root.add(wreck.obj); this.wr = null; this.rk = 0; this.au = new Aura(); this.root.add(this.au.obj); this.pod = new Podium(this.root);
    this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.sh = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1], steer: 0, on: true, burn: false, slip: 0, sup: false, out: 0, flip: -1 })); this.sb = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1] }; this.tape = new Tape(); this.play = { ball: { x: 0, y: 0, z: 0, q: [0, 0, 0, 1] }, cars: Array.from({ length: 10 }, () => ({ q: [0, 0, 0, 1], f: [0, 0, 1], slip: 0, flip: -1, out: 1 })) }; this.rep = null;
    this.last = { x: 0, y: 1, z: 0 }; this.dir = new THREE.Vector3(0, 0, -1); this.pos = new THREE.Vector3(0, 6, 20); this.look = 0; this.pitch = -0.2; this.yaw = PI; this.fresh = true; this.shake = 0; this.sf = { x: 0, y: 0, z: 0, ex: 0, ey: 0, ez: 0, vx: 0, vy: 0, vz: 0, px: 1e9, py: 0, pz: 0 }; this.soft_ = {}; this.bf = { x: 0, y: 0, z: 0, ex: 0, ey: 0, ez: 0, vx: 0, vy: 0, vz: 0, px: 1e9, py: 0, pz: 0 }; this.bsoft = {}; this.gl = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; this.gf = { x: 0, y: 0, z: 0, ex: 0, ey: 0, ez: 0, vx: 0, vy: 0, vz: 0, px: 1e9, py: 0, pz: 0 }; this.gs = {}; this.yt = { v: 0, w: 0, a: 0 }; this.tt = { v: 0, w: 0, a: 0 }; this.yv = this.tum = 0; this.tilt = 0; this.wall = this.wx = this.wz = 0; this.back = 0; this.lx = this.ly = 0; this.sw = 1; this.was = null; this.fov = 90; this.arrow = 0; this.pt = 0;
  }
  // who's in what: a car's only made again if it's somebody else's
  // (which ball it is: balls.js)
  kick(kind) { if (this.ball.kind === kind) return; const o = this.ball; this.ball = ball(kind); this.root.add(outdoors(this.ball.obj)); o.obj.removeFromParent(); o.dispose(); }
  crew(m, names, col) { const old = []; for (let s = 0; s < 10; s++) { const c = m.cars[s], h = this.cars[s]; if (h && (!c || h.id !== (c.car || c.id))) { old.push(h); this.cars[s] = null; } if (c && !this.cars[s]) { const id = c.car || c.id, car = CARS_.make(id, c.side); this.root.add(outdoors(car.obj)); this.cars[s] = { id, car }; } if (c) this.cars[s].tr = c.tr; } for (const h of old) { h.car.obj.removeFromParent(); h.car.dispose(); } this.names.say(names, col); }      // (the old ones go last: a car that's only changed seats keeps its shapes)
  dispose() { for (const h of this.cars) if (h) { h.car.obj.removeFromParent(); h.car.dispose(); } this.cars.fill(null); this.ball.obj.removeFromParent(); this.ball.dispose(); this.names.dispose(); this.fx.dispose(); this.wk.dispose(); this.au.dispose(); this.pod.dispose(); this.root.removeFromParent(); CARS_.drop(); }

  // a frame. me: whose car you're in (-1: watching), o: { ball: look at the ball, cam, tall }
  update(dt, m, me, o) {
    if (this.pod.on) { const j = this.pod.update(dt, this, o.cam); bowl.dark(true); bowl.ring(0, 0, 0, false); bowl.eye(o.cam.position); this.cast(o.cam); return j; }      // (it's over: the podium has the lot)
    bowl.dark(false); const live = !this.rep; if (live && (m.phase === 'play' || m.phase === 'goal' && m.pt < 0.05)) this.tape.put(m, dt); let src = m; if (this.rep) { const r = this.rep; r.t += dt * r.k; if (r.t >= r.len || !this.tape.get(max(0, r.from - r.t), this.play)) { this.rep = null; this.fresh = true; } else src = this.play; }
    // (ah: what's left over since the match's last step, driven on in a straight line, so nothing judders when the screen's not in step with it)
    const P = this.p, Q = this.q, ah = o.ahead || 0; for (let s = 0; s < 10; s++) { const h = this.cars[s], c = src.cars[s]; if (!h) { this.names.put(s, P, false); continue; } const on = !!c && !(c.out > 0); h.car.obj.visible = on; if (!on) { this.names.put(s, P, false); continue; } const d = this.sh[s]; shown(c, P, Q); if (live && ah) { P.x += c.vx * ah; P.y += c.vy * ah; P.z += c.vz * ah; } d.x = P.x; d.y = P.y; d.z = P.z; d.q[0] = Q.x; d.q[1] = Q.y; d.q[2] = Q.z; d.q[3] = Q.w; d.vx = c.vx || 0; d.vy = c.vy || 0; d.vz = c.vz || 0; d.steer = c.steer || 0; d.on = c.on; d.burn = !!c.burn; d.slip = c.slip || 0; d.sup = !!c.sup; d.flip = c.flip; d.look = this.watch(h, d, src.ball, dt); h.car.set(d, dt); this.names.put(s, P, live ? s !== me : true); if (d.burn || d.sup) this.smoke(s, h, d, dt); if (m.R.power) { const ef = live ? c.ef : 0; this.au.car(s, ef, d.x, d.y, d.z); h.big = (h.big || 1) + ((ef === 7 ? 1.3 : 1) - (h.big || 1)) * (1 - exp(-dt * 9)); h.car.obj.scale.setScalar(h.big); } }
    this.names.done(o.cam); { const b = src.ball; shown(b, P, Q); if (live && ah && b.y > -5) { P.x += b.vx * ah; P.y = Math.max(m.br * 0.97, P.y + b.vy * ah); P.z += b.vz * ah; } const d = this.sb; d.x = P.x; d.y = P.y; d.z = P.z; d.q[0] = Q.x; d.q[1] = Q.y; d.q[2] = Q.z; d.q[3] = Q.w; this.ball.obj.visible = b.y > -5; if (b.y > -5) { this.ball.set(d); this.last.x = d.x; this.last.y = d.y; this.last.z = d.z; } bowl.ring(d.x, d.y, d.z, b.y > -5, live && m.phase === 'play' ? m.path : null, m.br); { const k = m.br / BOWL.BR; if (this.ball.obj.scale.x !== k) this.ball.obj.scale.setScalar(k); } this.au.ice(live && b.ice > 0, d.x, d.y, d.z, m.br); }
    this.fx.update(dt); this.wk.update(dt); this.au.update(dt); bowl.pads(m.pads); // (flat out: the picture opens up and the car pulls away from you, over a second or so. No speed lines, no kick and no hum: the owner doesn't want them. Some of it on the boost, all of it at full speed)
    { const c = !this.rep && me >= 0 && this.cars[me] && !(m.cars[me] && m.cars[me].out > 0) ? this.sh[me] : null, v = c ? hypot(c.vx, c.vy, c.vz) : 0, to = c && !this.fresh ? c.sup ? 1 : c.burn ? 0.3 + 0.3 * clamp((v - 9) / 12, 0, 1) : 0 : 0; this.rk += (to - this.rk) * (1 - exp(-dt * (to > this.rk ? 2.6 : 2))); if (this.fresh || this.rk < 0.004) this.rk = 0; }
    this.rep ? this.repCam(dt, o.cam) : this.chase(dt, m, me, o); bowl.eye(o.cam.position); this.cast(o.cam);
  }
  // everybody's shadow, where they are in this picture
  cast(cam) { const R = this.g.renderer; if (!R) return; this.cs = this.cs || []; this.cs.length = 0; for (const h of this.cars) if (h) this.cs.push(h.car); cam.updateMatrixWorld(); bowl.shadows(R, this.cs, this.ball.obj, cam, this.pod.on ? 1 : 2); }
  // where a driver's looking: a glance at the ball, held, then another once it's moved on; ahead when it's behind them or gone. (How far round from straight ahead, right's more)
  watch(h, d, b, dt) { const [x, y, z, w] = d.q, X = b.x - d.x, Y = b.y - d.y, Z = b.z - d.z, f = X * 2 * (x * z + y * w) + Y * 2 * (y * z - x * w) + Z * (1 - 2 * (x * x + y * y)), r = -(X * (1 - 2 * (y * y + z * z)) + Y * 2 * (x * y + z * w) + Z * 2 * (x * z - y * w)), a = atan2(r, f), to = b.y < -5 || abs(a) > 2.1 || d.flip >= 0 ? 0 : clamp(a, -1.15, 1.15); h.lt = (h.lt || 0) + dt; if (abs(to - (h.lw || 0)) > 0.3 && h.lt > 0.25 || h.lt > 1.6) { h.lw = to; h.lt = 0; } return h.lk = (h.lk || 0) + ((h.lw || 0) - (h.lk || 0)) * (1 - exp(-dt * 8)); }
  smoke(s, h, d, dt) { h.pt = (h.pt || 0) + dt; if (h.pt < (d.burn && d.sup ? 0.008 : 0.016)) return; h.pt = 0;      // (flat out on the boost: twice as thick)
    const [x, y, z, w] = d.q, fx = 2 * (x * z + y * w), fy = 2 * (y * z - x * w), fz = 1 - 2 * (x * x + y * y); this.fx.puff(h.tr || h.id, s < 5 ? 0 : 1, d.x - fx * 0.62, d.y - fy * 0.62 + 0.12, d.z - fz * 0.62, d.vx * 0.35 - fx * 3, d.vy * 0.35 - fy * 3 + 0.4, d.vz * 0.35 - fz * 3); }

  // ---- the camera: the real thing's (docs/salad.md): BACK behind a spot HI over your car (further and higher than it, the owner), 3 degrees down, a 90 degree picture (along the screen's long side), and a bit further back
  // the quicker you go. On the ball: the camera, the spot and the ball are in one straight line, so the ball's always in the middle and your car's always in the same place
  // under it, ON THE WALLS AND THE ROOF TOO (the owner, 2026-12-25: "ball cam goes strange, doesn't follow the ball"): `over` is up the SCREEN, not up the world, and the camera goes back
  // through the glass if that's where it has to be (bowl.eye takes away what's in the way). It used to stay in and squeeze up over the roof of your car, and the ball went off the top.
  // Looking up or down a wall you're on, it faces so the wall's under your car, like a floor. Looking ahead: behind the way you're going. The floor's the one thing it won't go through
  // NO JOLTS (the owner, 2026-12-27: "the camera seems to jolt quite a lot when you flip, stop this"): a flip adds 7.5 m/s in one go, so it follows a spot that catches your car up (soften), never the
  // car itself; looking ahead it turns no quicker than TURNS, eased in and out, and not at all while you're tumbling; and nothing kicks the picture in or out for a flip, a number or going flat out
  chase(dt, m, me, o) {
    const cam = o.cam, tall = innerHeight > innerWidth, car = me >= 0 && this.cars[me] ? this.sh[me] : null, c = car && this.soften(car, dt), b = car ? this.taken(this.soften(this.sb, dt, this.bf, this.bsoft), c, dt) : this.sb, gone = me >= 0 && m.cars[me] && m.cars[me].out > 0, fov = tall ? 90 : 2 * Math.atan(1 / min(innerWidth / innerHeight, 16 / 9)) / RAD, soft = (r) => (this.fresh ? 1 : 1 - exp(-dt * r));
    if (!gone) this.wr = null; else if (c) { this.wrecked(dt, cam, car, tall ? 80 : 62, soft); return; }
    if (!c || m.ball.y < -5) { this.stand(dt, m, cam, { fov: tall ? 76 : 58 }, c); return; }
    const v = hypot(c.vx, c.vz), q = c.q, fx = 2 * (q[0] * q[2] + q[1] * q[3]), fy = 2 * (q[1] * q[2] - q[0] * q[3]), fz = 1 - 2 * (q[0] * q[0] + q[1] * q[1]), ux = 2 * (q[0] * q[1] - q[2] * q[3]), uz = 2 * (q[1] * q[2] + q[0] * q[3]), bx = b.x - c.x, by = b.y - c.y, bz = b.z - c.z;
    // (wall: how much it's a wall you're on, 0 to 1; wx, wz: straight out from it)
    { const w = c.on ? hypot(ux, uz) : 0; this.wall += (w - this.wall) * soft(c.on ? 12 : 3); if (c.on && w > 0.2) { const k = soft(12); this.wx += (ux / w - this.wx) * k; this.wz += (uz / w - this.wz) * k; } }
    let dx, dz, lean; if (o.ball) { dx = bx; dz = bz; lean = by / (hypot(bx, by, bz) || 1); } else { const k = v > 3 ? 1 : 0, nose = c.on ? 2 : 0; dx = k ? c.vx + fx * nose : fx; dz = k ? c.vz + fz * nose : fz; lean = c.on ? fy : 0; if ((!k && !c.on) || hypot(dx, dz) < 0.35 && this.wall < 0.3) { dx = this.dir.x; dz = this.dir.z; } }
    { const k = this.wall * abs(lean) * (o.ball ? 2.4 : 6) * (lean > 0 ? -1 : 1); dx += this.wx * k; dz += this.wz * k; } const bd = hypot(dx, dz);
    // round to it: at once, near enough, but slower with it right over your head. (Swapped from one to the other: it swings across)
    if (this.was !== o.ball) { this.was = o.ball; this.sw = this.fresh ? 1 : 0; } this.sw = min(1, this.sw + dt / 0.45); const ez = 0.12 + 0.88 * this.sw * this.sw * (3 - 2 * this.sw); let a = atan2(dx, dz) - this.yaw; a = atan2(sin(a), cos(a)); this.tum = car.flip >= 0 ? 1 : max(0, this.tum - dt / 0.6);
    if (this.fresh) { this.yaw += a; this.yv = this.yt.v = this.yt.w = 0; this.yt.a = this.yaw; } else if (o.ball) { const w = clamp((bd - 0.3) / 1.5, 0, 1); this.yaw = this.turn(this.yt, this.yaw, atan2(dx, dz), dt, PUSH[0], ez * w * w * (3 - 2 * w)); this.yv = this.yt.v; } else { const w = clamp(a * 7 * ez * (1 - this.tum), -TURNS, TURNS); this.yv += (w - this.yv) * (1 - exp(-dt * 11)); this.yaw += this.yv * dt; this.yt.v = this.yv; this.yt.w = 0; this.yt.a = atan2(dx, dz); }
    { const k = 1 - exp(-dt * (o.finger ? 20 : 6)); this.lx += ((o.rx || 0) * 2.6 - this.lx) * k; this.ly += ((o.ry || 0) * -0.9 - this.ly) * k; }      // (a controller's right stick, or a finger on the screen looking ahead: a look round, and back when it's let go)
    const ye = this.yaw - this.lx, X = sin(ye), Z = cos(ye); this.dir.set(X, 0, Z); this.back += (hypot(c.vx, c.vy, c.vz) * 0.03 - this.back) * soft(5); const D = BACK + this.back + this.rk * 0.7;
    // how far up it looks: from the spot to the ball. (The spot's over your car up the screen, so it moves as the look does: twice round is near enough)
    let up; if (o.ball) { const W = this.wall, R = hypot(bx, by, bz) || 0.01, far = Math.pow(R ** 4 + NEAR ** 4, 0.25) / R, hz = Math.pow(hypot(bx, bz) ** 4 + NEAR ** 4, 0.25), f = hz + (max(0.05, bx * X + bz * Z) * far - hz) * W, y = by * (1 + (far - 1) * W); up = clamp(Math.acos(clamp(HI / hypot(f, y), -1, 1)) - atan2(f, y), -1.35, 1.35); } else up = c.on ? atan2(fy, hypot(fx, fz) + 0.05) * 0.8 : 0;
    if (o.ball && !this.fresh) this.tilt = this.turn(this.tt, this.tilt, up, dt, PUSH[1], ez); else { const was = this.tilt; this.tilt += (up - this.tilt) * soft(7 * ez); this.tt.v = this.fresh ? 0 : (this.tilt - was) / max(dt, 1e-3); this.tt.w = 0; this.tt.a = up; } const te = clamp(this.tilt + this.ly, -1.35, 1.35), ct = cos(te), st = sin(te), E = this.pos; let px = c.x - X * (HI * st + D * ct), py = c.y + HI * ct - D * st, pz = c.z - Z * (HI * st + D * ct);
    // the floor: it slides along it. Through the glass it goes quickly, never edge on to it, and no further out than FAR
    // (and it's let down on to it, not stopped dead: a ball hit hard up the pitch had it drop on to the floor at 20 m/s)
    const FLOOR = LOW; { const d = py - FLOOR; py = FLOOR + (d + Math.sqrt(d * d + 0.8)) / 2; } { const d = room(px, py, pz), to = d > 0.35 ? d : max(-FAR, d > -0.55 ? 0.35 : d > -1.45 ? 0.35 + (d + 0.55) * 2 : d); const g = this.gl; g.x = g.y = g.z = 0; if (to !== d) { out(px, py, pz, N3); const e = to - d; g.x = N3[0] * e; g.y = N3[1] * e; g.z = N3[2] * e; } const s = this.soften(g, dt, this.gf, this.gs); px += s.x; py = max(FLOOR, py + s.y); pz += s.z; } E.x = px; E.y = py; E.z = pz; this.fov += (fov * (1 + 0.13 * this.rk) - this.fov) * soft(8);
    // where it points: at the ball, from wherever it's ended up, 3 degrees under
    const h = this.fov * RAD / 2, hb = hypot(b.x - px, b.z - pz), pb = o.ball ? atan2(b.y - py, max(0.8, hb)) : this.tilt, lk = min(1, (abs(this.lx) + abs(this.ly)) * 4), pt = pb + (te - pb) * lk - 3 * RAD; let ay = ye; this.pitch += (clamp(pt, -1.5, 1.5) - this.pitch) * soft(22); this.fresh = false;
    // (and your own car kept in the picture, turned just as far as it takes, but never so far that the ball's out of it)
    { const HX = Math.atan(tan(h) * cam.aspect) * 0.8, ux = car.x - px, uy = car.y + 0.08 - py, uz = car.z - pz, cd = hypot(ux, uz), p0 = this.pitch, a0 = ay; for (let i = 0; i < 2; i++) { const z = max(0.05, ux * sin(ay) + uz * cos(ay)), x = ux * cos(ay) - uz * sin(ay), p = atan2(uy, z), g = h * (tall ? 0.84 : 0.88); this.pitch = clamp(this.pitch, max(-1.5, p - g), min(1.5, p + g)); const zz = max(0.05, z * cos(this.pitch) + uy * sin(this.pitch)), y = atan2(x, zz); if (abs(y) > HX) ay += (y - (y > 0 ? HX : -HX)) * clamp(cd / 1.2, 0, 1); }
      if (o.ball && lk < 0.5) { this.pitch = clamp(this.pitch, p0 - h * 0.6, p0 + h * 0.6); let r = ay - a0; r = atan2(sin(r), cos(r)); ay = a0 + clamp(r, -HX * 0.6, HX * 0.6); } }
    this.aim(cam, E, ay, this.pitch, dt);
    // is it off to one side? (looking ahead only: looking at it, it's always there)
    if (o.ball) this.arrow = 0; else { let r = atan2(bx, bz) - this.yaw; r = atan2(sin(r), cos(r)); const h = Math.atan(tan(this.fov * RAD / 2) * cam.aspect) * 0.92; this.arrow = abs(r) < h ? 0 : r > 0 ? -1 : 1; }
  }
  // round to an angle that's on the move: going as quickly as it is, and catching up what it's behind by, but only ever pushed so hard (A), so nothing the ball does can snap it round. (s: v how fast it's turning, w how fast what it's after
  // is, a where that was; k: how much it's to try, 0 to 1)
  turn(s, at, to, dt, A, k) {
    if (!(dt > 0)) return at; const w = (r) => atan2(sin(r), cos(r)), e = w(to - at), q = abs(e); s.w += (clamp(w(to - s.a) / dt, -SPIN_, SPIN_) - s.w) * (1 - exp(-dt * 14)); s.a = to; const v = clamp((s.w + (e < 0 ? -1 : 1) * min(10 * q, Math.sqrt(A * q))) * k, -SPIN_, SPIN_); s.v += clamp(v - s.v, -A * dt, A * dt); return at + s.v * dt;
  }
  // a spot that keeps up with your car (or the ball) but takes a moment over anything sudden (a flip, a landing, a bump): a spring with no bounce in it, a tenth of a second behind at most. (e: how far off it is; ev: how quickly that's
  // changing. How fast it's going is measured, not what it says: that's a frame early for a flip). The same car, moved
  soften(car, dt, s = this.sf, to = this.soft_) {
    const k = exp(-SOFT * dt); if (this.fresh || hypot(car.x - s.px, car.y - s.py, car.z - s.pz) > 3 + 70 * dt) for (const a in D) { s[a] = s['e' + a] = 0; s[D[a]] = car[D[a]]; s['p' + a] = car[a] - car[D[a]] * dt; }
    Object.assign(to, car); for (const a in D) { const v = D[a], now = this.fresh || !(dt > 0) ? s[v] : (car[a] - s['p' + a]) / dt, ev = s['e' + a] - (now - s[v]), t = (ev + SOFT * s[a]) * dt; s[a] = (s[a] + t) * k; s['e' + a] = (ev - SOFT * t) * k; s[v] = now; to[a] = car[a] + s[a]; } s.px = car.x; s.py = car.y; s.pz = car.z; return to;
  }
  // PRACTICE: the ball's about to be put somewhere else (practice.js). The camera's taken round to it at an even pace, as if it had been carried there, and never over the top of your car: in one frame it was a jolt
  glide() { const c = this.soft_, b = this.bsoft; if (this.fresh || c.x === undefined || b.x === undefined) return; const x = b.x - c.x, y = b.y - c.y, z = b.z - c.z, f = hypot(x, z); this.gd = { t: 0, T: 0, s: 0, a: atan2(x, z), e: atan2(y, f), r: hypot(f, y) }; }
  taken(b, c, dt) {
    const g = this.gd; if (!g) return b; if (this.fresh) { this.gd = null; return b; } const x = b.x - c.x, y = b.y - c.y, z = b.z - c.z, f = hypot(x, z); let d = atan2(x, z) - g.a; d = atan2(sin(d), cos(d)); if (!g.T) { g.T = clamp(abs(d) / 2.2, 0.4, 1.5); g.s = d < 0 ? -1 : 1; } if (abs(d) > 2 && d * g.s < 0) d += g.s * 2 * PI;
    g.t += dt; let k = min(1, g.t / g.T); if (k >= 1) this.gd = null; k = k * k * (3 - 2 * k); const a = g.a + d * k, e = g.e + (atan2(y, f) - g.e) * k, r = g.r + (hypot(f, y) - g.r) * k; b.x = c.x + sin(a) * cos(e) * r; b.y = c.y + sin(e) * r; b.z = c.z + cos(a) * cos(e) * r; return b; }
  // written off: it stays where it was and eases back off the wreck, looking at it, then round to the ball till you're back (it used to cut to the side of the pitch: a jolt, and nothing seen)
  wrecked(dt, cam, c, fov, soft) {
    const E = this.pos, b = this.last; let w = this.wr; if (!w) { let x = E.x - c.x, z = E.z - c.z; const d = hypot(x, z); if (d > 0.3) { x /= d; z /= d; } else { x = -this.dir.x; z = -this.dir.z; } w = this.wr = { t: 0, x: c.x, y: c.y, z: c.z, gx: x, gz: z, a: this.yaw - this.lx, p: this.pitch, dx: this.wk.dx, dz: this.wk.dz }; } w.t += dt; const dr = 1 - exp(-w.t * 3.2), wx = w.x + w.dx * dr, wz = w.z + w.dz * dr;
    let px = w.x + w.gx * (6.6 + w.t * 0.5), py = max(2, w.y + 2.9 + w.t * 0.3), pz = w.z + w.gz * (6.6 + w.t * 0.5); const d = room(px, py, pz); if (d < 0.6) { out(px, py, pz, N3); const e = 0.6 - d; px += N3[0] * e; py += N3[1] * e; pz += N3[2] * e; } const k = this.fresh ? 1 : 1 - exp(-dt * 2.6); E.x += (px - E.x) * k; E.y += (py - E.y) * k; E.z += (pz - E.z) * k;
    let m = clamp((w.t - 1.5) / 0.9, 0, 1); m = m * m * (3 - 2 * m); const x = wx + (b.x - wx) * m, y = w.y * 0.5 + 0.7 + (b.y - w.y * 0.5 - 0.7) * m, z = wz + (b.z - wz) * m, r = soft(w.t < 0.4 ? 7 : 4.5); let a = atan2(x - E.x, z - E.z) - w.a; a = atan2(sin(a), cos(a)); w.a += a * r; w.p += (atan2(y - E.y, max(0.6, hypot(x - E.x, z - E.z))) - w.p) * r;
    this.yaw = w.a; this.pitch = w.p; this.fov += (fov - this.fov) * soft(4); this.arrow = 0; this.fresh = false; this.aim(cam, E, w.a, w.p, dt);
  }
  // no car of your own in it (watching, or a ball that's not there): from up at the side, following the ball
  stand(dt, m, cam, V, c) { const b = this.last, s = this.fresh ? 1 : 1 - exp(-dt * 2.4), k = b.z > 0 ? 1 : -1, tx = clamp(b.x * 0.55, -20, 20), tz = clamp(b.z - (c ? k * 13 : 14 * (this.pos.z >= b.z ? -1 : 1)), -41, 41), ty = 7.5; this.pos.x += (tx - this.pos.x) * s; this.pos.y += (ty - this.pos.y) * s; this.pos.z += (tz - this.pos.z) * s; const E = this.pos; let a = atan2(b.x - E.x, b.z - E.z) - this.yaw; a = atan2(sin(a), cos(a)); const r = this.fresh ? 1 : 1 - exp(-dt * 5); this.yaw += a * r; this.pitch += (atan2(b.y - E.y, max(2, hypot(b.x - E.x, b.z - E.z))) - this.pitch) * r; this.fresh = false; this.fov += (V.fov - this.fov) * (1 - exp(-dt * 5)); this.arrow = 0; this.aim(cam, E, this.yaw, this.pitch, dt); }
  aim(cam, E, yaw, pitch, dt) { let x = 0, y = 0; if (this.shake > 0.002) { this.shake *= exp(-dt * 6); const t = this.st = (this.st || 0) + dt, s = this.shake * 0.3; x = (sin(t * 58) + 0.6 * sin(t * 93 + 1)) * s; y = (sin(t * 71 + 2) + 0.6 * sin(t * 107)) * s; }      // (a rumble, not a jitter: only the silly rules' earthquakes. Nothing else shakes or pushes the picture)
     cam.position.set(E.x + x, E.y + y, E.z); cam.rotation.set(pitch, yaw + PI, 0, 'YXZ'); const f = this.fov; if (abs(cam.fov - f) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); } }
  // ---- the goal again: the last `from` seconds of the tape, from beside the net it went in, k times as quick
  replay(side, from = 2.8, len = 2.9, k = 0.85) { if (this.tape.n < 40) return false; this.rep = { side, from: min(from, (min(this.tape.n, REC) - 2) / 30), t: 0, len, k }; const s = side ? 1 : -1, P = this.play; if (!this.tape.get(this.rep.from, P)) { this.rep = null; return false; } this.pos.set(P.ball.x, 4.6, P.ball.z - s * 8); this.fresh = true; return true; }
  // the goal again: along with the ball, behind it and to one side, with the goal it's off to in the picture; it stops short of it and watches it in
  repCam(dt, cam) {
    const b = this.sb, E = this.pos, R = this.rep, s = R.side ? 1 : -1, gone = b.y < -5, T = R.at || (R.at = { x: b.x, y: b.y, z: b.z }), o = this.fresh ? 1 : 1 - exp(-dt * 9), p = this.fresh ? 1 : 1 - exp(-dt * 3.2); if (!gone) { T.x += (b.x - T.x) * o; T.y += (b.y - T.y) * o; T.z += (b.z - T.z) * o; }
    const w = R.w || (R.w = b.x >= 0 ? -1 : 1); E.x += (clamp(T.x + w * 4.2, -36, 36) - E.x) * p; E.y += (clamp(T.y * 0.7 + 2.1, 2.4, 14) - E.y) * p; E.z += (clamp(T.z - s * 8.5, -BOWL.L + 11, BOWL.L - 11) - E.z) * p;
    const k = 0.3, lx = T.x * (1 - k), ly = T.y * (1 - k) + 2.4 * k, lz = T.z * (1 - k) + s * BOWL.L * k, d = hypot(lx - E.x, lz - E.z); this.yaw = atan2(lx - E.x, lz - E.z); this.pitch = atan2(ly - E.y, max(1, d)); this.fov = innerHeight > innerWidth ? 66 : 50; this.fresh = false; this.arrow = 0; this.aim(cam, E, this.yaw, this.pitch, dt); }
  get replaying() { return !!this.rep; }
  endReplay() { this.rep = null; this.fresh = true; }
}
