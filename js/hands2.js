// HANDS MADE AGAIN AS ONE SKIN, PUT ON (hands overhaul, 2026-12-17; Tommy first). tools/hands/gen2.js makes a character's
// whole hand again past the wrist (a glove of quads on their own measurements and their own palm, real joints, weights
// from the joints: see its header and docs/characters/hands.md); tools/hands/build2.mjs keeps what it made next to the
// model as assets/squad/<model>.hands2 (js/handdata.js's format, plus the hands' joints in its header). Here the game
// fetches that file with the model and puts the hands on in place of js/handmesh.js's:
//   - behind a switch per character until the owner approves it (HANDS2: Tommy's two models, sessionStorage
//     rs_tommyhands = '1', or developer mode's multiplayer page), so nothing changes for players;
//   - only if the file was made from this very skin and these digits (the same check as the old files: handsPrint);
//     anything else and the old hands are made as before.
// js/rig.js rebindDigits then binds the digits to the file's joints and drives each joint's half-turn bone.
import * as THREE from 'three';
import { readHands, unpackHands, handsPrint, packHands, gz } from './handdata.js';
import { rebindDigits } from './rig.js';

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
// (the models with such hands, and the switch that puts them on)
export const HANDS2 = { 'tommy_rig.glb': 'rs_tommyhands', 'tommy_layers.glb': 'rs_tommyhands' };
const fileOf = (url) => String(url || '').split('?')[0].split('/').pop();
export const hands2On = (url) => { const k = HANDS2[fileOf(url)]; return !!k && ss(k) === '1'; };
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
// A model's new hands, fetched with it: the bytes read back, or null (not one of them, switched off, none, old)
export async function fetchHands2(url) {
  try { if (!hands2On(url) || typeof DecompressionStream === 'undefined') return null;
    const res = await fetch(url.split('?')[0].replace(/\.glb$/, '.hands2') + (VER || '')); if (!res.ok) return null;
    return readHands(await gz(new Uint8Array(await res.arrayBuffer()), true)); }
  catch (e) { return null; }
}
const MADE = new WeakMap();      // (per body model: the finished skin, kept; every body gets a copy: ragdoll.js keptShape, 2.31.419)
// The body's skin with the new hands on, or null (then js/handmesh.js makes the old ones). rag.digits must be bound.
export function hands2(rag, rig, geo, pre, o = {}) {
  if (!rag.digits || !geo || !geo.index) return null;
  let c = MADE.get(rig);
  // (tools/hands/build2.mjs is making the file: it hands the maker and the character's measurements in (B.make, B.spec),
  // the hands are made here from the body's skin as the game has it at this moment, packed, and read straight back)
  const B = globalThis.__HANDS2_BUILD;
  if (B && B.make && !c) { const names = rig.bones.map(b => b.name), hands = {}, A = geo.attributes, extra = {}, std = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'];
    for (const side of Object.keys(rag.digits)) { const S = side.slice(-1), s = S.toLowerCase(), h = rag.digits[side].h, DN = ['thumb', 'index', 'middle', 'ring', 'little'];
      hands[S] = { frame: h.frame, bones: { hand: names.indexOf('hand_' + s), role: DN.flatMap(d => [0, 1, 2].map(q => h.roles[d + q])), half: DN.flatMap(d => [1, 2, 3].map(q => names.indexOf(`${d}_j${q}_${s}`))) } }; }
    for (const k of Object.keys(A)) if (!std.includes(k)) extra[k] = { arr: A[k].array, s: A[k].itemSize };
    const spec = B.spec(rig.who || rag.modelKey), r = B.make({ pos: A.position.array, nrm: A.normal.array, uv: A.uv.array, si: A.skinIndex.array, sw: A.skinWeight.array, idx: geo.index.array, extra }, hands, spec), g = new THREE.BufferGeometry();
    const put = (k, arr) => g.setAttribute(k, new THREE.BufferAttribute(arr.constructor === A[k].array.constructor ? arr : A[k].array.constructor.from(arr), A[k].itemSize, A[k].normalized));
    put('position', r.pos); put('normal', r.nrm); put('uv', r.uv); put('skinIndex', r.si); put('skinWeight', r.sw); for (const k of Object.keys(extra)) put(k, r.extra[k].arr);
    g.setIndex(new THREE.BufferAttribute(r.pos.length / 3 > 65535 ? r.idx : Uint16Array.from(r.idx), 1));
    const print = handsPrint(geo, rag.digits, o.rebuild), bytes = packHands(geo, g, print, { rig: r.rig, stats: r.stats, who: rig.who || '', spec: spec.who || '' }); pre = readHands(bytes);
    const back = unpackHands(THREE, geo, pre, print); let same = !!back && back.index.count === g.index.count;
    if (same) for (const k in g.attributes) { const a = g.attributes[k].array, b = back.attributes[k] && back.attributes[k].array; if (!b || a.length !== b.length || a.some((x, i) => x !== b[i])) { same = false; break; } }
    B.out.push({ url: o.url, print, stats: r.stats, same, bytes }); }
  if (!pre || !pre.head || !pre.head.rig) return null;
  if (!c || c.n !== geo.attributes.position.count) { const print = handsPrint(geo, rag.digits, o.rebuild), g = unpackHands(THREE, geo, pre, print);
    if (!g) { console.warn('hands2: the file is not for this model (tools/hands/build2.mjs); the old hands made'); return null; }
    g.userData = { ...geo.userData, handN0: geo.attributes.position.count, handsPre: true, hands2: true }; c = { n: geo.attributes.position.count, geo: g }; MADE.set(rig, c); }
  if (!rebindDigits(rag, rig, c.geo, pre.head.rig, c.n)) return null;
  return c.geo.clone();
}
