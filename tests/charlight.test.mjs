// BODIES IN THE SUN ON AN IPHONE (js/ragdoll.js phoneNormal and skinOf; the owner, Lewis's garden, 2.31.270: in the
// sun, faces split down the nose into a lit half and a dark half, white shirts went to hard light and dark triangles,
// forearms to stretched patches; indoors it looked fine). A phone's copy of each body's surface detail (its normal map)
// was kept as a canvas, and an iPhone could lose that canvas's picture before the game first drew the body (or Safari's
// canvas limit refused the canvas outright): an empty normal map bends every point's light by its triangle's slant.
// On an upright iPhone (390x844, Safari's name), in Lewis's garden, every squad body there drawn in the sun, from the
// sun's side, as it is and with no normal map at all: a real one only changes the light a little (fine detail, a
// couple of shades on average), an empty one changes it a lot (tens of shades, most of the body). Twice:
//   - purge: the iPhone lets go of a big off-page canvas's picture as soon as it's been drawn (the next moment)
//   - limit: Safari's canvas limit is reached (getContext('2d') gives null for a big canvas; crash.js stands in)
// Each body must also still be there (its skin not made see-through by a canvas that drew nothing), and on a phone
// the normal map is never a canvas. CHARLIGHT_SHOT=<folder>: a picture of each body measured.
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MAX_MEAN = 6, MAX_BIG = 0.03, LIT = 60, MIN_SEEN = 6, MIN_LIT = 3;      // (shades of 255; a real map: 1-3 on average, under 1% past 30; an empty one: 30-60, 55-85%)
const CASES = {
  purge: () => { const dI = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) { const r = dI.call(this, src, ...a), c = this.canvas;
      if (src && src.width >= 1024 && c && c.width >= 256 && !c.isConnected) setTimeout(() => { if (c.width >= 256) this.clearRect(0, 0, c.width, c.height); }, 0);
      return r; }; },
  limit: () => { const gc = HTMLCanvasElement.prototype.getContext; window.__refused = 0;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      if (t === '2d' && !this.__has2d) { if (this.width * this.height >= 512 * 512) { window.__refused++; return null; } this.__has2d = 1; }
      return gc.call(this, t, ...a); }; },
};

export default async function () {
  const C = checker('charlight'), b = await launch(), SHOT = process.env.CHARLIGHT_SHOT;
  try {
    for (const [name, f] of Object.entries(CASES)) { const [cl, half] = (process.env.CL || '').split('/'); if (cl && !name.includes(cl)) continue;      // (CL=purge/1, CL=purge/2, CL=limit/1, CL=limit/2: one of them, half the squad, to keep a run under 90 seconds)
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript((ua) => { Object.defineProperty(navigator, 'userAgent', { get: () => ua }); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); }, IPH);
      await p.addInitScript(f);
      try {
        await startGame(p, { place: 'garden', mode: 'roam', dev: true, extra: '&sky=sunny' });
        const r = await p.evaluate(async ([SHOT, half]) => {
          const T = RS.THREE, R = RS.renderer, cv = R.domElement, gl = R.getContext(); R.setAnimationLoop(null);
          for (let i = 0; i < 400 && RS.cast.some(c => c.rag && !c.rag.mesh); i++) await new Promise(res => setTimeout(res, 50));      // (every body's model in)
          for (let i = 0; i < 30; i++) RS.sim(1 / 30);
          // (where the sun is: the way its shadow picture looks, turned round. js/sunlight.js has every map's sun)
          const { UL } = await import('./js/sunlight.js'), sd = new T.Vector3(UL.wxS2.x, UL.wxS2.y, UL.wxS2.z).negate();
          if (!(UL.wxL.x > 0) || sd.length() < 1e-6) return { err: 'no sun in the garden' };
          sd.normalize(); const W = cv.width, H = cv.height, out = { who: {}, shots: [], refused: window.__refused };
          const grab = (cam) => { R.render(RS.scene, cam); const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
          const lum = (p, i) => 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
          for (const c of RS.cast.filter((c, i) => !half || i % 2 === half - 1)) { const mesh = c.rag && c.rag.mesh; if (!mesh || !mesh.material) continue;
            const m = mesh.material, nm = m.normalMap, im = nm && nm.image, part = c.rag.parts.chest || c.rag.parts.head; if (!part) continue;
            const o = out.who[c.id] = { canvas: !!(im && typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement), normal: !!nm };
            const hp = part.body.position, cam = new T.PerspectiveCamera(50, W / H, 0.05, 100);
            cam.position.set(hp.x + sd.x * 1.3, hp.y + 0.1, hp.z + sd.z * 1.3); cam.lookAt(hp.x, hp.y - 0.1, hp.z); cam.updateMatrixWorld();
            const vis = mesh.visible; mesh.visible = false; const bg = grab(cam); mesh.visible = true; const A = grab(cam);
            if (SHOT) out.shots.push([c.id, cv.toDataURL('image/png')]);
            m.normalMap = null; m.needsUpdate = true; const N = grab(cam); m.normalMap = nm; m.needsUpdate = true; mesh.visible = vis;
            let n = 0, all = 0, d = 0, big = 0, lit = 0;
            for (let y = Math.round(H * 0.2); y < H * 0.8; y++) for (let x = Math.round(W * 0.2); x < W * 0.8; x++) { const i = (y * W + x) * 4; all++;
              const b0 = lum(bg, i); if (Math.abs(lum(A, i) - b0) + Math.abs(lum(N, i) - b0) < 12) continue;      // (not the body)
              n++; const k = Math.abs(lum(A, i) - lum(N, i)); d += k; if (k > 30) big++; lit += lum(N, i); }
            Object.assign(o, { body: +(n / all).toFixed(2), lit: n ? Math.round(lit / n) : 0, mean: n ? +(d / n).toFixed(1) : 0, big: n ? +(big / n).toFixed(3) : 0 });
          }
          return out;
        }, [!!SHOT, +half || 0]);
        if (r.err) { C.ok(false, `${name}: ${r.err}`); continue; }
        const W = Object.entries(r.who), seen = W.filter(([, o]) => o.body >= 0.2), lit = seen.filter(([, o]) => o.normal && o.lit >= LIT);
        console.log(`  charlight ${name}${r.refused != null ? ` (${r.refused} canvases refused)` : ''}: ` + W.map(([w, o]) => `${w} ${o.body >= 0.2 ? `${o.mean}/${(o.big * 100).toFixed(1)}%${o.lit >= LIT ? '' : ' shade'}` : 'unseen'}`).join(', '));
        if (name === 'limit') C.ok(r.refused > 0, `limit: the canvas limit was never reached`);
        C.ok(seen.length >= MIN_SEEN / (half ? 2 : 1), `${name}: only ${seen.length} of ${W.length} bodies could be seen (at least ${MIN_SEEN}): ${W.filter(([, o]) => o.body < 0.2).map(([w]) => w).join(', ')} gone (a see-through skin?)`);
        C.ok(lit.length >= MIN_LIT / (half ? 3 : 1), `${name}: only ${lit.length} bodies in the sun to judge (at least ${MIN_LIT})`);
        for (const [w, o] of W) C.ok(!o.canvas, `${name} ${w}: its normal map is a canvas on a phone (an iPhone can lose its picture before it's drawn)`);
        for (const [w, o] of lit) {
          C.ok(o.mean <= MAX_MEAN, `${name} ${w}: in the sun, its surface detail changes its light by ${o.mean} shades on average (at most ${MAX_MEAN}): an empty normal map (faces split, shirts in triangles)`);
          C.ok(o.big <= MAX_BIG, `${name} ${w}: ${(o.big * 100).toFixed(1)}% of it lit more than 30 shades off by its normal map (at most ${MAX_BIG * 100}%): an empty normal map`);
        }
        if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); for (const [w, u] of r.shots) fs.writeFileSync(`${SHOT}/${name}_${w}.png`, Buffer.from(u.split(',')[1], 'base64')); }
        const bad = p.errors.filter(x => !/Couldn't load texture|canvas refused/.test(x)); C.ok(!bad.length, `${name}: page errors: ${bad.slice(0, 3).join(' | ')}`);
      } catch (e) { C.ok(false, `${name}: ${String(e.message).slice(0, 300)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
