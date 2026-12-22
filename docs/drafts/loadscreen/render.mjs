// The draft pictures:  node docs/drafts/loadscreen/render.mjs <place> <output folder> [day_9x16,day_16x9,dusk_9x16,dusk_16x9] [scale]
// (needs Playwright: NODE_PATH=<repo>/tests/node_modules if it isn't found). bake_cast.mjs makes the squad.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..'), { chromium } = createRequire(path.join(ROOT, 'tests/package.json'))('playwright');
const place = process.argv[2], OUT = path.resolve(process.argv[3] || '.'), only = (process.argv[4] || '').split(',').filter(Boolean), TYPES = { '.js': 'application/javascript', '.html': 'text/html', '.webp': 'image/webp' };
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
for (const mood of place === 'restaurant' ? ['dusk', 'night'] : ['day', 'dusk']) for (const [n, w, h] of [['9x16', 1080, 1920], ['16x9', 1920, 1080]]) { const id = `${mood}_${n}`; if (only.length && !only.includes(id)) continue;
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 200)));
  await p.route('http://draft.local/**', r => { const u = decodeURIComponent(new URL(r.request().url()).pathname), f = path.join(ROOT, u); return fs.existsSync(f) && f.startsWith(ROOT) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto(`http://draft.local/docs/drafts/loadscreen/index.html?place=${place}&mood=${mood}&ss=${process.argv[5] || 1}${process.env.Q || ''}`); await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 90000 });
  await p.screenshot({ path: path.join(OUT, `${id}.png`) }); console.log(id, await p.evaluate(() => [__ms, __msAll])); await p.close(); }
await b.close();
