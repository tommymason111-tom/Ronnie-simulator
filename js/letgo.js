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
