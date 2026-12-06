// NO CRUMBS, NO WRAPPERS (the owner, 2026-12-06): biting and finishing food throws no crumbs, drops no wrapper, crust, bone or
// chip box, and leaves nothing lying about, solo or as a remote player's view (a host's snapshot, a bite and a "gone" message).
// A phone held upright, the pub.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('nocrumbs'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const P = RS.player, sim = (t) => { for (let i = 0; i < t * 30; i++) RS.sim(1 / 30); };
      sim(0.3);
      const live = () => Array.from(RS.crumbs.life).filter(x => x > 0).length;
      const names = () => { const n = []; RS.scene.traverse(o => { if (/crumb/i.test(o.name || '')) n.push(o.name); }); return n; };
      const LEFT = ['wrapper', 'crust', 'bone', 'chipbox'], leftovers = () => RS.items.items.filter(x => LEFT.includes(x.type) && !x.dead).length;
      const _b = RS.crumbs.burst.bind(RS.crumbs); window.__st = []; RS.crumbs.burst = (...a) => { { const fr = new Error().stack.split('\n').slice(2, 6).join('|'); if (!/stageUp/.test(fr) && /\b(bite|eatFeedback|hooverEat|eatWhole|gag|dropLeftover)\b/.test(fr)) window.__st.push(fr); } return _b(...a); };
      const out = { live: 0, left: 0, big: 0, finished: 0, typesLeft: 0 };
      const baseNames = names().length;
      // solo: every bite and the last one, several foods (these used to leave a wrapper, a crust, a bone or a chip box)
      for (const t of ['burger', 'pizza', 'chicken', 'fries', 'hotdog', 'cupcake', 'nuggets', 'choc', 'kebab', 'onionrings']) {
        const it = RS.items.spawn(t, P.mouth.clone().addScaledVector(P.fwd, 0.5)); if (!it) continue;
        for (let i = 0; i < 12 && !it.dead; i++) { RS.bite(it); sim(0.1);  out.left = Math.max(out.left, leftovers()); }
        if (it.dead) out.finished++;
        sim(0.4);  out.left = Math.max(out.left, leftovers());
      }
      // the hoover and Harry's catch: a whole food in one go
      for (const how of ['hoover']) { const it = RS.items.spawn('burger', P.mouth.clone().addScaledVector(P.fwd, 0.5)); if (it) { RS.powerups.eatWhole(it, how); sim(0.3);  out.left = Math.max(out.left, leftovers()); } }
      // a remote player's view: the host's snapshot with a bitten food, then the food gone (as it is when someone else finishes it)
      const ti = RS.items.items.length ? 0 : 0, it2 = RS.items.spawn('burger', P.head.clone().addScaledVector(P.fwd, 1.5)), nid = 98001;
      if (it2) { it2.nid = nid; RS.mp.byNid && RS.mp.byNid.set(nid, it2);
        const was = Object.getOwnPropertyDescriptor(RS.mp, 'host');
        try { Object.defineProperty(RS.mp, 'host', { value: false, configurable: true }); RS.mp.on_gone({ nid }); } catch (e) { out.err = e.message; }
        finally { if (was) Object.defineProperty(RS.mp, 'host', was); else delete RS.mp.host; }
        sim(0.4);  out.left = Math.max(out.left, leftovers()); }
      out.names = names().filter(n => /bite crumbs/i.test(n)).length; out.baseNames = baseNames;
      out.typesLeft = LEFT.filter(t => RS.items.defs ? RS.items.defs[t] : false).length;
      out.live = window.__st.length; out.st = window.__st.slice(0, 3); return out; });
    console.log('  no crumbs:', JSON.stringify(r));
    C.ok(r.finished >= 5, `only ${r.finished} foods were finished`);
    C.ok(r.live === 0, `crumb particles appeared after eating (${r.live})`);
    C.ok(r.left === 0, `a wrapper, crust, bone or chip box was left behind (${r.left})`);
    C.ok(r.names === 0, 'a "bite crumbs" object is in the scene');
    C.ok(!r.err, r.err);
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
