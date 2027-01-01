// pictures of Joe in a real pub: with Connor, Aidan O and Tommy, and his four emotes (SHOT_DIR)
import fs from 'fs'; import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () { const C = checker('joelook'), D = process.env.SHOT_DIR || '/tmp', b = await launch(); try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam', dev: true });
  const ok = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const T = RS.THREE, P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), X = new T.Vector3(-f.z, 0, f.x), dt = 1 / 30, W = ['aidan', 'joe', 'connor', 'tommy'];
    const q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(f.x, f.z), 0)), L = [];
    W.forEach((c, i) => { const at = P.head.clone().addScaledVector(f, 3).addScaledVector(X, (i - 1.5) * 0.72), fy = RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0; const pup = RS.net.makeAvatar({ id: 'st_' + c, name: '', char: c }); pup.noTag = true;
      L.push({ c, pup, fy, pose: { t: 'p', c, h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 } }); });
    const step = (k) => { for (let i = 0; i < k; i++) { RS.sim(dt, dt); for (const o of L) o.pup.update(dt, o.pose); } };
    for (let i = 0; i < 3000 && !L.every(o => o.pup.c.rag && o.pup.c.rag.mesh && o.pup.c.rag.digits); i++) { step(1); await new Promise(r => setTimeout(r, 20)); } step(90);
    const mine = new Set(L.map(o => o.pup.c)); for (const c of RS.cast || []) if (c.rag && c.rag.group && !mine.has(c)) c.rag.group.visible = false; if (P.hands) for (const o of P.camera.children) if (o.userData.fp) o.visible = false; if (P.flatGrip) P.flatGrip.visible = false;
    const cam = new T.PerspectiveCamera(50, 390 / 844, 0.05, 80), joe = L[1]; window.__J = { step, joe, shot(who, w, h, fov, dist, ly, side = 0, up = 0.45) { for (const o of L) o.pup.c.rag.group.visible = who === 'all' || o.c === who; const r = joe.pup.c.rag.root, at = who === 'all' ? P.head.clone().addScaledVector(f, 3) : new T.Vector3(r.x, 0, r.z); at.y = joe.fy + ly;
      const e = at.clone().addScaledVector(f, -dist * Math.cos(side)).addScaledVector(X, dist * Math.sin(side)); e.y += up; cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.copy(e); cam.lookAt(at); cam.updateMatrixWorld(); RS.renderer.setPixelRatio(1); RS.renderer.setSize(w, h, false); RS.renderer.render(RS.scene, cam); RS.renderer.render(RS.scene, cam); return RS.renderer.domElement.toDataURL('image/jpeg', 0.92); } };
    return L.map(o => [o.c, !!(o.pup.c.rag && o.pup.c.rag.mesh)]); });
  console.log('  joelook', JSON.stringify(ok)); C.ok(ok.every(o => o[1]), 'somebody has no body'); const save = (u, n) => fs.writeFileSync(`${D}/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  save(await p.evaluate(() => __J.shot('all', 1200, 900, 42, 3.3, 0.95)), 'pub_four'); save(await p.evaluate(() => __J.shot('joe', 780, 1688, 40, 2.9, 0.95)), 'pub_joe'); save(await p.evaluate(() => __J.shot('joe', 780, 900, 28, 1.7, 1.45, 0.35, 0.1)), 'pub_face');
  for (const [id, t, dist, ly, side, up] of [['worm', 5, 3.2, 0.35, 0.5, 0.8], ['reds', 3, 3.1, 1.15, 0, 0.3], ['scout', 2.5, 2.7, 1.05, 0.2, 0.3], ['aisle4', 3, 3.1, 0.95, 0, 0.4]]) { const u = await p.evaluate(([id, t, d, ly, s, up]) => { const e = __J.joe.pup.emote; if (e.active) e.stop(); __J.step(30); __J.joe.pup.doEmote(id); __J.step(Math.round(t * 30)); return __J.shot('joe', 780, 1000, 40, d, ly, s, up); }, [id, t, dist, ly, side, up]); save(u, 'pub_' + id); }
  C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
} finally { await b.close(); } return C.fails; }
