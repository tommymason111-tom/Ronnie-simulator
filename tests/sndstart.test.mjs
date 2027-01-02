// SEARCH & DESTROY STARTS AT ONCE (the owner: "the team selecting takes way too long and also lags kits loading into the
// game; this should be instant"). Two upright phones, the pub.
//   mp     two real games in a room: the teams dealt as soon as both are in, not after a fixed wait; a joiner's gun in their hands
//          in the same moment they tap EQUIP, before the host has said a word; a gun the host says no to put back; somebody
//          whose game never says it's up holds the others up for the short countdown on the screen and no longer; and one
//          who arrives once the round's been dealt finds the shop open
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const PHONE = { width: 390, height: 844, mobile: true };

async function mp(b, C) {
  const host = await startRoomHost();
  try {
    const H = await newPage(b, PHONE), G = await newPage(b, PHONE); await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'chloe'); await readyUp(G); await sleep(800); await pickGame(H, 'garden', 'roam');
    await Promise.all([tapIn(H), tapIn(G)]);
    for (const p of [H, G]) { await ev(p, () => { RS.renderer.render = () => {}; }); await freeRun(p); }
    // a new S&D game from here, the way RESTART starts one: how long each took, and what the joiner sees
    const start = async (before) => { if (before) await ev(before[0], before[1]); await ev(H, () => { window.__t0 = Date.now(); RS.newGame('snd'); RS.net.send({ t: 'restart', mode: 'snd' }); }); };      // (and the joiner's with it, as main.js startForAll)
    const dealt = async (p, ms = 30000) => p.waitForFunction(() => RS.director.snd && RS.director.snd.round > 0 && RS.director.snd.phase === 'buy', null, { timeout: ms, polling: 50 }).then(() => true, () => false);
    // ---- both in: dealt as soon as they are
    // (the way a room starts one: the READY card, a second to tap it, START)
    await ev(H, () => window.__rc.begin('snd')); await G.waitForSelector('#rc-card .rc-ready', { timeout: 20000 }); await sleep(1000); await ev(G, () => document.querySelector('#rc-card .rc-ready').click());
    await H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 20000 }); await ev(H, () => { window.__t0 = Date.now(); document.querySelector('#rc-card .rc-go').click(); }); C.ok(await dealt(H) && await dealt(G), 'mp: the round was never dealt');
    const w = await ev(H, () => { const s = RS.director.snd; return { here: s.here ? s.here.size : -1, open: s.pickOpen, cover: !!s.covering, due: s.botsDue ? s.botsDue.length : -1, bots: [...s.F.values()].filter(f => f.bot).length, at: +s.H.roundStart.toFixed(2) }; }), g = await ev(G, () => RS.director.snd.pickOpen);
    console.log(`  sndstart mp: dealt ${w.at}s after the host's game was up, the shop open with ${w.due} of ${w.bots} bots still to come in behind it`); C.ok(!w.cover, 'mp: PICKING TEAMS is still up over the open shop'); C.ok(w.open && g, `mp: the shop's not open for both: host ${w.open}, joiner ${g}`); C.ok(w.at < 1.9, `mp: with everybody in, the teams were dealt after ${w.at}s (a fixed wait?)`);
    // ---- the joiner's EQUIP: in their hands before the host answers (the host's answer held back here)
    const buy = await ev(G, async () => { const s = RS.director.snd, ap = s.apply.bind(s), held = []; s.apply = (k, m) => { if (k === 'sdLoad') { held.push([k, m]); return; } return ap(k, m); };
      const me = s.mine(), id = me.load.P === 'cheese' ? 'mustard' : 'cheese'; document.querySelector(`#sd-pick .card[data-g="${id}"]`).click(); const had = s.puppets.size; document.querySelector('#sd-pick .acts .eq').click(); const more = s.puppets.size - had;
      const now = { id, gun: s.my.gun, load: me.load.P, open: s.pickOpen, cash: s.cash[s.me], more }; for (let i = 0; i < 60 && !held.some(h => String(h[1].id) === s.me); i++) await new Promise(r => setTimeout(r, 100)); const ans = held.filter(h => String(h[1].id) === s.me).length; s.apply = ap; for (const [k, m] of held) ap(k, m);
      return { ...now, ans, after: s.my.gun, cash2: s.cash[s.me], asks: s.asks ? s.asks.length : -1 }; });
    C.ok(buy.gun === buy.id && buy.load === buy.id && !buy.open, `mp: the joiner's gun waited for the host: ${JSON.stringify(buy)}`); C.ok(buy.ans === 1 && buy.after === buy.id && buy.cash === buy.cash2 && buy.asks === 0, `mp: the host's answer to it: ${JSON.stringify(buy)}`);
    C.ok(buy.more === 0, `mp: EQUIP waited for ${buy.more} more bodies to be made (ten seconds of it on a slow phone)`);
    C.ok(await ev(H, ([g, id]) => { const s = RS.director.snd, F = s.F.get(g); return s.H.load[g] && s.H.load[g].P === id && F.load.P === id; }, [await ev(G, () => RS.director.snd.me), buy.id]), 'mp: the host doesn\'t have the joiner\'s gun');
    // ---- the host says no: put back
    const no = await ev(H, () => { const s = RS.director.snd; s._buy = s.hostBuy; s.hostBuy = function (from) { const L = this.load(from); this.send('sdLoad', { id: from, p: L.P || '', s: L.S, c: 100, no: 1 }); }; return true; });
    const back = no && await ev(G, async () => { const s = RS.director.snd, was = s.my.slots.P.g, id = was === 'baguette' ? 'mustard' : 'baguette'; s.openPicker(); s.pickGun(id); const at = s.my.gun; for (let i = 0; i < 60 && s.my.slots.P && s.my.slots.P.g !== was; i++) await new Promise(r => setTimeout(r, 100)); return { was, id, at, now: s.my.slots.P && s.my.slots.P.g, load: s.mine().load.P, gun: s.my.gun }; });
    C.ok(back.at === back.id && back.now === back.was && back.load === back.was, `mp: a gun the host said no to: ${JSON.stringify(back)}`); await ev(H, () => { const s = RS.director.snd; s.hostBuy = s._buy; });
    // ---- everybody's there in the end, on both, a body at a time (none of them made in the moment the round goes live)
    for (const [n, p] of [['host', H], ['joiner', G]]) { const all = await p.waitForFunction(() => { const s = RS.director.snd; if (!s) return false; if (s.phase === 'live' && !s._go) s._go = { due: s.botsDue.length, n: s.puppets.size }; return s._go && [...s.F.values()].every(f => !f.bot || !f.alive || (s.puppets.get(f.id) && s.puppets.get(f.id).c.rag.mesh)) ? s._go : false; }, null, { timeout: 60000, polling: 50 }).then(h => h.jsonValue(), () => null);
      C.ok(all, `mp: the ${n}'s bots never all turned up`); if (all) console.log(`  sndstart mp: the ${n}'s round went live with ${all.due} of its bots' bodies still to come`); }
    // ---- a joiner whose screen hasn't got everybody's body yet: their game says so, and the host's bots can't hurt them (a player still can); all in, they can
    { const id = await ev(G, () => { const s = RS.director.snd; s.undrawn = () => 2; return s.me; }), said = (n) => H.waitForFunction(([id, n]) => (RS.director.snd.unseen.get(id) || 0) === n, [id, n], { timeout: 10000, polling: 50 }).then(() => true, () => false);
      const hit = () => ev(H, (id) => { const s = RS.director.snd, V = s.F.get(id), foe = [...s.F.values()].find(f => f.bot && f.team !== V.team), was = [s.phase, s.goAt, V.alive]; s.phase = 'live'; s.goAt = s.clock; V.alive = true; V.hp = 100; s.hostDamage(id, foe.id, 10, 0, null, null); const bot = 100 - V.hp; s.hostDamage(id, s.me, 10, 0, null, null); const all = 100 - V.hp; [s.phase, s.goAt, V.alive] = was; return { bot, player: all - bot }; }, id);
      const a = await said(2), x = await hit(); await ev(G, () => { delete RS.director.snd.undrawn; }); const c = await said(0), y = await hit(); C.ok(a && c && x.bot === 0 && x.player === 10 && y.bot === 10, `mp: a joiner hurt by a bot they can't see: ${JSON.stringify({ a, x, c, y })}`); }
    // ---- GO, the first round, waits for a joiner whose screen hasn't got the other side yet: said on both screens, the shop open and working all along, GO as soon as
    //      they've got them; nobody who's left or whose game says nothing (an older one) is waited for, and nobody for more than eight seconds
    { await start(); const both = await Promise.all([dealt(H), dealt(G)]), id = await ev(G, () => { const s = RS.director.snd; s.undrawn = () => 3; return s.me; }); await H.waitForFunction((id) => RS.director.snd.unseen.get(id) === 3, id, { timeout: 10000, polling: 50 }).catch(() => {});
      await ev(H, () => { const s = RS.director.snd; s.undrawn = () => 0; s.H.ends = s.H.due = s.clock + 0.5; }); const words = (p) => p.waitForFunction(() => { const s = RS.director.snd, e = document.querySelector('#sd-pick .rb .rt small'); return s.phase === 'buy' && s.pickOpen && e && e.textContent === 'WAITING FOR GUESTY'; }, null, { timeout: 5000, polling: 30 }).then(() => true, () => false);
      const said = await Promise.all([words(H), words(G)]), t0 = Date.now(), shop = await ev(G, async () => { const s = RS.director.snd, g = s.my.gun === 'cheese' ? 'mustard' : 'cheese'; const c = document.querySelector(`#sd-pick .card[data-g="${g}"]`); const open = s.pickOpen; if (c) c.click(); document.querySelector('#sd-pick .acts .eq').click(); return { g, got: s.my.gun, open, left: +(s.endsAt - s.clock).toFixed(1) }; });      // (a card's tap shows it, EQUIP takes it)
      await sleep(1500);
      const mid = await ev(H, (id) => { const s = RS.director.snd, was = new Map(s.unseen), P = s.net.players.get(id), k = [s.H.ends, s.H.wt, s.H.clockT], o = { phase: s.phase, load: (s.H.load[id] || {}).P }; s.unseen.clear(); o.old = s.holdGo(s.H, s.clock); s.unseen = was; s.net.players.delete(id); o.left = s.holdGo(s.H, s.clock); s.net.players.set(id, P); o.on = s.holdGo(s.H, s.clock); const at = s.H.held; s.H.held -= 8000; o.late = s.holdGo(s.H, s.clock); s.H.held = at; [s.H.ends, s.H.wt, s.H.clockT] = k; return o; }, id);
      await ev(G, () => { RS.director.snd.undrawn = () => 0; }); const live = (p) => p.waitForFunction(() => RS.director.snd.phase === 'live' && !RS.director.snd.goWait, null, { timeout: 5000, polling: 30 }).then(() => true, () => false), go = await Promise.all([live(H), live(G)]), held = (Date.now() - t0) / 1000;
      C.ok(both.every(Boolean) && said.every(Boolean), `mp: GO held for GUESTY isn't said on the screens: ${both} ${said}`); C.ok(shop.open && shop.got === shop.g && shop.left > 3 && mid.load === shop.g, `mp: the shop while GO's held: ${JSON.stringify({ shop, mid })}`);
      C.ok(mid.phase === 'buy' && mid.on && !mid.old && !mid.left && !mid.late, `mp: who GO's held for: ${JSON.stringify(mid)}`); C.ok(go.every(Boolean) && held < 6, `mp: GO after they had everybody: ${go}, ${held.toFixed(1)}s`); console.log(`  sndstart mp: GO held for GUESTY, in words on both screens, and off ${held.toFixed(1)}s later, once theirs had everybody`); }
    // ---- somebody whose game never says it's up: the countdown, then on without them; and they find the shop open when they get here
    const shut = [G, () => { const n = RS.net, was = n.send.bind(n); window.__was = was; window.__shut = true; n.send = (m) => { if (window.__shut && m && m.t === 'sdHello') return; return was(m); }; window.__deaf = setInterval(() => { const s = RS.director.snd; if (s && !s._deaf) { s._deaf = true; const ap = s.apply.bind(s); s.apply = (k, m) => { if (window.__shut && k !== 'sdWait') return; return ap(k, m); }; } }, 5); }];
    await start(shut);
    await H.waitForFunction(() => RS.director.snd && RS.director.snd.phase === 'wait', null, { timeout: 30000, polling: 20 }).catch(() => {}); await sleep(700);
    const txt = await ev(H, () => { const e = document.querySelector('#sd-teams'); return { on: e && e.classList.contains('on'), t: e ? e.querySelector('p').textContent : '', ph: RS.director.snd.phase }; }), t0 = Date.now(); C.ok(await dealt(H, 15000), 'mp: one slow player held the round up for good'); const waited = (Date.now() - t0) / 1000 + 0.7;
    C.ok(txt.ph !== 'wait' || (/GUESTY/.test(txt.t) && /\d/.test(txt.t)), `mp: the wait for a slow player isn't on the screen: ${JSON.stringify(txt)}`); C.ok(waited < 6, `mp: a slow player held everyone up for ${waited.toFixed(1)}s`);
    await sleep(1000); await ev(G, () => { window.__shut = false; clearInterval(window.__deaf); RS.net.send = window.__was; });
    C.ok(await dealt(G, 8000), 'mp: the slow player never got into the round'); await sleep(300); const late = await ev(G, () => { const s = RS.director.snd; return { open: s.pickOpen, left: +(s.endsAt - s.clock).toFixed(1), me: !!s.mine() }; });
    C.ok(late.me && late.open && late.left > 2, `mp: the slow player's shop: ${JSON.stringify(late)}`); console.log(`  sndstart mp: waited ${waited.toFixed(1)}s for a slow player ("${txt.t}"), who then had ${late.left}s of the shop`);
    // ---- somebody who gets in (or is back from a reload) long after GO: the host's bots leave them alone from their hello till their screen has the other side, and twenty seconds at most from
    //      when they're in; then they're fair game. Somebody who was in all along isn't let off again
    { await start(shut); const dealtH = await dealt(H, 15000), id = await ev(G, () => RS.net.id); await ev(H, () => { const s = RS.director.snd; s.undrawn = () => 0; s.botsFrozen = true; s.H.ends = s.clock; }); await H.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 10000, polling: 50 }).catch(() => {});
      await ev(H, () => { const s = RS.director.snd; s.H.ends = s.clock + 900; s.goAt = s.clock - 60; }); const hurt = () => ev(H, (id) => { const s = RS.director.snd, V = s.F.get(id), foe = V && [...s.F.values()].find(f => f.bot && f.team !== V.team); if (!V || !foe) return { none: true }; const was = [V.alive, V.hp]; V.alive = true; V.hp = 100; s.hostDamage(id, foe.id, 10, 0, null, null); const n = 100 - V.hp; [V.alive, V.hp] = was; return n; }, id);
      const hello = (u) => ev(H, ([id, u]) => { const s = RS.director.snd; s.handlers.sdHello({ t: 'sdHello', u }, s.net.players.get(id)); }, [id, u]), old = (await hello(undefined), await hurt()), early = (await hello(1), await hurt());
      await ev(G, () => { const s = RS.director.snd; s.undrawn = () => 2; window.__shut = false; clearInterval(window.__deaf); RS.net.send = window.__was; }); const inn = await G.waitForFunction(() => RS.director.snd.phase === 'live' && !!RS.director.snd.mine(), null, { timeout: 15000, polling: 50 }).then(() => true, () => false); await sleep(400); const undrawn = await hurt(), own = await ev(G, () => { const s = RS.director.snd; return s.clock - s.goAt < 20 && s.blind(s.me); });
      const out = await ev(H, (id) => { const s = RS.director.snd, at = s.inAt.get(id); s.inAt.set(id, s.clock - 21); const b = s.blind(id); s.inAt.set(id, at); return b; }, id); await ev(G, () => { delete RS.director.snd.undrawn; }); await H.waitForFunction((id) => RS.director.snd.unseen.get(id) === 0, id, { timeout: 20000, polling: 50 }).catch(() => {}); const drawn = await hurt();
      C.ok(dealtH && inn && old === 10 && early === 0 && undrawn === 0 && own && !out && drawn === 10, `mp: in long after GO, and the bots: ${JSON.stringify({ dealtH, inn, old, early, undrawn, own, out, drawn })}`); console.log(`  sndstart mp: in a minute after GO, hurt by a bot before they're in ${early}, before they can see it ${undrawn}, after ${drawn}`); }
    // ---- the joiner turns into somebody else, twice, while bodies are still being made: the last one's who they are, on both screens, and the first is never finished
    await start(); const up = await Promise.all([H, G].map(p => p.waitForFunction(() => { const s = RS.director.snd; return s && s.phase === 'buy' && s.botsDue.length > 0; }, null, { timeout: 20000, polling: 20 }).then(() => true, () => false)));
    const be = (id) => ev(G, (id) => { document.getElementById('pause-char').click(); const b = document.querySelector(`#pause-char-grid button[data-id="${id}"]`); if (b) b.click(); return !!b; }, id), ids = await ev(G, () => { return ['ben', 'noah', 'dylan', 'harry', 'alfie'].filter(c => c !== RS.net.char).slice(0, 2); });
    const turned = await be(ids[0]); await sleep(150); await ev(H, () => { window.__mid = [...RS.net.players.values()].map(p => p.avatar && p.avatar.c.rag); }); await be(ids[1]);
    const gid = await ev(G, () => RS.net.id), who = await H.waitForFunction(([gid, c]) => { const p = RS.net.players.get(gid), g = p && p.avatar && p.avatar.c.rag; return p.char === c && g && g.mesh && g.group.parent ? { left: window.__mid.filter(x => x && x !== g && x.group.parent).length } : false; }, [gid, ids[1]], { timeout: 40000, polling: 100 }).then(h => h.jsonValue(), () => null);
    const own = await G.waitForFunction(() => { const b = RS.director.snd.g.selfBody(); return b && b.c.rag.mesh && !RS.director.snd.undrawn(); }, null, { timeout: 60000, polling: 100 }).then(() => true, () => false);
    C.ok(up.every(Boolean) && turned && who && !who.left && own, `mp: the joiner became somebody else while bodies were being made: ${JSON.stringify({ up, turned, who, own })}`)
    for (const [n, p] of [['host', H], ['joiner', G]]) C.ok(!p.errors.length, `mp: ${n}'s page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } finally { await host.close(); }
}

export default async function () {
  const C = checker('sndstart'), b = await launch();
  await mp(b, C).catch((e) => C.ok(false, 'mp: ' + String(e.stack || e).slice(0, 500)));
  await b.close(); return C.fails;
}
