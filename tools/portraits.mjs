// THE CHARACTERS' PORTRAITS (assets/portraits/<id>.webp, 240x240, head and shoulders, transparent): rendered from the 3D
// model the game uses now (the rig when the squad.js def has `rig.on`, else its `model`; Tommy's assets/tommy.glb), so a
// new model gets a new face with:   node tools/portraits.mjs [id,id...]     (needs the tests' Playwright; run `npm ci` in tests/)
// Each comes in two widths: the square one, for the round pictures, and assets/portraits/wide/<id>.webp, 480x240, the same head with
// the shoulders carried on either side, for the face tiles (the locker, YOUR CHARACTER): a square in a wider tile ended them in a cut.
// It also writes assets/portraits/sources.json: a hash of each model file, which tests/portraits.test.mjs checks, so a
// portrait made from an older model fails the test until this is run again. aidano is a copy of aidan (the old saved id).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
// BODY=1: the same from their new bodies (js/bodies.js, behind rs_newbody), into portraits/body/ and portraits/wide/body/; today's stay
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
  const S = sources(), NB = process.env.BODY ? 'body/' : ''; if (NB) for (const i in S) S[i].file = `assets/squad/${i}_body.glb`; const only = (process.argv[2] || '').split(',').filter(Boolean), ids = Object.keys(S).filter(i => !only.length || only.includes(i));
  const b = await launch(), p = await newPage(b, { width: 480, height: 480 });
  const dir = path.join(ROOT, 'assets/portraits'), MAN = path.join(dir, NB, 'sources.json'), man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : {}; fs.mkdirSync(path.join(dir, NB), { recursive: true });
  fs.mkdirSync(path.join(dir, 'wide', NB), { recursive: true });
  try {
    await p.goto('http://game.local/tools/portrait_page.html'); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
    for (const id of ids) {
      const urls = await p.evaluate(([f, h]) => window.renderPortrait('/' + f, h), [S[id].file, S[id].h]);
      const [buf, wide] = urls.map(u => Buffer.from(u.split(',')[1], 'base64')), put = (n) => { fs.writeFileSync(path.join(dir, NB, n + '.webp'), buf); fs.writeFileSync(path.join(dir, 'wide', NB, n + '.webp'), wide); };
      put(id); man[id] = { model: S[id].file, hash: hashOf(S[id].file) };
      if (id === 'aidan') { put('aidano'); man.aidano = man.aidan; }
      console.log(id, S[id].file, buf.length, '+', wide.length, 'bytes');
    }
  } finally { await b.close(); }
  fs.writeFileSync(MAN, JSON.stringify(Object.fromEntries(Object.keys(man).sort().map(k => [k, man[k]])), null, 1) + '\n');
}
