// LEFT WHILE IT'S STILL LOADING (2.31.477: a place is made in turns, so the page can be told to leave part-way): MAIN MENU
// asked for at different moments of a load, on one page, on a phone held upright. Each time: back at the title, nothing of
// the game left on the page or in memory, and the next game (and its shaders) comes up as usual. Then once with no workers.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { soloMenus, problems } from './lib/memsweep.mjs';
const AT = [['the build just begun', 'loading: place', 150], ['half-way through the build', 'loading: place', 4000], ['the food', 'loading: food', 0], ['the first frame', 'first: sent', 300]];
// (asked from out here: a wait inside the page works by a timer, and one set during a game goes with it, lifetime.js)
const until = async (p, f, ms = 120000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(100)) { const r = await p.evaluate(f).catch(() => null); if (r) return r; } return null; };
const title = (p) => until(p, () => { const s = document.querySelector('#start .screen.on'); return !!(s && ['title', 'players'].includes(s.dataset.s) && !window.RS && !document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on')); });
async function open(b, crew) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript((crew) => { if (!crew) sessionStorage.setItem('rs_nocrew', '1'); let s; const go = (v) => { const L = window.__leave; if (!L || v !== L[0]) return; window.__leave = null; setTimeout(() => { window.__left = { rs: !!window.RS, step: s }; console.log('LEFT ' + JSON.stringify(window.__left)); window.__gameExit('title'); }, L[1]); };
    Object.defineProperty(window, '__crashStep', { get: () => s, set(v) { s = v; go(v); } }); const mk = performance.mark.bind(performance); performance.mark = (n, ...a) => { go(n); return mk(n, ...a); }; }, crew);
  await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1500); return p;
}
export default async function () {
  const C = checker('leaveload');
  for (const crew of [true, false]) { const b = await launch();
    try { const p = await open(b, crew);
      let left = null; p.on('console', m => { if (/^LEFT /.test(m.text())) left = JSON.parse(m.text().slice(5)); });      // (the note on the page goes with the game)
      for (const [what, step, ms] of crew ? AT : AT.slice(1, 2)) { const say = `${what}${crew ? '' : ' (no workers)'}`;
        await p.evaluate((l) => { window.__left = null; window.__leave = l; }, [step, ms]); left = null;
        soloMenus(p, 'restaurant', 'roam').catch(() => {});
        const asked = await until(p, () => window.__left) || left; C.ok(asked, `${say}: the load never got there`); if (!asked) break;
        const t0 = Date.now(), back = await title(p); C.ok(back, `${say}: MAIN MENU never came back to the title (${JSON.stringify(asked)}; ${p.errors.slice(0, 3).join(' | ')})`); if (!back) break;
        const took = Date.now() - t0; await sleep(2500);
        const c = await p.context().newCDPSession(p).catch(() => null); if (c) { for (let i = 0; i < 3; i++) { await c.send('HeapProfiler.collectGarbage'); await sleep(250); } await c.detach(); }
        const r = await p.evaluate(() => ({ live: window.__life.stats().live, held: !!(window.__lastScene && window.__lastScene.deref()), ls: !!document.querySelector('#loadscreen.on') }));
        C.ok(!c || !r.held, `${say}: the game left is still held in memory`); C.ok(!r.live.listeners && !r.live.timers && !r.live.nodes, `${say}: its hooks are still on the page: ${JSON.stringify(r.live)}`); C.ok(!r.ls, `${say}: the loading screen's still up at the title`);
        console.log(`  leaveload ${say}: at "${asked.step}"${asked.rs ? ', the game made' : ''}, title ${took} ms later`); }
      // and a game after all that, with its shaders built ahead
      await soloMenus(p, 'restaurant', 'roam'); C.ok(await p.evaluate(() => RS.room.placeId) === 'restaurant', 'the game after them never came up');
      C.ok(await p.waitForFunction(() => window.__shaderWarm && window.RS, null, { timeout: 90000 }).then(() => true, () => false), 'the game after them never got its shaders built ahead (shaderwarm.js: the queue stuck)');
      const bad = problems(p); C.ok(!bad.length, bad.join(' | '));
    } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); } }
  return C.fails;
}
