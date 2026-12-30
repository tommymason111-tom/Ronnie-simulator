// DYLAN'S DINGERS FROM THE STREET (the owner, 2026-12-30: it "opens up"; "The cars should also each drive in like gta"): a brick front at dusk, his name in neon over a painted roller shutter, a wet pavement
// with the neon in it. And how the whole of it goes: one shot, OPEN seconds of it, every figure of it worked out here from the time (js/garage3d.js draws it, one of these a frame)
//   FRONT           its shapes, in pieces (js/garageroom.js), everything in the street: k.out
//   scene(t)        { rise, lit: [3], in: 0 to 1 how far the camera's come in, car: { x, z, a, v, brake } or null: not here yet, turn: 0 to 1 how far the turntable's swung it round, wave: 0 to 1 }
//   flick(t)        [blue, claret]: the neon's never quite still, and the claret line has a bad connection
//   shot(W, H, f)   where the camera stands for the closed front in a box this size: { z, y, f } (f: what a metre a metre off is in dots). The picture of it (assets/dingers/front.webp, tools/dingers/front.mjs) was
//                   taken from there, straight on, so it's the same at every size: PIC says how much of the front's in it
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
  (k) => { k.S = [[-DW - 2, ZF + 0.02, 1.95, 0.14, 1, 0.45], [DW + 2, ZF + 0.02, 1.95, 0.14, 1, 0.45]]; k.how(0xffffff, 0.5, 0, 0, K.SLAB).grid(-5.2, 5.2, -9.4, -ZF, 14, 14, (x, v) => [x, -0.004, -v], [0, 1, 0]); k.S = []; k.how(0xffffff, 0, 0, 0, K.SKY).at(0, 5.2, 2.2).geo(new THREE.PlaneGeometry(22, 6.4)); k.out = 0; },
];

// ---------------------------------------------------------------- how it goes
export const OPEN = 2.8, STOP = 1.72;      // (all of it; and when the car's stopped, Dylan's palm up)
const soft = (t, a, b) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, softer = (t, a, b) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * k * (k * (k * 6 - 15) + 10); };
// up with a jerk, a heave, quicker and quicker, and a bump as it meets the top
export const rise = (t) => { if (t < 0.10) return 0.035 * sin(t / 0.10 * PI / 2); const k = min(1, (t - 0.10) / 0.68), y = 0.035 + (DH + 0.09 - 0.035) * k * k * (1.9 - 0.9 * k); return t < 0.78 ? y : DH + 0.09 - 0.030 * exp(-(t - 0.78) * 14) * abs(sin((t - 0.78) * 26)); };
// each strip has a go or two before it catches
const ON = [[0.44, 0.50, 0.58, 0.61, 0.70], [0.36, 0.41, 0.53], [0.52, 0.55, 0.66, 0.72, 0.80]], catches = (n, t) => { let k = 0; for (const q of ON[n]) if (t >= q) k ^= 1; const last = ON[n][ON[n].length - 1]; return t >= last ? 1 - 0.25 * exp(-(t - last) * 9) : k ? 0.65 : 0.03; };
// its way in: from behind you, past your left shoulder, in at the door and dead straight on to the plate. IN: how far that is, HOW it goes: flat out, then hard on the brakes
const Z0 = 9.2, X0 = -0.98, FROM = 0.62, DIST = Z0, way = (s) => { const z = Z0 - s, k = max(0, min(1, (z - 2.3) / 5.2)); return [X0 * k * k * (3 - 2 * k), z]; }, BR = 0.46, V0 = DIST / (STOP - FROM - BR / 2);
export function drive(t) { if (t < FROM) return null; const u = min(t, STOP) - FROM, b = STOP - FROM - BR, s = u < b ? V0 * u : V0 * b + V0 * (u - b) - V0 / BR * (u - b) ** 2 / 2, v = t >= STOP ? 0 : u < b ? V0 : V0 * (1 - (u - b) / BR), [x, z] = way(s), [x2, z2] = way(s + 0.02); return { x, z, a: v || s < DIST - 0.02 ? atan2(x2 - x, z2 - z) : PI, v, brake: u >= b && t < STOP ? 1 : 0, since: t - STOP }; }
export const scene = (t) => ({ rise: rise(t), lit: [catches(0, t), catches(1, t), catches(2, t)], in: softer(t, 0.92, 2.62), car: drive(t), turn: softer(t, STOP + 0.08, OPEN - 0.04) });
export const flick = (t) => { const c = t % 5.3, s = c < 0.05 ? 0.35 : c < 0.11 ? 1 : c < 0.17 ? 0.12 : c < 0.22 ? 0.9 : c < 0.30 ? 0.25 : c > 2.9 && c < 2.95 ? 0.5 : 1; return [t % 7.9 > 7.84 ? 0.6 : 1, s]; };

// the camera for the closed front: straight on, this far off, this high up. PIC: how much of the front's in its picture, metres (across, and from the ground up)
export const EYE2 = [0, 1.36, FACE + 3.5]; export const PIC = { w: 6.6, y0: -0.93, y1: 3.75 };
export const shot = (W, H) => ({ f: min(W / 2.94, H / 3.10) * 3.5, down: 0 });
