// THE CROWD THAT FILLS THE GROUND (docs/kickabout.md 12): made-up people, about a thousand of them, a block of a stand to a draw (js/levels/cage.js has them;
// tools/cage/ground.mjs says where they are). One plain body stood up and one sat down, dressed by the chip: everybody's coat, hat, scarf, hair and skin
// come out of their own number. They shift about, clap, watch the ball, and get up with their arms in the air for a goal: their own side's do, the others don't.
// The friends who aren't playing aren't these: they're js/fives/crowd.js's, right at the boards.
//   const s = new Stands(head.fans, view)    s.meshes(material)    s.goal(side)  s.ooh(k)  s.step(dt)
import * as THREE from 'three';
const { sin, cos, PI, min, max, exp } = Math;
// parts: 0 face and hands, 1 hair, 2 coat, 3 trousers, 4 scarf, 5 hat, 6 shoes
function body(sit, far = false) {
  const P = [], Q = [], N = [], K = [], I = [], add = (p, q, n, k) => { P.push(...p); Q.push(...q); N.push(...n); K.push(...k); return P.length / 3 - 1; };
  // a tube through rings: [x, y, z, across, deep] as they are, and the same with their arms up; n sides; k: [part, how much it's an arm (1 left, 2 right), a head]
  const tube = (A, B, n, k, cap, tilt) => { const s = P.length / 3; A.forEach((a, r) => { const b = B[r]; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 * PI, c = cos(t), d = sin(t); add([a[0] + c * a[3], a[1] + (tilt ? d * a[4] * (a[5] || 0) : 0), a[2] + d * a[4]], [b[0] + c * b[3], b[1] + (tilt ? d * b[4] * (b[5] || 0) : 0), b[2] + d * b[4]], [c, r === A.length - 1 && cap ? 0.8 : 0.12, d], [typeof k[0] === 'number' ? k[0] : k[0][r], k[1], k[2]]); } });
    for (let r = 0; r + 1 < A.length; r++) for (let i = 0; i < n; i++) { const a = s + r * n + i, b = s + r * n + (i + 1) % n; I.push(a, b + n, b, a, a + n, b + n); } if (cap) { const e = s + (A.length - 1) * n; for (let i = 1; i + 1 < n; i++) I.push(e, e + i + 1, e + i); } };
  const up = 0.44, h = sit ? 0 : 0.86, H = sit ? up + 0.0 : h, off = (l, y, z = 0) => l.map(a => [a[0], a[1] + y, a[2] + z, a[3], a[4]]);      // (h: how high their hips are; sat down it's all from the seat, and up they get)
  const Z = sit ? 0.16 : 0, put = (A, B, n, k, cap) => tube(off(A, h), off(B, H, Z), n, k, cap);
  put([[0, -0.05, 0, 0.18, 0.125], [0, 0.42, 0.01, 0.205, 0.13], [0, 0.56, 0, 0.12, 0.085]], [[0, -0.05, 0, 0.18, 0.125], [0, 0.42, 0.01, 0.205, 0.13], [0, 0.56, 0, 0.12, 0.085]], far ? 4 : 6, [2, 0, 0], false);
  // (the head: a face in front, hair over the top and round the back; those with a hat, the chip makes the top of it the hat)
  const hd = [[0, 0.56, 0.0, 0.058, 0.058], [0, 0.63, 0.018, 0.08, 0.092], ...(far ? [] : [[0, 0.735, 0.011, 0.09, 0.108]]), [0, 0.752, 0.01, 0.091, 0.109], [0, 0.825, -0.005, 0.05, 0.06]], hn = far ? 4 : 6, top = hd.length - 2, s0 = P.length / 3; tube(off(hd, h), off(hd, H, Z), hn, [0, 0, 1], true);
  for (let i = s0; i < P.length / 3; i++) { const r = Math.floor((i - s0) / hn), z = N[i * 3 + 2]; if (r >= top) K[i * 3] = 5; else if (r >= 1 && z < -0.1) K[i * 3] = 1; N[i * 3 + 1] = [-0.5, -0.1, 0.3, 0.4, 1][r + (far && r > 1 ? 1 : 0)]; }
  // (from far off, an arm or a leg's a strip facing the pitch: rings as a tube's)
  const strip = (A, B, k) => { const e = P.length / 3; A = off(A, h); B = off(B, H, Z); A.forEach((a, r) => { const b = B[r]; for (const m of [-1, 1]) add([a[0] + m * a[3], a[1], a[2] + a[4] * 0.6], [b[0] + m * b[3], b[1], b[2] + b[4] * 0.6], [m * 0.3, 0.2, 0.9], [typeof k[0] === 'number' ? k[0] : k[0][r], k[1], k[2]]); }); const dn = A[0][1] > A[A.length - 1][1]; for (let r = 0; r + 1 < A.length; r++) { const i = e + r * 2; if (dn) I.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); else I.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); I.push(...I.slice(-6).reverse()); } };
  for (const m of [-1, 1]) {      // (an arm: hands together in front, for clapping; and up)
    const a = [[m * 0.2, 0.5, 0, 0.065, 0.065], [m * 0.25, 0.24, 0.06, 0.056, 0.056], [m * 0.07, 0.3, 0.33, 0.042, 0.045]], b = [[m * 0.19, 0.5, 0, 0.065, 0.065], [m * 0.34, 0.7, 0.03, 0.054, 0.054], [m * 0.35, 1.02, 0.06, 0.042, 0.042]], k = [[2, 2, 0], m < 0 ? 1 : 2, 0]; if (far) strip(a, b, k); else put(a, b, 3, k, true); }
  const sc = [[0, 0.5, 0.01, 0.135, 0.12], [0, 0.6, 0.015, 0.1, 0.1]]; if (!far) put(sc, sc, 5, [4, 0, 0], false);
  { const e = P.length / 3; for (const [x, y, z, y2, z2] of [[0.02, 0.55, 0.13, 0.55, 0.13], [0.09, 0.55, 0.12, 0.55, 0.12], [0.03, 0.25, 0.16, 0.3, 0.2], [0.1, 0.25, 0.15, 0.3, 0.19]]) add([far ? x * 1.8 - 0.1 : x, y + h, z], [far ? x * 1.8 - 0.1 : x, y2 + H, z2 + Z], [0, 0.2, 1], [4, 0, 0]); I.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); }
  // (legs last: from far off the row in front hides them, and those people are drawn without)
  const legs = I.length; for (const m of [-1, 1]) { if (sit) put([[m * 0.09, 0.02, -0.02, 0.09, 0.08], [m * 0.1, 0.03, 0.44, 0.075, 0.065], [m * 0.1, -0.36, 0.46, 0.06, 0.06]], [[m * 0.09, -0.02, 0.0, 0.09, 0.09], [m * 0.1, 0.1 - up, 0.02, 0.075, 0.075], [m * 0.1, -0.36 - up, 0.04, 0.06, 0.065]], 3, [3, 0, 0], false); else { const l = [[m * 0.1, -0.02, 0, 0.1, 0.1], [m * 0.105, -0.79, 0, 0.064, 0.066], [m * 0.11, -0.86, 0.05, 0.055, 0.13]]; if (far) strip(l, l, [[3, 3, 6], 0, 0]); else put(l, l, 3, [[3, 3, 6], 0, 0], false); } }
  const g = { p: Float32Array.from(P), q: Float32Array.from(Q), n: Float32Array.from(N), k: Float32Array.from(K), i: Uint16Array.from(I), legs }; return g;
}
export const FAN = [`attribute vec3 aQ, aN, aK; attribute vec4 aP, aL, aW; uniform vec4 uF; uniform vec3 uFC, uAmb, uWarm, uBall, uC0, uC1; uniform vec4 uUp; uniform float uT, uWet; varying vec3 vC, vF;
  float r1(float x) { return fract(sin(x * 91.17) * 4375.545); }
  const vec3 TOPS[14] = vec3[14](vec3(0.018, 0.022, 0.034), vec3(0.03, 0.03, 0.032), vec3(0.035, 0.05, 0.10), vec3(0.09, 0.095, 0.10), vec3(0.022, 0.05, 0.035), vec3(0.14, 0.022, 0.024), vec3(0.20, 0.19, 0.17), vec3(0.05, 0.035, 0.024), vec3(0.03, 0.09, 0.17), vec3(0.28, 0.12, 0.02), vec3(0.055, 0.06, 0.045), vec3(0.012, 0.012, 0.015), vec3(0.32, 0.31, 0.30), vec3(0.11, 0.05, 0.13));
  const vec3 SKIN[5] = vec3[5](vec3(0.56, 0.32, 0.22), vec3(0.62, 0.38, 0.27), vec3(0.44, 0.24, 0.15), vec3(0.22, 0.11, 0.065), vec3(0.115, 0.055, 0.035));
  const vec3 HAIR[6] = vec3[6](vec3(0.022, 0.015, 0.011), vec3(0.06, 0.034, 0.018), vec3(0.13, 0.075, 0.032), vec3(0.30, 0.20, 0.09), vec3(0.22, 0.21, 0.20), vec3(0.17, 0.055, 0.018));
  void main() {
    float id = aW.x * 255.0 + aP.x * 3.7 + aP.z * 1.3, a = r1(id), b = r1(id + 3.1), c = r1(id + 7.7), d = r1(id + 11.3), e = r1(id + 17.9), k = aK.x; float z0 = aP.z / 64.0, side = step(z0 < -uUp.w ? 0.12 : z0 > uUp.w ? 0.92 : 0.6, b);      // (uUp.w: where the ends start. The far end's the visitors')

    // how far out of their seat they are: their own side's goal, a near thing for everybody; each a bit before or after the next
    float up = mix(uUp.x, uUp.y, side), go = smoothstep(a * 0.42, a * 0.42 + 0.34, up), near = uUp.z * smoothstep(0.25, 0.7, c + uUp.z * 0.5), u = max(go, near * 0.42 * step(0.3, d)), t = uT + a * 40.0;
    vec3 p = mix(position, aQ, u), n = aN; float hop = go * abs(sin(t * (5.4 + b))) * 0.13;
    // (clapping, or hands in pockets, or on the go: only the arms)
    if (aK.y > 0.5) { float s = aK.y < 1.5 ? -1.0 : 1.0, clap = step(0.62, fract(c * 5.0 + floor(uT * 0.11 + d * 6.0) * 0.37)) * (1.0 - u), far = clamp((abs(position.x) < 0.16 ? 1.0 : 0.0), 0.0, 1.0); p.x += s * far * (clap * (0.05 + 0.05 * sin(t * 11.0)) + (1.0 - clap) * (0.10 + 0.05 * d)) * (1.0 - u); p.y -= far * (1.0 - clap) * (1.0 - u) * (0.12 + 0.16 * d); p.xz += u * vec2(sin(t * 6.0 + s) * 0.05, cos(t * 5.0) * 0.04) * step(0.6, p.y - 0.4); }
    p.x += (0.014 + 0.03 * u) * sin(t * (0.7 + 0.5 * c)) * max(0.0, p.y); p.z += 0.012 * sin(t * 0.53 + 2.0) * max(0.0, p.y) + 0.10 * near * max(0.0, p.y - 0.1) * (1.0 - go);
    float hat = aK.x > 4.5 && aK.x < 5.5 && d > 0.6 ? 1.0 : 0.0; p.xz *= 1.0 + 0.13 * hat; p.y += 0.025 * hat; if (aK.x > 3.5 && aK.x < 4.5) { if (e > 0.56) p = vec3(0.0, p.y, 0.0); }
    vF = vec3(0.0); if (aK.z > 0.5) vF = vec3(position.x, position.y - (aW.z > 0.5 ? 0.0 : 0.86), smoothstep(0.1, 0.6, aN.z));
    float yaw = aP.w * 3.14159265, big = 0.85 + aW.y * 0.35, wide = 0.94 + 0.24 * c;
    if (aK.z > 0.5) { vec2 to = uBall.xz - aP.xz / 64.0; float q = atan(to.x, to.y) - yaw; q = q - 6.2831853 * floor(q / 6.2831853 + 0.5); q = clamp(q, -1.0, 1.0) * 0.85 + 0.10 * sin(t * 0.4); float s = sin(q), o = cos(q); p.xz = vec2(p.x * o + p.z * s, p.z * o - p.x * s); n.xz = vec2(n.x * o + n.z * s, n.z * o - n.x * s); }
    p.xz *= wide; p.y += hop; p *= big; float s = sin(yaw), o = cos(yaw); vec3 w = vec3(p.x * o + p.z * s, p.y, p.z * o - p.x * s) + aP.xyz / 64.0; n = normalize(vec3(n.x * o + n.z * s, n.y, n.z * o - n.x * s));
    float close = distance(cameraPosition, w); w.y = mix(-3.0, w.y, step(2.2, close));      // (nobody's head right in the lens)
    vec3 C = side > 0.5 ? uC1 : uC0, top = c < 0.27 ? C * 0.8 : TOPS[int(a * 13.99)], col = k < 0.5 ? SKIN[int(pow(e, 1.9) * 4.99)] : k < 1.5 || (k > 4.5 && k < 5.5 && hat < 0.5) ? (fract(e * 13.0) < 0.12 ? SKIN[int(pow(e, 1.9) * 4.99)] : HAIR[int(b * 5.99)]) : k < 2.5 ? top : k < 3.5 ? mix(vec3(0.02, 0.028, 0.06), vec3(0.06, 0.058, 0.055), d) : k < 4.5 ? mix(C, vec3(0.8), step(0.5, fract(p.y * 9.0)) * 0.7) : k < 5.5 ? (a < 0.5 ? C * 0.9 : TOPS[int(b * 13.99)]) : vec3(0.03);
    float f = dot(aL * aL, uF), front = 0.5 + 0.5 * dot(n, normalize(vec3(s * 0.8, 0.75, o * 0.8))), low = smoothstep(-0.35, 0.62, position.y - (aW.z > 0.5 ? 0.0 : 0.6)); vec3 L = (uAmb * (0.55 + 0.45 * n.y) + uFC * f * (0.10 + 1.05 * front * front)) * (0.35 + 0.65 * low) + uWarm * aW.w * (0.10 + 0.16 * max(0.0, n.y));
    vC = col * L + uFC * f * 0.012 * front; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
  `varying vec3 vC, vF; void main() { vec3 c = vC;
    // (a face, for when the picture's close to them: eyes under a brow, a nose's shadow, a mouth)
    if (vF.z > 0.0) { vec2 p = vec2(abs(vF.x), vF.y - 0.70); float w = fwidth(vF.y) + 0.002, e = 1.0 - smoothstep(-w, w, length(vec2((p.x - 0.034) * 0.8, p.y)) - 0.0085), b = 1.0 - smoothstep(-w, w, max(abs(p.x - 0.036) - 0.02, abs(p.y - 0.022) - 0.004)), m = 1.0 - smoothstep(-w, w, max(p.x - 0.024, abs(p.y + 0.052) - 0.005)), n = 1.0 - smoothstep(0.0, 0.02, length(vec2(p.x, (p.y + 0.02) * 0.6))); c *= 1.0 - vF.z * min(0.8, 0.85 * e + 0.45 * b + 0.45 * m + 0.2 * n); }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`];
export class Stands {
  constructor(F, view, U) {      // (F: cage.bin's own list; view(offset, 'i16', how many) -> it)
    this.U = U; const B = [true, false].map(sit => { const a = body(sit), b = body(sit, true), J = (k) => { const v = new Float32Array(a[k].length + b[k].length); v.set(a[k]); v.set(b[k], a[k].length); return v; }, m = a.p.length / 3; return { p: J('p'), q: J('q'), n: J('n'), k: J('k'), i: Uint16Array.from([...a.i, ...Array.from(b.i, v => v + m)]), all: a.i.length, legs: a.legs, far: sit ? b.legs : b.i.length }; }), P = view(F.p, 'i16', F.n * 4), L = view(F.l, 'u8', F.n * 4), K = view(F.k, 'u8', F.n * 4); this.g = []; this.up = [0, 0]; this.o = 0; this.tris = B.map(b => [b.all / 3, b.far / 3]);
    // (a stand's in blocks along its length, each a draw of its own: only the ones in the picture are drawn. The tea hut's queue goes with that end)
    const blocks = []; for (const [k, m] of [[0, 4], [1, 2], [2, 2], [3, 2], [4, 1]]) { const [a, n] = F.st[k]; if (!n) continue; const o = k < 2 ? 2 : 0, ix = Array.from({ length: n }, (_, i) => a + i).sort((i, j) => P[i * 4 + o] - P[j * 4 + o]); for (let q = 0; q < m; q++) blocks.push([k, ix.slice(Math.floor(q * n / m), Math.floor((q + 1) * n / m))]); }
    const AT = B.map(b => { const o = {}; for (const [k, v] of [['position', b.p], ['aQ', b.q], ['aN', b.n], ['aK', b.k]]) o[k] = new THREE.BufferAttribute(v, 3); o.index = new THREE.BufferAttribute(b.i, 1); return o; });
    for (const [s, ix] of blocks) { const n = ix.length, b = B[s ? 1 : 0], g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'aQ', 'aN', 'aK']) g.setAttribute(k, AT[s ? 1 : 0][k]); g.setIndex(AT[s ? 1 : 0].index); const la = new Uint8Array(n * 4), wa = new Uint8Array(n * 4);
      // (where they are, 1/64 m: as whole numbers; which way they face, -1 to 1 half turns)
      const p = new Float32Array(n * 4); const box = new THREE.Box3(); for (let i = 0; i < n; i++) { const q = ix[i] * 4; for (let k = 0; k < 4; k++) { la[i * 4 + k] = L[q + k]; wa[i * 4 + k] = K[q + k]; } p[i * 4] = P[q] / 8; p[i * 4 + 1] = P[q + 1] / 8; p[i * 4 + 2] = P[q + 2] / 8; p[i * 4 + 3] = P[q + 3] / 32767; box.expandByPoint(new THREE.Vector3(P[q], P[q + 1], P[q + 2]).multiplyScalar(1 / 512)); } box.expandByScalar(1); box.max.y += 1.6;
      g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(la, 4, true)); g.setAttribute('aW', new THREE.InstancedBufferAttribute(wa, 4, true)); g.instanceCount = n; g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.legs = s ? b.all : b.legs; g.all = b.all; g.far = b.far; this.g.push(g); }
  }
  // (by how big they are in the picture: close to, all of them; then whoever's sat down without their legs, the row in front has them; then the plainer body. p: from where, zoom: how long the lens is)
  see(p, zoom = 1) { for (const g of this.g) { const d = g.boundingBox.distanceToPoint(p) * zoom; if (d > 11) g.setDrawRange(g.all, g.far); else g.setDrawRange(0, d > 7 ? g.legs : g.all); } }
  goal(side) { this.up[side ? 1 : 0] = 6.2; this.o = 0; }
  ooh(k = 1) { this.o = max(this.o, 1.5 * k); }
  calm() { this.up[0] = this.up[1] = this.o = 0; }
  step(dt) { const v = this.U.uUp.value, up = this.up; for (let i = 0; i < 2; i++) { up[i] = max(0, up[i] - dt); const to = up[i] > 0 ? min(1, up[i] / 1.6) : 0, q = i ? 'y' : 'x'; v[q] += (to - v[q]) * (1 - exp(-dt * (to > v[q] ? 4.2 : 1.6))); } this.o = max(0, this.o - dt); v.z += (min(1, this.o) - v.z) * (1 - exp(-dt * (this.o > 0 ? 6 : 2))); }
}
