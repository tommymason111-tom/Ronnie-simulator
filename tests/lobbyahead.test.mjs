// THE NEW LOBBY GIVES A GAME ITS HEAD START (js/menu.js castSoon, js/main.js castAhead), 390x844 with touch: the game it opens on, and the one
// picked in it after, each have whoever they can't start without asked for there and then, once; and everybody's files are here, the newest person's too
import { launch, newPage, checker, sleep, ROOT } from './lib/game.mjs'; import { everyone } from '../tools/hands/people.mjs'; import fs from 'fs'; import path from 'path';
export default async function () {
  const C = checker('lobbyahead'), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { window.__asked = []; let f = null; Object.defineProperty(window, '__castAhead', { configurable: true, get: () => f && ((m, pl) => { __asked.push(pl + ' ' + m); return f(m, pl); }), set: (v) => { f = v; } }); });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 60000 }); await p.waitForFunction(() => window.MenuCore && window.__castAhead, null, { timeout: 120000 }); await sleep(1500);
    const want = async (pl, m) => { const ok = await p.evaluate(([pl, m]) => { __asked.length = 0; return MenuCore.setPick(pl, m); }, [pl, m]); await sleep(300); return [ok, await p.evaluate(() => __asked.slice())]; };
    for (const [pl, m] of [['restaurant', 'date'], ['pub', 'snd'], ['garden', 'bbq']]) { const [ok, got] = await want(pl, m); C.ok(ok && got.length === 1 && got[0] === `${pl} ${m}`, `${pl} ${m} picked (${ok}): asked for ${JSON.stringify(got)}`); }
    const again = await want('garden', 'bbq'); C.ok(!again[1].length, `the same game picked again asked again: ${again[1]}`);
    const inn = await p.evaluate(async () => { const R = await import('./js/ragdoll.js'), Q = await import('./js/squad.js'), ids = Q.neededFor('bbq', 'garden', [], false).ids; for (let i = 0; i < 300 && !ids.every(x => R.modelIn(Q.squadUrl(x))); i++) await new Promise(r => setTimeout(r, 100)); return [ids, ids.filter(x => !R.modelIn(Q.squadUrl(x)))]; });
    C.ok(!inn[1].length, `not here half a minute later: ${inn[1]}`); console.log(`  the barbecue needs ${inn[0].join(', ') || 'nobody in particular'}`);
    for (const id of everyone()) for (const x of ['glbz', 'hands', 'prep']) { const f = path.join(ROOT, `assets/squad/${id}_rig.${x}`); C.ok(fs.existsSync(f) && await p.evaluate((n) => !!(window.SQUAD_V || {})[n], `${id}_rig.${x}`), `${id}_rig.${x} isn't there, or isn't in index.html's list`); }
    C.ok(everyone().includes('joe'), 'no Joe'); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
