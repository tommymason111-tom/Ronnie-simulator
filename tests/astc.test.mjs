// SIGN SHEETS A QUARTER OF THE SIZE ON THE GRAPHICS CHIP (js/astc.js): they look the same, and nothing's lost when it can't be done.
// Each part on its own, under 90 seconds: AS=same (PLACES=pub,shop,garden,restaurant: one a run), rig, lost
//   same   a real game: every solid sheet is an ASTC one, and each is read back off the chip next to the plain one it was made from, full size and
//          its next three smaller copies: how many pixels are out, and by how much (LIMITS below: what it reaches, a little over)
//   rig    three signs on a sheet, no game: the colours come out right; the meter (lib/glmem.js) counts exactly the blocks' own bytes; a sign
//          drawn on again comes back out of its sheet with its new picture; and with no ASTC, a shader that won't build, a chip that
//          draws it wrong, or the 3D lost half way: the plain sheet, the right colours, no error
//   lost   the 3D context lost in a game and given back: into the game again, its sheets made again, not blank
//   folk   people's pictures: everybody's is a squeezed one, in place, and looks the same as the plain one it was made from (FOLK below); one that's gone
//          from the chip comes back plain, the right picture, and is squeezed again the next time
import fs from 'fs';
import { launch, newPage, checker, sleep, ROOT } from './lib/game.mjs';
import { phonePage } from './lib/memsweep.mjs';
const PARTS = (process.env.AS || 'rig,same,lost,folk').split(','), PLACES = (process.env.PLACES || 'pub').split(','), PHONE = { width: 390, height: 844, mobile: true };
const GLMEM = fs.readFileSync(ROOT + '/tests/lib/glmem.js', 'utf8'), GAME = (pl) => `http://game.local/index.html?go=1&place=${pl}&mode=roam`;
// % of pixels more than 16 out of 255 at full size, at the three smaller sizes (by place: Lidl's little labels, four colours in four pixels, are as near as
// ASTC gets; what it reaches is 0.19, 0.21, 0.55 and 1.51, and the worst patches were looked at five times life size: no difference to see), and the
// worst pixel anywhere (67). Drawn in the game it's far less: the pub's rooms are never more than 11 out, 12 views round Lidl never had 0.002% over 16
const LIMITS = { full: 0.04, small: { pub: 0.4, garden: 0.4, restaurant: 0.9, shop: 2.2 }, worst: 110 };
// people: how near, in decibels (what it reaches: 41 to 47 at full size, 35 to 41 the third copy down), and the worst pixel (51). Drawn close up, a face filling the
// view, all sixteen were looked at next to the plain ones, at three times life size too: no difference to see
// (surface detail, their normal maps: how far each point's direction is turned, in degrees, on average; 'worst', the most of any point more than 10 degrees out, %.
// The black between a picture's pieces, facing inwards, is on nobody: not counted, but it's in the smaller copies' edges: Lewis and Aidan, 1.1 and 1.8, looked at close up under side light, no difference to see; everybody else 0.4 and 0.35)
const FOLK = { skin: { full: 40.5, small: 34.5, worst: 70 }, relief: { full: -1.3, small: -2.2, worst: 0.4 } };
// a picture read back off the chip, one of its sizes (as the chip draws it, 0..255 again)
const BACK = () => { window.__raw = (R, t, lv, w, h) => __back(R, t, lv, w, h, 1); window.__back = (R, t, lv, w, h, raw) => { const gl = R.getContext(), pr = gl.createProgram(), sh = (y, s) => { const x = gl.createShader(y); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); gl.deleteShader(x); };
  sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}'); sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform highp sampler2D s;uniform int lv;out vec4 o;void main(){vec3 l=texelFetch(s,ivec2(gl_FragCoord.xy),lv).rgb;o=vec4(mix(1.055*pow(max(l,vec3(.0031308)),vec3(1./2.4))-.055,l*12.92,lessThanEqual(l,vec3(.0031308))),1.);}'.replace(/o=.*$/, (m) => raw ? 'o=vec4(l,1.);}' : m)); gl.linkProgram(pr);
  const tx = gl.createTexture(), fb = gl.createFramebuffer(), px = new Uint8Array(w * h * 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
  for (const c of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.useProgram(pr); gl.uniform1i(gl.getUniformLocation(pr, 'lv'), lv); gl.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.deleteTexture(tx); gl.deleteFramebuffer(fb); gl.deleteProgram(pr); R.resetState(); return px; }; };
const sheetsOf = () => { const l = new Map(); RS.scene.traverse(o => { if (o.name === 'signs') l.set(o.material.map, o.material); }); return [...l].map(([t, m]) => ({ w: t.image.width, h: t.image.height, small: !!t.isCompressedTexture, solid: !m.transparent && !m.alphaTest })); };
const start = async (p, pl) => { await p.goto(GAME(pl), { timeout: 80000 }); await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 80000 }); await p.evaluate(() => RS.renderer.setAnimationLoop(null)); };

async function same(C, b, pl) {
  const p = await newPage(b, PHONE); await p.addInitScript(BACK); await p.addInitScript(() => { window.__squeezeQuick = 0; window.__two = []; window.__squeezed = (r, t, z) => { t.dispose = () => {}; __two.push([t, z]); }; });
  await start(p, pl); const l = await p.evaluate(sheetsOf), n = await p.evaluate(() => __two.length);
  C.ok(l.length > 0 && l.some(s => s.solid), `${pl}: no sign sheets at all: the test isn't testing anything`); C.ok(l.every(s => s.small === s.solid), `${pl}: held in full on the chip: ${l.filter(s => s.solid && !s.small).map(s => s.w + 'x' + s.h)}; see-through and squeezed: ${l.filter(s => !s.solid && s.small).length}`);
  console.log(`  astc ${pl}: ${n} sheets in ${await p.evaluate(async () => { const { MADE } = await import('./js/astc.js'); return Math.round(MADE.ms) + 'ms (software drawing), the test card ' + MADE.card; })} out`);
  for (let i = 0; i < n; i++) { const r = await p.evaluate((i) => { const [t, z] = __two[i], W = z.image.width, H = z.image.height, o = { size: W + 'x' + H, full: 0, small: 0, worst: 0 };
      for (let lv = 0; lv < 4; lv++) { const w = Math.max(1, W >> lv), h = Math.max(1, H >> lv), a = __back(RS.renderer, t, lv, w, h), c = __back(RS.renderer, z, lv, w, h); let n = 0; for (let k = 0; k < a.length; k += 4) { const e = Math.max(Math.abs(a[k] - c[k]), Math.abs(a[k + 1] - c[k + 1]), Math.abs(a[k + 2] - c[k + 2])); if (e > 16) n++; if (e > o.worst) o.worst = e; } n = n / (w * h) * 100; if (lv) o.small = Math.max(o.small, n); else o.full = n; } return o; }, i);
    console.log(`  astc ${pl} sheet ${i + 1}, ${r.size}: over 16 out: ${r.full.toFixed(3)}% (smaller copies ${r.small.toFixed(3)}%), the worst pixel ${r.worst}`);
    C.ok(r.full <= LIMITS.full && r.small <= LIMITS.small[pl] && r.worst <= LIMITS.worst, `${pl} sheet ${i + 1} (${r.size}) doesn't look the same: ${r.full.toFixed(3)}% of its pixels are more than 16 out (${LIMITS.full} at most), ${r.small.toFixed(3)}% in its smaller copies (${LIMITS.small[pl]}), the worst by ${r.worst} (${LIMITS.worst})`); }
  C.ok(!p.errors.length, `${pl}: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}
// (in the page) three signs packed and drawn. how: what goes wrong
const three = async (how) => { const T = await import('three'), { atlasSigns } = await import('./js/perf.js'), M = await import('./js/memory.js'), A = await import('./js/astc.js'), { canvasTex } = await import('./js/textures.js');
  const c = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: c }), gl = R.getContext(), out = { how }; R.setPixelRatio(1); R.setSize(90, 30, false); R.outputColorSpace = T.SRGBColorSpace;
  if (how === 'no astc') { const f = gl.getExtension; gl.getExtension = (n) => /astc/.test(n) ? null : f.call(gl, n); }
  if (how === 'shader') { const f = gl.shaderSource; gl.shaderSource = (s, t) => f.call(gl, s, /uniform int lod/.test(t) ? t.replace('void main', 'void mian') : t); }
  if (how === 'wrong') { const f = gl.compressedTexSubImage2D; gl.compressedTexSubImage2D = (...a) => { a[7] = new Uint8Array(a[7].length); return f.apply(gl, a); }; }
  if (how === 'cut off') { const f = gl.readPixels; let n = 0; gl.readPixels = (...a) => { const r = f.apply(gl, a); if (a[4] === gl.RGBA_INTEGER && ++n === 9) gl.getExtension('WEBGL_lose_context').loseContext(); return r; }; }
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1.5, 1.5, 0.5, -0.5, 0, 2), own = document.createElement('canvas'); cam.position.z = 1; own.width = own.height = 512; const og = own.getContext('2d'); og.fillStyle = '#20c040'; og.fillRect(0, 0, 512, 512);
  const pics = [canvasTex(512, 512, (g) => { g.fillStyle = '#c0392b'; g.fillRect(0, 0, 512, 512); }), new T.CanvasTexture(own), canvasTex(512, 512, (g) => { g.fillStyle = '#1b3f8b'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.font = '900 60px Arial'; g.fillText('PIE AND CHIPS', 10, 90); })]; pics[1].colorSpace = T.SRGBColorSpace;
  const signs = pics.map((t, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t })); m.position.x = i - 1; m.userData.sign = 'x'; sc.add(m); return m; });
  out.packed = atlasSigns(sc, { onSheet: (t) => M.uploadSmall(R, t) || M.uploadNow(R, t) }).packed; A.restSqueezer(R); const sheet = sc.children.find(o => o.name === 'signs').material.map; out.small = !!sheet.isCompressedTexture; out.card = A.MADE.card;
  const look = () => { R.render(sc, cam); const u = new Uint8Array(90 * 30 * 4); gl.readPixels(0, 0, 90, 30, gl.RGBA, gl.UNSIGNED_BYTE, u); return [15, 45, 75].map(x => [...u.subarray((6 * 90 + x) * 4, (6 * 90 + x) * 4 + 3)]); };
  if (how === 'cut off') { out.lost = gl.isContextLost(); return out; }
  out.drawn = look(); const e = window.__glmem.of(R.properties.get(sheet).__webglTexture); out.bytes = e && e.sum; out.want = 0; for (let w = sheet.image.width, h = sheet.image.height, i = 0; i < 12; i++) out.want += Math.ceil(Math.max(1, w >> i) / 4) * Math.ceil(Math.max(1, h >> i) / 4) * 16;
  M.sweep(sc); out.swept = look(); og.fillStyle = '#f0c020'; og.fillRect(0, 0, 512, 512); pics[1].needsUpdate = true; out.redrawn = look(); out.back = signs[1].parent === sc && signs[0].parent !== sc; out.gl = gl.getError(); return out; };
// (in the page) a bumpy board lit from the side, its surface detail plain, then squeezed (two numbers, the third worked out in the shader). how: what goes wrong
const bumpy = async (how) => { const T = await import('three'), A = await import('./js/astc.js'), R = new T.WebGLRenderer(), gl = R.getContext(), N = 256, px = new Uint8Array(N * N * 4); R.setPixelRatio(1); R.setSize(200, 200, false);
  if (how === 'no etc') { const f = gl.getExtension; gl.getExtension = (n) => /texture_etc/.test(n) ? null : f.call(gl, n); }
  if (how === 'wrong') { const f = gl.compressedTexSubImage2D; gl.compressedTexSubImage2D = (...a) => { a[7] = new Uint8Array(a[7].length); return f.apply(gl, a); }; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = Math.sin(x / 9) * 0.7, b = Math.cos(y / 13) * 0.7, l = Math.hypot(a, b, 1); px.set([a / l, b / l, 1 / l].map(v => Math.round(v * 127.5 + 127.5)).concat(255), (y * N + x) * 4); }
  const t = new T.DataTexture(px, N, N, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 4), sun = new T.DirectionalLight(0xffffff, 3), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshLambertMaterial({ color: 0xc09070, normalMap: t })); m.material.defines = { RS_RG: '' }; cam.position.z = 2; sun.position.set(2, 0.6, 1); sc.add(m, sun);
  const look = () => { R.render(sc, cam); const u = new Uint8Array(200 * 200 * 4); gl.readPixels(0, 0, 200, 200, gl.RGBA, gl.UNSIGNED_BYTE, u); return u; }, a = look(), n = await A.squeezeFolk(R, [[t, 'relief']]), z = look(); let worst = 0, sum = 0, lo = 255, hi = 0; for (let k = 0; k < a.length; k++) { sum += Math.abs(a[k] - z[k]); worst = Math.max(worst, Math.abs(a[k] - z[k])); if (k % 4 === 0) { lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k]); } }
  return { how, n, small: A.isSqueezed(t), worst, mean: +(sum / a.length).toFixed(2), light: [lo, hi], card: A.MADE.bumps, gl: gl.getError() }; };
async function rig(C, b) {
  const map = fs.readFileSync(ROOT + '/index.html', 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0], RED = [192, 57, 43], GREEN = [32, 192, 64], BLUE = [27, 63, 139], GOLD = [240, 192, 32], near = (a, z) => !!a && a.every((l, i) => l.every((v, k) => Math.abs(v - z[i][k]) <= 2));
  for (const how of ['as it is', 'no astc', 'shader', 'wrong', 'cut off']) {
    const p = await newPage(b, PHONE); await p.addInitScript({ content: GLMEM }); await p.route('http://game.local/__astc', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' + map + '<body>' })); await p.goto('http://game.local/__astc');
    await p.evaluate(() => { window.__squeezeQuick = 0; }); const r = await p.evaluate(three, how).catch(e => ({ err: String(e).slice(0, 300) })); console.log('  astc rig', JSON.stringify(r)); await sleep(200);
    C.ok(!r.err && r.packed === 3, `rig, ${how}: ${r.err || r.packed + ' of 3 signs packed'}`); C.ok(!p.errors.length, `rig, ${how}: ${p.errors.slice(0, 3).join(' | ')}`);
    if (how === 'cut off') { C.ok(r.lost && !r.small, `rig, the 3D lost half way: ${JSON.stringify(r)}`); await p.context().close(); continue; }
    C.ok(r.small === (how === 'as it is'), `rig, ${how}: the sheet's ${r.small ? 'an ASTC one' : 'the plain one'}`); C.ok(near(r.drawn, [RED, GREEN, BLUE]) && near(r.swept, [RED, GREEN, BLUE]), `rig, ${how}: the wrong colours: ${JSON.stringify(r.drawn)}, after a sweep ${JSON.stringify(r.swept)}`);
    C.ok(near(r.redrawn, [RED, GOLD, BLUE]) && r.back, `rig, ${how}: a sign drawn on again didn't come back out of its sheet: ${JSON.stringify(r.redrawn)}`); C.ok(r.gl === 0, `rig, ${how}: WebGL error ${r.gl}`);
    if (r.small) C.ok(r.bytes === r.want, `rig: the meter counts ${r.bytes} bytes for a sheet of ${r.want}`); await p.context().close(); }
  for (const how of ['as it is', 'no etc', 'wrong']) {
    const p = await newPage(b, PHONE); await p.route('http://game.local/__astc', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' + map + '<body>' })); await p.goto('http://game.local/__astc');
    const r = await p.evaluate(bumpy, how).catch(e => ({ err: String(e).slice(0, 300) })); console.log('  astc rig, surface detail', JSON.stringify(r)); C.ok(!r.err && r.small === (how === 'as it is') && r.worst <= (r.small ? 24 : 0) && r.mean < 1 && r.light[1] - r.light[0] > 60 && r.gl === 0 && !p.errors.length, `rig, surface detail, ${how}: ${JSON.stringify(r)} ${p.errors.slice(0, 2)}`); await p.context().close(); }
}
async function lost(C, b) {
  const p = await newPage(b, PHONE); let loads = 0; p.on('load', () => loads++); await p.addInitScript(BACK); await start(p, 'pub'); const was = await p.evaluate(sheetsOf);
  await p.evaluate(() => { window.__before = 1; const x = RS.renderer.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 800); });
  const ok = await p.waitForFunction(() => !window.__before && window.RS && document.body.classList.contains('ready') && !window.__glLost, null, { timeout: 80000, polling: 400 }).then(() => true, () => false); C.ok(ok && loads === 2, `lost: the game never came back (${loads} loads)`);
  if (ok) { const now = await p.evaluate(sheetsOf), blank = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const l = new Set(); RS.scene.traverse(o => { if (o.name === 'signs' && o.material.map.isCompressedTexture) l.add(o.material.map); }); return [...l].filter(t => { const w = t.image.width >> 3, h = t.image.height >> 3, a = __back(RS.renderer, t, 3, w, h); let s = 0; for (let k = 0; k < a.length; k += 4) if (a[k] + a[k + 1] + a[k + 2] > 60) s++; return s < w * h * 0.1; }).length; });
    console.log(`  astc lost: ${was.filter(s => s.small).length} squeezed sheets before, ${now.filter(s => s.small).length} after, ${blank} blank`); C.ok(now.filter(s => s.small).length === was.filter(s => s.small).length && was.some(s => s.small), `lost: ${JSON.stringify(was)} before, ${JSON.stringify(now)} after`); C.ok(!blank, `lost: ${blank} sheets blank after`); }
  C.ok(!p.errors.length, `lost: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}
async function folk(C, b) {
  const p = await phonePage(b); await p.addInitScript(BACK); await p.addInitScript(() => { window.__squeezeQuick = 0; window.__squeezeMs = 1e9; window.__was = new Map(); window.__squeezing = (R, t, kind) => { __was.set(t, { kind, l: [0, 1, 2, 3].map(i => (kind === 'skin' ? __back : __raw)(R, t, i, t.image.width >> i, t.image.height >> i)) }); }; }); await start(p, 'grid');
  const r = await p.evaluate(async () => { const { folkPictures } = await import('./js/ragdoll.js'), A = await import('./js/astc.js'), R = RS.renderer, all = folkPictures(), out = { l: [], card: A.MADE.card, by: A.MADE.by };
    window.__near = (t, was) => { let full = 99, small = 99, worst = 0;
      if (was.kind === 'relief') { was.l.forEach((a, i) => { const z = __raw(R, t, i, t.image.width >> i, t.image.height >> i), two = A.isSqueezed(t); let q = 0, n = 0, far = 0; for (let k = 0; k < a.length; k += 4) { if (a[k + 2] < 128) continue; const v = [0, 1, 2].map(c => a[k + c] / 127.5 - 1), u = [0, 1, 2].map(c => z[k + c] / 127.5 - 1); if (two) u[2] = Math.sqrt(Math.max(0, 1 - u[0] * u[0] - u[1] * u[1]));
          const e = Math.acos(Math.min(1, (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / Math.hypot(...v) / Math.hypot(...u))) * 180 / Math.PI; q += e * e; n++; if (e > 10) far++; } const d = -Math.sqrt(q / n); if (i) small = Math.min(small, d); else full = d; worst = Math.max(worst, far / n * 100); }); return { full, small, worst }; } was.l.forEach((a, i) => { const z = __back(R, t, i, t.image.width >> i, t.image.height >> i); let q = 0; for (let k = 0; k < a.length; k++) if (k % 4 < 3) { const d = Math.abs(a[k] - z[k]); q += d * d; if (d > worst) worst = d; } const db = 10 * Math.log10(65025 / Math.max(1e-9, q / (a.length * 0.75))); if (i) small = Math.min(small, db); else full = db; }); return { full, small, worst }; };
    for (const [t, kind] of all) { const w = __was.get(t), e = window.__glmem.of(R.properties.get(t).__webglTexture); let want = 0; for (let i = 0; i < 12; i++) if (i <= Math.log2(Math.max(t.image.width, t.image.height))) want += Math.ceil(Math.max(1, t.image.width >> i) / 4) * Math.ceil(Math.max(1, t.image.height >> i) / 4) * 16; out.l.push({ kind, small: A.isSqueezed(t), spare: !!t.image.data, bytes: e && e.sum, want, ...(w ? __near(t, w) : {}) }); } return out; });
  console.log('  astc folk: ' + Object.entries(r.by).map(([k, m]) => `${k}: ${m.n}, ${m.blocks} blocks, ${Math.round(m.ms)}ms, ${Math.round(m.longest)}ms the longest without a breath`).join('; ') + ' (software drawing)');
  for (const kind of new Set(r.l.map(x => x.kind))) { const l = r.l.filter(x => x.kind === kind), F = FOLK[kind], m = (k, f) => f(...l.map(x => x[k])); C.ok(l.length >= 15 && l.every(x => x.small && !x.spare), `folk: ${kind}: ${l.filter(x => !x.small).length} of ${l.length} not squeezed, ${l.filter(x => x.spare).length} still have their spare copy`); if (!l.every(x => x.small)) continue;
    console.log(`  astc folk ${kind}: ${kind === 'skin' ? `${m('full', Math.min).toFixed(1)}dB or nearer, smaller copies ${m('small', Math.min).toFixed(1)}, the worst pixel ${m('worst', Math.max)}` : `turned ${-m('full', Math.min).toFixed(2)} degrees on average at most, smaller copies ${-m('small', Math.min).toFixed(2)}, more than 10 out: ${m('worst', Math.max).toFixed(3)}%`}, ${(l.reduce((a, x) => a + x.bytes, 0) / 1048576).toFixed(1)}MB`); C.ok(l.every(x => x.full >= F.full && x.small >= F.small && x.worst <= F.worst), `folk: ${kind} doesn't look the same: ${JSON.stringify(l.filter(x => !(x.full >= F.full && x.small >= F.small && x.worst <= F.worst)))}`);
    C.ok(l.every(x => x.bytes === x.want), `folk: ${kind}: the meter counts ${l.map(x => x.bytes)}, their blocks are ${l.map(x => x.want)}`); }
  const g = await p.evaluate(async () => { const { folkPictures } = await import('./js/ragdoll.js'), A = await import('./js/astc.js'), R = RS.renderer, l = folkPictures().slice(0, new Set(folkPictures().map(x => x[1])).size), o = [];      // (gone from the chip, whoever did it: the first one's; then drawn)
    for (const [t] of l) { t.dispose(); R.initTexture(t); } for (let i = 0; i < 200 && l.some(([t]) => !(t.image.data && t.image.width >= 256)); i++) await new Promise(r => setTimeout(r, 50)); for (const [t] of l) { const plain = !A.isSqueezed(t) && t.isDataTexture; R.initTexture(t); o.push([plain, __near(t, __was.get(t)).worst]); }
    const n = await A.squeezeFolk(R, l); return { o, n, again: l.map(([t]) => [A.isSqueezed(t), t.userData.stand || 0, Math.round(__near(t, __was.get(t)).full)]), gl: R.getContext().getError() }; });
  console.log('  astc folk, gone and back:', JSON.stringify(g)); C.ok(g.o.every(([plain, w]) => plain && w <= 1) && g.n === g.o.length && g.again.every(([s, st, db]) => s && !st && (db >= 40 || (db <= 0 && db >= -1))) && g.gl === 0, `folk: a picture gone from the chip didn't come back right: ${JSON.stringify(g)}`);
  C.ok(!p.errors.length, `folk: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close();
}
export default async function () {
  const C = checker('astc'), b = await launch();
  try { for (const k of PARTS) for (const pl of k === 'same' ? PLACES : ['']) await ({ same, rig, lost, folk })[k](C, b, pl); } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
