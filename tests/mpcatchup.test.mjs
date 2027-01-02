// PROP HUNT AND IMPOSTER CATCH A PHONE UP AFTER ITS LINE DROPS MID-ROUND (2.31.309). A guest whose connection dropped
// mid-round never heard what was said while it was away: in Prop Hunt the found stood about as props on that phone until
// the next round; in Imposter the dead walked about alive, a body report and its meeting never came, and the jobs bar
// was wrong for the rest of the game. Now, back in the room, it asks the host (phHello / imHello) and the host's state is
// applied in place (not dealt in again). Two phones in a room on the local room server, the guest's (SIMULATED) line cut
// while the host's game moves on; back, the guest's game matches the host's. The guest draws no frames from the cut until
// it's been looked at: it asked at its next frame, so a slow machine's was still on its old round when it was looked at. MODES=ph,imp (BELL=1: Imposter only as far as the deal)
import { checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import { labLaunch, labPage } from './lib/mplab.mjs';
import { workerWith, SLOW_MACHINE } from './lib/stress.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './lib/room.mjs';
const LOAD = 180000;      // (the game getting to where the test starts: with no graphics chip a frame can take many seconds)
const MODES = (process.env.MODES || 'ph,imp').split(',');

async function room(C, b, host, mode, extra) {
  const H = await labPage(b, host, { key: 'H' }), G = await labPage(b, host, { key: 'G' });
  await openMenu(H, H.relay); await openMenu(G, G.relay);
  const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'ethan');
  const light = []; for (let i = 0; i < extra; i++) light.push(startBot(host.url, code, { name: 'MATE' + (i + 1), char: ['harry', 'connor'][i] }));
  await sleep(1500); await readyUp(G); for (const x of light) x.send({ t: 'ready', r: 1 });
  await H.waitForFunction((n) => { const N = window.ronnieMP.net; return N.players.size === n && [...N.players.values()].every(q => q.ready); }, 1 + extra, { timeout: 60000, polling: 300 });
  await pickGame(H, 'pub', mode); await tapIn(H, 300000); await tapIn(G, 300000);
  return { H, G, light };
}
// the guest's line breaks (and its way back in waits out the network); f runs on the host meanwhile; then it's back, and
// caught(what f gave) is true on the guest once it's been told (a minute for a slow machine: a wait, never a pass)
async function cutWhile(C, host, G, f, caught) {
  await ev(G, () => RS.renderer.setAnimationLoop(null));
  host.links.outage('G', 6000); host.links.cut('G');
  const off = await G.waitForFunction(() => ronnieMP.net.status === 'reconnecting', null, { timeout: 30000, polling: 100 }).then(() => true, () => false);
  C.ok(off, `inconclusive: the guest's game never noticed its line was cut`);
  const r = await f();
  const back = await G.waitForFunction(() => ronnieMP.net.status === 'on', null, { timeout: 60000, polling: 300 }).then(() => true, () => false);
  C.ok(back, 'the guest never got back into the room'); if (r) await G.waitForFunction(caught, r, { timeout: 60000, polling: 200 }).catch(() => {});
  return r;
}

export default async function () {
  const C = checker('mpcatchup'), host = await startRoomHost({ worker: workerWith(SLOW_MACHINE) }), b = await labLaunch();
  try {
    if (MODES.includes('ph')) { const { H, G, light } = await room(C, b, host, 'prophunt', 0);
      try {
        await ev(H, () => RS.director.prophunt.doStart());
        await G.waitForFunction(() => { const s = RS.director.prophunt; return s && s.phase === 'hide' && s.players.size > 2; }, null, { timeout: LOAD, polling: 300 });
        await ev(H, () => { const s = RS.director.prophunt; s.H.ends = performance.now() / 1000 - 1; });      // (straight to the seek)
        await G.waitForFunction(() => RS.director.prophunt.phase === 'seek', null, { timeout: LOAD, polling: 300 });
        await ev(G, () => { RS.director.prophunt.mine().__keep = 1; });
        const gone = await cutWhile(C, host, G, () => ev(H, () => { const s = RS.director.prophunt, S = s.seekers()[0], v = s.hiders().find(p => p.bot && !p.found); if (!v || !S) return null;
          s.H.found.add(v.id); s.send('phFound', { v: v.id, by: S.id, p: [0, 0.5, 0], k: '', hp: 100 }); return v.id; }), (v) => { const p = RS.director.prophunt.players.get(v); return !!p && p.found; });
        const look = (p) => ev(p, () => { const s = RS.director.prophunt; return { ph: s.phase, r: s.round, keep: !!s.mine().__keep, found: [...s.players.values()].filter(p => p.found).map(p => p.id).sort() }; });
        const h = await look(H), g = await look(G);
        C.ok(gone, 'Prop Hunt: no bot hider to find');
        C.ok(g.found.includes(gone), `Prop Hunt: back after its line dropped mid-round, the guest's game still has ${gone} hiding: ${JSON.stringify(g)}`);
        C.ok(JSON.stringify(h.found) === JSON.stringify(g.found) && h.r === g.r && h.ph === g.ph, `Prop Hunt: the guest's round isn't the host's: host ${JSON.stringify(h)} guest ${JSON.stringify(g)}`);
        C.ok(g.keep, 'Prop Hunt: the guest was dealt in again when its line came back');
        for (const p of [H, G]) C.ok(!p.errors.length, `Prop Hunt page errors: ${p.errors.slice(0, 3).join(' | ')}`);
        console.log(`  Prop Hunt: line down mid-round while ${gone} was found: back ${g.found.includes(gone)}, the same found ${JSON.stringify(h.found) === JSON.stringify(g.found)}`);
      } finally { for (const x of light) x.stop(); await H.context().close(); await G.context().close(); } }
    if (MODES.includes('imp')) { const { H, G, light } = await room(C, b, host, 'imposter', 2);
      try {
        for (const p of [H, G]) { await p.waitForFunction(() => RS.director.imposter, null, { timeout: LOAD, polling: 300 }); await ev(p, () => { RS.renderer.render = () => {}; }); }      // (not drawn: the pub's frames are slow on the test machine)
        await sleep(3000);
        // (THE BELL RUNG WHILE A PHONE'S LINE IS DOWN: back in the room it has to be dealt in and given its role. It never heard the
        // deal, and only a phone already in a game asked how things stood: it stood in the lobby, waiting for a bell that had
        // been rung, for the rest of the game. No frame's drawn on it here from the cut on, so the role card has to end on the clock too)
        const gid = await ev(G, () => ronnieMP.net.id);
        await cutWhile(C, host, G, () => ev(H, () => { RS.director.imposter.hostDeal(); return true; }), () => { const s = RS.director.imposter; return s.phase === 'play' && s.roleOk; });
        const dealt = await ev(G, () => { const s = RS.director.imposter, m = s.mine(); return { ph: s.phase, in: !!m, role: !!s.roleOk, imp: !!(m && m.imp), jobs: m ? m.tasks.length : 0, imps: [...s.players.values()].filter(p => p.realImp).length }; }), wasImp = await ev(H, (id) => RS.director.imposter.roles.imps.includes(id), gid);
        C.ok(dealt.in && dealt.role && dealt.jobs > 0 && dealt.imp === wasImp && (wasImp || !dealt.imps), `Imposter: the bell rung while its line was down, the guest was never dealt in with a role of its own (${wasImp ? 'an imposter' : 'faithful'}): ${JSON.stringify(dealt)}`);
        C.ok(dealt.ph === 'play', `Imposter: the guest's role card never ended with no frames drawn (the intro has to go by the clock): ${dealt.ph}`);
        console.log(`  Imposter: the bell rung while the guest's line was down: dealt in ${dealt.in}, its role ${dealt.role}, ${dealt.ph}`); if (process.env.BELL) return C.fails;
        for (const p of [H, G]) await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: LOAD, polling: 300 });
        await G.waitForFunction(() => { const s = RS.director.imposter; return s.phase === 'play' && s.players.size === 4; }, null, { timeout: LOAD, polling: 300 });
        await ev(G, () => { RS.director.imposter.mine().__keep = 1; });
        const did = await cutWhile(C, host, G, () => ev(H, (gid) => { const s = RS.director.imposter, all = [...s.players.values()], imp = all.find(p => p.realImp);
          const v = all.find(p => !p.realImp && p.id !== s.me && p.id !== gid), by = all.find(p => p.alive && p.id !== v.id && !p.realImp);      // (a light player killed, reported by someone faithful)
          const q = s.posOf(by.id); s.send('imDead', { v: v.id, k: imp.id, p: q ? [q.x, q.z] : [1, 1] });      // (at the reporter's feet: a report's from close by, 2.31.345)
          s.hostIn('imM', { body: v.id }, by.id); return { v: v.id, by: by.id }; }, gid), ({ v }) => { const s = RS.director.imposter, p = s.players.get(v); return !!p && !p.alive && !!s.meeting; });
        const look = (p) => ev(p, () => { const s = RS.director.imposter; return { ph: s.phase, keep: !!(s.mine() && s.mine().__keep), dead: [...s.players.values()].filter(p => !p.alive).map(p => p.id).sort(), bodies: s.bodies.filter(b => !b.cleared).map(b => b.id), meet: s.meeting ? s.meeting.body : null }; });
        const h = await look(H), g = await look(G);
        C.ok(g.dead.includes(did.v), `Imposter: back after its line dropped mid-game, the guest's game still has ${did.v} alive: ${JSON.stringify(g)}`);
        C.ok(JSON.stringify(h.dead) === JSON.stringify(g.dead) && g.ph === h.ph && g.ph === 'meeting' && g.meet === did.v && g.bodies.includes(did.v), `Imposter: the guest's game isn't the host's: host ${JSON.stringify(h)} guest ${JSON.stringify(g)}`);
        C.ok(g.keep, 'Imposter: the guest was dealt in again when its line came back');
        for (const p of [H, G]) C.ok(!p.errors.length, `Imposter page errors: ${p.errors.slice(0, 3).join(' | ')}`);
        console.log(`  Imposter: line down while ${did.v} was killed and reported: back dead ${g.dead.includes(did.v)}, in the meeting ${g.ph === 'meeting'}`);
      } finally { for (const x of light) x.stop(); await H.context().close(); await G.context().close(); } }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
