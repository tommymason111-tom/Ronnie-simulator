// 5 NIGHTS: PEOPLE TO PLAY IT (for the tests, and for a night played by itself: tools/nights). Each only does what a person could, a thing at a time, and only knows what they'd see or hear
import { HALL, KITCHEN, OBEN, HALF, BEN, FLIP, MASK, rng } from './sim.js';
export const HANDS = { film: { see: 0.8, tap: 0.35, react: 0.5, slip: 0, idle: 0.6, turn: 0.45 }, new: { see: 0.55, tap: 0.4, react: 0.75, slip: 0.05, idle: 1.3 }, good: { see: 0.3, tap: 0.2, react: 0.45, slip: 0.006, idle: 0.35 }, best: { see: 0.18, tap: 0.12, react: 0.3, slip: 0.001, idle: 0.05 } };
// a generator of how long the next bit takes them. The round: the tune, down, both gaps, a flash down the pub, and up again
export function* hands(s, kind, seed = 0) {
  if (kind === 'asleep') while (true) yield 1;
  if (kind === 'masked') { s.setMask(true); while (true) yield 1; }
  const H = HANDS[kind], R = rng(seed * 77 + 5), miss = () => R() < H.slip;
  // (the lights going: everything dropped, and the mask)
  const scared = function* () { yield H.react * (0.8 + R() * 0.5); if (s.cam) { s.setCam(false); yield FLIP; } if (!miss()) s.setMask(true); do { while (s.look_ && !s.over) yield 0.15; yield H.tap; } while (s.look_ && !s.over); s.setMask(false); yield MASK; };
  const hide = function* (till) { s.setMask(true); yield MASK; for (let n = 0; n < 40 && till() && !s.over && !s.look_; n++) yield 0.2; yield H.tap; if (s.look_) { yield* scared(); return; } s.setMask(false); yield MASK; };
  let seen = -9;
  while (true) {
    if (s.look_) { yield* scared(); continue; } if (s.golden === 'sat' && !s.cam) { yield H.react; if (!s.cam) { s.setMask(true); yield MASK + 0.4; s.setMask(false); yield MASK; } }
    // the two gaps
    for (const g of [0, 1]) { if (s.look_ || s.dead) break; if (H.turn) { s.want = g; yield H.turn; if (s.look_) break; } s.setGap(g, true); yield H.see; const w = s.gap(g); s.setGap(g, false); if (w >= 0 && !miss()) { yield H.tap; yield* hide(() => s.gap(g) >= 0); } yield H.tap * 0.5; }
    s.want = -1; if (s.look_) continue; if (H.turn) yield H.turn;
    // down the pub. Him: till he goes. (The golden one isn't to have a light on him: you don't see him without, so that's luck)
    if (!s.dead && s.batt > 0 && s.golden !== 'hall' && (kind !== 'best' || s.t - seen > 8 * s.P)) { seen = s.t;      // (the best don't waste the battery: a look every few seconds does)
      s.setTorch(true); yield 0.08 + H.see * 0.3; let n = 0; while (!s.look_ && s.pos[OBEN] === HALL && s.batt > 0 && n++ < 60 && !s.over && !miss()) { if (kind !== 'best') { s.setTorch(false); yield H.tap * 0.6; s.setTorch(true); } yield 0.12; } s.setTorch(false); yield H.tap * 0.5; }
    if (s.look_) continue;
    // the tune, if it's due
    if (s.wound < (s.night > 4 ? 0.75 : 0.6)) { s.setCam(true); yield FLIP + 0.03; s.look(KITCHEN); yield H.tap; s.wind(true); const most = kind === 'new' ? 4 : 2.6; for (let t = 0; t < most && s.wound < 0.99 && s.cam && !s.over; t += 0.1) yield 0.1; s.wind(false); s.setCam(false); yield FLIP * 0.2; } else yield H.idle * (0.6 + R() * 0.8);
  } }
// a whole night, played
export function play(s, kind, seed = 0, dt = 1 / 30) { const g = hands(s, kind, seed); let w = 0; while (!s.over) { w -= dt; let n = 0; while (w <= 0 && n++ < 40) { const q = g.next(); w += q.done ? 1 : Math.max(0.01, q.value); } s.step(dt); s.ev.length = 0; } return s; }
void HALF; void BEN;
