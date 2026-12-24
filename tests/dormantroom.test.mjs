// THE PUB'S BUILT-IN THINGS IN A ROOM (chairs, bottles, sauces, beer mats: js/levels/dormant.js). A player taking one tells
// the others which by its number in room.dormant.entries (js/mpsync.js 'wake' / 'woke'), so the list has to be the same on
// every game. Two real games in one room: the lists match, one by one; then the guest takes a chair and a bottle, gets
// that same thing in their hand, and it's the one gone from its place on both games, nothing else.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';

export default async function () {
  const C = checker('dormantroom'), host = await startRoomHost(), b = await launch();
  try {
    const page = async () => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await openMenu(p, host.url); return p; };
    const [H, G] = await Promise.all([page(), page()]);
    const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(800);
    await pickGame(H, 'pub', 'roam'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G); await sleep(3000);

    const list = (p) => p.evaluate(() => RS.room.dormant.entries.map(e => [e.type, e.v, +e.pos.x.toFixed(3), +e.pos.y.toFixed(3), +e.pos.z.toFixed(3), ...e.rot.map(r => +r.toFixed(3))].join(' ')));
    const h = await list(H), g = await list(G), n = Math.max(h.length, g.length), diff = []; for (let i = 0; i < n; i++) if (h[i] !== g[i]) diff.push(i);
    const kinds = {}; for (const s of h) { const t = s.split(' ')[0]; kinds[t] = (kinds[t] || 0) + 1; }
    console.log(`  the host has ${h.length} built-in things, the guest ${g.length}; ${diff.length} differ. ${JSON.stringify(kinds)}`);
    C.ok(h.length > 200 && kinds.chair && kinds.spirit && kinds.beermat && kinds.condiment, `not the pub's things: ${JSON.stringify(kinds)}`);
    C.ok(!diff.length, `${diff.length} of ${n} built-in things aren't the same on both games, first #${diff[0]}: host ${h[diff[0]]}, guest ${g[diff[0]]}`);

    const woken = (p) => p.evaluate(() => RS.room.dormant.entries.map((e, i) => e.woken ? i : -1).filter(i => i >= 0));
    const until = async (f, ms = 20000) => { const t0 = Date.now(); let v; while (!(v = await f()) && Date.now() - t0 < ms) await sleep(250); return v; };
    for (const [type, name] of [['chair', 'chair'], ['spirit', 'bottle']]) {
      const w0 = [await woken(H), await woken(G)];
      // the guest's hand reaches the thing (well away from both players' own reach of anything else) and takes it, as a tap does
      const want = await G.evaluate((type) => { const E = RS.room.dormant.entries, i = E.map((e, i) => e.type === type && !e.woken ? i : -1).filter(i => i >= 0).pop(), e = E[i]; RS.items.nearest(e.pos, 0.05); return { i, v: e.v, p: e.pos.toArray(), woken: e.woken }; }, type);
      const there = (p) => p.evaluate(([type, w]) => { const it = RS.items.items.find(i => !i.dead && i.nid && i.type === type && Math.hypot(i.pos.x - w.p[0], i.pos.z - w.p[2]) < 0.05 && Math.abs(i.pos.y - w.p[1]) < 0.3); return it ? { nid: it.nid, v: it.variant ?? it.v } : null; }, [type, want]);
      const onG = await until(() => there(G)), onH = await there(H); await sleep(500);
      const w1 = [await woken(H), await woken(G)], news = w1.map((w, k) => w.filter(i => !w0[k].includes(i)));
      const what = await H.evaluate((l) => l.map(i => { const e = RS.room.dormant.entries[i]; return `#${i} ${e.type} at ${e.pos.x.toFixed(2)}, ${e.pos.z.toFixed(2)}`; }), news[0]);
      console.log(`  the guest takes ${name} #${want.i} at ${want.p[0].toFixed(2)}, ${want.p[2].toFixed(2)}: gone from the host's game: ${what.join('; ') || 'nothing'}`);
      C.ok(want.woken && news[1].join() === String(want.i), `the ${name}: gone from the guest's own game: ${news[1]} (wanted ${want.i})`);
      C.ok(news[0].join() === String(want.i) && what[0] && what[0].startsWith(`#${want.i} ${type} at ${want.p[0].toFixed(2)}, ${want.p[2].toFixed(2)}`), `the ${name}: the guest took #${want.i} at ${want.p[0].toFixed(2)}, ${want.p[2].toFixed(2)}, the host handed over ${what.join('; ') || 'nothing'}`);
      C.ok(onG && onH && onG.nid === onH.nid && onG.v === want.v && onH.v === want.v, `the ${name} (look ${want.v}) isn't there to be picked up where it stood: guest ${JSON.stringify(onG)}, host ${JSON.stringify(onH)}`);
      if (onG) { const held = await G.evaluate((nid) => { const P = RS.player, it = RS.items.items.find(i => i.nid === nid); P.flatGrab(it); const h = P.flatHolder.held; return h ? h.type + ' ' + h.nid : ''; }, onG.nid);
        C.ok(held === `${type} ${onG.nid}`, `the ${name}: in the guest's hand: ${held || 'nothing'}`);
        const own = await until(() => H.evaluate((nid) => { const it = RS.items.items.find(i => i.nid === nid); return it && it.ownerId ? it.type : ''; }, onG.nid)); C.ok(own === type, `the ${name}: the host's game doesn't have it as the guest's: ${own || 'nobody has it'}`);
        await G.evaluate(() => { RS.player.flatDrop(); }); await sleep(500); }
    }
    for (const [who, p] of [['host', H], ['guest', G]]) { C.ok(!p.errors.length, `the ${who}: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      const c = p.crashes.filter(c => !['start', 'hang'].includes(c.k)); C.ok(!c.length, `the ${who}: crash report ` + c.slice(0, 2).map(c => c.m).join(' | ')); }
  } catch (e) { C.ok(false, e.message.slice(0, 400)); }
  await b.close(); await host.close(); return C.fails;
}
