// EACH CHARACTER'S FINISHED HANDS, MADE BEFOREHAND (hands rework stage 1, 2026-12-13): node tools/hands/build.mjs [chars]
// Runs the game in a browser (tests/lib/game.mjs: headless Chromium, three.js from tests/node_modules), lets js/handmesh.js
// make every squad model's hands exactly as the game would as it loads, and writes what it made next to each model
// (assets/squad/<model>.hands, js/handdata.js's format, gzipped) plus assets/squad/hands.json (what each was made from).
// The game then puts the hands together from the file instead of making them (ragdoll.js fetchModel / loadModel).
// Run it again whenever js/handmesh.js, js/handrig.js, js/handdata.js or a model changes (tests/lint.test.mjs says so).
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { everyone } from './people.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const chars = process.argv[2] ? process.argv[2].split(',') : everyone();
const srcHash = () => crypto.createHash('sha1').update(['js/handmesh.js', 'js/handrig.js', 'js/handdata.js'].map(f => fs.readFileSync(path.join(ROOT, f))).join('\n')).digest('hex').slice(0, 12);      // (tests/lint.test.mjs: the same)
const b = await launch();
const made = {};
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript(() => { globalThis.__HANDS_BUILD = []; });
  if (process.env.HB_INIT) await p.addInitScript(process.env.HB_INIT);
  await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  await p.evaluate(() => RS.renderer.setAnimationLoop(null));
  for (const ch of chars) {
    const r = await p.evaluate(async (ch) => {
      const pup = RS.net.makeAvatar({ id: 'hb_' + ch, name: '', char: ch }); pup.noTag = true;
      for (let i = 0; i < 900 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 20));
      const B = globalThis.__HANDS_BUILD, out = B.map(e => ({ url: e.url, print: e.print, stats: e.stats, same: e.same, b64: btoa(Array.from(e.bytes, x => String.fromCharCode(x)).join('')) }));
      B.length = 0; try { pup.dispose(); } catch (e) {} return out;
    }, ch);
    // (only who was asked for: the rest of the squad standing about the place are made on the page as well, and `build.mjs joe`
    // wrote theirs again too, Tommy's a different one: his picture has changed since the hands he's played with were made)
    for (const e of r) if (chars.some(c => e.url.includes(`/${c}_rig.`))) made[e.url] = e;
    console.log(ch, r.filter(e => made[e.url] === e).map(e => e.url + (e.same ? '' : ' NOT THE SAME READ BACK')).join(' '));
  }
  console.log('page errors', p.errors.slice(0, 3));
} finally { await b.close(); }
const manPath = path.join(ROOT, 'assets/squad/hands.json'), man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { files: {} };
man.src = srcHash(); man.note = 'tools/hands/build.mjs: each model\'s finished hands (js/handdata.js). Run it again when js/handmesh.js, handrig.js, handdata.js or a model changes';
let bad = 0;
for (const [url, e] of Object.entries(made)) {
  if (!e.same) { bad++; continue; }
  const rel = url.split('?')[0].replace(/^\.\//, '').replace(/\.glb$/, '.hands'), raw = Buffer.from(e.b64, 'base64'), gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(path.join(ROOT, rel), gz);
  man.files[rel] = { print: e.print, kb: Math.round(gz.length / 1024), ms: e.stats.ms, tris: e.stats.tris };
  console.log(rel, Math.round(raw.length / 1024) + 'KB ->', Math.round(gz.length / 1024) + 'KB gz, was', e.stats.ms, 'ms at load');
}
fs.writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n');
// (and each hand's measurements, js/bodyprep.js: the same models, the same moment. One command makes both)
const prep = spawnSync(process.execPath, [path.join(ROOT, 'tools/hands/prep.mjs'), ...process.argv.slice(2, 3)], { stdio: 'inherit' });
if (bad) console.log(bad, 'not written (did not read back the same)');
if (bad || prep.status) process.exit(1);
