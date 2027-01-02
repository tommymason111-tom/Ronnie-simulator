// YOUR OWN ARMS IN FIRST PERSON (js/fparms.js, 2.31.342; the owner's brief of 2026-12-08: long tube arms coming in from
// off the screen, mitten hands, fingers not round the gun, the gun not joined to the arms). On a phone held upright,
// Search & Destroy in the pub: the arms and hands you see are your character's own (their model's arms, its fingers
// fitted round each gun: grips.js), holding the gun:
//   - each hand is on its grip: the drawn hand where the fit puts it (no arm too short for it), on every gun tried;
//   - the arms are whole: the upper arm's end is the forearm's start, the forearm's end the hand's (no gaps, no stretch);
//   - walking, turning and firing for 3 seconds, each palm stays put on the gun, frame after frame (one picture: nothing
//     eases after anything else);
//   - the gun's above the buttons and off the middle of the screen (the crosshair's clear);
//   - another character's arms are theirs (Chloe's), and a wide screen has them too;
//   - every character holds every long gun with their forearms not wrung round and their wrists in range;
//   - no page errors, and no new shaders while playing once a gun's been held.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const GUNS = (process.env.FP_GUNS || 'ketchup,brown,mustard,cheese,beans,monstor,baguette,sausage,gravy,scotch,rpg,flamer,xbow').split(',');      // (every gun)
const HOLD_MM = 6, STILL_MM = 3, JOINT_MM = 2, WRIST = 1.31, ROLL_OK = 1.42, ROLL_L = 1.2, WRIST_FULL = 1.15, KINK = 45, PISTOLS = ['ketchup', 'brown', 'mustard'];      // (radians: 75 degrees, the most a wrist bends)
// A LONG GUN'S FRONT HAND AS IT'S SOLVED BEFOREHAND (tools/hands, 2.31.550; a hold whose spec says `goal`): the palm flat up against the gun and the fingers up its far side, which
// bends the wrist more than the old holds did. NEW LIMITS FOR A NEW HOLD, not the old ones met: the approved ones measured (16 people, phone and wide) and a few degrees added.
// The SMG, the rifles and the sniper: the wrist to 62 degrees, the forearm to 100 from palm down. The SHOTGUN's and the CROSSBOW's go further: to 69 and 127. 69 is where
// fparms.js stops a wrist (1.2), so for those two the wrist's limit can't fail by itself: it's the forearm's that would show one going wrong (a real one turns about 150).
// And the arm's bend at the elbow on the screen: 63 at most (the ROCKET LAUNCHER's front grip), held to 65
const SOLVED = (gun) => gun === 'beans' || gun === 'xbow' ? { wrist: 1.23, roll: 2.29 } : { wrist: 1.15, roll: 1.83 };
const leftOk = (gun, r) => { const X = r.L.goal ? SOLVED(gun) : null, low = r.under && Math.abs(r.L.roll) > 1, bow = gun === 'xbow';
  return Math.abs(r.L.roll) <= (X ? X.roll : r.under ? ROLL_OK : ROLL_L) && r.L.wrist <= (X ? X.wrist : low ? (bow ? 0.76 : 0.7) : 1.0) && (!r.L.elbowOn || r.L.kink <= (X ? KINK + 20 : low || bow ? KINK + 14 : KINK)); };
const CHARS = (process.env.FP_CHARS || 'ronnie,chloe,lewis,harry,aidan,noah,oliver,dylan,connor,ethan,ian,alfie,aidanw,ben,tommy,joe').split(',');      // (every character you can play: js/menu.js, Ronnie and the squad)

// (in the page) wait for the arms and their grips, put the round live and hand over a gun
const setup = async (p) => {
  await p.evaluate(() => { RS.fpArms.hush = null; });      // (a hold that's not in the file worked out at once, round or no round: tests/fpfits.test.mjs has the waiting)
  await p.waitForFunction(() => RS.fpArms && RS.fpArms.ok && !RS.fpArms.pending, null, { timeout: 120000 });
  await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0;
    // (into a round that's being played, and a long one: every gun's measured in it. Ending the buy time with the round
    // already on ended the round, and 6s later the next one's shop covered the screen, your arms rightly put away)
    for (let i = 0; i < 600 && s.phase !== 'live'; i++) { if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); if (s.H) s.H.ends = s.clock; } RS.sim(1 / 30); }
    if (s.H) s.H.ends = s.clock + 900; s.botsFrozen = true; for (let i = 0; i < 30; i++) RS.sim(1 / 30); });      // (the bots held still: one shooting you mid-reload ends it)
};
// (in the page) this frame's measures: each hand against where its grip puts it, the joints, the gun on the screen
const MEASURE = () => {
  const s = RS.director.snd, F = RS.fpArms, B = F.body, T = RS.THREE, cam = RS.player.camera, out = { fpOn: !!(s.vm && s.vm.userData.fpOn), vis: F.root.visible, ch: F.ch, bodyCh: B && B.ch, d: s.vm && s.vm.userData.hip ? s.vm.userData.hip.d : 0 };
  if (!B) return out; const rag = B.rag, g = s.vm.userData.g; out.under = !!(rag.digits && rag.digits.lArmL && rag.digits.lArmL.half) || s.my.gun === 'xbow'; /* (hands made again as one skin: the left holds a long gun from underneath, sndguns.js fpGrips; the crossbow's is for everybody: its string's over the top) */ cam.updateMatrixWorld(); rag.group.updateMatrixWorld(true);
  const P = (part, pt) => { const i = rag.list.indexOf(rag.parts[part]), bone = rag.bones[i]; bone.updateMatrixWorld(true); return pt.clone().sub(rag.parts[part].def.center).applyMatrix4(bone.matrixWorld); };
  for (const S of ['L', 'R']) { const A = B.arm[S], U = rag.parts['uArm' + S].def, Fd = rag.parts['lArm' + S].def;
    // (the hand's bone: where it's drawn; the palm's middle from it, against the gun)
    const hb = rag.bones[rag.handBone['lArm' + S]]; hb.updateMatrixWorld(true); const c = rag.rig ? rag.rig.centre[rag.handBone['lArm' + S]] : rag.parts['lArm' + S].def.center;
    const palm = A.hc.clone().sub(c).applyMatrix4(hb.matrixWorld);
    // (the wrist as the hand has it, against the forearm's end; the elbow from both sides)
    const wristH = A.wr.clone().sub(c).applyMatrix4(hb.matrixWorld), wristF = P('lArm' + S, A.wr), elU = P('uArm' + S, U.b), elF = P('lArm' + S, Fd.a);
    g.updateMatrixWorld(true);
    const hl = g.userData.nodes && g.userData.nodes.hand_L; if (hl) hl.updateMatrixWorld(true);      // (the other hand's spot: on a pump as it's worked)
    // (the arm on the screen: the turn at the elbow between the upper arm and the forearm as you see them, in degrees)
    const scr = (p) => { const q = p.clone().applyMatrix4(cam.matrixWorldInverse).applyMatrix4(RS.fpProj.value); return new T.Vector2(q.x * innerWidth, q.y * innerHeight); };
    const sh = P('uArm' + S, U.a), e2 = scr(elU), a2 = e2.clone().sub(scr(sh)), b2 = scr(wristF).sub(e2), kink = Math.abs(Math.atan2(a2.x * b2.y - a2.y * b2.x, a2.dot(b2))) * 57.3, elbowOn = Math.abs(e2.x) < innerWidth && Math.abs(e2.y) < innerHeight;
    out[S] = { miss: A.miss, reach: A.reach, goal: !!A.goal, wrist: A.wa || 0, roll: A.tw || 0, kink, elbowOn, palmOnGun: g.worldToLocal(palm.clone()).toArray(), palmOnHand: hl ? hl.worldToLocal(palm.clone()).toArray() : null, elbowGap: elU.distanceTo(elF) * 1000, wristGap: wristH.distanceTo(wristF) * 1000 }; }
  // the gun through the arms' lens: its box on the screen (fractions of it)
  const v = new T.Vector3(), M = new T.Matrix4(); let x0 = 1, x1 = 0, y0 = 1, y1 = 0, mid = 0;
  g.traverse(o => { const pa = o.isMesh && o.visible && o.geometry && o.geometry.attributes.position; if (!pa) return; M.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld);
    for (let i = 0; i < pa.count; i += 3) { v.fromBufferAttribute(pa, i).applyMatrix4(M); if (v.z > -0.02) continue; v.applyMatrix4(RS.fpProj.value);
      const x = (v.x + 1) / 2, y = (1 - v.y) / 2; if (x < 0 || x > 1 || y < 0 || y > 1) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      if (Math.abs(x - 0.5) < 0.07 && Math.abs(y - 0.5) < 0.07) mid++; } });
  out.box = [x0, y0, x1, y1].map(n => +n.toFixed(3)); out.mid = mid;
  // the buttons on the right: their top
  let top = 1; for (const e of document.querySelectorAll('#sd-ui button, #btn-crouch, #sd-ammo')) { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).display === 'none' || e.hidden || r.left + r.width / 2 < innerWidth / 2) continue; top = Math.min(top, r.top / innerHeight); }
  out.btnTop = +top.toFixed(3);
  return out;
};

export default async function () {
  const C = checker('fparms'), b = await launch();
  try {
    if (process.env.FP_ONLY !== 'chars') {
    // ---- on a phone held upright, as Ronnie
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'snd' }); await setup(p);
    for (const gun of GUNS) {
      const r = await p.evaluate(([gun, M]) => { const s = RS.director.snd; s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; s.my.adsK = 0; s.my.ads = false; RS.sim(0.5, 1 / 30);
        return (0, eval)('(' + M + ')')(); }, [gun, MEASURE.toString()]);
      if (!r.R) { C.ok(false, `${gun}: no first-person arms (${JSON.stringify(r)})`); continue; }
      console.log(`  ${gun}: reach L ${r.L.reach.toFixed(2)} R ${r.R.reach.toFixed(2)}, left arm roll ${(r.L.roll * 57.3).toFixed(0)} kink ${r.L.kink.toFixed(0)} deg${r.L.elbowOn ? '' : ' (elbow off the screen)'}, right arm roll ${(r.R.roll * 57.3).toFixed(0)} wrist ${(r.R.wrist * 57.3).toFixed(0)} deg, elbow gaps ${r.L.elbowGap.toFixed(1)}/${r.R.elbowGap.toFixed(1)}mm, wrist gaps ${r.L.wristGap.toFixed(1)}/${r.R.wristGap.toFixed(1)}mm, gun on screen ${r.box}, buttons from ${r.btnTop}`);
      C.ok(r.fpOn && r.vis, `${gun}: the gun isn't in your own arms (fpOn ${r.fpOn}, shown ${r.vis})`);
      for (const S of ['L', 'R']) {
        C.ok(r[S].miss < 0.002, `${gun}: your ${S === 'L' ? 'left' : 'right'} hand can't reach its grip (${(r[S].miss * 1000).toFixed(0)}mm short: sndguns.js fpHip, fpReach)`);
        C.ok(r[S].elbowGap < JOINT_MM && r[S].wristGap < JOINT_MM, `${gun}: the ${S} arm's come apart (elbow ${r[S].elbowGap.toFixed(1)}mm, wrist ${r[S].wristGap.toFixed(1)}mm)`);
        C.ok(r[S].wrist <= WRIST, `${gun}: the ${S} wrist's bent ${(r[S].wrist * 57.3).toFixed(0)} degrees (more than a wrist goes: fparms.js arm, the elbow's swing)`);
      }
      // (the other arm comes in long and straight, like a pistol's, its skin never wrung: the owner, 2.31.363's long guns'
      // left forearms came in flat from the side, rolled 145 degrees, kinked at the elbow on the screen. Rolled 69 degrees
      // at most from the palm down, whatever way a model's scan holds its palm (fparms.js r0): 2.31.423 let it go to 80, as
      // the rebuilt hands (2.31.413) are palm forward in their scans and the roll was measured from the scan. And the hand
      // in line with the forearm: the old holds left the left wrist bent 55-70 degrees with the rebuilt hands, the minigun's 100)
      if (!PISTOLS.includes(gun)) C.ok(leftOk(gun, r), `${gun}: the left arm's rolled ${(r.L.roll * 57.3).toFixed(0)} degrees, its wrist bent ${(r.L.wrist * 57.3).toFixed(0)}, bent ${r.L.kink.toFixed(0)} degrees on the screen (sndguns.js fpGrips, fparms.js arm)`);
      // (the right forearm not wrung round: the elbow swung down instead, as a real arm turns at the shoulder, till it's
      // rolled no more than 80 degrees or the wrist's bent as far as it's let (66+): fparms.js arm. Till 2.31.390 the elbow
      // stuck out sideways and the forearm was wrung 110-130 degrees with the wrist at 45-55)
      C.ok(Math.abs(r.R.roll) <= ROLL_OK || r.R.wrist >= WRIST_FULL, `${gun}: the right forearm's rolled ${(r.R.roll * 57.3).toFixed(0)} degrees with the wrist only bent ${(r.R.wrist * 57.3).toFixed(0)} (wrung: fparms.js arm, the elbow's swing)`);
      C.ok(r.box[1] < r.btnTop - 0.03, `${gun}: the gun's not above the buttons (its top at ${r.box[1]} of the screen, the buttons from ${r.btnTop})`);
      C.ok(r.mid === 0, `${gun}: the gun covers the crosshair (${r.mid} of its points in the middle of the screen)`);
    }
    // ---- the hands on the gun, frame after frame: walking, turning, firing (a long gun and a pistol)
    for (const gun of ['cheese', 'ketchup', 'beans']) {      // (a long gun, a pistol, and a pump worked between shots)
      const r = await p.evaluate(([gun, M]) => { const s = RS.director.snd, P = RS.player, m = (0, eval)('(' + M + ')'); s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; RS.sim(0.4, 1 / 30);
        let wr = 0; const e0 = RS.fpArms.errs || 0, rows = { L: [], R: [] }, R = RS.renderer, fpN = () => R.info.programs.filter(q => q.cacheKey.includes('rsfp|')).length, n0 = fpN();      // (first-person shaders only: a bot's emote or a new kind of hit is snd.test's)
        for (let f = 0; f < 90; f++) { P.flatMove = { x: Math.sin(f / 9) * 0.6, z: -0.8 }; P.flatYaw += Math.sin(f / 7) * 0.05; P.flatPitch = Math.sin(f / 11) * 0.15;
          if (f % 12 === 0) { s.my.mag = Math.max(s.my.mag, 5); s.my.nextShot = 0; s.my.cyc = null; s.fire(); }
          RS.sim(1 / 30); if (f % 15 === 0) R.render(RS.scene, P.camera); const o = m(); for (const S of ['L', 'R']) if (o[S]) { rows[S].push(S === 'L' && o.L.palmOnHand ? o.L.palmOnHand : o[S].palmOnGun); wr = Math.max(wr, o[S].wrist); } }
        P.flatMove = { x: 0, z: 0 };
        const spread = (a) => { if (!a.length) return -1; let w = 0; for (const x of a) for (const y of a) w = Math.max(w, Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])); return w * 1000; };
        return { L: spread(rows.L), R: spread(rows.R), n: rows.R.length, built: fpN() - n0, wr, errs: (RS.fpArms.errs || 0) - e0 }; }, [gun, MEASURE.toString()]);
      console.log(`  ${gun}, walking, turning, firing: each palm moved on the gun by at most L ${r.L.toFixed(1)}mm, R ${r.R.toFixed(1)}mm over ${r.n} frames; ${r.built} first-person shaders built`);
      C.ok(r.n >= 80, `${gun}: the arms weren't there while moving (${r.n} frames)`);
      C.ok(r.R >= 0 && r.R <= STILL_MM, `${gun}: the right hand slid about on the gun while moving (${r.R.toFixed(1)}mm: one picture, nothing eased after anything)`);
      C.ok(r.L >= 0 && r.L <= STILL_MM, `${gun}: the left hand slid about on the gun while moving (${r.L.toFixed(1)}mm)`);
      C.ok(r.errs === 0, `${gun}: the arms failed ${r.errs} frames while moving (main.js: fp arms)`);
      C.ok(r.wr <= WRIST, `${gun}: a wrist bent ${(r.wr * 57.3).toFixed(0)} degrees while moving`);
      C.ok(r.built === 0, `${gun}: ${r.built} first-person shaders built while playing (a stutter: fparms.js warm)`);
    }
    // ---- a reload: the hand fetching a magazine from under the gun stays on the end of its arm (as far as it reaches)
    { const r = await p.evaluate(([M]) => { const s = RS.director.snd, m = (0, eval)('(' + M + ')'); s.giveGun('cheese', undefined, undefined, true); s.my.drawEnd = 0; RS.sim(0.4, 1 / 30);
        s.my.mag = 0; s.my.reserve = Math.max(s.my.reserve || 0, 60); s.doReload(true); let miss = 0, n = 0, on = 0;
        for (let f = 0; f < 60; f++) { RS.sim(1 / 30); if (s.my.rl) on++; const o = m(); if (o.L) { miss = Math.max(miss, o.L.miss); n++; } }
        return { miss, n, on }; }, [MEASURE.toString()]);
      console.log(`  cheese, reloading (${r.on} frames): the left hand at most ${(r.miss * 1000).toFixed(0)}mm off the end of its arm over ${r.n} frames`);
      C.ok(r.on >= 20 && r.n >= 50 && r.miss < 0.002, `cheese: reloading, the left hand left its arm (${(r.miss * 1000).toFixed(0)}mm: fparms.js arm, a free spot's pulled into reach; ${r.on} frames reloading)`); }
    // ---- a round loaded by hand: the launcher's own rocket and the crossbow's own bolt (not a shotgun's tin, 2.31.375),
    // and the shotgun's tin, in the left hand all the way in (never left in the air where the hand can't reach: the
    // launcher's brought back for it), and the hand never jumping from one spot to the next (fpHands' eased jumps)
    for (const gun of ['rpg', 'xbow', 'beans']) {
      const r = await p.evaluate(async (gun) => { const s = RS.director.snd, T = RS.THREE, cam = RS.player.camera, me = s.mine(); if (me) { me.alive = true; me.hp = 150; } s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; RS.sim(0.4, 1 / 30);
        for (let i = 0; i < 400 && RS.fpArms.pending; i++) { await new Promise(r => setTimeout(r, 50)); RS.sim(1 / 30); }      // (its grips fitted first: one landing mid-reload moves the hand)
        s.my.mag = 0; s.my.reserve = Math.max(s.my.reserve || 0, 60); s.doReload(true); let tin = 0, held = 0, far = 0, jump = 0, last = null, f = 0;
        for (; f < 480 && s.my.rl; f++) { RS.sim(1 / 60, 1 / 60); const U = s.vm.userData, it = U.heldMag && U.heldMag.visible ? U.heldMag : U.shell.visible ? U.shell : null, pa = RS.fpArms.palm('L');
          if (gun !== 'beans' && U.shell.visible) tin++;
          if (it && pa) { held++; const c = cam.worldToLocal(it.localToWorld((it.userData.mid || new T.Vector3()).clone())); far = Math.max(far, c.distanceTo(pa) - (it.userData.ry || 0)); }
          if (pa && last) jump = Math.max(jump, pa.distanceTo(last)); if (pa) last = pa.clone(); }
        return { tin, held, far, jump, f, own: !!s.vm.userData.heldMag }; }, gun);
      console.log(`  ${gun}, a round loaded by hand: ${r.own ? 'its own' : 'a tin'} in the hand for ${r.held} frames, at most ${(r.far * 1000).toFixed(0)}mm off the palm; the palm's biggest move in a frame ${(r.jump * 1000).toFixed(0)}mm (${r.f} frames at 60fps)`);
      C.ok(r.tin === 0 && (gun === 'beans' || r.own), `${gun}: reloading, the left hand held a shotgun's tin (${r.tin} frames), not the gun's own round`);
      C.ok(r.held >= 5 && r.far <= 0.06, `${gun}: reloading, the round was ${(r.far * 1000).toFixed(0)}mm off the hand loading it (${r.held} frames: fparms.js carry, sndguns.js fpLoadPull)`);
      C.ok(r.jump <= 0.1, `${gun}: reloading, the left hand jumped ${(r.jump * 1000).toFixed(0)}mm in a frame at 60fps (sndguns.js fpHands: jumps eased; fparms.js handMove: a mix by the palm)`);
    }
    // ---- planting: a finger on the keypad, the character's own pointing hand (js/anatomy.js HAND_SHAPES.point, through
    // poseHand, as everyone's emotes point), and the hands measured as anatomy measures them (fparms.js reads anatomy(rag))
    { const r = await p.evaluate(async () => { const s = RS.director.snd, P = RS.player, F = RS.fpArms, A = await import('./js/anatomy.js'); s.giveGun('ketchup', undefined, undefined, true);
        s.endAct = () => {}; s.actWhat = () => ({ k: 'plant', s: 0 }); s.actHeld = true; s.my.act = { k: 'plant', s: 0, t0: s.clock, T: 1000, x: P.head.x, z: P.head.z };
        for (let i = 0; i < 40; i++) { if (s.my.act) s.my.act.t0 = s.clock - 0.5; RS.sim(1 / 30); }
        const B = F.body, hp = B.rag.handPose.lArmR, an = A.anatomy(B.rag), pt = A.HAND_SHAPES.point, want = [pt.thumb, pt.index, pt.middle, pt.ring, pt.pinky];
        const out = { put: s.vmPut || 0, fc: hp.fc ? Array.from(hp.fc) : null, want, missR: B.arm.R.miss, missL: B.arm.L.miss, wa: B.arm.R.wa || 0, anat: !!an && B.arm.R.H === an.hands.R && B.arm.L.H === an.hands.L };
        // (the first finger's tip as drawn: the arms' own skin nearest its bind tip, the furthest out along it; on the
        // keys (items.js BOMB_PTS.keys) as it presses one, over 15 frames: a press or more)
        const T = RS.THREE, KS = (await import('./js/weapons/items.js')).BOMB_PTS.keys, fi = B.rag.digits.lArmR.h.fingers.index, m = B.mesh, Pp = m.geometry.attributes.position, tb = new T.Vector3().fromArray(fi.tip), fd = new T.Vector3().fromArray(fi.d);
        let vi = -1, vs = -1e9; { const v = new T.Vector3(); for (let i = 0; i < Pp.count; i++) { v.fromBufferAttribute(Pp, i); if (v.distanceTo(tb) < 0.012 && v.dot(fd) > vs) { vs = v.dot(fd); vi = i; } } }
        out.press = null; out.deep = 9; if (KS && vi >= 0) for (let f = 0; f < 15; f++) { if (s.my.act) s.my.act.t0 = s.clock - 0.5; RS.sim(1 / 30); m.updateMatrixWorld(true); m.skeleton.update();
          const U = s.vm.userData, tl = m.getVertexPosition(vi, new T.Vector3()).applyMatrix4(m.matrixWorld).applyMatrix4(U.bomb.matrixWorld.clone().invert()), off = tl.z - KS[0][2];
          if (off < out.deep) { out.deep = off; out.press = Math.min(...KS.map(k => Math.hypot(tl.x - k[0], tl.y - k[1]))); } }
        delete s.endAct; delete s.actWhat; s.my.act = null; for (let i = 0; i < 20; i++) RS.sim(1 / 30); return out; });
      console.log(`  planting: right hand's curls ${r.fc && r.fc.map(v => v.toFixed(2))} (anatomy's point ${r.want}), misses R ${(r.missR * 1000).toFixed(0)} L ${(r.missL * 1000).toFixed(0)}mm, wrist ${(r.wa * 57.3).toFixed(0)} degrees`);
      C.ok(r.put > 0.9 && r.fc && r.fc.every((v, i) => Math.abs(v - r.want[i]) < 1e-3), `planting: the keypad finger isn't the character's own pointing hand (anatomy.js HAND_SHAPES.point): ${r.fc}`);
      C.ok(r.anat, 'first person: the hands not measured as js/anatomy.js measures them (fparms.js: anatomy(rag).hands)');
      C.ok(r.missR < 0.002 && r.missL < HOLD_MM / 1000 && r.wa <= WRIST, `planting: a hand off the bomb (R ${(r.missR * 1000).toFixed(0)}mm, L ${(r.missL * 1000).toFixed(0)}mm) or the wrist bent ${(r.wa * 57.3).toFixed(0)} degrees`);
      // (the fingertip on a key, pressing it: till 2.31.396 the palm went where the stand-in hand had been and the finger
      // pointed up under the panel, at the chilli, 3-4cm from the nearest key)
      console.log(`  planting: the first finger's tip ${r.press == null ? 'not found' : (r.press * 1000).toFixed(1) + 'mm from a key\'s middle'} at its deepest, ${(r.deep * 1000).toFixed(1)}mm off its face`);
      C.ok(r.press != null && r.press <= 0.004 && r.deep <= 0.002 && r.deep >= -0.004, `planting: the finger's not on a key (its tip ${r.press == null ? '?' : (r.press * 1000).toFixed(0)}mm from the nearest key's middle, ${(r.deep * 1000).toFixed(0)}mm off the keypad at its deepest: sndguns.js fpHands, fparms.js hold's tip)`); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.close();
    // ---- someone else (Chloe), on a wide screen
    const q = await newPage(b, { width: 1280, height: 720 });
    await q.addInitScript(() => { try { localStorage.setItem('rs_mp_char', 'chloe'); } catch (e) {} });
    await startGame(q, { place: 'pub', mode: 'snd' }); await setup(q);
    // (a long gun there held as far out as on a phone, so it's no bigger on the screen: your body's as far forward as the
    // wide screen's shorter lens keeps your shoulders out of the picture (sndguns.js fpStance). Till 2.31.387 your arms
    // pulled it in to 30-40cm, where it filled the bottom right and its back end and your right hand were off the screen)
    for (const gun of ['cheese', 'monstor', 'beans', 'ketchup']) {
      const r = await q.evaluate(([gun, M]) => { const s = RS.director.snd; s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; s.my.adsK = 0; s.my.ads = false; RS.sim(0.5, 1 / 30); return (0, eval)('(' + M + ')')(); }, [gun, MEASURE.toString()]);
      console.log(`  chloe, 1280x720, ${gun}: arms ${r.bodyCh}, reach L ${r.L && r.L.reach.toFixed(2)} R ${r.R && r.R.reach.toFixed(2)}, held ${(r.d * 100).toFixed(0)}cm out, gun on screen ${r.box}, right forearm rolled ${r.R && (r.R.roll * 57.3).toFixed(0)} degrees, wrist ${r.R && (r.R.wrist * 57.3).toFixed(0)}`);
      C.ok(r.fpOn && r.bodyCh === 'chloe', `as Chloe, the arms are ${r.bodyCh}'s (fpOn ${r.fpOn})`);
      C.ok(r.L && r.L.miss < 0.002 && r.R.miss < 0.002, `as Chloe on a wide screen, a hand can't reach its grip (${gun}): ${JSON.stringify(r.L)} ${JSON.stringify(r.R)}`);
      C.ok(r.mid === 0 && r.box[0] > 0.5, `on a wide screen the ${gun}'s not in the bottom right, off the crosshair: ${r.box} (${r.mid} in the middle)`);
      if (!PISTOLS.includes(gun)) C.ok(r.d >= 0.41, `on a wide screen the ${gun}'s held only ${(r.d * 100).toFixed(0)}cm out: too big on the screen (sndguns.js fpStance, fpReach)`);
      // (the right forearm not wrung round past what a forearm turns: the elbow swung down instead, fparms.js arm). A long
      // gun's grip, up by your shoulder, has the shoulder rise to it (fparms.js shrugOf): till 2.31.391 it didn't, and
      // her forearm was wrung 100-135 degrees with her wrist at its limit (66), whichever way her elbow went
      if (PISTOLS.includes(gun)) C.ok(r.R && (Math.abs(r.R.roll) <= ROLL_OK || r.R.wrist >= WRIST_FULL) && r.R.wrist <= 1.25, `on a wide screen the ${gun}'s right forearm is rolled ${r.R && (r.R.roll * 57.3).toFixed(0)} degrees, the wrist bent ${r.R && (r.R.wrist * 57.3).toFixed(0)} (fparms.js arm: the elbow's swing)`);
      else C.ok(r.R && Math.abs(r.R.roll) <= 1.45 && r.R.wrist <= 1.2, `on a wide screen Chloe's right forearm is wrung round ${r.R && (r.R.roll * 57.3).toFixed(0)} degrees on the ${gun}, her wrist bent ${r.R && (r.R.wrist * 57.3).toFixed(0)} (fparms.js shrugOf: her shoulder rises to the grip; sndguns.js fpStance)`);
    }
    { const r = await q.evaluate(([M]) => { const s = RS.director.snd, m = (0, eval)('(' + M + ')'); s.giveGun('cheese', undefined, undefined, true); s.my.drawEnd = 0; RS.sim(0.4, 1 / 30);
        s.my.mag = 0; s.my.reserve = Math.max(s.my.reserve || 0, 60); s.doReload(true); let miss = 0, n = 0, on = 0;
        for (let f = 0; f < 60; f++) { RS.sim(1 / 30); if (s.my.rl) on++; const o = m(); if (o.L) { miss = Math.max(miss, o.L.miss); n++; } }
        return { miss, n, on }; }, [MEASURE.toString()]);
      C.ok(r.on >= 20 && r.n >= 50 && r.miss < 0.002, `cheese on a wide screen: reloading, the left hand left its arm (${(r.miss * 1000).toFixed(0)}mm; ${r.on} frames reloading)`); }
    C.ok(!q.errors.length, 'page errors (Chloe): ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
    await q.close();
    // ---- Chloe on a phone: her short arms hold a long gun's grip up by her shoulder, her wrist kept in its range.
    // Till 2.31.391 her shoulder never rose to it (fparms.js shrugOf) and her wrist was bent 83-88 degrees
    const m = await newPage(b, { width: 390, height: 844, mobile: true });
    await m.addInitScript(() => { try { localStorage.setItem('rs_mp_char', 'chloe'); } catch (e) {} });
    await startGame(m, { place: 'pub', mode: 'snd' }); await setup(m);
    for (const gun of ['monstor', 'baguette']) {
      const r = await m.evaluate(([gun, M]) => { const s = RS.director.snd; s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; s.my.adsK = 0; s.my.ads = false; RS.sim(0.5, 1 / 30); return (0, eval)('(' + M + ')')(); }, [gun, MEASURE.toString()]);
      console.log(`  chloe, phone, ${gun}: reach R ${r.R && r.R.reach.toFixed(2)}, right forearm rolled ${r.R && (r.R.roll * 57.3).toFixed(0)} degrees, wrist ${r.R && (r.R.wrist * 57.3).toFixed(0)}`);
      C.ok(r.fpOn && r.bodyCh === 'chloe' && r.R && r.R.miss < 0.002 && r.L.miss < 0.002, `as Chloe on a phone, the ${gun}'s not in her own hands: ${JSON.stringify(r.R)}`);
      C.ok(r.R && r.R.wrist <= 1.2 && Math.abs(r.R.roll) <= 1.45, `as Chloe on a phone, her right wrist's bent ${r.R && (r.R.wrist * 57.3).toFixed(0)} degrees on the ${gun}, her forearm rolled ${r.R && (r.R.roll * 57.3).toFixed(0)} (fparms.js shrugOf)`);
    }
    // ---- and planting: her left hand on the bomb's side by its own hold (sndguns.js bombGrip), not 33mm short of a spot beside it
    { const r = await m.evaluate(async () => { const s = RS.director.snd, P = RS.player; s.giveGun('ketchup', undefined, undefined, true); s.endAct = () => {}; s.actWhat = () => ({ k: 'plant', s: 0 }); s.actHeld = true;
        s.my.act = { k: 'plant', s: 0, t0: s.clock, T: 1000, x: P.head.x, z: P.head.z };
        for (let i = 0; i < 60; i++) { if (s.my.act) s.my.act.t0 = s.clock - 0.5; RS.sim(1 / 30); }
        const B = RS.fpArms.body; return { put: s.vmPut || 0, missL: B.arm.L.miss, missR: B.arm.R.miss, ch: B.ch }; });
      console.log(`  chloe, phone, planting: misses R ${(r.missR * 1000).toFixed(0)} L ${(r.missL * 1000).toFixed(0)}mm`);
      C.ok(r.put > 0.9 && r.ch === 'chloe' && r.missL < 0.002 && r.missR < 0.002, `as Chloe planting, a hand's off the bomb (R ${(r.missR * 1000).toFixed(0)}mm, L ${(r.missL * 1000).toFixed(0)}mm: sndguns.js fpHands, bombGrip)`); }
    C.ok(!m.errors.length, 'page errors (Chloe, phone): ' + [...new Set(m.errors)].slice(0, 3).join(' | '));
    await m.close();
    }
    // ---- every character, every long gun, on a phone held upright: each model's own arms and hands, each scan holding
    // its palms its own way (the forearms' roll is measured from the palm down: fparms.js r0). Till 2.31.425 only Ronnie
    // and Chloe were tried here: her sniper and crossbow had her right forearm wrung round 123 and 96 degrees, the wrist
    // at its limit (the scope's eye end was put where a rifle's grip goes: sndguns.js poseVM), the minigun's left arm was
    // rolled 73-80 on three of the squad, and Ian's and Tommy's left elbows kinked 46-49 degrees on the screen
    const a = await newPage(b, { width: 390, height: 844, mobile: true }); if (process.env.FPGRIP) await a.addInitScript('window.__fpgrip = ' + process.env.FPGRIP + ';');      // (FPGRIP='{"L":{"tilt":45},"roll":15}': a hold's numbers tried, sndguns.js fpGrips; FP_ONLY=chars: just this part)
    await startGame(a, { place: 'pub', mode: 'snd' }); await setup(a);
    const deg = (x) => (x * 57.3).toFixed(0);
    for (const ch of CHARS) {
      const rows = [];
      for (const gun of GUNS.filter(g => !PISTOLS.includes(g))) {
        const r = await a.evaluate(async ([ch, gun, M]) => { const s = RS.director.snd; s.net.char = ch; s.giveGun(gun, undefined, undefined, true); s.my.drawEnd = 0; s.my.adsK = 0; s.my.ads = false;
          // (their arms built and their hands fitted round the gun first: a character's body is swapped in once loaded)
          for (let i = 0; i < 900; i++) { RS.sim(1 / 30); await new Promise(res => setTimeout(res, 15)); const B = RS.fpArms.body; if (i > 8 && B && B.ch === ch && B.ready && !RS.fpArms.pending) break; }
          RS.sim(0.5, 1 / 30); return (0, eval)('(' + M + ')')(); }, [ch, gun, MEASURE.toString()]);
        const at = `as ${ch} on a phone, the ${gun}`;
        if (!r.L || !r.R || r.bodyCh !== ch || !r.fpOn) { C.ok(false, `${at}: not in their own arms (arms ${r.bodyCh}, fpOn ${r.fpOn})`); continue; }
        rows.push(`${gun} L ${deg(r.L.roll)}/${deg(r.L.wrist)}/${r.L.kink.toFixed(0)}${r.L.elbowOn ? '' : '-'} R ${deg(r.R.roll)}/${deg(r.R.wrist)}`);
        for (const S of ['L', 'R']) {
          C.ok(r[S].miss < 0.002, `${at}: the ${S} hand can't reach its grip (${(r[S].miss * 1000).toFixed(0)}mm short: sndguns.js fpHip, fpReach)`);
          C.ok(r[S].elbowGap < JOINT_MM && r[S].wristGap < JOINT_MM, `${at}: the ${S} arm's come apart (elbow ${r[S].elbowGap.toFixed(1)}mm, wrist ${r[S].wristGap.toFixed(1)}mm)`);
        }
        // (the left hand under the gun, palm up (the owner, 2.31.441: hands made again as one skin, Tommy's behind his switch):
        // the forearm's rolled as far as the right one's let (81 degrees), and comes up to the gun from below, bent a little
        // more on the screen)
        // (2.31.444: gripped, the palm turned up and a little across under the gun: the wrist's bent less (28-36 degrees, held
        // to 40) and the elbow's line on the screen bends 53-58 at the very corner of it, the forearm one straight line up to the gun)
        // (the crossbow's: clear of its string, the wrist as far as the arm's own sum lets it go before it turns the elbow, 0.75: fparms.js. Which limits: leftOk)
        C.ok(leftOk(gun, r), `${at}: the left forearm's rolled ${deg(r.L.roll)} degrees from the palm down, its wrist bent ${deg(r.L.wrist)}, the arm bent ${r.L.kink.toFixed(0)} degrees on the screen (sndguns.js fpGrips, fparms.js arm)`);
        C.ok(Math.abs(r.R.roll) <= 1.45 && r.R.wrist <= 1.2, `${at}: the right forearm's wrung round ${deg(r.R.roll)} degrees from the palm down, the wrist bent ${deg(r.R.wrist)} (sndguns.js GRIP_R, poseVM; fparms.js arm)`);
        C.ok(r.box[1] < r.btnTop - 0.03 && r.mid === 0, `${at}: the gun's on the buttons or the crosshair (its top at ${r.box[1]}, the buttons from ${r.btnTop}; ${r.mid} in the middle)`);
      }
      console.log(`  ${ch}, phone (roll/wrist/screen bend): ` + rows.join(', '));
    }
    C.ok(!a.errors.length, 'page errors (every character): ' + [...new Set(a.errors)].slice(0, 3).join(' | '));
    await a.close();
  } catch (e) { C.ok(false, e.message.slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
