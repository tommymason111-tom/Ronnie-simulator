// THE NEW ITEM MODELS (the owner's 71 Tripo models, 2026-12-21). On for everyone since 2.31.486 (the owner,
// 2026-12-24): sessionStorage rs_newitems = '0' (?newitems=0, or developer mode's 👥 MULTIPLAYER page) turns them off for
// that tab; off, nothing here runs and the game has its old drawn objects.
//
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
import './drysky.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { foodPatch } from './foodmodels.js';
import { NULL_UV } from './brands.js';
import { insideMap } from './inside.js';
import { defineGrip, GRIPS } from './grips.js';
import { after } from './breath.js';
import { HOLD } from './hold.js';

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
export const NEW_ON = ss('rs_newitems') !== '0';
const VER = 5;      // (bump when assets/items/*.glb or labels/*.webp change: the downloads' cache-buster)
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
  // (THINGS AND DRINKS, 2026-12-23. The wine and the soft drink are a model round a drink of the game's own (foods.js
  //  newFill), so their level still goes down as they're drunk; rough: the shine of the body)
  wine: { at: () => ({ model: 'wine_glass' }) },
  coffee: { at: () => ({ model: 'espresso_cup', rough: 0.22 }) },
  mug: { at: () => ({ model: 'white_mug', rough: 0.22 }) },
  cup: { at: () => ({ model: 'white_paper_cup', rough: 0.75 }) },
  soft: { at: (v) => v ? { model: 'white_paper_cup', rough: 0.75 } : { model: 'red_soda_cup', label: 'sodacup', tint: { lid: '#f1f1ec', straw: '#c4232b' } } },      // (Fanta: the paper cup, the drink showing in it. Coke: the red cup with a lid and a straw, nothing of the drink to see: foods.js newFill)
  lidlbag: { at: () => ({ model: 'lidl_grocery_bag', rough: 0.7 }) },
  bat: { at: () => ({ model: 'ping_pong_paddle', rough: 0.45 }) },
  poop: { at: () => ({ model: 'poop_emoji', rough: 0.35 }) },
  dart: { at: () => ({ model: 'red_dart', rough: 0.35 }) },
  sodagun: { at: () => ({ model: 'toy_gun', rough: 0.35 }) },
  chair: { n: 3, at: (v) => ({ model: v % 3 === 2 ? 'wooden_chair_red' : 'wooden_chair', rough: 0.55 }) },      // (the pub's chairs; its bar stools aren't items: SCENERY)
  magazine: { n: 9, at: (v) => v % 9 === 8 ? { model: 'magazine', rough: 0.35 } : null },      // (a ninth one on Lidl's racks, beside the game's own eight)
  // (the savoury food; label: a food whose own picture is replaced by one made from the reference, tools/items/labels.json)
  baguette: { food: 'baguette_bread', surf: [0.25, 0.5] },
  burrito: { food: 'burrito', surf: [0.3, 0.4] },
  nuggets: { food: 'chicken_nuggets', surf: [0.3, 0.45] },
  kebab: { food: 'chicken_wrap', surf: [0.3, 0.4] },
  fries: { food: 'french_fries', surf: [0.35, 0.35] },
  chicken: { food: 'fried_chicken_leg', surf: [0.45, 0.45] },
  pasty: { food: 'golden_empanada', surf: [0.45, 0.35] },
  hotdog: { food: 'hot_dog', surf: [0.4, 0.3] },
  onionrings: { food: 'onion_rings', surf: [0.4, 0.45] },
  pancakes: { food: 'pancakes', surf: [0.45, 0.3] },
  pretzel: { food: 'pretzel', surf: [0.55, 0.3] },
  waffle: { food: 'strawberry_waffle', surf: [0.3, 0.45] },
  taco: { food: 'taco', surf: [0.25, 0.45] },
  crisps: { food: 'walkers_snack_bag', label: 'walkers', surf: [0.75, 0.1], far: true },
  icecream: { food: 'ice_cream_cone', surf: [0.4, 0.3], inside: 0xf3b4cf },      // (made by tools/items/icecream.mjs from the owner's picture)
  // ---- sweet food, fruit and veg (inside: the colour a bite's cut face shows; show: its far level is the model's own, for shop displays)
  choc: { food: 'chocolate_bar', surf: [0.6, 0.1], inside: 0x5e2f16 },
  cookie: { food: 'chocolate_chip_cookie', surf: [0.2, 0.5], inside: 0xc98a46, show: true },
  muffin: { food: 'chocolate_muffin', surf: [0.3, 0.5], inside: 0x4e2814, show: true },
  painchoc: { food: 'chocolate_pastry', surf: [0.45, 0.5], inside: 0xe8c07c, show: true },
  churros: { food: 'churros_in_cup', surf: [0.25, 0.5], inside: 0xe8b868 },
  swirl: { food: 'cinnamon_roll', surf: [0.45, 0.4], inside: 0xe2b470, show: true },
  croissant: { food: 'croissant', surf: [0.45, 0.5], inside: 0xf0d494, show: true },
  icedbun: { food: 'iced_finger', surf: [0.55, 0.25], inside: 0xf2dfb4, show: true },
  cupcake: { food: 'pink_cupcake', surf: [0.45, 0.2], inside: 0xf0d69c },
  doughnut: { food: 'pink_donut', surf: [0.55, 0.2], inside: 0xeecb8a, show: true },
  banana: { food: 'banana', surf: [0.3, 0.25], inside: 0xf7ecc4, show: true, spec: 0.2 },
  orange: { food: 'orange', surf: [0.25, 0.8], inside: 0xf7a428, show: true, spec: 0.2, tone: 0.8 },
  pear: { food: 'pear', surf: [0.4, 0.35], inside: 0xf1efc6, show: true, spec: 0.2, tone: 0.9 },
  apple: { food: 'red_apple', surf: [0.5, 0.12], inside: 0xf4ecc4, show: true, spec: 0.2, tone: 0.85 },
  broccoli: { food: 'broccoli', surf: [0.2, 0.6], inside: 0xb4d088, show: true, spec: 0.2 },
  sprout: { food: 'brussels_sprout', surf: [0.35, 0.3], inside: 0xd6e49a, show: true, spec: 0.2 },
  carrot: { food: 'carrot', surf: [0.3, 0.5], inside: 0xf28c2a, show: true, spec: 0.2, tone: 0.75 },
  cauliflower: { food: 'cauliflower', surf: [0.2, 0.5], inside: 0xf1ecd8, show: true, spec: 0.2 },
  celery: { food: 'celery_vegetable', surf: [0.4, 0.3], inside: 0xc4dc98, show: true, spec: 0.2 },
  cucumber: { food: 'green_cucumber', surf: [0.5, 0.4], inside: 0xd6e8b0, show: true, spec: 0.2, tone: 0.85 },
  pepper: { food: 'red_bell_pepper', surf: [0.5, 0.1], inside: 0xd63224, show: true, spec: 0.2, tone: 0.85 },
  tomato: { food: 'red_tomato', surf: [0.5, 0.1], inside: 0xe0452c, show: true, spec: 0.2, tone: 0.92 },
};
// models that are only ever part of a level's scenery (levels/clutter.js: the pizza boxes; the crisp packet is the food's)
export const SCENERY = ['pizza_box', 'pepperoni_pizza', 'walkers_snack_bag'];
const SCENE_LABEL = { pizza_box: 'pizzalid' };      // (its lid as the reference picture has it)
// [geometry, material] for each part of a scenery model. null: not on, or not loaded
export function sceneParts(name) {
  const m = NEW_ON ? READY.get(name) : null; if (!m) return null;
  const I = Object.values(ITEMS).find(x => x.food === name), spec = I && I.label ? { label: I.label } : SCENE_LABEL[name] ? { label: SCENE_LABEL[name] } : {};
  return (m.lod1.length ? m.lod1 : m.hi).map(p => [p.geo, partMat(m, spec, p.part)]);      // (the lighter level where it has one: the packets)
}
export const insideOf = (type) => { const I = ITEMS[type]; return NEW_ON && I && I.food && READY.has(I.food) ? I.inside : undefined; };
export function specOf(type, v = 0) { const I = ITEMS[type]; if (!NEW_ON || !I) return null; if (I.food) return { model: I.food, food: true, surf: I.surf, label: I.label }; return I.at ? I.at(v | 0) : null; }
export const modelsOf = (type) => { const I = ITEMS[type]; if (!I) return []; if (I.food) return [I.food]; const s = new Set(); for (let v = 0; v < (I.n || 6); v++) { const x = I.at(v); if (x) s.add(x.model); } return [...s]; };
// a random variant, for an item placed without one (a pub table gets a mix)
export function pickNew(type) { const I = ITEMS[type]; return I && I.n ? Math.floor(Math.random() * I.n) : 0; }
export const variants = (type) => (ITEMS[type] && ITEMS[type].n) || 1;      // (how many there are of it: tools/hands/foodholds.mjs)
if (NEW_ON) {      // (their holds: a pint of lager round the glass like a pint, a crushed can like a can; a squeeze bottle stands on its cap, so it's held that way up)
  defineGrip('lager', 'wrap', { pt: [0.5, 0.42, 0.5], up: '+y', drink: 62 }); defineGrip('crushed', 'wrap', { pt: [0.5, 0.5, 0.5], up: '+y', spread: [0, 0, 1, 2] });
  if (GRIPS.condiment) GRIPS.condiment = { ...GRIPS.condiment, up: '+y' };
  HOLD.lager = HOLD.pint; HOLD.crushed = HOLD.can;
}

if (NEW_ON) {      // (the new soft-drink gun is a pistol: held by its grip, the first finger on its trigger, nozzle away)
  defineGrip('sodagun', 'trigger', { pt: [0.5, 0.62, 0.2], up: '+y' });
  HOLD.sodagun = { ...HOLD.sodagun, at: [0, -0.015, -0.04], r: 0.018 };
}

// ------------------------------------------------------------------------------------------- loading
const LOADS = new Map(), READY = new Map(), WAIT = new Map(), LOST = new Map();
// (a game with no food in it (Search & Destroy) doesn't fetch the food's models: main.js and snd.js say so. ~100MB)
export const want = { food: true };
export const stats = { loads: 0, bytes: 0, ms: 0, failed: 0 };
let loader = null;
export function load(name) {
  if (!LOADS.has(name)) LOADS.set(name, (async () => {
    if (!loader) { loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      loader.register((p) => { p.textureLoader = new THREE.TextureLoader(); return { name: 'RS_plain_pictures' }; }); }      // (an ordinary picture, not a bitmap: the browser keeps its small file and lets the unpacked copy go once it's on the chip; a bitmap stays unpacked, 4MB each, for as long as the model's about)
    for (let i = 0; i < 3; i++) {
      try { const t0 = performance.now(), res = await fetch(ASSET + name + '.glb?v=' + VER); if (!res.ok) throw new Error('item model ' + res.status + ' ' + name);
        const buf = await res.arrayBuffer(); await after('ronnie'); const g = await loader.parseAsync(buf, ASSET), m = unpack(name, g); await loadLabels(m);
        stats.loads++; stats.bytes += buf.byteLength; stats.ms += performance.now() - t0; READY.set(name, m);
        const w = WAIT.get(name); WAIT.delete(name); LOST.delete(name); if (w) for (const f of w) { try { f(); } catch (e) { console.warn('newitems', e); } }
        return m; }
      catch (e) { if (i === 2) { stats.failed++; console.warn('newitems: no model', name, e); LOADS.delete(name); const w = LOST.get(name); LOST.delete(name); WAIT.delete(name); if (w) for (const f of w) { try { f(); } catch (e) { console.warn('newitems', e); } } return null; } await new Promise(r => setTimeout(r, 500 * (i + 1))); } }
    return null;
  })());
  return LOADS.get(name);
}
export const ready = (name) => READY.get(name) || null;
// every picture of the models that are in: solid, so a phone's chip can hold them at a quarter of the size (main.js, astc.js squeezePics; the originals are
// kept, for the title's Ronnie's own graphics context). The biggest first: a slow phone only gets through some
export const pictures = () => [...new Set([...READY.values()].flatMap(m => [m.map, ...Object.values(m.labels || {})]))].filter(t => t && t.image && t.image.width).sort((a, b) => b.image.width * b.image.height - a.image.width * a.image.height);
// a model's labels (every one its variants use), downloaded with it: m.labels[key] = the texture (null: failed, the print
// then shows the model's own colours)
const texLoader = new THREE.TextureLoader();
async function loadLabels(m) {
  const keys = new Set(); for (const I of Object.values(ITEMS)) if (I.at) for (let v = 0; v < (I.n || 6); v++) { const s = I.at(v); if (s && s.model === m.name && s.label) keys.add(s.label); }
  for (const I of Object.values(ITEMS)) if (I.food === m.name && I.label) keys.add(I.label);
  if (SCENE_LABEL[m.name]) keys.add(SCENE_LABEL[m.name]);
  m.labels = {}; const disc = !!m.ext.disc || m.ext.print === 'atlas';
  await Promise.all([...keys].map(async (k) => { try { const t = await texLoader.loadAsync(ASSET + 'labels/' + m.name + '__' + k + '.webp?v=' + VER);
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = disc ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.userData = { keep: true, keepCPU: true, itemLabel: k }; t.needsUpdate = true; m.labels[k] = t; } catch (e) { console.warn('newitems: no label', m.name, k); m.labels[k] = null; stats.failed++; } }));
}
export const allModels = () => [...READY.values()];      // (tests/items.test.mjs: what's loaded)
// call f once this type's model for variant v is in (false: it already is, or there isn't one); lost: it can't be had
export function whenReady(type, v, f, lost) { const s = specOf(type, v); if (!s || (s.food && !want.food)) return false; if (READY.has(s.model)) return false; load(s.model); if (!WAIT.has(s.model)) WAIT.set(s.model, []); WAIT.get(s.model).push(f); if (lost) { if (!LOST.has(s.model)) LOST.set(s.model, []); LOST.get(s.model).push(lost); } return true; }
// what a place shows from the start (its tables, its displays) loaded before it's built; the rest as they're needed
const EVERYWHERE = ['burger', 'pizza', 'sausageroll', 'can'], PLACES = { pub: ['beer', 'cider', 'spirit', 'condiment', 'beermat', 'pint', 'lager', 'glass', 'crushed'], garden: ['beer', 'cider', 'shake', 'crushed'] };
// (things and drinks: where each is seen from the start)
for (const [place, types] of [['pub', ['wine', 'coffee', 'mug', 'cup', 'soft', 'sodagun', 'poop']], ['shop', ['lidlbag', 'magazine']], ['restaurant', ['wine']], ['garden', ['bat', 'dart']]]) (PLACES[place] = PLACES[place] || []).push(...types);
// (models that are only scenery, per place)
PLACES.pub.push('chair');
// (the savoury food: the garden's start food and its mess, Lidl's bakery bins)
PLACES.garden.push('hotdog', 'chicken', 'crisps'); PLACES.shop.push('baguette', 'pretzel');
const SCENE_AT = { garden: ['pizza_box', 'pepperoni_pizza'], pub: ['wooden_stool', 'wooden_stool_cream'] };

PLACES.shop.push(...Object.keys(ITEMS).filter(t => ITEMS[t].show));      // (Lidl's produce and bakery displays)
// (and every food a match starts with (main.js: foods), so it's all there, new, when the loading screen goes: never the old one
//  first, nor a gap. In before the place is built, their pictures are squeezed with the rest too)
// (what a place is made with, food apart: is it all in? A place that's been saved ready made was made with it: readymade.js)
export const inAlready = (place) => NEW_ON && [...[...EVERYWHERE, ...(PLACES[place] || [])].filter(t => ITEMS[t] && !ITEMS[t].food).flatMap(modelsOf), ...(SCENE_AT[place] || [])].every(n => READY.has(n));
export function preload(place, foods = []) { if (!NEW_ON) return Promise.resolve(); const names = new Set(); for (const t of [...EVERYWHERE, ...(PLACES[place] || []), ...foods]) if (ITEMS[t] && (want.food || !ITEMS[t].food)) for (const m of modelsOf(t)) names.add(m); for (const m of SCENE_AT[place] || []) names.add(m); return Promise.all([...names].map(load)); }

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
  if (part === 'print') { const surf = model.name === 'pizza_box' ? { roughness: 0.85 } : model.name === 'red_soda_cup' ? { roughness: 0.55 } : model.name === 'can_crushed' ? { metalness: 0.1, roughness: 0.5 } : k === 'can' ? { metalness: 0.35, roughness: 0.35 } : k === 'mat' ? { roughness: 0.88 } : k === 'glass' ? { roughness: 0.3 } : { roughness: 0.22 }, map = model.labels && model.labels[spec.label];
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
function foodMaterial(model, label, type, display = false) {
  const key = model.name + (display ? '|display' : ''); if (FOOD_MATS.has(key)) return FOOD_MATS.get(key);
  // (spec: how much of the standard material's shine a shop's display copies keep: a whole crate of fruit under Lidl's
  //  lamps goes pale with all of it)
  // (tone: and how much of its picture's light they keep)
  const I = display && Object.values(ITEMS).find(I => I.food === model.name) || {}, uSpec = { value: I.spec ?? 1 };
  const m = foodLook((label && model.labels && model.labels[label]) || model.map, insideMap(type, model) || model.map, uSpec);      // (insideMap: a bite's cut face, inside.js; its uv is 2..3 across)
  m.color.setScalar(I.tone ?? 1); m.name = 'new food ' + model.name;
  FOOD_MATS.set(key, m); return m;
}
function foodLook(map, inside, uSpec) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh) => { foodPatch(sh); sh.uniforms.uSpec = uSpec; sh.uniforms.insideMap = { value: inside }; sh.fragmentShader = 'uniform sampler2D insideMap;\nuniform float uSpec;\n' + sh.fragmentShader
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular *= uSpec; reflectedLight.indirectSpecular *= uSpec;')
    .replace('#include <map_fragment>', `float nIn = 0.0;\n#ifdef USE_MAP\nnIn = step(abs(vMapUv.x - ${NULL_UV[0].toFixed(7)}) + abs(vMapUv.y - ${NULL_UV[1].toFixed(7)}), 0.0002);\ndiffuseColor.rgb *= vMapUv.x > 1.5 ? texture2D(insideMap, vec2(vMapUv.x - 2.0, vMapUv.y)).rgb : mix(texture2D(map, vMapUv).rgb, vec3(1.0), nIn);\n#endif`)
    .replace('#include <color_fragment>', '#if defined( USE_COLOR )\ndiffuseColor.rgb *= mix(vec3(1.0), vColor, nIn);\n#endif'); };
  m.customProgramCacheKey = () => 'food-surface-map-inside'; m.userData.keep = true; m.userData.newFood = true; return m;
}
// what the new food's drawn in, wearing whatever pictures it's given: for a renderer to have its shader before any of it's here (the title's Ronnie)
export const foodStand = (map, inside) => NEW_ON ? foodLook(map, inside, { value: 1 }) : null;

// and the food's models a game before it fetched are let go of too (foods.js restFood), but not one a place shows in its
// displays or its mess: fetched again when there's food about
export function restModels() {
  for (const I of Object.values(ITEMS)) { const m = I.food && !I.show && !SCENERY.includes(I.food) && READY.get(I.food); if (!m) continue;
    READY.delete(I.food); LOADS.delete(I.food); FOOD_MATS.delete(m.name); if (m.map) m.map.dispose(); for (const t of Object.values(m.labels || {})) if (t) t.dispose(); }
}

// ------------------------------------------------------------------------------------------- what foods.js asks for
// a food's close-up: { geo: () => a fresh copy of its shape (colour, uv, surf), mat } or null (not on / not loaded yet)
export function newFood(type, warming = false) {
  const s = specOf(type); if (!s || !s.food) return null; const m = READY.get(s.model); if (!m) { if (!warming && want.food) load(s.model); return null; }      // (warming every food's shapes (foods.js) doesn't fetch a model no place has shown)
  // (far: from across the room it's its close-up still (6,000 triangles; the far shape's 3,700), print and all: a packet's name was a blur in the far shapes' colours)
  return { far: !!ITEMS[type].far, mat: foodMaterial(m, s.label, type), geo: () => { const src = m.hi[0].geo, g = src.clone(); g.setIndex(src.index.clone()); const n = g.attributes.position.count, sf = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { sf[i * 2] = s.surf[0]; sf[i * 2 + 1] = s.surf[1]; } g.setAttribute('surf', new THREE.BufferAttribute(sf, 2)); g.userData.newModel = s.model; return g; } };
}
// a whole item (a drink, a mat, a bottle): a level of detail, the close-up's parts, then the lighter level past `far`
// metres. null: not covered, not on, or not loaded yet
export function itemObject(type, v, far) {
  const s = specOf(type, v); if (!s || s.food) return null; const m = READY.get(s.model); if (!m) { load(s.model); return null; }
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
// (food: a food's own shape too, at its model's size: the item draws it bigger, foods.js FOOD_BIG)
export function footOf(type, v = 0, rx = 0, rz = 0, food = false) {
  const s = specOf(type, v), m = s && (food || !s.food) ? READY.get(s.model) : null; if (!m) return null;
  if (!m.box) { const b = new THREE.Box3(); for (const p of m.hi) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); } m.box = b; }
  const B = m.box; let lo = Infinity, hi = -Infinity; _fe.set(rx, 0, rz);
  for (let i = 0; i < 8; i++) { _fc.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z); if (rx || rz) _fc.applyEuler(_fe); lo = Math.min(lo, _fc.y); hi = Math.max(hi, _fc.y); }
  return { foot: -lo, h: hi - lo, r: Math.max(-B.min.x, B.max.x, -B.min.z, B.max.z) };
}
// a display's parts (dormant.js instancing): [geometry, material] for each part of the close-up, its lighter level as
// the far patch's shape (geo.userData.distant). null: not covered / not loaded
export function displayParts(type, v) {
  const s = specOf(type, v); if (!s) return null; const m = READY.get(s.model); if (!m) return null;
  if (s.food) return ITEMS[type].show ? foodDisplay(m, s) : null;
  return m.hi.map((p, i) => { const lo = m.lod1[i]; if (lo) p.geo.userData.distant = lo.geo; return [p.geo, partMat(m, s, p.part)]; });
}
// a scenery model's parts ([geometry, material], its lighter level as the far shape): the pub's bar stools. null: not on /
// not loaded yet
export function sceneryParts(name) {
  const m = NEW_ON ? READY.get(name) : null; if (!m) return null;
  return m.hi.map((p, i) => { const lo = m.lod1[i]; if (lo) p.geo.userData.distant = lo.geo; return [p.geo, partMat(m, { model: name, rough: 0.55 }, p.part)]; });
}
// a food in a shop's display: its own lighter levels, drawn with the close-up's picture and material
function foodDisplay(m, s) {
  if (!m.display) { const surf = (g) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = s.surf[0]; a[i * 2 + 1] = s.surf[1]; } g.setAttribute('surf', new THREE.BufferAttribute(a, 2)); return g; };
    const near = surf(m.lod1[0].geo); if (m.lod2[0]) near.userData.distant = surf(m.lod2[0].geo); m.display = [[near, foodMaterial(m, s.label, null, true)]]; }
  return m.display;
}
