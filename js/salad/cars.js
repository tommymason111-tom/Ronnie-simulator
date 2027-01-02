// ROCKET LEAGUE: EVERYBODY'S CARS (docs/salad.md; who has what: data.js CARS). Each one's made ahead, its driver sat in it and the light baked on
// (tools/salad/cars.mjs -> assets/salad/<id>.car), and moves on the chip: wheels, a turning doner, a flapping lid, hair in the wind. Two draws a car: itself, and what
// shines or is seen through (the glass, the flames, the glow under it).
//   await prefetch(ids)          their files. Before make(), or it's made of nothing
//   await forMatch(ids)          the same, for a match: they stay till they're made and after, whatever the garage lets go of meanwhile, till the next match asks for its own, or drop()
//   const c = make(id, side)     { obj, set(car, dt), side(s), dispose() }: set reads the match's own car (sim.js), every frame it's drawn
//   make(id, side, land)         the same car somewhere else (RACE A MATE's road: js/trolley/cars.js): its own light (body, shine: SRC's, changed; U: what they read) and ground(x, y, z, n) -> how far up it is, n: which way that faces
//   (the ball: balls.js)
//   picture(id, w, h)            an <img> of it, for the menus: made ahead too (assets/salad/<id>.webp)
//   warm(renderer)               a match's on the chip, a piece a turn
//   drop()                       all of it let go of, as the game ends
//   looked(id), spare(ms, but), leave()   the garage's (js/garage3d.js): it's only being looked at; those that have been go, if nobody's in one, no match has asked for it and nobody's looked for this long
//                                (never `but`); and it's done with: all of it goes, or, with a match asking for cars of its own, only what was looked at
import * as THREE from 'three';
import { room, out, CAR } from './sim.js';
import { load, open, geometry, bytes, ready, picture as decode } from './packed.js';
import { breath } from '../breath.js';
import { trail } from './trail.js'; export { trail };
import * as men from './men.js';
import { MADE } from './made.js';
import { whose } from './garage.js';
import { SURFACES, SURF } from './surfaces.js';
import * as KIT from './kit.js';
import { plateFor } from '../dingers/parts.js';
import { People } from './people.js';

export const SIDES = [0xff7a0a, 0x12a5ff];      // (as the bowl's halves)
export const OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
// what's shiny shows the place it's in: sky, a band of bright glass all round, grass. L: where the light's from
export const LOOK = `
  const vec3 LK = vec3(-0.412, 0.824, 0.389);
  vec3 env(vec3 r) { vec3 c = mix(vec3(0.12, 0.15, 0.085), vec3(0.62, 0.44, 0.42), smoothstep(-0.12, 0.06, r.y)); c = mix(c, vec3(0.16, 0.19, 0.42), smoothstep(0.05, 0.75, r.y)); c += vec3(0.9, 0.86, 0.8) * smoothstep(0.035, 0.0, abs(r.y - 0.2)) * 0.5; float s = dot(r, LK); return c + vec3(1.0, 0.92, 0.78) * (smoothstep(0.93, 0.965, s) * 2.6 + smoothstep(0.5, 1.0, s) * 0.35); }
`;
const VERT = `
  #ifdef MAN
  attribute vec4 aS, aW; uniform vec4 uB[MAN];      // (somebody with no car round them: js/salad/people.js)
  #endif
  attribute vec4 aN, aC, aM; attribute vec2 aU; uniform vec4 uW[6], uPv, uLean, uMv; uniform vec3 uNeck; uniform vec4 uLook; uniform vec2 uWave; uniform vec4 uStr; uniform vec3 uHair; uniform float uEye; varying vec3 vN, vP; varying vec4 vC, vM; varying vec2 vU; varying float vA; varying vec4 vL;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() { vec3 p = position / 8192.0, n = aN.xyz; float m = floor(aM.w * 255.0 + 0.5), k = floor(m / 4.0), w = aN.w; vA = 0.0; vL = vec4(p, k < 0.5 ? n.y : 0.0); if (k > 0.5 && k < 6.5) vA = -1.0;      // (vA under nothing: a wheel, and no neon on it)
    #ifdef MAN
    vL = vec4(p.x, 9.0, p.z, 0.0);
    #endif
         // (aM.w: which part it is, and which picture)
    #ifdef MAN
    { vec4 A = vec4(0.0), B = A, C = A, w4 = aW / dot(aW, vec4(1.0)); for (int i = 0; i < 4; i++) { int j = int(aS[i] + 0.5) * 3; A += uB[j] * w4[i]; B += uB[j + 1] * w4[i]; C += uB[j + 2] * w4[i]; } vec4 q = vec4(p, 1.0); p = vec3(dot(A, q), dot(B, q), dot(C, q)); n = normalize(vec3(dot(A.xyz, n), dot(B.xyz, n), dot(C.xyz, n)));
      p.y += 0.17; p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; n.xy = rot(uLean.x) * n.xy; n.yz = rot(uLean.y) * n.yz; p.y += uLean.z - 0.17; }
    #else
    // (uMv: how far it's rolled, m; steering, radians; the time; how fast, 0 to 1)
    if (k > 0.5 && k < 6.5) { vec4 W = uW[int(k) - 1]; vec3 q = p - W.xyz; mat2 r = rot(uMv.x / abs(W.w));
      #ifdef ROD
      if (k > 4.5) { vec2 o = k > 5.5 ? vec2(ROD, 0.0) : vec2(0.0, ROD); q.yz += r * o - o; } else
      #endif
      { q.yz = r * q.yz; n.yz = r * n.yz; } if (W.w < 0.0) { mat2 s = rot(uMv.y); q.xz = s * q.xz; n.xz = s * n.xz; } p = q + W.xyz + vec3(0.0, uLean.w, 0.0); }
    else {
      if (k > 15.5) { float h = aU.y * 6.2832, j = aU.x * 64.0, g = pow(w, 1.35), f = uHair.x, s = uHair.z, A = 0.010 + 0.066 * s + 0.020 * f, a = uMv.z * 3.0 + uMv.x * 0.75398 - w * 5.5 + h, b = uMv.z * 4.0 + uMv.x * 1.00531 - w * 6.5 + h * 2.7, c = uMv.z * 31.0 - w * 9.0 + h * 1.9, fall = (1.0 - smoothstep(0.0, 0.6, s)) * (1.0 - f) * smoothstep(-0.50, -0.82, p.z);
        p += g * vec3(A * (sin(a) + 0.55 * sin(b)) + 0.016 * f * sin(c) + (j - 0.5) * 0.16 * f + uHair.y, A * 0.75 * sin(b + 1.3) + 0.012 * f * cos(c) + f * (0.10 + 0.14 * j) - fall * (0.22 + 0.12 * j), 0.10 * fall - 0.05 * s - 0.04 * f + uLean.y * 0.6); n.z -= g * A * (n.x * (11.0 * cos(a) + 7.0 * cos(b)) + n.y * 9.7 * cos(b + 1.3)); n = normalize(n); }      // (long hair: w how far from its root, and how long it is; aU which lock it is. A wave runs down each to its tip, as fast as the road goes by; uHair: boosting, which lifts and spreads it, which way the tips are left behind in a turn, how fast. Stood still, what's past the back of the car hangs)
      else if (k > 6.5 && k < 7.5) { mat2 r = rot(uMv.z * uPv.w); p.xz = r * (p.xz - uPv.xz) + uPv.xz; n.xz = r * n.xz; }                       // (turns: a doner)
      else if (k > 7.5 && k < 8.5) { float a = uPv.w * (0.35 + 0.65 * uMv.w) * (0.5 + 0.5 * sin(uMv.z * (7.0 + 9.0 * uMv.w))); mat2 r = rot(a); p.yz = r * (p.yz - uPv.yz) + uPv.yz; n.yz = r * n.yz; }      // (flaps: a lid)
      else if (k > 8.5 && k < 9.5) { float s = 0.35 + 0.65 * uMv.w, t = uMv.z * (5.0 + 7.0 * uMv.w), h = p.x * 9.0 + p.z * 7.0; p += w * vec3(0.022 * sin(t + h) + uLean.x * 0.25, 0.014 * sin(t * 1.3 + h * 1.4) - 0.03 * uMv.w, -0.05 * s - 0.03 * s * sin(t * 0.8 + p.z * 5.0)); }      // (blows: hair)
      else if (k > 9.5 && k < 10.5) { vec3 q = p - uNeck; mat2 y = rot(-uLook.x * w), x = rot(uLook.y * w), z = rot(uLook.z * w); q.yz = x * q.yz; q.xz = y * q.xz; q.xy = z * q.xy; n.yz = x * n.yz; n.xz = y * n.xz; n.xy = z * n.xy; p = q + uNeck; }              // (what's on somebody's head, turning with it: men.js)
      else if (k > 10.5 && k < 11.5) { float t = uMv.z * 4.5 + w * 9.0; p += vec3(0.016 * sin(t * 0.7), 0.022 * sin(t), 0.02 * cos(t * 0.9) - 0.04 * uMv.w); }      // (bobs: hearts on springs)
      else if (k > 13.5) { float t = uMv.z, j = 0.25 + 0.75 * uMv.w, a = k > 14.5 ? 1.0 : w; p += a * vec3(0.016 * j * sin(t * 7.3) + uLean.x * 0.30, -0.006 * uMv.w, 0.013 * j * sin(t * 9.1 + 1.0) - 0.045 * uMv.w * uMv.w + uLean.y * 0.45); if (k > 14.5) { float h = p.z * 26.0; p += w * vec3(0.050 * sin(t * (6.0 + 9.0 * uMv.w) + h), 0.012 * sin(t * 5.0 + h * 0.6), 0.0); } }      // (an aerial, bending at its foot, and what's on top of it; 15, a flag on it)
      else if (k > 12.5 && k < 13.5) { vec3 q = p - uStr.xyz; float cs = cos(uStr.w), sn = sin(uStr.w); vec2 c = vec2(q.x, cs * q.y + sn * q.z); float z = cs * q.z - sn * q.y; c = rot(uMv.y * 1.5) * c; p = uStr.xyz + vec3(c.x, cs * c.y - sn * z, sn * c.y + cs * z); }      // (a steering wheel, turned)
      else if (k > 11.5) vA = 0.5 + 0.5 * sin(uMv.z * 9.0 + w * 6.283);                                                                     // (flashes)
      p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; n.xy = rot(uLean.x) * n.xy; n.yz = rot(uLean.y) * n.yz; p.y += uLean.z; }
    #endif
    if (uWave.x > 0.0) { float a = p.z * uWave.y - uMv.z * (5.0 + 6.0 * uMv.w), g = uWave.x * smoothstep(0.75, -0.45, p.z); p.x += g * sin(a); float d = g * uWave.y * cos(a); n = normalize(vec3(n.x, n.y, n.z - n.x * d)); }      // (wriggles: a worm)
`;
const BODY = [`
  #ifdef MAN
  #define HEAD aN.w > 0.5
  #else
  #define HEAD false
  #endif` + VERT + `
    vN = mat3(modelMatrix) * n; vec4 q = modelMatrix * vec4(p, 1.0); vP = q.xyz; vC = vec4(aC.rgb * aC.rgb, aC.a); vM = vec4(aM.xyz, mod(m, 4.0)); vU = aU; gl_Position = uEye > 0.5 && (k > 9.5 && k < 10.5 || HEAD) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * q; }`,
`uniform sampler2D uPics, uWho; uniform vec3 uSide; varying vec3 vN, vP; varying vec4 vC, vM; varying vec2 vU; varying float vA; varying vec4 vL;` + LOOK + SURFACES + `
  // (the underneath: two rails, the axles, a gearbox and its exhaust, off its own metres)
  vec4 under(vec3 p) { float x = abs(p.x); vec3 c = vec3(0.055, 0.06, 0.075); float h = 0.0; h = max(h, smoothstep(0.030, 0.022, abs(x - 0.17))); h = max(h, smoothstep(0.034, 0.026, abs(abs(p.z - 0.02) - 0.33)) * step(x, 0.36)); h = max(h, smoothstep(0.018, 0.012, abs(abs(p.z) - 0.12)) * step(x, 0.17)); c = mix(c, vec3(0.19, 0.20, 0.23), h);
    float e = smoothstep(0.034, 0.024, abs(p.x - 0.075)) * step(p.z, 0.14), g = smoothstep(0.085, 0.075, x) * smoothstep(0.17, 0.16, abs(p.z - 0.27)); c = mix(c, vec3(0.42, 0.40, 0.38) * (0.75 + 0.35 * smoothstep(0.03, 0.0, abs(p.x - 0.068))), e); c = mix(c, vec3(0.28, 0.29, 0.31) * (0.8 + 0.2 * step(0.5, fract(p.z * 22.0))), g); c = mix(c, uSide * 0.75, smoothstep(0.016, 0.010, abs(x - 0.30)) * step(abs(p.z), 0.24)); return vec4(c, max(max(e, g), h)); }
  void main() { vec3 b = vC.rgb; float t = vM.w, gl = vM.x, mt = vM.y, em = vM.z, coat = 0.0, tr = 0.0, su = t < 0.5 ? floor(vU.x * 64.0) : 0.0; vec4 pic = vec4(0.0); if (t > 2.5) b = uSide; else if (t > 1.5) b *= texture2D(uWho, vU).rgb; else if (t > 0.5) { pic = texture2D(uPics, vU); b = mix(b, pic.rgb, pic.a); if (gl > 0.99) su = ${SURF.paint}.0; else pic.a = 0.0; }      // (a picture with a gloss of 1 is on the car's own paint, whatever it's been resprayed: tools/salad/badgepic.mjs)
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP), N0 = N; float ao = vC.a; if (su > 0.5) surface(su, vec2(clamp((fract(vU.x * 64.0) - 0.01) / 0.98, 0.0, 1.0), vU.y), vL.xyz, V, b, N, gl, mt, em, coat, tr, ao); if (pic.a > 0.0) { b = mix(b, pic.rgb, pic.a); mt *= 1.0 - pic.a; } vec3 R = reflect(-V, N); float un = smoothstep(-0.80, -0.95, vL.w) * step(abs(vL.y + 0.2), 0.22); if (un > 0.0) { vec4 u = under(vL.xyz); b = mix(b, u.rgb, un); ao = mix(ao, 0.62 + 0.30 * u.a, un); gl = mix(gl, 0.25 * u.a, un); }
    { float wh = smoothstep(0.42, 0.8, min(b.r, min(b.g, b.b))) * (1.0 - em) * (1.0 - mt) * (1.0 - step(0.001, tr)), q = 1.0 - max(0.0, dot(N, V)); b *= 1.0 - wh * (0.24 + 0.34 * q * q); ao = mix(ao, ao * ao, wh * 0.6); }      // (white paint: a shade down and darker round its edges, or the sun bleaches it flat and it looks smaller than it is)
    float nl = max(0.0, dot(N, LK)), up = N.y * 0.5 + 0.5, fr = pow(1.0 - max(0.0, dot(N, V)), 5.0);
    vec3 li = mix(vec3(0.16, 0.30, 0.12), vec3(0.62, 0.62, 0.86), up) * ao * ao + vec3(1.75, 1.55, 1.25) * nl * smoothstep(0.12, 0.75, ao) + vec3(0.30, 0.36, 0.5) * max(0.0, dot(N, normalize(vec3(0.6, 0.2, -0.7)))) * ao; if (tr > 0.0) li += tr * ao * (vec3(0.55, 0.46, 0.34) * smoothstep(-0.7, 0.5, dot(N0, LK)) + vec3(0.5, 0.4, 0.28) * max(0.0, dot(-V, LK)));
    vec3 e = env(normalize(mix(N, R, 0.35 + 0.65 * gl))) * (0.25 + 0.75 * ao); vec3 c = b * li * (1.0 - 0.62 * mt) + e * mix(vec3((0.035 + 0.8 * fr) * gl * gl), b * (0.55 + 0.45 * gl) + fr * 0.4, mt);
    if (su > 0.5) { float s = max(0.0, dot(R, LK)), sh = smoothstep(0.12, 0.6, ao); c += vec3(1.0, 0.95, 0.85) * (pow(s, 8.0 + 500.0 * gl * gl * gl) * gl * gl * 1.1 + pow(s, 6.0 + 30.0 * gl) * 0.10 * gl) * sh * (1.0 - mt * 0.4); if (coat > 0.0 || mt > 0.5) { vec3 rc = mix(R, reflect(-V, N0), 0.6 * (1.0 - mt)), q = env(rc) + vec3(1.0, 0.98, 0.94) * tubes(rc) * 1.1; float w = mix(coat * (0.055 + 0.90 * fr), 0.22, mt), cr = step(0.95, mt) * step(0.96, gl); q = mix(q, q * mix(0.16, 1.45, smoothstep(0.02, 0.34, abs(rc.y + 0.04))) * (0.55 + 0.9 * smoothstep(-0.1, 0.9, rc.y)) + vec3(0.9) * tubes(rc), cr); w = mix(w, 0.88, cr);      // (chrome: nearly all of it what's round it, with the dark line across where the ground meets the sky)
      c = mix(c, mix(q, q * b, mt), w * smoothstep(0.05, 0.5, ao)); } }
     if (uGlow.w > 0.5) { vec3 g = uGlow.w > 2.5 ? hue(uMv.z * 0.12 + vL.z * 0.35) : uGlow.w > 1.5 ? (vL.z > 0.12 ? vec3(0.62, 0.02, 0.13) : vec3(0.10, 0.50, 0.95)) : uGlow.rgb; c += b * g * smoothstep(0.02, -0.10, vL.y) * (0.35 - 0.65 * min(0.0, N.y)) * 0.5 * ao * step(-0.5, vA); }      // (neon: some of it comes back up off the road)
     c = mix(c, b * 2.6 * (vA > 0.0 ? 0.25 + 1.3 * vA : 1.0), em);
    gl_FragColor = vec4(c, 1.0);` + OUT];
// what shines and what's seen through. Its parts: 0 the glow on the ground under it, 1 a flame (aN: which way out from its middle, aU.y: how far along), 2 glass, 3 a round glow (aU: its corner, aN.w: its size, half a metre at most), 4 the same, flashing
const LONG = `
  #ifndef LONG
  #define LONG 1.25
  #define MID 0.12
  #endif
  `;      // (how far the picture of its shadow and its neon goes, each way, m, and where the middle of it is: info.long, info.mid, the train's)
const SHINE = [LONG + `attribute vec4 aN, aC, aM; attribute vec2 aU; uniform vec4 uLean, uMv; uniform vec3 uGp, uGn, uGf; uniform vec2 uFire; uniform vec2 uWave; varying vec4 vC; varying vec3 vN, vP, vQ;
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
  void main() { float k = floor(aM.w * 63.75 + 0.5); vC = vec4(aC.rgb * aC.rgb, aC.a); vN = vec3(0.0); vQ = vec3(aU * 2.0 - 1.0, k); vec4 q; if (k < 0.5) { vec3 x = normalize(cross(uGn, uGf)), z = cross(x, uGn); vP = uGp + x * vQ.x * 1.0 + z * (vQ.y * LONG + MID) + uGn * 0.02; vN.x = step(0.0, dot(cameraPosition - uGp, uGn));      // (vN.x 0: seen from behind the glass it's on, so no shadow on it: it hid the car)
      gl_Position = uFire.y > 0.01 ? projectionMatrix * viewMatrix * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = position / 8192.0;
    #ifdef MAN
    p.y += 0.17;
    #endif
    p.xy = rot(uLean.x) * p.xy; p.yz = rot(uLean.y) * p.yz; p.y += uLean.z;
    #ifdef MAN
    p.y -= 0.17;
    #endif
    if (uWave.x > 0.0) p.x += uWave.x * smoothstep(0.75, -0.45, p.z) * sin(p.z * uWave.y - uMv.z * (5.0 + 6.0 * uMv.w));
    q = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * aN.xyz;
    // (the flame: each pipe's ten strips laid end to end instead of round in a cone, always turned to face you, as long as it's burning hard and wide enough for its edge to be soft. vQ: along it from the pipe, and across it)
    if (k > 0.5 && k < 1.5) { float a = aU.x, b = aU.y * 2.0 - 1.0, f = uFire.x * (0.94 + 0.06 * sin(uMv.z * 23.0 + position.x)), r = 0.17 * f; vec3 ax = -normalize(modelMatrix[2].xyz), ey = normalize(cameraPosition - q.xyz), ac = cross(ax, ey), al; ac /= max(length(ac), 1e-3); al = cross(ey, ac); q.xyz += ax * a * (0.95 + 0.25 * uMv.w) * f + al * (a * 2.0 - 1.0) * r * 0.5 + ac * b * r; vQ.xy = vec2(a * 2.0 - 1.0, b); vN.x = position.x; }
    vP = q.xyz; q = viewMatrix * q; if (k > 2.5 && k < 4.5) { q.xy += vQ.xy * aN.w * 0.5; q.z += 0.05; if (k > 3.5) vC.a *= 0.15 + 0.85 * step(0.0, sin(uMv.z * 9.0)); } gl_Position = (k < 1.5 && uFire.x < 0.02) ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * q; }`,
LONG + `uniform vec3 uSide; uniform vec2 uFire; uniform vec4 uMv, uGlow; uniform vec2 uSz; uniform float uOwn; uniform sampler2D uEdge; uniform vec4 uTr[4]; varying vec4 vC; varying vec3 vN, vP, vQ;` + LOOK + `
  // (neon, as it is on a real one: a tube tucked up under it just inside its own shape, whatever shape that is, a hand off the road. So it's brightest right under that, gone a foot out, and the wheels stand in the dark. d: how far
  // outside the line round the car this bit of road is, tools/salad/glow.mjs; w: the road, in the car's own metres; uTr: where its wheels stand, or what somebody with no car's stood on)
  float ring(float d) { float r = d + 0.02; return min(1.0, 0.0049 / (r * r + 0.0049) * (0.25 + 0.75 * exp(-r * r * 34.0)) + 0.14 * smoothstep(0.0, -0.12, d)) * 0.44; }
  float wheel(vec2 w, vec4 t) { vec2 q = abs(w - t.xy) - t.zw + 0.06; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.06; }
  float spot(vec2 w, vec4 a, vec4 b) { vec2 q = (w - a.xy) / b.xy; float r = dot(q, q); return a.z * (0.44 * exp(-r * 0.45) + 0.15 * exp(-r * 0.13)); }
  void main() { float k = vQ.z; vec4 o;
    if (k < 0.5) { vec3 sd = uSide, nc = vec3(0.0); if (uGlow.w > 0.5) { nc = uGlow.rgb * 1.5 + 0.02; if (uGlow.w > 2.5) nc = (clamp(abs(fract(uMv.z * 0.12 + vQ.y * 0.35 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0)) * 1.25; else if (uGlow.w > 1.5) nc = mix(vec3(0.10, 0.50, 0.95), vec3(0.62, 0.02, 0.13), smoothstep(-0.35, 0.35, vQ.y)) * 1.5; } vec2 p = vQ.xy, w = vec2(p.x, p.y * LONG + MID); float e = (1.0 - smoothstep(0.8, 1.0, abs(p.x))) * (1.0 - smoothstep(0.8, 1.0, abs(p.y))), s, g = 0.0, n; vec3 gl;
      #if defined(MAN) || defined(BARE)
      { vec2 b = abs(p * vec2(1.0, LONG)) - uSz; s = smoothstep(0.24, -0.22, length(max(b, 0.0)) + min(max(b.x, b.y), 0.0)) * vN.x; }
      #endif
      #ifdef MAN
      n = spot(w, uTr[0], uTr[2]) + spot(w, uTr[1], uTr[3]); gl = uGlow.w > 0.5 ? nc * n + sd * n * uOwn * 0.35 : sd * n * 1.1;
      #else
      float d = texture2D(uEdge, p * 0.5 + 0.5).r, t = min(min(wheel(w, uTr[0]), wheel(w, uTr[1])), min(wheel(w, uTr[2]), wheel(w, uTr[3]))), q = smoothstep(-0.04, 0.13, t); n = ring(d) * q; g = smoothstep(0.40, 0.0, d) * smoothstep(-0.14, 0.06, d);
      #ifdef BARE
      gl = (uGlow.w > 0.5 ? nc * 0.75 : sd * 0.5) * n; g = 0.0;
      #else
      s = smoothstep(0.11, -0.16, min(d, t + 0.05)) * vN.x; gl = sd * pow(g, 3.2) * q * uOwn * 0.20 + (uGlow.w > 0.5 ? nc : sd * 1.2) * n;
      #endif
      #endif
      o = vec4(gl, s * 0.72 + g * 0.10) * uFire.y * e; }
    else if (k < 1.5) { float a = vQ.x * 0.5 + 0.5, t = uMv.z * 9.0 + vN.x, n = sin(a * 9.0 - t * 2.3 + vQ.y * 2.0) * 0.5 + sin(a * 17.0 - t * 3.7 - vQ.y * 3.0) * 0.3, w = mix(0.42, 0.66, smoothstep(0.0, 0.22, a)) * (1.0 - 0.72 * a) * (1.0 + 0.16 * n * a), b = abs(vQ.y + 0.10 * n * a) / w, heat = exp(-b * b * 2.4) * smoothstep(0.0, 0.07, a) * (1.0 - smoothstep(0.35, 1.0, a + 0.10 * n)), q = clamp(1.15 - heat * (1.35 - a), 0.0, 1.0);
      vec3 c = mix(vec3(3.2, 2.6, 1.9), mix(vC.rgb, uSide, 0.35) * 2.4, smoothstep(0.02, 0.45, q)); o = vec4(c * vec3(1.0, 0.72, 0.5) * heat, heat * 0.35) * min(1.0, uFire.x * 1.5); }
    else if (k < 2.5) { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float fr = pow(1.0 - max(0.0, dot(N, V)), 4.0); vec3 e = env(reflect(-V, N)); o = vec4(e * (0.10 + 0.7 * fr) + vC.rgb * vC.a * 0.5, vC.a * 0.5 + 0.45 * fr); }
    else if (k > 4.5) { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.0) N = -N; float nv = max(0.0, dot(N, V)), fr = pow(1.0 - nv, 5.0); vec3 R = reflect(-V, N), e = env(R); float s = max(0.0, dot(R, LK)); /* (proper glass: clear to look through, all its shine at a slant, a green edge) */ o = vec4(e * (0.045 + 0.85 * fr) + vec3(1.0, 0.96, 0.9) * pow(s, 700.0) * 1.5 + vC.rgb * vC.a * 0.10, 0.04 + 0.16 * vC.a + 0.60 * fr); }      // (k 5)
    else { float d = min(1.0, length(vQ.xy)), a = 1.0 - d; o = vec4(vC.rgb * (pow(a, 3.4) * 0.20 + pow(a, 9.0) * 0.9) * vC.a, 0.0); }
    gl_FragColor = o;` + OUT];

export const SRC = { body: BODY, shine: SHINE };
const GOT = new Map(), KEEP = { pics: null, pics2: null, puffs: null, all: null, two: null }, num = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const texture = (im) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const fetchOne = (id) => { let g = GOT.get(id); if (g) g.at = performance.now(); if (!g) { g = { id, p: null, c: null, at: performance.now() }; g.p = Promise.all([load(id + '.car', MADE[id] || 0), ready()]).then(async ([b]) => { const h = open(b); g.head = h; g.pic = h.pic ? await decode(new Blob([bytes(h, h.pic)], { type: 'image/webp' })) : null; if (h.info && h.info.sheet === 2) await second(); await men.fetch([id]); return g; }).catch(e => { GOT.delete(id); throw e; }); GOT.set(id, g); } return g.p; };
const shared = () => KEEP.all || (KEEP.all = Promise.all([load('decals.webp', MADE.decals || 0).then(im => { KEEP.pics = texture(im); }), load('trails.webp', MADE.trails || 0).then(im => { KEEP.puffs = texture(im); trail.use(KEEP.puffs); })]).catch(e => { KEEP.all = null; throw e; }));
// (everybody's 2nd to 4th cars have their lettering on a sheet of their own: it's got when the first of them is)
const second = () => KEEP.two || (KEEP.two = load('decals2.webp', MADE.decals2 || 0).then(im => { KEEP.pics2 = texture(im); }).catch(e => { KEEP.two = null; throw e; }));
// (the addresses of a car's files, for whoever fetches them beforehand: js/garage3d.js quiet)
export const files = (id) => [...men.files(id), ...[id + '.car?v=' + (MADE[id] || 0), ...['decals', 'decals2', 'trails'].map(n => n + '.webp?v=' + (MADE[n] || 0))].map(f => './assets/salad/' + f)];
let MINE = null;      // (what the match has asked for: the garage let go of a car between its file coming and its being made, and the match never started)
export const forMatch = (ids = [], kits = []) => { MINE = new Set([...ids, 'spare']); return Promise.all([prefetch(ids), parts(kits)]).then(() => true); };
// (for the garage, after prefetch: everything that's only for close to, <id>.hi.car. A car that hasn't been made that well has none)
export const closeTo = async (id) => { const g = GOT.get(id); if (g && g.head) await men.fetch([id], true); if (!g || !g.head || g.hi || !MADE[id + '_hi']) return; try { const b = await load(id + '.hi.car', MADE[id + '_hi']); g.hi = open(b); } catch (e) { console.warn('salad car, close to', id, e && e.message); } };
// (and what's on them: the file of bits if anybody's got one on, the stickers if anybody's stuck any. Without them they're drawn as they came)
export const parts = (kits, close = false) => Promise.all([kits.some(KIT.needs) ? KIT.fetchMods() : 0, close && kits.some(KIT.needs) ? KIT.fetchClose() : 0, kits.some(KIT.sheeted) ? KIT.fetchSheet() : 0]).catch(e => { console.warn('salad parts', e && e.message); });
export const prefetch = (ids = []) => Promise.all([shared(), ...[...new Set(ids)].map(id => fetchOne(id).catch(e => { console.warn('salad car', id, e && e.message); return id === 'spare' ? null : fetchOne('spare').then(g => { GOT.set(id, g); }); }))]).then(() => true);
// a car's shapes, opened the first time one of it's made and shared by any more (js/salad/packed.js)
function shapes(id) { const g = GOT.get(id) || GOT.get('spare'); if (!g || !g.head) throw new Error('salad: ' + id + ' not fetched'); if (!g.geo) { g.geo = {}; for (const k of ['body', 'shine']) { if (k === 'body' && g.head.meshes.x_rims) { g.geo.body = new THREE.BufferGeometry(); continue; } if (!g.head.meshes[k]) continue; g.geo[k] = geometry(g.head, k)[0]; } g.tex = g.pic ? texture(g.pic) : null; g.pic = null; if (!g.head.meshes.x_rims && !(g.head.info && g.head.info.man)) g.head.buf = null; } return g; }
let blank = null; const none = () => blank || (blank = (() => { const t = new THREE.DataTexture(Uint8Array.of(255, 255, 255, 255), 1, 1); t.needsUpdate = true; return t; })());
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 1)), CLEAR = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
// a car that's small on the screen, under eighty dots long, is drawn off its shorter list (tools/salad/far.mjs): the same corners and paint, and nothing moved by half a dot. Chosen each time it's drawn, by whoever's looking
const DOTS = 80, SEE = new THREE.Vector2(), EYE = new THREE.Vector3(), HERE = new THREE.Vector3();
function near(r, s, cam) { const G = this.geometry, f = G.userData.far; if (!f) return; const d = HERE.setFromMatrixPosition(this.matrixWorld).distanceTo(EYE.setFromMatrixPosition(cam.matrixWorld)), px = r.getSize(SEE).y * cam.projectionMatrix.elements[5] * 0.85 / Math.max(0.1, d); this.userData.far = px < DOTS * (this.userData.far ? 1.08 : 1); if (this.userData.far) G.setDrawRange(f[0], f[1]); else G.setDrawRange(0, f[0]); }
export function mesh(g, k, U, src, o, order) { const m = new THREE.ShaderMaterial({ vertexShader: src[0], fragmentShader: src[1], uniforms: U, ...o }); m.name = 'salad ' + k; const x = new THREE.Mesh(g.geo[k], m); x.name = 'salad ' + k + ' ' + g.id; x.renderOrder = order; x.frustumCulled = false; x.raycast = () => {}; if (k === 'body') x.onBeforeRender = near; return x; }

// (how far each bit of the road under it is from the line round it, tools/salad/glow.mjs: a picture of 32 by 40 numbers, drawn once for each car there is)
function edgeOf(i) { const L = i.edge; if (!L || !L.length) return null; const W = 32, H = 40, D = new Uint16Array(W * H), B = i.long || 1.25, M = i.mid === undefined ? 0.12 : i.mid; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = ((x + 0.5) / W * 2 - 1) * 1000, Z = (((y + 0.5) / H * 2 - 1) * B + M) * 1000; let d = 1e9, inn = false; for (const P of L) for (let a = 0, b = P.length - 2; a < P.length; b = a, a += 2) { const ax = P[a], az = P[a + 1], dx = P[b] - ax, dz = P[b + 1] - az, t = clamp(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); d = Math.min(d, (X - ax - dx * t) ** 2 + (Z - az - dz * t) ** 2); if ((az > Z) !== (az + dz > Z) && X < ax + dx * (Z - az) / dz) inn = !inn; } D[y * W + x] = THREE.DataUtils.toHalfFloat(Math.sqrt(d) / (inn ? -1000 : 1000)); }
  const t = new THREE.DataTexture(D, W, H, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.name = 'salad edge'; t.needsUpdate = true; return t; }
const treadOf = (i) => { const o = V4(4); if (i.spots) i.spots.slice(0, 2).forEach((s, k) => { o[k].set(s[1] / 1000, s[3] / 1000, 1, 0); o[k + 2].set(s[4] / 1000, s[5] / 1000, 0, 0); }); else for (let k = 0; k < 4; k++) { const t = (i.tread || [])[k]; if (t) o[k].set(t[0] / 1000, t[1] / 1000, t[2] / 1000, t[3] / 1000); else o[k].set(99, 99, 0, 0); } return o; };

// one bit on its own, as it's drawn on a car (the shop's pictures of them: tools/salad/modpics.mjs)
export function bit(name, K = null) { const U = Object.assign({ uW: { value: V4(6) }, uPv: { value: new THREE.Vector4() }, uNeck: { value: new THREE.Vector3() }, uLook: { value: new THREE.Vector4() }, uWave: { value: new THREE.Vector2() }, uLean: { value: new THREE.Vector4(0, 0, 0, 0) }, uMv: { value: new THREE.Vector4() }, uSide: { value: num(0xffffff) }, uPics: { value: none() }, uWho: { value: none() } }, KIT.uniforms()); KIT.colours(U, { info: {} }, K); U.uKit.value = none(); const m = mesh({ id: name, geo: { body: KIT.one(name) } }, 'body', U, BODY, { side: THREE.DoubleSide }, 0); return m; }
const N = [0, 0, 0], clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// K: what's been done to it (js/dingers/parts.js kitted). fine: with everything on it that's only for close to (the garage)
export function make(id, side = 0, K = null, fine = false, land = null) {
  const g = shapes(id), H = g.head, bits = !!H.meshes.x_rims, i = H.info || {}, W = V4(6); (i.wheels || []).forEach((w, k) => W[k].set(...w)); if (i.rod) for (const k of [4, 5]) W[k].set(0, 0, 0, i.wheels[0][3]);      // (rod: a train's: four axles, and the rods across its wheels are its fifth and sixth, going round with them and staying level. Only it has that in its shader)
  g.uses = (g.uses || 0) + 1;
  const U = { uW: { value: W }, uPv: { value: new THREE.Vector4(...(i.pivot || [0, 0, 0, 0])) }, uNeck: { value: new THREE.Vector3(...(i.neck || [0, 0, 0])) }, uLook: { value: new THREE.Vector4() }, uWave: { value: new THREE.Vector2(...(i.wave || [0, 0])) }, uLean: { value: new THREE.Vector4() }, uMv: { value: new THREE.Vector4() }, uSide: { value: num(SIDES[side ? 1 : 0]) }, uPics: { value: (i.sheet === 2 ? KEEP.pics2 : KEEP.pics) || none() }, uWho: { value: g.tex || none() }, uGp: { value: new THREE.Vector3() }, uGn: { value: new THREE.Vector3(0, 1, 0) }, uGf: { value: new THREE.Vector3(0, 0, 1) }, uFire: { value: new THREE.Vector2(0, 1) }, uHair: { value: new THREE.Vector3() }, uSz: { value: new THREE.Vector2(...(i.shade || [0.30, 0.50])) }, uEdge: { value: g.edge ||= edgeOf(i) || none() }, uTr: { value: treadOf(i) }, ...(land && land.U) };
  Object.assign(U, KIT.uniforms()); KIT.colours(U, H, K); U.uOwn = { value: fine ? 0 : 1 };      // (uOwn: in a match its neon's close in, and its side's colour is still round the outside of it)
  let pic = null; if (KIT.plated(H) || KIT.sheeted(K)) { const [t, r] = KIT.picture(K, (K && K.plate) || plateFor(id, whose(id))); pic = U.uKit.value = t; U.uPl.value.set(...r); } else U.uKit.value = none();
  // (its own shape, if there's anything on it that isn't on every other one of it: js/salad/kit.js)
  let mine = null; const man = i.man ? new People(i.man, bytes(H, i.man.at)) : null, MAN = man ? { defines: { MAN: i.man.n * 3 } } : i.bare ? { defines: { BARE: 1 } } : i.rod ? { defines: { ROD: i.rod, LONG: i.long, MID: i.mid } } : {}; if (man) U.uB = { value: man.out }; const obj = new THREE.Group(); obj.name = 'salad car ' + id; const a = mesh(g, 'body', U, land ? land.body : BODY, { ...MAN }, 0), b = mesh(g, 'shine', U, land ? land.shine : SHINE, { ...CLEAR, ...MAN }, 8); obj.add(a, b); const drv = g.id === 'spare' ? null : men.make(id, { fine, uLean: U.uLean, uMv: U.uMv, land }); if (drv) { obj.add(drv.mesh); U.uNeck.value.set(...drv.neck); U.uLook.value = drv.look; } if (bits) { mine = KIT.build(H, K, fine && (g.hi || { meshes: {} })); a.geometry = mine; } else if (man && fine && g.hi && g.hi.meshes.body) a.geometry = mine = geometry(g.hi, 'body')[0];
  let roll = 0, st = 0, t = (id.charCodeAt(0) * 7 + id.length * 3) % 60, vf0 = 0, ac = 0, fire = 0, sp = 0, y = 0, vy = 0, on = true, last = 0, LO = [0, 0, 0]; const L = U.uLean.value, M = U.uMv.value, HR = U.uHair.value, q = new THREE.Quaternion(), f = new THREE.Vector3();
  return { obj, id, K, info: i, geo: g.geo.body, top: H.meshes.body.hi[1],
    // (looked at from the driver's seat: his own head's out of the way)
    eyes(on) { U.uEye.value = on ? 1 : 0; if (drv) drv.eyes(on); }, get boost() { return i.boost || null; }, get neck() { return (drv && drv.neck) || i.neck || [0, 0.5, 0]; }, get eye() { const n = (drv && drv.eye) || i.neck; return n ? (drv ? n : [n[0], n[1] + 0.175, n[2] + 0.03]) : [0, 0.675, 0.03]; },
    // c: the match's car (or anything with its x y z q, vx vy vz, steer, on, burn, slip, sup, out)
    // look: what they've got their eye on, where it is in the world (the ball), or nothing
    set(c, dt = 1 / 60, look = null) {
      obj.visible = !(c.out > 0); if (!obj.visible) { vf0 = 0; return; } dt = Math.min(0.1, Math.max(0, dt)); obj.position.set(c.x, c.y, c.z); q.set(c.q[0], c.q[1], c.q[2], c.q[3]); obj.quaternion.copy(q); f.set(0, 0, 1).applyQuaternion(q); const v = (c.vx || 0) * f.x + (c.vy || 0) * f.y + (c.vz || 0) * f.z, k = 1 - Math.exp(-dt * 12);
      t = (t + dt) % 628.3185; roll = (roll + (c.on === false ? v * 0.8 : v) * dt) % 1000; st += ((c.steer || 0) * 0.5 - st) * k; if (dt > 0) { const x = clamp((v - vf0) / dt, -40, 40); ac += (x - ac) * k * 0.5; } vf0 = v; sp += (Math.min(1, Math.abs(v) / 20) - sp) * k; fire += ((c.burn ? 1 : 0) - fire) * (1 - Math.exp(-dt * 22));
      if (c.on && !on) vy -= Math.min(1.6, 0.25 + Math.abs(last) * 0.12); on = !!c.on; last = c.vy || 0; vy += (-y * 420 - vy * 17) * dt; y = clamp(y + vy * dt, -0.05, 0.05);      // (it comes down on its springs)
      L.set(c.roll === undefined ? -st * sp * 0.16 * (on ? 1 : 0.3) : c.roll, clamp(-ac * 0.0035, -0.07, 0.07), y + (on ? 0.004 * Math.sin(t * 31) * sp : 0), 0); M.set(roll, st, t, sp); { const e = 1 - Math.exp(-dt * 5); HR.set(HR.x + (fire - HR.x) * e, HR.y + (-st * sp * 0.44 - HR.y) * e, HR.z + (sp - HR.z) * e); } if (man) { man.set(dt, { v, ac, st, sp, on, burn: !!c.burn, t }); L.x = man.roll; (i.spots || []).forEach((s, k) => { if (s[0] < 0) return; const o = man.out, a = s[0] * 12, at = (r) => o[a + r] * s[1] / 1000 + o[a + r + 1] * s[2] / 1000 + o[a + r + 2] * s[3] / 1000 + o[a + r + 3]; U.uTr.value[k].set(at(0), at(8), clamp(1 - (at(4) - s[6] / 1000) / 0.09, 0, 1), 0); }); } if (drv) { let to = null; if (look) { HERE.set(look.x - c.x, look.y - c.y, look.z - c.z).applyQuaternion(q.invert()); q.invert(); to = LO; LO[0] = HERE.x; LO[1] = HERE.y; LO[2] = HERE.z; } drv.set(dt, { look: to, st, ac, sp, t }); } else U.uLook.value.x = -st * 0.9; U.uBr.value = ac < -3 && v > 0.5 ? 2 : sp;
      const d = land ? land.ground(c.x, c.y, c.z, N) : room(c.x, c.y, c.z); if (!land) out(c.x, c.y, c.z, N); const h = Math.max(0, d - CAR.RIDE); U.uGp.value.set(c.x - N[0] * d, c.y - N[1] * d, c.z - N[2] * d); U.uGn.value.set(N[0], N[1], N[2]); const w = f.x * N[0] + f.y * N[1] + f.z * N[2]; U.uGf.value.set(f.x - N[0] * w, f.y - N[1] * w, f.z - N[2] * w); if (U.uGf.value.lengthSq() < 0.05) U.uGf.value.set(N[1], N[2], N[0]); U.uGf.value.normalize(); U.uFire.value.set(fire, Math.max(0, 1 - h / 5));
    },
    colour(c) { U.uSide.value.set(c.r, c.g, c.b); },
    side(s) { U.uSide.value.copy(num(SIDES[s ? 1 : 0])); },
    dispose(keep) { if (obj.parent) obj.parent.remove(obj); a.material.dispose(); b.material.dispose(); if (drv) drv.dispose(keep); if (mine) { mine.dispose(); mine = null; } if (pic) { pic.dispose(); pic = null; } if (--g.uses <= 0 && !keep) free(g); } };
}
function free(g) { if (g.geo) for (const k in g.geo) g.geo[k].dispose(); if (g.tex) g.tex.dispose(); if (g.edge && g.edge.name === 'salad edge') g.edge.dispose(); g.geo = g.tex = g.edge = null; for (const [k, v] of GOT) if (v === g) GOT.delete(k); }
export const looked = (id) => { const g = GOT.get(id); if (g) g.look = true; };
export function spare(ms = 0, but = '') { const own = new Set([...(MINE || []), but].map(id => GOT.get(id))); for (const g of new Set(GOT.values())) if (g.look && !(g.uses > 0) && !own.has(g) && performance.now() - g.at >= ms) { men.letGo(g.id); if (g.pic && g.pic.close) g.pic.close(); g.pic = null; free(g); } }
export const leave = () => (MINE ? spare(0) : drop());
export function drop() { MINE = null; for (const g of new Set(GOT.values())) free(g); for (const k of ['pics', 'pics2', 'puffs']) { if (KEEP[k]) KEEP[k].dispose(); KEEP[k] = null; } KEEP.all = KEEP.two = null; men.drop(); }
export async function warm(renderer) { for (const k of ['pics', 'pics2', 'puffs']) if (KEEP[k]) { renderer.initTexture(KEEP[k]); await breath(); } for (const id of [...GOT.keys()]) { const g = GOT.get(id); if (!g || !g.head || MINE && !MINE.has(id)) continue; shapes(id); await breath(); if (g.tex) { renderer.initTexture(g.tex); await breath(); } } await men.warm(renderer, breath); }
export function picture(id, w = 320, h = 200) { const i = new Image(); i.width = w; i.height = h; i.alt = ''; i.decoding = 'async'; i.src = './assets/salad/' + (MADE['p_' + id] ? id : 'spare') + '.webp?v=' + (MADE['p_' + id] || 0); return i; }
