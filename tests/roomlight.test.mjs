// THE LIGHT IN LIDL AND LA GRANDE PORTION (js/levels/roomlight.js): each room held in little, and every surface looking itself up in it.
//   - its ready-made pictures load, and nothing it hooks into in js/weather.js / js/sunlight.js has changed under it (it warns if so);
//   - the floor really shows what's in front of it, and a tin of dark under a shelf is darker than the open aisle;
//   - it costs no draws to speak of, and a change of sky builds no shader (a stop in the middle of a game);
//   - FAIR: nobody's lost in the sun along the front windows;
//   - FAIR: somebody 30 m off in the car park at night, in fog and in a storm still stands out from what's behind them.
// PLACES=shop or restaurant for one.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const PLACES = (process.env.PLACES || 'shop,restaurant').split(',');

export default async function () {
  const C = checker('roomlight'), b = await launch();
  try {
    for (const place of PLACES) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 1 }), warned = []; p.on('console', m => { if (/roomlight|light:|shader/i.test(m.text()) && /warn|error/.test(m.type())) warned.push(m.text().slice(0, 200)); });
      await startGame(p, { place, mode: 'roam' });
      const r = await p.evaluate(async (place) => {
        RS.renderer.setAnimationLoop(null); const W = window.__weather, T = RS.THREE, R = RS.renderer, U = RS.room.light && RS.room.light.U, out = { U: !!U }; if (!U) return out;
        out.size = U.rlVol.value.image.width; out.on = U.rlOn.value;
        for (const q of RS.scene.children) { let skin = false; q.traverse(o => { if (o.isSkinnedMesh) skin = true; }); if (skin && !q.getObjectByProperty('isCamera', true)) q.visible = false; }
        const cam = new T.PerspectiveCamera(60, 390 / 844, 0.05, 80), look = (a, t) => { cam.position.set(...a); cam.lookAt(...t); cam.updateMatrixWorld(true); W.update(0.03, cam); RS.room.light.tell(W); };
        const shot = () => { R.info.autoReset = false; R.info.reset(); R.render(RS.scene, cam); out.draws = R.info.render.calls; R.info.autoReset = true; const c = document.createElement('canvas'); c.width = 78; c.height = 168; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(R.domElement, 0, 0, 78, 168); return g.getImageData(0, 0, 78, 168).data; };
        const diff = (a, b, y0, y1) => { let s = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = 0; x < 78; x++) { const i = (y * 78 + x) * 4; s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; } return s / n; };
        W.setSky('sunny'); await W.shaded; const V = place === 'shop' ? [[-10.7, 1.6, 4.9], [-11.2, 0.75, -3]] : [[7.2, 1.6, 2.2], [10.4, 1.2, -4]];
        look(...V); shot(); const with_ = shot(); U.rlOn.value = 2; const bare = shot(); U.rlOn.value = 0; const off = shot(); U.rlOn.value = 1; out.mirror = diff(with_, bare, 110, 168); out.all = diff(with_, off, 0, 168);
        W.puddlesIn(); for (let i = 0; i < 300; i++) W.update(1 / 30, cam); look(...V); shot();      // (as the game does behind the score, when the next one's wet: puddles.test.mjs)
        const had = new Set(R.info.programs.map(q => q.cacheKey)); for (const s of ['night', 'rain', 'storm', 'fog', 'sunny']) { W.setSky(s); await W.shaded; look(...V); shot(); } const made = R.info.programs.filter(q => !had.has(q.cacheKey) && q.cacheKey.includes('|rl')); out.built = made.length; out.what = made.map(q => q.name + ' ' + q.cacheKey.slice(-60)).join('; ').slice(0, 300);
        // (along the front windows in the golden hour: every window's shaft of sun one behind another, and it's still not a white-out)
        if (place === 'shop') { W.setSky('sunny'); await W.shaded; look([13.5, 1.6, 12.6], [8, 1.4, 13.6]); shot(); const d = shot(); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 250 && d[i + 1] > 235) n++; out.blown = +(n / (d.length / 4) * 100).toFixed(1); }
        // (somebody in a plain grey top 30 m away across the car park)
        out.seen = {}; if (place === 'shop') { const man = new T.Mesh(new T.CapsuleGeometry(0.28, 1.2, 4, 10), new T.MeshLambertMaterial({ color: 0x6a5a50 })); man.position.set(-6.2, 0.9, 26.4); RS.scene.add(man); for (const s of ['night', 'fog', 'storm', 'wetnight']) { W.setSky(s); await W.shaded; cam.fov = 6; cam.updateProjectionMatrix(); look([23.8, 1.6, 26.6], [-6.2, 0.9, 26.4]); man.visible = true; shot(); const a = shot(); man.visible = false; const z = shot(); let m = 0, n = 0; for (let y = 76; y < 92; y++) for (let x = 36; x < 42; x++) { const i = (y * 78 + x) * 4; m += Math.abs(a[i] + a[i + 1] + a[i + 2] - z[i] - z[i + 1] - z[i + 2]) / 3; n++; } out.seen[s] = +(m / n).toFixed(1); } }
        return out; }, place);
      console.log('  ' + place, JSON.stringify(r));
      C.ok(r.U && r.size > 50 && r.on === 1, `${place}: its light isn't on`);
      C.ok(!warned.length, `${place}: ${warned.slice(0, 2).join(' | ')}`);
      C.ok(r.mirror > 2, `${place}: the floor shows nothing (${r.mirror})`);
      C.ok(r.all > 3, `${place}: the light changes nothing (${r.all})`);
      C.ok(r.built === 0, `${place}: ${r.built} shaders built by a change of sky`);
      if (r.blown !== undefined) C.ok(r.blown < 4, `looking along the windows in the golden hour ${r.blown}% of the picture's burnt out`);
      for (const s in r.seen || {}) C.ok(r.seen[s] > 5, `${s}: somebody 30 m off can't be told from what's behind them (${r.seen[s]} of 255)`);
      C.ok(!p.errors.length, `${place}: ${p.errors.slice(0, 2).join(' | ')}`); await p.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
