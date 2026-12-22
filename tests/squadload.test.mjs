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
// (2.31.213) the pub's build made ~34GB of short-lived memory finding which room each point is in (pub.js inPoly's
// unpacked corners, kit.js bakeLight's unpacked lamps): ~6GB now. And the signs' canvases, once their pictures are on the
// chip (or packed onto a sheet), are freed at once (memory.js freeCanvas): ~325MB of canvases were still held at GO,
// waiting for the browser to clean up (Safari counts them against a hard limit of its own).
const CHURN_GB = +(process.env.CHURN_BUDGET_GB || 14), CANVAS_MB = +(process.env.CANVAS_BUDGET_MB || 160);
const asIphone = (p) => p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, IPHONE);
// every decoded picture's bytes, live: made by createImageBitmap, gone with close(); the most held at each loading step
const METER = () => { const M = window.__bm = { live: 0, steps: {} }, W = new WeakMap(), cib = window.createImageBitmap;
  const note = () => { const s = window.__crashStep || 'start'; M.steps[s] = Math.max(M.steps[s] || 0, M.live); };
  window.createImageBitmap = function (...a) { return cib.apply(this, a).then((b) => { const n = b.width * b.height * 4; W.set(b, n); M.live += n; note(); return b; }); };
  const cl = ImageBitmap.prototype.close; ImageBitmap.prototype.close = function () { const n = W.get(this); if (n) { M.live -= n; W.delete(this); } return cl.call(this); };
  setInterval(note, 50);
  // every 2D canvas made, held here (so it's the game freeing them that's measured, not when the browser cleans up): the
  // pixels they still have at the end
  const L = window.__cv = [], gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (!this.__cvN && t === '2d') { this.__cvN = 1; L.push(this); } return gc.call(this, t, ...a); };
  window.__cvBytes = () => { let n = 0; for (const c of L) n += c.width * c.height * 4; return n; }; };

export default async function () {
  const C = checker('squadload'), b = await launch(), MB = (n) => (n / 1e6).toFixed(0);
  try {
    { const p = await newPage(b, PHONE); await asIphone(p); await p.addInitScript(METER);
      const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable');
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      await startGame(p, { place: 'pub', mode: 'classic' });
      const { profile } = await cdp.send('HeapProfiler.stopSampling'); let churn = 0; const top = {};
      const walk = (n) => { churn += n.selfSize; const k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop().split('?')[0] + ':' + (n.callFrame.lineNumber + 1); top[k] = (top[k] || 0) + n.selfSize; n.children.forEach(walk); }; walk(profile.head);
      const worst = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${(v / 1e9).toFixed(1)}GB`).join(', ');
      console.log(`  squadload memory made (and thrown away) while loading: ${(churn / 1e9).toFixed(1)}GB (most: ${worst})`);
      C.ok(churn <= CHURN_GB * 1e9, `loading the pub made ${(churn / 1e9).toFixed(1)}GB of memory, over ${CHURN_GB}GB (something made per point again? ${worst})`);
      await sleep(4000);
      const cvb = await p.evaluate(() => window.__cvBytes());
      console.log(`  squadload 2D canvases still holding pixels at GO: ${MB(cvb)}MB`);
      C.ok(cvb <= CANVAS_MB * 1e6, `the 2D canvases still hold ${MB(cvb)}MB of pixels after the load, over ${CANVAS_MB}MB (the signs' canvases not freed once on the chip?)`);
      // (the game starts with whoever's in, the rest come in as their models arrive: everyone here, then looked at)
      await p.waitForFunction(() => !(RS.director.late && RS.director.late.length) && RS.director.cast.every(c => c.rag && c.rag.mesh), null, { timeout: 120000, polling: 500 }).catch(() => {});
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
