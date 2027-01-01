// The places built one after another on one page, with no 3D at all: the game's own builders and caches (js/levels, js/room.js), its own
// letting go (js/memory.js) and a graphics chip that only pretends. A game's a few seconds this way, so many can be tried, each with
// its own dice: who's in, which props, how much had been seen (and so let go of) by the time it ended. tests/gamefree.test.mjs GF=chance
import * as THREE from 'three';
import * as M from './js/memory.js';
import { drawLater } from './js/textures.js'; import { atlasSigns, mergeMaterialGroups, forgetSigns } from './js/perf.js';
import { buildPub } from './js/levels/pub.js'; import { buildSupermarket } from './js/levels/supermarket.js'; import { buildRestaurant } from './js/levels/restaurant.js'; import { buildGarden } from './js/levels/garden.js'; import { buildGrid } from './js/levels/grid.js'; import { buildRoom } from './js/room.js';
import { forgetProducts } from './js/levels/stock.js'; import { TVShows } from './js/tvshows.js'; import { ItemManager } from './js/foods.js'; import { FOODS } from './js/config.js';
const B = { bedroom: buildRoom, pub: buildPub, shop: buildSupermarket, restaurant: buildRestaurant, garden: buildGarden, grid: buildGrid }, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'aoMap', 'specularMap'];
const P = new WeakMap(), chip = { properties: { get: (t) => { let o = P.get(t); if (!o) P.set(t, o = {}); return o; } }, getContext: () => ({ deleteTexture() {} }), info: { memory: { textures: 0 } },
  initTexture(t) { if (!t.image || t.version === 0) return; const p = chip.properties.get(t); if (!p.on) { p.on = 1; const off = () => { t.removeEventListener('dispose', off); P.delete(t); }; t.addEventListener('dispose', off); } p.__webglTexture = p.__webglTexture || {}; p.__version = t.version; if (t.onUpdate) t.onUpdate(t); } };
const dice = (s) => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// (anything in the world that's gone, empty or a dot: nobody should ever see one)
const holes = (root) => { const L = new Set(); root.traverse(o => { if (!o.geometry) return; const g = o.geometry, n = (o.name || o.type) + ' v' + (g.attributes.position ? g.attributes.position.count : 0); if (g.__gone) L.add(n + ' shape gone'); for (const m of [].concat(o.material || [])) for (const k of KEYS) { const t = m[k], im = t && t.image; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isVideoTexture && im && (t.__gone || im.__gone || im.width < 2 || im.height < 2)) L.add(`${n} ${m.type}.${k} ${im.width}x${im.height}`); } }); return [...L]; };
let kept = null;
// one game: seen = how much of it was ever drawn (0-1), cheat = hand it a picture from the game before, the way a cache that doesn't ask would
window.rigGame = async ({ place, seed, seen = 1, cheat = null }) => {
  dice(seed); drawLater(true); if (place !== 'shop') M.dropNow(forgetProducts()); M.markGame(); const scene = new THREE.Scene(), room = await B[place](scene); new TVShows(scene, room); const was = M.REVIVED.blank; let stand = null; M.REVIVED.names.clear();
  if (cheat === 'relief' && kept) { const t = new THREE.CanvasTexture(M.dotOf()); t.__gone = true; kept = t; }      // (one with no tiny copy to put up)
  if (cheat && kept) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial(cheat === 'relief' ? { bumpMap: kept } : { map: kept })); m.name = 'cheat'; scene.add(m); }
  const found = holes(scene).filter(x => !/^cheat/.test(x)), again = M.revive(chip, scene), names = [...M.REVIVED.names], blank = M.REVIVED.blank - was;
  if (cheat) { const m = scene.getObjectByName('cheat').material, im = m.map && m.map.image; stand = { again, map: im ? [im.width, im.height, [...im.getContext('2d').getImageData(0, 0, im.width, im.height).data].some((v, i) => i % 4 !== 3 && v > 8)] : null, bump: !!m.bumpMap }; }
  await atlasSigns(scene, { onSheet: (t) => M.uploadNow(chip, t) }); drawLater(false); mergeMaterialGroups(scene); const L = []; scene.traverse(o => { if (o.isMesh) L.push(o); }); M.releaseLevelGeometry(L, Infinity); M.noteLevelTextures(L);
  for (const o of L) { if (Math.random() > seen) continue; for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a && a.array && a.onUploadCallback) a.onUploadCallback(); for (const m of [].concat(o.material)) for (const k of KEYS) if (m[k]) chip.initTexture(m[k]); }
  const n = Math.round(seen * 60), sw = [Math.random() * n | 0, Math.random() * n | 0]; for (let i = 0; i < n; i++) { if (sw.includes(i)) M.sweep(scene); M.releaseLevelCanvases(chip, 24); }
  const items = new ItemManager(scene, room); for (const t of Object.keys(FOODS)) try { items.spawn(t, new THREE.Vector3()); } catch (e) { /* not one that's put down */ } const late = holes(scene).filter(x => !/^cheat/.test(x));
  kept = null; scene.traverse(o => { const m = o.isMesh && [].concat(o.material)[0], t = m && m.map; if (!kept && t && t.__cvRef && (!M.standIn || M.standIn(t))) kept = t; });      // (the one a cheat hands on)
  const f = M.freeGame([scene], [], chip); forgetSigns(); return { found, late, again, names, blank, stand, now: f.now, kept: !!kept };
};
window.rigReady = true;
