// Memory given back NOW, not whenever the browser gets round to it (memory.js uses these when a game ends). Nothing in here knows
// about the game, so it's tested on a plain page, in every browser: tests/letgo.test.mjs (BROWSER=webkit is the iPhone's).
//
// 1. letGo(...): a big list of numbers, a picture or a canvas that nothing uses any more: emptied there and then. (Only ever
//    something nobody else has: a list let go of is empty for everyone who held it.) Returns how many bytes went.
// LENT: a list several things hold at once (js/handmesh.js bodyCopy: every body of a model reads the one list of its bone weights,
// normals and triangles). Never let go of by any one of them: it goes with the last thing that holds it
const LENT = new WeakSet();
export const lend = (arr) => { LENT.add(arr.buffer); return arr; };
export const isLent = (arr) => !!(arr && LENT.has(arr.buffer || arr));
const isBuf = (x) => typeof ArrayBuffer !== 'undefined' && x instanceof ArrayBuffer;
let PORT = null;
export function letGo(...things) {
  let n = 0;
  for (const x of things.flat()) { if (!x) continue;
    try {
      if (typeof ImageBitmap !== 'undefined' && x instanceof ImageBitmap) { n += x.width * x.height * 4; x.close(); continue; }
      if ((typeof HTMLCanvasElement !== 'undefined' && x instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && x instanceof OffscreenCanvas)) { n += x.width * x.height * 4; x.width = x.height = 0; continue; }
      const b = isBuf(x) ? x : ArrayBuffer.isView(x) ? x.buffer : null; if (!isBuf(b) || !b.byteLength || LENT.has(b)) continue;
      const was = b.byteLength;
      if (typeof b.transfer === 'function') b.transfer(0);
      else { if (!PORT) { const c = new MessageChannel(); c.port2.close(); PORT = c.port1; } PORT.postMessage(null, [b]); }      // (an older iPhone (before iOS 17.4): posted to a door with nobody behind it)
      if (!b.byteLength) n += was;
    } catch (e) { /* the browser has it whenever it next sweeps, as before */ } }
  return n;
}

// REMADE WHEN ASKED FOR: a list worked out from others that are staying (a body's belly swell: js/ragdoll.js), and that nobody needs once
// it's on the chip but an emote now and then. attr: a three.js list with its numbers in; make: works the same numbers out again. Once
// it's been sent, and nobody's asked for it for `ms`, it's dropped (dropped, not emptied: whoever's still reading it has it till they're
// done), and the next to ask gets it made again
export function remade(attr, make, ms = 4000) {
  let kept = attr.array, sent = false, asked = false, own = false, timer = 0;
  const tidy = () => { timer = 0; if (own) return; if (asked) { asked = false; timer = setTimeout(tidy, ms); } else kept = null; }, soon = () => { if (sent && !timer && !own) timer = setTimeout(tidy, ms); };
  Object.defineProperty(attr, 'array', { configurable: true, enumerable: true, get() { asked = true; if (!kept) { kept = make(); soon(); } return kept; }, set(v) { kept = v; own = true; } });      // (set: somebody's put their own in: theirs stays)
  attr.held = () => !!kept; const up = attr.onUploadCallback; attr.onUploadCallback = function () { up.call(this); sent = true; asked = false; soon(); }; return attr;
}

// READ OUT OF ANOTHER: a list that's the start of a longer one over again, bar a few places (a loaded model's own points, and the finished
// body made from them with better hands on: js/ragdoll.js loadModel). attr: a three.js list that nobody writes in; kept: the longer one's numbers, there
// as long as attr is and never let go of (lend). attr's own numbers are dropped and only the places that differ are noted; whoever asks for them, or for a
// copy, gets them put together again there and then, the same to the bit. (A hair out nearly everywhere, as a normal made length one a second time is:
// a byte each says by how much.) More than a third of it different, or another sort of number: left as it is. Returns how many bytes that saved. readFromSteps: a slice at a time (a big body's
// lists are 20ms of a phone's time in one go), and nothing's changed till the last
export function readFrom(attr, kept) { const it = readFromSteps(attr, kept); for (let r = it.next(); ; r = it.next()) if (r.done) return r.value; }
export function* readFromSteps(attr, kept) {
  const BIT = 16384;
  const was = attr && attr.array, size = was && was.byteLength;
  if (!size || !kept || attr.isInterleavedBufferAttribute || was.constructor !== kept.constructor || was.buffer === kept.buffer || kept.length < was.length || size % 4 || was.byteOffset % 4 || kept.byteOffset % 4 || typeof WeakRef === 'undefined') return 0;
  const n = was.length, words = size / 4, A = new Uint32Array(was.buffer, was.byteOffset, words), B = new Uint32Array(kept.buffer, kept.byteOffset, words); let d = 0, far = 0;
  for (let i = 0; i < words; i++) { if (i % BIT === 0) yield; const e = A[i] - B[i]; if (e) { d++; if (e > 127 || e < -127) far++; } }
  const hair = d > words / 8 && far * 8 + words < d * 8 ? new Int8Array(words) : null, m = hair ? far : d; if (m > words / 3) return 0;
  const at = new Uint32Array(m), own = new Uint32Array(m); let q = 0; for (let i = 0; i < words; i++) { if (i % BIT === 0) yield; const e = A[i] - B[i]; if (!e) continue; if (hair && e <= 127 && e >= -127) hair[i] = e; else { at[q] = i; own[q++] = A[i]; } }
  const make = () => { const out = kept.slice(0, n), w = new Uint32Array(out.buffer, out.byteOffset, words); if (hair) for (let i = 0; i < words; i++) w[i] += hair[i]; for (let i = 0; i < m; i++) w[at[i]] = own[i]; return out; };
  if (attr.array !== was) return 0;      // (somebody's put their own in meanwhile)
  let last = null; const put = (v) => Object.defineProperty(attr, 'array', { configurable: true, enumerable: true, writable: true, value: v });      // (somebody's put their own in: theirs stays, and is what's copied)
  Object.defineProperty(attr, 'array', { configurable: true, enumerable: true, get() { let x = last && last.deref(); if (!x || !x.length) { x = make(); last = new WeakRef(x); } return x; }, set(v) { delete attr.clone; put(v); } });
  attr.clone = function () { const b = new this.constructor(make(), this.itemSize, this.normalized); b.name = this.name; b.usage = this.usage; b.gpuType = this.gpuType; return b; };      // (made once and theirs: not made, then copied)
  return size - at.byteLength * 2 - (hair ? words : 0);
}

// 2. sweepNow(old): the browser asked to sweep up, until everything in old (WeakRefs) has been. A backup: what matters is let
//    go of by hand. A page can't order a sweep, but every browser does one once it's been asked for enough memory, so it's
//    asked for some, a piece at a time, and it's all dropped again. ON A PHONE THAT'S NEARLY FULL this has to be safe, so:
//      a piece is 8MB and nothing's ever written in it. Chrome hands one out as a promise: no real memory behind it till it's
//      written in (measured: 256MB of them held, and the page's own memory went from 15MB to 16). It has to hold on to them for a
//      moment (one that's dropped at once goes in a quick little sweep, and the big one never comes: that's how it was first,
//      and with a whole game's heap behind it nothing went), never more than `most` at once (each lot let go of by hand before the next: left for the browser, 2.8GB of them were counted at once, 2026-12-23). All 64 in one go gets the big sweep
//      there and then (a pause: behind a loading screen only); a few at a time gets it done in the gaps (each: 8);
//      Safari may clear a piece as it hands it over, which is real memory for a moment: there each is let go of (letGo)
//      before the next is asked for, so there's never more than the one. (It counts what it's been asked for, not
//      what's still there, so it still sweeps: tests/letgo on WebKit);
//      it stops the moment the old things have gone, or at `ms`, or when stop() says so, or if a piece can't be had.
//    Returns how many rounds it took (0: already gone), or -1 if they hadn't gone.
export const PIECE = 8 * 1048576, SAFARI = typeof navigator !== 'undefined' && /^Apple/.test(navigator.vendor || '');
export async function sweepNow(old, { ms = 1500, each = SAFARI ? 4 : 64, most = 64, drop = SAFARI, nap = 8, stop = () => false } = {}) {
  const rest = (t) => new Promise(r => setTimeout(r, t)), t0 = performance.now(); let held = [], no = false;
  // (told when each has gone (FinalizationRegistry), never asked: a sweep's done a bit at a time, and asking a WeakRef in the middle of one counts
  // as using what it points at, so it's kept till the next. Asked every round, as it was first, the old game stayed 7 seconds and
  // a dozen sweeps, 2026-12-22)
  await rest(0); let left = 0; if (typeof FinalizationRegistry === 'undefined') return -1; const told = new FinalizationRegistry(() => { left--; });
  (() => { for (const w of old) { const x = w && w.deref(); if (x) { left++; told.register(x, 0); } } })();
  const gone = () => left <= 0; if (gone()) return 0;
  for (let i = 1; performance.now() - t0 < ms && !stop(); i++) {
    await rest(0);
    try { if (held.length >= most) { letGo(held); held = []; } for (let k = 0; k < each; k++) { const b = new ArrayBuffer(PIECE); if (drop) letGo(b); else held.push(b); } } catch (e) { no = true; }      // (none to be had: it'll have swept up before it said so)
    await rest(nap); if (gone()) { letGo(held); return i; } if (no) break; }
  letGo(held); return -1;
}
