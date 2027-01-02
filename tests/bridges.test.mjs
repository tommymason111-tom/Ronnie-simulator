// THE PUB GARDEN'S TWO FOOTBRIDGES (upright phone): nothing sticks up through either deck (two mooring posts used to
// poke through the middle of the old one), each is walked on (floorAt follows the arch), path finding crosses each one
// from the deck to the patio, and nothing blocks the way on or off. SHOTS=dir saves a picture of each.
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('bridges'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      // (the game lets go of the level's shapes once they're on the graphics chip, so the pub is built again here to look at)
      const { THREE, room } = RS, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), out = [], sc = new THREE.Scene();
      await (await import('./js/levels/pub.js')).buildPub(sc); sc.updateMatrixWorld(true);
      const solid = []; sc.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && o.visible && o.geometry && o.geometry.attributes.position) solid.push(o); });
      for (const cx of [-5.52, 6.28]) {      // (the bridges' middles: x = 0.68 - (left edge + 0.8), the garden being mirrored)
        const o = { cx, poke: [], floor: [], path: null, blocked: [] };
        for (let dx = -0.6; dx <= 0.61; dx += 0.1) for (let z = 20.5; z <= 23.8; z += 0.05) {
          ray.set(new THREE.Vector3(cx + dx, 1.0, z), down); ray.far = 1.4; const h = ray.intersectObjects(solid, false)[0], f = room.floorAt(cx + dx, z);
          if (h && h.point.y > f + 0.07) o.poke.push([+(cx + dx).toFixed(2), +z.toFixed(2), +h.point.y.toFixed(2), h.object.name || h.object.type]);
          if (Math.abs(dx) < 0.01 && Math.abs(z - 22.15) < 0.03) o.floor.push(+f.toFixed(2));
          if (Math.abs(dx) < 0.45) for (const k of room.blockers) if (cx + dx > k.x0 && cx + dx < k.x1 && z > k.z0 && z < k.z1 && (k.y1 == null || k.y1 > f + 0.3)) { o.blocked.push([+(cx + dx).toFixed(2), +z.toFixed(2)]); break; }
        }
        const pt = room.nav && room.nav.path(cx, 19.7, cx, 25.3); o.path = pt ? { n: pt.length, far: Math.max(...pt.map(q => Math.abs((q.x ?? q[0]) - cx))) } : null;
        o.poke = o.poke.slice(0, 4); o.blocked = o.blocked.slice(0, 4); out.push(o);
      }
      return out;
    });
    for (const o of r) {
      C.ok(!o.poke.length, `something sticks up through the bridge at x ${o.cx}: ${JSON.stringify(o.poke)}`);
      C.ok(o.floor.length && o.floor[0] > 0.15, `the bridge at x ${o.cx} isn't walked on (floorAt mid-span ${o.floor})`);
      C.ok(!o.blocked.length, `blockers on the bridge at x ${o.cx}: ${JSON.stringify(o.blocked)}`);
      C.ok(o.path && o.path.far < 1.5, `path finding doesn't cross the bridge at x ${o.cx}, deck to patio: ${JSON.stringify(o.path)}`);
    }
    if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true });
      for (const [i, cx] of [-5.52, 6.28].entries()) { const u = await p.evaluate((cx) => { const c = new RS.THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 80); c.position.set(cx + (cx < 0 ? 1.2 : -1.2), 3.4, 17.8); c.lookAt(cx, 0.1, 22.0); RS.renderer.render(RS.scene, c); return RS.renderer.domElement.toDataURL('image/png'); }, cx);
        fs.writeFileSync(`${process.env.SHOTS}/bridge${i + 1}.png`, Buffer.from(u.split(',')[1], 'base64')); } }
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
