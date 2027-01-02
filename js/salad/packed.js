// ROCKET LEAGUE: the shapes made ahead (tools/salad/solid.mjs File), read back: a short list of what's in it, then every mesh squeezed by meshopt. The bowl
// (js/levels/bowl.js) and the cars (cars.js) both use it
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, i8: Int8Array };
const picture = (b) => typeof createImageBitmap === 'function' ? createImageBitmap(b).catch(() => tag(b)) : tag(b);
const tag = (b) => new Promise((r, x) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); r(i); }; i.onerror = x; i.src = URL.createObjectURL(b); });
// a file from assets/salad: a .webp's a picture, anything else its bytes. Three goes at it
export const load = (f, v, n = 0) => fetch('./assets/salad/' + f + '?v=' + v).then(r => { if (!r.ok) throw new Error('salad: ' + f + ' ' + r.status); return f.endsWith('.webp') ? r.blob().then(picture) : r.arrayBuffer(); }).catch(e => { if (n > 2) throw e; return new Promise(r => setTimeout(r, 400 * (n + 1))).then(() => load(f, v, n + 1)); });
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
