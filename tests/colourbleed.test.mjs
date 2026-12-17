// NO COLOURS FROM ANOTHER PART (2.31.437, the owner on layered Tommy: "no colours overlap other parts, so the white shirt
// has some red bits at the bottom"). The scan painted one surface, so its picture runs on across every join: the tee's hem
// picked up the overshirt's red check and the shorts' blue, the socks the shoes' shadow. Every triangle of
// assets/squad/tommy_layers.glb is looked at in the same 10 places as tools/rig/layers.py (colour_bleed) under its own
// UVs, sorted into skin / check / denim / white, and fails where 3 or more of them are another part's colour (the build
// fixes 2 or more). The body's parts come from rig.layers.parts; the shirt's scan triangles are the tee; the overshirt is
// the overshirt; the head and the hidden body aren't checked.
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('colourbleed'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html', { timeout: 120000 });
    const r = await p.evaluate(async () => {
      const d = await (await fetch('/assets/squad/tommy_layers.glb')).arrayBuffer(), dv = new DataView(d), jl = dv.getUint32(12, true);
      const js = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 20, jl))), bin = 20 + jl + 8;
      const view = (i) => { const v = js.bufferViews[i]; return { off: bin + (v.byteOffset || 0), len: v.byteLength, st: v.byteStride }; };
      const acc = (i) => { const a = js.accessors[i], v = view(a.bufferView), n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
        const K = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], sz = K.BYTES_PER_ELEMENT, st = v.st || sz * n, at = v.off + (a.byteOffset || 0);
        if (st === sz * n) return new K(d.slice(at, at + a.count * n * sz));
        const o = new K(a.count * n); for (let k = 0; k < a.count; k++) o.set(new K(d.slice(at + k * st, at + k * st + n * sz)), k * n);
        return o; };
      const rig = js.nodes[0].extras.rig, L = rig.layers;
      const parts = Uint8Array.from(atob(L.parts), c => c.charCodeAt(0));
      const NAME = { 1: 'head', 2: 'skin', 3: 'shorts', 4: 'feet', 5: 'tee', 6: 'over', 7: 'hidden' };
      const FOREIGN = { tee: ['check', 'skin', 'denim'], over: ['skin', 'denim'], shorts: ['skin', 'check', 'white'], skin: ['check', 'denim', 'white', 'pale'], feet: ['check', 'skin', 'denim'] };
      const BC = [[1/3, 1/3, 1/3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6], [.45, .45, .1], [.1, .45, .45], [.45, .1, .45], [.8, .1, .1], [.1, .8, .1], [.1, .1, .8]];
      const kind = (r, g, b) => { const lum = .299 * r + .587 * g + .114 * b; let k = '';
        if (b - r > -0.04 && r - g < 0.08 && lum > 0.45) k = 'pale';
        if (r - g > 0.25 && b - g < 0 && lum > 0.3) k = 'skin';
        if (r - g > 0.06 && b - g > 0 && lum < 0.75) k = 'check';
        if (r - g < -0.06 && b - g > 0.05 && lum < 0.75) k = 'denim';
        if (Math.abs(r - g) < 0.04 && b - g > -0.02 && lum > 0.8) k = 'white';
        return k; };
      const out = {};
      for (const [mi, name] of [[0, 'body'], [1, 'shirt'], [2, 'overshirt']]) {
        const pr = js.meshes[mi].primitives[0], m = js.materials[pr.material || 0];
        const im = js.images[js.textures[m.pbrMetallicRoughness.baseColorTexture.index].source], iv = view(im.bufferView);
        const bmp = await createImageBitmap(new Blob([new Uint8Array(d, iv.off, iv.len)], { type: im.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        const W = bmp.width, H = bmp.height, g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
        g.drawImage(bmp, 0, 0); const px = g.getImageData(0, 0, W, H).data;
        const uv = acc(pr.attributes.TEXCOORD_0), ix = acc(pr.indices), nf = ix.length / 3;
        const part = (f) => name === 'body' ? NAME[parts[f]] : name === 'overshirt' ? 'over' : f < L.shirt.scan ? 'tee' : null;
        for (let f = 0; f < nf; f++) { const pt = part(f), bad = FOREIGN[pt]; if (!bad) continue;
          const a = ix[3 * f] * 2, bb = ix[3 * f + 1] * 2, c = ix[3 * f + 2] * 2; let n = 0;
          for (const w of BC) { const u = w[0] * uv[a] + w[1] * uv[bb] + w[2] * uv[c], v = w[0] * uv[a + 1] + w[1] * uv[bb + 1] + w[2] * uv[c + 1];
            const x = Math.min(W - 1, Math.max(0, Math.floor(u * W))), y = Math.min(H - 1, Math.max(0, Math.floor(v * H))), o = (y * W + x) * 4;
            if (bad.includes(kind(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255))) n++; }
          const o = out[pt] ||= { n: 0, bad: 0, at: [] }; o.n++;
          if (n >= 3) { o.bad++; if (o.at.length < 3) o.at.push(name + ' #' + f); } }
        if (name === 'body') out.nbody = nf;
      }
      out.partsOk = parts.length === out.nbody;
      return out;
    });
    C.ok(r.partsOk, `rig.layers.parts has a byte for every body triangle (${r.nbody})`);
    for (const pt of ['tee', 'over', 'shorts', 'skin', 'feet']) {
      const o = r[pt] || { n: 0, bad: 0, at: [] };
      console.log(`  ${pt}: ${o.n} triangles, ${o.bad} showing another part's colour`);
      C.ok(o.n > 100, `${pt}: has triangles (${o.n})`);
      C.ok(o.bad === 0, `${pt}: ${o.bad} triangles show another part's colours (${o.at.join(', ')})`);
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
