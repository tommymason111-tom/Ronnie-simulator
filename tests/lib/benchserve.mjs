// A real web server for the benchmark (tests/bench.mjs): the repo over HTTP the way the live site serves it, so the
// browser's own cache works (the test pages' page.route() answers switch the HTTP cache off, so they can't tell a first
// visit from a second one).
//   - the game's files: ETag + Last-Modified + Cache-Control: max-age=600 (GitHub Pages' headers), gzip for text
//   - three.js and cannon-es (the CDN in the real game) from tests/node_modules under /__cdn/, immutable for a year
//     (jsDelivr's headers); index.html's CDN addresses are rewritten to it
//   - every answer is logged: { u, st (200 / 304), wire (bytes sent), raw (the file's size), ms }
// Nothing here talks to the internet.
import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), NM = path.resolve(HERE, '../node_modules');
const TYPES = { '.js': 'application/javascript', '.mjs': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
const TEXT = /\.(js|mjs|html|json|css|svg|webmanifest)$/;
const CDN = 'https://cdn.jsdelivr.net/npm/';

export async function startBenchServer({ port = 0 } = {}) {
  const log = [], zipped = new Map();
  const fileFor = (u) => { const p = decodeURIComponent(u.split('?')[0].split('#')[0]);
    if (p.startsWith('/__cdn/three@0.170.0/')) return path.join(NM, 'three', p.slice('/__cdn/three@0.170.0/'.length));
    if (p.startsWith('/__cdn/cannon-es@0.20.0/')) return path.join(NM, 'cannon-es', p.slice('/__cdn/cannon-es@0.20.0/'.length));
    const f = path.join(ROOT, p === '/' ? 'index.html' : p.slice(1)); return f.startsWith(ROOT) ? f : null; };
  const server = http.createServer((q, s) => { const t0 = process.hrtime.bigint(), u = q.url;
    const done = (st, wire, raw) => log.push({ u: u.split('?')[0], st, wire, raw, ms: Number(process.hrtime.bigint() - t0) / 1e6, at: Date.now() });
    if (q.method === 'POST') { q.resume(); s.writeHead(204); s.end(); return done(204, 0, 0); }      // (crash reports, if one comes this way)
    const f = fileFor(u); let stt = null; try { stt = f && fs.statSync(f); } catch (e) {}
    if (!stt || !stt.isFile()) { s.writeHead(404); s.end('not found'); return done(404, 9, 0); }
    const cdn = u.startsWith('/__cdn/'), etag = `"${stt.size.toString(16)}-${Math.round(stt.mtimeMs).toString(16)}"`, ext = path.extname(f);
    const h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', ETag: etag, 'Last-Modified': stt.mtime.toUTCString(), 'Cache-Control': cdn ? 'public, max-age=31536000, immutable' : 'max-age=600', 'Access-Control-Allow-Origin': '*', Vary: 'Accept-Encoding' };
    if (q.headers['if-none-match'] === etag) { s.writeHead(304, h); s.end(); return done(304, 0, stt.size); }
    let body;
    if (TEXT.test(f) && /gzip/.test(q.headers['accept-encoding'] || '')) { const key = f + etag; body = zipped.get(key);
      if (!body) { let raw = fs.readFileSync(f); if (f.endsWith('index.html')) raw = Buffer.from(String(raw).split(CDN).join('/__cdn/')); body = zlib.gzipSync(raw, { level: 6 }); zipped.set(key, body); }
      h['Content-Encoding'] = 'gzip'; }
    else { body = fs.readFileSync(f); if (f.endsWith('index.html')) body = Buffer.from(String(body).split(CDN).join('/__cdn/')); }
    h['Content-Length'] = body.length; s.writeHead(200, h); s.end(body); done(200, body.length, stt.size); });
  await new Promise(r => server.listen(port, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}`;
  return { url, log, take() { return log.splice(0); }, close: () => new Promise(r => server.close(r)) };
}
// what a list of answers adds up to: files and bytes by kind, and the biggest
export function sumLog(L) {
  const by = {}, files = []; let wire = 0, raw = 0, n304 = 0, n200 = 0;
  for (const e of L) { if (e.st === 304) { n304++; continue; } if (e.st !== 200) continue; n200++; wire += e.wire; raw += e.raw;
    const k = e.u.startsWith('/__cdn/') ? 'three.js + cannon (CDN)' : /^\/assets\/squad\//.test(e.u) ? 'squad models' : /^\/assets\/voices\//.test(e.u) ? 'voices' : /^\/assets\/sfx\//.test(e.u) ? 'sound effects' : /^\/assets\//.test(e.u) ? 'other assets' : /^\/js\//.test(e.u) ? 'game code (js)' : 'page';
    const b = by[k] || (by[k] = { n: 0, wire: 0, raw: 0 }); b.n++; b.wire += e.wire; b.raw += e.raw; files.push([e.wire, e.u]); }
  files.sort((a, b) => b[0] - a[0]);
  return { requests: L.length, files: n200, revalidated: n304, wireKB: Math.round(wire / 1024), rawKB: Math.round(raw / 1024), by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, { n: v.n, wireKB: Math.round(v.wire / 1024), rawKB: Math.round(v.raw / 1024) }])), biggest: files.slice(0, 12).map(([b, u]) => [Math.round(b / 1024), u]) };
}
