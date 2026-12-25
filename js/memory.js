// Keeping memory down (phones, iPhones above all, close a page that uses too much: "A problem repeatedly occurred").
// Nothing here changes how anything looks: it only stops memory piling up.
//
// 1. A SWEEPER. Everything the game draws (shapes, materials, pictures) is noted. Every few seconds, and after every
//    new game, anything that's no longer in the world (the last game's characters, their speech bubbles, a finished
//    emote's props, an old mode's signs...) is let go of on the graphics chip. If it's ever wanted again it's simply
//    sent back (three.js re-uploads it), so nothing can go missing; it just stops building up game after game.
// 2. ONE COPY, NOT TWO. Once the level's shapes and the photos inside models are on the graphics chip, the copies the
//    browser was also keeping in ordinary memory are thrown away (the chip's copy is the one that's drawn). Only for
//    things that never change and are never let go of.
import * as THREE from 'three';
import { letGo, sweepNow } from './letgo.js';
import { squeeze, squeezePics, canSqueeze } from './astc.js';
import { CORE, crewNow, PACKED } from './crew.js';
import { late, breath } from './breath.js';

const SEEN = { geo: new Set(), mat: new Set(), tex: new Set() };
const KEEP = new WeakSet();
// every picture is noted the moment it's made (or redrawn), not just if it happens to be in the world when we look:
// some come and go between looks (a portrait for an attack, a sign swapped for a new one) and were never let go of
{ const d = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
  if (d && d.set && !THREE.Texture.prototype.__memNoted) { THREE.Texture.prototype.__memNoted = true;
    Object.defineProperty(THREE.Texture.prototype, 'needsUpdate', { configurable: true, get: d.get, set(v) {
      // (a level picture whose spare copy was let go of, being drawn on again: put its picture back first, if whoever
      // draws on it still has it; if nobody does, nothing can have changed, and the chip's copy stays as it is)
      if (v && this.__cvRef) { const c = this.__cvRef.deref(); if (!c || !c.width) return; this.source.data = c; this.__cvRef = null; }      // (gone, or freed by freeCanvas: the chip's copy stays as it is)
      if (v && this.__onRedraw) { const f = this.__onRedraw; this.__onRedraw = null; try { f(); } catch (e) {} }      // (a sign packed onto a shared sheet (perf.js) being drawn on: it comes back out as its own sign)
      // (a swell on the chip (three.js makes each body's belly swell into a picture of its own, and lets it go with the body's shape): its spare
      // copy's dropped once it's sent. The sweeper leaves it be: let go of every few seconds as something not in the world, it was sent again each time)
      if (v && this.isDataArrayTexture && this.type === THREE.FloatType) { d.set.call(this, v); this.onUpdate = () => { this.onUpdate = null; this.image.data = null; }; return; }
      d.set.call(this, v); if (v) SEEN.tex.add(this); } }); } }           // let go of the spare copy: never dispose these (they couldn't be sent again)
// a level shape whose spare copy is gone can't be sent to the chip again, so it must never be let go of (by anything)
// (and nothing at all is let go of while the 3D context is lost, or back but the page not started again yet (main.js
// __glLost): what three.js would free there belongs to the old context, and freeing it on the new one is an error
// (WebKit: "delete: object does not belong to this context", places.test's lost-context check, every WebKit run on GitHub
// before 2.31.414; the shader warm-up's stand-ins and the food cuts). The page starts again anyway: textures and render
// targets wait too)
const glGone = () => globalThis.__glLost === true;
for (const C of [THREE.Texture, THREE.RenderTarget]) { const d = C.prototype.dispose; if (d && !d.__glSafe) { const f = function () { if (glGone()) return; return d.call(this); }; f.__glSafe = true; C.prototype.dispose = f; } }
{ const d = THREE.BufferGeometry.prototype.dispose; if (!d.__memSafe) { const f = function () { if (this.__cpuFreed || glGone()) return; return d.call(this); }; f.__memSafe = true; f.__orig = d; THREE.BufferGeometry.prototype.dispose = f; } }
const texKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap', 'lightMap', 'specularMap', 'displacementMap', 'envMap', 'gradientMap'];
const each = (root, f) => root.traverse(o => { if (o.geometry) f('geo', o.geometry, o); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
  for (const m of ms) { f('mat', m, o); for (const k of texKeys) if (m[k] && m[k].isTexture) f('tex', m[k], o); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) f('tex', u.value, o); } });

// what's in the world right now (and note it as seen)
function inUse(scene, extra = []) { const U = { geo: new Set(), mat: new Set(), tex: new Set() };
  const add = (kind, r) => { U[kind].add(r); SEEN[kind].add(r); }; each(scene, add); for (const o of extra) if (o) each(o, add); return U; }

// let go of everything that's no longer in the world
export function sweep(scene, extra) {
  const U = inUse(scene, extra); let n = 0;
  for (const kind of ['geo', 'mat', 'tex']) for (const r of [...SEEN[kind]]) {
    if (U[kind].has(r)) continue; SEEN[kind].delete(r);
    if (KEEP.has(r) || (r.source && KEEP.has(r.source)) || r.isRenderTargetTexture || r.isVideoTexture || (r.userData && r.userData.keep)) continue;      // (a copy of a picture whose spare copy went: the same)
    try { r.dispose(); n++; } catch (e) {} }
  return n;
}

// a shape whose copy is let go of (nothing can read it back, so nothing sees the change): its normals and colours sent to
// the chip as 16-bit numbers instead of 32-bit ones (the level's colours and normals are a third of its ~125MB of shapes
// on the chip; 16 bits is finer than the screen can show either: the picture's identical)
// ...and every corner that's exactly the same as one before it (same place, normal, colour, uv) sent once, with a list of
// which corners each triangle uses: the level's boxes and cylinders repeat ~40% of their corners (~20MB less on the
// chip at the pub; the same triangles in the same order: the picture's identical). (The sums: levels/bakecore.js pack)
const SHARE = ['position', 'normal', 'color', 'uv', 'uv1', 'surf'];      // (surf: what a part is made of, levels/surface.js)
// what pack() is given of a shape: its lists of numbers, and whether its corners can be shared
function partsOf(g) {
  const keys = Object.keys(g.attributes), at = keys.map(k => g.attributes[k]);
  const share = !g.index && !!g.attributes.position && keys.every(k => SHARE.includes(k)) && !at.some(a => !a.array || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) && !(g.morphAttributes && Object.keys(g.morphAttributes).length);
  const A = []; keys.forEach((k, i) => { const a = at[i]; if (a.array && !a.isInterleavedBufferAttribute && (share || ['normal', 'color', 'surf'].includes(k))) A.push({ k, v: a.array, s: a.itemSize, norm: a.normalized }); });
  return { A, share };
}
// ...and what comes back, put on it
function putParts(g, A, index) {
  for (const { k, v, s, norm, made } of A) { const a = g.attributes[k]; if (!made) { a.array = v; continue; } const na = new THREE.BufferAttribute(v, s, norm); na.name = a.name; g.setAttribute(k, na); }
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
}
function compact(g) { const { A, share } = partsOf(g), index = CORE.pack(A, share); putParts(g, A, index); }
const canPack = (o) => { const g = o.geometry; return !(!g || KEEP.has(g) || (g.userData && g.userData.keepCPU) || o.isSkinnedMesh || (g.morphAttributes && Object.keys(g.morphAttributes).length)); };
// THE WHOLE LEVEL PACKED BEFORE IT'S FIRST DRAWN (main.js), by the crew (crew.js), with the screen free meanwhile: every
// shape made small, then marked to be let go of the moment it's sent (releaseLevelGeometry, below, finds it done). The
// small ones go over in bundles, and a level's patches were made ready as they were baked (kit.js bakePatches). A list two shapes share is copied, not handed over: the other still needs it
export async function packLevel(meshes) {
  const crew = crewNow(), uses = new Map(), G = [];
  for (const o of meshes) { if (late()) await breath(); const g = o.geometry; if (!canPack(o) || PACKED.has(g)) continue; PACKED.add(g);
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();      // (worked out first: they need the shape)
    const P = partsOf(g); G.push([g, P]); for (const b of new Set(P.A.map(a => a.v.buffer))) uses.set(b, (uses.get(b) || 0) + 1); }
  if (!crew) { for (const [g, { A, share }] of G) { if (late()) await breath(); const index = CORE.pack(A, share); putParts(g, A, index); } return; }
  const size = (P) => P.A.reduce((n, a) => n + a.v.length, 0), jobs = []; let bag = [], n = 0;
  const send = () => { if (!bag.length) return; const list = bag, w = n; bag = []; n = 0; const T = new Set(); for (const [, { A }] of list) for (const a of A) if (uses.get(a.v.buffer) === 1) T.add(a.v.buffer);
    jobs.push(crew.ask(-1, { do: 'pack', shapes: list.map(([, P]) => P) }, [...T], w).then(({ shapes }) => { list.forEach(([g], i) => putParts(g, shapes[i].A, shapes[i].index)); })); };
  for (const q of G.sort((a, b) => size(b[1]) - size(a[1]))) { if (late()) await breath(); bag.push(q); n += size(q[1]); if (n > 400000 || bag.length >= 60) send(); }
  send(); await Promise.all(jobs);
}
// throw away the ordinary-memory copy of the level's shapes, once they're on the graphics chip
export function releaseLevelGeometry(meshes, max = 120) {
  // (a few at a time: each is sent to the chip once more, and its spare copy goes the moment that's done)
  let n = 0, bytes = 0;
  for (const o of meshes) { if (n >= max) break; const g = o.geometry; if (!g || KEEP.has(g) || (g.userData && g.userData.keepCPU) || o.isSkinnedMesh || (g.morphAttributes && Object.keys(g.morphAttributes).length)) continue;
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();      // (worked out first: they need the shape)
    KEEP.add(g); g.__cpuFreed = true; o.userData.cpuFreed = true; n++; if (!PACKED.has(g)) compact(g);
    for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array && a.onUpload) { bytes += a.array.byteLength; a.onUpload(function () { this.array = null; }); a.needsUpdate = true; } }
  if (n) CORE.rest();      // (pack()'s working space, ~22MB at the pub, let go once the level's done: it was kept for the whole game, 2.31.225)
  return n;
}
// ...and of the photos inside models (characters, hands, food): only once they're actually on the chip. (Pictures the
// game draws itself are left alone: some get drawn on again later, a sign you write on, a photo, a scoreboard.)
export function releaseTextures(renderer, scene) {
  let bytes = 0; const props = renderer.properties;
  each(scene, (kind, t) => { if (kind !== 'tex' || KEEP.has(t) || !t.image || t.isRenderTargetTexture || t.isVideoTexture || (t.userData && t.userData.keepCPU)) return;      // (keepCPU: also drawn by the title's Ronnie, on his own graphics context)
    const im = t.image; if (!(typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap)) return;
    const p = props.get(t); if (!p || !p.__webglTexture || t.version === 0 || (p.__version !== undefined && p.__version !== t.version)) return;      // (not on the chip yet, or due an update)
    KEEP.add(t); if (t.source) KEEP.add(t.source);
    bytes += (im.width || 0) * (im.height || 0) * 4;
    const w = im.width, h = im.height; try { im.close(); } catch (e) {} t.source.data = { width: w, height: h };
  });
  return bytes;
}
// ...and the pictures the level draws for itself (signs, posters, labels, menus, wallpaper): once one is on the chip, the
// texture stops holding its canvas. Nothing else holds most of them, so their memory goes (on an iPhone these were
// ~150MB, and Safari also has a hard limit on canvas memory). The few that are drawn on again later (a scoreboard, the
// fruit machine's screen, the lightbox) are still held by the code that draws them, so they're kept, and handed back
// to the texture the moment they're redrawn (see needsUpdate above). Pictures not yet seen are sent to the chip a few
// at a time, so their canvases can go too (and walking into a new room never stalls on uploading its pictures).
const LEVELTEX = [], LEVELSRC = new WeakSet();      // (LEVELSRC: the pictures done that way, which only a level drew: freeGame)
export function noteLevelTextures(meshes) {
  const s = new Set(); for (const o of meshes) { const ms = o.material ? [].concat(o.material) : []; for (const m of ms) for (const k of texKeys) { const t = m[k]; if (t && t.isTexture && !s.has(t)) { s.add(t); LEVELTEX.push(t); if (!t.__who) t.__who = whose(t, o); } } }
  return LEVELTEX.length;
}
const isCanvas = (im) => (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && im instanceof OffscreenCanvas);
export function releaseLevelCanvases(renderer, uploadMax = 24) {
  if (typeof WeakRef === 'undefined') return 0;
  const props = renderer.properties; let n = 0, up = 0;
  for (let i = LEVELTEX.length - 1; i >= 0; i--) { const t = LEVELTEX[i], im = t.image;
    if (!im || !isCanvas(im) || t.isRenderTargetTexture || (t.userData && t.userData.keepCPU)) { LEVELTEX.splice(i, 1); continue; }
    let p = props.get(t);
    if ((!p || !p.__webglTexture) && up < uploadMax) { try { renderer.initTexture(t); up++; } catch (e) { LEVELTEX.splice(i, 1); continue; } p = props.get(t); }
    if (!p || !p.__webglTexture || t.version === 0 || (p.__version !== undefined && p.__version !== t.version)) continue;      // (not on the chip yet, or due an update)
    letCanvasGo(t, im); LEVELTEX.splice(i, 1); n++;
  }
  return n;
}
// a picture the level made once (a sign sheet: perf.js atlasSigns), sent to the chip now and its canvas freed at once,
// the same way as above (so the next one's canvas isn't held alongside it)
export function uploadNow(renderer, t) {
  const im = t && t.image; if (!im || !isCanvas(im) || typeof WeakRef === 'undefined' || (t.userData && t.userData.keepCPU)) return false;
  try { renderer.initTexture(t); } catch (e) { return false; }
  const p = renderer.properties.get(t); if (!p || !p.__webglTexture || t.version === 0 || (p.__version !== undefined && p.__version !== t.version)) return false;
  KEEP.add(t); if (t.source) KEEP.add(t.source);
  t.__cvRef = new WeakRef(im); LEVELSRC.add(t.source); t.source.data = { width: im.width, height: im.height }; return freeCanvas(t, im);
}
// (the same, a quarter of the size on the chip where it can be: astc.js. The picture to use in its place, or null: then it's uploadNow's)
export async function uploadSmall(renderer, t) {
  const im = t && t.image; if (!im || !isCanvas(im) || typeof WeakRef === 'undefined' || (t.userData && t.userData.keepCPU)) return null;
  const z = await squeeze(renderer, t); if (!z) return null;
  KEEP.add(z); KEEP.add(z.source); z.__cvRef = new WeakRef(im); LEVELSRC.add(z.source); freeCanvas(t, im); return z;
}
// THE LEVEL'S OTHER PICTURES the same (walls, floors, window views, the cans' labels), before any of them's been sent or drawn, one after another behind
// the loading screen, each canvas freed as its picture's done: what's held only goes down. Only what's drawn once and never again (__once): not the
// tellies, the fruit machines' screens or a scoreboard. A sheet of see-through signs too, last, if it's a big one (CLEAR pixels: fine lettering comes out
// rough in a small one's little copies). Left: a cut-out (its edge is where its see-through passes half), and a picture a shader reads, unless it's marked
// solid. Whatever can't be is sent as it was (releaseLevelCanvases). alive: this game's still on
const CLEAR = 1024 * 512, sized = (t) => !!t.image && t.image.width * t.image.height;
// (a sheet that's one of those: not sent yet, its canvas kept till then. Said by whoever makes it: main.js, atlasSigns)
export const waitsForBlocks = (t) => canSqueeze() && isCanvas(t.image) && !t.userData.solid && sized(t) >= CLEAR;
export async function squeezeLevel(renderer, meshes, alive) {
  if (typeof WeakRef === 'undefined') return 0; const by = new Map(), add = (t, see, cut) => { const im = t && t.isTexture && !t.isRenderTargetTexture && t.image; if (!im || !isCanvas(im) || !im.__once || im.__draw || !im.width) return; let g = by.get(t.source); if (!g) by.set(t.source, g = { ts: new Set(), im, size: sized(t), see: false, cut: false }); g.ts.add(t); g.see = g.see || see; g.cut = g.cut || (cut && !t.userData.solid); };
  for (const o of meshes) for (const m of [].concat(o.material || [])) if (m) { const see = !!m.transparent, cut = m.alphaTest > 0 || !!m.alphaHash || !!m.uniforms; for (const k of texKeys) add(m[k], see, cut); if (m.uniforms) for (const u of Object.values(m.uniforms)) add(u && u.value, see, cut); }
  const l = [...by.values()].filter(g => !g.cut && (!g.see || g.size >= CLEAR)).sort((a, b) => a.see - b.see || b.size - a.size);      // (the biggest first: a slow phone only gets through some)
  return squeezePics(renderer, l.map(({ ts: s, im, see }) => { const ts = [...s]; return [ts, see ? 'clear' : 'level', () => { if (ts.some(x => x.userData.keepCPU)) return; for (const x of ts) KEEP.add(x); letCanvasGo(ts[0], im); }]; }), alive);
}
const letCanvasGo = (t, im) => { KEEP.add(t); if (t.source) KEEP.add(t.source); thumbOf(t, im); t.__cvRef = new WeakRef(im); LEVELSRC.add(t.source); t.source.data = { width: im.width, height: im.height }; return freeCanvas(t, im); };
// ...and one a level's own shader is handed (the skyline all round the pub and Lidl, 4096 x 288: 5MB): noteLevelTextures looks at a
// material's ordinary pictures only, so it was kept all game. Only what's drawn once (__once) and never again. A lost 3D context that
// comes back starts the page again (main.js), which draws it again, exactly the same (tests/skyline.test.mjs)
export function uploadShaderPics(renderer, meshes) {
  let n = 0; for (const o of meshes) for (const m of [].concat(o.material || [])) if (m.uniforms) for (const u of Object.values(m.uniforms)) { const t = u && u.value; if (t && t.isTexture && t.image && t.image.__once && t.image.width && uploadNow(renderer, t)) n++; }
  return n;
}
// A canvas drawn once and held by nothing but its texture (textures.js canvasTex, perf.js's sign sheets: marked __once),
// whose texture has let go of it: its pixels freed now (a canvas sized 0 x 0 keeps no picture), not whenever the browser
// next cleans up. Safari held ~250MB of these through a load at the pub (2.31.213), and counts canvases against a hard
// limit of its own. The chip's copy is what's drawn, so nothing changes on screen. (A canvas still drawn on by its own
// code is never marked, and keeps the WeakRef way above.)
// (first, a tiny copy of it, 64 pixels at most: what's put up if a cache ever hands the picture to a later game (revive), soft for that
// game instead of the page starting again. Nothing of the game it was drawn in: remembering HOW to draw it would hold on to the whole of
// that. 64 of them to a sheet, a canvas each 1MB, as Safari counts canvases and a tiny one is slow to copy to; a sheet goes with its pictures)
const THUMB = new WeakMap(), TH = 64, SHEET = 512; let sheet = null, cell = 0;
export function thumbOf(t, im) {
  if (!t.source || THUMB.has(t.source) || !im || !im.__once || im.__draw || !im.width) return;
  try { if (!sheet || cell >= (SHEET / TH) ** 2) { const c = document.createElement('canvas'); c.width = c.height = SHEET; sheet = c.getContext('2d'); cell = 0; }
    const k = Math.min(1, TH / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), n = SHEET / TH, x = cell % n * TH, y = (cell / n | 0) * TH;
    sheet.drawImage(im, 0, 0, im.width, im.height, x, y, w, h); cell++; THUMB.set(t.source, { c: sheet.canvas, x, y, w, h }); } catch (e) { /* no stand-in: the page starts again, as it would have */ }
}
export const standIn = (t) => (t && t.source && THUMB.get(t.source)) || null;
// (up it goes, for everybody who shares the picture. False if there isn't one)
function softly(t) {
  const q = standIn(t); if (!q) return false; if (!q.on) { try { const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; c.getContext('2d').drawImage(q.c, q.x, q.y, q.w, q.h, 0, 0, q.w, q.h); c.__gone = true; q.on = c; q.c = null; } catch (e) { return false; } }
  t.__cvRef = null; t.source.data = q.on; t.needsUpdate = true; return true;      // (__gone, still: a cache that asks makes a new one)
}
export const FREED = { canvases: 0, bytes: 0 };
export function freeCanvas(t, im) {
  if (!im || !im.__once || !isCanvas(im) || !im.width) return false;
  FREED.canvases++; FREED.bytes += im.width * im.height * 4; im.width = 0; im.height = 0; return true;
}
export const keep = (r) => { if (r) KEEP.add(r); return r; };

// 3. A GAME ENDING (2.31.261: no reload between games any more). When a game is left (the menus, the lobby, another
//    place), everything its world used is let go of on the graphics chip: freeGame. Anything that can be sent to the
//    chip again (its spare copy still here) goes at once: if the next game uses it, it's simply sent again. What can't be
//    (its spare copy let go of, above) is one of two things:
//      THE LEVEL'S OWN (its shapes, and the pictures it drew: goNow, below), ~300MB at the pub: gone there and then. It
//      used to wait for the browser to clean up, and with nobody clearing up between games the next world was built on top
//      of the last one: twice the pub on the chip at once, and an iPhone closes the page (2026-12-22).
//      ANYTHING A CACHE MAY STILL HOLD (the photos in models, a shape made once for every game) waits on the chip, held
//      weakly (LIMBO): once nothing holds it any more it goes (reap, every few seconds), and until then it's kept for
//      whichever game uses it next.
let TOLD = 0;      // (one note a game to js/crash.js is plenty)
let MARK = { geo: Infinity, mat: Infinity, tex: Infinity };
const SHARED = new WeakSet();
export const shared = (r) => { if (r) SHARED.add(r); return r; };      // (kept from game to game as it is: never let go of)
const ids = () => { const m = new THREE.Material(), t = new THREE.Texture(), o = { geo: new THREE.BufferGeometry().id, mat: m.id, tex: t.id }; m.dispose(); t.dispose(); return o; };
const LIMBO = [], INLIMBO = new WeakSet();
function toLimbo(renderer, kind, x) {
  if (INLIMBO.has(x) || typeof WeakRef === 'undefined') return INLIMBO.has(x);
  if (kind === 'tex') { const p = renderer && renderer.properties.get(x); if (!p || !p.__webglTexture) return false;
    LIMBO.push({ kind, ref: new WeakRef(x), src: x.source ? new WeakRef(x.source) : null, gl: p.__webglTexture }); }
  else LIMBO.push({ kind, ref: new WeakRef(x), shell: Object.assign(Object.create(THREE.EventDispatcher.prototype), { id: x.id, index: x.index, attributes: { ...x.attributes }, morphAttributes: { ...x.morphAttributes }, _listeners: x._listeners, isInstancedBufferGeometry: !!x.isInstancedBufferGeometry }) });
  INLIMBO.add(x); return true;
}
// THE LEVEL'S OWN, gone from the chip now, not when the browser gets round to it. Made since this game started (MARK), and
// either a shape whose spare copy the level let go of, or a picture the level drew and freed the canvas of. A place's
// caches make a new one when they see it's gone. THE RULE FOR A CACHE IN js/levels: it asks canvasGone (textures.js) before
// it hands one out, or what it keeps is shared() or keepCPU, never let go of (tests/lint looks, tests/gamefree plays every place
// after every other). If one ever slips through it's never drawn blank: revive, above main.js's build, finds it behind the
// loading screen and the page starts again there, with a report (js/crash.js) saying which
let DOT = null; export const dotOf = () => { if (!DOT) { DOT = document.createElement('canvas'); DOT.width = DOT.height = 1; DOT.__gone = true; } return DOT; };
const goesNow = (kind, x) => (kind === 'geo' ? !!x.__cpuFreed : kind === 'tex' ? !!x.__cvRef || !!(x.source && LEVELSRC.has(x.source)) : false);
// (shares: its picture is also one that's staying (a copy with other wrapping, of a sign in the place that's kept): only this copy goes, and the picture's left alone. It was swapped for the dot,
// and a pub kept for the next game was thrown away as having lost a picture it still had: tests/keptroom.test.mjs on WebKit)
function goNow(kind, x, shares = false) {
  globalThis.__freedNow && globalThis.__freedNow(kind, x);      // (tests/gamefree.test.mjs: proves nothing alive held it)
  KEEP.delete(x);
  if (kind === 'geo') { THREE.BufferGeometry.prototype.dispose.__orig.call(x); x.__gone = true; x.__cpuFreed = false; x.index = null; x.attributes = { position: new THREE.BufferAttribute(new Float32Array(0), 3) }; x.morphAttributes = {}; x.groups = []; return; }
  if (shares) { x.__cvRef = null; x.dispose(); x.__gone = true; x.__was = x.__was || (x.image ? x.image.width + 'x' + x.image.height : ''); return; }
  const c = x.__cvRef && x.__cvRef.deref(); x.__cvRef = null;
  if (c && c.width && isCanvas(c)) { x.source.data = c; KEEP.delete(x.source); x.dispose(); return; }      // (its canvas is still here (a scoreboard, drawn on by its own code): it can be sent again like anything else)
  x.dispose(); x.__gone = true; x.__was = x.__was || x.image.width + 'x' + x.image.height;
  if (!x.image.__gone) x.source.data = dotOf();      // (__gone: on the picture too, for whoever shares it: textures.js canvasGone)
  x.onUpdate = () => { x.onUpdate = null; const first = !TOLD++; blank('drawn again after its game: ' + (x.__who || (x.name || '') + ' ' + x.__was));      // (after the level's built, that is: revive looks before. We're told, and its tiny copy goes up in its place, or if there isn't one the next game starts on a fresh page)
    try { if (first && window.__crashNote) window.__crashNote('memory: a picture ' + REVIVED.last, { where: 'memory' }); queueMicrotask(() => { x.dispose(); if (!softly(x)) window.__needReload = window.__needReload || 'memory'; }); } catch (e) {} };
}
// (one thing a cache has let go of for good: gone from the chip now)
export function dropNow(x) { if (!x || x.__gone) return; for (let i = LIMBO.length - 1; i >= 0; i--) if (LIMBO[i].ref.deref() === x) LIMBO.splice(i, 1); goNow('tex', x); }
// (what's in LIMBO that nothing holds any more: let go of on the chip now. Returns how many)
export function reap(renderer) {
  if (!LIMBO.length || !renderer) return 0; const gl = renderer.getContext(), done = new Set(), waits = new Set(); let n = 0;
  for (const e of LIMBO) if (e.kind === 'tex' && e.ref.deref()) waits.add(e.gl);
  for (let i = LIMBO.length - 1; i >= 0; i--) { const e = LIMBO[i]; if (e.ref.deref()) continue;
    if (e.kind === 'tex') { if (e.src && e.src.deref()) { if (!waits.has(e.gl)) { waits.add(e.gl); continue; } LIMBO.splice(i, 1); n++; continue; }      // (its picture's still held (a cache's): one entry each waits for it)
      if (!done.has(e.gl)) { done.add(e.gl); try { gl.deleteTexture(e.gl); renderer.info.memory.textures--; } catch (er) {} } }
    else { try { e.shell.dispatchEvent({ type: 'dispose' }); } catch (er) {} }
    LIMBO.splice(i, 1); n++; }
  return n;
}
export const limboSize = () => LIMBO.length;
// WHATEVER'S LEFT, SWEPT UP before the next world's built (behind its loading screen): the old game's things in the page itself,
// and what waits in LIMBO, only go once the browser has swept, and a phone that's just sat in the lobby sees no reason to.
// A backup: the big things have gone already (goNow, and main.js exitGame). old: WeakRefs to what should have gone. letgo.js
export async function clearOut(renderer, old = [], o = {}) {
  if (typeof WeakRef === 'undefined') return -1; const n = await sweepNow(old, o);
  if (renderer) for (let i = 0; i < 2; i++) { try { reap(renderer); } catch (e) { /* the timer has it (main.js) */ } await new Promise(r => setTimeout(r, 0)); }      // (twice: a picture several things shared waits a turn for the last of them)
  return n;
}
// (a picture whose own copy was let go of, by anyone (perf.js's packed signs too): only a {width, height} left in its place)
const stub = (t) => { const im = t.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && !t.isFramebufferTexture && !t.isCompressedTexture && !t.isCubeTexture && !t.isDataTexture && !t.isVideoTexture && t.image;
  return !!im && Object.getPrototypeOf(im) === Object.prototype && Object.keys(im).every(k => k === 'width' || k === 'height'); };
// (a game starting: a picture a cache kept from an earlier game on this page whose canvas was let go of (above, and
// perf.js's packed signs), and that was never on the chip itself (a packed sign, a copy with other wrapping): there's
// nothing to send, so it's given a blank instead of failing every frame. Such a cache should make a new one (textures.js
// canvasGone); REVIVED.blank counts the ones that don't (tests/noreload.test.mjs: none). Every game used to start on a
// fresh page and never met one)
export const REVIVED = { blank: 0, last: '', names: new Set(), soft: 0 };      // (names: the first dozen kinds, to find the cache)
{ const d = THREE.Texture.prototype.dispose; THREE.Texture.prototype.dispose = function () { try { this.__dw = Math.round(performance.now()) + ' ' + (window.__crashStep || '') + ' ' + new Error().stack.split('\n').slice(0, 6).map(l => l.replace(/https?:\/\/[^/]+\//, '').replace(/\?v=[^:]*/, '')).join(' <- '); } catch (e) {} return d.call(this); }; }
let DG = null;
const whose = (t, o) => { let up = '', q = o && o.parent; for (let k = 0; q && k < 4; k++, q = q.parent) if (q.name) up += ' < ' + q.name; const m = o && [].concat(o.material)[0], im = t.isTexture && t.image;
  return (o && (o.name || o.type)) + ' ' + (im ? (t.__was || im.width + 'x' + im.height) : t.type) + (t.name ? ' ' + t.name : '') + (m ? ' ' + (m.name || m.type) + (m.map === t ? '.map' : '') : '') + up + ' @' + (o && o.getWorldPosition ? o.getWorldPosition(o.position.clone()).toArray().map(v => v.toFixed(1)).join(',') : '') + ' v' + (o && o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) + ' #' + t.id + ' ' + Object.keys(t.userData).join('/'); };
const blank = (what) => { REVIVED.blank++; REVIVED.last = what; if (REVIVED.names.size < 12) REVIVED.names.add(what); };
// Returns how many have nothing at all to show: main.js then starts the page again behind the loading screen, where every cache is
// new. Not for one with a stand-in (REVIVED.soft): a soft picture for one game beats a restart, and we're told either way. Nor for
// a relief (bumps, shine): the wall's left flat
const RELIEF = new Set(['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'specularMap', 'displacementMap']);
export function revive(renderer, root) {
  const props = renderer.properties, met = new Map(); let n = 0, all = 0;
  const lost = (kind, t) => { if (t.__gone || (kind === 'tex' && t.image && t.image.__gone)) return true; if (kind !== 'tex' || !stub(t)) return false; const p = props.get(t); return !(p && p.__webglTexture); };
  each(root, (kind, t, o) => { if (!met.has(t)) { const l = lost(kind, t); met.set(t, l); if (l) { all++; const pp = props.get(t); console.log('LOST ' + all + ' ' + JSON.stringify({ who: whose(t, o), tw: t.__who, own: !!t.__gone, im: !!(t.image && t.image.__gone), stub: stub(t), chip: !!pp.__webglTexture, init: !!pp.__webglInit, v: t.version, src: t.source && t.source.id, wrap: [t.wrapS, t.wrapT, t.repeat.x, t.repeat.y], vis: o && o.visible, mark: MARK, dis: t.__dw || 'never' })); blank(whose(t, o)); t.onUpdate = null; } } if (!met.get(t)) return;
    if (kind === 'tex' && (met.get(t) === 2 || softly(t))) { if (met.get(t) !== 2) { met.set(t, 2); REVIVED.soft++; } return; }
    if (kind === 'tex') { const M = [].concat(o.material || []).filter(m => texKeys.some(k => m[k] === t)); if (M.length && M.every(m => texKeys.every(k => m[k] !== t || RELIEF.has(k)))) { for (const m of M) for (const k of RELIEF) if (m[k] === t) { m[k] = null; m.needsUpdate = true; } if (met.get(t) !== 4) { met.set(t, 4); REVIVED.soft++; } return; } }
    if (met.get(t) === true) { met.set(t, 3); n++; } });
  if (all) console.warn('memory: ' + all + ' picture(s) or shape(s) from an earlier game had nothing to send: ' + REVIVED.last);
  return n;
}
// (stays(kind, x): whether it's the place's, when the place is kept for the next game (main.js keepPlace): left exactly as it is, and still on the list of what's been seen,
// for when the place goes too. place(kind, x): whether it was made with the place that's going, when that was before this game. only: the place by itself, with no game on: nothing
// but what's in it and what was made with it. The lobby's people had been made since, and lost their skins with it)
export function freeGame(roots, targets = [], renderer = null, { stays = null, place = null, only = false } = {}) {
  const left = { geo: [], mat: [], tex: [] };
  const U = { geo: new Set(), mat: new Set(), tex: new Set() };
  for (const r of roots) if (r && r.traverse) each(r, (kind, x) => U[kind].add(x));
  for (const kind of ['geo', 'mat', 'tex']) for (const x of SEEN[kind]) if (only && !U[kind].has(x) && !place(kind, x)) left[kind].push(x); else U[kind].add(x);
  const its = (kind, x) => (!only && x.id >= MARK[kind]) || (!!place && place(kind, x));
  const out = { geo: 0, mat: 0, tex: 0, kept: 0, limbo: 0, rt: 0, now: 0 };
  // (each batch of copies has a list of places of its own, and each body its bones, on the chip too: gone with it. Both can be sent again)
  for (const r of roots) if (r && r.traverse) r.traverse(o => { try { if (o.isInstancedMesh || o.isBatchedMesh) o.dispose(); if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); } catch (e) {} });
  // (a list of corners a shape that's staying uses as well: that shape waits with it, never half gone)
  const staying = new Set(), own = (kind, x) => !SHARED.has(x) && its(kind, x) && !(x.userData && x.userData.keep) && goesNow(kind, x);
  for (const x of U.geo) if (!own('geo', x) || (stays && stays('geo', x))) for (const a of [x.index, ...Object.values(x.attributes)]) if (a) staying.add(a);
  for (const x of left.geo) for (const a of [x.index, ...Object.values(x.attributes)]) if (a) staying.add(a);
  const pics = new Set(); for (const x of U.tex) if (x.source && (!own('tex', x) || (stays && stays('tex', x)))) pics.add(x.source); for (const x of left.tex) if (x.source) pics.add(x.source);
  const alone = (x) => ![x.index, ...Object.values(x.attributes)].some(a => a && staying.has(a));
  for (const kind of ['geo', 'mat', 'tex']) for (const x of U[kind]) {
    if (stays && stays(kind, x)) { left[kind].push(x); out.kept++; continue; }
    if (kind === 'tex' && (x.__onRedraw || x.__packedSigns)) { x.__onRedraw = null; x.__packedSigns = null; x.__packedN = 0; }      // (perf.js's packed signs: that game's own, held by a picture that can outlive it)
    const mine = its(kind, x), keepFlag = !!(x.userData && x.userData.keep);
    // (a body's skin already on the chip has let go of its spare copy the same way (ragdoll.js skinOf, phoneNormal): somebody whose model came
    // DURING this game had theirs thrown away here, with nothing left to send again, and stood in the next one as a solid black shape)
    const freed = KEEP.has(x) || (kind === 'tex' && x.isDataTexture && !!x.image && x.image.data === null) || !!x.__cpuFreed || !!x.__cvRef || !!(x.source && KEEP.has(x.source)) || stub(x);
    if (SHARED.has(x) || x.isRenderTargetTexture || x.isFramebufferTexture || x.isVideoTexture || (kind === 'mat' && keepFlag) || (keepFlag && !mine)) { out.kept++; continue; }      // (the shader warm-up's stand-ins, a cache made before this game)
    if (freed && own(kind, x) && (kind !== 'geo' || alone(x))) { try { goNow(kind, x, kind === 'tex' && pics.has(x.source)); out.now++; } catch (e) { console.warn('let go of', kind, e); } continue; }
    if (freed) { if (toLimbo(renderer, kind, x)) out.limbo++; else out.kept++; continue; }      // (can't be sent again: let go of once nothing holds it)
    try { x.dispose(); out[kind]++; } catch (e) {}
  }
  for (const rt of targets) { if (!rt || rt.__keep || (rt.texture && rt.texture.userData && rt.texture.userData.keep)) continue; try { rt.dispose(); out.rt++; } catch (e) {} }
  for (const kind of ['geo', 'mat', 'tex']) { SEEN[kind].clear(); for (const x of left[kind]) SEEN[kind].add(x); }      // (nothing of that game held here any more: the next one's noted as it's seen)
  if (stays) { for (let i = LEVELTEX.length - 1; i >= 0; i--) if (!stays('tex', LEVELTEX[i])) LEVELTEX.splice(i, 1); } else LEVELTEX.length = 0; CORE.rest();
  return out;
}
// (a game starting: what's made from here on is that game's (a cache made before it is kept as it is, above))
export function markGame() { MARK = ids(); TOLD = 0; return MARK; }
export const idsNow = ids;
