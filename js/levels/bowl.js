// WHERE ROCKET LEAGUE'S DRIVEN (docs/salad.md): THE FOOD BOWL, the glass bowl by the estuary, and two more just its shape (js/levels/arenas.js has how they look):
// THE OYSTERFLEET's car park and WATERSIDE's field. Nothing's built here: every shape and the light on it was made ahead (tools/salad/bowl.mjs -> assets/salad
// shell.bin, what you drive on, and bowl.bin, oyster.bin, waterside.bin, what's round it; the pictures, tools/salad/atlas.py and arenas.py), and what you drive on
// was felt out of js/salad/sim.js's own room(), so what's seen is what's hit. Entering it is four small files put on the graphics chip, a piece a turn. No shadow lights.
//   ARENAS                           [{ id, name, pic }]: 'salad', 'oyster', 'waterside'; pic: a small picture of it
//   first(n)                         the one to start in: n, the room's option (any of them: the host says which once it's dealt), or without it whichever you had on last
//   buildBowl(scene, id)             a place for the game
//   bowl.prefetch(id)                the files, ahead (when the mode's card is opened, or an arena's picked)
//   bowl.arena                       the one that's up (null: none is)
//   await bowl.swap(id)              another in its place, behind a page that covers the lot: a piece a turn, the old one's shapes and pictures let go of first. Asked again on
//                                    the way: the last asked for wins. True if it's up. No signal: the old one stays
//   bowl.pads(m.pads)                the boost: an orb's there while its t is 0; a big one shows how long it's got to go
//   bowl.goal(side, x, y, z)         the net it's gone in goes off, in the colour of whoever scored (z says which end; without it `side`'s: side 0 scores at -z). Gone by the next kick-off
//   bowl.score(a, b, clock, names)   the scoreboards: seconds, or words; names: ['RON', 'TOM']
//   bowl.eye(camera.position)        where it's seen from, each time the camera's moved: what's in the way goes see-through
//   bowl.ring(x, y, z, on, path)     where the ball is: a ring on whatever's under it, and (given m.path) a mark where it'll come down
//   bowl.update(dt)  bowl.dispose()  (the room's update does the first)
import * as THREE from 'three';
import { NavGrid } from '../nav.js';
import { late, breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { BOWL, room as inside, out } from '../salad/sim.js';
import { PADS } from '../salad/data.js';
import { load, open, geometry, ready } from '../salad/packed.js';
import { write } from './dots.js';
import { looks } from './arenas.js';
import { AIR, SKYS, LU, light, moving, fixed, dropLight } from './bowlsky.js';
import { skyOf } from '../skyroll.js';
import { SAMPLERS } from '../sunlight.js';

const MADE = { ads: '0a88737f6c', shell: '4d25cba34a', salad: '4ee2b289bc', oyster: 'fef5733e54', waterside: '454a798141' };      // (tools/salad/bowl.mjs writes them: an arena's files go together)
const { W, L, H, GW, GH, GD, BR } = BOWL, HB = 4.02, FILES = { salad: ['bowl.bin', 'bowl.webp', 'grass.webp'], oyster: ['oyster.bin', 'oyster.webp', 'tarmac.webp'], waterside: ['waterside.bin', 'waterside.webp', 'turf.webp'] }, num = (v) => v.toFixed(3);
export const ARENAS = [['salad', 'THE FOOD BOWL'], ['oyster', 'THE OYSTERFLEET'], ['waterside', 'WATERSIDE']].map(([id, name]) => ({ id, name, pic: `./assets/salad/pic_${id}.webp?v=${MADE[id]}` }));      // (tools/salad/look.mjs pics)
export const SIDES = [0xff7a0a, 0x12a5ff];      // (side 0's orange and its half's +z; side 1's blue)
let S = null; const got = new Map(), off = () => S === null;      // (the files on their way or here, kept only till a place is made from them; the place that's up, or null)
const steps = []; const step = (k, f) => { const t = performance.now(), r = f(), ms = performance.now() - t; steps.push({ k, ms: +ms.toFixed(1) }); return r; };
const file = (f, v) => { let p = got.get(f); if (!p) { p = load(f, v); p.catch(() => { if (got.get(f) === p) got.delete(f); }); got.set(f, p); } return p; };
const files = (id, shell = true) => { const mine = new Set(['shell.bin', 'ads.webp', ...FILES[id]]); for (const f of got.keys()) if (!mine.has(f)) got.delete(f); return Promise.all([shell ? file('shell.bin', MADE.shell) : null, ...FILES[id].map(f => file(f, MADE[id])), ready(), shell ? file('ads.webp', MADE.ads) : null]); };      // (one arena's at a time)

// ---------------------------------------------------------------- the shaders
const NOISE = `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const OUT = `
    #ifdef HAZE
    gl_FragColor.rgb = haze(gl_FragColor.rgb, vP);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const LINE = `
  float mark(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }      // (a line, as much of the pixel as it covers)
  float bars(float q, float w) { float f = max(fwidth(q), 1e-4), a = q - 0.5 * f, b = q + 0.5 * f; return clamp((floor(b) * w + min(fract(b), w) - floor(a) * w - min(fract(a), w)) / f, 0.0, 1.0); }
`;
const HALF = `uniform vec3 uOr, uBl; vec3 half2(float z, float soft) { return mix(uBl, uOr, smoothstep(-soft, soft, z)); }\n`;
// a goal going off at an end: how much light there is here (x: all of it, 0 up; y: how white hot), and how the net's shaking (uBurst: x, y, seconds since, 0 to 1 how much; one an end)
const BURST = `
  uniform vec4 uBurst[2];
  vec3 burst(vec3 p, float e) { vec4 s = e > 0.0 ? uBurst[1] : uBurst[0]; if (s.w <= 0.0) return vec3(0.0); vec3 d = p - vec3(s.xy, e * ${num(L + GD - 0.25)}); float t = s.z, r = length(d), a = atan(d.y, d.x + d.z * 0.7), R = 17.0 * (1.0 - exp(-t * 2.6)), R2 = 17.0 * (1.0 - exp(-max(0.0, t - 0.22) * 2.0));
    float ring = exp(-pow((r - R) / (0.40 + 0.9 * t), 2.0)) * exp(-t * 1.3) + 0.6 * exp(-pow((r - R2) / (0.35 + 0.8 * t), 2.0)) * exp(-t * 1.5) * step(0.22, t), n = vn(vec2(a * 3.0 + 9.0, t * 1.5));
    float rays = pow(0.5 + 0.5 * cos(a * 11.0 + n * 5.0), 5.0) * smoothstep(R + 0.5, R * 0.35, r) * exp(-t * 1.7) * smoothstep(0.4, 1.6, r), core = exp(-r * r * 0.16 / (1.0 + t * 2.0)) * exp(-t * 2.4) * 2.4;
    vec3 q = p * 3.0 + 0.5, w = floor(q); float bits = step(0.93, h2(w.xy + w.z * 17.0 + floor(t * 11.0) * 7.0)) * smoothstep(0.46, 0.22, length(q - w - 0.5)) * smoothstep(R + 1.0, R - 3.0, r) * exp(-t * 0.8), left = exp(-r * 0.075) * (0.46 + 0.16 * cos(t * 7.5)) * smoothstep(R + 0.6, R - 0.6, r);      // (and it's lit up for a bit after)
    return vec3(ring * 1.25 + rays * 1.5 + core * 0.7 + bits * 1.4 + left, ring * 0.22 + core * 0.75 + bits * 0.35, sin(r * 1.9 - t * 15.0) * exp(-t * 2.0) * exp(-r * 0.10) * smoothstep(R + 1.0, R - 1.0, r)) * s.w; }
`;
// lamps: a pool of light in front of each pair of posts, and one in the middle. And the wet: what's soaked goes darker, and holds the sky and every lamp upside down; rings where drops land
const POOLS = `
  vec3 pools(vec2 p) { vec2 a = abs(p) - vec2(24.0, 27.0); return vec3(1.0, 0.92, 0.78) * uWx.w * (0.50 * exp(-dot(a, a) / 230.0) + 0.16 * exp(-dot(p, p) / 300.0)); }
  float drops(vec2 p, float t) { float o = 0.0; for (int i = 0; i < 2; i++) { vec2 q = p * (1.5 + float(i) * 0.7) + float(i) * 3.7, c = floor(q); float h = h2(c + float(i) * 9.0), u = fract(t * (0.9 + 0.5 * h) + h * 7.0); vec2 e = fract(q) - 0.5 - (vec2(h, h2(c + 4.0)) - 0.5) * 0.5; float r = length(e); o += smoothstep(0.06, 0.0, abs(r - u * 0.42)) * (1.0 - u) * step(h, 0.8); } return o; }
  vec3 soaked(vec3 col, vec2 p, vec3 V, float lum, float low, float shine) { float w = uWx.x; if (w < 0.01) return col; float pud = smoothstep(0.53, 0.60, low) * w, close = smoothstep(26.0, 6.0, length(cameraPosition.xz - p)), ring = uWx.y > 0.0 && close > 0.0 ? drops(p, uRT) * close * uWx.y : 0.0; vec3 n = normalize(vec3((lum - 0.9) * 0.05 * (1.0 - pud) + ring * 0.10, 1.0, (fract(lum * 7.0) - 0.5) * 0.05 * (1.0 - pud) + ring * 0.08)), R = reflect(-V, n); float fre = 0.05 + 0.95 * pow(1.0 - max(V.y, 0.0), 4.0), wet = mix(shine * w, 1.0, pud);
    vec3 g = air(R) * fre * wet; if (uWx.w > 0.5) for (int i = 0; i < 4; i++) { vec3 L = normalize(vec3(i < 2 ? 47.0 : -47.0, 21.0, (i == 0 || i == 2) ? 50.0 : -50.0) - vec3(p.x, 0.0, p.y)); vec3 e = R - L; g += vec3(1.0, 0.90, 0.72) * uWx.w * wet * (0.5 * wet * exp(-dot(e * vec3(13.0, 2.6, 13.0), e * vec3(13.0, 2.6, 13.0))) + 2.0 * pud * exp(-dot(e, e) * 260.0)); }      // (each of the four corner lamps, drawn out long towards you)
    return col * (1.0 - (0.28 + 0.25 * pud) * w) + g + ring * 0.05 * (uHor + uWx.w * 0.4); }
`.replace('vec3 pools', 'uniform float uRT; vec3 pools');
// the far things in this sky's light (bright: how much they were painted down), and the water
const FAR = `
  vec3 far(vec3 c, vec3 d, bool water, vec3 p, float t, float bright) { vec3 L = uUp + uSun * 0.28; if (water) { float q = vn(vec2(p.x * 0.12 + t * 0.25, p.z * 0.3)) + 0.5 * vn(p.xz * vec2(0.3, 0.7) - t * 0.4); vec3 R = normalize(vec3(d.x, abs(d.y) + 0.06 * q, d.z)); return mix(uHor, uZen, smoothstep(0.0, 0.5, R.y)) * (0.55 + 0.4 * q) + uSun * 0.35 * (1.0 - step(0.99, uWx.w)) * pow(max(0.0, dot(R, uSunD)), 24.0) * q; }
    return mix(c * L * bright, mix(uHor, uHz, 0.5), clamp(0.22 + uWx.z * 60.0, 0.0, 0.86)); }
`;
// what's in the air round you: rain, falling; on a warm evening bits of dust and seed, hanging. One draw. Each has its own place in a box that goes along with the camera
const BITS = [`attribute vec4 aR; uniform vec4 uWx; uniform vec3 uSun; uniform float uT, uRT; varying vec2 vQ; varying float vA; void main() { bool wet = uWx.y > 0.01; vec3 box = wet ? vec3(26.0, 15.0, 26.0) : vec3(20.0, 8.0, 20.0), v = wet ? vec3(-1.5, -15.0 - 5.0 * aR.w, 0.7) : vec3(0.16 * sin(aR.w * 40.0), -0.05 + 0.08 * sin(aR.w * 90.0), 0.14), q = aR.xyz * box + v * uT + (wet ? vec3(0.0) : 0.25 * vec3(sin(uT * 0.7 + aR.w * 50.0), sin(uT * 0.9 + aR.w * 70.0), cos(uT * 0.6 + aR.w * 30.0))); vec3 f = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), m = cameraPosition + f * box * 0.38, p = m + mod(q - m, box) - box * 0.5;
    vec3 e = cameraPosition - p; float d = length(e); vec3 al = wet ? normalize(v) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), ac = normalize(cross(al, e)); float l = wet ? 0.34 + 0.2 * aR.w : 0.016, r = wet ? 0.0055 + d * 0.0006 : 0.016; p += al * position.y * l + ac * position.x * r; vQ = position.xy; vA = smoothstep(1.2, 3.0, d) * smoothstep(box.x * 0.55, box.x * 0.3, d) * step(0.03, p.y) * (wet ? step(aR.w, 0.25 + uWx.y * 0.75) * 0.24 : 0.55 * (0.5 + 0.5 * sin(uT * 1.7 + aR.w * 80.0))); bool on = wet || (uSun.r > 2.0 && aR.w < 0.35); gl_Position = on && vA > 0.005 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  `uniform vec3 uHor, uUp, uSun; uniform vec4 uWx; varying vec2 vQ; varying float vA; void main() { float a = uWx.y > 0.01 ? (1.0 - vQ.x * vQ.x) * (1.0 - vQ.y * vQ.y) : pow(max(0.0, 1.0 - length(vQ)), 1.5); vec3 c = uWx.y > 0.01 ? uHor * 0.5 + uUp * 0.45 + uWx.w * 0.35 : uSun * 0.5; gl_FragColor = vec4(c * a * vA, a * vA * (uWx.y > 0.01 ? 0.5 : 0.0));` + OUT];
const SH = { bits: BITS,
  // the pitch: grass, stripes, lines, each half its side's
  pitch: [`attribute vec4 aE; varying vec3 vP; varying float vE; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vE = aE.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + BURST + AIR + POOLS + `uniform sampler2D uGrass; varying vec3 vP; varying float vE;
  void main() { vec2 p = vP.xz, a = abs(p), f = max(fwidth(p), 1e-4); vec3 t = texture2D(uGrass, p / 2.6).rgb, t2 = texture2D(uGrass, vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 9.7).rgb; float close = smoothstep(11.0, 2.0, length(cameraPosition - vP)), lum = dot(t, vec3(0.3, 0.6, 0.1)) * 3.2, fine = close > 0.0 ? dot(texture2D(uGrass, vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) / 0.86).rgb, vec3(0.3, 0.6, 0.1)) * 3.2 : 0.82; lum = mix(lum, lum * 0.45 + fine * 0.62, close * 0.8); float big = vn(p * 0.16 + 7.0);
    float st = fract(p.y / 10.24 + 0.25), sw = fwidth(p.y) / 10.24 + 0.004, band = smoothstep(0.5 - sw, 0.5 + sw, st) - smoothstep(1.0 - sw, 1.0, st) + smoothstep(sw, 0.0, st) * 0.0; vec3 side = half2(p.y, 0.05);
    vec3 c = mix(vec3(0.056, 0.215, 0.036), vec3(0.090, 0.305, 0.056), band) * (0.55 + 0.45 * lum) * (0.75 + 0.8 * t2.g) * (0.85 + 0.3 * big);
    c = mix(c, side * (0.25 + 0.55 * lum) * 0.62, 0.10 + 0.08 * band + 0.34 * smoothstep(24.0, 51.0, a.y));
    float r = length(p), fr = dot(a, f) / max(r, 0.01), fc = max(f.x, f.y), lw = 0.12 + (fine - 0.8) * 0.055 * close, bx = 17.5, bz = ${num(L)} - 11.5;      // (painted on blades, not on a table: up close its edge is as rough as they are)
   
    float l = max(mark(a.y, lw, f.y), max(mark(abs(r - 10.0), lw, fr), mark(r, 0.4, fr)));
    l = max(l, max(mark(abs(a.y - bz), lw, f.y) * step(a.x, bx + lw), mark(abs(a.x - bx), lw, f.x) * step(bz - lw, a.y))); float rb = length(vec2(p.x, a.y - bz - 1.6)), fb = dot(vec2(a.x, abs(a.y - bz - 1.6)), f) / max(rb, 0.01); l = max(l, mark(abs(rb - 7.0), lw, fb) * step(a.y, bz));
    float gl = mark(abs(a.y - ${num(L)}), 0.16, f.y) * step(a.x, ${num(GW)});
    c = mix(c, vec3(0.78, 0.82, 0.76), l * (0.86 + 0.2 * (lum - 0.8))); float sh = shade(vP, vec3(0.0, 1.0, 0.0)); vec3 col = c * (1.16 - 0.14 * smoothstep(14.0, 60.0, r)) * (lit(vec3(0.0, 1.0, 0.0), sh, 1.0) + pools(p));
    vec3 V = normalize(cameraPosition - vP); col += uHor * 0.16 * pow(1.0 - max(V.y, 0.0), 5.0) * lum; col += c * uSun * 0.5 * pow(max(0.0, dot(-V, uSunD)), 3.0) * sh;      // (and blades with the sun behind them)
    col = soaked(col, p, V, lum, big * 0.6 + 0.4 * t2.g * 2.0, 0.35);
    if (a.y > ${num(L)}) { col = mix(col * 0.5, side * 0.35, 0.45); } col = mix(col, side * 2.2 + 0.3, gl);
    if (a.y > ${num(L - 12)}) { vec3 k = burst(vP, sign(p.y)) * smoothstep(${num(L - 12)}, ${num(L - 5)}, a.y); if (k.x > 0.0) col = col * (1.0 - 0.94 * smoothstep(0.0, 0.32, k.x)) + ((p.y > 0.0 ? uBl : uOr) * k.x * 1.7 + vec3(1.0, 0.95, 0.86) * k.y * 0.5) * (0.35 + 0.8 * lum); }
    gl_FragColor = vec4(col, 1.0);` + OUT],

  // where the wall starts: the bright strip, then a white curve with the boards printed on it
  base: [`attribute vec3 aN; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN; vW = aW * vec2(uLen, 32.0); gl_Position = projectionMatrix * viewMatrix * w; }`.replace('attribute vec3 aN', 'uniform float uLen; attribute vec3 aN'),
  NOISE + LINE + HALF + AIR + `uniform sampler2D uBoard; uniform float uLen, uT, uAds; uniform vec3 uEye; varying vec3 vP, vN; varying vec2 vW;
  void main() { float h = vW.y, s = vW.x, fh = max(fwidth(h), 1e-4); vec3 side = half2(vP.z, 0.05), N = normalize(vN), V = normalize(cameraPosition - vP);
    bool open = abs(vP.z) > ${num(L - 1.6)} && abs(vP.x) < ${num(GW + 3.2)} && h > 0.60; if (open && h < ${num(HB - 0.2)} && abs(abs(vP.x) - ${num(GW + 3.14)}) > 0.07) discard;      // (nothing in front of the knife and fork a goal stands between)
    vec3 c = mix(vec3(0.72, 0.76, 0.74), side, 0.16) * (0.5 + 0.34 * N.y + 0.12 * vP.y / 2.56);
    float wd = uAds - 0.44, hf = uLen * 0.5, t = mod(s, hf), q = t < hf * 0.5 ? t / wd : 14.0 - (hf - t) / wd, i = floor(q) + 14.0 * floor(s / hf), u = fract(q) * wd / 10.0 - (wd / 10.0 - 1.0) * 0.5, v = (h - 1.14) / 2.5;      // (seven boards from the middle of a side to a post, and none of them cut off by it)
    vec2 du = vec2(dFdx(s) / 10.0, dFdx(h) / 2.5), dv = vec2(dFdy(s) / 10.0, dFdy(h) / 2.5);
    if (!open && u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) { float k = mod(i * 5.0, 16.0); vec2 at = vec2(mod(k, 2.0), floor(k * 0.5)), sz = vec2(0.5, 0.125); vec2 uv = (at + vec2(0.004 + 0.992 * u, 0.012 + 0.976 * (1.0 - v))) * sz; c = textureGrad(uBoard, uv, du * sz * vec2(1.0, 1.0), vec2(dv.x, -dv.y) * sz).rgb * (0.62 + 0.3 * N.y + 0.14 * vP.y / 2.56) * 0.98; }
    c *= lit(N, shade(vP, N), 1.0) * 0.95 + uWx.w * 0.25; float strip = smoothstep(0.0 - fh, 0.0, h - 0.08) * smoothstep(fh, 0.0, h - 0.56), edge = mark(abs(h - ${num(HB - 0.09)}), 0.08, fh); c = mix(c, side * 2.3 + 0.35, strip); c = mix(c, side * 1.5 + 0.1, edge); c = mix(c, c * 0.5, smoothstep(0.10, 0.0, h));
    float fre = pow(1.0 - max(0.0, dot(N, V)), 4.0); c += (uHor * 0.3 + side * 0.1) * fre;
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // the glass: ribs, faint lines so you can tell where it is, and a shine. Near the camera it isn't there
  glass: [`uniform float uLen; attribute vec3 aN; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN; vW = aW * vec2(uLen, 32.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + AIR + `uniform float uLen, uRibs, uCut; varying vec3 vP, vN; varying vec2 vW;
  void main() { float roof = step(28.0, vW.y), h = vW.y, far = length(cameraPosition - vP); vec3 N = normalize(vN), V = (cameraPosition - vP) / max(far, 1e-3), R = reflect(-V, N), side = half2(vP.z, 6.0);
    float q = vW.x / uLen * uRibs, wd = uRibs / uLen, rib = (1.0 - roof) * mark(abs(fract(q) - 0.5) / wd, 0.16, max(fwidth(q) / wd, 1e-4)), hoop = (1.0 - roof) * mark(abs(h - 11.2), 0.11, max(fwidth(h), 1e-4)); vec2 g = vP.xz / 10.24; float beam = roof * max(bars(g.x + 0.51, 0.02), bars(g.y + 0.51, 0.02));
    vec2 c = roof > 0.5 ? vP.xz : vec2(vW.x, h); float fine = max(bars(c.x * 0.5 + 0.49, 0.02), bars(c.y * 0.5 + 0.49, 0.02)) * smoothstep(40.0, 6.0, far);
    float fre = 0.03 + 0.6 * pow(1.0 - max(0.0, dot(N, V)), 4.0), sheen = smoothstep(0.72, 0.98, sin(R.x * 3.1 + R.y * 5.0 + R.z * 2.2)) * 0.05; vec3 env = air(R) * 0.22;
    vec3 col = env * fre + (uHor * 0.5 + 0.06) * sheen + uUp * 0.02; float a = fre * 0.55 + sheen * 0.5 + 0.05;
    float up = (1.0 - roof) * smoothstep(8.2, ${num(HB)}, h); col += side * up * 0.22; a += up * 0.10; float ln = fine * 0.16; col += (uUp * 0.9 + 0.08) * ln; a += ln;
    if (abs(vP.z) > ${num(L - 0.05)} && abs(vP.x) < 7.7 && abs(h - ${num(HB + 11.4 - BOWL.R)}) < 3.9) rib = hoop = 0.0;      // (not across the scoreboard)
    if (abs(vP.z) > ${num(L - 0.05)} && abs(vP.x) < ${num(GW + 3.3)} && h < 14.5) { rib = hoop = 0.0; }      // (nor the knife and fork)
    float fr = max(max(rib, hoop), beam); vec3 fc = mix(vec3(0.62, 0.70, 0.72), side, 0.25) * (0.5 * (uUp + uSun * 0.35) + 0.25 * fre); col = mix(col, fc, fr * 0.92); a = mix(a, 1.0, fr * mix(0.92, 0.5, roof));
    float near = smoothstep(1.2, 5.0, far) * (1.0 - 0.6 * uCut * smoothstep(14.0, 3.0, far)); gl_FragColor = vec4(col * near, a * near);` + OUT],

  goals: [`attribute vec4 aN, aK; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vU; varying float vE, vF; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN.xyz; vE = sign(aN.w); vU = aW * 24.0; vF = aK.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + BURST + AIR + `uniform float uT; varying vec3 vP, vN; varying vec2 vU; varying float vE, vF;
  void main() { vec3 side = vE > 0.0 ? uOr : uBl, won = vE > 0.0 ? uBl : uOr, k = burst(vP, vE); vec2 q = vU / 0.55 + k.z * vec2(0.55, 0.75); float net = max(bars(q.x + 0.05, 0.13), bars(q.y + 0.05, 0.13)), deep = clamp((abs(vP.z) - ${num(L)}) / ${num(GD)}, 0.0, 1.0);
    vec3 c = side * (0.05 + 0.10 * (1.0 - deep)); float d = length(vec2(vP.x * 0.6, vP.y - 2.6)); c += side * 0.22 * exp(-d * d * 0.09) * (vF < 0.5 ? 1.0 : 0.5); c = mix(c, side * (0.75 + 0.55 * (1.0 - deep)) + 0.05, net * 0.85); c += side * 1.6 * smoothstep(0.35, 0.0, abs(vP.z) - ${num(L)});
    if (k.x > 0.0) c = mix(c, won * 0.05, smoothstep(0.0, 0.22, k.x)) + won * k.x * (0.34 + 2.3 * net) + vec3(1.0, 0.95, 0.86) * k.y * (0.55 + 1.3 * net);      // (in the colour of whoever's put it there)
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // everything outside the glass. (Between the camera and the bowl, when it's got out there: not drawn)
  world: [`uniform float uGone, uT; uniform vec2 uHop; uniform vec3 uEye; attribute vec4 aC, aM; attribute vec3 aN; attribute vec2 aU; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU; void main() { vec4 w = modelMatrix * vec4(position, 1.0); if (aM.y > 0.02) { float k = w.z > 0.0 ? uHop.x : uHop.y; float u = fract(uT * (0.11 + 0.09 * aM.y) + aM.y * 40.0) * (5.2 + 3.0 * aM.y); w.y += (u < 1.0 ? abs(sin(u * 6.2832)) * (0.15 - 0.08 * u) * (1.0 - k) : 0.0) + abs(sin(uT * (4.7 + 2.0 * aM.y) + aM.y * 40.0)) * 1.4 * k; } vP = w.xyz; vN = aN; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = aM; vU = aU; gl_Position = projectionMatrix * viewMatrix * w; }`,      // (aM.y: somebody watching, and their own beat; uHop: how pleased each end is)
  AIR + `uniform sampler2D uAtlas; uniform float uGone; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU;
  void main() { if (uGone > 0.0 && vP.y > -2.9 && distance(cameraPosition, vP) < uGone) discard; vec3 b = vC.rgb; if (vM.w > 0.2) b *= texture2D(uAtlas, vU).rgb; vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Hh = normalize(uSunD + V); float sh = shade(vP, N), glim = mix(0.35, 1.0, uWx.w);
    vec3 li = lit(N, sh * smoothstep(0.1, 0.5, vC.a), vC.a) + vec3(0.56, 0.54, 0.50) * (0.25 + 0.5 * uWx.w) * max(0.0, -N.x * sign(vP.x) * 0.5 - N.z * sign(vP.z) * 0.3) * vC.a, c = b * li + pow(max(0.0, dot(N, Hh)), 8.0 + 90.0 * vM.x) * vM.x * vM.x * uSun * 0.7 * sh * vC.a; c += b * vec3(1.0, 0.95, 0.85) * uSun * 0.16 * pow(max(0.0, dot(-V, uSunD)), 2.0) * max(0.0, -dot(N, uSunD)) * vC.a; c *= 1.0 - 0.18 * uWx.x; c += air(reflect(-V, N)) * (0.04 + 0.3 * uWx.x * max(0.0, N.y)) * pow(1.0 - max(0.0, dot(N, V)), 3.0) * vC.a; if (vM.x > 0.99) { vec3 R = reflect(-V, N); vec3 up = air(vec3(R.x, abs(R.y) + 0.05, R.z)); up = mix(vec3(dot(up, vec3(0.3, 0.6, 0.1))), up, 0.25); up = max(up, vec3(0.46, 0.49, 0.55)); float w = sin((vP.x + vP.y * 0.8) * 1.15 + R.x * 4.0), q = R.y + 0.34 * w; vec3 e = up * mix(0.34, 1.35, smoothstep(-0.55, 0.45, q)); e = mix(e, up * 0.16, 0.8 * smoothstep(0.55, 0.95, abs(N.x)) * (1.0 - smoothstep(0.6, 1.0, N.y))); c = b * e * (0.45 + 0.55 * vC.a) + b * li * 0.10 + pow(max(0.0, dot(N, Hh)), 60.0) * uSun * 1.2 * sh; }      // (silver)
    gl_FragColor = vec4(mix(c, b * 2.0 * glim, vM.z), 1.0);` + OUT],

  // everybody watching (tools/salad/folk.mjs): each sort of person once, stood wherever aI says (x, y, z, which way) in their own colours. aJ: how big, their own beat (0: not bothered), which side; aN.w: how far that bit
  // of arm goes up at a goal, about the shoulder. They shift about, hop now and then, and when it goes in their lot jump with their arms up
  folk: [`uniform float uT, uLift; uniform vec2 uHop; uniform vec3 uOr, uBl; attribute vec4 aN, aC, aM, aI; attribute vec3 aJ, aA, aB, aD, aE; varying vec4 vC; varying vec3 vP, vN; varying vec2 vM;
  void main() { float k = (aI.z > 0.0 ? uHop.x : uHop.y) * step(0.05, aJ.y), b = aJ.y * 40.0, sl = floor(aM.y * 6.375 + 0.5); k = smoothstep(0.0, 1.0, k * 1.5 - 0.5 * fract(b * 0.37)); vec3 p = position, n = aN.xyz; float an = -aN.w * k * (2.55 + 0.22 * sin(uT * 9.0 + b)), c = cos(an), s = sin(an);
    if (aN.w > 0.01) { p.yz -= vec2(1.385, 0.0); p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z) + vec2(1.385, 0.0); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); }
    float up = max(0.0, p.y - 0.9); p.x += up * 0.045 * sin(uT * (0.7 + 0.5 * aJ.y) + b); p.z += up * 0.03 * sin(uT * (0.9 + 0.3 * aJ.y) + b * 1.7); float u = fract(uT * (0.05 + 0.05 * aJ.y) + b) * (8.0 + 6.0 * aJ.y); p.y += uLift * ((u < 1.0 ? abs(sin(u * 6.2832)) * (0.07 - 0.04 * u) * (1.0 - k) * step(0.05, aJ.y) : 0.0) + abs(sin(uT * (4.7 + 2.0 * aJ.y) + b)) * 0.36 * k);
    c = cos(aI.w); s = sin(aI.w); p *= aJ.x; vec4 w = vec4(c * p.x + s * p.z + aI.x, p.y + aI.y, c * p.z - s * p.x + aI.z, 1.0); vP = w.xyz; vN = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x);
    vec3 o = aC.rgb * aC.rgb; vC = vec4(sl < 0.5 ? o : o * (sl < 1.5 ? aA : sl < 2.5 ? aB : sl < 3.5 ? aD : sl < 4.5 ? aE : mix(uOr, uBl, aJ.z)), aC.a); vM = aM.xz; gl_Position = projectionMatrix * viewMatrix * w; }`.replaceAll('position, n', 'position * uSize, n').replace('uniform float uT, uLift;', 'uniform float uT, uLift, uSize;'),
  AIR + `uniform float uGone; varying vec4 vC; varying vec3 vP, vN; varying vec2 vM;
  void main() { if (uGone > 0.0 && distance(cameraPosition, vP) < uGone) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Hh = normalize(uSunD + V); float sh = shade(vP, N), AO = vC.a; vec3 li = lit(N, sh, AO) + vec3(1.0, 0.92, 0.80) * (0.06 + 0.5 * uWx.w) * max(0.0, -N.x * sign(vP.x) * 0.5 - N.z * sign(vP.z) * 0.4) * AO;
    vec3 c = vC.rgb * li * (1.0 - 0.15 * uWx.x) + pow(max(0.0, dot(N, Hh)), 8.0 + 60.0 * vM.x) * vM.x * vM.x * uSun * 0.5 * sh + uHor * (0.05 + 0.10 * uWx.x) * pow(1.0 - max(0.0, dot(N, V)), 3.0) * AO; gl_FragColor = vec4(mix(c, vC.rgb * 2.0, vM.y), 1.0);` + OUT],

  // the boost, orange orbs: aP: x, z, how much of it's there (below 0: gone, and how far it's got with coming back, 0 to -1), its own beat. A big one that's gone is a dull little ember, growing
  pad: [`uniform float uT, uSize, uLift; attribute vec4 aP; attribute vec3 aN; varying vec3 vP, vN, vO; varying float vK; void main() { float back = max(0.0, -aP.z), k = aP.z > 0.01 ? aP.z : back > 0.0 ? 0.20 + 0.42 * back : 0.0; vec3 p = position * uSize * k; vO = aN; vN = aN; vK = aP.z > 0.01 ? 1.0 : 0.0; vec4 w = vec4(p + vec3(aP.x, uLift * mix(0.55, 1.0, min(1.0, k)) + 0.09 * sin(uT * 2.2 + aP.w * 3.0) * vK, aP.y), 1.0); vP = w.xyz; gl_Position = k > 0.01 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }`,
  NOISE + AIR + `uniform float uT; varying vec3 vP, vN, vO; varying float vK;
  void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float d = max(0.0, dot(N, V)), fre = 1.0 - d, sw = vn(vO.xy * 2.6 + vec2(uT * 0.9, vO.z * 2.2 - uT * 0.5)), sh = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(-0.35, 0.75, 0.25)))), 40.0);
    vec3 hot = mix(vec3(1.0, 0.13, 0.0), vec3(1.25, 0.30, 0.012), smoothstep(0.35, 1.0, d * (0.72 + 0.5 * sw))); hot = mix(hot, vec3(0.72, 0.05, 0.0), smoothstep(0.45, 0.95, fre)) + sh * 0.7;
    vec3 cold = vec3(0.20, 0.075, 0.03) * (0.5 + 0.5 * N.y) * (uUp + uWx.w * 0.3) + vec3(0.42, 0.10, 0.01) * fre * fre; gl_FragColor = vec4(mix(cold, hot, vK), 1.0);` + OUT],
  // and the ring each floats over. aP as above; aQ: how big, 1 for a big one's. While a big one's gone its ring fills up again, all the way round, like a clock: when it's full, it's back
  disc: [`uniform float uT; attribute vec4 aP; attribute vec2 aQ; varying vec2 vQ; varying vec4 vK; void main() { vQ = position.xz; vK = vec4(max(0.0, aP.z), aQ.y, aP.w, max(0.0, -aP.z)); vec3 p = vec3(aP.x + position.x * aQ.x, 0.02, aP.y + position.z * aQ.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  LINE + `uniform float uT; varying vec2 vQ; varying vec4 vK; void main() { float r = length(vQ), f = max(fwidth(r), 1e-4), a = atan(vQ.x, -vQ.y) / 6.2832, k = vK.x; if (r > 1.0) discard; vec3 g = vec3(0.72, 0.13, 0.0); if (a < 0.0) a += 1.0;
    float rim = mark(abs(r - 0.74), 0.055, f), out2 = mark(abs(r - 0.9), 0.022, f) * vK.y, fill = smoothstep(0.74, 0.0, r), glow = smoothstep(1.0, 0.7, r) * smoothstep(0.3, 0.74, r), p = 0.8 + 0.2 * sin(uT * 3.0 + vK.z), gone = (1.0 - k) * vK.y, t = vK.w, band = mark(abs(r - 0.76), 0.12, f) * gone, on = band * step(a, t) * step(0.001, t), soon = smoothstep(0.8, 1.0, t) * (0.5 + 0.5 * sin(uT * 14.0));
    vec3 c = g * (rim * mix(0.25, 1.9, k) * (1.0 - gone) + out2 * mix(0.15, 1.3, k) + glow * 0.35 * k * p + fill * fill * 0.5 * k) + vec3(0.05, 0.045, 0.04) * band + (vec3(0.98, 0.15, 0.0) + soon * vec3(0.9, 0.5, 0.2)) * on; float al = rim * mix(0.5, 1.0, k) * (1.0 - gone) + out2 * 0.6 + (glow * 0.25 + 0.34 * step(r, 0.74)) * mix(0.55, 1.0, k) + band * 0.75 + on; gl_FragColor = vec4(c, clamp(al, 0.0, 1.0));` + OUT],

  // where the ball is (aR.y 0) and where it's coming down (1). Its corners are put on the floor each frame: ring()
  mark: [`attribute vec3 aR; uniform vec4 uRing; varying vec3 vR; void main() { vR = aR; float on = aR.z > 0.5 ? uRing.y : uRing.x; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); p.z -= 0.0006 * p.w; gl_Position = on > 0.01 ? p : vec4(2.0, 2.0, 2.0, 1.0); }`,
  LINE + `uniform vec4 uRing; uniform float uT; varying vec3 vR; void main() { float r = length(vR.xy), f = max(fwidth(r), 1e-4), a = atan(vR.y, vR.x); vec3 c; float al;
    if (vR.z < 0.5) { float k = uRing.z, rim = mark(abs(r - 0.78), 0.05, f), sh = smoothstep(0.8, 0.1, r); c = vec3(1.0, 0.93, 0.86) * rim * 1.5; al = (rim * 0.9 + sh * 0.5 * (1.0 - 0.7 * k)) * uRing.x; c *= uRing.x; }
    else { float w = uRing.w, R = 0.6 + 0.34 * w, sh = smoothstep(R, R * 0.35, r) * (0.68 - 0.3 * w), rim = mark(abs(r - R), 0.022, f) * 0.45; c = vec3(1.0) * rim * uRing.y; al = min(1.0, sh + rim) * uRing.y; }      // (a shadow the size of the ball, the owner's pick: bigger and fainter the longer it'll be. It was a red target)
    if (al < 0.004) discard; gl_FragColor = vec4(c, al);` + OUT],

  // the far things: always behind everything, however far the camera sees (js/levels/cage.js's, between its night and its dusk)
  sky: [`attribute vec4 aC, aD; varying vec3 vC, vP; varying vec2 vK; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = aD.rgb * aD.rgb; vK = vec2(aC.a, aD.a); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.9999; }`,
  NOISE + AIR + SKYS + FAR + `uniform float uT; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec3 d = normalize(vP); gl_FragColor = vec4(vK.x > 0.2 && vK.x < 0.5 ? sky(d, uT) : far(vC, d, vK.x > 0.5, vP, uT, 1.6), 1.0);` + OUT],
  glow: [`attribute vec4 aC, aQ; attribute vec2 aS; uniform float uT, uDusk; uniform vec4 uWx, uCd; varying vec2 vQ; varying vec3 vC;
  void main() { float k = floor(aC.a * 255.0 + 0.5), a = 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vec2 s = aS * 128.0; float h = position.x * 0.01 + position.z * 0.02;
    if (k > 4.5 && k < 5.5) { a = 0.8 + 0.2 * sin(uT * 9.0) * sin(uT * 5.3); s *= 0.92 + 0.12 * sin(uT * 7.0); } else if (k > 5.5 && k < 6.5) a = (1.0 - uDusk) * (0.75 + 0.25 * sin(uT * 2.0 + h)); else if (k > 6.5 && k < 7.5) a = 0.62 + 0.38 * sin(uT * 1.7 + h); else if (k > 7.5) a = 0.25 + 0.75 * step(0.0, sin(uT * 2.2 + h));
    a *= uWx.w * uWx.w; if (length(position.xz) > 90.0 && position.y > 90.0 || length(position) > 260.0 && position.y > 60.0) a *= uCd.a; s *= 1.0 + 0.5 * smoothstep(0.0025, 0.008, uWx.z); vC = aC.rgb * aC.rgb * a; vQ = aQ.xy; m.xy += aQ.xy * s; gl_Position = projectionMatrix * m; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9998); if (a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec3 vC; void main() { float d = min(1.0, length(vQ)), a = 1.0 - d; gl_FragColor = vec4(vC * (a * a * 0.5 + pow(a, 7.0) * 2.6), 1.0);` + OUT],
  board: [`varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  `uniform sampler2D uDots; uniform float uOff; varying vec2 vU; void main() { vec2 q = vec2(vU.x, 1.0 - vU.y) * vec2(64.0, 32.0), c = (floor(q) + 0.5) / vec2(64.0, 32.0); float f = max(fwidth(q.x), fwidth(q.y)), r = length(fract(q) - 0.5), near = smoothstep(0.44 + f * 0.5, 0.36 - f * 0.5, r);
    float on = mix(texture2D(uDots, c).r * near, texture2D(uDots, q / vec2(64.0, 32.0)).r * 0.75, smoothstep(0.35, 0.9, f)); gl_FragColor = vec4(vec3(0.010, 0.012, 0.018) + vec3(0.02) * near * (1.0 - smoothstep(0.35, 0.9, f)) + vec3(2.2, 1.0, 0.16) * on * (1.0 - uOff), 1.0);` + OUT],
};

// how each arena looks: its own shaders where it has them (any it hasn't are THE FOOD BOWL's), its light, what they're told (u)
const LOOKS = { salad: { name: 'The Food Bowl', sh: {}, u: {}, bg: 0x0a0c1a }, ...looks({ NOISE, LINE, HALF, BURST, OUT, num, SH, HB, POOLS, FAR }) };
const known = (id) => (LOOKS[id] ? id : 'salad'), CLEAR = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, LIGHT = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };      // (CLEAR: how bright and how solid are told apart)
const picture = (im, wrap) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = 8; t.needsUpdate = true; return t; };
const mat = (T, k, o = {}, more = {}) => { const [vertexShader, fragmentShader] = T.look.sh[k] || SH[k], uniforms = { ...more }; for (const u in T.U) if ((vertexShader + fragmentShader).includes(u)) uniforms[u] = T.U[u]; const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader: (['pitch', 'base', 'world', 'goals', 'folk', 'pad', 'board'].includes(k) && fragmentShader.includes('vec3 haze(') ? '#define HAZE\n' : '') + fragmentShader, uniforms, ...o }); m.name = 'bowl ' + k; return m; };
// (the shape itself, whatever memory.js has done with our copy of it: js/memory.js dispose leaves a level's alone once that's gone)
const letGo = (m) => { const d = THREE.BufferGeometry.prototype.dispose; m.removeFromParent(); (d.__orig || d).call(m.geometry); m.material.dispose(); }, letPic = (t) => { if (!t) return; t.dispose(); const im = t.image; if (im && im.close) im.close(); };
function mesh(T, k, g, o, order = 0, scale = 1, more, name = k) { const m = new THREE.Mesh(g, mat(T, k, o, more)); m.name = 'bowl ' + name; m.renderOrder = order; m.scale.setScalar(scale); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.raycast = () => {}; T.scene.add(m); T.all.push(m); return m; }
// (a goal's net: solid in the salad's, something you see through where it's a real one. LOOKS net)
const nets = (T) => { const q = T.skin.find(s => s[1] === 'goals'); if (!q) return; const on = !!T.look.net, m = q[0].material; q[0].renderOrder = on ? 4.5 : 1; Object.assign(m, on ? { ...CLEAR, side: THREE.DoubleSide } : {}); };
// an arena's pictures, its light and what its shaders are told
function wear(T, id, atlas, floor) {
  const K = LOOKS[id], { U, scene, hemi, key } = T; T.look = K; U.uAtlas.value = picture(atlas, THREE.ClampToEdgeWrapping); U.uGrass.value = picture(floor, THREE.RepeatWrapping); if (K.raw) U.uGrass.value.colorSpace = THREE.NoColorSpace; 
  for (const k in K.u) { const v = K.u[k]; U[k] = { value: Array.isArray(v) ? new THREE.Vector3(...v) : v }; } scene.background = new THREE.Color(K.bg); light({ ...T, id }, T.sky || NOW()); Object.assign(T, { sky: T.sky || NOW(), S: null, drawn: false }); if (T.room) T.room.name = K.name;
}
// everything round it, a shape a turn. stop(): the place has gone, or another's been asked for
async function round(T, buf, stop = () => false) {
  const head = open(buf); for (const [k, o, order, name] of [['world', {}, 2], ['world', {}, 2, 'crowd'], ['sky', { depthWrite: false, side: THREE.DoubleSide }, 3], ['glow', LIGHT, 4]]) { if (!head.meshes[name || k]) continue; if (stop()) return false;
    step('shape ' + (name || k), () => { const [g, s] = geometry(head, name || k), m = mesh(T, k, g, o, order, s, undefined, name); if (k === 'sky' || k === 'glow') m.frustumCulled = false; T.own.push(m); }); if (late()) await breath(); }
  for (const [i, { lift, at }] of (head.folk || []).entries()) { if (stop()) return false; step('shape folk', () => T.own.push(folk(T, head, i, lift, at))); if (late()) await breath(); }
  if (!head.meshes.glow) step('shape lamps', () => { const m = mesh(T, 'glow', lampsOf(), LIGHT, 4); m.frustumCulled = false; T.own.push(m); });      // (Waterside was only ever seen in the morning: its floodlights have light in them now)
  return !stop();
}
// one sort of person, everywhere there is one. at: [x, y, z (in 50ths of a metre), which way, how big, their beat (in 250ths), which skin, hair, legs, top, side]
function folk(T, head, i, lift, at) {
  const [g0, s] = geometry(head, 'folk' + i), g = new THREE.InstancedBufferGeometry(), n = at.length, c = new THREE.Color(), put = (k, w, f) => { const a = new Float32Array(n * w); at.forEach((l, j) => a.set(f(l), j * w)); g.setAttribute(k, new THREE.InstancedBufferAttribute(a, w)); }, pot = (q, j) => { c.set(head.pots[q][j]); return [c.r, c.g, c.b]; };
  g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); put('aI', 4, l => [l[0] / 50, l[1] / 50, l[2] / 50, l[3] / 250]); put('aJ', 3, l => [l[4] / 250, l[5] / 250, l[10]]); put('aA', 3, l => pot(0, l[6])); put('aE', 3, l => pot(1, l[7])); put('aD', 3, l => pot(2, l[8])); put('aB', 3, l => pot(3, l[9]));
  g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 120); const m = mesh(T, 'folk', g, {}, 2, 1, { uSize: { value: s }, uLift: { value: lift } }); m.frustumCulled = false; return m;
}
// put on the chip, every shader made, before it's seen: one thing a turn
async function send(T, renderer, camera, list, pics, stop = () => false) {
  const { U, scene } = T; for (const k of pics) { await breath(); if (stop()) return; step('send ' + k, () => renderer.initTexture(U[k].value)); }
  for (const m of list) { await breath(); if (stop()) return; step('ask ' + m.name, () => renderer.compile(m, camera, scene)); }
  const t0 = performance.now(), P = () => list.every(m => { const p = renderer.properties.get(m.material).currentProgram; return !p || !p.isReady || p.isReady(); }); while (!P() && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 4));
  // (the people round the side are one look and small: they go five at a time, or ten sorts of them are ten waits)
  const goes = [], folk = list.filter(m => m.name === 'bowl folk'); for (const m of list.slice().sort((x, y) => (x.name === 'bowl glow' ? -1 : 0) - (y.name === 'bowl glow' ? -1 : 0))) if (m.name !== 'bowl folk') goes.push([m]); for (let i = 0; i < folk.length; i += 5) goes.push(folk.slice(i, i + 5));
  for (const g of goes) { await breath(); if (stop()) return; const t = performance.now(); await drawInTurns(renderer, scene, camera, { only: new Set(g), all: true, every: true, dot: true, meshes: g.length }); steps.push({ k: 'draw ' + g[0].name, ms: +(performance.now() - t).toFixed(1) }); }
}

const NOW = () => { const w = typeof window !== 'undefined' && window.__weather; return skyOf((w && w.skyName) || (window.RSSky && window.RSSky.coming())); };      // (the sky that's on: js/weather.js rolled it, or heard it from the host)
const NR = 28, RR = [0, 0.55, 1];      // (the rings: how many corners round, and how far out each row of them is)
export async function buildBowl(scene, id = 'salad') {
  id = known(id); steps.length = 0; if (late()) await breath();
  const [buf, around, atlas, floor, , ads] = await files(id); got.clear();      // (nothing kept once it's on the chip: the browser has the files)
  const head = step('header', () => open(buf)); await breath();
  const C = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
  const U = { ...LU, uRT: { value: 0 }, uOff: { value: 0 }, uT: { value: 0 }, uDusk: { value: 0 }, uOr: { value: C(SIDES[0]) }, uBl: { value: C(SIDES[1]) }, uLen: { value: head.len }, uRibs: { value: head.ribs }, uAds: { value: (head.len / 4 - GW - 0.35) / 7 }, uCut: { value: 0 }, uHop: { value: new THREE.Vector2() }, uGone: { value: 0 }, uEye: { value: new THREE.Vector3() }, uBurst: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uRing: { value: new THREE.Vector4() }, uAtlas: { value: null }, uGrass: { value: null }, uDots: { value: null }, uBoard: { value: picture(ads, THREE.ClampToEdgeWrapping) } };
  const px = new Uint8Array(64 * 32), dots = U.uDots.value = new THREE.DataTexture(px, 64, 32, THREE.RedFormat); dots.magFilter = dots.minFilter = THREE.LinearFilter; dots.userData.keepCPU = true; dots.needsUpdate = true;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), key = new THREE.DirectionalLight(0xffffff, 1), all = [], T = { id, scene, U, all, own: [], skin: [], look: null, hemi, key }, up = (...a) => mesh(T, ...a), clear = CLEAR; wear(T, id, atlas, floor);
  // (skin: the shell's own shapes that look different in each arena)
  for (const [k, o, order] of [['pitch', {}, 1], ['base', {}, 1], ['goals', {}, 1], ['glass', clear, 5]]) { step('shape ' + k, () => { const [g, s] = geometry(head, k), m = up(k, g, o, order, s); T.skin.push([m, k, o]); nets(T); }); if (late()) await breath(); }
  await round(T, around);
  // the boost: every big orb, every small one, every ring they're over, a draw each. (keepCPU: changed as it goes, so js/memory.js mustn't clear our copy)
  const P = PADS.map(([x, z, big], i) => ({ x, z, big, i, v: 1, to: 1 })), sets = step('boost', () => [1, 0].map(big => {
    const l = P.filter(p => !!p.big === !!big), [g0, s] = geometry(head, big ? 'orb' : 'dot'), g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); l.forEach((p, i) => a.setXYZW(i, p.x, p.z, 1, p.i * 1.7)); g.setAttribute('aP', a); g.instanceCount = l.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90);
    const m = up('pad', g, {}, 1, 1, { uSize: { value: s }, uLift: { value: big ? 1.22 : 0.62 } }, big ? 'orbs' : 'dots'); m.frustumCulled = false; return { l, a }; }));
  step('rings', () => { const g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(P.length * 4), 4), q = new Float32Array(P.length * 2); a.setUsage(THREE.DynamicDrawUsage); P.forEach((p, i) => { a.setXYZW(i, p.x, p.z, 1, p.i * 1.7); q[i * 2] = p.big ? 1.75 : 0.95; q[i * 2 + 1] = p.big ? 1 : 0; }); g.setAttribute('aP', a); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(q, 2)); g.instanceCount = P.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); up('disc', g, clear, 6).frustumCulled = false; sets.push({ l: P, a }); });
  // the ball's ring and its mark
  const mk = step('mark', () => { const n = NR * RR.length, pos = new Float32Array(n * 6), r = new Float32Array(n * 6), I = []; for (let m = 0; m < 2; m++) RR.forEach((q, j) => { for (let i = 0; i < NR; i++) { const k = m * n + j * NR + i, a = i / NR * Math.PI * 2; r.set([Math.cos(a) * q, Math.sin(a) * q, m], k * 3); if (j) { const b = m * n + (j - 1) * NR, c = m * n + j * NR, e = (i + 1) % NR; I.push(b + i, b + e, c + e, b + i, c + e, c + i); } } }); const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3); g.userData.keepCPU = true; a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', a); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); const m = up('mark', g, { ...clear, side: THREE.DoubleSide }, 7); m.frustumCulled = false; return { a, r, n }; });
  step('scoreboards', () => { const b = head.board, p = [], v = [], N = [], w = 7.6; b.forEach(([x, y, z, ry], i) => { const c = Math.cos(ry), n = Math.sin(ry); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + q * w * c, y + r * w / 2, z - q * w * n); v.push((q + 1) / 2, (r + 1) / 2); } N.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(v, 2)); e.setIndex(N); up('board', e, {}, 2); });
  step('rain', () => { const g = new THREE.InstancedBufferGeometry(), n = 1100, r = new Float32Array(n * 4); let q = 7; for (let i = 0; i < n * 4; i++) { q = (q * 16807) % 2147483647; r[i] = q / 2147483647; } g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); T.air = up('bits', g, { ...clear, side: THREE.DoubleSide }, 9); T.air.frustumCulled = false; });
  for (const k of ['wxSun', 'wxDyn']) { const t = SAMPLERS[k]; if (t && !t.version) t.needsUpdate = true; }      // (sunlight.js's two shadow pictures are never drawn in here, and a browser won't draw the crumbs with one that's got nothing in it at all)
  await breath(); scene.add(hemi, key);
  const wall = (x0, y0, z0, x1, y1, z1) => ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) });
  const room = step('room', () => {
    const w = W - 3, l = L - 3, colliders = [wall(w, 0, -l, w + 0.5, 3, l), wall(-w - 0.5, 0, -l, -w, 3, l), wall(-w, 0, l, w, 3, l + 0.5), wall(-w, 0, -l - 0.5, w, 3, -l)], spawns = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (5 + i % 3 * 3), 0.1, Math.sin(a) * (6 + i % 4 * 3)); });
    const r = { name: T.look.name, big: true, colliders, shotWalls: [], blockers: [], spawns, bounds: { x0: -12, x1: 12, z0: -16, z1: 16, y1: 6 }, seats: [], hemi, key, start: { x: 0, z: 10, yaw: 0 }, board: { x: 0, y: 1.6, z: -l + 0.1, ry: 0 }, startFood: [], update, bowl, warm: bowl.warm, drop: dropBowl };
    r.nav = new NavGrid(r); r.tommySpots = r.nav.sampleSpots(16); return r;      // (nobody walks about here: a patch in the middle's enough for whoever asks)
  });
  S = Object.assign(T, { dots, px, head, P, sets, mk, said: '', burst: [null, null], land: 0, room }); want = id; bowl.room = room; bowl.score(0, 0, 0); return room;
}

// floodlights' light for an arena whose file hasn't any: each of the three lamps on a pole, and the glow round them all (tools/salad/waterside.mjs has the poles)
function lampsOf() { const P = [], Cc = [], Q = [], Z = [], I = [], put = (x, y, z, c, s) => { const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); Cc.push(...c, 0); Q.push(a, b, 0, 0); Z.push(s / 128, s / 128); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const [x, z] of [[W + 5, L + 4.5], [W + 5, -L - 4.5], [-W - 5, L + 4.5], [-W - 5, -L - 4.5], [-W - 5.4, 0]]) { const a = Math.atan2(-x, -z * 0.8), s = Math.sin(a), c = Math.cos(a), at = (q, f) => [x + c * q + s * f, z - s * q + c * f]; for (const q of [-1.9, 0, 1.9]) { const [X, Z_] = at(q, 1.5); put(X, 26.3, Z_, [0.84, 0.82, 0.76], 2.2); } const [X, Z_] = at(0, 1.8); put(X, 26.3, Z_, [0.22, 0.21, 0.20], 11); }
  const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); f('position', P, 3); f('aC', Cc, 4); f('aQ', Q, 4); f('aS', Z, 2); g.setIndex(I); return g; }
// ---------------------------------------------------------------- while it's on
// lightning, in a storm: two quick blinks, every ten to twenty-five seconds. (js/weather.js has the thunder)
function bolt(dt) { const v = LU.uSh.value; if (!S.S || !S.S.bolt) { v.z = 0; return; } /* (kept: this arena's own, gone with it) */ const w = window.__weather && window.__weather.acc && window.__weather.acc.flash; if (typeof w === 'number') { v.z = Math.min(0.5, w * 0.5); return; } S.bt = (S.bt === undefined ? 6 : S.bt) - dt; if (S.bt < -0.45) S.bt = 10 + Math.random() * 15; v.z = S.bt < 0 ? 0.42 * Math.max(0, Math.sin(-S.bt * 14)) * Math.exp(S.bt * 4) : 0; }
function update(dt) {
  if (off()) return; const { U } = S; dt = Math.min(0.1, Math.max(0, dt || 0)); U.uT.value = (U.uT.value + dt) % 600; const c = this && this.camera; U.uRT.value = U.uT.value % 97; bolt(dt); if (S.air) S.air.visible = LU.uWx.value.y > 0.01 || LU.uSun.value.x > 2; if (c && c.isPerspectiveCamera && c.far < 260) { c.far = 260; c.updateProjectionMatrix(); }
  let ch = false; for (const p of S.P) { if (p.back) ch = true; if (p.v !== p.to) { p.v = p.to > p.v ? Math.min(1, p.v + dt * 4) : Math.max(0, p.v - dt * 9); ch = true; } } if (ch) for (const { l, a } of S.sets) { l.forEach((p, i) => a.setZ(i, p.v < 1 && p.to ? p.v * (1 + 0.35 * Math.sin(p.v * Math.PI)) : p.v > 0.01 || !p.back ? p.v : -p.back)); a.needsUpdate = true; }
  for (let e = 0; e < 2; e++) { const s = S.burst[e]; if (!s) continue; s.t += dt; const v = U.uBurst.value[e], k = Math.max(0, 1 - Math.max(0, s.t - 3.6) / 1.2); v.set(s.x, s.y, s.t, k); if (k <= 0) S.burst[e] = null; }
  { const h = U.uHop.value; for (let e = 0; e < 2; e++) { const s = S.burst[e], to = s && s.t < 4.5 ? 1 : 0; h.setComponent(1 - e, h.getComponent(1 - e) + (to - h.getComponent(1 - e)) * (1 - Math.exp(-dt * (to ? 9 : 1.5)))); } }      // (a goal at one end: the other end's lot go up)
}
// a round patch laid on whatever's there: its middle's a spot on the bowl, and every corner's put back on to it
const N = [0, 0, 0], Q = [0, 0, 0]; function lay(m, x, y, z, rad) {
  const { a, r, n } = S.mk, p = a.array; out(x, y, z, N); const flat = N[1] > 0.999 && Math.abs(z) < L && inside(x, BOWL.R * 2 + 0.1, z) > BOWL.R + rad; let ux = 1 - N[0] * N[0], uy = -N[0] * N[1], uz = -N[0] * N[2], l = Math.hypot(ux, uy, uz); if (l < 0.2) { ux = 0; uy = 0; uz = 1; l = 1; } ux /= l; uy /= l; uz /= l; const vx = N[1] * uz - N[2] * uy, vy = N[2] * ux - N[0] * uz, vz = N[0] * uy - N[1] * ux;
  for (let i = m * n; i < (m + 1) * n; i++) { const q = r[i * 3] * rad, w = r[i * 3 + 1] * rad; let X = x + ux * q + vx * w, Y = y + uy * q + vy * w, Z = z + uz * q + vz * w; if (!flat) for (let k = 0; k < 2; k++) { const d = inside(X, Y, Z); out(X, Y, Z, Q); X -= Q[0] * (d - 0.02); Y -= Q[1] * (d - 0.02); Z -= Q[2] * (d - 0.02); } else Y = 0.02; p[i * 3] = X; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z; } a.needsUpdate = true;
}
const under = (x, y, z) => { for (let i = 0; i < 24; i++) { const d = inside(x, y, z); if (d < 0.02) break; y -= Math.max(0.01, d * 0.98); if (y <= 0) return 0; } return Math.max(0, y); };      // (straight down from there to whatever's under it)

// one arena for another. The files first (no signal: the old one stays up), then the old one let go of, then the new one's pictures, its look on the shell, and what's round it
let want = 'salad', going = null;
async function change(T) {
  let was = T.id, tries = 0;      // (was: the last one there were files for)
  while (S === T && T.id !== want) {
    const to = want, stop = () => S !== T || want !== to; let F;
    try { F = await files(to, false); } catch (e) { console.warn('arena', e && e.message); if (S === T && want === to) { want = T.id || (to !== was && was) || to; if (++tries > 3) break; } continue; }
    const [, around, atlas, floor] = F, shut = () => { for (const im of [atlas, floor]) if (im.close) im.close(); }; if (T.warming) await T.warming; if (stop()) { if (S !== T) shut(); continue; } got.clear(); was = to;
    T.id = null; for (const m of T.own.splice(0)) { T.all.splice(T.all.indexOf(m), 1); letGo(m); } letPic(T.U.uAtlas.value); letPic(T.U.uGrass.value); wear(T, to, atlas, floor);
    for (const [m, k, o] of T.skin) { const old = m.material; m.material = mat(T, k, o); old.dispose(); } nets(T); await breath(); if (stop() || !await round(T, around, stop)) continue;
    if (T.on) { await send(T, ...T.on, [...T.skin.map(q => q[0]), ...T.own], ['uAtlas', 'uGrass'], stop); if (stop()) continue; for (const m of T.own) spare(m.geometry); for (const k of ['uAtlas', 'uGrass']) { const t = T.U[k].value, im = t.image; if (im.close) { t.source.data = { width: im.width, height: im.height }; im.close(); } } }
    T.id = to; light(T, T.sky, T.on && T.on[0]);
  }
}
// (it's on the chip: our own copy's let go of, as js/memory.js does a level's, and says so in the same way)
const spare = (g) => { g.__cpuFreed = true; for (const a of [...Object.values(g.attributes), g.index]) a.array = null; };

export const first = (n = -1) => { if (n >= 0) return (ARENAS[n] || ARENAS[0]).id; try { return known(((JSON.parse(localStorage.getItem('rs_salad') || '{}') || {}).o || {}).arena); } catch (e) { return 'salad'; } };      // (kept: a list of names, no pictures)
export const bowl = {
  room: null, steps,
  get arena() { return S ? S.id : null; },
  prefetch: (id = 'salad') => files(known(id), !S).then(() => true, () => false),
  async swap(id) { if (off()) return false; id = want = known(id); while (S && going) await going; if (S && S.id !== want) { going = change(S).finally(() => { going = null; }); await going; } return !!S && S.id === id; },
  pads(list) { if (off() || !list) return; for (let i = 0; i < S.P.length; i++) { const t = list[i] ? list[i].t : 0, p = S.P[i]; p.to = t > 0 ? 0 : 1; p.back = p.big && t > 0 ? Math.max(0.002, 1 - t / 10) : 0; } },
  goal(side, x = 0, y = 2, z = 0) { if (off()) return; const e = Math.abs(z || 0) > 1 ? (z > 0 ? 1 : 0) : side ? 1 : 0; S.burst[e] = { t: 0, x: Math.max(-GW + 1, Math.min(GW - 1, +x || 0)), y: Math.max(0.9, Math.min(GH - 0.5, +y || 2)) }; },
  score(a, b, clock = 0, names = null) {
    if (off()) return; const n = typeof clock === 'number' ? Math.ceil(clock) : clock; if (!names && a === S.a && b === S.b && n === S.n) return; S.a = a; S.b = b; S.n = n;      // (asked every frame: nothing made unless it's changed)
    if (names) S.names = names.map(n => String(n || '').toUpperCase().slice(0, 4)); const s = Math.max(0, Math.ceil(+clock || 0)), t = typeof clock === 'string' && isNaN(+clock) ? clock.toUpperCase().slice(0, 10) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, M = S.names || ['ORNG', 'BLUE'], k = [a, b, t, M].join('|'); if (k === S.said) return; S.said = k; const p = S.px; p.fill(0);
    write(p, M[0], 2, 1); write(p, M[1], 62 - M[1].length * 6 + 1, 1); const A = String(Math.min(99, a | 0)), B = String(Math.min(99, b | 0)); write(p, A, 16 - A.length * 6, 10, 2); write(p, B, 48 - B.length * 6 + 1, 10, 2); write(p, '-', 30, 13); write(p, t, 32 - t.length * 3, 25); S.dots.needsUpdate = true;
  },
  eye(p) { if (off() || !p) return 0; const { U } = S, d = inside(p.x, p.y, p.z), k = Math.min(1, Math.max(0, (3 - d) / 3)); U.uCut.value = k; U.uGone.value = d < 0.4 ? 3.5 - Math.min(0, d) * 1.25 : 0; U.uEye.value.copy(p); return k; },
  ring(x, y, z, on = true, path = null, br = BR) {
    if (off()) return; const v = S.U.uRing.value; v.x = on ? 1 : 0; v.y = 0; if (!on) return; const g = under(x, y - br * 0.6, z), h = Math.max(0, y - br - g); v.z = Math.min(1, h / 9); lay(0, x, g, z, (1.25 + 0.05 * h) * br / BR);
    if (!path || h < 0.9) return; for (let i = 1; i < 81; i++) { const X = path[i * 3], Y = path[i * 3 + 1], Z = path[i * 3 + 2]; if (inside(X, Y, Z) > br + 0.28) continue; out(X, Y, Z, N); if (N[1] < 0.35) continue; const d = inside(X, Y, Z); lay(1, X - N[0] * d, Y - N[1] * d, Z - N[2] * d, 1.5 * br / BR); v.y = Math.min(1, (h - 0.9) * 1.2); v.w = Math.min(1, i / 40); break; }
  },
  update(dt) { update.call({ camera: null }, dt); },
  // the scoreboard gone dark: the podium's up, with YOU WON over where it is and the score on the card under it
  dark(on) { if (!off()) S.U.uOff.value = on ? 1 : 0; },
  // another sky (the host's, for this match): no shader's made, the stands' shadows are drawn again from its sun
  sky(name) { if (off()) return; name = skyOf(name); if (S.sky !== name || !S.S) light(S, name, S.on && S.id ? S.on[0] : null); },
  get skyName() { return off() ? null : S.sky; },
  // the cars' and the ball's shadows, for this picture (js/salad/view.js, last thing before it's drawn)
  shadows(renderer, cars, ball, camera, own) { if (off() || !S.id) return; if (!S.S) light(S, S.sky); moving(renderer, S, cars, ball, camera, own); },
  // everything on the chip and every shader made before it's seen, one thing a turn (main.js, once the picture's settings are final)
  async warm(renderer, scene, camera) {
    if (off() || S.scene !== scene) return steps; const T = S; T.on = [renderer, camera]; T.warming = send(T, renderer, camera, T.all, ['uAtlas', 'uGrass', 'uDots', 'uBoard']); await T.warming; T.warming = null; if (S === T) light(T, T.sky, renderer); return steps;
  },
  dispose() { if (off()) return; const { scene, all, U, hemi, key } = S; for (const m of all) letGo(m); for (const k of ['uAtlas', 'uGrass', 'uDots', 'uBoard']) letPic(U[k].value); scene.remove(hemi, key); dropBowl(); },
};
// (the place gone with its game: nothing of it held here)
export function dropBowl() { S = null; dropLight(); bowl.room = null; }
void H;
