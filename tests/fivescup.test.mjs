// THE RONNIE CUP's final (docs/fives.md, thing 26), on an upright phone: a cup taken to its last tie, won: the cup itself's there and it's lifted (js/fives/prize.js, view.js
// lift) by whoever you were, a tap gets on with it (not one that was already going), then the score, then the bracket says so. Lost: nothing's lifted. One draw, no pictures,
// nothing left behind. SHOTS=dir keeps pictures
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const SHOTS = process.env.SHOTS || '';
export default async function () {
  const C = checker('fivescup'), b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a), till = (f, a, t = 45000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }).then(() => true, () => false);
  try {
    await startGame(p, { place: 'cage', mode: 'fives' }); await till(() => RS.director.fives && RS.director.fives.state === 'pick');
    // (a cup with two ties won, kept on the phone as a real one is)
    await F(async () => { const I = [...document.querySelectorAll('script[type=importmap]')].map(s => JSON.parse(s.textContent).imports).find(Boolean), k = Object.keys(I).find(x => /fives\/cup\.js/.test(x)), Cup = await import(I[k] || './js/fives/cup.js'); window.__final = () => { const c = Cup.newCup(RS.director.fives.sides[0].every(Boolean) ? RS.director.fives.sides[0] : ['ronnie', 'tommy', 'ben', 'joe', 'ian'], 'YOUR LOT', 7); Cup.played(c, 3, 0); Cup.played(c, 2, 1); Cup.save(c); return c.round; }; });
    // (so many seconds of the game's own, however slow the machine)
    const go = (s) => F((s) => { for (let t = 0; t < s; t += 1 / 30) RS.director.update(1 / 30); }, s), over = (win) => F((win) => { const f = RS.director.fives, m = f.match; m.half = 2; m.score = win ? [2, 1] : [0, 1]; m.phase = 'play'; m.shot = null; m.added = 0; m.clock = m.len + 1; m.ball.owner = f.me; }, win);
    for (const win of [true, false]) {
      C.ok((await F(() => __final())) === 2, 'not a final'); await F(() => { const f = RS.director.fives; f.act('cup'); f.act('cupgo'); }); C.ok(await till(() => RS.director.fives.state === 'match' && RS.director.fives.match.phase === 'play'), 'the final never started');
      await F(() => { const v = RS.director.fives.view; window.__lifts = []; const was = v.lift; v.lift = function (s) { __lifts.push(s); return was ? was.call(v, s) : undefined; }; window.__real = !!was; }); await over(win); await go(0.4); C.ok(await F(() => RS.director.fives.match.phase === 'full'), 'the final never ended');
      const s = await F(() => { const f = RS.director.fives, q = f.prize; return { on: f.lifting, lifts: __lifts, me: f.me, msg: document.querySelector('#fv .fv-msg').textContent, tri: q && q.geometry.index.count / 3 }; });
      if (!win) { C.ok(!s.on && !s.lifts.length && !/CUP/.test(s.msg), `lost, and: ${JSON.stringify(s)}`); await go(3.6); C.ok(await F(() => RS.director.fives.state === 'full'), 'no score after losing it'); continue; }
      C.ok(s.on && s.lifts.length === 1 && s.lifts[0] === s.me && s.me >= 0 && s.me < 5 && /THE RONNIE CUP!/.test(s.msg) && s.tri < 1200, `won, and: ${JSON.stringify(s)}`);
      await p.touchscreen.tap(195, 300); await sleep(150); C.ok(await F(() => RS.director.fives.state === 'match'), 'a tap that was already going, and it\'s gone by'); await go(4); await sleep(500); if (SHOTS) await p.screenshot({ path: `${SHOTS}/cup_lift.png` });
      if (await F(() => __real)) { const h = await F(() => { const f = RS.director.fives, q = f.prize, P = q.getWorldPosition(q.position.clone()), e = [0, 0, 0], v = f.viewCam(), n = P.clone(); n.y += 0.26; n.project(v); return { vis: q.visible, y: P.y, x: n.x, sy: n.y, z: n.z }; }); C.ok(h.vis && h.y > 1.5 && Math.abs(h.x) < 0.9 && Math.abs(h.sy) < 0.95 && h.z < 1, `the cup's not over their head and in the picture: ${JSON.stringify(h)}`); } else console.log('  (view.js has no lift yet)');
      C.ok(await F(() => RS.director.fives.state === 'match'), 'the score came up over it'); await p.touchscreen.tap(195, 300); C.ok(await till(() => RS.director.fives.state === 'full', null, 1500), 'a tap doesn\'t get on with it'); await sleep(300); { const t = await F(() => { const b = document.querySelector('#fv [data-a="cup"]'); if (b) b.click(); const e = document.querySelector('#fv .fv-scr'); return b ? '' : e.className + ' | ' + e.textContent.slice(0, 200) + ' | ' + RS.director.fives.state; }); C.ok(!t, 'no way on to the bracket: ' + t); } await sleep(200); { const t = await F(() => { const e = document.querySelector('#fv .fv-scr'), f = RS.director.fives; return [f.state, f.cup && f.cup.over, e.className, (e.querySelector('.nx') || {}).textContent]; }); C.ok(/YOU'VE WON THE RONNIE CUP/.test(t[3] || ''), `the bracket doesn't say so: ${JSON.stringify(t)}`); } if (SHOTS) await p.screenshot({ path: `${SHOTS}/cup_won.png` });
      await F(() => { RS.director.fives.act('cupback'); });
    }
    C.ok(await F(() => { const f = RS.director.fives, q = f.prize; f.endMatch(); return !q.parent; }), 'the cup\'s left in the place after'); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
