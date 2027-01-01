// WHAT THE GAME ITSELF MULTIPLIES TODAY'S ARMS AND LEGS BY (js/anatomy.js skinTone), for make.py to put in the new picture, as the new bodies don't get it: node tools/rig/newbody/tones.mjs <who> [who...]
// Before make.py, once a person. Written in tones.json.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const b = await launch(), F = path.join(HERE, 'tones.json'), all = JSON.parse(fs.readFileSync(F, 'utf8'));
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_newbody', '0'); }); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  for (const who of process.argv.slice(2)) { const r = await p.evaluate(async (who) => { const av = RS.net.makeAvatar({ id: 't' + who, name: '', char: who }), r = av.c.rag; for (let i = 0; i < 900 && !(r.modelLoaded && r.clips && r.digits); i++) await new Promise(q => setTimeout(q, 40)); const T = (await import('./js/anatomy.js')).skinTone(r), f = (x) => (x || [1, 1, 1]).map(v => +v.toFixed(4)); return T && { arm: f(T.gain), leg: f(T.gainL) }; }, who); console.log(who, JSON.stringify(r)); if (r) all[who] = r; }
  fs.writeFileSync(F, JSON.stringify(all));
} finally { await b.close(); }
