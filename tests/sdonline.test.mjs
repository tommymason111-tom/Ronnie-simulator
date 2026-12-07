// A PHONE WHOSE LINE IS DOWN AS SEARCH & DESTROY STARTS still plays the room's game (2.31.295). S&D decided once, as it
// started, whether it was in a room, from whether the line was up that moment: a guest whose connection blipped just
// then (a phone network's hiccup while the level loaded) played the whole match on its own against bots, never hearing
// the room again (and a host's room waited for a round that never came). Two phones in a room on the local room server:
// the guest's (SIMULATED) network goes out just before it taps PLAY; once it's back, it's in the host's round, with the
// same fighters as the host's game. Then MID-ROUND (2.31.305): its line breaks while two are killed; back, its game has
// them down with the host's kills and deaths, and it's still where it stood.
import { checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { labLaunch, labPage } from './lib/mplab.mjs';
import { workerWith, SLOW_MACHINE } from './lib/stress.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './lib/room.mjs';

export default async function () {
  const C = checker('sdonline'), host = await startRoomHost({ worker: workerWith(SLOW_MACHINE) }), b = await labLaunch();
  try {
    const H = await labPage(b, host, { key: 'H' }), G = await labPage(b, host, { key: 'G' });
    await openMenu(H, H.relay); await openMenu(G, G.relay);
    const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'ethan'); await readyUp(G);
    await H.waitForFunction(() => { const n = window.ronnieMP.net; return n.players.size === 1 && [...n.players.values()].every(q => q.ready); }, null, { timeout: 60000, polling: 300 });
    await pickGame(H, 'pub', 'snd');
    await tapIn(H, 300000);
    // the guest's level built, PLAY up: its network goes out, and it notices (its line's 'reconnecting')
    await G.waitForFunction(() => { const st = document.getElementById('start'), bt = document.querySelector('#play-flat'); return window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone') && bt && bt.offsetParent; }, null, { timeout: 300000, polling: 500 });
    host.links.outage('G', 30000);
    const down = await G.waitForFunction(() => window.ronnieMP.net.status === 'reconnecting', null, { timeout: 25000, polling: 300 }).then(() => true, () => false);
    C.ok(down, 'the guest never noticed its network was out');
    await tapIn(G, 60000);
    const at = await ev(G, () => { const s = RS.director.snd, n = ronnieMP.net; return { online: s && s.online, host: s && s.host, me: s && s.me, id: n.id, net: n.status }; });
    C.ok(at.net !== 'on', `inconclusive: the guest's line was back before S&D started (${JSON.stringify(at)})`);
    C.ok(at.online && at.me === at.id, `S&D started while the line was down thinks it's on its own: ${JSON.stringify(at)}`);
    C.ok(!at.host, `the guest's game thinks it's the host (hosting moved while a game loaded?): ${JSON.stringify(at)}`);
    // back: in the host's round, the same fighters
    const back = await G.waitForFunction(() => { const s = RS.director.snd; return ronnieMP.net.status === 'on' && s && s.phase !== 'wait' && s.round >= 1; }, null, { timeout: 90000, polling: 500 }).then(() => true, () => false);
    await sleep(2000);
    const look = (p) => ev(p, () => { const s = RS.director.snd; return { me: s.me, round: s.round, phase: s.phase, ids: [...s.F.keys()].sort(), sc: s.sc }; });
    const h = await look(H), g = await look(G);
    C.ok(back, `the guest never got into the room's S&D once its line was back: ${JSON.stringify(g)}`);
    C.ok(JSON.stringify(h.ids) === JSON.stringify(g.ids) && h.ids.includes(g.me) && g.ids.includes(h.me), `the guest's fighters aren't the host's: host ${JSON.stringify(h.ids)} guest ${JSON.stringify(g.ids)}`);
    console.log(`  guest's line down as S&D started (${at.net}): online ${at.online}, host ${at.host}; back: round ${g.round} ${g.phase}, ${g.ids.length} fighters (host ${h.ids.length})`);
    // ---- mid-round: the guest's line drops while two are killed; back, its game has them down with the host's counts, and
    // it's still where it stood (not dealt in again at its spawn). It used to never hear: the dead stood about alive on that
    // phone, its scoreboard wrong for the rest of the match (2.31.305; stress20 E found it)
    await H.waitForFunction(() => { const s = RS.director.snd; s.botsFrozen = true; if (s.phase === 'buy') s.H.ends = s.clock; return s.phase === 'live'; }, null, { timeout: 60000, polling: 500 });
    await G.waitForFunction(() => RS.director.snd.phase === 'live' && ronnieMP.net.status === 'on', null, { timeout: 30000, polling: 300 });
    await ev(G, () => { const s = RS.director.snd; for (let i = 0; i < 2; i++) { s.pinAt = null; s.respawnAt(s.M.A[0], s.M.A[1]); RS.sim(1 / 30); } });      // (away from its spawn: a deal-in again would show)
    const where = () => ev(G, () => [RS.player.head.x, RS.player.head.z]), before = await where();
    host.links.outage('G', 6000); host.links.cut('G');      // (the line breaks, and its way back in waits out the network)
    const cutOff = await G.waitForFunction(() => ronnieMP.net.status === 'reconnecting', null, { timeout: 5000, polling: 100 }).then(() => true, () => false);
    C.ok(cutOff, `inconclusive: the guest's game never noticed its line was cut`);
    const gone = await ev(H, () => { const s = RS.director.snd, out = []; for (const t of ['R', 'B']) { const b = [...s.F.values()].find(f => f.bot && f.alive && f.team === t); if (b) { s.hostKill(b.id, s.me, false, '', null, 0); out.push(b.id); } } return out; });
    const resync = await G.waitForFunction((ids) => { const s = RS.director.snd; return ronnieMP.net.status === 'on' && ids.every(id => s.F.get(id) && !s.F.get(id).alive); }, gone, { timeout: 60000, polling: 500 }).then(() => true, () => false);
    await sleep(500);
    const kd = (p) => ev(p, () => { const s = RS.director.snd; return { ph: s.phase, r: s.round, F: Object.fromEntries([...s.F].sort().map(([id, f]) => [id, [f.alive ? 1 : 0, f.k || 0, f.d || 0]])) }; });
    const h2 = await kd(H), g2 = await kd(G), after = await where(), moved = Math.hypot(after[0] - before[0], after[1] - before[1]);
    C.ok(gone.length === 2, `no bots to kill: ${JSON.stringify(gone)}`);
    C.ok(resync, `back after its line dropped mid-round, the guest's game still has the dead up: ${JSON.stringify(gone.map(id => g2.F[id]))}`);
    C.ok(JSON.stringify(h2.F) === JSON.stringify(g2.F) && h2.r === g2.r && g2.ph === 'live', `the guest's round isn't the host's after its line came back: host ${JSON.stringify(h2)} guest ${JSON.stringify(g2)}`);
    C.ok(moved < 0.5, `the guest was moved ${moved.toFixed(2)}m when its line came back (dealt in again at its spawn?)`);
    for (const p of [H, G]) C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    console.log(`  line down mid-round while ${gone.length} died: back ${resync}, the same kills and deaths ${JSON.stringify(h2.F) === JSON.stringify(g2.F)}, moved ${moved.toFixed(2)}m`);
    // ---- the HOST's line drops mid-round: hosting moves to the guest, whose game carries the round on (two more killed
    // there); the old host is back as a player, up to date with the new host. (2.31.306: a host never counted its own
    // drops, so back as a player it never asked, and kept the round as it had it; stress20 X found it)
    host.links.outage('H', 6000); host.links.cut('H');
    const took = await G.waitForFunction(() => ronnieMP.net.host && RS.director.snd.host, null, { timeout: 30000, polling: 200 }).then(() => true, () => false);
    C.ok(took, `hosting never moved to the guest when the host's line dropped: ${JSON.stringify(await kd(G))}`);
    const gone2 = await ev(G, () => { const s = RS.director.snd, out = []; s.botsFrozen = true; if (s.phase !== 'live') return out; for (const t of ['R', 'B']) { const b = [...s.F.values()].find(f => f.bot && f.alive && f.team === t); if (b) { s.hostKill(b.id, s.me, false, '', null, 0); out.push(b.id); } } return out; });
    C.ok(gone2.length === 2, `the round wasn't live on the new host, or no bots to kill: ${JSON.stringify(await kd(G))}`);
    const back2 = await H.waitForFunction((ids) => { const s = RS.director.snd; return ronnieMP.net.status === 'on' && !ronnieMP.net.host && !s.host && ids.every(id => s.F.get(id) && !s.F.get(id).alive); }, gone2, { timeout: 60000, polling: 500 }).then(() => true, () => false);
    await sleep(500);
    const g3 = await kd(G), h3 = await kd(H);
    C.ok(back2 && JSON.stringify(h3.F) === JSON.stringify(g3.F) && h3.r === g3.r, `the old host, back as a player, isn't up to date with the new host: back ${back2} new host ${JSON.stringify(g3)} old host ${JSON.stringify(h3)}`);
    for (const p of [H, G]) C.ok(!p.errors.length, `page errors after the host's line dropped: ${p.errors.slice(0, 3).join(' | ')}`);
    console.log(`  the host's line down mid-round: hosting moved ${took}, ${gone2.length} killed on the new host's game, the old host back up to date ${back2}`);
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
