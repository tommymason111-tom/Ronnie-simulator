// THE GOALS' NETS: cloth (docs/kickabout.md 11). A fixed number of knots, strung to their neighbours, tied to the frame; the ball pushes them out, they
// hold it, ripple and pull back, and the wind's in them all the time (that part's the chip's). Only the one that's been hit is worked out, and only
// while it's moving. Nothing's made after the first moment.
//   const n = new Nets({ L, GW, GH });   n.geo   n.ball(x, y, z)   n.hit(end, x, y, v)   n.step(dt)        end: 0 at -z, 1 at +z
import * as THREE from 'three';
const { min, max, abs, hypot, exp, sqrt } = Math, NU = 20, NV = 14, SU = 7, SV = 10, SQ = 0.12;      // (across the back and over it; each side. SQ: a square of net, m)
export const D0 = 0.85, D1 = 1.45;      // (how deep the frame is at the top, and along the ground: tools/cage/build.mjs builds it so)
export class Nets {
  constructor({ L, GW, GH }) {
    const X = this.X = GW + 0.05, Y = this.Y = GH + 0.05, YB = this.YB = Y - 0.12, back = hypot(D1 - D0, YB); this.L = L; this.GW = GW; this.GH = GH;
    const rows = [[NU, NV, (u, v) => { const s = v * (D0 + back); return s < D0 ? [-X + 2 * X * u, Y - 0.02 - 0.1 * s / D0, 0.03 + (D0 - 0.03) * s / D0] : [-X + 2 * X * u, YB * (1 - (s - D0) / back), D0 + (D1 - D0) * (s - D0) / back]; }, 2 * X, D0 + back], ...[-1, 1].map(m => [SU, SV, (u, v) => [m * X, (Y + (YB - Y) * u) * (1 - v), 0.03 + (D0 + (D1 - D0) * v - 0.03) * u], (D0 + D1) / 2, Y])];
    let n = 0; for (const [a, b] of rows) n += (a + 1) * (b + 1); this.n = n; this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.r = new Float32Array(n * 3); this.w = new Float32Array(n); this.k = new Uint8Array(n); const uv = new Float32Array(n * 4), C = [], I = []; let at = 0;
    rows.forEach(([a, b, f, lu, lv], q) => { for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const k = at + j * (a + 1) + i, P = f(i / a, j / b); this.r.set(P, k * 3); this.k[k] = q; this.w[k] = i === 0 || i === a || j === 0 || j === b ? 0 : 1; uv[k * 2] = i / a * Math.round(lu / SQ); uv[k * 2 + 1] = j / b * Math.round(lv / SQ); if (i < a) C.push(k, k + 1); if (j < b) C.push(k, k + a + 1); if (i < a && j < b) I.push(k, k + 1, k + a + 2, k, k + a + 2, k + a + 1); } at += (a + 1) * (b + 1); });
    this.c = Uint16Array.from(C); this.len = new Float32Array(C.length / 2); for (let i = 0; i < this.len.length; i++) { const a = C[i * 2] * 3, b = C[i * 2 + 1] * 3, r = this.r; this.len[i] = hypot(r[a] - r[b], r[a + 1] - r[b + 1], r[a + 2] - r[b + 2]) * 1.035; }      // (strung a little slack, so it hangs)
    this.p.set(this.r); this.o.set(this.r); for (let i = 0; i < 90; i++) this.solve(1 / 60, false); this.r.set(this.p); this.o.set(this.p); this.rest = this.r;      // (how it hangs when it's left alone)
    // both goals, the one shape: each end's knots are written into its own half
    const g = this.geo = Object.assign(new THREE.BufferGeometry(), { userData: { keepCPU: true } }), V = this.v = new Float32Array(n * 6), W = new Float32Array(n * 2), u2 = new Float32Array(n * 4); this.a = [0, 1].map(() => ({ on: false, still: 9, p: Float32Array.from(this.r), o: Float32Array.from(this.r) })); for (let e = 0; e < 2; e++) { u2.set(uv.subarray(0, n * 2), e * n * 2); W.set(this.w, e * n); this.write(e); }
    g.setAttribute('position', new THREE.BufferAttribute(V, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aU', new THREE.BufferAttribute(u2, 2)); g.setAttribute('aW', new THREE.BufferAttribute(W, 1)); g.setIndex([...I, ...I.map(i => i + n)]); g.attributes.position.userData = { keepCPU: true }; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), L + 6);
    this.b = { x: 0, y: 0, d: -1, e: -1 }; this.t = 0;
  }
  write(e) { const s = e ? 1 : -1, P = this.a[e].p, V = this.v, o = e * this.n * 3; for (let i = 0; i < this.n * 3; i += 3) { V[o + i] = P[i]; V[o + i + 1] = P[i + 1]; V[o + i + 2] = s * (this.L + P[i + 2]); } }
  // one step of it: every knot goes on as it was going, is pulled down a bit, and then its strings pull it back to length
  solve(h, ball) {
    const rest = this.rest, { p, o, w, c, len, n, k } = this, B = this.b, R = 0.15, A = 0.44, f = exp(-h * 2.6), g = -3.2 * h * h;
    for (let i = 0; i < n; i++) { if (!w[i]) continue; const a = i * 3; for (let q = 0; q < 3; q++) { const v = (p[a + q] - o[a + q]) * f; o[a + q] = p[a + q]; p[a + q] += v; } p[a + 1] += g; if (rest) for (let q = 0; q < 3; q++) p[a + q] += (rest[a + q] - p[a + q]) * 0.012; }      // (and it wants to hang as it did)
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < len.length; i++) { const a = c[i * 2], b = c[i * 2 + 1], wa = w[a], wb = w[b], W = wa + wb; if (!W) continue; const x = a * 3, y = b * 3, dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2], l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, L = len[i], s = (l > L ? 0.94 : 0.12) * (l - L) / l / W; if (wa) { p[x] += dx * s; p[x + 1] += dy * s; p[x + 2] += dz * s; } if (wb) { p[y] -= dx * s; p[y + 1] -= dy * s; p[y + 2] -= dz * s; } }
      // the ball: it's never on the wrong side of the net. The nearest knots are out past it, the ones round them most of the way
      if (ball) for (let i = 0; i < n; i++) { if (!w[i]) continue; const a = i * 3, x = p[a], y = p[a + 1], z = p[a + 2];
        if (k[i] === 0) { const e = hypot(x - B.x, y - B.y), top = hypot(x - B.x, z - B.d); if (e < A) { const to = B.d + R - e * e * 1.5; if (z < to && B.y < this.YB) p[a + 2] = to; } if (top < A && B.y > this.YB - 0.3) { const to = B.y + R - top * top * 1.5; if (y < to && z < D0 + 0.1) p[a + 1] = to; } }
        else { const m = k[i] === 1 ? -1 : 1, e = hypot(y - B.y, z - B.d), to = m * B.x + R - e * e * 1.5; if (e < A && x * m < to) p[a] = m * to; } }
      for (let i = 0; i < n; i++) if (w[i] && p[i * 3 + 1] < 0.02) p[i * 3 + 1] = 0.02;
    }
  }
  // where the ball is, every frame. In a goal it wakes that net
  ball(x, y, z) { const B = this.b, d = abs(z) - this.L; B.x = x; B.y = y; B.d = d; B.e = d > 0.02 && abs(x) < this.X + 0.6 && y < this.Y + 0.5 ? (z > 0 ? 1 : 0) : -1; if (B.e >= 0 && (d > D0 - 0.35 || abs(x) > this.X - 0.35 || y > this.YB - 0.35) && !this.a[B.e].on) this.wake(B.e); }
  wake(e) { const a = this.a[e]; a.on = true; a.still = 0; }
  // it's gone in: a thump, whatever the ball does after (metres a second)
  hit(e, x, y, v) { const a = this.a[e], k = min(0.055, 0.008 + v * 0.0017); this.wake(e); for (let i = 0; i < this.n; i++) if (this.w[i] && this.k[i] === 0) { const q = i * 3, d = hypot(a.p[q] - x, a.p[q + 1] - y); a.o[q + 2] -= k * exp(-d * d * 1.1); } }
  step(dt) {
    let any = false; this.t = min(0.05, this.t + dt); const h = 1 / 60; let n = 0; while (this.t >= h && n < 3) { this.t -= h; n++; }
    for (let e = 0; e < 2; e++) { const a = this.a[e]; if (!a.on || !n) continue; this.p = a.p; this.o = a.o; const B = this.b.e === e; for (let q = 0; q < n; q++) this.solve(h, B); let m = 0; for (let i = 0; i < this.n * 3; i += 7) m = max(m, abs(a.p[i] - a.o[i])); a.still = m < 0.0004 ? a.still + dt : 0; if (a.still > 0.4 && !B) a.on = false; this.write(e); any = true; }
    if (any) this.geo.attributes.position.needsUpdate = true; return any;
  }
}
export const NET = [`attribute vec2 aU; attribute float aW; uniform vec4 uF; uniform vec2 uOut; uniform float uT; varying vec2 vU; varying float vL, vA;
  void main() { vec3 p = position; float s = sign(p.z); p.z += s * aW * (0.012 * sin(uT * 1.5 + p.x * 2.1 + p.y * 1.3) + 0.007 * sin(uT * 2.9 - p.x * 3.7)); p.x += aW * 0.006 * sin(uT * 1.9 + p.y * 3.0); vU = aU; vL = dot(uF, vec4(0.24)); vA = 1.0 - 0.55 * (s > 0.0 ? uOut.x : uOut.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `uniform vec3 uFC, uAmb, uGlow, uSunC; varying vec2 vU; varying float vL, vA;
  float bars(float q, float w) { float f = max(fwidth(q), 1e-4), a = q - 0.5 * f, b = q + 0.5 * f; return clamp((floor(b) * w + min(fract(b), w) - floor(a) * w - min(fract(a), w)) / f, 0.0, 1.0); }
  void main() { float a = bars(vU.x, 0.085), b = bars(vU.y, 0.085), c = (1.0 - (1.0 - a) * (1.0 - b)) * vA; if (c < 0.01) discard; gl_FragColor = vec4(vec3(0.86, 0.88, 0.9) * (uAmb + 0.5 * uGlow + 0.55 * uSunC + uFC * vL), c);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`];
