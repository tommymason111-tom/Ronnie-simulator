// THE ASTRO at Waterside Farm (the place `cage`), where KICK ABOUT is played: docs/kickabout/astro.md, docs/fives.md. Nothing's built here: every shape and the light
// on it was made ahead, to a real place's measurements (tools/cage/build.mjs -> assets/cage/cage.bin, and the pictures, tools/cage/atlas.py), so entering it is a few
// small files put on the graphics chip, one a turn. No shadow lights: each floodlight's light is baked on its own, so one can go off.
//   cage.prefetch()                  the files, ahead (when the mode's card is opened)
//   cage.mood({ sky })               which sky it is, by its name in js/skyroll.js SKIES: golden, night, rain, sunny, sunset, overcast, wetnight, storm, fog (MOOD below). One bake does them all:
//                                    each floodlight's light, the low sun's, the high sun's and the sky's are kept apart, and a mood says how much of each
//   cage.lights(on, i)               a floodlight goes off (i: which, 0..3; or one of them), and comes back flickering
//   cage.net(side, x, y, v)          a goal for `side` hits the net: across, up, how hard (m/s). Side 0's goals go in at -z
//   cage.see(camera, cut)            each time the camera's moved (cut: it jumped): who's near enough to be drawn in full, the boards it's behind down out of the way
//   cage.ball(x, y, z)               where the ball's drawn, every frame: the nets are pushed out by it, the crowd watches it
//   cage.gate(k)                     the gate from the walkway onto the turf: 0 shut, 1 wide open
//   cage.roar(side) / .ooh(k)        that side's lot going mad; everybody half up. cage.colours(a, b)  the sides', for scarves
//   cage.score(a, b, clock, names)   the scoreboards: seconds, or words; names: ['RON', 'TOM']
//   cage.follow(match)               everybody on the pitch throws shadows, the shape they're in, from the sun or all four lamps (js/fives/view.js `drawn`; who: a body, js/ragdoll.js), or null
//   cage.spots                       where things are, in metres (docs/kickabout/astro.md lists them): the walkway, the dugouts, the skatepark, the cafe, the huts, every car
import * as THREE from 'three';
import { NavGrid } from '../nav.js';
import { late, breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { PITCH } from '../fives/sim.js';
import { noSun } from '../sunlight.js';
import { LAWN } from './lawn.js';
import { Nets, NET } from './net.js';
import { Stands, FAN, AIR } from './stands.js';
import { makeSide } from './outfolk.js';      // (the people on the walkway who do things, the managers, the subs: js/levels/sideplay.js)

const MADE = '9d4fe4e8e6';      // (tools/cage/build.mjs writes it: the files go together)
const EYE = new THREE.Vector3(), { W, L, GW, GH } = PITCH, MEN = 12, DROPS = 900, FAR = 1300, FILES = ['cage.bin', 'atlas.webp', 'leaves.webp', 'astro.webp', 'turf.webp', 'sun.webp'], LIMBS = 11;
let got = null, S = null; const off = () => S === null;      // (the files on their way; the place that's up, or null: dropCage lets go of it as its game ends, so nothing of one game's is handed to the next)
const steps = []; const step = (k, f) => { const t = performance.now(), r = f(), ms = performance.now() - t; steps.push({ k, ms: +ms.toFixed(1) }); return r; };

const picture = (b) => typeof createImageBitmap === 'function' ? createImageBitmap(b).catch(() => tag(b)) : tag(b);
const tag = (b) => new Promise((r, x) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); r(i); }; i.onerror = x; i.src = URL.createObjectURL(b); });
const load = (f, n = 0) => fetch('./assets/cage/' + f + '?v=' + MADE).then(r => { if (!r.ok) throw new Error('cage: ' + f + ' ' + r.status); return f.endsWith('.bin') ? r.arrayBuffer() : r.blob(); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, n + 1)); });
const files = () => got || (got = Promise.all(FILES.map(f => load(f))).catch(e => { got = null; throw e; }));      // (kept: only from the card being opened till the place is built: files, no game's textures, and no picture opened out yet: that's 17 MB while the squad's loading)

// ---------------------------------------------------------------- the shaders
const num = (v) => v.toFixed(3);      // (a number as a shader wants it)
const NOISE = `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
// the sky, whichever way you look: for itself, for what shines, and for how things go into the distance
const SKY = `uniform vec3 uSkyA, uSkyB, uSkyC, uHaze, uSun;
  vec3 skyAt(vec3 d) { float h = max(d.y, 0.0), w = pow(0.5 + 0.5 * dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(uSun.x, 0.0, uSun.z))), 3.5); return mix(uSkyB, uSkyA, 1.0 - exp(-h * 5.2)) + uSkyC * w * exp(-h * 6.5); }
`;
// uF: how much of each floodlight's on; uFC their colour; uSunC the sun's, uSun which way it is; uAmb the sky all round, uGlow how much more there is on the sun's side, uBnc what comes up off the grass
const LIT = SKY + `uniform vec4 uF; uniform vec3 uFC, uAmb, uGlow, uSunC, uBnc; uniform vec3 uStr; uniform float uWet, uFog;
  vec3 lit(vec3 n, float sky, float sun, float flood) { float s = dot(n, uSun); return sky * (uAmb * (0.68 + 0.32 * n.y) + uGlow * (0.5 + 0.5 * s) + uBnc * (0.5 - 0.5 * n.y)) + uSunC * sun * max(0.0, 0.25 + 0.75 * s) + uFC * flood; }
  vec3 air(vec3 c, vec3 p) { vec3 d = p - cameraPosition; float l = length(d); return mix(c, skyAt(vec3(d.x, 0.0, d.z)), 1.0 - exp(-pow(l * uFog, 1.25))); }
`;
// where the sun gets to, on the flat (sun.webp: the low sun's on its left, uHi.x 0, the high one's on its right; the land above, inside the fence below, finer)
const SUNNY = `uniform sampler2D uSunMap; uniform vec2 uHi;
  float sunFine(vec2 p) { vec2 q = clamp((p - FINE0) / FINES, 0.003, 0.997); float v = texture2D(uSunMap, vec2(q.x * FINEW + 0.5 * uHi.x, LANDH + q.y * (1.0 - LANDH))).r; return v * v; }
  float sunLand(vec2 p) { vec2 q = clamp((p - LAND0) / LANDS, 0.002, 0.998); float v = texture2D(uSunMap, vec2(0.5 * q.x + 0.5 * uHi.x, q.y * LANDH)).r; return v * v; }
`;
const OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// the floodlights in the wet: what a rough wet floor throws back at you, long streaks toward each of them
const GLINT = `
  uniform vec3 uTow[4];
  float glint(vec3 p, vec3 V, vec2 n, float sharp) { vec3 N = normalize(vec3(n.x, 1.0, n.y)); float s = 0.0;
    for (int i = 0; i < 4; i++) { vec3 D = uTow[i] - p; float l = length(D); s += uF[i] * pow(max(0.0, dot(N, normalize(V + D / l))), sharp) * (22.0 / (10.0 + l)); } return s; }
`;
// what the ground throws back up at a wall: out by the car park it's pale concrete all round, not grass (uBnc is the grass's: js/levels/cage.js mood())
const PAVED = `sky * (0.5 - 0.5 * N.y) * uBnc * vec3(13.0, 2.7, 6.9) * smoothstep(52.0, 66.0, length(vP.xz))`;
// what things are made of, drawn by the metre (tools/cage/heap.mjs MADE has the same numbers). fade: gone before it's finer than a pixel, or it'd twinkle
// the lamp posts' light on whatever stands in it: as much as the ground gets there (the land's own picture of it), less the higher up it is
const LAMPED = `uniform sampler2D uGL; float lamped(vec3 p, vec3 n) { float g = texture2D(uGL, (p.xz + n.xz * 1.1 - LAND0) / LANDS).g; return g * g * (1.0 - smoothstep(3.2, 9.0, p.y)) * (0.72 + 0.28 * n.y); }`;
const STUFF = LIT + NOISE + `varying vec2 vU; varying vec4 vC, vX; varying vec3 vN, vP; flat varying float vM; uniform sampler2D uAtlas, uCentre; uniform float uNight; ${LAMPED}
  float fade(float size, float px) { return 1.0 - smoothstep(size * 0.25, size * 0.75, px); }
  float groove(float x, float every, float w, float px) { float d = abs(fract(x / every + 0.5) - 0.5) * every; return (1.0 - smoothstep(w - px * 0.5, w + px * 0.7, d)) * min(1.0, w * 2.2 / max(px, 1e-4)); }
  void main() {
    int m = int(vM + 0.5); vec3 N = normalize(vN), V = normalize(cameraPosition - vP), a = vC.rgb, shine = vec3(0.0); float px = max(fwidth(vU.x), fwidth(vU.y)), sky = vX.x, sun = vX.y, gloss = vX.z, nv = clamp(dot(N, V), 0.0, 1.0); if (dot(N, V) < 0.0 && m != 0) nv = 0.0;
    if (m == 0) { vec4 t = texture2D(uAtlas, vU); a *= t.rgb; }
    else if (m == 2) { vec2 q = vU / vec2(0.225, 0.075); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fd = fade(0.11, px), e = max(smoothstep(0.045 + px * 2.0, 0.0, min(f.x, 1.0 - f.x)), smoothstep(0.10 + px * 6.0, 0.0, min(f.y, 1.0 - f.y))); float h = h2(vec2(floor(q.x), row)); a *= mix(0.93, 0.74 + 0.5 * h, fd) * (0.86 + 0.28 * vn(vU * 0.7)); a = mix(a, vec3(0.36, 0.33, 0.29), e * 0.62 * fd); a *= 0.8 + 0.2 * smoothstep(0.0, 0.9, vP.y); }
    else if (m == 3) { float r = vU.x / 0.2, fd = fade(0.13, px), s = sin(r * 6.2832); a *= mix(1.0, 0.84 + 0.2 * s + 0.08 * sin(r * 12.566), fd) * (0.93 + 0.14 * vn(vU * vec2(0.5, 0.16))); a *= 1.0 - 0.22 * groove(vU.x, 3.0, 0.018, px); N = normalize(N + cross(N, vec3(0.0, 1.0, 0.0)) * cos(r * 6.2832) * 0.28 * fd); gloss = max(gloss, 0.12); }
    else if (m == 4) { a *= (0.9 + 0.2 * vn(vU * 1.3)) * (0.95 + 0.1 * vn(vU * 9.0)); a *= 1.0 - 0.34 * max(groove(vU.x, 2.4, 0.012, px), groove(vU.y, 2.4, 0.012, px)); }
    else if (m == 5) { float pl = floor(vU.x / 1.22) * 3.7 + floor(vU.y / 2.44); a *= (0.84 + 0.24 * h2(vec2(pl, 4.0))) * (0.86 + 0.28 * vn(vU * vec2(1.6, 7.0))); float sc = smoothstep(0.62, 0.86, vn(vU * vec2(2.2, 0.6) + 11.0)); a = mix(a, vec3(0.30, 0.27, 0.25), sc * 0.30); a *= 1.0 - 0.42 * max(groove(vU.x, 1.22, 0.007, px), groove(vU.y, 2.44, 0.007, px)); vec2 s = abs(fract(vU / vec2(0.305, 0.305)) - 0.5) * 0.305; a *= 1.0 - 0.3 * fade(0.05, px) * (1.0 - smoothstep(0.006, 0.010, length(s - 0.0))); gloss = max(gloss, 0.08); }
    else if (m == 6) { vec3 R = reflect(-V, N); shine = skyAt(normalize(vec3(R.x, abs(R.y) * 0.9 + 0.05, R.z))) * (0.10 + 0.70 * pow(1.0 - nv, 4.0)) * (0.35 + 0.65 * sky); a *= 0.32; }
    else if (m == 7) { vec2 q = vU / vec2(0.3, 0.22); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fd = fade(0.22, px); a *= mix(1.0, 0.72 + 0.56 * h2(vec2(floor(q.x), row)), fd) * (0.84 + 0.32 * vn(vU * 0.6)); a *= 1.0 - 0.5 * fd * max(smoothstep(0.10, 0.0, f.y), smoothstep(0.045, 0.0, min(f.x, 1.0 - f.x))); gloss = 0.15; }
    else if (m == 8) { vec3 R = reflect(-V, N); shine = skyAt(normalize(vec3(R.x, abs(R.y) + 0.02, R.z))) * (0.045 + 0.60 * pow(1.0 - nv, 5.0)) * (0.3 + 0.7 * sky); }
    else if (m == 9) { vec3 R = reflect(-V, N); a *= 1.0 - 0.3 * max(groove(vU.x, 1.05, 0.02, px), groove(vU.y, 1.68, 0.02, px)); a = mix(a, vec3(0.30, 0.34, 0.42), 0.5 * max(groove(vU.x, 1.05, 0.012, px), groove(vU.y, 1.68, 0.012, px))); shine = skyAt(normalize(vec3(R.x, abs(R.y), R.z))) * (0.05 + 0.5 * pow(1.0 - nv, 5.0)); }
    else if (m == 10) a *= (0.8 + 0.4 * vn(vU * vec2(26.0, 2.2))) * (0.9 + 0.2 * vn(vU * 3.0));
    else if (m == 12) { a *= (0.94 + 0.1 * vn(vU * 0.8)) * (0.985 + 0.03 * vn(vU * 22.0)); a *= mix(vec3(0.84, 0.83, 0.78), vec3(1.0), smoothstep(0.0, 0.7, vP.y + 0.3 * vn(vU * 1.6))); }
    // (the leisure centre's, tools/cage/centre.mjs: its ribbed band, its white boards, a picture off its own sheet)
    else if (m == 20) { float r = vU.y / 0.2, fd = fade(0.13, fwidth(vU.y)), s = sin(r * 6.2832); a *= mix(1.0, 0.80 + 0.22 * s + 0.08 * sin(r * 12.566), fd) * (0.94 + 0.12 * vn(vU * vec2(0.16, 0.5))); a *= 1.0 - 0.2 * groove(vU.x, 5.0, 0.014, px); N = normalize(N + vec3(0.0, 1.0, 0.0) * cos(r * 6.2832) * 0.28 * fd); a *= 1.0 - 0.34 * sun * max(0.0, -cos(r * 6.2832)) * fd; float g = vn(vec2(vU.x * 7.0, vU.y * 0.5)); a *= mix(vec3(1.0), vec3(0.80, 0.77, 0.70), 0.45 * smoothstep(0.55, 0.95, g)); gloss = max(gloss, 0.12); }
    else if (m == 21) { float r = fract(vU.y / 0.2); a *= (0.97 + 0.06 * vn(vU * vec2(0.4, 3.0))) * mix(1.0, 0.95 + 0.07 * r, fade(0.16, px)) * (1.0 - 0.34 * groove(vU.y, 0.2, 0.006, fwidth(vU.y))); gloss = max(gloss, 0.1); }
    else if (m == 22) { vec3 t = texture2D(uCentre, vU).rgb; a *= mix(vec3(dot(t, vec3(0.3, 0.6, 0.1))), t, 0.84) + 0.006; vec3 R = reflect(-V, N); shine = skyAt(normalize(vec3(R.x, abs(R.y) * 0.9 + 0.05, R.z))) * 0.35 * pow(1.0 - nv, 4.0) * sky; }
    else if (m == 23) { float w = vn(vU * vec2(6.0, 1.4) + vP.xz), v2 = vn(vP.xz * 3.1 + vP.y * 2.3); a *= 0.84 + 0.20 * v2 + 0.12 * w; a = mix(a, vec3(dot(a, vec3(0.3, 0.6, 0.1))) * 1.5 + 0.03, 0.10 + 0.22 * max(0.0, N.y) + 0.16 * smoothstep(0.55, 0.9, w)); gloss = max(gloss, 0.25); }
    // (its old render: brown runs down from the top, and hairline cracks)
    else if (m == 25) { a *= (0.94 + 0.1 * vn(vU * 0.8)) * (0.985 + 0.03 * vn(vU * 22.0)); float r1 = vn(vec2(vU.x * 4.3, vP.y * 0.22 + 5.0)), r2 = vn(vec2(vU.x * 15.0 + 3.0, vP.y * 0.4)), run = smoothstep(0.50, 0.92, r1) * 0.55 + smoothstep(0.58, 0.95, r2) * 0.45 * fade(0.1, px); a *= mix(vec3(1.03), vec3(0.82, 0.78, 0.70), run * 0.36); float ck = abs(vn(vU * vec2(0.9, 0.5) + 31.0) - 0.5) / 0.75; a *= 1.0 - 0.34 * min(1.0, 0.008 / max(px, 0.004)) * (1.0 - smoothstep(0.003 + px * 0.5, 0.008 + px * 1.2, ck)) * smoothstep(0.52, 0.62, vn(vU * 0.37 + 9.0)); a *= mix(vec3(0.84, 0.81, 0.74), vec3(1.0), smoothstep(0.0, 0.6, vP.y + 0.3 * vn(vU * 1.6))); }
    else if (m == 24) { vec2 q = vU / vec2(0.225, 0.075); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q); float fd = fade(0.11, px), e = max(smoothstep(0.040 + px * 2.0, 0.0, min(f.x, 1.0 - f.x)), smoothstep(0.10 + px * 6.0, 0.0, min(f.y, 1.0 - f.y))), h = h2(vec2(floor(q.x), row)); a *= mix(vec3(0.94), mix(vec3(0.72, 0.78, 0.86), vec3(1.20, 1.10, 1.02), h), fd) * (0.84 + 0.20 * vn(vU * 0.6) + 0.12 * vn(vU * vec2(0.35, 1.9) + 7.0)); a = mix(a, vec3(0.235, 0.195, 0.160), e * 0.62 * fd); }
    else a *= 0.95 + 0.1 * vn(vU * 3.0 + vP.xz);
    vec3 li = lit(N, sky, sun, vX.w) + ${PAVED}; if (uStr.r > 0.1) li += uStr * lamped(vP, N); vec3 c = a * li * (1.0 - 0.16 * uWet) + shine;
    if (gloss > 0.0) { vec3 H = normalize(V + uSun); c += gloss * (1.0 + uWet) * (pow(max(0.0, dot(N, H)), 24.0) * uSunC * sun * 0.5 + skyAt(reflect(-V, N)) * 0.10 * pow(1.0 - nv, 3.0) * sky); }
    if (abs(vC.w - 0.62) < 0.02) { float on = smoothstep(0.15, 0.6, uNight); float g = 1.0 - smoothstep(0.24, 0.42, dot(a, vec3(0.333))); c = mix(c, vec3(1.25, 0.70, 0.27) * (0.42 + 1.9 * dot(a, vec3(0.333))) * (0.55 + 0.9 * vn(vP.xz * 1.3 + vP.y * 1.1)), on * g); } else { bool rm = abs(vC.w - 0.7) < 0.02; if (!rm) c = mix(c, a * 1.7, vC.w);
      // (the leisure centre's own, 0.7: a room with its white lights on after dark; and its pictures that are lit)
      if (rm || (m == 22 && vC.w > 0.18)) { float on = smoothstep(0.15, 0.6, uNight); c = mix(c, m == 6 ? vec3(0.98, 0.90, 0.72) * (0.30 + 0.55 * vn(vP.xz * 1.3 + vP.y * 1.1)) : a * vec3(1.75, 1.64, 1.40) + vec3(0.020, 0.018, 0.014), on * 0.92); } } gl_FragColor = vec4(air(c, vP), 1.0);` + OUT;
const SH = {
  world: [`attribute vec2 aU; attribute vec4 aC, aL, aX, aN; uniform vec4 uF; uniform vec2 uOut, uHi; varying vec2 vU; varying vec4 vC, vX; varying vec3 vN, vP; flat varying float vM;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0);
    // (the camera's out behind this end: its boards go down out of the way, or a ball up against them can't be seen)
    float az = abs(w.z); if (az > ${num(L - 0.05)} && az < ${num(L + 2.0)} && abs(w.x) < ${num(W + 0.4)} && w.y < 1.35) w.y *= 1.0 - 0.97 * (w.z > 0.0 ? uOut.x : uOut.y);
    // (and the side television's on: only a low kerb of it, or the back of a board's a black bar across the picture)
    if (w.x > ${num(W - 0.05)} && w.x < ${num(W + 0.3)} && w.y < 1.4) w.y *= 1.0 - 0.86 * smoothstep(${num(W + 1.0)}, ${num(W + 4.0)}, cameraPosition.x);
    vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vX = vec4(aX.x, mix(aX.y, aX.w, uHi.x), aX.z, dot(aL * aL, uF)); vec3 n = aN.xyz / 127.0; vN = mat3(modelMatrix) * n; vM = aN.w; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, STUFF],
  // glass you see through: a tint (aC.a how much), and the sky in it, the more the flatter you look at it (the porch of the leisure centre, js/levels/outside.js)
  clear: [`attribute vec2 aU; attribute vec4 aC, aL, aX, aN; uniform vec4 uF; uniform vec2 uHi; varying vec4 vC, vX; varying vec3 vN, vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vC = vec4(aC.rgb * aC.rgb, aC.a); vX = vec4(aX.x, mix(aX.y, aX.w, uHi.x), aX.z, dot(aL * aL, uF)); vN = aN.xyz / 127.0; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `varying vec4 vC, vX; varying vec3 vN, vP; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float sky = vX.x, f = (0.05 + 0.75 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0)) * (1.0 - 0.9 * max(0.0, vC.a - 0.3)); vec3 R = reflect(-V, N), c = vC.rgb * (lit(N, sky, vX.y, vX.w) + ${PAVED}), s = skyAt(normalize(vec3(R.x, abs(R.y) * 0.9 + 0.06, R.z))) * (0.3 + 0.7 * sky); float a = vC.a + (1.0 - vC.a) * f; gl_FragColor = vec4(air(mix(c, s, f / a), vP), a);` + OUT],
  // every parked car of one sort: one shape, each where and whichever way it was left, in its own paint (aT); what light there is there from the land's own picture
  cars: [`attribute vec2 aU; attribute vec4 aC, aN, aT; attribute vec3 aA; uniform sampler2D uGL; uniform vec2 uHi; varying vec2 vU; varying vec4 vC, vX; varying vec3 vN, vP; flat varying float vM;
  void main() { float s = sin(aA.z), c = cos(aA.z); vec3 p = (modelMatrix * vec4(position, 1.0)).xyz, n = aN.xyz / 127.0; vec4 w = vec4(p.x * c + p.z * s + aA.x, p.y, p.z * c - p.x * s + aA.y, 1.0); if (aT.r + aT.g + aT.b == 0.0) w.y = -60.0; vec4 l = texture2D(uGL, (aA.xy - LAND0) / LANDS); vU = aU; vC = vec4(aC.rgb * aC.rgb * (abs(aN.w - 8.0) < 0.5 ? aT.rgb * aT.rgb : vec3(1.0)), 0.0); vX = vec4(0.72 + 0.28 * smoothstep(0.2, 1.1, p.y), max(aT.a, uHi.x), 0.0, l.b * l.b); if (p.y < 0.5) vX.x *= 0.55 + 0.9 * p.y; vN = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); vM = aN.w; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, STUFF],

  // a tuft of grass: five blades, each tuft where it is, turned and as tall as it is (aG), in the ground's own green and light (js/levels/outside.js: only there in the opening)
  tuft: [`attribute vec4 aG; attribute float aH; uniform float uT; uniform vec2 uHi; uniform sampler2D uSunMap; varying vec3 vC; ${LAMPED}
  ` + LIT + `
  void main() { float s = sin(aG.z), c = cos(aG.z), y = position.y; vec3 p = position * aG.w; p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); p.xz += y * y * aG.w * 0.16 * vec2(sin(uT * 1.7 + aG.x * 0.9), cos(uT * 1.4 + aG.y * 0.8)); vec3 w = vec3(aG.x, 0.0, aG.y) + p; vec2 q = clamp((aG.xy - LAND0) / LANDS, 0.002, 0.998); vec4 l = texture2D(uGL, q); float v = texture2D(uSunMap, vec2(0.5 * q.x + 0.5 * uHi.x, q.y * LANDH)).r;
    vec3 col = mix(vec3(0.118, 0.150, 0.046), vec3(0.235, 0.205, 0.085), step(0.78, aH) * 0.7 + 0.3 * aH) * (0.55 + 0.85 * y) * (0.8 + 0.4 * fract(aH * 7.0)); vC = air(col * (lit(normalize(vec3(p.x, 0.16, p.z)), l.r, v * v, l.b * l.b) + uStr * l.g * l.g), w); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
  `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0);` + OUT],
  // leaves: pictures of them on cards (tools/cage/place.mjs leaves), stirring a bit; the light comes through them too
  leaf: [`attribute vec2 aU; attribute vec4 aC, aL, aX, aN; uniform vec4 uF; uniform float uT; varying vec2 vU; varying vec4 vC; varying vec3 vL, vP; ${LAMPED}
  ` + LIT.replace('uniform vec4 uF;', '') + `uniform vec2 uHi; void main() { vec4 w = modelMatrix * vec4(position, 1.0); float k = min(0.16, w.y * 0.016); w.xz += k * vec2(sin(uT * 1.3 + w.x * 0.7 + w.y), cos(uT * 1.1 + w.z * 0.6 + w.y * 1.3)); vec3 n = normalize(aN.xyz); vU = aU; vC = vec4(aC.rgb * aC.rgb, 1.0);
    float sun = mix(aX.y, aX.w, uHi.x); vP = w.xyz; vL = lit(n, aX.x, sun, dot(aL * aL, uF)) + uStr * lamped(w.xyz, n) + uSunC * mix(vec3(0.9, 1.0, 0.35), vec3(0.9, 1.0, 0.62), uHi.x) * (0.25 * sun + 0.75 * max(sun, 0.35)) * mix(0.75, 0.16, uHi.x) * pow(max(0.0, dot(normalize(w.xyz - cameraPosition), uSun)), 2.0);      // (the sun behind them: they light up from inside)
    gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `uniform sampler2D uLeaf; varying vec2 vU; varying vec4 vC; varying vec3 vL, vP; void main() { vec4 t = texture2D(uLeaf, vU); float px = length(fwidth(vU)) * 700.0, a = t.a * (1.0 + 0.22 * min(4.0, px)); if (vU.x > 0.035 || abs(vU.y - 0.625) > 0.03) a *= smoothstep(0.08, 0.32, abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), normalize(cameraPosition - vP))));      // (one seen edge-on is a streak: gone)
    a = clamp((a - 0.42) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; gl_FragColor = vec4(air(t.rgb * vC.rgb * 2.5 * vL, vP), a);` + OUT],

  // the mesh of a fence, or a goal's net: wires as far as they can be seen, a veil further off. aC.a: how big its holes are
  mesh: [`attribute vec2 aU; attribute vec4 aC, aL; uniform vec4 uF; varying vec2 vU; varying vec4 vC; varying float vL; varying vec3 vP;
  void main() { vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vL = dot(aL * aL, uF); vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  LIT + `varying vec2 vU; varying vec4 vC; varying float vL; varying vec3 vP; void main() { vec2 q = vU / vC.a, f = fwidth(q) + 1e-4, d = abs(fract(q + 0.5) - 0.5), w = vec2(0.045), l = clamp((w - d) / f + 0.5, 0.0, 1.0); float far = smoothstep(0.28, 0.7, max(f.x, f.y)), a = mix(max(l.x, l.y), 0.20, far); gl_FragColor = vec4(air(vC.rgb * (uAmb * 0.9 + uGlow * 0.4 + uSunC * 0.55 + uFC * (0.25 + 0.5 * vL)), vP), a);` + OUT],

  // THE ASTROTURF (js/levels/lawn.js's sum; the light on it's two small pictures, tools/cage/build.mjs)
  turf: [`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + GLINT + SUNNY + `uniform sampler2D uAstro, uLA, uLB; uniform float uT; varying vec3 vP;` + LAWN(PITCH) + `
  void main() {
    vec2 p = vP.xz, f = max(fwidth(p), 1e-4), q = (p - LIGHT0) / LIGHTS; vec4 la = texture2D(uLA, q), lb = texture2D(uLB, q); vec3 V = normalize(cameraPosition - vP); float px = max(f.x, f.y);
    float lum = texture2D(uAstro, p / 1.1).r * 3.3, lum2 = texture2D(uAstro, vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 2.7).r * 3.3, big = vn(p * 0.19 + 7.0), mid = vn(p * 1.3), wear = lb.g;      // (lum: 1 on average)
    // the brush: it's dragged up and down the pitch, so the fibres lie in faint long streaks, a pass two metres wide, each lying a touch more away from you or towards you
    float streak = vn(vec2(p.x * 2.3, p.y * 0.07)) * 0.6 + vn(vec2(p.x * 7.0, p.y * 0.16)) * 0.4, pass = sin(3.14159 * (p.x / 2.05 + 0.10 * vn(vec2(p.y * 0.13, 3.0))));
    vec3 c = mix(GREEN, GREEN2, 0.15 + 0.5 * big + 0.28 * (streak - 0.5)) * (0.90 + 0.20 * streak) * (1.0 + 0.055 * clamp(pass * 5.0, -1.0, 1.0) * sign(V.z)) * (0.52 + 0.48 * lum) * (0.82 + 0.18 * lum2);
    float gone = smoothstep(0.30, 1.0, wear + (mid - 0.5) * 0.5 + (big - 0.5) * 0.2); c = mix(c, mix(CRUMB, SAND, smoothstep(0.35, 0.9, mid * 0.6 + lum2 * 0.35)), gone * 0.48); c = mix(c, SAND * 0.8, 0.10 * smoothstep(0.55, 0.9, big));      // (where it's worn: flattened, rubber and sand)
    c *= 1.0 - 0.20 * (1.0 - smoothstep(0.008 - f.y, 0.016 + f.y, abs(fract(p.y / 4.0 + 0.5) - 0.5) * 4.0)) * min(1.0, 0.02 / max(f.y, 0.01));      // (the seams, every four metres)
    float l = max(lines(p, f), areas(p, f)); l *= mix(1.0, smoothstep(0.35, 0.9, lum + 0.3), 0.6 * (1.0 - smoothstep(0.006, 0.03, px))) * (0.96 - 0.14 * mid) * (1.0 - 0.4 * gone * mid); c = mix(c, CHALK * (0.76 + 0.24 * min(lum, 1.3)), clamp(l, 0.0, 1.0));
    float flood = dot(la * la, uF), sun = sunFine(p), to = max(0.0, dot(normalize(vP.xz - cameraPosition.xz + 1e-4), normalize(uSun.xz))); vec3 li = lit(vec3(0.0, 1.0, 0.0), lb.r, sun * (0.92 + 0.22 * (lum - 1.0) * (1.0 - uHi.x)), flood) + uSunC * sun * (1.0 - uHi.x) * 0.22 * to * to; float pool = uWet * smoothstep(0.62, 0.95, mid * 0.35 + big * 0.25 + gone * 0.55); c *= 1.0 - 0.26 * uWet - 0.22 * pool; vec3 col = c * li;
    vec2 n = vec2(lum - 1.0, lum2 - 1.0) * 0.14; float sheen = 0.016 * glint(vP, V, n, 18.0) * (0.3 + 0.7 * lum); col += skyAt(vec3(-V.x, V.y, -V.z)) * 0.05 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0) * lb.r;      // (plastic: it catches the light lying low across it)
    if (uWet > 0.0) { vec2 dq = p * 26.0; float drop = step(0.965, h2(floor(dq) + floor(uT * 7.0))) * smoothstep(0.5, 0.2, length(fract(dq) - 0.5)) * 1.6;      // (round ones: close to, a whole square lit up was a tile)
       sheen += uWet * ((0.50 * glint(vP, V, n * 1.1, 60.0) + 0.10 * glint(vP, V, n * 1.6, 9.0)) * (0.30 + 0.70 * lum) + pool * (0.45 * glint(vP, V, n * 0.16 + 0.02 * sin(p * 9.0 + uT * 3.0), 420.0) + 0.02) + 0.10 * drop * flood * (1.0 - smoothstep(0.02, 0.09, f.y))); }
    col += uFC * sheen * lb.r + uAmb * uWet * (0.12 + 0.4 * pool) * pow(1.0 - V.y, 2.0); gl_FragColor = vec4(air(col, vP), 1.0);` + OUT],
  nets: NET, fans: FAN,

  // THE LAND: flat shapes laid on each other, last on top, each soft or hard at its edge (tools/cage/heap.mjs LAND has the same numbers)
  ground: [`attribute vec2 aU; attribute vec4 aC, aM; varying vec3 vP; varying vec4 vC; varying vec2 vU; flat varying float vM; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = aM.x;
    gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + NOISE + SUNNY + GLINT + `uniform sampler2D uTurf, uGL; varying vec3 vP; varying vec4 vC; varying vec2 vU; flat varying float vM;
  float stones(vec2 p, float k) { vec2 q = p * k, i = floor(q), o = fract(q) - 0.5 - (vec2(h2(i), h2(i + 7.0)) - 0.5) * 0.55; float h = h2(i + 3.0); return (1.0 - smoothstep(0.16 + 0.20 * h, 0.34 + 0.20 * h, length(o * vec2(1.0, 0.8 + 0.5 * h)))) * (h2(i + 13.0) * 2.0 - 1.0); }
  float fade2(float size, float px) { return 1.0 - smoothstep(size * 0.25, size * 0.75, px); }
  float seam(float x, float every, float w, float px) { float d = abs(fract(x / every + 0.5) - 0.5) * every; return (1.0 - smoothstep(w - px * 0.5, w + px * 0.7, d)) * min(1.0, w * 2.2 / max(px, 1e-4)); }
  void main() { vec2 p = vP.xz; int m = int(vM + 0.5); vec4 l = texture2D(uGL, (p - LAND0) / LANDS); float px = max(fwidth(p.x), fwidth(p.y)), big = vn(p * 0.045 + 3.0), mid = vn(p * 0.37), fin = vn(p * 2.3), a = vC.a, wet = uWet, shine = 0.0; vec3 c = vC.rgb;
    if (a < 0.995 && m != 8 && m != 12 && m != 15 && m != 17) { float e = 1.0 - abs(2.0 * a - 1.0), k = min(0.5, 0.12 + px * 2.0), near = 1.0 - smoothstep(0.01, 0.06, px); a = smoothstep(0.5 - k, 0.5 + k, a + e * ((fin - 0.5) * 0.30 + (mid - 0.5) * 0.35 + near * ((vn(p * 9.0) - 0.5) * 0.45 + (vn(p * 27.0) - 0.5) * 0.55))); }
    if (m == 0 || m == 1 || m == 13) { vec3 t = texture2D(uTurf, p / 2.1).rgb, t2 = texture2D(uTurf, vec2(p.y, -p.x) / 7.3).rgb; float lum = dot(t, vec3(0.3, 0.6, 0.1)) * 12.9, l2 = dot(t2, vec3(0.3, 0.6, 0.1)) * 12.9; c *= (0.40 + 0.60 * lum) * (0.62 + 0.38 * l2) * (0.74 + 0.30 * big + 0.24 * mid); float dry = smoothstep(0.46, 0.84, 0.5 * big + 0.35 * mid + 0.15 * fin) * (m == 1 ? 0.50 : 0.20); c = mix(c, vec3(dot(c, vec3(0.4, 0.55, 0.05))) * vec3(1.22, 1.06, 0.58), dry); c *= 1.0 - 0.28 * smoothstep(0.55, 0.9, vn(p * 0.16 + 21.0)); c = mix(c, vec3(dot(c, vec3(0.30, 0.60, 0.10))) * vec3(1.16, 1.04, 0.62), 0.46); if (m == 13) c *= 0.95 + 0.10 * smoothstep(-0.15, 0.15, sin(vU.x * 0.7)); wet *= 0.3; }
    else if (m == 2) { float near = 1.0 - smoothstep(0.012, 0.045, px), st = vn(p * 21.0), s2 = vn(p * 47.0 + 5.0); c *= (0.84 + 0.18 * fin) * (0.84 + 0.30 * mid) * mix(1.0, 0.70 + 0.62 * (0.55 * st + 0.45 * s2), near); c = mix(c, c * vec3(0.72, 0.70, 0.66), 0.55 * smoothstep(0.60, 0.80, vn(p * vec2(0.8, 1.1) + 31.0))); c = mix(c, vec3(0.42, 0.40, 0.37), near * 0.35 * smoothstep(0.74, 0.86, s2)); }      // (trodden stone: grit in it from close to, damp patches)
    else if (m == 3) { float pat = vn(vU * vec2(0.09, 0.31)); c *= (0.87 + 0.14 * fin) * (0.84 + 0.22 * mid + 0.12 * pat); c *= 1.0 - 0.20 * smoothstep(0.66, 0.84, vn(p * 0.9 + 9.0)); c *= 1.0 - 0.12 * seam(vU.x, 9.0, 0.03, px) - 0.12 * seam(vU.y, 11.0, 0.03, px); shine = 0.5; }
    else if (m == 4) { c *= (0.90 + 0.13 * fin) * (0.90 + 0.18 * mid); c *= 0.97 + 0.06 * vn(vec2(vU.x * 0.05, vU.y * 1.6)); shine = 0.7; }
    else if (m == 5) { float s = max(seam(vU.x, 4.0, 0.018, px), seam(vU.y, 4.0, 0.018, px)); c *= (0.92 + 0.10 * fin) * (0.88 + 0.22 * mid) * (0.95 + 0.10 * h2(floor(vU / 4.0 + 0.5))); c *= 1.0 - 0.18 * smoothstep(0.62, 0.84, vn(vec2(p.x * 0.5, p.y * 1.9))); c *= 1.0 - 0.36 * s; shine = 0.5; }
    else if (m == 6) { float r = length(vU * vec2(1.0, 1.06) + (mid - 0.5) * 0.5), t = 0.0; t += smoothstep(0.55, 0.1, abs(r - 10.5)) * 0.8 + smoothstep(0.35, 0.05, abs(r - 8.6)) * 0.55 + smoothstep(0.3, 0.05, abs(r - 12.2)) * 0.4; float r2 = length(vU - vec2(4.5, -4.0)), r3 = length(vU - vec2(-5.0, 5.5)); t += smoothstep(0.3, 0.05, abs(r2 - 4.2)) * 0.5 + smoothstep(0.3, 0.05, abs(r3 - 3.6)) * 0.45; c *= (0.92 + 0.10 * fin) * (0.90 + 0.18 * mid) * (1.0 + 0.10 * smoothstep(9.0, 2.0, r)); c *= 1.0 - 0.17 * t * (0.6 + 0.4 * fin); shine = 0.9; }
    else if (m == 7) { float st = smoothstep(0.5, 0.8, 0.5 * mid + 0.5 * fin); c *= (0.72 + 0.3 * mid + 0.2 * fin) * (0.82 + 0.4 * big); c = mix(c, c * vec3(1.18, 1.16, 1.12), st); }
    else if (m == 8) { c *= 0.9 + 0.14 * fin; a *= 0.86 - 0.3 * smoothstep(0.45, 0.8, fin); }
    else if (m == 9) c *= 0.8 + 0.35 * mid + 0.15 * fin;
    else if (m == 10) { c *= (0.9 + 0.14 * fin) * (0.93 + 0.14 * h2(floor(vU / 0.6))); c *= 1.0 - 0.30 * max(seam(vU.x + 0.3, 0.6, 0.008, px), seam(vU.y + 0.3, 0.6, 0.008, px)); }
    else if (m == 14) { float tar = 1.0 - smoothstep(0.052, 0.066, c.r - c.b), n1 = 1.0 - smoothstep(0.003, 0.010, px), n2 = 1.0 - smoothstep(0.007, 0.026, px), n3 = 1.0 - smoothstep(0.02, 0.07, px), blot = vn(p * 0.52 + 9.0), mk = vn(p * 0.23 + 17.0); c *= (0.945 + 0.06 * mid + 0.05 * big) * (1.0 + (1.0 - 0.7 * tar) * (0.06 * (fin - 0.5) + 0.07 * (vn(p * 7.3) - 0.5))); c *= 1.0 + mix(0.52, 0.40, tar) * n1 * stones(p, mix(118.0, 150.0, tar)) + 0.44 * (1.0 - tar) * n2 * stones(p + 7.3, 54.0) + n3 * (0.10 * (1.0 - 0.6 * tar) * (vn(p * 19.0) - 0.5) + 0.24 * (vn(p * 47.0 + 3.0) - 0.5)); c += vec3(0.20, 0.19, 0.165) * (1.0 - tar) * n2 * step(0.66, stones(p + 19.0, 62.0)); c *= 1.0 - 0.10 * smoothstep(0.58, 0.90, blot) - 0.06 * smoothstep(0.60, 0.80, vn(p * vec2(1.9, 1.4) + 40.0)); c *= 1.0 + 0.07 * smoothstep(0.62, 0.80, vn(p * 0.34 + 71.0));
      float ck = (1.0 - smoothstep(0.0012, 0.0036 + px * 0.35, abs(mk - 0.52 + 0.035 * (fin - 0.5)))) * smoothstep(0.52, 0.66, vn(p * 0.11 + 5.0)) * (1.0 - smoothstep(0.01, 0.05, px)); c *= 1.0 - 0.42 * ck; shine = 0.4; }      // (old concrete, worn till the stones in it show: fine gravel from close to, faint stains, a crack here and there)
    else if (m == 15) { float k = vn(p * 0.55 + 3.0), w = vn(p * 1.9 + 23.0); a *= (0.34 + 0.66 * smoothstep(0.34, 0.66, k)) * (0.62 + 0.55 * vn(p * 8.0)); c = mix(c, vec3(0.095, 0.095, 0.050), 0.7 * smoothstep(0.66, 0.80, w)); }      // (a joint between slabs: there, then gone, something growing in it)
    else if (m == 16) { vec3 t = texture2D(uTurf, p / 1.7).rgb, t2 = texture2D(uTurf, vec2(p.y, -p.x) / 5.9).rgb; float lum = dot(t, vec3(0.3, 0.6, 0.1)) * 12.9, l2 = dot(t2, vec3(0.3, 0.6, 0.1)) * 12.9, s = 0.42 * mid + 0.36 * vn(p * 1.25 + 11.0) + 0.22 * fin, near = 1.0 - smoothstep(0.010, 0.040, px), tone = (0.58 + 0.42 * lum) * (0.80 + 0.20 * l2);
      float gold = clamp((c.r - c.g) * 16.0 + 0.40, 0.0, 1.0); c *= tone * (0.92 + 0.14 * big); c = mix(c, vec3(0.250, 0.196, 0.092) * tone * (0.9 + 0.2 * fin), gold * smoothstep(0.38, 0.70, s) * 0.62); c = mix(c, c * vec3(0.82, 0.90, 0.80), smoothstep(0.50, 0.76, 0.35 * vn(p * 1.33 + 31.0) + 0.40 * vn(p * 3.7 + 7.0) + 0.25 * fin) * 0.75);
      { float cl = 0.55 * vn(p * 9.0 + 2.0) + 0.45 * vn(p * 24.0 + 60.0), nr = 1.0 - smoothstep(0.016, 0.060, px); c *= mix(1.0, 0.62 + 0.76 * cl, nr); c = mix(c, vec3(0.262, 0.212, 0.108) * (0.6 + 0.8 * cl), nr * (0.25 + 0.75 * gold) * smoothstep(0.50, 0.68, vn(p * 15.0 + 80.0)) * 0.55); }
      c = mix(c, vec3(0.165, 0.128, 0.090) * (0.75 + 0.5 * fin), smoothstep(0.80, 0.90, 0.75 * vn(p * 0.71 + 53.0) + 0.25 * fin) * 0.6); c = mix(c, c * vec3(1.16, 1.18, 1.22) + 0.006, smoothstep(0.55, 0.72, vn(p * 0.29 + 90.0)) * 0.55); c += vec3(0.27, 0.28, 0.25) * (1.0 - smoothstep(0.02, 0.085, px)) * step(0.70, stones(p + 3.1, 19.0)) * smoothstep(0.50, 0.66, 0.6 * vn(p * 0.8 + 70.0) + 0.4 * vn(p * 3.1 + 12.0)) * (1.0 - gold) * 0.75; wet *= 0.3; }      // (rough grass nobody's watered: olive, patches of straw and of darker green, soil showing, clover in flower)
    else if (m == 17) { c = vec3(0.0); a *= min(1.0, uSunC.r) * smoothstep(0.55, 0.75, uSun.y); }      // (what a lamp post throws across the ground with the high sun: too thin for the land's own picture of it)
    else if (m == 11) { c *= 0.9 + 0.2 * mid; c = mix(c, vec3(0.8), 0.6 * seam(vU.x, 1.22, 0.03, px)); }
    // (the leisure centre's brick paving: herringbone square to its front, small, dull pink, brown and grey by turns; damp patches; from far off it's all one mauve brown)
    else if (m == 20) { vec2 q = vU / 0.0925 + 0.12 * (vec2(vn(p * 1.7), vn(p * 1.7 + 9.0)) - 0.5), i = floor(q), f = fract(q); float k = mod(i.x - i.y, 4.0), fd = 1.0 - smoothstep(0.030, 0.115, px); vec2 b = k < 1.5 ? vec2(i.x - k, i.y) : vec2(i.x, k > 2.5 ? i.y : i.y - 1.0), e = k < 1.5 ? vec2(f.x + k, f.y) : vec2(f.x, k > 2.5 ? f.y : f.y + 1.0), s = k < 1.5 ? vec2(2.0, 1.0) : vec2(1.0, 2.0); float ed = min(min(e.x, s.x - e.x), min(e.y, s.y - e.y)), h = h2(b), h3 = h2(b + 37.0), jw = 0.045 + px * 5.0;
      vec3 t = h < 0.44 ? vec3(1.13, 1.05, 1.02) : h < 0.72 ? vec3(1.05, 1.02, 0.99) : h < 0.89 ? vec3(0.93, 0.99, 0.97) : vec3(0.79, 0.86, 0.88); t *= 0.92 + 0.16 * h3; t *= 1.0 + fd * (0.30 * (vn(p * 62.0) - 0.5) + 0.22 * (vn(p * 21.0 + 8.0) - 0.5)); float jo = (1.0 - smoothstep(jw * 0.5, jw + 0.03, ed)) * min(1.0, 0.10 / (px * 10.0 + 0.02)), sand = smoothstep(0.50, 0.72, vn(p * 0.55 + 3.0)); vec3 jc = mix(vec3(0.42, 0.39, 0.36), vec3(1.14, 1.07, 1.01), sand * 0.62); jc = mix(jc, vec3(0.46, 0.56, 0.28), 0.85 * smoothstep(0.56, 0.70, 0.7 * vn(p * 0.9 + 60.0) + 0.3 * vn(p * 6.0)));
      c *= mix(vec3(1.0), t * mix(vec3(1.0), jc, jo * 0.85), fd) * (0.90 + 0.10 * fin + 0.08 * (vn(p * 31.0) - 0.5) * fd) * (0.86 + 0.22 * mid); c *= 1.0 - 0.22 * smoothstep(0.52, 0.80, vn(p * vec2(0.42, 0.33) + 21.0)) - 0.10 * smoothstep(0.55, 0.8, vn(p * 1.1 + 50.0)); shine = 0.35; }
    // (and the row of them on end along its kerb)
    else if (m == 21) { float q = vU.y / 0.097, f = fract(q), h = h2(vec2(floor(q), 5.0)), fd = 1.0 - smoothstep(0.030, 0.115, px); c *= mix(vec3(1.0), (h < 0.5 ? vec3(1.10, 0.98, 0.95) : h < 0.85 ? vec3(0.98, 0.95, 0.92) : vec3(0.84, 0.92, 0.94)) * (1.0 - 0.5 * (1.0 - smoothstep(0.02 + px * 3.0, 0.06 + px * 3.0, min(f, 1.0 - f)))), fd) * (0.90 + 0.16 * mid); shine = 0.35; }
    vec2 fq = (p - FINE0) / FINES; float inn = smoothstep(0.0, 0.02, min(min(fq.x, fq.y), min(1.0 - fq.x, 1.0 - fq.y))), sun = mix(sunLand(p), sunFine(p), inn); vec3 li = lit(vec3(0.0, 1.0, 0.0), l.r, sun, l.b * l.b) + uStr * l.g * l.g; vec3 V = normalize(cameraPosition - vP); float pud = uWet * shine * smoothstep(0.55, 0.72, big * 0.3 + mid * 0.45 + fin * 0.25);
    c = c * li * (1.0 - 0.34 * wet - 0.25 * pud); if (uWet > 0.0 && shine > 0.0) c += uFC * (0.30 * shine * glint(vP, V, vec2(fin - 0.5, mid - 0.5) * 0.10, 90.0) * (0.4 + 0.6 * fin) + pud * 1.3 * glint(vP, V, vec2(fin - 0.5, mid - 0.5) * 0.012, 700.0)); c += skyAt(vec3(-V.x, max(0.02, V.y), -V.z)) * l.r * (shine * 0.10 * pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0) + pud * (0.06 + 0.9 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0)));
    gl_FragColor = vec4(air(c, vP), a);` + OUT],

  // the sky, behind everything however far the camera sees: pale and warm to the west where the sun's just gone, long thin cloud
  sky: [`varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`,
  NOISE + SKY + `uniform vec3 uClA, uClB, uDisc; uniform float uT, uCloud; varying vec3 vD;
  float fb(vec2 p) { float s = 0.0, a = 0.53; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.62, 1.23, -1.23, 1.62) * p + 7.3; a *= 0.5; } return s; }
  void main() { vec3 d = normalize(vD), c = skyAt(d); float h = max(d.y, 0.0), sd = max(0.0, dot(d, uSun)), w = pow(0.5 + 0.5 * sd, 7.0), k, low = smoothstep(0.015, 0.16, h); vec2 s = d.xz / (h + 0.24), q = vec2(vn(s * 0.9 + 4.0), vn(s * 0.9 + 23.0)) - 0.5; vec3 cl;
    if (uCloud > 0.95) {      // (a low grey lid: lumps in it, darker underneath, thin places the light comes through)
      vec2 e = s * 2.4 + q * 0.5 + uT * 0.004; float a = fb(e), b = fb(e + vec2(0.12, 0.17)), lump = smoothstep(0.34, 0.62, a), thin = smoothstep(0.46, 0.68, fb(s * 1.3 - q * 0.5 + 41.0)); cl = mix(uClA, uClB, 0.35 * w + 0.65 * thin) * 0.92 * (0.56 + 0.58 * lump + 1.7 * clamp(a - b, -0.16, 0.16)) * (1.0 + 0.24 * thin); k = low; c = mix(c, mix(c, cl, 0.95), k);
    } else {      // (thin high wisps, and a few small puffs low down)
      vec2 r = mat2(0.83, -0.56, 0.56, 0.83) * s; float f = fb(r * vec2(1.2, 2.5) + q * 2.6 + uT * 0.003), g = fb(s * 3.3 + q * 0.7 + 31.0 + uT * 0.004), more = 0.30 * (uCloud - 0.38), wisp = smoothstep(0.49 - more, 0.90 - more, f) * (0.40 + 0.60 * smoothstep(0.30, 0.70, vn(r * vec2(5.0, 14.0) + q * 8.0))), puff = smoothstep(0.60 - more, 0.74 - more, g) * smoothstep(0.50, 0.24, h);
      k = max(wisp * 0.66, puff * 0.72) * low; cl = mix(uClA, uClB, w) * (0.90 + 0.14 * smoothstep(0.58, 0.78, g)); c = mix(c, cl, k); }
    c += uDisc * (smoothstep(0.99925, 0.9997, sd) * 9.0 * (1.0 - 0.8 * k) + 0.55 * pow(sd, 260.0) + 0.16 * pow(sd, 28.0)); gl_FragColor = vec4(c, 1.0);` + OUT],
  // what's a long way off: flat shapes, paler the further; lines of trees are one picture, over and over
  far: [`attribute vec2 aU; attribute vec4 aC, aD; uniform float uNight; varying vec3 vC, vP; varying vec2 vU; varying float vT; void main() { vU = aU; vT = aC.a; vC = mix(aC.rgb * aC.rgb, aD.rgb * aD.rgb, uNight); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  SKY + `uniform sampler2D uLeaf; uniform vec3 uFarC; uniform float uFog; varying vec3 vC, vP; varying vec2 vU; varying float vT; void main() { vec3 c = vC; if (vT > 0.5) { vec2 k = vec2(LINEW, LINEH), q = vec2(LINEX + fract(vU.x) * LINEW, LINEY + clamp(vU.y, 0.02, 0.98) * LINEH); vec4 t = textureGrad(uLeaf, q, dFdx(vU) * k, dFdy(vU) * k); if (t.a < 0.45) discard; c *= 0.45 + 2.0 * t.g * t.g; } vec3 d = normalize(vP - cameraPosition); c *= uFarC; c = mix(c, skyAt(vec3(d.x, 0.0, d.z)), 1.0 - exp(-uFog * 420.0)); gl_FragColor = vec4(c, 1.0);` + OUT],

  // every bulb, near and far: soft round glows, all of them one draw. aC.a: 0 always, 1-4 that floodlight, 5 the flare, 6 a star, 8 a red one blinking, 9 somebody's window, 10 a street lamp
  glow: [`attribute vec4 aC, aQ; attribute vec2 aS; uniform vec4 uF; uniform float uT, uNight, uRain, uLamp, uFog; varying vec2 vQ; varying vec3 vC;
  void main() { float k = floor(aC.a * 255.0 + 0.5), a = 0.45 + 0.55 * uNight; vec4 m = modelViewMatrix * vec4(position, 1.0); vec2 s = aS * 32.0; float h = position.x * 0.7 + position.z;
    if (k > 0.5 && k < 4.5) { a = uF[int(k) - 1] * min(1.0, uLamp); s *= (1.0 + 0.5 * uRain) * max(1.0, uLamp); } else if (k > 4.5 && k < 5.5) { a = 0.8 + 0.2 * sin(uT * 9.0) * sin(uT * 5.3); s *= 0.92 + 0.12 * sin(uT * 7.0); } else if (k > 5.5 && k < 6.5) a = uNight * (1.0 - uRain) * max(0.0, 1.0 - uFog * 200.0) * (0.75 + 0.25 * sin(uT * 2.0 + h)); else if (k > 7.5 && k < 8.5) a = (0.25 + 0.75 * step(0.0, sin(uT * 2.2 + h))) * (0.6 + 0.4 * uNight); else if (k > 8.5) a = smoothstep(0.15, 0.6, uNight); else if (k < 0.5) a = 0.3 + 0.7 * uNight;
    vC = aC.rgb * aC.rgb * a; vQ = aQ.xy; m.xy += aQ.xy * s; gl_Position = projectionMatrix * m; if (k > 8.5 && k < 9.5 && m.z < -5.0) { vec4 q = projectionMatrix * vec4(m.xy, m.z + 3.5, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; } gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9998); if (a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec3 vC; void main() { float d = min(1.0, length(vQ)), a = 1.0 - d; gl_FragColor = vec4(vC * (a * a * 0.5 + pow(a, 7.0) * 2.6), 1.0);` + OUT],

  // THE SCOREBOARD: 64 x 32 little bulbs (one dot of its picture each), round ones up close
  board: [`varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  `uniform sampler2D uDots; uniform float uOn; uniform vec3 uSun; varying vec2 vU; varying vec3 vP; ` + AIR + `void main() { vec2 q = vec2(vU.x, 1.0 - vU.y) * vec2(64.0, 32.0), c = (floor(q) + 0.5) / vec2(64.0, 32.0); float f = max(fwidth(q.x), fwidth(q.y)), r = length(fract(q) - 0.5), near = smoothstep(0.44 + f * 0.5, 0.36 - f * 0.5, r);
    float on = mix(texture2D(uDots, c).r * near, texture2D(uDots, q / vec2(64.0, 32.0)).r * 0.55, smoothstep(0.35, 0.9, f)); gl_FragColor = vec4(vec3(0.006, 0.007, 0.008) + vec3(0.02) * near * (1.0 - smoothstep(0.35, 0.9, f)) + vec3(1.9, 0.72, 0.08) * on * uOn, 1.0); vec4 z = haze(vP); gl_FragColor.rgb = mix(gl_FragColor.rgb, z.rgb, z.a);` + OUT],

  // everybody's shadows on the pitch: the shape they're really in, from the sun (aI.y 4) or from each of the four lamps. uCap: where everybody's arms, legs, body and head are
  // (two dots each: an end and how thick it is, the other end), a row each, the ball's the last. It takes away that light's own share of what's on the grass just there, so
  // it's the colour the shade is, and nobody gets a second one stood in the shade of the fence
  shade: [`attribute vec2 aI; uniform vec4 uMen[${MEN + 1}], uF; uniform vec3 uTow[4], uSun, uSunC, uFC; uniform float uLamp; varying vec3 vP; flat varying ivec2 vI;
  void main() { vec4 m = uMen[int(aI.x + 0.5)]; int i = int(aI.y + 0.5); vec3 D = i > 3 ? uSun * 50.0 : uTow[i] - vec3(m.x, 0.0, m.y); float on = i > 3 ? uSunC.r : uF[i] * uFC.r, l = max(0.1, length(D.xz)), len = min(9.0, m.z * l / max(1.0, D.y - m.z)); vec2 d = -D.xz / l, s = vec2(-d.y, d.x), p = m.xy + d * mix(-m.w, len + m.w, position.x) + s * position.y * (m.w + 0.12 + 0.06 * len);
    vP = vec3(p.x, 0.0, p.y); vI = ivec2(int(aI.x + 0.5), i); gl_Position = m.z > 0.01 && on > 0.02 ? projectionMatrix * viewMatrix * vec4(p.x, 0.03, p.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  LIT + SUNNY + `precision highp sampler2D; uniform sampler2D uCap, uLA, uLB; uniform vec3 uTow[4]; varying vec3 vP; flat varying ivec2 vI;
  void main() { vec3 D = vI.y > 3 ? uSun : normalize(uTow[vI.y] - vP); float open = vI.y > 3 ? 0.055 : 0.050, left = 1.0;
    for (int k = 0; k < ${LIMBS}; k++) { vec4 A = texelFetch(uCap, ivec2(k * 2, vI.x), 0); if (A.w <= 0.0) break; vec3 B = texelFetch(uCap, ivec2(k * 2 + 1, vI.x), 0).xyz - A.xyz, o = vP - A.xyz; float bd = dot(B, D), od = dot(o, D), q = clamp((dot(B, o) - od * bd) / max(dot(B, B) - bd * bd, 1e-5), 0.0, 1.0); vec3 e = o - q * B; float t = -dot(e, D); if (t < 0.0) continue;
      float pen = 0.012 + t * open, d = length(e + D * t) - A.w; left = min(left, 1.0 - (1.0 - smoothstep(-pen, pen, d)) * min(1.0, 0.25 + 1.5 * A.w / pen)); }
    if (left > 0.995) discard; vec2 uv = (vP.xz - LIGHT0) / LIGHTS; vec4 la = texture2D(uLA, uv), f = la * la * uF; vec3 up = vec3(0.0, 1.0, 0.0), sun = uSunC * sunFine(vP.xz) * (0.25 + 0.75 * uSun.y), all = lit(up, texture2D(uLB, uv).r, 0.0, f.x + f.y + f.z + f.w) + sun, mine = vI.y > 3 ? sun : uFC * f[vI.y]; gl_FragColor = vec4(pow(max(vec3(0.03), 1.0 - (1.0 - left) * mine / all), vec3(0.5)), 1.0); }`],

  // midges and dust, only seen with the sun behind them (or round the lamps)
  motes: [`attribute vec4 aR; uniform float uT; uniform vec3 uSun; varying vec2 vQ; varying float vA;
  void main() { vec3 c = cameraPosition - vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]) * 7.0, b = vec3(18.0, 4.2, 18.0), p = aR.xyz * b + uT * vec3(0.22, 0.05, 0.12) * (0.5 + aR.w) + 0.4 * sin(uT * (0.5 + aR.w) + aR.zxy * 40.0); p = vec3(mod(p.x - c.x, b.x) - 0.5 * b.x + c.x, 0.15 + mod(p.y, b.y), mod(p.z - c.z, b.z) - 0.5 * b.z + c.z); vec3 d = p - cameraPosition; float l = length(d), s = 0.005 + 0.006 * aR.w; vA = (0.10 + 0.9 * pow(max(0.0, dot(d / l, uSun)), 3.0)) * smoothstep(0.8, 2.5, l) * (1.0 - smoothstep(9.0, 16.0, l)) * (0.6 + 0.4 * sin(uT * 3.0 + aR.w * 60.0)); vQ = position.xy; vec4 m = viewMatrix * vec4(p, 1.0); m.xy += position.xy * max(s, l * 0.0012); gl_Position = projectionMatrix * m; }`,
  `uniform vec3 uSunC; varying vec2 vQ; varying float vA; void main() { float a = vA * (1.0 - smoothstep(0.2, 1.0, length(vQ))); if (a < 0.004) discard; gl_FragColor = vec4(uSunC * 0.55, a);` + OUT],

  // rain: streaks that follow the camera about, brightest near the floodlights; and where they land
  rain: [`attribute vec4 aR; uniform vec4 uF; uniform vec3 uTow[4]; uniform float uT; varying vec3 vK;
  void main() { vec3 c = cameraPosition, f = -vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]), p; c += normalize(f + 1e-4) * 7.0; float k = aR.w; vec2 q;
    if (k < 0.72) { p.xz = c.xz + mod(aR.xz * vec2(22.0, 26.0) + vec2(1.4, 0.5) * uT - c.xz, vec2(22.0, 26.0)) - vec2(11.0, 13.0); p.y = 11.0 - mod(aR.y * 11.0 + uT * (10.0 + 3.0 * k), 11.0);
      vec3 dir = normalize(vec3(0.13, -1.0, 0.05)), to = p - cameraPosition, sd = normalize(cross(dir, normalize(to))) * max(0.0035, length(to) * 0.0011); p += sd * position.x + dir * position.y * 0.32; float b = 0.2; for (int i = 0; i < 4; i++) { vec3 D = uTow[i] - p; b += uF[i] * 3.4 / (5.0 + dot(D, D)); } vK = vec3(position.xy, b * smoothstep(0.6, 2.5, length(to)));
    } else { float cy = uT * (1.6 + k) + k * 17.0, n = floor(cy), ph = fract(cy); vec2 h = fract(sin(vec2(n * 12.9 + aR.x * 91.0, n * 78.2 + aR.y * 47.0)) * 43758.5453); p = vec3(c.x + (h.x - 0.5) * 17.0, 0.02, c.z + (h.y - 0.5) * 20.0); if (abs(p.x) > ${num(W + 3)} || abs(p.z) > ${num(L + 4)}) ph = 1.0; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); p += r * position.x * (0.02 + 0.07 * ph) + vec3(0.0, 1.0, 0.0) * (position.y * 0.5 + 0.5) * 0.07 * (1.0 - ph); vK = vec3(position.x, position.y, 0.24 * (1.0 - ph)); }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `uniform vec3 uFC; varying vec3 vK; void main() { float a = vK.z * (1.0 - abs(vK.x)) * (1.0 - vK.y * vK.y); if (a < 0.003) discard; gl_FragColor = vec4(uFC * 0.8, a);` + OUT],
};

SH.hang = [SH.leaf[0], SH.leaf[1].replaceAll('uLeaf', 'uCentre')];      // (the willows' strands: on the leisure centre's own sheet)

// ---------------------------------------------------------------- the scoreboard's lettering: five dots by seven
const DOTS = { 0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10', 5: '2745454539', 6: '3c4a494930', 7: '0171090503', 8: '3649494936', 9: '064949291e', ':': '0036360000', '-': '0808080808', '!': '00005f0000', "'": '0000070000', ' ': '0000000000',
  A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141221c', E: '7f49494941', F: '7f09090901', G: '3e4149497a', H: '7f0808087f', I: '00417f4100', J: '2040413f01', K: '7f08142241', L: '7f40404040', M: '7f020c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', X: '6314081463', Y: '0708700807', Z: '6151494543' };
function write(px, s, x, y, k = 1) { for (const ch of s) { const d = DOTS[ch] || DOTS[' ']; for (let c = 0; c < 5; c++) { const b = parseInt(d.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (b >> r & 1) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const X = x + c * k + i, Y = y + r * k + j; if (X >= 0 && X < 64 && Y >= 0 && Y < 32) px[Y * 64 + X] = 255; } } x += 6 * k; } }

// (a picture that's only there in the opening: js/levels/outside.js puts it up and takes it down)
export const SHEETS = { uCentre: { value: null } };

// ---------------------------------------------------------------- the skies (names: js/skyroll.js)
// sun: 0 none, 1 low (golden), 2 high; sunC its light. amb: the sky's. flood: the lamps', lamp: how bright they look. A, B, C: the sky overhead, at the bottom, round the sun; cl: clouds' colour away from it, and near it, how much; disc: the sun itself
// fog: how soon things go pale; farC: the hills'. Then what lights the people: sky and ground, the main light (from: which way, or the sun's own), one from behind
const DAY = { night: 0, wet: 0, lamp: 0, fog: 0.00055, disc: [0, 0, 0], farC: [1, 1, 1], from: [-6, 9, 8], back: [9, 5, 3], sun: 0, sunC: [0, 0, 0], glow: [0, 0, 0] };
const DARK = { street: [1.35, 0.78, 0.36], night: 1, lamp: 1.25, sky: 0x9fb2dc, floor: 0x3f5a38, hemi: 1.5, key: 0xfff3dc, keyI: 2.3, rim: 0xd8e6ff, rimI: 1.35, A: [0.008, 0.014, 0.042], B: [0.034, 0.042, 0.078], C: [0.05, 0.022, 0.012], cl: [0.016, 0.019, 0.032], clw: [0.03, 0.025, 0.03], cloud: 0.35 };
const MOOD = Object.fromEntries(Object.entries({
  golden: { street: [0.05, 0.03, 0.015], sun: 1, sunC: [2.75, 1.58, 0.66], amb: [0.19, 0.275, 0.47], glow: [0.16, 0.09, 0.04], flood: [0.10, 0.10, 0.095], lamp: 0.55, night: 0.22, A: [0.045, 0.185, 0.60], B: [0.70, 0.59, 0.56], C: [1.25, 0.52, 0.10], cl: [0.50, 0.46, 0.54], clw: [1.25, 0.74, 0.40], cloud: 0.42, disc: [1.5, 0.95, 0.5], fog: 0.0005, farC: [1.05, 0.84, 0.70], sky: 0xaec6f5, floor: 0x6a7a44, hemi: 1.55, key: 0xffc890, keyI: 2.5, rim: 0x9dbcff, rimI: 1.0, back: [-9, 5, -4] },
  sunny: { sun: 2, sunC: [1.50, 1.38, 1.14], amb: [0.36, 0.44, 0.60], flood: [0.0, 0.0, 0.0], A: [0.075, 0.22, 0.60], B: [0.46, 0.62, 0.84], C: [0.10, 0.07, 0.03], cl: [0.92, 0.95, 1.0], clw: [1.15, 1.12, 1.05], cloud: 0.38, disc: [1.2, 1.15, 1.0], fog: 0.0006, farC: [0.92, 1.0, 1.08], sky: 0xbcd6ff, floor: 0x6a8a50, hemi: 1.9, key: 0xfff1d8, keyI: 3.0, rim: 0xcfe2ff, rimI: 0.9 },
  sunset: { street: [0.55, 0.31, 0.14], sun: 1, sunC: [0.55, 0.20, 0.07], amb: [0.28, 0.27, 0.42], glow: [0.62, 0.27, 0.13], flood: [0.34, 0.34, 0.33], lamp: 0.95, night: 0.55, A: [0.085, 0.12, 0.34], B: [0.52, 0.34, 0.38], C: [1.25, 0.42, 0.07], cl: [0.30, 0.22, 0.34], clw: [1.30, 0.46, 0.20], cloud: 0.62, disc: [0.5, 0.2, 0.06], fog: 0.0010, farC: [0.72, 0.56, 0.62], sky: 0xb4a8d8, floor: 0x5a5440, hemi: 1.5, key: 0xffa060, keyI: 2.4, rim: 0xe8eeff, rimI: 1.3, back: [-9, 7, -4] },
  night: { street: [1.35, 0.78, 0.36], ...DARK, amb: [0.070, 0.092, 0.168], flood: [0.92, 0.93, 0.92], fog: 0.0008 },
  overcast: { amb: [0.72, 0.76, 0.82], flood: [0.0, 0.0, 0.0], A: [0.42, 0.47, 0.54], B: [0.66, 0.69, 0.73], C: [0.04, 0.03, 0.02], cl: [0.56, 0.60, 0.66], clw: [0.74, 0.75, 0.77], cloud: 1, fog: 0.0011, farC: [0.9, 0.93, 0.98], sky: 0xdbe4f0, floor: 0x62705a, hemi: 2.7, key: 0xf2f4ff, keyI: 1.1, rim: 0xe6eeff, rimI: 0.7 },
  rain: { street: [0.30, 0.18, 0.09], wet: 1, amb: [0.44, 0.50, 0.58], flood: [0.40, 0.40, 0.38], lamp: 0.9, night: 0.35, A: [0.21, 0.25, 0.31], B: [0.42, 0.46, 0.51], C: [0.02, 0.02, 0.02], cl: [0.28, 0.32, 0.38], clw: [0.44, 0.46, 0.50], cloud: 1, fog: 0.0024, farC: [0.66, 0.72, 0.80], sky: 0xc0cede, floor: 0x50604e, hemi: 2.2, key: 0xfff6e6, keyI: 1.5, rim: 0xe2ecff, rimI: 1.3 },
  wetnight: { ...DARK, wet: 1, amb: [0.060, 0.076, 0.125], flood: [0.90, 0.91, 0.90], lamp: 1.5, fog: 0.0026, cloud: 1, A: [0.014, 0.018, 0.032], B: [0.050, 0.056, 0.076] },
  storm: { street: [0.85, 0.50, 0.24], wet: 1, storm: 1, amb: [0.27, 0.32, 0.41], flood: [0.62, 0.62, 0.60], lamp: 1.15, night: 0.6, A: [0.060, 0.076, 0.105], B: [0.22, 0.25, 0.29], C: [0.01, 0.01, 0.02], cl: [0.10, 0.12, 0.16], clw: [0.20, 0.22, 0.26], cloud: 1, fog: 0.0034, farC: [0.40, 0.45, 0.54], sky: 0x9fb0c8, floor: 0x40503e, hemi: 1.8, key: 0xfff4de, keyI: 1.9, rim: 0xd8e6ff, rimI: 1.4 },
  fog: { street: [0.35, 0.22, 0.12], amb: [0.56, 0.59, 0.63], flood: [0.30, 0.30, 0.29], lamp: 1.7, night: 0.3, A: [0.55, 0.58, 0.62], B: [0.60, 0.63, 0.66], C: [0.05, 0.04, 0.03], cl: [0.58, 0.61, 0.65], clw: [0.62, 0.64, 0.66], cloud: 0.5, fog: 0.0115, farC: [0.9, 0.95, 1], sky: 0xd6dde6, floor: 0x606c5e, hemi: 2.4, key: 0xf4f6ff, keyI: 1.0, rim: 0xe6eeff, rimI: 1.0 },
}).map(([k, m]) => [k, { ...DAY, ...m }]));

// (js/sunlight.js's two shadow pictures are never drawn in here, and a browser won't draw anybody, or the ball, with one that's got nothing in it at all: as levels/bowl.js)
export async function buildCage(scene) { noSun();
  steps.length = 0; if (late()) await breath();
  let [buf, ...blobs] = await files(); got = null; const pics = []; for (const b of blobs) { pics.push(await picture(b)); await breath(); }      // (nothing kept once it's on the chip: the browser has the files)
  const head = step('header', () => { const n = new Uint32Array(buf, 0, 2)[1]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at: 8 + n }; });
  await breath();
  const V3 = () => ({ value: new THREE.Vector3() }), U = { uF: { value: new THREE.Vector4(1, 1, 1, 1) }, uFC: V3(), uStr: V3(), uAmb: V3(), uGlow: V3(), uSun: { value: new THREE.Vector3(...head.suns[0]) }, uSunC: V3(), uBnc: V3(), uSkyA: V3(), uSkyB: V3(), uSkyC: V3(), uHaze: V3(), uClA: V3(), uClB: V3(), uDisc: V3(), uFarC: V3(), uCloud: { value: 0.4 }, uFog: { value: 0.0006 }, uLamp: { value: 1 }, uHi: { value: new THREE.Vector2() }, uSunMap: { value: null }, uCap: { value: null }, uWet: { value: 0 }, uRain: { value: 0 }, uNight: { value: 0 }, uT: { value: 0 }, uOut: { value: new THREE.Vector2() }, uOn: { value: 1 },
    uTow: { value: head.tow.map(t => new THREE.Vector3(...t)) }, uMen: { value: Array.from({ length: MEN + 1 }, () => new THREE.Vector4()) }, uAtlas: { value: null }, uLeaf: { value: null }, uAstro: { value: null }, uTurf: { value: null }, ...SHEETS, uLA: { value: null }, uLB: { value: null }, uGL: { value: null }, uUp: { value: new THREE.Vector4(0, 0, 0, L + 4) }, uBall: V3(), uC0: { value: new THREE.Vector3(0.34, 0.34, 0.35) }, uC1: { value: new THREE.Vector3(0.07, 0.09, 0.14) }, uDots: { value: null } };
  const map = (im, wrap, an = 4) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = an; t.needsUpdate = true; return t; };
  ['uAtlas', 'uLeaf', 'uAstro', 'uTurf'].forEach((k, i) => { U[k].value = map(pics[i], i < 2 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping, i === 2 ? 8 : 4); });
  { const t = U.uSunMap.value = map(pics[4], THREE.ClampToEdgeWrapping, 8); t.colorSpace = THREE.NoColorSpace; t.format = THREE.RedFormat; }
  const caps = new Float32Array(LIMBS * 2 * (MEN + 1) * 4), cap = U.uCap.value = new THREE.DataTexture(caps, LIMBS * 2, MEN + 1, THREE.RGBAFormat, THREE.FloatType); cap.userData.keepCPU = true; cap.needsUpdate = true;      // (where everybody is, for their shadows: set every frame)
  const px = new Uint8Array(64 * 32), dots = U.uDots.value = new THREE.DataTexture(px, 64, 32, THREE.RedFormat); dots.magFilter = THREE.LinearFilter; dots.minFilter = THREE.LinearFilter; dots.userData.keepCPU = true; dots.needsUpdate = true;
  // (the light on the turf, a mast to a colour; the sky's, how worn, the west's; the light on the land round it)
  const LT = head.light, GL = head.land, lit = (M, o) => { const t = new THREE.DataTexture(new Uint8Array(buf, head.at + o, M.w * M.h * 4).slice(), M.w, M.h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.userData.keepCPU = true; t.needsUpdate = true; return t; }; U.uLA.value = lit(LT, LT.a); U.uLB.value = lit(LT, LT.b); U.uGL.value = lit(GL, GL.a);
  const SP = head.sunpic, v2 = (a, b) => `vec2(${num(a)}, ${num(b)})`, LN = head.leaves, KNOWN = [[/LIGHT0/g, v2(LT.x0, LT.z0)], [/LIGHTS/g, v2(LT.x1 - LT.x0, LT.z1 - LT.z0)], [/FINE0/g, v2(SP.x0, SP.z0)], [/FINES/g, v2(SP.x1 - SP.x0, SP.z1 - SP.z0)], [/FINEW/g, num(SP.fw / SP.w)], [/LANDH/g, num(SP.sh / SP.h)], [/LAND0/g, v2(GL.x0, GL.z0)], [/LANDS/g, v2(GL.x1 - GL.x0, GL.z1 - GL.z0)], [/DUGX/g, num(head.dug[0][0])], [/DUGZ/g, num(Math.abs(head.dug[0][1]))], [/DUGN/g, num(head.dug[0][2])], [/LINEX/g, num(LN[0] / 1024)], [/LINEY/g, num(LN[1] / head.leafHigh)], [/LINEW/g, num(LN[2] / 1024)], [/LINEH/g, num(LN[3] / head.leafHigh)]];
  const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array, f32: Float32Array }, room0 = [], made = {};
  cage.street = { glsl: KNOWN.reduce((a, [r, v]) => a.replace(r, v), LAMPED) + AIR, uniforms: { uGL: U.uGL, uStr: U.uStr, uSkyA: U.uSkyA, uSkyB: U.uSkyB, uSkyC: U.uSkyC, uFog: U.uFog } };
  const mat = (k, o = {}) => { const [vertexShader, fragmentShader] = SH[k].map(t => KNOWN.reduce((a, [r, v]) => a.replace(r, v), t)), uniforms = {}; for (const u in U) if ((vertexShader + fragmentShader).includes(u)) uniforms[u] = U[u]; const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }); m.name = 'cage ' + k; return m; };
  const up = (k, g, o, order = 0, scale = 1, name = k) => { const m = new THREE.Mesh(g, made[k] || (made[k] = mat(k, o))); m.name = 'cage ' + name; m.renderOrder = order; m.scale.setScalar(scale); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.raycast = () => {}; scene.add(m); room0.push(m); return m; };
  const shape = (k, G = THREE.BufferGeometry, hd = head, bf = buf) => { const d = hd.meshes[k], g = new G(), v = (o, t, n) => new T[t](bf, hd.at + o, n); for (const [a, [o, t, s, norm]] of Object.entries(d.a)) g.setAttribute(a, new THREE.BufferAttribute(v(o, t, d.n * s), s, !!norm)); g.setIndex(new THREE.BufferAttribute(v(d.i[0], 'u16', d.i[1]), 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.lo).multiplyScalar(d.s), new THREE.Vector3(...d.hi).multiplyScalar(d.s)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return [g, 1 / d.s]; };
  const thin = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const under = { depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };      // (the land's all at one height, laid in order: it writes no depth, so nothing flickers, and it's drawn after what stands on it)
  let gate = null; step('shapes', () => { for (const k of ['world', 'skate', 'centre', 'yard', 'gate']) { const [g, s] = shape(k), m = up('world', g, {}, 0, s, k); if (k === 'gate') gate = m; } for (const k of ['leafE', 'leafW']) { const [g, s] = shape(k); up('leaf', g, { side: THREE.DoubleSide, alphaToCoverage: true }, 0.1, s, k); } });
  await breath(); step('land', () => { for (const [k, o, order] of [['ground', under, 0.5], ['turf', {}, 1], ['far', { side: THREE.DoubleSide }, 2], ['mesh', thin, 4], ['glow', light, 7]]) { const [g, s] = shape(k); up(k, g, o, order, s).frustumCulled = k === 'turf'; }
    const g = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.515), m = up('sky', g, { depthWrite: false, side: THREE.BackSide }, 0.4); m.frustumCulled = false; });
  step('cars', () => { head.cars.forEach((c, k) => { if (!c.n) return; const [g, s] = shape('car' + k, THREE.InstancedBufferGeometry); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(buf, head.at + c.a, c.n * 3), 3)); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Uint8Array(buf, head.at + c.c, c.n * 4), 4, true)); g.instanceCount = c.n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(105, 1, 82).multiplyScalar(1 / s), 125 / s); g.boundingBox = null; up('cars', g, {}, 0, s, 'cars' + k); }); });
  await breath(); let nets, stands;
  step('nets', () => { nets = new Nets({ L, GW, GH }); up('nets', nets.geo, thin, 5).frustumCulled = false; });
  await breath(); let side; step('the side', () => { side = makeSide(U, head.spots, 'cage side'); for (const m of side.list) { scene.add(m); room0.push(m); } });
  await breath(); step('crowd', () => { stands = new Stands(head.fans, (o, t, n) => new T[t](buf, head.at + o, n), U, side.taken); for (const g of stands.g) up('fans', g, {}, 0); for (const g of stands.near) up('fans', g, {}, 0).frustumCulled = false; });
  await breath();
  const quad = (xy) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(xy), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); g.boundingBox = new THREE.Box3(new THREE.Vector3(-60, 0, -60), new THREE.Vector3(60, 12, 60)); return g; };
  let rain, shade, motes;
  step('rain and shadows', () => {
    const g = quad([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), R = new Float32Array(DROPS * 4); let s = 77; for (let i = 0; i < R.length; i++) R[i] = (s = (s * 16807) % 2147483647) / 2147483647; g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = DROPS; rain = up('rain', g, { ...light, side: THREE.DoubleSide }, 8); rain.frustumCulled = false; rain.visible = false;
    const h = quad([0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1, 0]), I = new Float32Array((MEN + 1) * 10); for (let i = 0; i < (MEN + 1) * 5; i++) { I[i * 2] = i / 5 | 0; I[i * 2 + 1] = i % 5; } h.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 2)); h.instanceCount = (MEN + 1) * 5; shade = up('shade', h, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, 2.5);
    const d = quad([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); d.setAttribute('aR', g.attributes.aR); d.instanceCount = 260; motes = up('motes', d, { ...light, side: THREE.DoubleSide }, 8); motes.frustumCulled = false; motes.visible = false;
    shade.frustumCulled = false; shade.visible = false;
    // the scoreboards, one over each end, the one picture
    const b = head.board, P = [], V = [], N = []; b.forEach(([x, y, z, ry], i) => { const c = Math.cos(ry), n = Math.sin(ry); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + q * 1.2 * c, y + r * 0.6, z - q * 1.2 * n); V.push((q + 1) / 2, (r + 1) / 2); } N.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); e.setIndex(N); up('board', e, {}, 0);
  });
  await breath();
  scene.background = new THREE.Color(0x070a14);
  const hemi = new THREE.HemisphereLight(0x9fb2dc, 0x3f5a38, 1.5), key = new THREE.DirectionalLight(0xfff3dc, 2.3), rim = new THREE.DirectionalLight(0xd8e6ff, 1.3); key.position.set(-6, 9, 8); rim.position.set(9, 5, 3); scene.add(hemi, key, rim);
  const wall = (x0, y0, z0, x1, y1, z1) => ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) }), G = 2.1;
  const room = step('room', () => {
    const colliders = [wall(W, 0, -L, W + 0.3, 1.2, L), wall(-W - 0.3, 0, -L, -W, 1.2, L)]; for (const s of [-1, 1]) { const z = (a, b) => s > 0 ? [L + a, L + b] : [-L - b, -L - a], [z0, z1] = z(0, 0.3), [y0, y1] = z(1.15, 1.4); colliders.push(wall(-W, 0, z0, -G, 1.2, z1), wall(G, 0, z0, W, 1.2, z1), wall(-G, 0, y0, G, 1.9, y1)); }
    const spawns = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (3 + i % 3 * 2), 0.1, Math.sin(a) * (4 + i % 4 * 2)); });
    const r = { name: 'The Astro', big: false, colliders, shotWalls: [], blockers: [], spawns, bounds: { x0: -W, x1: W, z0: -L, z1: L, y1: 4 }, seats: [], hemi, key, start: { x: 0, z: 6, yaw: 0 }, board: { x: 0, y: 1.6, z: -L + 0.1, ry: 0 }, startFood: [], update, cage, warm: cage.warm, drop: dropCage };
    r.nav = new NavGrid(r); r.tommySpots = r.nav.sampleSpots(16); return r;
  });
  S = { scene, U, meshes: room0, gate, gk: 0, nets, stands, side, rain, shade, motes, cap, dots, px, hemi, key, rim, head, said: '', flick: [0, 0, 0, 0], base: [1, 1, 1, 1], match: null, dim: 1 }; cage.spots = head.spots || null; cage.room = room; S.up = up; S.shape = shape; buf = blobs = null;      // (the files let go of: what's on the chip has its own)
  cage.mood({}); cage.gate(0); cage.score(0, 0, 0); return room;
}

// (for a file drawn with this place's light and sky: js/levels/motors.js)
export const BITS = { NOISE, LIT, LAMPED, SUNNY, OUT, add(k, v) { SH[k] = v; } };

// ---------------------------------------------------------------- while it's on
function update(dt) {
  if (off()) return; const { U } = S; dt = Math.min(0.1, Math.max(0, dt || 0)); U.uT.value = (U.uT.value + dt) % 600; const c = this && this.camera; if (c && c.isPerspectiveCamera && c.far < FAR) { c.far = FAR; c.updateProjectionMatrix(); }
  let lit = 0; for (let i = 0; i < 4; i++) { let k = S.base[i]; if (S.flick[i] > 0) { S.flick[i] -= dt; const t = S.flick[i]; k = t > 0 ? (Math.sin(t * 61 + i) + Math.sin(t * 23) > 0.4 - (1.6 - t) * 0.8 ? 0.9 : 0.08) : k; } U.uF.value.setComponent(i, k); lit += k / 4; }
  if (Math.abs(lit - S.dim) > 0.002) { S.dim = lit; const M = MOOD[S.mood], q = 0.35 + 0.65 * lit; S.key.intensity = M.keyI * q; S.rim.intensity = M.rimI * q; }
  if (S.fill > 0) { S.fill -= dt; if (S.fill <= 0) { const M = MOOD[S.mood]; S.rim.position.set(...M.back); S.rim.intensity = M.rimI * (0.35 + 0.65 * S.dim); } }
  S.nets.step(dt); S.stands.step(dt); S.side.step(dt); if (S.side.W.gate !== S.gk) cage.gate(S.side.W.gate);
  if (S.match && S.match.men) shapes(S.match.men);
  if (MOOD[S.mood].storm) { S.bolt = (S.bolt === undefined ? 6 : S.bolt) - dt; if (S.bolt < 0) S.bolt = 7 + Math.random() * 14; const b = S.bolt, k = b < 0.5 ? Math.max(0, Math.sin(b * 31)) * (b < 0.16 ? 0.5 : 1) * Math.min(1, b * 5) : 0; if (k !== S.bk) { S.bk = k; U.uAmb.value.set(...MOOD.storm.amb).addScalar(k * 0.9); U.uSkyB.value.set(...MOOD.storm.B).addScalar(k * 0.35); S.hemi.intensity = MOOD.storm.hemi * (1 + k * 0.8); } }      // (lightning, out over the town)
}

// where everybody's arms and legs are, for their shadows: each part's two ends and how thick it is (js/ragdoll.js; somebody with no body of their own gets a plain one)
const _q = new THREE.Quaternion(), _a = new THREE.Vector3(), PLAIN = [[0, 0.95, 0, 0.16, 0, 1.35, 0], [0, 1.58, 0, 0.11, 0, 1.64, 0], [-0.1, 0.05, 0, 0.07, -0.09, 0.9, 0], [0.1, 0.05, 0, 0.07, 0.09, 0.9, 0], [-0.24, 0.85, 0, 0.05, -0.2, 1.38, 0], [0.24, 0.85, 0, 0.05, 0.2, 1.38, 0]];
function shapes(men) {
  const { U, cap } = S, C = cap.image.data, M = U.uMen.value; C.fill(0);
  for (let i = 0; i < MEN; i++) { const p = men[i], v = M[i]; if (!p || p.out > 0) { v.z = 0; continue; } let o = i * LIMBS * 8, top = 0, wide = 0; const end = (x, y, z, r, k) => { C[o] = x; C[o + 1] = y; C[o + 2] = z; C[o + 3] = k ? 0 : r; o += 4; top = Math.max(top, y + r); wide = Math.max(wide, Math.hypot(x - p.x, z - p.z) + r); };
    const L = p.who && p.who.list; if (L) for (let n = 0; n < L.length && n < LIMBS; n++) { const { def: d, body: b } = L[n], h = d.half, r = d.sphere || (h ? (h[0] + h[2]) / 2 : 0.07); _q.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); for (const k of [0, 1]) { _a.copy(k ? d.b : d.a).sub(d.center).applyQuaternion(_q); end(b.position.x + _a.x, b.position.y + _a.y, b.position.z + _a.z, r, k); } } else for (const [x, y, z, r, a, c, e] of PLAIN) { end(p.x + x, y, p.z + z, r, 0); end(p.x + a, c, p.z + e, r, 1); }
    v.set(p.x, p.z, top, Math.min(2.4, wide)); }
  const B = U.uBall.value, o = MEN * LIMBS * 8; C[o] = C[o + 4] = B.x; C[o + 1] = B.y; C[o + 5] = B.y + 0.001; C[o + 2] = C[o + 6] = B.z; C[o + 3] = 0.11; M[MEN].set(B.x, B.z, B.y + 0.12, 0.14); cap.needsUpdate = true;
}

export async function caughtUp(renderer) {
  const gl = renderer.getContext(); if (gl.fenceSync) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), T0 = performance.now(); gl.flush(); while (f && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - T0 < 3000) await new Promise(r => setTimeout(r, 4)); if (f) gl.deleteSync(f); }      // (the chip gets through all of that on its own time, or the first thing drawn stops the page till it has)
}
// what's been asked for, made: waited for gently (the chip gets through it on its own time, and nobody's first draw stops the page for it)
export async function built(renderer, meshes) {
  const L0 = performance.now(), P = () => meshes.every(m => { const p = renderer.properties.get(m.material).currentProgram; return !p || !p.isReady || p.isReady(); }); while (!P() && performance.now() - L0 < 4000) await new Promise(r => setTimeout(r, 4));      // (made on the browser's own threads, where it can)
  await caughtUp(renderer);
}

export const cage = {
  spots: null, room: null, steps,
  street: null,      // (the lamp posts' light, for anybody else's shader: put glsl in it, uniforms in its own, and add uStr * lamped(where, normal) to the light on it)
  // another file made the same way (js/levels/outside.js), put up with this one's pictures and light: -> its meshes, in the scene
  add(hd, bf, L) { return off() ? [] : L.map(([k, kind, o, order]) => { const [g, s] = S.shape(k, THREE.BufferGeometry, hd, bf); return S.up(kind, g, o, order, s, 'near ' + k); }); },
  part: (k, hd, bf) => S.shape(k, THREE.InstancedBufferGeometry, hd, bf), put: (...a) => S.up(...a), get on() { return !off(); }, cars: () => (off() ? [] : S.meshes.filter(m => /^cage cars\d/.test(m.name))), forget(L) { if (!off()) for (const m of L) { const i = S.meshes.indexOf(m); if (i >= 0) S.meshes.splice(i, 1); } },
  prefetch: () => files().then(() => true, () => false),
  mood({ sky = 'sunny' } = {}) {
    if (off()) return; const name = S.mood = MOOD[sky] ? sky : 'sunny', M = MOOD[name], { U } = S, set = (k, v) => U[k].value.set(...v); for (const [k, v] of [['uAmb', M.amb], ['uGlow', M.glow], ['uSunC', M.sunC], ['uFC', M.flood], ['uStr', M.street || [0, 0, 0]], ['uSkyA', M.A], ['uSkyB', M.B], ['uSkyC', M.C], ['uHaze', M.B], ['uClA', M.cl], ['uClB', M.clw], ['uDisc', M.disc], ['uFarC', M.farC], ['uSun', S.head.suns[M.sun === 2 ? 1 : 0]]]) set(k, v);
    const g = M.amb.map((a, i) => (a * 0.8 + M.sunC[i] * 0.5 + M.flood[i] * 0.8) * [0.05, 0.16, 0.05][i]); set('uBnc', M.bnc || g); U.uHi.value.x = M.sun === 2 ? 1 : 0; U.uCloud.value = M.cloud; U.uFog.value = M.fog; U.uLamp.value = M.lamp; U.uNight.value = M.night; U.uRain.value = U.uWet.value = M.wet; S.rain.visible = !!M.wet; S.motes.visible = name === 'golden' || name === 'sunset'; S.bolt = S.bk = undefined;
    if (S.scene.background && S.scene.background.isColor) S.scene.background.setRGB(...M.B); S.hemi.color.set(M.sky); S.hemi.groundColor.set(M.floor); S.hemi.intensity = M.hemi; S.key.color.set(M.key); S.key.intensity = M.keyI; S.rim.color.set(M.rim); S.rim.intensity = M.rimI; S.dim = 1; if (M.sun) S.key.position.copy(U.uSun.value).multiplyScalar(14); else S.key.position.set(...M.from); S.rim.position.set(...M.back);
    { const B = typeof window !== 'undefined' && window.__quality && window.__quality.bloom; if (B) B.threshold = M.night > 0.3 ? 0.6 : 0.95; }      // (js/quality.js's glow: in daylight only what's a light glows, not the white lines and a bright shirt)
  },
  // a close-up of somebody with the sun behind them: the light from behind comes round to the camera's side instead, as a white board does for a photographer, or their face is black. Said every frame of it; a moment after the last, it's back
  face(cam, x, z) {
    if (off()) return; const k = S.key.position, a = Math.hypot(k.x, k.z) || 1, dx = cam.position.x - x, dz = cam.position.z - z, b = Math.hypot(dx, dz) || 1, back = -(k.x * dx + k.z * dz) / a / b; if (back < 0.05) return;
    S.rim.position.set(dx / b * 10, 5, dz / b * 10); S.rim.intensity = (MOOD[S.mood].rimI + 1.5 * Math.min(1, back * 1.6)) * (0.35 + 0.65 * S.dim); S.fill = 0.1;
  },
  get sky() { return off() ? '' : S.mood; },
  // the gate onto the turf: how far open (it opens onto the walkway)
  gate(k = 0) { if (off()) return; const g = S.gate, [x, z] = S.head.gate; S.gk = Math.min(1, Math.max(0, +k || 0)); g.position.set(x, 0, z); g.rotation.y = -S.gk * 1.75; g.updateMatrix(); g.updateMatrixWorld(true); },
  lights(on = true, i = null) { if (off()) return; if (on) { for (let k = 0; k < 4; k++) if (!S.base[k]) { S.base[k] = 1; S.flick[k] = 1.6; } } else { const k = i === null ? Math.floor(Math.random() * 4) : i & 3; S.base[k] = 0; S.flick[k] = 0.7; } },
  net(side, x = 0, y = 0.8, v = 12) { if (off()) return; S.nets.hit(side ? 1 : 0, Math.max(-GW, Math.min(GW, +x || 0)), Math.max(0.1, Math.min(GH, +y || 0)), Math.min(30, Math.abs(+v || 0))); },
  ball(x, y, z) { if (off() || !(x > -99 && y > -99 && z > -99)) return; S.nets.ball(x, y, z); S.U.uBall.value.set(x, y, z); },
  roar(side) { if (!off()) { S.stands.goal(side); S.side.say('goal', side ? 1 : 0); } }, ooh(k) { if (!off()) { S.stands.ooh(k); S.side.say('near', k); } }, hush() { if (!off()) { S.stands.calm(); S.side.say(''); } },
  colours(a, b) { if (off()) return; const c = new THREE.Color(); for (const [k, v] of [['uC0', a], ['uC1', b]]) { c.set(v); S.U[k].value.set(c.r, c.g, c.b).clampScalar(0.012, 0.85); } },
  score(a, b, clock = 0, names = null) {
    if (off()) return; const n = typeof clock === 'number' ? Math.floor(clock) : clock; if (!names && a === S.a && b === S.b && n === S.n) return; S.a = a; S.b = b; S.n = n;      // (asked every frame: nothing made unless it's changed)
    if (names) S.names = names.map(n => String(n || '').toUpperCase().slice(0, 4)); const s = Math.max(0, Math.floor(+clock || 0)), t = typeof clock === 'string' && isNaN(+clock) ? clock.toUpperCase().slice(0, 10) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, N = S.names || ['HOME', 'AWAY'], k = [a, b, t, N].join('|'); if (k === S.said) return; S.said = k; const p = S.px; p.fill(0);
    write(p, N[0], 2, 1); write(p, N[1], 62 - N[1].length * 6 + 1, 1); const A = String(Math.min(99, a | 0)), B = String(Math.min(99, b | 0)); write(p, A, 16 - A.length * 6, 10, 2); write(p, B, 48 - B.length * 6 + 1, 10, 2); write(p, '-', 30, 13); write(p, t, 32 - t.length * 3, 25); S.dots.needsUpdate = true;
  },
  follow(match) { if (off()) return; S.match = match || null; S.shade.visible = !!match; if (!match) this.eye(0); if (!match) for (const v of S.U.uMen.value) v.z = 0; },
  // each time the camera's moved: who's near it is drawn in full, and the boards it's behind go down out of the way
  see(camera) { if (off()) return; S.side.see(camera); S.stands.see(EYE.setFromMatrixPosition(camera.matrixWorld), Math.tan(camera.fov * Math.PI / 360) / 0.5, camera.matrixWorld.elements, camera); const z = camera.matrixWorld.elements[14]; this.eye(z); },
  eye(z) { if (off()) return 0; const k = Math.min(1, Math.max(0, (Math.abs(z) - L + 0.3) / 1.9)); S.U.uOut.value.set(z > 0 ? k : 0, z < 0 ? k : 0); return k; },
  // everything on the chip and every shader made before it's seen, one thing a turn (main.js, once the picture's settings are final)
  async warm(renderer, scene, camera) {
    if (off() || S.scene !== scene) return steps; const { U, meshes } = S; for (const k of ['uAtlas', 'uLeaf', 'uAstro', 'uTurf', 'uSunMap', 'uLA', 'uLB', 'uGL', 'uCap', 'uDots']) { await breath(); step('send ' + k, () => renderer.initTexture(U[k].value)); }
    for (const m of meshes) { await breath(); step('ask ' + m.name, () => renderer.compile(m, camera, scene)); }
    await built(renderer, meshes);
    const small = meshes.slice().sort((x, y) => (x.name === 'cage glow' ? -1 : 0) - (y.name === 'cage glow' ? -1 : 0));      // (the first thing drawn pays for the chip waking up: a small one)
    for (const m of small) { await breath(); const t = performance.now(); await drawInTurns(renderer, scene, camera, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); steps.push({ k: 'draw ' + m.name, ms: +(performance.now() - t).toFixed(1) }); }
    return steps;
  },
};
// (the place gone with its game: nothing of it held here. main.js, as a game ends)
export function dropCage() { S = null; cage.room = null; cage.spots = null; cage.street = null; }
