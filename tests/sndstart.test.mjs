// SEARCH & DESTROY STARTS AT ONCE (the owner: "the team selecting takes way too long and also lags kits loading into the
// game; this should be instant"). Two upright phones, the pub.
//   solo   the processor slowed 4x: from the tap on PLAY to the shop open, from EQUIP to the gun in your hands, and what
//          held the page up from PLAY till GO (lib/stalls.js: the page's own work, no requestIdleCallback, as on an iPhone)
//   mp     two real games in a room: the teams dealt as soon as both are in, not after a fixed wait; a joiner's gun in their hands
//          in the same moment they tap EQUIP, before the host has said a word; a gun the host says no to put back; somebody
//          whose game never says it's up holds the others up for the short countdown on the screen and no longer; and one
//          who arrives once the round's been dealt finds the shop open
// SDSTART=solo,mp (both)
import fs from 'fs';
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const ONLY = process.env.SDSTART || 'solo,mp', STALLS = fs.readFileSync(new URL('./lib/stalls.js', import.meta.url), 'utf8'), PHONE = { width: 390, height: 844, mobile: true };
const OPEN = 1500, HAND = 600, STALL = 300, TOTAL = 3000;

async function solo(b, C) {
  const p = await newPage(b, PHONE); await p.addInitScript({ content: STALLS });
  await p.goto('http://game.local/index.html?go=1&place=pub&mode=snd', { timeout: 180000 });
  await p.waitForFunction(() => { const b = document.getElementById('play-flat'); return window.RS && b && !b.disabled && b.offsetParent && !document.querySelector('#loadscreen.on'); }, null, { timeout: 180000, polling: 100 });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(1000);
  await ev(p, () => { const W = window.__w = {}, look = () => { const s = RS.director && RS.director.snd, t = performance.now(); if (s) { if (!W.open && s.pickOpen) W.open = t; if (W.eq && !W.hand && !s.pickOpen && s.vm && s.vm.visible && s.vm.userData.gun === W.want) W.hand = t; if (!W.go && s.phase === 'live') W.go = t; } requestAnimationFrame(look); }; look(); });
  const tap = async (sel) => { const [x, y] = await ev(p, (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await p.touchscreen.tap(x, y); };
  const n = await ev(p, () => __st.taps.length); await tap('#play-flat'); await p.waitForFunction(() => __w.open, null, { timeout: 60000, polling: 100 }); await sleep(1200);
  await tap('#sd-pick .nav.r'); await sleep(800); const m = await ev(p, () => { const s = RS.director.snd; __w.want = s.detailG; __w.eq = 1; return __st.taps.length; }); await tap('#sd-pick .acts .eq');
  await p.waitForFunction(() => __w.hand, null, { timeout: 30000, polling: 100 }).catch(() => {}); await p.waitForFunction(() => __w.go, null, { timeout: 60000, polling: 250 }).catch(() => {});
  const r = await ev(p, ([n, m]) => { const t = __st.taps[n], e = __st.taps[m]; return { open: Math.round(__w.open - t[0]), hand: Math.round(__w.hand - e[0]), want: __w.want, L: __st.between(t[0], __w.go || performance.now()).map(l => [l[1], ((l[0] - t[0]) / 1000).toFixed(1)]) }; }, [n, m]), sum = r.L.reduce((a, l) => a + l[0], 0);
  console.log(`  sndstart solo (4x slower phone): the shop's open ${r.open}ms after PLAY; EQUIP to the ${r.want} in hand ${r.hand}ms; PLAY to GO: ${r.L.length} stalls over 50ms, ${sum}ms in all, the worst ${r.L.slice(0, 5).map(l => `${l[0]}ms at ${l[1]}s`).join(', ')}`);
  C.ok(r.open <= OPEN, `solo: the shop opened ${r.open}ms after PLAY (more than ${OPEN})`); C.ok(r.hand <= HAND, `solo: the gun was in hand ${r.hand}ms after EQUIP (more than ${HAND})`);
  C.ok(!r.L.length || r.L[0][0] <= STALL, `solo: the game froze for ${r.L[0] && r.L[0][0]}ms, ${r.L[0] && r.L[0][1]}s after PLAY (more than ${STALL})`); C.ok(sum <= TOTAL, `solo: frozen for ${sum}ms in all between PLAY and GO (more than ${TOTAL})`);
  C.ok(!p.errors.length, 'solo: page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | ')); await p.context().close();
}

async function mp(b, C) {
  const host = await startRoomHost();
  try {
    const H = await newPage(b, PHONE), G = await newPage(b, PHONE); await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'chloe'); await readyUp(G); await sleep(800); await pickGame(H, 'garden', 'roam');
    await Promise.all([tapIn(H), tapIn(G)]);
    for (const p of [H, G]) { await ev(p, () => { RS.renderer.render = () => {}; }); await freeRun(p); }
    // a new S&D game from here, the way RESTART starts one: how long each took, and what the joiner sees
    const start = async (before) => { if (before) await ev(before[0], before[1]); await ev(H, () => { window.__t0 = Date.now(); RS.newGame('snd'); }); };
    const dealt = async (p, ms = 30000) => p.waitForFunction(() => RS.director.snd && RS.director.snd.round > 0 && RS.director.snd.phase === 'buy', null, { timeout: ms, polling: 50 }).then(() => true, () => false);
    // ---- both in: dealt as soon as they are
    // (the way a room starts one: the READY card, a second to tap it, START)
    await ev(H, () => window.__rc.begin('snd')); await G.waitForSelector('#rc-card .rc-ready', { timeout: 20000 }); await sleep(1000); await ev(G, () => document.querySelector('#rc-card .rc-ready').click());
    await H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 20000 }); await ev(H, () => { window.__t0 = Date.now(); document.querySelector('#rc-card .rc-go').click(); }); C.ok(await dealt(H) && await dealt(G), 'mp: the round was never dealt');
    const w = await ev(H, () => { const s = RS.director.snd; return { here: s.here ? s.here.size : -1, open: s.pickOpen, at: +s.H.roundStart.toFixed(2) }; }), g = await ev(G, () => RS.director.snd.pickOpen);
    console.log(`  sndstart mp: dealt ${w.at}s after the host's game was up`); C.ok(w.open && g, `mp: the shop's not open for both: host ${w.open}, joiner ${g}`); C.ok(w.at < 1.9, `mp: with everybody in, the teams were dealt after ${w.at}s (a fixed wait?)`);
    // ---- the joiner's EQUIP: in their hands before the host answers (the host's answer held back here)
    const buy = await ev(G, async () => { const s = RS.director.snd, ap = s.apply.bind(s), held = []; s.apply = (k, m) => { if (k === 'sdLoad') { held.push([k, m]); return; } return ap(k, m); };
      const me = s.mine(), id = me.load.P === 'cheese' ? 'mustard' : 'cheese'; document.querySelector(`#sd-pick .card[data-g="${id}"]`).click(); document.querySelector('#sd-pick .acts .eq').click();
      const now = { id, gun: s.my.gun, load: me.load.P, open: s.pickOpen, cash: s.cash[s.me] }; for (let i = 0; i < 60 && !held.some(h => String(h[1].id) === s.me); i++) await new Promise(r => setTimeout(r, 100)); const ans = held.filter(h => String(h[1].id) === s.me).length; s.apply = ap; for (const [k, m] of held) ap(k, m);
      return { ...now, ans, after: s.my.gun, cash2: s.cash[s.me], asks: s.asks ? s.asks.length : -1 }; });
    C.ok(buy.gun === buy.id && buy.load === buy.id && !buy.open, `mp: the joiner's gun waited for the host: ${JSON.stringify(buy)}`); C.ok(buy.ans === 1 && buy.after === buy.id && buy.cash === buy.cash2 && buy.asks === 0, `mp: the host's answer to it: ${JSON.stringify(buy)}`);
    C.ok(await ev(H, ([g, id]) => { const s = RS.director.snd, F = s.F.get(g); return s.H.load[g] && s.H.load[g].P === id && F.load.P === id; }, [await ev(G, () => RS.director.snd.me), buy.id]), 'mp: the host doesn\'t have the joiner\'s gun');
    // ---- the host says no: put back
    const no = await ev(H, () => { const s = RS.director.snd; s._buy = s.hostBuy; s.hostBuy = function (from) { const L = this.load(from); this.send('sdLoad', { id: from, p: L.P || '', s: L.S, c: 100, no: 1 }); }; return true; });
    const back = no && await ev(G, async () => { const s = RS.director.snd, was = s.my.slots.P.g, id = was === 'baguette' ? 'mustard' : 'baguette'; s.openPicker(); s.pickGun(id); const at = s.my.gun; for (let i = 0; i < 60 && s.my.slots.P && s.my.slots.P.g !== was; i++) await new Promise(r => setTimeout(r, 100)); return { was, id, at, now: s.my.slots.P && s.my.slots.P.g, load: s.mine().load.P, gun: s.my.gun }; });
    C.ok(back.at === back.id && back.now === back.was && back.load === back.was, `mp: a gun the host said no to: ${JSON.stringify(back)}`); await ev(H, () => { const s = RS.director.snd; s.hostBuy = s._buy; });
    // ---- somebody whose game never says it's up: the countdown, then on without them; and they find the shop open when they get here
    await start([G, () => { const n = RS.net, was = n.send.bind(n); window.__was = was; window.__shut = true; n.send = (m) => { if (window.__shut && m && m.t === 'sdHello') return; return was(m); }; window.__deaf = setInterval(() => { const s = RS.director.snd; if (s && !s._deaf) { s._deaf = true; const ap = s.apply.bind(s); s.apply = (k, m) => { if (window.__shut && k !== 'sdWait') return; return ap(k, m); }; } }, 5); }]);
    await H.waitForFunction(() => RS.director.snd && RS.director.snd.phase === 'wait', null, { timeout: 30000, polling: 20 }).catch(() => {}); await sleep(700);
    const txt = await ev(H, () => { const e = document.querySelector('#sd-teams'); return { on: e && e.classList.contains('on'), t: e ? e.querySelector('p').textContent : '', ph: RS.director.snd.phase }; }), t0 = Date.now(); C.ok(await dealt(H, 15000), 'mp: one slow player held the round up for good'); const waited = (Date.now() - t0) / 1000 + 0.7;
    C.ok(txt.ph !== 'wait' || (/GUESTY/.test(txt.t) && /\d/.test(txt.t)), `mp: the wait for a slow player isn't on the screen: ${JSON.stringify(txt)}`); C.ok(waited < 6, `mp: a slow player held everyone up for ${waited.toFixed(1)}s`);
    await sleep(1000); await ev(G, () => { window.__shut = false; clearInterval(window.__deaf); RS.net.send = window.__was; });
    C.ok(await dealt(G, 8000), 'mp: the slow player never got into the round'); await sleep(300); const late = await ev(G, () => { const s = RS.director.snd; return { open: s.pickOpen, left: +(s.endsAt - s.clock).toFixed(1), me: !!s.mine() }; });
    C.ok(late.me && late.open && late.left > 2, `mp: the slow player's shop: ${JSON.stringify(late)}`); console.log(`  sndstart mp: waited ${waited.toFixed(1)}s for a slow player ("${txt.t}"), who then had ${late.left}s of the shop`);
    for (const [n, p] of [['host', H], ['joiner', G]]) C.ok(!p.errors.length, `mp: ${n}'s page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } finally { await host.close(); }
}

export default async function () {
  const C = checker('sndstart'), b = await launch();
  for (const [k, f] of [['solo', solo], ['mp', mp]]) if (ONLY.includes(k)) await f(b, C).catch((e) => C.ok(false, `${k}: ` + String(e.stack || e).slice(0, 500)));
  await b.close(); return C.fails;
}
