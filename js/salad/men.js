// ROCKET LEAGUE: WHOEVER'S DRIVING. Their own model out of the game, head to foot, sat at the wheel: one file a person (assets/salad/<who>.man, and .hi.man for close to: tools/salad/men.mjs made them), whichever of their cars they're in.
// A car says where they sit and what they've got hold of (SEATS, seats.js); all that moves, moves on the chip: their hands stay on the wheel as it's turned and their arms go with them, they lean in a corner and brace when it brakes, they
// breathe, and their head turns to what they're looking at (the ball), not only where it's going.
//   await men.fetch(who, fine);   const m = men.make(car's id, { fine, uLean, uMv });  m.mesh;  m.set(dt, { look: [x, y, z] in the car's own metres, or nothing, st, ac, sp, t });  m.eyes(on);  m.dispose()
import * as THREE from 'three';
import { load, open, bytes, ready, geometry, picture } from './packed.js';
import { MADE } from './made.js';
import { SEATS } from './seats.js';

const GOT = new Map(), { sin, cos, exp, atan2, hypot, max, abs } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const get = (who, fine) => { const key = who + (fine ? '_hi' : ''); let g = GOT.get(key); if (!g) { g = { who, uses: 0 }; g.p = Promise.all([load(who + (fine ? '.hi.man' : '.man'), MADE['m_' + key] || 0), ready()]).then(async ([b]) => { const h = open(b); g.pic = await picture(new Blob([bytes(h, h.pic)], { type: 'image/webp' })); g.head = h; return g; }).catch(e => { GOT.delete(key); console.warn('salad driver', key, e && e.message); return null; }); GOT.set(key, g); } return g.p; };
export const whoIn = (id) => (SEATS[id] ? SEATS[id].man || SEATS[id].who : null);      // (man: a shape of them that isn't at a wheel: alfie3's flat on his back)
// (and whoever's along for the ride, `with`: Harry's little girl, the team on the parade bus. Made like a driver: tools/salad/folk_raw.mjs. wave: how fast what they're doing goes, and how far; still: their heads don't follow the ball)
const allIn = (id) => [whoIn(id), SEATS[id] && SEATS[id].with && SEATS[id].with.man].filter(Boolean);
export const fetch = (ids, fine = false) => Promise.all([...new Set(ids.flatMap(allIn))].map(w => get(w, fine)));
export const files = (id) => allIn(id).map(w => './assets/salad/' + w + '.man?v=' + (MADE['m_' + w] || 0));

const VERT = `
  attribute vec4 aN, aA, aB; attribute vec2 aU; uniform vec4 uLean, uMv, uWh, uMe, uNk, uLk; uniform vec4 uAt[2]; uniform vec2 uLg; uniform float uEye, uT, uLie; varying vec3 vN, vP; varying vec2 vU; varying float vY, vH;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() { vec3 p = position.xyz / 8192.0, n = aN.xyz; float h = clamp(aN.w, 0.0, 1.0), a = uMe.x, w = min(1.0, length(aA.xyz) / (16384.0 * uWh.w * uT));      // (w: how much it goes round with the wheel: a hand's all of it)
    // (laid back, seats.js 'lie': how much of this corner goes back from their hips. All of them above there and both arms; none of their legs. Flat out, it's the lot)
    float lb = uLie > 1.5 ? 1.0 : uLie > 0.0 ? max(smoothstep(0.155 * uWh.y, 0.62 * uWh.y, p.y - 0.5 * p.z), smoothstep(0.1, 0.5, w)) : 0.0;
    // (their feet: up off the floor of this car, and in from the front of it. uLg: how far up, and how much of their legs' length there's room for)
    { float l = (1.0 - smoothstep(0.30 * uWh.y, 0.36 * uWh.y, p.y * 0.5)) * (1.0 - w); p.y += uLg.x * l * smoothstep(0.15 * uWh.y, 1.5 * uWh.y, p.z); p.z -= (1.0 - uLg.y) * l * max(0.0, p.z - 0.5 * uWh.y); }
    // (the wheel's turned: each corner's own way there, right at both ends and right all the way round for a hand)
    p += aA.xyz / 16384.0 * (sin(a) / uT) + aB.xyz / 16384.0 * ((1.0 - cos(a)) / (1.0 - sqrt(1.0 - uT * uT)));
    if (w > 0.01) { float cs = cos(0.42), sn = sin(0.42); vec3 q = vec3(n.x, cs * n.y + sn * n.z, cs * n.z - sn * n.y); q.xy = rot(a * w * w) * q.xy; n = vec3(q.x, cs * q.y - sn * q.z, sn * q.y + cs * q.z); }
    // (the top of them sways and breathes; what's holding on stays where it is)
    float u = clamp(p.y / uNk.y, 0.0, 1.6), v = u * u * (1.0 - w); p.x += uMe.y * v; p.z += uMe.z * v + uMe.w * 0.5 * v * (1.0 - h); p.y += uMe.w * v - 0.35 * (uMe.y * uMe.y + uMe.z * uMe.z) * v;
    if (h > 0.0) { vec3 o = vec3(uNk.x + uMe.y, uNk.y + uMe.w, uNk.z + uMe.z), q = (p - o) * mix(1.0, uNk.w, h); mat2 y = rot(-uLk.x * h), x = rot(uLk.y * h), z = rot(uLk.z * h); q.yz = x * q.yz; q.xz = y * q.xz; q.xy = z * q.xy; n.yz = x * n.yz; n.xz = y * n.xz; n.xy = z * n.xy; p = q + o; }
    if (uEye > 0.5 && h > 0.3) p = uNk.xyz - vec3(0.0, 0.06, 0.02);      // (seen from his own eyes: his head's gone down his collar. Not off the picture: that pulled the corners of his neck across it)
    vY = p.y; vH = h; if (uLie > 0.0) { mat2 r = rot(-uLie * lb); p.yz = r * p.yz; n.yz = r * n.yz; } p = p * uAt[1].xyz + uAt[0].xyz; n /= uAt[1].xyz;
    p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; n.xy = rot(uLean.x) * n.xy; n.yz = rot(uLean.y) * n.yz; p.y += uLean.z;
    vN = mat3(modelMatrix) * n; vec4 q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vU = aU; gl_Position = projectionMatrix * viewMatrix * q; }`,
FRAG = `
  uniform sampler2D uWho; uniform vec4 uSd; varying vec3 vN, vP; varying vec2 vU; varying float vY, vH; const vec3 LK = vec3(-0.412, 0.824, 0.389);
  void main() { vec3 b = texture2D(uWho, vU).rgb, N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N; float ao = mix(uSd.z, uSd.w, smoothstep(uSd.x, uSd.y, vY)), up = N.y * 0.5 + 0.5, d = dot(N, LK), nl = max(0.0, d), sh = smoothstep(0.12, 0.75, ao);
    // (skin and cloth: light goes a bit round the corner, and the edge of them catches the sky)
    vec3 li = mix(vec3(0.27, 0.28, 0.24), vec3(0.60, 0.61, 0.70), up) * (0.25 + 0.75 * ao) + vec3(1.30, 1.18, 1.00) * mix(nl, clamp((d + 0.35) / 1.35, 0.0, 1.0), 0.45) * sh + vec3(0.30, 0.34, 0.44) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao;
    float fr = pow(1.0 - max(0.0, dot(N, V)), 4.0), s = pow(max(0.0, dot(reflect(-V, N), LK)), 18.0); vec3 c = b * li + vec3(0.9, 0.95, 1.0) * (0.05 * fr * ao + 0.05 * s * sh);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// one list out of two: him, and his legs if they can be seen
function join(h, legs) { const [g] = geometry(h, 'man'); if (!legs || !h.meshes.legs) return g; const [l] = geometry(h, 'legs'), o = new THREE.BufferGeometry(), n = g.attributes.position.count; for (const k in g.attributes) { const a = g.attributes[k], b = l.attributes[k], A = new a.array.constructor(a.array.length + b.array.length); A.set(a.array); A.set(b.array, a.array.length); o.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); } const I = new Uint16Array(g.index.count + l.index.count); I.set(g.index.array); for (let i = 0; i < l.index.count; i++) I[g.index.count + i] = l.index.array[i] + n; o.setIndex(new THREE.BufferAttribute(I, 1)); o.userData.legs = g.index.count; g.dispose(); l.dispose(); return o; }
const texture = (g) => { if (g.tex) return; const t = g.tex = new THREE.Texture(g.pic); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; };
export const SRC = [VERT, FRAG];      // (for a place with its own light: js/levels/bowlsky.js, js/trolley/cars.js)
export function make(id, o) {
  const m = sat(SEATS[id], whoIn(id), o), W = SEATS[id] && SEATS[id].with, q = m && W && sat({ who: W.man, ...W }, W.man, o); if (!q) return m; m.mesh.add(q.mesh); const { set, dispose } = m;
  m.set = (dt, a) => { set(dt, a); q.set(dt, W.still ? { ...a, look: null } : a); }; m.dispose = (keep) => { dispose(keep); q.dispose(keep); }; return m; }
function sat(S, w0, { fine = false, uLean, uMv, land = null }) {
  const g = S && ((fine && GOT.get(w0 + '_hi')) || GOT.get(w0)); if (!g || !g.head) return null; const I = g.head.info, legs = S.legs !== 0, lie = S.lie || 0, flat = lie > 1.5, cl = cos(lie), sl = sin(lie), key = legs ? 'geoL' : 'geo'; g[key] ||= join(g.head, legs); texture(g); g.uses++;
  const V4 = (...v) => new THREE.Vector4(...v), U = { uLean, uMv, ...(land && land.U), uWho: { value: g.tex }, uWh: { value: V4(I.wheel[1], I.wheel[2], I.wheel[4], I.wheel[3]) }, uT: { value: sin(I.turn) }, uMe: { value: V4(0, 0, 0, 0) }, uNk: { value: V4(...I.neck, S.head || 1) }, uLk: { value: V4(0, 0, 0, 0) }, uAt: { value: [V4(...S.at, 0), V4(...S.k, 0)] }, uEye: { value: 0 }, uLie: { value: lie }, uLg: { value: new THREE.Vector2(...(S.feet || [0, 1])) }, uSd: { value: V4(...(S.shade || [-0.2, 0.3, 0.5, 1])) } };
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: (land && land.man) || FRAG, uniforms: U, side: THREE.DoubleSide }); m.name = 'salad driver'; const x = new THREE.Mesh(g[key], m); x.name = 'salad driver ' + S.who; x.frustumCulled = false; x.raycast = () => {}; const M = U.uMe.value, L = U.uLk.value, nk = [I.neck[0], I.neck[1] * cl + I.neck[2] * sl, I.neck[2] * cl - I.neck[1] * sl].map((v, i) => v * S.k[i] + S.at[i]); let sx = 0, sz = 0, vx = 0, vz = 0, yaw = 0, pit = 0, rol = 0;
  return { mesh: x, neck: nk, eye: flat ? [nk[0], nk[1] + 0.34 * S.k[1], nk[2]] : [nk[0], nk[1] + (I.top - I.neck[1]) * 0.52 * S.k[1] * (S.head || 1), nk[2] + 0.11 * S.k[2]], look: L, eyes(on) { U.uEye.value = on ? 1 : 0; },
    set(dt, { look = null, st = 0, ac = 0, sp = 0, t = 0 }) { const k = (r) => 1 - exp(-dt * r);
      // (thrown about on a spring: out of a corner, forward when it brakes)
      const wx = clamp(st * sp * 0.20, -0.07, 0.07), wz = clamp(-ac * 0.0022, -0.05, 0.06); vx += ((wx - sx) * 90 - vx * 11) * dt; vz += ((wz - sz) * 90 - vz * 11) * dt; sx = clamp(sx + vx * dt, -0.1, 0.1); sz = clamp(sz + vz * dt, -0.09, 0.09); M.set(S.wave ? S.wave[1] * sin(t * S.wave[0]) * (0.55 + 0.45 * sin(t * 0.6)) : clamp(st * (S.turn || 1.5), -0.9, 0.9), sx, sz, 0.0035 * sin(t * 1.9) + 0.002 * sp * sin(t * 23));
      const idle = max(0, 1 - sp * 6); let y = clamp(-st * 0.9, -0.6, 0.6) + idle * 0.42 * sin(t * 0.37) * sin(t * 0.23 + 1), p = 0.03 * sin(t * 0.7) - (flat ? 0 : lie * 0.85);      // (nothing to look at: where it's going, and round about him when it's stood still)
      // (on their front with their chin on their hands, `front`: their cheek rolls a little to follow it, their head comes up when it's off ahead of them, and now and then the needle finds a bone)
      if (S.front) { const a = look ? clamp((look[0] - nk[0]) * 0.25, -0.35, 0.35) : 0.12 * sin(t * 0.31), ow = max(0, sin(t * 0.9) - 0.94) * 16; y = a + ow * 0.10 * sin(t * 31); p = (look ? 0.10 : 0.03) + 0.02 * sin(t * 0.7) + ow * 0.22; }
      else if (look && flat) { const a = look[0] - nk[0], u = look[1] - nk[1], c = look[2] - nk[2], l = max(0.3, hypot(a, u, c)), d = Math.asin(clamp(a / l, -1, 1)); y = clamp(d, -0.95, 0.95); p = clamp(atan2(-c, max(0.4, abs(u))), -0.6, 0.3) * cos(d); }      // (on their back, looking up: their head rolls to the side it's on, and comes up off the pillow if it's down past their feet)
      else if (look) { const a = look[0] - nk[0], b0 = look[1] - nk[1], c0 = look[2] - nk[2], b = b0 * cl - c0 * sl, c = b0 * sl + c0 * cl, f = atan2(a, c), e = atan2(b, max(0.2, hypot(a, c))); y = abs(f) > 2.5 ? y : clamp(f, -1.15, 1.15); p = clamp(e, -0.45 - lie * 0.5, 0.55); } yaw += (y - yaw) * k(9); pit += (p - pit) * k(9); rol += (clamp(st * sp * 0.5, -0.2, 0.2) - rol) * k(6); L.set(yaw, -pit, rol, 0); },      // (pit: up's more; uLk.y tips a head DOWN for more)
    dispose(keep) { m.dispose(); if (--g.uses <= 0 && !keep) free(g); } };
}
function free(g) { for (const k of ['geo', 'geoL']) if (g[k]) { g[k].dispose(); g[k] = null; } if (g.tex) { g.tex.dispose(); g.tex = null; } for (const [k, v] of GOT) if (v === g) GOT.delete(k); }
// (a car's been let go of: so's whoever's in it, if they're in no other)
export const letGo = (id) => { for (const k of allIn(id).flatMap(w => [w, w + '_hi'])) { const g = GOT.get(k); if (g && g.head && !(g.uses > 0)) free(g); } };
export function drop(all = true) { for (const g of new Set(GOT.values())) if (all || !(g.uses > 0)) free(g); }
export async function warm(renderer, breath) { for (const g of new Set(GOT.values())) if (g.head) { texture(g); renderer.initTexture(g.tex); await breath(); } }
