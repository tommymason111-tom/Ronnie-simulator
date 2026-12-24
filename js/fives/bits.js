// 5-A-SIDE: everything on the pitch that isn't a person or the ball: what's in their hands (a phone, a rod, a mic, a pint, their scran), the food
// lobbed over the fence, the crate in the sin bin, a spilt pint, two dogs, confetti, BIG HEADS. All of it made once, ahead (view.js warm), then only
// moved: nothing's made in play. Drawn from the match's state like everybody else.
import * as THREE from 'three';
import { Item } from '../foods.js';
import { makeProp, attackProp } from '../squad.js';
import { holdItem, releaseItem, holdsAhead } from '../grips.js';
import { PITCH } from './sim.js';

const { W, L } = PITCH, { sin, cos, abs, min, max, hypot, atan2, PI, exp, sqrt, random } = Math, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ramp = (t, a, b) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const _v = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), HID = new THREE.Matrix4().makeScale(0, 0, 0);
// whose signature move has something in the hand: what it is, and how it's held (js/grips.js)
const HELD = { chloe: 'phone', oliver: 'phone', harry: 'phone', dylan: 'mic', ian: 'rod', aidan: 'pint', ethan: 'bottle2l' };

// ---- shapes, all in one colour-by-point material: a lathe, balls and capsules put together
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.i = []; }
  add(g, col, role = 0, lump = 0) { const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3; _c.set(col); for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), u = lump ? sin(x * 71 + z * 37) * sin(y * 83 + x * 29) * sin(z * 67 - y * 41) : 0; x += nx * u * lump; y += ny * u * lump; z += nz * u * lump; const k = 1 + u * (lump ? 0.35 : 0); this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(_c.r * k, _c.g * k, _c.b * k); this.r.push(role); } const I = g.index; for (let i = 0; i < I.count; i++) this.i.push(o + I.getX(i)); g.dispose(); return this; }
  ball(col, role, x, y, z, a, b, c, rx = 0, lump = 0, n = 12) { const g = new THREE.SphereGeometry(1, n, max(6, n - 3)); g.scale(a, b, c); g.rotateX(rx); g.translate(x, y, z); return this.add(g, col, role, lump); }
  limb(col, role, x0, y0, z0, x1, y1, z1, r0, r1, lump = 0) { const l = hypot(x1 - x0, y1 - y0, z1 - z0), g = new THREE.CylinderGeometry(r1, r0, l, 8, 2); g.applyQuaternion(_q.setFromUnitVectors(UP, _v.set(x1 - x0, y1 - y0, z1 - z0).normalize())); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(g, col, role, lump); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// a proper pie: crimped lid, a slit for the steam, in its foil. As big round as the burger, so it's held just the same
function pieGeo(r, h) {
  const b = new Build(), V2 = (x, y) => new THREE.Vector2(x * r, y * h - h / 2), lathe = (pts, col, wave = 0) => { const g = new THREE.LatheGeometry(pts, 30); if (wave) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = hypot(x, z); if (d > r * 0.86) P.setY(i, P.getY(i) + wave * h * sin(atan2(z, x) * 15)); } g.computeVertexNormals(); } return b.add(g, col); };
  lathe([V2(0, 0), V2(0.7, 0), V2(0.74, 0.06), V2(0.95, 0.62), V2(1.0, 0.64)], 0xc4c9ce); lathe([V2(0.94, 0.6), V2(1.02, 0.7), V2(1.0, 0.8), V2(0.88, 0.8)], 0xb9722a, 0.05); lathe([V2(0.9, 0.76), V2(0.7, 0.9), V2(0.35, 0.99), V2(0, 1)], 0xd9963f, 0.02);
  for (const [x, z, a] of [[0, 0, 0.5], [0, 0, 2.07]]) { const g = new THREE.BoxGeometry(r * 0.5, h * 0.04, r * 0.06); g.rotateY(a); g.translate(x, h * 0.485, z); b.add(g, 0x5c2c0c); } return b.geo();
}
function crateGeo() {
  const b = new Build(), bx = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); b.add(g, c); }, C = 0xd42a24, D = 0x8e1512;      // (a pub crate, upside down: 1 high, put as high as whoever's sat on it needs)
  for (const s of [-1, 1]) { bx(0.44, 0.2, 0.025, 0, 0.1, s * 0.16, C); bx(0.44, 0.24, 0.025, 0, 0.62, s * 0.16, C); bx(0.44, 0.16, 0.025, 0, 0.9, s * 0.16, C); bx(0.025, 0.2, 0.33, s * 0.21, 0.1, 0, C); bx(0.025, 0.24, 0.33, s * 0.21, 0.62, 0, C); bx(0.025, 0.16, 0.33, s * 0.21, 0.9, 0, C); for (const t of [-1, 1]) bx(0.05, 1, 0.05, s * 0.2, 0.5, t * 0.15, C); } bx(0.4, 0.5, 0.29, 0, 0.45, 0, D); bx(0.45, 0.05, 0.345, 0, 0.975, 0, C); return b.geo();
}
// Lewis's two dogs (js/loadscene/dogs.js draws them): a golden apricot curly one with red-brown ears, and a slim glossy black one with a white
// blaze and chest. role: 0 body, 1 head, 2 tail, 3-6 legs (front left, front right, back left, back right), each turned about its own joint
const DOG = [
  { piv: [[0, 0, 0], [0, 0.4, 0.2], [0, 0.4, -0.25], [0.075, 0.3, 0.16], [-0.075, 0.3, 0.16], [0.08, 0.3, -0.19], [-0.08, 0.3, -0.19]], make(b) { const A = 0xe2ac66, P = 0xf4cd90, E = 0xa9622f; b.ball(A, 0, 0, 0.33, 0, 0.125, 0.13, 0.27, 0.05, 0.03, 18).ball(P, 0, 0, 0.36, 0.17, 0.12, 0.135, 0.12, 0, 0.03, 14).limb(A, 1, 0, 0.36, 0.18, 0, 0.5, 0.29, 0.085, 0.07, 0.02).ball(A, 1, 0, 0.55, 0.32, 0.095, 0.095, 0.1, 0, 0.026, 16).ball(0xb8763c, 1, 0, 0.525, 0.41, 0.055, 0.05, 0.065, 0, 0.016).ball(0x140d0a, 1, 0, 0.55, 0.472, 0.02, 0.017, 0.014);
      for (const s of [-1, 1]) { b.ball(E, 1, s * 0.105, 0.505, 0.3, 0.032, 0.105, 0.06, 0, 0.022).ball(0x1d100b, 1, s * 0.044, 0.572, 0.402, 0.014, 0.015, 0.01, 0, 0, 8); for (const f of [0, 1]) { const r = 3 + f * 2 + (s < 0 ? 1 : 0), z = f ? -0.19 : 0.16; b.limb(A, r, s * 0.08, 0.32, z, s * 0.08, 0.05, z + (f ? -0.02 : 0.01), 0.062, 0.045, 0.02).ball(P, r, s * 0.08, 0.035, z + 0.015, 0.045, 0.035, 0.055, 0, 0.014); } } b.limb(A, 2, 0, 0.4, -0.25, 0, 0.56, -0.36, 0.04, 0.03, 0.02).ball(P, 2, 0, 0.57, -0.37, 0.06, 0.07, 0.06, 0, 0.03); } },
  { piv: [[0, 0, 0], [0, 0.5, 0.26], [0, 0.5, -0.3], [0.065, 0.38, 0.21], [-0.065, 0.38, 0.21], [0.07, 0.38, -0.25], [-0.07, 0.38, -0.25]], make(b) { const K = 0x17161a, H = 0xf4f1ea; b.ball(K, 0, 0, 0.44, -0.02, 0.095, 0.105, 0.33, 0.04, 0, 16).ball(K, 0, 0, 0.44, 0.17, 0.1, 0.135, 0.14).ball(H, 0, 0, 0.42, 0.262, 0.05, 0.085, 0.05).limb(K, 1, 0, 0.5, 0.25, 0, 0.65, 0.36, 0.065, 0.05).ball(K, 1, 0, 0.69, 0.4, 0.062, 0.062, 0.085).ball(K, 1, 0, 0.665, 0.49, 0.037, 0.034, 0.08).ball(H, 1, 0, 0.712, 0.452, 0.013, 0.024, 0.07, 0.35, 0, 8).ball(H, 1, 0, 0.645, 0.5, 0.027, 0.018, 0.055, 0, 0, 8).ball(0x050505, 1, 0, 0.68, 0.565, 0.015, 0.013, 0.012, 0, 0, 8);
      for (const s of [-1, 1]) { b.ball(K, 1, s * 0.064, 0.7, 0.36, 0.016, 0.055, 0.034, 0.3).ball(0x3a1d0c, 1, s * 0.036, 0.71, 0.455, 0.01, 0.011, 0.009, 0, 0, 8); for (const f of [0, 1]) { const r = 3 + f * 2 + (s < 0 ? 1 : 0), z = f ? -0.25 : 0.21; b.limb(K, r, s * 0.07, 0.42, z, s * 0.07, 0.2, z + (f ? 0.03 : -0.01), f ? 0.062 : 0.045, 0.028).limb(K, r, s * 0.07, 0.21, z + (f ? 0.03 : -0.01), s * 0.07, 0.04, z, 0.028, 0.02).ball(f ? K : H, r, s * 0.07, 0.022, z + 0.02, 0.026, 0.022, 0.042, 0, 0, 8); } } b.limb(K, 2, 0, 0.5, -0.3, 0, 0.52, -0.5, 0.024, 0.02).ball(K, 2, 0, 0.485, -0.46, 0.022, 0.05, 0.13, -0.15); } }];
class Dog {
  constructor(k, mat) { const D = DOG[k], b = new Build(); D.make(b); this.g = b.geo(); this.piv = D.piv; this.p0 = Float32Array.from(b.p); this.n0 = Float32Array.from(b.n); this.r = Uint8Array.from(b.r); this.g.attributes.position.setUsage(THREE.DynamicDrawUsage); this.g.attributes.normal.setUsage(THREE.DynamicDrawUsage); this.m = new THREE.Mesh(this.g, mat); this.m.name = 'fives dog'; this.m.frustumCulled = false; this.m.visible = false; this.x = this.z = this.f = this.ph = this.v = this.t = 0; this.k = k; this.a = new Float32Array(7); }
  // at x, z facing f; dt: how long since. The gallop comes from how fast they've really gone
  put(x, z, f, dt, floor) {
    const d = hypot(x - this.x, z - this.z), v = dt > 1e-4 && this.m.visible && d < 2 ? d / dt : this.v; this.v += (v - this.v) * min(1, dt * 10); this.x = x; this.z = z; this.t += dt; const df = ((f - this.f + PI) % TAU + TAU) % TAU - PI; this.f += this.m.visible ? df * min(1, dt * 12) : df; this.ph += this.v * dt * (this.k ? 4.9 : 6.2); this.m.visible = true;
    const go = min(1, this.v / 3), ph = this.ph, A = this.a, s0 = 0.95 * go; A[1] = 0.12 * sin(ph + 0.6) * go + 0.1 * go; A[3] = s0 * sin(ph); A[4] = s0 * sin(ph - 0.45); A[5] = s0 * sin(ph + 2.7); A[6] = s0 * sin(ph + 2.3); const wag = 0.5 * sin(this.t * (go > 0.3 ? 9 : 15));
    const P = this.g.attributes.position.array, N = this.g.attributes.normal.array, p = this.p0, n = this.n0, R = this.r; let role = -1, c = 1, s = 0, py = 0, pz = 0;
    for (let i = 0, o = 0; i < R.length; i++, o += 3) { if (R[i] !== role) { role = R[i]; const a = role === 2 ? wag : A[role]; c = cos(a); s = sin(a); py = this.piv[role][1]; pz = this.piv[role][2]; }
      if (role === 2) { const x = p[o], z1 = p[o + 2] - pz; P[o] = x * c + z1 * s; P[o + 1] = p[o + 1]; P[o + 2] = -x * s + z1 * c + pz; N[o] = n[o] * c + n[o + 2] * s; N[o + 1] = n[o + 1]; N[o + 2] = -n[o] * s + n[o + 2] * c; }
      else { const y = p[o + 1] - py, z1 = p[o + 2] - pz; P[o] = p[o]; P[o + 1] = y * c - z1 * s + py; P[o + 2] = y * s + z1 * c + pz; N[o] = n[o]; N[o + 1] = n[o + 1] * c - n[o + 2] * s; N[o + 2] = n[o + 1] * s + n[o + 2] * c; } }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.normal.needsUpdate = true; const m = this.m; m.position.set(x, floor + 0.07 * go * max(0, sin(ph + 1.2)), z); m.rotation.set(-0.13 * go * sin(ph + 0.4), this.f, 0, 'YXZ'); m.scale.setScalar(1.18);
  }
}

// one of the things held, as it's held: full size (its hold for everybody's hand is in a file: tools/fives/holds.mjs)
// late: while its picture's still on its way
export function held(k, late = null) { if (k === 'mic' || k === 'bottle2l') return attackProp(k); if (k === 'burger' || k === 'can') { const it = new Item(k), o = it.obj; if (late && it.waiting) { late.push(it); return o; } o.scale.setScalar(1); o.userData = { variant: 0 }; o.item = it; return o; } return makeProp(k); }

const NC = 130;
export class Bits {
  constructor({ on, root, keep, bodies, ids, mat, floor, place, cols }) {
    this.on = on; this.root = root; this.bodies = bodies; this.ids = ids; this.floor = floor; this.cols = cols; this.lob = (place && place.spots && place.spots.lob) || [[-10.5, 2.4, -7], [10.5, 2.4, 7], [-5.5, 2.6, -16.5], [4, 2.6, 16.5]]; this.extra = []; this.held = new Map(); this.food = {}; this.t = 0; this.scr = null; this.hk = 1; this.heads = []; this.hand = bodies.map(() => null);
    const add = (o, n) => { o.name = o.name || n; o.traverse(m => { m.frustumCulled = false; m.raycast = () => {}; }); o.visible = false; root.add(o); return o; }, lent = (o, n) => { this.extra.push(o); return add(o, n); };      // (lent: the game's own shapes and pictures: taken off the chip at the end, not thrown away)
    this.dogs = DOG.map((_, i) => { const d = new Dog(i, mat); keep(d.g); add(d.m, 'fives dog'); return d; });
    this.crates = new THREE.InstancedMesh(keep(crateGeo()), mat, 4); this.crates.count = 0; add(this.crates, 'fives crate');
    const pg = new THREE.CircleGeometry(1, 40), P = pg.attributes.position; for (let i = 1; i < P.count; i++) { const a = atan2(P.getY(i), P.getX(i)), k = 1 + 0.13 * sin(a * 3 + 1) + 0.08 * sin(a * 7); P.setXY(i, P.getX(i) * k, P.getY(i) * k); } pg.rotateX(-PI / 2);
    this.puddle = new THREE.Mesh(keep(pg), keep(new THREE.MeshPhongMaterial({ color: 0xc47a12, specular: 0xffe0a0, shininess: 90, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))); add(this.puddle, 'fives puddle'); this.pud = 0;
    this.con = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.075, 0.05)), keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), NC); this.con.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < NC; i++) { this.con.setMatrixAt(i, HID); this.con.setColorAt(i, _c.set(0xffffff)); } this.con.instanceColor.setUsage(THREE.DynamicDrawUsage); add(this.con, 'fives confetti'); this.cp = new Float32Array(NC * 9); this.ci = 0; this.cl = 0;
    this.lent = lent;
  }
  // what's in people's hands and what comes over the fence, one at a time (warm)
  *make(scran) {
    if (this.on.held) for (const id of new Set(this.ids)) { const k = HELD[id]; if (!k || this.held.has(k)) continue; this.held.set(k, this.lent(held(k), 'fives ' + k)); if (k === 'phone') holdsAhead(k, this.held.get(k)); yield; }
    if (scran && this.on.daft) { const one = (k, o, type) => { o.scale.setScalar(1); const c = [this.lent(o, 'fives ' + k)]; for (let i = 0; i < 2; i++) c.push(this.lent(this.copy(o), 'fives ' + k)); c.push(this.lent(this.copy(o), 'fives ' + k)); this.food[k] = { type, all: c, used: [-1, -1, -1] }; };      // (three for hands, the last for the pitch)
      const lt = []; let bg = held('burger', lt), cn = held('can', lt); for (const t0 = performance.now(); lt.some(i => i.waiting) && performance.now() - t0 < 4000;) yield; if (lt.length) { bg = held('burger'); cn = held('can'); } this.files = [holdsAhead('burger', bg), holdsAhead('can', cn)]; for (const o of [bg, cn]) o.item.setLevel(2);      // (their shapes are read by then: from here on the lighter ones, nobody's nose is in it)
      one('burger', bg, 'burger'); yield; one('can', cn, 'can'); yield; _s.set(0.12, 0.08, 0.12); new THREE.Box3().setFromObject(bg).getSize(_s); const r = min(_s.x, _s.z) / 2, h = _s.y * 0.72, m = new THREE.Mesh(pieGeo(r, h), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.y = -(_s.y - h) / 2; const g = new THREE.Group(); g.add(m); one('pie', g, 'burger'); yield; }
  }
  // (their holds, off the file, before anybody's asked to hold one)
  settled() { return Promise.all(this.files || []); }
  copy(o) { const c = o.clone(true); c.userData = o.userData; return c; }
  // one of a food for body s's hand (the same one till they let go of it)
  take(k, s) { const F = this.food[k] || this.food.burger; if (!F) return null; let i = F.used.indexOf(s); if (i < 0) i = F.used.indexOf(-1); if (i < 0) return null; F.used[i] = s; return F.all[i]; }

  // ---- into the hand, before the body's drawn (anim.js calls it): what this one's holding now, if anything
  hold(o, m) {
    let ob = null, type = ''; const s = o.slot; OPT.eat = 0; OPT.aim = null; OPT.key = undefined;
    if (m.out > 0) { ob = this.take('pie', s); type = 'burger'; OPT.eat = o.eatK || 0; }
    else if (m.act === 'eat') { const k = m.sc || 'burger'; ob = this.take(k, s); type = (this.food[k] || this.food.burger || {}).type; OPT.eat = o.eatK || 0; if (o.at > 0.52) ob = null; }
    else if (m.sig > 0 && m.act !== 'fall' && m.act !== 'kick') { const k = HELD[m.id], t = m.sl ? m.sl - m.sig : o.at; if (k && !(k === 'pint' && t > 1.15) && !(k === 'bottle2l' && t > 1.3) ) { ob = this.held.get(k); type = k; if (k === 'phone') OPT.aim = AIMH; else if (k === 'rod') OPT.aim = AIMF; if (k === 'bottle2l') OPT.eat = o.eatK || 0; if (k === 'phone') o.c.headPos(AIMH.at); if (k === 'rod') AIMF.at.set(o.x + sin(o.yaw) * 6, 1 - 0.2, o.z + cos(o.yaw) * 6); } }
    const sd = type === 'phone' && m.id === 'harry' ? 'lArmL' : 'lArmR', was = this.hand[s]; if (was && was !== ob) { was.visible = false; releaseItem(o.r, 'lArmR'); releaseItem(o.r, 'lArmL'); for (const k in this.food) { const U = this.food[k].used, i = U.indexOf(s); if (i >= 0 && this.food[k].all[i] === was) U[i] = -1; } } this.hand[s] = ob; if (!ob) return;
    ob.visible = !!holdItem(o.r, sd, ob, type, OPT);
  }

  // ---- every frame
  update(dt, m, shade) {
    this.t += dt; const F = this.floor;
    // the food that's come over: from the nearest side, a bounce, then it sits there, big enough to see, till somebody has it
    const s = m.scr; let G = null; if (s && this.food[s.kind]) { const fd = this.food[s.kind], o = G = fd.all[3], t = s.t, u = min(1, t / 0.9); if (this.sx !== s.x || this.sz !== s.z) { this.sx = s.x; this.sz = s.z; let b = 1e9; for (const l of this.lob) { const d = hypot(l[0] - s.x, l[2] - s.z); if (d < b) { b = d; this.from = l; } } } const f = this.from, k = 2.3, by = t > 0.9 ? 0.34 * abs(sin((t - 0.9) * 9)) * exp(-(t - 0.9) * 4.5) : 0; o.visible = true; o.scale.setScalar(k); const x = f[0] + (s.x - f[0]) * u, z = f[2] + (s.z - f[2]) * u, y = f[1] * (1 - u) + 4 * u * (1 - u) * 2.4 + by; o.position.set(x, F + y + 0.05 * k, z); o.rotation.set(u < 1 ? t * 9 : 0, t * (u < 1 ? 4 : 0.5), 0); shade(x, z, 0.55, y); }
    for (const k in this.food) { const g = this.food[k].all[3]; if (g !== G) g.visible = false; }
    // the dogs: one after the ball, the other after that one
    const g = this.on.daft ? m.dog : null, [A, B] = this.dogs; if (g) { const near = !A.m.visible; if (near) { B.x = g.x + 1; B.z = g.z + 0.5; B.f = g.f; } A.put(g.x, g.z, g.f, dt, F); const dx = A.x - sin(A.f) * 0.95 + cos(A.f) * 0.5 - B.x, dz = A.z - cos(A.f) * 0.95 - sin(A.f) * 0.5 - B.z, d = hypot(dx, dz), v = min(d * 4.5, 9.5) * dt / (d || 1); B.put(B.x + dx * min(v, 1), B.z + dz * min(v, 1), d > 0.12 ? atan2(dx, dz) : A.f, dt, F); shade(A.x, A.z, 0.95, 0); shade(B.x, B.z, 0.8, 0); } else if (A.m.visible) A.m.visible = B.m.visible = false;
    // the sin bin's crate, as high as they sit
    let n = 0; for (const o of this.bodies) if (this.on.held && o && o.sat && !o.first && n < 4) { const h = max(0.2, o.r.parts.pelvis.body.position.y - 0.13 * o.kH); _m.compose(_v.set(o.x - sin(o.yaw) * 0.05, F, o.z - cos(o.yaw) * 0.05), _q.setFromAxisAngle(UP, o.yaw), _s.set(1, h, 1)); this.crates.setMatrixAt(n++, _m); } this.crates.visible = n > 0; if (n) { this.crates.count = n; this.crates.instanceMatrix.needsUpdate = true; }
    // a pint on the floor
    if (this.on.held) for (const w of m.men) if (w.sk === 'slick' && w.sig > 0 && w.sl) { const t = w.sl - w.sig; if (t > 0.3 && t < 0.42 && this.pud <= 0) { const o = this.bodies[w.slot]; this.pud = w.sig; this.pd = w.sig; if (o) { this.puddle.position.set(clamp(o.x + sin(o.yaw) * 2.1, -W + 1.6, W - 1.6), F + 0.005, clamp(o.z + cos(o.yaw) * 2.1, -L + 1.6, L - 1.6)); this.puddle.rotation.y = o.yaw; this.burst(o.x + sin(o.yaw) * 0.9, 1.05, o.z + cos(o.yaw) * 0.9, 22, BEER, 2.6, 1.6, o.yaw); } } }
    if (this.pud > 0) { this.pud -= dt; const p = this.puddle, a = this.pd - this.pud, k = 1.75 * ramp(a, 0.1, 0.6); p.visible = k > 0.01; p.scale.set(k, 1, k); p.material.opacity = 0.78 * min(1, this.pud / 0.8); if (this.pud <= 0) p.visible = false; }
    // BIG HEADS, in and out
    const want = this.on.daft && m.odd && m.odd.what === 'heads' && m.odd.t > 0.4 ? 2 : 1; if (this.hk !== want) { this.hk += clamp(want - this.hk, -dt * 2.6, dt * 2.6); if (abs(this.hk - want) < 0.01) this.hk = want; this.big(); }
    if (this.cl > 0) this.fall(dt);
  }
  big() { const on = this.hk > 1.001; if (on === this.isBig) return; this.isBig = on; for (const o of this.bodies) if (o) { const r = o.r, i = r.list.indexOf(r.parts.head), hb = r.bones && r.bones[i]; if (!hb) continue; const d = r.parts.head.def, up = (d.center.y - d.a.y) * 0.8, me = this;
      if (on) { r.hideHead = true; hb.scale.setScalar = function (s) { if (s !== 0.001) return this.set(s, s, s); const k = me.hk; hb.position.add(_v.set(0, (k - 1) * up, 0).applyQuaternion(_q.copy(hb.quaternion))); return this.set(k, k, k); }; } else { r.hideHead = false; delete hb.scale.setScalar; } } }      // (the body's own way of hiding a head, js/ragdoll.js sync, asked for a big one: from the neck up)
  // ---- confetti (and a pint going everywhere): n bits from x, y, z, thrown up at v (out by o; dir: that way, or all round)
  burst(x, y, z, n, cols, v = 6, out = 2.2, dir = null) {
    const P = this.cp; for (let i = 0; i < n; i++) { const j = this.ci; this.ci = (j + 1) % NC; const o = j * 9, a = dir === null ? random() * TAU : dir + (random() - 0.5) * 0.9, r = out * (0.3 + random()); P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = sin(a) * r; P[o + 4] = v * (0.55 + random() * 0.6); P[o + 5] = cos(a) * r; P[o + 6] = random() * TAU; P[o + 7] = cols === BEER ? 1.4 : 3 + random() * 1.4; P[o + 8] = cols === BEER ? 1 : 0; this.con.setColorAt(j, _c.set(cols[i % cols.length])); }
    this.con.instanceColor.needsUpdate = true; this.cl = 5; this.con.visible = true;
  }
  fall(dt) {
    this.cl -= dt; const P = this.cp, t = this.t; let any = false; for (let j = 0; j < NC; j++) { const o = j * 9; if (P[o + 7] <= 0) { if (P[o + 7] > -9) { P[o + 7] = -9; this.con.setMatrixAt(j, HID); } continue; } any = true; const wet = P[o + 8]; P[o + 7] -= dt; P[o + 4] -= (wet ? 9.8 : 7) * dt; if (!wet) { const d = exp(-dt * 2.1); P[o + 3] *= d; P[o + 5] *= d; if (P[o + 4] < -1.1) P[o + 4] = -1.1; } const land = P[o + 1] <= 0.03; if (land) { P[o + 1] = 0.03; P[o + 4] = 0; P[o + 3] *= 0.8; P[o + 5] *= 0.8; if (wet) P[o + 7] = 0; } else { P[o] += P[o + 3] * dt + (wet ? 0 : sin(t * 3 + P[o + 6]) * 0.35 * dt); P[o + 1] += P[o + 4] * dt; P[o + 2] += P[o + 5] * dt; }
      const a = P[o + 6], k = min(1, P[o + 7] * 2) * (wet ? 0.6 : 1); if (land) _e.set(-PI / 2, 0, a); else _e.set(t * 7 + a, a * 3, t * 5 + a * 2); _m.compose(_v.set(P[o], P[o + 1] + this.floor, P[o + 2]), _q.setFromEuler(_e), _s.set(k, k, k)); this.con.setMatrixAt(j, _m); }
    this.con.instanceMatrix.needsUpdate = true; if (!any) { this.cl = 0; this.con.visible = false; }
  }
  goal(side, x, z) { const c = [this.cols[side], '#ffffff', '#ffe14a']; for (const s of [-1, 1]) this.burst(s * 2.4, 0.5, z > 0 ? L - 0.3 : -L + 0.3, 34, c, 7.5, 2.4); }
  // the puppets' own lists of what's to be got ready
  list() { const L = [this.dogs[0].m, this.dogs[1].m, this.crates, this.puddle, this.con]; for (const o of this.held.values()) L.push(o); for (const k in this.food) L.push(this.food[k].all[0]); return L; }
  // everything put away (a new place in time: a replay's cut)
  clear() { for (const o of this.bodies) if (o && this.hand[o.slot]) { this.hand[o.slot].visible = false; releaseItem(o.r, 'lArmR'); releaseItem(o.r, 'lArmL'); this.hand[o.slot] = null; } for (const k in this.food) this.food[k].used.fill(-1); this.dogs[0].m.visible = this.dogs[1].m.visible = false; }
  dispose() { this.clear(); this.hk = 1; this.big(); this.crates.dispose(); this.con.dispose(); const seen = new Set(); for (const o of this.extra) { o.removeFromParent(); o.traverse(m => { if (m.geometry) seen.add(m.geometry); for (const q of [].concat(m.material || [])) if (q) seen.add(q); }); } for (const x of seen) x.dispose(); this.held.clear(); this.food = {}; }
}
const BEER = ['#f0a020', '#ffd070', '#fff3d6'], OPT = { eat: 0, aim: null, key: undefined }, AIMH = { axis: '-z', at: new THREE.Vector3() }, AIMF = { axis: '+z', at: new THREE.Vector3() };
