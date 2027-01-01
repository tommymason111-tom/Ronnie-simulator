// ROCKET LEAGUE: SOMEBODY WITH NO CAR ROUND THEM (Oliver on his e-bike, Oliver on foot, Ronnie in the invisible car): how they move. Their corners hang on bones (tools/salad/people.mjs took them, and
// every way they're stood, out of the game's own animation); all that's worked out here, once a frame, is where the bones are, and the chip moves the corners (cars.js VERT, MAN). No more draws than a car.
//   const p = new People(info.man, bytes)     info.man: { n: how many bones, at: where the frames are in the file, sets: { walk: [from, how many], ... }, move: 'walk' | 'bike' | 'air', k: how big, part: { crank: [bone, x, y, z], ... }, arm: [[bone, how much it goes with what's steered], ...] }
//   p.set(dt, { v, ac, st, sp, on, burn, t })  v: how fast, m/s; ac: speeding up; st: steering, radians; sp: 0 to 1; on: its feet (or wheels) are on something
//   p.out                                      the bones, three rows of four each, for the chip;  p.roll: how far it leans into a corner
const { sin, cos, abs, min, max, exp, floor, PI } = Math, TAU = 2 * PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export class People {
  constructor(m, bytes) {
    const n = m.n * 12, q = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); this.m = m; this.F = new Float32Array(q.length); for (let i = 0; i < q.length; i++) this.F[i] = q[i] / 16384; this.n = n; this.out = new Float32Array(n); this.ph = 0.12; this.rate = 0; this.go = 0; this.run = 0; this.brace = 0; this.push = 0; this.roll = 0; this.spin = 0; this.look = 0; this.out[0] = 1; this.T = new Float32Array(12);
    this.set(0, { v: 0, ac: 0, st: 0, sp: 0, on: true, burn: false, t: 0 }); }
  // some of one set of frames, `ph` of the way round it, added in
  add(name, ph, w) { if (w < 0.002) return; const [a, c] = this.m.sets[name], x = ((ph % 1) + 1) % 1 * c, i = floor(x) % c, f = x - floor(x), A = (a + i) * this.n, B = (a + (i + 1) % c) * this.n, F = this.F, o = this.out, u = w * (1 - f), v = w * f; for (let k = 0; k < this.n; k++) o[k] += F[A + k] * u + F[B + k] * v; }
  // one bone turned about a line through a spot (ax: which way the line goes), after everything else
  turn(b, x, y, z, ax, ay, az, a) { const o = this.out, i = b * 12, c = cos(a), s = sin(a), t = 1 - c, R = this.T; R[0] = t * ax * ax + c; R[1] = t * ax * ay - s * az; R[2] = t * ax * az + s * ay; R[4] = t * ax * ay + s * az; R[5] = t * ay * ay + c; R[6] = t * ay * az - s * ax; R[8] = t * ax * az - s * ay; R[9] = t * ay * az + s * ax; R[10] = t * az * az + c;
    for (let k = 0; k < 4; k++) { const p = o[i + k] - (k === 3 ? x : 0), q = o[i + 4 + k] - (k === 3 ? y : 0), r = o[i + 8 + k] - (k === 3 ? z : 0); o[i + k] = R[0] * p + R[1] * q + R[2] * r + (k === 3 ? x : 0); o[i + 4 + k] = R[4] * p + R[5] * q + R[6] * r + (k === 3 ? y : 0); o[i + 8 + k] = R[8] * p + R[9] * q + R[10] * r + (k === 3 ? z : 0); } }
  still(b) { const i = b * 12, o = this.out; o.fill(0, i, i + 12); o[i] = o[i + 5] = o[i + 10] = 1; }
  set(dt, { v, ac, st, sp, on, burn, t }) {
    const m = this.m, k = (r) => 1 - exp(-dt * r), P = m.part || {}; this.out.fill(0); this.look += (clamp(st * 1.5, -0.7, 0.7) - this.look) * k(8);
    if (m.move === 'walk') {      // (he walks wherever he's going, quicker and quicker, and only runs on the boost)
      const go = on ? sm(abs(v) / 0.5) : 1, run = !on || burn || v > 15 ? 1 : 0; this.go += (go - this.go) * k(10); this.run += (run - this.run) * k(7); const st1 = m.stride[0] * (1 - this.run) + m.stride[1] * this.run, want = on ? clamp(v / st1, -2.6, 3.1 + 0.7 * this.run) : 1.1; this.rate += (want - this.rate) * k(12); this.ph = (this.ph + this.rate * dt) % 1;
      this.add('stand', 0, 1 - this.go); this.add('walk', this.ph, this.go * (1 - this.run)); this.add('run', this.ph, this.go * this.run); this.roll = clamp(st * sp * 0.55, -0.35, 0.35); }
    else if (m.move === 'bike') {      // (feet go round while he's putting something in: speeding up, or holding it there. Off the pedal, or in the air, they stop where they are and it rolls)
      const on2 = on && abs(v) > 0.25 && ac > -2.6, want = burn ? 2.7 : on2 ? clamp(v / 4.2, -1.2, 2.1) + 0.25 * Math.sign(v) : 0; this.rate += (want - this.rate) * k(want ? 7 : 11); this.ph = (this.ph + this.rate * dt + 1) % 1; this.add('bike', this.ph, 1); this.spin = (this.spin + v * dt) % 1000; this.roll = clamp(st * sp * 1.0, -0.55, 0.55); }
    else { const b = ac < -3 && v > 0.5 ? 1 : 0; this.brace += (b - this.brace) * k(8); this.push += ((burn ? 1 : 0) - this.push) * k(7); const L = 0.05 + 0.05 * sin(t * 1.9), x = this.brace * 0.9, y = this.push * 0.9 * (1 - this.brace), A = m.sets.air[0]; this.mix(A, 1 - x - y - L * (1 - x - y)); this.mix(A + 1, x + L * (1 - x - y)); this.mix(A + 2, y); this.roll = -clamp(st * sp * 0.22, -0.2, 0.2); }
    for (const b in P) this.still(P[b][0]);
    if (m.head) for (const [b, w] of m.head) this.turn(b, m.neck[0], m.neck[1], m.neck[2], 0, 1, 0, this.look * w);
    if (P.crank) { const a = this.ph * TAU, c = P.crank; this.turn(c[0], c[1], c[2], c[3], 1, 0, 0, a); for (const [n, s] of [['pedL', 1], ['pedR', -1]]) { const q = P[n], i = q[0] * 12; this.out[i + 7] += -s * sin(a) * m.crank; this.out[i + 11] += s * (cos(a) - 1) * m.crank; } this.turn(P.back[0], P.back[1], P.back[2], P.back[3], 1, 0, 0, this.spin / m.r); this.turn(P.front[0], P.front[1], P.front[2], P.front[3], 1, 0, 0, this.spin / m.r); }
    if (P.steer) { const q = P.steer, a = clamp(-st * (m.lock || 0.5), -0.6, 0.6) * (m.move === 'bike' ? -1 : 1); this.turn(q[0], q[1], q[2], q[3], q[4], q[5], q[6], a * (m.turns || 1)); if (P.front) this.turn(P.front[0], q[1], q[2], q[3], q[4], q[5], q[6], a); for (const [b, w] of m.arm || []) this.turn(b, q[1], q[2], q[3], q[4], q[5], q[6], a * w); } }
  mix(i, w) { if (w < 0.002) return; const A = i * this.n, F = this.F, o = this.out; for (let k = 0; k < this.n; k++) o[k] += F[A + k] * w; }
}
void min; void max;
