// 5 NIGHTS: PEOPLE TO PLAY IT (for the tests, and for a night played by itself: tools/nights). Each only does what a person could: one thing at a time, a turn of the head between the two sides,
// a moment to see what's there. They know what you'd see or hear, never what's in the sim's head.
import { RON, LEW, AID, BEN, STAGE, GENTS, CELLAR, BAR, rng, FLIP } from './sim.js';
// turn: a look from one side to the other; see: to take in what a light shows; tap: between two presses; idle: what's left before going round again
export const HANDS = { new: { turn: 0.9, see: 0.7, tap: 0.4, idle: 3.2, slip: 0.1, flick: 9 }, good: { turn: 0.5, see: 0.3, tap: 0.2, idle: 1.0, slip: 0.01, flick: 5.5 }, best: { turn: 0.3, see: 0.2, tap: 0.13, idle: 0.1, slip: 0.002, flick: 4.2 } };
// one person's night, a thing at a time: a generator of how long the next bit takes them
export function* hands(s, kind, seed = 0) {
  if (kind === 'asleep') { while (true) yield 1; } if (kind === 'doorshut') { s.setDoor(0, true); yield 0.3; s.setDoor(1, true); while (true) yield 1; }
  const H = HANDS[kind], R = rng(seed * 77 + 5); let side = 0; const face = function* (k) { if (side !== k) { side = k; yield H.turn; } }, miss = () => R() < H.slip;
  let n = 0, heard = s.steps, curtain = 0, last = s.t, t0 = s.t; const quiet = () => s.hour < 2 && s.night === 1 || s.lv[LEW] + s.lv[AID] + s.lv[BEN] === 0, here = [false, false];      // (here: somebody was stood at it, last time it was lit)
  // one door: lit for a moment, and shut or opened by what's there
  const door = function* (k) { yield* face(k); s.setLight(k, true); yield H.see; const who = s.atDoor(k) >= 0 && (here[k] || !miss());      /* (a slip: looked straight past him) */ here[k] = who; if (who !== s.door[k]) { s.setDoor(k, who); yield H.tap; } s.setLight(k, false); };
  // the curtain; and if he's gone: the left door down, and a look along the bar to bring him now, not in his own time
  const ben = function* () { const held = kind !== 'new' && !s.door[1] && (s.hour >= 2 || s.night > 3) && s.lv[RON] > 0; if (held) { yield* face(1); s.setDoor(1, true); yield H.tap; } s.setCam(true); yield FLIP + 0.05; s.look(CELLAR); yield H.see; const gone = s.stage === 3; if (held) s.look(GENTS); yield H.tap * 0.5; s.setCam(false); yield FLIP * 0.6; if (held && !here[1]) { s.setDoor(1, false); yield H.tap; }
    if (gone) { const was = s.bangs; yield* face(0); s.setDoor(0, true); yield H.tap; if (kind !== 'new') { if (held) { yield* face(1); s.setDoor(1, true); yield H.tap; } s.setCam(true); yield FLIP + 0.05; s.look(BAR); yield H.see; if (held) s.look(GENTS); s.setCam(false); yield FLIP; if (held && !here[1]) { s.setDoor(1, false); } } for (let i = 0; i < 90 && s.bangs === was && !s.over; i++) yield 0.25; yield* door(0); } };
  while (true) {
    if (quiet()) { yield 1; continue; }
    // (somebody's been heard moving, or it's a while since a look: both doors)
    if (s.steps !== heard || s.t - last > (kind === 'new' ? 7 : 15) || (here[0] || here[1]) && s.t - last > 6) { yield 0.15 + R() * H.idle * 0.3; heard = s.steps; last = s.t; yield* door(0); yield* door(1); }
    // a flick of the cameras, which keeps the runner behind his curtain; every so often a proper look at it
    else if (s.t - t0 > H.flick * s.P.roll * (s.lv[BEN] > 9 ? 0.55 : 1)) { t0 = s.t; if (++n % (s.lv[BEN] > 9 ? 5 : 3) === 0) yield* ben(); else { s.setCam(true); yield FLIP + 0.05; s.look(kind === 'new' ? STAGE : GENTS); yield H.see; s.setCam(false); yield FLIP * 0.6; } } else yield 0.1 + H.idle * 0.15; } }
// a whole night, played
export function play(s, kind, seed = 0, dt = 1 / 30) { const g = hands(s, kind, seed); let w = 0; while (!s.over) { w -= dt; let n = 0; while (w <= 0 && n++ < 40) { const q = g.next(); w += q.done ? 1 : Math.max(0.01, q.value); } s.step(dt); s.ev.length = 0; } return s; }
