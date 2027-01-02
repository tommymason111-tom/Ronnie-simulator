// DYLAN'S DINGERS, THE MENU (the owner, 2026-12-30: "a mod shop in gta where you can customise your car", and 2027-01-01: what's in it, and what's gone for now: full kits, the whole of PERFORMANCE, window tint, and
// all the bodywork and insides but these). All of it is this list: js/salad/locker.js draws whatever's in it, js/dingers/lines.js has what Dylan says about each. No page, no three.js in here.
//
// TO ADD A PART: a line in its list in js/dingers/parts.js, and nothing else (one with a shape of its own: tools/salad/mods.mjs and modpics.mjs too).
//   id: small letters and numbers, never changed once it's out (it's what's kept on people's phones and sent round a room). name: what's on its tile.
//   c: a colour, or two ('#7a263a,#8fd3f4'): a splash of it on the tile. Or pic: 'assets/...webp', a picture of it, or stick: a sticker. None of them: the line's own icon.
//   stats: { speed: 4, handling: -2 }   what it'd change, in hundredths of a bar: shown before it's fitted, and added on once it is. It's only what's SHOWN: js/salad/sim.js is never told
//   Picked, it's kept with that car, and the garage and the match ask for it: kitOf(car) -> { paint: 'claret', ... }, worked out by parts.js kitted().
// TO ADD A LINE: one in a tab's `lines`. icon: js/dingers/icons.js. view: where the camera goes (js/garage3d.js view). kind 'trail': that page's the boost trails, as they've always been; 'plate': the number plate's; 'body': a car with two bodies, which it's in.
//   also: a second thing about it, two buttons over the list ([what it's kept as, the two of them]): RESPRAY's SHINY and MATTE
//   made: only for a car that's been made for it (parts.js READY); without, it's for any of them. places: one line that's several things, each picked on its own ([what it's kept as, what it's called, the view])
// STANDARD is every line's first and nobody writes it down: it's the car as it came.
import { CAR, DRIVE, PULL, STEER } from '../salad/sim.js';
import { PAINTS, NEONS, SMOKES, INSIDES, RIMS, TYRES, SEATS, STEERING, SPOILERS, TOPPERS, FINISHES, HORN_PARTS, STICKS, PLATES, plateFor, READY, TRAIN, tidyPlate } from './parts.js';
import { NO_CAR, nm, whose, bodiesOf, carOf } from '../salad/garage.js';

const L = (id, name, view, parts = [], more = {}) => ({ id, name, view, icon: id, parts, ...more }), made = { made: true };
export const TABS = [
  { id: 'cosmetics', name: 'COSMETICS', view: 'whole', act: 'spray', lines: [L('paint', 'RESPRAY', 'side', PAINTS, { made: true, also: ['finish', FINISHES] }), L('stickers', 'STICKERS', 'front', STICKS, { made: true, std: 'NONE', places: [['stickers', 'ON TOP', 'bonnet'], ['stickers2', 'THE SIDES', 'side'], ['stickers3', 'THE BACK', 'back']] }),
    L('plate', 'NUMBER PLATE', 'back', Object.entries(PLATES).map(([id, t]) => ({ id, name: nm(id), plate: t })), { made: true, kind: 'plate' }), L('neon', 'NEON', 'under', NEONS, { std: 'NONE' }), L('trail', 'BOOST TRAIL', 'boost', [], { kind: 'trail' })] },
  { id: 'bodywork', name: 'BODYWORK', view: 'back', act: 'body', lines: [L('kit', 'FULL BODY KIT', 'whole', [], { kind: 'body', icon: 'bodywork' }), L('spoiler', 'SPOILER', 'back', SPOILERS, { made: true, std: 'NONE' }), L('topper', 'AERIAL', 'aerial', TOPPERS, made)] },
  { id: 'wheels', name: 'WHEELS', view: 'wheels', act: 'wheel', lines: [L('rims', 'RIMS', 'wheels', RIMS, made), L('tyres', 'TYRES', 'wheels', TYRES, made), L('smoke', 'TYRE SMOKE', 'back', SMOKES)] },
  { id: 'interior', name: 'INTERIOR', view: 'inside', act: 'inside', lines: [L('inside', 'COLOUR', 'inside', INSIDES, { ...made, icon: 'swatch' }), L('seats', 'SEATS', 'inside', SEATS, made), L('steering', 'STEERING WHEEL', 'inside', STEERING, made), L('horn', 'HORN', 'front', HORN_PARTS)] },
];
const keysOf = (l) => (l.places ? l.places.map(p => p[0]) : l.also ? [l.id, l.also[0]] : [l.id]), listOf = (l, k) => (l.also && l.also[0] === k ? l.also[1] : l.parts);
export const tabOf = (id) => TABS.find(t => t.id === id), lineOf = (id) => { for (const t of TABS) for (const l of t.lines) if (keysOf(l).includes(id)) return l; return null; }, homeOf = (id) => TABS.find(t => t.lines.some(l => keysOf(l).includes(id)));
// (has this car been made for it?)
export const can = (car, l) => !l.made || READY.includes(car) && !(TRAIN.has(car) && (l.id === 'rims' || l.id === 'tyres'));
// (and the lines there are for this car: FULL BODY KIT's only for one with two bodies, garage.js)
export const linesOf = (t, car) => t.lines.filter(l => l.kind !== 'body' || bodiesOf(car).length > 1);
export const STD = 'std', partsOf = (l) => [{ id: STD, name: l.std || 'STANDARD' }, ...l.parts];

// ---- what's fitted: each car's own, on the device. Anything in there that isn't on the list any more, or never was, is STANDARD. (a number plate somebody's typed is kept as it reads, with an = in front)
const KEY = 'rs_dingers', obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), all = () => { try { return obj(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return {}; } };
const typed = (l, v) => l.kind === 'plate' && typeof v === 'string' && v[0] === '=' && tidyPlate(v.slice(1)) === v.slice(1) && v.length > 1, okay = (l, v, k = l.id) => listOf(l, k).some(p => p.id === v) || typed(l, v);
// (one from anywhere, another player's too: only what's really on the list comes out)
export function tidyKit(k, car) { k = obj(k); const o = {}; for (const t of TABS) for (const l of t.lines) if (can(car, l)) for (const q of keysOf(l)) if (Object.hasOwn(k, q) && okay(l, k[q], q)) o[q] = k[q]; return o; }
export const kitOf = (car) => tidyKit(all()[car], car);
export const fitted = (car, id) => kitOf(car)[id] || STD;
export function fit(car, id, part) { const l = lineOf(id); if (!l || !can(car, l) || part !== STD && !okay(l, part, id)) return false; const D = all(), k = { ...kitOf(car) }; if (part === STD) delete k[id]; else k[id] = part; if (Object.keys(k).length) D[car] = k; else delete D[car]; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} return true; }
// the number plate that's on it, as it reads; and what it says on a line's row
export const plateOf = (car) => { const v = kitOf(car).plate; return !v ? plateFor(car, whose(car)) : v[0] === '=' ? v.slice(1) : PLATES[v]; };
export const says = (car, l) => { const k = kitOf(car); if (!can(car, l)) return NO_CAR.has(car) ? 'NO CAR TO PUT IT ON' : 'NOT ON THIS ONE YET'; if (l.kind === 'plate') return plateOf(car); if (l.kind === 'body') return carOf(car).name; const on = (l.also ? [l.id] : keysOf(l)).map(q => k[q]).filter(Boolean); return on.length > 1 ? on.length + ' ON' : on.length ? l.parts.find(p => p.id === on[0]).name : partsOf(l)[0].name; };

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
