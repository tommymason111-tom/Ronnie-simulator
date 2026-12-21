// ONE RAW MODEL, TURNED, SIZED AND CENTRED, ITS PRINT FOUND (shared by build.mjs, which makes the game's model, and
// labels.mjs, which makes the labels laid on that model's print). See build.mjs for the steps and items.json for the keys.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import path from 'node:path';

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// -> { P, N, I, UV, n, T, img (the raw picture, full size: { data, info } or null), tex0, doc, b (box), H, y0, fN (face
//      normals), fy (face heights, fractions), rMax, pr (print spec), printTris, band { lo, hi } (metres), uvOf(t) -> the
//      print's three uvs of triangle t (the wrap's seam mended: no triangle spans it) }
export const wrapAt = (x, y, z, band, turn = 0) => { let a = Math.atan2(x, z) / (2 * Math.PI) + 0.5 + turn; a -= Math.floor(a); return [a, (band.hi - y) / (band.hi - band.lo)]; };
export async function shape(spec, RAW) {
  const src = path.join(RAW, spec.src);
  const doc = await io.read(src), root = doc.getRoot(), prim0 = root.listMeshes()[0].listPrimitives()[0];
  const P = Float32Array.from(prim0.getAttribute('POSITION').getArray()), N = Float32Array.from(prim0.getAttribute('NORMAL').getArray());
  const uvA = prim0.getAttribute('TEXCOORD_0'), UV = uvA ? Float32Array.from(uvA.getArray()) : null;
  const I = prim0.getIndices() ? Uint32Array.from(prim0.getIndices().getArray()) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
  const n = P.length / 3, T = I.length / 3;
  const tex0 = root.listMaterials()[0] && root.listMaterials()[0].getBaseColorTexture();
  const img = tex0 ? await sharp(Buffer.from(tex0.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }) : null;

  // turned, sized, centred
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

  // face normals, centroids (fractions of the height)
  const fN = new Float32Array(T * 3), fy = new Float32Array(T), H = b.size[1], y0 = b.lo[1];
  for (let t = 0; t < T; t++) { const [a, bb, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]];
    const ux = P[bb * 3] - P[a * 3], uy = P[bb * 3 + 1] - P[a * 3 + 1], uz = P[bb * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; fN[t * 3] = nx / l; fN[t * 3 + 1] = ny / l; fN[t * 3 + 2] = nz / l;
    fy[t] = ((P[a * 3 + 1] + P[bb * 3 + 1] + P[c * 3 + 1]) / 3 - y0) / H; }
  const rMax = Math.max(b.size[0], b.size[2]) / 2;

  // the print: a wrap's band (side faces between the band's heights) or a mat's two faces
  const pr = spec.print || null; let printTris = [];
  const inBand = (t) => pr && pr.y && fy[t] >= pr.y[0] && fy[t] <= pr.y[1];
  if (pr && pr.kind === 'disc') printTris = [...Array(T).keys()].filter(t => Math.abs(fN[t * 3 + 1]) > 0.7 && [0, 1, 2].every(k => { const i = I[t * 3 + k]; return Math.hypot(P[i * 3], P[i * 3 + 2]) < rMax * 1.001; }));
  else if (pr) printTris = [...Array(T).keys()].filter(t => inBand(t) && Math.abs(fN[t * 3 + 1]) < (pr.maxNy || 0.6));
  const band = { lo: y0, hi: y0 + H };
  if (pr && pr.kind !== 'disc' && printTris.length) { let lo = Infinity, hi = -Infinity; for (const t of printTris) for (let q = 0; q < 3; q++) { const yy = P[I[t * 3 + q] * 3 + 1]; lo = Math.min(lo, yy); hi = Math.max(hi, yy); } band.lo = lo; band.hi = hi; }
  const wrapUV = (i) => { const x = P[i * 3], z = P[i * 3 + 2]; let a = Math.atan2(x, z) / (2 * Math.PI) + 0.5 + (pr.turn || 0); a -= Math.floor(a); return [a, (band.hi - P[i * 3 + 1]) / (band.hi - band.lo)]; };
  const discUV = (t, i) => { const x = P[i * 3] / rMax, z = P[i * 3 + 2] / rMax; return fN[t * 3 + 1] > 0 ? [0.25 + 0.25 * x, 0.5 + 0.5 * z] : [0.75 - 0.25 * x, 0.5 + 0.5 * z]; };
  // (atlas: the model's own uv, every point its own place in the picture: a crushed can, whose folds would share one place
  //  in a wrap, its inner folds showing the outer's print)
  const uvOf = (t) => { if (pr.kind === 'atlas') return [0, 1, 2].map(k => { const i = I[t * 3 + k]; return [UV[i * 2], UV[i * 2 + 1]]; });
    const us = [0, 1, 2].map(k => { const i = I[t * 3 + k]; return pr.kind === 'disc' ? discUV(t, i) : wrapUV(i); });
    if (pr.kind !== 'disc') { const xs = us.map(q => q[0]); if (Math.max(...xs) - Math.min(...xs) > 0.5) for (const q of us) if (q[0] < 0.5) q[0] += 1; }
    return us; };
  return { P, N, I, UV, n, T, img, tex0, doc, b, H, y0, fN, fy, rMax, pr, printTris, band, inBand, uvOf };
}
