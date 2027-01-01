// WHAT EVERY SURFACE IS BUILT WITH (js/weather.js WX_DRY, WX_THING; js/sunlight.js): a phone builds about a hundred surfaces' drawing code while a map loads, so what a game can't
// show isn't in it. 1. a dry game: no puddles in anything, and the lot of it no longer than LETTERS (6.0 million before, 3.8 to 4.3 with this, by how many things are out; it only goes down)
// 2. one started again with no warning stays dry; 3. the next game's a wet one: the puddles are built a surface or two a picture while the score's up, and when it rains nothing's built
// 4. a wet game has them from the start. PLACES=pub,shop
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const PLACES = (process.env.PLACES || 'pub').split(','), LETTERS = { pub: 4.5e6 };
export default async function () {
  const C = checker('puddles'), b = await launch();
  for (const place of PLACES) for (const sky of ['sunny', 'rain']) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place, mode: 'roam', extra: '&sky=' + sky });
    const r = await p.evaluate((sky) => { const W = window.__weather, R = RS.renderer, gl = R.getContext(), X = gl.getExtension('WEBGL_debug_shaders'), P = () => R.info.programs, lit = () => P().filter(q => /#define WX_SUN/.test(gl.getShaderSource(q.fragmentShader))), dry = () => lit().filter(q => q.cacheKey.includes('WX_DRY')).length;
      R.setAnimationLoop(null); const out = { sky: W.skyName, lit: lit().length, dry: dry(), wet: lit().filter(q => !q.cacheKey.includes('WX_DRY')).map(q => q.type + ' ' + q.name + ' ' + q.cacheKey.slice(0, 120)), people: lit().filter(q => !/#define WX_THING/.test(gl.getShaderSource(q.fragmentShader))).length, bones: lit().filter(q => /#define USE_SKINNING/.test(gl.getShaderSource(q.vertexShader))).length, letters: P().reduce((n, q) => n + X.getTranslatedShaderSource(q.fragmentShader).length, 0) };
      if (sky !== 'sunny') return out; history.replaceState(null, '', location.href.replace('&sky=sunny', ''));      // (or that's every sky there is)
      const cam = new RS.THREE.PerspectiveCamera(75, 390 / 844, 0.05, 400), look = (i) => { cam.position.set(0, 1.7, i < 12 ? 2 : 9); cam.rotation.set(-0.15, i * Math.PI / 6, 0, 'YXZ'); cam.updateMatrixWorld(); W.update(1 / 30, cam); const n = P().length; R.render(RS.scene, cam); return P().length - n; };
      out.again = []; for (let i = 0; i < 12; i++) { W.roll(); out.again.push(W.skyName); } W.setSky('sunny'); for (let i = 0; i < 24; i++) look(i);
      const was = P().length; W.puddlesIn(); out.each = 0; let n = P().length, left = 0; for (let i = 0; i < 300; i++) { W.update(1 / 30, cam); const m = P().length; if (m > n) { out.each = Math.max(out.each, m - n); left = i; } n = m; } out.took = left; out.put = n - was; out.seen = 0; W.setSky('rain'); const had = new Set(P()); for (let i = 0; i < 24; i++) out.seen += look(i); out.late = P().filter(q => !had.has(q)).map(q => q.type + ' ' + q.name + ' ' + q.cacheKey.slice(0, 80)); out.sunny = 0; W.setSky('sunny'); for (let i = 0; i < 24; i++) out.sunny += look(i); return out; }, sky);
    console.log(`  ${place} ${sky}: ${JSON.stringify(r)}`); C.ok(r.sky === sky && r.lit > 20, `${place}: ${r.sky}, ${r.lit} lit`); C.ok(r.people <= r.bones, `${place} ${sky}: what only people need is in ${r.people} surfaces, ${r.bones} of them people`);
    if (sky === 'sunny') { C.ok(r.dry === r.lit, `${place}: puddles in ${r.lit - r.dry} of a dry game's ${r.lit}`); C.ok(!LETTERS[place] || r.letters <= LETTERS[place], `${place}: ${r.letters} letters of drawing code, at most ${LETTERS[place]}`);
      C.ok(!r.again.some(n => /rain|wet|storm/.test(n)) && new Set(r.again).size > 2, `${place}: started again with no warning: ${r.again}`); C.ok(r.put > 10 && r.each <= 3, `${place}: ${r.put} built for the wet one coming, ${r.each} at once`); C.ok(!r.seen && !r.sunny, `${place}: ${r.seen} built as it rained, ${r.sunny} as it stopped`); }
    else C.ok(!r.dry, `${place}: ${r.dry} of a wet game's ${r.lit} have no puddles`);
    C.ok(!p.errors.length, `${place} ${sky}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`); await p.close();
  }
  await b.close(); return C.fails;
}
