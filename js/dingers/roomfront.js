// DYLAN'S DINGERS FROM THE STREET (the owner, 2026-12-30: it "opens up"; "The cars should also each drive in like gta"): a brick front at dusk, his name in neon over a painted roller shutter, a wet pavement
// with the neon in it. And how the whole of it goes: one shot, OPEN seconds of it, every figure of it worked out here from the time (js/garage3d.js draws it, one of these a frame)
//   pace(name)      which of the two it's to be: 'long', the first time it's opened, or 'short', every time after that the same visit. times(): that one's own times
//   FRONT           its shapes, in pieces (js/garageroom.js), everything in the street: k.out
//   scene(t)        { rise, shake, lit: [3], in: 0 to 1 how far the camera's come in, car: { x, z, a, v, brake } or null: not here yet, turn: 0 to 1 how far the turntable's swung it round }
//   flick(t)        [blue, claret]: the neon's never quite still, and the claret line has a bad connection
//   shot(W, H)      the closed front in a box this size, seen from EYE2, straight on: what a metre a metre off is in dots. The picture of it (assets/dingers/front.webp, tools/dingers/front.mjs) was taken from
//                   there too, so it's the same at every size: PIC says how much of the front's in it
import * as THREE from 'three';
import { K, ZF, DOOR, sign } from './roomparts.js';
const { sin, cos, PI, abs, max, min, exp, hypot, atan2, floor } = Math;
const CLARET = 0x7d1c3a, SKY = 0x5cbbe6, CREAM = 0xf2e6cc, STEEL = 0xb9c0c8, DARK = 0x23262e, BRASS = 0xe0a63a, RUB = 0x17181c;
const [DW, DH] = DOOR; export const FACE = ZF + 0.16, SIGN2 = [0, 1.12, 2.565, 2.145], TOP = 3.02;

export const FRONT = [
  (k) => { k.out = 64; const z = FACE, wall = (x0, x1, y0, y1, nx, ny) => k.how(0xffffff, 0.3, 0, 0, K.BRICK).grid(x0, x1, y0, y1, nx, ny, (x, y) => [x, y, z], [0, 0, 1]); k.S = [[0, z - 0.05, SIGN2[1] + 0.13, 0.05, 3, 0]]; wall(-5.2, -DW, 0, TOP, 3, 2); wall(DW, 5.2, 0, TOP, 3, 2); wall(-DW, DW, DH, TOP, 2, 2);
    // (the sides of the way in, its corners bricked round; a claret beam over it)
    for (const s of [-1, 1]) { k.dim = 0.62; k.how(0xffffff, 0.3, 0, 0, K.BRICK).at(s * DW, DH / 2, ZF + 0.08, 0, -s * PI / 2).geo(new THREE.PlaneGeometry(0.16, DH), (u, v) => [u * 0.16, v * DH]); k.dim = 1; } k.how(CLARET, 0.62, 0.1).at(0, DH + 0.055, z + 0.012).box(DW * 2 + 0.36, 0.125, 0.05, 0.006); k.how(0x5c1229, 0.55, 0.1).at(0, DH + 0.003, z - 0.055).box(DW * 2, 0.012, 0.17, 0.003); k.how(0x9b2a4c, 0.7, 0.2); for (let i = 0; i < 9; i++) k.at((i - 4) * 0.33, DH + 0.055, z + 0.039, PI / 2).lathe([[0.013, 0], [0.010, 0.006], [0, 0.008]], 8);
    k.how(0xa59b88, 0.25).at(0, TOP + 0.04, z - 0.06).box(10.4, 0.085, 0.30, 0.012); k.how(0x8c8272, 0.2).at(0, TOP - 0.010, z + 0.012).box(10.4, 0.022, 0.04, 0.004); },
  (k) => { const [x, w, y0, y1] = SIGN2; sign(k, x, y0, y1, FACE + 0.045, w, 1.5); k.how(DARK, 0.5, 0.5); for (const s of [-1, 1]) for (const y of [y1 - 0.12, y0 + 0.12]) k.at(s * (w - 0.1), y, FACE + 0.02).box(0.05, 0.05, 0.045, 0.006); },
  // THE SHUTTER: slats on slats, claret, two hammers painted across it; its guides; its bar and its lock
  (k) => { const n = 21, h = DH / n, P = [], z = ZF + 0.055; for (let i = 0; i < n; i++) for (let j = 0; j <= 4; j++) { const a = j / 4; P.push([i * h + a * h, 0.017 * sin(a * PI) + (j === 0 || j === 4 ? 0 : 0.004), a]); } const V = [], N = [], U = [], I = []; P.forEach(([y, d, a], q) => { const s = 0.017 * PI / h * cos(a * PI), l = hypot(1, s); for (const x of [-1, 1]) { V.push(x * DW, y, d); N.push(0, -s / l, 1 / l); U.push((x + 1) / 2, y / DH); } if (q % 5 < 4) { const o = q * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const M = 0.86, B = 0.10, T = 0.92; k.how(0x7b2140, 0.55, 0.1, 0, K.SHUT).at(0, 0, z).geo(g, (x, y) => [x, y]);
    const s = (c, gl, mt) => k.how(c, gl, mt, 0.1, K.SHUT); s(0x3a3f49, 0.6, 0.6).at(0, 0.028, z + 0.012).box(DW * 2 - 0.02, 0.056, 0.045, 0.006); s(RUB, 0.3, 0).at(0, 0.004, z + 0.012).box(DW * 2 - 0.02, 0.014, 0.036, 0.004); s(BRASS, 0.85, 0.9).at().pipe([[-0.11, 0.060, z + 0.034], [-0.10, 0.085, z + 0.060], [0.10, 0.085, z + 0.060], [0.11, 0.060, z + 0.034]], 0.009, 7, 14); s(BRASS, 0.85, 0.9).at(0.34, 0.062, z + 0.045).box(0.055, 0.050, 0.022, 0.006); s(0xd8dde3, 0.9, 1).at(0.34, 0.090, z + 0.045).geo(new THREE.TorusGeometry(0.018, 0.0045, 6, 12, PI));
    k.how(0x4a505b, 0.6, 0.6); for (const e of [-1, 1]) k.at(e * (DW - 0.022), DH / 2, z + 0.030).box(0.050, DH, 0.045, 0.005); },
  // the pavement, the kerb and the ramp in; the sky over the roof
  (k) => { k.S = [[-DW - 2, ZF + 0.02, 1.95, 0.14, 1, 0.45], [DW + 2, ZF + 0.02, 1.95, 0.14, 1, 0.45]]; k.how(0xffffff, 0.5, 0, 0, K.SLAB).grid(-5.2, 5.2, -9.4, -ZF, 14, 14, (x, v) => [x, -0.004, -v], [0, 1, 0]); k.S = []; k.how(0xffffff, 0, 0, 0, K.SKY).at(0, 6.5, 2.2).geo(new THREE.PlaneGeometry(22, 6.4)); k.how(0x17131a, 0.15).at(0, 2.70, ZF - 0.01).geo(new THREE.PlaneGeometry(6.4, 0.72)); k.out = 0; },      // (and the roof space, seen for a moment on the way in under the sign)
];

// ---------------------------------------------------------------- how it goes
// THE FIRST TIME (the owner, 2027-01-02: "slightly longer with zoom into the garage door and Dylan also should already be in there"): the front stands there long enough to read, with the light on under the shutter; up it goes, and
// he's in there wiping his hands, and looks up as it clears him; all the while you're going in, one steady walk from the street through the doorway to where you stand, and the car comes past you to its plate. After that it's the
// same in the time it always took
// OPEN: all of it, seconds. LEAD: the front stood there first. RISE: the shutter's up, that long after. GO, IN: you set off, and you're there. IN_AT: the car sets off, from behind you. STOP: it's stopped, and Dylan's palm's up for it
const PACE = { long: { OPEN: 4.3, LEAD: 0.55, RISE: 0.85, GO: 0.42, IN: 4.05, IN_AT: 1.88, STOP: 3.32 }, short: { OPEN: 2.8, LEAD: 0.12, RISE: 0.80, GO: 0.06, IN: 2.66, IN_AT: 0.72, STOP: 1.92 } };
let P = PACE.long; export const pace = (n) => { P = PACE[n] || P; return P; }, times = () => P;
const soft = (t, a, b) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, softer = (t, a, b) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); };
// (a walk in: up to its speed over the first A of it, steady, and a long B of it slowing down. Nothing in it jolts: its speed goes up and comes down by a curve as well)
const A = 0.30, B = 0.52, ramp = (u) => u * u * u * (1 - u / 2), walk = (t, a, b) => { const x = max(0, min(1, (t - a) / (b - a))), u = max(0, (x - 1 + B) / B); return (A * ramp(min(1, x / A)) + max(0, min(x, 1 - B) - A) + B * (u - ramp(u))) / (1 - (A + B) / 2); };
// up with a jerk, a heave, quicker and quicker, and a bump as it meets the top
export const rise = (at) => { const t = at - P.LEAD, RISE = P.RISE; if (t <= 0) return 0; if (t < 0.10) return 0.035 * sin(t / 0.10 * PI / 2); const k = min(1, (t - 0.10) / (RISE - 0.10)), y = 0.035 + (DH + 0.09 - 0.035) * k * k * (1.9 - 0.9 * k); return t < RISE ? y : DH + 0.09 - 0.030 * exp(-(t - RISE) * 14) * abs(sin((t - RISE) * 26)); };
// the lights are on, he's working: all but the strip over on the left, which has a go or two before it catches
const ON = [0.44, 0.50, 0.58, 0.61, 0.66, 0.72, 0.80], catches = (t) => { let k = 0; for (const q of ON) if (t >= q) k ^= 1; const last = ON[ON.length - 1]; return t >= last ? 1 - 0.25 * exp(-(t - last) * 9) : k ? 0.65 : 0.03; };
// the car's way in: from behind you, past your left shoulder, in at the door and dead straight on to the plate: flat out, then hard on the brakes
const Z0 = 9.0, X0 = -0.98, BR = 0.46, way = (s) => { const z = Z0 - s, k = max(0, min(1, (z - 2.3) / 5.0)); return [X0 * k * k * (3 - 2 * k), z]; };
export function drive(t) { const { IN_AT, STOP } = P, V0 = Z0 / (STOP - IN_AT - BR / 2); if (t < IN_AT) return null; const u = min(t, STOP) - IN_AT, b = STOP - IN_AT - BR, s = u < b ? V0 * u : V0 * b + V0 * (u - b) - V0 / BR * (u - b) ** 2 / 2, v = t >= STOP ? 0 : u < b ? V0 : V0 * (1 - (u - b) / BR), [x, z] = way(s), [x2, z2] = way(s + 0.03); return { x, z, a: s < Z0 - 0.05 ? atan2(x2 - x, z2 - z) : PI, v, brake: u >= b && t < STOP }; }
export const scene = (t) => ({ rise: rise(t), shake: t > P.LEAD && t < P.LEAD + P.RISE ? 1 : 0, lit: [1, catches(t - P.LEAD), 1], in: walk(t, P.GO, P.IN), car: drive(t), turn: softer(t, P.STOP + 0.04, P.OPEN - 0.02) });
export const flick = (t) => { const c = t % 5.3, s = c < 1.1 ? 1 : c < 1.15 ? 0.35 : c < 1.21 ? 1 : c < 1.27 ? 0.12 : c < 1.32 ? 0.9 : c < 1.40 ? 0.25 : c > 3.6 && c < 3.65 ? 0.5 : 1; return [t % 7.9 > 7.84 ? 0.6 : 1, s]; };

// the camera for the closed front: straight on, this far off, this high up; and how much of the front's in its picture, metres
export const EYE2 = [0, 1.36, FACE + 3.5], PIC = { w: 9.6, y0: -1.95, y1: 4.70 };
export const shot = (W, H) => min(W / 2.94, H / 3.10) * 3.5;
// (the gap under the shutter, where the light gets out: from here to there, its left end and its right)
export const GAP = [[-DW + 0.03, 0.008, ZF + 0.06], [DW - 0.03, 0.008, ZF + 0.06]];
