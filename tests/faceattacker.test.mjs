// AN ATTACK ON YOU: they come for you at a sprint (a jog as they get close), and when their card comes up your flat view
// turns to look at their head (one quick eased turn; your next look drag is yours). Never in a headset: the view isn't moved.
// Also: Harry's dating history ends without him feeding you, and Ben's Turkey film is short (TURKEY_LEN, 6s).
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const SHOTS = process.env.SHOTS || '';

// launch someone's attack (far: from 9m away, no appearing in front of you: the run over), you looking away and up
const attack = (id, key, far) => {
  RS.renderer.setAnimationLoop(null); const D = RS.director, P = RS.player, out = { spr: 0, speed: 0 };
  D.nextAttackT = 1e9;
  const c = RS.cast.find(x => x.id === id); if (!c) return { err: 'no ' + id };
  const run = (n, each) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); each && each(); } };
  run(far ? 10 : 300);      // (after an earlier attack: let it finish)
  if (!D.launch({ c, attack: { key } })) return { err: 'launch failed' };
  if (far) { c.blinked = true; c.rag.placeAt(P.head.x + 9, P.head.z, 0); }
  if (P.flatMode) { P.flatYaw = Math.atan2(1, 0) - P.rig.rotation.y; P.flatPitch = 0.6; }      // (looking the other way, up)
  const ry = P.rig.rotation.y;
  const d0 = Math.hypot(c.pos.x - P.head.x, c.pos.z - P.head.z); let n = 0, last = 0;
  for (let i = 0; i < 300 && !D.pending; i++) { RS.sim(1 / 30, 1 / 30); n++;
    const d = Math.hypot(c.pos.x - P.head.x, c.pos.z - P.head.z);
    if (d > 4) { last = n; out.dFar = d; out.spr = Math.max(out.spr, c.gait ? c.gait.spr : 0); } }
  out.speed = last ? (d0 - out.dFar) / (last / 30) : 0;      // (how fast they closed in while still far off)
  out.announced = !!D.pending;
  run(12);      // 0.4s after the card
  const cam = P.camera.getWorldPosition(new THREE.Vector3()), dir = P.camera.getWorldDirection(new THREE.Vector3()), h = c.headPos(new THREE.Vector3()).sub(cam).normalize();
  out.off = Math.acos(Math.max(-1, Math.min(1, dir.dot(h)))) * 180 / Math.PI;
  out.rigTurned = Math.abs(P.rig.rotation.y - ry) > 1e-4;
  return out;
};

export default async function () {
  const C = checker('faceattacker'), b = await launch();
  try {
    // 1) a phone held upright
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'everyone' });
    const r = await p.evaluate(`(() => { const THREE = RS.THREE; return (${attack})('connor', 'jig', true); })()`);
    console.log('  phone ' + JSON.stringify(r));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/phone.png` }); }
    C.ok(!r.err, 'phone: ' + r.err);
    C.ok(r.announced, 'phone: the attack card never came up');
    C.ok(r.off < 10, `phone: the view is ${r.off?.toFixed(1)} degrees off the attacker's head (want under 10)`);
    // (from a standing start, turning to face you first: on the redone movement (js/tommyanim.js: they speed up as a person
    // does, 5 m/s/s, and turn at a person's rate) the first 5m average 2.3 m/s, sprinting by the end of it (spr, above); it
    // was 2.7 when they were at full speed from the first frame. A walk is 1.4)
    C.ok(r.speed > 2.0, `phone: the attacker came over at ${r.speed?.toFixed(2)} m/s (want faster than a walk)`);
    C.ok(r.spr > 0.5, `phone: the attacker never got into a sprint from far off (sprint ${r.spr?.toFixed(2)})`);
    // Noah's tackle: his card's up before he appears (5m in front of you): the view finds him all the same
    const n = await p.evaluate(`(() => { const THREE = RS.THREE; return (${attack})('noah', 'tackle', false); })()`);
    console.log('  noah ' + JSON.stringify(n));
    C.ok(!n.err && n.off < 10, `phone: Noah's tackle: the view is ${n.off?.toFixed(1)} degrees off his head (want under 10) ${n.err || ''}`);
    // Harry's dating history is the whole attack: he doesn't go on to feed you after it. Ben's Turkey film is short now
    const hb = await p.evaluate(() => { const D = RS.director, run = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); }, out = {};
      run(300); const h = RS.cast.find(c => c.id === 'harry'), ben = RS.cast.find(c => c.id === 'ben'); if (!h || !ben) return { err: 'no harry or ben' };
      let thrown = 0; const tn = h.throwNow.bind(h); h.throwNow = (...a) => { thrown++; return tn(...a); };
      out.harry = D.launch({ c: h, attack: { key: 'dating' } }); run(30 * 20); out.thrown = thrown; out.harryState = h.state;
      run(150); out.ben = D.launch({ c: ben, attack: { key: 'turkey' } }); let i = 0; while (!RS.attackFx.inCutscene && i++ < 30 * 20) run(1);
      out.started = RS.attackFx.inCutscene; let n = 0; while (RS.attackFx.inCutscene && n < 30 * 30) { run(1); n++; } out.film = n / 30;
      return out; });
    console.log('  harry/ben ' + JSON.stringify(hb));
    C.ok(!hb.err && hb.harry, 'phone: Harry\'s attack didn\'t start ' + (hb.err || ''));
    C.ok(hb.thrown === 0, `phone: Harry fed you ${hb.thrown} things after his dating history (want none)`);
    C.ok(hb.harryState !== 'act', `phone: Harry never finished his attack (${hb.harryState})`);
    C.ok(hb.started && hb.film > 3 && hb.film < 6.6, `phone: Ben's Turkey film played ${hb.film}s (want under 6.6s)`);
    C.ok(!p.errors.length, 'phone page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.context().close();

    // 2) the Quest (IWER): the headset view is never moved
    const q = await newPage(b, { width: 700, height: 500, xr: true });
    await q.goto('http://game.local/index.html?go=1&place=pub&mode=everyone');
    await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await q.evaluate(() => { const r = document.querySelector('.screen[data-s="intro"].on #intro-ready'); if (r) r.click(); RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
    await q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 180000 });
    await sleep(1500);
    const v = await q.evaluate(`(() => { const THREE = RS.THREE; RS.renderer.render = () => {}; return (${attack})('connor', 'jig', true); })()`);
    console.log('  quest ' + JSON.stringify(v));
    C.ok(!v.err && v.announced, 'quest: the attack never came: ' + (v.err || ''));
    C.ok(!v.rigTurned, 'quest: the headset view was turned round to the attacker');
    // Ben's Turkey film in the headset (the screen in front of you): starts, plays its 6s, ends
    const qb = await q.evaluate(() => { const run = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); }; run(300);
      const ben = RS.cast.find(c => c.id === 'ben'); if (!ben || !RS.director.launch({ c: ben, attack: { key: 'turkey' } })) return { err: 'no launch' };
      let i = 0; while (!RS.attackFx.inCutscene && i++ < 600) run(1); const started = RS.attackFx.inCutscene; let n = 0; while (RS.attackFx.inCutscene && n < 900) { run(1); n++; } return { started, film: n / 30 }; });
    console.log('  quest ben ' + JSON.stringify(qb));
    C.ok(qb.started && qb.film < 6.6, `quest: Ben's Turkey film: ${JSON.stringify(qb)}`);
    C.ok(!q.errors.length, 'quest page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
