// WHERE ROCKET LEAGUE'S DRIVEN (docs/salad.md): THE SALAD BOWL, the glass bowl by the estuary, and two more just its shape (js/levels/arenas.js has how they look):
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
//   bowl.pads(m.pads)                the boost: a can or a tray's there while its t is 0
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

const MADE = { shell: '0ebc00f521', salad: '4566bbaf34', oyster: 'ccff30c765', waterside: 'd5f5702903' };      // (tools/salad/bowl.mjs writes them: an arena's files go together)
const { W, L, H, GW, GH, GD, BR } = BOWL, HB = 4.02, FILES = { salad: ['bowl.bin', 'bowl.webp', 'grass.webp'], oyster: ['oyster.bin', 'oyster.webp', 'tarmac.webp'], waterside: ['waterside.bin', 'waterside.webp', 'turf.webp'] }, num = (v) => v.toFixed(3);
export const ARENAS = [['salad', 'THE SALAD BOWL'], ['oyster', 'THE OYSTERFLEET'], ['waterside', 'WATERSIDE']].map(([id, name]) => ({ id, name, pic: `./assets/salad/pic_${id}.webp?v=${MADE[id]}` }));      // (tools/salad/look.mjs pics)
export const SIDES = [0xff7a0a, 0x12a5ff];      // (side 0's orange and its half's +z; side 1's blue)
let S = null; const got = new Map(), off = () => S === null;      // (the files on their way or here, kept only till a place is made from them; the place that's up, or null)
const steps = []; const step = (k, f) => { const t = performance.now(), r = f(), ms = performance.now() - t; steps.push({ k, ms: +ms.toFixed(1) }); return r; };
const file = (f, v) => { let p = got.get(f); if (!p) { p = load(f, v); p.catch(() => { if (got.get(f) === p) got.delete(f); }); got.set(f, p); } return p; };
const files = (id, shell = true) => { const mine = new Set(['shell.bin', ...FILES[id]]); for (const f of got.keys()) if (!mine.has(f)) got.delete(f); return Promise.all([shell ? file('shell.bin', MADE.shell) : null, ...FILES[id].map(f => file(f, MADE[id])), ready()]); };      // (one arena's at a time)

// ---------------------------------------------------------------- the shaders
const NOISE = `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const OUT = `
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
const SH = {
  // the pitch: grass, stripes, lines, each half its side's
  pitch: [`attribute vec4 aE; varying vec3 vP; varying float vE; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vE = aE.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + BURST + `uniform sampler2D uGrass; varying vec3 vP; varying float vE;
  void main() { vec2 p = vP.xz, a = abs(p), f = max(fwidth(p), 1e-4); vec3 t = texture2D(uGrass, p / 2.6).rgb, t2 = texture2D(uGrass, vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 9.7).rgb; float close = smoothstep(11.0, 2.0, length(cameraPosition - vP)), lum = dot(t, vec3(0.3, 0.6, 0.1)) * 3.2, fine = close > 0.0 ? dot(texture2D(uGrass, vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6) / 0.86).rgb, vec3(0.3, 0.6, 0.1)) * 3.2 : 0.82; lum = mix(lum, lum * 0.45 + fine * 0.62, close * 0.8); float big = vn(p * 0.16 + 7.0);
    float st = fract(p.y / 10.24 + 0.25), sw = fwidth(p.y) / 10.24 + 0.004, band = smoothstep(0.5 - sw, 0.5 + sw, st) - smoothstep(1.0 - sw, 1.0, st) + smoothstep(sw, 0.0, st) * 0.0; vec3 side = half2(p.y, 0.05);
    vec3 c = mix(vec3(0.075, 0.24, 0.028), vec3(0.12, 0.34, 0.045), band) * (0.55 + 0.45 * lum) * (0.75 + 0.8 * t2.g) * (0.85 + 0.3 * big);
    c = mix(c, side * (0.25 + 0.55 * lum) * 0.62, 0.10 + 0.08 * band + 0.34 * smoothstep(24.0, 51.0, a.y));
    float r = length(p), fr = dot(a, f) / max(r, 0.01), fc = max(f.x, f.y), lw = 0.12 + (fine - 0.8) * 0.055 * close, bx = 17.5, bz = ${num(L)} - 11.5;      // (painted on blades, not on a table: up close its edge is as rough as they are)
   
    float l = max(mark(a.y, lw, f.y), max(mark(abs(r - 10.0), lw, fr), mark(r, 0.4, fr)));
    l = max(l, max(mark(abs(a.y - bz), lw, f.y) * step(a.x, bx + lw), mark(abs(a.x - bx), lw, f.x) * step(bz - lw, a.y))); float rb = length(vec2(p.x, a.y - bz - 1.6)), fb = dot(vec2(a.x, abs(a.y - bz - 1.6)), f) / max(rb, 0.01); l = max(l, mark(abs(rb - 7.0), lw, fb) * step(a.y, bz));
    float gl = mark(abs(a.y - ${num(L)}), 0.16, f.y) * step(a.x, ${num(GW)});
    c = mix(c, vec3(0.78, 0.82, 0.76), l * (0.86 + 0.2 * (lum - 0.8))); vec3 col = c * (1.62 - 0.38 * smoothstep(14.0, 60.0, r)) * vec3(1.0, 0.985, 0.93);
    vec3 V = normalize(cameraPosition - vP); col += vec3(0.10, 0.12, 0.13) * pow(1.0 - max(V.y, 0.0), 5.0) * lum;
    if (a.y > ${num(L)}) { col = mix(col * 0.5, side * 0.35, 0.45); } col = mix(col, side * 2.2 + 0.3, gl);
    if (a.y > ${num(L - 12)}) { vec3 k = burst(vP, sign(p.y)) * smoothstep(${num(L - 12)}, ${num(L - 5)}, a.y); if (k.x > 0.0) col = col * (1.0 - 0.94 * smoothstep(0.0, 0.32, k.x)) + ((p.y > 0.0 ? uBl : uOr) * k.x * 1.7 + vec3(1.0, 0.95, 0.86) * k.y * 0.5) * (0.35 + 0.8 * lum); }
    gl_FragColor = vec4(col, 1.0);` + OUT],

  // where the wall starts: the bright strip, then a white curve with the boards printed on it
  base: [`attribute vec3 aN; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN; vW = aW * vec2(uLen, 32.0); gl_Position = projectionMatrix * viewMatrix * w; }`.replace('attribute vec3 aN', 'uniform float uLen; attribute vec3 aN'),
  NOISE + LINE + HALF + `uniform sampler2D uAtlas; uniform float uLen, uT, uAds; uniform vec3 uEye; varying vec3 vP, vN; varying vec2 vW;
  void main() { float h = vW.y, s = vW.x, fh = max(fwidth(h), 1e-4); vec3 side = half2(vP.z, 0.05), N = normalize(vN), V = normalize(cameraPosition - vP);
    vec3 c = mix(vec3(0.72, 0.76, 0.74), side, 0.16) * (0.5 + 0.34 * N.y + 0.12 * vP.y / 2.56);
    float wd = uAds, hf = uLen * 0.5, t = mod(s, hf), q = t < hf * 0.5 ? t / wd : 14.0 - (hf - t) / wd, i = floor(q) + 14.0 * floor(s / hf), u = fract(q) * wd / 10.0 - (wd / 10.0 - 1.0) * 0.5, v = (h - 1.14) / 2.5;      // (seven boards from the middle of a side to a post, and none of them cut off by it)
    vec2 du = vec2(dFdx(s) / 10.0, dFdx(h) / 2.5), dv = vec2(dFdy(s) / 10.0, dFdy(h) / 2.5);
    if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0) { float k = mod(i * 5.0, 16.0); vec2 at = vec2(mod(k, 2.0), floor(k * 0.5)), sz = vec2(0.5, 0.0952381); vec2 uv = (at + vec2(0.004 + 0.992 * u, 0.012 + 0.976 * (1.0 - v))) * sz; c = textureGrad(uAtlas, uv, du * sz * vec2(1.0, 1.0), vec2(dv.x, -dv.y) * sz).rgb * (0.62 + 0.3 * N.y + 0.14 * vP.y / 2.56) * 1.25; }
    float strip = smoothstep(0.0 - fh, 0.0, h - 0.08) * smoothstep(fh, 0.0, h - 0.56), edge = mark(abs(h - ${num(HB - 0.09)}), 0.08, fh); c = mix(c, side * 2.3 + 0.35, strip); c = mix(c, side * 1.5 + 0.1, edge); c = mix(c, c * 0.5, smoothstep(0.10, 0.0, h));
    float fre = pow(1.0 - max(0.0, dot(N, V)), 4.0); c += (vec3(0.16, 0.18, 0.24) + side * 0.1) * fre;
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // the glass: ribs, faint lines so you can tell where it is, and a shine. Near the camera it isn't there
  glass: [`uniform float uLen; attribute vec3 aN; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN; vW = aW * vec2(uLen, 32.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + `uniform float uLen, uRibs, uCut; varying vec3 vP, vN; varying vec2 vW;
  void main() { float roof = step(28.0, vW.y), h = vW.y, far = length(cameraPosition - vP); vec3 N = normalize(vN), V = (cameraPosition - vP) / max(far, 1e-3), R = reflect(-V, N), side = half2(vP.z, 6.0);
    float q = vW.x / uLen * uRibs, wd = uRibs / uLen, rib = (1.0 - roof) * mark(abs(fract(q) - 0.5) / wd, 0.16, max(fwidth(q) / wd, 1e-4)), hoop = (1.0 - roof) * mark(abs(h - 11.2), 0.11, max(fwidth(h), 1e-4)); vec2 g = vP.xz / 10.24; float beam = roof * max(bars(g.x + 0.51, 0.02), bars(g.y + 0.51, 0.02));
    vec2 c = roof > 0.5 ? vP.xz : vec2(vW.x, h); float fine = max(bars(c.x * 0.5 + 0.49, 0.02), bars(c.y * 0.5 + 0.49, 0.02)) * smoothstep(40.0, 6.0, far);
    float fre = 0.03 + 0.6 * pow(1.0 - max(0.0, dot(N, V)), 4.0), sheen = smoothstep(0.72, 0.98, sin(R.x * 3.1 + R.y * 5.0 + R.z * 2.2)) * 0.05; vec3 env = mix(vec3(0.05, 0.07, 0.13), vec3(0.5, 0.42, 0.5), smoothstep(-0.1, 0.5, R.y) * 0.6);
    vec3 col = env * fre + vec3(0.7, 0.85, 1.0) * sheen + vec3(0.02, 0.05, 0.04); float a = fre * 0.55 + sheen * 0.5 + 0.05;
    float up = (1.0 - roof) * smoothstep(8.2, ${num(HB)}, h); col += side * up * 0.22; a += up * 0.10; float ln = fine * 0.16; col += vec3(0.55, 0.75, 0.8) * ln; a += ln;
    if (abs(vP.z) > ${num(L - 0.05)} && abs(vP.x) < 7.7 && abs(h - ${num(HB + 11.4 - BOWL.R)}) < 3.9) rib = hoop = 0.0;      // (not across the scoreboard)
    float fr = max(max(rib, hoop), beam); vec3 fc = mix(vec3(0.62, 0.70, 0.72), side, 0.25) * (0.42 + 0.25 * V.y + 0.35 * fre); col = mix(col, fc, fr * 0.92); a = mix(a, 1.0, fr * mix(0.92, 0.5, roof));
    float near = smoothstep(1.2, 5.0, far) * (1.0 - 0.6 * uCut * smoothstep(14.0, 3.0, far)); gl_FragColor = vec4(col * near, a * near);` + OUT],

  goals: [`attribute vec4 aN, aK; attribute vec2 aW; varying vec3 vP, vN; varying vec2 vU; varying float vE, vF; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = aN.xyz; vE = sign(aN.w); vU = aW * 24.0; vF = aK.x; gl_Position = projectionMatrix * viewMatrix * w; }`,
  NOISE + LINE + HALF + BURST + `uniform float uT; varying vec3 vP, vN; varying vec2 vU; varying float vE, vF;
  void main() { vec3 side = vE > 0.0 ? uOr : uBl, won = vE > 0.0 ? uBl : uOr, k = burst(vP, vE); vec2 q = vU / 0.55 + k.z * vec2(0.55, 0.75); float net = max(bars(q.x + 0.05, 0.13), bars(q.y + 0.05, 0.13)), deep = clamp((abs(vP.z) - ${num(L)}) / ${num(GD)}, 0.0, 1.0);
    vec3 c = side * (0.05 + 0.10 * (1.0 - deep)); float d = length(vec2(vP.x * 0.6, vP.y - 2.6)); c += side * 0.22 * exp(-d * d * 0.09) * (vF < 0.5 ? 1.0 : 0.5); c = mix(c, side * (0.75 + 0.55 * (1.0 - deep)) + 0.05, net * 0.85); c += side * 1.6 * smoothstep(0.35, 0.0, abs(vP.z) - ${num(L)});
    if (k.x > 0.0) c = mix(c, won * 0.05, smoothstep(0.0, 0.22, k.x)) + won * k.x * (0.34 + 2.3 * net) + vec3(1.0, 0.95, 0.86) * k.y * (0.55 + 1.3 * net);      // (in the colour of whoever's put it there)
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // everything outside the glass. (Between the camera and the bowl, when it's got out there: not drawn)
  world: [`uniform float uGone, uT; uniform vec2 uHop; uniform vec3 uEye; attribute vec4 aC, aM; attribute vec3 aN; attribute vec2 aU; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU; void main() { vec4 w = modelMatrix * vec4(position, 1.0); if (aM.y > 0.02) { float k = w.z > 0.0 ? uHop.x : uHop.y; float u = fract(uT * (0.11 + 0.09 * aM.y) + aM.y * 40.0) * (5.2 + 3.0 * aM.y); w.y += (u < 1.0 ? abs(sin(u * 6.2832)) * (0.15 - 0.08 * u) * (1.0 - k) : 0.0) + abs(sin(uT * (4.7 + 2.0 * aM.y) + aM.y * 40.0)) * 1.4 * k; } vP = w.xyz; vN = aN; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = aM; vU = aU; gl_Position = projectionMatrix * viewMatrix * w; }`,      // (aM.y: somebody watching, and their own beat; uHop: how pleased each end is)
  `uniform sampler2D uAtlas; uniform float uGone; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU;
  void main() { if (uGone > 0.0 && vP.y > -2.9 && distance(cameraPosition, vP) < uGone) discard; vec3 b = vC.rgb; if (vM.w > 0.2) b *= texture2D(uAtlas, vU).rgb; vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Lk = normalize(vec3(-0.35, 0.75, 0.25)), Hh = normalize(Lk + V); float up = N.y * 0.5 + 0.5;
    vec3 li = mix(vec3(0.16, 0.24, 0.14), vec3(0.42, 0.44, 0.66), up) * vC.a + vec3(1.15, 0.95, 0.72) * max(0.0, dot(N, Lk)) * vC.a + vec3(0.5, 0.62, 0.42) * max(0.0, -N.x * sign(vP.x) * 0.5 - N.z * sign(vP.z) * 0.3) * vC.a; vec3 c = b * li + pow(max(0.0, dot(N, Hh)), 8.0 + 90.0 * vM.x) * vM.x * vM.x * vec3(1.0, 0.92, 0.8) * vC.a; gl_FragColor = vec4(mix(c, b * 2.0, vM.z), 1.0);` + OUT],

  // the boost: aP: x, z, how much of it's there, its own beat
  pad: [`uniform float uT; attribute vec4 aP, aC, aM; attribute vec3 aN; attribute vec2 aU; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU;
  void main() { float k = aP.z, t = uT * uSpin + aP.w, c = cos(t), s = sin(t); vec3 p = position * uSize; p *= k; p = vec3(c * p.x + s * p.z, p.y + uLift * k + 0.07 * sin(uT * 2.4 + aP.w * 3.0), c * p.z - s * p.x); vN = vec3(c * aN.x + s * aN.z, aN.y, c * aN.z - s * aN.x); vec4 w = vec4(p + vec3(aP.x, 0.0, aP.y), 1.0); vP = w.xyz; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = aM; vU = aU; gl_Position = k > 0.01 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }`.replace('uniform float uT;', 'uniform float uT, uSpin, uSize, uLift;'),
  `uniform sampler2D uAtlas; varying vec4 vC, vM; varying vec3 vP, vN; varying vec2 vU;
  void main() { vec3 b = vC.rgb; if (vM.w > 0.2) b *= texture2D(uAtlas, vU).rgb; vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Lk = normalize(vec3(-0.35, 0.75, 0.25)), R = reflect(-V, N); float up = N.y * 0.5 + 0.5, fre = pow(1.0 - max(0.0, dot(N, V)), 4.0);
    vec3 li = mix(vec3(0.3, 0.42, 0.2), vec3(0.75, 0.78, 0.95), up) * vC.a + vec3(1.2, 1.1, 0.95) * max(0.0, dot(N, Lk)), env = mix(vec3(0.05, 0.14, 0.04), vec3(0.8, 0.8, 1.0), smoothstep(-0.15, 0.35, R.y)) + 1.6 * smoothstep(0.93, 0.98, sin(R.x * 4.0 + R.z * 2.0)) * step(0.0, R.y);
    vec3 c = mix(b * li, b * env, vM.y) + env * vM.x * (0.04 + 0.5 * fre); gl_FragColor = vec4(mix(c, b * 2.4, vM.z), 1.0);` + OUT],
  // and the ring each stands in. aP as above; aQ: how big, 1 for a can's
  disc: [`uniform float uT; attribute vec4 aP; attribute vec2 aQ; varying vec2 vQ; varying vec3 vK; void main() { vQ = position.xz; vK = vec3(aP.z, aQ.y, aP.w); vec3 p = vec3(aP.x + position.x * aQ.x, 0.02, aP.y + position.z * aQ.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  LINE + `uniform float uT; varying vec2 vQ; varying vec3 vK; void main() { float r = length(vQ), f = max(fwidth(r), 1e-4), a = atan(vQ.y, vQ.x), k = vK.x; if (r > 1.0) discard; vec3 g = mix(vec3(1.0, 0.62, 0.12), vec3(0.36, 1.0, 0.08), vK.y); float dash = mix(1.0, smoothstep(0.1, 0.2, abs(fract(a / 6.2832 * 12.0 + uT * 0.25) - 0.5)), vK.y);
    float rim = mark(abs(r - 0.74), 0.055, f), out2 = mark(abs(r - 0.9), 0.022, f) * dash, fill = smoothstep(0.74, 0.0, r), glow = smoothstep(1.0, 0.7, r) * smoothstep(0.3, 0.74, r), p = 0.8 + 0.2 * sin(uT * 3.0 + vK.z);
    vec3 c = g * (rim * mix(0.25, 1.9, k) + out2 * mix(0.1, 1.3, k) + glow * 0.35 * k * p + fill * fill * 0.4 * k); float al = rim * mix(0.5, 1.0, k) + out2 * 0.6 + (glow * 0.25 + 0.42 * step(r, 0.74)) * mix(0.55, 1.0, k); gl_FragColor = vec4(c, clamp(al, 0.0, 1.0));` + OUT],

  // where the ball is (aR.y 0) and where it's coming down (1). Its corners are put on the floor each frame: ring()
  mark: [`attribute vec3 aR; uniform vec4 uRing; varying vec3 vR; void main() { vR = aR; float on = aR.z > 0.5 ? uRing.y : uRing.x; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); p.z -= 0.0006 * p.w; gl_Position = on > 0.01 ? p : vec4(2.0, 2.0, 2.0, 1.0); }`,
  LINE + `uniform vec4 uRing; uniform float uT; varying vec3 vR; void main() { float r = length(vR.xy), f = max(fwidth(r), 1e-4), a = atan(vR.y, vR.x); vec3 c; float al;
    if (vR.z < 0.5) { float k = uRing.z, rim = mark(abs(r - 0.78), 0.05, f), sh = smoothstep(0.8, 0.1, r); c = vec3(1.0, 0.93, 0.86) * rim * 1.5; al = (rim * 0.9 + sh * 0.5 * (1.0 - 0.7 * k)) * uRing.x; c *= uRing.x; }
    else { float w = uRing.w, R = 0.6 + 0.34 * w, sh = smoothstep(R, R * 0.35, r) * (0.68 - 0.3 * w), rim = mark(abs(r - R), 0.022, f) * 0.45; c = vec3(1.0) * rim * uRing.y; al = min(1.0, sh + rim) * uRing.y; }      // (a shadow the size of the ball, the owner's pick: bigger and fainter the longer it'll be. It was a red target)
    if (al < 0.004) discard; gl_FragColor = vec4(c, al);` + OUT],

  // the far things: always behind everything, however far the camera sees (js/levels/cage.js's, between its night and its dusk)
  sky: [`attribute vec4 aC, aD; uniform float uDusk; varying vec3 vC, vP; varying vec2 vK; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = mix(aC.rgb * aC.rgb, aD.rgb * aD.rgb, uDusk); vK = vec2(aC.a, aD.a); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.9999; }`,
  NOISE + `uniform float uT, uDusk; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec3 c = vC, d = normalize(vP); if (vK.x > 0.5) { float q = vn(vec2(vP.x * 0.12 + uT * 0.25, vP.z * 0.3)) + 0.5 * vn(vP.xz * vec2(0.3, 0.7) - uT * 0.4); c *= 0.62 + 0.55 * q; }
    else if (vK.x > 0.2) { vec2 s = d.xz / (d.y + 0.16); float n = vn(s * vec2(1.1, 2.6) + uT * 0.006) * 0.62 + vn(s * vec2(2.7, 6.0) - uT * 0.004) * 0.38, k = smoothstep(0.5, 0.86, n) * smoothstep(0.0, 0.12, d.y); c = mix(c, c * 1.35 + mix(vec3(0.012, 0.014, 0.024), vec3(0.24, 0.10, 0.08), uDusk), k * 0.8); }
    gl_FragColor = vec4(c, 1.0);` + OUT],
  glow: [`attribute vec4 aC, aQ; attribute vec2 aS; uniform float uT, uDusk; varying vec2 vQ; varying vec3 vC;
  void main() { float k = floor(aC.a * 255.0 + 0.5), a = 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vec2 s = aS * 128.0; float h = position.x * 0.01 + position.z * 0.02;
    if (k > 4.5 && k < 5.5) { a = 0.8 + 0.2 * sin(uT * 9.0) * sin(uT * 5.3); s *= 0.92 + 0.12 * sin(uT * 7.0); } else if (k > 5.5 && k < 6.5) a = (1.0 - uDusk) * (0.75 + 0.25 * sin(uT * 2.0 + h)); else if (k > 6.5 && k < 7.5) a = 0.62 + 0.38 * sin(uT * 1.7 + h); else if (k > 7.5) a = 0.25 + 0.75 * step(0.0, sin(uT * 2.2 + h));
    vC = aC.rgb * aC.rgb * a; vQ = aQ.xy; m.xy += aQ.xy * s; gl_Position = projectionMatrix * m; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9998); if (a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec3 vC; void main() { float d = min(1.0, length(vQ)), a = 1.0 - d; gl_FragColor = vec4(vC * (a * a * 0.5 + pow(a, 7.0) * 2.6), 1.0);` + OUT],
  board: [`varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  `uniform sampler2D uDots; varying vec2 vU; void main() { vec2 q = vec2(vU.x, 1.0 - vU.y) * vec2(64.0, 32.0), c = (floor(q) + 0.5) / vec2(64.0, 32.0); float f = max(fwidth(q.x), fwidth(q.y)), r = length(fract(q) - 0.5), near = smoothstep(0.44 + f * 0.5, 0.36 - f * 0.5, r);
    float on = mix(texture2D(uDots, c).r * near, texture2D(uDots, q / vec2(64.0, 32.0)).r * 0.75, smoothstep(0.35, 0.9, f)); gl_FragColor = vec4(vec3(0.010, 0.012, 0.018) + vec3(0.02) * near * (1.0 - smoothstep(0.35, 0.9, f)) + vec3(2.2, 1.0, 0.16) * on, 1.0);` + OUT],
};

// how each arena looks: its own shaders where it has them (any it hasn't are THE SALAD BOWL's), its light, what they're told (u)
const LOOKS = { salad: { name: 'The Salad Bowl', sh: {}, u: {}, dusk: 0.42, bg: 0x0a0c1a, hemi: [0xb8b4dc, 0x4f7a3c, 1.9], key: [0xffe6c4, 2.2, -14, 30, 10] }, ...looks({ NOISE, LINE, HALF, BURST, OUT, num, SH, HB }) };
const known = (id) => (LOOKS[id] ? id : 'salad'), CLEAR = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, LIGHT = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };      // (CLEAR: how bright and how solid are told apart)
const picture = (im, wrap) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = 8; t.needsUpdate = true; return t; };
const mat = (T, k, o = {}, more = {}) => { const [vertexShader, fragmentShader] = T.look.sh[k] || SH[k], uniforms = { ...more }; for (const u in T.U) if ((vertexShader + fragmentShader).includes(u)) uniforms[u] = T.U[u]; const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }); m.name = 'bowl ' + k; return m; };
// (the shape itself, whatever memory.js has done with our copy of it: js/memory.js dispose leaves a level's alone once that's gone)
const letGo = (m) => { const d = THREE.BufferGeometry.prototype.dispose; m.removeFromParent(); (d.__orig || d).call(m.geometry); m.material.dispose(); }, letPic = (t) => { if (!t) return; t.dispose(); const im = t.image; if (im && im.close) im.close(); };
function mesh(T, k, g, o, order = 0, scale = 1, more, name = k) { const m = new THREE.Mesh(g, mat(T, k, o, more)); m.name = 'bowl ' + name; m.renderOrder = order; m.scale.setScalar(scale); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.raycast = () => {}; T.scene.add(m); T.all.push(m); return m; }
// an arena's pictures, its light and what its shaders are told
function wear(T, id, atlas, floor) {
  const K = LOOKS[id], { U, scene, hemi, key } = T; T.look = K; U.uAtlas.value = picture(atlas, THREE.ClampToEdgeWrapping); U.uGrass.value = picture(floor, THREE.RepeatWrapping); if (K.raw) U.uGrass.value.colorSpace = THREE.NoColorSpace; U.uDusk.value = K.dusk || 0;
  for (const k in K.u) { const v = K.u[k]; U[k] = { value: Array.isArray(v) ? new THREE.Vector3(...v) : v }; } scene.background = new THREE.Color(K.bg); hemi.color.set(K.hemi[0]); hemi.groundColor.set(K.hemi[1]); hemi.intensity = K.hemi[2]; key.color.set(K.key[0]); key.intensity = K.key[1]; key.position.set(...K.key.slice(2)); if (T.room) T.room.name = K.name;
}
// everything round it, a shape a turn. stop(): the place has gone, or another's been asked for
async function round(T, buf, stop = () => false) {
  const head = open(buf); for (const [k, o, order, name] of [['world', {}, 2], ['world', {}, 2, 'crowd'], ['sky', { depthWrite: false, side: THREE.DoubleSide }, 3], ['glow', LIGHT, 4]]) { if (!head.meshes[name || k]) continue; if (stop()) return false;
    step('shape ' + (name || k), () => { const [g, s] = geometry(head, name || k), m = mesh(T, k, g, o, order, s, undefined, name); if (k === 'sky' || k === 'glow') m.frustumCulled = false; T.own.push(m); }); if (late()) await breath(); }
  return !stop();
}
// put on the chip, every shader made, before it's seen: one thing a turn
async function send(T, renderer, camera, list, pics, stop = () => false) {
  const { U, scene } = T; for (const k of pics) { await breath(); if (stop()) return; step('send ' + k, () => renderer.initTexture(U[k].value)); }
  for (const m of list) { await breath(); if (stop()) return; step('ask ' + m.name, () => renderer.compile(m, camera, scene)); }
  const t0 = performance.now(), P = () => list.every(m => { const p = renderer.properties.get(m.material).currentProgram; return !p || !p.isReady || p.isReady(); }); while (!P() && performance.now() - t0 < 4000) await new Promise(r => setTimeout(r, 4));
  for (const m of list.slice().sort((x, y) => (x.name === 'bowl glow' ? -1 : 0) - (y.name === 'bowl glow' ? -1 : 0))) { await breath(); if (stop()) return; const t = performance.now(); await drawInTurns(renderer, scene, camera, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); steps.push({ k: 'draw ' + m.name, ms: +(performance.now() - t).toFixed(1) }); }
}

const NR = 28, RR = [0, 0.55, 1];      // (the rings: how many corners round, and how far out each row of them is)
export async function buildBowl(scene, id = 'salad') {
  id = known(id); steps.length = 0; if (late()) await breath();
  const [buf, around, atlas, floor] = await files(id); got.clear();      // (nothing kept once it's on the chip: the browser has the files)
  const head = step('header', () => open(buf)); await breath();
  const C = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
  const U = { uT: { value: 0 }, uDusk: { value: 0 }, uOr: { value: C(SIDES[0]) }, uBl: { value: C(SIDES[1]) }, uLen: { value: head.len }, uRibs: { value: head.ribs }, uAds: { value: (head.len / 4 - GW - 0.35) / 7 }, uCut: { value: 0 }, uHop: { value: new THREE.Vector2() }, uGone: { value: 0 }, uEye: { value: new THREE.Vector3() }, uBurst: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uRing: { value: new THREE.Vector4() }, uAtlas: { value: null }, uGrass: { value: null }, uDots: { value: null } };
  const px = new Uint8Array(64 * 32), dots = U.uDots.value = new THREE.DataTexture(px, 64, 32, THREE.RedFormat); dots.magFilter = dots.minFilter = THREE.LinearFilter; dots.userData.keepCPU = true; dots.needsUpdate = true;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), key = new THREE.DirectionalLight(0xffffff, 1), all = [], T = { id, scene, U, all, own: [], skin: [], look: null, hemi, key }, up = (...a) => mesh(T, ...a), clear = CLEAR; wear(T, id, atlas, floor);
  // (skin: the shell's own shapes that look different in each arena)
  for (const [k, o, order] of [['pitch', {}, 1], ['base', {}, 1], ['goals', {}, 1], ['glass', clear, 5]]) { step('shape ' + k, () => { const [g, s] = geometry(head, k), m = up(k, g, o, order, s); if (k !== 'goals') T.skin.push([m, k, o]); }); if (late()) await breath(); }
  await round(T, around);
  // the boost: every can, every tray, every ring they stand in, a draw each. (keepCPU: changed as it goes, so js/memory.js mustn't clear our copy)
  const P = PADS.map(([x, z, big], i) => ({ x, z, big, i, v: 1, to: 1 })), sets = step('boost', () => [1, 0].map(big => {
    const l = P.filter(p => !!p.big === !!big), [g0, s] = geometry(head, big ? 'can' : 'chips'), g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.index = g0.index; for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); const a = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 4), 4); a.setUsage(THREE.DynamicDrawUsage); l.forEach((p, i) => a.setXYZW(i, p.x, p.z, 1, p.i * 1.7)); g.setAttribute('aP', a); g.instanceCount = l.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90);
    const m = up('pad', g, {}, 1, 1, { uSpin: { value: big ? 0.9 : 0.6 }, uSize: { value: s }, uLift: { value: big ? 0.22 : 0.16 } }, big ? 'cans' : 'chips'); m.frustumCulled = false; return { l, a }; }));
  step('rings', () => { const g = new THREE.InstancedBufferGeometry(); g.userData.keepCPU = true; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.of(-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new THREE.InstancedBufferAttribute(new Float32Array(P.length * 4), 4), q = new Float32Array(P.length * 2); a.setUsage(THREE.DynamicDrawUsage); P.forEach((p, i) => { a.setXYZW(i, p.x, p.z, 1, p.i * 1.7); q[i * 2] = p.big ? 1.75 : 0.95; q[i * 2 + 1] = p.big ? 1 : 0; }); g.setAttribute('aP', a); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(q, 2)); g.instanceCount = P.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); up('disc', g, clear, 6).frustumCulled = false; sets.push({ l: P, a }); });
  // the ball's ring and its mark
  const mk = step('mark', () => { const n = NR * RR.length, pos = new Float32Array(n * 6), r = new Float32Array(n * 6), I = []; for (let m = 0; m < 2; m++) RR.forEach((q, j) => { for (let i = 0; i < NR; i++) { const k = m * n + j * NR + i, a = i / NR * Math.PI * 2; r.set([Math.cos(a) * q, Math.sin(a) * q, m], k * 3); if (j) { const b = m * n + (j - 1) * NR, c = m * n + j * NR, e = (i + 1) % NR; I.push(b + i, b + e, c + e, b + i, c + e, c + i); } } }); const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(pos, 3); g.userData.keepCPU = true; a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', a); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90); const m = up('mark', g, { ...clear, side: THREE.DoubleSide }, 7); m.frustumCulled = false; return { a, r, n }; });
  step('scoreboards', () => { const b = head.board, p = [], v = [], N = [], w = 7.6; b.forEach(([x, y, z, ry], i) => { const c = Math.cos(ry), n = Math.sin(ry); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + q * w * c, y + r * w / 2, z - q * w * n); v.push((q + 1) / 2, (r + 1) / 2); } N.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(v, 2)); e.setIndex(N); up('board', e, {}, 2); });
  await breath(); scene.add(hemi, key);
  const wall = (x0, y0, z0, x1, y1, z1) => ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) });
  const room = step('room', () => {
    const w = W - 3, l = L - 3, colliders = [wall(w, 0, -l, w + 0.5, 3, l), wall(-w - 0.5, 0, -l, -w, 3, l), wall(-w, 0, l, w, 3, l + 0.5), wall(-w, 0, -l - 0.5, w, 3, -l)], spawns = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (5 + i % 3 * 3), 0.1, Math.sin(a) * (6 + i % 4 * 3)); });
    const r = { name: T.look.name, big: true, colliders, shotWalls: [], blockers: [], spawns, bounds: { x0: -12, x1: 12, z0: -16, z1: 16, y1: 6 }, seats: [], hemi, key, start: { x: 0, z: 10, yaw: 0 }, board: { x: 0, y: 1.6, z: -l + 0.1, ry: 0 }, startFood: [], update, bowl, warm: bowl.warm, drop: dropBowl };
    r.nav = new NavGrid(r); r.tommySpots = r.nav.sampleSpots(16); return r;      // (nobody walks about here: a patch in the middle's enough for whoever asks)
  });
  S = Object.assign(T, { dots, px, head, P, sets, mk, said: '', burst: [null, null], land: 0, room }); want = id; bowl.room = room; bowl.score(0, 0, 0); return room;
}

// ---------------------------------------------------------------- while it's on
function update(dt) {
  if (off()) return; const { U } = S; dt = Math.min(0.1, Math.max(0, dt || 0)); U.uT.value = (U.uT.value + dt) % 600; const c = this && this.camera; if (c && c.isPerspectiveCamera && c.far < 260) { c.far = 260; c.updateProjectionMatrix(); }
  let ch = false; for (const p of S.P) if (p.v !== p.to) { p.v = p.to > p.v ? Math.min(1, p.v + dt * 4) : Math.max(0, p.v - dt * 9); ch = true; } if (ch) for (const { l, a } of S.sets) { l.forEach((p, i) => a.setZ(i, p.v < 1 && p.to ? p.v * (1 + 0.35 * Math.sin(p.v * Math.PI)) : p.v)); a.needsUpdate = true; }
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
    for (const [m, k, o] of T.skin) { const old = m.material; m.material = mat(T, k, o); old.dispose(); } await breath(); if (stop() || !await round(T, around, stop)) continue;
    if (T.on) { await send(T, ...T.on, [...T.skin.map(q => q[0]), ...T.own], ['uAtlas', 'uGrass'], stop); if (stop()) continue; for (const m of T.own) spare(m.geometry); for (const k of ['uAtlas', 'uGrass']) { const t = T.U[k].value, im = t.image; if (im.close) { t.source.data = { width: im.width, height: im.height }; im.close(); } } }
    T.id = to;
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
  pads(list) { if (off() || !list) return; for (let i = 0; i < S.P.length; i++) S.P[i].to = list[i] && list[i].t > 0 ? 0 : 1; },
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
  // everything on the chip and every shader made before it's seen, one thing a turn (main.js, once the picture's settings are final)
  async warm(renderer, scene, camera) {
    if (off() || S.scene !== scene) return steps; const T = S; T.on = [renderer, camera]; T.warming = send(T, renderer, camera, T.all, ['uAtlas', 'uGrass', 'uDots']); await T.warming; T.warming = null; return steps;
  },
  dispose() { if (off()) return; const { scene, all, U, hemi, key } = S; for (const m of all) letGo(m); for (const k of ['uAtlas', 'uGrass', 'uDots']) letPic(U[k].value); scene.remove(hemi, key); dropBowl(); },
};
// (the place gone with its game: nothing of it held here)
export function dropBowl() { S = null; bowl.room = null; }
void H;
