// A CHARACTER'S HANDS MADE AGAIN AS ONE SKIN, MADE BEFOREHAND (hands overhaul, 2026-12-17): node tools/hands/build2.mjs [chars]
// Runs the game in a browser (as tools/hands/build.mjs does), hands tools/hands/gen2.js and the character's measurements
// (tools/hands/spec/<who>.json) to js/hands2.js as the model loads, and writes what it made next to each of the
// character's models (assets/squad/<model>.hands2, gzipped) plus assets/squad/hands2.json (what each was made from).
// A character with a model in layers (Tommy: rs_tommylayers) gets both made, from the one spec. A new character:
// python3 tools/hands/fit.py <who> measures their scan and writes their spec; then this; then CHAR=<who> node tests/run.mjs squadhands.
// Run it again when tools/hands/gen2.js, the spec, js/handrig.js or a model changes (tests/lint.test.mjs says so).
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
// (everyone with a spec: tools/hands/spec/<who>.json. The switch that puts their new hands on while the file's made is
// js/hands2.js's: rs_<who>hands = '1'. Tommy has a second model, in layers)
const WHO = {}; for (const f of fs.readdirSync(path.join(ROOT, 'tools/hands/spec')).sort()) if (f.endsWith('.json')) { const w = f.slice(0, -5); WHO[w] = { sw: `rs_${w}hands`, variants: w === 'tommy' ? ['', "sessionStorage.setItem('rs_tommylayers','1');"] : [''] }; }
const chars = (process.argv[2] || Object.keys(WHO).join(',')).split(',');
export const srcHash = (who) => crypto.createHash('sha1').update(['tools/hands/gen2.js', `tools/hands/spec/${who}.json`, 'js/handrig.js', 'js/handdata.js'].map(f => fs.readFileSync(path.join(ROOT, f))).join('\n')).digest('hex').slice(0, 12);      // (tests/lint.test.mjs: the same)
const manPath = path.join(ROOT, 'assets/squad/hands2.json'), man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : { files: {} };
man.note = 'tools/hands/build2.mjs: hands made again as one skin (tools/hands/gen2.js, tools/hands/spec/). Run it again when gen2.js, a spec, js/handrig.js, js/handdata.js or a model changes';
let bad = 0;
for (const ch of chars) { const W = WHO[ch]; if (!W) { console.log('no spec for', ch); bad++; continue; }
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, `tools/hands/spec/${ch}.json`), 'utf8'));
  for (const init of W.variants) { const b = await launch();
    try { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      const said = []; p.on('console', m => { const t = m.text(); if (/hands|handmesh/i.test(t)) said.push(t.slice(0, 400)); });
      await p.addInitScript(`globalThis.__HANDS2_KEEPTEX = 1; sessionStorage.setItem('${W.sw}','1');${init}`);
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      const r = await p.evaluate(async ({ ch, spec }) => { RS.renderer.setAnimationLoop(null);
        const gen = await import('./tools/hands/gen2.js'); globalThis.__HANDS2_BUILD = { make: gen.makeHands2, spec: () => spec, out: [] };
        const pup = RS.net.makeAvatar({ id: 'hb2_' + ch, name: '', char: ch }); pup.noTag = true;
        for (let i = 0; i < 1500 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 20));
        const B = globalThis.__HANDS2_BUILD, out = B.out.map(e => ({ url: e.url, print: e.print, stats: e.stats, same: e.same, b64: btoa(Array.from(e.bytes, x => String.fromCharCode(x)).join('')) }));
        globalThis.__HANDS2_BUILD = null; return out; }, { ch, spec });
      for (const e of r) { if (!e.same) { bad++; console.log(e.url, 'NOT THE SAME READ BACK'); continue; }
        const rel = e.url.split('?')[0].replace(/^\.\//, '').replace(/\.glb$/, '.hands2'), raw = Buffer.from(e.b64, 'base64'), gz = zlib.gzipSync(raw, { level: 9 });
        fs.writeFileSync(path.join(ROOT, rel), gz); man.files[rel] = { who: ch, src: srcHash(ch), print: e.print, kb: Math.round(gz.length / 1024), stats: e.stats };
        console.log(rel, Math.round(raw.length / 1024) + 'KB ->', Math.round(gz.length / 1024) + 'KB gz', JSON.stringify(e.stats)); }
      if (!r.length) { bad++; console.log(ch, 'made nothing', init, said.slice(0, 4)); }
      if (p.errors.length) console.log('page errors', p.errors.slice(0, 3));
    } finally { await b.close(); } } }
fs.writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n');
if (bad) { console.log(bad, 'not written'); process.exit(1); }
