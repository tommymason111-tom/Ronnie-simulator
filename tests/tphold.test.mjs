// THIRD-PERSON HOLDS: SOMEONE ELSE'S GUN IS PART OF THEIR BODY (js/tphold.js, main.js SquadPuppet, sndguns.js othersGuns,
// 2.31.348). Before, their gun was placed from their head and look, and the body turned after it on a spring and bobbed
// and twisted with its stride: the gun slid about against the chest every frame (9mm at the 90th percentile walking, 17mm
// at worst), it swung round half a turn ahead of the body (the arms dragged across the chest), and the left hand stopped
// 10-13cm short of the front of the gun. Here: one S&D bot in the garden on a script (its AI held), at 60fps: a walk, a
// half turn on the spot, a sprint. Every frame: the gun against the chest, the left palm against its place on the gun, the
// gun's way against the chest's.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const WALK_P90_MM = 3, LEFT_MED_MM = 15, TURN_MAX_DEG = 55, RIGHT_MAX_MM = 30, PLANT_POP = 60, PLANT_FEET_MM = 1.5;

export default async function () {
  const C = checker('tphold');
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'garden', mode: 'snd' });
    const r = await p.evaluate(async ([WHO, BOMB]) => { const { handPoint: HP } = await import('./js/anatomy.js');
      RS.renderer.setAnimationLoop(null); const s = RS.director.snd, T = RS.THREE; s.startT = 0;
      for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } }
      // (WHO=alfie: that one of them. BOMB=1: with the bomb in their left hand)
      if (WHO) { const i0 = [...s.bots.keys()][0], f0 = s.F.get(i0), a0 = s.puppets.get(i0); if (a0) { a0.dispose(); s.puppets.delete(i0); } f0.char = WHO; s.makePuppet(f0); }
      for (let k = 0; k < 160; k++) { const all = [...s.puppets.values()]; if (all.length && all.every(a => a.c.rag.mesh && a.c.rag.bones)) break; await new Promise(res => setTimeout(res, 250)); RS.sim(1 / 60, 1 / 60); }
      s.botsFrozen = true;
      const id = WHO ? [...s.bots.keys()][0] : [...s.puppets.keys()][0], av = s.puppets.get(id), rag = av.c.rag, f = s.F.get(id), bot = s.bots.get(id);
      f.gun = bot.gun = 'beans'; f.hp = 1e9; f.alive = bot.alive = true;
      let k0 = 0; for (const [oid, ob] of s.bots) if (oid !== id) { ob.x = 200 + (k0++) * 3; ob.z = 200; }
      const x0 = bot.x, z0 = bot.z;
      // 0-0.3s still, to 1.5s a walk, 1.5-1.8s a half turn, still to 2.4s, then a sprint (no shots) to 4.4s
      const prog = (t) => t < 1.5 ? { x: x0, z: z0 - 1.4 * Math.max(0, t - 0.3), yaw: 0, shot: true }
        : t < 2.4 ? { x: x0, z: z0 - 1.68, yaw: Math.PI * Math.min(1, (t - 1.5) / 0.3), shot: true }
        : { x: x0, z: z0 - 1.68 + 4.6 * (t - 2.4), yaw: Math.PI, shot: false };
      const orig = s.puppetsUpdate.bind(s); let tt = 0;
      s.puppetsUpdate = (dt) => { const c = prog(tt); if (BOMB) { s.att = f.team; s.bomb.st = 'carried'; s.bomb.id = id; } else if (s.bomb.st === 'carried' && s.bomb.id === id) s.bomb.id = 'nobody';      // (the bomb's given to somebody at random: whoever has it hasn't a left hand for the gun)
        bot.x = c.x; bot.z = c.z; bot.yaw = c.yaw; bot.pitch = 0; if (c.shot) f.shotT = s.clock; else if (tt < 2.45) f.shotT = -99; orig(dt); };
      av.first = true; for (let i = 0; i < 30; i++) RS.sim(1 / 60, 1 / 60);
      const bone = (n) => rag.bones[rag.list.indexOf(rag.parts[n])];
      const ptOf = (n, pt) => { const bn = bone(n); return pt.clone().sub(rag.parts[n].def.center).applyQuaternion(bn.quaternion).add(bn.position); };
      const palm = (S) => HP(rag, 'lArm' + S, rag.handC['lArm' + S]), off = (d, mm) => Math.max(0, d * 1000 - mm * rag.height / 1.68);      // (the middle of the palm, on the hand as it's drawn: round what it holds, so that far off the middle of it)
      const out = { walk: [], left: [], right: [], turn: 0, sprint: 0, frames: 0 }; let prev = null;
      for (let fi = 0; fi < 264; fi++) {
        RS.sim(1 / 60, 1 / 60); tt += 1 / 60; const gm = s.rGuns.get(id); if (!gm || !gm.visible) { prev = null; continue; } out.frames++;
        gm.updateMatrixWorld(true); const cb = bone('chest'), CI = new T.Matrix4().compose(cb.position, cb.quaternion, new T.Vector3(1, 1, 1)).invert();
        const rel = CI.multiply(gm.matrixWorld), gp = new T.Vector3().setFromMatrixPosition(rel);
        if (tt > 0.6 && tt < 1.5 && prev) out.walk.push(gp.distanceTo(prev) * 1000); prev = gp;
        if (av.gunHold && tt > 0.6 && tt < 1.5) { if (av.gunHold.L) out.left.push(off(palm('L').distanceTo(av.gunHold.L), 50)); const gn = gm.getObjectByName('grip_R'); out.right.push(off(palm('R').distanceTo(gn ? gn.getWorldPosition(new T.Vector3()) : gm.localToWorld(new T.Vector3(0, -0.03, 0.02))), 36)); }
        // the gun's way against the chest's (the shoulders' line turned a quarter), flat
        const sL = ptOf('uArmL', rag.parts.uArmL.def.a), sR = ptOf('uArmR', rag.parts.uArmR.def.a), cf = sL.sub(sR).cross(new T.Vector3(0, 1, 0)).setY(0).normalize();
        const gf = new T.Vector3(0, 0, -1).transformDirection(gm.matrixWorld).setY(0).normalize(), deg = Math.acos(Math.max(-1, Math.min(1, cf.dot(gf)))) * 57.3;
        if (tt >= 1.5 && tt < 2.4) out.turn = Math.max(out.turn, deg); if (tt > 3.2) out.sprint = Math.max(out.sprint, deg);
      }
      // looking steeply down and up: both hands still on it. Straight down it lay against their stomach, the left hand let go and up to 57 cm off (js/tphold.js steep)
      { const was = s.puppetsUpdate, x1 = bot.x, z1 = bot.z; out.steep = []; let pit = 0; s.puppetsUpdate = (dt) => { bot.x = x1; bot.z = z1; bot.yaw = Math.PI; bot.pitch = pit; f.shotT = s.clock; orig(dt); };
        for (const g of ['beans', 'flamer', 'cheese']) for (pit of [-1.3, -0.9, 1.3]) { f.gun = bot.gun = g; for (let i = 0; i < 45; i++) RS.sim(1 / 60, 1 / 60); const L = []; for (let i = 0; i < 9; i++) { RS.sim(1 / 60, 1 / 60); if (av.gunHold && av.gunHold.L) L.push(off(palm('L').distanceTo(av.gunHold.L), 50)); } L.sort((a, b) => a - b); out.steep.push([g, pit, L.length ? Math.round(L[L.length >> 1]) : -1]); }
        f.gun = bot.gun = 'beans'; s.puppetsUpdate = was; for (let i = 0; i < 45; i++) RS.sim(1 / 60, 1 / 60); }
      // put away (planting: the gun hidden): the arms let go at once, not a fifth of a second later on a gun nobody sees
      f.acting = true; let held = 0; for (let i = 0; i < 4; i++) { RS.sim(1 / 60, 1 / 60); if (i >= 1 && av.holdIK) held++; } f.acting = false;      // (holdIK: main.js, the arms on the held gun this frame)
      // into an emote and back to the gun, then knocked flat and up again to it: never a jump in one frame. The emote's first
      // frame threw the upper body 24 degrees and the hand 65cm; its last frame threw the chest 24 degrees back to the aim
      // and the next the hand 65cm onto the grip; up off the floor, the hand went 14cm onto the grip in a frame (2.31.368:
      // tphold.js holdLetGo and the draw, ragdoll.js blendFK)
      const x1 = bot.x, z1 = bot.z; s.puppetsUpdate = (dt) => { bot.x = x1; bot.z = z1; bot.yaw = Math.PI; bot.pitch = 0; f.shotT = s.clock; orig(dt); };
      for (let i = 0; i < 40; i++) RS.sim(1 / 60, 1 / 60);
      // (a jump: how much the hand's move against the hips changes from one frame to the next (mm a frame, a frame); a hand
      // swung quickly but smoothly changes a little each frame, one thrown somewhere in a frame all at once. Against the
      // hips: a body knocked a long way slides back to where the bot is as it gets up)
      const hand = (S = 'R') => palm(S).sub(bone('pelvis').position);      // (and the left: round their own stomach onto the gun's front: up to 87mm a frame for Alfie, 2 January 2027)
      let pp = hand(), pv = new T.Vector3(), lp = hand('L'), lv = new T.Vector3(), pq = bone('chest').quaternion.clone(); const J = { emIn: 0, emInDeg: 0, emOut: 0, emOutDeg: 0, up: 0, emOutL: 0, upL: 0 };
      const step = () => { RS.sim(1 / 60, 1 / 60); const np = hand(), nq = bone('chest').quaternion.clone(), v = np.clone().sub(pp), d = v.distanceTo(pv) * 1000, a = 2 * Math.acos(Math.min(1, Math.abs(nq.dot(pq)))) * 57.3; pp = np; pv = v; pq = nq; const nl = hand('L'), w = nl.clone().sub(lp), l = w.distanceTo(lv) * 1000; lp = nl; lv = w; const gm = s.rGuns.get(id); return { d, a, l, vis: !!(gm && gm.visible) }; };
      av.emote.start('finger'); for (let i = 0; i < 2; i++) { const o = step(); J.emIn = Math.max(J.emIn, o.d); J.emInDeg = Math.max(J.emInDeg, o.a); }
      for (let i = 0; i < 600 && av.emote.active; i++) step();
      for (let i = 0, shown = 0; i < 40; i++) { const o = step(); if (o.vis) shown++; J.emOutDeg = Math.max(J.emOutDeg, o.a); if (shown && shown < 30) { J.emOut = Math.max(J.emOut, o.d); J.emOutL = Math.max(J.emOutL, o.l); } }
      // (and up where it landed, then walking back to where the bot is: it was carried back across the floor as it got up, 2.31.373)
      av.knock(new T.Vector3(1, 0, 0.3), 4); let upAt = null, upF = 0; J.slidCm = 0; J.landedCm = 0;
      const gu = rag.getUp; rag.getUp = function (...a) { gu.apply(this, a); upAt = { x: this.root.x, z: this.root.z }; J.landedCm = Math.hypot(upAt.x - x1, upAt.z - z1) * 100; };
      const slid = () => { if (upAt && upF++ < 50) J.slidCm = Math.max(J.slidCm, Math.hypot(rag.root.x - upAt.x, rag.root.z - upAt.z) * 100); };      // (while getting up)
      for (let i = 0; i < 600 && (av.down > 0 || rag.mode !== 'anim'); i++) { step(); slid(); }
      delete rag.getUp;
      for (let i = 0, shown = 0; i < 40; i++) { const o = step(); slid(); if (o.vis) shown++; if (shown && shown < 30) { J.up = Math.max(J.up, o.d); J.upL = Math.max(J.upL, o.l); } }
      J.backS = 0; for (let i = 0; i < 300 && av.upHold != null; i++) { RS.sim(1 / 60, 1 / 60); J.backS += 1 / 60; } for (let i = 0; i < 30; i++) RS.sim(1 / 60, 1 / 60);      // (and straight on to plant)
      // down to plant (the gun put away) and up again to it: no part of the body thrown about in a frame (a part's move
      // changing by more than PLANT_POP mm a frame, a frame), the feet where they are. The head nodded 35 degrees down in a
      // frame and the arm jumped onto the gun after it (26cm a frame, a frame), the hips set off 4cm in the first frame
      // and the feet slid 8mm a frame tipping onto their toes (2.31.368: snd.js the look down, sndguns.js the crouch,
      // main.js reachArm eased from the arm as it is, gait.js the hips back)
      const names = Object.keys(rag.parts), bps = () => names.map(n => bone(n).position.clone());
      // (a planted foot: the heel or the ball of it, whichever it's on, while it's down two frames running. Crouching, one foot's
      // stepped out in front and the other behind (js/gait.js): a foot in the air is meant to move, one on the floor isn't)
      const G = (av.c && av.c.gait) || av.gait, feet = () => ['L', 'R'].map((S, i) => { const n = 'lLeg' + S, fa = rag.footAxes[n], d = rag.parts[n].def, bn = rag.bones[rag.footBone[n]]; const o = ['heel', 'ball'].map(k => new T.Vector3(fa.ankle.x, fa.sole, fa[k]).sub(d.center).applyQuaternion(bn.quaternion).add(bn.position)); o.down = G.feet[i].stance; return o; });
      let b1 = bps(), b2 = null, fp = feet(); J.plant = 0; J.plantFeet = 0; J.plantDown = 0; let plantAt = '';
      const pstep = () => { RS.sim(1 / 60, 1 / 60); const b0 = bps(); if (b2) b0.forEach((v, i) => { const a = v.clone().sub(b1[i]).sub(b1[i].clone().sub(b2[i])).length() * 1000; if (a > J.plant) { J.plant = a; plantAt = names[i]; } }); b2 = b1; b1 = b0;
        const now = feet(); now.forEach((f2, i) => { if (!f2.down || !fp[i].down) return; J.plantDown++; const k = f2[0].y < f2[1].y ? 0 : 1; J.plantFeet = Math.max(J.plantFeet, Math.hypot(f2[k].x - fp[i][k].x, f2[k].z - fp[i][k].z) * 1000); }); fp = now; };
      // (up again, the gun drawn: the left hand goes on it a frame after the right. Its arm took on the way round it had the
      // last time it reached, before the plant, because the right had reached last frame: as often as not the long way, and the
      // forearm swung round through it as the hand went on, thrown 10-17cm a frame (main.js reachArm, 2.31.382). Left set the
      // long way here, as those runs found it, so it's tested every time)
      f.acting = 'plant'; for (let i = 0; i < 70; i++) pstep(); f.acting = null;
      if (av.ik) for (const n of ['uArmL', 'lArmL']) { const q = rag.pose[n]; av.ik['r' + n] = q.clone(); av.ik['t' + n] = new T.Quaternion(-q.x, -q.y, -q.z, -q.w); }
      for (let i = 0; i < 60; i++) pstep();
      // (a short step whose landing place moves on once it's in the air: the way it swings is the way it was lifted, or the foot's swept round sideways)
      { const ft = G.feet[1], keep = { ...ft }; G.lift(ft, 0.6); const a0 = G.swingAng(ft); ft.tx = ft.x0 - Math.sin(a0) * 0.3; ft.tz = ft.z0 - Math.cos(a0) * 0.3; const d = G.swingAng(ft) - a0; J.sweep = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3; Object.assign(ft, keep); }
      for (const k in J) J[k] = +J[k].toFixed(1); J.plantAt = plantAt;
      s.puppetsUpdate = orig;
      const q = (a, k) => { if (!a.length) return -1; const v = a.slice().sort((x, y) => x - y); return +v[Math.min(v.length - 1, Math.floor(v.length * k))].toFixed(1); };
      return { char: av.p.char, frames: out.frames, walkP90: q(out.walk, 0.9), walkMax: q(out.walk, 1), leftMed: q(out.left, 0.5), rightMax: q(out.right, 1), steep: out.steep, turn: +out.turn.toFixed(1), sprint: +out.sprint.toFixed(1), held, J };
    }, [process.env.WHO || '', !!process.env.BOMB]);
    console.log(`  ${r.char}: gun vs chest walking p90 ${r.walkP90}mm (max ${r.walkMax}), left palm off its place median ${r.leftMed}mm, right palm worst ${r.rightMax}mm, gun vs chest turning worst ${r.turn} deg, sprinting ${r.sprint} deg`);
    C.ok(r.frames > 200, `the gun was shown for only ${r.frames} frames`);
    C.ok(r.walkP90 >= 0 && r.walkP90 <= WALK_P90_MM, `walking, the gun moved ${r.walkP90}mm a frame against the chest (90th percentile; at most ${WALK_P90_MM}: tphold.js holdPlace)`);
    if (!process.env.BOMB) C.ok(r.leftMed >= 0 && r.leftMed <= LEFT_MED_MM, `the left hand was ${r.leftMed}mm off the gun's front (median; at most ${LEFT_MED_MM})`);
    C.ok(r.rightMax >= 0 && r.rightMax <= RIGHT_MAX_MM, `the right hand was up to ${r.rightMax}mm off the grip (at most ${RIGHT_MAX_MM})`);
    for (const [g, p, mm] of r.steep) C.ok(mm >= 0 && mm <= 45, `${g}: looking ${p < 0 ? 'down' : 'up'} ${Math.abs(Math.round(p * 57.3))} degrees, the left hand was ${mm}mm off it (at most 45: tphold.js steep)`);
    C.ok(r.turn <= TURN_MAX_DEG, `turning, the gun pointed ${r.turn} degrees off the chest's way (at most ${TURN_MAX_DEG}: tphold.js holdAim turns the chest with the aim)`);
    C.ok(r.held === 0, `put away, the hands stayed on the hidden gun for ${r.held} more frames (tphold.js holdPlace)`);
    const J = r.J; console.log(`  jumps: emote in: hand ${J.emIn}mm, chest ${J.emInDeg} deg a frame; out to the gun: hand ${J.emOut}mm (left ${J.emOutL}), chest ${J.emOutDeg} deg; up off the floor to the gun: hand ${J.up}mm (left ${J.upL}); knocked ${J.landedCm}cm, slid ${J.slidCm}cm getting up, back in ${J.backS}s`);
    C.ok(J.emIn < 100 && J.emInDeg < 8, `an emote starting threw the hand ${J.emIn}mm and the chest ${J.emInDeg} degrees in a frame (at most 100mm, 8: tphold.js holdLetGo)`);
    C.ok(J.emOutL < 30 && J.upL < 30, `the left hand jumped ${J.emOutL}mm in a frame on its way back to the gun after an emote, ${J.upL}mm after being knocked over (at most 30: js/armpath.js keepOut, going)`);
    C.ok(J.emOut < 30 && J.emOutDeg < 8, `back to the gun after an emote, the hand jumped ${J.emOut}mm and the chest ${J.emOutDeg} degrees in a frame (at most 30mm, 8: tphold.js holdAim, the draw)`);
    C.ok(J.up < 30, `up off the floor to the gun, the hand jumped ${J.up}mm in a frame (at most 30: tphold.js holdPlace's draw)`);
    C.ok(J.landedCm > 20 && J.landedCm < 800 && J.slidCm < 5 && J.backS < 6, `knocked ${J.landedCm}cm from the bot (a punch: never 8m+, it was fired 36m off the garden's wall planes before 2.31.428: ragdoll.js intoRoom), getting up the body slid ${J.slidCm}cm across the floor (it gets up where it landed, then walks back, in ${J.backS}s: main.js SquadPuppet upHold)`);
    console.log(`  plant: a part's move changed ${J.plant}mm in a frame at most (${J.plantAt}), the feet moved ${J.plantFeet}mm in a frame at most`);
    C.ok(J.plant < PLANT_POP, `down to plant and up again to the gun, the ${J.plantAt} was thrown ${J.plant}mm a frame, a frame (at most ${PLANT_POP}: snd.js, sndguns.js, main.js reachArm, gait.js)`);
    C.ok(J.sweep < 5, `a step on the spot turned ${J.sweep} degrees round in the air when where it lands moved (gait.js swingAng)`);
    C.ok(J.plantFeet < PLANT_FEET_MM, `down to plant and up again, a foot on the floor slid ${J.plantFeet}mm in a frame (at most ${PLANT_FEET_MM}: gait.js, the hips back)`);
    C.ok(J.plantDown > 120, `down to plant and up again, the feet were hardly on the floor (${J.plantDown} of 260 frames)`);
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
