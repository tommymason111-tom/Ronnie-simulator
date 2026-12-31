// THE OWNER'S IPHONE, 2.31.458: a game with both in, the host brings everyone back, the next game: the guest's page was closed by
// the phone at "loading: place", came back black, and ended up in the lobby. Two real pages (upright phones) in one room. LR= picks:
//   mem     room -> game -> BRING EVERYONE -> lobby -> game: before the second level's built, everything the first one and the
//           lobby had is gone, for the host and the guest: no old world, no lobby people, one 3D picture alive (the game's), and the
//           chip's memory about where it was. And the chip's highest while the second game loads is no more than the first's ever was (it
//           was 449MB against 265-289: the last game still there with the next being built on top). And nobody's a black shape, either page.
//           The second game's in the pub again, and the pub itself is kept from the first (js/main.js keepPlace: ~145MB of what's there then, and
//           nothing's built), so there it's no more than the first game had as it began, and 15MB
//   else    the same with the second game somewhere else (LIDL), so a second place really is built: under 60MB on the chip as it starts (38 to 40, 2026-12-30)
//   back    the guest's page closed by its phone while the game loads, and loaded again: the loading screen's there from the first
//           picture of the page, never a black one, till the game's up with them in it. And the same with the host gone to the
//           lobby meanwhile: the lobby, not a black screen. (on, gone: one of the two.) However long it takes, on a machine as slow as GitHub's: it's given up on after a minute and a half with neither page getting
//           any further (its step, its turns, js/breath.js, its files), and at once if the lobby's on the screen with the game going on
import fs from 'fs'; import path from 'path';
import { sleep, checker } from './lib/game.mjs';
import { launch, phonePage, MB } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, allReady, tapIn } from './lib/room.mjs';
const LIT = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'lib/lit.js'), 'utf8');
const PARTS = (process.env.LR || 'mem,back').split(',');

// a note at every step of a load: what's alive just then, and the chip's highest during it
const NOTES = () => { const gc = window.gc;
  const cx = [], g0 = HTMLCanvasElement.prototype.getContext, log = window.__steps = []; let st = window.__crashStep;
  HTMLCanvasElement.prototype.getContext = function (t) { const r = g0.apply(this, arguments); if (r && /webgl/.test(t) && !cx.some(w => w.deref() === r)) cx.push(new WeakRef(r)); return r; };
  const chip = () => (window.__glmem ? __glmem.tex + __glmem.buf : 0);
  window.__note = (k) => { if (/^loading: place/.test(k)) { gc(); gc(); }      // (what's really held, not what the browser hasn't got round to clearing away yet)
    // (what's held is only asked as the place is built: a WeakRef that's looked at holds what it points to till the page's next turn, and with the place kept 'clearing up' is in the same one)
    const at = /^loading: place/.test(k), o = { k, chip: chip(), top: chip(), kept: window.__placeKept || 0, world: at && !!(window.__lastScene && __lastScene.deref()), stage: at ? (window.__folk || []).filter(f => f.sc.deref()).map(f => f.who) : [], live: cx.filter(w => { const g = w.deref(); return g && !g.isContextLost(); }).length }; log.push(o); return o; };
  Object.defineProperty(window, '__crashStep', { configurable: true, get: () => st, set(v) { if (v === st) return; const g = window.__glmem, l = log[log.length - 1]; if (l && g) l.top = Math.max(l.top, g.steps[st] || 0); if (g) g.steps[v] = 0; st = v; __note(String(v)); } });
};
async function pair(relay) {
  const gc = { args: ['--js-flags=--expose-gc'] }, bs = [await launch(gc), await launch(gc)], [H, G] = [await phonePage(bs[0], { dsf: 2 }), await phonePage(bs[1], { dsf: 2 })]; for (const p of [H, G]) { await p.addInitScript(NOTES); await p.addInitScript({ content: LIT }); await openMenu(p, relay); }
  const code = await hostRoom(H, 'big_ron', 'ronnie'); await joinRoom(G, code, 'Guesty', 'tommy'); return { H, G, code, close: () => Promise.all(bs.map(b => b.close())) };
}
const play = (H, place = 'pub') => H.evaluate((p) => { const ok = MenuCore.setPick(p, p === 'pub' ? 'everyone' : 'roam'); LobbyUI.act.start(); return ok; }, place);
// (everybody stood in the lobby, noted so it can be asked later whether they've gone: all of them, not just the first)
const folk = (p) => p.evaluate(() => { for (const m of LobbyUI.three().men.values()) (window.__folk = window.__folk || []).push({ who: m.ch, sc: new WeakRef(m.sc) }); });
const inLobby = (p, t = 180000) => p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return !!s && s.dataset.s === 'room' && !window.RS && LobbyUI.state.on; }, null, { timeout: t }).then(() => true, () => false);

async function mem(C, relay, then = 'pub') {
  const { H, G, close } = await pair(relay); const names = [['host', H], ['guest', G]], tops = { host: [], guest: [] }, starts = { host: [], guest: [] }, played = {};
  try {
    for (let n = 0; n < 2; n++) {
      for (const [, p] of names) await p.waitForFunction(() => { const T = LobbyUI.three(); return T && T.men.size === 2 && [...T.men.values()].every(m => m.up || m.bad); }, null, { timeout: 180000 }).catch(() => C.ok(false, `the lobby's two people never came up in 3D (before game ${n + 1})`));
      for (const [, p] of names) { await folk(p); await p.evaluate(() => { __steps.length = 0; }); } await readyUp(G); await sleep(600); C.ok(await allReady(H), 'the host never heard the guest was ready'); C.ok(await play(H, n ? then : 'pub'), `the host couldn't pick ${n ? then : 'pub'}`);
      for (const [w, p] of names) { const no = await tapIn(p, 240000).then(() => null, (e) => String(e.message || e).slice(0, 1500)); C.ok(!no, `${w}: game ${n + 1} never came up: ${no}`); if (no) return; }
      for (const [w, p] of names) { const L = await p.evaluate(() => { const l = __steps[__steps.length - 1]; l.top = Math.max(l.top, __glmem.steps[window.__crashStep] || 0); return __steps; }), at = L.find(x => x.k === 'loading: place'); starts[w].push(at); tops[w].push(Math.max(...L.map(x => x.top)));      // (to the moment it's tapped in to: most of a place goes up after the last 'loading' step)
        const c = await p.evaluate(() => { try { for (let i = 0; i < 20; i++) RS.sim(1 / 30); } catch (e) { /* its own tests */ } return __glmem.tex + __glmem.buf; }); if (!n) played[w] = c; }
      for (const [w, p] of names) { const L = await p.evaluate(() => ({ all: __lit().length, bad: __black().map(o => o.who + ' ' + o.mean), top: __glmem.steps[window.__crashStep] || 0 })); if (!n) tops[w][0] = Math.max(tops[w][0], L.top);      /* (the first game's highest with everybody in it seen: in the second they're there from the start) */ C.ok(L.all > 2 && !L.bad.length, `${w}, game ${n + 1}: ${L.all} people, black: ${L.bad.join(', ') || 'nobody'}`); }
      if (n) break; C.ok(await H.evaluate(() => ronnieMP.bringAll()) !== false, 'the host could not bring everyone back'); for (const [w, p] of names) C.ok(await inLobby(p), `${w}: never back in the lobby`); }
    for (const [w, p] of names) { const [a, b] = starts[w]; if (!a || !b) { C.ok(false, `${w}: no "loading: place" seen`); continue; }
      C.ok(!b.world, `${w}: the last game's world is still held as the next one is built`); C.ok(!a.stage.length && !b.stage.length, `${w}: the lobby's people are still held as the game is built: ${a.stage} for the first, ${b.stage} for the second`);
      C.ok(b.live <= 1, `${w}: ${b.live} 3D pictures alive as the game is built (the game's own should be the only one)`);
      const kept = b.kept > a.kept, most = kept ? played[w] + 15e6 : then === 'pub' ? 150e6 : 60e6;
      C.ok(b.chip < most, `${w}: ${MB(b.chip)}MB still on the graphics chip as the second game is built (under ${MB(most)}${kept ? ', what the first game had as it began and 15 for whoever was first seen later: the place is kept' : ''})`);
      C.ok(tops[w][1] <= tops[w][0] + 60e6, `${w}: the chip's highest while loading was ${MB(tops[w][1])}MB for the second game, and ${MB(tops[w][0])}MB in all of the first`);
      console.log(`  lobbyroute ${w}: on the chip as the level's built ${MB(a.chip)} then ${MB(b.chip)}MB, ${MB(played[w])}MB while the first was played, the place ${kept ? 'kept' : 'built again'}, highest ${MB(tops[w][0])}MB in all of the first and ${MB(tops[w][1])}MB while the second loaded, old world held ${b.world}, lobby's people held ${b.stage.join() || 'nobody'}, 3D pictures alive ${b.live}`);
      C.ok(!p.errors.length, `${w}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | ')); }
  } finally { await close(); }
}
// what's on the screen: how light it is, and how much of it is one flat colour (a black page, or an empty one)
async function look(p) {
  const s = await p.evaluate(() => { const v = (e) => !!e && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), l = document.getElementById('loadscreen'), o = l ? +getComputedStyle(l).opacity : 0, on = !!l && l.classList.contains('on') && v(l) && o > 0.05, txt = on ? (document.querySelector('.lst').textContent + document.getElementById('ls-place').textContent).trim() : '';
    return { load: on, txt, pic: on && [...l.querySelectorAll('.lspic, .lsrows, .lsink img')].some(i => v(i) && (!i.src || (i.complete && i.naturalWidth > 0))), boot: v(document.getElementById('boot')), lobby: !!(window.LobbyUI && LobbyUI.state.on && document.querySelector('#crowd')), game: document.body.classList.contains('ready') && !!window.RS && !on, body: !!document.body }; }).catch(() => null);
  return s;
}
const got = (p) => Promise.race([p.evaluate(() => [window.__crashStep, window.__turns || 0, performance.getEntriesByType('resource').length, !!window.RS].join('/')).catch(() => null), sleep(4000).then(() => null)]);
async function back(C, relay, which) {
  for (const gone of which) { const { H, G, close } = await pair(relay), n = gone ? 'the host gone back to the lobby' : 'the game going on';
    try { await sleep(1500); await readyUp(G); await sleep(600); await allReady(H); await play(H); await G.waitForFunction(() => /loading: (squad|place)/.test(String(window.__crashStep)), null, { timeout: 180000, polling: 30 });
      await G.reload({ waitUntil: 'commit' }); const bad = []; let end = ''; const t0 = Date.now(); if (gone) H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 200000 }).then(() => H.evaluate(() => window.__gameExit('lobby'))).catch(() => {});
      let far = '', farAt = Date.now(), first = 0; while (Date.now() - farAt < 90000 && Date.now() - t0 < 900000) { const s = await look(G); { const k = (await got(G) || far.split('|')[0]) + '|' + (await got(H) || far.split('|')[1]); if (k !== far) { far = k; farAt = Date.now(); } } if (!first && await G.evaluate(() => !!(window.__autoRejoin && window.MenuCore && MenuCore.going())).catch(() => false)) first = Date.now() - t0; if (!gone && s && s.lobby && !s.load) { end = 'the lobby'; break; } if (s && s.body) { if (!s.load && !s.boot && !s.lobby && !s.game) bad.push(((Date.now() - t0) / 1000).toFixed(1) + 's: nothing on the screen'); else if (s.load && !s.txt) bad.push('a loading screen with no words'); else if (s.load && !s.pic) bad.push(((Date.now() - t0) / 1000).toFixed(1) + 's: a loading screen with no picture'); if (s.game) { end = 'game'; break; } if (s.lobby && !s.load && gone) { end = 'lobby'; break; } } await sleep(200); }
      C.ok(bad.length < 2, `loaded again, ${n}: ` + [...new Set(bad)].slice(0, 4).join(' | ')); C.ok(end === 'game' || (gone && end === 'lobby'), `loaded again, ${n}: never got back in: ${end || 'nowhere'} after ${((Date.now() - t0) / 1000).toFixed(0)}s, guest|host at ${far} (${JSON.stringify(await look(G))})`);
      console.log(`  lobbyroute back, ${n}: ${end || 'nowhere'} after ${((Date.now() - t0) / 1000).toFixed(0)}s (its game begun after ${(first / 1000).toFixed(0)}s), ${bad.length} empty looks`);
    } finally { await close(); } }
}
export default async () => { const C = checker('lobbyroute'), host = await startRoomHost(); try { if (PARTS.includes('mem')) await mem(C, host.url); if (PARTS.includes('else')) await mem(C, host.url, 'shop'); { const w = PARTS.includes('back') ? [false, true] : [...(PARTS.includes('on') ? [false] : []), ...(PARTS.includes('gone') ? [true] : [])]; if (w.length) await back(C, host.url, w); } } finally { await host.close(); } return C.fails; };
