// THE ASTROTURF (docs/kickabout/astro.md; js/levels/cage.js has it): one sum for what the pitch looks like at any spot, asked by two things: the flat
// pitch, and its short pile standing in it when the camera's right down by it (boots, the ball, a corner flag). They ask the same sum, so there's no line.
//   LAWN(P)               the sum, for a shader: short and flat, brushed the one way, laid in rolls with a seam between; scuffed; its lines yellow
//   new Blades(U, light)  the pile: one draw, and none at all from the play cameras. A patch that follows what's being looked at, each tuft in its own spot.
//     .see(camera, cut)   where from, each time the camera's moved (cut: it jumped)      .feet[i].set(x, y, z, r)   what's parting them
import * as THREE from 'three';
const num = (v) => v.toFixed(3), { min, max, abs, hypot, floor } = Math;
export const FEET = 10;      // (the boots nearest what's being looked at, and the ball: how many part the grass at once)

export const LAWN = ({ W, L, AREA, BOX, PEN }) => {
  return `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float mark(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }      // (a painted line, as much of the pixel as it covers)
  // the brush has been up and down it: long faint streaks, a touch lighter or darker, no bands. And it's laid in 4 m rolls: a thin dark seam between, just there
  float nap(vec2 p, vec2 f) { float s = vn(vec2(p.x * 2.7, p.y * 0.06)) * 0.6 + vn(vec2(p.x * 7.0 + 31.0, p.y * 0.15)) * 0.4, d = abs(fract(p.y / 4.0 + 0.5 + 0.002 * vn(p.xx * 3.0)) - 0.5) * 4.0; return (0.935 + 0.13 * s) * (1.0 - 0.24 * mark(d, 0.012, max(f.y, 0.004))); }
  // the painted lines, 10 cm wide
  float lines(vec2 p, vec2 f) { vec2 a = abs(p); float r = length(p), fr = dot(a, f) / max(r, 0.01), fc = max(f.x, f.y), w = 0.05;
    float l = max(max(mark(a.y, w, f.y), mark(abs(a.y - ${num(L - 0.06)}), w, f.y)), max(mark(abs(a.x - ${num(W - 0.1)}), w, f.x), mark(abs(r - 3.0), w, fr)));
    ${BOX ? `l = max(l, max(mark(abs(a.x - ${num(BOX[0])}), w, f.x) * step(${num(L - BOX[1])}, a.y), mark(abs(a.y - ${num(L - BOX[1])}), w, f.y) * step(a.x, ${num(BOX[0] + 0.05)})));`
    : `float rg = length(vec2(a.x, a.y - ${num(L)})); l = max(l, mark(abs(rg - ${num(AREA)}), w, dot(vec2(a.x, abs(a.y - ${num(L)})), f) / max(rg, 0.01)));`}
    l = max(l, max(mark(r, 0.13, fr), mark(length(vec2(a.x, a.y - ${num(L - PEN)})), 0.11, fc))); return max(l, mark(abs(length(a - vec2(${num(W - 0.1)}, ${num(L - 0.06)})) - 0.8), w, fc)); }
  const vec3 GREEN = vec3(0.062, 0.150, 0.046), SAND = vec3(0.118, 0.150, 0.082), CHALK = vec3(0.74, 0.57, 0.07);      // (CHALK: the six-a-side's lines are the yellow ones)
  // the turf itself: all one green, very nearly
  vec3 green(vec2 p, float big, float mid) { return GREEN * (0.94 + 0.10 * big + 0.03 * mid); }
  // how flat it's been trodden, and how much of the sand in it shows, from how worn it is there: it goes in patches, and there's always turf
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
    float big = vn(p * 0.42 + 7.0), mid = vn(p * 2.3), gone = bare(lb.g, big, mid), r1 = aG.z, r2 = aG.w; vec3 V = normalize(cameraPosition - vec3(p.x, 0.0, p.y)), far = vec3(length(cameraPosition - vec3(p.x, 0.0, p.y))); const vec2 l = vec2(0.0, 1.0);
    float line = lines(p, vec2(0.02)), on = step(r2, line * 0.96 + (line > 0.5 ? 0.0 : -0.02)), h = uGrow.x * (0.62 + 0.7 * r1) * near * uGrow.z * (1.0 - 0.5 * gone) * smoothstep(0.35, 0.8, far.x);
    if (abs(p.x) > ${num(P.W - 0.02)} || abs(p.y) > ${num(P.L - 0.02)} || h < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vC = vec3(0.0); return; }
    float a = r1 * 43.0 + r2 * 6.283, y = position.y; vec3 push = parted(p); vec2 out_ = vec2(cos(a), sin(a)); h *= 1.0 - 0.45 * push.z;
    vec2 tip = out_ * 0.45 + l * 0.25 + push.xy * 0.8;
    vec2 side = normalize(mix(vec2(-out_.y, out_.x), vec2(-V.z, V.x) * (dot(vec2(-out_.y, out_.x), vec2(-V.z, V.x)) < 0.0 ? -1.0 : 1.0), 0.55));
    float w = max(uGrow.y * (0.7 + 0.6 * r2), far.x * uGrow.w); vec3 at = vec3(p.x, 0.0, p.y); at.xz += tip * h * y * y + side * position.x * w; at.y = h * y * (1.0 - 0.32 * y * min(1.0, dot(tip, tip)));
    // (its colour: the pitch's own there; darker down at the root, lighter at the tip, less of either further off)
    float d = smoothstep(3.0, 17.0, far.x); vec3 c = mix(green(p, big, mid), SAND, 0.45 * gone); c *= 0.86 + 0.28 * fract(r1 * 7.31 + r2 * 3.7); c = mix(c, CHALK * 0.94, on);
    c *= nap(p, vec2(0.02)); c *= mix(mix(0.6, 1.2, y), mix(0.8, 1.1, y), max(d, on * 0.6)); c *= 1.0 - 0.72 * push.z * (1.0 - 0.45 * y);
    vec3 li = uAmb * lb.r + uFC * dot(la * la, uF) * (0.92 + 0.16 * y) + uWarm * lb.b * lb.b; float sh = 0.0; vec3 H = normalize(V + vec3(l.x * 0.35, 0.8, l.y * 0.35)); sh = pow(max(0.0, H.y), 18.0) * y * (0.05 + 0.16 * uWet);
    vC = (c * (1.0 - 0.3 * uWet) + sh * (1.0 - gone)) * li; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
  `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`];

// how it's laid, by how far off what's being looked at is: [this near, how wide the patch is across what you see, and along it, how tall a blade, half how wide, how many]
const LAY = [[3.4, 3.0, 3.4, 0.015, 0.0019, 26000], [7, 6, 7.5, 0.016, 0.0034, 26000], [1e9, 15, 19, 0.016, 0.0095, 0]], MOST = 26000;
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
    const e = c.matrixWorld.elements, x = e[12], y = e[13], z = e[14], fx = -e[8], fy = -e[9], fz = -e[10], h = hypot(fx, fz) || 1, t = fy < -0.02 ? y / -fy : 60, tan = Math.tan(c.fov * Math.PI / 360), k = t < LAY[0][0] ? 0 : t < LAY[1][0] ? 1 : 2, dir = abs(fx) > abs(fz) * 1.1 ? 1 : abs(fz) > abs(fx) * 1.1 ? 0 : this.dir, l = LAY[k];
    // (low down the ground runs off to the sky: then it's the nearest of it, from the bottom of the picture on)
    const low = Math.atan2(-fy, h) + Math.atan(tan), n0 = low > 0.05 ? y / Math.tan(min(1.5, low)) : 8, far = min(t * h, n0 + l[2] * 0.44); this.x = x + fx / h * far; this.z = z + fz / h * far; this.want = k; this.wdir = dir; this.d = t; this.U.uGrow.value.w = 0.62 * tan / 844 * 1.0;      // (never thinner than about half a pixel: that's what twinkles)
    if (cut || (this.grow < 0.03 && (k !== this.lay || dir !== this.dir))) { this.dir = dir; this.set(k); if (cut) this.grow = 1; } const P = this.U.uPatch.value; P.x = this.x; P.y = this.z;
  }
  step(dt) { const down = this.want !== this.lay || this.wdir !== this.dir; this.grow = down ? max(0, this.grow - dt * 7) : min(1, this.grow + dt * 5); this.U.uGrow.value.z = this.grow; }
}
