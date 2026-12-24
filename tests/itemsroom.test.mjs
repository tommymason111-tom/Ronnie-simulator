// THE NEW ITEM MODELS IN A ROOM WHERE ONLY ONE PLAYER HAS THEM (js/newitems.js's switch, ?newitems=1; js/mpsync.js): both
// ways round (the host with them, the guest without; then the other way). No errors on either; everything the host has out
// is there on the guest's game (a pint of lager is a pint there, a crushed can a can: mpsync.js PLAIN); and the level's own
// things that only the new models have (full pints: levels/dormant.js `own`) come last, so they don't move the others' numbers
// (the rest of the list is the same on both, one by one).
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';

export default async function () {
  const C = checker('itemsroom'), host = await startRoomHost();
  try {
    for (const hostOn of [true, false]) { const b = await launch(), who = hostOn ? 'host has them' : 'guest has them';
      try {
        const page = async (on) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript((on) => { try { if (on) sessionStorage.setItem('rs_newitems', '1'); else sessionStorage.setItem('rs_newitems', '0'); } catch (e) {} }, on); await openMenu(p, host.url); return p; };
        const H = await page(hostOn), G = await page(!hostOn);
        const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(800);
        await pickGame(H, 'pub', 'everyone'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G); await sleep(6000);
        const put = await H.evaluate(async () => { const T = RS.THREE, P = RS.player, f = P.camera.getWorldDirection(new T.Vector3()); f.y = 0; f.normalize(); const NI = await import('/js/newitems.js'), CF = await import('/js/config.js');
          const types = ['burger', 'can', 'pint', 'chair', 'condiment', ...(NI.NEW_ON ? ['lager', 'crushed'] : [])]; window.__put = types.filter(t => CF.FOODS[t]).map((t, i) => RS.items.spawn(t, P.head.clone().addScaledVector(f, 1).add(new T.Vector3(i * 0.2 - 0.6, 0, 0)), null, 1)); return NI.NEW_ON; });
        const mine = await H.evaluate(() => window.__put.map(i => i.nid)); await G.waitForFunction((l) => l.every(n => RS.items.items.some(i => i.nid === n && !i.dead)), mine, { timeout: 45000, polling: 500 }).catch(() => {}); await sleep(2500);      // (a busy test machine: as long as it takes, up to 45s)
        const see = (p) => p.evaluate(async () => { const NI = await import('/js/newitems.js'), E = RS.room.dormant.entries, k = E.findIndex(e => e.own); return { on: NI.NEW_ON, net: RS.items.items.filter(i => i.nid && !i.dead).map(i => [i.nid, i.type, i.obj.userData.nk || '', i.obj.children.length > 0]), own: k < 0 || E.slice(k).every(e => e.own), extra: k < 0 ? 0 : E.length - k, built: E.filter(e => !e.own).map(e => [e.type, e.v, e.pos.x.toFixed(3), e.pos.z.toFixed(3)].join(' ')),
          mine: (window.__put || []).map(i => i.nid) }; });
        const h = await see(H), g = await see(G), there = new Map(g.net.map(x => [x[0], x]));
        const gone = h.net.filter(x => !there.has(x[0])), PLAIN = { lager: 'pint', crushed: 'can' }, wrong = h.net.filter(x => there.has(x[0]) && there.get(x[0])[1] !== (g.on ? x[1] : PLAIN[x[1]] || x[1]));
        console.log(`  ${who}: the host has ${h.net.length} things out, the guest ${g.net.length} (${gone.length} not there, ${wrong.length} something else); built in only with the new models ${h.extra} / ${g.extra}`);
        C.ok(put === hostOn && h.on === hostOn && g.on === !hostOn, `${who}: the switch is wrong: ${h.on} ${g.on}`);
        C.ok(h.net.length > 20 && gone.length <= 2, `${who}: missing from the guest's game: ${gone.slice(0, 8).map(x => x[1]).join(', ')}`);      // (two at most: one that came out this very moment)
        C.ok(h.mine.every(n => there.has(n)), `${who}: what the host just put out isn't all there on the guest's game`);
        C.ok(!wrong.length, `${who}: something else on the guest's game: ${wrong.slice(0, 6).map(x => x[1] + ' is a ' + there.get(x[0])[1]).join(', ')}`);
        C.ok(g.net.every(x => x[3]), `${who}: something on the guest's game has no shape`);
        C.ok(h.own && g.own, `${who}: a built-in thing only the new models have isn't last in the list, so the others' numbers move`);
        { const k = h.built.findIndex((s, i) => s !== g.built[i]); C.ok(h.built.length === g.built.length && k < 0, `${who}: the built-in things aren't the same on both games (${h.built.length} / ${g.built.length}), first #${k}: ${h.built[k]} / ${g.built[k]}`); }
        for (const [n, p] of [['host', H], ['guest', G]]) C.ok(!p.errors.length, `${who}, the ${n}: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
        for (const [n, p] of [['host', H], ['guest', G]]) { const c = p.crashes.filter(c => !['start', 'hang'].includes(c.k)); C.ok(!c.length, `${who}, the ${n}: crash report ` + c.slice(0, 2).map(c => c.m).join(' | ')); }
      } finally { await b.close(); } }
  } catch (e) { C.ok(false, e.message.slice(0, 400)); }
  await host.close(); return C.fails;
}
