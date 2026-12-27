// Bakes the loading screens' pictures (js/loadink.js) from their scenes (js/loadscene/), so nothing's drawn on the device while a
// level loads:   node tools/loadcast/bake_load.mjs [place,place...] [shape,shape...]     (needs @napi-rs/canvas: MODS=<folder>/node_modules, see bake_cast.mjs)
// For each place, time of day and shape of screen: assets/ink/loading/<place>_<mood>_<shape>.webp, the whole picture with everybody
// in it (it's complete on its own), and the same name .bin: what goes over it to make it move, in one file (a header of what goes
// where, then the pictures one after another): the street again without them behind everyone ('under'), clouds and what hides them
// ('band'), cars and what stands in front, the people's and dogs' frames. Written into loadink.js between the PICS marks: a print of
// each pair (on the end of their addresses, so a changed picture's never an old saved one) and a tiny copy; small_<shape>.json is a bigger one of each (2-3 KB), shown a little blurred until the real one's here.
// OUT=<a folder>: only the pictures, put there to look at; nothing in the game changes. A place loadink.js still has in OLD is left alone.
// The Oysterfleet by day is made twice, with Tommy and with Joe on the same spot (WHO: pub_day_<shape> and pub_day_joe_<shape>); a load fetches one of them.
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import crypto from 'crypto'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), OUT = process.env.OUT || path.join(ROOT, 'assets/ink/loading'), INK = path.join(ROOT, 'js/loadink.js');
const { createCanvas, loadImage, Path2D } = createRequire(path.join(process.env.MODS || HERE, 'x.js'))('@napi-rs/canvas');
globalThis.window = globalThis.self = globalThis; globalThis.Path2D = Path2D; globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };
const OLD = JSON.parse((fs.readFileSync(INK, 'utf8').match(/const OLD = (\[[^\]]*\])/) || ['', '[]'])[1].replace(/'/g, '"'));
for (const f of ['build', 'inkstreet', 'street', 'cast', 'lewiscar', 'dogs', 'pub', 'garden', 'shop', 'restaurant', 'cage', 'bowlcast', 'inkform', 'bowlcars', 'bowl']) if (!OLD.includes(f)) vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js/loadscene', f + '.js'), 'utf8'), f);
// the shapes (loadink.js SHAPES: the nearest one's used, filled to the edges of the screen): tall and short phones, a tablet upright
// and on its side, a computer, a very wide window, a phone on its side (its pint and line share a row)
export const SHAPES = { a: [1206, 2610], b: [1200, 2088], c: [1680, 2240], d: [2480, 1550], e: [2560, 1422], f: [2560, 1164], g: [2560, 1030], s: [1960, 2020], r: [2532, 1170] };
const PL = { pub: ['day', 'dusk'], garden: ['day', 'dusk'], shop: ['day', 'dusk'], restaurant: ['dusk', 'night'], cage: ['dusk', 'night'], bowl: ['dusk', 'night'] }, WHO = { pub_day: ['', 'joe'] }, Q = +(process.env.Q || 80); for (const p of OLD) delete PL[p];
const [ps, ss] = [2, 3].map(i => (process.argv[i] || '').split(',').filter(Boolean)); fs.mkdirSync(OUT, { recursive: true });
const RE = /(\/\/ PICS \([^\n]*\n)  const PICS = (\{.*\});\n/, src = fs.readFileSync(INK, 'utf8'), old = RE.exec(src), PICS = old ? JSON.parse(old[2]) : {};
const box = (c, y0 = 0) => { const { width: w, height: h } = c, d = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, e = -1, f = -1; for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 3) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; f = y; } return [a, b, e + 1, f + 1]; };
// (only the picture out of a webp file: its colour notes are longer than a tiny one)
const bare = (b) => { for (let i = 12; i < b.length;) { const n = b.readUInt32LE(i + 4), e = i + 8 + n + (n & 1); if (b.toString('latin1', i, i + 4) === 'VP8 ') { const h = Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'); h.writeUInt32LE(4 + e - i, 4); return Buffer.concat([h, b.subarray(i, e)]); } i = e; } return b; };
const cut = (c, x, y, w, h) => { const d = createCanvas(w, h); d.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); return d; };
for (const [place, moods] of Object.entries(PL)) { if (ps.length && !ps.includes(place)) continue;
  for (const mood of moods) for (const who of WHO[place + '_' + mood] || ['']) { const art = {}; for (const n of PLACES[place].cast(mood, who)) art[n] = await loadImage(path.join(ROOT, 'assets/ink/load', n + '.webp'));
    for (const [shape, [W, H]] of Object.entries(SHAPES)) { if (ss.length && !ss.includes(shape)) continue;
      const P = [], it = LSBUILD.run({ place, mood, who, W, H, row: shape === 'r', art }, (k, c, t, about) => { const d = createCanvas(c.width, c.height); d.getContext('2d').drawImage(c, 0, 0); P.push({ k, c: d, ...about }); }); let r; do r = it.next(); while (!r.done);
      const of = (k) => P.filter(p => p.k === k), clean = of('scene')[0].c, still = cut(clean, 0, 0, W, H), g = still.getContext('2d'), out = [], folk = P.filter(p => p.k === 'who' || p.k === 'pet' || p.k === 'move').sort((a, b) => b.d - a.d);
      // the clouds where they start from, the street over them; then everybody, as they are in the first frame of what they do
      const cl = of('cloud'); for (const c of cl) g.drawImage(c.c, c.x, c.y); if (cl.length) g.drawImage(of('band')[0].c, 0, 0);
      let rects = []; for (const p of folk) { const f = createCanvas(p.w, p.h), q = f.getContext('2d'), a = p.act, [cx, cy] = a ? a.cells[0] : []; if (!a) q.drawImage(p.c, 0, 0); if (p.k === 'who') q.drawImage(p.c, 0, 0, p.w, p.h, 0, 0, p.w, p.h); if (a) q.drawImage(p.c, cx, cy, a.w, a.h, a.x, a.y, a.w, a.h); g.drawImage(f, p.x, p.y);
        const [l, t, e, b] = box(f), m = 6; rects.push([Math.max(0, p.x + l - m), Math.max(0, p.y + t - m), Math.min(W, p.x + e + m), Math.min(H, p.y + b + m)]); }
      // the street behind them (people close together share a piece)
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) { rects[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; rects.splice(j, 1); i = -1; break; } }
      for (const [l, t, e, b] of rects) out.push({ k: 'under', x: l, y: t, w: e - l, h: b - t, c: cut(clean, l, t, e - l, b - t) });
      // the sky behind the clouds, the clouds, and only as much of the street over them as they can ever go behind
      for (const c of cl) { const x = Math.max(0, c.x - 2), y = Math.max(0, c.y - 2), w = Math.min(W, c.x + c.w + 2) - x, h = Math.min(H, c.y + c.h + 2) - y; if (w > 0 && h > 0) out.push({ k: 'under', x, y, w, h, c: cut(clean, x, y, w, h) }); }
      if (cl.length) { out.push(...cl); const lo = Math.max(...cl.map(c => c.y + c.h)), b = of('band')[0], [l, t, e] = box(b.c), y0 = Math.max(0, t - 1), y1 = Math.min(b.h, Math.ceil(lo) + 1); if (y1 > y0) { const c = cut(b.c, 0, y0, W, y1 - y0), [bl, , be] = box(c); if (be > bl) out.push({ k: 'band', x: bl, y: y0, w: be - bl, h: y1 - y0, c: cut(c, bl, 0, be - bl, y1 - y0) }); } }
      for (const p of of('car')) out.push(p); for (const p of of('front')) { const [l, t, e, b] = box(p.c); if (e > l) out.push({ k: 'front', x: p.x + l, y: p.y + t, w: e - l, h: b - t, c: cut(p.c, l, t, e - l, b - t) }); } out.push(...folk);
      const name = [place, mood, ...(who ? [who] : []), shape].join('_'), pic = still.toBuffer('image/webp', Q), bufs = out.map(p => p.c.toBuffer('image/webp', Q)); let at = 0;
      const head = Buffer.from(JSON.stringify({ W, H, ...r.value, parts: out.map((p, i) => { const { c, ...q } = p, z = { ...q, o: at, len: bufs[i].length }; at += z.len; return z; }) })), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
      const bin = Buffer.concat([len, head, ...bufs]); fs.writeFileSync(path.join(OUT, name + '.webp'), pic); fs.writeFileSync(path.join(OUT, name + '.bin'), bin);
      PICS[name] = [crypto.createHash('md5').update(pic).update(bin).digest('hex').slice(0, 8), ''];
      const by = {}; out.forEach((p, i) => { by[p.k] = (by[p.k] || 0) + bufs[i].length; }); console.log(name, `${W}x${H}`, `still ${Math.round(pic.length / 1024)} KB, moving ${Math.round(bin.length / 1024)} KB (${Object.entries(by).map(([k, n]) => k + ' ' + Math.round(n / 1024)).join(', ')}, header ${head.length})`); } } }
if (process.env.OUT) process.exit();
// the stand-ins: a small copy of every picture of a shape, in one file a shape (small_<shape>.json), fetched before anything else
for (const [shape, [W, H]] of Object.entries(SHAPES)) { const o = {}, w = W > H ? 160 : 128, h = Math.round(w * H / W);
  for (const [place, moods] of Object.entries(PL)) for (const mood of moods) for (const who of WHO[place + '_' + mood] || ['']) { const n = [place, mood, ...(who ? [who] : []), shape].join('_'); let c = await loadImage(path.join(OUT, n + '.webp')), q = c.width; while (q > w * 2) { q = Math.ceil(q / 2); const d = createCanvas(q, Math.round(q * H / W)); d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); c = d; }
    const d = createCanvas(w, h), g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); o[n] = bare(d.toBuffer('image/webp', 45)).toString('base64'); 
    // (and its colours in a coarse grid, 8 across upright and 12 on its side, three hex digits each: the very first frame, in CSS alone, nothing to decode)
    const X = W > H ? 12 : 8, Y = Math.round(X * H / W), px = g.getImageData(0, 0, w, h).data; let hex = ''; for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const t = [0, 0, 0]; let m = 0; for (let v = Math.floor(y * h / Y); v < Math.floor((y + 1) * h / Y); v++) for (let u = Math.floor(x * w / X); u < Math.floor((x + 1) * w / X); u++) { for (let c = 0; c < 3; c++) t[c] += px[(v * w + u) * 4 + c]; m++; } hex += t.map(c => Math.round(c / m / 17).toString(16)).join(''); } PICS[n][1] = hex; }
  const s = JSON.stringify(o); fs.writeFileSync(path.join(OUT, `small_${shape}.json`), s); PICS['small_' + shape] = [crypto.createHash('md5').update(s).digest('hex').slice(0, 8)]; console.log(`small_${shape} ${w}x${h}, ${Object.keys(o).length} in ${Math.round(s.length / 1024)} KB`); }
if (old) fs.writeFileSync(INK, src.replace(RE, (m, a) => `${a}  const PICS = ${JSON.stringify(PICS)};\n`)); else console.log('(loadink.js has no PICS line)');
