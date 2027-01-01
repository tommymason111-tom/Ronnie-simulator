// A ROOM'S OWN LIGHT (the owner, 2027-01-01: RACE A MATE's look for every map): for the inside of Lidl and La Grande Portion. docs/graphics.md, docs/WHERE.md.
// The whole room is held in little as one small 3D picture (assets/light/<place>.bin, 1.5 MB on the chip: for every 20 cm, how full it is and the light coming off it; tools/graphics/volume.mjs makes it). Every surface in the room
// looks itself up in it, so nothing's drawn twice and not one triangle's added:
//   - a polished floor, glass, chrome and tins show what's really there in front of them (a short walk along the reflection, wider the further it goes: satin, not a mirror);
//   - corners, under shelves and behind things are dark, and a red shelf throws a little red on the white next to it;
//   - the sun comes in through the real windows, where it really is in this game's sky, and things stand in its way; so do people (CAPS, up to eight), who are in the floor too.
// What the sky's doing comes from js/weather.js each frame (its sun, its cloud), so any sky rolled lights the room in its own colour.
//   roomLight(scene, room, 'shop')     at the end of a level's builder: every lit material in the place is told. (await it)
import * as THREE from 'three';
import { quality } from '../quality.js';
import { surfMat } from './surface.js';
import { vcLambert } from '../geo.js';

// each room: its box and how finely it's cut; k: the brightest it holds. inside: where its light is (the rest of the place is left to the weather)
export const VOLS = {
  shop: { n: [160, 16, 144], min: [-18.6, 0, -14.8], max: [14.6, 3.52, 14.8], k: 1.6 },
  shopout: { n: [136, 26, 104], min: [-20, 0, 14.62], max: [25.4, 8.6, 49.4], k: 1.2 },      // (the front and the car park, as they are at noon: for what's in the puddles and the cars' paint)
  restaurant: { n: [120, 17, 90], min: [-12.1, 0, -9.1], max: [12.1, 3.43, 9.1], k: 5 },
};
const LITE = quality.buildTier === 'low', CAPS = 8, v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0));
const BLANK = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); BLANK.needsUpdate = true; BLANK.userData.keep = true;
const SETS = {}; let TAG = '';
const setOf = (name) => SETS[name] || (SETS[name] = { rlVol: { value: BLANK }, rlOn: { value: 0 }, rlSun: { value: new THREE.Vector3(0, 1, 0) }, rlSunC: { value: new THREE.Color(0, 0, 0) }, rlDay: { value: new THREE.Color(0.5, 0.55, 0.6) }, rlCap: { value: v4(CAPS) }, rlCapC: { value: v4(CAPS) }, rlT: { value: 0 }, rlOut: { value: BLANK }, rlZen: { value: new THREE.Color() }, rlHor: { value: new THREE.Color() }, rlGlow: { value: new THREE.Color() }, rlLit: { value: new THREE.Color() }, rlDrk: { value: new THREE.Color() }, rlSky: { value: new THREE.Vector4() } });      // (kept: only numbers, and the room's picture, put in new by each game that's in it)
const fetched = {};
// (asked for as the building begins, read when it's done: nothing waits for it)
export function roomAhead(name) { /* (kept: plain bytes, nothing on the chip) */ return fetched[name] || (fetched[name] = (async () => { const V = VOLS[name], r = await fetch(new URL(`../../assets/light/${name}.bin`, import.meta.url)); if (!r.ok) throw new Error('light ' + r.status);
  const d = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), N = V.n[0] * V.n[1] * V.n[2]; if (d.length !== N * 4) throw new Error('light: wrong size'); const o = new Uint8Array(N * 4); for (let c = 0; c < 4; c++) for (let i = 0, q = c * N, w = 0; i < N; i++) o[i * 4 + c] = w = (w + d[q + i]) & 255; return o; })().catch((e) => { console.warn(e); delete fetched[name]; return null; })); }

const f3 = (a) => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`;
// ---------------------------------------------------------------- what every surface can ask
// rlCone: what's along a line from p, near things sharp and far ones soft (rgb: light, a: how much was in the way). rlSunAt: how much sun gets to p. rlWin: what's seen at a window along a line
const common = (V, P) => `
uniform highp sampler3D rlVol; uniform float rlOn, rlT; uniform vec3 rlSun, rlSunC, rlDay; uniform vec4 rlCap[${CAPS}], rlCapC[${CAPS}];
const vec3 RL0 = ${f3(V.min)}, RLS = ${f3(V.max.map((v, i) => 1 / (v - V.min[i])))};
vec4 rlV(vec3 p, float l) { vec4 s = textureLod(rlVol, (p - RL0) * RLS, l); vec3 c = s.rgb / max(s.a, 0.004); return vec4(c * c * s.a * ${(V.k * 1.7).toFixed(2)}, s.a); }
float rlH(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec4 rlCone(vec3 p, vec3 r, float wide, int n, float j) { vec4 c = vec4(0.0); float t = 0.12 + j * 0.05; for (int i = 0; i < n; i++) { float d = max(0.16, t * 0.4); vec3 q = p + r * t; if (q.y > ${(V.max[1] - 0.05).toFixed(2)} || q.y < 0.0) break; float w = max(0.2, t * wide); vec4 s = rlV(q, log2(w * 4.9)); float a = 1.0 - pow(1.0 - min(s.a, 0.985), d * 4.6); c += (1.0 - c.a) * vec4(s.rgb / max(s.a, 0.004) * a, a); if (c.a > 0.97) break; t += d; } return c; }
// (people: an upright capsule each. xyz: where their feet are; w: how tall. C: their colour; w: how far round)
vec4 rlFolk(vec3 p, vec3 r, float soft) { vec4 o = vec4(0.0); float h = max(1e-4, dot(r.xz, r.xz)); for (int i = 0; i < ${CAPS}; i++) { vec4 c = rlCap[i]; if (c.w < 0.1) continue; vec2 d = c.xz - p.xz; float t = max(0.0, dot(d, r.xz) / h), y = p.y + r.y * t - c.y, e = distance(p.xz + r.xz * t, c.xz), b = soft * (0.03 + t * 0.12), w = rlCapC[i].w * mix(1.0, 0.62, smoothstep(0.55, 0.9, abs(y / c.w - 0.45) * 2.0)); float a = (1.0 - smoothstep(w - b, w + b, e)) * (1.0 - smoothstep(c.w - b, c.w + b, y)) * smoothstep(-0.05, 0.02, y + b); a *= 1.0 - o.a; o += vec4(rlCapC[i].rgb * a, a); } return o; }
// (the dark round people's feet)
float rlFeet(vec3 p) { float o = 1.0; for (int i = 0; i < ${CAPS}; i++) { vec4 c = rlCap[i]; if (c.w < 0.1) continue; vec2 d = p.xz - c.xz; o *= 1.0 - 0.45 * exp(-dot(d, d) * 13.0) * smoothstep(0.6, 0.0, abs(c.y - p.y)); } return o; }
${P.glsl}
`;
// ---------------------------------------------------------------- the two rooms
// rlIn: in this light? rlIrr: light falling on p facing n from the lamps and windows, before what's in the way. rlTop: what's overhead along a line (the strip lights). rlWin, rlSunAt as above
const ROOMS = {
  shop: {
    glsl: '', out: 'shopout', outdoors: (room) => room.yard, shafts: (room) => ({ x0: -18.4, x1: 10.8, y0: 0.1, y1: 2.15, z: 14.55, mullions: room.mullions }),
    make(room) { const C = room.panels, cols = C.map(c => `vec3(${c.map(v => v.toFixed(3)).join(', ')})`), n = cols.length; this.glsl = `
const vec3 RLC[${n}] = vec3[${n}](${cols.join(', ')});
const float RLM[${room.mullions.length}] = float[${room.mullions.length}](${room.mullions.map(v => v.toFixed(3)).join(', ')});
bool rlIn(vec3 p) { return p.x > -18.95 && p.x < 14.66 && p.z > -14.9 && p.z < 14.66 && p.y < 4.2; }
const float RLH = 3.99;
// (the strip lights, as they are in the ceiling, along a line: their own shape, softer the further)
vec3 rlTop(vec3 p, vec3 r, float soft) { if (r.y < 0.02) return vec3(0.0); float t = (RLH - p.y) / r.y; if (t > 40.0) return vec3(0.0); vec2 q = p.xz + r.xz * t; float b = soft * (0.05 + t * 0.055), a = 0.0; for (int i = 0; i < ${n}; i++) { vec3 c = RLC[i]; if (q.y < c.y - 1.2 || q.y > c.z + 1.2) continue; float z = abs(mod(q.y - c.y + 1.2, 2.4) - 1.2), x = abs(q.x - c.x); a += (1.0 - smoothstep(0.27 - b, 0.27 + b, x)) * (1.0 - smoothstep(0.57 - b, 0.57 + b, z)) * min(1.0, 0.27 / max(b, 0.27) * 1.5); } return vec3(0.95, 0.99, 1.06) * a * 7.0 * smoothstep(40.0, 14.0, t); }
float rlPane(vec2 q, float b) { if (q.x < -18.5 - b || q.x > 10.9 + b || q.y > 2.15 + b || q.y < 0.1 - b) return 0.0; float m = 9.0; for (int i = 0; i < ${room.mullions.length}; i++) m = min(m, abs(q.x - RLM[i])); return smoothstep(0.045 - b, 0.045 + b, m) * smoothstep(0.1 - b, 0.1 + b, q.y) * (1.0 - smoothstep(2.15 - b, 2.15 + b, q.y)); }
vec3 rlWin(vec3 p, vec3 r, float soft) { if (r.z < 0.02) return vec3(0.0); float t = (14.6 - p.z) / r.z; vec2 q = p.xy + r.xy * t; float h = r.y / max(0.05, length(r.xz)); return rlDay * rlPane(q, soft * min(0.4, 0.02 + t * 0.03)) * mix(0.34, 1.35, smoothstep(0.0, 0.12, h)) * mix(1.0, 0.45, smoothstep(0.22, 0.42, h)); }
// (in at the front windows, under the canopy, past what's in the way: a walk towards the sun)
float rlSunAt(vec3 p, vec3 n, float j) { if (rlSunC.r < 0.01 || rlSun.z < 0.03) return 0.0; float t = (14.6 - p.z) / rlSun.z; if (t < 0.0) return 0.0; vec3 q = p + rlSun * t; if (q.y > 2.3) return 0.0; float v = rlPane(q.xy, 0.012 + t * 0.006); if (v < 0.01) return 0.0; v *= 1.0 - smoothstep(3.55, 3.72, q.y + rlSun.y * 2.95 / rlSun.z); if (v < 0.01) return 0.0;
  float a = 0.0, s = 0.16 + 0.12 * j; vec3 o = p + n * 0.2; for (int i = 0; i < 12; i++) { if (s > t) break; a += rlV(o + rlSun * s, s * 0.12).a * 0.62; if (a > 1.0) return 0.0; s += max(0.22, s * 0.16); } return v * (1.0 - smoothstep(0.25, 1.0, a)) * (1.0 - rlFolk(p, rlSun, 0.5).a); }
// (the fridges and freezers: lit from inside, along the top of the front. Each: x0, z0, x1, z1)
const vec4 RLK[6] = vec4[6](vec4(-18.6, -14.7, -11.05, -14.02), vec4(-10.95, -14.7, 2.65, -14.02), vec4(-18.6, -13.65, -17.84, -6.15), vec4(-14.33, -12.35, -12.77, -5.85), vec4(2.5, -14.0, 3.3, -12.3), vec4(2.5, -11.9, 3.3, -5.95));
float rlCold(vec3 p) { if (p.y < 0.12 || p.y > 2.13) return 0.0; for (int i = 0; i < 6; i++) { vec4 k = RLK[i]; if (p.x > k.x && p.x < k.z && p.z > k.y && p.z < k.w) return mix(0.62, 1.15, p.y / 2.1); } return 0.0; }
// (brightest under a row of lamps and facing it, falling off between the rows and up in the corners)
float rlRow(vec3 p, vec3 n) { float a = 0.0; for (int i = 0; i < ${n}; i++) { vec3 c = RLC[i]; float dz = max(0.0, max(c.y - 0.6 - p.z, p.z - c.z - 0.6)), h = max(0.25, RLH - p.y); vec3 l = vec3(c.x - p.x, h, dz * sign(c.y - p.z)); float q = dot(l, l); a += max(0.0, dot(n, l) + 0.42 * sqrt(q)) * h / (q * sqrt(q)) * (0.6 + 1.1 * h); } return a; }
vec3 rlIrr(vec3 p, vec3 n) { float k = rlRow(p, n); vec3 e = vec3(0.96, 1.0, 1.08) * (0.68 + 0.68 * min(k, 2.6)) + mix(vec3(0.0), vec3(1.02, 1.0, 0.97), smoothstep(0.25, -0.9, n.y)); vec3 w = vec3(clamp(p.x, -18.0, 10.5), clamp(p.y, 0.4, 1.9), 14.6) - p; float d = length(w); return e + vec3(1.35, 1.6, 1.85) * rlCold(p) + rlDay * (max(0.0, dot(n, w / max(d, 0.01)) + 0.35) / 1.35) * 2.4 / (1.0 + d * 0.9 + d * d * 0.05); }
`; },
  },
  // La Grande Portion: lit already, warm, from its chandeliers, lamps and candles (baked into its corners: kit.js); so that's kept, less flat, and the lamps are in its little picture to gleam in the varnish and brass
  restaurant: {
    glsl: '', keep: 0.86, see: 1.15, glow: ['2.2', '5.0'], far: [0.14, 0.11, 0.085], off: [0.105, 0.085, 0.07], tint: [0.86, 0.84, 0.82], shine: 1.15,
    make() { this.glsl = `
bool rlIn(vec3 p) { return p.x > -12.3 && p.x < 12.3 && p.z > -9.3 && p.z < 9.3 && p.y < 3.7; }
vec3 rlTop(vec3 p, vec3 r, float soft) { return r.y < 0.02 ? vec3(0.0) : vec3(0.34, 0.22, 0.10) * (p.z < -6.2 ? vec3(1.6, 2.2, 3.6) : vec3(1.0)); }
float rlPane(vec2 q, float b) { float x = abs(abs(q.x + 7.5) - 1.5); return (1.0 - smoothstep(0.56 - b, 0.56 + b, x)) * smoothstep(1.57 - b, 1.57 + b, q.y) * (1.0 - smoothstep(2.53 - b, 2.53 + b, q.y)) * smoothstep(0.01 - b, 0.03 + b, abs(q.y - 2.05)); }
vec3 rlWin(vec3 p, vec3 r, float soft) { if (r.z < 0.02) return vec3(0.0); float t = (8.9 - p.z) / r.z; return rlDay * rlPane((p + r * t).xy, soft * min(0.3, 0.02 + t * 0.03)) * 1.1; }
float rlSunAt(vec3 p, vec3 n, float j) { return 0.0; }
// (the evening in at the two windows, and the glow off whatever's alight nearby: candles on cloth, a shade on the bar)
vec3 rlIrr(vec3 p, vec3 n) { vec3 o = vec3(0.0); for (int i = 0; i < 2; i++) { vec3 w = vec3(clamp(p.x, -9.5 + 3.0 * float(i), -8.5 + 3.0 * float(i)), clamp(p.y, 1.6, 2.5), 8.85) - p; float d = length(w); o += rlDay * max(0.0, dot(n, w / max(d, 0.05)) + 0.2) / (1.0 + d * d * 1.3); }
  return o * 1.3; }
`; },
  },
};
// OUTSIDE (the front and the car park): the same idea with its own small picture, and what the sky, the lit windows and the lamps do in wet ground, paint and glass. All of it in the picture's own finished colours: weather.js darkens and lights
// what's drawn after it's been turned into those, so a reflection has to go on after that
//   rlOutLamp: the posts, the canopy's downlights and the windows' spill at night. rlSee: what's seen from p along r (soft: how blurred; up: how far it's smeared upright, as wet ground does). O: what the place says about itself
const outside = (V, O) => `
uniform highp sampler3D rlOut; uniform vec3 rlZen, rlHor, rlGlow, rlLit, rlDrk; uniform vec4 rlSky;
const vec3 RO0 = ${f3(V.min)}, ROS = ${f3(V.max.map((v, i) => 1 / (v - V.min[i])))};
const vec2 RLP[${O.posts.length}] = vec2[${O.posts.length}](${O.posts.map(p => `vec2(${p[0].toFixed(2)}, ${p[1].toFixed(2)})`).join(', ')});
bool rlYard(vec3 p) { return rlOn > 0.5 && p.z > 14.66 && p.z < 50.0 && p.x > -34.0 && p.x < 40.0 || rlOn > 0.5 && p.x > 14.66 && p.x < 40.0 && p.z > -20.0; }
vec4 rlO(vec3 p, float l) { vec4 s = textureLod(rlOut, (p - RO0) * ROS, l); vec3 c = s.rgb / max(s.a, 0.004); return vec4(c * c * ${V.k.toFixed(2)}, s.a); }
float rlNight() { return clamp(wxLamp.r * 1.06, 0.0, 1.0); }
vec3 rlDisp(vec3 c) {
#ifdef TONE_MAPPING
  c = toneMapping(c);
#endif
  return linearToOutputTexel(vec4(c, 1.0)).rgb; }
// (how much of the light from l gets to p: cars and trolleys in the way)
float rlWay(vec3 p, vec3 l, float d, float j) { float a = 0.0, s = 0.25 + 0.3 * j; for (int i = 0; i < 6; i++) { if (s > d || p.y + l.y * s > 2.4) break; a += rlO(p + l * s, 0.0).a * 0.8; s += 0.42; } return 1.0 - smoothstep(0.15, 0.95, a); }
vec3 rlOutLamp(vec3 p, vec3 n, float j, bool sh) { float e = 0.0; for (int i = 0; i < ${O.posts.length}; i++) { vec2 d2 = RLP[i] - p.xz; if (dot(d2, d2) > 420.0) continue; for (float s = -1.0; s < 2.0; s += 2.0) { vec3 l = vec3(d2.x + s * 1.12, ${O.head.toFixed(2)} - p.y, d2.y); if (l.y < 0.2) continue; float q = dot(l, l), d = sqrt(q); l /= d; float k = max(0.0, dot(n, l) + 0.12) * pow(l.y, 5.0) * 64.0 / q; if (sh && k > 0.06) k *= rlWay(p + n * 0.2, l, d, j); e += k; } }
  e *= 5.0; vec3 c = vec3(1.0, 0.74, 0.43) * e / (1.0 + 0.3 * e);
  // (under the canopy: a row of small white lamps; and what the lit shop throws out through its glass)
  { float x = mod(p.x - (${O.down.x.toFixed(2)}) + 1.5, 3.0) - 1.5, h = ${O.down.y.toFixed(2)} - p.y; if (h > 0.0 && p.x < ${(O.down.x1).toFixed(1)}) { vec3 l = vec3(-x, h, ${O.down.z.toFixed(2)} - p.z); float q = dot(l, l); c += vec3(1.0, 0.95, 0.84) * (max(0.0, dot(n, l)) * h / (q * q) * 4.0); } }
  { vec3 w = vec3(clamp(p.x, -18.3, 10.7), clamp(p.y, 0.5, 2.1), 14.62) - p; float d = length(w); c += vec3(0.86, 0.95, 1.0) * max(0.0, dot(n, w / max(d, 0.05)) * 0.7 + 0.3) * 0.9 / (1.0 + 0.35 * d + 0.16 * d * d) * step(14.6, p.z); }
  return c; }
vec3 rlHeaven(vec3 r) { float h = max(r.y, 0.0), sd = max(0.0, dot(r, rlSun)); vec3 c = mix(rlHor, rlZen, pow(h, 0.55)) + rlGlow * (pow(sd, 6.0) * 0.55 + pow(sd, 40.0) * 0.6);
  if (rlSky.x > 0.02) { vec2 u = r.xz / (h + 0.14) * 1.25 + rlSky.yz; float n = wxNoise(u * 1.1 + 3.7) * 0.6 + wxNoise(u * 2.7) * 0.4, k = smoothstep(0.95 - rlSky.x * 0.9, 1.15 - rlSky.x * 0.8, n + 0.1); k = max(k, smoothstep(0.75, 1.0, rlSky.x) * 0.9) * smoothstep(-0.02, 0.15, h); c = mix(c, mix(rlLit, rlDrk, smoothstep(0.3, 0.8, n)), k); }
  c = mix(c, c * 0.25, smoothstep(0.07, 0.03, r.y)); return linearToOutputTexel(vec4(c, 1.0)).rgb; }
vec3 rlSee(vec3 p, vec3 r, float soft, float up, int n, float j) { vec4 c = vec4(0.0); float t = 0.14 + j * 0.28; for (int i = 0; i < n; i++) { vec3 q = p + r * t; if (q.z < 14.7 || q.y > 8.4 || q.x < -19.9 || q.x > 25.2 || q.z > 49.2) break; float d = max(0.3, t * 0.24); vec4 s = rlO(q, log2(max(0.33, t * soft) * 3.0)); float a = 1.0 - pow(1.0 - min(s.a, 0.98), d * 3.4); c += (1.0 - c.a) * vec4(s.rgb * a, a); if (c.a > 0.96) break; t += d; }
  float N = rlNight(); vec3 e = p + r * t; vec3 o = rlDisp(c.rgb / max(c.a, 0.01) * ((wxSkyL.rgb + wxGnd.rgb) * 0.34 + rlSunC * 0.10 + N * mix(vec3(0.34, 0.27, 0.18), vec3(0.75, 0.72, 0.66), smoothstep(18.2, 17.2, e.z) * smoothstep(4.6, 3.6, e.y)))), far = rlHeaven(r);
  if (r.z < -0.02) { float w = (14.7 - p.z) / r.z; vec2 q = p.xy + r.xy * w; float b = (0.03 + w * 0.02) * (1.0 + up * 3.0), v = rlPane(q, min(b, 0.5)); if (v > 0.0) far = mix(far, vec3(0.80, 0.87, 0.92) * (0.62 + 0.5 * wxNoise(vec2(q.x * 1.7, q.y * 2.0))) * mix(0.62, 1.0, N), v); else if (w > 0.0 && q.y < 5.3 && q.x > -19.0 && q.x < 14.7) far = vec3(0.25) * min(vec3(1.0), (wxSkyL.rgb + wxGnd.rgb) * 0.35); }
  o = mix(far, o, c.a);
  if (N > 0.05) { float g = 0.0; for (int i = 0; i < ${O.posts.length}; i++) for (float s = -1.0; s < 2.0; s += 2.0) { vec3 l = normalize(vec3(RLP[i].x + s * 1.12, ${O.head.toFixed(2)}, RLP[i].y) - p); float az = (l.x * r.z - l.z * r.x) / max(0.05, length(l.xz) * length(r.xz)), el = l.y - r.y; if (dot(l.xz, r.xz) < 0.0 && up > 0.0) continue; g += exp(-az * az * mix(900.0, 420.0, up) - el * el * mix(900.0, 9.0, up)); } o += vec3(1.0, 0.78, 0.46) * min(g, 1.6) * N * mix(1.0, 0.9, up); }
  return o; }
`;
// (the car park's tarmac: stones in it, patches dug up and filled, cracks, oil where engines stand, tracks worn by wheels; and how wet)
const TAR = (O) => `float rlPud = 0.0, rlRip = 0.0, rlFine = 0.0; if (rlOn > 0.5) { vec2 q = vWxPos.xz, fq = fwidth(q); float fw = max(fq.x, fq.y); rlFine = smoothstep(0.02, 0.004, fw);
  float big = wxNoise(q * 0.13 + 7.0), mid = wxNoise(q * 0.9), gr = wxNoise(q * 83.0) * 0.6 + wxNoise(mat2(0.8, 0.6, -0.6, 0.8) * q * 151.0) * 0.4, st = smoothstep(0.78, 0.92, wxNoise(mat2(0.6, 0.8, -0.8, 0.6) * q * 117.0 + 9.0)); vec3 c = vec3(0.118, 0.119, 0.124) * (0.72 + 0.5 * big + 0.22 * mid); c *= mix(1.0, 0.70 + 0.60 * gr, smoothstep(0.03, 0.006, fw)); c += st * rlFine * vec3(0.07, 0.068, 0.062);
  { vec2 cell = floor(q / 7.3), f = fract(q / 7.3) * 7.3; float h = wxHash(cell); if (h > 0.62) { vec2 a = vec2(0.6 + 1.6 * wxHash(cell + 3.1), 0.6 + 2.2 * wxHash(cell + 5.7)), s = vec2(1.0 + 2.6 * wxHash(cell + 8.3), 0.8 + 2.0 * wxHash(cell + 1.9)), e = max(a - f, f - a - s); float d = max(e.x, e.y); c *= mix(1.0, h > 0.82 ? 0.66 : 1.28, smoothstep(0.01 + fw, -fw, d)); c *= 1.0 - 0.55 * smoothstep(0.045 + fw, 0.02, abs(d)) * smoothstep(0.1, 0.03, fw); } }
  { float w = wxNoise(q * 0.55 + 20.0) + 0.35 * wxNoise(q * 2.3) + 0.12 * wxNoise(q * 9.0), k = abs(fract(w * 1.15) - 0.5); c *= 1.0 - 0.38 * smoothstep(0.009 + fw * 0.3, 0.002, k) * smoothstep(0.60, 0.72, wxNoise(q * 0.8 + 31.0)) * smoothstep(0.06, 0.02, fw); }
  for (int i = 0; i < 3; i++) { float z = vec3(${O.oil.map(v => v.toFixed(2)).join(', ')})[i]; vec2 d = vec2(mod(q.x - (${O.bay.toFixed(2)}), 2.5) - 1.25, q.y - z); float id = wxHash(vec2(floor((q.x - (${O.bay.toFixed(2)})) / 2.5), z)); c *= 1.0 - 0.6 * id * smoothstep(0.95, 0.25, length(d * vec2(1.0, 0.8)) + 0.6 * wxNoise(q * 3.1)); }
  { float w = 0.0; for (int i = 0; i < 4; i++) w = max(w, smoothstep(0.34, 0.1, abs(q.y - vec4(${O.tracks.map(v => v.toFixed(2)).join(', ')})[i] - 0.25 * sin(q.x * 0.21)))); c *= 1.0 + 0.24 * w; }
  float wet = clamp(wxOut.w, 0.0, 1.0), lay = wxNoise(q * 0.34 + 2.0) * 0.58 + wxNoise(q * 1.3 + 3.1) * 0.27 + wxNoise(q * 4.1) * 0.13 + 0.02 * gr, th = mix(0.80, 0.50, wet); rlPud = smoothstep(th, th + 0.045, lay) * smoothstep(17.9, 18.3, q.y + 30.0 * step(14.9, q.x)); float damp = max(wet * 0.8, smoothstep(th - 0.13, th, lay) * step(17.9, q.y)); c *= 1.0 - 0.5 * damp;
  if (wxLamp.w > 0.01 && rlPud > 0.01) { for (float k = 1.0; k < 3.0; k++) { vec2 g = q * (2.3 * k) + k * 4.0, ce = floor(g), f = fract(g) - 0.5; float h = wxHash(ce), t = fract(wxA.z * (0.9 + h * 0.6) + h * 7.0); vec2 o = f - (vec2(wxHash(ce + 3.7), wxHash(ce + 9.2)) - 0.5) * 0.4; rlRip += (1.0 - t) * (smoothstep(0.07, 0.0, abs(length(o) - t * 0.42)) - smoothstep(0.07, 0.0, abs(length(o) - t * 0.42 - 0.05))) * step(h, wxLamp.w * 0.9 + 0.1); } }
  diffuseColor.rgb = c; }`;
// ---------------------------------------------------------------- into a material's shader, whatever it is
// (three.js's own sums as weather.js and sunlight.js have them by then: inside, the sun's taken out of them and put back by hand, as it comes through the windows; outside, our lamps in place of the map of where they are)
const begin = (yard) => { let t = THREE.ShaderChunk.lights_fragment_begin; const a = 'getDirectionalLightInfo( directionalLight, directLight );', b = 'bool wxqReal = '; if (!t.includes(a) || !t.includes(b)) console.warn('roomlight: sunlight.js has changed');
  t = t.replace(a, a + ' if (rlI) { rlSunL = directLight.color; directLight.color = vec3(0.0); }'); return 'vec3 rlSunL = vec3(0.0);\n' + (yard ? t.replace(b, 'rlY = rlYard(vWxPos); if (rlY) { rlNt = rlNight(); wxqLamp *= 1.0 - rlNt; }\n  ' + b) : t); };
let NO = 0;
function light(m, name, kind) {
  if (!m || m.userData.rl === name) return m;
  // (one that had the other room's light in an earlier game, or is a copy of one that did: back to how it was first, or it's written in twice and nothing with it on is drawn. Lidl, then the restaurant, 2027-01-01)
  const had = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && m.onBeforeCompile.__rl; if (had) { if (had.ob) m.onBeforeCompile = had.ob; else delete m.onBeforeCompile; if (had.ck) m.customProgramCacheKey = had.ck; else delete m.customProgramCacheKey; }
  const U = setOf(name), V = VOLS[name], ob = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, ck = m.customProgramCacheKey, key0 = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? ck.call(m) : (ob ? ob.toString().length + ':' : '');
  const R = ROOMS[name]; m.userData.rl = name; m.__rl = { ob, ck: ob || key0 ? ck : null, kind };      // (as it was: for trying things out, tools/graphics/live.mjs)
  const no = m.userData.rlNo = ++NO; m.onBeforeCompile = function (s, r) { if (ob) ob.call(this, s, r); if ((this && this.userData ? this : m).userData.rlNo !== no) return;      // (an earlier room's, under something else's patch: the newest one does it)
    for (const k in U) if (k !== 'shaft') s.uniforms[k] = U[k]; let f = s.fragmentShader; const Y = R.yard;
    f = f.replace('void main() {', `${common(V, R)}${Y ? outside(VOLS[R.out], Y) : ''}\nvoid main() {`)
      .replace('#include <lights_fragment_begin>', `vec3 rlP = vWxPos, rlN = normalize((vec4(normal, 0.0) * viewMatrix).xyz); bool rlI = rlOn > 0.5 && rlIn(rlP); float rlJ = rlH(gl_FragCoord.xy), rlAO = 1.0;${Y ? ' bool rlY = false; float rlNt = 0.0;' : ''}\n${begin(Y)}`)
      .replace('#include <lights_fragment_end>', `if (rlI) { vec4 a = rlV(rlP + rlN * 0.24, 0.6), b = rlV(rlP + rlN * 0.62, 1.9), d = rlV(rlP + rlN * 1.5 + vec3(0.0, 0.25, 0.0), 3.2); rlAO = (1.0 - 0.75 * a.a) * (1.0 - 0.7 * b.a) * (1.0 - 1.1 * min(0.6, d.a)) * ${R.keep ? '1.12' : '1.27'}${kind === 'floor' ? ` * rlFeet(rlP)${R.keep ? '' : ' * (1.0 - 0.45 * smoothstep(0.12, 0.6, a.a)) * (1.0 - 0.25 * smoothstep(0.1, 0.5, b.a))'}` : ''}; ${m.name === 'products' ? 'rlAO = mix(1.0, rlAO, 0.35); ' : ''}irradiance = ${R.keep ? `(irradiance * ${R.keep} + rlIrr(rlP, rlN)) * rlAO` : 'rlIrr(rlP, rlN) * rlAO * mix(1.0, wxUnder(vWxPos), 0.8)'}${kind === 'floor' ? ` * ${f3(R.tint || [0.68, 0.71, 0.79])}` : ''} + (a.rgb * 0.45 + b.rgb * 0.6)${R.glow ? ` + (b.rgb * ${R.glow[0]} + d.rgb * ${R.glow[1]}) * rlAO` : ''};${R.keep ? ' irradiance *= vec3(0.965, 1.01, 1.10);' : ' irradiance *= vec3(0.985, 0.99, 1.035);'}
  float s = max(0.0, dot(rlN, rlSun)); if (s > 0.0) reflectedLight.directDiffuse += rlSunC * s * (wxqReal ? (rlP.z > -14.0 && rlSun.z > 0.03 && wxqSun > 0.01 && rlP.z + rlSun.z * (2.3 - rlP.y) / max(rlSun.y, 0.01) > 14.3 ? wxqSun : 0.0) : rlSunAt(rlP, rlN, rlJ)) * BRDF_Lambert(material.diffuseColor); }${Y ? `\n  if (rlNt > 0.02) irradiance += rlOutLamp(vWxPos, rlN, rlJ, ${kind === 'tar'}) * rlNt * wxUnder(vWxPos);` : ''}\n#include <lights_fragment_end>`);
    const SH = kind === 'floor' ? (m.userData.rlShine ?? 1) * (R.shine || 1) : 1; if (kind === 'floor' && SH > 0) f = f.replace('#include <opaque_fragment>', `if (rlI && rlOn < 1.5) { vec3 V = normalize(cameraPosition - rlP), n = normalize(mix(vec3(0.0, 1.0, 0.0), rlN, 0.22)), r = reflect(-V, n); r.y = max(r.y, 0.015); r = normalize(r); float w = fwN(rlP.xz * 1.3 + 3.0) * 0.6 + fwN(rlP.xz * 5.1) * 0.4, c = max(0.0, V.y), F = (${R.keep ? 0.07 : 0.2} + 0.85 * pow(1.0 - c, ${R.keep ? 2.9 : 2.1})) * mix(0.72, 1.12, w) * ${R.keep ? SH.toFixed(3) : 'smoothstep(0.1, 0.34, dot(diffuseColor.rgb, vec3(0.33)))'};
  vec4 o = rlFolk(rlP, r, 1.0), q = rlCone(rlP, r, ${R.keep ? 0.13 : 0.08}, ${LITE ? 7 : 10}, rlJ); vec3 far = rlTop(rlP, r, mix(1.25, 0.8, w)) + rlWin(rlP, r, 1.0) + ${f3(R.far || [0.12, 0.125, 0.13])}; outgoingLight *= 1.0 - 0.6 * F; outgoingLight += (o.rgb + (1.0 - o.a) * (q.rgb * ${(R.see || 2.3).toFixed(2)} + (1.0 - q.a) * far)) * F; }\n#include <opaque_fragment>`);
    if (kind === 'surface' || kind === 'shiny') f = f.replace('#include <opaque_fragment>', `{ float g = ${kind === 'surface' ? 'rsGl' : Math.min(0.85, 0.3 + m.shininess / 120).toFixed(2)}; if (rlI && rlOn < 1.5 && g > 0.3) { vec3 V = normalize(cameraPosition - rlP), r = reflect(-V, rlN); float F = ${kind === 'surface' ? 'mix(0.05 + 0.6 * pow(1.0 - max(0.0, dot(V, rlN)), 4.0), 0.55, rsMet)' : '0.07 + 0.5 * pow(1.0 - max(0.0, dot(V, rlN)), 4.0)'}; vec4 q = rlCone(rlP + rlN * 0.16, r, mix(0.5, 0.16, g), ${LITE ? 3 : 5}, rlJ); vec3 far = r.y > 0.0 ? rlTop(rlP, r, 2.2 - g) + rlWin(rlP, r, 1.5) + ${f3(R.far || [0.42, 0.42, 0.42])} : ${f3(R.off || [0.34, 0.34, 0.34])}; outgoingLight += (q.rgb + (1.0 - q.a) * far) * F * g * ${kind === 'surface' ? 'mix(vec3(1.0), diffuseColor.rgb, rsMet)' : 'vec3(1.0)'} * (0.35 + 0.65 * rlAO); } }\n#include <opaque_fragment>`);
    if (kind === 'glass') f = f.replace('#include <opaque_fragment>', `if (rlI && rlOn < 1.5) { vec3 V = normalize(cameraPosition - rlP), n = dot(V, rlN) < 0.0 ? -rlN : rlN, r = reflect(-V, n); float nt = ${R.keep ? '0.0' : 'rlP.z > 14.3 ? smoothstep(0.35, 0.08, rlDay.g) : 0.0'}, F = 0.10 + 0.12 * nt + 0.8 * pow(1.0 - max(0.0, dot(V, n)), 3.0); vec4 q = rlCone(rlP + n * 0.2, r, 0.07, ${LITE ? 6 : 9}, rlJ); vec3 c = q.rgb + (1.0 - q.a) * (rlTop(rlP, r, 0.7) + rlWin(rlP, r, 0.6) + ${f3(R.off || [0.08, 0.08, 0.08])}); c = mix(c, c * smoothstep(0.1, 0.9, max(c.r, max(c.g, c.b))) * 1.5, nt); float a = clamp(F + 0.05 + 0.10 * nt, 0.0, 0.9); outgoingLight = (c * F + outgoingLight * 0.05 * (1.0 - nt)) / a;      // (at night the lit shop's in it and it's darker beyond)
  diffuseColor.a = a; }\n#include <opaque_fragment>`);
    if (Y) { if (kind === 'tar') { if (!f.includes('#include <map_fragment>')) console.warn('tarmac: no map_fragment'); f = f.replace('#include <map_fragment>', TAR(Y)); }
      // weather.js's own piece, with our lamps in its light, and our own puddles in place of its
      let g = THREE.ShaderChunk.fog_fragment; const cut = (a, b) => { if (!g.includes(a)) console.warn('roomlight: weather.js has changed:', a); g = g.replace(a, b); };
      if (kind === 'tar') cut('if (wxqUp > 0.8) {', 'if (wxqUp > 0.8 && !rlY) {');
      const see = kind === 'tar' ? `{ vec3 V = normalize(cameraPosition - vWxPos), n = normalize(vec3((wxNoise(vWxPos.xz * 23.0) - 0.5) * 0.10 * (1.0 - rlPud) + rlRip * 0.07, 1.0, (wxNoise(vWxPos.xz * 23.0 + 40.0) - 0.5) * 0.10 * (1.0 - rlPud) + rlRip * 0.05)), r = reflect(-V, n); r.y = max(0.02, r.y); r = normalize(r);
          float c = clamp(V.y, 0.0, 1.0), F = mix(0.05 + 0.17 * wxOut.w, 0.34, rlPud) + mix(0.25 + 0.45 * wxOut.w, 0.66, rlPud) * pow(1.0 - c, mix(4.5, 2.4, max(rlPud, wxOut.w))), dull = 1.0 - rlPud;
          float ao = 1.0 - 0.62 * rlO(vWxPos + vec3(0.0, 0.22, 0.0), 0.3).a - 0.30 * rlO(vWxPos + vec3(0.0, 0.7, 0.0), 1.6).a; gl_FragColor.rgb *= clamp(ao, 0.12, 1.0);
          if (F > 0.03) gl_FragColor.rgb = mix(gl_FragColor.rgb, rlSee(vWxPos + vec3(0.0, 0.06, 0.0), r, mix(0.07, 0.24, dull), dull, ${LITE ? 8 : 14}, rlJ) * mix(1.0, 0.75, dull), F); }`
        : kind === 'surface' || kind === 'shiny' ? `{ float g = ${kind === 'surface' ? 'rsGl' : '0.6'}; if (g > 0.52) { vec3 V = normalize(cameraPosition - vWxPos), r = reflect(-V, rlN); float mt = ${kind === 'surface' ? 'rsMet' : '0.0'}, F = mix(0.06 + 0.24 * smoothstep(0.91, 0.94, g) + 0.7 * pow(1.0 - max(0.0, dot(V, rlN)), 3.4), 0.5, mt) * smoothstep(0.5, 0.85, g); vec3 e = rlSee(vWxPos + rlN * 0.34, r, mix(0.25, 0.06, g), 0.0, ${LITE ? 5 : 9}, rlJ); gl_FragColor.rgb = mix(gl_FragColor.rgb, e * mix(vec3(1.0), 0.35 + 0.65 * gl_FragColor.rgb / max(0.08, max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b))), mt), F); } }`
        : kind === 'glass' ? `if (cameraPosition.z > 14.7 || cameraPosition.x > 14.7) { vec3 V = normalize(cameraPosition - vWxPos), n = dot(V, rlN) < 0.0 ? -rlN : rlN, r = reflect(-V, n); float F = 0.07 + 0.8 * pow(1.0 - max(0.0, dot(V, n)), 3.2), A = clamp(F + 0.04, 0.0, 0.95); gl_FragColor = vec4(rlSee(vWxPos + n * 0.35, r, 0.05, 0.0, ${LITE ? 7 : 12}, rlJ) * F / A, A); }` : '';
      if (see) cut('wxFogK = mix(1.0, wxqOut, wxA.y);', `${kind === 'glass' ? '' : 'if (rlY) '}${see}\n  wxFogK = mix(1.0, wxqOut, wxA.y);`);
      f = f.replace('#include <fog_fragment>', g); }
    s.fragmentShader = f; };
  m.onBeforeCompile.__rl = { ob, ck: Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? ck : null };
  m.customProgramCacheKey = () => key0 + '|rl' + name + kind + TAG + (kind === 'shiny' ? m.shininess : '') + (m.userData.rlShine ?? ''); m.needsUpdate = true; return m;
}
// (the two materials every map shares: this room's own of each)
const own = (m, name, kind) => { const c = m.clone(); c.name = m.name; c.onBeforeCompile = m.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; return light(c, name, kind); };

// LIGHT YOU CAN SEE: the sun's shafts from a row of windows, as upright sheets hung along them, leaning the way the sun does, with dust in them. One draw, a hundred triangles, and none at all when there's no sun to come in
function shafts(U, W) {
  const P = [], Q = [], I = [], n = Math.floor((W.x1 - W.x0) / 0.4); let at = 0; for (let i = 0; i < n; i++) { const x = W.x0 + (i + 0.5) * (W.x1 - W.x0) / n; if (W.mullions.some(m => Math.abs(m - x) < 0.07)) continue; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x, W.y0 + v * (W.y1 - W.y0), W.z); Q.push(u, v, (i * 0.618) % 1); } I.push(at, at + 1, at + 2, at, at + 2, at + 3); at += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ name: 'sun shafts', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { rlSun: U.rlSun, rlSunC: U.rlSunC, rlT: U.rlT },
    vertexShader: 'attribute vec3 q; uniform vec3 rlSun; varying vec3 vQ, vP; varying float vE; void main() { float L = 2.15 / max(0.12, rlSun.y); vec3 p = position - rlSun * q.x * L; vQ = q; vP = p; vec3 n = normalize(cross(vec3(0.0, 1.0, 0.0), rlSun)); vE = abs(dot(n, normalize(cameraPosition - p))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform vec3 rlSunC; uniform float rlT; varying vec3 vQ, vP; varying float vE; float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() { if (vP.y < 0.0) discard; float a = smoothstep(0.0, 0.12, vQ.y) * (1.0 - smoothstep(0.8, 1.0, vQ.y)) * smoothstep(0.0, 0.05, vQ.x) * pow(1.0 - vQ.x, 1.4) * smoothstep(0.02, 0.5, vE) * smoothstep(0.4, 2.2, distance(cameraPosition, vP)) * smoothstep(15.5, 14.4, cameraPosition.z) * (0.7 + 0.6 * vQ.z);
        a *= min(1.0, abs(normalize(vP - cameraPosition).z) * 1.7) * smoothstep(17.0, 6.0, distance(cameraPosition, vP));      // (looking along the windows you look through them all: together they're never thicker than straight on, or nobody stood down there could be seen)
        vec3 c = vP * 26.0 + vec3(0.0, rlT * 1.3, rlT * 0.9), f = fract(c) - 0.5, o = vec3(h(floor(c)), h(floor(c) + 7.0), 0.5) - 0.5; float d = (1.0 - smoothstep(0.05, 0.13, length(f - o * 0.6))) * step(0.965, h(floor(c) + 3.0)); gl_FragColor = vec4(rlSunC * a * (0.0016 + d * 0.03) * 0.6, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace(/\n\s*#include <tonemapping_fragment>/, '') });
  const o = new THREE.Mesh(g, m); o.name = 'sun shafts'; o.frustumCulled = false; o.renderOrder = 6; o.raycast = () => {}; U.shaft = { value: o }; return o;
}
export async function roomLight(scene, room, name, tag = 0) {
  if (window.__rlPlain || scene.userData.race) return; if (tag) TAG = '#' + tag; const U = setOf(name), V = VOLS[name], R = ROOMS[name], d = await roomAhead(name), d2 = R.out ? await roomAhead(R.out) : null; delete fetched[name]; if (!d) return; R.yard = d2 && R.outdoors ? R.outdoors(room) : null; R.make(room);
  for (const k in SETS) if (SETS[k].rlVol.value !== BLANK) { SETS[k].rlVol.value.dispose(); SETS[k].rlVol.value = BLANK; SETS[k].rlOn.value = 0; if (SETS[k].rlOut.value !== BLANK) { SETS[k].rlOut.value.dispose(); SETS[k].rlOut.value = BLANK; } }
  const held = (d, V) => { const t = new THREE.Data3DTexture(d, ...V.n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 4; t.userData.keep = true; t.name = 'room in little'; t.onUpdate = () => { t.image = { data: null, width: V.n[0], height: V.n[1], depth: V.n[2] }; t.onUpdate = null; }; t.needsUpdate = true; return t; }; U.rlVol.value = held(d, V); if (R.yard) { U.rlOut.value = held(d2, VOLS[R.out]); delete fetched[R.out]; } U.rlOn.value = 1;
  const SW = new Map([[surfMat, null], [vcLambert, null]]);
  scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh) return; const one = (m) => { if (!(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m; if (SW.has(m)) { if (!SW.get(m)) SW.set(m, own(m, name, m === surfMat ? 'surface' : 'plain')); return SW.get(m); }
    return light(m, name, m.userData.rlKind || (m.name === 'products' && m.isMeshPhongMaterial ? 'shiny' : '') || (m.customProgramCacheKey && m.customProgramCacheKey() === 'kitfloor' ? 'floor' : 'plain')); }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    const k = o.material.__rl && o.material.__rl.kind; if ((k === 'floor' || k === 'tar') && !o.material.transparent && !o.renderOrder) o.renderOrder = 1; });      // (the ground last of what's solid: it's the dearest to work out, so none of it's done where something stands in front)
  { const o = scene.getObjectByName('floor sheen'); if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }      // (the strip lights in the floor, as they were: in the floor's own shader now, behind what's in front of them)
  { const o = scene.getObjectByName('led panels'); if (o) o.material.color.setRGB(2.3, 2.35, 2.45); }      // (lamps, not white paint)
  if (R.yard) scene.traverse((o) => { const m = o.material; if (m && m.uniforms && m.uniforms.uFlat && m.uniforms.uFlat.value > 0.5 && m.userData.night) o.visible = false; });      // (the pools of light painted under the posts: the ground's really lit now)
  // who's about: the nearest few, by the hips of each body that's drawn
  const caps = U.rlCap.value, capC = U.rlCapC.value, who = [], p = new THREE.Vector3(), eye = new THREE.Vector3(); let next = 0;
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const people = (dt) => {      // (where they are, never them: the room's kept after a game, and a bone holds everybody in it)
     if ((next -= dt) <= 0) { next = 0.5; who.length = 0; const seen = new Set(); if (room.camera) room.camera.getWorldPosition(eye); scene.traverse((o) => { if (!o.isSkinnedMesh || !o.skeleton || seen.has(o.skeleton.bones[0]) || !shown(o)) return; const b = o.skeleton.bones[0]; seen.add(b); p.setFromMatrixPosition(b.matrixWorld); who.push({ m: b.matrixWorld, d: p.distanceToSquared(eye) }); }); who.sort((a, b) => a.d - b.d); who.length = Math.min(who.length, CAPS); }
    for (let i = 0; i < CAPS; i++) { const w = who[i]; if (!w) { caps[i].w = 0; continue; } p.setFromMatrixPosition(w.m); const up = Math.min(1.78, Math.max(0.5, p.y * 1.85)); caps[i].set(p.x, Math.max(0, p.y - 0.98), p.z, up); capC[i].set(0.16, 0.15, 0.16, 0.2); } };
  // the sky's own light, told each frame by whatever draws first
  const sun = U.rlSun.value, sc = U.rlSunC.value, day = U.rlDay.value, col = new THREE.Color(); room.light = { U, tell(W) { if (!W) return; const P = W.params || {}, S = W.sky && W.sky.material.uniforms; if (S && S.uSun) { sun.copy(S.uSun.value); U.rlZen.value.copy(S.uZen.value); U.rlHor.value.copy(S.uHor.value); U.rlGlow.value.copy(S.uSunCol.value); U.rlLit.value.copy(S.uCloudLit.value); U.rlDrk.value.copy(S.uCloudDark.value); U.rlSky.value.set(S.uCover.value, S.uDrift.value.x, S.uDrift.value.y, 0); } const el = sun.y, up = Math.min(1, Math.max(0, (el + 0.02) / 0.1)), cl = P.cloud || 0, dk = P.dark || 0, low = Math.min(1, Math.max(0, (0.5 - el) / 0.42));
    sc.setRGB(1, 1 - 0.52 * low, 1 - 0.86 * low).multiplyScalar(up * Math.max(0, 1 - cl * 1.15) * (7.5 - 2.0 * low)); const g = W.U && W.U.wxSky, o = W.U && W.U.wxOut; if (g) day.setRGB(g.x, g.y, g.z); if (o) { col.setRGB(o.x, o.y, o.z); day.lerp(col, 0.45); } { const L = room.sun; if (L && L.intensity > 0 && W.onSky) sc.copy(L.color).multiplyScalar(sun.y > 0.02 ? L.intensity * 0.85 : 0); if (!R.keep) { const l = sc.r * 0.3 + sc.g * 0.59 + sc.b * 0.11; sc.setRGB(l, l, l); if (day.r > day.b) { const q = (day.r + day.g + day.b) / 3; day.setRGB(q * 0.98, q, q * 1.03); } } }      // (Lidl: white shop light and a white sun in every sky, never a golden one (owner, 2027-01-01))
          // (the sun every map has now: js/sunlight.js)
    day.multiplyScalar(0.95 * Math.max(0.05, Math.min(1, (el + 0.1) / 0.3)) * (1 - dk * 0.35));
    U.rlT.value = (W.state ? W.state.t : 0) % 1000; if (U.shaft) U.shaft.value.geometry.setDrawRange(0, sc.r > 0.05 && sun.z > 0.05 && sun.y * 2.95 / sun.z < 3 ? Infinity : 0); } };
  if (window.__rlBake) U.rlOn.value = 2;
  if (R.shafts) scene.add(shafts(U, R.shafts(room)));
  const was = room.update0 || (room.update0 = room.update); room.update = function (dt) { was.call(this, dt); people(dt); room.light.tell(window.__weather); };
}
