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
import { shape, io, deepRed } from './shape.mjs';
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
// --relight <name ...>: `delight` (below) on a finished assets/items/<name>.glb, no raw model needed: its picture, and its
// points' colours made again from it. (Once only per build: a second go would take out more.)
if (args.includes('--relight')) { for (const name of args.filter(a => !a.startsWith('--'))) await relight(name, SPECS[name]); process.exit(0); }
const names = args.includes('--all') ? Object.keys(SPECS).filter(k => !k.startsWith('_')) : args;
if (!RAW) { console.error('RAW=<folder of the raw .glb files> node items/build.mjs <name>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const report = [];
for (const name of names) { const spec = SPECS[name]; if (!spec) { console.error('no such item in items.json:', name); process.exit(1); } report.push(await build(name, spec)); }
console.table(report);

async function relight(name, spec) {
  const file = path.join(ROOT, 'assets/items', name + '.glb'), doc = await io.read(file), root = doc.getRoot(), mesh = root.listMeshes().find(m => m.getName() === name) || root.listMeshes()[0];
  const flat = (a) => { const n = a.getCount(), k = a.getElementSize(), f = new Float32Array(n * k), e = []; for (let i = 0; i < n; i++) { a.getElement(i, e); for (let j = 0; j < k; j++) f[i * k + j] = e[j]; } return f; };
  const P = [], UV = [], I = []; for (const q of mesh.listPrimitives()) { const at = P.length / 3; for (const x of flat(q.getAttribute('POSITION'))) P.push(x); for (const x of flat(q.getAttribute('TEXCOORD_0'))) UV.push(x); for (const i of q.getIndices().getArray()) I.push(at + i); }
  const tex = root.listTextures()[0], img = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
  await delight(spec.delight, img, tex, { P: Float32Array.from(P), I: Uint32Array.from(I), UV: Float32Array.from(UV), y0, H: y1 - y0 });
  const png = Buffer.from(tex.getImage()), soft = await sharp(png).removeAlpha().resize(64, 64, { kernel: 'cubic' }).raw().toBuffer(), done = new Set();
  tex.setImage(await sharp(png).webp({ quality: spec.q || 92, effort: 6 }).toBuffer()).setMimeType('image/webp');
  for (const m of root.listMeshes()) for (const q of m.listPrimitives()) { const c = q.getAttribute('COLOR_0'); if (!c || done.has(c)) continue; done.add(c); const uv = flat(q.getAttribute('TEXCOORD_0')), e = [];
    for (let i = 0; i < c.getCount(); i++) { c.getElement(i, e); const v = sample(soft, 64, 64, 3, uv[i * 2], uv[i * 2 + 1]); for (let j = 0; j < 3; j++) e[j] = lin(v[j] / 255); c.setElement(i, e); } }
  await io.write(file, doc); console.log(name, Math.round(fs.statSync(file).size / 1024) + 'KB');
}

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
    if (spec.levels) for (let k = 0; k < px.length; k++) px[k] = Math.round(levels(px[k], spec.levels));
    if (spec.red) deepRed(px); }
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
// THE BAKED LIGHT TAKEN OUT (delight: { ref, strength, sigma, all, red }): Tripo paints its studio light into the picture as a
// broad pale wash down one side (a tomato pink-white, a cucumber grey). The wash is measured ON THE MODEL, not in the
// picture, so it's the same both sides of every seam: the body's colour blurred widely in 3D (sigma, a fraction of its
// size). Where that is paler than the unwashed colour (ref: the richest fifth of the body, or given for a model that's
// washed all over), every texel there is scaled by (ref / the blurred colour) ^ strength: broad and smooth, so blush,
// speckle and streaks stay. Stalks and leaves are left alone: only the biggest connected part (all: every part), and with
// `red` (a red or orange fruit) no green texels.
async function delight(d, img, tex0, { P, I, UV, y0, H }) {
  const S = img.info.width, px = img.data, n = S * S;
  // (drawn last first: the triangles that close a model's holes are at the end and stretch across the picture, and must
  //  not take other triangles' texels)
  const Ir = []; for (let t = I.length / 3 - 1; t >= 0; t--) Ir.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]);
  const R = raster(S, Ir, UV, P, y0, H);
  const LIN = new Float32Array(256).map((_, i) => lin(i / 255)), srgb = (v) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  // the body: the connected part with the most points (points welded by place: the picture's seams split them)
  const np = P.length / 3, par = Array.from({ length: np }, (_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; }, join = (a, b) => { par[find(a)] = find(b); };
  const weld = new Map(); for (let i = 0; i < np; i++) { const k = [0, 1, 2].map(e => Math.round(P[i * 3 + e] * 2e4)).join(); if (weld.has(k)) join(i, weld.get(k)); else weld.set(k, i); }
  for (let t = 0; t < I.length / 3; t++) { join(I[t * 3 + 1], I[t * 3]); join(I[t * 3 + 2], I[t * 3]); }
  const count = new Map(); for (let i = 0; i < np; i++) count.set(find(i), (count.get(find(i)) || 0) + 1);
  const main = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const size = Math.max(...hi.map((h, e) => h - lo[e])), sigma = size * (d.sigma || 0.1), cell = sigma / 1.5, dim = hi.map((h, e) => Math.ceil((h - lo[e]) / cell) + 4), N3 = dim[0] * dim[1] * dim[2];
  const grid = new Float64Array(N3 * 4), at = new Float32Array(n * 3).fill(NaN);
  for (let k = 0; k < n; k++) { const t = R.tri[k]; if (t < 0) continue; const id = [Ir[t * 3], Ir[t * 3 + 1], Ir[t * 3 + 2]]; if (!d.all && find(id[0]) !== main) continue;
    const r = px[k * 3], g = px[k * 3 + 1], b = px[k * 3 + 2];
    if (d.red) { const mx = Math.max(r, g, b), ch = mx - Math.min(r, g, b); if (ch > mx * 0.12) { const hue = 60 * (mx === r ? ((g - b) / ch + 6) % 6 : mx === g ? (b - r) / ch + 2 : (r - g) / ch + 4); if (hue > 62 && hue < 200) continue; } }
    const x = (k % S) + 0.5, y = ((k / S) | 0) + 0.5, v = id.map(i => [UV[i * 2] * S, UV[i * 2 + 1] * S]), ed = (a, c, qx, qy) => (c[0] - a[0]) * (qy - a[1]) - (c[1] - a[1]) * (qx - a[0]), A = ed(v[0], v[1], v[2][0], v[2][1]);
    const w0 = ed(v[1], v[2], x, y) / A, w1 = ed(v[2], v[0], x, y) / A, w = [w0, w1, 1 - w0 - w1];
    for (let e = 0; e < 3; e++) at[k * 3 + e] = Math.min(dim[e] - 2.001, Math.max(0, (w[0] * P[id[0] * 3 + e] + w[1] * P[id[1] * 3 + e] + w[2] * P[id[2] * 3 + e] - lo[e]) / cell + 1.5));
    const o = (Math.round(at[k * 3]) + dim[0] * (Math.round(at[k * 3 + 1]) + dim[1] * Math.round(at[k * 3 + 2]))) * 4;
    grid[o] += LIN[r]; grid[o + 1] += LIN[g]; grid[o + 2] += LIN[b]; grid[o + 3]++; }
  // (a Gaussian blur along each axis in turn: sigma is 1.5 cells)
  const K = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => Math.exp(-i * i / 4.5));
  let cur = grid; for (const [step, len] of [[1, dim[0]], [dim[0], dim[1]], [dim[0] * dim[1], dim[2]]]) { const next = new Float64Array(N3 * 4);
    for (let c = 0; c < N3; c++) { const q = Math.floor(c / step) % len; for (let j = -4; j <= 4; j++) { if (q + j < 0 || q + j >= len) continue; const o = (c + j * step) * 4; for (let e = 0; e < 4; e++) next[c * 4 + e] += cur[o + e] * K[j + 4]; } }
    cur = next; }
  const sample = (k) => { const f = [0, 1, 2].map(e => at[k * 3 + e]), i = f.map(Math.floor), m = [0, 0, 0, 0];
    for (let c = 0; c < 8; c++) { let w = 1; const q = [0, 1, 2].map(e => { const up = (c >> e) & 1; w *= up ? f[e] - i[e] : 1 - (f[e] - i[e]); return i[e] + up; }); const o = (q[0] + dim[0] * (q[1] + dim[1] * q[2])) * 4; for (let e = 0; e < 4; e++) m[e] += cur[o + e] * w; }
    return [m[0] / m[3], m[1] / m[3], m[2] / m[3]]; };
  const pale = (c) => srgb(Math.min(...c)) / Math.max(0.01, srgb(Math.max(...c)));   // (0 rich .. 1 grey or white)
  const list = []; for (let k = 0; k < n; k++) if (!Number.isNaN(at[k * 3])) list.push(k);
  let ref = d.ref ? hex(d.ref) : null;
  if (!ref) { const some = list.filter((_, i) => i % 7 === 0).map(k => { const c = sample(k); return [pale(c), c]; }).sort((a, b) => a[0] - b[0]).slice(0, Math.ceil(list.length / 7 * 0.2));
    ref = [0, 1, 2].map(e => some.reduce((a, q) => a + q[1][e], 0) / some.length); }
  const p0 = pale(ref), strength = d.strength || 0.65, out = Buffer.from(px);
  for (const k of list) { const F = sample(k), x = Math.min(1, Math.max(0, (pale(F) - p0 - 0.02) / 0.18)), amount = strength * x * x * (3 - 2 * x);
    // (the colour taken most of the way back, the brightness only part way: a washed side keeps its light; no channel
    //  left pinned at black or white)
    const mF = Math.max(...F), mR = Math.max(...ref), light = Math.min(1.2, Math.max(0.5, mR / Math.max(0.004, mF))) ** (amount * 0.4);
    for (let e = 0; e < 3; e++) { const gain = Math.min(1.5, Math.max(0.1, (ref[e] / mR) / Math.max(0.004, F[e] / mF))) ** amount * light; out[k * 3 + e] = Math.min(250, Math.max(6, Math.round(srgb(Math.min(1, LIN[px[k * 3 + e]] * gain)) * 255))); } }
  pad(out, S, R.tri, 24).copy(px);
  tex0.setImage(await sharp(px, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer()).setMimeType('image/png');
}
