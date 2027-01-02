// DYLAN'S DINGERS' STICKERS (js/dingers/stickers.js, assets/dingers/stickers.webp; the owner, 2027-01-01): the list, the sheet's size and the cells agree; two for each of the sixteen and eight for anybody;
// no cell's empty, and none comes within 8 dots of its edge (a sticker on a car would have a slice of its neighbour's). The sheet's size is read in Node; what's in the cells by the browser, a few seconds
import fs from 'node:fs'; import path from 'node:path'; import { launch, ROOT, checker } from './lib/game.mjs'; import { STICKERS, SHEET, cellOf } from '../js/dingers/stickers.js'; import { CARS } from '../js/salad/data.js';
export default async () => {
  const C = checker('stickers'), file = path.join(ROOT, SHEET.src), f = fs.readFileSync(file), u24 = (o) => f.readUIntLE(o, 3) + 1;
  C.ok(STICKERS.length === 40 && STICKERS.length <= SHEET.w * SHEET.h, `forty of them, and room on the sheet (${STICKERS.length})`);
  C.ok(new Set(STICKERS.map(s => s.id)).size === STICKERS.length && new Set(STICKERS.map(s => s.name)).size === STICKERS.length, 'no two have the same id or name');
  for (const s of STICKERS) C.ok(/^[a-z0-9]+$/.test(s.id) && s.name === s.name.toUpperCase() && s.name.length < 16 && (s.who === '' || s.who in CARS), `${s.id}: a plain id, a short name in capitals, somebody we know`);
  for (const w of Object.keys(CARS)) C.ok(STICKERS.filter(s => s.who === w).length === 2, `${w} has two`);
  C.ok(STICKERS.every((s, i) => { const c = cellOf(s.id); return c && c[1] * SHEET.w + c[0] === i && c[0] < SHEET.w && c[1] < SHEET.h; }) && cellOf('nope') === null && cellOf() === null, 'each has its own cell, in order, and a wrong id has none');
  C.ok(f.toString('latin1', 8, 16) === 'WEBPVP8X' && (f[20] & 16) && u24(24) === SHEET.w * SHEET.cell && u24(27) === SHEET.h * SHEET.cell, 'the sheet is as big as SHEET says, and see-through'); C.ok(f.length < 350 * 1024, `the sheet's under 350 KB (${Math.round(f.length / 1024)})`);
  const b = await launch(); try {
    const p = await b.newPage(), R = await p.evaluate(async ({ u, SHEET }) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'), n = SHEET.cell; c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const out = []; for (let i = 0; i < SHEET.w * SHEET.h; i++) { const d = x.getImageData((i % SHEET.w) * n, Math.floor(i / SHEET.w) * n, n, n).data; let full = 0, edge = 0; for (let k = 0; k < n * n; k++) if (d[k * 4 + 3] > 4) { full++; const a = k % n, e = k / n | 0; if (Math.min(a, e, n - 1 - a, n - 1 - e) < 8) edge++; } out.push([full / n / n, edge]); } return out; }, { u: 'data:image/webp;base64,' + f.toString('base64'), SHEET });
    STICKERS.forEach((s, i) => { C.ok(R[i][0] > 0.2, `${s.id}: there's something in its cell (${(R[i][0] * 100).toFixed(0)}% of it)`); C.ok(R[i][1] === 0, `${s.id}: 8 dots clear all round (${R[i][1]} in them)`); });
  } finally { await b.close(); }
  return C.fails;
};
