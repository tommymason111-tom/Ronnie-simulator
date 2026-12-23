// The game served as it is on the web, for timing a first visit (tests/demo4g.test.mjs, DEMO=load): the repo from one
// HTTPS server and three.js / cannon-es from another (the CDN's part), both HTTP/2, text files gzipped, each file with an
// ETag and stale straight away, so a second visit asks about each one again (GitHub Pages: fresh for ten minutes only).
// The network's put on here, on the connections themselves (browser throttling misses what a worker downloads): one shared
// line for both servers, its bandwidth and there-and-back time from lib/netem.mjs's profiles. SIMULATED: no slow start, no loss
//   startWebHost() -> { url, net(profile or null), took() { bytes down, files } since the last net(), args (for the browser: this
//                       server's own certificate trusted, no other host reachable), close() }
import http2 from 'http2';
import net from 'net';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { ROOT, TYPES } from './game.mjs';

const NM = path.join(ROOT, 'tests/node_modules');
export async function startWebHost() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-web-')), key = path.join(dir, 'k.pem'), crt = path.join(dir, 'c.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1', '-keyout', key, '-out', crt], { stdio: 'ignore' });
  const spki = crypto.createHash('sha256').update(new crypto.X509Certificate(fs.readFileSync(crt)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const packed = new Map(); let cdn = '', P = null, files = 0, bytes = 0; const free = { down: 0, up: 0 };
  // a line in front of a server: each piece waits its turn for the bandwidth (shared by every connection), then half the there-and-back time
  const front = (to) => net.createServer((c) => { const s = net.connect(to.address().port, '127.0.0.1'); c.setNoDelay(true); s.setNoDelay(true); let first = P ? P.rtt : 0;      // (the connection's own there-and-back first)
    // (one queue, let out in order by one timer: a timer for each piece can go off out of turn, and the bytes arrive jumbled)
    const lane = (from, out, way) => { let held = 0, last = 0, timer = null; const Q = [], due = () => { timer = null; const t = performance.now(); while (Q.length && Q[0][0] <= t) { const x = Q.shift()[1]; held -= x.length; if (!out.destroyed) out.write(x); } if (held < 131072 && from.isPaused()) from.resume(); if (Q.length) timer = setTimeout(due, Math.max(1, Q[0][0] - t)); }; from.on('data', (b) => { if (way === 'down') bytes += b.length; if (!P && !Q.length) { out.write(b); return; } const now = performance.now();
      for (let i = 0; i < b.length; i += 4096) { const x = b.subarray(i, i + 4096); if (P) { free[way] = Math.max(now, free[way]) + x.length / (P[way] * 125) * 1000; last = Math.max(last, free[way] + P.rtt / 2 + first); } held += x.length; Q.push([last, x]); }
      first = 0; if (held > 262144) from.pause(); if (!timer) timer = setTimeout(due, Math.max(1, Q[0][0] - now)); });
      const then = (f) => { const go = () => (Q.length ? setTimeout(go, 20) : f()); go(); };
      from.on('end', () => then(() => out.end())); from.on('error', () => out.destroy()); from.on('close', () => then(() => setTimeout(() => out.destroy(), 3000))); };
    lane(c, s, 'up'); lane(s, c, 'down'); });
  const get = (f) => { let e = packed.get(f); if (!e) { let b = fs.readFileSync(f); const text = /\.(m?js|html|css|json|svg|webmanifest|txt)$/.test(f); if (/\.(html|m?js)$/.test(f) && !f.startsWith(NM)) b = Buffer.from(String(b).replaceAll('https://cdn.jsdelivr.net/npm/', cdn));
      e = { tag: '"' + crypto.createHash('md5').update(b).digest('hex').slice(0, 16) + '"', b: text ? zlib.gzipSync(b, { level: 6 }) : b, text }; packed.set(f, e); } return e; };
  // (maxSessionMemory, MB: Node's own 10 turns files away (ENHANCE_YOUR_CALM) once that much is waiting for a slow line. No web host does)
  const serve = (find) => http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(crt), allowHTTP1: true, maxSessionMemory: 2000 }, (q, s) => {
    files++; const f = find(decodeURIComponent(q.url.split('?')[0])); if (!f || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
    const e = get(f), h = { etag: e.tag, 'cache-control': 'max-age=1', 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(f)] || { '.wasm': 'application/wasm', '.webp': 'image/webp', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream' }; if (q.headers['if-none-match'] === e.tag) { s.writeHead(304, h); s.end(); return; }
    if (e.text) h['content-encoding'] = 'gzip'; h['content-length'] = e.b.length; s.writeHead(200, h); if (q.method === 'HEAD') { s.end(); return; }
    // (a piece at a time, as the line takes them, so a small file asked for later isn't stuck behind megabytes already handed over)
    let i = 0; const go = () => { while (i < e.b.length) { const ok = s.write(e.b.subarray(i, i += 32768)); if (!ok && i < e.b.length) { s.once('drain', go); return; } } s.end(); }; s.on('error', () => {}); go(); });
  const lib = serve((u) => u.startsWith('/npm/three@0.170.0/') ? path.join(NM, 'three', u.slice(19)) : u === '/npm/cannon-es@0.20.0/dist/cannon-es.js' ? path.join(NM, 'cannon-es/dist/cannon-es.js') : null);
  const site = serve((u) => { const f = path.join(ROOT, u === '/' ? 'index.html' : u); return f.startsWith(ROOT) && !/\/(tests|server|\.git)\//.test(f) ? f : null; });
  for (const x of [lib, site]) await new Promise(r => x.listen(0, '127.0.0.1', r)); const fl = front(lib), fs1 = front(site); for (const x of [fl, fs1]) await new Promise(r => x.listen(0, r)); cdn = `https://127.0.0.1:${fl.address().port}/npm/`;
  return { url: `https://localhost:${fs1.address().port}/`, net(p) { P = p; bytes = files = 0; free.down = free.up = 0; }, took: () => ({ bytes, files }), args: [`--ignore-certificate-errors-spki-list=${spki}`, '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1'], close: async () => { for (const x of [fl, fs1, lib, site]) x.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
