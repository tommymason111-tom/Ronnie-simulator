// A MODEL'S PICTURES, KEPT AS THEY CAME (2026-12-22: iPhones closed the page at "loading: place", all at the pub with the whole squad). A skin unpacked
// is about 4MB, on the graphics chip or in ordinary memory, and everybody's model comes down for every game: about 60MB for the squad, right through
// the biggest step of the load. So a model's read without its pictures, and they're kept as the JPEGs they came as (about 0.6MB a person); ragdoll.js
// unpacks them when that person's made (behind the loading screen, once the place is up: fetchModel), and folds them away again before the next
// game's place is built (foldSkins). They're read by the same loader from a little file of their own, so they're the very same pictures.
// Off with sessionStorage rs_lazyskins = '0'. tests/lazyskins.test.mjs
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const off = () => { try { return sessionStorage.getItem('rs_lazyskins') === '0'; } catch (e) { return false; } };
const J = new TextEncoder(), GLB = 0x46546c67, JSON_ = 0x4e4f534a, BIN = 0x004e4942;
// the model's file -> a file of just its pictures and what they're for. null: not one of the squad's (one material, its pictures inside), so it's read whole
export function picsIn(data) {
  try { if (off() || globalThis.__HANDS2_KEEPTEX) return null; const D = new DataView(data); if (D.getUint32(0, true) !== GLB || D.getUint32(16, true) !== JSON_) return null;
    const n = D.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, n))), at = 28 + n;
    if (!j.images || !j.textures || !j.materials || j.materials.length !== 1 || j.extensionsRequired || (j.buffers || []).length !== 1 || !j.images.every(i => i.bufferView !== undefined) || D.getUint32(24 + n, true) !== BIN) return null;
    let len = 0; const views = [], images = j.images.map((i) => { const v = j.bufferViews[i.bufferView]; views.push({ v, to: len }); len += (v.byteLength + 3) & ~3; return { ...i, bufferView: views.length - 1 }; });
    const small = { asset: j.asset, buffers: [{ byteLength: len }], bufferViews: views.map(({ v, to }) => ({ buffer: 0, byteOffset: to, byteLength: v.byteLength })), images, textures: j.textures, materials: j.materials }; if (j.samplers) small.samplers = j.samplers;
    const t = J.encode(JSON.stringify(small)), tl = (t.length + 3) & ~3, out = new ArrayBuffer(28 + tl + len), O = new DataView(out), B = new Uint8Array(out);
    [GLB, 2, out.byteLength, tl, JSON_].forEach((x, i) => O.setUint32(i * 4, x, true)); B.fill(32, 20, 20 + tl); B.set(t, 20); O.setUint32(20 + tl, len, true); O.setUint32(24 + tl, BIN, true);
    for (const { v, to } of views) B.set(new Uint8Array(data, at + (v.byteOffset || 0), v.byteLength), 28 + tl + to);
    return out; } catch (e) { return null; }
}
// (the loader told to leave the pictures: an empty one stands in for each till the model's own are unpacked, set up as the loader sets its own up)
const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
export const without = (loader) => loader.register((parser) => ({ name: 'RS_pictures_later', loadTexture: (i) => { const t = new THREE.Texture(), j = parser.json, k = (j.samplers || [])[j.textures[i].sampler] || {}; t.flipY = false; t.wrapS = WRAP[k.wrapS] || THREE.RepeatWrapping; t.wrapT = WRAP[k.wrapT] || THREE.RepeatWrapping; return Promise.resolve(t); } }));
// that little file -> the model's material, its pictures unpacked at full size (off the page's thread wherever the browser has createImageBitmap: the loader's own way)
export const unpackPics = async (small) => { const g = await new GLTFLoader().parseAsync(small, ''), m = await g.parser.getDependency('material', 0); return m; };
