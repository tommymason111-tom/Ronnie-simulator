// THE CAGE: the floodlit 3G by the estuary where 5-A-SIDE is played (docs/fives.md). Nothing's built here: every shape and the light on it was made
// ahead (tools/cage/build.mjs -> assets/cage/cage.bin, and the two pictures, tools/cage/atlas.py), so entering it is three small files put on the
// graphics chip, one a turn. No shadow lights: each floodlight's light is baked on its own, so one can go off.
//   cage.prefetch()                  the files, ahead (when the mode's card is opened)
//   cage.mood({ rain, dusk })        the weather and the time (night unless dusk)
//   cage.lights(on, i)               a floodlight goes off (i: which, 0..3; or one of them), and comes back flickering
//   cage.net(side, x, y, v)          a goal for `side` hits the net: across, up, how hard (m/s). Side 0's goals go in at -z
//   cage.eye(z)                      where the camera is, up and down the pitch: out behind a goal, that end's see-through
//   cage.score(a, b, clock, names)   the scoreboards: seconds, or words; names: ['RON', 'TOM']
//   cage.follow(match)               everybody on the pitch gets a floodlit player's four long shadows (js/fives/sim.js Match), or null
//   cage.spots                       where things are: benches, the crowd's places, the hut, the gates
import * as THREE from 'three';
import { NavGrid } from '../nav.js';
import { late, breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { PITCH } from '../fives/sim.js';
import { SAMPLERS } from '../sunlight.js';

const MADE = 'ca84f8449d';      // (tools/cage/build.mjs writes it: the three files go together)
const { W, L, GW, GH } = PITCH, MEN = 12, DROPS = 900, FILES = ['cage.bin', 'atlas.webp', 'turf.webp'];
let got = null, S = null; const off = () => S === null;      // (the files on their way; the place that's up, or null: dropCage lets go of it as its game ends, so nothing of one game's is handed to the next)
const steps = []; const step = (k, f) => { const t = performance.now(), r = f(), ms = performance.now() - t; steps.push({ k, ms: +ms.toFixed(1) }); return r; };

const picture = (b) => typeof createImageBitmap === 'function' ? createImageBitmap(b).catch(() => tag(b)) : tag(b);
const tag = (b) => new Promise((r, x) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); r(i); }; i.onerror = x; i.src = URL.createObjectURL(b); });
const load = (f, n = 0) => fetch('./assets/cage/' + f + '?v=' + MADE).then(r => { if (!r.ok) throw new Error('cage: ' + f + ' ' + r.status); return f.endsWith('.bin') ? r.arrayBuffer() : r.blob().then(picture); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, n + 1)); });
const files = () => got || (got = Promise.all(FILES.map(f => load(f))).catch(e => { got = null; throw e; }));      // (kept: only from the card being opened till the place is built: files, no game's textures)

// ---------------------------------------------------------------- the shaders
const num = (v) => v.toFixed(3), ROLL = 2 * L / Math.round(2 * L / 3.5);      // (num: a number as a shader wants it. ROLL: how wide the turf's rolls are: about 3.5 m, and whole ones)
const NEAR = `
  uniform float uCut; uniform vec4 uF; uniform vec2 uOut;
  // (what's between the camera and the pitch, when it's out at one side, is cut down: the boards and the fence there)
  float cutTo(float s) { float d = s < 0.5 ? -9.0 : s < 1.5 ? cameraPosition.x - ${num(W)} : s < 2.5 ? ${num(-W)} - cameraPosition.x : -9.0; return uCut * smoothstep(0.2, 2.6, d); }
  // (and out behind a goal, that end's seen through: cage.eye. x: how much of it's gone. y: what's left of it: the cage and the goal faint, what's stood
  // behind them not at all. s: which side of the cage it's part of, 0 none)
  vec2 thru(float s, vec3 w) { float e = s > 3.5 ? uOut.y : s > 2.5 ? uOut.x : s > 0.5 ? 0.0 : w.z > ${num(L - 0.3)} ? uOut.x : w.z < ${num(0.3 - L)} ? uOut.y : 0.0; return vec2(e, s > 2.5 ? 0.17 : abs(w.x) < 2.3 && abs(w.z) < ${num(L + 1.4)} && w.y < 2.0 ? 0.5 : 0.0); }
`;
const NOISE = `
  float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const LIT = `uniform vec4 uF; uniform vec3 uFC, uAmb, uWarm; uniform float uWet;\n`;
const OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// the floodlights in the wet: what a rough wet floor throws back at you, long streaks toward each of them
const GLINT = `
  uniform vec3 uTow[4];
  float glint(vec3 p, vec3 V, vec2 n, float sharp) { vec3 N = normalize(vec3(n.x, 1.0, n.y)); float s = 0.0;
    for (int i = 0; i < 4; i++) { vec3 D = uTow[i] - p; float l = length(D); s += uF[i] * pow(max(0.0, dot(N, normalize(V + D / l))), sharp) * (14.0 / (6.0 + l)); } return s; }
`;
const SH = {
  world: [`attribute vec2 aU; attribute vec4 aC, aL, aX; varying vec2 vU, vO; varying vec4 vC; varying vec3 vK;` + NEAR + `
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y *= 1.0 - 0.85 * cutTo(aX.w * 5.1); vO = thru(aX.w * 5.1, w.xyz); vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vK = vec3(dot(aL * aL, uF), aX.x * aX.x, aX.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `uniform sampler2D uAtlas; varying vec2 vU, vO; varying vec4 vC; varying vec3 vK;
  void main() { if (vO.x > 0.01) discard; vec3 t = texture2D(uAtlas, vU).rgb * vC.rgb; vec3 c = t * (uAmb * vC.a + uFC * vK.x + uWarm * vK.y) * (1.0 - 0.22 * uWet); gl_FragColor = vec4(mix(c, t * 1.7, vK.z), 1.0);` + OUT],

  // (the end that's seen through, drawn faint: only while the camera's out there)
  ghost: [`attribute vec2 aU; attribute vec4 aC, aL, aX; varying vec2 vU, vO; varying vec4 vC; varying vec3 vK;` + NEAR + `
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vO = thru(aX.w * 5.1, w.xyz); vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vK = vec3(dot(aL * aL, uF), aX.x * aX.x, aX.y); gl_Position = vO.x > 0.0 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0); }`,
  LIT + `uniform sampler2D uAtlas; varying vec2 vU, vO; varying vec4 vC; varying vec3 vK;
  void main() { float a = mix(1.0, vO.y, vO.x); if (vO.x <= 0.01 || a < 0.01) discard; vec3 t = texture2D(uAtlas, vU).rgb * vC.rgb; vec3 c = t * (uAmb * vC.a + uFC * vK.x + uWarm * vK.y) * (1.0 - 0.22 * uWet); gl_FragColor = vec4(mix(c, t * 1.7, vK.z), a);` + OUT],

  pitch: [`attribute vec4 aL, aX; uniform vec4 uF; varying vec3 vP, vK; varying float vL;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vL = dot(aL * aL, uF); vL *= 0.36 + 0.62 * vL; vK = vec3(aX.x, aX.y, aX.z * aX.z);      // (pools of light, a little deeper between them than they'd be)
    gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + NOISE + GLINT + `uniform sampler2D uTurf; uniform float uT; varying vec3 vP, vK; varying float vL;
  float mark(float d, float w, float f) { return clamp((w - d) / f + 0.5, 0.0, 1.0) - clamp((-w - d) / f + 0.5, 0.0, 1.0); }      // (a painted line, as much of the pixel as it covers)
  void main() {
    vec2 p = vP.xz, a = abs(p), f = max(fwidth(p), 1e-4);
    vec3 t = texture2D(uTurf, p / 1.45).rgb, u = texture2D(uTurf, vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 4.7).rgb;
    float big = vn(p * 0.42 + 7.0), mid = vn(p * 2.3), lum = dot(t, vec3(0.3, 0.6, 0.1)) * 18.0, worn = smoothstep(0.2, 0.85, vK.y + (mid - 0.5) * 0.45 + (big - 0.5) * 0.25 + (lum - 0.8) * 0.12);
    vec3 c = t * (0.62 + 9.0 * u.g) * (0.78 + 0.42 * big) * vec3(1.95, 2.0, 3.0); c *= mod(floor((p.y + ${num(L)}) / ${num(ROLL)}), 2.0) < 0.5 ? 1.05 : 0.95;      // (laid in rolls, every other one the other way)
    c = mix(c, mix(vec3(0.155, 0.148, 0.092), vec3(0.05, 0.05, 0.042), smoothstep(0.55, 0.9, big * 0.5 + mid * 0.5)) * (0.45 + 0.7 * lum), worn * 0.7);      // (worn: flat and pale, rubber showing in places)
    float seam = mark(abs(mod(p.y + ${num(L + ROLL / 2)}, ${num(ROLL)}) - ${num(ROLL / 2)}), 0.008, f.y); c *= 1.0 - 0.35 * seam;
    // the lines
    float r = length(p), rg = length(p - vec2(0.0, sign(p.y) * ${num(L)})), fr = dot(a, f) / max(r, 0.01), fg = dot(abs(p - vec2(0.0, sign(p.y) * ${num(L)})), f) / max(rg, 0.01), rc = length(a - vec2(${num(W)}, ${num(L)})), fc = max(f.x, f.y), sp = length(vec2(a.x, a.y - ${num(L - 6)}));
    float l = max(max(mark(a.y, 0.045, f.y), mark(abs(a.y - ${num(L - 0.055)}), 0.045, f.y)), max(mark(abs(a.x - ${num(W - 0.07)}), 0.045, f.x), max(mark(abs(r - 2.6), 0.045, fr), mark(abs(rg - 5.2), 0.045, fg))));
    l = max(l, max(max(mark(r, 0.12, fr), mark(sp, 0.1, fc)), mark(abs(rc - 0.7), 0.04, fc)));
    l *= 0.94 - 0.2 * mid - 0.5 * worn * (0.4 + mid) - 0.3 * (1.0 - smoothstep(0.25, 0.75, lum)); c = mix(c, vec3(0.62, 0.65, 0.6), clamp(l, 0.0, 1.0));
    vec3 V = normalize(cameraPosition - vP); vec3 li = uAmb * vK.x + uFC * vL + uWarm * vK.z;
    float pool = uWet * smoothstep(0.5, 0.74, big * 0.55 + mid * 0.3 + worn * 0.22); c *= 1.0 - 0.34 * uWet - 0.26 * pool; vec3 col = c * li;
    vec2 n = vec2(lum - 0.8, u.g * 18.0 - 0.9) * 0.12; float sp1 = glint(vP, V, n, 60.0), sheen = 0.02 * sp1 * (0.4 + 0.6 * lum);      // (plastic grass shines a bit)
    if (uWet > 0.0) { float drop = step(0.965, h2(floor(p * 26.0) + floor(uT * 7.0))); sheen += uWet * (0.075 * glint(vP, V, n * 2.0, 9.0) * (0.35 + 0.65 * lum) + 0.10 * sp1 * lum + pool * (0.5 * glint(vP, V, n * 0.16 + 0.02 * sin(p * 9.0 + uT * 3.0), 420.0) + 0.02) + 0.10 * drop * vL * (1.0 - smoothstep(0.02, 0.09, f.y))); }      // (a lot when it's wet; drops landing)
    col += uFC * sheen * vK.x + uAmb * uWet * (0.2 + 0.5 * pool) * pow(1.0 - V.y, 2.0);
    gl_FragColor = vec4(col, 1.0);` + OUT],

  ground: [`attribute vec4 aC, aL, aX; uniform vec4 uF; varying vec3 vP; varying vec4 vC; varying vec3 vK;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = vec4(aC.rgb * aC.rgb, aC.a); vK = vec3(dot(aL * aL, uF), aX.x * aX.x, aX.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + NOISE + GLINT + `uniform sampler2D uTurf; varying vec3 vP; varying vec4 vC; varying vec3 vK;
  void main() { vec2 p = vP.xz; vec3 t = texture2D(uTurf, p / 2.1).rgb; float lum = dot(t, vec3(0.3, 0.6, 0.1)) * 18.0, mid = vn(p * 1.7), big = vn(p * 0.33 + 3.0), g = smoothstep(0.35, 0.65, vK.z + (mid - 0.5) * 0.35);
    vec3 tar = vC.rgb * (0.55 + 0.42 * lum) * (0.72 + 0.5 * big), gr = t * 2.2 * vec3(1.05, 0.92, 0.75) * (0.55 + 0.9 * big); vec3 li = uAmb * vC.a + uFC * vK.x + uWarm * vK.y, V = normalize(cameraPosition - vP);
    float pud = smoothstep(0.66 - 0.2 * uWet, 0.72 - 0.2 * uWet, big * 0.75 + mid * 0.25) * (1.0 - g), F = 0.05 + 0.95 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
    vec3 c = mix(tar, gr, g) * (1.0 - (0.35 * uWet + 0.4 * pud)) * li; c += uFC * glint(vP, V, vec2(lum - 0.8, mid - 0.5) * mix(0.10, 0.006, pud), mix(40.0, 700.0, pud)) * mix(0.012 + 0.07 * uWet, 0.8, pud) * vC.a * (1.0 - 0.8 * g); c += pud * F * (uAmb * 0.9 + uWarm * vK.y * 0.5);
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // the mesh: a picture made of sums, so it's sharp up close and a thin haze far off, and never shimmers
  fence: [`attribute vec2 aU; attribute vec4 aL, aX; varying vec2 vU; varying float vL, vA;` + NEAR + `
  void main() { float k = cutTo(aX.x * 5.1); vec4 w = modelMatrix * vec4(position, 1.0); w.y *= 1.0 - 0.85 * k; vU = (aU * 32.0 - vec2(16.0, 0.0)) / 0.078; vL = dot(aL * aL, uF); vA = (1.0 - 0.6 * k) * (1.0 - 0.8 * thru(aX.x * 5.1, w.xyz).x); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `varying vec2 vU; varying float vL, vA;
  float bars(float q, float w) { float f = max(fwidth(q), 1e-4), a = q - 0.5 * f, b = q + 0.5 * f; return clamp((floor(b) * w + min(fract(b), w) - floor(a) * w - min(fract(a), w)) / f, 0.0, 1.0); }
  void main() { vec2 q = vec2(vU.x + vU.y, vU.x - vU.y); float a = bars(q.x, 0.082), b = bars(q.y, 0.082), c = 1.0 - (1.0 - a) * (1.0 - b); c *= vA; if (c < 0.01) discard;
    gl_FragColor = vec4(vec3(0.13, 0.215, 0.175) * (uAmb + uFC * vL * 1.15), c);` + OUT],

  nets: [`attribute vec2 aU; attribute vec4 aL, aN, aX; uniform vec4 uF, uHit[2]; uniform vec2 uOut; uniform float uT; varying vec2 vU; varying float vL, vA;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vec4 h = aN.w > 0.0 ? uHit[1] : uHit[0]; float d = distance(w.xy, h.xy), k = h.z * exp(-d * d * 1.5) + h.w * exp(-d * 0.7) * sin(d * 5.0 - uT * 15.0);
    w.xyz += aN.xyz * aX.x * (k + 0.012 * sin(uT * 1.3 + w.x * 2.0 + w.y)); w.xyz = clamp(w.xyz, vec3(-2.09, 0.0, ${num(-L - 1.13)}), vec3(2.09, 1.9, ${num(L + 1.13)})); vU = aU * 8.0 / 0.115; vL = dot(aL * aL, uF); vA = 1.0 - 0.6 * (aN.w > 0.0 ? uOut.x : uOut.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `varying vec2 vU; varying float vL, vA;
  float bars(float q, float w) { float f = max(fwidth(q), 1e-4), a = q - 0.5 * f, b = q + 0.5 * f; return clamp((floor(b) * w + min(fract(b), w) - floor(a) * w - min(fract(a), w)) / f, 0.0, 1.0); }
  void main() { float a = bars(vU.x, 0.085), b = bars(vU.y, 0.085), c = (1.0 - (1.0 - a) * (1.0 - b)) * vA; if (c < 0.01) discard; gl_FragColor = vec4(vec3(0.86, 0.88, 0.9) * (uAmb + uFC * vL), c);` + OUT],

  // the far things: always behind everything, however far the camera sees
  sky: [`attribute vec4 aC, aD; uniform float uDusk, uRain; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = mix(aC.rgb * aC.rgb, aD.rgb * aD.rgb, uDusk); vK = vec2(aC.a, aD.a); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.9999; }`,
  NOISE + `uniform float uT, uDusk, uRain; uniform vec3 uHaze; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec3 c = vC, d = normalize(vP);
    if (vK.x > 0.5) { float q = vn(vec2(vP.x * 0.35 + uT * 0.25, vP.z * 0.9)) + 0.5 * vn(vP.xz * vec2(0.9, 2.1) - uT * 0.4); c *= 0.62 + 0.55 * q; }      // (the water)
    else if (vK.x > 0.2) { vec2 s = d.xz / (d.y + 0.16); float n = vn(s * vec2(1.1, 2.6) + uT * 0.006) * 0.62 + vn(s * vec2(2.7, 6.0) - uT * 0.004) * 0.38; float k = smoothstep(0.5, 0.86, n + 0.22 * uRain) * smoothstep(0.0, 0.12, d.y); c = mix(c, c * 1.35 + mix(vec3(0.012, 0.014, 0.024), vec3(0.24, 0.10, 0.08), uDusk), k * 0.8); }      // (cloud)
    c = mix(c, uHaze, uRain * 0.45 * (1.0 - smoothstep(0.0, 0.5, d.y)));
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // every bulb, near and far: soft round glows, all of them one draw. aC.a: 0 always, 1-4 that floodlight, 5 the flare, 6 a star, 7 on the water, 8 a red one blinking
  glow: [`attribute vec4 aC, aQ; attribute vec2 aS; uniform vec4 uF; uniform float uT, uDusk, uRain; varying vec2 vQ; varying vec3 vC;
  void main() { float k = floor(aC.a * 255.0 + 0.5), a = 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vec2 s = aS * 32.0; float h = position.x * 0.7 + position.z;
    if (k > 0.5 && k < 4.5) { a = uF[int(k) - 1]; s *= 1.0 + 0.5 * uRain; } else if (k > 4.5 && k < 5.5) { a = 0.8 + 0.2 * sin(uT * 9.0) * sin(uT * 5.3); s *= 0.92 + 0.12 * sin(uT * 7.0); } else if (k > 5.5 && k < 6.5) a = (1.0 - uDusk) * (1.0 - uRain) * (0.75 + 0.25 * sin(uT * 2.0 + h)); else if (k > 6.5 && k < 7.5) a = 0.62 + 0.38 * sin(uT * 1.7 + h); else if (k > 7.5) a = 0.25 + 0.75 * step(0.0, sin(uT * 2.2 + h));
    vC = aC.rgb * aC.rgb * a; vQ = aQ.xy; m.xy += aQ.xy * s; gl_Position = projectionMatrix * m; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9998); if (a < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vQ; varying vec3 vC; void main() { float d = min(1.0, length(vQ)), a = 1.0 - d; gl_FragColor = vec4(vC * (a * a * 0.5 + pow(a, 7.0) * 2.6), 1.0);` + OUT],

  // THE SCOREBOARD: 64 x 32 little bulbs (one dot of its picture each), round ones up close
  board: [`varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  `uniform sampler2D uDots; uniform float uOn; varying vec2 vU; void main() { vec2 q = vec2(vU.x, 1.0 - vU.y) * vec2(64.0, 32.0), c = (floor(q) + 0.5) / vec2(64.0, 32.0); float f = max(fwidth(q.x), fwidth(q.y)), r = length(fract(q) - 0.5), near = smoothstep(0.44 + f * 0.5, 0.36 - f * 0.5, r);
    float on = mix(texture2D(uDots, c).r * near, texture2D(uDots, q / vec2(64.0, 32.0)).r * 0.55, smoothstep(0.35, 0.9, f)); gl_FragColor = vec4(vec3(0.006, 0.007, 0.008) + vec3(0.02) * near * (1.0 - smoothstep(0.35, 0.9, f)) + vec3(1.9, 0.72, 0.08) * on * uOn, 1.0);` + OUT],

  // a player's four shadows, one from each floodlight
  shade: [`attribute vec2 aI; uniform vec4 uMen[${MEN}], uF; uniform vec3 uTow[4]; varying vec3 vK;
  void main() { vec4 m = uMen[int(aI.x + 0.5)]; vec3 T = uTow[int(aI.y + 0.5)]; vec2 d = m.xy - T.xz; float l = max(0.1, length(d)); d /= l; float len = min(4.6, m.z * l / max(1.0, T.y - m.z)); vec2 s = vec2(-d.y, d.x), p = m.xy + d * (position.x * len - 0.1) + s * position.y * m.w * (1.0 + 0.5 * position.x);
    vK = vec3(position.x, position.y, uF[int(aI.y + 0.5)] * 0.8 / (1.0 + l * l / 120.0)); gl_Position = m.z > 0.01 ? projectionMatrix * viewMatrix * vec4(p.x, 0.012, p.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec3 vK; void main() { float a = vK.z * (1.0 - smoothstep(0.35 - 0.2 * vK.x, 1.0, abs(vK.y))) * (1.0 - 0.78 * vK.x) * (1.0 - smoothstep(0.86, 1.0, vK.x)) * smoothstep(0.0, 0.05, vK.x); if (a < 0.004) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`],

  // rain: streaks that follow the camera about, brightest near the floodlights; and where they land
  rain: [`attribute vec4 aR; uniform vec4 uF; uniform vec3 uTow[4]; uniform float uT; varying vec3 vK;
  void main() { vec3 c = cameraPosition, f = -vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]), p; c += normalize(f + 1e-4) * 7.0; float k = aR.w; vec2 q;
    if (k < 0.72) { p.xz = c.xz + mod(aR.xz * vec2(22.0, 26.0) + vec2(1.4, 0.5) * uT - c.xz, vec2(22.0, 26.0)) - vec2(11.0, 13.0); p.y = 11.0 - mod(aR.y * 11.0 + uT * (10.0 + 3.0 * k), 11.0);
      vec3 dir = normalize(vec3(0.13, -1.0, 0.05)), to = p - cameraPosition, sd = normalize(cross(dir, normalize(to))) * max(0.0035, length(to) * 0.0011); p += sd * position.x + dir * position.y * 0.32; float b = 0.2; for (int i = 0; i < 4; i++) { vec3 D = uTow[i] - p; b += uF[i] * 3.4 / (5.0 + dot(D, D)); } vK = vec3(position.xy, b * smoothstep(0.6, 2.5, length(to)));
    } else { float cy = uT * (1.6 + k) + k * 17.0, n = floor(cy), ph = fract(cy); vec2 h = fract(sin(vec2(n * 12.9 + aR.x * 91.0, n * 78.2 + aR.y * 47.0)) * 43758.5453); p = vec3(c.x + (h.x - 0.5) * 17.0, 0.02, c.z + (h.y - 0.5) * 20.0); if (abs(p.x) > ${num(W + 3)} || abs(p.z) > ${num(L + 4)}) ph = 1.0; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); p += r * position.x * (0.02 + 0.07 * ph) + vec3(0.0, 1.0, 0.0) * (position.y * 0.5 + 0.5) * 0.07 * (1.0 - ph); vK = vec3(position.x, position.y, 0.24 * (1.0 - ph)); }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `uniform vec3 uFC; varying vec3 vK; void main() { float a = vK.z * (1.0 - abs(vK.x)) * (1.0 - vK.y * vK.y); if (a < 0.003) discard; gl_FragColor = vec4(uFC * 0.8, a);` + OUT],
};

// ---------------------------------------------------------------- the scoreboard's lettering: five dots by seven
const DOTS = { 0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10', 5: '2745454539', 6: '3c4a494930', 7: '0171090503', 8: '3649494936', 9: '064949291e', ':': '0036360000', '-': '0808080808', '!': '00005f0000', "'": '0000070000', ' ': '0000000000',
  A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141221c', E: '7f49494941', F: '7f09090901', G: '3e4149497a', H: '7f0808087f', I: '00417f4100', J: '2040413f01', K: '7f08142241', L: '7f40404040', M: '7f020c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', X: '6314081463', Y: '0708700807', Z: '6151494543' };
function write(px, s, x, y, k = 1) { for (const ch of s) { const d = DOTS[ch] || DOTS[' ']; for (let c = 0; c < 5; c++) { const b = parseInt(d.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (b >> r & 1) for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const X = x + c * k + i, Y = y + r * k + j; if (X >= 0 && X < 64 && Y >= 0 && Y < 32) px[Y * 64 + X] = 255; } } x += 6 * k; } }

// ---------------------------------------------------------------- the moods
const MOOD = {
  night: { amb: [0.085, 0.105, 0.175], flood: [0.98, 0.98, 0.95], sky: 0x9fb2dc, floor: 0x3f5a38, hemi: 1.5, key: 0xfff3dc, keyI: 2.3, rim: 0xd8e6ff, rimI: 1.35 },
  dusk: { amb: [0.44, 0.31, 0.36], flood: [0.56, 0.54, 0.5], sky: 0xc79cb0, floor: 0x5a5a3c, hemi: 2.1, key: 0xffdcb4, keyI: 2.0, rim: 0xffa870, rimI: 1.3 },
};

// (js/sunlight.js's two shadow pictures are never drawn in here, and a browser won't draw anybody, or the ball, with one that's got nothing in it at all: as levels/bowl.js)
const nothingIn = () => { for (const k of ['wxSun', 'wxDyn']) { const t = SAMPLERS[k]; if (t && !t.version) t.needsUpdate = true; } };
export async function buildCage(scene) { nothingIn();
  steps.length = 0; if (late()) await breath();
  const [buf, atlas, turf] = await files(); got = null;      // (nothing kept once it's on the chip: the browser has the files)
  const head = step('header', () => { const n = new Uint32Array(buf, 0, 2)[1]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at: 8 + n }; });
  await breath();
  const U = { uF: { value: new THREE.Vector4(1, 1, 1, 1) }, uFC: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Vector3() }, uWarm: { value: new THREE.Vector3(1.5, 0.92, 0.48) }, uHaze: { value: new THREE.Vector3(0.03, 0.036, 0.055) }, uWet: { value: 0 }, uRain: { value: 0 }, uDusk: { value: 0 }, uT: { value: 0 }, uCut: { value: 1 }, uOut: { value: new THREE.Vector2() }, uOn: { value: 1 },
    uTow: { value: head.tow.map(t => new THREE.Vector3(...t)) }, uHit: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uMen: { value: Array.from({ length: MEN }, () => new THREE.Vector4()) }, uAtlas: { value: null }, uTurf: { value: null }, uDots: { value: null } };
  const map = (im, wrap) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = 4; t.needsUpdate = true; return t; };
  U.uAtlas.value = map(atlas, THREE.ClampToEdgeWrapping); U.uTurf.value = map(turf, THREE.RepeatWrapping);
  const px = new Uint8Array(64 * 32), dots = U.uDots.value = new THREE.DataTexture(px, 64, 32, THREE.RedFormat); dots.magFilter = THREE.LinearFilter; dots.minFilter = THREE.LinearFilter; dots.userData.keepCPU = true; dots.needsUpdate = true;
  const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array }, room0 = [];
  const mat = (k, o = {}) => { const [vertexShader, fragmentShader] = SH[k], uniforms = {}; for (const u in U) if ((vertexShader + fragmentShader).includes(u)) uniforms[u] = U[u]; const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }); m.name = 'cage ' + k; return m; };
  const up = (k, g, o, order = 0, scale = 1) => { const m = new THREE.Mesh(g, mat(k, o)); m.name = 'cage ' + k; m.renderOrder = order; m.scale.setScalar(scale); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.raycast = () => {}; scene.add(m); room0.push(m); return m; };
  const shape = (k) => { const d = head.meshes[k], g = new THREE.BufferGeometry(), v = (o, t, n) => new T[t](buf, head.at + o, n); for (const [a, [o, t, s, norm]] of Object.entries(d.a)) g.setAttribute(a, new THREE.BufferAttribute(v(o, t, d.n * s), s, !!norm)); g.setIndex(new THREE.BufferAttribute(v(d.i[0], 'u16', d.i[1]), 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.lo).multiplyScalar(d.s), new THREE.Vector3(...d.hi).multiplyScalar(d.s)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return [g, 1 / d.s]; };
  const thin = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  let ghost; step('shapes', () => { for (const [k, o, order] of [['world', {}, 0], ['pitch', {}, 1], ['ground', {}, 2], ['sky', { depthWrite: false, side: THREE.DoubleSide }, 3], ['fence', thin, 4], ['nets', thin, 5], ['glow', light, 7]]) { const [g, s] = shape(k); up(k, g, o, order, s); if (k === 'world') ghost = up('ghost', g, { transparent: true, depthWrite: false }, 6, s); } }); ghost.visible = false;
  for (const k of ['sky', 'glow', 'nets']) room0.find(m => m.name === 'cage ' + k).frustumCulled = k === 'nets';
  await breath();
  const quad = (xy) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(xy), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); g.boundingBox = new THREE.Box3(new THREE.Vector3(-40, 0, -40), new THREE.Vector3(40, 12, 40)); return g; };
  let rain, shade;
  step('rain and shadows', () => {
    const g = quad([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), R = new Float32Array(DROPS * 4); let s = 77; for (let i = 0; i < R.length; i++) R[i] = (s = (s * 16807) % 2147483647) / 2147483647; g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = DROPS; rain = up('rain', g, { ...light, side: THREE.DoubleSide }, 8); rain.frustumCulled = false; rain.visible = false;
    const h = quad([0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1, 0]), I = new Float32Array(MEN * 8); for (let i = 0; i < MEN * 4; i++) { I[i * 2] = i >> 2; I[i * 2 + 1] = i & 3; } h.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 2)); h.instanceCount = MEN * 4; shade = up('shade', h, { transparent: true, depthWrite: false, side: THREE.DoubleSide }, 2.5); shade.frustumCulled = false; shade.visible = false;
    // the scoreboards, one over each end, the one picture
    const b = head.board || [[0, 4.9, -L - 1.6, 0], [0, 4.9, L + 1.6, Math.PI]], P = [], V = [], N = []; b.forEach(([x, y, z, ry], i) => { const c = Math.cos(ry), n = Math.sin(ry); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + q * 1.2 * c, y + r * 0.6, z - q * 1.2 * n); V.push((q + 1) / 2, (r + 1) / 2); } N.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); e.setIndex(N); up('board', e, {}, 0);
  });
  await breath();
  scene.background = new THREE.Color(0x070a14);
  const hemi = new THREE.HemisphereLight(0x9fb2dc, 0x3f5a38, 1.5), key = new THREE.DirectionalLight(0xfff3dc, 2.3), rim = new THREE.DirectionalLight(0xd8e6ff, 1.3); key.position.set(-6, 9, 8); rim.position.set(7, 8, -7); scene.add(hemi, key, rim);
  const wall = (x0, y0, z0, x1, y1, z1) => ({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1) }), G = 2.1;
  const room = step('room', () => {
    const colliders = [wall(W, 0, -L, W + 0.3, 1.2, L), wall(-W - 0.3, 0, -L, -W, 1.2, L)]; for (const s of [-1, 1]) { const z = (a, b) => s > 0 ? [L + a, L + b] : [-L - b, -L - a], [z0, z1] = z(0, 0.3), [y0, y1] = z(1.15, 1.4); colliders.push(wall(-W, 0, z0, -G, 1.2, z1), wall(G, 0, z0, W, 1.2, z1), wall(-G, 0, y0, G, 1.9, y1)); }
    const spawns = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (3 + i % 3 * 2), 0.1, Math.sin(a) * (4 + i % 4 * 2)); });
    const r = { name: 'The Cage', big: false, colliders, shotWalls: [], blockers: [], spawns, bounds: { x0: -W, x1: W, z0: -L, z1: L, y1: 4 }, seats: [], hemi, key, start: { x: 0, z: 6, yaw: 0 }, board: { x: 0, y: 1.6, z: -L + 0.1, ry: 0 }, startFood: [], update, cage, warm: cage.warm, drop: dropCage };
    r.nav = new NavGrid(r); r.tommySpots = r.nav.sampleSpots(16); return r;
  });
  S = { scene, U, meshes: room0, ghost, rain, shade, dots, px, hemi, key, rim, head, said: '', flick: [0, 0, 0, 0], base: [1, 1, 1, 1], hit: [null, null], match: null, dim: 1 }; cage.spots = head.spots || null; cage.room = room;
  cage.mood({}); cage.score(0, 0, 0); return room;
}

// ---------------------------------------------------------------- while it's on
function update(dt) {
  if (off()) return; const { U } = S; dt = Math.min(0.1, Math.max(0, dt || 0)); U.uT.value = (U.uT.value + dt) % 600; const c = this && this.camera; if (c && c.isPerspectiveCamera && c.far < 95) { c.far = 95; c.updateProjectionMatrix(); }
  let lit = 0; for (let i = 0; i < 4; i++) { let k = S.base[i]; if (S.flick[i] > 0) { S.flick[i] -= dt; const t = S.flick[i]; k = t > 0 ? (Math.sin(t * 61 + i) + Math.sin(t * 23) > 0.4 - (1.6 - t) * 0.8 ? 0.9 : 0.08) : k; } U.uF.value.setComponent(i, k); lit += k / 4; }
  if (Math.abs(lit - S.dim) > 0.002) { S.dim = lit; const M = MOOD[S.mood], q = 0.35 + 0.65 * lit; S.key.intensity = M.keyI * q; S.rim.intensity = M.rimI * q; }
  for (let e = 0; e < 2; e++) { const h = S.hit[e]; if (!h) continue; h.t += dt; const v = U.uHit.value[e], a = h.a * Math.exp(-h.t * 3.4); v.z = a * (0.35 + 0.65 * Math.cos(h.t * 9)) * Math.min(1, h.t * 18); v.w = a * 0.2 * Math.min(1, h.t * 6); if (h.t > 2.4) { v.z = v.w = 0; S.hit[e] = null; } }
  const m = S.match, l = m && m.men; if (l) for (let i = 0; i < MEN; i++) { const p = l[i], v = U.uMen.value[i]; if (!p || p.out > 0) { v.z = 0; continue; } const low = p.act === 'fall' || p.act === 'slide' || p.act === 'dive'; v.set(p.x, p.z, low ? 0.45 : 1.72, low ? 0.5 : p.rad ? 0.2 + p.rad * 0.25 : 0.29); }
}

export const cage = {
  spots: null, room: null, steps,
  prefetch: () => files().then(() => true, () => false),
  mood({ rain = false, dusk = false, night = !dusk } = {}) {
    if (off()) return; const M = MOOD[S.mood = night ? 'night' : 'dusk'], { U } = S; U.uAmb.value.set(...M.amb); U.uFC.value.set(...M.flood); if (rain) { U.uAmb.value.multiplyScalar(0.92); U.uFC.value.multiplyScalar(0.92); }
    U.uDusk.value = night ? 0 : 1; U.uRain.value = U.uWet.value = rain ? 1 : 0; S.rain.visible = !!rain; U.uHaze.value.set(...(night ? [0.03, 0.036, 0.055] : [0.3, 0.22, 0.24]));
    S.hemi.color.set(M.sky); S.hemi.groundColor.set(M.floor); S.hemi.intensity = M.hemi; S.key.color.set(M.key); S.key.intensity = M.keyI; S.rim.color.set(M.rim); S.rim.intensity = M.rimI; S.dim = 1;
  },
  lights(on = true, i = null) { if (off()) return; if (on) { for (let k = 0; k < 4; k++) if (!S.base[k]) { S.base[k] = 1; S.flick[k] = 1.6; } } else { const k = i === null ? Math.floor(Math.random() * 4) : i & 3; S.base[k] = 0; S.flick[k] = 0.7; } },
  net(side, x = 0, y = 0.8, v = 12) { if (off()) return; const e = side ? 1 : 0; S.hit[e] = { t: 0, a: Math.min(0.62, 0.14 + Math.abs(+v || 0) * 0.026) }; const h = S.U.uHit.value[e]; h.x = Math.max(-GW, Math.min(GW, +x || 0)); h.y = Math.max(0.1, Math.min(GH, +y || 0)); },
  score(a, b, clock = 0, names = null) {
    if (off()) return; const n = typeof clock === 'number' ? Math.floor(clock) : clock; if (!names && a === S.a && b === S.b && n === S.n) return; S.a = a; S.b = b; S.n = n;      // (asked every frame: nothing made unless it's changed)
    if (names) S.names = names.map(n => String(n || '').toUpperCase().slice(0, 4)); const s = Math.max(0, Math.floor(+clock || 0)), t = typeof clock === 'string' && isNaN(+clock) ? clock.toUpperCase().slice(0, 10) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, N = S.names || ['HOME', 'AWAY'], k = [a, b, t, N].join('|'); if (k === S.said) return; S.said = k; const p = S.px; p.fill(0);
    write(p, N[0], 2, 1); write(p, N[1], 62 - N[1].length * 6 + 1, 1); const A = String(Math.min(99, a | 0)), B = String(Math.min(99, b | 0)); write(p, A, 16 - A.length * 6, 10, 2); write(p, B, 48 - B.length * 6 + 1, 10, 2); write(p, '-', 30, 13); write(p, t, 32 - t.length * 3, 25); S.dots.needsUpdate = true;
  },
  follow(match) { if (off()) return; S.match = match || null; S.shade.visible = !!match; if (!match) this.eye(0); if (!match) for (const v of S.U.uMen.value) v.z = 0; },
  // where it's seen from, each time the camera's moved: out behind a goal, that end of the cage goes see-through (how much, back)
  eye(z) { if (off()) return 0; const k = Math.min(1, Math.max(0, (Math.abs(z) - L + 0.3) / 1.9)), v = S.U.uOut.value; v.set(z > 0 ? k : 0, z < 0 ? k : 0); S.ghost.visible = k > 0; return k; },
  cutaway(on = true) { if (!off()) S.U.uCut.value = on ? 1 : 0; },
  // everything on the chip and every shader made before it's seen, one thing a turn (main.js, once the picture's settings are final)
  async warm(renderer, scene, camera) {
    if (off() || S.scene !== scene) return steps; const { U, meshes } = S; for (const k of ['uAtlas', 'uTurf', 'uDots']) { await breath(); step('send ' + k, () => renderer.initTexture(U[k].value)); }
    for (const m of meshes) { await breath(); step('ask ' + m.name, () => renderer.compile(m, camera, scene)); }
    const L0 = performance.now(), P = () => meshes.every(m => { const p = renderer.properties.get(m.material).currentProgram; return !p || !p.isReady || p.isReady(); }); while (!P() && performance.now() - L0 < 4000) await new Promise(r => setTimeout(r, 4));      // (made on the browser's own threads, where it can)
    const small = meshes.slice().sort((x, y) => (x.name === 'cage glow' ? -1 : 0) - (y.name === 'cage glow' ? -1 : 0));      // (the first thing drawn pays for the chip waking up: a small one)
    for (const m of small) { await breath(); const t = performance.now(); await drawInTurns(renderer, scene, camera, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); steps.push({ k: 'draw ' + m.name, ms: +(performance.now() - t).toFixed(1) }); }
    return steps;
  },
};
// (the place gone with its game: nothing of it held here. main.js, as a game ends)
export function dropCage() { S = null; cage.room = null; cage.spots = null; }
