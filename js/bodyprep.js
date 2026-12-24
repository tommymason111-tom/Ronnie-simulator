// EACH PERSON'S HANDS AS MEASURED, WORKED OUT BEFOREHAND. js/handrig.js analyseHands finds every finger, joint and crease in a model's skin: a quarter of a second
// a person on a quick phone and a second to a second and a half on a slow one, all in one piece, always with the same answer. tools/hands/prep.mjs works it out once
// for every model and keeps it next to it (assets/squad/<name>_rig.prep); Search & Destroy, where everybody's body is wanted at the start, fetches the ones it's about to need
// (snd.js prepAhead) and rig.js bindDigits takes them from there, to the last bit. Nothing ever waits for one.
// NEVER A STALE ONE: the file says what skin it was made from (signOf). Another one, or no file, or one that isn't here yet, and the hands are
// measured as they always were. tests/lint.test.mjs fails when a model or handrig.js has changed since the files were made; tests/bodyprep.test.mjs has every
// person's body both ways, the same. (off with sessionStorage rs_prep = '0')
// File: 'RSP1', the header's length (u32), the header (JSON), then its arrays one after another; gzipped.
export const PREP_FMT = 4;      // data: { sign, hands }
const KINDS = { Int32Array, Int16Array, Uint32Array, Uint16Array, Uint8Array, Float32Array, Float64Array }, ODD = { '-0': -0, Infinity, '-Infinity': -Infinity, NaN }, pad = (n) => (n + 7) & ~7;
let VER = ''; try { VER = new URL(import.meta.url).search; } catch (e) {}      // (?v=<game version>: tools/stamp.py)

// any plain tree of numbers, words and typed arrays <-> bytes, exactly (JSON keeps every double; -0 and the odd ones spelt out)
export function packPrep(data) {
  const arrays = [], head = JSON.stringify({ fmt: PREP_FMT, data }, (k, v) => {
    if (typeof v === 'number' && (Object.is(v, -0) || !Number.isFinite(v))) return { $n: Object.is(v, -0) ? '-0' : String(v) };
    if (ArrayBuffer.isView(v)) { arrays.push(v); return { $a: arrays.length - 1, k: v.constructor.name, n: v.length }; } return v; });
  const H = new TextEncoder().encode(head); let size = pad(8 + H.length); for (const v of arrays) size = pad(size + v.byteLength);
  const out = new Uint8Array(size); out.set([82, 83, 80, 49]); new DataView(out.buffer).setUint32(4, H.length, true); out.set(H, 8);
  let at = pad(8 + H.length); for (const v of arrays) { out.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), at); at = pad(at + v.byteLength); }
  return out;
}
export function readPrep(bytes) {
  if (!(bytes[0] === 82 && bytes[1] === 83 && bytes[2] === 80 && bytes[3] === 49)) return null;
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true), at = []; let p = pad(8 + n);
  const h = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n)), (k, v) => { if (v && typeof v === 'object') { if ('$n' in v) return ODD[v.$n]; if ('$a' in v) at[v.$a] = v; } return v; });
  if (h.fmt !== PREP_FMT) return null;
  // (in the order they were packed: each one's place follows from the ones before)
  const arr = at.map((v) => { const T = KINDS[v.k], len = v.n * T.BYTES_PER_ELEMENT, a = new T(bytes.slice(p, p + len).buffer); p = pad(p + len); return a; });
  const fill = (o) => { for (const k in o) { const v = o[k]; if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) { if ('$a' in v) o[k] = arr[v.$a]; else fill(v); } } }; fill(h);
  return h.data;
}
// exactly the same, all the way down?
export function same(a, b) {
  if (Object.is(a, b)) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || a.constructor !== b.constructor || a instanceof Map || a instanceof Set) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined); return ka.length === kb.length && ka.every(k => same(a[k], b[k]));
}

// IS IT FOR THIS SKIN? How much of everything there is, every bone's and joint's place, and forty of each kind of its numbers, near enough the same. (Not every number to the
// last bit: another browser's sines and roots can differ in the last place, and an iPhone would then have measured them all again)
const LOOKS = 40, NEAR = 5e-4;
export function signOf(M, over) {
  const v = [], n = [], nums = (x) => { if (typeof x === 'number') v.push(x); else if (x && typeof x === 'object') for (const k in x) nums(x[k]); };
  for (const k of ['pos', 'idx', 'si', 'sw']) { const A = M[k]; n.push(A.length); for (let i = 0; i < LOOKS; i++) v.push(A[Math.floor((i + 0.5) * A.length / LOOKS)] || 0); }
  nums(M.heads); nums(M.joints); return { k: JSON.stringify([n, M.names, M.who || '', over || {}, v.length]), v: v.map(x => Math.round(x * 1e5) / 1e5) };
}
export const signed = (a, b) => !!a && !!b && a.k === b.k && a.v.length === b.v.length && a.v.every((x, i) => Math.abs(x - b.v[i]) <= NEAR);

// (handrig.js's own test switches: with any of them on, it's measured here)
const SWITCHES = ['rs_thumbband', 'rs_thax', 'rs_jointband', 'rs_farcut', 'rs_palmface', 'rs_thenar', 'rs_own', 'rs_ownrig', 'rs_handsmooth'];
const off = () => { try { return !!globalThis.__PREP_BUILD || !!globalThis.HR_DBG || sessionStorage.getItem('rs_prep') === '0' || SWITCHES.some(k => sessionStorage.getItem(k) != null); } catch (e) { return false; } };
const here = new Map(), asked = new Set(), known = new Set(), whoOf = (url) => (/([^/]+)_rig\.glb(\?|$)/.exec(url) || [])[1];      // (here: what's come, till it's used; known: whose hands this page has already, rig.js HANDS)
// the files of the people about to be needed, one after another in that order, each asked for once (hold: waited for before one's read: js/breath.js after)
export async function prepAhead(urls, hold) {
  if (typeof DecompressionStream === 'undefined' || off()) return;
  for (const url of urls) { const who = whoOf(url); if (!who || asked.has(who) || known.has(who)) continue; asked.add(who);
    try { const res = await fetch(url.split('?')[0].replace(/\.glb$/, '.prep') + VER); if (!res.ok) continue;
      const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); if (hold) await hold(); const d = readPrep(new Uint8Array(b)); if (d && !known.has(who)) here.set(who, d); } catch (e) {} }
}
export const prepStats = { used: 0, made: 0, ms: 0, known };      // (hands read from a file, measured here, and how long both took)
// the hands of this skin: from the file if it's for it, else measured now (rig.js bindDigits)
export function handsOf(M, over, measure) {
  const t0 = performance.now(), B = globalThis.__PREP_BUILD, prep = here.get(M.who), sign = prep || B ? signOf(M, over) : null; if (M.who) { known.add(M.who); here.delete(M.who); asked.delete(M.who); }
  if (prep) { if (signed(prep.sign, sign)) { prepStats.used++; prepStats.ms += performance.now() - t0; return prep.hands; } console.warn('bodyprep: the file\'s hands are not for this skin, measured here (node tools/hands/prep.mjs): ' + M.who); }
  const A = measure(M, over), ms = performance.now() - t0; prepStats.made++; prepStats.ms += ms;
  if (B && A.L && A.R) { const bytes = packPrep({ sign, hands: A }); B[M.who] = { bytes, ms: Math.round(ms), same: same((readPrep(bytes) || {}).hands, A) }; }      // (tools/hands/prep.mjs is making the files. As they are now: the body goes on to add things of its own)
  return A;
}
