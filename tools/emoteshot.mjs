// A CHARACTER'S EMOTE IN PICTURES: node tools/emoteshot.mjs <repo> <char> <emote> <t1,t2,..> <out.png>   a row a time: hands close from the front, from the side, him whole
import fs from 'fs';
const [,, W, ch, emote, timesS, out] = process.argv, times = timesS.split(',').map(Number);
const { launch, newPage, startGame } = await import(W + '/tests/lib/game.mjs');
const b = await launch();
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  const r = await p.evaluate(async ({ ch, emote, times }) => {
    RS.renderer.setAnimationLoop(null);
    const T = RS.THREE, P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 3);
    const yaw = Math.atan2(-f.x, -f.z), q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0));
    const pup = RS.net.makeAvatar({ id: 'shot_' + ch, name: '', char: ch }); pup.noTag = true; window.__pup = pup;
    const side = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), fw = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), fy = RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0;
    const pose = () => ({ t: 'p', c: ch, h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x - side.x * 0.25 + fw.x * 0.1, fy + 1.0, at.z - side.z * 0.25 + fw.z * 0.1], rh: [at.x + side.x * 0.25 + fw.x * 0.15, fy + 1.05, at.z + side.z * 0.25 + fw.z * 0.15], s: 1, st: 0, flat: 1 });
    const dt = 1 / 30, step = (n) => { for (let i = 0; i < n; i++) { RS.sim(dt, dt); pup.update(dt, pose()); } };
    for (let i = 0; i < 700; i++) { if (pup.c.rag && pup.c.rag.mesh && pup.c.rag.ready !== false) break; step(1); await new Promise(r => setTimeout(r, 20)); }
    step(40); if (pup.emote.makeHands && !pup.emote.mh) pup.emote.makeHands(); for (let i = 0; i < 100 && !(pup.emote.mh && pup.emote.mh.L.ready); i++) await new Promise(r => setTimeout(r, 50));
    const cam = new T.PerspectiveCamera(32, 1, 0.02, 50), rg = pup.c.rag, cv = RS.renderer.domElement, N = 420, sh = document.createElement('canvas'); sh.width = N * 3; sh.height = N * times.length; const g = sh.getContext('2d'), info = [];
    RS.renderer.setPixelRatio(1); pup.doEmote(emote); let tt = 0;
    for (let k = 0; k < times.length; k++) { const n = Math.round((times[k] - tt) / dt); step(n); tt += n * dt;
      const ry = rg.yaw, F = new T.Vector3(Math.sin(ry), 0, Math.cos(ry)), L = new T.Vector3(Math.cos(ry), 0, -Math.sin(ry)), a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), pel = new T.Vector3(), chs = new T.Vector3();
      rg.pos('pelvis', pel); rg.pos('chest', chs); rg.wrist('lArmL', a, d); rg.wrist('lArmR', c, d);
      const loc = (v) => { const w = v.clone().sub(pel); return [w.dot(L), v.y - fy, w.dot(F)].map(x => +x.toFixed(3)); }; info.push({ t: times[k], wristL: loc(a), wristR: loc(c), pelvisY: +(pel.y - fy).toFixed(3) });
      const views = [[pel.clone().add(new T.Vector3(0, 0.0, 0)), F.clone().multiplyScalar(1.25).add(new T.Vector3(0, 0.12, 0))], [pel.clone(), L.clone().multiplyScalar(-1.1).addScaledVector(F, 0.75).add(new T.Vector3(0, 0.1, 0))], [chs.clone().add(new T.Vector3(0, -0.18, 0)), F.clone().multiplyScalar(3.3).add(new T.Vector3(0, 0.1, 0))]];
      views.forEach(([look, off], i) => { cam.position.copy(look).add(off); cam.lookAt(look); cam.updateMatrixWorld(); RS.renderer.setSize(N, N, false); RS.renderer.render(RS.scene, cam); g.drawImage(cv, i * N, k * N, N, N); });
      g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.fillText(times[k] + ' s', 8, k * N + 24); }
    return { im: sh.toDataURL('image/png'), info }; }, { ch, emote, times });
  fs.writeFileSync(out, Buffer.from(r.im.split(',')[1], 'base64')); for (const i of r.info) console.log(JSON.stringify(i));
  console.log('errors', JSON.stringify(p.errors.slice(0, 3)));
} catch (e) { console.log('ERR', String(e).slice(0, 400)); } finally { await b.close(); }
