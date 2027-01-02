// HOW TO PLAY PICTURES: every page picture of every game (the pic: names in menu.js) draws without an error, draws more
// than its background, and never asks the canvas for an emoji over 64px: an iPhone leaves those out of a canvas altogether
// (Prop Hunt's, the Boss Fight's, Imposter's and Free Roam's pages were blank boxes on an iPhone; headless Chrome draws
// them fine, so the size is what's checked)
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('howto'), b = await launch();
  const src = fs.readFileSync(new URL('../js/menu.js', import.meta.url), 'utf8');
  const pics = [...new Set([...src.matchAll(/pic: '([^']+)'/g)].map(m => m[1]))];
  C.ok(pics.length > 20, `only found ${pics.length} pictures in menu.js`);
  try {
    const p = await newPage(b, { width: 700, height: 500 });
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.__howto, null, { timeout: 60000 }); await sleep(500);
    // (5 NIGHTS' are photographs, from a file: asked for first, and given the time to come that the card gives them)
    await p.evaluate(async (pics) => { for (const pic of pics) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 34; window.__howto.drawHowPic(cv, pic, { device: 'phone', squad: [] }); const g = cv.getContext('2d'), blank = () => { const d = g.getImageData(0, 0, 64, 34).data; for (let i = 4; i < d.length; i += 4) if (d[i] !== d[0]) return false; return true; }; for (let t = 0; t < 150 && blank(); t++) await new Promise(r => setTimeout(r, 100)); } }, pics.filter(q => q.startsWith('n5:')));
    const res = await p.evaluate((pics) => {
      const P = CanvasRenderingContext2D.prototype, ft = P.fillText; let big = [];
      P.fillText = function (t, ...a) { const px = parseFloat((this.font.match(/(\d+(?:\.\d+)?)px/) || [])[1]); if (/\p{Extended_Pictographic}/u.test(String(t)) && px > 64) big.push(`${t} at ${px}px`); return ft.call(this, t, ...a); };
      const out = [];
      for (const pic of pics) { big = []; const cv = document.createElement('canvas'); cv.width = 640; cv.height = 340; let err = null;
        const warn = console.warn; console.warn = (...a) => { err = a.join(' '); }; try { window.__howto.drawHowPic(cv, pic, { device: 'phone', squad: [] }); } finally { console.warn = warn; }
        // (more than the background: count the distinct colours across the middle)
        const d = cv.getContext('2d').getImageData(0, 0, 640, 340).data, cols = new Set(); for (let i = 0; i < d.length; i += 4 * 37) cols.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
        out.push({ pic, big: big.slice(0, 2), err, cols: cols.size }); }
      P.fillText = ft; return out; }, pics);
    for (const r of res) {
      C.ok(!r.err, `${r.pic}: drawing it failed: ${r.err}`);
      C.ok(!r.big.length, `${r.pic}: an emoji too big for an iPhone's canvas (it comes out blank): ${r.big.join(', ')}`);
      if (r.pic !== 'squad') C.ok(r.cols > 12, `${r.pic}: the picture is just its background (${r.cols} colours)`);
    }
    console.log(`  ${res.length} pictures drawn`);
    // the game picker's pictures (every game and every place): drawn, no big emoji, and a tap moves them
    // (the places' pictures come from files: asked for by drawing them once, and waited for. Looked at too soon on a slow machine, they were only their background)
    await p.evaluate(async () => { const H = window.__howto, end = performance.now() + 20000, cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; await H.smallCards();
      for (const id of H.PLACE_IDS.filter(H.hasCard)) for (;;) { H.drawArt(cv, 'place', id, { t: 1 }); const d = cv.getContext('2d').getImageData(0, 0, 480, 300).data, cols = new Set(); for (let i = 0; i < d.length; i += 4 * 37) cols.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
        if (cols.size > 40 || performance.now() > end) break; await new Promise(r => setTimeout(r, 100)); } });
    const art = await p.evaluate(() => {
      const P = CanvasRenderingContext2D.prototype, ft = P.fillText; let big = [];
      P.fillText = function (t, ...a) { const px = parseFloat((this.font.match(/(\d+(?:\.\d+)?)px/) || [])[1]); if (/\p{Extended_Pictographic}/u.test(String(t)) && px > 64) big.push(`${t} at ${px}px`); return ft.call(this, t, ...a); };
      const H = window.__howto, out = [], px = (cv) => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      const jobs = [...H.MODE_IDS.map(id => ['mode', id]), ...H.PLACE_IDS.map(id => ['place', id]), ['mode', 'runpub', 'runpub1'], ['mode', 'runpub', 'runpub3'], ['mode', 'eatoff', 'bulkoff2'], ['mode', 'eatoff', 'bulkoffr'], ['mode', 'imposter', 'imposter2'], ['mode', 'roam', 'roam0']];
      for (const [kind, id, v] of jobs) { big = []; const cv = document.createElement('canvas'); cv.width = 480; cv.height = 300; let err = null; const warn = console.warn; console.warn = (...a) => { err = a.join(' '); };
        try { H.drawArt(cv, kind, id, { t: 1, v }); const a = px(cv), cols = new Set(); for (let i = 0; i < a.length; i += 4 * 37) cols.add((a[i] >> 4) + ',' + (a[i + 1] >> 4) + ',' + (a[i + 2] >> 4));
          H.drawArt(cv, kind, id, { t: 1, k: 1, p: 0.5, v, sel: true }); const b2 = px(cv); let diff = 0; for (let i = 0; i < a.length; i += 4 * 11) if (Math.abs(a[i] - b2[i]) + Math.abs(a[i + 1] - b2[i + 1]) > 30) diff++;
          out.push({ id: `${kind} ${id}${v ? ' ' + v : ''}`, cols: cols.size, diff, big: big.slice(0, 2), err }); } finally { console.warn = warn; } }
      P.fillText = ft; return out; });
    C.ok(art.length >= 17, `only ${art.length} picker pictures`);
    for (const r of art) { C.ok(!r.err, `${r.id}: drawing it failed: ${r.err}`); C.ok(!r.big.length, `${r.id}: an emoji too big for an iPhone's canvas: ${r.big}`); C.ok(r.cols > (/grid/.test(r.id) ? 20 : 40), `${r.id}: hardly a picture (${r.cols} colours)`); C.ok(r.diff > 200, `${r.id}: a tap barely changes it (${r.diff})`); }
    console.log(`  ${art.length} picker pictures drawn`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
