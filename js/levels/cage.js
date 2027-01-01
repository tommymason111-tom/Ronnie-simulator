// THE CAGE: the small floodlit ground by the estuary where KICK ABOUT is played (docs/fives.md, docs/kickabout.md). Nothing's built here: every shape and the light on it was made
// ahead (tools/cage/build.mjs -> assets/cage/cage.bin, and the two pictures, tools/cage/atlas.py), so entering it is three small files put on the
// graphics chip, one a turn. No shadow lights: each floodlight's light is baked on its own, so one can go off.
//   cage.prefetch()                  the files, ahead (when the mode's card is opened)
//   cage.mood({ rain, dusk })        the weather and the time (night unless dusk)
//   cage.lights(on, i)               a floodlight goes off (i: which, 0..3; or one of them), and comes back flickering
//   cage.net(side, x, y, v)          a goal for `side` hits the net: across, up, how hard (m/s). Side 0's goals go in at -z
//   cage.see(camera, cut)            each time the camera's moved (cut: it jumped): the grass by what it's looking at, that end's net fainter from behind
//   cage.ball(x, y, z)               where the ball's drawn, every frame: the nets are pushed out by it, the crowd watches it
//   cage.feet[i].set(x, y, z, r)     boots (y: how far off the grass) and the ball: they part it (js/levels/lawn.js FEET of them)
//   cage.roar(side) / .ooh(k)        that side's lot up out of their seats; everybody half up. cage.colours(a, b)  the sides', for scarves
//   cage.score(a, b, clock, names)   the scoreboards: seconds, or words; names: ['RON', 'TOM']
//   cage.follow(match)               everybody on the pitch gets a floodlit player's four long shadows (js/fives/sim.js Match), or null
//   cage.spots                       where things are: benches, the crowd's places, the hut, the gates
import * as THREE from 'three';
import { NavGrid } from '../nav.js';
import { late, breath } from '../breath.js';
import { drawInTurns } from '../drawturns.js';
import { PITCH } from '../fives/sim.js';
import { LAWN, BLADES, Blades, FEET } from './lawn.js';
import { Nets, NET } from './net.js';
import { Stands, FAN } from './stands.js';

const MADE = 'f43c3bb651';      // (tools/cage/build.mjs writes it: the three files go together)
const EYE = new THREE.Vector3(), { W, L, GW, GH } = PITCH, MEN = 12, DROPS = 900, FILES = ['cage.bin', 'atlas.webp', 'turf.webp'];
let got = null, S = null; const off = () => S === null;      // (the files on their way; the place that's up, or null: dropCage lets go of it as its game ends, so nothing of one game's is handed to the next)
const steps = []; const step = (k, f) => { const t = performance.now(), r = f(), ms = performance.now() - t; steps.push({ k, ms: +ms.toFixed(1) }); return r; };

const picture = (b) => typeof createImageBitmap === 'function' ? createImageBitmap(b).catch(() => tag(b)) : tag(b);
const tag = (b) => new Promise((r, x) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); r(i); }; i.onerror = x; i.src = URL.createObjectURL(b); });
const load = (f, n = 0) => fetch('./assets/cage/' + f + '?v=' + MADE).then(r => { if (!r.ok) throw new Error('cage: ' + f + ' ' + r.status); return f.endsWith('.bin') ? r.arrayBuffer() : r.blob().then(picture); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, n + 1)); });
const files = () => got || (got = Promise.all(FILES.map(f => load(f))).catch(e => { got = null; throw e; }));      // (kept: only from the card being opened till the place is built: files, no game's textures)

// ---------------------------------------------------------------- the shaders
const num = (v) => v.toFixed(3);      // (a number as a shader wants it)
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
  world: [`attribute vec2 aU; attribute vec4 aC, aL, aX; uniform vec4 uF; uniform vec2 uOut; varying vec2 vU; varying vec4 vC; varying vec3 vK;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0);
    // (the camera's out behind this end: its boards go down out of the way, or a ball up against them can't be seen)
    float az = abs(w.z); if (az > ${num(L - 0.05)} && az < ${num(L + 2.0)} && abs(w.x) < ${num(W + 0.4)} && w.y < 1.35) w.y *= 1.0 - 0.97 * (w.z > 0.0 ? uOut.x : uOut.y);
    // (and the side television's on: only a low kerb of it, or the back of a board's a black bar across the picture)
    if (w.x > ${num(W - 0.05)} && w.x < ${num(W + 0.3)} && w.y < 1.4) w.y *= 1.0 - 0.86 * smoothstep(${num(W + 1.0)}, ${num(W + 4.0)}, cameraPosition.x);
    vU = aU; vC = vec4(aC.rgb * aC.rgb, aC.a); vK = vec3(dot(aL * aL, uF), aX.x * aX.x, aX.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + `uniform sampler2D uAtlas; varying vec2 vU; varying vec4 vC; varying vec3 vK;
  void main() { vec3 t = texture2D(uAtlas, vU).rgb * vC.rgb; vec3 c = t * (uAmb * vC.a + uFC * vK.x + uWarm * vK.y) * (1.0 - 0.22 * uWet); gl_FragColor = vec4(mix(c, t * 1.7, vK.z), 1.0);` + OUT],

  // (what it looks like at a spot is js/levels/lawn.js's sum, the blades' too; the light on it's two small pictures, tools/cage/build.mjs)
  pitch: [`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + GLINT + `uniform sampler2D uTurf, uLA, uLB; uniform float uT; varying vec3 vP;` + LAWN(PITCH) + `
  void main() {
    vec2 p = vP.xz, f = max(fwidth(p), 1e-4), q = vec2(p.x / LIGHTX, p.y / LIGHTZ) + 0.5; vec4 la = texture2D(uLA, q), lb = texture2D(uLB, q); vec3 V = normalize(cameraPosition - vP);
    vec3 t = texture2D(uTurf, p / 1.3).rgb, t2 = texture2D(uTurf, vec2(p.y - 0.31 * p.x, p.x + 0.31 * p.y) / 3.9).rgb; float big = vn(p * 0.42 + 7.0), mid = vn(p * 2.3), lum = dot(t, vec3(0.3, 0.6, 0.1)) * 12.6, lum2 = dot(t2, vec3(0.3, 0.6, 0.1)) * 12.6, fine = 1.0 - smoothstep(0.02, 0.09, f.y);
    float gone = bare(lb.g, big, mid); vec3 soil = mix(SOIL, STRAW, smoothstep(0.5, 1.3, lum)) * (0.62 + 0.42 * lum2);
    vec3 c = green(p, big, mid) * (0.34 + 0.66 * lum) * (0.66 + 0.34 * lum2) * mix(vec3(1.0), t / max(lum * GREEN * 0.54, vec3(0.004)) * 0.52, 0.35); c = mix(c, soil, gone * (0.92 - 0.3 * smoothstep(0.9, 1.6, lum)));
    c *= band(mown(lie(p), V) * (1.0 - 0.7 * gone));
    float l = lines(p, f); l *= mix(1.0, smoothstep(0.30, 0.95, lum + 0.25), 0.72 * fine) * (0.95 - 0.16 * mid) * (1.0 - 0.62 * gone * (0.4 + mid)); c = mix(c, CHALK * (0.72 + 0.28 * min(lum, 1.3)), clamp(l, 0.0, 1.0));      // (painted on the blades, so it's broken up by them)
    float vL = dot(la * la, uF); vec3 li = uAmb * lb.r + uFC * vL + uWarm * lb.b * lb.b;
    float pool = uWet * smoothstep(0.5, 0.74, big * 0.55 + mid * 0.3 + gone * 0.22); c *= 1.0 - 0.3 * uWet - 0.26 * pool; vec3 col = c * li;
    vec2 n = vec2(lum - 0.8, lum2 - 0.9) * 0.16 + lie(p) * 0.10; float sheen = 0.010 * glint(vP, V, n, 26.0) * (0.3 + 0.7 * lum) * (1.0 - gone);      // (the lights on the tips)
    if (uWet > 0.0) { float drop = step(0.965, h2(floor(p * 26.0) + floor(uT * 7.0))); sheen += uWet * (0.055 * glint(vP, V, n * 1.6, 9.0) * (0.35 + 0.65 * lum) + pool * (0.45 * glint(vP, V, n * 0.16 + 0.02 * sin(p * 9.0 + uT * 3.0), 420.0) + 0.02) + 0.10 * drop * vL * (1.0 - smoothstep(0.02, 0.09, f.y))); }      // (a lot when it's wet; drops landing)
    col += uFC * sheen * lb.r + uAmb * uWet * (0.2 + 0.5 * pool) * pow(1.0 - V.y, 2.0);
    gl_FragColor = vec4(col, 1.0);` + OUT],
  blades: BLADES(PITCH), nets: NET, fans: FAN,

  ground: [`attribute vec4 aC, aL, aX; uniform vec4 uF; varying vec3 vP; varying vec4 vC; varying vec3 vK;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = vec4(aC.rgb * aC.rgb, aC.a); vK = vec3(dot(aL * aL, uF), aX.x * aX.x, aX.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  LIT + NOISE + GLINT + `uniform sampler2D uTurf; varying vec3 vP; varying vec4 vC; varying vec3 vK;
  void main() { vec2 p = vP.xz; vec3 t = texture2D(uTurf, p / 2.1).rgb; float lum = dot(t, vec3(0.3, 0.6, 0.1)) * 18.0, mid = vn(p * 1.7), big = vn(p * 0.33 + 3.0), g = smoothstep(0.35, 0.65, vK.z + (mid - 0.5) * 0.35);
    vec3 tar = vC.rgb * (0.55 + 0.42 * lum) * (0.72 + 0.5 * big), gr = mix(vec3(dot(t, vec3(0.3, 0.6, 0.1))), t, 0.55) * 0.95 * vec3(1.05, 0.95, 0.8) * (0.45 + 0.9 * big); vec3 li = uAmb * vC.a + uFC * vK.x + uWarm * vK.y, V = normalize(cameraPosition - vP);
    float pud = smoothstep(0.66 - 0.2 * uWet, 0.72 - 0.2 * uWet, big * 0.75 + mid * 0.25) * (1.0 - g), F = 0.05 + 0.95 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
    vec3 c = mix(tar, gr, g) * (1.0 - (0.35 * uWet + 0.4 * pud)) * li; c += uFC * glint(vP, V, vec2(lum - 0.8, mid - 0.5) * mix(0.10, 0.006, pud), mix(40.0, 700.0, pud)) * mix(0.012 + 0.07 * uWet, 0.8, pud) * vC.a * (1.0 - 0.8 * g); c += pud * F * (uAmb * 0.9 + uWarm * vK.y * 0.5);
    gl_FragColor = vec4(c, 1.0);` + OUT],

  // the far things: always behind everything, however far the camera sees
  sky: [`attribute vec4 aC, aD; uniform float uDusk, uRain; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vC = mix(aC.rgb * aC.rgb, aD.rgb * aD.rgb, uDusk); vK = vec2(aC.a, aD.a); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.9999; }`,
  NOISE + `uniform float uT, uDusk, uRain; uniform vec3 uHaze; varying vec3 vC, vP; varying vec2 vK;
  void main() { vec3 c = vC, d = normalize(vP);
    if (vK.x > 0.5) { float q = vn(vec2(vP.x * 0.35 + uT * 0.25, vP.z * 0.9)) + 0.5 * vn(vP.xz * vec2(0.9, 2.1) - uT * 0.4); c = c * (0.7 + 0.6 * q) + mix(vec3(0.010, 0.016, 0.026), vec3(0.05, 0.03, 0.03), uDusk) * smoothstep(0.80, 1.15, q); }      // (the water)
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
  shade: [`attribute vec2 aI; uniform vec4 uMen[${MEN}], uF; uniform vec3 uTow[4]; varying vec3 vK; varying float vS;
  void main() { vec4 m = uMen[int(aI.x + 0.5)]; vec3 T = uTow[int(aI.y + 0.5)]; vec2 d = m.xy - T.xz; float l = max(0.1, length(d)); d /= l; float len = min(4.2, 0.92 * m.z * l / max(1.0, T.y - m.z)); vec2 s = vec2(-d.y, d.x), p = m.xy + d * (position.x * len - 0.06) + s * position.y * m.w * 1.5;
    vK = vec3(position.x, position.y * 1.5, uF[int(aI.y + 0.5)] * 0.66 / (1.0 + l * l / 1000.0)); vS = m.z; gl_Position = m.z > 0.01 ? projectionMatrix * viewMatrix * vec4(p.x, 0.047, p.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
  // (the shape of somebody: two legs, a body, a head; sharp at their feet, softer the further out it gets)
  `varying vec3 vK; varying float vS; float blob(float d, float s) { return 1.0 - smoothstep(-s, s, d); }
  void main() { float u = vK.x, v = abs(vK.y), s = 0.10 + 0.42 * u, low = step(vS, 0.8), w = u < 0.46 ? 0.42 : 0.42 + 0.30 * smoothstep(0.46, 0.62, u); w *= 1.0 - smoothstep(0.80, 0.86, u); float legs = blob(abs(v - 0.27 + 0.16 * u) - 0.22, s * 0.6) * (1.0 - smoothstep(0.42, 0.56, u)), trunk = blob(v - w, s) * smoothstep(0.38, 0.5, u) * (1.0 - smoothstep(0.80, 0.90, u)), head = blob(length(vec2((u - 0.92) * 5.2, v)) - 0.30, s * 0.8);
    float k = mix(max(max(legs, trunk), head), blob(v - 0.7, 0.4) * (1.0 - smoothstep(0.7, 1.0, u)), low), a = vK.z * k * (1.0 - 0.80 * smoothstep(0.05, 0.95, u)) * smoothstep(0.0, 0.03, u); if (a < 0.004) discard; gl_FragColor = vec4(0.0, 0.008, 0.0, a); }`],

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
  night: { amb: [0.085, 0.105, 0.175], flood: [0.84, 0.85, 0.84], sky: 0x9fb2dc, floor: 0x3f5a38, hemi: 1.5, key: 0xfff3dc, keyI: 2.3, rim: 0xd8e6ff, rimI: 1.35 },
  dusk: { amb: [0.44, 0.31, 0.36], flood: [0.56, 0.54, 0.5], sky: 0xc79cb0, floor: 0x5a5a3c, hemi: 2.1, key: 0xffdcb4, keyI: 2.0, rim: 0xffa870, rimI: 1.3 },
};

export async function buildCage(scene) {
  steps.length = 0; if (late()) await breath();
  const [buf, atlas, turf] = await files(); got = null;      // (nothing kept once it's on the chip: the browser has the files)
  const head = step('header', () => { const n = new Uint32Array(buf, 0, 2)[1]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at: 8 + n }; });
  await breath();
  const U = { uF: { value: new THREE.Vector4(1, 1, 1, 1) }, uFC: { value: new THREE.Vector3() }, uAmb: { value: new THREE.Vector3() }, uWarm: { value: new THREE.Vector3(1.5, 0.92, 0.48) }, uHaze: { value: new THREE.Vector3(0.03, 0.036, 0.055) }, uWet: { value: 0 }, uRain: { value: 0 }, uDusk: { value: 0 }, uT: { value: 0 }, uOut: { value: new THREE.Vector2() }, uOn: { value: 1 },
    uTow: { value: head.tow.map(t => new THREE.Vector3(...t)) }, uMen: { value: Array.from({ length: MEN }, () => new THREE.Vector4()) }, uAtlas: { value: null }, uTurf: { value: null }, uLA: { value: null }, uLB: { value: null }, uPatch: { value: new THREE.Vector4(0, 0, 9, 9) }, uGrow: { value: new THREE.Vector4(0.05, 0.006, 1, 0.0005) }, uFeet: { value: Array.from({ length: FEET }, () => new THREE.Vector4(0, 0, 9, 0.1)) }, uUp: { value: new THREE.Vector4(0, 0, 0, L + 2) }, uBall: { value: new THREE.Vector3() }, uC0: { value: new THREE.Vector3(0.9, 0.35, 0.03) }, uC1: { value: new THREE.Vector3(0.1, 0.5, 0.9) }, uDots: { value: null } };
  const map = (im, wrap) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap; t.anisotropy = 4; t.needsUpdate = true; return t; };
  U.uAtlas.value = map(atlas, THREE.ClampToEdgeWrapping); U.uTurf.value = map(turf, THREE.RepeatWrapping);
  const px = new Uint8Array(64 * 32), dots = U.uDots.value = new THREE.DataTexture(px, 64, 32, THREE.RedFormat); dots.magFilter = THREE.LinearFilter; dots.minFilter = THREE.LinearFilter; dots.userData.keepCPU = true; dots.needsUpdate = true;
  // (the light on the pitch, a tower to a colour; the sky's, how worn, the bulbs')
  const LT = head.light, lit = (o) => { const t = new THREE.DataTexture(new Uint8Array(buf, head.at + o, LT.w * LT.h * 4).slice(), LT.w, LT.h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.userData.keepCPU = true; t.needsUpdate = true; return t; }; U.uLA.value = lit(LT.a); U.uLB.value = lit(LT.b);
  const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array }, room0 = [];
  const mat = (k, o = {}) => { const [vertexShader, fragmentShader] = SH[k].map(t => t.replace(/LIGHTX/g, num(LT.x * 2)).replace(/LIGHTZ/g, num(LT.z * 2))), uniforms = {}; for (const u in U) if ((vertexShader + fragmentShader).includes(u)) uniforms[u] = U[u]; const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }); m.name = 'cage ' + k; return m; };
  const up = (k, g, o, order = 0, scale = 1) => { const m = new THREE.Mesh(g, mat(k, o)); m.name = 'cage ' + k; m.renderOrder = order; m.scale.setScalar(scale); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.raycast = () => {}; scene.add(m); room0.push(m); return m; };
  const shape = (k) => { const d = head.meshes[k], g = new THREE.BufferGeometry(), v = (o, t, n) => new T[t](buf, head.at + o, n); for (const [a, [o, t, s, norm]] of Object.entries(d.a)) g.setAttribute(a, new THREE.BufferAttribute(v(o, t, d.n * s), s, !!norm)); g.setIndex(new THREE.BufferAttribute(v(d.i[0], 'u16', d.i[1]), 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.lo).multiplyScalar(d.s), new THREE.Vector3(...d.hi).multiplyScalar(d.s)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return [g, 1 / d.s]; };
  const thin = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  step('shapes', () => { for (const [k, o, order] of [['world', {}, 0], ['pitch', {}, 1], ['ground', {}, 2], ['sky', { depthWrite: false, side: THREE.DoubleSide }, 3], ['glow', light, 7]]) { const [g, s] = shape(k); up(k, g, o, order, s); } });
  for (const k of ['sky', 'glow']) room0.find(m => m.name === 'cage ' + k).frustumCulled = false;
  await breath(); let grass, nets, stands;
  step('grass', () => { grass = new Blades(U, null); const m = up('blades', grass.geo, { side: THREE.DoubleSide }, 1.5); m.frustumCulled = false; });
  await breath(); step('nets', () => { nets = new Nets({ L, GW, GH }); up('nets', nets.geo, thin, 5).frustumCulled = false; });
  await breath(); step('crowd', () => { stands = new Stands(head.fans, (o, t, n) => new T[t](buf, head.at + o, n), U); let m = null; for (const g of stands.g) { const q = up('fans', g, {}, 0.5); if (m) q.material = m; else m = q.material; } for (const g of stands.near) { const q = up('fans', g, {}, 0.5); q.material = m; q.frustumCulled = false; } });
  await breath();
  const quad = (xy) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(xy), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60); g.boundingBox = new THREE.Box3(new THREE.Vector3(-40, 0, -40), new THREE.Vector3(40, 12, 40)); return g; };
  let rain, shade;
  step('rain and shadows', () => {
    const g = quad([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), R = new Float32Array(DROPS * 4); let s = 77; for (let i = 0; i < R.length; i++) R[i] = (s = (s * 16807) % 2147483647) / 2147483647; g.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); g.instanceCount = DROPS; rain = up('rain', g, { ...light, side: THREE.DoubleSide }, 8); rain.frustumCulled = false; rain.visible = false;
    const h = quad([0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1, 0]), I = new Float32Array(MEN * 8); for (let i = 0; i < MEN * 4; i++) { I[i * 2] = i >> 2; I[i * 2 + 1] = i & 3; } h.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 2)); h.instanceCount = MEN * 4; shade = up('shade', h, { transparent: true, depthWrite: false, side: THREE.DoubleSide }, 2.5); shade.frustumCulled = false; shade.visible = false;
    // the scoreboards, one over each end, the one picture
    const b = head.board, P = [], V = [], N = []; b.forEach(([x, y, z, ry], i) => { const c = Math.cos(ry), n = Math.sin(ry); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + q * 1.2 * c, y + r * 0.6, z - q * 1.2 * n); V.push((q + 1) / 2, (r + 1) / 2); } N.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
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
  S = { scene, U, meshes: room0, grass, nets, stands, rain, shade, dots, px, hemi, key, rim, head, said: '', flick: [0, 0, 0, 0], base: [1, 1, 1, 1], match: null, dim: 1 }; cage.spots = head.spots || null; cage.room = room;
  cage.mood({}); cage.score(0, 0, 0); return room;
}

// ---------------------------------------------------------------- while it's on
function update(dt) {
  if (off()) return; const { U } = S; dt = Math.min(0.1, Math.max(0, dt || 0)); U.uT.value = (U.uT.value + dt) % 600; const c = this && this.camera; if (c && c.isPerspectiveCamera && c.far < 95) { c.far = 95; c.updateProjectionMatrix(); }
  let lit = 0; for (let i = 0; i < 4; i++) { let k = S.base[i]; if (S.flick[i] > 0) { S.flick[i] -= dt; const t = S.flick[i]; k = t > 0 ? (Math.sin(t * 61 + i) + Math.sin(t * 23) > 0.4 - (1.6 - t) * 0.8 ? 0.9 : 0.08) : k; } U.uF.value.setComponent(i, k); lit += k / 4; }
  if (Math.abs(lit - S.dim) > 0.002) { S.dim = lit; const M = MOOD[S.mood], q = 0.35 + 0.65 * lit; S.key.intensity = M.keyI * q; S.rim.intensity = M.rimI * q; }
  S.nets.step(dt); S.stands.step(dt); S.grass.step(dt);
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
  net(side, x = 0, y = 0.8, v = 12) { if (off()) return; S.nets.hit(side ? 1 : 0, Math.max(-GW, Math.min(GW, +x || 0)), Math.max(0.1, Math.min(GH, +y || 0)), Math.min(30, Math.abs(+v || 0))); },
  ball(x, y, z) { if (off() || !(x > -99 && y > -99 && z > -99)) return; S.nets.ball(x, y, z); S.U.uBall.value.set(x, y, z); },
  get feet() { return off() ? null : S.U.uFeet.value; },
  roar(side) { if (!off()) S.stands.goal(side); }, ooh(k) { if (!off()) S.stands.ooh(k); }, hush() { if (!off()) S.stands.calm(); },
  colours(a, b) { if (off()) return; const c = new THREE.Color(); for (const [k, v] of [['uC0', a], ['uC1', b]]) { c.set(v); S.U[k].value.set(c.r, c.g, c.b).clampScalar(0.012, 0.85); } },
  score(a, b, clock = 0, names = null) {
    if (off()) return; const n = typeof clock === 'number' ? Math.floor(clock) : clock; if (!names && a === S.a && b === S.b && n === S.n) return; S.a = a; S.b = b; S.n = n;      // (asked every frame: nothing made unless it's changed)
    if (names) S.names = names.map(n => String(n || '').toUpperCase().slice(0, 4)); const s = Math.max(0, Math.floor(+clock || 0)), t = typeof clock === 'string' && isNaN(+clock) ? clock.toUpperCase().slice(0, 10) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, N = S.names || ['HOME', 'AWAY'], k = [a, b, t, N].join('|'); if (k === S.said) return; S.said = k; const p = S.px; p.fill(0);
    write(p, N[0], 2, 1); write(p, N[1], 62 - N[1].length * 6 + 1, 1); const A = String(Math.min(99, a | 0)), B = String(Math.min(99, b | 0)); write(p, A, 16 - A.length * 6, 10, 2); write(p, B, 48 - B.length * 6 + 1, 10, 2); write(p, '-', 30, 13); write(p, t, 32 - t.length * 3, 25); S.dots.needsUpdate = true;
  },
  follow(match) { if (off()) return; S.match = match || null; S.shade.visible = !!match; if (!match) this.eye(0); if (!match) for (const v of S.U.uMen.value) v.z = 0; },
  // each time the camera's moved: the grass goes where it's looking, and the net you're looking through from behind a goal is fainter
  see(camera, cut = false) { if (off()) return; S.grass.see(camera, cut); S.stands.see(EYE.setFromMatrixPosition(camera.matrixWorld), Math.tan(camera.fov * Math.PI / 360) / 0.5, camera.matrixWorld.elements); const z = camera.matrixWorld.elements[14]; this.eye(z); },
  eye(z) { if (off()) return 0; const k = Math.min(1, Math.max(0, (Math.abs(z) - L + 0.3) / 1.9)); S.U.uOut.value.set(z > 0 ? k : 0, z < 0 ? k : 0); return k; },
  // everything on the chip and every shader made before it's seen, one thing a turn (main.js, once the picture's settings are final)
  async warm(renderer, scene, camera) {
    if (off() || S.scene !== scene) return steps; const { U, meshes } = S; for (const k of ['uAtlas', 'uTurf', 'uLA', 'uLB', 'uDots']) { await breath(); step('send ' + k, () => renderer.initTexture(U[k].value)); }
    for (const m of meshes) { await breath(); step('ask ' + m.name, () => renderer.compile(m, camera, scene)); }
    const L0 = performance.now(), P = () => meshes.every(m => { const p = renderer.properties.get(m.material).currentProgram; return !p || !p.isReady || p.isReady(); }); while (!P() && performance.now() - L0 < 4000) await new Promise(r => setTimeout(r, 4));      // (made on the browser's own threads, where it can)
    const small = meshes.slice().sort((x, y) => (x.name === 'cage glow' ? -1 : 0) - (y.name === 'cage glow' ? -1 : 0));      // (the first thing drawn pays for the chip waking up: a small one)
    for (const m of small) { await breath(); const t = performance.now(); await drawInTurns(renderer, scene, camera, { only: new Set([m]), all: true, every: true, dot: true, meshes: 1 }); steps.push({ k: 'draw ' + m.name, ms: +(performance.now() - t).toFixed(1) }); }
    return steps;
  },
};
// (the place gone with its game: nothing of it held here. main.js, as a game ends)
export function dropCage() { S = null; cage.room = null; cage.spots = null; }
