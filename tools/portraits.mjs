// THE CHARACTERS' PORTRAITS (assets/portraits/<id>.webp, 240x240, head and shoulders, transparent): rendered from the 3D
// model the game uses now (the rig when the squad.js def has `rig.on`, else its `model`; Tommy's assets/tommy.glb), so a
// new model gets a new face with:   node tools/portraits.mjs [id,id...]     (needs the tests' Playwright; run `npm ci` in tests/)
// It also writes assets/portraits/sources.json: a hash of each model file, which tests/portraits.test.mjs checks, so a
// portrait made from an older model fails the test until this is run again. aidano is a copy of aidan (the old saved id).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { launch, newPage, ROOT } from '../tests/lib/game.mjs';
export const hashOf = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 16);
// who uses which model file (and the height their body is scaled to), straight from squad.js
export function sources() {
  const src = fs.readFileSync(path.join(ROOT, 'js/squad.js'), 'utf8'), out = { tommy: { file: 'assets/tommy.glb', h: 1.72 } };
  const starts = [...src.matchAll(/^  ([a-z]+): \{$/gm)];
  starts.forEach((m, i) => { const blk = src.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : src.indexOf('\n};', m.index));
    const rig = blk.match(/rig: \{ on: true, model: '\.\/([^']+)'/), model = blk.match(/\n    model: '\.\/([^']+)'/), h = blk.match(/modelBody: \{ h: ([\d.]+)/);
    if (model) out[m[1]] = { file: rig ? rig[1] : model[1], h: h ? +h[1] : 1.78 }; });
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const S = sources(), only = (process.argv[2] || '').split(',').filter(Boolean), ids = Object.keys(S).filter(i => !only.length || only.includes(i));
  const b = await launch(), p = await newPage(b, { width: 480, height: 480 });
  const dir = path.join(ROOT, 'assets/portraits'), man = fs.existsSync(path.join(dir, 'sources.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'sources.json'), 'utf8')) : {};
  try {
    await p.goto('http://game.local/tools/portrait_page.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
    for (const id of ids) {
      const url = await p.evaluate(([f, h]) => window.renderPortrait('/' + f, h), [S[id].file, S[id].h]);
      const buf = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(dir, id + '.webp'), buf); man[id] = { model: S[id].file, hash: hashOf(S[id].file) };
      if (id === 'aidan') { fs.writeFileSync(path.join(dir, 'aidano.webp'), buf); man.aidano = man.aidan; }
      console.log(id, S[id].file, buf.length, 'bytes');
    }
  } finally { await b.close(); }
  fs.writeFileSync(path.join(dir, 'sources.json'), JSON.stringify(Object.fromEntries(Object.keys(man).sort().map(k => [k, man[k]])), null, 1) + '\n');
}
