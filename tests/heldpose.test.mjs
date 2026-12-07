// ONE POSE IN THE HAND (the owner, 2026-12-06): whatever you pick up sits in your hand the same way every time, however
// you came at it and whichever way it was lying, and stays put in your hand whichever way you then turn (it used to keep
// the turn it was picked up with, and could turn in your hand as you looked round). And a food's bitten side faces you,
// as when you've really bitten it (js/hold.js holdTransform: the food turned about the fist's line to face your eyes;
// js/foods.js Item.biteSide / biteDir: the side its bites come from).
//   - on an upright phone (your on-screen hand): each thing picked up three times, you facing three ways and it lying
//     three ways round: its turn in the hand the same each time; then you turn right round (and look up and down): no
//     change; then a bite: its bitten side (and the cut itself) faces the camera, after the bite and at the mouth;
//   - in a headset (js/player.js placeHeld, its hands made up here: VR is paused): a controller's and a tracked hand's
//     (pinched, the wrist turned three ways): the same turn in the hand each time, and as you snap-turn round;
//   - another player's body holding it (js/mpsync.js placeHeld, js/grips.js): the same turn in its hand each time.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const FOODS = ['burger', 'pizza', 'hotdog', 'doughnut', 'choc', 'chicken', 'cookie', 'kebab', 'taco', 'pint', 'apple'];
// (degrees: a turn in the hand that counts as the same; the bitten side to the camera at most: a flat food's turns right to
// you (15-25 degrees); a bar's or a kebab's bitten top only tips back (out of the top of the fist, about 60))
const SAME = 0.5, FACE = 70;

export default async function () {
  const C = checker('heldpose'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(async ([FOODS]) => {
      RS.renderer.setAnimationLoop(null);
      const T = RS.THREE, P = RS.player, I = RS.items, out = { flat: {}, vr: {}, body: {} };
      const deg = (a, b2) => +(2 * Math.acos(Math.min(1, Math.abs(a.dot(b2)))) * 180 / Math.PI).toFixed(2);
      const step = (n = 1) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); };
      const local = (o, frameQ) => frameQ.clone().invert().multiply(o.getWorldQuaternion(new T.Quaternion()));
      // ---- your on-screen hand
      const F = P.flatHolder, G = P.flatGrip, gq = () => { G.updateMatrixWorld(true); return G.getWorldQuaternion(new T.Quaternion()); };
      for (const type of FOODS) {
        const res = out.flat[type] = { spread: 0, turn: 0, move: 0 }; let first = null, it = null;
        for (const [yaw, lie] of [[0, 0], [2.1, 1.3], [-2.6, 2.9]]) {
          if (F.held) { const h = F.held; P.flatDrop(); I.remove(h); }
          P.flatYaw = yaw; P.flatPitch = -0.22; step(2);
          const at = P.head.clone().add(new T.Vector3(Math.sin(yaw + lie), 0, Math.cos(yaw + lie)).multiplyScalar(0.5)); at.y = 0.9;
          it = I.spawn(type, at); it.obj.rotation.set(lie * 0.7, lie, lie * 0.3); it.obj.updateMatrixWorld(true);
          P.flatGrab(it); step(3);
          const q = local(it.obj, gq()); if (!first) first = q; else res.spread = Math.max(res.spread, deg(first, q));
        }
        // turning right round (and looking up and down): it never turns in the hand, never moves in it
        const q0 = local(it.obj, gq()), p0 = G.worldToLocal(it.obj.getWorldPosition(new T.Vector3()));
        for (let k = 1; k <= 12; k++) { P.flatYaw += Math.PI / 6; P.flatPitch = -0.22 + 0.5 * Math.sin(k / 2); step(1);
          res.turn = Math.max(res.turn, deg(q0, local(it.obj, gq()))); res.move = Math.max(res.move, +(G.worldToLocal(it.obj.getWorldPosition(new T.Vector3())).distanceTo(p0) * 1000).toFixed(2)); }
        P.flatPitch = -0.22; step(2);
        // a bite: its bitten side to the camera (as it rests in the hand after, and at the mouth while biting)
        const side = it.biteSide ? it.biteSide() : null;
        if (side) {
          const face = () => { P.camera.updateMatrixWorld(true); const o = it.obj.getWorldPosition(new T.Vector3()), cam = P.camera.getWorldPosition(new T.Vector3());
            const n = side.clone().applyQuaternion(it.obj.getWorldQuaternion(new T.Quaternion())); return +(n.angleTo(cam.sub(o)) * 180 / Math.PI).toFixed(1); };
          // (and the cut really comes in from that side: the shape's reach that way is less once it's bitten)
          const reach = () => { let m = -Infinity; it.obj.updateMatrixWorld(true); const w = side.clone().applyQuaternion(it.obj.getWorldQuaternion(new T.Quaternion())), c = it.obj.getWorldPosition(new T.Vector3()), v = new T.Vector3();
            for (const [mesh] of it.shapes) { const pos = mesh.geometry.attributes.position; for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).sub(c); m = Math.max(m, v.dot(w)); } } return m; };
          const r0 = reach(), geo0 = it.shapes.map(s => s[0].geometry), left0 = it.bitesLeft;
          // (the EAT button: up to the mouth, where the game bites it itself; bitten here if it didn't)
          P.flatEat(); let atMouth = 180; for (let i = 0; i < 10; i++) { step(1); atMouth = Math.min(atMouth, face()); }
          if (it.bitesLeft === left0) RS.bite(it); for (let i = 0; i < 40 && it.shapes.every((s, k) => s[0].geometry === geo0[k]); i++) step(1);
          step(20); res.bitten = it.shapes.some((s, k) => s[0].geometry !== geo0[k]); res.faceAfter = face(); res.faceMouth = atMouth; res.cut = +((r0 - reach()) * 1000).toFixed(1);
        }
      }
      if (F.held) { const h = F.held; P.flatDrop(); I.remove(h); }
      // ---- a headset's hands (made up: a controller, then a tracked hand pinching), facing three ways, then snap-turned round
      const H = P.hands[1], rig = P.rig, wasFlat = P.flatMode; P.flatMode = false;
      const joints = { wrist: new T.Object3D(), 'index-finger-tip': new T.Object3D(), 'thumb-tip': new T.Object3D() };
      for (const k in joints) H.hand.add(joints[k]);
      const save = { joints: H.hand.joints, tracked: H.tracked, isHand: H.isHand }; H.hand.joints = joints;
      for (const kind of ['controller', 'hand']) for (const type of ['burger', 'pint', 'choc']) {
        const res = out.vr[kind + ' ' + type] = { spread: 0, turn: 0 }; let first = null, it = null;
        const frame = () => { rig.updateMatrixWorld(true); return kind === 'hand' ? joints.wrist.getWorldQuaternion(new T.Quaternion()) : new T.Quaternion().setFromRotationMatrix(H.grip.matrixWorld); };
        for (const [a, b2, c] of [[0, 0, 0], [0.9, -1.7, 0.4], [-1.2, 2.6, -2.2]]) {
          if (H.held) { const h = H.held; H.held = null; h.heldBy = null; I.remove(h); }
          const q = new T.Quaternion().setFromEuler(new T.Euler(a, b2, c)), at = P.head.clone().add(new T.Vector3(0.2, -0.4, -0.3));
          rig.updateMatrixWorld(true); const atL = rig.worldToLocal(at.clone());
          H.grip.matrix.compose(atL, q, new T.Vector3(1, 1, 1)); H.grip.matrixWorldNeedsUpdate = true;
          joints.wrist.position.copy(atL).add(new T.Vector3(0, 0, 0.07).applyQuaternion(q)); joints.wrist.quaternion.copy(q);
          joints['index-finger-tip'].position.copy(atL).add(new T.Vector3(0.01, 0, 0).applyQuaternion(q)); joints['thumb-tip'].position.copy(atL).add(new T.Vector3(-0.01, 0, 0).applyQuaternion(q));
          H.tracked = true; H.isHand = kind === 'hand'; rig.updateMatrixWorld(true);
          if (kind === 'hand') { joints['index-finger-tip'].getWorldPosition(H.pos); H.pos.add(joints['thumb-tip'].getWorldPosition(new T.Vector3())).multiplyScalar(0.5); joints.wrist.getWorldQuaternion(H.quat); }
          else H.grip.matrixWorld.decompose(H.pos, H.quat, new T.Vector3());
          it = I.spawn(type, H.pos.clone()); it.obj.rotation.set(b2, a, c); it.obj.updateMatrixWorld(true);
          P.grab(H); P.placeHeld(); if (H.held !== it) { res.err = 'not picked up'; break; }
          const ql = local(it.obj, frame()); if (!first) first = ql; else res.spread = Math.max(res.spread, deg(first, ql));
        }
        if (res.err || !it) continue;
        const q0 = local(it.obj, frame());
        for (let k = 1; k <= 8; k++) { rig.rotation.y += Math.PI / 4; P.placeHeld(); res.turn = Math.max(res.turn, deg(q0, local(it.obj, frame()))); }
        rig.rotation.y = 0; const h = H.held; H.held = null; h.heldBy = null; I.remove(h);
      }
      H.hand.joints = save.joints; H.tracked = save.tracked; H.isHand = save.isHand; for (const k in joints) H.hand.remove(joints[k]); P.flatMode = wasFlat;
      // ---- another player's body holding it (its arm out in front): the same turn in its hand each time
      sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_rig', '1');
      const Gr = await import('./js/grips.js'), at0 = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at0.y = 0;
      const av = RS.net.makeAvatar({ id: 'hp_ronnie', name: 'ronnie', char: 'ronnie' });
      const pose = { t: 'p', c: 'ronnie', h: [at0.x, 1.62, at0.z], q: [0, 0, 0, 1], l: [at0.x, 1, at0.z], rh: [at0.x - 0.3, 0.9, at0.z], s: 1, st: 0, flat: 1 };
      for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig); i++) { await new Promise(res => setTimeout(res, 100)); RS.sim(1 / 30); av.update(1 / 30, pose); }
      const rag = av.c && av.c.rag;
      if (rag && rag.digits) for (const type of ['burger', 'pint']) {
        const res = out.body[type] = { spread: 0 }; let first = null;
        for (const lie of [0, 1.9, -2.7]) {
          const it = I.spawn(type, at0.clone().setY(1)); it.obj.rotation.set(lie, lie * 0.5, -lie);
          for (let i = 0; i < 12; i++) { rag.aim('uArmR', -0.15, -1, 0.3); rag.aim('lArmR', -0.05, 0.1, 1); Gr.holdItem(rag, 'lArmR', it.obj, type); rag.animate(1 / 30); rag.sync(); }
          const hb = rag.bones[rag.handBone.lArmR]; rag.group.updateMatrixWorld(true);
          const ql = local(it.obj, hb.getWorldQuaternion(new T.Quaternion())); if (!first) first = ql; else res.spread = Math.max(res.spread, deg(first, ql));
          Gr.releaseItem(rag, 'lArmR'); for (let i = 0; i < 8; i++) { rag.animate(1 / 30); rag.sync(); } I.remove(it);
        }
      } else out.body.err = 'no rigged body';
      try { av.dispose(); } catch (e) {}
      return out;
    }, [FOODS]);
    for (const [type, x] of Object.entries(r.flat)) {
      console.log(`  phone ${type}: picked up 3 ways ${x.spread}deg apart, turning round ${x.turn}deg/${x.move}mm` + (x.faceAfter != null ? `, bitten side ${x.faceAfter}deg from the camera after (${x.faceMouth}deg at the mouth), the cut ${x.cut}mm in from it` : ''));
      C.ok(x.spread <= SAME, `phone: ${type} sits in the hand a different way depending how it was picked up (${x.spread} degrees apart)`);
      C.ok(x.turn <= SAME && x.move <= 1, `phone: ${type} turned in the hand as you looked round (${x.turn} degrees, ${x.move}mm)`);
      if (x.faceAfter != null) {
        C.ok(x.bitten, `phone: ${type} wasn't bitten`);
        C.ok(x.faceAfter <= FACE, `phone: ${type}'s bitten side is ${x.faceAfter} degrees from facing the camera (at most ${FACE})`);
        C.ok(x.faceMouth <= FACE, `phone: ${type}'s bitten side is ${x.faceMouth} degrees from the camera at the mouth (at most ${FACE})`);
        C.ok(x.cut > 1, `phone: ${type}'s bite didn't come in from its bitten side (${x.cut}mm)`);
      }
    }
    for (const [k, x] of Object.entries(r.vr)) {
      console.log(`  headset ${k}: ${x.err || `picked up 3 ways ${x.spread}deg apart, snap-turning round ${x.turn}deg`}`);
      C.ok(!x.err, `headset ${k}: ${x.err}`);
      C.ok(!(x.spread > SAME) && !(x.turn > SAME), `headset ${k}: not one pose in the hand (${x.spread} degrees apart picked up 3 ways, ${x.turn} turning round)`);
    }
    C.ok(!r.body.err, `another player's body: ${r.body.err}`);
    for (const [k, x] of Object.entries(r.body)) { if (k === 'err') continue; console.log(`  another player's body, ${k}: picked up 3 ways ${x.spread}deg apart`); C.ok(x.spread <= SAME, `another player's body holds ${k} a different way each time (${x.spread} degrees)`); }
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
