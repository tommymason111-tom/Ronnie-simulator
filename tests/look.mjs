// PICTURES OF A MAP FROM THE SAME SPOTS EVERY TIME (docs/graphics.md, the proof): before and after, upright at 390x844, and the numbers under each.
//   node look.mjs pub [golden,night,rain] [front,bar]      to docs/graphics/<map>-<spot>-<sky><TAG>.jpg
//   NOBODY=1 (nobody in it: the numbers the same every time)   TAG=-before   OUT=dir   NOPIC=1 (only the numbers)   AT=x,y,z,tx,ty,tz (one spot of your own)   FILM=dir (a walk: every frame of it)
// Somebody's stood in each (people: how many), so there's a pair of feet on the ground to look at.
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, ROOT } from './lib/game.mjs';
export const SPOTS = {      // from, looking at, who's stood where
  pub: { front: [[-6, 1.7, -30], [5, 3, -12], [[-3.4, -25.6], [1.5, -20]]], bar: [[-0.8, 1.65, 6.6], [4.4, 1.25, -2.5], [[1.3, 2.4], [0.2, -1.5]]],
    garden: [[-4, 1.7, 41], [3, 1.3, 24], [[-1.6, 37], [1.6, 32]]], room: [[-7, 1.65, 8.9], [0.6, 0.9, 14.2], [[-2.9, 11.2], [-0.4, 11.6]]] } };
const [place = 'pub', skies = 'golden,night,rain', only] = process.argv.slice(2), TAG = process.env.TAG || '', OUT = process.env.OUT || path.join(ROOT, 'docs/graphics'), AT = process.env.AT && process.env.AT.split(',').map(Number);
const spots = AT ? { at: [AT.slice(0, 3), AT.slice(3), []] } : Object.fromEntries(Object.entries(SPOTS[place] || { start: [null, null, []] }).filter(([k]) => !only || only.split(',').includes(k)));
const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: +process.env.DSF || 2 });
try {
  await startGame(p, { place, mode: process.env.MODE || 'roam', extra: '&sky=' + skies.split(',')[0] }); await p.waitForFunction(() => window.__weather, null, { timeout: 60000 });
  await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector('canvas')) e.style.visibility = 'hidden'; });
    window.__bodies = (await import('./js/quality.js')).bodies; window.__c = new RS.THREE.PerspectiveCamera(70, 390 / 844, 0.05, 60); RS.sim(0.5); });
  for (const [name, [from, to, who]] of Object.entries(spots)) for (const sky of skies.split(',')) {
    await p.evaluate(async (sky) => { if (__weather.skyName !== sky) __weather.setSky(sky); await __weather.shaded; }, sky);
    const r = await p.evaluate(([from, to, who, sky, pic, nobody]) => { const c = __c, W = __weather, R = RS.renderer; 
      const L = __bodies().filter(r => r.mesh && r.parts && r.parts.pelvis && r.group.visible && r.mesh.visible); window.__sky = sky;
      who.forEach(([x, z], i) => { const r = L[i]; if (!r) return; const q = r.parts.pelvis.body.position, dx = x - q.x, dz = z - q.z, seen = new Set(); for (const k in r.parts) { const o = r.parts[k].body; if (o && !seen.has(o)) { seen.add(o); o.position.x += dx; o.position.z += dz; o.velocity.setZero(); if (o.previousPosition) o.previousPosition.copy(o.position); if (o.interpolatedPosition) o.interpolatedPosition.copy(o.position); } } });
      if (from) { c.position.set(...from); c.lookAt(...to); } else { const s = RS.room.start; c.position.set(s.x, 1.6, s.z); c.rotation.set(0, s.yaw || 0, 0); } c.updateMatrixWorld(true);
      for (const r of L.slice(0, who.length)) { try { r.sync ? r.sync(1 / 30) : r.update && r.update(1 / 30); } catch (e) {} } RS.scene.updateMatrixWorld(true);
      if (nobody) for (const r of L) r.group.visible = false; W.update(0.03, c); W.look && W.look(c); R.info.autoReset = false; R.info.reset(); R.render(RS.scene, c); const i = R.info.render, out = { draws: i.calls, tris: i.triangles, tex: R.info.memory.textures, people: L.length };
      R.info.autoReset = true; if (pic) { out.pic = R.domElement.toDataURL('image/jpeg', 0.86); } return out; }, [from, to, who, sky, !process.env.NOPIC, !!process.env.NOBODY]);
    if (r.pic) fs.writeFileSync(path.join(OUT, `${place}-${name}-${sky}${TAG}.jpg`), Buffer.from(r.pic.split(',')[1], 'base64')); delete r.pic; console.log(name, sky, JSON.stringify(r)); }
  if (p.errors.length) console.log(p.errors.slice(0, 5).join('\n').slice(0, 1500));
} finally { await b.close(); }
