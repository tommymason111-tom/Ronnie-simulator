// ROCKET LEAGUE's small things, for js/levels/bowl.js: each place's scoreboard, the boost and what's round it, and the astro's blades of grass.
import * as THREE from 'three';

// ---------------------------------------------------------------- the scoreboards
// one that belongs to the place (the owner, 2027-01-02): a subs board, a chalkboard, a burger. The picture's made ahead (tools/salad/boards.mjs: what's where on it's said there), and who's playing, the
// score and the time are a small square of it each, put where they go: nothing's drawn again or sent but those squares' corners. names, score, clock: [x, y, how tall, how wide at most], in the picture's own dots
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:'-!", SIZE = [1024, 768], MOST = 28;
export const BOARD = {
  waterside: { names: [[245, 184, 52, 310], [779, 184, 52, 310]], score: [[245, 347, 196], [779, 347, 196]], clock: [512, 419, 56, 146], or: [1.25, 0.20, 0.0], bl: [0.0, 0.24, 1.35], t: [1.15, 0.62, 0.02], lamp: 0.16 },
  oyster: { names: [[270, 172, 66, 330], [755, 172, 66, 330]], score: [[292, 314, 190], [732, 314, 190]], clock: [512, 412, 70, 260], or: [1.05, 0.27, 0.02], bl: [0.07, 0.42, 1.05], t: [0.95, 0.93, 0.86], lamp: 0.34 },
  salad: { names: [[250, 106, 74, 300], [774, 106, 74, 300]], score: [[262, 300, 182], [762, 300, 182]], clock: [512, 452, 62, 262], or: [1.1, 0.19, 0.0], bl: [0.02, 0.27, 1.1], t: [0.95, 0.10, 0.05], lamp: 0.30 },
};
export function boards(list, half) {      // list: [x, y, z, which way], half: half its width, metres
  const n = list.length * (1 + MOST) * 4, g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < n; i += 4) I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  for (const [k, w] of [['position', 3], ['uv', 2], ['aT', 4]]) { const a = new THREE.BufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.setIndex(I); g.userData.keepCPU = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); g.userData.at = list; g.userData.half = half; return g;
}
export function say(g, id, names, a, b, t) {
  const K = BOARD[id] || BOARD.salad, { position: P, uv: U, aT: C } = g.attributes, { at, half } = g.userData; let i = 0;
  for (const [X, Y, Z, ry] of at) { const c = Math.cos(ry), s = Math.sin(ry), m = half / 512, from = i;
    const put = (x, y, w, h, u, v, uw, vh, col, k) => { for (const [q, r] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { const e = (x + w * q - 512) * m; P.setXYZ(i, X + e * c, Y + (256 - y - h * r) * m, Z - e * s); U.setXY(i, (u + uw * q) / SIZE[0], (v + vh * r) / SIZE[1]); C.setXYZW(i, ...col, k); i++; } };
    put(0, 0, 1024, 512, 0, 0, 1024, 512, [1, 1, 1], 0);
    const line = (str, [x, y, h, most], col) => { const l = [...str].filter(ch => ch === ' ' || LETTERS.includes(ch)).slice(0, 10), k = Math.min(1, most / (l.length * h * 0.80)), w = h * 0.853 * k, st = h * 0.80 * k, hh = h * (0.4 + 0.6 * k); l.forEach((ch, j) => { const q = LETTERS.indexOf(ch); if (q >= 0) put(x + (j - l.length / 2) * st + (st - w) / 2, y - hh / 2, w, hh, (q % 20) * 51.2 + 0.5, 640.5 + Math.floor(q / 20) * 60, 50.2, 59, col, 1); }); };
    const sum = (v, [x, y, h], col) => { const l = String(Math.max(0, Math.min(99, v | 0))), w = h * 0.594; [...l].forEach((ch, j) => put(x + (j - l.length / 2) * w, y - h / 2, w, h, ch * 76 + 0.5, 512.5, 75, 127, col, 1)); };
    line(names[0], K.names[0], K.or); line(names[1], K.names[1], K.bl); sum(a, K.score[0], K.or); sum(b, K.score[1], K.bl); line(t, K.clock, K.t);
    for (const end = from + (1 + MOST) * 4; i < end; i++) P.setXYZ(i, X, Y, Z); }
  P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
}
export const boardLook = ({ NOISE, AIR, OUT }) => [`attribute vec4 aT; varying vec2 vU; varying vec4 vT; varying vec3 vP; void main() { vU = uv; vT = aT; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  NOISE + AIR + `uniform sampler2D uFace; uniform float uOff, uLamp; varying vec2 vU; varying vec4 vT; varying vec3 vP;
  void main() { vec3 t = texture2D(uFace, vU).rgb, c; float a; vec2 m = vec2((764.0 + vU.x * 256.0) / 1024.0, (512.0 + clamp(vU.y * 1.5, 0.004, 0.996) * 128.0) / 768.0); float e = texture2D(uFace, clamp(m, vec2(0.7471, 0.6680), vec2(0.9951, 0.8320))).r;
    vec3 day = min(uUp * 0.78 + uSun * 0.10 + uLamp + uWx.w * 0.25, vec3(1.15));
    if (vT.w < 0.5) { float f = max(fwidth(e), 0.02); a = smoothstep(0.5 - f, 0.5 + f, e); c = pow(t, vec3(2.2)) * day * (1.0 - 0.7 * uOff); }
    else { a = smoothstep(0.06, 0.62, t.r) * (1.0 - uOff); c = (vT.rgb * pow(t.g / max(t.r, 0.25), 2.0) + (vT.rgb * 0.5 + 0.12) * t.b * t.b) * mix(day, vec3(1.0), 0.55); }
    if (a < 0.01) discard; gl_FragColor = vec4(c, a);` + OUT];

// ---------------------------------------------------------------- the boost
// (the owner, 2027-01-02: "The orbs should look more magical and move up and down also, they need to be more detail and easily tell between small and big boosts. Better animations too")
// a big one: a ball of fire under glass, as big as a car's wide, in two gold rings turning round each other, a light going up from it. A small one: one little amber ball, low down, on its own.
// aP: x, z, how much of it's there (below 0: gone, and how far it's got with coming back, 0 to -1), its own beat. aS: seconds since it was taken, seconds since it came back, 1 for a big one
const BOB = `uniform float uT; attribute vec4 aP; attribute vec3 aS; float bob() { return aS.z > 0.5 ? 1.50 + 0.24 * sin(uT * 1.9 + aP.w) : 0.66 + 0.13 * sin(uT * 2.6 + aP.w); }\n`;
// one shape of each: the ball (aK 0), and round a big one two rings (1, 2)
export function orbShape(big) {
  const p = [], n = [], k = [], I = [], r = big ? 0.80 : 0.33, A = big ? 24 : 14, B = big ? 16 : 9;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const e = j / B * Math.PI, a = i / A * Math.PI * 2, v = [Math.sin(e) * Math.sin(a), -Math.cos(e), Math.sin(e) * Math.cos(a)]; p.push(...v.map(q => q * r)); n.push(...v); k.push(0); if (j < B && i < A) { const q = j * (A + 1) + i; I.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); } }
  if (big) for (const [w, R, th] of [[1, 1.16, 0.052], [2, 1.36, 0.036]]) { const o = p.length / 3, M = 56, Q = 6; for (let i = 0; i <= M; i++) for (let j = 0; j <= Q; j++) { const a = i / M * Math.PI * 2, b = j / Q * Math.PI * 2, x = Math.cos(b), y = Math.sin(b); p.push((R + x * th * 1.9) * Math.cos(a), y * th, (R + x * th * 1.9) * Math.sin(a)); n.push(x * Math.cos(a), y, x * Math.sin(a)); k.push(w + i / M * 0.9); if (i < M && j < Q) { const q = o + i * (Q + 1) + j; I.push(q, q + 1, q + Q + 2, q, q + Q + 2, q + Q + 1); } } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(I); return g;
}
// what's in the air round every one of them, big and small, all of it facing you: aV: which sort (0 its glow, 1 the light going up, 2 sparks round it, 3 sparks off the floor, 4 the flash when it's had, 5 what flies off it), and a number of its own
export function airShape() {
  const p = [], v = [], I = [], one = (s, q) => { const i = p.length / 3; p.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0); for (let j = 0; j < 4; j++) v.push(s, q); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  one(1, 0); one(0, 0); for (let i = 0; i < 7; i++) one(2, i / 7); for (let i = 0; i < 9; i++) one(3, i / 9); one(4, 0); for (let i = 0; i < 14; i++) one(5, i / 14);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(v, 2)); g.setIndex(I); return g;
}
export const boostLook = ({ NOISE, LINE, AIR, OUT }) => ({
  pad: [BOB + `attribute vec3 aN; attribute float aK; varying vec3 vP, vN, vO; varying vec3 vK;
  vec3 tip(vec3 p, float a, float b) { float c = cos(a), s = sin(a); p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); c = cos(b); s = sin(b); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
  void main() { float here = aP.z > 0.01 ? 1.0 : 0.0, back = max(0.0, -aP.z), pop = exp(-aS.y * 4.5), k = here > 0.5 ? aP.z * (1.0 + 0.30 * pop * sin(aS.y * 17.0)) : back > 0.0 ? 0.14 + 0.44 * back * back : 0.0, which = floor(aK + 0.001); vec3 p = position, n = aN; float t = uT + aP.w;
    if (which > 0.5) { float a = which < 1.5 ? 0.42 : -0.62, sp = which < 1.5 ? 1.15 : -0.85; float o = (1.0 + 2.2 * pop) * 1.0; p = tip(p, a + 0.25 * sin(t * 0.7 * o), t * sp * 0.7); n = tip(n, a + 0.25 * sin(t * 0.7 * o), t * sp * 0.7); float c = cos(t * sp), s = sin(t * sp); p.xz = mat2(c, s, -s, c) * p.xz; n.xz = mat2(c, s, -s, c) * n.xz; if (here < 0.5) k *= smoothstep(0.55, 1.0, back); else k *= 1.0 + 0.5 * pop; }
    vO = aN; vN = n; vK = vec3(here, aK, aS.z + 2.0 * floor(min(9.0, pop * 9.0))); vec4 w = vec4(p * k + vec3(aP.x, mix(0.30 + 0.9 * back * aS.z, bob(), here), aP.y), 1.0); vP = w.xyz; gl_Position = k > 0.01 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }`,
  NOISE + AIR + `uniform float uT; varying vec3 vP, vN, vO; varying vec3 vK;
  float fire(vec3 q, float t) { float a = vn(q.xy * 2.1 + vec2(t, q.z * 1.7)), b = vn(q.zy * 2.9 + vec2(-t * 0.8, q.x * 2.3 + 5.0)), c = vn(vec2(q.x - q.z, q.y) * 5.2 + vec2(a * 2.4 + 3.0, b * 2.4 - t * 1.6)); return a * 0.38 + b * 0.34 + c * 0.28; }
  void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float d = max(0.0, dot(N, V)), fre = 1.0 - d, big = mod(vK.z, 2.0), pop = floor(vK.z * 0.5) / 9.0, sh = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(-0.35, 0.78, 0.25)))), 60.0); vec3 c;
    if (vK.y > 0.5) { float run = fract(fract(vK.y) * 1.1112 * 3.0 - uT * 0.55), m = pow(max(0.0, 1.0 - abs(run - 0.5) * 2.6), 2.2); vec3 gold = mix(vec3(0.34, 0.075, 0.002), vec3(0.98, 0.36, 0.02), d * 0.60 + 0.40 * N.y) + sh * 0.9; c = gold + vec3(0.75, 0.42, 0.10) * m; c = mix(c * 0.35, c, vK.x); }
    else {
      // the fire's inside it: looked up a little way in from the glass, and again further in, so the two slide over each other as you go by
      vec3 in1 = normalize(vO - V * 0.42), in2 = normalize(vO - V * 1.1) * 1.3; float t = uT * mix(0.55, 0.35, big), f1 = fire(in1, t), f2 = fire(in2 + 4.0, -t * 0.7), vein = pow(1.0 - min(1.0, abs(f1 - 0.5) * 7.0), 3.0), deep = pow(1.0 - min(1.0, abs(f2 - 0.5) * 5.0), 2.0);
      vec3 hot = mix(vec3(0.34, 0.010, 0.0), vec3(0.80, 0.085, 0.0), smoothstep(0.1, 0.95, d)) * (0.45 + 1.1 * f2); hot += vec3(0.55, 0.13, 0.004) * deep * d + vec3(1.15, 0.46, 0.04) * vein * (0.35 + 0.65 * d) + vec3(0.9, 0.48, 0.12) * pow(d, 14.0) * (0.7 + 0.3 * sin(uT * 3.1 + vP.x));
      vec3 amber = mix(vec3(0.80, 0.12, 0.0), vec3(0.98, 0.27, 0.004), d) * (0.75 + 0.5 * f2) + vec3(0.5, 0.22, 0.02) * vein * d; c = mix(amber, hot, big);
      c += vec3(1.15, 0.36, 0.03) * pow(fre, 2.6) + vec3(1.0, 0.97, 0.9) * sh * 1.2 + vec3(0.55, 0.24, 0.03) * pop;
      vec3 cold = vec3(0.16, 0.050, 0.022) * (0.5 + 0.5 * N.y) * (uUp + uWx.w * 0.3) + vec3(0.95, 0.20, 0.01) * (vein * 0.8 + fre * fre * 0.5); c = mix(cold, c, vK.x); }
    gl_FragColor = vec4(c, 1.0);` + OUT],
  air: [BOB + `attribute vec2 aV; varying vec2 vQ; varying vec4 vC; varying float vS;
  float r1(float n) { return fract(sin(n * 91.7 + aP.w * 7.3) * 4375.5); }
  void main() { float s = aV.x, i = aV.y, here = clamp(aP.z, 0.0, 1.0), back = max(0.0, -aP.z), big = aS.z, a = 0.0, sz = 0.0, tall = 1.0, y = bob(), R = mix(0.33, 0.80, big); vec3 o = vec3(0.0, y, 0.0), c = vec3(1.0, 0.42, 0.06); bool up = false;
    if (s < 0.5) { sz = R * mix(2.5, 2.7, big) * (1.0 + 0.07 * sin(uT * 3.1 + aP.w)); a = mix(0.50, 0.75, big) * here + 0.20 * back * big; c = vec3(1.0, 0.20, 0.0); if (here < 0.01) { o.y = 0.3 + 0.9 * back; sz *= 0.3 + 0.5 * back; } }
    else if (s < 1.5) { up = true; sz = 0.62; tall = 5.5; o.y = 3.9; a = 0.34 * here * big * (0.85 + 0.15 * sin(uT * 2.3 + aP.w)); c = vec3(1.0, 0.45, 0.08); }
    else if (s < 2.5) { float n = i * 7.0, t = uT * (1.3 + 0.5 * r1(n)) * (mod(n, 2.0) < 0.5 ? 1.0 : -1.0) + i * 6.2832, e = (r1(n + 3.0) - 0.5) * 2.2; float q = R * mix(1.75, 1.95, big); o += vec3(cos(t) * q, sin(t) * sin(e) * q * 0.8 + 0.1 * sin(uT * 2.0 + n), sin(t) * cos(e) * q); sz = mix(0.055, 0.105, big) * (0.7 + 0.3 * sin(uT * 9.0 + n * 2.0)); a = here * (big > 0.5 ? 1.0 : step(n, 2.5)); c = vec3(1.25, 0.85, 0.30);
      if (here < 0.01 && big > 0.5) { float w = fract(uT * 0.8 + i), ang = i * 6.2832 * 3.0 + w * 4.0; o = vec3(cos(ang) * (1.0 - w) * 1.5, 0.1 + w * (0.25 + 0.9 * back), sin(ang) * (1.0 - w) * 1.5); a = back * sin(w * 3.1416); sz = 0.08; } }      // (a big one on its way back pulls them in)
    else if (s < 3.5) { float n = i * 9.0, w = fract(uT * (0.26 + 0.22 * r1(n)) + r1(n + 5.0)), ang = r1(n + 9.0) * 6.2832 + w * 2.6, q = mix(0.55, 1.35, big) * (1.0 - 0.45 * w); o = vec3(cos(ang) * q, 0.05 + w * mix(1.1, 3.2, big), sin(ang) * q); sz = mix(0.040, 0.070, big) * (1.0 - 0.5 * w); a = here * sin(w * 3.1416) * (big > 0.5 ? 1.0 : step(n, 3.5)); c = vec3(1.2, 0.62, 0.15); }
    else if (s < 4.5) { float w = aS.x / 0.42; if (w < 1.0) { sz = mix(1.0, 2.9, big) * (0.35 + 0.9 * sqrt(w)); a = (1.0 - w) * (1.0 - w) * 0.55; c = vec3(1.0, 0.38, 0.05); } else { w = aS.y / 0.5; if (w < 1.0 && here > 0.0) { sz = mix(0.9, 2.6, big) * (1.25 - 0.8 * w); a = (1.0 - w) * 0.50; c = vec3(1.0, 0.40, 0.06); } } }
    else { float n = i * 14.0, w = aS.x / mix(0.5, 0.8, big); if (w < 1.0) { float ang = r1(n) * 6.2832, e = 0.15 + 1.1 * r1(n + 4.0), v = mix(1.7, 4.2, big) * (0.6 + 0.6 * r1(n + 2.0)) * (1.0 - (1.0 - w) * (1.0 - w)); o = vec3(cos(ang) * cos(e) * v, y + sin(e) * v * 0.8 - 1.6 * w * w, sin(ang) * cos(e) * v); o.y = max(0.05, o.y); sz = mix(0.06, 0.13, big) * (1.0 - w * 0.7); a = (1.0 - w) * (big > 0.5 ? 1.0 : step(n, 7.5)); c = vec3(1.3, 0.75, 0.22); } }
    vec3 m = vec3(aP.x, 0.0, aP.y) + o, rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = up ? vec3(0.0, 1.0, 0.0) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float far = length(cameraPosition - m); if (s > 1.5 && s < 3.6 || s > 4.5) sz = max(sz, far * 0.0016); a *= smoothstep(0.6, s > 3.5 && s < 4.5 ? 6.0 : 2.4, far);      // (never in your face: the ball's got to be seen through it)
   
    m += rt * position.x * sz + u * position.y * (up ? tall * 0.5 * 1.3 : sz); vQ = position.xy; vC = vec4(c, a); vS = s; gl_Position = a > 0.004 && sz > 0.0 ? projectionMatrix * viewMatrix * vec4(m, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec4 vC; varying float vS; void main() { float r = length(vQ), g; if (vS < 0.5) g = pow(max(0.0, 1.0 - r), 1.7) * smoothstep(0.16, 0.44, r) * 1.25; else if (vS < 1.5) { float y = vQ.y * 0.5 + 0.5; g = pow(max(0.0, 1.0 - abs(vQ.x)), 2.2) * (1.0 - y) * (1.0 - y) * smoothstep(0.0, 0.14, y); } else if (vS > 3.5 && vS < 4.5) g = smoothstep(1.0, 0.86, r) * smoothstep(0.74, 0.94, r) + 0.22 * pow(max(0.0, 1.0 - r), 1.5); else { vec2 q = abs(vQ); g = pow(max(0.0, 1.0 - r), 2.0) * 1.2 + 0.9 * max(0.0, 1.0 - q.x - q.y * 7.0) + 0.9 * max(0.0, 1.0 - q.y - q.x * 7.0); }
    float a = clamp(g * vC.a, 0.0, 1.0); if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb * a, a * 0.62);` + OUT],
  // what each floats over. A big one's is a wheel of marks turning in two rings; gone, its ring fills up again like a clock: when it's full, it's back. A small one's is one thin ring
  disc: [`uniform float uT; attribute vec4 aP; attribute vec3 aS; varying vec2 vQ; varying vec4 vK; varying vec3 vL; void main() { vQ = position.xz; float big = aS.z; vK = vec4(clamp(aP.z, 0.0, 1.0), big, aP.w, max(0.0, -aP.z)); vL = vec3(big > 0.5 ? 0.5 - 0.5 * sin(uT * 1.9 + aP.w) : 0.5 - 0.5 * sin(uT * 2.6 + aP.w), aS.xy); float z = mix(0.86, 2.0, big); gl_Position = projectionMatrix * viewMatrix * vec4(aP.x + position.x * z, 0.02, aP.y + position.z * z, 1.0); }`,
  LINE + `uniform float uT; varying vec2 vQ; varying vec4 vK; varying vec3 vL; void main() { float r = length(vQ), f = max(fwidth(r), 1e-4), k = vK.x, big = vK.y; if (r > 1.0) discard; float a = atan(vQ.x, -vQ.y) / 6.2832; if (a < 0.0) a += 1.0; vec3 c = vec3(0.0), g = vec3(1.0, 0.18, 0.0); float al = 0.0;
    float pool = pow(max(0.0, 1.0 - r), mix(2.0, 1.5, big)) * (0.55 + 0.65 * vL.x) * k; c += g * pool * 0.85; al += pool * 0.45;      // (its light on the ground, brighter as it comes down)
    if (big > 0.5) { float s1 = fract(a * 24.0 + uT * 0.35), s2 = fract(a * 8.0 - uT * 0.16), e = f * 1.5; float teeth = mark(abs(r - 0.70), 0.045, f) * smoothstep(0.22, 0.22 + min(0.3, e * 8.0), abs(s1 - 0.5)), in2 = mark(abs(r - 0.52), 0.014, f), out2 = mark(abs(r - 0.93), 0.016, f), dia = clamp((0.055 - abs(r - 0.81) - abs(s2 - 0.5) * r * 0.785) / f + 0.5, 0.0, 1.0);
      float lines = max(max(teeth, dia), max(in2, out2)); c += mix(vec3(0.16, 0.06, 0.02), vec3(1.0, 0.24, 0.005) * (0.85 + 0.25 * sin(uT * 3.0 + vK.z)), k) * lines; al += lines * mix(0.5, 0.95, k); al += 0.22 * step(r, 0.93) * (1.0 - 0.3 * k);
      float gone = (1.0 - k) * step(0.001, vK.w), band = mark(abs(r - 0.70), 0.085, f) * gone, on = band * step(a, vK.w), head = band * smoothstep(0.05, 0.0, abs(a - vK.w)), soon = smoothstep(0.8, 1.0, vK.w) * (0.5 + 0.5 * sin(uT * 14.0)); c = mix(c, vec3(0.05, 0.042, 0.036), band * 0.9); c += (vec3(1.05, 0.24, 0.005) + soon * vec3(0.8, 0.5, 0.2)) * on + vec3(1.0, 0.8, 0.5) * head; al += band; }
    else { float rim = mark(abs(r - 0.80), 0.055, f); c += mix(vec3(0.10, 0.05, 0.02), vec3(0.95, 0.26, 0.005), k) * rim; al += rim * mix(0.45, 0.95, k) + 0.16 * step(r, 0.80); }
    { float w = vL.y / 0.5; if (w < 1.0) { float q = mark(abs(r - (0.2 + 0.78 * sqrt(w))), 0.05, f) * (1.0 - w); c += vec3(1.3, 0.8, 0.35) * q; al += q; } }      // (had: a ring runs out across it)
    gl_FragColor = vec4(c, clamp(al, 0.0, 1.0));` + OUT],
});

// ---------------------------------------------------------------- the astro's blades
// real ones, standing up, wherever you are: a square of them that goes with the camera, each staying put where it's planted (as the rain does), shorter and shorter towards the edge till there's none. Past
// that it's the floor's own picture. A white line's blades are white. (the owner, 2027-01-02: "the Astro pitch should be more detailed too with grass you can see")
export const TUFTS = 17000, SPAN = 22;
export function bladeShape() {
  const g = new THREE.InstancedBufferGeometry(), p = [], I = []; for (let b = 0; b < 3; b++) { const o = b * 3; p.push(-1, 0, b, 1, 0, b, 0, 1, b); I.push(o, o + 1, o + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I);
  const r = new Float32Array(TUFTS * 4); let q = 11; for (let i = 0; i < r.length; i++) { q = (q * 16807) % 2147483647; r[i] = q / 2147483647; } const n = Math.ceil(Math.sqrt(TUFTS)); for (let i = 0; i < TUFTS; i++) { r[i * 4] = ((i % n) + r[i * 4]) / n; r[i * 4 + 1] = (Math.floor(i / n) + r[i * 4 + 1]) / n; }      // (one to a square, or there are bald bits)
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = TUFTS; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 120); return g;
}
export const bladeLook = ({ NOISE, HALF, AIR, POOLS, OUT, num, W, L, K }) => [`attribute vec4 aR; uniform float uT; varying vec3 vP; varying vec4 vC; varying vec2 vY;
  float on(float d, float w) { return step(d, w); }
  void main() { vec3 f = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vec2 h = normalize(f.xz + 1e-4), m = cameraPosition.xz + h * ${num(SPAN * 0.44)}, q = aR.xy * ${num(SPAN)}, g = m + mod(q - m, ${num(SPAN)}) - ${num(SPAN / 2)}; float away = length(g - m) / ${num(SPAN / 2)}, k = smoothstep(1.0, 0.50, away);
    float b = position.z, w = fract(aR.z * 7.0 + b * 0.37), t = aR.z * 6.2832 + b * 2.1, tall = (0.050 + 0.050 * fract(aR.w * 5.0 + b * 0.61)) * k; vec2 a = abs(g), lean = vec2(0.25 * sin(t * 3.0), 0.55 + 0.35 * w) * tall * (mod(floor(g.x / 7.45 + 0.5), 2.0) < 0.5 ? 1.0 : -1.0); lean += 0.010 * sin(uT * 1.6 + g.x * 0.8 + g.y * 0.5) * k;
    vec3 p = vec3(g.x + 0.055 * sin(t * 1.7), 0.0, g.y + 0.055 * cos(t * 2.3)); vec2 sd = vec2(cos(t), sin(t)); p.xz += sd * position.x * (0.0085 + 0.0007 * length(cameraPosition - p)) * (1.0 - position.y) + lean * position.y; p.y = tall * position.y;
    float r = length(g), rb = length(vec2(g.x, a.y - ${num(L - 11.5 + 1.6)})), lw = 0.13, l = max(on(a.y, lw), max(on(abs(r - 10.0), lw), on(r, 0.42))); l = max(l, max(on(abs(a.y - ${num(L - 11.5)}), lw) * step(a.x, 17.5 + lw), on(abs(a.x - 17.5), lw) * step(${num(L - 11.5)} - lw, a.y))); l = max(l, on(abs(rb - 7.0), lw) * step(a.y, ${num(L - 11.5)}));
    bool out_ = a.x > ${num(W - 2.7)} || a.y > ${num(L - 2.7)} || a.x + a.y > ${num(K - 3.8)} || k < 0.03 || cameraPosition.y > 16.0; vP = p; vC = vec4(l, w, aR.w, k); vY = vec2(position.y, g.y); gl_Position = out_ ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  NOISE + HALF + AIR + POOLS + `varying vec3 vP; varying vec4 vC; varying vec2 vY;
  void main() { vec3 c = mix(vec3(0.030, 0.145, 0.026), vec3(0.120, 0.395, 0.085), vY.x * (0.45 + 0.55 * vC.y)); c = mix(c, vec3(0.20, 0.36, 0.10), step(0.86, vC.z) * 0.6 * vY.x); c = mix(vec3(0.058, 0.218, 0.050), c, 0.25 + 0.75 * vC.w); c = mix(c, half2(vY.y, 0.05) * 0.34, 0.02 + 0.13 * smoothstep(22.0, 51.0, abs(vY.y))); c = mix(c, vec3(0.86, 0.88, 0.86) * (0.62 + 0.38 * vY.x), vC.x);
    vec3 V = normalize(cameraPosition - vP); float sh = shade(vec3(vP.x, 0.0, vP.z), vec3(0.0, 1.0, 0.0)); vec3 col = c * (lit(vec3(0.0, 1.0, 0.0), sh, 0.72 + 0.28 * vY.x) + pools(vP.xz)); col += c * uSun * 0.5 * pow(max(0.0, dot(-V, uSunD)), 3.0) * sh + uHor * 0.05 * vY.x * uWx.x; gl_FragColor = vec4(col, 1.0);` + OUT];
