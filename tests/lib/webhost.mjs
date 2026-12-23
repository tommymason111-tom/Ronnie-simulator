// The game served as it is on the web, for timing a first visit (tests/demo4g.test.mjs, DEMO=load): the repo from one
// HTTPS server and three.js / cannon-es from another (the CDN's part), both HTTP/2, text files gzipped, each file with an
// ETag and stale straight away, so a second visit asks about each one again (GitHub Pages: fresh for ten minutes only).
//   startWebHost() -> { url, args (for the browser: this server's own certificate trusted, no other host reachable), close() }
import http2 from 'http2';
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
  const packed = new Map(); let cdn = '';
  const get = (f) => { let e = packed.get(f); if (!e) { let b = fs.readFileSync(f); const text = /\.(m?js|html|css|json|svg|webmanifest|txt)$/.test(f); if (/\.(html|m?js)$/.test(f) && !f.startsWith(NM)) b = Buffer.from(String(b).replaceAll('https://cdn.jsdelivr.net/npm/', cdn));
      e = { tag: '"' + crypto.createHash('md5').update(b).digest('hex').slice(0, 16) + '"', b: text ? zlib.gzipSync(b, { level: 6 }) : b, text }; packed.set(f, e); } return e; };
  const serve = (find) => http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(crt), allowHTTP1: true }, (q, s) => {
    const f = find(decodeURIComponent(q.url.split('?')[0])); if (!f || !fs.existsSync(f) || !fs.statSync(f).isFile()) { s.writeHead(404); s.end(); return; }
    const e = get(f), h = { etag: e.tag, 'cache-control': 'max-age=1', 'access-control-allow-origin': '*', 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }; if (q.headers['if-none-match'] === e.tag) { s.writeHead(304, h); s.end(); return; }
    if (e.text) h['content-encoding'] = 'gzip'; h['content-length'] = e.b.length; s.writeHead(200, h); s.end(q.method === 'HEAD' ? undefined : e.b); });
  const lib = serve((u) => u.startsWith('/npm/three@0.170.0/') ? path.join(NM, 'three', u.slice(19)) : u === '/npm/cannon-es@0.20.0/dist/cannon-es.js' ? path.join(NM, 'cannon-es/dist/cannon-es.js') : null);
  const site = serve((u) => { const f = path.join(ROOT, u === '/' ? 'index.html' : u); return f.startsWith(ROOT) && !/\/(tests|server|\.git)\//.test(f) ? f : null; });
  await new Promise(r => lib.listen(0, r)); await new Promise(r => site.listen(0, r)); cdn = `https://127.0.0.1:${lib.address().port}/npm/`;
  return { url: `https://localhost:${site.address().port}/`, args: [`--ignore-certificate-errors-spki-list=${spki}`, '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1'], close: async () => { for (const x of [lib, site]) x.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
