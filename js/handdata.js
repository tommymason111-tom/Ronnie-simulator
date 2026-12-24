// EACH CHARACTER'S FINISHED HANDS, MADE BEFOREHAND (hands rework stage 1, 2026-12-13). js/handmesh.js makes every body
// model's hands fine enough to bend (fingers parted, remade round, split finer, weights spread): about a quarter to
// three quarters of a second per character on the main thread as the squad loads. tools/hands/build.mjs runs exactly
// that in a browser once, beforehand, and keeps the result next to the model (assets/squad/<model>.hands): the points
// it changed and added and the triangles it made, against the model's own skin as the game has it at that moment. The
// game fetches it with the model (ragdoll.js fetchModel) and puts the hands together from it (no quality lost: the same
// skin, bit for bit). Anything that doesn't match (another model, the hands' bones found differently, an old file) and
// the game makes them itself as before (handmesh.js handMesh), so a stale file only ever costs time.
// File: 'RSH1', a JSON header's length (u32), the header, then the arrays (each 4-byte aligned, packed below), gzipped.
export const HANDS_FMT = 2;

// (a 32-bit FNV-1a hash of a string)
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const r3 = (x) => Math.round(x * 1000);      // (to a millimetre: the same on every browser's maths)
// What the finished hands were made from: the model's skin (its size and a sample of its points) and each hand's digits as
// handrig.js / rig.js found them (their bones, their skin's points, the hand's frame and each finger's line)
export function handsPrint(geo, digits, rebuild) {
  const P = geo.attributes.position, n = P.count, parts = [n, geo.index ? geo.index.count : 0, JSON.stringify(rebuild || null)];
  for (let i = 0; i < n; i += 211) parts.push(r3(P.getX(i)), r3(P.getY(i)), r3(P.getZ(i)));
  for (const k of Object.keys(digits).sort()) { const h = digits[k].h, f = h.frame; let sk = 0; for (const v of h.skin) sk = (sk + v * 31) >>> 0;
    parts.push(k, h.skin.length, sk, JSON.stringify(h.roles), ...f.wrist.map(r3), ...f.along.map(r3), ...f.palm.map(r3), r3(f.HL));
    for (const fn of Object.keys(h.fingers || {}).sort()) { const F = h.fingers[fn]; if (F) parts.push(fn, r3(F.L), ...F.d.map(r3), ...F.mcp.map(r3)); } }
  return fnv(parts.join(','));
}

// (lossless packing that gzip does far better on: each array's bytes laid out a byte plane at a time (all the first bytes,
// then all the second...), triangle corners as the difference from the one before, bone numbers in a byte when they fit)
function shuffle(a) { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), e = a.BYTES_PER_ELEMENT, n = a.length, o = new Uint8Array(b.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < e; k++) o[k * n + i] = b[i * e + k]; return o; }
function unshuffle(u, Ctor, n) { const e = Ctor.BYTES_PER_ELEMENT, a = new Ctor(n), b = new Uint8Array(a.buffer);
  for (let i = 0; i < n; i++) for (let k = 0; k < e; k++) b[i * e + k] = u[k * n + i]; return a; }
const delta = (a) => { const o = new Int32Array(a.length); let p = 0; for (let i = 0; i < a.length; i++) { o[i] = a[i] - p; p = a[i]; } return o; };
const undelta = (a) => { const o = new Uint32Array(a.length); let p = 0; for (let i = 0; i < a.length; i++) { p += a[i]; o[i] = p; } return o; };
const TYPES = { Float32Array, Uint16Array, Uint32Array, Uint8Array, Int16Array, Int8Array, Int32Array };
// The finished geometry g against the one it was made from (geo): bytes (not yet gzipped)
export function packHands(geo, g, print, extra = {}) {
  const n0 = geo.attributes.position.count, n = g.attributes.position.count, names = Object.keys(g.attributes).sort();
  if (names.some(k => !geo.attributes[k] || g.attributes[k].itemSize !== geo.attributes[k].itemSize)) throw new Error('packHands: attributes differ');
  // (the old points that changed: any attribute, any component)
  const changed = [];
  for (let v = 0; v < n0; v++) { let d = false; for (const k of names) { const A = g.attributes[k], B = geo.attributes[k], s = A.itemSize;
    for (let c = 0; c < s && !d; c++) if (A.array[v * s + c] !== B.array[v * s + c]) d = true; if (d) break; } if (d) changed.push(v); }
  // (the old triangles kept as they were, and the rest)
  const I0 = geo.index.array, I = g.index.array, t0 = I0.length / 3, key = (a, b, c) => a + ',' + b + ',' + c, old = new Map();
  for (let t = 0; t < t0; t++) old.set(key(I0[t * 3], I0[t * 3 + 1], I0[t * 3 + 2]), t);
  const keep = new Uint8Array(Math.ceil(t0 / 8)), extraT = [];
  for (let t = 0; t < I.length / 3; t++) { const o = old.get(key(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]));
    if (o != null && !(keep[o >> 3] & (1 << (o & 7)))) keep[o >> 3] |= 1 << (o & 7); else extraT.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); }
  const arrays = [shuffle(delta(changed)), keep, shuffle(delta(extraT))], attrs = [];
  for (const k of names) { const A = g.attributes[k], s = A.itemSize, Ctor = A.array.constructor, out = new Ctor((changed.length + n - n0) * s);
    changed.forEach((v, q) => { for (let c = 0; c < s; c++) out[q * s + c] = A.array[v * s + c]; });
    out.set(A.array.subarray(n0 * s, n * s), changed.length * s);
    const u8 = Ctor !== Uint8Array && out.every(x => Number.isInteger(x) && x >= 0 && x < 256);      // (bone numbers: a byte each, the same numbers)
    attrs.push({ k, s, t: Ctor.name, nz: !!A.normalized, u8 }); arrays.push(u8 ? Uint8Array.from(out) : shuffle(out)); }
  const head = JSON.stringify({ fmt: HANDS_FMT, print, n0, n, t0, changed: changed.length, extraT: extraT.length, attrs, ...extra });
  const hb = new TextEncoder().encode(head), al = (x) => (x + 3) & ~3;
  let size = 8 + al(hb.length); for (const a of arrays) size += al(a.byteLength);
  const buf = new Uint8Array(size), dv = new DataView(buf.buffer); buf.set([82, 83, 72, 49]); dv.setUint32(4, hb.length, true); buf.set(hb, 8);
  let o = 8 + al(hb.length); for (const a of arrays) { buf.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o); o += al(a.byteLength); }
  return buf;
}
// The bytes (unzipped) read back: { head, changed, keep, extraT, attrs: { name: { s, arr, nz } } }, or null
export function readHands(bytes) {
  const u = new Uint8Array(bytes); if (u.length < 8 || u[0] !== 82 || u[1] !== 83 || u[2] !== 72 || u[3] !== 49) return null;
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), hl = dv.getUint32(4, true), al = (x) => (x + 3) & ~3;
  const head = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + hl))); if (head.fmt !== HANDS_FMT) return null;
  let o = 8 + al(hl); const take = (Ctor, count) => { const bpe = Ctor.BYTES_PER_ELEMENT, a = new Ctor(count); new Uint8Array(a.buffer).set(u.subarray(o, o + count * bpe)); o += al(count * bpe); return a; };
  const shuf = (Ctor, count) => unshuffle(take(Uint8Array, count * Ctor.BYTES_PER_ELEMENT), Ctor, count);
  const changed = undelta(shuf(Int32Array, head.changed)), keep = take(Uint8Array, Math.ceil(head.t0 / 8)), extraT = undelta(shuf(Int32Array, head.extraT)), attrs = {};
  for (const A of head.attrs) { const Ctor = TYPES[A.t], cnt = (head.changed + head.n - head.n0) * A.s; attrs[A.k] = { s: A.s, nz: A.nz, arr: A.u8 ? Ctor.from(take(Uint8Array, cnt)) : shuf(Ctor, cnt) }; }
  return { head, changed, keep, extraT, attrs };
}
// The finished geometry put together from the model's own (geo) and the file (read), or null if it isn't for this one
export function unpackHands(THREE, geo, rd, print) {
  if (!rd || rd.head.print !== print || rd.head.n0 !== geo.attributes.position.count || !geo.index || rd.head.t0 * 3 !== geo.index.count) return null;
  const { head, changed, keep, extraT, attrs } = rd, n0 = head.n0, n = head.n, g = new THREE.BufferGeometry();
  for (const k of Object.keys(attrs)) { const B = geo.attributes[k]; if (!B || B.itemSize !== attrs[k].s) return null; }
  for (const k of Object.keys(attrs)) { const B = geo.attributes[k], s = B.itemSize, src = attrs[k].arr, out = new src.constructor(n * s);
    out.set(B.array.subarray(0, n0 * s)); for (let q = 0; q < changed.length; q++) for (let c = 0; c < s; c++) out[changed[q] * s + c] = src[q * s + c];
    out.set(src.subarray(changed.length * s), n0 * s); g.setAttribute(k, new THREE.BufferAttribute(out, s, attrs[k].nz)); }
  const I0 = geo.index.array, idx = []; for (let t = 0; t < head.t0; t++) if (keep[t >> 3] & (1 << (t & 7))) idx.push(I0[t * 3], I0[t * 3 + 1], I0[t * 3 + 2]);
  const tot = idx.length + extraT.length, I = n > 65535 ? new Uint32Array(tot) : new Uint16Array(tot); I.set(idx); I.set(extraT, idx.length);
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
// gzip / gunzip with the browser's (or Node's) own streams
export async function gz(bytes, un) {
  const cs = un ? new DecompressionStream('gzip') : new CompressionStream('gzip');
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer());
}
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)
// A model's hands file, fetched with it: the bytes read back, or null (none, old, or this browser can't unzip)
// (hold: waited for before they're read, once they're here: js/breath.js after)
export async function fetchHands(url, hold) {
  try { if (typeof DecompressionStream === 'undefined' || !/_rig\.glb(\?|$)/.test(url)) return null;      // (made for the rigged models: assets/squad/hands.json)
    // (asked for as this game version's: the file is made again when the hand code changes, and a browser's old copy
    // could otherwise still fit the model and its digits (the check is on what it was made from, not how))
    const res = await fetch(url.split('?')[0].replace(/\.glb$/, '.hands') + (VER || ''));
    if (!res.ok) return null; const b = await res.arrayBuffer(); if (hold) await hold(); return readHands(await gz(new Uint8Array(b), true)); }
  catch (e) { return null; }
}
