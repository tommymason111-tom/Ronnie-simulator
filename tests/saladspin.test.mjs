// ROCKET LEAGUE: SLIDE IN THE AIR (js/salad/spin.js), in Node, no page: every length of jump, every moment it could be pressed and every length of press. The owner, 2026-12-27: "the slide mid air should
// be slowly to spin your car round". 1. it's never quicker than it's meant to be (a turn took 0.4 to 0.6 s before); 2. off a proper jump it gets right round, once for a tap; held on a big one, more than
// once; 3. off a little hop it leans and comes back; 4. it's always down on its wheels, whatever was pressed.
import { Match } from '../js/salad/sim.js';
import { spin, spinner, SPIN, FAST } from '../js/salad/spin.js';
import { checker } from './lib/game.mjs';
export default async function () {
  const C = checker('saladspin'), TURN = Math.PI * 2, bad = []; let n = 0, worst = 1, quick = 0;
  const go = (jump, two, at, hold, stick = 0) => {
    const m = new Match({ seed: 1, sides: [['ronnie'], ['tommy']], opts: {} }); for (let i = 0; i < 400 && m.phase !== 'play'; i++) m.step(); const c = m.cars.find(Boolean); m.cars.forEach((q, i) => { if (q && q !== c) m.cars[i] = null; }); Object.assign(m.ball, { x: -30, z: -30 }); Object.assign(c, { x: 5, y: 0.17, z: 20, vx: 0, vz: -8 });
    const S = spinner(), st = (o) => { const I = { x: stick, y: 0, gas: 1, boost: 0, jump: 0, slide: 0, spin: 0, ...o }; spin(S, I, c, m.g, { stick: true }); m.step(new Map([[c.slot, I]])); }; for (let i = 0; i < 10; i++) st({ x: 0 }); let was = 0, tot = 0, top = 0, far = 0, up = 0, air = 0;
    for (let i = 0; i < 260 && !up; i++) { st({ jump: i < jump || (two && i > jump + 6 && i < jump + 10) ? 1 : 0, slide: i >= at && i < at + hold ? 1 : 0, x: i >= at ? stick : 0 }); const a = Math.atan2(c.r[1], c.u[1]), d = Math.atan2(Math.sin(a - was), Math.cos(a - was)); was = a; tot += d; top = Math.max(top, c.on || !S.sp ? 0 : Math.abs(d) * 60); far = Math.max(far, Math.abs(tot)); if (!c.on) air++; else if (air > 4) up = c.u[1]; }
    n++; worst = Math.min(worst, up); quick = Math.max(quick, top); if (!(up > 0.95)) bad.push(`jump ${jump}${two ? ' twice' : ''}, slide at ${at} for ${hold}, stick ${stick}: lands ${up.toFixed(2)}`); return { round: tot / TURN, far: far / TURN, top, air: air / 60 };
  };
  for (const [jump, two] of [[1, 0], [3, 0], [7, 0], [12, 0], [12, 1]]) for (let at = 2; at < 130; at += 3) for (const hold of [3, 14, 40, 200]) for (const stick of [0, -1]) go(jump, two, at, hold, stick);
  C.ok(!bad.length, `${bad.length} of ${n} landings not on its wheels: ${bad.slice(0, 5).join(' | ')}`); C.ok(quick < FAST + 0.6, `the quickest it ever turned: ${quick.toFixed(1)} rad/s`);
  const tap = go(12, 0, 14, 4), two = go(12, 1, 26, 4), held = go(12, 1, 26, 200), hop = go(1, 0, 6, 200), left = go(12, 1, 26, 4, -1), P = (o) => `${o.round.toFixed(2)} round, ${o.top.toFixed(1)} rad/s, ${o.air.toFixed(2)} s up`;
  C.ok(Math.abs(Math.abs(tap.round) - 1) < 0.06 && tap.top < FAST + 0.4, `a tap off a jump: ${P(tap)}`); C.ok(Math.abs(Math.abs(two.round) - 1) < 0.06 && two.top < SPIN + 0.6, `a tap off a double jump: ${P(two)}`); C.ok(Math.abs(held.round) > 0.95, `held on a double jump: ${P(held)}`);
  C.ok(Math.abs(hop.round) < 0.05 && hop.far > 0.1, `held off a hop: ${P(hop)}, as far as ${hop.far.toFixed(2)}`); C.ok(Math.sign(left.round) === -Math.sign(two.round), 'the stick to a side didn\'t pick which way');
  console.log(`  ${n} jumps, the worst landing ${worst.toFixed(3)} upright, the quickest turn ${quick.toFixed(1)} rad/s. A jump: ${P(tap)}. A double: ${P(two)}. Held: ${P(held)}. A hop: as far as ${hop.far.toFixed(2)}`); return C.fails;
}
