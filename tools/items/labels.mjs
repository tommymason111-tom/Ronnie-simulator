// THE LABELS ON THE NEW ITEM MODELS, FROM THE OWNER'S PICTURES (2026-12-21: "the labels must come from the reference
// images"). One base model per shape (items.json), many labels on it (labels.json); each label is a picture laid on the
// base's print (its uv: a wrap's u once round from the back, the front at u 0.5, v 0 at the top of the band; a mat's two
// faces side by side), at the source's full resolution, written as WebP to assets/items/labels/<base>__<key>.webp.
//
//   cd tools && RAW=<folder of the owner's .glb and .png files> node items/labels.mjs <key ...>   (or --all)
//
// Where each label comes from (labels.json `from`):
//   'self'       the base model's own picture (the Tripo model of that very drink), read at its full 2048 size;
//   { model }    another Tripo model of the same shape (its picture carries the label all the way round): each point of
//                the base's print looks out from the item's middle line to the other model's surface and takes its colour;
//   { label }    another label (made first), laid on this shape as it is (same wrap);
//   { photo }    a reference picture only: the base projected into the picture from a camera matched to it (the item's
//                outline in the picture fitted by the base's outline: its tilt and scale), so the front lands where the
//                picture shows it, unstretched; the side the picture can't see is filled from the same artwork (the
//                front's own pattern carried round, the gaps between mirrored from their edges and blended), and the
//                picture's baked-in shine and shading across the can evened out (the game lights it itself).
//                `back: <key>` takes the unseen back from another label instead (a crushed can: its flat can's print,
//                half a turn on). A base whose print is 'atlas' (the crushed can: its folds would share a wrap's place)
//                is labelled in its own uv, each texel by where it is on the shape.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shape, wrapAt, deepRed } from './shape.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const SPECS = JSON.parse(fs.readFileSync(path.join(HERE, 'items.json'), 'utf8')), LABELS = JSON.parse(fs.readFileSync(path.join(HERE, 'labels.json'), 'utf8'));
const RAW = process.env.RAW || '', OUT = process.env.OUT || path.join(ROOT, 'assets/items/labels');
const args = process.argv.slice(2), keys = args.includes('--all') ? Object.keys(LABELS).filter(k => !k.startsWith('_')) : args;
if (!RAW || !keys.length) { console.error('RAW=<folder> node items/labels.mjs <key ...> | --all   (keys: ' + Object.keys(LABELS).filter(k => !k.startsWith('_')).join(' ') + ')'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const report = [], bases = new Map();
for (const key of keys) { const L = LABELS[key]; if (!L) { console.error('no such label', key); process.exit(1); } report.push(await make(key, L)); }
console.table(report);

async function make(key, L) {
  const spec = SPECS[L.base]; if (!bases.has(L.base)) bases.set(L.base, await shape(spec, RAW));
  const S = bases.get(L.base), disc = S.pr.kind === 'disc', atlas = S.pr.kind === 'atlas';
  // the label's size: about the source's own resolution (a can's front is ~370 of the photo's pixels across: 768 once round)
  let W, H;
  if (disc) { W = 1024; H = 512; } else if (atlas) { W = H = 768; }
  else { let rr = 0, k = 0; for (const t of S.printTris) for (let q = 0; q < 3; q++) { const i = S.I[t * 3 + q]; rr += Math.hypot(S.P[i * 3], S.P[i * 3 + 2]); k++; }
    const circ = 2 * Math.PI * (rr / k) * 1000, hmm = (S.band.hi - S.band.lo) * 1000; W = circ > 250 ? 1024 : 768; H = Math.max(64, Math.min(1024, Math.round(hmm * W / circ))); }
  const G = rasterPrint(S, W, H);
  const out = Buffer.alloc(W * H * 3), have = new Uint8Array(W * H);
  const from = L.from; let info = '';
  if (from === 'self') {
    for (let k = 0; k < W * H; k++) { if (G.tri[k] < 0) continue; const c = bilin(S.img.data, S.img.info.width, S.img.info.height, G.uv[k * 2], G.uv[k * 2 + 1]); out[k * 3] = c[0]; out[k * 3 + 1] = c[1]; out[k * 3 + 2] = c[2]; have[k] = 1; }
    info = 'self ' + S.img.info.width;
  } else if (from.model) {
    const M = await shape({ ...spec, src: from.model, rot: from.rot || spec.rot, print: null }, RAW), hit = rayCaster(M);
    let miss = 0;
    for (let k = 0; k < W * H; k++) { if (G.tri[k] < 0) continue; const x = G.pos[k * 3], y = G.pos[k * 3 + 1], z = G.pos[k * 3 + 2], l = Math.hypot(x, z) || 1;
      const uv = hit(y, x / l, z / l); if (!uv) { miss++; continue; } const c = bilin(M.img.data, M.img.info.width, M.img.info.height, uv[0], uv[1]); out[k * 3] = c[0]; out[k * 3 + 1] = c[1]; out[k * 3 + 2] = c[2]; have[k] = 1; }
    info = 'model ' + M.img.info.width + (miss ? ' (' + miss + ' missed)' : '');
  } else if (from.label) {      // (another label, made first, laid on this shape as it is: a crushed can's print is the same wrap as the can's)
    const o = LABELS[from.label], f = path.join(OUT, o.base + '__' + from.label + '.webp'); if (!fs.existsSync(f)) await make(from.label, o);
    const src = await sharp(f).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer(); src.copy(out); have.fill(1); info = 'label ' + from.label;
  } else if (from.panel) {      // (a plain paper cup, drawn: its colour and a blank panel (u0, v0, u1, v1) on the front and again on the back, the colours the reference picture's, a little paper grain)
    const c = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), q = from.panel, [u0, v0, u1, v1] = q.at, A = c(q.colour), B = c(q.on); let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - 0.5;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, u = (x + 0.5) / W, d = Math.min(...[u, (u + 0.5) % 1].map(p => Math.max((u0 - p) * W, (p - u1) * W, (v0 - (y + 0.5) / H) * H, ((y + 0.5) / H - v1) * H))), t = Math.max(0, Math.min(1, 0.5 - d)), g = rnd() * 5; for (let e = 0; e < 3; e++) out[k * 3 + e] = Math.round(Math.max(0, Math.min(255, B[e] + (A[e] - B[e]) * t + g))); have[k] = 1; }
    info = 'panel';
  } else if (from.photo && from.quad) {      // (a flat pack seen at a slant: its face's four corners in the picture (top left, top right, bottom right, bottom left), laid on both faces of the pack, the back's mirrored so it reads)
    const ph = await sharp(path.join(RAW, from.photo)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), pw = ph.info.width, phh = ph.info.height, B = S.b, at = homography(from.quad);
    for (let k = 0; k < W * H; k++) { if (G.tri[k] < 0) continue; const x = G.pos[k * 3], in2 = (t) => 0.012 + 0.976 * Math.min(1, Math.max(0, t));
      let col;
      if (from.top) {      // (`top`: the quad is the lid: laid on what faces up, the rest keeps the model's own picture)
        col = G.nrm[k * 3 + 1] > 0.7 && G.pos[k * 3 + 1] > B.lo[1] + B.size[1] * 0.5 ? null : bilin(S.img.data, S.img.info.width, S.img.info.height, G.uv[k * 2], G.uv[k * 2 + 1]);
      }
      if (!col) { const u0 = (x - B.lo[0]) / B.size[0], u = in2(!from.top && G.nrm[k * 3 + 2] < 0 ? 1 - u0 : u0), v = in2(from.top ? (G.pos[k * 3 + 2] - B.lo[2]) / B.size[2] : (B.hi[1] - G.pos[k * 3 + 1]) / B.size[1]);
        const [px, py] = at(u, v); col = bilin(ph.data, pw, phh, px / pw, py / phh); }
      out[k * 3] = col[0]; out[k * 3 + 1] = col[1]; out[k * 3 + 2] = col[2]; have[k] = 1; }
    info = 'photo quad ' + pw;
  } else if (from.photo) {
    const ph = await sharp(path.join(RAW, from.photo)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), pw = ph.info.width, phh = ph.info.height;
    const box = from.box || findBox(ph.data, pw, phh), cam = fitCamera(S, box, from.phi !== undefined ? from.phi : disc ? undefined : 15), wt = new Float32Array(W * H);
    for (let k = 0; k < W * H; k++) { if (G.tri[k] < 0) continue; let x = G.pos[k * 3], y = G.pos[k * 3 + 1], z = G.pos[k * 3 + 2], nx = G.nrm[k * 3], ny = G.nrm[k * 3 + 1], nz = G.nrm[k * 3 + 2];
      if (disc) { if (ny < 0) z = -z; y = S.b.hi[1]; nx = 0; ny = 1; nz = 0; }      // (a mat's underside: the top's picture again, mirrored so it reads the right way round once it's turned over)
      const f = nx * 0 + ny * cam.sin + nz * cam.cos; if (f < 0.05) continue;
      const [ix, iy] = cam.proj(x, y, z); if (ix < 0 || iy < 0 || ix > pw - 1 || iy > phh - 1) continue;
      const c = bilin(ph.data, pw, phh, ix / pw, iy / phh); out[k * 3] = c[0]; out[k * 3 + 1] = c[1]; out[k * 3 + 2] = c[2]; have[k] = 1; wt[k] = smooth(0.05, 0.4, f); }
    if (process.env.PNG) { const dbg = Buffer.from(ph.data); for (let k = 0; k < W * H; k += 13) { if (!wt[k]) continue; const [ix, iy] = cam.proj(G.pos[k * 3], disc ? S.b.hi[1] : G.pos[k * 3 + 1], G.pos[k * 3 + 2]), o = (Math.round(iy) * pw + Math.round(ix)) * 3; if (o >= 0 && o < dbg.length) { dbg[o] = 255; dbg[o + 1] = 0; dbg[o + 2] = 255; } }
      for (const [x, y] of [[box[0], box[1]], [box[2], box[3]]]) for (let d = -6; d <= 6; d++) for (const o of [((y) * pw + x + d) * 3, ((y + d) * pw + x) * 3]) if (o >= 0 && o < dbg.length) { dbg[o] = 0; dbg[o + 1] = 255; dbg[o + 2] = 0; }
      await sharp(dbg, { raw: { width: pw, height: phh, channels: 3 } }).png().toFile(path.join(process.env.PNG, L.base + '__' + key + '_fit.png')); }
    if (atlas) await backFrom(L.back, out, have, wt, W, H, S, G);
    else if (!disc) { evenShine(out, have, W, H); if (L.back) await backFrom(L.back, out, have, wt, W, H); else fillBack(out, have, wt, W, H); }
    info = `photo ${pw} box ${box.join(',')} tilt ${(cam.phi * 180 / Math.PI).toFixed(1)} scale ${cam.sx.toFixed(0)}/${cam.sy.toFixed(0)}`;
  }
  if (L.levels) for (let k = 0; k < out.length; k++) out[k] = Math.round(Math.max(0, (out[k] - L.levels) / (255 - L.levels) * 255));
  if (L.red) deepRed(out);
  const filled = pad(out, have, W, H);
  const file = path.join(OUT, L.base + '__' + key + '.webp');
  await sharp(filled, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90, effort: 6 }).toFile(file);
  if (process.env.PNG) await sharp(filled, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(process.env.PNG, L.base + '__' + key + '.png'));
  return { key, base: L.base, size: W + 'x' + H, KB: Math.round(fs.statSync(file).size / 1024), from: info };
}

// (u, v) in the unit square -> the point on a flat four-cornered thing seen in perspective (corners: tl, tr, br, bl)
function homography([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / D, h = (dx1 * dy3 - dx3 * dy1) / D;
  return (u, v) => { const w = g * u + h * v + 1; return [((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w, ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w]; };
}
// every texel of the label: the base's print triangle it's on, the point there (metres), its normal, the base's own uv
function rasterPrint(S, W, H) {
  const n = W * H, tri = new Int32Array(n).fill(-1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), rad = new Float32Array(n).fill(-1);
  const { P, N, I, UV } = S;
  for (const t of S.printTris) { const us = S.uvOf(t), id = [0, 1, 2].map(k => I[t * 3 + k]), v = us.map(q => [q[0] * W, q[1] * H]);
    const x0 = Math.floor(Math.min(...v.map(q => q[0])) - 1), x1 = Math.ceil(Math.max(...v.map(q => q[0])) + 1), ya = Math.max(0, Math.floor(Math.min(...v.map(q => q[1])) - 1)), yb = Math.min(H - 1, Math.ceil(Math.max(...v.map(q => q[1])) + 1));
    const ed = (a, c, x, yy) => (c[0] - a[0]) * (yy - a[1]) - (c[1] - a[1]) * (x - a[0]), A = ed(v[0], v[1], v[2][0], v[2][1]); if (Math.abs(A) < 1e-12) continue;
    for (let yy = ya; yy <= yb; yy++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = yy + 0.5, w0 = ed(v[1], v[2], px, py) / A, w1 = ed(v[2], v[0], px, py) / A, w2 = 1 - w0 - w1;
      if (w0 < -0.01 || w1 < -0.01 || w2 < -0.01) continue;
      const xx = ((x % W) + W) % W, k = yy * W + xx, w = [w0, w1, w2];
      let p = [0, 0, 0], q = [0, 0, 0]; for (let j = 0; j < 3; j++) for (let e = 0; e < 3; e++) { p[e] += w[j] * P[id[j] * 3 + e]; q[e] += w[j] * N[id[j] * 3 + e]; }
      const r = Math.hypot(p[0], p[2]); if (S.pr.kind !== 'disc' && S.pr.kind !== 'atlas' && r < rad[k]) continue;      // (the outermost where folds overlap: a crushed can)
      rad[k] = r; tri[k] = t; pos.set(p, k * 3); const ql = Math.hypot(...q) || 1; nrm.set(q.map(c => c / ql), k * 3);
      if (UV) { uv[k * 2] = w0 * UV[id[0] * 2] + w1 * UV[id[1] * 2] + w2 * UV[id[2] * 2]; uv[k * 2 + 1] = w0 * UV[id[0] * 2 + 1] + w1 * UV[id[1] * 2 + 1] + w2 * UV[id[2] * 2 + 1]; } } }
  return { tri, pos, nrm, uv };
}
// a ray from the item's middle line (height y) outwards along (dx, 0, dz) to the model's outermost surface -> its uv
function rayCaster(M) {
  const { P, I, UV } = M, T = I.length / 3, B = 96, lo = M.b.lo[1], hi = M.b.hi[1], bins = Array.from({ length: B }, () => []), bin = (y) => Math.min(B - 1, Math.max(0, Math.floor((y - lo) / (hi - lo) * B)));
  for (let t = 0; t < T; t++) { const ys = [0, 1, 2].map(k => P[I[t * 3 + k] * 3 + 1]); for (let b = bin(Math.min(...ys)); b <= bin(Math.max(...ys)); b++) bins[b].push(t); }
  return (y, dx, dz) => { let best = -1, buv = null;
    for (const t of bins[bin(y)]) { const a = I[t * 3], b2 = I[t * 3 + 1], c = I[t * 3 + 2];
      const e1 = [P[b2 * 3] - P[a * 3], P[b2 * 3 + 1] - P[a * 3 + 1], P[b2 * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
      const d = [dx, 0, dz], pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]; if (Math.abs(det) < 1e-14) continue;
      const tv = [-P[a * 3], y - P[a * 3 + 1], -P[a * 3 + 2]], u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) continue;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]], v = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) / det; if (v < 0 || u + v > 1) continue;
      const dist = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det; if (dist <= 0 || dist < best) continue;
      best = dist; buv = [(1 - u - v) * UV[a * 2] + u * UV[b2 * 2] + v * UV[c * 2], (1 - u - v) * UV[a * 2 + 1] + u * UV[b2 * 2 + 1] + v * UV[c * 2 + 1]]; }
    return buv; };
}
// the item in a reference picture: everything that isn't the plain background (the corners' colour), its box
function findBox(px, w, h) {
  const corners = []; for (const [cx, cy] of [[0, 0], [w - 24, 0], [0, h - 24], [w - 24, h - 24]]) for (let y = cy; y < cy + 24; y += 4) for (let x = cx; x < cx + 24; x += 4) corners.push([px[(y * w + x) * 3], px[(y * w + x) * 3 + 1], px[(y * w + x) * 3 + 2]]);
  const bg = [0, 1, 2].map(e => corners.map(c => c[e]).sort((a, b) => a - b)[corners.length >> 1]);
  const rows = new Int32Array(h), cols = new Int32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3, r = px[o], g = px[o + 1], b = px[o + 2];
    const d = Math.max(Math.abs(r - bg[0]), Math.abs(g - bg[1]), Math.abs(b - bg[2])), sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (d > 38 || sat > 40) { rows[y]++; cols[x]++; } }      // (a soft grey shadow on the floor is neither far from the background nor coloured)
  const span = (a, min) => { let lo = 0, hi = a.length - 1; while (lo < hi && a[lo] < min) lo++; while (hi > lo && a[hi] < min) hi--; return [lo, hi]; };
  const [y0, y1] = span(rows, 6), c2 = new Int32Array(w), ya = Math.round(y0 + (y1 - y0) * 0.3), yb = Math.round(y0 + (y1 - y0) * 0.85);      // (its width from its body: not a lime on the rim or a cap's tab)
  for (let y = ya; y <= yb; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 3, r = px[o], g = px[o + 1], b = px[o + 2]; if (Math.max(Math.abs(r - bg[0]), Math.abs(g - bg[1]), Math.abs(b - bg[2])) > 38 || Math.max(r, g, b) - Math.min(r, g, b) > 40) c2[x]++; }
  const [x0, x1] = span(c2, 4); return [x0, y0, x1, y1];
}
// the camera matched to the picture: looking at the item's front (+z) from above at a tilt phi, straight-on (a product
// shot's long lens: no perspective), the base's outline scaled onto the item's box in the picture. A mat's tilt is fitted
// (its outline's height for its width); an upright item's is the product shots' 15 degrees (its outline alone can't tell:
// a taller can seen flatter fits the same box) and the box fitted across and up on their own
function fitCamera(S, box, phiDeg) {
  const { P } = S, n = P.length / 3, ext = (phi) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; const s = Math.sin(phi), co = Math.cos(phi);
    for (let i = 0; i < n; i++) { const X = P[i * 3], Y = P[i * 3 + 1] * co - P[i * 3 + 2] * s; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); } return [a, b, c, d]; };
  const bw = box[2] - box[0], bh = box[3] - box[1]; let phi = (phiDeg || 0) * Math.PI / 180;
  if (phiDeg === undefined) { let best = 1e9; for (let dg = 0; dg <= 75; dg += 0.25) { const p = dg * Math.PI / 180, [a, b, c, d] = ext(p), s = bw / (b - a), e = Math.abs(s * (d - c) - bh); if (e < best) { best = e; phi = p; } } }
  const [a, b, c, d] = ext(phi), sx = bw / (b - a), sy = phiDeg === undefined ? sx : bh / (d - c), si = Math.sin(phi), co = Math.cos(phi);
  return { phi, sx, sy, sin: si, cos: co, proj: (x, y, z) => [box[0] + sx * (x - a), box[1] + sy * (d - (y * co - z * si))] };
}
// the photo's light across the can evened out (its reflections in the metal, the sides going dark): every column brought
// most of the way to the same brightness
function evenShine(out, have, W, H) {
  // each column's middle brightness over its plain (uncoloured) texels: the metal and the white and black of the print,
  // where the photo's reflections show; letters and logos are the minority of a column, so the middle is the light there
  const M = new Float32Array(W).fill(-1);
  for (let x = 0; x < W; x++) { const l = []; for (let y = 0; y < H; y++) { const k = y * W + x; if (have[k] !== 1) continue; const r = out[k * 3], g = out[k * 3 + 1], b = out[k * 3 + 2]; if (Math.max(r, g, b) - Math.min(r, g, b) < 45) l.push(r * 0.3 + g * 0.59 + b * 0.11); }
    if (l.length > H / 5) { l.sort((a, b) => a - b); M[x] = l[l.length >> 1]; } }
  const seen = [...M].filter(v => v >= 0); if (seen.length < W / 8) return;
  const target = [...seen].sort((a, b) => a - b)[seen.length >> 1], win = Math.round(W / 40);
  for (let x = 0; x < W; x++) { let s = 0, k = 0; for (let d = -win; d <= win; d++) { const v = M[(x + d + W) % W]; if (v >= 0) { s += v; k++; } } if (!k) continue;
    const g = Math.pow(Math.min(1.8, Math.max(0.6, target / Math.max(4, s / k))), 0.75);
    for (let y = 0; y < H; y++) { const q = y * W + x; if (have[q] !== 1) continue; for (let e = 0; e < 3; e++) out[q * 3 + e] = Math.min(255, Math.round(out[q * 3 + e] * g)); } }
}
// the side the photo can't see: the front's artwork carried round to the back (half a turn on), blended where the two
// meet by how squarely each was seen; what's still empty (between them) mirrored in from both edges and cross-faded
// the unseen back from another label of the same design (a crushed can's back: its flat can's print, half a turn on, so its
// logo is on the back), blended in where the photo's view runs out
async function backFrom(key, out, have, wt, W, H, S, G) {
  const o = LABELS[key], f = path.join(OUT, o.base + '__' + key + '.webp'); if (!fs.existsSync(f)) await make(key, o);
  if (S) {      // (an atlas: each texel's point, read from the other label where it wraps round)
    const im = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let k = 0; k < W * H; k++) { if (G.tri[k] < 0) continue; const a = have[k] ? wt[k] : 0; if (a >= 0.999) continue; const [u, v] = wrapAt(G.pos[k * 3], G.pos[k * 3 + 1], G.pos[k * 3 + 2], S.band, 0.5);
      const c = bilin(im.data, im.info.width, im.info.height, u, v); for (let e = 0; e < 3; e++) out[k * 3 + e] = Math.round(out[k * 3 + e] * a + c[e] * (1 - a)); have[k] = 1; }
    return; }
  const src = await sharp(f).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer(), sh = W >> 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, k2 = y * W + (x + sh) % W, a = have[k] ? wt[k] : 0;
    for (let e = 0; e < 3; e++) out[k * 3 + e] = Math.round(out[k * 3 + e] * a + src[k2 * 3 + e] * (1 - a)); have[k] = 1; }
}
function fillBack(out, have, wt, W, H) {
  const src = Buffer.from(out), sh = W >> 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, k2 = y * W + (x + sh) % W, a = have[k] ? wt[k] : 0, b = have[k2] ? wt[k2] : 0;
    if (a + b <= 0) continue; if (a >= 0.999) continue;
    for (let e = 0; e < 3; e++) out[k * 3 + e] = Math.round((src[k * 3 + e] * a + src[k2 * 3 + e] * b) / (a + b)); have[k] = 2; }
  for (let y = 0; y < H; y++) { const row = y * W, at = (xx) => row + ((xx % W) + W) % W, filled = (xx) => have[at(xx)] > 0;
    let f0 = -1; for (let i = 0; i < W; i++) if (filled(i)) { f0 = i; break; } if (f0 < 0) continue;
    for (let i = f0 + 1; i < f0 + W;) { if (filled(i)) { i++; continue; } let j = i; while (!filled(j)) j++; const g = j - i, L = i - 1;      // (an empty run i..j-1: mirrored in from L and from j)
      for (let q = 0; q < g; q++) { const t = (q + 0.5) / g, kl = at(L - q), kr = at(j + (g - 1 - q)), k = at(i + q);
        for (let e = 0; e < 3; e++) out[k * 3 + e] = Math.round(out[kl * 3 + e] * (1 - t) + out[kr * 3 + e] * t); }
      for (let q = 0; q < g; q++) have[at(i + q)] = 3; i = j; } }
}
function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function bilin(px, w, h, u, v) { const x = Math.min(w - 1.001, Math.max(0, u * w - 0.5)), y = Math.min(h - 1.001, Math.max(0, v * h - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = [];
  for (let e = 0; e < 3; e++) { const at = (xx, yy) => px[(yy * w + xx) * 3 + e]; o.push(Math.round(at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy)); } return o; }
// texels nothing reached filled from their neighbours (rings outward), then any left the average
function pad(px, have, W, H) {
  const cov = Uint8Array.from(have, h => h ? 1 : 0), out = Buffer.from(px);
  for (let r = 0; r < 64; r++) { const add = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (cov[y * W + x]) continue; let k = 0; const s = [0, 0, 0];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = (x + dx + W) % W, yy = y + dy; if (yy < 0 || yy >= H || !cov[yy * W + xx]) continue; for (let e = 0; e < 3; e++) s[e] += out[(yy * W + xx) * 3 + e]; k++; }
      if (k) add.push([y * W + x, s.map(q => q / k)]); }
    for (const [i, c] of add) { for (let e = 0; e < 3; e++) out[i * 3 + e] = Math.round(c[e]); cov[i] = 1; } if (!add.length) break; }
  return out;
}
