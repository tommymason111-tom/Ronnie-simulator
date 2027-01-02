// Shop displays that are really items: bakery buns in the bins, magazines on the racks, Lidl bags
// lying about. Drawn instanced (a few draw calls for hundreds of them); the moment you reach for one
// it turns into a real item you can eat, grab or throw.
import * as THREE from './three.js';
import { itemParts, DISTANT_M } from '../foods.js';
import { NEW_ON, footOf } from '../newitems.js';

const _zero = new THREE.Matrix4().makeScale(0, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _w = new THREE.Vector3();

// furniture that's only scenery (the new bar stools, newitems.js): drawn instanced a 5m patch at a time, a patch far
// across the room with its lighter shape. list: [x, y, z, yaw]
export function standing(scene, parts, list) {
  const cells = new Map(); for (const s of list) { const k = Math.floor(s[0] / 5) + ',' + Math.floor(s[2] / 5); (cells.get(k) || cells.set(k, []).get(k)).push(s); }
  for (const c of cells.values()) for (const [geo, mat] of parts) { const im = new THREE.InstancedMesh(geo, mat, c.length); scene.add(im);
    c.forEach(([x, y, z, yaw], i) => im.setMatrixAt(i, _m.compose(_w.set(x, y, z), _q.setFromEuler(_e.set(0, yaw, 0)), _s))); im.computeBoundingSphere(); distantSwap(im, geo); }
}
export function distantSwap(im, geo, m = DISTANT_M) {      // (m: how far off it goes over to the lighter shape)
  im.nearGeo = geo;      // (its shape close up, whichever it's wearing now: trolley/index.js sends both)
  im.onBeforeRender = (r, sc, cam) => { const dg = geo.userData.distant; if (!dg || !im.boundingSphere) return; _w.setFromMatrixPosition(cam.matrixWorld); const far = _w.distanceTo(im.boundingSphere.center) - im.boundingSphere.radius > m; im.geometry = far ? dg : geo; };
}

// (a room's players mean the same thing by the same number in `entries` (mpsync.js 'wake'/'woke'), so a level adds the same
// things in the same order on every device: never by Math.random(), only seeded. tests/dormantroom.test.mjs)
const WIDE = ['beermat', 'condiment'];
export class Dormant {
  constructor() { this.entries = []; }
  // an item of `type` (variant v) resting at (x, y, z) turned by yaw, optionally tipped (rx, rz)
  // (extra.surf: the top of what it stands on: a new model (newitems.js) is stood on it by its own foot, not where the old
  //  one's middle was)
  add(type, x, y, z, yaw = 0, v = 0, rx = 0, rz = 0, extra = null) { const e = { type, v, pos: new THREE.Vector3(x, y, z), rot: [rx, yaw, rz], woken: false, r: 0.12 }; if (extra) Object.assign(e, extra);
    if (NEW_ON && e.surf !== undefined) { const f = footOf(type, v, rx, rz); if (f) { e.pos.y = e.surf + f.foot; e.top = e.surf + f.h; e.reach = f.r; } else delete e.surf; }
    this.entries.push(e); return e; }
  build(scene) {
    if (NEW_ON) this.entries = [...this.entries.filter(e => !e.own), ...this.entries.filter(e => e.own)];      // (own: only there with the new models on. Last, so a room's players mean the same thing by the same number: mpsync.js 'wake')
    const groups = new Map();
    for (const e of this.entries) {
      const key = e.type + ':' + (['magazine', 'spirit', 'condiment', 'beermat', 'chair', 'lager'].includes(e.type) ? e.v : 0) + ':' + (WIDE.includes(e.type) ? Math.floor(e.pos.x / 15) + ',' + Math.floor((e.pos.z - 4.5) / 12) : Math.floor(e.pos.x / 5) + ',' + Math.floor(e.pos.z / 5));   // (5m patches: off-screen ones aren't drawn. WIDE: little things, a few of each about: bigger patches, or it's a draw or two each)
      if (!groups.has(key)) groups.set(key, { parts: itemParts(e.type, e.v), list: [] });
      const g = groups.get(key); e.group = g; e.index = g.list.length; g.list.push(e);
    }
    for (const g of groups.values()) {
      g.meshes = g.parts.map(([geo, mat]) => { const im = new THREE.InstancedMesh(geo, mat, g.list.length); scene.add(im);
        // (a patch far across the room is drawn with the food's lighter distant shape, once foods.js has made it)
        distantSwap(im, geo);
        return im; });
      g.list.forEach((e, i) => { _m.compose(e.pos, _q.setFromEuler(_e.set(...e.rot)), _s); for (const im of g.meshes) im.setMatrixAt(i, _m); });
      for (const im of g.meshes) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); }
    }
  }
  wake(items, e) {
    e.woken = true;
    for (const im of e.group.meshes) { im.setMatrixAt(e.index, _zero); im.instanceMatrix.needsUpdate = true; }
    const it = items.spawn(e.type, e.pos, null, e.v);
    it.spawnScale = 1; it.obj.scale.setScalar(1); it.resting = true; it.shelf = true; it.fromClutter = true;
    it.obj.rotation.set(...e.rot);
    if (e.surf !== undefined) { it.surf = e.surf; if (e.type === 'beermat') it.matTop = e.top; }      // (foods.js seat(): what it stands on)
    e.onWake && e.onWake(it, e); it.from = e; e.it = it;
    return it;
  }
  // A NEW GAME IN THE SAME PLACE (main.js tidyPlace): everything that was picked up stands where it stood, and what became of it goes with the last game
  putBack(items) {
    let n = 0; for (const e of this.entries) { if (!e.woken) continue; e.woken = false; n++; const it = e.it; e.it = null; if (it && it.from === e && !it.dead) items.remove(it);
      _m.compose(e.pos, _q.setFromEuler(_e.set(...e.rot)), _s); for (const im of e.group.meshes) { im.setMatrixAt(e.index, _m); im.instanceMatrix.needsUpdate = true; }
      e.onBack && e.onBack(e); }
    return n;
  }
  wakeNear(items, p, r) { for (const e of this.entries) if (!e.woken && e.pos.distanceToSquared(p) < (r + e.r - 0.12) * (r + e.r - 0.12)) this.wake(items, e); }
  wakeRay(items, ray, reach) {
    for (const e of this.entries) { if (e.woken) continue;
      const along = _w.subVectors(e.pos, ray.origin).dot(ray.direction);
      if (along > 0 && along < reach && ray.distanceSqToPoint(e.pos) < e.r * e.r) this.wake(items, e); }
  }
}
