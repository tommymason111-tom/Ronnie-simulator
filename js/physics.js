// cannon-es physics world for the ragdolls (Tommy) and Ronnie's hands.
// Food keeps its own lightweight physics (foods.js); this world is only
// for things that need real joints and contacts.
import * as CANNON from 'cannon-es';
import { ROOM } from './config.js';

// Collision groups. Each character gets its own bit (so different characters
// collide with each other, but a character's own limbs don't jam together).
export const GROUP = { STATIC: 1, RAGDOLL: 2, HAND: 4, CHARS: 0x7ff0, LLEG: 1 << 15, RLEG: 1 << 16 };
let nextChar = 0;
export function characterGroup() { const g = 1 << (4 + (nextChar++ % 11)); return { group: g, mask: GROUP.STATIC | GROUP.HAND | (GROUP.CHARS & ~g) }; }

// (a game ending: cannon-es keeps its last world in a few shared things of its own (the step's events, the ray it casts
// with), which held the whole old game until the next one stepped. A tiny world stepped and cast once takes their place)
export function forgetWorld() {
  try { const w = new CANNON.World(), nop = () => {}, a = new CANNON.Vec3(0, 1, 0), b = new CANNON.Vec3(0, -1, 0);
    for (const k of ['preStep', 'postStep', 'beginContact', 'endContact', 'beginShapeContact', 'endShapeContact']) w.addEventListener(k, nop);      // (its events only note a world that listens)
    const s1 = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.5) }), s2 = new CANNON.Body({ mass: 1, shape: new CANNON.Sphere(0.5), position: new CANNON.Vec3(0, 0.5, 0) });
    for (const x of [s1, s2]) { x.addEventListener('collide', nop); w.addBody(x); }
    w.step(1 / 60); w.step(1 / 60); w.removeBody(s1); w.removeBody(s2); w.step(1 / 60);
    // (and its heap of old contacts, shared by every world there is and used again a few at a time: each still pointed at the two that touched, so whoever had bumped into
    // something last kept their whole game, now and then for the rest of the visit)
    w.narrowphase.contactPointPool.length = 0; w.narrowphase.frictionEquationPool.length = 0;
    w.raycastClosest(a, b, {}, new CANNON.RaycastResult()); w.raycastAny(a, b, {}, new CANNON.RaycastResult()); w.raycastAll(a, b, {}, nop); } catch (e) { console.warn('forgetWorld', e); }
}
export function createPhysics(room) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.81, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  // Only test pairs where something can actually be pushed. cannon-es skips static-with-static, but a character being
  // animated (kinematic bodies) was still tested against the floor, the walls, every bit of furniture and every other
  // character, every step: contacts between two things neither of which can move change nothing (their equations have
  // no mass on either side), and they were most of the game's whole per-frame cost on a phone. Ragdolls (dynamic)
  // collide with everything exactly as before.
  { const DYN = CANNON.Body.DYNAMIC, base = CANNON.Broadphase.prototype.needBroadphaseCollision;
    world.broadphase.needBroadphaseCollision = function (a, b) { if ((a.type & DYN) === 0 && (b.type & DYN) === 0) return false; return base.call(this, a, b); }; }
  world.allowSleep = false;
  world.solver.iterations = 16;
  world.defaultContactMaterial.friction = 0.6;
  world.defaultContactMaterial.restitution = 0.05;
  world.defaultContactMaterial.contactEquationStiffness = 1e7;
  world.defaultContactMaterial.contactEquationRelaxation = 4;

  const addStatic = (shape, x, y, z, quat = null, lazy = false) => {
    const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, collisionFilterGroup: GROUP.STATIC, collisionFilterMask: GROUP.RAGDOLL | GROUP.CHARS });
    b.addShape(shape);
    b.position.set(x, y, z);
    if (quat) b.quaternion.copy(quat);
    if (lazy) addLazy(b, shape.halfExtents); else world.addBody(b);
    return b;
  };
  // Big levels have thousands of furniture boxes. Only the ones near something that moves are kept in the
  // physics world (checked a few times a second), so hitting people stays smooth however detailed the place is.
  const CELL = 2, grid = new Map(), lazy = [], live = new Set();
  const addLazy = (b, he) => { const e = { b, x0: b.position.x - he.x, x1: b.position.x + he.x, z0: b.position.z - he.z, z1: b.position.z + he.z, y1: b.position.y + he.y };
    lazy.push(e); for (let i = Math.floor(e.x0 / CELL); i <= Math.floor(e.x1 / CELL); i++) for (let j = Math.floor(e.z0 / CELL); j <= Math.floor(e.z1 / CELL); j++) { const k = i + ',' + j; (grid.get(k) || grid.set(k, []).get(k)).push(e); } };
  let refreshT = 0;
  const refresh = () => {
    const want = new Set(), R = 1.6;
    for (const body of world.bodies) { if (body.type !== CANNON.Body.DYNAMIC || body.sleepState === CANNON.Body.SLEEPING) continue; const p = body.position;      // (only things the physics is actually moving need the furniture)
      for (let i = Math.floor((p.x - R) / CELL); i <= Math.floor((p.x + R) / CELL); i++) for (let j = Math.floor((p.z - R) / CELL); j <= Math.floor((p.z + R) / CELL); j++) {
        const list = grid.get(i + ',' + j); if (!list) continue;
        for (const e of list) if (p.x > e.x0 - R && p.x < e.x1 + R && p.z > e.z0 - R && p.z < e.z1 + R) want.add(e); } }
    for (const e of live) if (!want.has(e)) { world.removeBody(e.b); live.delete(e); }
    for (const e of want) if (!live.has(e)) { world.addBody(e.b); live.add(e); }
  };

  // floor, ceiling and four walls (planes face into the room)
  const B = room.bounds || { x0: -ROOM.w / 2, x1: ROOM.w / 2, z0: -ROOM.d / 2, z1: ROOM.d / 2, y1: ROOM.h };
  const q = (ax, ay, az, ang) => new CANNON.Quaternion().setFromAxisAngle(new CANNON.Vec3(ax, ay, az), ang);
  addStatic(new CANNON.Plane(), 0, 0, 0, q(1, 0, 0, -Math.PI / 2));
  addStatic(new CANNON.Plane(), 0, B.y1, 0, q(1, 0, 0, Math.PI / 2));
  addStatic(new CANNON.Plane(), 0, 0, B.z0, null);
  addStatic(new CANNON.Plane(), 0, 0, B.z1, q(0, 1, 0, Math.PI));
  addStatic(new CANNON.Plane(), B.x0, 0, 0, q(0, 1, 0, Math.PI / 2));
  addStatic(new CANNON.Plane(), B.x1, 0, 0, q(0, 1, 0, -Math.PI / 2));

  // furniture: solid blocks + the surfaces food can sit on
  for (const b of room.blockers) {
    const h = b.y1 ?? 0.5;
    addStatic(new CANNON.Box(new CANNON.Vec3((b.x1 - b.x0) / 2, h / 2, (b.z1 - b.z0) / 2)), (b.x0 + b.x1) / 2, h / 2, (b.z0 + b.z1) / 2, null, true);
  }
  for (const c of room.colliders) {
    addStatic(new CANNON.Box(new CANNON.Vec3((c.max.x - c.min.x) / 2, (c.max.y - c.min.y) / 2, (c.max.z - c.min.z) / 2)),
      (c.min.x + c.max.x) / 2, (c.min.y + c.max.y) / 2, (c.min.z + c.max.z) / 2, null, true);
  }

  let acc = 0;
  const STEP = 1 / 90;
  // something that was solid has gone (a chair picked up): drop its block from the world
  const removeBox = (x0, x1, z0, z1) => {
    for (let i = lazy.length - 1; i >= 0; i--) { const e = lazy[i]; if (Math.abs(e.x0 - x0) < 1e-3 && Math.abs(e.x1 - x1) < 1e-3 && Math.abs(e.z0 - z0) < 1e-3 && Math.abs(e.z1 - z1) < 1e-3) {
      if (live.has(e)) { world.removeBody(e.b); live.delete(e); } lazy.splice(i, 1);
      for (const list of grid.values()) { const j = list.indexOf(e); if (j >= 0) list.splice(j, 1); } } }
  };
  // ...and back again (the beer garden's patio furniture, put back after the Boss Fight)
  const addBox = (x0, x1, z0, z1, h = 0.5) => addStatic(new CANNON.Box(new CANNON.Vec3((x1 - x0) / 2, h / 2, (z1 - z0) / 2)), (x0 + x1) / 2, h / 2, (z0 + z1) / 2, null, true);
  return {
    world, removeBox, addBox,
    // (where the walls, floor and ceiling above are: ragdoll.js intoRoom keeps a body going limp on this side of them)
    walls: { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y0: 0, y1: B.y1 },
    // (somebody's just gone limp (ragdoll.js setMode): the furniture and walls round them from the very next step. Up to 0.15 s late, they were half a
    // metre away by then, and through a wall that wasn't there yet)
    soon() { refreshT = 0; },
    // (is there a counter, a fence, a table in the way: something they could be thrown over the top of, going (dx, dz) from (x, z)? js/falls.js)
    ahead(x, z, dx, dz, far, lo, hi) { for (let s = 0.25; s <= far; s += 0.25) { const px = x + dx * s, pz = z + dz * s, list = grid.get(Math.floor(px / CELL) + ',' + Math.floor(pz / CELL)); if (list) for (const e of list) if (e.y1 > lo && e.y1 < hi && px > e.x0 - 0.12 && px < e.x1 + 0.12 && pz > e.z0 - 0.12 && pz < e.z1 + 0.12) return true; } return false; },
    step(dt) {
      // fixed timestep so the ragdoll behaves the same at 72fps, 90fps or on a phone
      acc += Math.min(dt, 0.05);
      if ((refreshT -= dt) <= 0) { refreshT = 0.15; refresh(); }
      let n = 0;
      while (acc >= STEP && n < 3) { world.step(STEP); acc -= STEP; n++; }
      if (n === 3) acc = 0;                     // (never more than 3 catch-up steps a frame: no spiral when lots of people go flying)
      // (how far into the next step the frame is: something thrown about by the physics is drawn that far between its last
      // two steps (ragdoll.js sync). At 60fps the 90Hz steps come 1, 2, 1, 2 a frame, and drawn as they stood a falling
      // body juddered at 30Hz, its soft flesh kicked about with it: 2.31.294)
      this.alpha = acc / STEP;
      return n;
    },
    STEP,
  };
}
