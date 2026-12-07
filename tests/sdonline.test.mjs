// A PHONE WHOSE LINE IS DOWN AS SEARCH & DESTROY STARTS still plays the room's game (2.31.295). S&D decided once, as it
// started, whether it was in a room, from whether the line was up that moment: a guest whose connection blipped just
// then (a phone network's hiccup while the level loaded) played the whole match on its own against bots, never hearing
// the room again (and a host's room waited for a round that never came). Two phones in a room on the local room server:
// the guest's (SIMULATED) network goes out just before it taps PLAY; once it's back, it's in the host's round, with the
// same fighters as the host's game.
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
    for (const p of [H, G]) C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    console.log(`  guest's line down as S&D started (${at.net}): online ${at.online}, host ${at.host}; back: round ${g.round} ${g.phase}, ${g.ids.length} fighters (host ${h.ids.length})`);
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
