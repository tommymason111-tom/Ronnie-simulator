// THE MODELS' DOWNLOADS (js/downloads.js): a page held up for six seconds, as it is while a level's built, still gets everyone's
// models down meanwhile, whoever's waited for first. And with no worker, a broken one, or a file that isn't there, nothing hangs.
// A file with a zipped copy comes as that, unzipped on the way; one whose zipped copy is missing or broken comes as itself.
import http from 'node:http'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path';
import { launch, ROOT, checker } from './lib/game.mjs';
const MB = 1 << 20, SIZE = 3 * MB, RATE = 5 * MB;      // (each file, and the whole line, a second)
export default async function () {
  const C = checker('downloads'), asked = [], done = []; let t0 = Date.now(), line = Promise.resolve();
  const ZIP = zlib.gzipSync(Buffer.alloc(SIZE, 9));      // (9s in it: the plain file's 7s, so it's clear which one came)
  const js = fs.readFileSync(path.join(ROOT, 'js/downloads.js')), body = Buffer.alloc(SIZE, 7);
  const sv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u.slice(1);
    if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<p>downloads'); } if (u === '/d.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(js); }
    if (/^z/.test(f)) { asked.push(f); const z = f === 'zgood' ? ZIP : f === 'zcut' ? ZIP.subarray(0, ZIP.length >> 1) : f === 'zjunk' ? Buffer.from('<html>not found</html>') : null; if (!z) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': z.length, 'cache-control': 'no-store' }); return r.end(z); }
    if (!/^m\d+$/.test(f)) { r.writeHead(404); return r.end(); }
    asked.push(f); r.writeHead(200, { 'content-length': SIZE, 'cache-control': 'no-store' });
    // (one slow line shared by all of them: a bit of each in turn, and only as fast as it's taken)
    (async () => { for (let i = 0; i < SIZE; i += MB / 4) { const go = line.then(() => new Promise(k => setTimeout(k, 1000 * (MB / 4) / RATE))); line = go; await go; if (!r.write(body.subarray(i, i + MB / 4))) await new Promise(k => r.once('drain', k)); } r.end(() => done.push([f, Date.now() - t0])); })().catch(() => {}); });
  await new Promise(k => sv.listen(0, '127.0.0.1', k)); const at = `http://127.0.0.1:${sv.address().port}/`, b = await launch();
  const page = async (init) => { const p = await (await b.newContext()).newPage(); if (init) await p.addInitScript(init); await p.goto(at); asked.length = done.length = 0; t0 = Date.now(); return p; };
  try {
    { const p = await page(), r = await p.evaluate(async () => { const D = await import('/d.js'), t = performance.now(), got = [];
        const all = [0, 1, 2, 3, 4, 5, 6, 7].map(i => D.pull('/m' + i, { first: i === 7 }).then(x => got.push([i, x.byteLength, Math.round(performance.now() - t)]))); D.sooner('/m6');
        await new Promise(k => setTimeout(k, 400)); while (performance.now() - t < 6400); const held = Math.round(performance.now() - t); await Promise.all(all); return { got, held, away: D.away(), stirs: D.stirs() }; });
      const during = done.filter(d => d[1] < 6300).length; console.log(`  downloads: ${during} of 8 came down while the page was held up for 6s; asked for in the order ${asked.join(' ')}`);
      C.ok(r.away && r.got.length === 8 && r.got.every(g => g[1] === SIZE), `they didn't all arrive whole: ${JSON.stringify(r)}`); C.ok(during >= 7, `only ${during} of 8 came down while the page was held up: ${JSON.stringify(done)}`);
      C.ok(asked.slice(4, 6).sort().join() === 'm6,m7', `the wanted ones weren't first: ${asked.join(' ')}`); C.ok(r.stirs > 6, `no signs of life while they came (${r.stirs})`); await p.context().close(); }
    for (const [name, init] of [['no worker', () => { delete window.Worker; }], ['a worker that breaks', () => { window.Worker = class { constructor() { setTimeout(() => this.onerror({ message: 'no' }), 50); } postMessage() {} terminate() {} }; }], ['a worker that never answers', () => { window.Worker = class { postMessage() {} terminate() {} }; }]]) {
      const p = await page(init), r = await p.evaluate(async (mute) => { const D = await import('/d.js'), a = Promise.all([D.pull('/m1'), D.pull('/m2', { first: true })]); if (mute) { D.unstick([]); D.unstick([]); } const x = await a; return [x.map(q => q.byteLength), D.away()]; }, /never/.test(name));
      C.ok(r[0].every(n => n === SIZE), `${name}: ${JSON.stringify(r)}`); await p.context().close(); }
    { const p = await page(), r = await p.evaluate(async () => { const D = await import('/d.js'), a = D.pull('/nothere').then(() => 'came', (e) => e.message), s = D.pull('/m3').then(() => 'came', (e) => e.message); await new Promise(k => setTimeout(k, 300)); D.unstick(['/m3']); return [await a, await s, (await D.pull('/m3')).byteLength]; });
      C.ok(/404/.test(r[0]) && /stopped dead/.test(r[1]) && r[2] === SIZE, `a missing file, and one given up on and asked for again: ${JSON.stringify(r)}`); await p.context().close(); }
    { const p = await page(), r = await p.evaluate(async () => { const D = await import('/d.js'), one = async (z) => { const x = new Uint8Array(await D.pull('/m1', { first: true, zip: z })); return [x.length, x[0], x[x.length - 1]]; }; return [await one('/zgood'), await one('/zcut'), await one('/zjunk'), await one('/znone')]; });
      C.ok(r.every(x => x[0] === SIZE) && r[0][1] === 9 && r[0][2] === 9 && r.slice(1).every(x => x[1] === 7 && x[2] === 7), `zipped copies (good, cut short, rubbish, missing): ${JSON.stringify(r)}`); await p.context().close(); }
  } finally { await b.close(); sv.closeAllConnections(); sv.close(); }
  return C.fails;
}
