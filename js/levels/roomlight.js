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
  restaurant: { n: [120, 17, 90], min: [-12.1, 0, -9.1], max: [12.1, 3.43, 9.1], k: 1.6 },
};
const LITE = quality.buildTier === 'low', CAPS = 8, v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, 0));
const BLANK = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); BLANK.needsUpdate = true; BLANK.userData.keep = true;
const SETS = {}; let TAG = '';
const setOf = (name) => SETS[name] || (SETS[name] = { rlVol: { value: BLANK }, rlOn: { value: 0 }, rlSun: { value: new THREE.Vector3(0, 1, 0) }, rlSunC: { value: new THREE.Color(0, 0, 0) }, rlDay: { value: new THREE.Color(0.5, 0.55, 0.6) }, rlCap: { value: v4(CAPS) }, rlCapC: { value: v4(CAPS) }, rlT: { value: 0 } });
const fetched = {};
// (asked for as the building begins, read when it's done: nothing waits for it)
export function roomAhead(name) { return fetched[name] || (fetched[name] = (async () => { const V = VOLS[name], r = await fetch(new URL(`../../assets/light/${name}.bin`, import.meta.url)); if (!r.ok) throw new Error('light ' + r.status);
  const d = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), N = V.n[0] * V.n[1] * V.n[2]; if (d.length !== N * 4) throw new Error('light: wrong size'); const o = new Uint8Array(N * 4); for (let c = 0; c < 4; c++) for (let i = 0, q = c * N, w = 0; i < N; i++) o[i * 4 + c] = w = (w + d[q + i]) & 255; return o; })().catch((e) => { console.warn(e); delete fetched[name]; return null; })); }

const f3 = (a) => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`;
// ---------------------------------------------------------------- what every surface can ask
// rlCone: what's along a line from p, near things sharp and far ones soft (rgb: light, a: how much was in the way). rlSunAt: how much sun gets to p. rlWin: what's seen at a window along a line
const common = (V, P) => `
uniform highp sampler3D rlVol; uniform float rlOn, rlT; uniform vec3 rlSun, rlSunC, rlDay; uniform vec4 rlCap[${CAPS}], rlCapC[${CAPS}];
const vec3 RL0 = ${f3(V.min)}, RLS = ${f3(V.max.map((v, i) => 1 / (v - V.min[i])))};
vec4 rlV(vec3 p, float l) { vec4 s = textureLod(rlVol, (p - RL0) * RLS, l); vec3 c = s.rgb / max(s.a, 0.004); return vec4(c * c * s.a * ${(V.k * 1.7).toFixed(2)}, s.a); }
float rlH(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec4 rlCone(vec3 p, vec3 r, float wide, int n, float j) { vec4 c = vec4(0.0); float t = 0.10 + j * 0.10; for (int i = 0; i < n; i++) { float d = max(0.15, t * 0.27); vec3 q = p + r * t; if (q.y > ${(V.max[1] - 0.05).toFixed(2)} || q.y < 0.0) break; float w = max(0.2, t * wide); vec4 s = rlV(q, log2(w * 4.9)); float a = 1.0 - pow(1.0 - min(s.a, 0.985), d * 4.6); c += (1.0 - c.a) * vec4(s.rgb / max(s.a, 0.004) * a, a); if (c.a > 0.97) break; t += d; } return c; }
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
    glsl: '', shafts: (room) => ({ x0: -18.4, x1: 10.8, y0: 0.1, y1: 2.15, z: 14.55, mullions: room.mullions }),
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
};
// ---------------------------------------------------------------- into a material's shader, whatever it is
const BEGIN = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); if (rlI) directLight.color = vec3(0.0);');
function light(m, name, kind) {
  if (!m || m.userData.rl === name) return m; const U = setOf(name), V = VOLS[name], ob = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, ck = m.customProgramCacheKey, key0 = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? ck.call(m) : (ob ? ob.toString().length + ':' : '');
  const R = ROOMS[name]; m.userData.rl = name; m.__rl = { ob, ck: ob || key0 ? ck : null, kind };      // (as it was: for trying things out, tools/graphics/live.mjs)
  m.onBeforeCompile = function (s, r) { if (ob) ob.call(this, s, r); for (const k in U) if (k !== 'shaft') s.uniforms[k] = U[k]; let f = s.fragmentShader;
    f = f.replace('void main() {', `${common(V, R)}\nvoid main() {`)
      .replace('#include <lights_fragment_begin>', `vec3 rlP = vWxPos, rlN = normalize((vec4(normal, 0.0) * viewMatrix).xyz); bool rlI = rlOn > 0.5 && rlIn(rlP); float rlJ = rlH(gl_FragCoord.xy), rlAO = 1.0;\n${BEGIN}`)
      .replace('#include <lights_fragment_end>', `if (rlI) { vec4 a = rlV(rlP + rlN * 0.24, 0.6), b = rlV(rlP + rlN * 0.62, 1.9), d = rlV(rlP + rlN * 1.5 + vec3(0.0, 0.25, 0.0), 3.2); rlAO = (1.0 - 0.75 * a.a) * (1.0 - 0.7 * b.a) * (1.0 - 1.1 * min(0.6, d.a)) * 1.12${kind === 'floor' ? ' * rlFeet(rlP)' : ''}; ${m.name === 'products' ? 'rlAO = mix(1.0, rlAO, 0.35); ' : ''}irradiance = rlIrr(rlP, rlN) * rlAO${kind === 'floor' ? ' * vec3(0.66, 0.69, 0.74)' : ''} + (a.rgb * 0.45 + b.rgb * 0.6);
  float s = max(0.0, dot(rlN, rlSun)); if (s > 0.0) reflectedLight.directDiffuse += rlSunC * s * rlSunAt(rlP, rlN, rlJ) * BRDF_Lambert(material.diffuseColor); }\n#include <lights_fragment_end>`);
    if (kind === 'floor') f = f.replace('#include <opaque_fragment>', `if (rlI && rlOn < 1.5) { vec3 V = normalize(cameraPosition - rlP), n = normalize(mix(vec3(0.0, 1.0, 0.0), rlN, 0.22)), r = reflect(-V, n); r.y = max(r.y, 0.015); r = normalize(r); float w = fwN(rlP.xz * 1.3 + 3.0) * 0.6 + fwN(rlP.xz * 5.1) * 0.4, c = max(0.0, V.y), F = (0.13 + 0.85 * pow(1.0 - c, 2.4)) * mix(0.72, 1.12, w) * smoothstep(0.1, 0.34, dot(diffuseColor.rgb, vec3(0.33)));
  vec4 o = rlFolk(rlP, r, 1.0), q = rlCone(rlP, r, 0.13, ${LITE ? 7 : 14}, rlJ); vec3 far = rlTop(rlP, r, mix(1.25, 0.8, w)) + rlWin(rlP, r, 1.0) + vec3(0.12, 0.125, 0.13); outgoingLight *= 1.0 - 0.6 * F; outgoingLight += (o.rgb + (1.0 - o.a) * (q.rgb * 1.7 + (1.0 - q.a) * far)) * F; }\n#include <opaque_fragment>`);
    if (kind === 'surface' || kind === 'shiny') f = f.replace('#include <opaque_fragment>', `{ float g = ${kind === 'surface' ? 'rsGl' : Math.min(0.85, 0.3 + m.shininess / 120).toFixed(2)}; if (rlI && rlOn < 1.5 && g > 0.3) { vec3 V = normalize(cameraPosition - rlP), r = reflect(-V, rlN); float F = ${kind === 'surface' ? 'mix(0.05 + 0.6 * pow(1.0 - max(0.0, dot(V, rlN)), 4.0), 0.55, rsMet)' : '0.07 + 0.5 * pow(1.0 - max(0.0, dot(V, rlN)), 4.0)'}; vec4 q = rlCone(rlP + rlN * 0.16, r, mix(0.5, 0.16, g), ${LITE ? 3 : 7}, rlJ); vec3 far = r.y > 0.0 ? rlTop(rlP, r, 2.2 - g) + rlWin(rlP, r, 1.5) + vec3(0.42) : vec3(0.34); outgoingLight += (q.rgb + (1.0 - q.a) * far) * F * g * ${kind === 'surface' ? 'mix(vec3(1.0), diffuseColor.rgb, rsMet)' : 'vec3(1.0)'} * (0.35 + 0.65 * rlAO); } }\n#include <opaque_fragment>`);
    if (kind === 'glass') f = f.replace('#include <opaque_fragment>', `if (rlI && rlOn < 1.5) { vec3 V = normalize(cameraPosition - rlP), n = dot(V, rlN) < 0.0 ? -rlN : rlN, r = reflect(-V, n); float F = 0.10 + 0.8 * pow(1.0 - max(0.0, dot(V, n)), 3.0); vec4 q = rlCone(rlP + n * 0.2, r, 0.07, ${LITE ? 6 : 13}, rlJ); vec3 c = q.rgb + (1.0 - q.a) * (rlTop(rlP, r, 0.7) + rlWin(rlP, r, 0.6) + vec3(0.08)); float a = clamp(F + 0.05, 0.0, 0.9); outgoingLight = (c * F + outgoingLight * 0.05) / a; diffuseColor.a = a; }\n#include <opaque_fragment>`);
    s.fragmentShader = f; };
  m.customProgramCacheKey = () => key0 + '|rl' + name + kind + TAG + (kind === 'shiny' ? m.shininess : ''); m.needsUpdate = true; return m;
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
      void main() { if (vP.y < 0.0) discard; float a = smoothstep(0.0, 0.12, vQ.y) * (1.0 - smoothstep(0.8, 1.0, vQ.y)) * smoothstep(0.0, 0.05, vQ.x) * pow(1.0 - vQ.x, 1.4) * smoothstep(0.02, 0.5, vE) * smoothstep(0.4, 2.2, distance(cameraPosition, vP)) * (0.7 + 0.6 * vQ.z);
        vec3 c = vP * 26.0 + vec3(0.0, rlT * 1.3, rlT * 0.9), f = fract(c) - 0.5, o = vec3(h(floor(c)), h(floor(c) + 7.0), 0.5) - 0.5; float d = (1.0 - smoothstep(0.05, 0.13, length(f - o * 0.6))) * step(0.965, h(floor(c) + 3.0)); gl_FragColor = vec4(rlSunC * a * (0.0016 + d * 0.035), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace(/\n\s*#include <tonemapping_fragment>/, '') });
  const o = new THREE.Mesh(g, m); o.name = 'sun shafts'; o.frustumCulled = false; o.renderOrder = 6; o.raycast = () => {}; U.shaft = { value: o }; return o;
}
export async function roomLight(scene, room, name, tag = 0) {
  if (window.__rlPlain) return; if (tag) TAG = '#' + tag; const U = setOf(name), V = VOLS[name], R = ROOMS[name], d = await roomAhead(name); delete fetched[name]; if (!d) return; R.make(room);
  for (const k in SETS) if (SETS[k].rlVol.value !== BLANK) { SETS[k].rlVol.value.dispose(); SETS[k].rlVol.value = BLANK; SETS[k].rlOn.value = 0; }
  const t = new THREE.Data3DTexture(d, ...V.n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 4; t.userData.keep = true; t.name = 'room in little'; t.onUpdate = () => { t.image = { data: null, width: V.n[0], height: V.n[1], depth: V.n[2] }; t.onUpdate = null; }; t.needsUpdate = true; U.rlVol.value = t; U.rlOn.value = 1;
  const SW = new Map([[surfMat, null], [vcLambert, null]]);
  scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh) return; const one = (m) => { if (!(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m; if (SW.has(m)) { if (!SW.get(m)) SW.set(m, own(m, name, m === surfMat ? 'surface' : 'plain')); return SW.get(m); }
    return light(m, name, m.userData.rlKind || (m.name === 'products' && m.isMeshPhongMaterial ? 'shiny' : '') || (m.customProgramCacheKey && m.customProgramCacheKey() === 'kitfloor' ? 'floor' : 'plain')); }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
  { const o = scene.getObjectByName('floor sheen'); if (o) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }      // (the strip lights in the floor, as they were: in the floor's own shader now, behind what's in front of them)
  { const o = scene.getObjectByName('led panels'); if (o) o.material.color.setRGB(2.3, 2.35, 2.45); }      // (lamps, not white paint)
  // who's about: the nearest few, by the hips of each body that's drawn
  const caps = U.rlCap.value, capC = U.rlCapC.value, who = [], p = new THREE.Vector3(), eye = new THREE.Vector3(); let next = 0;
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const people = (dt) => { if ((next -= dt) <= 0) { next = 0.5; who.length = 0; const seen = new Set(); if (room.camera) room.camera.getWorldPosition(eye); scene.traverse((o) => { if (!o.isSkinnedMesh || !o.skeleton || seen.has(o.skeleton.bones[0]) || !shown(o)) return; const b = o.skeleton.bones[0]; seen.add(b); p.setFromMatrixPosition(b.matrixWorld); who.push({ b, d: p.distanceToSquared(eye) }); }); who.sort((a, b) => a.d - b.d); who.length = Math.min(who.length, CAPS); }
    for (let i = 0; i < CAPS; i++) { const w = who[i]; if (!w) { caps[i].w = 0; continue; } p.setFromMatrixPosition(w.b.matrixWorld); const up = Math.min(1.78, Math.max(0.5, p.y * 1.85)); caps[i].set(p.x, Math.max(0, p.y - 0.98), p.z, up); capC[i].set(0.16, 0.15, 0.16, 0.2); } };
  // the sky's own light, told each frame by whatever draws first
  const sun = U.rlSun.value, sc = U.rlSunC.value, day = U.rlDay.value, col = new THREE.Color(); room.light = { U, tell(W) { if (!W) return; const P = W.params || {}, S = W.sky && W.sky.material.uniforms; if (S && S.uSun) sun.copy(S.uSun.value); const el = sun.y, up = Math.min(1, Math.max(0, (el + 0.02) / 0.1)), cl = P.cloud || 0, dk = P.dark || 0, low = Math.min(1, Math.max(0, (0.5 - el) / 0.42));
    sc.setRGB(1, 1 - 0.52 * low, 1 - 0.86 * low).multiplyScalar(up * Math.max(0, 1 - cl * 1.15) * (7.5 - 2.0 * low)); const g = W.U && W.U.wxSky, o = W.U && W.U.wxOut; if (g) day.setRGB(g.x, g.y, g.z); if (o) { col.setRGB(o.x, o.y, o.z); day.lerp(col, 0.45); } day.multiplyScalar(1.5 * Math.max(0.05, Math.min(1, (el + 0.1) / 0.3)) * (1 - dk * 0.35));
    U.rlT.value = (W.state ? W.state.t : 0) % 1000; if (U.shaft) U.shaft.value.geometry.setDrawRange(0, sc.r > 0.05 && sun.z > 0.05 && sun.y * 2.95 / sun.z < 3 ? Infinity : 0); } };
  if (window.__rlBake) U.rlOn.value = 2;
  if (R.shafts) scene.add(shafts(U, R.shafts(room)));
  const was = room.update0 || (room.update0 = room.update); room.update = function (dt) { was.call(this, dt); people(dt); room.light.tell(window.__weather); };
}
