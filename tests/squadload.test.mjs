// THE WHOLE SQUAD, SOLO, ON AN IPHONE (2.31.212): the owner's iPhone closed the page again and again "just trying to load
// into solo whole squad" (killed, out of memory, at "loading: place"). Every squad model is downloaded on the menu, and
// each kept its three full-size decoded pictures (colour, eye mask, surface detail) until its character was made, after
// the level: ~250MB of pictures held all through the level's build, the most memory-hungry part of the load. They're
// packed (ragdoll.js packPictures) the moment each model arrives now. Measured here: the decoded pictures (ImageBitmaps)
// still held while the place builds, then the game gets in with no page error. Also the crash breadcrumb: a page killed
// before any loading step used to say "while: unknown".
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const PHONE = { width: 390, height: 844, mobile: true };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const BUDGET = +(process.env.PICS_BUDGET_MB || 80);
const asIphone = (p) => p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, IPHONE);
// every decoded picture's bytes, live: made by createImageBitmap, gone with close(); the most held at each loading step
const METER = () => { const M = window.__bm = { live: 0, steps: {} }, W = new WeakMap(), cib = window.createImageBitmap;
  const note = () => { const s = window.__crashStep || 'start'; M.steps[s] = Math.max(M.steps[s] || 0, M.live); };
  window.createImageBitmap = function (...a) { return cib.apply(this, a).then((b) => { const n = b.width * b.height * 4; W.set(b, n); M.live += n; note(); return b; }); };
  const cl = ImageBitmap.prototype.close; ImageBitmap.prototype.close = function () { const n = W.get(this); if (n) { M.live -= n; W.delete(this); } return cl.call(this); };
  setInterval(note, 50); };

export default async function () {
  const C = checker('squadload'), b = await launch(), MB = (n) => (n / 1e6).toFixed(0);
  try {
    { const p = await newPage(b, PHONE); await asIphone(p); await p.addInitScript(METER);
      await startGame(p, { place: 'pub', mode: 'classic' }); await sleep(4000);
      const r = await p.evaluate(() => ({ steps: window.__bm.steps, mode: RS.director.fullMode, squad: (() => { let n = 0; RS.scene.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.length > 500) n++; }); return n; })() }));
      const at = JSON.stringify(Object.fromEntries(Object.entries(r.steps).map(([k, v]) => [k, MB(v) + 'MB'])));
      console.log('  squadload decoded pictures held by step', at, 'rigged bodies', r.squad);
      C.ok(r.mode === 'everyone', `not in THE WHOLE SQUAD: ${r.mode}`);
      C.ok(r.squad >= 6, `the squad's detailed bodies aren't in the game (${r.squad})`);
      const place = r.steps['loading: place'] || 0;
      C.ok(place <= BUDGET * 1e6, `decoded pictures held while the place builds: ${MB(place)}MB, over ${BUDGET}MB (the squad's model pictures not packed as they arrive?) ${at}`);
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      await p.context().close(); }
    // the breadcrumb from the very start: on the title screen it says so (never empty, "while: unknown")
    { const p = await newPage(b, PHONE);
      await p.goto('http://game.local/index.html', { timeout: 120000 }); await sleep(2500);
      const st = await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('rs_run') || 'null'); } catch (e) { return null; } });
      C.ok(st && /^menu: title|^starting/.test(st.st || ''), `the crash breadcrumb on the title screen is ${JSON.stringify(st && st.st)}, not "menu: title"`);
      await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
