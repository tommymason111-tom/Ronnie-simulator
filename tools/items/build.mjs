// THE ITEM PIPELINE (the owner's Tripo item models, 2026-12-21): one raw model in, one game-ready model out.
//
//   cd tools && npm install            (once: gltf-transform, meshoptimizer, sharp)
//   RAW=<folder of the owner's .glb files> node items/build.mjs <name ...>     (or --all; --list to see the names)
//
// The recipe for a whole batch: docs/remodel/items.md. Each model's settings are in tools/items/items.json (its name is
// the key; `src` is the raw file). What it does, in order:
//  1. reads the raw model (Tripo: one mesh, one 2048 JPEG, the model 1 unit across, standing on y = 0);
//  2. turns it (`rot`, degrees) and sizes it to the old item's size in metres (`fit`: the box's size on the axes given,
//     `axis` the one that sets a uniform scale, or every axis given on its own with `free`), then moves its box's
//     middle to `centre` (the old item's: grips, hold and spawns are worked out from it);
//  3. a colour for every point (the picture's, softened: what a far shape and a bite's cut face are coloured with);
//  4. the PRINT (`print`): a can's, bottle's or pint's wrap (`wrap`: the band `y` (fractions of the height) all the way
//     round, the front at +z, u 0..1 once round, v 0 at the top of the band) or a beer mat's two faces (`disc`: left half
//     of the label picture the top face, right half the bottom one) cut out into a primitive of its own, `print`, with
//     the label's uv: tools/items/labels.mjs makes its labels from the reference pictures and the game lays them on there;
//  5. GLASS (`glass`): a pint's drink (`liquid`: the shape moved in by the glass's wall, coloured from its picture, the
//     baked-in print painted out with each height's own colour) and the glass round it (`shell`: see-through, the
//     print on it, the top of the head left open); an empty glass (`liquid: false`) is all shell;
//  6. a lighter level of detail (`lod1`: the same points, fewer triangles; not for food, foods.js makes its far shapes);
//  7. the picture resized to `tex` (what the item needs on a phone's screen), its gaps filled from the pieces' edges
//     (no background bleeding into the seams further away), as WebP; positions and the rest quantised and meshopt
//     compressed;
//  8. writes assets/items/<name>.glb and prints what it made (triangles, bytes, picture size).
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { shape, io } from './shape.mjs';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const SPECS = JSON.parse(fs.readFileSync(path.join(HERE, 'items.json'), 'utf8'));
const RAW = process.env.RAW || '';
const OUT = process.env.OUT || path.join(ROOT, 'assets/items');
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;

const args = process.argv.slice(2);
if (!args.length || args.includes('--list')) { console.log('items:', Object.keys(SPECS).filter(k => !k.startsWith('_')).join(' ')); process.exit(0); }
const names = args.includes('--all') ? Object.keys(SPECS).filter(k => !k.startsWith('_')) : args;
if (!RAW) { console.error('RAW=<folder of the raw .glb files> node items/build.mjs <name>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const report = [];
for (const name of names) { const spec = SPECS[name]; if (!spec) { console.error('no such item in items.json:', name); process.exit(1); } report.push(await build(name, spec)); }
console.table(report);

// ---------------------------------------------------------------------------------------------------------------
async function build(name, spec) {
  const rawBytes = fs.statSync(path.join(RAW, spec.src)).size;
  // 1-2. read, turned, sized, centred; the print found (shape.mjs, shared with labels.mjs)
  const { P, N, I, UV, n, T, img, tex0, doc, b, H, y0, fN, fy, rMax, pr, printTris, band, inBand, uvOf } = await shape(spec, RAW);

  // (delight: the pale light baked into the raw picture taken out, before anything is coloured from it)
  if (spec.delight && img && UV) await delight(spec.delight, img, tex0, { P, I, UV, y0, H });

  // 3. a colour for every point: the picture softened (a 64 x 64 copy), sRGB to linear
  const C = new Float32Array(n * 3).fill(0.8);
  if (img && UV) { const soft = await sharp(Buffer.from(tex0.getImage())).removeAlpha().resize(64, 64, { kernel: 'cubic' }).raw().toBuffer();
    for (let i = 0; i < n; i++) { const c = sample(soft, 64, 64, 3, UV[i * 2], UV[i * 2 + 1]); for (let e = 0; e < 3; e++) C[i * 3 + e] = lin(levels(c[e], spec.levels) / 255); } }
  else if (spec.colour) { const c = hex(spec.colour); for (let i = 0; i < n; i++) C.set(c, i * 3); }

  // the parts: { name, tris, uvs(t) -> its three print uvs, or none for the model's own picture, shrink/grow (metres) }
  const parts = [], isP = new Uint8Array(T); for (const t of printTris) isP[t] = 1;
  const all = [...Array(T).keys()], printUV = (t) => uvOf(t);
  if (spec.glass) {
    // 5. glass: the drink inside it (its print on it, at the label's own resolution) and the glass round it
    const g = spec.glass, wall = g.wall || 0.0022;
    if (g.liquid !== false) {
      if (g.paint) {      // (the baked-in print painted out of the points' colours: each height's middle colour)
        const bins = 40, ring = Array.from({ length: bins }, () => []), binOf = (i) => Math.min(bins - 1, Math.max(0, Math.floor((P[i * 3 + 1] - y0) / H * bins)));
        const side = (i) => Math.abs(N[i * 3 + 1]) < 0.6;
        for (let i = 0; i < n; i++) if (side(i)) ring[binOf(i)].push(i);
        const med = ring.map(l => { if (!l.length) return null; const lum = l.map(i => [C[i * 3] * 0.3 + C[i * 3 + 1] * 0.59 + C[i * 3 + 2] * 0.11, i]).sort((a, c) => a[0] - c[0]); const k = lum[lum.length >> 1][1]; return [C[k * 3], C[k * 3 + 1], C[k * 3 + 2]]; });
        for (let i = 0; i < n; i++) { const yy = (P[i * 3 + 1] - y0) / H; if (side(i) && yy >= g.paint[0] && yy <= g.paint[1] && med[binOf(i)] && !keepColour(C, i, g.keep)) C.set(med[binOf(i)], i * 3); } }
      parts.push({ name: 'liquid', tris: all.filter(t => !isP[t]), shrink: wall });
      if (printTris.length) parts.push({ name: 'print', tris: printTris, shrink: wall, uvs: printUV });
    }
    const openSet = new Set(g.open === false ? [] : all.filter(t => fy[t] > (g.open || 0.9) && fN[t * 3 + 1] > 0.5));
    parts.push({ name: 'shell', tris: all.filter(t => !openSet.has(t)), grow: g.liquid === false ? 0 : 0.0003, uvs: () => [[0.002, 0.002], [0.002, 0.002], [0.002, 0.002]] });
  } else if (pr) parts.push({ name: 'body', tris: all.filter(t => !isP[t]) }, { name: 'print', tris: printTris, uvs: printUV });
  else parts.push({ name: 'body', tris: all });
  // (parts by height, for a variant to colour separately: a squeeze bottle's cap)
  // ([name, lo, hi, rIn]: the triangles between those fractions of the height, and with rIn only those nearer the middle
  // than that fraction of the widest radius: a straw through a lid)
  if (spec.split) for (const [nm, lo, hi2, rIn] of spec.split) { const body = parts.find(p => p.name === 'body'); if (!body) break;
    let rW = 0; for (let i = 0; i < P.length; i += 3) rW = Math.max(rW, Math.hypot(P[i], P[i + 2]));
    const near = (t) => !rIn || [0, 1, 2].every(k => { const i = I[t * 3 + k]; return Math.hypot(P[i * 3], P[i * 3 + 2]) < rIn * rW; });
    const take = body.tris.filter(t => fy[t] >= lo && fy[t] <= hi2 && near(t)); const s = new Set(take); body.tris = body.tris.filter(t => !s.has(t)); parts.push({ name: nm, tris: take }); }

  // the picture at the size the item needs, every texel told which triangle it's on and at what height
  let px = null, S = spec.tex || 1024, R = null; const ext = { box: null, print: pr ? pr.kind || 'wrap' : null };
  if (img && UV && spec.tex !== 0) { px = await sharp(img.data, { raw: { width: img.info.width, height: img.info.height, channels: 3 } }).resize(S, S, { kernel: 'lanczos3' }).raw().toBuffer(); R = raster(S, I, UV, P, y0, H);
    if (spec.levels) for (let k = 0; k < px.length; k++) px[k] = Math.round(levels(px[k], spec.levels)); }
  // the print's band: where it is (metres) and how far round (its radius); its label is made by labels.mjs
  if (pr && pr.kind !== 'disc' && printTris.length) { let rr = 0, k = 0;
    for (const t of printTris) for (let q = 0; q < 3; q++) { const i = I[t * 3 + q]; rr += Math.hypot(P[i * 3], P[i * 3 + 2]); k++; }
    ext.band = { y: [r5(band.lo), r5(band.hi)], r: r5(k ? rr / k : rMax) }; }
  if (spec.glass && spec.glass.paint && px && R) {
    // the drink's picture with the baked-in print painted out: each texel on the side, in the band, takes its height's colour
    const side = (t) => Math.abs(fN[t * 3 + 1]) < 0.6, lo = y0 + spec.glass.paint[0] * H, hi = y0 + spec.glass.paint[1] * H, bins = 24;
    const prof = profile(px, R, side, lo, hi, bins);
    for (let k = 0; k < S * S; k++) { const t = R.tri[k]; if (t < 0 || !side(t)) continue; const yy = R.y[k]; if (yy < lo || yy > hi) continue; const c = prof[Math.min(bins - 1, Math.floor((hi - yy) / (hi - lo) * bins))]; if (!c || keepTexel(px, k, spec.glass.keep)) continue; for (let e = 0; e < 3; e++) px[k * 3 + e] = Math.round(c[e]); } }
  if (pr && pr.kind === 'disc') ext.disc = { r: r5(rMax), y: [r5(b.lo[1]), r5(b.hi[1])] };

  // 6/8. a new document: one mesh, a primitive per part, sharing nothing it doesn't need to
  const out = new (doc.constructor)(); const buf = out.createBuffer();
  let tex = null, texInfo = '-';
  if (px) {
    px = pad(px, S, R.tri, 24);
    const webp = await sharp(px, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: spec.q || 90, effort: 6 }).toBuffer();
    tex = out.createTexture('body').setImage(webp).setMimeType('image/webp'); texInfo = S + ' webp ' + Math.round(webp.length / 1024) + 'KB';
    out.createExtension(EXTTextureWebP).setRequired(true);
  }
  const mesh = out.createMesh(name), node = out.createNode(name).setMesh(mesh), scene = out.createScene().addChild(node);
  const lodMesh = spec.lod1 ? out.createMesh(name + '_lod1') : null; if (lodMesh) scene.addChild(out.createNode(name + '_lod1').setMesh(lodMesh));
  // (lod2: a second, lighter one still: a food in a shop's displays, seen across the room (newitems.js displayParts))
  const lod2Mesh = spec.lod2 ? out.createMesh(name + '_lod2') : null; if (lod2Mesh) scene.addChild(out.createNode(name + '_lod2').setMesh(lod2Mesh));
  const stats = { item: name, rawKB: Math.round(rawBytes / 1024), tris: 0, lod1: 0 };
  for (const part of parts) {
    if (!part.tris.length) continue;
    // its points: one per (point, which side of the wrap's seam) used by its triangles
    const map = new Map(), pos = [], nor = [], col = [], uvs = [], idx = [];
    for (const t of part.tris) {
      const us = part.uvs ? part.uvs(t) : null;
      for (let k = 0; k < 3; k++) { const i = I[t * 3 + k], key = us ? i + ':' + us[k][0].toFixed(5) + ':' + us[k][1].toFixed(5) : i; let j = map.get(key);
        if (j === undefined) { j = pos.length / 3; map.set(key, j); const d = part.shrink ? -part.shrink : part.grow || 0;
          for (let e = 0; e < 3; e++) { pos.push(P[i * 3 + e] + N[i * 3 + e] * d); nor.push(N[i * 3 + e]); col.push(C[i * 3 + e]); }
          if (us) uvs.push(us[k][0], us[k][1]); else if (UV) uvs.push(UV[i * 2], UV[i * 2 + 1]); }
        idx.push(j); } }
    const acc = (arr, type) => out.createAccessor().setType(type).setArray(arr).setBuffer(buf);
    const pm = out.createPrimitive().setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3'))
      .setAttribute('COLOR_0', acc(new Float32Array(col), 'VEC3')).setIndices(acc(new Uint32Array(idx), 'SCALAR'));
    if (uvs.length) pm.setAttribute('TEXCOORD_0', acc(new Float32Array(uvs), 'VEC2'));
    const mat = out.createMaterial(part.name).setRoughnessFactor(0.8).setMetallicFactor(0);
    if ((part.name === 'body' || part.name === 'liquid' || (spec.split || []).some(q => q[0] === part.name)) && tex) mat.setBaseColorTexture(tex);
    pm.setMaterial(mat); mesh.addPrimitive(pm); stats.tris += idx.length / 3;
    for (const [mesh2, ratio, err, lock] of [[lodMesh, spec.lod1, 0.02, ['LockBorder']], [lod2Mesh, spec.lod2, 0.08, []]]) { if (!mesh2) continue; const target = Math.max(12, Math.floor(idx.length * ratio / 3) * 3);
      const [li] = MeshoptSimplifier.simplify(new Uint32Array(idx), new Float32Array(pos), 3, target, err, lock);
      const lp = out.createPrimitive().setMaterial(mat).setIndices(acc(new Uint32Array(li), 'SCALAR'));
      for (const s of pm.listSemantics()) lp.setAttribute(s, pm.getAttribute(s)); mesh2.addPrimitive(lp); stats[mesh2 === lodMesh ? 'lod1' : 'lod2'] = (stats[mesh2 === lodMesh ? 'lod1' : 'lod2'] || 0) + li.length / 3; }
  }
  // what the game needs to know about it (a glass's rim, the print's band, the box)
  ext.box = { lo: b.lo.map(r5), hi: b.hi.map(r5) };
  if (spec.glass) { const rimY = b.hi[1] - H * 0.004; let r = 0, k = 0; for (let i = 0; i < n; i++) if (P[i * 3 + 1] > b.hi[1] - H * 0.03) { r += Math.hypot(P[i * 3], P[i * 3 + 2]); k++; } ext.rim = [r5(k ? r / k : rMax), r5(rimY)]; }
  node.setExtras(ext);
  await out.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const file = path.join(OUT, name + '.glb'); await io.write(file, out);
  stats.KB = Math.round(fs.statSync(file).size / 1024); stats.tex = texInfo;
  return stats;
}

// ---------------------------------------------------------------------------------------------------------------
function sample(px, w, h, ch, u, v) { const x = Math.min(w - 1.001, Math.max(0, u * w - 0.5)), y = Math.min(h - 1.001, Math.max(0, v * h - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = [];
  for (let e = 0; e < ch; e++) { const at = (xx, yy) => px[(yy * w + xx) * ch + e]; o.push(at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy); } return o; }
// a black point (0-255): everything below it black, the rest stretched (a stout's body near-black, its head still cream)
function levels(c, bp) { return bp ? Math.max(0, (c - bp) / (255 - bp) * 255) : c; }
function lin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function hex(s) { const v = parseInt(s.replace('#', ''), 16); return [lin((v >> 16 & 255) / 255), lin((v >> 8 & 255) / 255), lin((v & 255) / 255)]; }
function r5(x) { return Math.round(x * 1e5) / 1e5; }
// a colour a glass's drink keeps (the lime on a Corona's rim): its hue range and how saturated
function keepColour(C, i, keep) { if (!keep) return false; const r = C[i * 3], g = C[i * 3 + 1], b2 = C[i * 3 + 2]; return keep === 'green' && g > r * 1.15 && g > b2 * 1.3; }
// every texel of an S x S picture: the triangle it's on (-1: none) and the height there (metres)
function raster(S, I, UV, P, y0, H) {
  const tri = new Int32Array(S * S).fill(-1), y = new Float32Array(S * S);
  for (let t = 0; t < I.length / 3; t++) { const id = [0, 1, 2].map(k => I[t * 3 + k]), v = id.map(i => [UV[i * 2] * S, UV[i * 2 + 1] * S]);
    const x0 = Math.max(0, Math.floor(Math.min(...v.map(q => q[0])) - 1)), x1 = Math.min(S - 1, Math.ceil(Math.max(...v.map(q => q[0])) + 1)), ya = Math.max(0, Math.floor(Math.min(...v.map(q => q[1])) - 1)), yb = Math.min(S - 1, Math.ceil(Math.max(...v.map(q => q[1])) + 1));
    const ed = (a, c, x, yy) => (c[0] - a[0]) * (yy - a[1]) - (c[1] - a[1]) * (x - a[0]), A = ed(v[0], v[1], v[2][0], v[2][1]); if (Math.abs(A) < 1e-9) continue;
    for (let yy = ya; yy <= yb; yy++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = yy + 0.5, w0 = ed(v[1], v[2], px, py) / A, w1 = ed(v[2], v[0], px, py) / A, w2 = ed(v[0], v[1], px, py) / A;
      if (w0 >= -0.02 && w1 >= -0.02 && w2 >= -0.02) { const k = yy * S + x; tri[k] = t; y[k] = w0 * P[id[0] * 3 + 1] + w1 * P[id[1] * 3 + 1] + w2 * P[id[2] * 3 + 1]; } } }
  return { tri, y };
}
// the colour at each height (top to bottom, `bins` of them) of the texels on the triangles `on` picks: each height's
// middle colour by brightness (a print's letters are the odd ones out)
function profile(px, R, on, lo, hi, bins) {
  const L = Array.from({ length: bins }, () => []);
  for (let k = 0; k < R.tri.length; k++) { const t = R.tri[k]; if (t < 0 || !on(t)) continue; const yy = R.y[k]; if (yy < lo || yy > hi) continue; const b = Math.min(bins - 1, Math.floor((hi - yy) / (hi - lo) * bins)); if (L[b].length < 4000 || Math.random() < 0.2) L[b].push(k); }
  const out = L.map(l => { if (!l.length) return null; l.sort((a, c) => lum(px, a) - lum(px, c)); const lo2 = Math.floor(l.length * 0.3), hi2 = Math.ceil(l.length * 0.7), s = [0, 0, 0]; for (let j = lo2; j < hi2; j++) for (let e = 0; e < 3; e++) s[e] += px[l[j] * 3 + e]; return s.map(q => q / Math.max(1, hi2 - lo2)); });
  for (let b = 0; b < bins; b++) if (!out[b]) out[b] = out.slice(0, b).reverse().find(Boolean) || out.slice(b).find(Boolean) || null;      // (a height with no texels: its neighbour's)
  return out;
}
function lum(px, k) { return px[k * 3] * 0.3 + px[k * 3 + 1] * 0.59 + px[k * 3 + 2] * 0.11; }
function keepTexel(px, k, keep) { if (!keep) return false; const r = px[k * 3], g = px[k * 3 + 1], b2 = px[k * 3 + 2]; return keep === 'green' && g > r * 1.1 && g > b2 * 1.25; }
// the texels no triangle covers filled from their neighbours, `rings` times (the islands' edges grown outwards)
function pad(px, S, tri, rings) {
  const cov = new Uint8Array(S * S); for (let k = 0; k < S * S; k++) cov[k] = tri[k] >= 0 ? 1 : 0;
  const out = Buffer.from(px);
  for (let r = 0; r < rings; r++) { const next = cov.slice(), add = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (cov[y * S + x]) continue; let k = 0; const s = [0, 0, 0];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= S || yy >= S || !cov[yy * S + xx]) continue; for (let e = 0; e < 3; e++) s[e] += out[(yy * S + xx) * 3 + e]; k++; }
      if (k) { add.push([y * S + x, s.map(q => q / k)]); next[y * S + x] = 1; } }
    for (const [i, c] of add) for (let e = 0; e < 3; e++) out[i * 3 + e] = Math.round(c[e]);
    cov.set(next); if (!add.length) break; }
  return out;
}

// THE BAKED LIGHT TAKEN OUT (delight: { body: '#rrggbb', green: '#rrggbb', hue, r }): Tripo paints its studio light into the
// picture (a tomato pink-white on one side, a cucumber grey), which under the game's own lamps washes out. Every texel is
// scaled by (the colour wanted there / the mean of its piece of the picture round it): the light goes, what's fine (pores,
// streaks, spots) stays. `body` and `green` (its leaves and stalk, told apart by hue) are the old model's colours; `hue` is
// how far the picture's own broad hue is kept (an apple's blush), at those colours' richness; `r` the blur (of the picture). The picture is changed in place.
async function delight(d, img, tex0, { P, I, UV, y0, H }) {
  const S = img.info.width, px = img.data, R = raster(S, I, UV, P, y0, H), n = S * S, at = new Int32Array(n).fill(-1), cls = new Uint8Array(n);
  const LIN = new Float32Array(256).map((_, i) => lin(i / 255)), srgb = (v) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  // (a 3D grid of the model: the broad colour is the mean of what's near on the surface, not near in the picture's pieces)
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const cell = Math.max(...hi.map((h, e) => h - lo[e])) * (d.cell || 0.07), dim = hi.map((h, e) => Math.floor((h - lo[e]) / cell) + 3), sum = new Float64Array(dim[0] * dim[1] * dim[2] * 8);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, t = R.tri[k]; if (t < 0) continue;
    const id = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], v = id.map(i => [UV[i * 2] * S, UV[i * 2 + 1] * S]), ed = (a, c, qx, qy) => (c[0] - a[0]) * (qy - a[1]) - (c[1] - a[1]) * (qx - a[0]), A = ed(v[0], v[1], v[2][0], v[2][1]);
    const w = [ed(v[1], v[2], x + 0.5, y + 0.5) / A, ed(v[2], v[0], x + 0.5, y + 0.5) / A]; w.push(1 - w[0] - w[1]);
    const c = [0, 1, 2].map(e => Math.min(dim[e] - 2, Math.max(1, Math.floor((w[0] * P[id[0] * 3 + e] + w[1] * P[id[1] * 3 + e] + w[2] * P[id[2] * 3 + e] - lo[e]) / cell) + 1)));
    const r = px[k * 3], g = px[k * 3 + 1], b2 = px[k * 3 + 2], mx = Math.max(r, g, b2), ch = mx - Math.min(r, g, b2);
    let hue = 0; if (ch) hue = 60 * (mx === r ? ((g - b2) / ch + 6) % 6 : mx === g ? (b2 - r) / ch + 2 : (r - g) / ch + 4);
    cls[k] = d.green && hue > 52 && hue < 190 && ch > mx * 0.15 ? 1 : 0;
    at[k] = (c[0] + dim[0] * (c[1] + dim[1] * c[2]));
    const o = at[k] * 8 + cls[k] * 4; sum[o] += LIN[r]; sum[o + 1] += LIN[g]; sum[o + 2] += LIN[b2]; sum[o + 3]++; }
  // the broad colour round the model (3D): only its HUE is wanted (an apple's blush), at the old model's richness
  const T = [d.body, d.green || d.body].map(hex), hueK = d.hue === undefined ? 0.6 : d.hue, mean = new Map();
  const around = (cellAt, c) => { const key = cellAt * 2 + c; let m = mean.get(key); if (m) return m; m = [0, 0, 0, 0];
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = (cellAt + dx + dim[0] * (dy + dim[1] * dz)) * 8 + c * 4; if (o < 0 || o >= sum.length) continue; const w = 1 / (1 + dx * dx + dy * dy + dz * dz);
      for (let e = 0; e < 4; e++) m[e] += sum[o + e] * w; }
    for (let e = 0; e < 3; e++) m[e] /= m[3] || 1;
    // its hue with the target's saturation and brightness: the target's strongest and weakest channel kept, the middle one by the hue
    const t = [0, 1, 2].map(e => srgb(T[c][e])), q = [0, 1, 2].map(e => srgb(m[e])), tx = Math.max(...t), tn = Math.min(...t), qx = Math.max(...q), qn = Math.min(...q);
    const same = qx - qn > 0.04 ? q.map(v => tn + (v - qn) / (qx - qn) * (tx - tn)) : t;
    m = [0, 1, 2].map(e => T[c][e] * (1 - hueK) + lin(same[e]) * hueK); mean.set(key, m); return m; };
  // the light on it: each piece of the picture's own local mean (a box blur in the piece, three times over: the pieces were
  // painted from different sides, so the light steps at their edges)
  const par = Array.from({ length: P.length / 3 }, (_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let t = 0; t < I.length / 3; t++) { const a = find(I[t * 3]); par[find(I[t * 3 + 1])] = a; par[find(I[t * 3 + 2])] = a; }
  const pieces = new Map(); for (let k = 0; k < n; k++) { if (at[k] < 0) continue; const key = find(I[R.tri[k] * 3]) * 2 + cls[k]; let l = pieces.get(key); if (!l) pieces.set(key, l = []); l.push(k); }
  const rad = Math.max(2, Math.round(S * (d.r || 0.03))), out = Buffer.from(px);
  for (const [key, list] of pieces) { const c = key & 1;
    let x0 = S, x1 = 0, y0b = S, y1 = 0; for (const k of list) { const x = k % S, y = (k / S) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0b = Math.min(y0b, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0b + 1; let A = [0, 1, 2, 3].map(() => new Float64Array(w * h));
    for (const k of list) { const j = ((k / S | 0) - y0b) * w + (k % S) - x0; for (let e = 0; e < 3; e++) A[e][j] = LIN[px[k * 3 + e]]; A[3][j] = 1; }
    for (let pass = 0; pass < 3; pass++) for (const [len, lines, step, stride] of [[w, h, 1, w], [h, w, w, 1]]) A = A.map(src => { const dst = new Float64Array(w * h), acc = new Float64Array(len + 1);
      for (let q = 0; q < lines; q++) { const o = q * stride; for (let i = 0; i < len; i++) acc[i + 1] = acc[i] + src[o + i * step]; for (let i = 0; i < len; i++) dst[o + i * step] = acc[Math.min(len, i + rad + 1)] - acc[Math.max(0, i - rad)]; } return dst; });
    for (const k of list) { const j = ((k / S | 0) - y0b) * w + (k % S) - x0, want = around(at[k], c);
      for (let e = 0; e < 3; e++) { const L = A[e][j] / (A[3][j] || 1), v = LIN[px[k * 3 + e]] * Math.min(3, want[e] / Math.max(0.004, L)); out[k * 3 + e] = Math.round(Math.min(1, srgb(v)) * 255); } } }
  // (the texels between the pieces filled from their edges again, so no pale seam shows, then the picture handed back)
  pad(out, S, R.tri, 24).copy(px);
  tex0.setImage(await sharp(px, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer()).setMimeType('image/png');
}
