// THE OWNER'S IPHONE, 2.31.458: a game with both in, the host brings everyone back, the next game: the guest's page was closed by
// the phone at "loading: place", came back black, and ended up in the lobby. Two real pages (upright phones) in one room. LR= picks:
//   mem     room -> game -> BRING EVERYONE -> lobby -> game: before the second level's built, everything the first one and the
//           lobby had is gone, for the host and the guest: no old world, no lobby people, one 3D picture alive (the game's), and the
//           chip's memory about where it was. And the chip's highest while the second game loads is no more than the first's (it
//           was 449MB against 265-289: the last game still there with the next being built on top). And nobody's a black shape, either page
//   back    the guest's page closed by its phone while the game loads, and loaded again: the loading screen's there from the first
//           picture of the page, never a black one, till the game's up with them in it. And the same with the host gone to the
//           lobby meanwhile: the lobby, not a black screen
import fs from 'fs'; import path from 'path';
import { sleep, checker } from './lib/game.mjs';
import { launch, phonePage, MB } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, tapIn } from './lib/room.mjs';
const LIT = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'lib/lit.js'), 'utf8');
const PARTS = (process.env.LR || 'mem,back').split(',');

// a note at every step of a load: what's alive just then, and the chip's highest during it
const NOTES = () => {
  const cx = [], g0 = HTMLCanvasElement.prototype.getContext, log = window.__steps = []; let st = window.__crashStep;
  HTMLCanvasElement.prototype.getContext = function (t) { const r = g0.apply(this, arguments); if (r && /webgl/.test(t) && !cx.some(w => w.deref() === r)) cx.push(new WeakRef(r)); return r; };
  const chip = () => (window.__glmem ? __glmem.tex + __glmem.buf : 0);
  window.__note = (k) => { if (window.gc && /^loading: place/.test(k)) { gc(); gc(); }      // (what's really held, not what the browser hasn't got round to clearing away yet)
    const o = { k, chip: chip(), top: chip(), world: !!(window.__lastScene && __lastScene.deref()), stage: !!(window.__lastStage && __lastStage.deref()), live: cx.filter(w => { const g = w.deref(); return g && !g.isContextLost(); }).length }; log.push(o); return o; };
  Object.defineProperty(window, '__crashStep', { configurable: true, get: () => st, set(v) { if (v === st) return; const g = window.__glmem, l = log[log.length - 1]; if (l && g) l.top = Math.max(l.top, g.steps[st] || 0); if (g) g.steps[v] = 0; st = v; __note(String(v)); } });
};
async function pair(relay) {
  const gc = { args: ['--js-flags=--expose-gc'] }, bs = [await launch(gc), await launch(gc)], [H, G] = [await phonePage(bs[0], { dsf: 2 }), await phonePage(bs[1], { dsf: 2 })]; for (const p of [H, G]) { await p.addInitScript(NOTES); await p.addInitScript({ content: LIT }); await openMenu(p, relay); }
  const code = await hostRoom(H, 'big_ron', 'ronnie'); await joinRoom(G, code, 'Guesty', 'tommy'); return { H, G, code, close: () => Promise.all(bs.map(b => b.close())) };
}
const play = (H) => H.evaluate(() => { MenuCore.setPick('pub', 'everyone'); LobbyUI.act.start(); });
const inLobby = (p, t = 180000) => p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return !!s && s.dataset.s === 'room' && !window.RS && LobbyUI.state.on; }, null, { timeout: t }).then(() => true, () => false);

async function mem(C, relay) {
  const { H, G, close } = await pair(relay); const names = [['host', H], ['guest', G]], tops = { host: [], guest: [] }, starts = { host: [], guest: [] };
  try {
    for (let n = 0; n < 2; n++) {
      for (const [, p] of names) await p.waitForFunction(() => { const T = LobbyUI.three(); return T && T.men.size === 2 && [...T.men.values()].every(m => m.up || m.bad); }, null, { timeout: 180000 }).catch(() => C.ok(false, `the lobby's two people never came up in 3D (before game ${n + 1})`));
      for (const [, p] of names) await p.evaluate(() => { __steps.length = 0; }); await readyUp(G); await sleep(600); await play(H);
      for (const [w, p] of names) { const ok = await tapIn(p, 240000).then(() => true, () => false); C.ok(ok, `${w}: game ${n + 1} never came up`); if (!ok) return; }
      for (const [w, p] of names) { const L = await p.evaluate(() => __steps), at = L.find(x => x.k === 'loading: place'); starts[w].push(at); tops[w].push(Math.max(...L.filter(x => /^loading/.test(x.k)).map(x => x.top))); await p.evaluate(() => { try { for (let i = 0; i < 20; i++) RS.sim(1 / 30); } catch (e) { /* its own tests */ } }); }
      for (const [w, p] of names) { const L = await p.evaluate(() => ({ all: __lit().length, bad: __black().map(o => o.who + ' ' + o.mean) })); C.ok(L.all > 2 && !L.bad.length, `${w}, game ${n + 1}: ${L.all} people, black: ${L.bad.join(', ') || 'nobody'}`); }
      if (n) break; C.ok(await H.evaluate(() => ronnieMP.bringAll()) !== false, 'the host could not bring everyone back'); for (const [w, p] of names) C.ok(await inLobby(p), `${w}: never back in the lobby`); }
    for (const [w, p] of names) { const [a, b] = starts[w]; if (!a || !b) { C.ok(false, `${w}: no "loading: place" seen`); continue; }
      C.ok(!b.world, `${w}: the last game's world is still held as the next one is built`); C.ok(!b.stage, `${w}: the lobby's people are still held as the game is built`);
      C.ok(b.live <= 1, `${w}: ${b.live} 3D pictures alive as the game is built (the game's own should be the only one)`);
      C.ok(b.chip < 150e6, `${w}: ${MB(b.chip)}MB still on the graphics chip as the second game is built (under 150)`);
      C.ok(tops[w][1] <= tops[w][0] + 60e6, `${w}: the chip's highest while loading was ${MB(tops[w][1])}MB for the second game, ${MB(tops[w][0])}MB for the first`);
      console.log(`  lobbyroute ${w}: on the chip as the level's built ${MB(a.chip)} then ${MB(b.chip)}MB, highest while loading ${tops[w].map(MB).join(' then ')}MB, old world held ${b.world}, lobby's people held ${b.stage}, 3D pictures alive ${b.live}`);
      C.ok(!p.errors.length, `${w}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | ')); }
  } finally { await close(); }
}
// what's on the screen: how light it is, and how much of it is one flat colour (a black page, or an empty one)
async function look(p) {
  const s = await p.evaluate(() => { const v = (e) => !!e && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), l = document.getElementById('loadscreen'), o = l ? +getComputedStyle(l).opacity : 0, on = !!l && l.classList.contains('on') && v(l) && o > 0.05, txt = on ? (document.querySelector('.lst').textContent + document.getElementById('ls-place').textContent).trim() : '';
    return { load: on, txt, pic: on && [...l.querySelectorAll('.lspic, .lsrows, .lsink img')].some(i => v(i) && (!i.src || (i.complete && i.naturalWidth > 0))), boot: v(document.getElementById('boot')), lobby: !!(window.LobbyUI && LobbyUI.state.on && document.querySelector('#crowd')), game: document.body.classList.contains('ready') && !!window.RS && !on, body: !!document.body }; }).catch(() => null);
  return s;
}
async function back(C, relay) {
  for (const gone of [false, true]) { const { H, G, close } = await pair(relay), n = gone ? 'the host gone back to the lobby' : 'the game going on';
    try { await sleep(1500); await readyUp(G); await sleep(600); await play(H); await G.waitForFunction(() => /loading: (squad|place)/.test(String(window.__crashStep)), null, { timeout: 180000, polling: 30 });
      await G.reload({ waitUntil: 'commit' }); const bad = []; let end = ''; const t0 = Date.now(); if (gone) H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 200000 }).then(() => H.evaluate(() => window.__gameExit('lobby'))).catch(() => {});
      while (Date.now() - t0 < 240000) { const s = await look(G); if (s && s.body) { if (!s.load && !s.boot && !s.lobby && !s.game) bad.push(((Date.now() - t0) / 1000).toFixed(1) + 's: nothing on the screen'); else if (s.load && !s.txt) bad.push('a loading screen with no words'); else if (s.load && !s.pic) bad.push(((Date.now() - t0) / 1000).toFixed(1) + 's: a loading screen with no picture'); if (s.game) { end = 'game'; break; } if (s.lobby && !s.load && gone) { end = 'lobby'; break; } } await sleep(200); }
      C.ok(bad.length < 2, `loaded again, ${n}: ` + [...new Set(bad)].slice(0, 4).join(' | ')); C.ok(end === 'game' || (gone && end === 'lobby'), `loaded again, ${n}: never got back in (${JSON.stringify(await look(G))})`);
      console.log(`  lobbyroute back, ${n}: ${end || 'nowhere'} after ${((Date.now() - t0) / 1000).toFixed(0)}s, ${bad.length} empty looks`);
    } finally { await close(); } }
}
export default async () => { const C = checker('lobbyroute'), host = await startRoomHost(); try { if (PARTS.includes('mem')) await mem(C, host.url); if (PARTS.includes('back')) await back(C, host.url); } finally { await host.close(); } return C.fails; };
