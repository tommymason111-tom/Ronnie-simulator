// NO LINES ACROSS A CHARACTER FURTHER AWAY (2.31.432, the owner: "for Tommy's character, from further away he starts
// getting lines across his model like cracks"). A scan's picture is hundreds of small pieces on a background; further
// away the graphics chip draws from the picture's smaller copies (mipmaps), and where the background between the pieces
// isn't padded with the pieces' own colours it bleeds in along every seam (Tommy's: dark brown, across his face, T-shirt
// and arms). For every rigged model (and Tommy's own): the picture's smaller copies, box-filtered as the chip makes them,
// against the average of only the texels the model's triangles use, over every texel that's mostly used. Fixed by
// tools/rig/texpad.py (padding baked in); Tommy's was 3.5% / 8.9% off at 1/8 and 1/16 size, every other model under 0.5 / 1.3.
import fs from 'fs';
import path from 'path';
import { launch, newPage, checker, ROOT } from './lib/game.mjs';

const LIMIT = { 3: 0.01, 4: 0.02 };      // (share of mostly-used texels more than 24 of 255 off, at 1/8 and 1/16 size)
const MODELS = [...fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f) && f !== 'ronnie_rig32.glb').map(f => 'assets/squad/' + f), 'assets/tommy.glb', 'assets/squad/tommy_layers.glb'];      // (and Tommy in layers: his clothes' own pieces of the picture)

export default async function () {
  const C = checker('texpad'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html', { timeout: 120000 });
    for (const url of MODELS) {
      const r = await p.evaluate(async (url) => {
        const d = await (await fetch('/' + url)).arrayBuffer(), dv = new DataView(d), jl = dv.getUint32(12, true);
        const js = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 20, jl))), bin = 20 + jl + 8;
        const view = (i) => { const v = js.bufferViews[i]; return { off: bin + (v.byteOffset || 0), len: v.byteLength, st: v.byteStride }; };
        const acc = (i) => { const a = js.accessors[i], v = view(a.bufferView), n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
          const C = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], sz = C.BYTES_PER_ELEMENT, st = v.st || sz * n, at = v.off + (a.byteOffset || 0);
          if (st === sz * n) return new C(d.slice(at, at + a.count * n * sz));
          const o = new C(a.count * n); for (let k = 0; k < a.count; k++) o.set(new C(d.slice(at + k * st, at + k * st + n * sz)), k * n);
          return o; };
        const m = js.materials[0], src = js.textures[m.pbrMetallicRoughness.baseColorTexture.index].source, im = js.images[src], iv = view(im.bufferView);
        const bmp = await createImageBitmap(new Blob([new Uint8Array(d, iv.off, iv.len)], { type: im.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        const W = bmp.width, H = bmp.height, cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true });
        g.drawImage(bmp, 0, 0); const px = g.getImageData(0, 0, W, H).data;
        // every texel a triangle covers or an edge runs through
        g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 1;
        for (const pr of js.meshes.flatMap(me => me.primitives)) {
          const uv = acc(pr.attributes.TEXCOORD_0), ix = acc(pr.indices);
          g.beginPath();
          for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 2, b = ix[t + 1] * 2, c = ix[t + 2] * 2;
            g.moveTo(uv[a] * W, uv[a + 1] * H); g.lineTo(uv[b] * W, uv[b + 1] * H); g.lineTo(uv[c] * W, uv[c + 1] * H); g.closePath(); }
          g.fill(); g.stroke(); }
        const mk = g.getImageData(0, 0, W, H).data;
        let w = W, h = H, f = new Float32Array(W * H * 3), sum = new Float32Array(W * H * 3), cnt = new Float32Array(W * H);
        for (let i = 0; i < W * H; i++) { const u = mk[i * 4 + 3] > 0 ? 1 : 0; cnt[i] = u; for (let c = 0; c < 3; c++) { f[i * 3 + c] = px[i * 4 + c]; sum[i * 3 + c] = px[i * 4 + c] * u; } }
        const out = {};
        for (let L = 1; L <= 4; L++) {
          const w2 = w >> 1, h2 = h >> 1, f2 = new Float32Array(w2 * h2 * 3), s2 = new Float32Array(w2 * h2 * 3), c2 = new Float32Array(w2 * h2);
          for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { const o = y * w2 + x;
            for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = (2 * y + dy) * w + 2 * x + dx; c2[o] += cnt[q]; for (let c = 0; c < 3; c++) { f2[o * 3 + c] += f[q * 3 + c] / 4; s2[o * 3 + c] += sum[q * 3 + c]; } } }
          f = f2; sum = s2; cnt = c2; w = w2; h = h2;
          if (L >= 3) { let n = 0, bad = 0;
            for (let o = 0; o < w * h; o++) { if (cnt[o] / 4 ** L <= 0.5) continue; n++; let e = 0;
              for (let c = 0; c < 3; c++) e = Math.max(e, Math.abs(f[o * 3 + c] - sum[o * 3 + c] / cnt[o]));
              if (e > 24) bad++; }
            out[L] = bad / Math.max(1, n); }
        }
        return out;
      }, url);
      console.log(`  ${path.basename(url)}: background in the seams at 1/8 size ${(r[3] * 100).toFixed(1)}%, at 1/16 ${(r[4] * 100).toFixed(1)}%`);
      for (const L of [3, 4]) C.ok(r[L] <= LIMIT[L], `${url}: ${(r[L] * 100).toFixed(1)}% of its picture's texels at 1/${2 ** L} size are coloured by the background between its pieces (over ${LIMIT[L] * 100}%): lines along its seams further away (pad it: python3 tools/rig/texpad.py ${url})`);
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
