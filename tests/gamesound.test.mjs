// SOUND IN THE GAME (2.31.258; the owner's iPhone heard the menu but nothing at all in the game), on an upright phone with
// an iPhone's rules for sound copied in: a sound context starts 'suspended' unless made in a tap, and only a tap (touchend,
// pointerup, click, a key) can start it the first time.
//   - the opening screen: dragging food to Ronnie, with no tap at all, starts the tune, inside that first touch
//   - menus: the title tune starts with the first tap and keeps playing through PLAY, the pickers and the loading screen,
//     and fades out as the game starts; one sound context for the whole page (the menu's clicks don't make their own)
//   - in the game, after a tap: the context is running, the master and effects volumes are up, and an effect really plays
//     (its sources are started on the game's context)
//   - and it all comes back after: an 'interrupted' context (a call, Siri), pagehide/pageshow (the back-forward cache), a
//     pagehide with no pageshow after it, the page hidden and shown again, the context closed, and its clock stopped dead
//   - multiplayer, host and guest: the tune plays in the lobby and through START's loading screen
//   - back to the menu (a new page): the tune again from the first tap
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { hostRoom, joinRoom, readyUp, pickGame } from './lib/room.mjs';

// an iPhone's rules, and a count of every sound started on each context
const IOS = () => {
  const AC = window.AudioContext; let tap = 0, active = false; window.__acs = [];
  for (const t of ['touchend', 'pointerup', 'click', 'keydown', 'mouseup']) window.addEventListener(t, (e) => { if (!e.isTrusted) return; tap++; active = true; setTimeout(() => tap--, 0); }, { capture: true });
  const UA = { get hasBeenActive() { return active; }, get isActive() { return tap > 0; } };      // (headless Chromium says the page was tapped before it was)
  Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => UA });
  const resume0 = AC.prototype.resume;
  AC.prototype.resume = function () { if (!tap && !this.__ok) return new Promise(() => {}); this.__ok = true; delete this.state; return resume0.call(this); };      // (no tap, never started: it waits for ever)
  class IOSAC extends AC { constructor(...a) { super(...a); this.__starts = 0; this.__id = window.__acs.push(this); if (tap) this.__ok = true; else this.suspend(); } }
  window.AudioContext = window.webkitAudioContext = IOSAC;
  for (const N of [AudioScheduledSourceNode, AudioBufferSourceNode]) { const st = N.prototype.start; N.prototype.start = function (...a) { if (this.context.__id) this.context.__starts++; return st.apply(this, a); }; }      // (a recording's source has its own start)
};

export default async function () {
  const C = checker('gamesound'), b = await launch();
  const A = 'import("./js/audio.js")';
  const tapAt = (p, x, y) => Promise.race([p.touchscreen.tap(x, y), sleep(20000)]);
  const tapSel = async (p, sel) => { const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? [q.x + q.width / 2, q.y + q.height / 2] : null; }, sel); if (r) await tapAt(p, r[0], r[1]); return !!r; };
  const tune = (p) => p.evaluate(`${A}.then(A => A.titleOn())`);
  const waitTune = async (p, want, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await tune(p) === want) return true; await sleep(400); } return false; };
  // the game's sound right now, and whether an effect played on it
  const hear = (p) => p.evaluate(async () => { const M = await import('./js/audio.js'); await new Promise(r => setTimeout(r, 400)); const c = M.audioCtx(), g = M.mixGains(), n0 = c ? c.__starts : 0;
    M.sfx('pickup'); const n1 = c ? c.__starts : 0;
    return { state: c && c.state, master: +(g.master || 0).toFixed(2), fx: +(g.fx || 0).toFixed(2), played: n1 > n0, live: window.__acs.filter(x => x.state !== 'closed').length, rebuilt: M.soundState().rebuilt }; });
  // (on the loading screen, nothing gets built: the menu's last step before the build throws. The loaded test machine
  // runs out of memory building a full place, and it's the menus and the loading screen being tested here)
  const hold = (q) => q.evaluate(() => { const h = window.ronnieHero; if (h) h.stop = () => { throw new Error('gamesound: held on the loading screen'); }; return !!h; });
  const errs = (q) => q.errors.filter(e => !/gamesound: held/.test(e));
  const fine = (r) => r.state === 'running' && r.master > 0.05 && r.fx > 0.05 && r.played;
  const waitFine = async (p, ms = 6000) => { let r; const t0 = Date.now(); do { r = await hear(p); if (fine(r)) return r; await sleep(500); } while (Date.now() - t0 < ms); return r; };
  try {
    // ---- THE OPENING SCREEN, only ever dragging food to Ronnie (no tap on anything): the very first touch starts the sound itself,
    // while it's still that touch (an iPhone allows nothing later: with audio.js fetched after it, the menus stayed silent)
    { const q = await newPage(b, { width: 390, height: 844, mobile: true }); await q.addInitScript(IOS); await q.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' }); await q.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu && window.ronnieHero), null, { timeout: 120000, polling: 500 }); await sleep(1500);
      await q.evaluate(() => { window.__inTouch = null; addEventListener('touchend', () => { window.__inTouch = window.__acs.length && window.__acs[0].__ok ? 1 : 0; }); });      // (after menu.js's own, in the same touch)
      const cdp = await q.context().newCDPSession(q), at = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await at('touchStart', 80, 560); for (let i = 1; i <= 8; i++) await at('touchMove', 80 + i * 14, 560 - i * 12); await at('touchEnd');
      C.ok(await waitTune(q, true, 15000), "the title tune didn't start from dragging food"); C.ok(await q.evaluate(() => window.__inTouch === 1), "the sound wasn't started inside the first touch: an iPhone would stay silent"); await q.context().close(); }
    // ---- SOLO: the menus by finger into the pub, then everything that could stop the sound
    let p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(IOS);
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 420000, polling: 1000 }); await sleep(1500);
    C.ok(await p.evaluate(() => window.__acs.length === 0), 'a sound context was made before any tap');
    await tapAt(p, 195, 560);      // (Ronnie's face)
    C.ok(await waitTune(p, true), "the title tune didn't start after the first tap");
    await tapSel(p, '.playbtn'); await sleep(1200);
    C.ok(await tune(p), 'the title tune stopped when PLAY was pressed');
    await p.waitForFunction(() => window.LobbyUI && LobbyUI.state.pg === 'home', null, { timeout: 60000, polling: 300 }).catch(() => {}); await sleep(600);      // (into the new lobby, js/lobbyui.js)
    C.ok(await tapSel(p, '[data-a="tab:games"]'), 'no GAMES button in the lobby'); await sleep(800); await tapSel(p, '[data-a="tab:home"]'); await sleep(800);
    const menu = await p.evaluate(() => ({ screen: document.querySelector('#start .screen.on').dataset.s, live: window.__acs.filter(x => x.state !== 'closed').length, made: window.__acs.length }));
    C.ok(menu.live === 1, `the menus run ${menu.live} sound contexts at once (${menu.made} made): one is all an iPhone should have`);
    C.ok(await tune(p), `the title tune stopped in the menus (${menu.screen})`);
    await hold(p); C.ok(await tapSel(p, '#lob .play'), 'no PLAY in the lobby'); await sleep(2000);
    const ls = await p.evaluate(() => !!document.querySelector('#loadscreen.on'));
    C.ok(ls && await tune(p), `the title tune stopped on the loading screen (loading: ${ls})`);
    C.ok(!errs(p).length, 'menus: page errors: ' + errs(p).slice(0, 3).join(' | '));
    await p.context().close();
    // into a game: the light test grid (the menus above are the same for every place). A fresh page: no tap yet, so its
    // sound starts suspended, as on an iPhone
    p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(IOS);
    await p.goto('http://game.local/index.html?go=1&place=grid&mode=roam', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 600000, polling: 1000 });
    await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000, polling: 1000 }).catch(() => {}); await sleep(1000);
    await tapAt(p, 12, 430);      // (a first tap on the PLAY poster's background: the tune starts, as it would have in the menus)
    C.ok(await waitTune(p, true), "the title tune didn't play over the PLAY poster");
    await tapSel(p, '#play-flat'); await sleep(2500);
    C.ok(!(await tune(p)), "the title tune didn't fade out when the game started");
    await tapAt(p, 195, 330); await sleep(600);
    let r = await waitFine(p);
    C.ok(fine(r), `no sound in the game after a tap: ${JSON.stringify(r)}`);
    C.ok(r.live === 1, `the game runs ${r.live} sound contexts at once`);
    // an iPhone 'interrupts' it (a call, Siri, another app's sound)
    await p.evaluate(async () => { const c = (await import('./js/audio.js')).audioCtx(); await c.suspend(); Object.defineProperty(c, 'state', { configurable: true, get: () => 'interrupted' }); c.dispatchEvent(new Event('statechange')); });
    await tapAt(p, 195, 330); r = await waitFine(p);
    C.ok(fine(r), `no sound after an interruption and a tap: ${JSON.stringify(r)}`);
    // the back-forward cache: pagehide, then pageshow
    await p.evaluate(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); });
    const off = await p.evaluate(`${A}.then(A => A.audioCtx().state)`);
    await p.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); r = await waitFine(p);
    C.ok(off !== 'running' && fine(r), `pagehide/pageshow: sound ${off} while away, then ${JSON.stringify(r)}`);
    // a pagehide with nothing after it (the page never really left): the next tap brings it back
    await p.evaluate(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); }); await sleep(300);
    await tapAt(p, 195, 330); r = await waitFine(p);
    C.ok(fine(r), `stuck after a pagehide with no pageshow, even after a tap: ${JSON.stringify(r)}`);
    // the page hidden (switching app, locking the phone) and back: the game pauses itself; RESUME, and it's all there
    const vis = (h) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await vis(true); await sleep(500);
    const hid = await p.evaluate(`${A}.then(A => A.audioCtx().state)`);
    await vis(false); await sleep(800);
    await tapSel(p, '#pause-resume'); r = await waitFine(p);
    C.ok(hid === 'suspended' && fine(r), `hidden and back: sound ${hid} while hidden, then ${JSON.stringify(r)}`);
    // the context closed under it: a new one, wired up the same
    await p.evaluate(async () => { await (await import('./js/audio.js')).audioCtx().close(); });
    await tapAt(p, 195, 330); r = await waitFine(p);
    C.ok(fine(r) && r.rebuilt >= 1 && r.live === 1, `no sound after the context closed: ${JSON.stringify(r)}`);
    // 'running' but its clock stopped dead (the sound system lost under it): replaced within a few seconds
    await p.evaluate(async () => { const c = (await import('./js/audio.js')).audioCtx(), t = c.currentTime; Object.defineProperty(c, 'currentTime', { configurable: true, get: () => t }); });
    let st = null; for (let k = 0; k < 30 && !(st && st.rebuilt >= 2); k++) { await sleep(700); st = await p.evaluate(`${A}.then(A => A.soundState())`); }
    await tapAt(p, 195, 330); r = await waitFine(p);
    C.ok(fine(r) && r.rebuilt >= 2, `a stopped clock wasn't replaced: ${JSON.stringify(r)}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    // back to the menu (a new page): the tune again from the first tap
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 420000, polling: 1000 }); await sleep(1500);
    await tapAt(p, 195, 560);
    C.ok(await waitTune(p, true), "back on the menu, the title tune didn't start again");
    await p.context().close();

    // ---- MULTIPLAYER: host and guest in the lobby, then START's loading screen
    const host = await startRoomHost(), relay = '?relay=' + encodeURIComponent(host.url);
    try {
      const H = await newPage(b, { width: 390, height: 844, mobile: true }), G = await newPage(b, { width: 390, height: 844, mobile: true });
      for (const q of [H, G]) { await q.addInitScript(IOS); await q.goto('http://game.local/index.html' + relay, { timeout: 180000, waitUntil: 'domcontentloaded' }); await q.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 420000, polling: 1000 }); await sleep(800); await tapAt(q, 195, 560); }
      const code = await hostRoom(H, 'Hosty', 'ben'); await joinRoom(G, code, 'Guesty', 'dylan');
      for (const [q, n] of [[H, 'host'], [G, 'guest']]) C.ok(await waitTune(q, true), `multiplayer: the ${n}'s title tune isn't playing in the lobby`);
      // START: both on the loading screen (held there), the tune still playing
      await hold(H); await hold(G); await readyUp(G); await sleep(500); await pickGame(H, 'pub', 'roam');
      for (const [q, n] of [[H, 'host'], [G, 'guest']]) {
        await q.waitForFunction(() => !!document.querySelector('#loadscreen.on'), null, { timeout: 30000, polling: 300 }).catch(() => {}); await sleep(1500);
        const s = await q.evaluate(() => ({ ls: !!document.querySelector('#loadscreen.on'), live: (window.__acs || []).filter(x => x.state !== 'closed').length }));
        C.ok(s.ls && await tune(q), `multiplayer: the ${n}'s title tune stopped at START (loading: ${s.ls})`);
        C.ok(s.live <= 1, `multiplayer: the ${n} runs ${s.live} sound contexts`);
        C.ok(!errs(q).length, `multiplayer ${n}: page errors: ` + errs(q).slice(0, 3).join(' | '));
        await q.context().close();
      }
    } finally { await host.close(); }
  } finally { await b.close(); }
  return C.fails;
}
