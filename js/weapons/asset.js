// THE WEAPON-ASSET SYSTEM (js/weapons; docs/weapons/README.md). One code path turns any gun's entry in guns.js into
// the game's model of it: its moving parts' geometries at three levels of detail, the points the animation uses, and
// its named attachment nodes (grip_R, grip_L, hand_L, muzzle, eject, sight, mag, stock). sndkit.js gunModel/newGun use
// it for every real gun (the old shapes stay for FOOD WEAPONS), so nothing else in the game changes how it asks for one.
// Level of detail: a gun in someone else's hands swaps its parts' geometry by how big it is on screen (close up the
// full model; across the room a lighter one; far off a silhouette), decided as it's drawn, nothing every frame.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { WPN } from './guns.js';
import { wpnMaterial, camoMaterial } from './mat.js';
import { BAKED, before, pack, packReady, wantBig, gunOut } from './baked.js';

export { WPN };
export const hasWpn = (id) => !!WPN[id];
// (a rebuilt gun, js/weapons/baked.js: its file's here or it isn't; which file a quality's in)
export { packReady }; export const isBaked = (id) => !!BAKED[id] && !before.on, tierOf = (q) => q > 0 ? 1 : 0, skinOf = (id, q) => { const p = isBaked(id) && pack(id, tierOf(q)); return p && p.geos[q] ? p.skin : null; };
// A GUN'S EFFECTS, from its fx in guns.js (sndfx.js and sndguns.js draw them): its muzzle flash's size (0: none, a
// crossbow; null: no say, the caller's own size), its empties' calibre as [radius, length] against the casing shape
// (6 x 22 mm), and a rocket's backblast (how far behind the muzzle it comes out, 0 for none)
export const gunFx = (id) => (WPN[id] && WPN[id].fx) || {};
const CAL = { '9mm': [0.82, 0.86], '44': [0.97, 1.3], '556': [0.8, 2.05], '762': [1, 2.3], '338': [1.23, 3.1], '12ga': [1.75, 3.2] };
export const caseSize = (id) => CAL[gunFx(id).casing] || null;
export const flashSize = (id, k, cap) => { const f = gunFx(id); return f.kind === 'bow' ? 0 : f.flash > 0 && f.kind !== 'flame' ? Math.min(cap, f.flash * k) : null; };
export const backBlast = (id) => { const f = gunFx(id); return f.back ? Math.abs(WPN[id].pts.muzzle[2] - f.back[2]) : 0; };
const V = (a) => a ? new THREE.Vector3(...a) : null;
const geoCache = new Map();
// a gun's parts at a level of detail (0 close, 1 mid, 2 far): { body, mag, act, spin, tris }, built once
export function wpnGeos(id, q = 0) {
  const key = id + ':' + q; const pk = isBaked(id) && (pack(id, tierOf(q)) || pack(id, 1) || pack(id, 0)); if (pk) return pk.geos[q] || pk.geos[1] || pk.geos[0]; let g = geoCache.get(key); if (g) return g;
  const W = WPN[id]; if (!W) return null; const k = new Kit(q, W.wear ?? 0.6); W.build(k); g = k.done(); g.tris = Math.round(k.tris); g.mats = [...k.used];
  const P = W.pts, piv = P.actK === 'cyl' ? P.cylAt : P.actK === 'bolt' ? P.actAt : null;      // (the parts that turn: built round their own middle)
  if (g.act && piv) g.act.translate(-piv[0], -piv[1], -piv[2]); if (g.spin && P.spinAt) g.spin.translate(-P.spinAt[0], -P.spinAt[1], -P.spinAt[2]);
  geoCache.set(key, g); return g;
}
// (worked out in the back room, js/gunsahead.js: is it here, and here it is)
export const hasGeos = (id, q) => geoCache.has(id + ':' + q) || (isBaked(id) && !!(pack(id, 1) || pack(id, 0)));
// A GUN'S CLOSE-UP SHAPE PUT AWAY, AND BACK (js/gunshelf.js: an iPhone, in GUN GAME, keeps only the ones near your step). Away, its model
// (wpnModel's) makes do with the one for across the room, so a gun asked for is always there; guns already out change over with it
export function restModel(m) { const g0 = m && geoCache.get(m.id + ':0'); if (!g0 || m.low) return null; const g1 = m.lodGeos(1); m.lods[0] = g1; m.geos = { body: g1.body, mag: g1.mag, act: g1.act, spin: g1.spin }; m.low = true; geoCache.delete(m.id + ':0'); return g0; }
export function wakeModel(m, g0) { if (!m || !m.low) return; m.lods[0] = g0; m.geos = { body: g0.body, mag: g0.mag, act: g0.act, spin: g0.spin }; m.low = false; geoCache.set(m.id + ':0', g0); }
export const dropGeos = (id, q) => geoCache.delete(id + ':' + q);
export function putGeos(id, q, g) { const key = id + ':' + q; if (!geoCache.has(key)) geoCache.set(key, g); }
// A GUN SIDE ON, FOR THE SHOP'S PICTURE OF IT: every triangle of these shapes ([geometry, how far it's moved]), the
// farthest first, lit from above: { n, d: six numbers each, c: its colour, and the picture's edges }. sndkit.js paints it
// (lit: how light it is, white; on: does it wear a camo, by the shader's own rule (mat.js): 0 no, 1 only a plate, 2 yes)
const camoOn = (S, i) => !S || S.array[i * 4 + 3] >> 5 > 4 || S.getX(i) <= 0.1 || S.getZ(i) <= 0.45 ? 0 : S.getY(i) < 0.95 ? 2 : 1;
export function artTris(parts) {
  const tris = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (const [geo, off] of parts) { if (!geo) continue; const P = geo.attributes.position, Cc = geo.attributes.color, Su = geo.attributes.surf, I = geo.index; if (!P || !P.array) continue;
    const cnt = I ? I.count : P.count; for (let t = 0; t < cnt; t += 3) { let r = 0, gg = 0, b = 0; for (let k = 0; k < 3; k++) { const i = I ? I.getX(t + k) : t + k; v[k].set(P.getX(i), P.getY(i), P.getZ(i)); if (off) v[k].add(off); if (Cc) { r += Cc.getX(i); gg += Cc.getY(i); b += Cc.getZ(i); } }
      n.crossVectors(e1.subVectors(v[1], v[0]), e2.subVectors(v[2], v[0])).normalize(); const L = 0.5 + 0.5 * Math.max(0, n.y * 0.7 + Math.abs(n.x) * 0.5), c = (q) => Math.round(255 * Math.min(1, Math.pow(Math.max(0, q / 3), 1 / 2.2) * L));
      tris.push([(v[0].x + v[1].x + v[2].x) / 3, v[0].z, -v[0].y, v[1].z, -v[1].y, v[2].z, -v[2].y, c(r), c(gg), c(b), Math.round(255 * Math.min(1, 0.25 + L * 0.85)), camoOn(Su, I ? I.getX(t) : t)]); } }
  let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9; for (const t of tris) for (let k = 1; k < 7; k += 2) { u0 = Math.min(u0, t[k]); u1 = Math.max(u1, t[k]); w0 = Math.min(w0, t[k + 1]); w1 = Math.max(w1, t[k + 1]); }
  tris.sort((a, b) => a[0] - b[0]); const d = new Float64Array(tris.length * 6), c = new Uint8Array(tris.length * 3), lit = new Uint8Array(tris.length), on = new Uint8Array(tris.length); tris.forEach((t, i) => { for (let k = 0; k < 6; k++) d[i * 6 + k] = t[k + 1]; for (let k = 0; k < 3; k++) c[i * 3 + k] = t[k + 7]; lit[i] = t[10]; on[i] = t[11]; });
  return { n: tris.length, d, c, lit, on, u0, u1, w0, w1 };
}
const artGot = new Map(); export const putArt = (id, T) => artGot.set(id, T);
export function wpnArt(id) { const T = artGot.get(id); if (T) { artGot.delete(id); return T; } const W = WPN[id], g = wpnGeos(id, 1), at = (a) => a ? new THREE.Vector3(...a) : null; return artTris([[g.body, null], [g.mag, null], [g.act, at(pivOf(W))], [g.spin, at(W.pts.spinAt)]]); }
// WHAT A LAUNCHER OR THE CROSSBOW FIRES, as it flies (its round in guns.js: the rocket, the 40 mm grenade, the bolt):
// one geometry in the guns' material, pointing down -z with its nose at the origin (where the shot is: it flies nose
// first and the rest of it trails behind; a bolt that sticks goes in nose first); null for a gun that fires none
const roundCache = new Map();
export function wpnRound(id, q = 0) {
  const key = id + ':' + q; if (roundCache.has(key)) return roundCache.get(key);
  const W = WPN[id]; let g = null;
  if (W && W.round) { const k = new Kit(q, W.wear ?? 0.6); W.round(k); g = k.done().body;
    if (g) { g.translate(0, 0, -g.boundingBox.min.z); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.tris = Math.round(k.tris); g.userData.len = g.boundingBox.max.z; } }
  roundCache.set(key, g); return g;
}
// the model sndkit.js gunModel() hands out: the same fields as the old ones, plus nodes, hold, LODs
export function wpnModel(id) {
  const W = WPN[id], P = W.pts, pk1 = isBaked(id) && !pack(id, 0) && pack(id, 1), g0 = pk1 ? pk1.geos[1] : wpnGeos(id, 0), bb = new THREE.Box3();
  for (const k of ['body', 'mag', 'act', 'spin']) if (g0[k]) { const b = g0[k].boundingBox.clone(); const off = k === 'act' ? pivOf(W) : k === 'spin' ? P.spinAt : null; if (off) b.translate(new THREE.Vector3(...off)); bb.union(b); }
  const m = { geos: { body: g0.body, mag: g0.mag, act: g0.act, spin: g0.spin }, lods: [g0, null, null], pbr: true, id,
    muzzle: V(P.muzzle), eject: V(P.eject), sight: V(P.sight), fore: V(P.fore), magAt: V(P.magAt), magDir: V(P.magDir).normalize(), act: P.actK, actLen: P.actLen,
    actAt: V(P.actAt), cylAt: V(P.cylAt), spinAt: V(P.spinAt), hideMag: !!P.hideMag, shell: !!P.shell, len: bb.max.z - bb.min.z, rear: bb.max.z, front: bb.min.z, bounds: bb,
    hold: W.hold, fx: W.fx || {}, tris: g0.tris, nodes: nodeDefs(W, bb) };
  m.lodGeos = (q) => { const s = isBaked(id) && pack(id, tierOf(q)); return s && s.geos[q] ? s.geos[q] : m.lods[q] || (m.lods[q] = wpnGeos(id, q)); };
  return m;
}
const pivOf = (W) => W.pts.actK === 'cyl' ? W.pts.cylAt : W.pts.actK === 'bolt' ? W.pts.actAt : null;
// the named nodes at rest, in gun space: { name: { p, q, ...extra } }
function nodeDefs(W, bb) {
  const P = W.pts, N = W.nodes || {}, out = {}, q = (rx = 0, ry = 0, rz = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  const put = (name, p, quat, extra = {}) => { out[name] = { p: new THREE.Vector3(...p), q: quat, ...extra }; };
  const gR = N.grip_R || { p: [0, -0.035, 0.012], rx: -0.25 }; put('grip_R', gR.p, q(gR.rx), { w: gR.w, d: gR.d, h: gR.h, angle: gR.angle ?? -gR.rx });
  const gL = N.grip_L || { p: P.fore }; put('grip_L', gL.p || P.fore, q(gL.rx || 0), { kind: gL.kind || 'handguard', w: gL.w, d: gL.d });
  put('hand_L', gL.p || P.fore, q(gL.rx || 0), { on: 'grip' });
  put('muzzle', P.muzzle, q());
  put('eject', P.eject, q(0, 0, 0.35), {});
  put('sight', P.sight, q(), { optic: (N.sight && N.sight.optic) || 'iron' });
  const mg = N.mag || { p: P.magAt, dir: P.magDir }, d = new THREE.Vector3(...(mg.dir || P.magDir)).normalize(); put('mag', mg.p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d));
  if (N.stock) put('stock', N.stock.p || [0, P.muzzle[1] - 0.03, bb.max.z], q()); else if (N.stock !== null && W.hold === 'rifle') put('stock', [0, P.muzzle[1] - 0.03, bb.max.z], q());
  return out;
}
// how each gun is held (the same whichever way it looks)
export const HOLD = (id) => (WPN[id] && WPN[id].hold) || (id === 'gravy' ? 'hip' : id === 'mustard' ? 'one' : id === 'rpg' ? 'shoulder' : ['ketchup', 'brown'].includes(id) ? 'pistol' : 'rifle');
// the nodes of a model made the old way (FOOD WEAPONS): from its points
export function legacyNodes(m) {
  const a = (v) => v ? [v.x, v.y, v.z] : null, W = { hold: m.hold, pts: { muzzle: a(m.muzzle), eject: a(m.eject), sight: a(m.sight), fore: a(m.fore), magAt: a(m.magAt), magDir: a(m.magDir) },
    nodes: { grip_L: { p: a(m.fore), kind: m.hold === 'pistol' || m.hold === 'one' ? 'cup' : 'handguard' }, stock: m.hold === 'rifle' ? undefined : null } };
  return nodeDefs(W, new THREE.Box3(new THREE.Vector3(-0.05, -0.1, m.front ?? -0.3), new THREE.Vector3(0.05, 0.1, m.rear ?? 0.1)));
}
// the nodes as objects on a gun Group (and on its userData.nodes)
export function addNodes(g, m) {
  const nodes = {}; for (const name of ['grip_R', 'grip_L', 'hand_L', 'muzzle', 'eject', 'sight', 'mag', 'stock']) { const d = m.nodes && m.nodes[name]; if (!d) { nodes[name] = null; continue; }
    const o = new THREE.Object3D(); o.name = name; o.position.copy(d.p); o.quaternion.copy(d.q); const { p, q, ...extra } = d; o.userData = { ...extra }; g.add(o); nodes[name] = o; }
  return nodes;
}

// ---- level of detail, chosen as it's drawn: how far it is, for how wide the camera sees (a scope zoomed in counts
// as close). Your own gun (userData.fp) and the shop's (lodLock) stay on the full model
const LOD_D = [2.6, 9.5], _wp = new THREE.Vector3(), _cp = new THREE.Vector3();
const toSmall = (o) => setLod(o, 1);      // (out here, not in lodWatch: made in there it held on to the gun, and no gun drawn all match was ever let go of)
export function lodWatch(g, body) {
  if (g.userData.bones) gunOut(g, toSmall);
  body.onBeforeRender = (renderer, scene, cam) => {
    const U = g.userData; if (U.bones && (U.own || U.fp || U.lodLock === 0)) { const s = pack(U.gun, 0); if (s) s.seen = performance.now(); else wantBig(U.gun); }      // (wanted big: asked for if it isn't here, and on the small one till it is)
    if (U.fp || U.lodLock != null) { if ((U.lodLock ?? 0) !== U.lod) setLod(g, U.lodLock ?? 0); return; }
    _wp.setFromMatrixPosition(g.matrixWorld); _cp.setFromMatrixPosition(cam.matrixWorld); let d = _wp.distanceTo(_cp);
    if (cam.isPerspectiveCamera) d *= Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / 0.62 / (cam.zoom || 1);
    const cur = U.lod || 0, h = 1.12, want = d < LOD_D[0] * (cur > 0 ? 1 / h : h) ? 0 : d < LOD_D[1] * (cur > 1 ? 1 / h : h) ? 1 : 2;
    const w = want || (U.bones && !U.own ? 1 : 0); if (w !== cur) setLod(g, w);      // (a rebuilt gun in somebody else's hands: its near one at the closest, the big picture's for your own and the shop's)
  };
}
export function setLod(g, q) {
  const U = g.userData, m = U.model; if (U.bones && !skinOf(U.gun, q)) return;      // (a rebuilt gun whose other file isn't in yet: it stays as it is)
  const G = m.lodGeos(q); U.lod = q; if (U.bones) dress(g);
  for (const k of ['body', 'mag', 'act', 'spin']) { const ms = U.parts[k]; if (ms && G[k]) ms.geometry = G[k]; }
  if (U.addon) U.addon.visible = q < 2;      // (what stands off a gun in a camo, js/camoaddons.js: nobody can see it from there)
}

// what it's drawn in: its own picture if it's a rebuilt one, the camo it's wearing, through its holder's lens (js/camos.js, js/sndguns.js)
export function dress(g) { const U = g.userData, s = U.bones ? skinOf(U.gun, U.lod || 0) : null, m = (U.lens || ((x) => x))(U.camoKey ? camoMaterial(U.camoKey, s) : wpnMaterial(s)); for (const p in U.parts || {}) if (U.parts[p] && U.parts[p].isMesh) U.parts[p].material = m; }

// ---- for the shop (PART B) and the reference sheets: a full-detail gun of its own, centred on its middle, and what
// the game knows about it (straight from sndkit.js GUNS: nothing copied)
export function weaponPreview(id, newGun) {
  const gun = newGun(id); gun.userData.lodLock = 0; const box = new THREE.Box3().setFromObject(gun), c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const root = new THREE.Group(); root.name = 'weapon preview ' + id; gun.position.sub(c); root.add(gun);
  return { object: root, gun, center: c, size, radius: size.length() / 2, dispose() { root.removeFromParent(); } };
}
