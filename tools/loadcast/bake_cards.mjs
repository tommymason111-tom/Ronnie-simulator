// Bakes the map picker's cards (js/howto.js, PLACE CARDS) from the loading screens' own scenes (js/loadscene), so a map's card
// and its loading screen are the same place with the same people:
//   node tools/loadcast/bake_cards.mjs [place,place...]     (needs @napi-rs/canvas: MODS=<folder>/node_modules, see bake_cast.mjs)
// For each place: assets/ink/cards/<place>_{s,w,t}.webp (s: small, 16:10, the thumbnails; w: the 16:10 card; t: the near-square
// card on a phone held upright; x: the squat one on a short phone; b: nobody in it, the FREE ROAM card's street) and <place>_{w,t,x}_life.webp: only the bits of the picture that change as people move, with the
// table of where they go written into howto.js between the CARD_LIFE marks. A card is a window on the scene: V below.
import fs from 'fs'; import crypto from 'crypto'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), OUT = path.join(ROOT, 'assets/ink/cards'), HOW = path.join(ROOT, 'js/howto.js');
const { createCanvas, loadImage, Path2D } = createRequire(path.join(process.env.MODS || HERE, 'x.js'))('@napi-rs/canvas');
globalThis.window = globalThis.self = globalThis; globalThis.LSCARD = 1; globalThis.Path2D = Path2D; globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };
for (const f of ['build', 'inkstreet', 'street', 'cast', 'lewiscar', 'dogs', 'pub', 'garden', 'shop', 'restaurant']) vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'js/loadscene', f + '.js'), 'utf8'), f);
// [the scene's size, the window's left, top and width on it]: the building whole or nearly, its name clear, everybody whole
// (t: the frame's shape changes with the phone, so its top and bottom eighths are only sky and road: they may be cropped off)
const V = {
  pub: { mood: 'day', w: [1920, 1200, 190, 58, 1560], t: [1500, 1501, 338, 300, 900], x: [1920, 1200, 40, 310, 1725], b: [1920, 1200, 215, 262, 1200] },
  garden: { mood: 'day', w: [1920, 1200, 266, 182, 1372], t: [1500, 1501, 325, 350, 900], x: [1920, 1200, 0, 242, 1920] },
  shop: { mood: 'day', w: [1920, 1200, 148, 130, 1440], t: [1500, 1501, 285, 358, 900], x: [1920, 1200, 60, 292, 1720] },
  restaurant: { mood: 'dusk', w: [1920, 1200, 355, 240, 1220], t: [1500, 1501, 280, 322, 860], x: [1920, 1200, 64, 258, 1792] },
};
const SIZE = { w: [1200, 750], t: [1000, 1150], x: [1000, 400], b: [720, 540] }, SMALL = [480, 300], Q = 82, only = (process.argv[2] || '').split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync(HOW, 'utf8'), RE = /(\/\/ CARD_LIFE[^\n]*\n)const CARD_LIFE = (\{.*\});\n/, old = RE.exec(src), LIFE = old ? JSON.parse(old[2]) : {};
const save = (c, f) => { const b = c.toBuffer('image/webp', Q); fs.writeFileSync(path.join(OUT, f), b); return Math.round(b.length / 1024) + ' KB'; };
for (const [place, v] of Object.entries(V)) { if (only.length && !only.includes(place)) continue; const art = {};
  for (const n of PLACES[place].cast(v.mood)) art[n] = await loadImage(path.join(ROOT, 'assets/ink/load', n + '.webp'));
  for (const shape of ['w', 't', 'x', 'b']) { if (!v[shape]) continue;
    const [sw, sh, x0, y0, ww] = v[shape], [CW, CH] = SIZE[shape], k = CW / ww, W = Math.round(sw * k), H = Math.round(sh * k), P = [];
    for (const it = LSBUILD.run({ place, mood: v.mood, W, H, art }, (t, c, m, a) => { const d = createCanvas(c.width, c.height); d.getContext('2d').drawImage(c, 0, 0); P.push([t, d, a]); }); !it.next().done;);
    const card = createCanvas(CW, CH), g = card.getContext('2d'); g.translate(-Math.round(x0 * k), -Math.round(y0 * k));
    // (a cloud that the card's edge would leave a slice of is left out: at the full height, and at the least a phone shows of it)
    const X0 = x0 * k, Y0 = y0 * k, part = (a, t, b) => Math.max(0, Math.min(a.x + a.w, X0 + CW) - Math.max(a.x, X0)) * Math.max(0, Math.min(a.y + a.h, Y0 + b) - Math.max(a.y, Y0 + t)) / (a.w * a.h), m = shape === 't' ? (CH - CW / 1.15) / 2 : 0, slice = (a) => [part(a, 0, CH), part(a, m, CH - m)].some(q => q > 0 && q < 0.6);
    for (const t of ['scene', 'cloud', 'band', 'front']) for (const [n, c, a] of P) if (n === t && !(t === 'cloud' && slice(a))) g.drawImage(c, a.x || 0, a.y || 0);
    if (shape === 'b') { console.log(place, 'bare', save(card, `${place}_b.webp`)); continue; }
    const folk = P.filter(p => p[0] === 'who' || p[0] === 'pet').sort((a, b) => b[2].d - a[2].d), bare = g.getImageData(0, 0, CW, CH);
    // everybody in place, in the frame each is on (blink: eyes shut)
    const pose = (fr = {}, shut = null) => { g.putImageData(bare, 0, 0); for (const [t, c, a] of folk) { if (t === 'who') g.drawImage(c, 0, 0, a.w, a.h, a.x, a.y, a.w, a.h); const q = a.act, [cx, cy] = q.cells[fr[a.n] || 0]; g.drawImage(c, cx, cy, q.w, q.h, a.x + q.x, a.y + q.y, q.w, q.h);
      if (shut === a.n && a.blink) { const b = a.blink; g.drawImage(c, b.cell[0], b.cell[1], b.w, b.h, a.x + b.x, a.y + b.y, b.w, b.h); } } return g.getImageData(0, 0, CW, CH); };
    const rest = pose(), sizes = [save(card, `${place}_${shape}.webp`)];
    if (shape === 'w') { const s = createCanvas(...SMALL), q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(card, 0, 0, ...SMALL); sizes.push(save(s, `${place}_s.webp`)); }
    // what changes when each of them moves: one box a person (and one for their eyes), every frame of it
    const box = (ds) => { let l = 1e9, t = 1e9, r = -1, b = -1; for (const d of ds) for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = (y * CW + x) * 4; if (Math.abs(d.data[i] - rest.data[i]) + Math.abs(d.data[i + 1] - rest.data[i + 1]) + Math.abs(d.data[i + 2] - rest.data[i + 2]) > 12) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } } return r < 0 ? null : [Math.max(0, l - 3), Math.max(0, t - 3), Math.min(CW, r + 4), Math.min(CH, b + 4)]; };
    const bits = [];
    for (const [t, , a] of folk) { const F = a.act.cells.map((c, i) => i ? pose({ [a.n]: i }) : rest), B = box(F.slice(1)); if (B) bits.push({ n: a.n, b: B, f: F, seq: a.act.seq });
      if (t === 'who' && a.blink) { const s = pose({}, a.n), E = box([s]); if (E) bits.push({ n: a.n + '.eyes', b: E, f: [rest, s], ms: a.blink.ms }); } }
    for (const p of bits) for (const q of bits) if (p.n < q.n && p.b[0] < q.b[2] && q.b[0] < p.b[2] && p.b[1] < q.b[3] && q.b[1] < p.b[3]) console.log(`  !! ${place} ${shape}: ${p.n} and ${q.n} share a bit of the picture`, p.b, q.b);
    // packed in rows, a gap between
    const AW = 1024, tab = []; let x = 0, y = 0, rh = 0; for (const p of bits) { const w = p.b[2] - p.b[0], h = p.b[3] - p.b[1], cells = []; for (let i = 0; i < p.f.length; i++) { if (x + w > AW) { x = 0; y += rh + 4; rh = 0; } cells.push([x, y]); x += w + 4; rh = Math.max(rh, h); } tab.push({ at: [p.b[0], p.b[1], w, h], cells, ...(p.seq ? { seq: p.seq } : { ms: p.ms }) }); p.t = cells; }
    const at = createCanvas(AW, y + rh), ag = at.getContext('2d'); for (const p of bits) p.f.forEach((d, i) => { const w = p.b[2] - p.b[0], h = p.b[3] - p.b[1], c = createCanvas(w, h); c.getContext('2d').putImageData(d, -p.b[0], -p.b[1]); ag.drawImage(c, ...p.t[i]); });
    sizes.push(save(at, `${place}_${shape}_life.webp`)); LIFE[`${place}_${shape}`] = tab; console.log(place, shape, `${CW}x${CH}`, sizes.join(', '), `life ${AW}x${y + rh}`, bits.map(b => b.n).join(' ')); } }
// CARD_V, on the end of every card's address: made from the pictures themselves, so it changes when they do (tests/pickers checks it)
const h = crypto.createHash('md5'); for (const n of fs.readdirSync(OUT).filter(n => n.endsWith('.webp')).sort()) h.update(n).update(fs.readFileSync(path.join(OUT, n))); const ver = h.digest('hex').slice(0, 8);
if (old) fs.writeFileSync(HOW, src.replace(RE, (m, a) => `${a}const CARD_LIFE = ${JSON.stringify(LIFE)};\n`).replace(/const CARD_V = '[^']*';/, `const CARD_V = '${ver}';`)); else console.log('(howto.js has no CARD_LIFE line)');
