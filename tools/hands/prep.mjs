// EACH PERSON'S HANDS AS MEASURED, WORKED OUT BEFOREHAND: node tools/hands/prep.mjs   (or only somebody whose model changed: node tools/hands/prep.mjs chloe)
// Runs the game in a browser, has js/handrig.js measure every squad model's hands exactly as the game would, and writes each answer next to its model
// (assets/squad/<name>_rig.prep: js/bodyprep.js's format, gzipped) plus assets/squad/prep.json (what they were made from). Run it again when a model or
// js/handrig.js / js/bodyprep.js changes (tests/lint.test.mjs says so). A file that's out of date is never used: the game measures those hands itself.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'assets/squad'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const sha = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), read = (f) => fs.readFileSync(path.join(ROOT, f)), only = process.argv.slice(2), people = fs.readdirSync(DIR).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).filter(w => !only.length || only.includes(w)).sort();
const src = sha(Buffer.concat(['js/handrig.js', 'js/bodyprep.js'].map(read))), was = only.length ? JSON.parse(read('assets/squad/prep.json')) : null, files = was ? was.files : {}; if (was && was.src !== src) { console.log('js/handrig.js or js/bodyprep.js changed: everybody has to be done'); process.exit(1); }
const b = await launch(); let bad = 0, kb = 0;
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { globalThis.__PREP_BUILD = {}; }); await startGame(p, { place: 'grid', mode: 'roam', dev: true }); await p.evaluate(() => RS.renderer.setAnimationLoop(null));
  for (const who of people) {
    const e = await p.evaluate(async (who) => { const B = globalThis.__PREP_BUILD, wait = (ms) => new Promise(r => setTimeout(r, ms)), av = RS.net.makeAvatar({ id: 'hp-' + who, name: '', char: who }); for (let i = 0; i < 1500 && !(av.c.rag && av.c.rag.mesh); i++) await wait(20); av.dispose(); const e = B[who];
      return e && { ms: e.ms, same: e.same, b64: btoa(Array.from(e.bytes, x => String.fromCharCode(x)).join('')) }; }, who);
    if (!e || !e.same) { console.log(who, e ? 'NOT THE SAME READ BACK: not written' : 'NOT MEASURED'); bad++; continue; }
    const rel = `assets/squad/${who}_rig.prep`, raw = Buffer.from(e.b64, 'base64'), gz = zlib.gzipSync(raw, { level: 9 }); fs.writeFileSync(path.join(ROOT, rel), gz); files[rel] = { glb: sha(read(`assets/squad/${who}_rig.glb`)), kb: Math.round(gz.length / 1024), ms: e.ms }; kb += gz.length / 1024;
    console.log(rel, Math.round(gz.length / 1024) + ' KB (' + Math.round(raw.length / 1024) + ' unzipped), was', e.ms, 'ms');
  }
  if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
if (!bad) fs.writeFileSync(path.join(DIR, 'prep.json'), JSON.stringify({ note: 'tools/hands/prep.mjs: each person\'s hands as js/handrig.js measures them (js/bodyprep.js). Run it again when a model, handrig.js or bodyprep.js changes', src, files }, null, 1) + '\n');
console.log(people.length - bad, 'of', people.length, 'people,', Math.round(kb) + ' KB'); if (bad) process.exit(1);
