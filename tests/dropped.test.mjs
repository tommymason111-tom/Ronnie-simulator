// A dropped download never breaks anything (window.getJs in index.html, js/getjs.js). An iPhone never asks again for a js file that another one imports, once it's been
// dropped ("Importing a module script failed", the owner's iPhone, 2 January 2027: emotes refused, RACE A MATE not starting). Run on Safari's engine: B=webkit.
//   ONLY=drop   every js file (three's own too) is dropped the first time it's asked for, and every piece of the game still comes; Ronnie's on the title too
//   ONLY=once   with a browser's own store in use (a real little server, as GitHub's: kept ten minutes), no file is downloaded twice
//   ONLY=gone   one that never comes: said so in the end, and asked for again the next time it's wanted
import http from 'http'; import fs from 'fs'; import path from 'path';
import { launch, newPage, sleep, checker, ROOT, TYPES } from './lib/game.mjs';
const on = (w) => !process.env.ONLY || process.env.ONLY.split(',').includes(w), ROOTS = ['main.js', 'lobby3d.js', 'garage3d.js', 'salad/locker.js', 'dingers/dylan.js', 'dingers/acts.js', 'camopage.js', 'trophypage.js', 'leaderboard.js', 'mixui.js', 'fives/index.js', 'salad/index.js', 'salad/view.js', 'trolley/index.js', 'trolley/view.js', 'trolley/open.js', 'levels/cage.js', 'levels/bowl.js', 'fakeplayers.js', 'net.js'];
export default async function () {
  const C = checker('dropped'), b = await launch();
  if (on('drop')) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), seen = new Map(), errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
    await p.route((u) => /\.js$/.test(u.pathname) && (/\/three@|cannon-es/.test(u.href) || /\/js\//.test(u.pathname)), (r) => { const k = new URL(r.request().url()).pathname, n = (seen.get(k) || 0) + 1; seen.set(k, n); return n === 1 && !CLASSIC.has(path.basename(k)) ? r.abort() : r.fallback(); });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit' });
    await p.waitForFunction(() => document.body && document.querySelector('.herobox'), null, { timeout: 20000 }); await p.evaluate(() => { window.getJs = window.getJs || ((f) => import(new URL('js/' + f, location.href).href)); window.__getjs = window.__getjs || { again: -1, files: 0 }; });      // (the code before this: a plain import)
   
    const t0 = Date.now(), got = await p.evaluate(async (R) => { const o = {}; await Promise.all(R.map(f => window.getJs(f).then(() => { o[f] = 1; }, (e) => { o[f] = String(e && e.message).slice(0, 120); }))); return o; }, ROOTS);
    for (const f of ROOTS) C.ok(got[f] === 1, `${f}, every file of it dropped once: ${got[f]}`);
    const hero = await p.waitForFunction(() => document.querySelector('.herobox.three, .herobox.nothree'), null, { timeout: 45000 }).then(() => p.evaluate(() => document.querySelector('.herobox').className), () => 'never tried');
    C.ok(/herobox.*three/.test(hero) && hero !== 'never tried', `Ronnie on the title: ${hero}`);
    const L = await p.evaluate(() => window.__getjs); C.ok(L.again > 100, `the files weren't dropped: ${L.again}`); C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
    console.log(`  drop: ${L.again} drops, ${L.files} files, all here in ${((Date.now() - t0) / 1000).toFixed(1)}s, ${hero}`); await p.context().close();
  }
  if (on('once')) {
    const hits = new Map(), NM = path.join(ROOT, 'tests/node_modules'), srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), k = decodeURIComponent(u.pathname), f = k.startsWith('/cdn/three/') ? path.join(NM, 'three', k.slice(11)) : k.startsWith('/cdn/cannon/') ? path.join(NM, 'cannon-es', k.slice(12)) : path.join(ROOT, k === '/' ? 'index.html' : k);
      if (/\.js$/.test(k)) hits.set(k, (hits.get(k) || 0) + 1); let d; try { d = fs.readFileSync(f); } catch (e) { r.writeHead(404); return r.end(); }
      if (f.endsWith('index.html')) d = d.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//g, '/cdn/three/').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/cannon-es@0\.20\.0\//g, '/cdn/cannon/');
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', 'Content-Length': Buffer.byteLength(d) }); r.end(d); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.querySelector('.herobox'), null, { timeout: 20000 }); await p.evaluate(() => { window.getJs = window.getJs || ((f) => import(new URL('js/' + f, location.href).href)); window.__getjs = window.__getjs || { again: -1, files: 0 }; });      // (the code before this: a plain import)
   
    await p.evaluate((R) => Promise.all(R.map(f => window.getJs(f))), ROOTS); await sleep(1500);
    const twice = [...hits].filter(([, n]) => n > 1), all = [...hits.values()].reduce((a, n) => a + n, 0);
    C.ok(hits.size > 250, `only ${hits.size} files were asked for`); C.ok(twice.length < 6, `${twice.length} files were downloaded twice or more: ${twice.slice(0, 6).map(([k, n]) => `${k} ${n}`).join(', ')}`);
    console.log(`  once: ${hits.size} files, ${all} downloads, ${twice.length} twice: ${twice.slice(0, 8).map(([k]) => path.basename(k)).join(' ')}`); await c.close(); srv.closeAllConnections(); srv.close();
  }
  if (on('gone')) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); let off = true, n = 0; await p.route(/\/js\/garageroom\.js/, (r) => { n++; return off ? r.abort() : r.fallback(); });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.querySelector('.herobox'), null, { timeout: 20000 }); await p.evaluate(() => { window.getJs = window.getJs || ((f) => import(new URL('js/' + f, location.href).href)); window.__getjs = window.__getjs || { again: -1, files: 0 }; });      // (the code before this: a plain import)
   
    const a = await p.evaluate(() => window.getJs('garageroom.js').then(() => 'came', (e) => String(e.message))); const asked = n; off = false; const z = await p.evaluate(() => window.getJs('garageroom.js').then(() => 'came', (e) => String(e.message)));
    C.ok(/could not get/.test(a), `one that never comes: ${a}`); C.ok(asked >= 8, `it was asked for ${asked} times`); C.ok(z === 'came', `and once it can: ${z}`); await p.context().close();
  }
  await b.close(); return C.done ? C.done() : C.fails;
}
const CLASSIC = new Set([...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="\.\/js\/([^"?]+)/g)].map(m => path.basename(m[1])));
