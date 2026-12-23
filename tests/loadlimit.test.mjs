// THE LOADING SCREEN NEVER LASTS FOR EVER (main.js runGame, js/downloads.js, js/ragdoll.js, js/bodies.js): two upright phones in a room, Search & Destroy at the
// pub. The guest's line never brings the host's model at all; the host's brings the guest's very late; and on both, one of the squad's side files (.hands, .prep)
// never come; and the guest's never brings js/backwork.js, so its back room never opens. Both are in the game soon after the place is up, everybody they have is seen with a gun in their hands, and whoever was late turns up when they arrive.
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const PHONE = { width: 390, height: 844, mobile: true };
export default async function () {
  const C = checker('loadlimit'), host = await startRoomHost(), b = await launch(); let come = null; const late = new Promise(r => { come = r; });
  try { const H = await newPage(b, PHONE), G = await newPage(b, PHONE);
    await G.route(/lewis_rig\./, () => {}); await H.route(/chloe_rig\./, async (r) => { await late; return r.fallback(); }); for (const p of [H, G]) await p.route(/connor_rig\.(hands|prep)/, () => {}); await G.route(/js\/backwork\.js/, () => {});
    await openMenu(H, host.url); await openMenu(G, host.url); const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'chloe'); await readyUp(G); await sleep(800); await pickGame(H, 'pub', 'snd');
    for (const [n, p] of [['host', H], ['guest', G]]) { const t = await p.waitForFunction(() => { const a = performance.getEntriesByName('people in')[0], z = performance.getEntriesByName('place up')[0]; return a && [z.startTime, a.startTime].map(Math.round); }, null, { timeout: 200000, polling: 500 }).then(h => h.jsonValue(), () => null);
      C.ok(t, `${n}: still on the loading screen, waiting for somebody who never came`); if (!t) return C.fails; console.log(`  loadlimit ${n}: in ${((t[1] - t[0]) / 1000).toFixed(1)}s after the place was up`); C.ok(t[1] - t[0] < 60000, `${n}: ${t[1] - t[0]}ms from the place being up to going in`); }
    await Promise.all([H, G].map(p => tapIn(p))); for (const p of [H, G]) { await ev(p, () => { RS.renderer.render = () => {}; }); await freeRun(p); }
    const all = (p, f, a, ms = 90000) => p.waitForFunction(f, a, { timeout: ms, polling: 300 }).then(() => true, () => false);
    for (const [n, p] of [['host', H], ['guest', G]]) { C.ok(await all(p, () => { const s = RS.director.snd, l = s ? [...s.F.values()].filter(f => f.bot) : []; return l.length >= 6 && l.every(f => { const q = s.puppets.get(f.id), c = q && (q.c || q); return c && c.rag && c.rag.mesh; }); }), `${n}: the bots aren't all there to be seen: ` + JSON.stringify(await ev(p, () => { const s = RS.director.snd; return s && [...s.F.values()].map(f => { const q = s.puppets.get(f.id), c = q && (q.c || q); return [f.char || f.id, !!(c && c.rag && c.rag.mesh)]; }); })));
      C.ok(await all(p, () => { const s = RS.director.snd, l = [...s.F.values()].filter(f => f.bot && f.alive); return l.every(f => s.rGuns && s.rGuns.has(f.id)); }), `${n}: somebody has no gun in their hands`);
      C.ok(await ev(p, async () => { const S = await import('./js/squad.js'); return Promise.race([S.squadAhead('connor').then(() => S.squadUp('connor')), new Promise(r => setTimeout(r, 90000, false))]); }), `${n}: somebody whose side files never came can't be made`); }
    const seen = () => { const q = [...RS.net.players.values()][0]; return !!(q && q.avatar && q.avatar.c.rag.mesh); };
    C.ok(!(await ev(H, seen)), 'the host sees the guest before their model has come (the test isn\'t testing it)'); come(); C.ok(await all(H, seen), 'the guest\'s model came late and the host never saw them');
    for (const [n, p] of [['host', H], ['guest', G]]) C.ok(!p.errors.length, `${n}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { come(); await b.close(); await host.close(); }
  return C.fails;
}
