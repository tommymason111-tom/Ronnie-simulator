// BITE MARKS on every food (foods.js biteGeo): a food eaten in more than one bite shows a bite taken out of it after each
// one, deeper every time, on its close-up shape (foodmodels.js / foodveg.js) AND its far-away one, so it looks the
// same in the hand, on the home screen and across the room. A food that loses its bite marks (a new shape not drawn in
// the food material, so it isn't found as one of its shapes; a cut that moves nothing) fails here.
// Foods eaten in one go (the fruit and veg, the cookie) have no stages: listed, not failed.
// on an upright phone (390x844)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bites'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const { FOODS } = await import('/js/config.js');
      const out = {}, T = RS.THREE, V = new T.Vector3(0, -50, 0);
      for (const [type, def] of Object.entries(FOODS)) {
        if (def.prop || def.drink || def.poop) continue;
        const it = RS.items.spawn(type, V), lod = it.obj.children.find(c => c.isLOD), levels = lod ? lod.levels.map(l => l.object) : [it.obj.children[0]];
        const o = { bites: def.bites, levels: levels.length, shapes: it.shapes.length, stages: [] };
        if (def.bites >= 2) {
          for (let k = 1; k < def.bites; k++) { it.setBites(def.bites - k); const st = [];
            for (const m of levels) { const sh = it.shapes.find(([mm]) => mm === m); if (!sh) { st.push(-1); continue; }
              const a = sh[1].attributes.position, g = m.geometry, q = g.attributes.position; let moved = 0;
              if (g !== sh[1]) for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - q.getX(i)) + Math.abs(a.getY(i) - q.getY(i)) + Math.abs(a.getZ(i) - q.getZ(i)) > 1e-5) moved++;
              st.push(moved); }
            o.stages.push(st); }
          it.setBites(def.bites); o.whole = levels.every(m => { const sh = it.shapes.find(([mm]) => mm === m); return sh && m.geometry === sh[1]; });
        }
        RS.items.remove(it); out[type] = o;
      }
      return out; });
    const types = Object.keys(r), one = types.filter(t => r[t].bites < 2);
    console.log(`  bites: ${types.length} foods, ${types.length - one.length} with bite stages; eaten in one go: ${one.join(', ')}`);
    C.ok(types.length >= 41, `only ${types.length} foods checked (FOODS missing?)`);
    for (const t of types) { const o = r[t]; if (o.bites < 2) continue;
      C.ok(o.shapes === o.levels, `${t}: ${o.shapes} of its ${o.levels} shapes (close-up and far) take bites`);
      o.stages.forEach((st, k) => st.forEach((n, l) => {
        C.ok(n > 0, `${t}: bite ${k + 1} shows no bite on its ${l ? 'far' : 'close-up'} shape (${n} points moved)`);
        if (k) C.ok(n >= o.stages[k - 1][l], `${t}: bite ${k + 1} is smaller than bite ${k} on its ${l ? 'far' : 'close-up'} shape (${n} < ${o.stages[k - 1][l]})`); }));
      C.ok(o.whole, `${t}: a fresh one still has a bite out of it`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
