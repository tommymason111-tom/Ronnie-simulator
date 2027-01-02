// YOUR ARMS, CLOSE UP: pictures of the arms and hands you see in first person, on a phone held upright at its real size
// (390x844, three dots to a point). From tests/: node ../tools/arms/shot.mjs <folder> (one browser, the game's own page).
//   WHO=ronnie,chloe  WHAT=ketchup,cheese,bomb,burger,pint,bare  SKY=sunny,rain,night  AT=garden|inside  YAW=degrees from the sun
//   CROP=x,y,w,h in points (the part kept; default the bottom half)  ZOOM=1 (2: drawn twice as close: really drawn, not stretched)
//   ROOT=<another checkout> for the same picture of its game   EVAL=<js run in the page before each picture> (a@@b: one of each)   MEM=1: what's held on the chip
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.resolve(process.env.ROOT || new URL('../..', import.meta.url).pathname), out = path.resolve(process.argv[2] || '.');
const { launch, newPage, startGame, everybodyDrawn } = await import(pathToFileURL(path.join(root, 'tests/lib/game.mjs')));
const E = process.env, L = (k, d) => (E[k] || d).split(','), WHO = L('WHO', 'ronnie'), WHAT = L('WHAT', 'ketchup'), SKY = L('SKY', 'sunny'), AT = E.AT || 'garden', ZOOM = +E.ZOOM || 1, CROP = L('CROP', '0,422,390,422').map(Number), YAW = L('YAW', '120').map(Number);
const GUN = (w) => !['burger', 'pint', 'bare'].includes(w), snd = WHAT.some(GUN); fs.mkdirSync(out, { recursive: true });
if (snd && WHAT.some(w => !GUN(w))) throw new Error('guns and food: a run each');
const EV = (E.EVAL || '').split('@@');
const b = await launch(), t0 = Date.now();
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 3 });
  p.on('console', m => { if (/armskin|SAY|Shader Error|ERROR:/.test(m.text())) console.log('  ', m.text().startsWith('SAY img') ? (fs.writeFileSync(path.join(out, 'map.png'), Buffer.from(m.text().split(',')[1], 'base64')), m.text().slice(0, 14)) : m.text().slice(0, 1500)); });
  await p.addInitScript((c) => { try { localStorage.setItem('rs_mp_char', c); } catch (e) {} }, WHO[0]);
  if (E.SS) await p.addInitScript((kv) => { for (const x of kv.split(',')) { const [k, v] = x.split('='); sessionStorage.setItem(k, v); } }, E.SS);
  await startGame(p, { place: E.PLACE || 'pub', mode: snd ? 'snd' : 'roam' });
  await p.evaluate(async (snd) => { RS.renderer.setAnimationLoop(null); const F = RS.fpArms; F.hush = null;
    for (let i = 0; i < 600 && !(F.ok || (RS.player.flatHandModel && RS.player.flatHandModel.ready)); i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); }
    if (!snd) return; const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 600 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); if (s.H) s.H.ends = s.clock; } RS.sim(1 / 30); } if (s.H) s.H.ends = s.clock + 9000; s.botsFrozen = true; }, snd);
  for (const who of WHO) for (const sky of SKY) for (const what of WHAT) for (const yaw of YAW) for (const [ei, ev] of EV.entries()) {
    const r = await p.evaluate(async ({ who, sky, what, at, zoom, crop, yaw, ev }) => {
      const P = RS.player, F = RS.fpArms, s = RS.director.snd, T = RS.THREE, R = RS.renderer, cam = P.camera, wait = (ms) => new Promise(r => setTimeout(r, ms));
      RS.net.char = who; const W = window.__weather; if (W && W.skyName !== sky) W.setSky(sky);
      // (the middle of the garden's lawn, or the bar; looking so many degrees round from the sun)
      const B = RS.room.bounds, spot = at === 'garden' ? [-2, 17.5] : [0, 3]; if (window.__spot) spot.splice(0, 2, ...window.__spot);
      P.rig.position.set(spot[0], P.rig.position.y, spot[1]);
      const sun = new T.Vector3(); RS.scene.traverse(o => { if (o.isDirectionalLight && o.visible && o.intensity > 0) sun.copy(o.position).sub(o.target.position); });
      P.flatYaw = Math.atan2(-sun.x, -sun.z) + yaw * Math.PI / 180; P.flatPitch = -0.06;
      if (what === 'bomb') { s.giveGun('ketchup', undefined, undefined, true); s.endAct = () => {}; s.__aw = s.__aw || s.actWhat; s.actWhat = () => ({ k: 'plant', s: 0 }); s.actHeld = true; s.my.act = { k: 'plant', s: 0, t0: s.clock, T: 1000, x: P.head.x, z: P.head.z }; }
      else if (s) { if (s.__aw) { s.actWhat = s.__aw; s.actHeld = false; s.my.act = null; } const me = s.mine(); if (me) { me.alive = true; me.hp = 150; } s.giveGun(what, undefined, undefined, true); s.my.drawEnd = 0; s.my.ads = false; s.my.adsK = 0; }
      else if (what !== 'bare') { const it = RS.items.items.find(i => !i.heldBy && !i.dead && i.type === (what === 'pint' ? 'beer' : what) && i.obj && i.obj.parent); if (!it) return { err: 'no ' + what + ': ' + [...new Set(RS.items.items.map(i => i.type))].join(' ') }; window.__it = it; P.flatDrop && P.flatDrop(); P.flatGrab(it); for (let i = 0; i < 20; i++) RS.sim(1 / 30); for (let i = 0; i < 200 && F.pending; i++) { await wait(50); RS.sim(1 / 30); } }
      else if (P.flatDrop) P.flatDrop();
      for (let i = 0; i < 700; i++) { if (what === 'bomb') s.my.act.t0 = s.clock - 0.5; if (s && s.H) s.H.ends = s.clock + 9000; RS.sim(1 / 30); if (i > 45 && F.ok && !F.pending && F.body && F.body.ch === who && F.body.warm) break; if (i > 20) await wait(40); }
      if (ev) await (0, eval)('(async()=>{' + ev + '})()'); RS.sim(1 / 30);
      for (const e of document.querySelectorAll('#app ~ *, #app > *:not(canvas), .hud')) if (!e.querySelector('canvas') && e.tagName !== 'SCRIPT') e.style.visibility = 'hidden';
      // (drawn for real: three dots to a point, or six)
      const size = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), rep = crop; R.setPixelRatio(3);
      const full = [390 * zoom, 844 * zoom]; const P0 = cam.projectionMatrix.clone(), L0 = RS.fpProj.value.clone();
      const x0 = rep[0] / 390, y0 = rep[1] / 844, w = rep[2] / 390, h = rep[3] / 844, M = new T.Matrix4().set(1 / w, 0, 0, (1 - 2 * x0 - w) / w, 0, 1 / h, 0, -(1 - 2 * y0 - h) / h, 0, 0, 1, 0, 0, 0, 0, 1);
      R.setSize(rep[2] * zoom, rep[3] * zoom, false); cam.projectionMatrix.premultiply(M); RS.fpProj.value.premultiply(M); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      R.render(RS.scene, cam); const url = R.domElement.toDataURL('image/png');
      cam.projectionMatrix.copy(P0); cam.projectionMatrixInverse.copy(P0).invert(); RS.fpProj.value.copy(L0); R.setPixelRatio(pr); R.setSize(size.x, size.y, false);
      let studio = null; if (window.__studio) { const m = F.body.mesh, D = F.body.rag.digits, nm = m.skeleton.bones.map(b => b.name), A = F.body.arm; studio = []; m.updateMatrixWorld(true); m.skeleton.update(); const on = RS.fpProj && window.__fpOn;
        const all = [m, F.body.hem, F.body.fore, ...(F.body.sleeves || [])].filter(Boolean); RS.scene.traverse(o => { if (o.isLight) o.layers.enable(5); }); for (const o of all) o.layers.enable(5); const c2 = new T.PerspectiveCamera(window.__studio.fov || 24, 1, 0.01, 5); c2.layers.set(5); R.setPixelRatio(1); R.setSize(700, 700, false); const L1 = RS.fpProj.value.clone(); RS.fpProj.value.copy(c2.projectionMatrix);
        for (const S of window.__studio.S || ['R', 'L']) { const h = D['lArm' + S].h, fr = h.frame, M = m.matrixWorld.clone().multiply(m.bindMatrixInverse).multiply(new T.Matrix4().fromArray(m.skeleton.boneMatrices, nm.indexOf((window.__studio.at === 'arm' ? 'forearm_' : 'hand_') + S.toLowerCase()) * 16)).multiply(m.bindMatrix); const V = (a) => a.isVector3 ? a.clone() : new T.Vector3(...a);
          const al = V(fr.along), pa = V(fr.palm), ac = V(fr.across), c = A[S].wr.clone().addScaledVector(al, window.__studio.at === 'arm' ? -0.1 : 0.085), q = (v) => v.clone().transformDirection(M), C = c.applyMatrix4(M), up = q(al);
          for (const d of [q(pa).negate(), q(pa), q(ac).addScaledVector(q(pa), -0.35), q(ac).negate()]) { c2.position.copy(C).addScaledVector(d.normalize(), window.__studio.far || 0.5); c2.up.copy(up); c2.lookAt(C); c2.updateMatrixWorld(); R.render(RS.scene, c2); studio.push(R.domElement.toDataURL('image/png')); } }
        RS.fpProj.value.copy(L1); R.setPixelRatio(pr); R.setSize(size.x, size.y, false); }
      let dump = null; if (window.__dump) { const m = F.body.mesh, g = m.geometry, A = g.attributes, v = new T.Vector3(), q = new Float32Array(A.position.count * 3); m.updateMatrixWorld(true); m.skeleton.update();
        for (let i = 0; i < A.position.count; i++) { v.fromBufferAttribute(A.position, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); q.set([v.x, v.y, v.z], i * 3); }
        const arr = (a) => { const o = []; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) o.push(+a.getComponent(i, c).toFixed(6)); return o; }, D = F.body.rag.digits || {}, hh = {}; for (const k in D) { const h = D[k].h; hh[k] = h ? { roles: h.roles, fingers: h.fingers, thumb: h.thumb, wrist: h.wrist, keys: Object.keys(h), along: h.along, across: h.across, out: h.out, L: h.L } : null; }
        const mp = m.material.map; let pic = null; if (mp) { const n = 1024, rt = new T.WebGLRenderTarget(n, n, { depthBuffer: false }), sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { t: { value: mp } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main() { gl_FragColor = vec4(pow(texture2D(t, vec2(v.x, v.y)).rgb, vec3(1.0 / 2.2)), 1.0); }', depthTest: false })); q.frustumCulled = false; sc.add(q);
          R.setRenderTarget(rt); R.render(sc, new T.Camera()); const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, px); R.setRenderTarget(null); const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), n, n), 0, 0); pic = c.toDataURL('image/png'); rt.dispose(); }
        dump = JSON.stringify({ pic, bm: Array.from(m.skeleton.boneMatrices), mw: m.matrixWorld.toArray(), view: cam.matrixWorldInverse.toArray(), proj: RS.fpProj.value.toArray(), morphN: (g.morphAttributes.position || []).length, infl: m.morphTargetInfluences, tone: A.aTone ? arr(A.aTone) : null, tg: m.material.__tg, digits: Object.fromEntries(Object.entries(D).map(([k, d]) => [k, Object.keys(d)])), n0: g.userData.handN0, names: F.body.rag.rig.names, pos: arr(A.position), nrm: arr(A.normal), uv: arr(A.uv), si: arr(A.skinIndex), sw: arr(A.skinWeight), ix: Array.from(g.index.array), posed: Array.from(q, x => +x.toFixed(6)), hh, attrs: Object.keys(A), morphs: !!g.morphAttributes.position, arm: Object.fromEntries(['L', 'R'].map(S => [S, { el: F.body.arm[S].el.toArray(), wr: F.body.arm[S].wr.toArray(), sh: F.body.arm[S].sh.toArray(), palm: F.body.arm[S].H && F.body.arm[S].H.palm.toArray() }])) }); }
      return { url, dump, studio, ch: F.body && F.body.ch, vis: F.root.visible, mem: { ...R.info.memory, programs: R.info.programs.length } };
    }, { who, sky, what, at: AT, zoom: ZOOM, crop: CROP, yaw, ev });
    if (r.err) { console.log(who, what, r.err); continue; }
    if (r.studio) r.studio.forEach((u, i) => fs.writeFileSync(path.join(out, `${E.NAME ? E.NAME + '_' : ''}${who}_${what}_${sky}_s${i}.png`), Buffer.from(u.split(',')[1], 'base64')));
    if (r.dump) fs.writeFileSync(path.join(out, who + '_' + what + '.json'), r.dump);
    const f = path.join(out, `${E.NAME ? E.NAME + '_' : ''}${who}_${what}_${sky}${YAW.length > 1 ? '_' + yaw : ''}${EV.length > 1 ? '_' + ei : ''}.png`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); console.log(f, r.ch, r.vis, E.MEM ? JSON.stringify(r.mem) : '', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  if (p.errors.length) console.log('errors', [...new Set(p.errors)].slice(0, 3).join(' | ').slice(0, 400));
} finally { await b.close(); }
