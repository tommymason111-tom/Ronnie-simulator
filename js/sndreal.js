// SEARCH AND DESTROY: the real-looking guns (the default; the food ones are the FOOD WEAPONS setting, sndkit.js).
// Plain made-up names, no makes or models. Each is built from boxes and tubes in gunmetal, black polymer and steel,
// fitted to the same points as its food twin (grip at the origin, the muzzle, the sight, the front hand, the magazine,
// the moving part), so every reload, pump, bolt and spin lines up the same and the stats and sounds don't change.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, box, cyl, sph } from './geo.js';

// (every block bigger than a pin gets bevelled edges: they catch the light, so a slide or a receiver reads as machined
// metal or moulded polymer instead of a flat black box. Built once per gun: gunModel's cache)
const bev = (w, h, d) => { const m = Math.min(w, h, d); return m >= 0.008 ? new RoundedBoxGeometry(w, h, d, 1, m * 0.24) : box(w, h, d); };
const B = (ps, w, h, d, c, x, y, z, r, s) => ps.push(part(bev(w, h, d), c, [x, y, z], r || [0, 0, 0], s || [1, 1, 1]));
const C = (ps, rt, rb, h, c, x, y, z, r, seg = 14) => ps.push(part(cyl(rt, rb, h, seg), c, [x, y, z], r || [0, 0, 0]));
const S = (ps, rad, c, x, y, z, scl) => ps.push(part(sph(rad, 10, 7), c, [x, y, z], [0, 0, 0], scl || [1, 1, 1]));
const T = (ps, R, tube, c, x, y, z, r, arc = Math.PI * 2) => ps.push(part(new THREE.TorusGeometry(R, tube, 6, 18, arc), c, [x, y, z], r || [0, 0, 0]));
const X = [Math.PI / 2, 0, 0], YZ = [0, Math.PI / 2, 0], ZX = [0, 0, Math.PI / 2];
const PB = 0x1e1f22, GM = 0x4d535c, DK = 0x2b2e33, ST = 0x9aa0a8, SV = 0xc6cbd2, TAN = 0x8b7a55, WD = 0x5a3a22, OD = 0x4b5320, RD = 0xd32f2f, GL = 0x7fd4ff;

// the names, a picture word and a one-line note: what the shop, the feed and HOW TO PLAY say
export const REAL = {
  ketchup: { name: '9MM PISTOL', icon: '\uE06B', line: 'The free one. Light, quick, does the job' },
  brown: { name: 'MACHINE PISTOL', icon: '\uE063', line: 'Three rounds a pull, small and quick' },
  mustard: { name: 'REVOLVER', icon: '\uE06B', line: 'Six big rounds, one at a time. Hits like a truck' },
  cheese: { name: 'SMG', icon: '\uE063', line: 'Sprays fast up close, wanders at range' },
  beans: { name: 'PUMP SHOTGUN', icon: '\uE064', line: 'Point blank, it\'s a room-clearer. One shell at a time' },
  monstor: { name: 'ASSAULT RIFLE', icon: '\uE06A', line: 'The all-rounder: auto or bursts' },
  baguette: { name: 'BATTLE RIFLE', icon: '\uE06A', line: 'Heavy rounds, slow and steady, deadly at range' },
  sausage: { name: 'SNIPER RIFLE', icon: '\uE01D', line: 'One shot to the head. Then the bolt' },
  gravy: { name: 'MINIGUN', icon: '\uE05C', line: 'Wind it up, hold it down. You can\'t run with it' },
  scotch: { name: 'GRENADE LAUNCHER', icon: '\uE026', line: 'Lob it round corners: the blast doesn\'t go through walls' },
  rpg: { name: 'RPG-7', icon: '\uE026', line: 'One rocket, a big bang. Reloading takes a cup of tea' },
  flamer: { name: 'FLAMETHROWER', icon: '\uE062', line: 'Short range. Very short tempers' },
  xbow: { name: 'CROSSBOW', icon: '', line: 'Silent, slow, one bolt at a time' },
};

// the bits most guns share
const grip = (b, c = PB, ang = 0.28) => { B(b, 0.03, 0.095, 0.042, c, 0, -0.042, 0.04, [ang, 0, 0]); for (let i = 0; i < 4; i++) B(b, 0.032, 0.003, 0.03, DK, 0, -0.07 + i * 0.016, 0.046, [ang, 0, 0]); };
const guard = (b, z = -0.005) => { T(b, 0.018, 0.0035, DK, 0, -0.004, z, YZ, Math.PI); B(b, 0.005, 0.018, 0.005, ST, 0, -0.004, z + 0.002, [0.3, 0, 0]); };
const barrel = (b, y, z0, z1, r = 0.01, c = DK) => { const L = z0 - z1; C(b, r, r, L, c, 0, y, (z0 + z1) / 2, X, 12); C(b, r * 1.35, r * 1.35, 0.03, PB, 0, y, z1 + 0.015, X, 10); C(b, r * 0.6, r * 0.6, 0.004, 0x0a0a0a, 0, y, z1 - 0.001, X, 10); };
const rail = (b, y, z0, z1) => { B(b, 0.02, 0.008, z0 - z1, PB, 0, y, (z0 + z1) / 2); for (let z = z1 + 0.008; z < z0; z += 0.016) B(b, 0.024, 0.005, 0.007, GM, 0, y + 0.005, z); };
const stock = (b, y, z0, len, c = PB) => { B(b, 0.032, 0.05, len, c, 0, y, z0 + len / 2); B(b, 0.036, 0.085, 0.022, c, 0, y - 0.015, z0 + len); B(b, 0.038, 0.088, 0.008, 0x111111, 0, y - 0.015, z0 + len + 0.014); B(b, 0.02, 0.02, len * 0.7, c, 0, y + 0.03, z0 + len * 0.55); };
// an open sight (a ring on posts): you look through it, the middle's empty
const holo = (b, y, z) => { B(b, 0.03, 0.012, 0.05, PB, 0, y - 0.004, z); for (const s of [-1, 1]) B(b, 0.004, 0.034, 0.03, PB, s * 0.016, y + 0.016, z - 0.008); B(b, 0.036, 0.004, 0.03, PB, 0, y + 0.034, z - 0.008); B(b, 0.026, 0.024, 0.002, GL, 0, y + 0.02, z - 0.02); };
// a speedloader (the revolver's, the launcher's): rounds in a ring, round its middle
const loader = (m, at, r, rr2) => { C(m, r * 0.7, r * 0.7, 0.02, DK, at[0], at[1], at[2] + 0.03, X, 12); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; C(m, rr2, rr2, 0.03, 0xc8a24a, at[0] + Math.cos(t) * r, at[1] + Math.sin(t) * r, at[2], X, 8); } };
const mag = (m, at, dir, w, h, d, c = PB) => { const ang = Math.atan2(dir[2], -dir[1]); B(m, w, h, d, c, at[0], at[1] - Math.cos(ang) * h * 0.4, at[2] + Math.sin(ang) * h * 0.4, [ang, 0, 0]); B(m, w * 1.15, 0.008, d * 1.1, DK, at[0], at[1] - Math.cos(ang) * h * 0.9, at[2] + Math.sin(ang) * h * 0.9, [ang, 0, 0]); };

export const REAL_BUILD = {
  ketchup(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, a = g.act, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.03, 0.028, 0.05 - mz - 0.01, PB, 0, y - 0.026, (0.05 + mz) / 2 + 0.005); grip(b); guard(b); B(b, 0.012, 0.004, 0.06, DK, 0, y - 0.042, (mz + 0.02) / 2);      // frame, grip, trigger guard, accessory rail
    C(b, 0.006, 0.006, 0.02, DK, 0, y, mz + 0.008, X, 10);      // the barrel's end
    B(a, 0.031, 0.03, 0.06 - mz, GM, 0, y + 0.001, (0.06 + mz) / 2); for (let i = 0; i < 6; i++) B(a, 0.033, 0.022, 0.003, DK, 0, y + 0.001, 0.05 - i * 0.006);      // the slide and its grip lines
    B(a, 0.034, 0.012, 0.022, DK, 0, y + 0.004, f.eject[2]); B(a, 0.004, 0.009, 0.005, PB, 0, y + 0.02, mz + 0.012); for (const s of [-1, 1]) B(a, 0.004, 0.009, 0.006, PB, s * 0.007, y + 0.02, 0.05);      // ejection port, front and rear sights
    mag(g.mag, f.magAt, f.magDir, 0.024, 0.1, 0.034); return g; },
  brown(f) { const g = REAL_BUILD.ketchup(f); g.mag = []; mag(g.mag, f.magAt, f.magDir, 0.024, 0.16, 0.034); B(g.act, 0.034, 0.03, 0.03, PB, 0, f.muzzle[1] + 0.001, f.muzzle[2] + 0.018); for (let i = 0; i < 3; i++) B(g.act, 0.035, 0.004, 0.004, 0x0a0a0a, 0, f.muzzle[1] + 0.012, f.muzzle[2] + 0.01 + i * 0.008);      // compensator, its ports
    B(g.body, 0.006, 0.008, 0.012, RD, 0.016, -0.01, 0.0); return g; },      // (the burst selector, picked out red)
  mustard(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2], cy = f.cylAt;
    B(b, 0.03, 0.05, 0.085, GM, 0, y - 0.016, -0.03); B(b, 0.024, 0.012, 0.13, GM, 0, y + 0.03, -0.07); grip(b, WD, 0.32); guard(b, -0.02); B(b, 0.01, 0.02, 0.02, DK, 0, y + 0.036, 0.016, [-0.5, 0, 0]);      // frame, top strap, wooden grip, hammer
    C(b, 0.013, 0.013, -mz - 0.06, SV, 0, y, (mz - 0.06) / 2, X, 14); B(b, 0.012, 0.01, -mz - 0.06, SV, 0, y + 0.014, (mz - 0.06) / 2); C(b, 0.004, 0.004, -mz - 0.08, ST, 0, y - 0.018, (mz - 0.07) / 2, X, 6); B(b, 0.005, 0.012, 0.01, DK, 0, y + 0.024, mz + 0.012);      // barrel, rib, ejector rod, front sight
    C(g.act, 0.024, 0.024, 0.05, ST, cy[0], cy[1], cy[2], X, 18); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; B(g.act, 0.004, 0.006, 0.046, DK, cy[0] + Math.cos(t) * 0.023, cy[1] + Math.sin(t) * 0.023, cy[2]); C(g.act, 0.006, 0.006, 0.052, 0x0a0a0a, cy[0] + Math.cos(t + 0.5) * 0.013, cy[1] + Math.sin(t + 0.5) * 0.013, cy[2], X, 8); }
    loader(g.mag, cy, 0.013, 0.005); return g; },
  cheese(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.044, 0.05, 0.22, PB, 0, y - 0.006, -0.05); rail(b, y + 0.026, 0.06, -0.15); grip(b); guard(b, -0.01); B(b, 0.024, 0.06, 0.03, PB, 0, y - 0.05, f.fore[2]);      // receiver, top rail, grip, front grip
    C(b, 0.02, 0.02, -mz - 0.16, DK, 0, y, (mz - 0.16) / 2, X, 14); for (let i = 0; i < 4; i++) C(b, 0.021, 0.021, 0.004, GM, 0, y, -0.2 - i * 0.03, X, 14); C(b, 0.008, 0.008, 0.012, 0x0a0a0a, 0, y, mz + 0.004, X, 10);      // the shrouded barrel
    for (const s of [-1, 1]) C(b, 0.004, 0.004, 0.17, ST, s * 0.017, y - 0.012, 0.14, X, 6); B(b, 0.044, 0.06, 0.012, PB, 0, y - 0.02, 0.23);      // the wire stock
    holo(b, f.sight[1] - 0.02, f.sight[2]);
    B(g.act, 0.012, 0.012, 0.03, DK, -0.028, y + 0.006, 0.0); B(g.act, 0.02, 0.008, 0.008, DK, -0.036, y + 0.006, 0.012);      // the charging handle
    mag(g.mag, f.magAt, f.magDir, 0.026, 0.15, 0.034); return g; },
  beans(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.044, 0.056, 0.16, GM, 0, y - 0.022, -0.02); B(b, 0.046, 0.012, 0.05, PB, 0.0, y - 0.022, -0.02); grip(b); guard(b, -0.02);      // receiver, its port
    C(b, 0.014, 0.014, -mz - 0.1, DK, 0, y, (mz - 0.1) / 2, X, 14); B(b, 0.008, 0.006, -mz - 0.12, PB, 0, y + 0.016, (mz - 0.12) / 2); S(b, 0.005, SV, 0, y + 0.02, mz + 0.008);      // barrel, rib, bead sight
    C(b, 0.016, 0.016, 0.42, GM, 0, y - 0.032, -0.31, X, 14); C(b, 0.017, 0.017, 0.02, DK, 0, y - 0.032, mz + 0.1, X, 14);      // the tube under it
    stock(b, y - 0.04, 0.06, 0.26); for (let i = 0; i < 4; i++) C(b, 0.007, 0.007, 0.022, RD, 0.022, y - 0.05, 0.13 + i * 0.022, ZX, 8);      // stock, spare shells on its side
    B(g.act, 0.05, 0.046, 0.14, PB, 0, y - 0.032, f.fore[2]); for (let i = 0; i < 6; i++) B(g.act, 0.052, 0.004, 0.006, DK, 0, y - 0.016 - (i % 2) * 0.012, f.fore[2] - 0.05 + i * 0.02);      // the pump and its grooves
    return g; },
  monstor(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.046, 0.044, 0.22, GM, 0, y - 0.016, -0.04); B(b, 0.042, 0.04, 0.17, PB, 0, y - 0.052, -0.04); rail(b, y + 0.012, 0.07, -0.15); grip(b); guard(b, -0.01);      // upper, lower, rail, grip
    B(b, 0.05, 0.05, 0.2, PB, 0, y - 0.012, f.fore[2] - 0.03); for (let i = 0; i < 6; i++) B(b, 0.052, 0.01, 0.012, DK, 0, y - 0.012, f.fore[2] - 0.11 + i * 0.03);      // the handguard and its vents
    barrel(b, y, f.fore[2] - 0.13, mz, 0.009); B(b, 0.008, 0.03, 0.012, PB, 0, y + 0.018, f.fore[2] - 0.12);      // barrel, flash hider, front post (folded low)
    stock(b, y - 0.03, 0.08, 0.2); holo(b, f.sight[1] - 0.02, f.sight[2]);
    B(g.act, 0.02, 0.008, 0.03, DK, 0, y + 0.006, 0.07); B(g.act, 0.032, 0.008, 0.008, DK, 0, y + 0.006, 0.085);      // charging handle
    const ang = Math.atan2(f.magDir[2], -f.magDir[1]); for (let i = 0; i < 2; i++) B(g.mag, 0.026, 0.08, 0.042, PB, f.magAt[0], f.magAt[1] - 0.03 - i * 0.07, f.magAt[2] + (ang + i * 0.25) * 0.05 * (i + 1), [ang + i * 0.25, 0, 0]);      // the curved magazine
    return g; },
  baguette(f) { const g = REAL_BUILD.monstor(f); for (const p of g.body) recolour(p, GM, TAN); for (const p of g.body) recolour(p, PB, TAN); g.mag = []; mag(g.mag, f.magAt, f.magDir, 0.028, 0.12, 0.05, DK);
    B(g.body, 0.016, 0.016, 0.03, PB, 0, f.muzzle[1], f.muzzle[2] + 0.01); return g; },      // (tan, a straight magazine, a muzzle brake)
  sausage(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2], aa = f.actAt;
    B(b, 0.044, 0.05, 0.24, GM, 0, y - 0.02, -0.02); grip(b, OD); guard(b, -0.02); C(b, 0.013, 0.011, -mz - 0.12, DK, 0, y, (mz - 0.12) / 2, X, 14); C(b, 0.018, 0.018, 0.05, PB, 0, y, mz + 0.025, X, 12);      // receiver, heavy barrel, brake
    B(b, 0.05, 0.05, 0.36, OD, 0, y - 0.04, -0.28); stock(b, y - 0.03, 0.1, 0.3, OD); B(b, 0.03, 0.025, 0.12, OD, 0, y + 0.006, 0.22);      // forend, stock, cheek rest
    for (const s of [-1, 1]) C(b, 0.004, 0.004, 0.16, ST, s * 0.012, y - 0.07, -0.36, [Math.PI / 2 - 0.15, 0, s * 0.1], 6);      // the bipod (folded)
    C(b, 0.016, 0.016, 0.24, PB, 0, f.sight[1] - 0.02, f.sight[2] - 0.08, X, 16); C(b, 0.022, 0.016, 0.05, PB, 0, f.sight[1] - 0.02, f.sight[2] - 0.22, X, 16); C(b, 0.02, 0.016, 0.04, PB, 0, f.sight[1] - 0.02, f.sight[2] + 0.04, X, 16); C(b, 0.008, 0.008, 0.03, DK, 0, f.sight[1] + 0.0, f.sight[2] - 0.08, [0, 0, 0], 10);      // the scope, its bells, a turret
    for (const z of [-0.12, -0.02]) B(b, 0.02, 0.03, 0.014, DK, 0, f.sight[1] - 0.045, z);      // scope rings
    C(g.act, 0.008, 0.008, 0.07, SV, aa[0] + 0.035, aa[1], aa[2], ZX, 10); S(g.act, 0.012, PB, aa[0] + 0.072, aa[1], aa[2]); C(g.act, 0.012, 0.012, 0.08, ST, aa[0], aa[1], aa[2] + 0.02, X, 12);      // the bolt and its knob
    mag(g.mag, f.magAt, f.magDir, 0.03, 0.05, 0.07); return g; },
  gravy(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, s = g.spin, sp = f.spinAt, L = -(f.muzzle[2] - sp[2]);
    B(b, 0.09, 0.1, 0.16, GM, 0, sp[1], 0.08); B(b, 0.07, 0.03, 0.1, PB, 0, sp[1] + 0.065, 0.07); C(b, 0.006, 0.006, 0.12, DK, 0, sp[1] + 0.1, 0.07, X, 8); for (const z of [0.03, 0.11]) B(b, 0.008, 0.04, 0.008, DK, 0, sp[1] + 0.085, z);      // motor housing, carry handle
    grip(b, PB, 0.1); B(b, 0.024, 0.07, 0.03, PB, 0, f.fore[1], f.fore[2]);      // grips
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; C(s, 0.008, 0.008, L, DK, Math.cos(t) * 0.024, Math.sin(t) * 0.024, -L / 2, X, 8); }
    for (const z of [-0.02, -L * 0.5, -L + 0.02]) C(s, 0.036, 0.036, 0.016, GM, 0, 0, z, X, 14); C(s, 0.012, 0.012, L, ST, 0, 0, -L / 2, X, 8);      // the six barrels, their clamps
    B(g.mag, 0.1, 0.08, 0.12, OD, f.magAt[0], f.magAt[1], f.magAt[2]); B(g.mag, 0.03, 0.02, 0.1, PB, f.magAt[0] + 0.06, f.magAt[1] + 0.03, f.magAt[2]); return g; },      // the ammo box, its feed
  scotch(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2], cy = f.cylAt;
    B(b, 0.04, 0.03, 0.2, PB, 0, y - 0.07, -0.04); grip(b); guard(b, -0.02); C(b, 0.026, 0.026, -mz - 0.15, DK, 0, y, (mz - 0.15) / 2, X, 16); C(b, 0.03, 0.03, 0.02, PB, 0, y, mz + 0.01, X, 16);      // frame, the fat barrel
    stock(b, y - 0.06, 0.08, 0.2); B(b, 0.024, 0.06, 0.03, PB, 0, y - 0.05, f.fore[2]);
    B(b, 0.02, 0.01, 0.04, PB, 0, f.sight[1] - 0.05, f.sight[2] + 0.02); for (const s of [-1, 1]) B(b, 0.003, 0.05, 0.004, PB, s * 0.012, f.sight[1] - 0.025, f.sight[2]); B(b, 0.027, 0.003, 0.004, PB, 0, f.sight[1] - 0.003, f.sight[2]);      // the ladder sight (open)
    C(g.act, 0.05, 0.05, 0.12, GM, cy[0], cy[1], cy[2], X, 18); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; C(g.act, 0.018, 0.018, 0.122, 0x101010, cy[0] + Math.cos(t) * 0.03, cy[1] + Math.sin(t) * 0.03, cy[2], X, 10); }
    loader(g.mag, cy, 0.03, 0.016); return g; },
  rpg(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    C(b, 0.04, 0.04, -mz - 0.1, DK, 0, y, (mz + 0.1) / 2 - 0.04, X, 18); C(b, 0.055, 0.035, 0.1, GM, 0, y, 0.2, X, 18); C(b, 0.05, 0.05, 0.14, PB, 0, y, mz * 0.45, X, 18);      // the tube, its flared rear, the wooden heat shield
    B(b, 0.05, 0.05, 0.12, PB, 0, y - 0.07, -0.02); grip(b); guard(b, -0.02); B(b, 0.024, 0.06, 0.03, PB, 0, y - 0.05, f.fore[2]); B(b, 0.05, 0.07, 0.014, PB, 0, y - 0.01, 0.26);      // frame, grips, shoulder pad
    B(b, 0.02, 0.01, 0.04, PB, 0, f.sight[1] - 0.05, f.sight[2] + 0.02); for (const s of [-1, 1]) B(b, 0.003, 0.05, 0.004, PB, s * 0.012, f.sight[1] - 0.025, f.sight[2]);      // the optic's post sight
    C(g.mag, 0.028, 0.028, 0.18, OD, 0, y, mz - 0.08, X, 14); C(g.mag, 0.002, 0.05, 0.12, 0x2f3a2a, 0, y, mz - 0.22, [-Math.PI / 2, 0, 0], 14); return g; },      // the rocket's warhead
  flamer(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.05, 0.05, 0.22, OD, 0, y - 0.01, -0.06); grip(b); guard(b, -0.02); C(b, 0.014, 0.018, -mz - 0.17, ST, 0, y, (mz - 0.17) / 2, X, 12); C(b, 0.024, 0.024, 0.06, DK, 0, y, mz + 0.03, X, 14);      // body, the wand, its shroud
    C(b, 0.004, 0.004, -mz - 0.2, RD, 0.018, y - 0.012, (mz - 0.2) / 2, X, 6); S(b, 0.006, 0xffa000, 0.018, y - 0.012, mz + 0.004);      // the pilot line and its flame
    B(b, 0.016, 0.05, 0.016, PB, 0, f.fore[1] - 0.02, f.fore[2]); B(b, 0.016, 0.014, 0.08, PB, 0, f.fore[1] + 0.004, f.fore[2]);      // the top handle
    B(b, 0.02, 0.012, 0.03, PB, 0, f.sight[1] - 0.04, f.sight[2] + 0.02); for (const s of [-1, 1]) B(b, 0.003, 0.03, 0.004, PB, s * 0.012, f.sight[1] - 0.02, f.sight[2]);      // a simple open sight
    C(g.mag, 0.03, 0.03, 0.16, RD, f.magAt[0], f.magAt[1], f.magAt[2], X, 16); C(g.mag, 0.012, 0.012, 0.02, ST, f.magAt[0], f.magAt[1] + 0.03, f.magAt[2] - 0.05, [0, 0, 0], 8); return g; },      // the fuel tank, its valve
  xbow(f) { const g = { body: [], mag: [], act: [], spin: [] }, b = g.body, y = f.muzzle[1], mz = f.muzzle[2];
    B(b, 0.03, 0.03, -mz + 0.05, PB, 0, y - 0.03, (mz + 0.05) / 2 + 0.02); B(b, 0.008, 0.004, -mz, GM, 0, y - 0.013, mz / 2); grip(b); guard(b, -0.02); stock(b, y - 0.04, 0.07, 0.22);      // the rail, its track, grip, stock
    for (const s of [-1, 1]) { B(b, 0.2, 0.012, 0.03, PB, s * 0.1, y - 0.02, mz + 0.06, [0, s * 0.35, 0]); C(b, 0.0015, 0.0015, 0.26, SV, s * 0.1, y - 0.016, mz + 0.18, [Math.PI / 2, s * 0.65, 0], 4); }      // the limbs, the string
    B(b, 0.04, 0.03, 0.04, PB, 0, y - 0.03, mz + 0.03); C(b, 0.008, 0.008, 0.04, DK, 0, y - 0.02, mz + 0.008, X, 8);      // the nose, its stirrup
    B(b, 0.02, 0.012, 0.04, PB, 0, f.sight[1] - 0.04, f.sight[2] + 0.02); for (const s of [-1, 1]) B(b, 0.003, 0.03, 0.004, PB, s * 0.012, f.sight[1] - 0.02, f.sight[2]);
    C(g.mag, 0.004, 0.004, 0.32, SV, f.magAt[0], f.magAt[1] - 0.06, f.magAt[2], X, 6); for (const s of [-1, 0, 1]) B(g.mag, 0.001, 0.012, 0.03, RD, s * 0.006, f.magAt[1] - 0.056, f.magAt[2] + 0.14); return g; },      // the bolt on the rail
};
// (a colour swapped on a piece already built: its vertex colours)
function recolour(geo, from, to) { const c = geo.attributes.color; if (!c) return; const a = new THREE.Color(from), t = new THREE.Color(to); for (let i = 0; i < c.count; i++) if (Math.abs(c.getX(i) - a.r) < 0.01 && Math.abs(c.getY(i) - a.g) < 0.01 && Math.abs(c.getZ(i) - a.b) < 0.01) c.setXYZ(i, t.r, t.g, t.b); }
// what the launcher fires when it's a real gun: a grenade
export function grenadeParts(p) { S(p, 0.034, OD, 0, 0, 0, [1, 1, 1.3]); C(p, 0.035, 0.035, 0.012, 0x1b1c1f, 0, 0, 0, X, 12); C(p, 0.02, 0.026, 0.02, 0xc0a040, 0, 0, -0.045, X, 10); }
