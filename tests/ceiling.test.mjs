// NO CEILING OUTSIDE: a flat ceiling seen from anywhere you can stand, over a spot that isn't indoors, is a ceiling
// hanging out past the walls. The pub's ceiling once followed the whole roof outline, so slabs of it stuck out over the
// brick walls east of the gambling room and west of the conservatory (2.31.108). For each outdoor place: every 1 m of
// ground outside (not indoors, not right by a wall) casts a ray up; a flat downward face 2.2 to 4.6 m up is a ceiling,
// and it fails if a ray from somewhere walkable (inside or out) reaches it unblocked, unless it's one of the real
// canopies listed in ROOFS. (Spots inside solid neighbouring houses never see a walkable spot, so they don't count.)
// Also: no room's wallpaper seen from outside (a level ray from outdoor ground hitting it).
// The bedroom and La Grande Portion are indoors only (their windows show painted views), so they have nothing to check.
// PLACES=pub,shop,garden
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// the real roofs over outdoor ground you're meant to see from below: [x0, z0, x1, z1, what]
const ROOFS = {
  pub: [[-2.5, 27.5, 6.5, 37.5, 'the beer garden bar\'s gazebo roof'], [-1, -17, 13, -8, 'the front porch and its canopy'], [2.5, 16.2, 5, 18, 'the canopy over the conservatory\'s back door'],
    [6.5, 22, 12, 38, 'the parasols on the river deck'], [-11, 18, -6, 40, 'the parasols and lamps on the deck'], [-11, 36, 15, 52, 'the hotel block\'s glazed walkway roof'],
    [-8, -33, -4, -31, 'the bus shelter'], [20.5, -23, 21.5, 15.5, 'the window sills along next door\'s terrace (12cm deep, on its front, over the car park)'], [16.5, 26.5, 17.5, 29.5, 'next door\'s porch canopies'], [15.5, 50.5, 16.5, 51.5, 'next door\'s porch canopies'], [20.5, -3.5, 21.5, -2.5, 'next door\'s porch canopies']],
  shop: [[-20, 14.6, 38, 19, 'Lidl\'s front canopy'], [14.6, 8.5, 17.5, 14.6, 'Lidl\'s canopy round the corner']],
  garden: [[6.5, 2.5, 10, 9, 'the garage\'s flat roof over the side path'], [-15, -9, -9.4, -7, 'next door\'s eaves'], [-13, 1.5, -9.5, 2.5, 'the pergola by next door\'s wall']],
};

export default async function () {
  const C = checker('ceiling'), b = await launch();
  try {
    for (const place of (process.env.PLACES || 'pub,shop,garden').split(',')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      // (the level's shapes are kept in ordinary memory for this test, so the rays can find them)
      await p.route('**/js/memory.js*', (rt) => rt.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(new URL('../js/memory.js', import.meta.url), 'utf8').replace('export function releaseLevelGeometry(meshes, max = 120) {', 'export function releaseLevelGeometry(meshes, max = 120) { return 0;') }));
      if (process.env.ORIG) await p.route('**/js/levels/' + process.env.ORIG.split(':')[0] + '*', (rt) => rt.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(process.env.ORIG.split(':')[1], 'utf8') }));      // (ORIG=pub.js:/path/old.js: check an old level)
      await startGame(p, { place, mode: 'roam' });
      const r = await p.evaluate((roofs) => {
        RS.renderer.setAnimationLoop(null); RS.scene.updateMatrixWorld(true);
        const T = RS.THREE, R = RS.room, nav = R.nav, ind = R.indoors, B = R.bounds;
        if (!ind || !nav) return { skip: true };
        const meshes = [];
        RS.scene.traverse(o => { const g = o.geometry, m = o.material;
          if (o.isMesh && !o.isSkinnedMesh && g && g.attributes.position && g.attributes.position.array && (!g.index || g.index.array) && !(m && m.isShaderMaterial) && !(m && m.transparent && m.opacity < 0.5)) {
            for (let q = o; q; q = q.parent) if (!q.visible) return;
            meshes.push(o); } });
        const rc = new T.Raycaster(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), w = new T.Vector3();
        const nearIn = (x, z) => { for (const [dx, dz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) if (ind(x + dx, z + dz)) return true; return false; };
        const leafy = (x, z) => (R.foliage || []).some(([a, b2, c, d]) => x > a - 0.6 && x < c + 0.6 && z > b2 - 0.6 && z < d + 0.6);      // (a tree's flat-bottomed crown isn't a ceiling)
        const allowed = (x, z) => roofs.find(([a, b2, c, d]) => x > a && x < c && z > b2 && z < d);
        // where you can stand: every free cell of the walking grid, 1.5 m apart (indoors too: you look out of the windows)
        const stand = [];
        for (let z = B.z0; z < B.z1; z += 1.5) for (let x = B.x0; x < B.x1; x += 1.5) { const k = nav.idx(x, z); if (k >= 0 && nav.free[k]) stand.push([x, z]); }
        const cands = [], seen = [], bad = [], used = new Set();
        for (let x = Math.floor(B.x0) - 8; x <= B.x1 + 8; x += 1) for (let z = Math.floor(B.z0) - 8; z <= B.z1 + 8; z += 1) {
          if (nearIn(x, z) || leafy(x, z)) continue;
          rc.set(v.set(x, 1.75, z), up); rc.far = 6; const h = rc.intersectObjects(meshes, false)[0];
          if (!h || !h.face || h.point.y < 2.2 || h.point.y > 4.6) continue;
          const n = w.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (n.y > -0.98) continue;
          { const ca = h.object.geometry.attributes.color, m = h.object.material, c = new T.Color(0, 0, 0);      // (a tree's flat-bottomed crown, green, isn't a ceiling)
            if (ca && ca.array) { for (const i of [h.face.a, h.face.b, h.face.c]) { c.r += ca.getX(i) / 3; c.g += ca.getY(i) / 3; c.b += ca.getZ(i) / 3; } if (m && m.color) c.multiply(m.color); } else if (m && m.color) c.copy(m.color);
            if (c.g > c.r * 1.15 && c.g > c.b * 1.05) continue; }
          cands.push([x, z, h.point.y]);
        }
        for (const [x, z, y] of cands) {
          // seen from somewhere you can stand? (the nearest 40 spots within 25 m, a straight line to just under it)
          const near = stand.map(([sx, sz]) => [sx, sz, Math.hypot(sx - x, sz - z)]).filter(s => s[2] < 25 && s[2] > 0.3).sort((a, c) => a[2] - c[2]);
          const pick = near.filter((s, i) => i < 15 || i % Math.max(1, Math.floor(near.length / 25)) === 0).slice(0, 40);
          let from = null;
          for (const [sx, sz] of pick) {
            const P = new T.Vector3(x, y - 0.04, z), E = new T.Vector3(sx, 1.6, sz), d = P.distanceTo(E);
            rc.set(E, P.clone().sub(E).normalize()); rc.far = d - 0.06; if (!rc.intersectObjects(meshes, false).length) { from = [sx, sz].map(q => +q.toFixed(1)); break; }
          }
          if (!from) continue;
          const roof = allowed(x, z); if (roof) { used.add(roof[4]); seen.push([x, z]); continue; }
          bad.push({ at: [x, z, +y.toFixed(2)], from });
        }
        // and no room's wallpaper facing outdoors: level rays at eye height, 48 ways, from outdoor ground (where you can
        // stand, and any open ground with sky over it, e.g. the lawn beside the pub); glass counts as in the way (a room
        // seen through a window is fine). The back room's back wall showed its damask round the gambling room's outside
        // corner (2.31.112)
        const all = []; RS.scene.traverse(o => { const g = o.geometry; if (o.isMesh && !o.isSkinnedMesh && g && g.attributes.position && g.attributes.position.array && (!g.index || g.index.array) && !(o.material && o.material.isShaderMaterial)) { for (let q = o; q; q = q.parent) if (!q.visible) return; all.push(o); } });
        const paper = all.filter(o => [].concat(o.material).some(m => m && m.map && m.map.name === 'wallpaper'));
        const papered = [], dir = new T.Vector3(), eyes = stand.filter(([sx, sz]) => !nearIn(sx, sz));
        for (let x = Math.floor(B.x0); x <= B.x1; x += 1) for (let z = Math.floor(B.z0); z <= B.z1; z += 1) {
          if (nearIn(x, z)) continue; rc.set(v.set(x, 1.6, z), up); rc.far = 40; if (rc.intersectObjects(meshes, false).length) continue;
          rc.set(v.set(x, 1.6, z), dir.set(0, -1, 0)); rc.far = 3; const g0 = rc.intersectObjects(meshes, false)[0]; if (!g0 || g0.point.y > 0.5) continue;
          eyes.push([x, z]); }
        for (const [sx, sz] of eyes) {
          for (let a = 0; a < 48; a++) {
            rc.set(v.set(sx, 1.6, sz), dir.set(Math.cos(a / 48 * Math.PI * 2), 0, Math.sin(a / 48 * Math.PI * 2))); rc.far = 15;
            if (!rc.intersectObjects(paper, false).length) continue;      // (cheap first: does this way meet any wallpaper at all?)
            const h = rc.intersectObjects(all, false)[0]; if (!h) continue; const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
            let inRoom = false; for (let t = 0.05; t <= 1.0 && !inRoom; t += 0.05) inRoom = ind(h.point.x - dir.x * t, h.point.z - dir.z * t);      // (a room's own wall seen through its open door or window is fine)
            if (m && m.map && m.map.name === 'wallpaper' && !inRoom) { papered.push({ at: [h.point.x, h.point.y, h.point.z].map(q => +q.toFixed(1)), from: [+sx.toFixed(1), +sz.toFixed(1)] }); break; }
          }
        }
        return { cands: cands.length, stand: stand.length, seen: seen.length, bad, used: [...used], papered };
      }, ROOFS[place] || []);
      if (r.skip) { C.ok(false, `${place}: no indoors() or walking grid to test with`); await p.context().close(); continue; }
      console.log(`  ${place}: ${r.cands} spots under something flat, ${r.seen} under the real canopies (${r.used.join(', ') || 'none'}), ${r.bad.length} ceiling outside`);
      C.ok(!r.bad.length, `${place}: ceiling outside the building at ${r.bad.length} spots (x, z, height; seen from x, z): ${JSON.stringify(r.bad.slice(0, +(process.env.NBAD || 8)))}`);
      C.ok(!r.papered.length, `${place}: wallpaper showing outdoors at ${r.papered.length} spots (x, y, z; seen from x, z): ${JSON.stringify([...new Map(r.papered.map(q => [q.at.join(), q])).values()].slice(0, +(process.env.NBAD || 6)))}`);
      C.ok(!p.errors.length, `${place}: errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
