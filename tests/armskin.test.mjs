// YOUR OWN ARMS UP CLOSE (js/armskin.js), on a phone held upright, Ronnie with the pistol, on both his bodies (ARM_BODY=new|old):
//   - his skin has pores and creases: the small ups and downs they add on the screen, as a share of the skin's brightness
//   - where the skin folds over at a bend it's lit like the skin beside it (it was a dark wedge and a dashed dark line)
//   - his sleeves' ends are turned over, 2mm thick or more; a sleeve, a band and the skin are told apart (Ian's coat isn't skin)
//   - what it holds: under 4MB; 16 pictures at most in its program (all a phone allows); nobody's hands moved (no point's place changed)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const BODY = (process.env.ARM_BODY || 'new').split(',');
const LOOK = async (who) => {
  const F = RS.fpArms, s = RS.director.snd, R = RS.renderer, T = RS.THREE, cam = RS.player.camera, wait = (ms) => new Promise(r => setTimeout(r, ms));
  R.setAnimationLoop(null); RS.net.char = who; s.startT = 0;
  for (let i = 0; i < 600 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); if (s.H) s.H.ends = s.clock; } RS.sim(1 / 30); }
  // (always the same spot on the lawn, in the sun, a third of the way round from it: where the folds were at their darkest)
  const P = RS.player, wx = window.__weather; if (wx && wx.skyName !== 'sunny') wx.setSky('sunny'); P.rig.position.set(-2, P.rig.position.y, 17.5); const sun = new T.Vector3(); RS.scene.traverse(o => { if (o.isDirectionalLight && o.visible && o.intensity > 0) sun.copy(o.position).sub(o.target.position); }); P.flatYaw = Math.atan2(-sun.x, -sun.z) + 120 * Math.PI / 180; P.flatPitch = -0.06; const me = s.mine(); if (me) { me.alive = true; me.hp = 150; }
  s.giveGun('ketchup', undefined, undefined, true); s.my.drawEnd = 0;
  for (let i = 0; i < 700; i++) { if (s.H) s.H.ends = s.clock + 900; const me = s.mine(); if (me) { me.alive = true; me.hp = 150; } s.my.drawEnd = 0; RS.sim(1 / 30); if (i > 45 && F.ok && F.body && F.body.ch === who && F.body.warm && !F.pending) break; if (i > 20) await wait(30); }
  P.rig.position.set(-2, P.rig.position.y, 17.5); P.flatYaw = Math.atan2(-sun.x, -sun.z) + 120 * Math.PI / 180; P.flatPitch = -0.06; for (let i = 0; i < 20; i++) { const me = s.mine(); if (me) { me.alive = true; me.hp = 150; } RS.sim(1 / 30); }
  const B = F.body, m = B.mesh, mat = m.material, own = mat.userData.armSkin, g = m.geometry; if (!own) return { none: true };
  const W = 390, H = 422, draw = () => { const sz = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), P0 = cam.projectionMatrix.clone(), L0 = RS.fpProj.value.clone(), M = new T.Matrix4().set(1, 0, 0, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1);
    R.setPixelRatio(2); R.setSize(W, H, false); cam.projectionMatrix.premultiply(M); RS.fpProj.value.premultiply(M); R.render(RS.scene, cam); const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const x = c.getContext('2d'); x.drawImage(R.domElement, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
    cam.projectionMatrix.copy(P0); RS.fpProj.value.copy(L0); R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); return d; };
  const lum = (d, o) => d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11, w2 = W * 2, h2 = H * 2;
  draw(); draw();      // (the sun's shadows are a frame or two behind)
  const now = draw(), prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  // (which dots are skin, and which of them its other side: drawn again in flat colours)
  mat.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); sh.fragmentShader = sh.fragmentShader.replace(/\}\s*$/, '  gl_FragColor = rsK > 0.5 ? (gl_FrontFacing ? vec4(0.0, 1.0, 0.0, 1.0) : vec4(1.0, 0.0, 1.0, 1.0)) : vec4(0.0, 0.0, 1.0, 1.0); }'); }; mat.customProgramCacheKey = () => 'test-mask'; mat.needsUpdate = true;
  const mask = draw(); mat.onBeforeCompile = prev; mat.customProgramCacheKey = key; mat.needsUpdate = true;
  const fine = own.rsOwn.value.clone(); own.rsOwn.value.set(0, 0, 0, 0); const flat = draw(); own.rsOwn.value.copy(fine);
  const is = (o) => mask[o] < 30 && mask[o + 1] > 200 && mask[o + 2] < 30, fold = (o) => mask[o] > 200 && mask[o + 1] < 30 && mask[o + 2] > 200;
  let n = 0, a = 0, b = 0, folds = 0, dark = 0;
  for (let y = 4; y < h2 - 4; y++) for (let x = 4; x < w2 - 4; x++) { const o = (y * w2 + x) * 4;
    if (is(o) && is(o + 12) && is(o - 12) && is(o + 12 * w2) && is(o - 12 * w2)) { const hp = (d) => (lum(d, o) * 4 - lum(d, o + 12) - lum(d, o - 12) - lum(d, o + 12 * w2) - lum(d, o - 12 * w2)) / 4; n++; const q = hp(flat); a += Math.abs(hp(now) - q); b += lum(flat, o); }
    if (fold(o)) { let L = 0, c = 0; for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { const q = o + (j * w2 + i) * 4; if (is(q)) { L += lum(now, q); c++; } } if (c > 8) { folds++; if (lum(now, o) < L / c * 0.55) dark++; } } }
  // (what each piece is, the turned-over ends, and what it all holds)
  const Bb = g.attributes.rsB.array, kinds = { skin: 0, band: 0, sleeve: 0 }; for (const i of new Set(g.index.array)) kinds[Bb[i * 4 + 3] < -100 ? 'sleeve' : Bb[i * 4 + 3] < -30 ? 'band' : 'skin']++;
  let lip = 0; if (B.hem) { const P = B.hem.geometry.attributes.position, p = new T.Vector3(), q = new T.Vector3(); p.fromBufferAttribute(P, 0); q.fromBufferAttribute(P, 4); lip = p.distanceTo(q) * 1000; }
  const bytes = [g.attributes.rsA, g.attributes.rsB].reduce((s, a) => s + a.array.byteLength * 2, 0) + (B.hem ? Object.values(B.hem.geometry.attributes).reduce((s, a) => s + a.array.byteLength * 2, 0) : 0) + [own.rsSheet, own.rsMap].reduce((s, t) => s + t.value.image.width * t.value.image.height * 4 * 4 / 3 + (t.value.image.data ? t.value.image.data.byteLength : 0), 0);
  const gl = R.getContext(), pr = R.info.programs.find(p => p.cacheKey.includes('rsskin')); let pics = 0; if (pr) for (let i = 0, k = gl.getProgramParameter(pr.program, gl.ACTIVE_UNIFORMS); i < k; i++) { const u = gl.getActiveUniform(pr.program, i); if (![gl.FLOAT, gl.INT, gl.BOOL, gl.UNSIGNED_INT, gl.FLOAT_VEC2, gl.FLOAT_VEC3, gl.FLOAT_VEC4, gl.FLOAT_MAT3, gl.FLOAT_MAT4, gl.INT_VEC2, gl.INT_VEC3, gl.INT_VEC4].includes(u.type)) pics += u.size; }
  const base = ((B.rag.qlod && B.rag.qlod.base) || B.rag.mesh.geometry).attributes.position;
  return { dots: n, now: a / n, flat: b / n, folds, dark, kinds, lip, mb: bytes / 1048576, pics, same: base === g.attributes.position };
};
export default async function () {
  const C = checker('armskin'), b = await launch();
  try { for (const body of BODY) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(([c, n]) => { localStorage.setItem('rs_mp_char', c); if (n) sessionStorage.setItem('rs_newbody', '1'); }, ['ronnie', body === 'new']);
    await startGame(p, { place: 'pub', mode: 'snd', extra: '&sky=sunny' });
    for (const who of body === 'new' ? ['ronnie', 'ian'] : ['ronnie']) { const r = await p.evaluate(LOOK, who), W = `${who}, ${body} body`;
    if (r.none) { C.ok(false, `${W}: no skin on the arms (js/armskin.js armSkin)`); continue; }
    console.log(`  ${W}: ${r.dots} dots of skin, pores, creases and hairs ${(100 * r.now / r.flat).toFixed(2)}% of its brightness; ${r.folds} dots folded over, ${r.dark} of them dark; points skin ${r.kinds.skin}, band ${r.kinds.band}, sleeve ${r.kinds.sleeve}; a sleeve's end ${r.lip.toFixed(1)}mm thick; holds ${r.mb.toFixed(2)}MB, ${r.pics} pictures`);
    if (who === 'ronnie') { C.ok(r.folds > 8, `${W}: only ${r.folds} folded-over dots seen: nothing to judge the folds by`); C.ok(r.dots > 8000, `${W}: only ${r.dots} dots of skin seen`); C.ok(r.now / r.flat > 0.002, `${W}: the skin's as smooth as wax (${(100 * r.now / r.flat).toFixed(2)}% up and down, 0.2 at least)`); }
    C.ok(r.dark <= r.folds * 0.1 + 3, `${W}: ${r.dark} dots of folded-over skin drawn dark of ${r.folds}`);
    if (body === 'new') { C.ok(r.lip >= 2, `${W}: a sleeve's end has no thickness (${r.lip.toFixed(1)}mm)`); C.ok(r.kinds.sleeve > 100, `${W}: no sleeve found`); }
    C.ok(r.mb < 4, `${W}: the arms' skin holds ${r.mb.toFixed(2)}MB (4 at most)`); C.ok(r.pics > 0 && r.pics <= 16, `${W}: ${r.pics} pictures in its program (16 at most)`); C.ok(r.same, `${W}: the hands' points were moved`); }
    for (const e of new Set(p.errors)) C.ok(false, `${body} body: ${String(e).slice(0, 200)}`); await p.close(); } } finally { await b.close(); }
  return C.fails;
}
