// THE OYSTERFLEET'S FRONT AND CAR PARK (js/levels/oysterExterior.js, carpark.js), built to the owner's photos:
//   1. you can walk out of the front door and all round the car park, and into none of the buildings, beds or next door's
//   2. the foot of each outside wall is clean: nothing pokes out of it low down further than it stands out higher up (owner, 2027-01: "fix the floor and walls so it doesn't have bits coming underneath")
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const REACH = { 'the porch': [9.2, -16.2], 'the drive': [18.5, -5], 'the back row of bays': [24, 8.5], 'the vans': [27.6, 13], 'the road end': [17, -56], 'the yard under the bridge': [-5, -19.5], 'the front yard, through the arch': [-10, -46], 'the green netting, right up to it': [30.6, 11], 'the back corner': [33.6, 8.6] },
  SHUT = { 'the bed with the signs': [10, -47.5], 'the hotel': [0, -32], 'the wing': [8, -10], 'next door\'s hall': [31, -16], 'next door\'s yard': [31, -7], 'the pumping station': [17.8, 13.4] };
// a stretch of wall: along x (z given, looking n) or along z (x given), with nothing meant to stand at its foot
const WALLS = [['the front, by the doors', 'x', -2.7, -0.25, -15.31, -1], ['the wing, on the drive', 'z', -4.6, -0.3, 10.86, 1], ['the hotel, on the drive', 'z', -41.3, -37.7, 8.3, 1], ['the hotel, on the yard', 'x', -0.1, 1.6, -26.9, 1]];

export default async function () {
  const C = checker('oysterfront'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async ({ REACH, SHUT, WALLS }) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, room = RS.room, { NavGrid } = await import('./js/nav.js'), nav = new NavGrid(room, 0.1, 0.22), seen = new Uint8Array(nav.free.length), q = [nav.nearestFree(room.start.x, room.start.z)]; seen[q[0]] = 1;
      while (q.length) { const k = q.pop(), i = k % nav.nx; for (const n of [i > 0 ? k - 1 : -1, i < nav.nx - 1 ? k + 1 : -1, k - nav.nx, k + nav.nx]) if (n >= 0 && n < seen.length && nav.free[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
      const at = ([x, z]) => { const k = nav.idx(x, z); return k >= 0 && !!seen[k]; }, out = { reach: {}, shut: {}, feet: {} }; for (const n in REACH) out.reach[n] = at(REACH[n]); for (const n in SHUT) out.shut[n] = at(SHUT[n]);
      // the walls' feet: each drawn flat on from 0.6 m out, how far off everything is for its colour (5 mm a shade), 2 cm a pixel along, 1 cm up
      const R = RS.renderer, mt = new T.MeshDepthMaterial({ side: T.DoubleSide }), hid = []; RS.scene.traverse(o => { if (o.visible && (o.isSkinnedMesh || o.isSprite || o.isPoints || o.isLight || (o.material && o.material.transparent) || /sky|rain|shadow|dust|halo|food/i.test(o.name || ''))) hid.push(o); }); for (const o of hid) o.visible = false; const cars = []; RS.scene.traverse(o => { if (/^parked /.test(o.name || '')) { cars.push(o); o.layers.set(9); } });      // (a car's tail over the line isn't the wall's foot)
     
      const bg = RS.scene.background; RS.scene.background = null; RS.scene.overrideMaterial = mt; const cc = new T.Color(), ca = R.getClearAlpha(); R.getClearColor(cc); R.setClearColor(0, 0);
      for (const [name, ax, a, e, c, n] of WALLS) { const W = Math.round((e - a) / 0.02), H = 150, rt = new T.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), cam = new T.OrthographicCamera(-(e - a) / 2, (e - a) / 2, 1.5, 0, 0, 1.2), m = (a + e) / 2;
        if (ax === 'x') { cam.position.set(m, 0, c + n * 0.6); cam.lookAt(m, 0, c); } else { cam.position.set(c + n * 0.6, 0, m); cam.lookAt(c, 0, m); } cam.updateMatrixWorld(true); R.setRenderTarget(rt); R.clear(); R.render(RS.scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px); R.setRenderTarget(null);
        const off = (i, j) => { const k = (j * W + i) * 4; return px[k + 3] ? (1 - px[k] / 255) * 1.2 : 9; }; let worst = [0, null], tried = 0;      // (metres from the camera)
        for (let i = 0; i < W; i++) { const hi = Math.min(off(i, 100), off(i, 140)); if (hi > 1.1) continue; tried++; for (const j of [4, 8, 15, 30, 50]) { const o = hi - off(i, j); if (o > worst[0]) worst = [o, [+(ax === 'x' ? a + (n < 0 ? W - 1 - i : i) * 0.02 : a + (n > 0 ? W - 1 - i : i) * 0.02).toFixed(2), j / 100]]; } }
        out.feet[name] = { out: +worst[0].toFixed(3), at: worst[1], tried: +(tried / W).toFixed(2) }; rt.dispose(); }
      RS.scene.overrideMaterial = null; RS.scene.background = bg; R.setClearColor(cc, ca); for (const o of hid) o.visible = true; for (const o of cars) o.layers.set(0); out.cars = cars.length;
      // (the walls' pictures, asked for again once an earlier game's were let go of: got again, or the walls are blank)
      const F = await import('./js/levels/fleetlook.js'), A = await F.fleetLook(), B2 = await F.fleetLook(); A.brick.__gone = true; const C2 = await F.fleetLook(); out.look = [A === B2, C2 !== A && !!(C2.brick.image && C2.brick.image.width) && !C2.brick.__gone]; F.dropFleetLook();
      // (upstairs at the back is further from the garden than from the car park: each side sees its own, by day or lit at night, and the walls go on hiding what's behind them)
      const grp = RS.scene.getObjectByName('from the garden'), WL = RS.room.walls, look = WL.look, cam = new T.PerspectiveCamera(60, 390 / 844, 0.05, 400); let on = null; WL.look = function (n) { look.call(this, n); on = this.on; }; out.apart = {};
      for (const [n, [x, y, z], t] of [['the car park', [19.2, 2.3, 5.4], [9, 5, 9]], ['the bar', [3, 1.6, -3], [-3, 1.5, -3]], ['the garden', [-4.5, 1.7, 28.5], [-0.6, 4.3, 16]]]) { cam.position.set(x, y, z); cam.lookAt(...t); cam.updateMatrixWorld(true); on = null; R.render(RS.scene, cam); out.apart[n] = [!!grp && grp.visible, on]; } WL.look = look;
      return out;
    }, { REACH, SHUT, WALLS });
    C.ok(r.look[0] && r.look[1], `the walls' pictures: one set, got again once it's been let go of ${r.look}`);
    C.ok(r.cars > 0, 'the parked cars were found, and left out of the walls');
    for (const n in r.reach) C.ok(r.reach[n], `you can walk to ${n}`);
    for (const n in r.shut) C.ok(!r.shut[n], `you can't walk into ${n}`);
    for (const n in r.feet) C.ok(r.feet[n].tried > 0.6 && r.feet[n].out <= 0.07, `${n}: nothing pokes out at its foot ${JSON.stringify(r.feet[n])}`);
    for (const [n, see] of [['the car park', false], ['the bar', false], ['the garden', true]]) { C.ok(r.apart[n][0] === see, `from ${n} the long upstairs is ${see ? 'there' : 'left out'}`); C.ok(r.apart[n][1] === true, `from ${n} the walls hide what's behind them`); }
    C.ok(!p.errors.length, 'no page errors: ' + p.errors.slice(0, 2).join(' | ').slice(0, 300));
  } finally { await b.close(); }
  return C.fails;
}
