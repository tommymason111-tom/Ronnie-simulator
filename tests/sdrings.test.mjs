// NO RINGS (the owner, 2026-12-06: "random orange rings on the people in search and destroy, remove these and any other
// rings", then "other random pink and yellow rings on the map, remove these from here and all maps"). On an upright phone
// in a Search & Destroy round (Lidl): nothing ring-shaped in the mode's 3D (the team arm bands, the ring round the
// dropped/planted bomb), no ring round a bomb site's floor patch; on THE MAP no ring round a spawn or a site, and the
// level seen from above draws no slice of anything overhead (the parasols' canopies, cut at head height, were the yellow
// and pink rings over the picnic tables). Teams still told apart: an enemy's tag is red, a team-mate gets a chevron.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('sdrings'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'shop', mode: 'snd' });      // (Lidl: the quickest of the three big maps to load)
    // (a round under way: the shop, then the round live, the bomb dropped on the floor and then planted)
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 90 && s.phase !== 'buy'; i++) RS.sim(1 / 30);
      s.my.picked = true; s.closePicker(); if (s.H) s.H.ends = s.clock; s.endsAt = s.clock + 0.1; for (let i = 0; i < 30; i++) RS.sim(1 / 30); });
    const r = await p.evaluate(() => { const s = RS.director.snd, out = { phase: s.phase, rings: [], fighters: s.F.size };
      const look = (why) => s.grp.traverse(o => { if (!o.isMesh) return; let vis = true; for (let e = o; e; e = e.parent) if (!e.visible) vis = false;
        const t = o.geometry && o.geometry.type; if (/Torus|Ring/.test(t) || /band|ring|halo/i.test(o.name || '')) out.rings.push(`${why}: ${o.name || t}${vis ? '' : ' (hidden)'}`); });
      look('in the round');
      const S = s.sites.A; s.bomb = { st: 'dropped', id: null, p: [S.x + 2, S.z] }; s.bombTick(1 / 30); look('bomb dropped');
      s.bomb = { st: 'planted', id: null, p: [S.x, S.z], s: 'A' }; s.bombAt = s.clock + 30; s.bombTick(1 / 30); look('bomb planted');
      // (each site's floor patch: no ring round its edge)
      const img = S.decal.material.map.image, g = img.getContext('2d'), n = img.width, edge = g.getImageData(Math.round(n * 0.96), Math.round(n / 2), 1, 1).data[3];
      out.siteEdge = edge;
      // (the map's marks: a spawn is a filled shape in its team's colour, a site's area has no ring round it)
      const cv = document.createElement('canvas'); cv.width = cv.height = 200; const c2 = cv.getContext('2d'), M = s.map || { mark: null };
      if (M.mark) { M.mark(c2, { k: 'spawn', col: '#3da5ff', x: 0, z: 0 }, 50, 50, 2.2, 0, undefined, true); const px = c2.getImageData(50, 50, 1, 1).data; out.spawnMid = [px[0], px[1], px[2], px[3]];
        const rr = 2 * M.plan.ppm; M.mark(c2, { k: 'site', t: 'A', col: '#f0b440', x: 0, z: 0, r: 2 }, 140, 100, 1.6, 0, undefined, true); out.siteRim = Math.max(...[0, 1, 2, 3].map(a => c2.getImageData(Math.round(140 + Math.cos(a * 1.57 + 0.4) * (rr - 1)), Math.round(100 + Math.sin(a * 1.57 + 0.4) * (rr - 1)), 1, 1).data[3])); }
      return out; });
    console.log(`  ${JSON.stringify(r)}`);
    C.ok(r.phase === 'live' && r.fighters >= 2, `the round never went live (${r.phase}, ${r.fighters} fighters)`);
    for (const x of r.rings) C.ok(false, `a ring in Search & Destroy: ${x}`);
    C.ok(r.siteEdge < 128, `the bomb site's floor patch has a ring round its edge (alpha ${r.siteEdge})`);
    C.ok(r.spawnMid && r.spawnMid[2] > 150 && r.spawnMid[0] < 120, `a spawn on the map isn't a filled team-coloured mark (a ring?): ${r.spawnMid}`);
    C.ok(r.siteRim !== undefined && r.siteRim < 128, `a site on the map has a ring round it (alpha ${r.siteRim})`);
    // THE MAP from above: a parasol (a magenta canopy from 2.0m to 2.6m, over the head-height cut) on a grey floor, as a
    // plain mesh and as an instance: nothing magenta (a sliced canopy was a ring); the table under it still drawn
    const plan = await p.evaluate(async () => { const { buildPlan } = await import('./js/minimap.js'), T = RS.THREE, sc = new T.Scene();
      const floor = new T.Mesh(new T.BoxGeometry(12, 0.1, 6), new T.MeshLambertMaterial({ color: 0x808080 })); floor.position.y = -0.05; sc.add(floor);
      const can = new T.ConeGeometry(1.5, 0.6, 24, 1, true).translate(0, 2.3, 0), mag = new T.MeshLambertMaterial({ color: 0xc8189a });
      const m1 = new T.Mesh(can, mag); m1.position.x = -3; sc.add(m1);
      const im = new T.InstancedMesh(can, mag, 1); im.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 0, 0)); sc.add(im);
      const tbl = new T.Mesh(new T.BoxGeometry(1, 0.75, 1).translate(0, 0.375, 0), new T.MeshLambertMaterial({ color: 0x2060ff })); sc.add(tbl);
      sc.add(new T.AmbientLight(0xffffff, 1)); sc.updateMatrixWorld(true);
      const pl = await buildPlan(RS.renderer, sc, { bounds: { x0: -6, x1: 6, z0: -3, z1: 3 }, floorAt: () => 0, colliders: [] }, { pad: 0 });
      if (!pl) return null; const d = pl.cv.getContext('2d').getImageData(0, 0, pl.cv.width, pl.cv.height).data; let magenta = 0, blue = 0;
      for (let i = 0; i < d.length; i += 4) { const [r, g, bb] = [d[i], d[i + 1], d[i + 2]]; if (r > g * 1.6 && bb > g * 1.3 && r > 60) magenta++; if (bb > r * 1.8 && bb > g * 1.4 && bb > 60) blue++; }
      return { magenta, blue }; });
    console.log(`  plan: ${JSON.stringify(plan)}`);
    C.ok(plan && plan.magenta === 0, `the map draws a slice of an overhead parasol (a ring): ${plan && plan.magenta} magenta pixels`);
    C.ok(plan && plan.blue > 50, `the map lost the table under the parasol (${plan && plan.blue} blue pixels)`);
    C.ok(!p.errors.length, `errors: ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
