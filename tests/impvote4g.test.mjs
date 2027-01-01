// IMPOSTER'S VOTE ON 4G, a big lobby (the owner, an iPhone hosting 12 on 4G: "it crashes when you submit a vote"). Two real
// games on upright phones, both on the pretend 4G link (tests/lib/roomhost.mjs), and ten fake players in the host's room: 12.
// Three votes: a plain one, one where the host's line hangs for 4 s as it votes, one where the other phone's does. After
// each, both phones hold the same people alive, are back in play (or the game's fairly over), and neither page has closed.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, joinRoom, readyUp, pickGame, tapIn, ev } from './lib/room.mjs';

export default async function () {
  const C = checker('impvote4g'), host = await startRoomHost(), b = await launch();
  try {
    const mk = async (key) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.relay = host.lab(key); host.links.set(key, 'g4'); await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} }); return p; };
    const H = await mk('H'), G = await mk('G'), both = [['host', H], ['guest', G]];
    await H.goto(`http://game.local/index.html?devmp=10&relay=${encodeURIComponent(H.relay)}`, { timeout: 240000 });
    await H.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 10 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 150000, polling: 500 });
    await openMenu(G, G.relay); await joinRoom(G, await ev(H, () => ronnieMP.net.code), 'MATE', 'chloe'); await readyUp(G); await sleep(1500);
    await pickGame(H, 'pub', 'imposter2');
    for (const [, p] of both) { await tapIn(p, 300000); await ev(p, () => { RS.renderer.render = () => {}; window.__samePage = 1; }); }
    await H.waitForFunction(() => RS.director.imposter, null, { timeout: 60000, polling: 500 }); await sleep(3000);
    await ev(H, () => RS.director.imposter.phase === 'waiting' && RS.director.imposter.hostDeal());
    for (const [, p] of both) await p.waitForFunction(() => RS.director.imposter && RS.director.imposter.phase === 'play', null, { timeout: 90000, polling: 500 });
    await ev(H, () => { const H = RS.director.imposter.H; H.killCD.forEach((v, k, m) => m.set(k, 1e9)); H.sabCD = 1e9; });
    for (const hang of [null, 'H', 'G']) { const what = hang ? `${hang === 'H' ? "the host's" : "the other phone's"} line hanging` : 'a plain vote';
      await ev(H, () => { const im = RS.director.imposter; im.H.emergCD = 0; im.H.emerg.set(im.me, 9); im.H.sabCD = 1e9; if (im.sab) im.send('imSabOff', { k: im.sab.k, by: im.me }); im.ask('imM', {}); });
      for (const [, p] of both) await p.waitForFunction(() => RS.director.imposter.phase === 'meeting', null, { timeout: 30000, polling: 200 });
      await H.waitForFunction(() => RS.director.imposter.H.votes && RS.director.imposter.H.voteOpen, null, { timeout: 60000, polling: 200 });
      await ev(H, () => { const im = RS.director.imposter, f = im.hostEndMeeting; window.__votes = null; im.hostEndMeeting = function () { window.__votes = [...this.H.votes.keys()].map(String); delete im.hostEndMeeting; return f.call(this); }; im.H.voteOpen = 0; });      // (the vote open now: no waiting for the talk)
      const t0 = Date.now(), who = await ev(H, () => { const im = RS.director.imposter; return [...im.players.values()].find(q => q.alive && !q.left && !q.realImp && q.id !== im.me && !/MATE/.test(q.name || '')).id; });
      if (hang) host.links.outage(hang, 4000);
      for (const [, p] of both) await ev(p, (v) => { const im = RS.director.imposter; im.meeting.myVote = v; im.ask('imV', { v }); }, who);
      const done = await Promise.all(both.map(([, p]) => p.waitForFunction(() => { const im = RS.director.imposter; return !im || im.phase === 'play' || im.phase === 'over'; }, null, { timeout: 150000, polling: 300 }).then(() => true, () => false)));
      await sleep(1500);
      const st = await Promise.all(both.map(([, p]) => ev(p, () => { const im = RS.director.imposter; return { same: !!window.__samePage, net: RS.net.status, phase: im && im.phase, film: !!(im && im.film), alive: im ? [...im.players.values()].filter(q => q.alive && !q.left).map(q => String(q.id)).sort().join() : '' }; })));
      console.log(`  ${what}: ${((Date.now() - t0) / 1000).toFixed(1)}s, host ${st[0].phase}, guest ${st[1].phase}, ${st[0].alive.split(',').length} alive`);
      const ids = await Promise.all(both.map(([, p]) => ev(p, () => String(RS.director.imposter ? RS.director.imposter.me : '')))), counted = await ev(H, () => window.__votes || []);
      C.ok(ids.every(i => counted.includes(i)), `${what}: a vote wasn't counted: ${JSON.stringify({ ids, counted })}`);
      C.ok(done.every(Boolean) && st.every(s => s.same && s.net === 'on' && !s.film) && st[0].phase === st[1].phase && st[0].alive === st[1].alive, `${what}: after the vote: ${JSON.stringify(st)}`);
      if (st[0].phase !== 'play') break;
    }
    for (const [n, p] of both) C.ok(!p.errors.length, `${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await Promise.race([host.close(), sleep(4000)]); }
  return C.fails;
}
