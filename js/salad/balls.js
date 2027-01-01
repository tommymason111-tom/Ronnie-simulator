// ROCKET LEAGUE: THE BALL, ten to pick from (garage.js BALLS says what they're called and how they're earned; docs/salad.md). Every one's the same ball to the match (sim.js):
// it's only what's on it. Nothing to fetch: each is worked out on the chip for every pixel, so it's as sharp on the end of your nose as from the other goal, and you can see it spin
//   const b = ball(kind)    { kind, obj, set(ball), dispose() }       one draw, 1,620 triangles
import * as THREE from 'three';
import { room, out, BOWL } from './sim.js';
import { LOOK, OUT, mesh } from './cars.js';
import { litCar } from '../levels/bowlsky.js';

const VERT = `varying vec3 vL, vP; void main() { vL = position; vec4 q = modelMatrix * vec4(position, 1.0); vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`;
const HEAD = `uniform mat3 uR; uniform vec4 uGap; uniform float uT; varying vec3 vL, vP;` + LOOK + `
  float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
  float cover(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }
  float edge(float d, float f) { return clamp(d / f + 0.5, 0.0, 1.0); }
`;
// THE FOOTBALL: white, twelve dark panels sewn in with twenty light ones, each one puffed up and going down into the stitching. d: which way a spot is from the middle; the eighth of the
// ball it's in stands for the lot
const PANELS = (() => { const p = (1 + Math.sqrt(5)) / 2, q = 1 / p, put = (v, r) => { const l = Math.hypot(...v) * r; return `F(${v.map(x => (x / l).toFixed(6)).join(', ')})`; };
  return [...[[0, 1, p], [1, p, 0], [p, 0, 1]].map(v => put(v, 2.32744)), ...[[1, 1, 1], [q, 0, p], [-q, 0, p], [0, p, q], [0, p, -q], [p, q, 0], [p, -q, 0]].map(v => put(v, 2.26728))].join(' '); })();
const BALL = [VERT, HEAD + `
  void main() { vec3 d = normalize(vL), a = abs(d); vec4 B = vec4(0.0), C = vec4(0.0); float px = max(length(dFdx(vL)), length(dFdy(vL))) + 1e-5;
    #define F(x, y, z) { vec3 v = vec3(x, y, z); float s = dot(a, v); if (s > B.w) { C = B; B = vec4(v, s); } else if (s > C.w) C = vec4(v, s); }
    ${PANELS}
    // e: how far off the nearest seam, m; to: which way that is; dark: which sort of panel
    vec3 g = C.xyz - B.xyz; float e = ${BOWL.BR} * (B.w - C.w) / length(g), pb = step(length(B.xyz), 0.4354), pc = step(length(C.xyz), 0.4354), dark = clamp((pb > 0.5 ? e : pc > 0.5 ? -e : -9.0) / px + 0.5, 0.0, 1.0); vec3 to = normalize(g - a * dot(g, a)) * (step(0.0, d) * 2.0 - 1.0);
    float sew = cover(e, 0.013, px), dip = smoothstep(0.085, 0.0, e) * clamp(0.06 / px, 0.0, 1.0), pin = cover(abs(e - 0.075), 0.007, px) * pb;
    vec3 n = d + to * (0.62 * dip + 0.10 * smoothstep(0.34, 0.0, e)); float grit = 0.5; if (px < 0.012) { float k = smoothstep(0.012, 0.004, px); grit = n3(vL * 105.0); vec3 x = dFdx(vL), y = dFdy(vL), r1 = cross(y, d), r2 = cross(d, x); float w = dot(x, r1); vec3 up = sign(w) * (dFdx(grit) * r1 + dFdy(grit) * r2); n -= up * 0.0012 * k / max(abs(w), 1e-9); grit = mix(0.5, grit, k); }      // (the leather's grain, close to)
    vec3 b = mix(vec3(0.80, 0.815, 0.84), vec3(0.012, 0.015, 0.028), dark); b = mix(b, vec3(0.42, 0.46, 0.55), pin); b = mix(b, mix(vec3(0.05, 0.055, 0.075), vec3(0.10, 0.11, 0.14), dark), sew);
    vec3 N = normalize(uR * n), V = normalize(cameraPosition - vP), R = reflect(-V, N); float gl = mix(0.62, 0.80, dark) - 0.12 * grit, near = mix(1.0, smoothstep(-1.15, 0.25, dot(N, uGap.xyz)), exp(-uGap.w * 1.1)), ao = near * (1.0 - 0.45 * dip), nl = max(0.0, dot(N, LK)), up = N.y * 0.5 + 0.5, fr = pow(1.0 - max(0.0, dot(N, V)), 5.0);
    vec3 li = mix(vec3(0.27, 0.36, 0.24), vec3(0.62, 0.64, 0.84), up) * ao + vec3(1.02, 0.95, 0.84) * nl + vec3(0.30, 0.36, 0.5) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao + 0.10;
    vec3 c = b * li + env(R) * (0.035 + 0.75 * fr) * gl * gl * (0.3 + 0.7 * near) * (1.0 - 0.7 * sew);
    gl_FragColor = vec4(c, 1.0);` + OUT];
// EVERYTHING ELSE says what's on it, and they're all lit the same way. d: which way this spot is from the middle; px: how big a pixel is on it, m. It fills in: b (its colour), n (which way it
// faces), gl (how shiny), mt (how much of it's mirror), em (light of its own), ao (how much is in shade)
const R = BOWL.BR.toFixed(4), LIT = (on, more = '') => HEAD + more + `
  void main() { vec3 d = normalize(vL), n = d, b = vec3(0.8), em = vec3(0.0); float px = max(length(dFdx(vL)), length(dFdy(vL))) + 1e-5, gl = 0.6, mt = 0.0, ao = 1.0;
    { ${on} }
    vec3 N = normalize(uR * n), V = normalize(cameraPosition - vP), Q = reflect(-V, N); float near = mix(1.0, smoothstep(-1.15, 0.25, dot(N, uGap.xyz)), exp(-uGap.w * 1.1)), nl = max(0.0, dot(N, LK)), up = N.y * 0.5 + 0.5, fr = pow(1.0 - max(0.0, dot(N, V)), 5.0); ao *= near;
    vec3 li = mix(vec3(0.27, 0.36, 0.24), vec3(0.62, 0.64, 0.84), up) * ao + vec3(1.02, 0.95, 0.84) * nl + vec3(0.30, 0.36, 0.5) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao + 0.10;
    vec3 e = env(Q) * (0.3 + 0.7 * near), c = b * li * (1.0 - 0.75 * mt) + e * mix(vec3((0.035 + 0.75 * fr) * gl * gl), b * 1.5 + fr * 0.4, mt) + em;
    gl_FragColor = vec4(c, 1.0);` + OUT;
// (rough, close to: a grain of so many bumps a metre, this deep)
const GRAIN = (size, deep, from = 0.012) => `{ float lod = smoothstep(${from.toFixed(4)}, ${(from / 3).toFixed(4)}, px); if (lod > 0.0) { float gr = n3(vL * ${size.toFixed(1)}); vec3 x = dFdx(vL), y = dFdy(vL), r1 = cross(y, d), r2 = cross(d, x); float w = dot(x, r1); n -= sign(w) * (dFdx(gr) * r1 + dFdy(gr) * r2) * ${deep.toFixed(5)} * lod / max(abs(w), 1e-9); } }`;
const ON = {
  // six stripes and a cap each end, blown up: the seams go in
  beach: LIT(`float a = atan(d.x, d.z) / 1.0471976, s = floor(a), f = a - s, r = length(d.xz) * ${R} * 1.0471976, q = min(f, 1.0 - f) * r, k = mod(s + 6.0, 6.0), o = mod(k + (f < 0.5 ? 5.0 : 1.0), 6.0);
    #define P(k) (k < 0.5 ? vec3(0.86, 0.03, 0.025) : k < 1.5 ? vec3(0.90, 0.90, 0.88) : k < 2.5 ? vec3(0.02, 0.17, 0.75) : k < 3.5 ? vec3(0.95, 0.62, 0.02) : k < 4.5 ? vec3(0.90, 0.90, 0.88) : vec3(0.02, 0.52, 0.42))
    b = mix(P(o), P(k), edge(q, px * 2.0) ); float c = (abs(d.y) - 0.945) * ${R} * 3.0; b = mix(b, vec3(0.92, 0.92, 0.90), edge(c, px)); float sew = c > 0.0 ? 9.0 : q; ao = 1.0 - 0.28 * smoothstep(0.05, 0.0, min(sew, abs(c))); gl = 0.85; vec3 t = normalize(vec3(d.z, 0.0, -d.x) + 1e-5); n = normalize(d + t * (f < 0.5 ? -1.0 : 1.0) * 0.22 * smoothstep(0.16, 0.0, sew));`),
  // orange, pimpled, eight pieces with black between them
  basket: LIT(`vec2 y = vec2(d.y, d.x) * ${R}; float c = (abs(d.x) - (0.56 + 0.42 * d.y * d.y)) * ${R} / length(vec2(1.0, 0.84 * d.y)), q = min(min(abs(y.x), abs(y.y)), abs(c)), l = cover(q, 0.022, px); b = mix(vec3(0.86, 0.27, 0.035), vec3(0.012), l); ao = 1.0 - 0.35 * smoothstep(0.075, 0.02, q); gl = 0.52 - 0.3 * l;
    if (l < 0.5) ` + GRAIN(70, 0.0016)),
  // yellow and hairy, one white line going all the way round it
  tennis: LIT(`float f = d.z - 1.7 * (d.x * d.x - d.y * d.y); vec3 g = vec3(-3.4 * d.x, 3.4 * d.y, 1.0); g -= d * dot(g, d); float q = abs(f) / length(g) * ${R}, l = cover(q, 0.034, px), z = n3(d * 9.0) * 0.5 + n3(d * 21.0) * 0.5; b = mix(vec3(0.93, 0.95, 0.03) * (0.80 + 0.30 * z), vec3(0.92, 0.93, 0.90), l); ao = 1.0 - 0.30 * smoothstep(0.075, 0.03, q) * (1.0 - l); gl = 0.12;
    float rim = pow(1.0 - max(0.0, dot(normalize(uR * d), normalize(cameraPosition - vP))), 2.2); em = b * rim * 0.38; ` + GRAIN(46, 0.0055, 0.02)),
  // black, an 8 whichever side's up
  eight: LIT(`vec3 a = abs(d); vec2 p = a.z > a.x && a.z > a.y ? d.xy : a.x > a.y ? d.zy : d.xz; float m = max(a.x, max(a.y, a.z)); p *= ${R} / m; float r = length(p), q = min(abs(length(p - vec2(0.0, 0.098)) - 0.070), abs(length(p + vec2(0.0, 0.098)) - 0.092)); b = mix(vec3(0.010, 0.011, 0.016), vec3(0.93, 0.92, 0.88), edge(0.355 - r, px)); b = mix(b, vec3(0.012), cover(q, 0.026, px) * step(r, 0.34)); gl = 0.98;`),
  // little mirrors in rows, a few of them coloured, each one flat: they catch the light one after another as it turns
  disco: LIT(`float v = acos(clamp(d.y, -1.0, 1.0)) / 3.14159265 * 13.0, j = floor(v), y = (j + 0.5) / 13.0 * 3.14159265, m = max(3.0, floor(26.0 * sin(y) + 0.5)), u = (atan(d.x, d.z) / 6.2831853 + 0.5) * m, i = floor(u), a = ((i + 0.5) / m - 0.5) * 6.2831853, h = h3(vec3(i, j, 3.0)); vec2 f = min(fract(vec2(u, v)), 1.0 - fract(vec2(u, v))) * vec2(sin(y) * 6.2831853 / m, 3.14159265 / 13.0) * ${R}; float gap = clamp((min(f.x, f.y) - 0.014) / max(px, 0.004) + 0.5, 0.0, 1.0);
    n = normalize(vec3(sin(a) * sin(y), cos(y), cos(a) * sin(y)) + (vec3(h, h3(vec3(i, j, 7.0)), h3(vec3(i, j, 11.0))) - 0.5) * 0.24 + (d - normalize(vec3(sin(a) * sin(y), cos(y), cos(a) * sin(y)))) * 0.35); b = h < 0.12 ? vec3(1.0, 0.22, 0.60) : h < 0.24 ? vec3(0.20, 0.62, 1.0) : h < 0.34 ? vec3(1.0, 0.74, 0.18) : vec3(0.80, 0.83, 0.90); mt = gap; gl = 1.0; b = mix(vec3(0.03), b, gap);
    { vec3 W = normalize(uR * n), E = normalize(cameraPosition - vP); float s = max(0.0, dot(reflect(-E, W), normalize(vec3(0.5, 0.55, 0.6)))), t = max(0.0, dot(reflect(-E, W), normalize(vec3(-0.7, 0.1, 0.6)))); em = (b * (pow(s, 40.0) * 1.6 + pow(t, 40.0) * 1.0) + b * 0.10) * gap; }`),
  // a mint, red and white, going round and round
  mint: LIT(`float y = clamp(d.y, -0.999, 0.999), w = 2.6 * asin(y), a = (atan(d.x, d.z) + w) / 6.2831853 * 7.0, f = abs(fract(a) - 0.5) - 0.25, r = sqrt(1.0 - y * y), k = 7.0 / 6.2831853 / ${R} * length(vec2(1.0 / max(r, 0.02), 2.6)); b = mix(vec3(0.95, 0.93, 0.90), vec3(0.80, 0.012, 0.035), clamp(f / (k * px) + 0.5, 0.0, 1.0)); b = mix(b, vec3(0.95, 0.93, 0.90), edge((abs(d.y) - 0.972) * ${R} * 4.0, px)); gl = 0.95; n = normalize(d + 0.05 * sin(a * 6.2831853) * normalize(vec3(d.z, 0.0, -d.x) + 1e-5));`),
  // every elastic band the postman ever dropped
  bands: LIT(`b = vec3(0.20, 0.09, 0.05); ao = 0.5; vec3 T = vec3(0.0); float H = 0.0; for (int i = 0; i < 26; i++) { float k = float(i), t = k * 2.399963, y = 1.0 - 2.0 * fract(k * 0.4145 + 0.13), r = sqrt(1.0 - y * y); vec3 x = vec3(cos(t) * r, y, sin(t) * r); float o = dot(d, x) - 0.30 * (fract(k * 0.7236) - 0.5), w = 0.060 + 0.030 * fract(k * 0.371), q = abs(o); if (q < w) { float c = mod(k, 7.0); vec3 z = c < 0.5 ? vec3(0.86, 0.05, 0.04) : c < 1.5 ? vec3(0.96, 0.66, 0.03) : c < 2.5 ? vec3(0.03, 0.28, 0.80) : c < 3.5 ? vec3(0.90, 0.86, 0.76) : c < 4.5 ? vec3(0.93, 0.26, 0.55) : c < 5.5 ? vec3(0.05, 0.55, 0.30) : vec3(0.94, 0.38, 0.03); float e = edge((w - q) * ${R}, px); b = mix(b, z, e); T = x * (o / w) * 0.75; ao = mix(ao, 1.0 - 0.55 * smoothstep(0.65, 1.0, q / w), e); } else ao *= 1.0 - 0.35 * smoothstep(w + 0.05, w, q); } n = normalize(d + T); gl = 0.42;`),
  // breadcrumbs, and four places somebody's cut to see what's in it: sausage, egg, yolk
  scotch: LIT(`vec3 A = vec3(0.57735), B = vec3(-0.57735, 0.57735, -0.57735), C = vec3(-0.57735, -0.57735, 0.57735), D = vec3(0.57735, -0.57735, -0.57735), x = A; float s = dot(d, A), q = dot(d, B); if (q > s) { s = q; x = B; } q = dot(d, C); if (q > s) { s = q; x = C; } q = dot(d, D); if (q > s) { s = q; x = D; }
    float r = sqrt(max(0.0, 1.0 - s * s)) / max(s, 0.01) * ${R}, z = n3(d * 26.0) * 0.55 + n3(d * 61.0) * 0.45, cu = edge(0.60 - r, px), wob = 0.03 * (n3(d * 5.0) - 0.5); b = mix(vec3(0.42, 0.17, 0.025), vec3(0.98, 0.56, 0.13), smoothstep(0.25, 0.75, z)); gl = 0.25; ao = 0.72 + 0.28 * smoothstep(0.2, 0.55, z);
    vec3 in1 = vec3(0.66, 0.30, 0.20) * (0.86 + 0.28 * n3(d * 40.0)); in1 = mix(in1, vec3(0.93, 0.92, 0.86), edge(0.455 + wob - r, px)); in1 = mix(in1, vec3(0.99, 0.55, 0.02), edge(0.255 + wob - r, px)); b = mix(b, in1, cu); gl = mix(gl, 0.75, cu); ao = mix(ao, 1.0, cu); n = normalize(mix(d, x, cu * 0.8)); if (cu < 0.5) ` + GRAIN(26, 0.0095, 0.03)),
  // dark glass with a storm in it
  plasma: LIT(`vec3 p = d * 2.3 + vec3(0.0, uT * 0.16, 0.0); vec3 w = vec3(n3(p + 4.0), n3(p + 17.0), n3(p + 31.0)) - 0.5; float a = abs(n3(p + w * 1.7) - 0.5), c = abs(n3(p * 1.9 + w * 2.4 + 9.0) - 0.5), k = px * 2.2, x = 0.017 / (a + 0.012 + k * 0.4), y = 0.008 / (c + 0.012 + k * 0.6), v = max(0.0, dot(normalize(uR * d), normalize(cameraPosition - vP))), rim = pow(1.0 - v, 2.6); b = vec3(0.035, 0.008, 0.10); gl = 1.0;
    em = vec3(0.95, 0.16, 1.0) * min(x * x * 1.6, 3.2) + vec3(0.12, 0.45, 1.0) * min(y * y * 1.8, 2.0) + vec3(0.30, 0.10, 0.95) * rim * 1.1 + vec3(1.0, 0.5, 0.9) * pow(v, 9.0) * 0.30 + vec3(0.10, 0.02, 0.22);`),
};
export const KINDS = ['football', ...Object.keys(ON)];
// (1,620 triangles: one more ring of them and nobody could tell)
function round_() { const g0 = new THREE.IcosahedronGeometry(BOWL.BR, 8), p = g0.attributes.position, at = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 4096)).join(); let j = at.get(k); if (j === undefined) { at.set(k, j = v.length / 3); v.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(j); } g0.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; }
export function ball(kind = 'football') {
  const src = ON[kind], g = round_(), U = { uR: { value: new THREE.Matrix3() }, uGap: { value: new THREE.Vector4(0, 1, 0, 9) }, uT: { value: 0 } }, a = mesh({ id: kind, geo: { ball: g } }, 'ball', U, litCar(src ? [VERT, src] : BALL, LOOK), {}, 0), obj = new THREE.Group(), M4 = new THREE.Matrix4(), N = [0, 0, 0]; obj.name = 'salad ball'; obj.add(a);
  return { kind: src ? kind : 'football', obj, set(b) { obj.visible = b.y > -10; obj.position.set(b.x, b.y, b.z); obj.quaternion.set(b.q[0], b.q[1], b.q[2], b.q[3]); U.uR.value.setFromMatrix4(M4.makeRotationFromQuaternion(obj.quaternion)); U.uT.value = performance.now() / 1000 % 600; if (obj.visible) { out(b.x, b.y, b.z, N); U.uGap.value.set(N[0], N[1], N[2], Math.max(0, room(b.x, b.y, b.z) - BOWL.BR)); } }, dispose() { if (obj.parent) obj.parent.remove(obj); a.material.dispose(); g.dispose(); } };
}
