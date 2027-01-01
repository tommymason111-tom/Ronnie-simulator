// Bakes the drawn headshots (assets/portraits/ink/<id>.webp, 512x512, see-through) from the loading screens' own people
// (cast.mjs), so the leaderboards, profiles, friends and the HUD's faces are the same squad as the pictures of the maps:
//   node tools/loadcast/bake_faces.mjs [id,id...]     (needs @resvg/resvg-js and @napi-rs/canvas: MODS=<folder>/node_modules, see bake_cast.mjs)
// Everyone's framed alike: their hair or hat just under the top edge, their chin at the same height, their shoulders off the bottom.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
import { figure, bodyDefs } from './cast.mjs';
import { MEAN } from '../ink/squadscale.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.OUT || path.join(HERE, '../../assets/portraits/ink'), req = createRequire(path.join(process.env.MODS || HERE, 'x.js')), { Resvg } = req('@resvg/resvg-js'), { createCanvas, loadImage } = req('@napi-rs/canvas');
const GRIN = { mouth: 'grin' }, WHO = { aidan: {}, aidanw: {}, alfie: GRIN, ben: GRIN, chloe: {}, connor: GRIN, dylan: {}, ethan: {}, harry: {}, ian: GRIN, joe: {}, lewis: GRIN, noah: {}, oliver: GRIN, ronnie: {}, tommy: GRIN };
const S = 512, TOP = 0.045, CHIN = 0.83, HEAD = MEAN / 3.4 * 100, only = (process.argv[2] || '').split(',').filter(Boolean);
for (const [who, o] of Object.entries(WHO)) { if (only.length && !only.includes(who)) continue;
  const F = figure(who, { L: { hand: 'rest', to: [0.2, 0.95] }, R: { hand: 'rest', to: [0.2, 0.95] }, ...o }, 8), chin = -(F.H * 100 - HEAD);
  // (the whole person's drawn, then cut: resvg falls over when part of a figure's off its picture; one: some clothes set a fill twice, which it won't have: the first counts, as in a browser)
  const W = 210, UP = 275, H = 287, K = 14, one = (q) => q.replace(/<[a-zA-Z][^>]*>/g, (m) => { const had = new Set(); return m.replace(/\s([\w:-]+)="[^"]*"/g, (a, n) => had.has(n) ? '' : (had.add(n), a)); }), im = await loadImage(new Resvg(one(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="${-W / 2} ${-UP} ${W} ${H}"><defs>${F.defs}${bodyDefs(8)}</defs>${F.svg}</svg>`)).render().asPng());
  // where the hair starts (it stands above the head's own height, a hat more so), then the square round it
  const t = createCanvas(W, H), g0 = t.getContext('2d'); g0.drawImage(im, 0, 0, W, H); const d = g0.getImageData(0, 0, W, H).data; let top = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { top = Math.floor(i / 4 / W) - UP; break; }
  const w = (chin - top) / (CHIN - TOP), c = createCanvas(S, S), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (W / 2 - w / 2) * K, (top - TOP * w + UP) * K, w * K, w * K, 0, 0, S, S);
  const b = c.toBuffer('image/webp', 90); fs.writeFileSync(path.join(OUT, who + '.webp'), b); console.log(who, Math.round(b.length / 1024) + ' KB'); }
