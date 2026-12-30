// HOW DYLAN HOLDS HIS THINGS IN HIS WORKSHOP, WORKED OUT BEFOREHAND: node tools/dingers/holds.mjs   (as tools/hands/allholds.mjs does everybody's emotes)
// Has him made (js/dingers/dylan.js) with no file to go by, and keeps every hold js/grips.js works out for him: assets/squad/dingers_holds.prep, and dingers_holds.json (what it was made from).
// Run it again when his model or its hands, js/grips.js's fit, a hold or a shape in js/dingers/props.js changes (tests/dingersdylan.test.mjs says so). One that's out of date is never used: it's
// worked out there and then, up to a fifth of a second each on a computer.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'assets/squad'), { launch, newPage } = await import(path.join(ROOT, 'tests/lib/game.mjs')), { fitCode } = await import(path.join(ROOT, 'tests/lib/fitcode.mjs')), b = await launch(); let out;
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), map = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0]; await p.addInitScript(() => { sessionStorage.setItem('rs_holdfile', '0'); sessionStorage.setItem('rs_holdsmade', '1'); });
  await p.route('http://game.local/__lab.html', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head>${map}</head><body></body></html>` })); await p.goto('http://game.local/__lab.html');
  out = await p.evaluate(async () => { const T = await import('three'), M = await import('./js/dingers/dylan.js'), G = await import('./js/grips.js'), { packPrep, readPrep, same } = await import('./js/bodyprep.js'), D = await M.make({ r: new T.WebGLRenderer(), turn: async () => {} }), d = { spec: {}, at: {} }; if (!D) return { n: 0 };
    for (const m of G.gripStats.made) { const { b } = m; d.spec[m.type] = m.spec; d.at[m.key] = { type: m.type, looks: m.looks, hand: m.hand, b: { q: b.q, T: Float64Array.from(b.T.elements), pen: b.pen, out: b.out, contact: b.contact, tuck: b.tuck, frame: b.frame } }; }
    const y = packPrep(d); return { n: Object.keys(d.at).length, want: Object.keys(D.em.seats).length, same: same(readPrep(y), d), ms: Math.round(G.gripStats.ms), b64: btoa(Array.from(y, x => String.fromCharCode(x)).join('')) }; });
  if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
if (!out.n || out.n !== out.want || !out.same) { console.log(out.n, 'of', out.want, out.same ? '' : 'NOT THE SAME READ BACK', ': not written'); process.exit(1); }
const gz = zlib.gzipSync(Buffer.from(out.b64, 'base64'), { level: 9 }); fs.writeFileSync(path.join(DIR, 'dingers_holds.prep'), gz);
fs.writeFileSync(path.join(DIR, 'dingers_holds.json'), JSON.stringify({ note: 'tools/dingers/holds.mjs: how Dylan holds his things in his workshop, as js/grips.js fits it. Run it again when the fit changes', fit: crypto.createHash('sha1').update(fitCode(ROOT)).digest('hex').slice(0, 12), holds: out.n }, null, 1) + '\n');
console.log('assets/squad/dingers_holds.prep', out.n, 'holds,', (gz.length / 1024).toFixed(1) + ' KB, were', out.ms, 'ms to fit');
