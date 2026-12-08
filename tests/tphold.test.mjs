// THIRD-PERSON HOLDS: SOMEONE ELSE'S GUN IS PART OF THEIR BODY (js/tphold.js, main.js SquadPuppet, sndguns.js othersGuns,
// 2.31.348). Before, their gun was placed from their head and look, and the body turned after it on a spring and bobbed
// and twisted with its stride: the gun slid about against the chest every frame (9mm at the 90th percentile walking, 17mm
// at worst), it swung round half a turn ahead of the body (the arms dragged across the chest), and the left hand stopped
// 10-13cm short of the front of the gun. Here: one S&D bot in the garden on a script (its AI held), at 60fps: a walk, a
// half turn on the spot, a sprint. Every frame: the gun against the chest, the left palm against its place on the gun, the
// gun's way against the chest's.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const WALK_P90_MM = 3, LEFT_MED_MM = 15, TURN_MAX_DEG = 55, RIGHT_MAX_MM = 30;

export default async function () {
  const C = checker('tphold');
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'garden', mode: 'snd' });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const s = RS.director.snd, T = RS.THREE; s.startT = 0;
      for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } }
      for (let k = 0; k < 160; k++) { const all = [...s.puppets.values()]; if (all.length && all.every(a => a.c.rag.mesh && a.c.rag.bones)) break; await new Promise(res => setTimeout(res, 250)); RS.sim(1 / 60, 1 / 60); }
      s.botsFrozen = true;
      const id = [...s.puppets.keys()][0], av = s.puppets.get(id), rag = av.c.rag, f = s.F.get(id), bot = s.bots.get(id);
      f.gun = bot.gun = 'beans'; f.hp = 1e9; f.alive = bot.alive = true;
      let k0 = 0; for (const [oid, ob] of s.bots) if (oid !== id) { ob.x = 200 + (k0++) * 3; ob.z = 200; }
      const x0 = bot.x, z0 = bot.z;
      // 0-0.3s still, to 1.5s a walk, 1.5-1.8s a half turn, still to 2.4s, then a sprint (no shots) to 4.4s
      const prog = (t) => t < 1.5 ? { x: x0, z: z0 - 1.4 * Math.max(0, t - 0.3), yaw: 0, shot: true }
        : t < 2.4 ? { x: x0, z: z0 - 1.68, yaw: Math.PI * Math.min(1, (t - 1.5) / 0.3), shot: true }
        : { x: x0, z: z0 - 1.68 + 4.6 * (t - 2.4), yaw: Math.PI, shot: false };
      const orig = s.puppetsUpdate.bind(s); let tt = 0;
      s.puppetsUpdate = (dt) => { const c = prog(tt); bot.x = c.x; bot.z = c.z; bot.yaw = c.yaw; bot.pitch = 0; if (c.shot) f.shotT = s.clock; else if (tt < 2.45) f.shotT = -99; orig(dt); };
      av.first = true; for (let i = 0; i < 30; i++) RS.sim(1 / 60, 1 / 60);
      const bone = (n) => rag.bones[rag.list.indexOf(rag.parts[n])];
      const ptOf = (n, pt) => { const bn = bone(n); return pt.clone().sub(rag.parts[n].def.center).applyQuaternion(bn.quaternion).add(bn.position); };
      const palm = (S) => { const d = rag.parts['lArm' + S].def, kH = rag.height / 1.68, len = d.a.distanceTo(d.b), L2 = Math.max(0.12, len - 0.085 * kH); return ptOf('lArm' + S, d.b.clone().sub(d.a).multiplyScalar(L2 / len).add(d.a)); };
      const out = { walk: [], left: [], right: [], turn: 0, sprint: 0, frames: 0 }; let prev = null;
      for (let fi = 0; fi < 264; fi++) {
        RS.sim(1 / 60, 1 / 60); tt += 1 / 60; const gm = s.rGuns.get(id); if (!gm || !gm.visible) { prev = null; continue; } out.frames++;
        gm.updateMatrixWorld(true); const cb = bone('chest'), CI = new T.Matrix4().compose(cb.position, cb.quaternion, new T.Vector3(1, 1, 1)).invert();
        const rel = CI.multiply(gm.matrixWorld), gp = new T.Vector3().setFromMatrixPosition(rel);
        if (tt > 0.6 && tt < 1.5 && prev) out.walk.push(gp.distanceTo(prev) * 1000); prev = gp;
        if (av.gunHold && tt > 0.6 && tt < 1.5) { if (av.gunHold.L) out.left.push(palm('L').distanceTo(av.gunHold.L) * 1000); const gn = gm.getObjectByName('grip_R'); out.right.push(palm('R').distanceTo(gn ? gn.getWorldPosition(new T.Vector3()) : gm.localToWorld(new T.Vector3(0, -0.03, 0.02))) * 1000); }
        // the gun's way against the chest's (the shoulders' line turned a quarter), flat
        const sL = ptOf('uArmL', rag.parts.uArmL.def.a), sR = ptOf('uArmR', rag.parts.uArmR.def.a), cf = sL.sub(sR).cross(new T.Vector3(0, 1, 0)).setY(0).normalize();
        const gf = new T.Vector3(0, 0, -1).transformDirection(gm.matrixWorld).setY(0).normalize(), deg = Math.acos(Math.max(-1, Math.min(1, cf.dot(gf)))) * 57.3;
        if (tt >= 1.5 && tt < 2.4) out.turn = Math.max(out.turn, deg); if (tt > 3.2) out.sprint = Math.max(out.sprint, deg);
      }
      // put away (planting: the gun hidden): the arms let go at once, not a fifth of a second later on a gun nobody sees
      f.acting = true; let held = 0; for (let i = 0; i < 4; i++) { RS.sim(1 / 60, 1 / 60); if (i >= 1 && av.holdIK) held++; } f.acting = false;      // (holdIK: main.js, the arms on the held gun this frame)
      s.puppetsUpdate = orig;
      const q = (a, k) => { if (!a.length) return -1; const v = a.slice().sort((x, y) => x - y); return +v[Math.min(v.length - 1, Math.floor(v.length * k))].toFixed(1); };
      return { char: av.p.char, frames: out.frames, walkP90: q(out.walk, 0.9), walkMax: q(out.walk, 1), leftMed: q(out.left, 0.5), rightMax: q(out.right, 1), turn: +out.turn.toFixed(1), sprint: +out.sprint.toFixed(1), held };
    });
    console.log(`  ${r.char}: gun vs chest walking p90 ${r.walkP90}mm (max ${r.walkMax}), left palm off its place median ${r.leftMed}mm, right palm worst ${r.rightMax}mm, gun vs chest turning worst ${r.turn} deg, sprinting ${r.sprint} deg`);
    C.ok(r.frames > 200, `the gun was shown for only ${r.frames} frames`);
    C.ok(r.walkP90 >= 0 && r.walkP90 <= WALK_P90_MM, `walking, the gun moved ${r.walkP90}mm a frame against the chest (90th percentile; at most ${WALK_P90_MM}: tphold.js holdPlace)`);
    C.ok(r.leftMed >= 0 && r.leftMed <= LEFT_MED_MM, `the left hand was ${r.leftMed}mm off the gun's front (median; at most ${LEFT_MED_MM})`);
    C.ok(r.rightMax >= 0 && r.rightMax <= RIGHT_MAX_MM, `the right hand was up to ${r.rightMax}mm off the grip (at most ${RIGHT_MAX_MM})`);
    C.ok(r.turn <= TURN_MAX_DEG, `turning, the gun pointed ${r.turn} degrees off the chest's way (at most ${TURN_MAX_DEG}: tphold.js holdAim turns the chest with the aim)`);
    C.ok(r.held === 0, `put away, the hands stayed on the hidden gun for ${r.held} more frames (tphold.js holdPlace)`);
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
