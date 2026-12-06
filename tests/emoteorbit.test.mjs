// YOUR EMOTE'S CAMERA, MOVED BY YOU (owner 2026-12-06): while your own emote plays (phone held upright), dragging on the
// screen orbits the camera round your character, a pinch zooms it (within limits), it never goes inside a wall or
// through one (stood right by one, spun all the way round), the emote keeps playing, the drag doesn't turn your own view,
// and it eases back to your eyes when the emote's over.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('emoteorbit'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true });
    const ev = (f, a) => H.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
    await H.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2000);
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
    await ev(() => { document.querySelector('#mp-myname').value = 'ORBY'; document.querySelector('#char-grid .mate[data-id="lewis"]').click(); }); await cl('#char-next'); await sleep(300);
    await cl('#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
    await cl('#room-go'); await sleep(400); await ev(() => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
    await ev(() => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); const solo = document.querySelector('#mode-grid .mp-step [data-v="roam0"]'); solo && solo.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500); await cl('#go');
    await H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await ev(() => document.getElementById('play-flat').click()); await sleep(2000);
    await H.waitForFunction(() => !!RS.selfBody(), null, { timeout: 20000 }).catch(() => {});
    await ev(() => RS.renderer.setAnimationLoop(null));
    const cdp = await H.context().newCDPSession(H);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const step = (n) => ev((n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); RS.emoteCamAt(); } }, n);
    // stand 1.1m out from a tall wall or solid thing, facing it (so the start's view is out the other way), then emote
    const setup = await ev(() => { const P = RS.player, R = RS.room, cs = (R.colliders || []).filter(c => c.max.y - c.min.y > 1.5 && c.max.y > 1.6 && c.min.y < 0.5);
      const inside = (x, z) => (R.colliders || []).some(c => x > c.min.x - 0.4 && x < c.max.x + 0.4 && z > c.min.z - 0.4 && z < c.max.z + 0.4 && c.max.y > 0.3 && c.min.y < 1.8) || (R.blockers || []).some(k => x > k.x0 - 0.4 && x < k.x1 + 0.4 && z > k.z0 - 0.4 && z < k.z1 + 0.4);
      for (const c of cs) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2, x = sx > 0 ? c.max.x + 1.1 : sx < 0 ? c.min.x - 1.1 : cx, z = sz > 0 ? c.max.z + 1.1 : sz < 0 ? c.min.z - 1.1 : cz;
        if ((sx && c.max.z - c.min.z < 2) || (sz && c.max.x - c.min.x < 2) || inside(x, z)) continue;
        P.rig.position.x += x - P.head.x; P.rig.position.z += z - P.head.z; P.flatYaw = Math.atan2(sx, sz) - P.rig.rotation.y; P.flatPitch = -0.1; RS.sim(1, 1 / 30);
        return { ok: true, x, z }; }
      return { ok: false, n: cs.length }; });
    C.ok(setup.ok, 'no wall to stand by: ' + JSON.stringify(setup));
    await ev(() => { RS.mp.emoteCool = 0; RS.mp.emote('griddy'); RS.selfBody().emote.dur = 600; }); await step(45);      // (held on: the test spins it round for longer than the griddy lasts)
    const s0 = await ev(() => ({ st: RS.emoteCamState(), yaw: RS.player.flatYaw, pitch: RS.player.flatPitch, cam: RS.emoteCamAt() }));
    C.ok(s0.st && s0.cam, 'no emote camera: ' + JSON.stringify(s0));
    // nothing first-person drawn during the emote (the food hand, and a gun like S&D's / Prop Hunt's: tagged fp), and
    // their own state left alone (each is drawn again, as it was, once the emote's over)
    const fpLook = () => ev(() => { const P = RS.player, R = RS.renderer, was = R.render, seen = {};
      if (!window.__fpGun) { window.__fpGun = new RS.THREE.Mesh(new RS.THREE.BoxGeometry(0.05, 0.05, 0.2), new RS.THREE.MeshBasicMaterial()); __fpGun.userData.fp = true; __fpGun.position.set(0.15, -0.15, -0.35); P.camera.add(__fpGun); }
      R.render = function (...a) { seen.hand = !!(P.flatGrip && P.flatGrip.visible); seen.gun = __fpGun.visible; return was.apply(this, a); };
      try { RS.draw(); } finally { R.render = was; }
      return { ...seen, handAfter: !!(P.flatGrip && P.flatGrip.visible), gunAfter: __fpGun.visible, emo: !!(RS.selfBody().emote && RS.selfBody().emote.active) }; });
    const fp1 = await fpLook(); console.log('  first-person during the emote: ' + JSON.stringify(fp1));
    C.ok(fp1.emo && !fp1.hand && !fp1.gun, 'something first-person (the hand or a gun) was drawn during your emote: ' + JSON.stringify(fp1));
    C.ok(fp1.gunAfter, 'the gun was left hidden after the drawing (its own state must not change): ' + JSON.stringify(fp1));
    // the walls: is a camera spot inside one, or behind one from your character?
    const clipCheck = () => ev(() => { const R = RS.room, T = RS.THREE, st = RS.emoteCamState(), c = RS.emoteCamAt(); if (!st || !c) return 'none';
      const look = new T.Vector3(...st.look), cam = new T.Vector3(...c), dir = cam.clone().sub(look), d = dir.length(); dir.normalize(); const ray = new T.Ray(look, dir), hit = new T.Vector3(), bx = new T.Box3();
      for (const k of R.colliders || []) { bx.min.copy(k.min); bx.max.copy(k.max); if (bx.containsPoint(look)) continue; const at = () => ` (camera ${c.map(v => v.toFixed(2))}, you ${st.look.map(v => v.toFixed(2))}, box ${k.min.toArray().map(v => v.toFixed(2))} to ${k.max.toArray().map(v => v.toFixed(2))})`; if (bx.containsPoint(cam)) return 'inside a wall' + at(); if (ray.intersectBox(bx, hit) && hit.distanceTo(look) < d) return 'through a wall' + at(); }
      return ''; });
    // drag one finger right across the middle of the screen, a bit at a time, checking the walls as it goes round
    let bad = '', angs = [];
    const drag = async (x0, y0, dx, dy, n) => { await touch('touchStart', [[x0, y0]]);
      for (let i = 1; i <= n; i++) { await touch('touchMove', [[x0 + dx * i / n, y0 + dy * i / n]]); await step(2); const w = await clipCheck(); if (w && !bad) bad = w; angs.push((await ev(() => RS.emoteCamState())).yaw); }
      await touch('touchEnd', []); };
    await drag(60, 420, 270, 0, 18); await step(20);
    const s1 = await ev(() => ({ st: RS.emoteCamState(), active: !!(RS.selfBody().emote && RS.selfBody().emote.active), yaw: RS.player.flatYaw, pitch: RS.player.flatPitch }));
    const turned = Math.abs(s1.st.yaw - s0.st.yaw) * 180 / Math.PI;
    console.log(`  drag: camera went ${turned.toFixed(0)}° round, emote on ${s1.active}, view moved ${(Math.abs(s1.yaw - s0.yaw) + Math.abs(s1.pitch - s0.pitch)).toFixed(3)}`);
    C.ok(turned > 60, `a drag during the emote only moved its camera ${turned.toFixed(0)}° round you (want a real orbit)`);
    C.ok(s1.active, 'dragging the camera stopped the emote');
    C.ok(Math.abs(s1.yaw - s0.yaw) < 1e-6 && Math.abs(s1.pitch - s0.pitch) < 1e-6, 'the drag turned your own view as well as the emote camera');
    // all the way round, by the wall: never inside it or through it
    for (let i = 0; i < 3; i++) await drag(40, 500, 300, 0, 14);
    const span = Math.max(...angs) - Math.min(...angs);
    C.ok(span > 2 * Math.PI * 0.95, `the camera didn't go all the way round (${(span * 180 / Math.PI).toFixed(0)}°)`);
    C.ok(!bad, 'the emote camera went ' + bad);
    // up and down: clamped (not under the floor, not over the top)
    await drag(200, 200, 0, 450, 10); await step(30); const hi = (await ev(() => RS.emoteCamState())).pitch;
    await drag(200, 650, 0, -500, 10); await step(30); const lo = (await ev(() => RS.emoteCamState())).pitch;
    console.log(`  pitch ${lo.toFixed(2)} .. ${hi.toFixed(2)}`);
    C.ok(hi > 0.9 && hi <= 1.25 && lo < 0.1 && lo >= -0.1, `pitch limits: ${lo.toFixed(2)} .. ${hi.toFixed(2)}`);
    // pinch: in, then out, both stop at a limit
    const pinch = async (a, z, n) => { await touch('touchStart', [[195 - a, 600], [195 + a, 600]]);
      for (let i = 1; i <= n; i++) { const g = a + (z - a) * i / n; await touch('touchMove', [[195 - g, 600], [195 + g, 600]]); await step(1); }
      await touch('touchEnd', []); await step(30); return (await ev(() => RS.emoteCamState())).dist; };
    const dIn = await pinch(30, 180, 10), dIn2 = await pinch(30, 180, 10), dOut = await pinch(180, 20, 10), dOut2 = await pinch(180, 20, 10), dOut3 = await pinch(180, 20, 10);
    console.log(`  zoom: in ${dIn.toFixed(2)} ${dIn2.toFixed(2)}, out ${dOut.toFixed(2)} ${dOut2.toFixed(2)} ${dOut3.toFixed(2)} (from ${s0.st.dist.toFixed(2)})`);
    C.ok(dIn < s0.st.dist - 0.3 && dIn2 >= 1.0 && Math.abs(dIn2 - dIn) < 0.2 + dIn * 0.5, `pinching in: ${dIn.toFixed(2)} then ${dIn2.toFixed(2)}m (want closer, and a limit)`);
    C.ok(dOut > dIn2 + 0.5 && dOut3 <= 6.5 && Math.abs(dOut3 - dOut2) < 0.05, `pinching out: ${dOut.toFixed(2)}, ${dOut2.toFixed(2)}, ${dOut3.toFixed(2)}m (want further, up to a limit)`);
    const still = await ev(() => !!(RS.selfBody().emote && RS.selfBody().emote.active));
    C.ok(still, 'the pinch stopped the emote');
    // the end: eased back to your eyes (a few frames in it's between; then it's your eyes)
    const back = await ev(() => { const sb = RS.selfBody(), P = RS.player, eye = () => P.camera.getWorldPosition(new RS.THREE.Vector3()), out = [+eye().distanceTo(new RS.THREE.Vector3(...RS.emoteCamAt())).toFixed(2)]; sb.emote.stop();
      for (let i = 0; i < 20; i++) { RS.sim(1 / 30, 1 / 30); const c = RS.emoteCamAt(); out.push(c ? +eye().distanceTo(new RS.THREE.Vector3(...c)).toFixed(2) : 0); } return out; });
    console.log('  back to your eyes: ' + back.join(' '));
    C.ok(back[1] > back[0] * 0.6 && back[1] > 0.05, 'the camera jumped straight back to your eyes (want an ease): ' + back.join(' '));
    C.ok(back[back.length - 1] === 0, 'the camera didn\'t come back to your eyes after the emote');
    C.ok(back.every((v, i) => i === 0 || v <= back[i - 1] + 0.05), 'the way back wasn\'t smooth: ' + back.join(' '));
    const fp2 = await fpLook(); console.log('  first-person after the emote: ' + JSON.stringify(fp2));
    C.ok(!fp2.emo && fp2.gun && fp2.hand === fp1.handAfter, 'the first-person hand / gun didn\'t come back after the emote: ' + JSON.stringify(fp2));
    // (the real first-person things are tagged, so they're hidden too)
    const src = await ev(async () => { const t = async (f) => (await (await fetch(f)).text()); return { snd: /vm\.userData\.fp = true/.test(await t('js/sndguns.js')) && /vrGun\.userData\.fp = true/.test(await t('js/sndguns.js')), ph: /vGun\.userData\.fp = true/.test(await t('js/prophunt.js')) && /vrGun\.userData\.fp = true/.test(await t('js/prophunt.js')), plate: /plate\.userData\.fp = true/.test(await t('js/pubjobs.js')) }; });
    C.ok(src.snd && src.ph && src.plate, 'a first-person gun or plate isn\'t tagged to hide during emotes: ' + JSON.stringify(src));
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
