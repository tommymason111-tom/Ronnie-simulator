// ROCKET LEAGUE: the shapes made ahead (tools/salad/solid.mjs File), read back: a short list of what's in it, then every mesh squeezed by meshopt. The bowl
// (js/levels/bowl.js) and the cars (cars.js) both use it
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array };
const picture = (b) => typeof createImageBitmap === 'function' ? createImageBitmap(b).catch(() => tag(b)) : tag(b);
const tag = (b) => new Promise((r, x) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); r(i); }; i.onerror = x; i.src = URL.createObjectURL(b); });
// ASKED FOR AND NOT A WORD BACK (a phone that's gone from the wifi to 5G): nothing of it in 3 seconds, and it's asked for again beside that one, and once more after 9; whichever's here first is it, and the others are
// dropped. (One that's coming slowly is left to come: it's the silence that counts. It waited for the first one for good: DYLAN'S DINGERS stayed shut, tests/dingersopen.test.mjs)
const HUSH = [3000, 9000]; export const fetched = (url, as = 'arraybuffer') => new Promise((yes, no) => {
  const L = new Set(); let beat = performance.now(), n = 0, t = 0; const end = (f, v) => { clearInterval(t); for (const x of L) { x.onload = x.onerror = x.onabort = null; x.abort(); } L.clear(); f(v); }, fail = (x, e) => { L.delete(x); if (!L.size) end(no, e); };
  const ask = () => { const x = new XMLHttpRequest(); L.add(x); x.open('GET', url); x.responseType = as; x.onprogress = () => { beat = performance.now(); }; x.onload = () => { if (x.status >= 400 || !x.response) fail(x, new Error(x.status)); else { const v = x.response; L.delete(x); end(yes, v); } }; x.onerror = x.onabort = () => fail(x, new Error('no answer')); x.send(); };
  t = setInterval(() => { if (n < HUSH.length && performance.now() - beat > HUSH[n]) { n++; beat = performance.now(); ask(); } }, 250); ask(); });
// (one that came zipped, as the arenas do: 300 KB less each to fetch, and the same to the last byte once it's open. Done off to one side by the browser; an old one that can't uses three's own)
const unzip = async (b) => { const u = new Uint8Array(b, 0, 2); if (u[0] !== 0x1f || u[1] !== 0x8b) return b; if (typeof DecompressionStream !== 'undefined') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); const { gunzipSync } = await import('three/addons/libs/fflate.module.js'), r = gunzipSync(new Uint8Array(b)); return r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength); };
// a file from assets/salad: a .webp's a picture, anything else its bytes. Three goes at it
export const load = (f, v, n = 0) => fetched('./assets/salad/' + f + '?v=' + v, f.endsWith('.webp') ? 'blob' : 'arraybuffer').then(b => (f.endsWith('.webp') ? picture(b) : unzip(b)), e => { throw new Error('salad: ' + f + ' ' + e.message); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, v, n + 1)); });
export const ready = () => MeshoptDecoder.ready;
export { picture };
// what's in it: { ...the list, at: where the meshes start }
export function open(buf) { const n = new Uint32Array(buf, 0, 2)[1]; return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at: 8 + n, buf }; }
// some bytes of it by where they are: [from, how many]
export const bytes = (h, [o, n]) => new Uint8Array(h.buf, h.at + o, n);
// one of its meshes, for the chip: positions are in steps, 1 / the scale it gives back
export function geometry(h, name) {
  const d = h.meshes[name], g = new THREE.BufferGeometry(), I = new Uint8Array((d.i[0] + (d.f ? d.f[0] : 0)) * 2), m = d.i[0]; MeshoptDecoder.decodeIndexBuffer(I.subarray(0, m * 2), m, 2, bytes(h, [d.i[1], d.i[2]])); if (d.f) { /* (from far off: tools/salad/far.mjs) */ MeshoptDecoder.decodeIndexBuffer(I.subarray(m * 2), d.f[0], 2, bytes(h, [d.f[1], d.f[2]])); g.userData.far = [m, d.f[0]]; g.setDrawRange(0, m); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(I.buffer), 1));
  for (const [k, [t, c, nm, o, l]] of Object.entries(d.a)) { const st = T[t].BYTES_PER_ELEMENT * c, V = new Uint8Array(d.n * st); MeshoptDecoder.decodeVertexBuffer(V, d.n, st, bytes(h, [o, l])); g.setAttribute(k, new THREE.BufferAttribute(new T[t](V.buffer), c, !!nm)); }
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.lo).multiplyScalar(d.s), new THREE.Vector3(...d.hi).multiplyScalar(d.s)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); return [g, 1 / d.s];
}
