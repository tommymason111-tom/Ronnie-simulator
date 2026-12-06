// PROP HUNT'S PRACTICE RANGE (prophunt.js buildRange), where the seeker waits out the hide, on an upright phone (a real
// room, one light player from lib/bots.mjs), then a Quest (the range built in a roam game):
//   - no big numbered discs floating over the lanes (no sprites in it at all: they turned to face you and went through walls)
//   - every sign is a board flat on a wall: 2cm off it, inside the room, nothing at all passing through it (the walls,
//     the gantry, the bunting, the chalkboard, every target wherever it pops up, slides or swings), its writing fits
//   - the targets still score
// SHOTS=dir saves the range from four spots (and the Quest's view); PARTS=room,quest
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import { ev, openMenu, hostRoom, pickGame, tapIn, freeRun } from './lib/room.mjs';

// (runs in the page) the range's signs checked: what's wrong with them
const CHECK = `window.__rangeCheck = function (ph, sims) {
  const T = RS.THREE, R = ph.rangeGrp, U = R.userData, b = U.zone.bounds, Y = -60, out = [];
  R.updateMatrixWorld(true);
  const sprites = []; R.traverse(o => { if (o.isSprite) sprites.push(o.name || 'sprite'); }); if (sprites.length) out.push('sprites in the range (the numbered discs?): ' + sprites.length);
  const signs = R.children.filter(o => o.name === 'ph sign');
  if (signs.length < 5) out.push('only ' + signs.length + ' signs');
  if (signs.some(s => s.userData.sign.text.some(t => /^\\s*\\d+\\s*$/.test(t)))) out.push('a numbered sign');
  const boxes = signs.map(s => { s.geometry.computeBoundingBox(); return s.geometry.boundingBox.clone().applyMatrix4(s.matrixWorld).expandByScalar(0.012); });
  signs.forEach((s, i) => { const B = boxes[i], d = s.userData.sign, t = d.text.join(' / ');
    if (!d.fit) out.push('the writing doesn\\'t fit: ' + t);
    if (B.min.x < b.x0 || B.max.x > b.x1 || B.min.z < b.z0 || B.max.z > b.z1 || B.min.y < Y || B.max.y > Y + U.H) out.push('outside the room: ' + t);
    const gap = Math.min(Math.abs(s.position.x - b.x0), Math.abs(s.position.x - b.x1), Math.abs(s.position.z - b.z0), Math.abs(s.position.z - b.z1));
    if (gap > 0.05 || gap < 0.005) out.push('not flat on a wall (' + gap.toFixed(3) + 'm off): ' + t);
    const n = new T.Vector3(0, 0, 1).applyQuaternion(s.getWorldQuaternion(new T.Quaternion())), mid = new T.Vector3((b.x0 + b.x1) / 2, s.position.y, (b.z0 + b.z1) / 2);
    if (n.dot(mid.sub(s.position)) <= 0) out.push('facing the wall: ' + t); });
  // anything at all through a board: every triangle of every mesh near it (the targets moved about through their whole range)
  const room = new T.Box3(new T.Vector3(b.x0, Y, b.z0), new T.Vector3(b.x1, Y + U.H, b.z1)), tri = new T.Triangle(), a = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3(), hits = new Set();
  const through = () => { RS.scene.updateMatrixWorld(true); RS.scene.traverse(o => { if (!o.isMesh || o.name === 'ph sign' || !o.geometry || !o.geometry.attributes.position) return;
    let v = o; while (v) { if (!v.visible) return; v = v.parent; }
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const wb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (!o.parent || o.parent !== R && !R.children.includes(o.parent) && o.parent.parent !== R && wb.containsBox(room)) return;      // (the sky, the far ground: all round the room, nowhere near a sign)
    boxes.forEach((B, i) => { if (!wb.intersectsBox(B)) return; const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      if (!p.array || (ix && !ix.array)) { hits.add('(unchecked: its shape was let go) ' + (o.name || o.parent.name || 'a mesh') + ' ' + wb.min.toArray().concat(wb.max.toArray()).map(v => v.toFixed(1)) + ' by "' + signs[i].userData.sign.text[0] + '"'); return; }
      for (let k = 0; k < n; k += 3) { const i0 = ix ? ix.getX(k) : k, i1 = ix ? ix.getX(k + 1) : k + 1, i2 = ix ? ix.getX(k + 2) : k + 2;
        tri.set(a.fromBufferAttribute(p, i0).applyMatrix4(o.matrixWorld), c.fromBufferAttribute(p, i1).applyMatrix4(o.matrixWorld), e.fromBufferAttribute(p, i2).applyMatrix4(o.matrixWorld));
        if (B.intersectsTriangle(tri)) { hits.add((o.name || o.parent.name || 'a mesh') + ' through "' + signs[i].userData.sign.text[0] + '"'); break; } } }); }); };
  through();
  for (let k = 0; k < sims; k++) { ph.rangeT = Math.random() * 200; for (const tg of U.targets) { if (k % 4 === 0) ph.popTarget(tg, 0); tg.userData.up = 1; tg.userData.down = false; ph.placeTarget(tg); } through(); }
  for (const tg of U.targets) ph.popTarget(tg, 0.5);
  return { n: signs.length, text: signs.map(s => s.userData.sign.text), probs: out.concat([...hits]) };
};`;

const PARTS = (process.env.PARTS || 'room,quest').split(',');

export default async function () {
  const C = checker('phrange'), host = await startRoomHost(), b = await launch(), SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    if (PARTS.includes('room')) {
    const H = await newPage(b, { width: 390, height: 844, mobile: true }); await H.addInitScript(() => { window.__phNoBots = true; });
    await openMenu(H, host.url); const code = await hostRoom(H, 'HOSTY', 'lewis');
    const L = startBot(host.url, code, { name: 'MATE', char: 'harry' }); await sleep(1200); L.send({ t: 'ready', r: 1 });
    await sleep(1500); await pickGame(H, 'pub', 'prophunt'); await tapIn(H); await freeRun(H); await sleep(2000);
    const S = (f, a) => ev(H, f, a);
    await S(() => RS.director.prophunt.doStart()); await sleep(1500);
    // the seeker (the next round if the host's hiding)
    for (let k = 0; k < 4 && (await S(() => RS.director.prophunt.mine().role)) !== 'seeker'; k++) {
      await S(() => { const ph = RS.director.prophunt; if (ph.H) ph.H.ends = performance.now() / 1000; }); await sleep(1200);
      await S(() => { const ph = RS.director.prophunt; if (ph.phase === 'seek') ph.H.ends = performance.now() / 1000; }); await sleep(1200);
      await S(() => { const ph = RS.director.prophunt; if (ph.H) ph.H.nextAt = performance.now() / 1000; }); await sleep(3000); }
    const st = await S(() => { const ph = RS.director.prophunt; if (ph.H) ph.H.ends = performance.now() / 1000 + 600; return { phase: ph.phase, role: ph.mine().role, inRange: !!ph.inRange }; });
    C.ok(st.phase === 'hide' && st.role === 'seeker' && st.inRange, `never got to the range as the seeker: ${JSON.stringify(st)}`);
    if (st.inRange) {
    await S(CHECK);
    const r = await S(() => { RS.__noFree = true; return window.__rangeCheck(RS.director.prophunt, 120); });
    C.ok(r.n === 5 && !r.probs.length, `the range's signs: ${JSON.stringify(r.probs.slice(0, 8))}`);
    const hit = await S(() => { const ph = RS.director.prophunt, T = RS.THREE, P = RS.player, tg = ph.rangeGrp.userData.targets[0]; tg.userData.up = 1; tg.userData.down = false; ph.placeTarget(tg); const c = tg.userData.c.clone(), o = P.camera.getWorldPosition(new T.Vector3()); const s0 = ph.rangeScore;
      return { hit: ph.rangeShot(new T.Ray(o, c.sub(o).normalize())), score: ph.rangeScore - s0 }; });
    C.ok(hit.hit && hit.score === 1, `shooting a range target didn't score: ${JSON.stringify(hit)}`);
    // four spots about the range, the HUD and all
    if (SHOTS) {
      await S(() => { RS.__noFree = true; const loop = () => { if (!window.__shotLoop) return; try { RS.sim(1 / 30, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); } catch (e) {} requestAnimationFrame(loop); }; window.__shotLoop = true; requestAnimationFrame(loop); });
      for (const [nm, x, z, yaw, pitch] of [['start', 0, 7, 0, -0.05], ['lane', -3, 1.5, -0.35, 0.05], ['left', 3, 0.5, 1.25, 0.12], ['right', -3.5, 5.5, -1.05, 0.08]]) {
        await S(([x, z, yaw, pitch]) => { const P = RS.player, m = RS.director.prophunt; m.teleport(m.rangeGrp.userData.x + x, m.rangeGrp.userData.z + z); P.flatYaw = -P.rig.rotation.y + yaw; P.flatPitch = pitch; }, [x, z, yaw, pitch]);
        await sleep(900); await H.screenshot({ path: `${SHOTS}/range-${nm}.png`, timeout: 120000 }).catch(e => console.log('  (no picture: ' + e.message.split('\n')[0] + ')')); }
      await S(() => { window.__shotLoop = false; });
    }
    }
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 4).join(' | '));
    L.stop(); await H.context().close(); }
    // ---- the Quest: the same range, built in a roam game, seen from the headset
    if (PARTS.includes('quest')) {
    const p = await newPage(b, { width: 700, height: 500, xr: true });
    await p.goto('http://game.local/index.html?go=1&place=pub&mode=roam');
    await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await p.evaluate(() => { const r = document.querySelector('.screen[data-s="intro"].on #intro-ready'); if (r) r.click(); RS.renderer.xr.setFramebufferScaleFactor(0.5); document.getElementById('enter-vr').click(); });
    const inVR = await p.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 90000 }).then(() => true).catch(() => false);
    C.ok(inVR, 'Quest: never got into VR');
    if (inVR) {
      await p.evaluate(CHECK);
      const q = await p.evaluate(async () => { const { PropHunt } = await import('./js/prophunt.js'), ph = Object.create(PropHunt.prototype);
        ph.g = { room: RS.room, scene: RS.scene, player: RS.player }; ph.place = 'pub'; ph.buildKinds(); const R = ph.buildRange(); R.visible = true;
        const P = RS.player, d = P.camera.getWorldDirection(new RS.THREE.Vector3()); P.rig.rotation.y -= Math.atan2(-d.x, -d.z); P.zone = R.userData.zone; ph.teleport(R.userData.x, R.userData.z + 6);      /* (facing down the lanes) */ P.rig.position.y = -60;
        for (const tg of R.userData.targets) ph.popTarget(tg, 0); ph.rangeUpdate(1);
        return window.__rangeCheck(ph, 30); });
      C.ok(q.n === 5 && !q.probs.length, `Quest: the range's signs: ${JSON.stringify(q.probs.slice(0, 8))}`);
      if (SHOTS) { await sleep(1500); await p.screenshot({ path: `${SHOTS}/range-quest.png`, timeout: 120000 }).catch(() => {}); }
    }
    C.ok(!p.errors.length, 'Quest: page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | ')); await p.context().close(); }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
