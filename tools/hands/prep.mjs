// EACH BODY'S HANDS AND SKIN TONE, WORKED OUT BEFOREHAND: node tools/hands/prep.mjs [chars]
// Runs the game in a browser, lets js/handrig.js measure every squad model's hands exactly as the game would as it loads, and
// writes each answer next to its model (assets/squad/<model>.prep, js/bodyprep.js's format, gzipped) plus
// assets/squad/prep.json (what each was made from). tools/hands/build.mjs runs this at its end, so one command does both.
// Run it again whenever a model or js/handrig.js / js/anatomy.js / js/bodyprep.js changes (tests/lint.test.mjs says so). A file that's out of date is
// never used: the game measures those hands itself, as before.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const ALL = 'tommy,ronnie,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor';
const chars = (process.argv[2] || ALL).split(','), sha = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), read = (f) => fs.readFileSync(path.join(ROOT, f));
const b = await launch(), made = {};
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript(() => { globalThis.__PREP_BUILD = {}; });
  await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  await p.evaluate(() => RS.renderer.setAnimationLoop(null));
  for (const ch of chars) {
    const r = await p.evaluate(async (ch) => {
      const pup = RS.net.makeAvatar({ id: 'hp_' + ch, name: '', char: ch }); pup.noTag = true;
      for (let i = 0; i < 1500 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 20));
      const P = await import('./js/bodyprep.js'), B = globalThis.__PREP_BUILD, out = [];
      for (const url in B) { const e = B[url]; delete B[url]; if (!e.hands) continue; const d = { model: e.model, hands: e.hands, tone: e.tone }, bytes = P.packPrep(d), back = P.readPrep(bytes);
        out.push({ url, print: e.model, tone: !!e.tone, ms: Math.round(e.ms), same: !!back && P.same(back.data, d), b64: btoa(Array.from(bytes, x => String.fromCharCode(x)).join('')) }); }
      try { pup.dispose(); } catch (e) {} return out; }, ch);
    for (const e of r) made[e.url] = e;
  }
  if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
const manPath = path.join(ROOT, 'assets/squad/prep.json'), man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { files: {} };
man.note = 'tools/hands/prep.mjs: each model\'s hands as js/handrig.js measures them (js/bodyprep.js). Run it again when a model, handrig.js, anatomy.js or bodyprep.js changes';
man.src = sha(Buffer.concat([read('js/handrig.js'), read('js/bodyprep.js'), read('js/anatomy.js')]));      // (tests/lint.test.mjs: the same)
let bad = 0, kb = 0;
for (const [url, e] of Object.entries(made)) {
  if (!e.same) { console.log(url, 'NOT THE SAME READ BACK: not written'); bad++; continue; }
  const glb = url.split('?')[0].replace(/^\.\//, ''), rel = glb.replace(/\.glb$/, '.prep'), gz = zlib.gzipSync(Buffer.from(e.b64, 'base64'), { level: 9 });
  fs.writeFileSync(path.join(ROOT, rel), gz); man.files[rel] = { print: e.print, glb: sha(read(glb)), kb: Math.round(gz.length / 1024), ms: e.ms }; kb += gz.length / 1024;
  console.log(rel, Math.round(gz.length / 1024) + 'KB, was', e.ms, 'ms at load', e.tone ? '' : '(no skin tone)');
}
man.files = Object.fromEntries(Object.entries(man.files).sort()); fs.writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n');
console.log(Object.keys(made).length, 'models,', Math.round(kb) + 'KB'); const miss = chars.filter(c => !Object.keys(made).some(u => u.includes('/' + c + '_rig')));
if (miss.length) console.log('no file for', miss.join(', ')); if (bad) process.exit(1);
