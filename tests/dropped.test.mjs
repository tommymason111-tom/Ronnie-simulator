// A dropped download never breaks anything (window.getJs in index.html, js/getjs.js). An iPhone never asks again for a js file that another one imports, once it's been
// dropped ("Importing a module script failed", the owner's iPhone, 2 January 2027: emotes refused, RACE A MATE not starting). Run on Safari's engine: B=webkit.
// The browser's own store is in use (a real little server, as GitHub's: kept ten minutes, and a browser with a folder of its own, as a phone's).
//   ONLY=drop      every js file (three's own too) is dropped the first time it's asked for, and every piece of the game still comes; Ronnie's on the title too
//   ONLY=once      nothing dropped: no file is downloaded twice
//   ONLY=private   a tab that keeps nothing: seen early on, and not everything's downloaded twice
//   ONLY=gone      one that never comes: said so in the end, and asked for again the next time it's wanted
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import * as PW from 'playwright';
import { launch, sleep, checker, ROOT, TYPES, BROWSER } from './lib/game.mjs';
const on = (w) => !process.env.ONLY || process.env.ONLY.split(',').includes(w), ROOTS = ['main.js', 'lobby3d.js', 'garage3d.js', 'salad/locker.js', 'dingers/dylan.js', 'dingers/acts.js', 'camopage.js', 'trophypage.js', 'leaderboard.js', 'mixui.js', 'fives/index.js', 'salad/index.js', 'salad/view.js', 'trolley/index.js', 'trolley/view.js', 'trolley/open.js', 'levels/cage.js', 'levels/bowl.js', 'fakeplayers.js', 'net.js'];
const CLASSIC = new Set([...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="\.\/js\/([^"?]+)/g)].map(m => '/js/' + m[1])), NM = path.join(ROOT, 'tests/node_modules');
const SWIFT = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
async function server(drop) {      // drop(path, which time it's asked for): the line goes dead on it
  const hits = new Map(), srv = http.createServer((q, r) => { const k = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = k.startsWith('/cdn/three/') ? path.join(NM, 'three', k.slice(11)) : k.startsWith('/cdn/cannon/') ? path.join(NM, 'cannon-es', k.slice(12)) : path.join(ROOT, k === '/' ? 'index.html' : k);
    if (/\.js$/.test(k)) { const n = (hits.get(k) || 0) + 1; hits.set(k, n); if (!CLASSIC.has(k) && drop(k, n)) return q.socket.destroy(); }
    let d; try { d = fs.readFileSync(f); } catch (e) { r.writeHead(404); return r.end(); }
    if (f.endsWith('index.html')) d = Buffer.from(d.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//g, '/cdn/three/').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/cannon-es@0\.20\.0\//g, '/cdn/cannon/'));
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', 'Content-Length': d.length }); r.end(d); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); return { hits, url: `http://127.0.0.1:${srv.address().port}/index.html`, close: () => { srv.closeAllConnections(); srv.close(); } };
}
const opened = async (p, url) => { await p.addInitScript(() => { try { sessionStorage.setItem('rs_nouname', '1'); } catch (e) { /* (no store) */ } }); await p.goto(url, { waitUntil: 'commit' }); await p.waitForFunction(() => document.body && document.querySelector('.herobox'), null, { timeout: 20000 });
  await p.evaluate(() => { window.getJs = window.getJs || ((f) => import(new URL('js/' + f, location.href).href)); window.__getjs = window.__getjs || { again: -1, files: 0 }; }); };      // (the code before this: a plain import)
const every = (p) => p.evaluate(async (R) => { const o = {}; await Promise.all(R.map(f => window.getJs(f).then(() => { o[f] = 1; }, (e) => { o[f] = String(e && e.message).slice(0, 120); }))); return o; }, ROOTS);
const twice = (S) => { const T = [...S.hits].filter(([k, n]) => n > 1); return { n: T.length, of: S.hits.size, say: T.slice(0, 6).map(([k, n]) => `${path.basename(k)} ${n}`).join(', ') }; };
export default async function () {
  const C = checker('dropped');
  const phone = async (f) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drp')), c = await PW[BROWSER].launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, ...(BROWSER === 'chromium' ? { args: SWIFT } : {}) }); try { await f(await c.newPage()); } finally { await c.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
  if (on('drop')) { const S = await server((k, n) => n === 1); await phone(async (p) => {
    const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 160))); await opened(p, S.url); const t0 = Date.now(), got = await every(p);
    for (const f of ROOTS) C.ok(got[f] === 1, `${f}, every file of it dropped once: ${got[f]}`);
    const hero = await p.waitForFunction(() => document.querySelector('.herobox.three, .herobox.nothree'), null, { timeout: 45000 }).then(() => p.evaluate(() => document.querySelector('.herobox').className), () => 'never tried'); C.ok(/herobox.*three/.test(hero), `Ronnie on the title: ${hero}`);
    const L = await p.evaluate(() => window.__getjs); C.ok(L.again > 100, `the files weren't dropped: ${L.again}`); C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
    console.log(`  drop: ${L.again} drops, ${L.files} files, all here in ${((Date.now() - t0) / 1000).toFixed(1)}s, ${hero}`); }); S.close(); }
  if (on('once')) { const S = await server(() => false); await phone(async (p) => { await opened(p, S.url); await p.waitForFunction(() => window.__getjs.files > 40, null, { timeout: 20000 }).catch(() => {}); await every(p); await sleep(1500); const T = twice(S), L = await p.evaluate(() => window.__getjs);
    C.ok(T.of > 250, `only ${T.of} files were asked for`); C.ok(T.n < 6, `${T.n} files were downloaded twice or more: ${T.say}`); C.ok(L.store !== false, 'it was taken for a tab that keeps nothing'); console.log(`  once: ${T.of} files, ${T.n} twice: ${T.say}`); }); S.close(); }
  if (on('private')) { const b = await launch(), S = await server(() => false), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); if (BROWSER === 'chromium') { const d = await c.newCDPSession(p); await d.send('Network.enable'); await d.send('Network.setCacheDisabled', { cacheDisabled: true }); }
    await opened(p, S.url); await p.waitForFunction(() => window.__getjs.store === false, null, { timeout: 20000 }).catch(() => {}); await sleep(1500); await every(p); const T = twice(S), L = await p.evaluate(() => window.__getjs);
    C.ok(L.store === false, 'a tab that keeps nothing wasn\'t seen to be one'); C.ok(T.of > 250 && T.n < 90, `${T.n} of ${T.of} files were downloaded twice`); console.log(`  private: ${T.of} files, ${T.n} twice`); await c.close(); S.close(); await b.close(); }
  if (on('gone')) { let off = true; const S = await server((k) => off && k === '/js/garageroom.js'); await phone(async (p) => { await opened(p, S.url); const ask = () => p.evaluate(() => window.getJs('garageroom.js').then(() => 'came', (e) => String(e.message)));
    const a = await ask(), n = S.hits.get('/js/garageroom.js'); off = false; const z = await ask(); C.ok(/could not get/.test(a), `one that never comes: ${a}`); C.ok(n >= 8, `it was asked for ${n} times`); C.ok(z === 'came', `and once it can: ${z}`); }); S.close(); }
  return C.fails;
}
