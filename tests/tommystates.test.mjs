// TOMMY'S MOVEMENT AS STATES (js/tommystates.js; Tommy in layers, sessionStorage rs_tommylayers = '1'): on a phone,
// Tommy stood still, walking off, running, slowing to a stop, turning round on the spot, knocked down and getting up
// goes through the states idle -> walk -> run -> walk/stop -> idle -> turn -> idle -> fall -> land -> idle, each change a
// cross-fade of 0.15-0.3s with the states' weights always adding up to one, and the same at 30 and at 60 frames a
// second (the changes come within 0.15s of each other: timed in seconds, not frames).
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () { const C = checker('tommystates'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_tommylayers', '1'); } catch (e) {} });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const ok = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const t = RS.tommy;
      for (let i = 0; i < 300 && !t.rag.modelLoaded; i++) await new Promise(res => setTimeout(res, 100));
      for (let i = 0; i < 200 && !t.rag.clips; i++) await new Promise(res => setTimeout(res, 50));
      for (const c of RS.cast) if (c !== t && c.rag) { c.active = false; c.rag.placeAt(30, 30, 0); }
      return !!(t.rag.states && t.rag.clips); });
    C.ok(ok, 'Tommy in layers has no state machine');
    if (!ok) return C.fails;
    const run = (fps) => p.evaluate((fps) => {
      const tom = RS.tommy, r = tom.rag, S = r.states, dt = 1 / fps; let sum = 0;
      const step = (sec, fn) => { for (let i = 0, n = Math.round(sec * fps); i < n; i++) { RS.player.rig.position.set(r.root.x + 8, 0, r.root.z + 8); tom.nextMove = 1e9; tom.speakT = 0; fn && fn(); RS.sim(dt, dt);
        sum = Math.max(sum, Math.abs(Object.values(S.w).reduce((a, x) => a + x, 0) - 1)); } };
      tom.active = false; tom.attacks = false; tom.tripping = 0; tom.state = 'idle'; r.setMode('anim'); r.placeAt(0, -14, 0); r.moveVel.set(0, 0, 0); tom.path = null; tom.faceYaw = 0;
      step(1); S.hist.length = 0; S.clock = 0;
      tom.goTo(0, 30, 1.4); step(2.5); tom.goTo(0, 30, 4.6); step(2.5); tom.moveTarget = null; tom.path = null; tom.state = 'idle'; r.moveVel.set(0, 0, 0); step(1.5);
      const y0 = r.yaw; tom.faceYaw = y0 + Math.PI; step(1.6); step(1);
      tom.knockOut('hit'); step(1.2); for (let i = 0; i < 12 && r.mode !== 'anim'; i++) step(0.5); step(1.5);
      return { hist: S.hist.map(h => [h.from, h.to, h.at, h.fade]), sum: +sum.toFixed(4), now: S.s }; }, fps);
    const a = await run(60), c = await run(30);
    console.log('  60fps ' + a.hist.map(h => `${h[1]}@${h[2]}`).join(' ') + '\n  30fps ' + c.hist.map(h => `${h[1]}@${h[2]}`).join(' '));
    const seq = (h) => h.map(x => x[1]);
    for (const want of ['walk', 'run', 'idle', 'turn', 'fall', 'land']) C.ok(seq(a.hist).includes(want), `60fps: never went into ${want} (${seq(a.hist).join(' ')})`);
    C.ok(seq(a.hist).includes('stop'), 'slowing to a stand from a run should go through stop');
    C.ok(a.hist.every(h => h[3] >= 0.15 && h[3] <= 0.3), 'every cross-fade 0.15-0.3s: ' + a.hist.map(h => h[3]).join(','));
    C.ok(a.sum < 1e-3 && c.sum < 1e-3, `the states' weights should add up to 1 (off by ${a.sum}, ${c.sum})`);
    // (the same changes at 30 and 60 frames a second, within 0.15s: the main ones, first time each)
    for (const n of ['walk', 'run', 'turn', 'fall', 'land']) { const ta = a.hist.find(h => h[1] === n), tc = c.hist.find(h => h[1] === n);
      C.ok(ta && tc && Math.abs(ta[2] - tc[2]) < 0.15, `${n}: at ${ta && ta[2]}s at 60fps but ${tc && tc[2]}s at 30fps`); }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
