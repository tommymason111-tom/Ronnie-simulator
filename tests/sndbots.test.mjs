// HOW THE BOTS MOVE AND FIGHT (js/sndbots.js), on the fake clock: a minute or so of a match left to them, in each of the two games.
// Before it (2.31.543) they stood inside each other 13 to 23% of the time, went from nothing to full speed in one picture
// 41 to 74 times a minute each, never crouched, and a whole side took one way. SB=snd,gungame PLACE=pub
import fs from 'fs';
import { startGame, newPage, launch, checker, everybodyDrawn } from './lib/game.mjs';
const PAGE = fs.readFileSync(new URL('../tools/shooters/page.js', import.meta.url), 'utf8');
export default async function () {
  const C = checker(), b = await launch(), place = process.env.PLACE || 'pub';
  try { for (const mode of (process.env.SB || 'snd,gungame').split(',')) { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    try { await startGame(p, { place, mode }); await p.evaluate(PAGE); await p.evaluate(() => S.ready()); await everybodyDrawn(p);
      // (and your own health says what it is: it read 150 all match, the number in the heart's picture changed instead of the one you see)
      { const n = await p.evaluate(() => { const s = RS.director.snd; S.live(); s.botsFrozen = true; s.mine().hp = 42; for (let i = 0; i < 10; i++) RS.sim(1 / 30); const t = document.querySelector('#sd-hp span > b').textContent; s.mine().hp = 150; s.botsFrozen = false; return t; }); C.ok(n === '42', `${mode}: 42 health left and the number says ${n}`); }
      await p.evaluate(() => S.measure(0));
      let R; for (let i = 0; i < 9; i++) R = await p.evaluate(() => S.measure(10));
      console.log(`  sndbots ${mode} (${place}): ${JSON.stringify(R).slice(0, 420)}`);
      C.ok(R.insideOthersPc < 6, `${mode}: stood inside each other ${R.insideOthersPc}% of the time`); C.ok(R.jerksPerMin < 15, `${mode}: ${R.jerksPerMin} dead starts and stops a minute each`); C.ok(R.stuckPc < 5, `${mode}: stuck ${R.stuckPc}% of the time`);
      C.ok(R.crouchPc > 0.5, `${mode}: nobody ever crouched (${R.crouchPc}%)`); C.ok(R.hitPc > 8 && R.hitPc < 45, `${mode}: ${R.hitPc}% of their shots hit`); C.ok(R.kills >= (mode === 'snd' ? 4 : 12), `${mode}: only ${R.kills} went down`);
      C.ok(!p.errors.length, `${mode}: ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await p.context().close(); } } } finally { await b.close(); }
  return C.fails;
}
