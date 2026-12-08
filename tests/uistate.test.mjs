// THE UI STATE (js/uistate.js, window.RSUI) on an upright phone (390x844 with touch):
//   - FEED RONNIE (the title's idle hint) never comes up while SETTINGS is open (the owner's bug, 2026-12-08: it showed over
//     the settings), goes the moment the settings open over it, and isn't straight back when they close; the same under the
//     leaderboards; the notifications bell steps out from over them
//   - RSUI's state follows what's up: title, settings, leaderboards, the menu pages
//   - in a game: the game's hint goes the moment the pause menu opens and doesn't come back when it closes, none is shown
//     while paused, and any contextual prompt (.rs-prompt) is hidden under the pause menu
// UISTATE=title,game (parts)
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';

const PARTS = (process.env.UISTATE || 'title,game').split(',');
const frame = (p) => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const hintUp = (p) => p.evaluate(() => { const t = document.getElementById('feed-hint'); return !!(t && t.classList.contains('on') && t.checkVisibility({ opacityProperty: false, visibilityProperty: true })); });
const tapEl = async (p, sel) => { const c = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!c) return false; await p.touchscreen.tap(c[0], c[1]); return true; };

export default async function () {
  const C = checker('uistate'), b = await launch();
  try {
    if (PARTS.includes('title')) {
      const n = 'title', p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => !document.getElementById('boot') && window.ronnieHero && window.ronnieHero.hintFood && window.__homeRonnie && window.homeFun && window.RSUI, null, { timeout: 90000 }).catch(() => {});
        await sleep(1200);
        const ev = (f, a) => p.evaluate(f, a);
        await ev(() => { window.homeFun.sleepAfter = 1e9; window.homeFun.act = performance.now(); document.getElementById('rain').style.display = 'none'; });
        // (when the title came back with nothing over it, and every FEED RONNIE that's come up since: the page's clock, as a
        // slow test machine can take seconds between two steps here)
        await ev(() => { window.__titleAt = 0; window.__hints = []; window.RSUI.on((a, w) => { if (a.state === 'title' && w.state !== 'title') window.__titleAt = performance.now(); });
          new MutationObserver((ms) => { for (const m of ms) for (const x of m.addedNodes) if (x.id === 'feed-hint') window.__hints.push({ t: performance.now(), ui: window.RSUI.state }); }).observe(document.body, { childList: true }); });
        C.ok(await ev(() => window.RSUI.state) === 'title', `${n}: RSUI's state on the title is ${await ev(() => window.RSUI.state)}, not title`);
        C.ok(await ev(() => document.documentElement.dataset.ui) === 'title', `${n}: <html data-ui> isn't title`);
        // the control: left alone on the title, the hint comes up
        const idle = () => ev(() => { const H = window.__homeRonnie; H.lastTouch = performance.now() - 20000; H.lastHangry = performance.now(); H.lastFeed = performance.now(); });
        await idle(); await p.waitForFunction(() => { const t = document.getElementById('feed-hint'); return t && t.classList.contains('on'); }, null, { timeout: 6000 }).catch(() => {});
        const ctl = await hintUp(p);
        C.ok(ctl, `${n}: (control) FEED RONNIE never came up on the title left alone: the rest of this test can't tell`);
        // SETTINGS opened while the hint's up: it goes at once
        await tapEl(p, '#cog'); await frame(p);
        C.ok(await ev(() => !document.getElementById('settings').hidden), `${n}: the cog didn't open SETTINGS`);
        C.ok(await ev(() => window.RSUI.state) === 'settings', `${n}: RSUI's state with SETTINGS open is ${await ev(() => window.RSUI.state)}`);
        C.ok(!(await hintUp(p)), `${n}: FEED RONNIE stayed up over SETTINGS after it opened`);
        // left alone with SETTINGS open: the hint never comes (the owner's bug)
        await idle(); await sleep(1800);
        C.ok(!(await hintUp(p)) && await ev(() => !window.__homeRonnie.hint), `${n}: FEED RONNIE came up over SETTINGS`);
        // (nor Ronnie's hangry lines behind the settings)
        await ev(() => { const H = window.__homeRonnie; H.lastFeed = performance.now() - 60000; H.lastHangry = 0; H.talkUntil = 0; H.log.length = 0; });
        await sleep(900);
        C.ok(await ev(() => !window.__homeRonnie.log.some(l => l.key === 'home.hangry')), `${n}: Ronnie said a hangry line behind SETTINGS`);
        await ev(() => { const H = window.__homeRonnie; H.lastFeed = performance.now(); });
        // the bell (friends.js; made here as the test can't reach the friends server) steps out from over SETTINGS
        await ev(() => { if (!document.getElementById('fr-bell')) { const bl = document.createElement('button'); bl.id = 'fr-bell'; bl.style.cssText = 'position:fixed;left:12px;top:12px;width:40px;height:40px;z-index:60'; bl.dataset.test = '1'; document.body.appendChild(bl); } });
        C.ok(await ev(() => getComputedStyle(document.getElementById('fr-bell')).display === 'none'), `${n}: the notifications bell shows over SETTINGS`);
        // closing SETTINGS: no stale hint straight back
        await tapEl(p, '#set-close'); await frame(p);
        C.ok(await ev(() => document.getElementById('settings').hidden), `${n}: CLOSE didn't close SETTINGS`);
        C.ok(await ev(() => window.RSUI.state) === 'title', `${n}: RSUI's state after closing SETTINGS is ${await ev(() => window.RSUI.state)}`);
        C.ok(await ev(() => getComputedStyle(document.getElementById('fr-bell')).display !== 'none'), `${n}: the bell didn't come back on the title`);
        await sleep(1500);
        // (the idle wait starts again as it closes: none sooner than the 8s a hint waits for, counted from the close)
        const back = await ev(() => window.__hints.filter(h => h.t >= window.__titleAt - 50).map(h => Math.round(h.t - window.__titleAt)));
        C.ok(await ev(() => window.__titleAt > 0) && !back.some(t => t < 7500), `${n}: FEED RONNIE came straight back as SETTINGS closed (a stale prompt): ${back.join(', ')}ms after`);
        C.ok(await ev(() => !window.__hints.some(h => h.ui !== 'title')), `${n}: a FEED RONNIE was made with something up over the title: ${await ev(() => JSON.stringify(window.__hints))}`);
        await ev(() => { const bl = document.getElementById('fr-bell'); if (bl && bl.dataset.test) bl.remove(); });
        // the leaderboards: the same
        if (await tapEl(p, '#lb-open')) {
          await p.waitForFunction(() => document.getElementById('lb-modal'), null, { timeout: 5000 }).catch(() => {});
          C.ok(await ev(() => window.RSUI.state) === 'leaderboards', `${n}: RSUI's state with the leaderboards open is ${await ev(() => window.RSUI.state)}`);
          await idle(); await sleep(1500);
          C.ok(!(await hintUp(p)) && await ev(() => !window.__homeRonnie.hint), `${n}: FEED RONNIE came up over the leaderboards`);
          await ev(() => { const m = document.getElementById('lb-modal'); if (m) m.remove(); });
        }
        // a menu page: the state follows it
        await tapEl(p, '.playbtn'); await sleep(700);
        C.ok(await ev(() => window.RSUI.state) === 'menu' && await ev(() => window.RSUI.screen) === 'players', `${n}: RSUI on WHO'S PLAYING? is ${await ev(() => window.RSUI.state + '/' + window.RSUI.screen)}`);
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
    if (PARTS.includes('game')) {
      const n = 'game', p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await startGame(p, { place: 'pub', mode: 'roam' });
        const ev = (f, a) => p.evaluate(f, a);
        const hintOn = () => ev(() => { const h = document.getElementById('hint'); return !!(h && h.classList.contains('on') && getComputedStyle(h).visibility !== 'hidden'); });
        C.ok(await ev(() => window.RSUI.state) === 'play', `${n}: RSUI's state in the game is ${await ev(() => window.RSUI.state)}`);
        await ev(() => { const d = document.createElement('div'); d.className = 'rs-prompt'; d.id = '__prompt'; d.textContent = 'TAP TO DO IT'; d.style.cssText = 'position:fixed;left:40%;bottom:30%;padding:8px;background:#123;color:#fff;z-index:30'; document.body.appendChild(d); });
        await ev(() => window.RS.hint('TEST HINT')); await frame(p);
        C.ok(await hintOn(), `${n}: (control) the game's hint didn't show while playing`);
        C.ok(await ev(() => getComputedStyle(document.getElementById('__prompt')).visibility !== 'hidden'), `${n}: (control) a contextual prompt is hidden while playing`);
        await tapEl(p, '#menu-btn'); await frame(p);
        C.ok(await ev(() => window.RSUI.state) === 'paused', `${n}: RSUI's state with the pause menu up is ${await ev(() => window.RSUI.state)}`);
        C.ok(!(await hintOn()) && await ev(() => !document.getElementById('hint').classList.contains('on')), `${n}: the hint stayed on as the pause menu opened`);
        C.ok(await ev(() => getComputedStyle(document.getElementById('__prompt')).visibility === 'hidden'), `${n}: a contextual prompt shows under the pause menu`);
        await ev(() => window.RS.hint('WHILE PAUSED')); await frame(p);
        C.ok(await ev(() => !document.getElementById('hint').classList.contains('on')), `${n}: a hint came up while paused`);
        await tapEl(p, '#pause-resume'); await frame(p);
        C.ok(await ev(() => window.RSUI.state) === 'play', `${n}: RSUI's state after RESUME is ${await ev(() => window.RSUI.state)}`);
        C.ok(!(await hintOn()), `${n}: a stale hint came back when the pause menu closed`);
        C.ok(await ev(() => getComputedStyle(document.getElementById('__prompt')).visibility !== 'hidden'), `${n}: the contextual prompt didn't come back after RESUME`);
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
