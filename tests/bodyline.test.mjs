// SEVEN REAL PLAYERS' SEARCH & DESTROY: whose body comes first (js/snd.js bodyRest / botsCome). One phone, upright, in a room of its own with six fake players (js/fakeplayers.js), and bots.
//   start  the match begun with nobody's body made (a page that's just loaded): every real player drawn by the time the shop's open, each made in one go, none in pieces; the bots after
//          them, one at a time, each whole before the next, the other side's first. And with some of the other side still not drawn, GO waits (holdGo)
//   live   the same six players turning up at once in a live round (what a phone that's reloaded sees): each made in one go, all of them drawn within seconds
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
    // (every player's body let go of as the match begins: they come back by themselves with their next move, net.js. The bots' are made as the teams are dealt)
    await ev(() => { RS.renderer.render = () => {}; const W = window.__W = { whole: {}, pieces: {}, t0: performance.now(), open: 0, atOpen: null, two: 0 }, S = () => RS.director.snd, P = () => [...RS.net.players.values()];
      window.__kind = (id) => { const s = S(), f = s.F.get(id), mt = s.mine().team; return (f && f.team === mt ? 'our ' : 'their ') + (f && f.bot ? 'bot' : 'player'); }; const rags = () => [...P().map(p => [String(p.id), p.avatar]), ...(S() ? S().puppets : [])].filter(e => e[1] && e[1].c);
      window.__gone = () => { for (const p of P()) if (p.avatar) { p.avatar.dispose(); p.avatar = null; } }; RS.newGame('snd'); __gone(); W.t0 = performance.now(); const s = S(), br = s.bodyRest.bind(s); s.botsFrozen = true;
      s.bodyRest = (g) => { const r = br(g), e = r && rags().find(e => e[1].c.rag === g); if (e) W.pieces[e[0]] = (W.pieces[e[0]] || 0) + 1; return r; };
      const sr = s.startRound.bind(s); s.startRound = (...a) => { const r = sr(...a); if (!W.atOpen) { W.open = Math.round(performance.now() - W.t0); W.atOpen = P().filter(p => p.avatar && p.avatar.c.rag.mesh).length; } return r; };
      W.iv = setInterval(() => { const R = rags(); if (S() && [...S().puppets.values()].filter(u => !u.c.rag.mesh).length > 1) W.two++; for (const [id, a] of R) if (a.c.rag.mesh && !W.whole[id]) W.whole[id] = Math.round(performance.now() - W.t0); }, 10); });
    const inAll = () => p.waitForFunction(() => { const s = RS.director.snd; return s && s.F.size > 7 && [...s.F.keys()].every(id => id === s.me || __W.whole[id]); }, null, { timeout: 90000, polling: 50 }).then(() => true, () => false);
    const go = await p.waitForFunction(() => { const s = RS.director.snd; return s.phase === 'live' ? { due: s.undrawn() } : false; }, null, { timeout: 60000, polling: 20 }).then(h => h.jsonValue(), () => null);
    const all = await inAll(), st = await ev(() => ({ whole: Object.entries(__W.whole).sort((a, b) => a[1] - b[1]).map(([id, t]) => [id, __kind(id), t, __W.pieces[id] || 0]), open: __W.open, atOpen: __W.atOpen, two: __W.two }));
    const RANK = ['their player', 'our player', 'their bot', 'our bot'], real = st.whole.filter(e => /player/.test(e[1])), bots = st.whole.filter(e => /bot/.test(e[1])), o1 = bots.map(e => RANK.indexOf(e[1]));
    console.log(`  bodyline start: the shop open at ${(st.open / 1000).toFixed(1)}s with ${st.atOpen} of ${N} players drawn |`, st.whole.map(e => `${e[1]} ${(e[2] / 1000).toFixed(1)}s (${e[3]} rests)`).join(', '), '| at GO', JSON.stringify(go));
    // (seven of us in the garden, four a side: one bot. Several in turn is bodybehind's)
    C.ok(all && real.length === N && bots.length >= 1, `not everybody was ever drawn: ${JSON.stringify(st.whole)}`); C.ok(st.atOpen === N, `the shop opened with ${st.atOpen} of the ${N} players drawn`); C.ok(real.every(e => !e[3]), `a real player's body made in pieces: ${JSON.stringify(real)}`);
    C.ok(bots.every(e => e[3] > 4) && !st.two, `the bots' bodies aren't made a piece at a time, one bot at a time: ${JSON.stringify(bots)} (two at once ${st.two} times)`); C.ok(o1.every((r, i) => !i || r >= o1[i - 1]), `whose bots came first: ${bots.map(e => e[1]).join(', ')}`); C.ok(go && !go.due, `GO with ${go && go.due} of the other side not drawn`);
    // ---- a live round: all six turn up at once
    await ev(() => { const s = RS.director.snd; if (s.phase === 'buy') s.H.ends = s.clock; }); await p.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 20000, polling: 50 }); await sleep(300);
    await ev(() => { const s = RS.director.snd; s.H.ends = s.clock + 900; for (const f of s.F.values()) f.alive = true; __W.whole = Object.fromEntries([...s.puppets.keys()].map(id => [id, 1])); __W.pieces = {}; __gone(); __W.t0 = performance.now(); });
    const back = await inAll(), live = await ev(() => ({ whole: Object.entries(__W.whole).filter(e => e[1] > 1).sort((a, b) => a[1] - b[1]).map(([id, t]) => [id, __kind(id), t, __W.pieces[id] || 0]), phase: RS.director.snd.phase }));
    console.log('  bodyline live:', live.whole.map(e => `${e[1]} ${(e[2] / 1000).toFixed(1)}s (${e[3]} rests)`).join(', '));
    C.ok(back && live.whole.length === N && live.phase === 'live', `live: not every player was drawn: ${JSON.stringify(live)}`); C.ok(live.whole.every(e => !e[3]), `live: a player's body made in pieces: ${JSON.stringify(live.whole)}`);
    C.ok(!live.whole.length || live.whole[live.whole.length - 1][2] < 15000, `live: the last of the six drawn after ${JSON.stringify(live.whole[live.whole.length - 1])}`);
    // ---- the match left as the players' bodies are being made: they're there in whatever comes next
    await ev(() => { __gone(); }); await sleep(60); await ev(() => RS.newGame('roam')); C.ok(await p.waitForFunction(() => [...RS.net.players.values()].every(q => q.avatar && q.avatar.c.rag.mesh), null, { timeout: 60000, polling: 100 }).then(() => true, () => false), 'players left without a body by leaving the match');
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); } finally { await b.close(); await host.close(); }
  return C.fails;
}
