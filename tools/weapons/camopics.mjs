// The GUN LOCKER's pictures (js/camopics.js), photographed off the page itself as it draws them live (js/camopage.js shoot(), js/camoart.js, js/camoaddons.js):
//   node tools/weapons/camopics.mjs [camo,camo...]      all of them, or only these (the patterns are always made again): 2 minutes for the lot
// Writes assets/camos/<camo>.webp (thirteen guns, 3 across; plain: in no camo), assets/camos/patterns.webp, and the table in js/camopics.js: run it after a gun, a camo or what stands
// off one has changed, or there's a new one. tests/pagepics.test.mjs says when it's needed.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { launch, newPage, sleep, ROOT } from '../../tests/lib/game.mjs';
const only = (process.argv[2] || '').split(',').filter(Boolean), OUT = path.join(ROOT, 'assets/camos'), JS = path.join(ROOT, 'js/camopics.js'), Q = 0.92; fs.mkdirSync(OUT, { recursive: true });
const old = JSON.parse(/const MADE = (\{.*\});/.exec(fs.readFileSync(JS, 'utf8'))[1]), b = await launch(), p = await newPage(b, { width: 390, height: 844, dsf: 2 });
await p.addInitScript(() => { window.__camoLive = 1; }); await p.goto('http://game.local/index.html'); await p.waitForFunction(() => window.LobbyUI && document.querySelector('.playbtn'), null, { timeout: 60000 }); await sleep(1500);
const { CELL, COLS, TILE, TCOLS } = await p.evaluate(async () => { const { CELL, COLS, TILE, TCOLS } = await import('/js/camopics.js'); return { CELL, COLS, TILE, TCOLS }; });
await p.evaluate(() => { document.querySelector('.playbtn').click(); LobbyUI.act.go('camo'); });
const until = async (f, a) => { for (let n = 0; n < 600; n++) { if (await p.evaluate(f, a)) return; await sleep(100); } throw new Error('never came: ' + a); }, save = (n, u) => fs.writeFileSync(path.join(OUT, n + '.webp'), Buffer.from(u.split(',')[1], 'base64'));
await until(async () => (await import('/js/camopage.js')).state().live); const { camos, guns, pats, size } = await p.evaluate(async () => { const K = await import('/js/camos.js'), { GUN_IDS } = await import('/js/progress.js'), THREE = await import('three'), { newGun } = await import('/js/sndkit.js'), { gunReady } = await import('/js/gunsahead.js');
  const size = []; for (const g of GUN_IDS) { await gunReady(g, true); const o = newGun(g); o.userData.lodLock = 0; const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); size.push([s.x, s.y, s.z].map(v => +v.toFixed(4))); }
  return { camos: K.CAMOS.map(c => c.id), guns: GUN_IDS, pats: [...new Set(K.CAMOS.flatMap(c => GUN_IDS.map(g => K.camoKey(c.id, g))))], size }; });
const all = [...camos, 'plain'], half = {}; for (const id of all) { if (only.length && !only.includes(id)) { half[id] = (old.half || {})[id]; continue; }
  const r = await p.evaluate(async ([id, [W, H], cols, q]) => { const A = await (await import('/js/camopage.js')).shoot(id), c = document.createElement('canvas'); if (!A || A.length !== 13) throw new Error(id + ': ' + (A && A.length)); c.width = W * cols; c.height = H * Math.ceil(A.length / cols); const g = c.getContext('2d');
    A.forEach((k, i) => g.drawImage(k, i % cols * W, Math.floor(i / cols) * H)); return { u: c.toDataURL('image/webp', q), h: A.map(k => +k.half.toFixed(4)) }; }, [id, CELL, COLS, Q]); save(id, r.u); half[id] = r.h; console.log(id, Math.round(r.u.length * 0.75 / 1024) + ' KB'); }
save('patterns', await p.evaluate(async ([pats, [W, H], cols, q]) => { const { camoPicture } = await import('/js/camos.js'), c = document.createElement('canvas'); c.width = W * cols; c.height = H * Math.ceil(pats.length / cols); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (const [i, k] of pats.entries()) { const [id, on] = k.split(':'), big = await camoPicture(id, on || 'silenced'); g.drawImage(big, 0, 0, big.width * 0.92, big.width * 0.92 * H / W, i % cols * W, Math.floor(i / cols) * H, W, H); } return c.toDataURL('image/webp', q); }, [pats, TILE, TCOLS, Q]));
const v = crypto.createHash('sha256'); for (const f of [...all, 'patterns']) v.update(fs.readFileSync(path.join(OUT, f + '.webp'))); const s = fs.readFileSync(JS, 'utf8');
fs.writeFileSync(JS, s.replace(/const MADE = \{.*\};/, () => `const MADE = ${JSON.stringify({ v: v.digest('hex').slice(0, 8), camos: all, guns, pats, half, size })};`)); if (p.errors.length) console.log(p.errors.slice(0, 3)); await b.close(); process.exit(0);
