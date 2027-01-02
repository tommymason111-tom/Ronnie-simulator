// NOBODY'S GAME STOPS FOR SOMEBODY ELSE'S BURGER: how each person holds everything there is to eat and drink comes off their own file
// (assets/squad/foods/<who>_holds.prep, tools/hands/foodholds.mjs), asked for as they come in (js/mpsync.js placeHeld). Every food, in every shape it
// comes in, put in everybody's hand the way the network does it: not one hold is worked out as they play (each is a tenth of a second or more, on
// everybody else's phone), and the hold's the one the fit gives: a few are fitted again and held against the file (WHO=a,b, FIT=0: not that part)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { launch, newPage, startGame, checker } from './lib/game.mjs'; const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export default async function () {
  const C = checker('foodholds'), DIR = path.join(ROOT, 'assets/squad'), all = fs.readdirSync(DIR).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), who = process.env.WHO ? process.env.WHO.split(',') : all, b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(85000); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const { FOODS } = await import('./js/config.js'), N = await import('./js/newitems.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), L = window.__items = [];
      for (const type in FOODS) for (let v = 0; v < N.variants(type); v++) { const it = RS.items.spawn(type, new RS.THREE.Vector3(0, -30, 0), null, v); it.obj.scale.setScalar(1); it.obj.updateMatrixWorld(true); L.push(it); }
      for (let i = 0; i < 1200 && L.some(it => it.waiting); i++) await wait(20); });
    let n = 0, slow = 0, most = 0;
    for (const ch of who) { const r = await p.evaluate(async ([ch, fit]) => { const G = await import('./js/grips.js'), { MPSync } = await import('./js/mpsync.js'), wait = (ms) => new Promise(q => setTimeout(q, ms)), T = RS.THREE;
        const av = RS.net.makeAvatar({ id: 'fh-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !(g.digits && g.digits.lArmR); i++) await wait(20); if (!g.digits) return { err: 'no hands' };
        const pose = { t: 'p', c: ch, h: [0, 1.62, 0], q: [0, 0, 0, 1], l: [-0.25, 1, 0], rh: [0.25, 1, 0], s: 1, st: 0, flat: 1 }; for (let i = 0; i < 4; i++) av.update(1 / 15, pose);
        // (the network's own way of putting it there, nobody else in the room)
        const M = { items: { items: [] }, net: { players: new Map([[ch, { avatar: av, pose }]]) } }, place = () => MPSync.prototype.placeHeld.call(M); place(); const asked = !av.foods || /_body$/.test(av.c.rag.modelKey);      /* (a new body fetches its own as it loads) */ for (let i = 0; i < 200 && !av.foods; i++) { await wait(15); place(); }
        const was = { ...G.gripStats }, out = { asked, foods: !!av.foods, n: 0, not: [], worked: [], far: 0, farAt: '' }, ready = new Map();
        for (const it of __items) { const b0 = G.gripStats.bakes; it.handOf = ch; it.handAt = performance.now(); it.handP = new T.Vector3(0.25, 1, 0); M.items.items = [it]; place(); out.n++; const h = g.holds && g.holds.lArmR; if (it.handOf !== ch || !h || h.obj !== it.obj) out.not.push(it.type); if (G.gripStats.bakes > b0) out.worked.push(it.type + (it.variant ? '#' + it.variant : '')); if (h && h.bake) ready.set(it, h.bake); G.releaseItem(g, 'lArmR'); if (g.holds) delete g.holds.lArmR;
          { const b1 = G.gripStats.bakes; G.holdItem(g, 'lArmR', it.obj, it.type); if (G.gripStats.bakes > b1) out.worked.push(it.type + ' (to throw)'); delete g.holds.lArmR; } }      // (and as the squad throw it, js/character.js)
        out.ready = G.gripStats.ready - was.ready;
        // (and three of them fitted here: the same place in the hand, to a tenth of a millimetre and a tenth of a degree)
        if (fit) for (const it of __items.filter(i => /^(burger|doughnut|apple)$/.test(i.type))) { const f = G.fitGrip(g.digits.lArmR, G.surfaceOf('fresh|' + it.type, it.obj, null), G.eatSpec({ type: it.type, spec: G.gripOf(it.type), opts: { level: true } }), 1), r = ready.get(it); if (!f || !r) continue; const e = f.T.elements, d = r.T.elements; let m = 0; for (let i = 0; i < 16; i++) m = Math.max(m, Math.abs(e[i] - d[i])); let q = 0; for (let i = 0; i < 60; i++) q = Math.max(q, Math.abs(f.q[i] - r.q[i])); if (Math.max(m, q) > out.far) { out.far = Math.max(m, q); out.farAt = it.type; } }
        av.dispose(); return out; }, [ch, process.env.FIT !== '0' && (ch === 'ronnie' || ch === 'chloe' || who.length < 4)]);
      if (r.err) { C.ok(false, `${ch}: ${r.err}`); continue; } n += r.n; slow += r.worked.length; most = Math.max(most, r.far);
      C.ok(r.asked && r.foods, `${ch}: their holds weren't asked for as they came in, or never got here`); C.ok(!r.not.length, `${ch}: not in the hand: ${r.not.join(' ')}`);
      C.ok(!r.worked.length, `${ch}: ${r.worked.length} worked out as they play (run node tools/hands/foodholds.mjs): ${r.worked.slice(0, 12).join(' ')}`); C.ok(r.far < 1e-3, `${ch}: the file's hold isn't the fit's: ${r.farAt} ${r.far}`); }
    console.log(`  ${n} holds, ${who.length} people: ${slow} worked out as they play; the file against the fit: ${most.toFixed(5)} at most`);
  } finally { await b.close(); }
  return C.fails;
}
