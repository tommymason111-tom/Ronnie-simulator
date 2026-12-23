// SEARCH AND DESTROY: the guns' names, picture words and one-line notes, and the launcher's grenade. (The guns themselves
// are js/weapons. Plain made-up names, no makes or models.)
import { part, cyl, sph } from './geo.js';

const C = (ps, rt, rb, h, c, x, y, z, r, seg = 14) => ps.push(part(cyl(rt, rb, h, seg), c, [x, y, z], r || [0, 0, 0]));
const S = (ps, rad, c, x, y, z, scl) => ps.push(part(sph(rad, 10, 7), c, [x, y, z], [0, 0, 0], scl || [1, 1, 1]));
const X = [Math.PI / 2, 0, 0], OD = 0x4b5320;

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

// what the launcher fires when it's a real gun: a grenade
export function grenadeParts(p) { S(p, 0.034, OD, 0, 0, 0, [1, 1, 1.3]); C(p, 0.035, 0.035, 0.012, 0x1b1c1f, 0, 0, 0, X, 12); C(p, 0.02, 0.026, 0.02, 0xc0a040, 0, 0, -0.045, X, 10); }
