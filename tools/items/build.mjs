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
//     the label's uv: the game draws the label (js/labels.js) and lays it on there;
//  5. GLASS (`glass`): a pint's drink (`liquid`: the shape moved in by the glass's wall, coloured from its picture, the
//     baked-in print painted out with each height's own colour) and the glass round it (`shell`: see-through, the
//     print on it, the top of the head left open); an empty glass (`liquid: false`) is all shell;
//  6. a lighter level of detail (`lod1`: the same points, fewer triangles; not for food, foods.js makes its far shapes);
//  7. the picture resized to `tex` (what the item needs on a phone's screen), its gaps filled from the pieces' edges
//     (no background bleeding into the seams further away), as WebP; positions and the rest quantised and meshopt
//     compressed;
//  8. writes assets/items/<name>.glb and prints what it made (triangles, bytes, picture size).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const SPECS = JSON.parse(fs.readFileSync(path.join(HERE, 'items.json'), 'utf8'));
const RAW = process.env.RAW || '';
const OUT = process.env.OUT || path.join(ROOT, 'assets/items');
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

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
  const src = path.join(RAW, spec.src), rawBytes = fs.statSync(src).size;
  const doc = await io.read(src), root = doc.getRoot(), prim0 = root.listMeshes()[0].listPrimitives()[0];
  const P = Float32Array.from(prim0.getAttribute('POSITION').getArray()), N = Float32Array.from(prim0.getAttribute('NORMAL').getArray());
  const uvA = prim0.getAttribute('TEXCOORD_0'), UV = uvA ? Float32Array.from(uvA.getArray()) : null;
  const I = prim0.getIndices() ? Uint32Array.from(prim0.getIndices().getArray()) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
  const n = P.length / 3, T = I.length / 3;
  const tex0 = root.listMaterials()[0] && root.listMaterials()[0].getBaseColorTexture();
  const img = tex0 ? await sharp(Buffer.from(tex0.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }) : null;

  // 2. turned, sized, centred
  if (spec.rot) { const [ax, ay, az] = spec.rot.map(d => d * Math.PI / 180); for (const A of [P, N]) for (let i = 0; i < n; i++) { let x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
    let t = y * Math.cos(ax) - z * Math.sin(ax); z = y * Math.sin(ax) + z * Math.cos(ax); y = t;
    t = x * Math.cos(ay) + z * Math.sin(ay); z = -x * Math.sin(ay) + z * Math.cos(ay); x = t;
    t = x * Math.cos(az) - y * Math.sin(az); y = x * Math.sin(az) + y * Math.cos(az); x = t; A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z; } }
  const box = () => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], P[i * 3 + e]); hi[e] = Math.max(hi[e], P[i * 3 + e]); } return { lo, hi, size: hi.map((h, e) => h - lo[e]) }; };
  let b = box(); const fit = spec.fit || {}, AX = { x: 0, y: 1, z: 2 };
  let sc = [1, 1, 1];
  if (fit.free) sc = [0, 1, 2].map(e => fit.size[e] ? fit.size[e] / b.size[e] : null);
  const want = fit.axis === 'xz' ? Math.max(fit.size[0] || 0, fit.size[2] || 0) : fit.size[AX[fit.axis || 'y']], have = fit.axis === 'xz' ? Math.max(b.size[0], b.size[2]) : b.size[AX[fit.axis || 'y']];
  const u = want / have; sc = sc.map(s => s === null || !fit.free ? u : s);
  const cen = spec.centre || [0, 0, 0], mid = b.lo.map((l, e) => (l + b.hi[e]) / 2);
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = (P[i * 3 + e] - mid[e]) * sc[e] + cen[e];
  if (fit.free) for (let i = 0; i < n; i++) { let x = N[i * 3] / sc[0], y = N[i * 3 + 1] / sc[1], z = N[i * 3 + 2] / sc[2]; const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; }
  b = box();

  // 3. a colour for every point: the picture softened (a 64 x 64 copy), sRGB to linear
  const C = new Float32Array(n * 3).fill(0.8);
  let soft = null;
  if (img && UV) { soft = await sharp(Buffer.from(tex0.getImage())).removeAlpha().resize(64, 64, { kernel: 'cubic' }).raw().toBuffer();
    for (let i = 0; i < n; i++) { const c = sample(soft, 64, 64, 3, UV[i * 2], UV[i * 2 + 1]); for (let e = 0; e < 3; e++) C[i * 3 + e] = lin(c[e] / 255); } }
  else if (spec.colour) { const c = hex(spec.colour); for (let i = 0; i < n; i++) C.set(c, i * 3); }

  // face normals, centroids (fractions of the height)
  const fN = new Float32Array(T * 3), fy = new Float32Array(T), H = b.size[1], y0 = b.lo[1];
  for (let t = 0; t < T; t++) { const [a, bb, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
    const ux = P[bb * 3] - P[a * 3], uy = P[bb * 3 + 1] - P[a * 3 + 1], uz = P[bb * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; fN[t * 3] = nx / l; fN[t * 3 + 1] = ny / l; fN[t * 3 + 2] = nz / l;
    fy[t] = ((P[a * 3 + 1] + P[bb * 3 + 1] + P[c * 3 + 1]) / 3 - y0) / H; }
  let bandLo = 0, bandHi = 1; const pr = spec.print || null, inBand = (t) => pr && pr.y && fy[t] >= pr.y[0] && fy[t] <= pr.y[1];
  const rMax = Math.max(b.size[0], b.size[2]) / 2;

  // the parts: [name, triangles, uv(t, k, i) -> [u, v] or null for the model's own, positions moved?]
  const parts = [];
  const wrapUV = (i) => { const x = P[i * 3], z = P[i * 3 + 2], yy = (P[i * 3 + 1] - y0) / H; let a = Math.atan2(x, z) / (2 * Math.PI) + 0.5 + (pr.turn || 0); a -= Math.floor(a); return [a, (bandHi - P[i * 3 + 1]) / (bandHi - bandLo)]; };
  if (spec.glass) {
    // 5. glass: the drink inside it and the glass round it
    const g = spec.glass, wall = g.wall || 0.0022, all = [...Array(T).keys()];
    if (g.liquid !== false) {
      // the baked-in print painted out: in the print's band each point takes the middle colour of its height's ring
      const bins = 40, ring = Array.from({ length: bins }, () => []), binOf = (i) => Math.min(bins - 1, Math.max(0, Math.floor((P[i * 3 + 1] - y0) / H * bins)));
      const side = (i) => Math.abs(N[i * 3 + 1]) < 0.6;
      for (let i = 0; i < n; i++) if (side(i)) ring[binOf(i)].push(i);
      const med = ring.map(l => { if (!l.length) return null; const lum = l.map(i => [C[i * 3] * 0.3 + C[i * 3 + 1] * 0.59 + C[i * 3 + 2] * 0.11, i]).sort((a, c) => a[0] - c[0]); const k = lum[lum.length >> 1][1]; return [C[k * 3], C[k * 3 + 1], C[k * 3 + 2]]; });
      const band = g.paint || (pr && pr.y) || [0, 1];
      for (let i = 0; i < n; i++) { const yy = (P[i * 3 + 1] - y0) / H; if (side(i) && yy >= band[0] && yy <= band[1] && med[binOf(i)] && !keepColour(C, i, g.keep)) C.set(med[binOf(i)], i * 3); }
      parts.push({ name: 'liquid', tris: all, shrink: wall, uv: null, colours: true });
    }
    const top = g.open === false ? [] : all.filter(t => fy[t] > (g.open || 0.9) && fN[t * 3 + 1] > 0.5);
    const openSet = new Set(top);
    parts.push({ name: 'shell', tris: all.filter(t => !openSet.has(t)), grow: g.liquid === false ? 0 : 0.0003, uv: pr ? (t, i) => inBand(t) ? wrapUV(i) : [0.002, 0.002] : () => [0.002, 0.002], wrapSeam: !!pr });
  } else if (pr && pr.kind === 'wrap') {
    const isP = (t) => inBand(t) && Math.abs(fN[t * 3 + 1]) < (pr.maxNy || 0.6);
    const tp = [], tb = []; for (let t = 0; t < T; t++) (isP(t) ? tp : tb).push(t);
    parts.push({ name: 'body', tris: tb, uv: null }, { name: 'print', tris: tp, uv: (t, i) => wrapUV(i), wrapSeam: true });
  } else if (pr && pr.kind === 'disc') {
    const isP = (t) => Math.abs(fN[t * 3 + 1]) > 0.7 && [0, 1, 2].every(k => { const i = I[t * 3 + k]; return Math.hypot(P[i * 3], P[i * 3 + 2]) < rMax * 1.001; });
    const tp = [], tb = []; for (let t = 0; t < T; t++) (isP(t) ? tp : tb).push(t);
    const discUV = (t, i) => { const x = P[i * 3] / rMax, z = P[i * 3 + 2] / rMax; return fN[t * 3 + 1] > 0 ? [0.25 + 0.25 * x, 0.5 + 0.5 * z] : [0.75 - 0.25 * x, 0.5 + 0.5 * z]; };
    parts.push({ name: 'body', tris: tb, uv: null }, { name: 'print', tris: tp, uv: discUV });
  } else parts.push({ name: 'body', tris: [...Array(T).keys()], uv: null });
  // (parts by height, for a variant to colour separately: a squeeze bottle's cap)
  // ([name, lo, hi, rIn]: the triangles between those fractions of the height, and with rIn only those nearer the middle
  // than that fraction of the widest radius: a straw through a lid)
  if (spec.split) for (const [nm, lo, hi2, rIn] of spec.split) { const body = parts.find(p => p.name === 'body'); if (!body) break;
    let rW = 0; for (let i = 0; i < P.length; i += 3) rW = Math.max(rW, Math.hypot(P[i], P[i + 2]));
    const near = (t) => !rIn || [0, 1, 2].every(k => { const i = I[t * 3 + k]; return Math.hypot(P[i * 3], P[i * 3 + 2]) < rIn * rW; });
    const take = body.tris.filter(t => fy[t] >= lo && fy[t] <= hi2 && near(t)); const s = new Set(take); body.tris = body.tris.filter(t => !s.has(t)); parts.push({ name: nm, tris: take, uv: null }); }

  // the picture at the size the item needs, every texel told which triangle it's on and at what height
  let px = null, S = spec.tex || 1024, R = null; const ext = { box: null, print: pr ? pr.kind || 'wrap' : null };
  if (img && UV && spec.tex !== 0) { px = await sharp(img.data, { raw: { width: img.info.width, height: img.info.height, channels: 3 } }).resize(S, S, { kernel: 'lanczos3' }).raw().toBuffer(); R = raster(S, I, UV, P, y0, H); }
  // the print's band: where it is (metres), how far round (its radius), and the colour behind it at each height, top to
  // bottom (the label's background: what the bottle or the drink looks like where there's no label)
  const printTris = (parts.find(p => p.name === 'print' || p.name === 'shell') || {}).tris;
  if (pr && pr.kind !== 'disc' && printTris) { let lo = Infinity, hi = -Infinity, rr = 0, k = 0; const bandT = printTris.filter(t => inBand(t));
    for (const t of bandT) for (let q = 0; q < 3; q++) { const i = I[t * 3 + q], yy = P[i * 3 + 1]; lo = Math.min(lo, yy); hi = Math.max(hi, yy); rr += Math.hypot(P[i * 3], P[i * 3 + 2]); k++; }
    ext.band = { y: [r5(lo), r5(hi)], r: r5(k ? rr / k : rMax) };
    bandLo = lo; bandHi = hi;
    if (px && R) { const set = new Uint8Array(T); for (const t of bandT) set[t] = 1; ext.band.prof = profile(px, R, (t) => set[t], lo, hi, 16).map(c => c ? '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : null); } }
  if (spec.glass && spec.glass.liquid !== false && px && R) {
    // the drink's picture with the baked-in print painted out: each texel on the side, in the band, takes its height's colour
    const band = spec.glass.paint || (pr && pr.y) || [0, 1], side = (t) => Math.abs(fN[t * 3 + 1]) < 0.6, lo = y0 + band[0] * H, hi = y0 + band[1] * H, bins = 24;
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
  const stats = { item: name, rawKB: Math.round(rawBytes / 1024), tris: 0, lod1: 0 };
  for (const part of parts) {
    if (!part.tris.length) continue;
    // its points: one per (point, which side of the wrap's seam) used by its triangles
    const map = new Map(), pos = [], nor = [], col = [], uvs = [], idx = [];
    for (const t of part.tris) {
      let us = null; if (part.uv) { us = [0, 1, 2].map(k => part.uv(t, I[t * 3 + k])); if (part.wrapSeam && us[0][1] >= -1) { const xs = us.map(q => q[0]); if (Math.max(...xs) - Math.min(...xs) > 0.5) for (const q of us) if (q[0] < 0.5) q[0] += 1; } }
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
    if (lodMesh) { const ratio = spec.lod1, target = Math.max(12, Math.floor(idx.length * ratio / 3) * 3);
      const [li] = MeshoptSimplifier.simplify(new Uint32Array(idx), new Float32Array(pos), 3, target, 0.02, ['LockBorder']);
      const lp = out.createPrimitive().setMaterial(mat).setIndices(acc(new Uint32Array(li), 'SCALAR'));
      for (const s of pm.listSemantics()) lp.setAttribute(s, pm.getAttribute(s)); lodMesh.addPrimitive(lp); stats.lod1 += li.length / 3; }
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
