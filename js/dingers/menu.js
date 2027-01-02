// DYLAN'S DINGERS, THE MENU (the owner, 2026-12-30: "a mod shop in gta where you can customise your car, don't add the customisations yet but I will do that later. Add the menu for this though").
// All of it is this list: js/salad/locker.js draws whatever's in it, js/dingers/lines.js has what Dylan says about each. No page, no three.js in here.
//
// TO ADD A PART: a line in that line's `parts`, and nothing else:
//     { id: 'claret', name: 'CLARET', c: '#7a263a' }
//   id: small letters and numbers, never changed once it's out (it's what's kept on people's phones). name: what's on its tile.
//   c: a colour, or two ('#7a263a,#8fd3f4'): a splash of it on the tile. Or pic: 'assets/...webp', a picture of it. Neither: the line's own icon.
//   stats: { speed: 4, handling: -2 }   what it'd change, in hundredths of a bar: shown on the stats before it's fitted (blue: better, red: worse), and added on once it is. It's only what's SHOWN: js/salad/sim.js is never told
//   Picked, it's kept with that car, and the garage and the match can ask for it: kitOf(car) -> { paint: 'claret', ... }.
// TO ADD A LINE: one in a tab's `lines`. icon: js/dingers/icons.js. view: where the camera goes (js/garage3d.js view). kind 'trail': that page's the boost trails, as they've always been.
// STANDARD is every line's first and nobody writes it down: it's the car as it came.
import { CAR, DRIVE, PULL, STEER } from '../salad/sim.js';

const L = (id, name, view, icon = id, more = {}) => ({ id, name, view, icon, parts: [], ...more });
export const TABS = [
  { id: 'builds', name: 'BUILDS', full: 'DYLAN\'S BUILDS', view: 'whole', act: 'builds', lines: [L('kit', 'FULL KITS', 'whole', 'kit', { sub: 'The look and the go, all in one' })] },
  { id: 'cosmetics', name: 'COSMETICS', view: 'whole', act: 'spray', lines: [L('paint', 'RESPRAY', 'side'), L('stickers', 'STICKERS', 'side'), L('plate', 'NUMBER PLATE', 'back'), L('neon', 'NEON', 'under'), L('tint', 'WINDOW TINT', 'side'), L('trail', 'BOOST TRAIL', 'boost', 'trail', { kind: 'trail' })] },
  { id: 'bodywork', name: 'BODYWORK', view: 'front', act: 'body', lines: [L('fbump', 'FRONT BUMPER', 'front'), L('rbump', 'BACK BUMPER', 'back'), L('bonnet', 'BONNET', 'bonnet'), L('skirts', 'SKIRTS', 'side'), L('spoiler', 'SPOILER', 'back'), L('roof', 'ROOF', 'roof'), L('exhaust', 'EXHAUST', 'back')] },
  { id: 'performance', name: 'PERFORMANCE', view: 'bonnet', act: 'engine', lines: [L('engine', 'ENGINE', 'bonnet'), L('gearbox', 'GEARBOX', 'under'), L('brakes', 'BRAKES', 'wheels'), L('suspension', 'SUSPENSION', 'wheels'), L('turbo', 'TURBO', 'bonnet'), L('boost', 'BOOST', 'boost')] },
  { id: 'wheels', name: 'WHEELS', view: 'wheels', act: 'wheel', lines: [L('rims', 'RIMS', 'wheels'), L('tyres', 'TYRES', 'wheels'), L('smoke', 'TYRE SMOKE', 'back')] },
  { id: 'interior', name: 'INTERIOR', view: 'inside', act: 'inside', lines: [L('seats', 'SEATS', 'inside'), L('steering', 'STEERING WHEEL', 'inside'), L('dash', 'DASHBOARD', 'inside'), L('stereo', 'STEREO', 'inside'), L('horn', 'HORN', 'front')] },
];
export const tabOf = (id) => TABS.find(t => t.id === id), lineOf = (id) => { for (const t of TABS) for (const l of t.lines) if (l.id === id) return l; return null; }, homeOf = (id) => TABS.find(t => t.lines.some(l => l.id === id));
export const STD = 'std', partsOf = (l) => [{ id: STD, name: 'STANDARD' }, ...l.parts];

// ---- what's fitted: each car's own, on the device. Anything in there that isn't on the list any more, or never was, is STANDARD
const KEY = 'rs_dingers', obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return obj(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
export function kitOf(car) { const k = obj(all()[car]), o = {}; for (const t of TABS) for (const l of t.lines) if (Object.hasOwn(k, l.id) && l.parts.some(p => p.id === k[l.id])) o[l.id] = k[l.id]; return o; }
export const fitted = (car, id) => kitOf(car)[id] || STD;
export function fit(car, id, part) { const l = lineOf(id); if (!l || !partsOf(l).some(p => p.id === part)) return false; const D = all(), k = { ...kitOf(car) }; if (part === STD) delete k[id]; else k[id] = part; if (Object.keys(k).length) D[car] = k; else delete D[car]; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} return true; }

// ---- THE STATS: what the car really does, out of the numbers it's really driven with (js/salad/sim.js). There's one set of those, so there's one set of these: every car's. Each is where it comes between a bad one and a very good one
const at = (v, bad, good) => Math.max(0.04, Math.min(1, (v - bad) / (good - bad))), pull = (v) => PULL[1] + (PULL[3] - PULL[1]) * Math.min(1, v / PULL[2]);
const flat = (v) => { let t = 0; for (let s = 0; s < v; s += 0.1) t += 0.1 / (16 * pull(s)); return t; };      // (seconds to there from a standstill, foot down: the engine's 16 m/s², less of it the quicker you're going)
export const STATS = [
  { id: 'speed', name: 'SPEED', v: at(DRIVE.TOP, 0, 30), say: `${Math.round(DRIVE.TOP * 2.237)} miles an hour flat out` },
  { id: 'acceleration', name: 'ACCELERATION', v: at(flat(13.4), 6, 0.6), say: `nought to thirty in ${flat(13.4).toFixed(1)} seconds` },
  { id: 'handling', name: 'HANDLING', v: at(CAR.LZ * 1.41 / Math.tan(STEER[1]), 7, 0.5), say: `turns round in ${(CAR.LZ * 2.82 / Math.tan(STEER[1])).toFixed(1)} metres` },
  { id: 'boost', name: 'BOOST', v: at(100 / DRIVE.BURN, 0, 4.6), say: `${Math.round(100 / DRIVE.BURN)} seconds in a full tank` },
  { id: 'strength', name: 'STRENGTH', v: at(DRIVE.SUP, 4, 30), say: `a write-off if it's hit at ${Math.round(DRIVE.SUP * 2.237)}` },
];
const cut = (v) => Math.max(0.04, Math.min(1, v)), sum = (kit, k) => { let n = 0; for (const [id, p] of Object.entries(kit)) { const l = lineOf(id), q = l && l.parts.find(x => x.id === p); n += (q && q.stats && +q.stats[k]) || 0; } return n / 100; };
// this car's five and its rating out of 100. see: { line: part } being looked at and not fitted. v: as it is, n: as it'd be
export function stats(car, see = null) { const has = kitOf(car), to = { ...has, ...see }, S = STATS.map(s => ({ ...s, v: cut(s.v + sum(has, s.id)), n: cut(s.v + sum(to, s.id)) })), mean = (k) => Math.round(S.reduce((a, s) => a + s[k], 0) / S.length * 100); return { S, v: mean('v'), n: mean('n') }; }
// does anything on the list change how a car goes? Not yet: they all drive the same, and the menu says so
export const level = () => !TABS.some(t => t.lines.some(l => l.parts.some(p => p.stats)));
