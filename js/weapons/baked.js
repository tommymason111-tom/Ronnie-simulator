// THE REBUILT GUNS (docs/guns.md, docs/weapons/README.md): modelled in full detail by tools/weapons/make, cast down onto a shape
// the game can draw and a picture of its own surface (colour, slopes, roughness, shade, metal). One small file a gun and a
// quality, assets/weapons/<gun>_<tier>.gun, fetched only when it's wanted: tier 0 your own gun and the shop's, tier 1 everybody
// else's (near and far, one small picture between them).
//   BAKED[id]: this gun's been rebuilt       packReady(id, tier): a promise, kept once it's here       pack(id, tier): here it is, or null
// A pack: { geos: { 0 | 1, 2: { body, mag, spin } }, skin (the material's numbers: mat.js), bones: [{ name, at, on }] }
import * as THREE from 'three';
import { bakedSkin } from './mat.js';

export const BAKED = { monstor: 1 }, before = { on: false };      // (before.on: the old ones instead, for the makers' side by side pictures)
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}
const packs = new Map(), key = (id, tier) => id + ':' + tier;
export const packStats = { files: 0, bytes: 0, ms: 0, worst: 0 };
const breath = (ms = 0) => new Promise(r => setTimeout(r, ms));
export const pack = (id, tier = 0) => { const k = packs.get(key(id, tier)); return (k && k.got) || null; };
export function packReady(id, tier = 0) {
  if (!BAKED[id]) return Promise.resolve(null); const k = key(id, tier); let o = packs.get(k); if (o) return o.p;
  o = { got: null }; packs.set(k, o); o.p = load(id, tier).then((g) => (o.got = g)).catch((e) => { console.warn('gun file', k, e); packs.delete(k); return null; }); return o.p;
}
const timed = (f) => { const t = performance.now(), r = f(), d = performance.now() - t; packStats.ms += d; packStats.worst = Math.max(packStats.worst, d); return r; };

async function load(id, tier) {
  const res = await fetch(new URL(`../../assets/weapons/${id}_${tier}.gun`, import.meta.url).href + VER); if (!res.ok) throw new Error('not there: ' + res.status);
  const buf = await res.arrayBuffer(), n = new DataView(buf).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), part = (k) => new Uint8Array(buf, 8 + n + H.at[k][0], H.at[k][1]); packStats.files++; packStats.bytes += buf.byteLength;
  const raw = new Uint8Array(await new Response(new Blob([part('geo')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const geos = {}; let at = 0; for (const M of H.meshes) { await breath(); const r = timed(() => shape(M, H, raw, at)); at = r.at; const g = geos[M.q] || (geos[M.q] = { body: null, mag: null, act: null, spin: null, tris: 0, mats: H.mats, baked: true }); g[M.part] = r.geo; g.tris += M.nt; }
  const S = H.size, [col, slope, rest] = await Promise.all([dots(part('col'), S, S), dots(part('slope'), S, S * 2), dots(part('rest'), S, S * 3)]); await breath();
  const A = new Uint8Array(S * S * 4), B = new Uint8Array(S * S * 4), N = S * S;      // (A: colour and shade; B: the slopes two ways, roughness, metal)
  for (let y = 0; y < S; y += 256) { timed(() => { for (let i = y * S, e = Math.min(N, (y + 256) * S); i < e; i++) { const j = i * 4; A[j] = col[j]; A[j + 1] = col[j + 1]; A[j + 2] = col[j + 2]; A[j + 3] = rest[j + N * 4]; B[j] = slope[j]; B[j + 1] = slope[j + N * 4]; B[j + 2] = rest[j]; B[j + 3] = rest[j + N * 8]; } }); await breath(); }
  const tex = (d, srgb, name) => { const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.name = `gun ${id} ${tier} ${name}`; t.userData.keep = true; t.needsUpdate = true; return t; };
  return { id, tier, geos, bones: H.bones, skin: bakedSkin(key(id, tier), tex(A, true, 'colour'), tex(B, false, 'slopes'), H.perUV) };
}
// a picture as its dots, stretched to w x h
async function dots(bytes, w, h) {
  const im = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); im.close && im.close(); return g.getImageData(0, 0, w, h).data;
}
// its shape: every number's the step from the last (pack.py put)
function shape(M, H, raw, at) {
  const n = M.nv, get = (m) => { const o = new Int32Array(m); let v = 0; for (let i = 0; i < m; i++) { const z = raw[at + i] | raw[at + m + i] << 8; v = (v + (z & 1 ? -((z + 1) >> 1) : z >> 1)) & 0xffff; o[i] = v; } at += m * 2; return o; };
  const c = []; for (let k = 0; k < 8; k++) c.push(get(n)); const t = get(M.nt * 3), P = new Float32Array(n * 3), N = new Int16Array(n * 4), U = new Uint16Array(n * 2), I = n > 65535 ? new Uint32Array(M.nt * 3) : new Uint16Array(M.nt * 3), s = (v) => v > 32767 ? v - 65536 : v;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = H.lo[k] + c[k][i] / 65535 * (H.hi[k] - H.lo[k]); N[i * 4 + k] = Math.max(-32767, Math.min(32767, Math.round(s(c[3 + k][i]) / 1023 * 32767))); } U[i * 2] = c[6][i]; U[i * 2 + 1] = c[7][i]; }
  let top = 0; for (let i = 0; i < t.length; i++) { const v = top - s(t[i]); I[i] = v; if (v === top) top++; }
  const C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4); let v = 0;
  for (const [m, bone, r, mt, ao, ty, cr, cg, cb] of M.runs) for (const e = v + m; v < e; v++) { C.set([cr, cg, cb, 255], v * 4); S.set([r, mt, ao, ty], v * 4); SI[v * 4] = bone; SW[v * 4] = 255; }
  const g = new THREE.BufferGeometry(), put = (k, a, z, nz) => g.setAttribute(k, new THREE.BufferAttribute(a, z, nz)); put('position', P, 3); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N, 4), 3, 0, true)); put('wuv', U, 2, true); put('surf', S, 4, true); g.setAttribute('color', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(C, 4), 3, 0, true)); if (M.part === 'body') { put('skinIndex', SI, 4); put('skinWeight', SW, 4, true); }
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.baked = true; return { geo: g, at };
}

// the body as a mesh whose small parts move (the trigger, the catches, the bolt behind the port, its cover): one draw, a bone each.
// Returns the mesh and its bones by name; a bone rests at the point it turns about
export function bakedBody(pk, geo, mat) {
  const ms = new THREE.SkinnedMesh(geo, mat), by = {}, list = [], inv = []; for (const b of pk.bones) { const o = new THREE.Bone(); o.name = 'bone_' + b.name; by[b.name] = o; list.push(o); inv.push(new THREE.Matrix4().makeTranslation(-b.at[0], -b.at[1], -b.at[2])); }
  for (const b of pk.bones) { const on = b.on ? pk.bones.find(x => x.name === b.on) : null, o = by[b.name]; o.position.set(b.at[0] - (on ? on.at[0] : 0), b.at[1] - (on ? on.at[1] : 0), b.at[2] - (on ? on.at[2] : 0)); o.userData.rest = o.position.clone(); (on ? by[b.on] : ms).add(o); }
  ms.bind(new THREE.Skeleton(list, inv), new THREE.Matrix4()); ms.boundingBox = geo.boundingBox.clone(); ms.boundingSphere = geo.boundingSphere.clone(); ms.boundingSphere.radius += 0.08;
  ms.addEventListener('removed', () => ms.skeleton.dispose()); return { mesh: ms, bones: by };      // (its little table of places goes with it; made again if it's put back)
}
