// THE FALLS LAB: the real js/ragdoll.js, js/physics.js and js/falls.js, no page, no browser: a body stands in a room on its own and is hit.
// tests/floppy.test.mjs uses it, in a process of its own (it stands in for the page's globals).
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const HERE = path.dirname(fileURLToPath(import.meta.url)), NM = path.join(HERE, '../node_modules');
registerHooks({ resolve(spec, ctx, next) {
  if (spec === 'three') return { url: pathToFileURL(path.join(NM, 'three/build/three.module.js')).href, shortCircuit: true };
  if (spec === 'cannon-es') return { url: pathToFileURL(path.join(NM, 'cannon-es/dist/cannon-es.js')).href, shortCircuit: true, format: 'module' };
  if (spec.startsWith('three/addons/')) return { url: pathToFileURL(path.join(NM, 'three/examples/jsm', spec.slice(13))).href, shortCircuit: true };
  return next(spec, ctx); } });
// (what the game's files ask of a page as they load: nothing here is ever drawn)
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? [][Symbol.iterator].bind([]) : k === 'length' ? 0 : k === 'then' ? undefined : any()), apply: () => any(), construct: () => any(), set: () => true });
const store = { getItem: () => null, setItem() {}, removeItem() {} };
for (const [k, v] of Object.entries({ window: globalThis, self: globalThis, document: any(), localStorage: store, sessionStorage: store, location: { search: '', href: 'http://lab/', hostname: 'lab', pathname: '/' }, innerWidth: 390, innerHeight: 844,
  Image: class { set src(v) {} addEventListener() {} }, addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0 })) if (!(k in globalThis) || k === 'location') Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
export const THREE = await import('three');
export const CANNON = await import('cannon-es');
const { createPhysics } = await import('../../js/physics.js');
const { Ragdoll } = await import('../../js/ragdoll.js');
export { createPhysics, Ragdoll };
const { SQUAD } = await import('../../js/squad.js'), { TOMMY_DEF } = await import('../../js/tommy.js'), { modelFor } = await import('../../js/rig.js');
const FALLS = await import('../../js/falls.js').catch(() => null);
export { FALLS };
export const WHO = { ...SQUAD, tommy: TOMMY_DEF }, bodyOf = (id) => modelFor(WHO[id]).body;
export const STEP = 1 / 60;
// an empty room (blocks: [[x0, x1, z0, z1, high]]), and somebody stood in it at (0, 0), facing yaw, arms by their sides
export function lab(id, { yaw = 0, blocks = [], half = 9 } = {}) {
  const room = { bounds: { x0: -half, x1: half, z0: -half, z1: half, y1: 3.2 }, blockers: blocks.map(b => ({ x0: b[0], x1: b[1], z0: b[2], z1: b[3], y1: b[4] })), colliders: [] };
  const ph = createPhysics(room), r = new Ragdoll(new THREE.Scene(), ph, bodyOf(id)), L = { id, room, ph, r, t: 0, step };
  stand(r); r.placeAt(0, 0, yaw); for (let i = 0; i < 6; i++) step();
  function step() { ph.step(STEP); if (r.mode !== 'ragdoll') { stand(r); r.animate(STEP); } L.t += STEP; }
  return L;
}
export function stand(r) { r.aim('uArmL', 0.14, -1, 0.04); r.aim('lArmL', 0.08, -1, 0.26); r.aim('uArmR', -0.14, -1, 0.04); r.aim('lArmR', -0.08, -1, 0.26); }
// the two ends of every part, where it is now
export function bones(r) { const o = {}; for (const p of r.list) { const d = p.def, q = new THREE.Quaternion().copy(p.body.quaternion), c = p.body.position, at = (e) => new THREE.Vector3().copy(e).sub(d.center).applyQuaternion(q).add(c).toArray(); o[p.name] = [at(d.a), at(d.b), d.half ? Math.max(d.half[0], d.half[2]) : d.sphere, d.half ? Math.min(d.half[0], d.half[2]) : d.sphere]; } return o; }

// ---------------------------------------------------------------- measuring a fall
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), DEG = 180 / Math.PI;
// how far past what it can do the worst joint is (degrees): bend: a knee or an elbow the wrong way (or shut too far); past: any joint, a neck or a
// back bent or twisted too far, a hinge off its axis. And how far apart its two halves are (m). (An arm swung nearly right round, overhead: how far it's
// twisted can't be told, so it's not asked)
export function jointsPast(r) { let past = 0, gap = 0, who = '', bend = 0, arm = 0;
  for (const j of r.joints) { const qa = _a.copy(j.A.quaternion), qb = _b.copy(j.B.quaternion), d = j.def, P = r.parts[d.parent].def;
    _c.copy(j.axis).applyQuaternion(qa); _d.copy(j.axis).applyQuaternion(qb); let o = 0; const rel = qa.clone().invert().multiply(qb); if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
    const ang = 2 * Math.atan2(rel.x * j.axis.x + rel.y * j.axis.y + rel.z * j.axis.z, rel.w);
    const sw = _c.angleTo(_d);
    if (j.hinge) { o = Math.max(j.hinge[1] - ang, ang - j.hinge[2], sw - 0.18); bend = Math.max(bend, (j.hinge[1] - ang) * DEG, (ang - j.hinge[2]) * DEG); } else { o = sw - d.cone; const tw = sw < 1.9 ? Math.abs(ang) - j.twist : 0; if (d.name[1] === 'A') arm = Math.max(arm, tw * DEG); else o = Math.max(o, tw); }
    if (o * DEG > past) { past = o * DEG; who = d.name; }
    const A = new THREE.Vector3().copy(j.c.pivotA).applyQuaternion(qa).add(j.A.position), B = new THREE.Vector3().copy(j.c.pivotB).applyQuaternion(qb).add(j.B.position); gap = Math.max(gap, A.distanceTo(B)); }
  return { past, gap, who, bend, arm }; }
export function lowest(r) { let lo = Infinity; for (const p of r.list) { p.body.updateAABB(); lo = Math.min(lo, p.body.aabb.lowerBound.y); } return lo; }
export const spot = (r, n) => new THREE.Vector3().copy(r.parts[n].body.position);
// how they're lying: 'back', 'front', 'side' or 'sit'
export function lying(r) { const q = _a.copy(r.parts.chest.body.quaternion), f = _c.set(0, 0, 1).applyQuaternion(q).y, u = _d.set(0, 1, 0).applyQuaternion(q).y; return u > 0.7 ? 'sit' : Math.abs(f) > 0.6 ? (f > 0 ? 'back' : 'front') : 'side'; }
// one hit, all of it: down (secs), and up again
export function drop(id, hit, { secs = 2.2, up = true, how = (r, h) => FALLS.fell(r, h), ...o } = {}) {
  const L = lab(id, o), r = L.r, at0 = spot(r, 'pelvis'), M = { id, past: 0, gap: 0, low: 9, bend: 0, arm: 0, fast: 0, far: 0, high: 0, still: null, spun: 0, headAt: null, through: 0, who: '', up: null }; how(r, hit); const l = Math.hypot(hit.x, hit.z) || 1, dx = hit.x / l, dz = hit.z / l; let last = null, quiet = 0, y0 = null;
  const look = () => { for (const p of r.list) { const v = p.body.velocity; M.fast = Math.max(M.fast, Math.hypot(v.x, v.y, v.z)); M.high = Math.max(M.high, p.body.position.y); if (o.beyond) M.through = Math.max(M.through, o.beyond(p.body.position)); }
    const J = jointsPast(r); if (J.past > M.past) { M.past = J.past; M.who = J.who; } M.bend = Math.max(M.bend, J.bend); M.arm = Math.max(M.arm, J.arm); M.gap = Math.max(M.gap, J.gap); M.low = Math.min(M.low, lowest(r)); };
  for (let t = STEP; t < secs; t += STEP) { L.step(); look(); const P = spot(r, 'pelvis'); M.far = Math.max(M.far, Math.hypot(P.x - at0.x, P.z - at0.z)); { const y = Math.atan2(_c.set(0, 0, 1).applyQuaternion(_a.copy(r.parts.chest.body.quaternion)).x, _c.z); if (_c.y < 0.7 && _c.y > -0.7) { if (y0 != null) { let d = y - y0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (t < 0.6) M.spun += d; } y0 = y; } }
    const now = r.list.map(p => [spot(r, p.name), new THREE.Quaternion().copy(p.body.quaternion)]); let mv = 0; if (last) now.forEach((n, i) => { mv = Math.max(mv, n[0].distanceTo(last[i][0]) / STEP, n[1].angleTo(last[i][1]) / STEP * 0.15); }); last = now;
    if (last && mv > 0.12) { M.still = null; quiet = 0; } else if (M.still === null) M.still = t;
    if (!M.headAt && spot(r, 'head').y < 0.42) { const h = spot(r, 'head'); M.headAt = [(h.x - at0.x) * dx + (h.z - at0.z) * dz, (h.x - at0.x) * dz - (h.z - at0.z) * dx]; M.downT = t; } }
  { const h = spot(r, 'head'), p = spot(r, 'pelvis'); M.rest = [(h.x - p.x) * dx + (h.z - p.z) * dz, (h.x - p.x) * dz - (h.z - p.z) * dx]; } M.lie = lying(r); { const J = jointsPast(r); M.restPast = Math.max(J.past, J.arm, J.bend); M.restGap = J.gap; } M.restLow = lowest(r); M.restTop = Math.max(spot(r, 'pelvis').y, spot(r, 'chest').y) / (r.height / 1.68);
  if (up) { stand(r); const g0 = jointsPast(r).gap; r.getUp(0.9); const U = M.up = { kind: r.up && r.up.kind, jump: 0, gap: 0, low: 9, past: 0, jerk: 0, t: 0 }; let P0 = spot(r, 'pelvis'), prev = r.list.map(p => spot(r, p.name)), vel = null;
    for (let i = 0; i < 90 && r.mode !== 'anim'; i++) { L.step(); U.t += STEP; const p = spot(r, 'pelvis'); U.jump = Math.max(U.jump, p.distanceTo(P0)); P0 = p; const J = jointsPast(r); U.gap = Math.max(U.gap, J.gap - g0); U.past = Math.max(U.past, J.past); U.low = Math.min(U.low, lowest(r));
      const now = r.list.map(q => spot(r, q.name)), v = now.map((n, k) => n.clone().sub(prev[k]).divideScalar(STEP)); if (vel) v.forEach((n, k) => { U.jerk = Math.max(U.jerk, n.distanceTo(vel[k])); }); vel = v; prev = now; }
    U.tall = spot(r, 'head').y / r.height; U.off = Math.hypot(P0.x - spot(r, 'pelvis').x, P0.z - spot(r, 'pelvis').z); }
  return M; }
export const DIRS = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, r = (v) => Math.round(v * 1000) / 1000 || 0; return { n: ['front', 'front-right', 'right', 'behind-right', 'behind', 'behind-left', 'left', 'front-left'][i], x: r(Math.sin(a)), z: r(-Math.cos(a)) }; });      // (where it comes from, for somebody facing +z)
