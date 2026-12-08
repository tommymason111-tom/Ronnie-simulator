// Reference sheets for the guns (tools/weapons/studio.js does the drawing, from the game's own models):
//   node tools/weapons/sheet.mjs [ids...] [--out DIR] [--docs] [--which views,parts,turn]
// writes DIR/<id>_views.png and DIR/<id>_parts.png (default: ./sheets), and with --docs light WebP copies into
// docs/weapons/. Uses the tests' browser set-up (tests/lib/game.mjs: three.js from tests/node_modules).
import fs from 'fs';
import path from 'path';
import { launch, newPage, ROOT } from '../../tests/lib/game.mjs';

const args = process.argv.slice(2), docs = args.includes('--docs'), oi = args.indexOf('--out'), OUT = oi >= 0 ? args[oi + 1] : path.join(process.cwd(), 'sheets');
const wi = args.indexOf('--which'), WHICH = wi >= 0 ? args[wi + 1] : 'views,parts';
const ids = args.filter((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1) && (wi < 0 || i !== wi + 1)).flatMap(a => a.split(',')).filter(Boolean);
fs.mkdirSync(OUT, { recursive: true }); if (docs) fs.mkdirSync(path.join(ROOT, 'docs/weapons'), { recursive: true });
const b = await launch(), p = await newPage(b, { width: 1800, height: 1200 }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://game.local/tools/weapons/studio.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 120000 });
const all = ids.length ? ids : await p.evaluate(async () => Object.keys((await import('/js/weapons/asset.js')).WPN));
for (const id of all) {
  const r = await p.evaluate(([id, w]) => window.sheet(id, w), [id, WHICH]);
  for (const k of Object.keys(r)) { const buf = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, `${id}_${k}.png`), buf); }
  if (docs) { const w = await p.evaluate(async (r) => { const out = {}; for (const k of Object.keys(r)) { const im = new Image(); im.src = r[k]; await im.decode(); const c = document.createElement('canvas'); c.width = 1440; c.height = 960; c.getContext('2d').drawImage(im, 0, 0, 1440, 960); out[k] = c.toDataURL('image/webp', 0.82); } return out; }, r);
    for (const k of Object.keys(w)) fs.writeFileSync(path.join(ROOT, 'docs/weapons', `${id}_${k}.webp`), Buffer.from(w[k].split(',')[1], 'base64')); }
  console.log('sheet', id);
}
if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 5).join(' | '));
await b.close();
