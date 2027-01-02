// THE REBUILT GUNS (docs/guns.md, docs/weapons/README.md): modelled in full detail by tools/weapons/make, cast down onto a shape
// the game can draw and a picture of its own surface (colour, slopes, roughness, shade, metal). One small file a gun and a
// quality, assets/weapons/<gun>_<tier>.gun, fetched only when it's wanted: tier 0 your own gun and the shop's, tier 1 everybody
// else's (near and far, one small picture between them).
//   BAKED[id]: this gun's been rebuilt       packReady(id, tier): a promise, kept once it's here       pack(id, tier): here it is, or null
// A pack: { geos: { 0 | 1, 2: { body, mag, spin } }, skin (the material's numbers: mat.js), bones: [{ name, at, on }] }
import * as THREE from 'three';
import { bakedSkin, dropSkin } from './mat.js';

export const BAKED = { monstor: 1, ketchup: 1, sausage: 1, beans: 1, mustard: 1, cheese: 1, brown: 1, baguette: 1, xbow: 1, gravy: 1, scotch: 1, rpg: 1, flamer: 1 }, before = { on: false };      // (before.on: the old ones instead, for the makers' side by side pictures)
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
const SIDEARM = { ketchup: 1, mustard: 1, brown: 1 };      // (a fifth of the length, so finer than a rifle's even at 1024)
const packs = new Map(), key = (id, tier) => id + ':' + tier;
const BENT = Uint8Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
// THE BIG PICTURES (tier 0) are only for what's in your hands, what you're carrying and what you're looking at in the shop: BIG.hold, and EXTRA more. The one
// looked at longest ago goes first, never one that's on the screen. Everybody else's guns have the small ones (tier 1), and those stay.
// lean: a game on a phone is coming, or on: smaller ones of them (load, below)
// small(pictures): while a game's on, on a phone, a quarter of the size on the chip before anybody draws them (main.js gives it: astc.js squeezeFolk)
export const BIG = { hold: new Set(), small: null, lean: false }; const EXTRA = 1, outs = new Set(); let line = Promise.resolve();
const small = (pics) => { const f = BIG.small; if (!f) return null; const did = (line = line.then(() => f(pics.map((t, i) => [t, i === 1 ? 'relief' : 'skin']))).catch((e) => console.warn('gun small', e))); return Promise.race([did, breath(5000)]); };
export const smallPacks = () => { for (const k of packs.values()) if (k.got) small(k.got.skin.tex); return line; };
export const gunOut = (g, down) => outs.add({ g: new WeakRef(g), down });      // (every rebuilt gun there is, and how it's put onto its small pictures)
function drop(k) { const o = packs.get(k), p = o && o.got; if (!p) return; packs.delete(k); if (!p.tier) for (const x of outs) { const g = x.g.deref(); if (!g) outs.delete(x); else if (g.userData.gun === p.id && !g.userData.lod) x.down(g); } dropSkin(k, p.skin); for (const G of Object.values(p.geos)) for (const q of ['body', 'mag']) if (G[q]) G[q].dispose(); }
let again = 0;
export function tidyBig(wait = 4000, extra = EXTRA) { const t = performance.now(), L = [...packs.entries()].filter(([, o]) => o.got && !o.got.tier && !BIG.hold.has(o.got.id)).sort((a, b) => b[1].got.seen - a[1].got.seen); let left = 0; for (const [k, o] of L.slice(extra)) if (t - o.got.seen > wait) drop(k); else left++; if (left && !again) again = setTimeout(() => { again = 0; tidyBig(wait, extra); }, wait + 200); }      // (one put down a moment ago: looked at again in a bit)
export const wantBig = (id) => packReady(id, 0, performance.now()).then((p) => { tidyBig(); return p; });
export function holdBig(ids) { BIG.hold = new Set(ids.filter(id => BAKED[id])); for (const id of BIG.hold) wantBig(id); tidyBig(); }
// (the GUN LOCKER draws with another renderer, and a picture made small has nothing left to send there: those are read again)
export function wholePacks() { for (const [k, o] of [...packs]) if (o.got && o.got.skin.tex.some(t => t.userData.small !== undefined)) drop(k); }
export const packStats = { files: 0, bytes: 0, ms: 0, worst: 0 };
const breath = (ms = 0) => new Promise(r => setTimeout(r, ms));
export const pack = (id, tier = 0) => { const k = packs.get(key(id, tier)); return (k && k.got) || null; };
// (the big ones one at a time: GUN GAME's gone through a dozen guns while the first was still coming, all of them in memory at once, whole. asked: when somebody wanted it, and by its turn it has to be in hand, carried, or asked for again in the last second and a half. Left out: it's wanted whatever)
let bigs = Promise.resolve();
export function packReady(id, tier = 0, asked = Infinity) {
  if (!BAKED[id]) return Promise.resolve(null); const k = key(id, tier); let o = packs.get(k); if (o) { o.asked = Math.max(o.asked, asked); return o.p; }
  o = { got: null, asked }; packs.set(k, o); const go = () => !tier && !BIG.hold.has(id) && performance.now() - o.asked > 1500 ? (packs.delete(k), null) : load(id, tier);
  o.p = (tier ? go() : (bigs = bigs.then(go, go))).then((g) => (o.got = g)).catch((e) => { console.warn('gun file', k, e); packs.delete(k); return null; }); return o.p;
}
const timed = (f) => { const t = performance.now(), r = f(), d = performance.now() - t; packStats.ms += d; packStats.worst = Math.max(packStats.worst, d); return r; };

async function load(id, tier) {
  const res = await fetch(new URL(`../../assets/weapons/${id}_${tier}.gun`, import.meta.url).href + VER); if (!res.ok) throw new Error('not there: ' + res.status);
  const buf = await res.arrayBuffer(), n = new DataView(buf).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), part = (k) => new Uint8Array(buf, 8 + n + H.at[k][0], H.at[k][1]); packStats.files++; packStats.bytes += buf.byteLength;
  const raw = new Uint8Array(await new Response(new Blob([part('geo')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const geos = {}; let at = 0; for (const M of H.meshes) { await breath(); const r = timed(() => shape(M, H, raw, at)); at = r.at; const g = geos[M.q] || (geos[M.q] = { body: null, mag: null, act: null, spin: null, tris: 0, mats: H.mats, baked: true }); g[M.part] = r.geo; g.tris += M.nt; }
  // (in a game on a phone: your own gun's at 1536 across, which is already finer than the screen shows it in your hands, and the slopes and finish of everybody else's at half: a third of a
  // round's gun pictures gone. The GUN LOCKER and a computer have all of it)
  const lean = BIG.lean, S = lean && !tier ? Math.min(H.size, SIDEARM[id] ? 1024 : 1536) : H.size, SB = lean && tier ? S >> 1 : S, h = SB >> 1, [col, slope, rest] = await Promise.all([dots(part('col'), S, S), dots(part('slope'), SB, SB * 2), dots(part('rest'), h, h * 3)]); await breath();
  // (colour; the slopes two ways; shade, roughness and metal at half the size, written as a colour is, so the squeezer that does people's skins does this too)
  const NB = SB * SB, n2 = h * h, A = col, B = new Uint8Array(NB * 4), C = new Uint8Array(n2 * 4);
  for (let y = 0; y < SB; y += 256) { timed(() => { for (let i = y * SB, e = Math.min(NB, (y + 256) * SB); i < e; i++) { const j = i * 4; B[j] = slope[j]; B[j + 1] = slope[j + NB * 4]; const x = B[j] / 127.5 - 1, y = B[j + 1] / 127.5 - 1; B[j + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); B[j + 3] = 255; } }); await breath(); }      // (the third way's worked out from the other two)
  timed(() => { for (let i = 0; i < n2; i++) { const j = i * 4; C[j] = BENT[rest[j + n2 * 4]]; C[j + 1] = BENT[rest[j]]; C[j + 2] = BENT[rest[j + n2 * 8]]; C[j + 3] = 255; } });
  const tex = (d, srgb, name, w = S) => { const t = new THREE.DataTexture(d, w, w, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.name = `gun ${id} ${tier} ${name}`; t.userData.keep = t.userData.solid = true; t.needsUpdate = true; return t; };
  const pics = [tex(A, true, 'colour'), tex(B, false, 'slopes', SB), tex(C, true, 'finish', h)]; await small(pics);
  return { id, tier, geos, bones: H.bones, skin: bakedSkin(key(id, tier), pics, H.perUV), seen: performance.now() };
}
// a picture as its dots, stretched to w x h
async function dots(bytes, w, h) {
  const im = await createImageBitmap(new Blob([bytes], { type: 'image/avif' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); im.close && im.close(); const d = g.getImageData(0, 0, w, h).data; c.width = c.height = 0; return new Uint8Array(d.buffer);      // (the canvas let go of now: a phone counts it till it gets round to it)
}
// its shape: every corner's told as how far it is from a guess (pack.py): across the shared edge from a triangle already there, or the last corner; a place that's been said is pointed at
function shape(M, H, raw, at) {
  const n = M.nv, m = M.nt * 3, get = (c) => { const o = new Int32Array(c); for (let i = 0; i < c; i++) { const z = raw[at + i] | raw[at + c + i] << 8; o[i] = z & 1 ? -((z + 1) >> 1) : z >> 1; } at += c * 2; return o; };
  const ix = get(m), ref = get(n), d = [0, 1, 2].map(() => get(M.np)), e = [0, 1, 2, 3].map(() => get(n)), Q = new Int32Array(n * 7), W = new Int32Array(M.np * 3), g7 = new Int32Array(7), I = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  let bits = 12; while (1 << bits < m * 2) bits++; const mask = (1 << bits) - 1, ka = new Int32Array(mask + 1), kb = new Int32Array(mask + 1), kv = new Int32Array(mask + 1);      // (the edges there've been, and the corner across from each)
  const slot = (a, b) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 1, 19349663)) >>> 0 & mask; while (ka[h] && (ka[h] !== a + 1 || kb[h] !== b + 1)) h = h + 1 & mask; return h; };
  for (let i = 0, top = 0, pl = 0; i < m; i += 3) {
    for (let j = 0; j < 3; j++) { if (ix[i + j]) { I[i + j] = top - ix[i + j]; continue; } const v = top++, o = v * 7; I[i + j] = v; let far = -1; if (j === 2) { const h = slot(I[i + 1], I[i]); if (ka[h]) far = kv[h] * 7; }
      if (far >= 0) { const a = I[i] * 7, b = I[i + 1] * 7; for (let k = 0; k < 7; k++) g7[k] = k === 3 || k === 4 ? (Q[a + k] + Q[b + k]) >> 1 : Q[a + k] + Q[b + k] - Q[far + k]; } else if (v) for (let k = 0; k < 7; k++) g7[k] = Q[o - 7 + k];
      if (ref[v]) { const w = (pl - ref[v]) * 3; for (let k = 0; k < 3; k++) Q[o + k] = W[w + k]; } else { for (let k = 0; k < 3; k++) W[pl * 3 + k] = Q[o + k] = g7[k] + d[k][pl]; pl++; } for (let k = 0; k < 4; k++) Q[o + 3 + k] = g7[3 + k] + e[k][v]; }
    for (let j = 0; j < 3; j++) { const a = I[i + j], b = I[i + (j + 1) % 3], h = slot(a, b); ka[h] = a + 1; kb[h] = b + 1; kv[h] = I[i + (j + 2) % 3]; } }
  const P = new Float32Array(n * 3), N = new Int16Array(n * 4), U = new Uint16Array(n * 2);
  for (let i = 0; i < n; i++) { const o = i * 7; for (let k = 0; k < 3; k++) P[i * 3 + k] = H.lo[k] + Q[o + k] * H.step; let x = Q[o + 3] / 127, y = Q[o + 4] / 127; const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0); x -= x >= 0 ? t : -t; y -= y >= 0 ? t : -t; const r = 32767 / Math.hypot(x, y, z); N[i * 4] = Math.round(x * r); N[i * 4 + 1] = Math.round(y * r); N[i * 4 + 2] = Math.round(z * r); U[i * 2] = Math.round(Q[o + 5] * 65535 / 4095); U[i * 2 + 1] = Math.round(Q[o + 6] * 65535 / 4095); }
  const C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4); let v = 0;
  for (const [m, bone, r, mt, ao, ty, cr, cg, cb] of M.runs) for (const e = v + m; v < e; v++) { C.set([cr, cg, cb, 255], v * 4); S.set([r, mt, ao, ty], v * 4); SI[v * 4] = bone; SW[v * 4] = 255; }
  const g = new THREE.BufferGeometry(), put = (k, a, z, nz) => g.setAttribute(k, new THREE.BufferAttribute(a, z, nz)); put('position', P, 3); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); put('wuv', U, 2, true); put('surf', S, 4, true); g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C, 4), 3, 0, true)); if (M.part === 'body') { put('skinIndex', SI, 4); put('skinWeight', SW, 4, true); }
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.baked = true; return { geo: g, at };
}

// the body as a mesh whose small parts move (the trigger, the catches, the bolt behind the port, its cover): one draw, a bone each.
// Returns the mesh and its bones by name; a bone rests at the point it turns about
// (a whole gun taken down: its moving parts' little tables of places go with it. Only the thing taken down is told, not what's in it, so each
// gun looked at in the locker left one on the chip)
export const partsOff = (gun) => gun && gun.traverse(m => { if (m.isSkinnedMesh) m.skeleton.dispose(); });
export function bakedBody(pk, geo, mat) {
  const ms = new THREE.SkinnedMesh(geo, mat), by = {}, list = [], inv = []; for (const b of pk.bones) { const o = new THREE.Bone(); o.name = 'bone_' + b.name; by[b.name] = o; list.push(o); inv.push(new THREE.Matrix4().makeTranslation(-b.at[0], -b.at[1], -b.at[2])); }
  for (const b of pk.bones) { const on = b.on ? pk.bones.find(x => x.name === b.on) : null, o = by[b.name]; o.position.set(b.at[0] - (on ? on.at[0] : 0), b.at[1] - (on ? on.at[1] : 0), b.at[2] - (on ? on.at[2] : 0)); o.userData.rest = o.position.clone(); (on ? by[b.on] : ms).add(o); }
  ms.bind(new THREE.Skeleton(list, inv), new THREE.Matrix4()); ms.boundingBox = geo.boundingBox.clone(); ms.boundingSphere = geo.boundingSphere.clone(); ms.boundingSphere.radius += 0.08;
  ms.addEventListener('removed', () => ms.skeleton.dispose()); return { mesh: ms, bones: by };      // (its little table of places goes with it; made again if it's put back)
}
