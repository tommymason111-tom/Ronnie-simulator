// KICK ABOUT'S CAMERA KEEPS UP (js/fives/chase.js; the owner, 2026-12-25: "if it goes to the bottom you can't see anything, it catches up too
// slow"). Whole matches by sums first: the ball's hardly ever off the picture or down under your thumbs, at your own end too, and it's moved
// gently. Then on the page: with the ball on either goal line, seen from that end, it's up out of the way of the buttons and seen through
// the cage, on an upright phone and a wide one. A wide screen has the TV picture, side on, and view.up says which way is up for the stick. Live's camera before: 65% of play at your own end lost upright, 85% wide. SHOTS=dir keeps pictures
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { see } from './lib/fivescam.mjs';
import { Chase, L, OUT } from '../js/fives/chase.js';
const SHOTS = process.env.SHOTS || '';
export default async function () {
  const C = checker('fivescam');
  for (const [name, aspect, tv] of [['upright', 390 / 844], ['wide, behind', 844 / 390], ['wide, TV', 844 / 390, true]]) for (const side of [0, 1]) for (const fps of [60, 20]) { let most = 0; class Kept extends Chase { step(...a) { super.step(...a); most = Math.max(most, Math.abs(this.p.z)); } }
    const r = see(() => new Kept(), { matches: 3, aspect, side, fps, tv }), v = Object.values(r), at = `${name}, ${side ? 'far' : 'near'} end, ${fps} a second: `; console.log('  ' + at + v.map(x => [].concat(x).join('/')).join('  '));
    C.ok(v[0] < 1 && v[1] < 2, at + `the ball's off the picture ${v[0]}% and under your thumbs ${v[1]}%`); C.ok(v[2] < 4 && v[3] < 1, at + `at your own end it's lost ${v[2]}%, ${v[3]} s in one go`); if (fps === 60) C.ok(v[5][1] < 24, at + `it jerks: ${v[5][1]} m/s2`); C.ok(v[6] < 6, at + `whoever of yours is nearest it is off the picture ${v[6]}%`); C.ok(most <= L + OUT + 0.01, at + 'it went ' + most.toFixed(1) + ' m out'); }
  const b = await launch(); try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a), till = (f, t = 45000) => p.waitForFunction(f, null, { timeout: t, polling: 30 }).then(() => true, () => false);
    await startGame(p, { place: 'cage', mode: 'fives' }); await till(() => RS.director.fives && RS.director.fives.state === 'pick'); await F(() => RS.director.fives.act('kick')); C.ok(await till(() => RS.director.fives.state === 'match'), 'it never kicked off');
    // held still from here: everybody out of the way, the ball a colour nothing else is
    await F(async () => { RS.renderer.setAnimationLoop(null); const f = RS.director.fives, T = await import('three'); for (let i = 0; i < 1500 && f.match.phase !== 'play'; i++) { RS.director.update(1 / 30); await new Promise(r => setTimeout(r, 3)); } window.__pink = new T.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false }); });
    for (const [W, H] of [[390, 844], [844, 390]]) { await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(400);
      for (const [n, side, z] of [['near', 0, L - 0.4], ['far', 1, 0.4 - L], ['middle', 0, 0]]) { const r = await F(async ([side, z]) => { const f = RS.director.fives, m = f.match, v = f.view, R = RS.renderer, c = f.cam, ball = v.root.getObjectByName('fives ball'), me = side * 5 + 2, was = m.men.map(q => [q.x, q.z]);
          m.phase = 'play'; m.ball.owner = -1; Object.assign(m.ball, { x: 4.2, y: 0.11, z, vx: 0, vy: 0, vz: 0 }); m.men.forEach((q, i) => { q.x = -7 + (i % 5); q.z = (z ? z * 0.4 : 5) + (i > 4 ? 1.5 : 0); q.vx = q.vz = 0; }); for (let i = 0; i < 90; i++) { v.update(1 / 30, m, me); } f.tags.move(m, me, false);
          const put = R.getRenderTarget(); R.setRenderTarget(null); R.render(RS.scene, c); const mat = ball.material, q = ball.position.clone(); ball.material = window.__pink; ball.parent.localToWorld(q); q.project(c); R.render(RS.scene, c); const gl = R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4), S = [0, 0, 0]; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { gl.readPixels(Math.round((q.x + 1) / 2 * w) + i, Math.round((q.y + 1) / 2 * h) + k, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let j = 0; j < 3; j++) S[j] += px[j] / 9; } ball.material = mat; R.render(RS.scene, c); R.setRenderTarget(put); m.men.forEach((q, i) => { [q.x, q.z] = was[i]; });
          return { x: +((q.x + 1) / 2).toFixed(2), y: +((1 - q.y) / 2).toFixed(2), pink: S.map(Math.round), cam: +c.position.z.toFixed(1), x0: +c.position.x.toFixed(1), up: [v.up.x, v.up.z], draws: R.info.render.calls }; }, [side, z]);
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/cam_${W}_${n}.png` }); const at = `${W}x${H}, the ball at the ${n}: `; console.log('  ' + at + JSON.stringify(r));
        C.ok(r.x > 0.04 && r.x < 0.96 && r.y > 0.14 && r.y < 0.78, at + `it's at ${r.x} across, ${r.y} down`); C.ok(r.pink[0] > 120 && r.pink[2] > 120 && r.pink[1] < 120, at + `something's in front of it: ${r.pink}`); C.ok(W > H ? r.x0 > 14 && r.up[0] === -1 : r.up[1] === (side ? 1 : -1) && (n === 'middle' || Math.abs(r.cam) > L), at + `it isn't where it should be: ${r.x0}, ${r.cam}, up is ${r.up}`); } }
  } finally { await b.close(); }
  return C.fails;
}
