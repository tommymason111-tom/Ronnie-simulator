// PEOPLE FURTHER OFF: SHORTER LISTS OVER THE SAME CORNERS (the light phone game, step 2).
// A person is about 80,000 triangles, most of them smaller than a pixel from across a room. Each character has up to three
// shorter lists of triangles (assets/squad/<who>_rig.far, made beforehand by node tools/far/build.mjs), over the very
// same corners as the full one: the picture, the bones, the belly that swells, the mouth, the eyelids, ink and blood all
// stay exactly where they were, and nothing's kept twice. Which one is by how big the slip would be on THIS screen, under
// half a pixel at the phone's own sharpness: zoomed in, close to, or on a bigger or sharper screen, it's the full one.
// Only for the player's own eyes in play. Every other camera (emotes, attack scenes, films, Date Night's shots, the results,
// the lobby, the locker, portraits, kill cameras), the sun's shadows, and whoever's doing an emote or an attack: the full one.
// The body itself never changes (mesh.geometry is always the full one, for everything that reads it): the list's swapped
// for the one draw call. Fetched one at a time once the game's being played, and a file that's not for this very body
// (farPrint) isn't used. Tests: tests/farpeople.test.mjs.
import * as THREE from 'three';

const VER = (() => { try { return new URL(import.meta.url).search; } catch (e) { return ''; } })();
export const FAR_PX = 620;      // (the lists are named by how far off they're good for with this many pixels to a radian: a phone held upright, 682 x 1477)
const SLACK = 1.05, SWELL = 0.25;      // (further than that by this much before it goes to a shorter one, so nobody flicks to and fro on the line; and how far a belly at its fattest comes out: ragdoll.js swellOf)

// what a list was made for: this many corners and triangles, and a sample of each
export function farPrint(geo) {
  const P = geo.attributes.position, I = geo.index, r = (x) => Math.round(x * 1000); let h = 0x811c9dc5; const add = (v) => { v |= 0; for (let k = 0; k < 4; k++) { h ^= (v >>> (k * 8)) & 255; h = Math.imul(h, 0x01000193) >>> 0; } };
  add(P.count); add(I.count); for (let i = 0; i < P.count; i += 97) { add(r(P.getX(i))); add(r(P.getY(i))); add(r(P.getZ(i))); } for (let i = 0; i < I.count; i += 1009) add(I.getX(i)); return h >>> 0;
}
// the file: 'FAR1', corners, the full list's length, its print, how many lists; for each how far (m), its length and how many corners it uses; then for each, the corners in the order they first come (how
// far on from the last), and each entry as how far back from the newest (a byte plane at a time: gzip does best on that; tools/far/lists.py)
export function readFar(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (v.getUint32(0, true) !== 0x31524146) return null; const n = v.getUint32(4, true), full = v.getUint32(8, true), print = v.getUint32(12, true), L = v.getUint32(16, true), lists = []; let at = 20 + L * 12;
  for (let i = 0; i < L; i++) { const far = v.getFloat32(20 + i * 12, true), k = v.getUint32(24 + i * 12, true), c = v.getUint32(28 + i * 12, true), order = new Uint32Array(c), out = n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let last = 0, top = -1;
    for (let j = 0; j < c; j++) { const z = u8[at + j] | u8[at + c + j] << 8 | u8[at + 2 * c + j] << 16; last += (z >>> 1) ^ -(z & 1); order[j] = last; } at += c * 3;
    for (let j = 0; j < k; j++) { const f = top + 1 - (u8[at + j] | u8[at + k + j] << 8); if (f > top) top = f; out[j] = order[f]; } at += k * 2; lists.push({ far, index: new THREE.BufferAttribute(out, 1) }); }
  return at === u8.length ? { n, full, print, lists } : null;
}

const MODELS = new Map();      // who -> null (asked for, or there's none) or its lists (at most one set a character, 16 of them: a quarter of a megabyte each)
const queue = []; let busy = false, scene0 = null, cam0 = null;
export const far = { off: false, stats: { full: 0, short: 0 }, models: MODELS, get waiting() { return queue.length + (busy ? 1 : 0); } };
// (one after another, off the main thread but for the last millisecond of each)
async function fetchAll() {
  busy = true; while (queue.length) { const who = queue.shift(); try { const res = await fetch(`assets/squad/${who}_rig.far${VER}`); if (res.ok) { const u8 = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); await new Promise(r => setTimeout(r, 0)); MODELS.set(who, readFar(u8)); } } catch (e) {} } busy = false;
}
// the bones that move them (the hundreds of soft ones ride on those, and their own places in the world aren't kept: rig.js hookSkin), and how far their flesh is from the nearest of them at most
function flesh(rag, g) {
  const sk = rag.mesh.skeleton, k = rag.rig && rag.rig.skin, n = sk.bones.length - (k && k.K ? k.K : 0), R = new Float32Array(n * 3), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = g.attributes.position; let far2 = 0;
  for (let i = 0; i < n; i++) { const e = m.copy(sk.boneInverses[i]).invert().elements; R[i * 3] = e[12]; R[i * 3 + 1] = e[13]; R[i * 3 + 2] = e[14]; }
  for (let i = 0; i < P.count; i += 13) { v.fromBufferAttribute(P, i).applyMatrix4(rag.mesh.bindMatrix); let d2 = Infinity; for (let j = 0; j < n * 3; j += 3) { const x = R[j] - v.x, y = R[j + 1] - v.y, z = R[j + 2] - v.z, q = x * x + y * y + z * z; if (q < d2) d2 = q; } if (d2 > far2) far2 = d2; }
  return { bones: n, out: Math.sqrt(far2) + 0.02 };
}
// is this body the one its lists are for? (once for each body)
function mine(rag) {
  if (rag.far !== undefined) return rag.far; const m = MODELS.get(rag.modelKey), g = rag.qlod.base; if (!m) return null; const ok = g.index && g.attributes.position.count === m.n && g.index.count === m.full && farPrint(g) === m.print; if (!ok) console.warn('farpeople: the lists are not for this body, drawn in full (node tools/far/build.mjs): ' + rag.modelKey);
  return (rag.far = ok ? { lists: m.lists, at: -1, full: g, ...flesh(rag, g) } : null);
}
// how far off the nearest of them is, as far as the size of a slip on the screen goes: as if straight ahead, on a phone, life size
function reach(rag, F, V, f) {
  const B = rag.mesh.skeleton.bones, fat = rag.mesh.morphTargetInfluences, out = F.out + (fat && fat.length ? SWELL * Math.max(0, fat[0]) : 0); let near = Infinity;
  for (let i = 0; i < F.bones; i++) { const e = B[i].matrixWorld.elements, x = e[12], y = e[13], z = e[14], s = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])), pad = out * s;
    const vx = V[0] * x + V[4] * y + V[8] * z + V[12], vy = V[1] * x + V[5] * y + V[9] * z + V[13], vz = -(V[2] * x + V[6] * y + V[10] * z + V[14]) - pad; if (!(vz > 0.05)) return 0;
    const q = vz * vz / (Math.sqrt(vx * vx + vy * vy + vz * vz) * s); if (q < near) near = q; }
  return near === Infinity ? 0 : near * FAR_PX / f;      // (off to the side of a wide picture things are drawn bigger for how far away they are)
}
// just before the picture's drawn. on: these are the player's own eyes, in play. chars: everybody
export function farFrame(renderer, scene, cam, on, chars) {
  cam0 = null; if (!on || far.off || typeof DecompressionStream === 'undefined') return; scene0 = scene; cam0 = cam; far.stats.full = far.stats.short = 0; cam.updateWorldMatrix(true, false);
  const V = cam.matrixWorldInverse.copy(cam.matrixWorld).invert().elements, f = cam.projectionMatrix.elements[5] * renderer.domElement.height / 2;
  for (const c of chars) { const rag = c.rag; if (!rag || !rag.modelKey || !rag.mesh || !rag.qlod) continue; if (!MODELS.has(rag.modelKey)) { MODELS.set(rag.modelKey, null); queue.push(rag.modelKey); if (!busy) fetchAll(); continue; } const F = mine(rag); if (!F) { if (rag.mesh.farOf) rag.mesh.farOf = undefined; continue; }
    if (rag.keepNear || rag.shoes || rag.layers || c.state === 'act' || (c.emote && c.emote.active)) { F.at = -1; far.stats.full++; continue; }
    const d = reach(rag, F, V, f); let i = F.at; while (i + 1 < F.lists.length && d >= F.lists[i + 1].far * SLACK) i++; while (i >= 0 && d < F.lists[i].far) i--; F.at = i; far.stats[i < 0 ? 'full' : 'short']++; rag.mesh.farOf = F; }
}
export function farEnd() { cam0 = null; }
export const farEyes = (cam, scene) => cam0 !== null && cam === cam0 && scene === scene0;      // (is this the player's own eyes, in play? levels/farblocks.js)
// round the one draw call (main.js, inside walls.js and matviews.js)
export function farPeople(renderer) {
  const draw = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (cam, scene, geometry, m, o, group) {
    const F = cam0 !== null && cam === cam0 && scene === scene0 && o.isSkinnedMesh ? o.farOf : undefined; if (F === undefined || F.at < 0 || geometry !== F.full || m.wireframe) return draw.call(this, cam, scene, geometry, m, o, group);
    const I = geometry.index; geometry.index = F.lists[F.at].index; try { draw.call(this, cam, scene, geometry, m, o, group); } finally { geometry.index = I; } };
}
