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
// (the rest of the squad, 2026-12-19: each from their own scan and their own spec, tools/hands/fit.py; a switch each,
// rs_<who>hands. SQUAD2: everyone with a file made. LIVE2: whose are on for players (their check passed and their
// close-ups were looked at: docs/characters/hands.md); for them the switch turns the new hands OFF: rs_<who>hands = '0'.
// sessionStorage rs_hands2 = '0' / '1' turns everyone's off / on at once, for tests)
export const SQUAD2 = ['ben', 'ronnie', 'alfie', 'aidanw', 'noah'];
export const LIVE2 = new Set([]);
for (const w of SQUAD2) HANDS2[w + '_rig.glb'] = 'rs_' + w + 'hands';
const fileOf = (url) => String(url || '').split('?')[0].split('/').pop();
export const hands2On = (url) => { const f = fileOf(url), k = HANDS2[f]; if (!k) return false; const all = ss('rs_hands2'); if (all === '0' || all === '1') return all === '1'; const v = ss(k); return LIVE2.has(f.split('_')[0]) ? v !== '0' : v === '1'; };
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
// A model's new hands, fetched with it: the bytes read back, or null (not one of them, switched off, none, old)
export async function fetchHands2(url) {
  try { if (!hands2On(url) || typeof DecompressionStream === 'undefined') return null;
    const res = await fetch(url.split('?')[0].replace(/\.glb$/, '.hands2') + (VER || '')); if (!res.ok) return null;
    return readHands(await gz(new Uint8Array(await res.arrayBuffer()), true)); }
  catch (e) { return null; }
}
// The scan's own skin picture, read for the maker (tools/hands/gen2.js G.tex, G.texFlat; only while the files are made):
// the colour at a place of it (linear, a 5x5 mean), and the evenest piece of it nearest a colour (the new hands are
// drawn over that one flat piece, each point in its own colour: the `color` the file's head carries)
export function texOf(map) { const im = map && map.image; if (!im || !im.width) return {}; const W = im.width, H = im.height; let px = im.data;
  if (!px) try { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); px = cx.getImageData(0, 0, W, H).data; } catch (e) { return {}; }
  if (px.length < W * H * 4) return {};
  const lin = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  const fy = (v) => (map.flipY ? 1 - v : v), avg = (x0, y0, r) => { const c = [0, 0, 0]; let n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = Math.max(0, Math.min(W - 1, x0 + dx)), y = Math.max(0, Math.min(H - 1, y0 + dy)), i = (y * W + x) * 4; c[0] += lin(px[i]); c[1] += lin(px[i + 1]); c[2] += lin(px[i + 2]); n++; } return c.map(x => x / n); };
  // (texR: the same, over a wider square. texPatch: the biggest upright rectangle of the picture that lies wholly inside one
  // of its pieces (tris: that piece's triangles, [[u, v] x 3] each): { cu, cv: its middle, hu, hv: half its size, wpx, hpx,
  // W, H }. The new hands' fine detail is read from such a piece of his own forearm's skin, gen2.js detail)
  const texPatch = (tris) => { let x0 = W, y0 = H, x1 = 0, y1 = 0; const Q = tris.map(t => t.map(([u, v]) => [u * W, fy(v) * H]));
    for (const t of Q) for (const [x, y] of t) { x0 = Math.min(x0, Math.floor(x)); x1 = Math.max(x1, Math.ceil(x)); y0 = Math.min(y0, Math.floor(y)); y1 = Math.max(y1, Math.ceil(y)); }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1); const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 8 || h < 8 || w * h > 4e6) return null; const mask = new Uint8Array(w * h);
    for (const [a, b, c] of Q) { const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9) continue;
      const tx0 = Math.max(x0, Math.floor(Math.min(a[0], b[0], c[0]))), tx1 = Math.min(x1, Math.ceil(Math.max(a[0], b[0], c[0]))), ty0 = Math.max(y0, Math.floor(Math.min(a[1], b[1], c[1]))), ty1 = Math.min(y1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) { const px2 = x + 0.5, py = y + 0.5, e0 = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px2 - a[0])) / ar, e1 = ((c[0] - b[0]) * (py - b[1]) - (c[1] - b[1]) * (px2 - b[0])) / ar, e2 = ((a[0] - c[0]) * (py - c[1]) - (a[1] - c[1]) * (px2 - c[0])) / ar;
        if (e0 >= 0 && e1 >= 0 && e2 >= 0) mask[(y - y0) * w + (x - x0)] = 1; } }
    const hh = new Int32Array(w), st = []; let best = null;
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) hh[x] = mask[y * w + x] ? hh[x] + 1 : 0; st.length = 0;
      for (let x = 0; x <= w; x++) { const cur = x < w ? hh[x] : 0; let start = x; while (st.length && st[st.length - 1][1] >= cur) { const [sx, sh] = st.pop(); start = sx; const ww = x - sx, sc = Math.min(ww, sh) * Math.sqrt(ww * sh); if (!best || sc > best.sc) best = { sc, x: sx, y: y - sh + 1, w: ww, h: sh }; } st.push([start, cur]); } }
    if (!best) return null; const m = 3, bw = best.w - 2 * m, bh = best.h - 2 * m; if (bw < 6 || bh < 6) return null; const cx = x0 + best.x + best.w / 2, cy = y0 + best.y + best.h / 2;
    return { cu: cx / W, cv: fy(cy / H), hu: bw / 2 / W, hv: bh / 2 / H, wpx: bw, hpx: bh, W, H }; };
  return { tex: (u, v) => avg(Math.floor(u * W), Math.floor(fy(v) * H), 2), texR: (u, v, r) => avg(Math.floor(u * W), Math.floor(fy(v) * H), r), texPatch,
    texFlat: (want) => { const BS = 24; let best = null; for (const tol of [8, 14, 24, 60]) { for (let y = 0; y + BS <= H; y += 8) for (let x = 0; x + BS <= W; x += 8) { let lo = 255, hi = 0, bad = false;
          for (let yy = y; yy < y + BS && !bad; yy += 3) for (let xx = x; xx < x + BS; xx += 3) { const i = (yy * W + xx) * 4; for (let c = 0; c < 3; c++) { const d = px[i + c] - px[(y * W + x) * 4 + c]; if (d < lo) lo = d; if (d > hi) hi = d; } if (hi - lo > tol) { bad = true; break; } }
          if (bad) continue; const m = avg(x + BS / 2, y + BS / 2, 4), d = Math.hypot(m[0] - want[0], m[1] - want[1], m[2] - want[2]); if (!best || d < best.d) best = { d, x, y, m }; }
        if (best && best.d < 0.12) break; }
      return best ? { uv: [(best.x + BS / 2 + 0.5) / W, fy((best.y + BS / 2 + 0.5) / H)], rgb: best.m } : { uv: [0.5, 0.5], rgb: avg(W >> 1, H >> 1, 4) }; } }; }
// The model's print for these files: the body's skin and each hand's frame, bones and finger lines, without the list of
// the hand's own points. That list isn't the same on every load: the first body of a character whose old fingers are
// made again (js/squad.js modelBody remakeFingers: everyone but Tommy) has the scan's, every later one the old remade
// fingers' points too (js/handmesh.js adds them to the kept analysis), so a file made on one was 'not for this model' on
// the other, and that body got the old hands (Ben's own arms in first person, 2.31.4xx). Tommy's two files, made
// before this, carry the old print (print0): read too.
const lite = (digits) => { const o = {}; for (const k of Object.keys(digits)) o[k] = { h: { ...digits[k].h, skin: [] } }; return o; };
const print2 = (geo, digits) => handsPrint(geo, lite(digits), null), print0 = (geo, digits, rebuild) => handsPrint(geo, digits, rebuild);
const MADE = new WeakMap();      // (per body model: the finished skin, kept; every body gets a copy: ragdoll.js keptShape, 2.31.419)
// The body's skin with the new hands on, or null (then js/handmesh.js makes the old ones). rag.digits must be bound.
export function hands2(rag, rig, geo, pre, o = {}) {
  if (!rag.digits || !geo || !geo.index) return null;
  let c = MADE.get(rig);
  // (tools/hands/build2.mjs is making the file: it hands the maker and the character's measurements in (B.make, B.spec),
  // the hands are made here from the body's skin as the game has it at this moment, packed, and read straight back)
  const B = globalThis.__HANDS2_BUILD;
  if (B && B.make && !(c && c.made)) { c = null;      /* (made here even if this page had already read the character's old file for another body: c.made) */  const names = rig.bones.map(b => b.name), hands = {}, A = geo.attributes, extra = {}, std = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'];
    for (const side of Object.keys(rag.digits)) { const S = side.slice(-1), s = S.toLowerCase(), h = rag.digits[side].h, DN = ['thumb', 'index', 'middle', 'ring', 'little'];
      hands[S] = { frame: h.frame, bones: { hand: names.indexOf('hand_' + s), role: DN.flatMap(d => [0, 1, 2].map(q => h.roles[d + q])), half: DN.flatMap(d => [1, 2, 3].map(q => names.indexOf(`${d}_j${q}_${s}`))) } }; }
    for (const k of Object.keys(A)) if (!std.includes(k)) extra[k] = { arr: A[k].array, s: A[k].itemSize };
    const spec = B.spec(rig.who || rag.modelKey), r = B.make({ pos: A.position.array, nrm: A.normal.array, uv: A.uv.array, si: A.skinIndex.array, sw: A.skinWeight.array, idx: geo.index.array, extra, ...texOf(o.map) }, hands, spec), g = new THREE.BufferGeometry();
    const put = (k, arr) => g.setAttribute(k, new THREE.BufferAttribute(arr.constructor === A[k].array.constructor ? arr : A[k].array.constructor.from(arr), A[k].itemSize, A[k].normalized));
    put('position', r.pos); put('normal', r.nrm); put('uv', r.uv); put('skinIndex', r.si); put('skinWeight', r.sw); for (const k of Object.keys(extra)) put(k, r.extra[k].arr);
    g.setIndex(new THREE.BufferAttribute(r.pos.length / 3 > 65535 ? r.idx : Uint16Array.from(r.idx), 1));
    const print = print2(geo, rag.digits), bytes = packHands(geo, g, print, { rig: r.rig, stats: r.stats, who: rig.who || '', spec: spec.who || '' }); pre = readHands(bytes);
    const back = unpackHands(THREE, geo, pre, print); let same = !!back && back.index.count === g.index.count;
    if (same) for (const k in g.attributes) { const a = g.attributes[k].array, b = back.attributes[k] && back.attributes[k].array; if (!b || a.length !== b.length || a.some((x, i) => x !== b[i])) { same = false; break; } }
    B.out.push({ url: o.url, print, stats: r.stats, same, bytes }); }
  if (!pre || !pre.head || !pre.head.rig) return null;
  if (!c || c.n !== geo.attributes.position.count) { const g = unpackHands(THREE, geo, pre, print2(geo, rag.digits)) || unpackHands(THREE, geo, pre, print0(geo, rag.digits, o.rebuild));
    if (!g) { console.warn('hands2: the file is not for this model (tools/hands/build2.mjs); the old hands made'); return null; }
    // (the new skin's own colours: the file's head has a byte a channel for each new point, 0..2 of the flat piece's)
    const col = pre.head.rig.col; if (col && col.b64) { const n = g.attributes.position.count, arr = new Float32Array(n * 3).fill(1), bs = atob(col.b64), o0 = (n - col.n) * 3; for (let i = 0; i < bs.length; i++) arr[o0 + i] = bs.charCodeAt(i) / 127.5; g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
    g.userData = { ...geo.userData, handN0: geo.attributes.position.count, handsPre: true, hands2: true }; c = { n: geo.attributes.position.count, geo: g, made: !!(B && B.make) }; MADE.set(rig, c); }
  if (!rebindDigits(rag, rig, c.geo, pre.head.rig, c.n)) return null;
  return c.geo.clone();
}
