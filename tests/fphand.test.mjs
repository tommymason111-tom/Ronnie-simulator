// YOUR OWN HAND OUTSIDE SEARCH & DESTROY (js/fphand.js, 2.31.384; the owner's brief: Whole Squad's hand in the corner,
// your character's own arm and hand where the stand-in was). On a phone held upright, free roam in the pub, as Ronnie:
//   - empty, your own hand's drawn (fparms.js) and the stand-in's hidden;
//   - the arms are whole: every triangle drawn is on the arms' own bones, and all of the right hand's are there (the
//     hands made finer since the rig marked its parts (handmesh.js) left the marks pointing at the wrong triangles:
//     shreds of hand, 2.31.384);
//   - a burger and a can picked up: drawn through the arms' lens, in your hand (the palm by it, every frame of a bite
//     too), seen where the stand-in had it (the same spot on the screen), the hand never jumping as it takes it;
//   - let go, it goes on from where it was seen (no jump on the screen); between pictures it's where the game has it;
//   - Prop Hunt's seeker gun: your own arms on it, both hands on its grips, where it was on the screen; Run the Pub's
//     plate on the flat of your left hand;
//   - as Chloe on a wide screen, the same.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// (in the page) the arms ready, the loop stopped; what's measured each frame
const SETUP = async () => {
  RS.renderer.setAnimationLoop(null); const P = RS.player, F = RS.fpArms;
  for (let i = 0; i < 400 && !(P.flatHandModel && P.flatHandModel.ready && F.ok); i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); }
  RS.sim(0.2); for (let i = 0; i < 400 && F.pending; i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); }      // (every food's grip fitted)
  P.flatPitch = -0.15; RS.sim(0.3);
};
const TOOLS = () => {
  const P = RS.player, F = RS.fpArms, T = RS.THREE, cam = P.camera, W = innerWidth, H = innerHeight;
  const lensed = (o) => { let l = false; o.traverse(m => { if (m.material && m.material.userData && m.material.userData.fpOf) l = true; }); return l; };
  // (where a point's seen on the screen, px: through the lens if it's drawn through it)
  const px = (o, wp) => { const c = cam.worldToLocal(wp.clone()), v = new T.Vector4(c.x, c.y, c.z, 1).applyMatrix4(lensed(o) ? RS.fpProj.value : cam.projectionMatrix); return [(v.x / v.w + 1) * W / 2, (1 - v.y / v.w) * H / 2]; };
  // (this frame: the thing as it's drawn from your eyes, and as the game has it (fparms.js carry: moved only while
  // that's drawn: show, putBack))
  const look = (it) => { const o = it.obj; cam.updateMatrixWorld(); F.show(); o.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(o), mid = cam.worldToLocal(box.getCenter(new T.Vector3())), size = box.getSize(new T.Vector3()), pm = F.palm('R');
    const seen = px(o, o.getWorldPosition(new T.Vector3())), L = lensed(o); F.putBack(); o.updateMatrixWorld(true); cam.updateMatrixWorld();
    const c = cam.worldToLocal(o.getWorldPosition(new T.Vector3())), v = new T.Vector4(c.x, c.y, c.z, 1).applyMatrix4(cam.projectionMatrix), real = [(v.x / v.w + 1) * W / 2, (1 - v.y / v.w) * H / 2];
    return { lensed: L, seen, real, gap: pm ? pm.distanceTo(mid) : 9, big: Math.max(size.x, size.y, size.z), palm: pm, miss: F.body ? F.body.arm.R.miss : 0 }; };
  return { P, F, T, look, px, lensed };
};
// (in the page) a burger or a can: picked up, held, a bite or a sip, let go. Every frame's measures
const HOLD = async ([kind, TOOLS]) => {
  const { P, F, look } = (0, eval)('(' + TOOLS + ')')(), it = RS.items.items.find(i => !i.heldBy && !i.dead && i.type === kind && i.obj && i.obj.parent);
  if (!it) return { none: true };
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), out = { kind, jump: 0, seenJump: 0, off: 0, gap: 0, big: 0, lensed: true, miss: 0, eatGap: 0, eatMiss: 0, drop: 0, standIn: false, shown: true };
  P.flatGrab(it); RS.sim(1 / 30); let last = look(it);
  for (let f = 0; f < 20; f++) { RS.sim(1 / 30); const m = look(it); out.jump = Math.max(out.jump, m.palm && last.palm ? m.palm.distanceTo(last.palm) : 1); out.seenJump = Math.max(out.seenJump, d2(m.seen, last.seen)); last = m; }
  for (let i = 0; i < 200 && F.pending; i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); }
  RS.sim(0.5, 1 / 30); const m = look(it); RS.sim(1 / 30);
  // (between pictures it's where the game has it: a frame stepped without drawing leaves it there)
  { const T = RS.THREE, cam = P.camera, at = () => cam.worldToLocal(it.obj.getWorldPosition(new T.Vector3())); RS.sim(1 / 30); const a = at(), sa = it.obj.scale.x; F.putBack(); out.leak = a.distanceTo(at()) + Math.abs(it.obj.scale.x - sa); }
  Object.assign(out, { off: d2(m.seen, m.real), gap: m.gap, big: m.big, lensed: m.lensed, miss: m.miss, standIn: !!P.flatHandModel.root.visible, shown: !!F.root.visible, s: RS.fpHand.state.s });
  // (a bite, or a sip: the hand on it all the way to your mouth and back)
  P.flatEat(); for (let f = 0; f < (it.def.drink ? 60 : 21); f++) { RS.sim(1 / 30); const e = look(it); out.eatGap = Math.max(out.eatGap, e.gap - e.big / 2); out.eatMiss = Math.max(out.eatMiss, e.miss); }
  RS.sim(0.5, 1 / 30); const a = look(it); RS.sim(1 / 30); const b = look(it); P.flatDrop(); RS.sim(1 / 30); const c = look(it);
  out.drop = Math.max(0, d2(b.seen, c.seen) - d2(b.real, c.real)); out.dropLensed = c.lensed; void a;      // (how much further it went on the screen than it really moved)
  return out;
};

export default async function () {
  const C = checker('fphand'), b = await launch();
  const check = (r, who) => {
    if (r.none) { C.ok(false, `${who}: no ${r.kind} in the pub to pick up`); return; }
    console.log(`  ${who}, ${r.kind}: seen ${r.off.toFixed(0)}px from where the stand-in had it (size x${r.s}), palm ${(r.gap * 1000).toFixed(0)}mm from its middle (it's ${(r.big * 1000).toFixed(0)}mm), the hand's biggest move picking it up ${(r.jump * 1000).toFixed(0)}mm a frame (on the screen ${r.seenJump.toFixed(0)}px); eating, the palm at most ${(r.eatGap * 1000).toFixed(0)}mm out from it; let go, a ${r.drop.toFixed(0)}px jump`);
    C.ok(r.shown && !r.standIn, `${who}, ${r.kind}: the stand-in hand's drawn, not your own (own ${r.shown}, stand-in ${r.standIn})`);
    C.ok(r.lensed && r.dropLensed === false, `${who}, ${r.kind}: held, it isn't drawn through the arms' lens (or still is once let go: ${r.lensed}, ${r.dropLensed})`);
    C.ok(r.off < 12, `${who}, ${r.kind}: held, it's ${r.off.toFixed(0)}px from where the stand-in had it on the screen (fphand.js: put back by as much as the lens brings it nearer)`);
    C.ok(r.gap < r.big / 2 + 0.03 && r.miss < 0.002, `${who}, ${r.kind}: held, the palm's ${(r.gap * 1000).toFixed(0)}mm from its middle, off it (it's ${(r.big * 1000).toFixed(0)}mm; the arm ${(r.miss * 1000).toFixed(0)}mm short)`);
    C.ok(r.eatGap < 0.03 && r.eatMiss < 0.002, `${who}, ${r.kind}: eating, the hand left it (${(r.eatGap * 1000).toFixed(0)}mm out; the arm ${(r.eatMiss * 1000).toFixed(0)}mm short)`);
    C.ok(r.jump < 0.025 && r.seenJump < 30, `${who}, ${r.kind}: picking it up, the hand jumped ${(r.jump * 1000).toFixed(0)}mm in a frame at 30fps (it ${r.seenJump.toFixed(0)}px on the screen)`);
    C.ok(r.leak < 0.001, `${who}, ${r.kind}: between pictures it isn't where the game has it (${(r.leak * 1000).toFixed(0)}mm off: fparms.js carry back, only moved for the picture from your eyes)`);
    C.ok(r.drop < 15, `${who}, ${r.kind}: let go, it jumped ${r.drop.toFixed(0)}px on the screen (it goes on from where it was seen)`);
  };
  try {
    // ---- on a phone held upright, as Ronnie
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' }); await p.evaluate(SETUP);
    const e = await p.evaluate(() => { const P = RS.player, F = RS.fpArms, B = F.body; RS.sim(1 / 30);
      const out = { own: !!F.root.visible, standIn: !!P.flatHandModel.root.visible, on: !!RS.fpHand.state, ch: B && B.ch };
      if (!B) return out;
      // (every triangle of the arms on the arms' bones; the right hand's all there)
      const R = B.rag.rig, g = B.mesh.geometry, ix = g.index.array, base = (B.rag.qlod && B.rag.qlod.base) || g, bix = base.index.array, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
      const side = R.names.map(n => { const m = /^(upperarm|elbow|forearm|hand|fingers|middle|thumb|index|ring|little|pinky|palm|wrist)/.test(n) && /(?:^|_)([lr])(?:_|$)/.exec(n); return m ? 1 : 0; });
      const hand = R.names.map(n => /^(hand|fingers|middle|thumb|index|ring|little|pinky|palm)/.test(n) && /(?:^|_)r(?:_|$)/.test(n) ? 1 : 0);
      const on = (v, k) => { let w = 0; for (let c = 0; c < 4; c++) if (k[SI.getComponent(v, c)]) w += SW.getComponent(v, c); return w >= 0.5; };
      let arm = 0, n = ix.length / 3, hA = 0, hB = 0;
      for (let t = 0; t < n; t++) { if (on(ix[t * 3], side) && on(ix[t * 3 + 1], side) && on(ix[t * 3 + 2], side)) arm++; if (on(ix[t * 3], hand) && on(ix[t * 3 + 1], hand) && on(ix[t * 3 + 2], hand)) hA++; }
      for (let t = 0; t < bix.length / 3; t++) if (on(bix[t * 3], hand) && on(bix[t * 3 + 1], hand) && on(bix[t * 3 + 2], hand)) hB++;
      return Object.assign(out, { tris: n, arm, hA, hB }); });
    console.log(`  empty: your own hand ${e.own} (the stand-in ${e.standIn}); the arms ${e.tris} triangles, ${e.arm} on the arms' bones; the right hand ${e.hA} of its ${e.hB}`);
    C.ok(e.own && !e.standIn && e.ch === 'ronnie', `empty, the stand-in hand's drawn, not Ronnie's own (own ${e.own}, stand-in ${e.standIn}, arms ${e.ch})`);
    C.ok(e.tris > 0 && e.arm >= e.tris * 0.99, `the arms are drawn with ${e.tris - e.arm} of their ${e.tris} triangles off the arms (fparms.js: the parts' marks are stale once handmesh.js has made the hands finer)`);
    C.ok(e.hB > 0 && e.hA >= e.hB * 0.99, `the right hand's drawn with ${e.hA} of its ${e.hB} triangles (shreds of hand)`);
    for (const kind of ['burger', 'can']) check(await p.evaluate(HOLD, [kind, TOOLS.toString()]), 'Ronnie');
    // ---- Prop Hunt's seeker gun (prophunt.js guns, yours as the seeker): your own arms on it, the right hand on its grip
    // and the left under its front, where it was on the screen (it used to float there on its own, no hands)
    const g = await p.evaluate(async (TOOLS) => {
      const { P, F, T, px } = (0, eval)('(' + TOOLS + ')')(), { PropHunt } = await import('./js/prophunt.js'), PH = PropHunt.prototype, cam = P.camera;
      const GR = new T.Vector3(0, -0.05, 0.012), GF = new T.Vector3(0, -0.035, -0.27);      // (prophunt.js PH_GRIP, PH_FORE)
      const fake = { g: { player: P }, inRound: PH.inRound, phase: 'seek', gunKick: {}, blindOn: false, me: 'me', newGun: PH.newGun, gunGeo: PH.gunGeo, net: { char: 'ronnie', players: new Map() }, players: new Map(), rGuns: new Map(), grp: new T.Group() };
      const fr = F.frame; F.frame = function (...a) { PH.guns.call(fake, 1 / 30, { out: 0 }, true, false); return fr.apply(this, a); };
      try {
        if (P.flatHolder.held) P.flatDrop(); RS.sim(0.2); for (let i = 0; i < 300 && F.pending; i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); } RS.sim(0.3);
        const gun = fake.vGun, A = F.body.arm, at = (v) => cam.worldToLocal(gun.localToWorld(v.clone()));
        const leak = gun.position.distanceTo(new T.Vector3(0.16, -0.16, -0.34));      // (between pictures: where prophunt.js has it)
        F.show(); gun.updateMatrixWorld(true); const pR = F.palm('R'), pL = F.palm('L'), dR = pR ? pR.distanceTo(at(GR)) : 9, dL = pL ? pL.distanceTo(at(GF)) : 9, seen = px(gun, gun.getWorldPosition(new T.Vector3()));
        let lensed = false; gun.traverse(m => { if (m.material && m.material.userData && m.material.userData.fpOf) lensed = true; }); F.putBack(); gun.updateMatrixWorld(true);
        const c = cam.worldToLocal(gun.getWorldPosition(new T.Vector3())), v = new T.Vector4(c.x, c.y, c.z, 1).applyMatrix4(cam.projectionMatrix), real = [(v.x / v.w + 1) * innerWidth / 2, (1 - v.y / v.w) * innerHeight / 2];
        return { shown: !!F.root.visible, standIn: !!(P.flatGrip.visible && P.flatHandModel.root.visible), dR, dL, missR: A.R.miss, missL: A.L.miss, lensed, off: Math.hypot(seen[0] - real[0], seen[1] - real[1]), leak };
      } finally { F.frame = fr; if (fake.vGun) fake.vGun.removeFromParent(); P.flatGrip.visible = true; }
    }, TOOLS.toString());
    console.log(`  Prop Hunt's gun: the right palm ${(g.dR * 1000).toFixed(0)}mm from its grip, the left ${(g.dL * 1000).toFixed(0)}mm from its front grip; seen ${g.off.toFixed(0)}px from where it was`);
    C.ok(g.shown && !g.standIn, `Prop Hunt's gun: your own arms aren't holding it (arms ${g.shown}, the stand-in ${g.standIn})`);
    C.ok(g.dR < 0.06 && g.dL < 0.06 && g.missR < 0.002 && g.missL < 0.002, `Prop Hunt's gun: a hand's off it (right ${(g.dR * 1000).toFixed(0)}mm, left ${(g.dL * 1000).toFixed(0)}mm from its grips; arms short by ${(g.missR * 1000).toFixed(0)}/${(g.missL * 1000).toFixed(0)}mm)`);
    C.ok(g.lensed && g.off < 12 && g.leak < 0.01, `Prop Hunt's gun: not drawn through the arms' lens where it was on the screen (lensed ${g.lensed}, ${g.off.toFixed(0)}px off), or moved for good (${(g.leak * 1000).toFixed(0)}mm)`);
    // ---- Run the Pub's plate (pubjobs.js showPlate: carried to a table), on the flat of your own left hand, the hand
    // the right way round under it (a right hand's grip, turned: the wrist bent double, the plate turned with it)
    const pl = await p.evaluate(async (TOOLS) => {
      const { P, F, T, px } = (0, eval)('(' + TOOLS + ')')(), cam = P.camera; RS.newGame('runpub'); RS.sim(1, 1 / 30);
      const J = RS.director.runpub && RS.director.runpub.jobs; if (!J) return { none: true };
      J.job = null; J.nextT = 1e9; J.showPlate(true); RS.sim(0.2); for (let i = 0; i < 300 && F.pending; i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); } RS.sim(0.3);
      const plate = J.plate, A = F.body.arm, at = () => plate.getWorldPosition(new T.Vector3()); F.show(); plate.updateMatrixWorld(true);
      const pL = F.palm('L'), d = pL ? pL.distanceTo(cam.worldToLocal(at())) : 9, seen = px(plate, at()); let lensed = false; plate.traverse(m => { if (m.material && m.material.userData && m.material.userData.fpOf) lensed = true; });
      F.putBack(); plate.updateMatrixWorld(true); const c = cam.worldToLocal(at()), v = new T.Vector4(c.x, c.y, c.z, 1).applyMatrix4(cam.projectionMatrix), real = [(v.x / v.w + 1) * innerWidth / 2, (1 - v.y / v.w) * innerHeight / 2];
      return { shown: !!F.root.visible, d, miss: A.L.miss, wa: A.L.wa, lensed, off: Math.hypot(seen[0] - real[0], seen[1] - real[1]) }; }, TOOLS.toString());
    if (pl.none) C.ok(false, 'no Run the Pub jobs to carry a plate in');
    else { console.log(`  Run the Pub's plate: the left palm ${(pl.d * 1000).toFixed(0)}mm from its middle, the wrist bent ${(pl.wa * 57.3).toFixed(0)} degrees; seen ${pl.off.toFixed(0)}px from where it was`);
      C.ok(pl.shown && pl.d < 0.06 && pl.miss < 0.002, `Run the Pub's plate: not on your own left hand (${(pl.d * 1000).toFixed(0)}mm off, the arm ${(pl.miss * 1000).toFixed(0)}mm short; arms ${pl.shown})`);
      C.ok(pl.wa <= 1.31, `Run the Pub's plate: the left wrist's bent ${(pl.wa * 57.3).toFixed(0)} degrees under it (75 at most: a right hand's grip, not turned for the left)`);
      C.ok(pl.lensed && pl.off < 12, `Run the Pub's plate: not drawn through the arms' lens where it was on the screen (lensed ${pl.lensed}, ${pl.off.toFixed(0)}px off)`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.close();
    // ---- someone else (Chloe), on a wide screen
    const q = await newPage(b, { width: 1280, height: 720 });
    await q.addInitScript(() => { try { localStorage.setItem('rs_mp_char', 'chloe'); } catch (e) {} });
    await startGame(q, { place: 'pub', mode: 'roam' }); await q.evaluate(SETUP);
    const ch = await q.evaluate(() => RS.fpArms.body && RS.fpArms.body.ch);
    C.ok(ch === 'chloe', `as Chloe, the arms are ${ch}'s`);
    check(await q.evaluate(HOLD, ['burger', TOOLS.toString()]), 'Chloe, 1280x720');
    C.ok(!q.errors.length, 'page errors (Chloe): ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
    await q.close();
  } catch (e) { C.ok(false, e.message.slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
