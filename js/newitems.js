// THE NEW ITEM MODELS (the owner's 71 Tripo models, 2026-12-21). A batch is on for players once the owner has approved it
// (APPROVED, below); the rest are only there for looking. sessionStorage rs_newitems: unset = the approved ones, '1' = every
// batch, '0' = none (the old drawn game, for comparing). Developer mode's 👥 MULTIPLAYER page turns through the three.
// Each model is made game-ready by tools/items/build.mjs (docs/remodel/items.md: the recipe) into assets/items/<name>.glb:
// its picture sized for a phone (WebP), quantised and meshopt-compressed, a lighter level of detail in the same file
// (the same points, fewer triangles), a cans's/bottle's/mat's/pint's print cut out with the label's uv. Here:
//   ITEMS: which model (and label) each game item and variant gets. A food (burger, pizza, sausage roll) becomes the
//     close-up shape foods.js bites and makes its far shapes from (foodGeo/foodMat); anything else is a whole item
//     (itemObject: close up, then the lighter level past foods.js's HI_NEAR) or a shop/pub display (itemParts).
//   Each model is downloaded only when something needs it (load), the ones a place shows from the start before it's built
//   (preload: main.js, while the squad loads); an item made before its model came is made again when it does (whenReady).
//   Labels: pictures made from the owner's reference pictures by tools/items/labels.mjs (assets/items/labels/<model>__<key>
//     .webp), downloaded with their model and laid on its print (a pub table gets a mix: the variants below are picked at
//     random per placement).
//   Glass: a pint is its drink (the model shrunk by the glass's wall, its print part carrying the label picture: the
//     drink and the glass's print as the photo shows them) inside a see-through glass, the rim a fine bright ring; the
//     empty tumbler is all glass.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { foodPatch } from './foodmodels.js';
import { NULL_UV } from './brands.js';
import { defineGrip, GRIPS } from './grips.js';
import { HOLD } from './hold.js';
import { pack } from './texpack.js';

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const SW = ss('rs_newitems');
export const NEW_ON = SW !== '0', NEW_ALL = SW === '1';
// the items on for players (batch 1: food and drink; things, drinks and furniture): a new batch's stay off till it's added
const APPROVED = new Set(['burger', 'pizza', 'sausageroll', 'can', 'crushed', 'beer', 'cider', 'spirit', 'condiment', 'shake', 'beermat', 'pint', 'lager', 'glass', 'sodacup',
  'wine', 'coffee', 'mug', 'cup', 'soft', 'lidlbag', 'bat', 'poop', 'dart', 'sodagun', 'chair']);
const onFor = (type) => NEW_ON && (NEW_ALL || APPROVED.has(type));
const VER = 3;      // (bump when assets/items/*.glb or labels/*.webp change: the downloads' cache-buster)
const ASSET = new URL('../assets/items/', import.meta.url).href;

// ------------------------------------------------------------------------------------------- which model each item gets
const MONSTER = ['monster0', 'monster1', 'monster2'], CAN330 = ['fanta', 'pepsimax', 'cokelight'], CRUSHED = ['crushedcoke', 'crushedpepsi', 'crushedfanta'];
const MATS = ['matcorona', 'matjubel', 'matguinness', 'matmadri', 'matfosters'];      // (tools/items/labels.json)
const LAGERS = [['pint_fosters', 'pintfosters'], ['pint_corona', 'pintcorona'], ['pint_madri', 'pintmadri']];
//   food: the close-up model (surf: its shine and pores for foodMat); at(v): the model, label and any part's own colour for
//   variant v (null: that variant keeps its old look); n: how many variants a random pick chooses from
export const ITEMS = {
  burger: { food: 'hamburger', surf: [0.35, 0.35] },
  pizza: { food: 'pepperoni_pizza_slice', surf: [0.45, 0.3] },
  sausageroll: { food: 'sausage_roll', surf: [0.4, 0.4] },
  can: { n: 6, at: (v) => v < 3 ? { model: 'can_500', label: MONSTER[v] } : { model: 'can_330', label: CAN330[(v - 3) % 3] } },
  crushed: { n: 3, at: (v) => ({ model: 'can_crushed', label: CRUSHED[v % 3] }) },
  beer: { at: () => ({ model: 'bottle_long', label: 'corona' }) },
  cider: { at: () => ({ model: 'bottle_long', label: 'kopparberg' }) },
  spirit: { at: (v) => v % 6 === 1 ? { model: 'bottle_whiskey', label: 'jackdaniels' } : null },
  condiment: { at: (v) => v === 0 ? { model: 'bottle_squeeze', label: 'heinz', tint: { body: '#c2161f', cap: '#f3f1ea' } } : v === 1 ? { model: 'bottle_squeeze', label: 'hellmanns' } : null },
  shake: { at: () => ({ model: 'bottle_shaker', label: 'gymshark' }) },
  beermat: { n: 5, at: (v) => ({ model: 'beer_mat', label: MATS[v % 5] }) },
  pint: { at: () => ({ model: 'pint_guinness', label: 'pintguinness' }) },
  lager: { n: 3, at: (v) => ({ model: LAGERS[v % 3][0], label: LAGERS[v % 3][1] }) },
  glass: { at: () => ({ model: 'glass_tumbler' }) },
  sodacup: { at: () => ({ model: 'red_soda_cup', tint: { body: '#b3121a', lid: '#f1f1ec', straw: '#f4f4f0' } }) },      // (ready, not in the game yet: the game's soft drink is a see-through tumbler whose level drops)
  // (THINGS AND DRINKS, 2026-12-23. The wine and the soft drink are a model round a drink of the game's own (foods.js
  //  newFill), so their level still goes down as they're drunk; rough: the shine of the body)
  wine: { at: () => ({ model: 'wine_glass' }) },
  coffee: { at: () => ({ model: 'espresso_cup', rough: 0.22 }) },
  mug: { at: () => ({ model: 'white_mug', rough: 0.22 }) },
  cup: { at: () => ({ model: 'white_paper_cup', rough: 0.75 }) },
  soft: { at: () => ({ model: 'white_paper_cup', rough: 0.75 }) },
  lidlbag: { at: () => ({ model: 'lidl_grocery_bag', rough: 0.7 }) },
  bat: { at: () => ({ model: 'ping_pong_paddle', rough: 0.45 }) },
  poop: { at: () => ({ model: 'poop_emoji', rough: 0.35 }) },
  dart: { at: () => ({ model: 'red_dart', rough: 0.35 }) },
  sodagun: { at: () => ({ model: 'toy_gun', rough: 0.35 }) },
  chair: { at: () => ({ model: 'wooden_chair', rough: 0.55 }) },      // (the pub's chairs; its bar stools aren't items: SCENERY)
};
// (LATE: a place's model that wasn't in when the place was built (a slow or failed download): this game shows the old drawn
//  one throughout, never a swap in front of you; it's kept for the next game if it does come)
const LATE = new Set(); let WANT = [];
export function specOf(type, v = 0) { const I = ITEMS[type]; if (!I || !onFor(type)) return null; const s = I.food ? { model: I.food, food: true, surf: I.surf } : I.at ? I.at(v | 0) : null; return s && !LATE.has(s.model) ? s : null; }
// (is this type's model for variant v in and in use now?)
export const inNow = (type, v = 0) => { const s = specOf(type, v); return !!s && READY.has(s.model); };
export const modelsOf = (type) => { const I = ITEMS[type]; if (!I || !onFor(type)) return []; if (I.food) return [I.food]; const s = new Set(); for (let v = 0; v < (I.n || 6); v++) { const x = I.at(v); if (x) s.add(x.model); } return [...s]; };
// a random variant, for an item placed without one (a pub table gets a mix)
export function pickNew(type) { const I = ITEMS[type]; return I && I.n ? Math.floor(Math.random() * I.n) : 0; }
if (NEW_ON) {      // (their holds: a squeeze bottle stands on its cap, so it's held that way up; lager and crushed are in grips.js)
  if (GRIPS.condiment) GRIPS.condiment = { ...GRIPS.condiment, up: '+y' };
  HOLD.lager = HOLD.pint; HOLD.crushed = HOLD.can;
}

if (NEW_ON) {      // (the new soft-drink gun is a pistol: held by its grip, the first finger on its trigger, nozzle away)
  defineGrip('sodagun', 'trigger', { pt: [0.5, 0.62, 0.2], up: '+y' });
  HOLD.sodagun = { ...HOLD.sodagun, at: [0, -0.015, -0.04], r: 0.018 };
}

// ------------------------------------------------------------------------------------------- loading
const LOADS = new Map(), READY = new Map(), WAIT = new Map();
export const stats = { loads: 0, bytes: 0, ms: 0, failed: 0 };
let loader = null;
export function load(name) {
  if (!LOADS.has(name)) LOADS.set(name, (async () => {
    if (!loader) { loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); }
    for (let i = 0; i < 3; i++) {
      try { const t0 = performance.now(), res = await fetch(ASSET + name + '.glb?v=' + VER); if (!res.ok) throw new Error('item model ' + res.status + ' ' + name);
        const buf = await res.arrayBuffer(), g = await loader.parseAsync(buf, ASSET), m = unpack(name, g); if (m.map) m.map = await packed(m.map); await loadLabels(m);
        stats.loads++; stats.bytes += buf.byteLength; stats.ms += performance.now() - t0; READY.set(name, m);
        const w = WAIT.get(name); WAIT.delete(name); if (w) for (const f of w) { try { f(); } catch (e) { console.warn('newitems', e); } }
        return m; }
      catch (e) { if (i === 2) { stats.failed++; console.warn('newitems: no model', name, e); LOADS.delete(name); return null; } await new Promise(r => setTimeout(r, 500 * (i + 1))); } }
    return null;
  })());
  return LOADS.get(name);
}
export const ready = (name) => READY.get(name) || null;
// a picture packed for the graphics chip, an eighth the memory (texpack.js); as it is where the chip can't read them
async function packed(t) {
  const p = await pack(t.image).catch(e => { console.warn('newitems: not packed', e); return null; }); if (!p) return t;
  const c = new THREE.CompressedTexture(p.levels, p.levels[0].width, p.levels[0].height, p.kind === 'etc' ? THREE.RGB_ETC2_Format : THREE.RGB_S3TC_DXT1_Format);
  for (const k of ['colorSpace', 'wrapS', 'wrapT', 'anisotropy', 'channel', 'rotation', 'name']) c[k] = t[k];
  c.offset.copy(t.offset); c.repeat.copy(t.repeat); c.center.copy(t.center); c.userData = { ...t.userData, packed: true };
  c.minFilter = THREE.LinearMipmapLinearFilter; c.magFilter = THREE.LinearFilter; c.needsUpdate = true;
  if (t.image.close) t.image.close(); t.dispose(); return c;
}
// a model's labels (every one its variants use), downloaded with it: m.labels[key] = the texture. One failing fails the
// model (load tries again, then the old drawn one shows, never a blank can)
const texLoader = new THREE.TextureLoader();
async function loadLabels(m) {
  const keys = new Set(); for (const I of Object.values(ITEMS)) if (I.at) for (let v = 0; v < (I.n || 6); v++) { const s = I.at(v); if (s && s.model === m.name && s.label) keys.add(s.label); }
  m.labels = {}; const disc = !!m.ext.disc || m.ext.print === 'atlas';
  await Promise.all([...keys].map(async (k) => { try { const t = await texLoader.loadAsync(ASSET + 'labels/' + m.name + '__' + k + '.webp?v=' + VER);
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = disc ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.userData = { keep: true, keepCPU: true, itemLabel: k }; t.needsUpdate = true; m.labels[k] = await packed(t); } catch (e) { throw new Error('no label ' + m.name + ' ' + k); } }));
}
export const allModels = () => [...READY.values()];      // (tests/items.test.mjs: what's loaded)
// call f once this type's model for variant v is in (now, if it already is)
export function whenReady(type, v, f) { const s = specOf(type, v); if (!s) return false; if (READY.has(s.model)) return false; load(s.model); if (!WAIT.has(s.model)) WAIT.set(s.model, []); WAIT.get(s.model).push(f); return true; }
// what a place shows from the start (its tables, its displays) loaded before it's built; the rest as they're needed
const EVERYWHERE = ['burger', 'pizza', 'sausageroll', 'can'], PLACES = { pub: ['beer', 'cider', 'spirit', 'condiment', 'beermat', 'pint', 'lager', 'glass', 'crushed'], garden: ['beer', 'cider', 'shake', 'crushed'] };
// (things and drinks: where each is seen from the start)
for (const [place, types] of [['pub', ['wine', 'coffee', 'mug', 'cup', 'soft', 'sodagun', 'poop']], ['shop', ['lidlbag']], ['restaurant', ['wine']], ['garden', ['bat', 'dart']]]) (PLACES[place] = PLACES[place] || []).push(...types);
// (models that are only scenery, per place)
const SCENERY = { pub: ['wooden_stool'] };
PLACES.pub.push('chair');
export function preload(place, each = null) {
  LATE.clear(); WANT = []; if (!NEW_ON) return Promise.resolve();
  const names = new Set(SCENERY[place] || []); for (const t of [...EVERYWHERE, ...(PLACES[place] || [])]) for (const m of modelsOf(t)) names.add(m);
  WANT = [...names]; let n = 0; return Promise.all(WANT.map(m => load(m).then(() => each && each(++n, names.size))));
}
// the loading's over (they're all in, or it's waited long enough): what isn't in stays old this game
export function closePreload() { for (const m of WANT) if (!READY.has(m)) LATE.add(m); }

// a downloaded model, unpacked: its parts (by material name) as plain float geometry in the item's frame, the lighter
// level's parts (the same points, their own triangles), its picture and what the pipeline noted (box, band, disc, rim)
function unpack(name, gltf) {
  gltf.scene.updateMatrixWorld(true); const out = { name, ext: {}, hi: [], lod1: [], lod2: [], map: null };
  gltf.scene.traverse(o => { if (o.userData && (o.userData.box || o.userData.band || o.userData.disc)) out.ext = o.userData; });
  const GET = ['getX', 'getY', 'getZ', 'getW'], floatAttr = (a) => { const n = a.count, s = a.itemSize, f = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) f[i * s + k] = a[GET[k]](i); return new THREE.BufferAttribute(f, s); };
  // (each level's mesh with its own points: the compression renumbers each primitive's, so a lighter level's indices are no
  //  good on the close-up's points: its far shapes came out as speckled rubbish)
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const nm = o.name + ' ' + (o.parent && o.parent.name || ''), lod = /_lod1/.test(nm) ? 'lod1' : /_lod2/.test(nm) ? 'lod2' : '', part = o.material.name || 'body';
    const src = o.geometry, g = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, floatAttr(a));
    g.applyMatrix4(o.matrixWorld);
    g.setIndex(src.index ? new THREE.BufferAttribute(Uint32Array.from(src.index.array), 1) : null);
    g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.keepCPU = true;
    out[lod || 'hi'].push({ part, geo: g });
    if (o.material.map && !out.map) { out.map = o.material.map; out.map.anisotropy = 8; out.map.userData.keepCPU = true; }
  });
  return out;
}

// ------------------------------------------------------------------------------------------- materials
const MATS_BY = new Map();
const KIND = (m) => /^can/.test(m) ? 'can' : /^bottle/.test(m) ? 'bottle' : /^beer_mat/.test(m) ? 'mat' : /^(pint|glass)/.test(m) ? 'glass' : 'other';
function partMat(model, spec, part) {
  const key = model.name + '|' + (spec.label || '') + '|' + part + '|' + JSON.stringify(spec.tint || {}); if (MATS_BY.has(key)) return MATS_BY.get(key);
  const k = KIND(model.name), tint = spec.tint && spec.tint[part]; let m;
  if (part === 'print') { const surf = model.name === 'can_crushed' ? { metalness: 0.1, roughness: 0.5 } : k === 'can' ? { metalness: 0.35, roughness: 0.35 } : k === 'mat' ? { roughness: 0.88 } : k === 'glass' ? { roughness: 0.3 } : { roughness: 0.22 }, map = model.labels && model.labels[spec.label];
    m = new THREE.MeshStandardMaterial(map ? { map, ...surf } : { vertexColors: true, ...surf }); }
  else if (part === 'shell') m = glassMat(model);
  else if (part === 'liquid') m = new THREE.MeshStandardMaterial({ map: model.map, roughness: 0.3 });
  else { const surf = k === 'can' ? { metalness: 0.75, roughness: 0.3 } : k === 'bottle' ? { roughness: 0.18 } : k === 'mat' ? { roughness: 0.92 } : { roughness: 0.6 };
    m = new THREE.MeshStandardMaterial(tint ? { color: tint, ...surf, roughness: 0.3 } : model.map ? { map: model.map, ...surf } : { vertexColors: true, ...surf }); }
  if (spec.rough !== undefined && part === 'body') m.roughness = spec.rough;
  if (model.name === 'wine_glass' && part === 'shell') m.opacity = 0.13;      // (clearer than the tumbler: the wine's colour is what you see)
  m.userData.keep = true; m.userData.newItem = true; m.name = 'new item ' + part;
  MATS_BY.set(key, m); return m;
}
// see-through glass: faint everywhere, the room's light on it (the scene's environment: quality.js) for its shine
function glassMat(model) {
  const empty = !(model.hi || []).some(p => p.part === 'liquid');
  return new THREE.MeshStandardMaterial({ color: 0xe8f4f7, roughness: 0.06, metalness: 0, transparent: true, opacity: empty ? 0.3 : 0.07, side: empty ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false });
}
// the food's own material: its picture, with foodMat's pores and shine (foodmodels.js); a bite's cut face (its uv is
// brands.js NULL_UV) takes the points' colour (the inside) instead of the picture
const FOOD_MATS = new Map();
function foodMaterial(model) {
  if (FOOD_MATS.has(model.name)) return FOOD_MATS.get(model.name);
  const m = new THREE.MeshStandardMaterial({ map: model.map, vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh) => { foodPatch(sh); sh.fragmentShader = sh.fragmentShader
    .replace('#include <map_fragment>', `float nIn = 0.0;\n#ifdef USE_MAP\nnIn = step(abs(vMapUv.x - ${NULL_UV[0].toFixed(7)}) + abs(vMapUv.y - ${NULL_UV[1].toFixed(7)}), 0.0002);\ndiffuseColor.rgb *= mix(texture2D(map, vMapUv).rgb, vec3(1.0), nIn);\n#endif`)
    .replace('#include <color_fragment>', '#if defined( USE_COLOR )\ndiffuseColor.rgb *= mix(vec3(1.0), vColor, nIn);\n#endif'); };
  m.customProgramCacheKey = () => 'food-surface-map'; m.userData.keep = true; m.userData.newFood = true; m.name = 'new food ' + model.name;
  FOOD_MATS.set(model.name, m); return m;
}

// ------------------------------------------------------------------------------------------- what foods.js asks for
// a food's close-up: { geo: () => a fresh copy of its shape (colour, uv, surf), mat } or null (not on / not loaded yet)
export function newFood(type, warming = false) {
  const s = specOf(type); if (!s || !s.food) return null; const m = READY.get(s.model); if (!m) { if (!warming) load(s.model); return null; }
  return { mat: foodMaterial(m), geo: () => { const src = m.hi[0].geo, g = src.clone(); g.setIndex(src.index.clone()); const n = g.attributes.position.count, sf = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { sf[i * 2] = s.surf[0]; sf[i * 2 + 1] = s.surf[1]; } g.setAttribute('surf', new THREE.BufferAttribute(sf, 2)); g.userData.newModel = s.model; return g; } };
}
// a whole item (a drink, a mat, a bottle): a level of detail, the close-up's parts, then the lighter level past `far`
// metres. null: not covered, not on, or not loaded yet
export function itemObject(type, v, far, warming = false) {
  const s = specOf(type, v); if (!s || s.food) return null; const m = READY.get(s.model); if (!m) { if (!warming) load(s.model); return null; }
  const lod = new THREE.LOD(), hi = group(m, s, m.hi), lo = group(m, s, m.lod1.length ? m.lod1 : m.hi);
  hi.name = type + ' close up'; lod.addLevel(hi, 0); lod.addLevel(lo, far); lod.userData.newModel = s.model; return lod;
}
function group(m, s, parts) {
  const g = new THREE.Group();
  for (const p of parts) { const mesh = new THREE.Mesh(p.geo, partMat(m, s, p.part)); mesh.name = p.part; if (p.part === 'shell') mesh.renderOrder = 1; g.add(mesh); }
  if (m.ext.rim && parts === m.hi) { const r = rimMesh(m); if (r) g.add(r); }
  return g;
}
// the rim of a glass: a fine bright ring where it's open
const RIMS = new Map(); let rimMat = null;
function rimMesh(m) {
  const [r, y] = m.ext.rim; if (!(r > 0)) return null;
  if (!RIMS.has(m.name)) { const g = new THREE.TorusGeometry(r, 0.0011, 5, 40); g.rotateX(Math.PI / 2); g.translate(0, y, 0); g.userData.keepCPU = true; RIMS.set(m.name, g); }
  if (!rimMat) { rimMat = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }); rimMat.userData.keep = true; }
  const o = new THREE.Mesh(RIMS.get(m.name), rimMat); o.name = 'rim'; o.renderOrder = 1; return o;
}
// where a new model stands: how far it reaches below its middle (foot) and above its base (h), stood the way it rests
// (rx, rz: settle's tilt; foods.js seats it on what it landed on, dormant.js on its shelf), and how far it reaches out
// from its middle (r: a beer mat's round). null: not a new model, or not in yet
const _fe = new THREE.Euler(), _fc = new THREE.Vector3();
export function footOf(type, v = 0, rx = 0, rz = 0) {
  const s = specOf(type, v), m = s && !s.food ? READY.get(s.model) : null; if (!m) return null;
  if (!m.box) { const b = new THREE.Box3(); for (const p of m.hi) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); } m.box = b; }
  const B = m.box; let lo = Infinity, hi = -Infinity; _fe.set(rx, 0, rz);
  for (let i = 0; i < 8; i++) { _fc.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z); if (rx || rz) _fc.applyEuler(_fe); lo = Math.min(lo, _fc.y); hi = Math.max(hi, _fc.y); }
  return { foot: -lo, h: hi - lo, r: Math.max(-B.min.x, B.max.x, -B.min.z, B.max.z) };
}
// a display's parts (dormant.js instancing): [geometry, material] for each part of the close-up, its lighter level as
// the far patch's shape (geo.userData.distant). null: not covered / not loaded
export function displayParts(type, v) {
  const s = specOf(type, v); if (!s || s.food) return null; const m = READY.get(s.model); if (!m) return null;
  return m.hi.map((p, i) => { const lo = m.lod1[i]; if (lo) p.geo.userData.distant = lo.geo; return [p.geo, partMat(m, s, p.part)]; });
}
// a scenery model's parts ([geometry, material], its lighter level as the far shape): the pub's bar stools. null: not on /
// not loaded yet
export function sceneryParts(name) {
  const m = NEW_ON && !LATE.has(name) ? READY.get(name) : null; if (!m) return null;
  return m.hi.map((p, i) => { const lo = m.lod1[i]; if (lo) p.geo.userData.distant = lo.geo; return [p.geo, partMat(m, { model: name, rough: 0.55 }, p.part)]; });
}

// SHADERS AND PICTURES READY WHILE LOADING (so the first can, pint or bite of a game doesn't stop it): one unseen stand-in
// for each material the place's models are drawn with (foods.js puts them in the scene; shaderwarm.js builds what's in it),
// and their pictures, for main.js's warm-up to send to the graphics chip
export function standIns() {
  const out = new Map();
  for (const type of Object.keys(ITEMS)) for (let v = 0; v < (ITEMS[type].n || 6); v++) { const s = specOf(type, v), m = s && READY.get(s.model); if (!m || !WANT.includes(s.model)) continue;
    for (const p of m.hi) { const mat = s.food ? foodMaterial(m) : partMat(m, s, p.part); if (!s.food && !out.has(mat)) out.set(mat, p.geo); } }
  return [...out].map(([mat, geo]) => { const o = new THREE.Mesh(geo, mat); o.layers.set(31); o.frustumCulled = false; o.raycast = () => {}; o.name = 'new item warm-up'; return o; });
}
export function pictures() { const out = []; for (const n of WANT) { const m = READY.get(n); if (m && !LATE.has(n)) { if (m.map) out.push(m.map); out.push(...Object.values(m.labels || {})); } } return out; }
