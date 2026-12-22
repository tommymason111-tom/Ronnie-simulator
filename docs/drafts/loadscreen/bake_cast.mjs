// Bakes the posed squad (poses.mjs) into cast/<pose>.webp and cast/data.js:  node docs/drafts/loadscreen/bake_cast.mjs [pose,pose...]
// Needs two small packages (npm i @resvg/resvg-js @napi-rs/canvas anywhere, then MODS=<that folder>/node_modules).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
import { figure, bodyDefs } from './cast.mjs'; import { POSES } from './poses.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), req = createRequire(path.join(process.env.MODS || HERE, 'x.js')), { Resvg } = req('@resvg/resvg-js'), { createCanvas, loadImage } = req('@napi-rs/canvas');
const PX = 5, W = 190, UP = 225, DN = 12, only = (process.argv[2] || '').split(',').filter(Boolean), OUT = path.join(HERE, 'cast'), DF = path.join(OUT, 'data.js'); fs.mkdirSync(OUT, { recursive: true });
const DATA = fs.existsSync(DF) ? JSON.parse(fs.readFileSync(DF, 'utf8').match(/= (\{[\s\S]*\});/)[1]) : {};
for (const [name, [who, pose]] of Object.entries(POSES)) { if (only.length && !only.includes(name)) continue;
  const F = figure(who, pose, PX), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * PX}" height="${(UP + DN) * PX}" viewBox="${-W / 2} ${-UP} ${W} ${UP + DN}"><defs>${F.defs}${bodyDefs(PX)}</defs>${F.svg}</svg>`;
  const im = await loadImage(new Resvg(svg).render().asPng()), c = createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 5, h = y1 - y0 + 5, o = createCanvas(w, h); o.getContext('2d').drawImage(c, 2 - x0, 2 - y0); const buf = o.toBuffer('image/webp', 90); fs.writeFileSync(path.join(OUT, name + '.webp'), buf); if (process.env.PNG) fs.writeFileSync(path.join(process.env.PNG, name + '.png'), o.toBuffer('image/png'));
  DATA[name] = { w, h, ox: W / 2 * PX - x0 + 2, oy: UP * PX - y0 + 2, H: F.H }; console.log(name, w, h, (buf.length / 1024).toFixed(0) + ' KB'); }
fs.writeFileSync(DF, `// made by bake_cast.mjs: the posed squad (${PX} px a cm; ox, oy = where they stand in the picture)\nwindow.CAST_DATA = ${JSON.stringify(DATA)};\n`);
