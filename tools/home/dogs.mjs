// LEWIS'S TWO DOGS FOR THE LOBBY'S STREET (js/lobbylife.js): node tools/home/dogs.mjs -> assets/home/life_dogs.webp
// js/loadscene/dogs.js draws them; here they're put in one strip, in the street's evening light: each row 8 steps of a trot, then 4 of
// sitting there wagging: the curly one above, the black one below. Each picture's 210x180, the feet 12 up from the bottom
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire('/')('playwright'), b = await chromium.launch(), p = await b.newPage();
await p.setContent('<canvas></canvas>'); await p.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'js/loadscene/dogs.js'), 'utf8') });
const out = await p.evaluate(() => { const W = 210, H = 180, c = document.querySelector('canvas'); c.width = W * 12; c.height = H * 2; const g = c.getContext('2d'), D = window.DOGS, at = (i, r, w) => { g.save(); g.beginPath(); g.rect(i * W, r * H, W, H); g.clip(); D[r ? 'black' : 'curly'](g, { x: (i + 0.5) * W, y: (r + 1) * H - 12, s: 200, dir: 1, lw: 2.6, ...w }); g.restore(); };
  for (let r = 0; r < 2; r++) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; at(i, r, { pose: 'stand', run: a, wag: 0.16 * Math.sin(a * 2), nod: 0.03 * Math.sin(a * 2) }); } for (let i = 0; i < 4; i++) at(8 + i, r, r ? { pose: 'stand', wag: 0.34 * [0, 1, 0, -1][i] } : { pose: 'sit', tilt: [0.09, 0.05, 0.0, 0.05][i] }); }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(28,34,96,.26)'; g.fillRect(0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.86); });
fs.writeFileSync(path.join(ROOT, 'assets/home/life_dogs.webp'), Buffer.from(out.split(',')[1], 'base64')); await b.close(); console.log(Math.round(fs.statSync(path.join(ROOT, 'assets/home/life_dogs.webp')).size / 1024) + ' KB');
