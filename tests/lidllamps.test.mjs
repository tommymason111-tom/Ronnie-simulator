// LIDL'S CAR PARK AT NIGHT: its lamp posts light the tarmac under them (worked out in the ground itself, roomlight.js rlOutLamp: no real
// lights and nothing drawn; kit.nightPool says where they are and weather.js when they're on). A phone looking straight down at the
// foot of a post sees clearly brighter tarmac than half-way between two posts; no extra real lights are in the scene.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('lidllamps'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'shop', mode: 'roam' });
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); const W = window.__weather, T = RS.THREE, out = {};
      let m = null; RS.scene.traverse(o => { if (o.material && o.material.userData && o.material.userData.night) m = o; });
      out.has = !!m; out.lights = 0; RS.scene.traverse(o => { if (o.isLight && !o.isDirectionalLight && o.intensity > 0) out.lights++; });
      // the posts (lidlExterior.js): x XL+6, XL+21, XR+3 at z R1+BL+3.2: found from the room's own pool list
      const list = (RS.room.npools && RS.room.npools.list) || []; out.posts = list.length;
      const px = list.length ? list[0][0] : 0, pz = list.length ? list[0][2] : 0;
      const lum = (x, z) => { const cam = new T.PerspectiveCamera(40, 1, 0.05, 80); cam.position.set(x, 3, z); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); W.update(0.1, cam); RS.renderer.render(RS.scene, cam);
        const gl = RS.renderer.domElement, c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(gl, 0, 0, 64, 64);
        const d = g.getImageData(24, 24, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3; };
      W.setSky('night'); RS.sim(0.3, 1 / 30); out.I = m ? m.material.uniforms.uIntensity.value : 0; const mean = (d) => list.reduce((t, q) => t + lum(q[0] + d, q[2] + 0.01) + lum(q[0] - d, q[2] + 0.01), 0) / list.length / 2; out.under = mean(0.8); out.between = mean(7.5);      // (every post: the tarmac has its own darks and lights)
      W.setSky('sunny'); RS.sim(0.3, 1 / 30); out.Iday = m ? m.material.uniforms.uIntensity.value : 1;
      return out; });
    console.log(`  posts ${r.posts}, night intensity ${r.I && r.I.toFixed(2)} (day ${r.Iday}), tarmac under a post ${r.under && r.under.toFixed(1)} vs between ${r.between && r.between.toFixed(1)}, real lights ${r.lights}`);
    C.ok(r.has && r.posts >= 6, `Lidl's lamp posts have no light pools (${r.posts})`);
    C.ok(r.I > 0.5 && r.Iday === 0, `the pools should come up at night and be off by day: ${r.I} / ${r.Iday}`);
    const lin = (v) => Math.pow(v / 255, 2.2);      // (a picture's numbers as light)
    C.ok(lin(r.under) > lin(r.between) * 1.35, `the tarmac under a lamp isn't lit: ${r.under} vs ${r.between}`);
    C.ok(r.lights <= 6, `real lights in the Lidl scene: ${r.lights}`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.close();
  } finally { await b.close(); }
  return C.fails;
}
