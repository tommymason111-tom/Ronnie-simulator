// THE UI STATE (js/uistate.js, window.RSUI) on an upright phone (390x844 with touch):
//   - FEED RONNIE (the title's idle hint) never comes up while SETTINGS is open (the owner's bug, 2026-12-08: it showed over
//     the settings), goes the moment the settings open over it, and isn't straight back when they close; the same under the
//     leaderboards; the notifications bell steps out from over them
//   - RSUI's state follows what's up: title, settings, leaderboards, the menu pages
//   - a busy page: the phone's own late click after a tap on SETTINGS' DONE presses nothing under it (fasttap.js, 2.31.360)
//   - in a game: the game's hint goes the moment the pause menu opens and doesn't come back when it closes, none is shown
//     while paused, and any contextual prompt (.rs-prompt) is hidden under the pause menu
//   - the input (the brief's section 7): under the pause menu the game's buttons and keys do nothing (its own keys do);
//     a tap straight after RESUME presses nothing under where it was; the chat box opened while walking stops you and a key
//     let go in it is let go; the emote wheel's own button still works over it; a tap outside the room's list only closes it
//   - the notifications (section 8): at most two at once on an upright phone, the most important first, the rest queued
//     and shown as the first go; the same one twice is one with a count; a nudge that can't show at once is dropped; under
//     the pause menu only what its buttons say back shows (above or under its box), the rest wait and come back; a
//     connection warning stays until it's cleared; none of them on any other box of the HUD, and up top, not in the middle
// UISTATE=title,game,input,notes (parts)  SHOTS=dir (the notes' pictures)
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';

const PARTS = (process.env.UISTATE || 'title,game,input,notes').split(','), SHOTS = process.env.SHOTS || '';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8');
const frame = (p) => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const hintUp = (p) => p.evaluate(() => { const t = document.getElementById('feed-hint'); return !!(t && t.classList.contains('on') && t.checkVisibility({ opacityProperty: false, visibilityProperty: true })); });
const tapEl = async (p, sel) => { const c = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!c) return false; await p.touchscreen.tap(c[0], c[1]); return true; };

export default async function () {
  const C = checker('uistate'), b = await launch();
  try {
    if (PARTS.includes('title')) {
      const n = 'title', p = await newPage(b, { width: 390, height: 844, mobile: true, oldmenu: true });      // (the title with its own cog and bell; settings over the new lobby is in newlobby.test.mjs)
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
        // a busy page (2.31.360): DONE shuts SETTINGS on the tap (fasttap.js) and the page is held up 1.5s; the phone's own
        // click comes after that, but its time is the tap's, so it mustn't press what's under DONE now (PLAY, upright)
        await tapEl(p, '#cog'); await frame(p);
        const at = await ev(() => { const r = document.getElementById('set-close').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        // (DONE's not over PLAY on every size, so there's a button of the test's own under it)
        await ev(([x, y]) => { const b = document.createElement('button'); b.id = 'under-done'; b.style.cssText = `position:fixed;left:${x - 40}px;top:${y - 22}px;width:80px;height:44px;z-index:9`; b.onclick = () => { window.__pressed = 1; }; document.querySelector('#start > .screen.on').append(b); }, at);
        await ev(() => { window.__mu = 0; addEventListener('mouseup', (e) => { if (e.isTrusted) window.__mu++; }, true);
          document.getElementById('set-close').addEventListener('click', () => setTimeout(() => { const t = performance.now(); while (performance.now() - t < 1500); }, 0), { once: true }); });
        await tapEl(p, '#set-close'); await p.waitForFunction(() => window.__mu > 0, null, { timeout: 9000 }).catch(() => {}); await frame(p); await sleep(400);
        const after = await ev(() => window.RSUI.state + '/' + (document.querySelector('#start > .screen.on') || { dataset: {} }).dataset.s);
        const under = await ev(([x, y]) => { const u = document.elementFromPoint(x, y), b = u && u.closest('button, [role="button"], .scene, .flip, [data-tap]'); return b ? (b.id || String(b.className).split(' ')[0]) : ''; }, at);
        C.ok(after !== 'title/title' || !!under, `${n}: (control) nothing to press under SETTINGS' DONE: the busy-page check can't tell`);
        C.ok(after === 'title/title' && !await ev(() => window.__pressed), `${n}: a busy page: the phone's own late click after DONE pressed what was under it (now ${after})`); await ev(() => document.getElementById('under-done').remove());
        if (after !== 'title/title') { await ev(() => { if (window.__menuShow) window.__menuShow('title'); }); await sleep(500); }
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
    if (PARTS.includes('input')) {
      const n = 'input', p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await startGame(p, { place: 'pub', mode: 'roam' });
        const ev = (f, a) => p.evaluate(f, a);
        // a finger going down on a game button that shows through (as a phone sends it): -> did the game take it (touch.js
        // marks a button it's pressed 'down')
        await ev(() => { window.__press = (s) => { const e = document.querySelector(s); if (!e) return null; e.classList.remove('down'); const r = e.getBoundingClientRect();
          e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
          const d = e.classList.contains('down'); e.classList.remove('down'); return d; };
          window.__keys = []; addEventListener('keydown', (e) => window.__keys.push(e.code), true); });
        const key = (code) => ev((c) => { window.__keys.length = 0; document.body.dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c, bubbles: true, cancelable: true })); document.body.dispatchEvent(new KeyboardEvent('keyup', { code: c, key: c, bubbles: true })); return window.__keys.includes(c); }, code);
        C.ok(await ev(() => window.__press('#btn-eat')) === true, `${n}: (control) EAT didn't take a press while playing`);
        // the pause menu up: the game's buttons and keys under it do nothing (its own keys still work)
        await tapEl(p, '#menu-btn'); await frame(p);
        C.ok(await ev(() => window.RSUI.state) === 'paused', `${n}: the pause menu didn't open`);
        C.ok(await ev(() => window.__press('#btn-eat')) === false, `${n}: EAT took a press under the pause menu`);
        C.ok(!(await key('KeyE')) && !(await key('KeyM')), `${n}: the game's keys (E, M) got through under the pause menu`);
        C.ok(await key('ArrowLeft') && await key('Escape') === true, `${n}: the pause menu's own keys (arrows, Escape) were stopped`);
        await ev(() => { if (!document.getElementById('pause').classList.contains('on')) document.getElementById('menu-btn').click(); });
        // RESUME: the moment after, a tap where the menu was presses nothing; a little later it does
        C.ok(await ev(() => { document.getElementById('pause-resume').click(); return window.__press('#btn-eat'); }) === false, `${n}: a tap straight after RESUME pressed EAT under where the menu was`);
        C.ok(await ev(() => window.RSUI.state) === 'play', `${n}: RESUME didn't close the pause menu`);
        await sleep(450);
        C.ok(await ev(() => window.__press('#btn-eat')) === true, `${n}: EAT didn't take a press a moment after RESUME`);
        C.ok(await key('KeyE'), `${n}: (control) E didn't get through while playing`);
        // the chat box opened while walking (W held): you stop, and letting go of W in the chat box doesn't leave you walking
        if (await ev(() => !!document.getElementById('chat-box'))) {
          const mv = () => ev(() => { const m = window.RS.player.flatMove; return Math.abs(m.x) + Math.abs(m.z); });
          await ev(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true })));
          C.ok(await mv() > 0, `${n}: (control) W didn't walk`);
          await ev(() => { document.getElementById('chat-box').classList.add('on'); window.RSUI.sync(); });
          C.ok(await mv() === 0, `${n}: still walking with the chat box open`);
          await ev(() => { const i = document.getElementById('chat-in'); i.focus(); i.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })); document.getElementById('chat-box').classList.remove('on'); i.blur(); window.RSUI.sync(); });
          await frame(p); await sleep(200);
          C.ok(await mv() === 0, `${n}: walking on after typing in the chat box (W let go in it)`);
        }
        // the emote wheel: its own button still closes it; the rest of the game's buttons under it don't press
        // (all in one go: emotes are a room's, so a solo game shuts the wheel again on its next frame)
        const ew = await ev(() => { const w = document.getElementById('emote-wheel'); w.classList.add('open'); const st = window.RSUI.state, eat = window.__press('#btn-eat'), own = window.__press('#btn-emote'); w.classList.remove('open'); return { st, eat, own }; });
        C.ok(ew.st === 'emote-select', `${n}: RSUI's state with the emote wheel open is ${ew.st}`);
        C.ok(ew.eat === false, `${n}: EAT took a press under the emote wheel`);
        C.ok(ew.own === true, `${n}: the emote button (its own) didn't take a press with the wheel open`);
        await ev(() => window.RSUI.state); await sleep(450);      // (it's told the wheel's shut now: a slow machine's next frame can be later than that)
        // the room's list (a pop-up from the room chip): a tap outside closes it and presses nothing else
        if (await ev(() => !!document.getElementById('roster-pop'))) {
          await ev(() => document.getElementById('roster-pop').classList.add('on'));
          C.ok(await ev(() => window.__press('#btn-eat')) === false, `${n}: a tap outside the room's list pressed EAT as it closed the list`);
          C.ok(await ev(() => !document.getElementById('roster-pop').classList.contains('on')), `${n}: a tap outside the room's list didn't close it`);
          await sleep(100); C.ok(await ev(() => window.__press('#btn-eat')) === true, `${n}: (control) EAT didn't press once the list was shut`);
        }
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
    if (PARTS.includes('notes')) {
      const n = 'notes', p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await startGame(p, { place: 'pub', mode: 'roam' }); await p.evaluate(CHECK); await sleep(600);
        const ev = (f, a) => p.evaluate(f, a);
        const up = () => ev(() => [...document.querySelectorAll('#rs-notes .rs-note:not(.out)')].filter(e => e.checkVisibility({ opacityProperty: false, visibilityProperty: true }) && e.classList.contains('in')).map(e => ({ cls: e.dataset.cls, key: e.dataset.key || '', text: e.textContent, r: (({ left, top, right, bottom }) => ({ left, top, right, bottom }))(e.getBoundingClientRect()) })).sort((a, b) => a.r.top - b.r.top));      // (top to bottom)
        const clash = () => ev(() => window.__hudOverlap().filter(o => /rs-notes/.test(o.a + o.b)).map(o => o.a + ' on ' + o.b));
        // three at once: two show, the most important first; the third waits and comes up as they go (long times and
        // explicit clears: a busy test machine can take seconds between two steps)
        const L = { ttl: 120000, stale: 120000 };
        await ev((L) => { RSUI.notify('Info: the pub is open', { cls: 'info', key: 'i1', ...L }); RSUI.notify('ROUND 2', { cls: 'round', key: 'r1', ...L }); RSUI.notify('Find the keys', { cls: 'objective', key: 'o1', sub: 'behind the bar', ...L }); }, L);
        await frame(p); await sleep(700);
        let u = await up();
        C.ok(u.length === 2 && u[0].key === 'r1' && u[1].key === 'o1', `${n}: three at once on an upright phone: ${JSON.stringify(u.map(x => x.key))} up (want r1, o1: the two most important, in order)`);
        C.ok(await ev(() => RSUI.notes().some(x => x.key === 'i1' && x.queued)), `${n}: the third (info) isn't waiting in the queue`);
        if (u.length === 2) C.ok(u[1].r.top >= u[0].r.bottom + 3 && u[1].r.top - u[0].r.bottom < 12, `${n}: the two aren't stacked one under the other with one gap (${Math.round(u[0].r.bottom)} -> ${Math.round(u[1].r.top)})`);
        C.ok(u.every(x => x.r.top < 844 * 0.4), `${n}: the notes aren't up top on an upright phone: ${u.map(x => Math.round(x.r.top)).join(', ')}`);
        const c1 = await clash(); C.ok(!c1.length, `${n}: a note sits on the HUD: ${c1.slice(0, 3).join(' | ')}`);
        if (SHOTS) await p.screenshot({ path: SHOTS + '/notes_play_390.png' });
        // the same again: one note with a count, not a second note
        await ev((L) => RSUI.notify('Find the keys', { cls: 'objective', key: 'o1', sub: 'behind the bar', ...L }), L); await frame(p);
        u = await up(); C.ok(u.filter(x => x.key === 'o1').length === 1 && /×2/.test((u.find(x => x.key === 'o1') || {}).text || ''), `${n}: the same note twice isn't one note with ×2: ${JSON.stringify(u.map(x => x.text))}`);
        // a nudge that can't come up at once (two more important are up) is dropped, never shown late
        await ev(() => RSUI.notify('Tap the pint', { cls: 'contextual', key: 'c1' })); await sleep(1500);
        C.ok(!(await ev(() => RSUI.notes().some(x => x.key === 'c1'))), `${n}: a stale nudge was kept (or shown late)`);
        // the first goes: the one waiting comes up
        await ev(() => RSUI.clear('r1')); await sleep(800);
        u = await up(); C.ok(u.some(x => x.key === 'i1') && !u.some(x => x.key === 'r1'), `${n}: the queued info note didn't come up once one had gone: ${JSON.stringify(u.map(x => x.key))}`);
        // a critical error over a full region: the least important makes way (back to the queue)
        await ev(() => RSUI.notify('Something broke', { cls: 'critical', key: 'x1', ttl: 120000 })); await sleep(700);
        u = await up(); C.ok(u.length === 2 && u[0].key === 'x1' && u[1].key === 'o1' && await ev(() => RSUI.notes().some(x => x.key === 'i1' && x.queued)), `${n}: a critical error didn't take the place of the least important note: ${JSON.stringify(u.map(x => x.key))}`);
        await ev(() => { for (const k of ['x1', 'o1', 'i1']) RSUI.clear(k); }); await sleep(600);
        // the pause menu: what's up and isn't allowed under it waits out of sight; what its own buttons say back shows, off its box
        await ev(() => { RSUI.notify('Someone joined', { cls: 'player', key: 'p1', ttl: 120000 }); }); await frame(p); await sleep(300);
        C.ok((await up()).some(x => x.key === 'p1'), `${n}: (control) a player note didn't come up while playing`);
        await tapEl(p, '#menu-btn'); await frame(p); await sleep(300);
        C.ok(!(await up()).some(x => x.key === 'p1'), `${n}: a player note stayed up under the pause menu`);
        await ev(() => RSUI.notify('Quality: HIGH', { cls: 'system', key: 'q1', ttl: 120000 })); await frame(p); await sleep(400);
        u = await up(); const qb = u.find(x => x.key === 'q1'), pb = await ev(() => { const r = (document.querySelector('#pause .box') || document.querySelector('#pause > div')).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
        C.ok(!!qb, `${n}: what a pause menu button says back (system) didn't show over the pause menu`);
        if (qb) C.ok(qb.r.bottom <= pb.top + 1 || qb.r.top >= pb.bottom - 1 || (qb.r.top < 70), `${n}: the note sits on the pause menu's box (${Math.round(qb.r.top)}-${Math.round(qb.r.bottom)} vs box ${Math.round(pb.top)}-${Math.round(pb.bottom)})`);
        if (SHOTS) await p.screenshot({ path: SHOTS + '/notes_pause_390.png' });
        await tapEl(p, '#pause-resume'); await frame(p); await sleep(500);
        C.ok((await up()).some(x => x.key === 'p1'), `${n}: the player note (still in its time) didn't come back after RESUME`);
        // a connection warning stays until it's cleared
        await ev(() => { RSUI.clear('p1'); RSUI.clear('q1'); RSUI.status('net', 'RECONNECTING…', { sub: 'hang on' }); }); await sleep(9800);
        C.ok((await up()).some(x => x.key === 'net'), `${n}: the connection warning went by itself`);
        await ev(() => RSUI.status('net', null)); await sleep(500);
        C.ok(!(await up()).some(x => x.key === 'net'), `${n}: the connection warning didn't go when cleared`);
        // (they come and go with a fade and a short slide, no jump)
        C.ok(await ev(() => { const d = document.createElement('div'); d.className = 'rs-note card'; document.getElementById('rs-notes').appendChild(d); const t = getComputedStyle(d).transitionDuration; d.remove(); return /0\.\d+s/.test(t); }), `${n}: the notes don't fade in and out`);
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
