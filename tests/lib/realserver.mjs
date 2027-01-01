// The game served by a real little web server on this machine, as GitHub Pages does (HTTP/2, so any number of files at once; text packed; everything kept by the browser for ten minutes), with three.js and
// cannon-es from tests/node_modules in it too. game.mjs answers the page's requests itself, which leaves out both the network's speed and the browser's own store:
// this is for the tests that are about those: newContext({ ignoreHTTPSErrors: true }), its certificate is made up as it starts. slow4g(page): a phone's 4G.
import http2 from 'http2';
import os from 'os';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { ROOT, TYPES } from './game.mjs';
const NM = path.join(ROOT, 'tests/node_modules'), CDN = 'https://cdn.jsdelivr.net/npm/', PACKED = /\.(js|mjs|css|html|json|svg)$/;
export async function realServer(root = ROOT) {
  const kept = new Map(), read = (f) => { let q = kept.get(f); if (!q) { let b = fs.readFileSync(f); if (/\.(html|js)$/.test(f) && !f.startsWith(NM)) b = Buffer.from(String(b).replaceAll(CDN + 'three@0.170.0/', '/__npm/three/').replaceAll(CDN + 'cannon-es@0.20.0/', '/__npm/cannon-es/')); q = { b: PACKED.test(f) ? zlib.gzipSync(b, { level: 6 }) : b, z: PACKED.test(f) }; kept.set(f, q); } return q; };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-cert-')), key = path.join(dir, 'k.pem'), cert = path.join(dir, 'c.pem'); execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-keyout', key, '-out', cert], { stdio: 'ignore' });
  const log = [], open = new Set(), s = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert), allowHTTP1: true, maxSessionMemory: 4000, settings: { maxConcurrentStreams: 100 } }, (q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/__npm/') ? path.join(NM, u.slice(7)) : path.join(root, u === '/' ? 'index.html' : u);
    if (q.method !== 'GET' || !(f.startsWith(root) || f.startsWith(NM)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    const { b, z } = read(f); log.push([Date.now(), u, b.length]); r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || (f.endsWith('.webp') ? 'image/webp' : 'application/octet-stream'), 'Content-Length': b.length, 'Cache-Control': 'max-age=600', ...(z ? { 'Content-Encoding': 'gzip' } : {}) }); r.end(b); });
  s.on('session', (x) => { open.add(x); x.on('close', () => open.delete(x)); x.on('error', () => {}); }); s.on('sessionError', () => {});
  // (maxSessionMemory: Node lets one visitor's files waiting to go add up to 10 MB, and turns the next one away: on slow4g everybody's models at once were refused two and three times over, each asked for
  // again a second later, and their hands' files never. No real host does that. A hundred at a time is what GitHub Pages allows)
  await new Promise(r => s.listen(0, '127.0.0.1', r)); return { url: `https://localhost:${s.address().port}/`, log, close: () => new Promise(r => { for (const x of open) x.destroy(); s.close(r); setTimeout(r, 1000); }) };      // (log: [when, file, bytes], everything asked for)
}
// (nine megabits a second and 85 ms there and back: a phone's ordinary 4G)
export async function slow4g(page) { const c = await page.context().newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 }); }
