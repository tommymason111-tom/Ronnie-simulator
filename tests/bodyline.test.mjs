// SEVEN REAL PLAYERS' SEARCH & DESTROY: whose body comes first (js/snd.js bodyRest / nextBody). One phone, upright, in a room of its own with six fake players (js/fakeplayers.js), and bots.
//   shop   every body but yours gone, all of them wanted at once: made one at a time, each whole before the next is begun, the other side's players first, then its bots, then your
//          own side's players, then its bots. And with some of the other side still not drawn, GO waits (holdGo)
//   live   the same six players turning up at once in a live round (what a phone that's reloaded sees): each made in one go, none in pieces, all of them drawn within seconds
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('bodyline'), N = 6, host = await startRoomHost(), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a);
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} }); await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 90000, polling: 300 });
    await ev(() => document.getElementById('room-go').click()); await sleep(400); await ev(() => { document.querySelector('.scene[data-id="garden"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500); await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), up = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (up) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return up && !RS.player.menuLock; }, null, { timeout: 240000, polling: 300 });
    await ev(() => { RS.renderer.render = () => {}; RS.newGame('snd'); }); await p.waitForFunction(() => { const s = RS.director.snd; return s && s.phase === 'buy' && s.F.size > 7; }, null, { timeout: 60000, polling: 50 });
    // (every body but yours let go of: the players' come back by themselves with their next move, net.js; the bots' as at the deal)
    await ev(() => { const s = RS.director.snd, P = [...RS.net.players.values()], mt = s.mine().team; s.botsFrozen = true; s.H.ends = s.H.due = s.clock + 6; s.endsAt = s.H.ends;
      window.__gone = () => { for (const p of P) if (p.avatar) { p.avatar.dispose(); p.avatar = null; } }; window.__W = { began: [], whole: {}, pieces: {}, t0: 0 };
      const kind = (id) => { const f = s.F.get(id); return (f && f.team === mt ? 'our ' : 'their ') + (f && f.bot ? 'bot' : 'player'); }, rags = () => [...P.map(p => [String(p.id), p.avatar]), ...s.puppets].filter(e => e[1] && e[1].c); window.__kind = kind;
      const nb = s.nextBody.bind(s); s.nextBody = () => { const was = s.line.own, wasDone = !was || was.gone || !!was.mesh; nb(); const g = s.line.own; if (g && g !== was) { const e = rags().find(e => e[1].c.rag === g); if (e) __W.began.push([e[0], kind(e[0]), wasDone]); } };
      const br = s.bodyRest.bind(s); s.bodyRest = (shown, g) => { const r = br(shown, g), e = r && rags().find(e => e[1].c.rag === g); if (e) __W.pieces[e[0]] = (__W.pieces[e[0]] || 0) + 1; return r; };
      __W.iv = setInterval(() => { for (const [id, a] of rags()) if (a.c.rag.mesh && !__W.whole[id]) __W.whole[id] = Math.round(performance.now() - __W.t0); }, 10);
      __gone(); for (const [, pu] of s.puppets) pu.dispose(); s.puppets.clear(); s.botsDue = [...s.F.values()].filter(f => f.bot).map(f => f.id); s.botLast = { pu: null, t: s.clock }; __W.t0 = performance.now(); });
    const inAll = () => p.waitForFunction(() => [...RS.director.snd.F.keys()].every(id => id === RS.director.snd.me || __W.whole[id]), null, { timeout: 90000, polling: 50 }).then(() => true, () => false);
    const held = await p.waitForFunction(() => { const s = RS.director.snd; return s.phase === 'live' || (s.goWait && s.undrawn() > 0) ? { live: s.phase === 'live', due: s.undrawn(), said: s.goWait } : false; }, null, { timeout: 40000, polling: 20 }).then(h => h.jsonValue(), () => null);
    const all = await inAll(), shop = await ev(() => ({ began: __W.began, whole: Object.entries(__W.whole).sort((a, b) => a[1] - b[1]).map(([id, t]) => [id, __kind(id), t]), pieces: __W.pieces, me: RS.director.snd.me }));
    const RANK = ['their player', 'their bot', 'our player', 'our bot'], order = shop.whole.map(e => RANK.indexOf(e[1])), first = shop.began.filter(e => e[0] !== shop.me); console.log('  bodyline shop:', shop.whole.map(e => `${e[1]} ${(e[2] / 1000).toFixed(1)}s`).join(', '), '| GO', JSON.stringify(held));
    C.ok(all, `not everybody was ever drawn: ${JSON.stringify(shop.whole)}`); C.ok(order.every((r, i) => !i || r >= order[i - 1]) && order.filter(r => r === 0).length >= 3, `whose body came first: ${shop.whole.map(e => e[1]).join(', ')}`);
    C.ok(first.every(e => e[2]) && new Set(first.map(e => e[0])).size === first.length, `a body begun before the last one was whole: ${JSON.stringify(first)}`); C.ok(held && (!held.live || !held.due), `GO with ${held && held.due} of the other side not drawn: ${JSON.stringify(held)}`);
    // ---- a live round: all six turn up at once
    await ev(() => { const s = RS.director.snd; if (s.phase === 'buy') s.H.ends = s.clock; }); await p.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 20000, polling: 50 }); await sleep(300);
    await ev(() => { const s = RS.director.snd; s.H.ends = s.clock + 900; for (const f of s.F.values()) f.alive = true; __W.whole = Object.fromEntries([...s.puppets.keys()].map(id => [id, 1])); __W.pieces = {}; __gone(); __W.t0 = performance.now(); });
    const back = await inAll(), live = await ev(() => ({ whole: Object.entries(__W.whole).filter(e => e[1] > 1).sort((a, b) => a[1] - b[1]).map(([id, t]) => [id, __kind(id), t, __W.pieces[id] || 0]), phase: RS.director.snd.phase }));
    console.log('  bodyline live:', live.whole.map(e => `${e[1]} ${(e[2] / 1000).toFixed(1)}s (${e[3]} rests)`).join(', ')); const o2 = live.whole.map(e => RANK.indexOf(e[1]));
    C.ok(back && live.whole.length === N && live.phase === 'live', `live: not every player was drawn: ${JSON.stringify(live)}`); C.ok(live.whole.every(e => e[3] <= 1), `live: a player's body made in pieces: ${JSON.stringify(live.whole)}`); C.ok(o2.every((r, i) => !i || r >= o2[i - 1]), `live: whose came first: ${live.whole.map(e => e[1]).join(', ')}`);
    C.ok(!live.whole.length || live.whole[live.whole.length - 1][2] < 15000, `live: the last of the six drawn after ${JSON.stringify(live.whole[live.whole.length - 1])}`);
    // ---- the match left with bodies still waiting their turn: they're finished in whatever comes next (it's the same players), and nobody's stuck
    await ev(() => { __gone(); }); await sleep(60); await ev(() => RS.newGame('roam')); C.ok(await p.waitForFunction(() => [...RS.net.players.values()].every(q => q.avatar && q.avatar.c.rag.mesh), null, { timeout: 60000, polling: 100 }).then(() => true, () => false), 'players left without a body by leaving the match');
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); } finally { await b.close(); await host.close(); }
  return C.fails;
}
