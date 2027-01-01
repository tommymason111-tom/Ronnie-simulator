// THE GRASS (docs/kickabout.md 1, 2, 3; js/levels/cage.js has it): one sum for what the pitch looks like at any spot, asked by two things: the flat
// pitch, and real blades standing in it near where the camera's looking. Because they ask the same sum the blades melt into it with no line.
//   LAWN(P)               the sum, for a shader: mown both ways, so the bands go light and dark with where you see them from; worn; painted lines
//   new Blades(U, light)  the blades: one draw, a patch that follows what's being looked at, each blade always in its own spot of the pitch.
//     .see(camera, cut)   where from, each time the camera's moved (cut: it jumped)      .feet[i].set(x, y, z, r)   what's parting them
import * as THREE from 'three';
const num = (v) => v.toFixed(3), { min, max, abs, hypot, floor } = Math;
export const FEET = 10;      // (the boots nearest what's being looked at, and the ball: how many part the grass at once)

export const LAWN = ({ W, L, AREA, BOX, PEN }) => {
  const BX = 2 * W / 8, BZ = 2 * L / 12; return `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float mark(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }      // (a painted line, as much of the pixel as it covers)
  // which way it's been mown to lie, here: up and down the pitch in ${num(BX)} m bands, then across it in ${num(BZ)} m ones
  vec2 lie(vec2 p) { float w = (vn(p * 3.1) - 0.5) * 0.07; vec2 s = sin(3.14159265 * vec2((p.y + ${num(L)}) / ${num(BZ)} + w, (p.x + ${num(W)}) / ${num(BX)} + w)); return clamp(s * 14.0, -1.0, 1.0); }
  // lying away from you it shows you its sides, and they're lit; lying towards you, you see down between the tips. -1 to 1. V: to the camera
  float mown(vec2 l, vec3 V) { float f = length(V.xz); return -dot(V.xz / max(f, 0.001), l * vec2(0.8, 1.0)) * smoothstep(0.12, 0.8, f); }
  vec3 band(float m) { return mix(vec3(0.735, 0.80, 0.86), vec3(1.15, 1.13, 1.06), clamp(m * 0.5 + 0.5, 0.0, 1.0)); }
  // the painted lines, 10 cm wide
  float lines(vec2 p, vec2 f) { vec2 a = abs(p); float r = length(p), fr = dot(a, f) / max(r, 0.01), fc = max(f.x, f.y), w = 0.05;
    float l = max(max(mark(a.y, w, f.y), mark(abs(a.y - ${num(L - 0.06)}), w, f.y)), max(mark(abs(a.x - ${num(W - 0.1)}), w, f.x), mark(abs(r - 3.0), w, fr)));
    ${BOX ? `l = max(l, max(mark(abs(a.x - ${num(BOX[0])}), w, f.x) * step(${num(L - BOX[1])}, a.y), mark(abs(a.y - ${num(L - BOX[1])}), w, f.y) * step(a.x, ${num(BOX[0] + 0.05)})));`
    : `float rg = length(vec2(a.x, a.y - ${num(L)})); l = max(l, mark(abs(rg - ${num(AREA)}), w, dot(vec2(a.x, abs(a.y - ${num(L)})), f) / max(rg, 0.01)));`}
    l = max(l, max(mark(r, 0.13, fr), mark(length(vec2(a.x, a.y - ${num(L - PEN)})), 0.11, fc))); return max(l, mark(abs(length(a - vec2(${num(W - 0.1)}, ${num(L - 0.06)})) - 0.8), w, fc)); }
  const vec3 GREEN = vec3(0.076, 0.163, 0.034), SOIL = vec3(0.098, 0.074, 0.040), STRAW = vec3(0.150, 0.152, 0.052), CHALK = vec3(0.66, 0.69, 0.64);
  // the grass itself: greener and paler in big soft patches
  vec3 green(vec2 p, float big, float mid) { return GREEN * (0.84 + 0.30 * big) * mix(vec3(1.0), vec3(1.16, 1.03, 0.9), smoothstep(0.45, 0.85, mid * 0.5 + big * 0.5)); }
  // how much of the grass has gone, from how worn it is there: it goes in patches
  float bare(float worn, float big, float mid) { return smoothstep(0.34, 0.86, worn + (mid - 0.5) * 0.62 + (big - 0.5) * 0.22); }
`; };

const PUSH = `
  uniform vec4 uFeet[${FEET}];
  // boots and the ball: the blades there lean out from under them and are in their shadow. -> (which way, how far; how dark)
  vec3 parted(vec2 p) { vec3 o = vec3(0.0); for (int i = 0; i < ${FEET}; i++) { vec4 q = uFeet[i]; vec2 d = p - q.xy; float l = length(d), k = 1.0 - smoothstep(q.w * 0.35, q.w * 1.55, l); k *= 1.0 - smoothstep(0.02, 0.16, q.z); o.xy += d / max(l, 0.01) * k; o.z = max(o.z, k); } return o; }
`;
export const BLADES = (P) => [`attribute vec4 aG; uniform vec4 uF, uPatch, uGrow; uniform sampler2D uLA, uLB; uniform float uT, uWet; varying vec3 vC;
  uniform vec3 uFC, uAmb, uWarm;` + LAWN(P) + PUSH + `
  void main() {
    vec2 S = uPatch.zw, b = aG.xy * S, p = uPatch.xy + mod(b - uPatch.xy + S * 0.5, S) - S * 0.5; vec2 e = abs(p - uPatch.xy) / (S * 0.5); float near = 1.0 - smoothstep(0.62, 0.98, max(e.x, e.y));
    vec2 q = vec2(p.x / LIGHTX, p.y / LIGHTZ) + 0.5; vec4 la = texture2D(uLA, q), lb = texture2D(uLB, q);
    float big = vn(p * 0.42 + 7.0), mid = vn(p * 2.3), gone = bare(lb.g, big, mid), r1 = aG.z, r2 = aG.w; vec3 V = normalize(cameraPosition - vec3(p.x, 0.0, p.y)), far = vec3(length(cameraPosition - vec3(p.x, 0.0, p.y))); vec2 l = lie(p);
    float line = lines(p, vec2(0.02)), on = step(r2, line * 0.96 + (line > 0.5 ? 0.0 : -0.02)), h = uGrow.x * (0.62 + 0.7 * r1) * near * uGrow.z * (1.0 - 0.86 * gone * step(0.12, r2)) * smoothstep(0.35, 0.8, far.x);
    if (abs(p.x) > ${num(P.W - 0.02)} || abs(p.y) > ${num(P.L - 0.02)} || h < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); return; }
    float a = r1 * 43.0 + r2 * 6.283, y = position.y; vec3 push = parted(p); vec2 out_ = vec2(cos(a), sin(a)); h *= 1.0 - 0.45 * push.z;
    vec2 tip = out_ * 0.34 + l * vec2(0.30, 0.34) + push.xy * 1.15 + 0.10 * vec2(sin(uT * 1.7 + p.x * 1.3 + p.y * 0.7), cos(uT * 1.3 + p.y * 1.1)) + (r2 - 0.5) * 0.2;
    vec2 side = normalize(mix(vec2(-out_.y, out_.x), vec2(-V.z, V.x) * (dot(vec2(-out_.y, out_.x), vec2(-V.z, V.x)) < 0.0 ? -1.0 : 1.0), 0.55));
    float w = max(uGrow.y * (0.7 + 0.6 * r2), far.x * uGrow.w); vec3 at = vec3(p.x, 0.0, p.y); at.xz += tip * h * y * y + side * position.x * w; at.y = h * y * (1.0 - 0.32 * y * min(1.0, dot(tip, tip)));
    // (its colour: the pitch's own there; darker down at the root, lighter at the tip, less of either further off)
    float d = smoothstep(3.0, 17.0, far.x); vec3 c = mix(green(p, big, mid), STRAW, 0.55 * gone * (1.0 - d) + 0.12 * step(0.9, r2)); c = mix(c, mix(SOIL, c, 0.5), gone * d); c *= 0.80 + 0.40 * fract(r1 * 7.31 + r2 * 3.7); c = mix(c, CHALK * 0.94, on);
    c *= band(mown(l, V)); c *= mix(mix(0.34, 1.34, y), mix(0.74, 1.16, y), max(d, on * 0.6)); c *= 1.0 - 0.72 * push.z * (1.0 - 0.45 * y);
    vec3 li = uAmb * lb.r + uFC * dot(la * la, uF) * (0.92 + 0.16 * y) + uWarm * lb.b * lb.b; float sh = 0.0; vec3 H = normalize(V + vec3(l.x * 0.35, 0.8, l.y * 0.35)); sh = pow(max(0.0, H.y), 18.0) * y * (0.05 + 0.16 * uWet);
    vC = (c * (1.0 - 0.3 * uWet) + sh * (1.0 - gone)) * li; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
  `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`];

// how it's laid, by how far off what's being looked at is: [this near, how wide the patch is across what you see, and along it, how tall a blade, half how wide, how many]
const LAY = [[3.4, 3.4, 3.8, 0.036, 0.0024, 26000], [8.5, 7, 9, 0.04, 0.0036, 26000], [22, 13, 17, 0.052, 0.0075, 15000], [1e9, 15, 19, 0.054, 0.0095, 8000]], MOST = 26000;
export class Blades {
  constructor(U, mat) {
    this.U = U; const n = Math.ceil(Math.sqrt(MOST)), G = new Float32Array(n * n * 4), O = new Uint32Array(n * n); let s = 9137; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < O.length; i++) O[i] = i; for (let i = O.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)), t = O[i]; O[i] = O[j]; O[j] = t; }      // (mixed up, so the first so many of them are spread as evenly as all of them)
    for (let k = 0; k < O.length; k++) { const i = O[k]; G[k * 4] = (i % n + 0.08 + 0.84 * rnd()) / n; G[k * 4 + 1] = (floor(i / n) + 0.08 + 0.84 * rnd()) / n; G[k * 4 + 2] = rnd(); G[k * 4 + 3] = rnd(); }
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -0.72, 0.5, 0, 0.72, 0.5, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]); g.setAttribute('aG', new THREE.InstancedBufferAttribute(G, 4)); g.instanceCount = LAY[2][5];
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 80); g.boundingBox = new THREE.Box3(new THREE.Vector3(-40, 0, -40), new THREE.Vector3(40, 1, 40)); this.mat = mat; this.lay = 2; this.want = 2; this.grow = 1; this.feet = U.uFeet.value; this.x = this.z = 0; this.dir = 0; this.d = 0; this.set(2);
  }
  set(k) { this.lay = k; const l = LAY[k], P = this.U.uPatch.value, G = this.U.uGrow.value; if (this.dir) P.set(P.x, P.y, l[2], l[1]); else P.set(P.x, P.y, l[1], l[2]); G.x = l[3]; G.y = l[4]; this.geo.instanceCount = l[5]; }
  // where it's seen from: the patch goes where the middle of the picture meets the pitch. Another laying of it only as the picture cuts, or it's down before it changes and up again after
  see(c, cut = false) {
    const e = c.matrixWorld.elements, x = e[12], y = e[13], z = e[14], fx = -e[8], fy = -e[9], fz = -e[10], h = hypot(fx, fz) || 1, t = fy < -0.02 ? y / -fy : 60, tan = Math.tan(c.fov * Math.PI / 360), k = t < LAY[0][0] ? 0 : t < LAY[1][0] ? 1 : t < LAY[2][0] ? 2 : 3, dir = abs(fx) > abs(fz) * 1.1 ? 1 : abs(fz) > abs(fx) * 1.1 ? 0 : this.dir, l = LAY[k];
    // (low down the ground runs off to the sky: then it's the nearest of it, from the bottom of the picture on)
    const low = Math.atan2(-fy, h) + Math.atan(tan), n0 = low > 0.05 ? y / Math.tan(min(1.5, low)) : 8, far = min(t * h, n0 + l[2] * 0.44); this.x = x + fx / h * far; this.z = z + fz / h * far; this.want = k; this.wdir = dir; this.d = t; this.U.uGrow.value.w = 0.62 * tan / 844 * 1.0;      // (never thinner than about half a pixel: that's what twinkles)
    if (cut || (this.grow < 0.03 && (k !== this.lay || dir !== this.dir))) { this.dir = dir; this.set(k); if (cut) this.grow = 1; } const P = this.U.uPatch.value; P.x = this.x; P.y = this.z;
  }
  step(dt) { const down = this.want !== this.lay || this.wdir !== this.dir; this.grow = down ? max(0, this.grow - dt * 7) : min(1, this.grow + dt * 5); this.U.uGrow.value.z = this.grow; }
}
