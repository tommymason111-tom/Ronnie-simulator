// MEMORY GIVEN BACK NOW (js/letgo.js), on a plain page with no game in it, in whichever browser this is: BROWSER=webkit is the
// one that matters (an iPhone closes the page that uses too much). It says, out loud, whether old things really went:
//   lists      a big list of numbers is empty the moment it's let go of, both ways of doing it (new browsers' transfer, and
//              the older iPhones' message to nobody); a picture closed; a canvas with no size
//   sweep      an old world (60,000 things pointing at each other, 160MB of lists, a canvas, a 3D context's textures) dropped the way a
//              finished game is: gone after sweepNow, and how many rounds and how long it took. Three in a row
//   remade     a list that can be worked out again: kept till it's been sent to the chip, dropped a while after the last who asked, made again the
//              same for the next, never dropped under somebody using it, and never once somebody's put their own in
//   out of another  a list read out of a longer one it's the start of: the same to the bit, asked for or copied (a few places moved, a hair out
//              everywhere, a minus nought); one that's nothing like it left alone; somebody's own put in stays
//   held       an old world something still holds: sweepNow gives up, quickly, rather than going on for ever
// and for the log, not a pass or a fail: whether the browser would have swept by itself in 3 seconds, and the other way of asking
import { launch, newPage, checker, sleep, BROWSER } from './lib/game.mjs';

export default async function () {
  const C = checker('letgo'); process.env.NOWARM = process.env.NOWARM || '1'; const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: BROWSER !== 'firefox' });
    await p.route('**/plain.html', r => r.fulfill({ body: '<!doctype html><title>plain</title><p>nothing here', contentType: 'text/html' }));
    await p.goto('http://game.local/plain.html');
    const L = await p.evaluate(async () => {
      const { letGo } = await import('./js/letgo.js'), out = { transfer: typeof ArrayBuffer.prototype.transfer === 'function' };
      const a = new Float32Array(2e6).fill(1), v = new Uint16Array(a.buffer, 0, 10); out.n1 = letGo(a); out.a1 = a.length + v.length + a.buffer.byteLength; out.again = letGo(a);
      const t = ArrayBuffer.prototype.transfer; delete ArrayBuffer.prototype.transfer; const c = new Float32Array(2e6).fill(1); out.n2 = letGo(c); out.a2 = c.length + c.buffer.byteLength; if (t) ArrayBuffer.prototype.transfer = t;
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; cv.getContext('2d').fillRect(0, 0, 9, 9); let bm = null; try { bm = await createImageBitmap(cv); } catch (e) {}
      out.n3 = letGo([cv, bm]); out.cv = cv.width + cv.height; out.bm = bm ? bm.width : 0; out.none = letGo(null, undefined, [], {}); return out; });
    console.log(`  letgo ${BROWSER}: lists ${L.transfer ? 'by transfer' : '(no transfer in this one)'} ${(L.n1 / 1e6).toFixed(0)}MB left ${L.a1}; by message ${(L.n2 / 1e6).toFixed(0)}MB left ${L.a2}; canvas and picture left ${L.cv}, ${L.bm}`);
    C.ok(L.n1 === 8e6 && L.a1 === 0 && L.again === 0, `a list let go of is still there: ${JSON.stringify(L)}`);
    C.ok(L.n2 === 8e6 && L.a2 === 0, `a list let go of the older way is still there: ${JSON.stringify(L)}`);
    C.ok(L.n3 >= 512 * 512 * 4 && L.cv === 0 && L.bm === 0 && L.none === 0, `a canvas or a picture let go of is still there: ${JSON.stringify(L)}`);
    const Q = await p.evaluate(async () => { const { readFrom } = await import('./js/letgo.js'), T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'), big = Float32Array.from({ length: 90000 }, (_, i) => Math.sin(i * 1.7)), N = 60000, bad = [], saved = {};
      const same = (a, b) => { const x = new Uint32Array(a.buffer, a.byteOffset, a.length), y = new Uint32Array(b.buffer, b.byteOffset, b.length); return x.length === y.length && x.every((v, i) => v === y[i]); };
      for (const [what, f] of Object.entries({ same: () => {}, few: (o) => { for (let i = 0; i < N; i += 20) o[i] = i; }, hair: (o, w) => { for (let i = 0; i < N; i++) w[i] += i % 5 - 2; for (let i = 0; i < N; i += 30) o[i] = -0; }, all: (o) => o.fill(7) })) {
        const own = big.slice(0, N); f(own, new Uint32Array(own.buffer)); const at = new T.BufferAttribute(own.slice(), 3), was = at.array; saved[what] = readFrom(at, big); const c = at.clone(); if (!same(at.array, own) || !same(c.array, own) || c.array === at.array || c.count !== at.count || c.itemSize !== 3) bad.push(what); if ((at.array === was) !== (what === 'all')) bad.push(what + ' let go of'); }
      const at = new T.BufferAttribute(big.slice(0, N), 3); readFrom(at, big); at.array = new Float32Array(9); if (at.array.length !== 9 || at.clone().array.length !== 9) bad.push('their own put in'); return { bad, saved }; });
    console.log(`  letgo ${BROWSER}: read out of another ${JSON.stringify(Q.saved)}`); C.ok(!Q.bad.length, 'read out of another, not right: ' + Q.bad.join(', ')); C.ok(Q.saved.same === 240000 && Q.saved.few > 200000 && Q.saved.hair > 150000 && !Q.saved.all, 'read out of another, saved: ' + JSON.stringify(Q.saved));
    const M = await p.evaluate(async () => { const { remade } = await import('./js/letgo.js'), rest = (t) => new Promise(r => setTimeout(r, t)), out = {}; let made = 0;
      const make = () => { made++; return Float32Array.from({ length: 300 }, (_, i) => Math.sin(i)); }, at = { array: make(), count: 100, onUploadCallback() {} }; remade(at, make, 60); out.bytes = at.array.length;
      await rest(250); out.unsent = at.held(); at.onUploadCallback(); const mine = at.array; await rest(300); out.sent = at.held(); out.mine = mine.length; const again = at.array; out.same = again !== mine && again.every((x, i) => x === mine[i]); out.made = made;
      for (let i = 0; i < 12; i++) { at.array; await rest(20); } out.asked = at.held() && made === 2; await rest(300); out.gone = !at.held(); at.array = new Float32Array(3).fill(7); await rest(250); out.own = at.held() && at.array.length === 3 && at.array[0] === 7; return out; });
    console.log(`  letgo ${BROWSER}: a list made again when asked: ${JSON.stringify(M)}`);
    C.ok(M.unsent && !M.sent && M.gone && M.mine === 300, `kept till it's sent, then let go of: ${JSON.stringify(M)}`); C.ok(M.same && M.made === 2 && M.asked && M.own, `made again the same, kept while it's asked for: ${JSON.stringify(M)}`);
    // the old world. Made and dropped in turns of their own, so nothing on the stack still points at it
    await p.evaluate(() => {
      const keep = []; for (let i = 0; i < 60000; i++) keep.push({ i, a: [i] }); window.__keep = keep;      // (a page with things of its own to look after, as the game has)
      window.__world = (mb = 160) => { const w = { all: [], n: 0 }; for (let i = 0; i < 60000; i++) { const o = { i, up: w, pos: [i, i, i], f: () => o.i + w.n }; w.all.push(o); if (i) o.last = w.all[i - 1]; }
        w.lists = []; for (let k = 0; k < mb / 4; k++) w.lists.push(new Float32Array(1e6).fill(k)); w.cv = document.createElement('canvas'); w.cv.width = w.cv.height = 1024; w.cv.getContext('2d').fillRect(0, 0, 9, 9);
        w.on = () => w.n++; window.addEventListener('resize', w.on); window.removeEventListener('resize', w.on); return w; };
      window.__old = (hold) => { const w = window.__world(); if (hold) window.__held = w; window.__refs = [w, w.all[30000], w.lists[7], w.lists[39], w.cv].map(x => new WeakRef(x)); };
      window.__left = () => window.__refs.filter(r => r.deref()).length; });
    await p.evaluate(() => window.__old()); await sleep(3000);
    console.log(`  letgo ${BROWSER}: left alone for 3s, ${await p.evaluate(() => window.__left())} of an old world's 5 still here`);
    const sweep = (o) => p.evaluate(async (o) => { const { sweepNow } = await import('./js/letgo.js'), t0 = performance.now(), n = await sweepNow(window.__refs, o); await new Promise(r => setTimeout(r, 20)); return { n, ms: Math.round(performance.now() - t0), left: window.__left() }; }, o);
    for (let k = 1; k <= 3; k++) { if (k > 1) { await p.evaluate(() => window.__old()); await sleep(300); } const r = await sweep({});
      console.log(`  letgo ${BROWSER}: old world ${k}: ${r.left ? r.left + ' of 5 STILL HERE' : 'gone'} after ${r.n} rounds, ${r.ms}ms`); C.ok(r.left === 0 && r.n >= 0, `old world ${k}: ${r.left} of its 5 things still here after sweepNow (${r.n} rounds, ${r.ms}ms)`); }
    for (const drop of [true, false]) { await p.evaluate(() => window.__old()); await sleep(300); const r = await sweep({ drop, ms: 3000 }); console.log(`  letgo ${BROWSER}: for the log, each piece ${drop ? 'let go of at once' : 'left for the sweep'}: ${r.left} of 5 left after ${r.n} rounds, ${r.ms}ms`); }
    await p.evaluate(() => window.__old(true)); await sleep(100); const h = await sweep({}); console.log(`  letgo ${BROWSER}: one that's still held: gave up after ${h.ms}ms`);
    C.ok(h.n === -1 && h.left > 0 && h.ms < 6000, `a world that's still held: sweepNow should give up quickly: ${JSON.stringify(h)}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close().catch(() => {}); }
  return C.fails;
}
