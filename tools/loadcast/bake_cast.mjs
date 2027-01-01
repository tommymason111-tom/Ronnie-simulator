// Bakes the posed squad (poses.mjs) into assets/ink/load/<pose>.webp and js/loadscene/cast.js:
//   node tools/loadcast/bake_cast.mjs [pose,pose...]
// Needs two small packages (npm i @resvg/resvg-js @napi-rs/canvas anywhere, then MODS=<that folder>/node_modules).
// Each picture holds: the person (their moving part cut out of it), then that part in every frame of what they do, then their
// eyes shut. cast.js says where: { w, h: the person; ox, oy: where they stand; act: { x, y, w, h: where the moving part goes on
// them; sy: where its frames start in the picture; n, cols; seq: [[frame, ms]...] }, blink: { x, y, w, h, sy, ms } }
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
import { figure, bodyDefs } from './cast.mjs'; import { POSES, LIFE } from './poses.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), req = createRequire(path.join(process.env.MODS || HERE, 'x.js')), { Resvg } = req('@resvg/resvg-js'), { createCanvas, loadImage } = req('@napi-rs/canvas');
const DRAW = 6, PX = 3, W = 210, UP = 275, DN = 12, IW = W * PX, IH = (UP + DN) * PX, only = (process.argv[2] || '').split(',').filter(Boolean);      // (drawn at 6 px a cm, kept at 3: as tall as anyone's shown on the biggest screen)
const OUT = path.join(ROOT, 'assets/ink/load'), DF = path.join(ROOT, 'js/loadscene/cast.js'); fs.mkdirSync(OUT, { recursive: true });
const DATA = fs.existsSync(DF) ? JSON.parse(fs.readFileSync(DF, 'utf8').match(/= (\{[\s\S]*\});/)[1]) : {};
async function draw(who, pose) { const F = figure(who, pose, 5), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * DRAW}" height="${(UP + DN) * DRAW}" viewBox="${-W / 2} ${-UP} ${W} ${UP + DN}"><defs>${F.defs}${bodyDefs(5)}</defs>${F.svg}</svg>`;
  const im = await loadImage(new Resvg(svg).render().asPng()), c = createCanvas(IW, IH), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, IW, IH); if (pose.cut) g.clearRect(0, Math.round((UP - pose.cut * 100) * PX), IW, IH); return { c, g, H: F.H, d: g.getImageData(0, 0, IW, IH).data }; }
const box = (t) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) if (t((y * IW + x) * 4)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1]; };
const diff = (a, b) => (i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 6;
const join = (l) => { l = l.filter(Boolean); return l.length ? [Math.min(...l.map(b => b[0])), Math.min(...l.map(b => b[1])), Math.max(...l.map(b => b[2])), Math.max(...l.map(b => b[3]))] : null; }, grow = (b, m) => [Math.max(0, b[0] - m), Math.max(0, b[1] - m), Math.min(IW, b[2] + m), Math.min(IH, b[3] + m)];
for (const [name, [who, pose]] of Object.entries(POSES)) { if (only.length && !only.includes(name)) continue; const L = LIFE[name];
  const F = []; for (const ch of L.frames) F.push(await draw(who, { ...pose, ...ch })); const A = F[0], shut = await draw(who, { ...pose, blink: 1 });
  const M = 5, act = grow(join(F.slice(1).map(f => box(diff(A.d, f.d)))), M), bl = L.blink ? grow(box(diff(A.d, shut.d)), 3) : null;
  const all = grow(join([...F, shut].map(f => box(i => f.d[i + 3] > 8))), 2), w = all[2] - all[0], h = all[3] - all[1], aw = act[2] - act[0], ah = act[3] - act[1], gap = 4;
  // the person without the part that moves (all but a thin rim of it, so there's never a crack between the two)
  const base = createCanvas(w, h), bg = base.getContext('2d'); bg.drawImage(A.c, -all[0], -all[1]); bg.clearRect(act[0] - all[0] + M, act[1] - all[1] + M, aw - 2 * M, ah - 2 * M);
  const cols = Math.max(1, Math.floor((Math.max(w, 2 * aw + gap) + gap) / (aw + gap))), rows = Math.ceil(F.length / cols), sy = h + gap, by = sy + rows * (ah + gap), bw = bl ? bl[2] - bl[0] : 0, bh = bl ? bl[3] - bl[1] : 0;
  const o = createCanvas(Math.max(w, cols * (aw + gap) - gap, bw), by + bh), og = o.getContext('2d'); og.drawImage(base, 0, 0);
  F.forEach((f, i) => og.drawImage(f.c, act[0], act[1], aw, ah, (i % cols) * (aw + gap), sy + Math.floor(i / cols) * (ah + gap), aw, ah)); if (bl) og.drawImage(shut.c, bl[0], bl[1], bw, bh, 0, by, bw, bh);
  const buf = o.toBuffer('image/webp', 88); fs.writeFileSync(path.join(OUT, name + '.webp'), buf); if (process.env.PNG) fs.writeFileSync(path.join(process.env.PNG, name + '.png'), o.toBuffer('image/png'));
  DATA[name] = { w, h, ox: W / 2 * PX - all[0], oy: UP * PX - all[1], H: A.H, act: { x: act[0] - all[0], y: act[1] - all[1], w: aw, h: ah, sy, n: F.length, cols, gap, seq: L.seq }, ...(bl ? { blink: { x: bl[0] - all[0], y: bl[1] - all[1], w: bw, h: bh, sy: by, ms: L.blink } } : {}) };
  console.log(name, o.width + 'x' + o.height, (buf.length / 1024).toFixed(0) + ' KB'); }
fs.writeFileSync(DF, `// made by tools/loadcast/bake_cast.mjs: the posed squad for the loading screens (${PX} px a cm): see it for what each number is\nself.CAST_DATA = ${JSON.stringify(DATA)};\n`);
