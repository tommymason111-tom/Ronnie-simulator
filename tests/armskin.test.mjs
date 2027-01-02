// YOUR OWN ARMS UP CLOSE (js/armskin.js), on a phone held upright, Ronnie with the pistol, on both his bodies (ARM_BODY=new|old):
//   - his skin has pores and creases: the small ups and downs they add on the screen, as a share of the skin's brightness
//   - where the skin folds over at a bend it's lit like the skin beside it (it was a dark wedge and a dashed dark line)
//   - his sleeves' ends are turned over, 2mm thick or more; a sleeve, a band and the skin are told apart (Ian's coat isn't skin)
//   - what it holds: under 4MB; 16 pictures at most in its program (all a phone allows); nobody's hands moved (no point's place changed)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const BODY = (process.env.ARM_BODY || 'new').split(','), WHO = (body) => (process.env.ARM_WHO || (body === 'new' ? 'ronnie,ian' : 'ronnie')).split(',');      // (ARM_WHO=ronnie for one, under a minute)
const LOOK = async (who) => {
  const F = RS.fpArms, s = RS.director.snd, R = RS.renderer, T = RS.THREE, cam = RS.player.camera, wait = (ms) => new Promise(r => setTimeout(r, ms));
  R.setAnimationLoop(null); RS.net.char = who; s.startT = 0;
  for (let i = 0; i < 600 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); if (s.H) s.H.ends = s.clock; } RS.sim(1 / 30); }
  s.botsFrozen = true; F.hush = null;      // (nobody's to knock you out while it looks; and the hands fitted to the pistol now: the game does that in the shop, never mid-round)
  // (always the same spot on the lawn, in the sun, a third of the way round from it: where the folds were at their darkest)
  const P = RS.player, wx = window.__weather; if (wx && wx.skyName !== 'sunny') wx.setSky('sunny'); P.rig.position.set(-2, P.rig.position.y, 17.5); const sun = new T.Vector3(); RS.scene.traverse(o => { if (o.isDirectionalLight && o.visible && o.intensity > 0) sun.copy(o.position).sub(o.target.position); }); P.flatYaw = Math.atan2(-sun.x, -sun.z) + 120 * Math.PI / 180; P.flatPitch = -0.06; const me = s.mine(); if (me) { me.alive = true; me.hp = 150; }
  s.giveGun('ketchup', undefined, undefined, true); s.my.drawEnd = 0;
  for (let i = 0, t0 = performance.now(); performance.now() - t0 < 50000; i++) { if (s.H) s.H.ends = s.clock + 900; const me = s.mine(); if (me) { me.alive = true; me.hp = 150; } s.my.drawEnd = 0; RS.sim(1 / 30); if (i > 45 && F.ok && F.body && F.body.ch === who && F.body.warm && !F.pending) break; if (i > 50) await wait(120); }
  P.rig.position.set(-2, P.rig.position.y, 17.5); P.flatYaw = Math.atan2(-sun.x, -sun.z) + 120 * Math.PI / 180; P.flatPitch = -0.06; const up = () => { for (let o = F.body.mesh; o; o = o.parent) if (!o.visible) return false; return F.ok; };
  // (and not while you've just been knocked out: the arms are away then)
  for (let i = 0, k = 0; i < 400 && k < 20; i++) { const me = s.mine(); if (me) { me.alive = true; me.hp = 150; } if (s.H) s.H.ends = s.clock + 900; P.rig.position.set(-2, P.rig.position.y, 17.5); P.flatYaw = Math.atan2(-sun.x, -sun.z) + 120 * Math.PI / 180; P.flatPitch = -0.06; RS.sim(1 / 30); k = up() ? k + 1 : 0; }
  if (!F.body || F.body.ch !== who) return { late: F.body ? F.body.ch : 'nobody' };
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
  const is = (o) => mask[o] < 30 && mask[o + 1] > 200 && mask[o + 2] < 30;
  let n = 0, a = 0, b = 0, hand = 0;
  for (let y = 4; y < h2 - 4; y++) for (let x = 4; x < w2 - 4; x++) { const o = (y * w2 + x) * 4;
    if (is(o) && is(o + 12) && is(o - 12) && is(o + 12 * w2) && is(o - 12 * w2)) { const hp = (d) => (lum(d, o) * 4 - lum(d, o + 12) - lum(d, o - 12) - lum(d, o + 12 * w2) - lum(d, o - 12 * w2)) / 4; n++; const q = hp(flat); a += Math.abs(hp(now) - q); b += lum(flat, o); } }
  // (the hands drawn inside out: what a fold shows. They're to be as bright as they were)
  let inside = 0; { const ix = g.index, back = ix.array.slice(), more = [B.fore, B.hem].filter(Boolean); for (let t = 0; t < back.length; t += 3) { const k = back[t]; back[t] = back[t + 1]; back[t + 1] = k; } more.forEach(x => { x.visible = false; }); const seen = draw(); g.setIndex(new T.BufferAttribute(back, 1)); const turned = draw(); g.setIndex(ix); B.mesh.visible = false; const gone = draw(); B.mesh.visible = true; more.forEach(x => { x.visible = true; });
    let a1 = 0, b1 = 0; for (let o = 0; o < seen.length; o += 4) if (is(o) && Math.abs(lum(seen, o) - lum(gone, o)) + Math.abs(seen[o] - gone[o]) > 12) { hand++; a1 += lum(seen, o); b1 += lum(turned, o); } inside = b1 / (a1 || 1); }
  // (what each piece is, the turned-over ends, and what it all holds)
  const kinds = g.userData.kinds;
  let lip = 0; if (B.hem) { const P = B.hem.geometry.attributes.position, p = new T.Vector3(), q = new T.Vector3(); p.fromBufferAttribute(P, 0); q.fromBufferAttribute(P, 4); lip = p.distanceTo(q) * 1000; }
  const fore = B.fore ? B.fore.geometry.userData : { tris: 0, was: 1, bytes: 0 }, drop = base => Object.values(base.attributes).reduce((s, a) => s + a.array.byteLength * 2, 0);
  const bytes = g.userData.skinBytes + fore.bytes + (B.hem ? drop(B.hem.geometry) : 0) + [own.rsSheet, own.rsMap].reduce((s, t) => s + t.value.image.width * t.value.image.height * 4 * 4 / 3 + (t.value.image.data ? t.value.image.data.byteLength : 0), 0);
  // (the body's getting-fatter shape, 16 bytes a point on the chip and again in the page, was held for these arms and never used: it isn't now)
  const bg = (B.rag.qlod && B.rag.qlod.base) || B.rag.mesh.geometry, mo = bg.morphAttributes.position, spared = mo && !g.morphAttributes.position ? bg.attributes.position.count * 32 * mo.length * (bg.morphAttributes.normal ? 2 : 1) : 0;
  const gl = R.getContext(), pr = R.info.programs.find(p => p.cacheKey.includes('rsskin')); let pics = 0; if (pr) for (let i = 0, k = gl.getProgramParameter(pr.program, gl.ACTIVE_UNIFORMS); i < k; i++) { const u = gl.getActiveUniform(pr.program, i); if (![gl.FLOAT, gl.INT, gl.BOOL, gl.UNSIGNED_INT, gl.FLOAT_VEC2, gl.FLOAT_VEC3, gl.FLOAT_VEC4, gl.FLOAT_MAT3, gl.FLOAT_MAT4, gl.INT_VEC2, gl.INT_VEC3, gl.INT_VEC4].includes(u.type)) pics += u.size; }
  const base = ((B.rag.qlod && B.rag.qlod.base) || B.rag.mesh.geometry).attributes.position;
  return { dots: n, now: a / n, flat: b / n, inside, hand, kinds, lip, mb: bytes / 1048576, net: (bytes - spared) / 1048576, pics, same: base === g.attributes.position, finer: fore.tris / fore.was };
};
export default async function () {
  const C = checker('armskin'), b = await launch();
  try { for (const body of BODY) for (const who of WHO(body)) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(([c, n]) => { localStorage.setItem('rs_mp_char', c); if (n) sessionStorage.setItem('rs_newbody', '1'); }, [who, body === 'new']);
    await startGame(p, { place: 'pub', mode: 'snd', extra: '&sky=sunny' });
    { const r = await p.evaluate(LOOK, who), W = `${who}, ${body} body`; if (r.late) { C.fail(`${W}: still ${r.late}'s arms after 50s`); await p.close(); continue; }
    if (r.none) { C.ok(false, `${W}: no skin on the arms (js/armskin.js armSkin)`); await p.close(); continue; }
    console.log(`  ${W}: ${r.dots} dots of skin, pores, creases and hairs ${(100 * r.now / r.flat).toFixed(2)}% of its brightness; folded over it's ${(100 * r.inside).toFixed(0)}% as bright; points skin ${r.kinds.skin}, band ${r.kinds.band}, sleeve ${r.kinds.sleeve}; a sleeve's end ${r.lip.toFixed(1)}mm thick; holds ${r.mb.toFixed(2)}MB, ${r.net.toFixed(2)} more than before, ${r.pics} pictures`);
    if (who === 'ronnie') { C.ok(r.dots > 8000, `${W}: only ${r.dots} dots of skin seen`); C.ok(r.now / r.flat > 0.002, `${W}: the skin's as smooth as wax (${(100 * r.now / r.flat).toFixed(2)}% up and down, 0.2 at least)`); }
    C.ok(r.hand > 2000, `${W}: only ${r.hand} dots of hand in view: nothing to judge`); C.ok(r.inside > 0.85 && r.inside < 1.15, `${W}: skin folded over at a bend is ${(100 * r.inside).toFixed(0)}% as bright as the skin beside it`);
    if (body === 'new') { C.ok(r.lip >= 2, `${W}: a sleeve's end has no thickness (${r.lip.toFixed(1)}mm)`); C.ok(r.kinds.sleeve > 100, `${W}: no sleeve found`); }
    C.ok(r.net < 4, `${W}: the arms hold ${r.net.toFixed(2)}MB more than before (4 at most)`); C.ok(r.pics > 0 && r.pics <= 16, `${W}: ${r.pics} pictures in its program (16 at most)`); C.ok(r.finer > 2.5, `${W}: the forearms' outlines are as square as they were (${r.finer.toFixed(1)}x the triangles)`); C.ok(r.same, `${W}: the hands' points were moved`); }
    for (const e of new Set(p.errors)) C.ok(false, `${body} body: ${String(e).slice(0, 200)}`); await p.close(); } } finally { await b.close(); }
  return C.fails;
}
