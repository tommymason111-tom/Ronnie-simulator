// ARMS ONE COLOUR (tools/rig/armtone.py; the owner: Chloe's arms red underneath and behind, Ben's and Dylan's sleeves pink,
// Dylan's and Aidan W's arms in pale and red blotches). Two causes, both checked here on what's drawn (the model's own
// picture under the game's arm tint, js/anatomy.js skinTone, as the shader puts it on):
//   - the scans painted each arm in pieces under different light (Chloe's red-brown underneath, pale on top): round each
//     ring of bare arm the skin's colour may differ by no more than ROUND (CIE Lab, the median of the rings);
//   - the tint took beige and off-white sleeves for skin: a sleeve's hue is the back of the same shirt's, within SLEEVE;
//   - and everyone else's tint is still worked out and put on as it was (OTHERS: the gains of 2.31.449).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const ROUND = 9, SLEEVE = 4;
// (where along the shoulder-to-elbow-to-wrist line the bare arm and the sleeve are, in metres)
const WHO = { chloe: { skin: [0.12, 0.38] }, dylan: { skin: [0.15, 0.4], sleeve: [0.0, 0.05] }, aidanw: { skin: [0.19, 0.42] }, ben: { sleeve: [0.05, 0.3] } };
const OTHERS = { ronnie: [1.016, 0.791, 0.718], ian: [0.872, 0.863, 0.946], alfie: [0.944, 0.821, 0.942] };

export default async function () {
  const C = checker('armtone'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(() => RS.renderer.setAnimationLoop(null));
    for (const ch of [...Object.keys(WHO), ...Object.keys(OTHERS)]) {
      const r = await p.evaluate(async ({ ch, W }) => {
        const T = RS.THREE, P = RS.player, at = P.head.clone().add(new T.Vector3(0, 0, 3));
        const pup = RS.net.makeAvatar({ id: 'tone_' + ch, name: '', char: ch }); pup.noTag = true;
        const pose = () => ({ t: 'p', c: ch, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x, 1, at.z], rh: [at.x, 1.05, at.z], s: 1, st: 0, flat: 1 });
        for (let i = 0; i < 900 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.digits); i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); await new Promise(res => setTimeout(res, 20)); }
        const rag = pup.c.rag, gain = rag.paint.uToneGain.value.toArray(), out = { gain };
        if (W) {
          const d = await (await fetch(`/assets/squad/${ch}_rig.glb`)).arrayBuffer(), dv = new DataView(d), jl = dv.getUint32(12, true);
          const js = JSON.parse(new TextDecoder().decode(new Uint8Array(d, 20, jl))), bin = 20 + jl + 8;
          const view = (i) => { const v = js.bufferViews[i]; return { off: bin + (v.byteOffset || 0), len: v.byteLength, st: v.byteStride }; };
          const im = js.images[js.textures[js.materials[0].pbrMetallicRoughness.baseColorTexture.index].source], iv = view(im.bufferView);
          const bmp = await createImageBitmap(new Blob([new Uint8Array(d, iv.off, iv.len)], { type: im.mimeType }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
          const N = bmp.width, M = bmp.height, g = new OffscreenCanvas(N, M).getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); const px = g.getImageData(0, 0, N, M).data;
          const acc = (i) => { const a = js.accessors[i], v = view(a.bufferView), n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], K = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType], sz = K.BYTES_PER_ELEMENT, st = v.st || sz * n, o0 = v.off + (a.byteOffset || 0), o = new K(a.count * n);
            for (let k = 0; k < a.count; k++) o.set(new K(d.slice(o0 + k * st, o0 + k * st + n * sz)), k * n); return o; };
          const pr = js.meshes[0].primitives[0], pos = acc(pr.attributes.POSITION), uv = acc(pr.attributes.TEXCOORD_0), ix = acc(pr.indices);
          // the colour as drawn: the picture, and the arm's tint on skin-coloured texels (js/ragdoll.js map_fragment), in Lab
          const ss = (a, z, x) => { const t = Math.min(1, Math.max(0, (x - a) / (z - a))); return t * t * (3 - 2 * t); }, f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
          const lab = (u, v, arm) => { const k = (Math.min(M - 1, Math.max(0, Math.floor(v * M))) * N + Math.min(N - 1, Math.max(0, Math.floor(u * N)))) * 4;
            const c = [0, 1, 2].map(i => { const s = px[k + i] / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), l0 = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
            const w = arm ? ss(0.015, 0.05, c[0] - c[2]) * (c[0] >= c[1] ? 1 : 0) * ss(0.015, 0.04, l0) : 0, [R, G, B] = c.map((x, i) => Math.min(1, x * (1 + (gain[i] - 1) * w)));
            const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
          const med = (a) => { a.sort((x, y) => x - y); return a[a.length >> 1]; }, mid = (A) => [0, 1, 2].map(i => med(A.map(c => c[i])));
          const U = rag.parts.uArmL.def, F = rag.parts.lArmL.def, sh = U.a, el = U.b, wr = rag.handAxes.lArmL.wrist, L1 = sh.distanceTo(el), v = new T.Vector3(), q = new T.Vector3(), n = new T.Vector3(), a = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), c = new T.Vector3();
          const rings = {}, sleeve = [], back = [];
          for (let t = 0; t < ix.length; t += 3) {
            const [A, B, D] = [ix[t], ix[t + 1], ix[t + 2]], pt = (o, i) => o.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); pt(a, A); pt(e1, B); pt(e2, D);
            v.copy(a).add(e1).add(e2).divideScalar(3); n.crossVectors(e1.sub(a), e2.sub(a)).normalize();
            const smp = (arm) => [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]].map(([x, y]) => lab(uv[A * 2] * (1 - x - y) + uv[B * 2] * x + uv[D * 2] * y, uv[A * 2 + 1] * (1 - x - y) + uv[B * 2 + 1] * x + uv[D * 2 + 1] * y, arm));
            if (Math.abs(v.x) < 0.1 && n.z < -0.6 && v.y > el.y - 0.3 && v.y < el.y - 0.08) { back.push(...smp(false)); continue; }
            const s = Math.sign(v.x) || 1; q.copy(v); q.x *= s; if (q.x < sh.x) continue;
            const lo = q.x < el.x, O = lo ? sh : el, E = lo ? el : wr, dir = c.copy(E).sub(O).normalize(), x = q.clone().sub(O), al = x.dot(dir), along = al + (lo ? 0 : L1), r = x.addScaledVector(dir, -al); if (r.length() > 0.11) continue;
            if (W.sleeve && along > W.sleeve[0] && along < W.sleeve[1]) sleeve.push(...smp(true));
            if (W.skin && along > W.skin[0] && along < W.skin[1]) { const k = `${s}_${Math.floor(along / 0.05)}`, sec = Math.floor((Math.atan2(r.y, r.z) / (2 * Math.PI) + 1) * 8) % 8; ((rings[k] || (rings[k] = {}))[sec] || (rings[k][sec] = [])).push(...smp(true)); }
          }
          const de = (x, y, hue) => Math.hypot(hue ? 0 : x[0] - y[0], x[1] - y[1], x[2] - y[2]);
          if (W.skin) { const w = Object.values(rings).map(R => { const m = Object.values(R).filter(a => a.length > 11).map(mid); let e = 0; for (const x of m) for (const y of m) e = Math.max(e, de(x, y)); return e; }); out.n = w.length; out.round = med(w); }
          if (W.sleeve) { out.ns = [sleeve.length, back.length]; out.sleeve = de(mid(sleeve), mid(back), true); }
        }
        return out;
      }, { ch, W: WHO[ch] });
      const W = WHO[ch];
      console.log(`  ${ch}: tint ${r.gain.map(x => x.toFixed(3))}${W && W.skin ? `, skin round the arm differs by ${r.round.toFixed(1)} (${r.n} rings)` : ''}${W && W.sleeve ? `, sleeve off the shirt's hue by ${r.sleeve.toFixed(1)} (${r.ns})` : ''}`);
      if (W && W.skin) C.ok(r.n >= 6 && r.round <= ROUND, `${ch}: the skin round a ring of the arm differs by ${r.round.toFixed(1)} Lab (over ${ROUND}): blotched, or red underneath`);
      if (W && W.sleeve) C.ok(r.ns[0] > 50 && r.ns[1] > 50 && r.sleeve <= SLEEVE, `${ch}: the sleeves are ${r.sleeve.toFixed(1)} Lab off the back of the same shirt in hue (over ${SLEEVE}): tinted like skin`);
      if (OTHERS[ch]) OTHERS[ch].forEach((g, i) => C.ok(Math.abs(g - r.gain[i]) < 0.02, `${ch}: arm tint ${r.gain.map(x => x.toFixed(3))}, was ${OTHERS[ch]}: their colours were to stay as they are`));
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
