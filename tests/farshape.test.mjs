// EVERY FOOD LOOKS THE SAME FROM ANY DISTANCE: its far-away shape (foods.js farSteps: what's drawn past HI_NEAR, in the
// shop displays and the food guns) is made from its detailed close-up, not a hand-made block. For every food with a
// close-up: the far shape was made from it, it's light enough to draw by the hundred, it's the same size and in the same
// place (so it doesn't jump when the detail switches), and its colours are the close-up's (the average of what you see).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX_TRIS = 6000, SIZE = 0.12, COLOUR = 0.2, FAR_MS = 30;      // (colour: the close-up's average counts what's hidden under its icing or toppings too, the far shape's only what shows)

export default async function () {
  const C = checker('farshape'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const { FOODS } = await import('/js/config.js'), F = await import('/js/foods.js'), T = RS.THREE, out = [];
      const avg = (g0) => { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, c = g.attributes.color.array, s = [0, 0, 0]; let W = 0;
        for (let t = 0; t < p.length / 9; t++) { const a = t * 9, u = new T.Vector3(p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2]), v = new T.Vector3(p[a + 6] - p[a], p[a + 7] - p[a + 1], p[a + 8] - p[a + 2]), w = u.cross(v).length();
          for (let q = 0; q < 3; q++) for (let e = 0; e < 3; e++) s[e] += c[a + q * 3 + e] * w; W += 3 * w; } return s.map(x => x / W); };
      for (const type of Object.keys(FOODS)) { if (FOODS[type].drink || FOODS[type].prop) continue; const it = RS.items.spawn(type, new T.Vector3(0, -50, 0)); F.flushCuts();
        const lod = it.obj.children.find(c => c.isLOD); if (!lod || !lod.levels[0].object.geometry) { RS.items.remove(it); continue; }      // (one that's a group of parts has no close-up of its own to compare)
        const hi = lod.levels[0].object.geometry, far = lod.levels[lod.levels.length - 1].object.geometry; hi.computeBoundingBox(); far.computeBoundingBox();
        const hs = hi.boundingBox.getSize(new T.Vector3()), fs = far.boundingBox.getSize(new T.Vector3()), hc = hi.boundingBox.getCenter(new T.Vector3()), fc = far.boundingBox.getCenter(new T.Vector3()), big = Math.max(hs.x, hs.y, hs.z);
        const ha = avg(hi), fa = avg(far);
        out.push({ type, from: !!far.userData.fromClose, tris: far.attributes.position.count / 3, size: Math.max(Math.abs(fs.x - hs.x), Math.abs(fs.y - hs.y), Math.abs(fs.z - hs.z)) / big, moved: fc.distanceTo(hc) / big,
          colour: Math.hypot(ha[0] - fa[0], ha[1] - fa[1], ha[2] - fa[2]) });
        RS.items.remove(it); }
      return out; });
    const worst = (k) => r.reduce((a, x) => x[k] > a[k] ? x : a, r[0]);
    console.log(`  farshape: ${r.length} foods; most triangles ${worst('tris').type} ${worst('tris').tris}, size off most ${worst('size').type} ${(worst('size').size * 100).toFixed(1)}%, moved most ${worst('moved').type} ${(worst('moved').moved * 100).toFixed(1)}%, colour off most ${worst('colour').type} ${worst('colour').colour.toFixed(3)}`);
    C.ok(r.length >= 40, `only ${r.length} foods with a close-up`);
    for (const x of r) {
      C.ok(x.from, `${x.type}: its far shape wasn't made from its close-up`);
      C.ok(x.tris <= MAX_TRIS, `${x.type}: far shape has ${x.tris} triangles (more than ${MAX_TRIS})`);
      C.ok(x.size <= SIZE && x.moved <= SIZE, `${x.type}: far shape ${(x.size * 100).toFixed(0)}% a different size / ${(x.moved * 100).toFixed(0)}% moved from the close-up`);
      C.ok(x.colour <= COLOUR, `${x.type}: far shape's colours are off from the close-up's by ${x.colour.toFixed(3)}`);
    }
    // (and made cheaply, 2.31.310: they're made a slice a frame for the first minutes after loading, so their total is
    // what a phone pays: the work both far shapes of a food share (which points are one, the two-sided sheets, each
    // triangle's facing and size, the finest grid) is done once, with numbers for keys, not strings: 45ms a far shape
    // to 13ms on the test machine, SIMULATED)
    const st = await p.evaluate(async () => { const F = await import('/js/foods.js'), s = F.biteStats; return { ms: s.farMs, made: s.farMade, prep: s.farPrep }; });
    console.log(`  farshape: ${st.made} far shapes made in ${st.ms.toFixed(0)}ms (${(st.ms / st.made).toFixed(1)}ms each, SIMULATED), ${st.prep} close-ups worked out for them`);
    C.ok(st.made >= 2 * r.length * 0.9 && st.prep <= Math.ceil(st.made / 2) + 1, `${st.prep} close-ups worked out for ${st.made} far shapes: each food's two far shapes should share one`);
    C.ok(st.ms / st.made <= FAR_MS, `far shapes take ${(st.ms / st.made).toFixed(1)}ms each to make (over ${FAR_MS}ms: they were 45ms before 2.31.310)`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
