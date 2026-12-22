// Memory given back NOW, not whenever the browser gets round to it (memory.js uses these when a game ends). Nothing in here knows
// about the game, so it's tested on a plain page, in every browser: tests/letgo.test.mjs (BROWSER=webkit is the iPhone's).
//
// 1. letGo(...): a big list of numbers, a picture or a canvas that nothing uses any more: emptied there and then. (Only ever
//    something nobody else has: a list let go of is empty for everyone who held it.) Returns how many bytes went.
const isBuf = (x) => typeof ArrayBuffer !== 'undefined' && x instanceof ArrayBuffer;
let PORT = null;
export function letGo(...things) {
  let n = 0;
  for (const x of things.flat()) { if (!x) continue;
    try {
      if (typeof ImageBitmap !== 'undefined' && x instanceof ImageBitmap) { n += x.width * x.height * 4; x.close(); continue; }
      if ((typeof HTMLCanvasElement !== 'undefined' && x instanceof HTMLCanvasElement) || (typeof OffscreenCanvas !== 'undefined' && x instanceof OffscreenCanvas)) { n += x.width * x.height * 4; x.width = x.height = 0; continue; }
      const b = isBuf(x) ? x : ArrayBuffer.isView(x) ? x.buffer : null; if (!isBuf(b) || !b.byteLength) continue;
      const was = b.byteLength;
      if (typeof b.transfer === 'function') b.transfer(0);
      else { if (!PORT) { const c = new MessageChannel(); c.port2.close(); PORT = c.port1; } PORT.postMessage(null, [b]); }      // (an older iPhone (before iOS 17.4): posted to a door with nobody behind it)
      if (!b.byteLength) n += was;
    } catch (e) { /* the browser has it whenever it next sweeps, as before */ } }
  return n;
}

// 2. sweepNow(gone): the browser asked to sweep up, until gone() says the old things have been. A backup: what matters is let
//    go of by hand. A page can't order a sweep, but every browser does one when it's asked for enough memory, so it's
//    asked for some, a piece at a time, and it's dropped again. ON A PHONE THAT'S NEARLY FULL this has to be safe, so:
//      a piece is 8MB and nothing's ever written in it. Chrome hands out such a piece as a promise: no real memory behind it till
//      it's written in, so however many are waiting for the sweep they come to nothing;
//      Safari may clear a piece as it hands it over, which is real memory for a moment: there each is let go of (letGo)
//      before the next is asked for, so there's never more than the one. (It counts what it's been asked for, not
//      what's still there, so it still sweeps);
//      it stops the moment the old things have gone, and after `rounds` whatever happens; and if a piece can't be had, it stops.
//    Returns how many rounds it took (0: already gone), or -1 if they never went.
export const PIECE = 8 * 1048576, SAFARI = typeof navigator !== 'undefined' && /^Apple/.test(navigator.vendor || '');
export async function sweepNow(gone, { rounds = 40, each = 4, drop = SAFARI, nap = 8 } = {}) {
  const rest = (t) => new Promise(r => setTimeout(r, t));
  await rest(0); if (gone()) return 0;
  for (let i = 1; i <= rounds; i++) {
    await rest(0);      // (asking a WeakRef keeps what it points at till this turn ends, and the sweep may come in the very next line: so always a new turn between looking and asking)
    try { for (let k = 0; k < each; k++) { const b = new ArrayBuffer(PIECE); if (drop) letGo(b); } } catch (e) { return -1; }
    await rest(nap); if (gone()) return i; }
  return -1;
}
