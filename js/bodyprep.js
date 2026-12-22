// EACH BODY'S HANDS AND SKIN TONE, WORKED OUT BEFOREHAND (round 2 of the performance work, 2026-12-22; docs/perf/baseline.md). handrig.js
// analyseHands finds every finger, joint and crease in a model's skin: about a quarter of a second a person on the main
// thread, ~3.3 seconds of every load, with the same answer every time; and anatomy.js skinTone, another second. tools/hands/prep.mjs works it out once for every
// model and keeps it next to it (assets/squad/<model>.prep); rig.js bindDigits reads it back, to the last bit.
// NEVER A STALE ONE: the file says which model file it's for, and what its skin looks like (IS IT FOR THIS SKIN, below). Another model, and it isn't
// used: the game measures the hands itself as it always has, and says so in the console. A change to handrig.js itself:
// tests/lint.test.mjs fails until the files are made again.
// File: 'RSP1', the header's length (u32), the header (JSON), then its arrays one after another; gzipped.
import { pull } from './downloads.js';
export const PREP_FMT = 3;      // data: { model, hands: { sign, data }, tone: { sign, data }, holds: how those hands hold every food and prop (js/holdfits.js) }
const KINDS = { Int32Array, Int16Array, Uint32Array, Uint16Array, Uint8Array, Float32Array, Float64Array };

// two 32-bit hashes over everything in it (64 bits: no two skins the same by chance)
export function inputsPrint(M, over) {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  const eat = (u) => { for (let i = 0; i < u.length; i++) { a = Math.imul(a ^ u[i], 0x01000193); b = Math.imul(b ^ u[i], 0x85ebca6b); b ^= b >>> 13; } };
  for (const k of ['pos', 'idx', 'si', 'sw']) { const A = M[k], n = A.byteLength >> 2, words = A.byteOffset % 4 ? null : new Uint32Array(A.buffer, A.byteOffset, n);
    eat([A.length, A.BYTES_PER_ELEMENT]); if (words) eat(words); if (!words || A.byteLength % 4) eat(new Uint8Array(A.buffer, A.byteOffset, A.byteLength)); }
  const s = JSON.stringify([M.names, M.heads, M.joints, M.who || '', over || {}]), c = new Uint16Array(s.length); for (let i = 0; i < s.length; i++) c[i] = s.charCodeAt(i); eat(c);
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}
// any plain tree of numbers, words and typed arrays <-> bytes, exactly (JSON keeps every double; -0 and the odd ones spelt out)
const ODD = { '-0': -0, Infinity, '-Infinity': -Infinity, NaN };
export function packPrep(data) {
  const arrays = [], head = JSON.stringify({ fmt: PREP_FMT, data }, (k, v) => {
    if (typeof v === 'number' && (Object.is(v, -0) || !Number.isFinite(v))) return { $n: Object.is(v, -0) ? '-0' : String(v) };
    if (ArrayBuffer.isView(v)) { arrays.push(v); return { $a: arrays.length - 1, k: v.constructor.name, n: v.length }; } return v; });
  const H = new TextEncoder().encode(head), pad = (n) => (n + 7) & ~7; let size = pad(8 + H.length); for (const v of arrays) size = pad(size + v.byteLength);
  const out = new Uint8Array(size); out.set([82, 83, 80, 49]); new DataView(out.buffer).setUint32(4, H.length, true); out.set(H, 8);
  let at = pad(8 + H.length); for (const v of arrays) { out.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), at); at = pad(at + v.byteLength); }
  return out;
}
export function readPrep(bytes) {
  if (!(bytes[0] === 82 && bytes[1] === 83 && bytes[2] === 80 && bytes[3] === 49)) return null;
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true), pad = (x) => (x + 7) & ~7, at = []; let p = pad(8 + n);
  const h = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n)), (k, v) => { if (v && typeof v === 'object') { if ('$n' in v) return ODD[v.$n]; if ('$a' in v) { at[v.$a] = v; } } return v; });
  if (h.fmt !== PREP_FMT) return null;
  // (in the order they were packed: each one's place follows from the ones before)
  const arr = at.map((v) => { const T = KINDS[v.k], len = v.n * T.BYTES_PER_ELEMENT, a = new T(bytes.slice(p, p + len).buffer); p = pad(p + len); return a; });
  const fill = (o) => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) { if ('$a' in v) o[k] = arr[v.$a]; else fill(v); } } }; fill(h);
  return h;
}
// exactly the same, all the way down?
export function same(a, b) {
  if (Object.is(a, b)) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.constructor !== b.constructor) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined); return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
}

let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>)
// (handrig.js's own test switches: with any of them on, it's measured here)
const SWITCHES = ['rs_thumbband', 'rs_thax', 'rs_jointband', 'rs_farcut', 'rs_palmface', 'rs_thenar', 'rs_own', 'rs_ownrig', 'rs_handsmooth'];
const off = () => { try { return globalThis.__PREP_BUILD || globalThis.HR_DBG || sessionStorage.getItem('rs_prep') === '0' || SWITCHES.some(k => sessionStorage.getItem(k) != null); } catch (e) { return false; } };
export async function fetchPrep(url, first = false) {
  try { if (typeof DecompressionStream === 'undefined' || !/_rig\.glb(\?|$)/.test(url) || off()) return null;
    const zip = await pull(url.split('?')[0].replace(/\.glb$/, '.prep') + VER, { first });
    return readPrep(new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())); }
  catch (e) { return null; }
}
export const prepStats = { used: 0, made: 0, ms: 0, tones: 0, tonesMade: 0, toneMs: 0 };      // (hands and skin tones read from a file, worked out here, and how long that took)
const stale = (what, url) => console.warn(`bodyprep: the file's ${what} not for this skin, worked out here (node tools/hands/prep.mjs makes it again): ${url}`);
const building = (url) => { const B = globalThis.__PREP_BUILD; if (!B) return null; return B[url] || (B[url] = { ms: 0 }); };      // (tools/hands/prep.mjs is making the files)
// IS IT FOR THIS SKIN? The file says which model file it was made from (every byte of it), and that's checked as the model comes (prepFor). Then
// a look at the skin itself: how much of everything there is, and a few dozen of its numbers, near enough the same. Not every number to the
// last bit: another browser's sines and roots can differ in the last place (then an iPhone would have worked it all out again), and reading every
// one was most of what was left of the time. That what's in the files is exactly what the game works out is tests/bodyprep.test.mjs's job.
const LOOKS = 40, NEAR = 5e-4;
export function signOf(M, over) {
  const v = [], n = [], nums = (x) => { if (typeof x === 'number') v.push(x); else if (x && typeof x === 'object') for (const k in x) nums(x[k]); };
  for (const k of ['pos', 'idx', 'si', 'sw', 'uv', 'nrm']) { const A = M[k]; if (!A) { n.push(0); continue; } n.push(A.length); for (let i = 0; i < LOOKS; i++) v.push(A[Math.floor((i + 0.5) * A.length / LOOKS)] || 0); }
  nums(M.heads); nums(M.joints); return { k: JSON.stringify([n, M.names, M.who || '', over || {}, v.length]), v: v.map(x => Math.round(x * 1e5) / 1e5) };
}
export function signed(a, b) { return !!a && !!b && a.k === b.k && a.v.length === b.v.length && a.v.every((x, i) => Math.abs(x - b.v[i]) <= NEAR); }
// a model's file as it's come, if it's this very model's
export function prepFor(prep, print, url) {
  const B = building(url); if (B) B.model = print; if (!prep || off()) return null; if (prep.data.model === print) return prep; stale('hands are', url); return null; }
// the hands of this skin: from the file if it's for it, else measured now
export function handsOf(M, over, prep, measure, url) {
  const t0 = performance.now(), B = building(url), H = prep && prep.data.hands, sign = H || B ? signOf(M, over) : null;
  if (H) { if (signed(H.sign, sign)) { prepStats.used++; prepStats.ms += performance.now() - t0; return H.data; } stale('hands are', url); }
  const A = measure(M, over), ms = performance.now() - t0; prepStats.made++; prepStats.ms += ms;
  if (B && A.L && A.R) { B.hands = { sign, data: A }; B.ms += ms; }
  return A;
}
// one person's skin tone (anatomy.js skinTone): { T, w } (what to turn the arms' colour by, and each point's share), the
// same way: the file's if it's for this model and this skin, else worked out now
export function toneOf(M, prep, work, url) {
  const t0 = performance.now(), B = building(url), H = prep && prep.data.tone, sign = H || B ? signOf(M) : null;
  if (H) { if (signed(H.sign, sign)) { prepStats.tones++; prepStats.toneMs += performance.now() - t0; return H.data; } stale('skin tone is', url); }
  const A = work(), ms = performance.now() - t0; prepStats.tonesMade++; prepStats.toneMs += ms;
  if (B && A) { B.tone = { sign, data: A }; B.ms += ms; }
  return A;
}
// the whole of a model's file, as it came: another picture in it is another model
export function bytesPrint(buf) { return inputsPrint({ pos: new Uint8Array(buf), idx: NONE, si: NONE, sw: NONE }); }
const NONE = new Uint8Array(0);
