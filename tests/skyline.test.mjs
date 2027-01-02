// THE SKYLINE LET GO OF (js/memory.js uploadShaderPics): the painted distance round the pub is a 4096 x 288 canvas, 5MB (it was 1024 high, 17MB, its top three quarters empty), which
// stayed in ordinary memory all game after it had gone to the graphics chip (an iPhone short of memory closes the page). Upright
// phone, Search & Destroy at the pub: the canvas is empty once the game's loaded, and the picture on the chip is still exactly
// what was drawn, even when something asks for it to be sent again. Then the 3D context is lost and comes back: the page starts
// itself again (main.js), and the skyline on the new one is the same, pixel for pixel. Lidl has one too: the same there.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const PHONE = { width: 390, height: 844, mobile: true };
// (what's on the chip, read back: the skyline drawn flat to a target of its own, as numbers. And its canvas, noted as it's made)
const WATCH = () => { const ce = Document.prototype.createElement; window.__pano = [];
  Document.prototype.createElement = function (n, ...a) { const e = ce.call(this, n, ...a); if (/^canvas$/i.test(n)) { const w = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'height');
    Object.defineProperty(e, 'height', { configurable: true, get() { return w.get.call(this); }, set(v) { w.set.call(this, v); if (v === 288 && this.width === 4096) __pano.push(this); } }); } return e; };
  window.__sky = () => { const T = RS.THREE, r = RS.renderer; let t = null; RS.scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uPano) t = u.uPano.value; }); if (!t) return null;
    const W = 2048, H = 512, rt = new T.WebGLRenderTarget(W, H), sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { m: { value: t } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D m; varying vec2 v; void main() { gl_FragColor = texture2D(m, v); }', depthTest: false }));
    q.frustumCulled = false; sc.add(q); const was = r.getRenderTarget(); r.setRenderTarget(rt); r.render(sc, cam); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(was); rt.dispose(); q.geometry.dispose(); q.material.dispose();
    let h = 2166136261, seen = new Set(); for (let i = 0; i < px.length; i++) h = Math.imul(h ^ px[i], 16777619) >>> 0; for (let i = 0; i < px.length; i += 4 * 61) seen.add(px[i] << 16 | px[i + 1] << 8 | px[i + 2]);
    let top = 0; for (let i = W * (H - 1) * 4 + 3; i < px.length; i += 4) top = Math.max(top, px[i]);      // (its top row: nothing cut off)
    return { h, top, colours: seen.size, held: __pano.reduce((n, c) => n + c.width * c.height * 4, 0), made: __pano.length }; }; };

async function place(C, b, pl, md, lose) {
  const p = await newPage(b, PHONE); let loads = 0; p.on('load', () => loads++); await p.addInitScript(WATCH);
  await startGame(p, { place: pl, mode: md }); const at = `${pl} ${md}`;
  const a = await p.evaluate(() => __sky()); console.log(`  skyline ${at}`, JSON.stringify(a));
  C.ok(a && a.made === 1, `${at}: no skyline found, or drawn more than once: ${JSON.stringify(a)}`);
  C.ok(a && a.held === 0, `${at}: the skyline's canvas is still held, ${a && Math.round(a.held / 1e6)}MB`);
  C.ok(a && a.colours > 50, `${at}: the skyline on the chip is blank (${a && a.colours} colours)`);
  C.ok(a && a.top === 0, `${at}: something on the skyline's taller than what's held of it (js/levels/outdoor.js PANO_H)`);
  const again = await p.evaluate(() => { RS.scene.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.uPano) u.uPano.value.needsUpdate = true; }); return __sky(); });
  C.ok(again && a && again.h === a.h, `${at}: asked for again, the skyline changed`);
  const early = p.errors.slice(); C.ok(!early.length, `${at}: page errors: ${early.slice(0, 3).join(' | ')}`);
  if (lose) { const was = loads; await p.evaluate(() => { window.__old = 1; const x = RS.renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 800); });
    const ok = await p.waitForFunction(() => !window.__old && window.RS && RS.scene && document.body.classList.contains('ready') && !window.__glLost, null, { timeout: 120000, polling: 300 }).then(() => true, () => false);
    C.ok(ok && loads > was, `${at}: the game never came back after its 3D context was lost`);
    const c = ok && await p.evaluate(() => __sky()); console.log('  skyline back', JSON.stringify(c)); C.ok(c && c.h === a.h && c.held === 0, `${at}: the skyline's not the same after a lost context: ${JSON.stringify(c)}, was ${JSON.stringify(a)}`); }
  // (three.js's compileAsync (js/sndshop.js), still waiting for a shader as the context's taken away on purpose, throws in a timer of its own on the page that's about to go: its own race, nothing to do with the skyline)
  const late = p.errors.slice(early.length).filter(e => !/reading 'isReady'/.test(e)); if (p.errors.length > early.length + late.length) console.log('  skyline: compileAsync cut off by the lost context');
  C.ok(!late.length, `${at}: page errors after the lost context: ${late.slice(0, 3).join(' | ')}`); await p.context().close();
}
export default async function () {
  const C = checker('skyline'), b = await launch();
  try { await Promise.all([place(C, b, 'pub', 'snd', true), place(C, b, 'shop', 'roam', false)]); } finally { await b.close(); }
  return C.fails;
}
