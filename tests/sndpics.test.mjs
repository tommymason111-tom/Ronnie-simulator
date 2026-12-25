// PICTURES SENT TO THE GRAPHICS CHIP FOR NOBODY (2026-12-25). Search & Destroy clears the food away as it starts and throws its pictures away
// (foods.js restFood); main.js sendFresh was still going through the list it had made of what to send, a turn at a time, and sent them up again
// after that: up to 14 pictures 1024 across, 78MB on the chip, on nothing in the world and with nothing left to let go of them, in a
// Search & Destroy after a game with food in it (how many goes by who gets there first: 14, 12, 4 and 0 were seen). So the rule itself is tried here, in one game:
// taken out of the world while its picture's waiting to go: not sent. Still there: sent. Put back: sent the next time.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('sndpics'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      const T = await import('three'), R = RS.renderer, sc = RS.scene, up = (t) => !!R.properties.get(t).__webglTexture;
      const make = (n, uniform) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').fillRect(0, 0, n, n); const t = new T.CanvasTexture(c);
        const m = uniform ? new T.ShaderMaterial({ uniforms: { pic: { value: t } } }) : new T.MeshBasicMaterial({ map: t }), o = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), m); o.frustumCulled = false; o.position.set(0, -50, 0); sc.add(o); return { o, t, m }; };
      const stays = make(1024), goes = make(1024), small = make(64), shade = make(64, true), swapped = make(64), other = new T.MeshBasicMaterial(), g = new T.Group(), inGroup = make(64); g.add(inGroup.o); sc.add(g);
      R.setAnimationLoop(null);      // (nothing drawn by the game meanwhile: only what sendFresh sends)
      const q = RS.warmUpload(); for (const x of [goes, small, shade]) sc.remove(x.o); sc.remove(g); swapped.o.material = other; await q;
      const first = { stays: up(stays.t), goes: up(goes.t), small: up(small.t), shade: up(shade.t), swapped: up(swapped.t), group: up(inGroup.t) };
      sc.add(goes.o); sc.add(shade.o); await RS.warmUpload(); const back = { goes: up(goes.t), shade: up(shade.t), small: up(small.t) };
      for (const x of [stays, goes, small, shade, swapped, inGroup]) { x.o.removeFromParent(); x.t.dispose(); x.m.dispose(); x.o.geometry.dispose(); } return { first, back }; });
    // (and the holds worked out for the food about, each with a copy of it: let go of with the food. js/fphand.js foodHands)
    const h = await p.evaluate(async () => { const H = await import('./js/fphand.js'), f = () => RS.fpHand.holds(), t0 = performance.now(); while (!f() && performance.now() - t0 < 30000) { RS.sim(1 / 30); await new Promise(r => setTimeout(r, 50)); } const n = f(); H.foodHands(); return [n, f()]; });
    console.log('  sndpics ' + JSON.stringify(r) + ' holds ' + h.join(' then ')); C.ok(h[0] > 0, 'no food had its hold worked out: nothing tried'); C.ok(h[1] === 0, `${h[1]} holds still kept, each with a food's shapes`);
    C.ok(r.first.stays, 'the picture of something still in the world was never sent');
    for (const k of ['goes', 'small', 'shade', 'swapped', 'group']) C.ok(!r.first[k], `${k}: a picture nothing in the world wears any more was sent to the chip`);
    C.ok(r.back.goes && r.back.shade, 'something put back in the world never had its picture sent'); C.ok(!r.back.small, 'the one left out was sent the second time');
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
