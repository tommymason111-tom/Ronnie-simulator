// A gun close up, by the game's own code: node tools/weapons/look.mjs <gun> <out.png> [--old] [--both] [--lod 1] [--size 1400x620] [--cols 1] "az,el,wide,x,y,z" ...
import fs from 'fs';
import { launch, newPage } from '../../tests/lib/game.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); if (i < 0) return d; return A.splice(i, 2)[1]; }, flag = (k) => { const i = A.indexOf('--' + k); if (i < 0) return false; A.splice(i, 1); return true; };
const old = flag('old'), both = flag('both'), lod = +opt('lod', 0), [w, h] = opt('size', '1400x620').split('x').map(Number), cols = +opt('cols', 1), bones = JSON.parse(opt('bones', 'null')), [id, out, ...V] = A, views = (V.length ? V : ['-90,4,0.95,0,0.02,-0.13', '90,4,0.95,0,0.02,-0.13']).map(v => v.split(',').map(Number));
const b = await launch(), p = await newPage(b, { width: 800, height: 600 }); p.on('pageerror', e => console.log('page error:', e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 600)); });
await p.goto('http://game.local/tools/weapons/look.html'); await p.waitForFunction(() => window.lookReady, null, { timeout: 60000 });
const pics = []; for (const view of views) for (const o of both ? [true, false] : [old]) pics.push(await p.evaluate(([id, o]) => window.shot(id, o), [id, { old: o, view, w, h, lod, bones }]));
const png = await p.evaluate(async ([P, w, h, cols]) => { const c = document.createElement('canvas'); c.width = w * cols; c.height = h * Math.ceil(P.length / cols); const g = c.getContext('2d'); for (let i = 0; i < P.length; i++) { const im = new Image(); im.src = P[i]; await im.decode(); g.drawImage(im, (i % cols) * w, Math.floor(i / cols) * h); } return c.toDataURL('image/png'); }, [pics, w, h, cols]);
fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); await b.close();
