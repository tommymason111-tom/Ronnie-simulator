// WALKING UPRIGHT, FACING THE WAY THEY GO, LEGS AND FEET THE RIGHT WAY ROUND. The whole squad loose in the pub for a
// while (wandering, chasing, coming to you, turning), every frame anyone's on their feet and moving:
// - the trunk stays upright: the chest within 30 degrees of vertical (a lean into a sprint is fine; a body tipped over
//   sideways, or walking along at 45 degrees, isn't)
// - they face the way they're going: the body within 35 degrees of their path once they're properly moving, for no more
//   than a moment (a third of a second: coming round a corner, a shove, a sudden new direction); being shoved about stood still isn't walking
// - each foot points the way the body faces (within 65 degrees), and each knee bends forwards only (never more than
//   12 degrees the wrong way past the leg's own straight shape)
// The worst moment of each is reported with who and what they were doing. STRICT=0 just reports.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('walkupright'), b = await launch();
  try {
    const p = await newPage(b, { width: 640, height: 400 });
    await startGame(p, { place: process.env.PLACE || 'pub', mode: 'everyone' });
    const r = await p.evaluate(async (SECS) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE;
      const cast = RS.cast.filter(c => c.rag && c.rag.parts && c.rag.parts.chest && c.rag.bones);
      const bone = (rg, name) => rg.bones[rg.list.indexOf(rg.parts[name])];
      const ptOf = (rg, name, pt) => { const bn = bone(rg, name); return pt.clone().sub(rg.parts[name].def.center).applyQuaternion(bn.quaternion).add(bn.position); };
      const up = new T.Vector3(0, 1, 0), out = { frames: 0, moving: 0, worst: {} }, prev = new Map();
      const note = (key, val, info) => { const w = out.worst[key]; if (!w || val > w.val) out.worst[key] = { val: +val.toFixed(1), ...info }; (out.cnt = out.cnt || {})[key] = (out.cnt[key] || 0) + 1; };
      const LIM = { tilt: 30, crab: 35, foot: 65, knee: 0 };
      const dt = 1 / 30;
      for (let f = 0; f < SECS * 30; f++) {
        // (keep them busy: every few seconds someone's sent somewhere new, the way the director does)
        if (f % 90 === 0) for (const c of cast) if (!c.down && c.state !== 'act' && c.goTo && Math.random() < 0.5) { const nav = c.room.nav, x = c.pos.x + (Math.random() - 0.5) * 8, z = c.pos.z + (Math.random() - 0.5) * 8, k = nav ? nav.nearestFree(x, z) : -1, q = k >= 0 ? nav.center(k) : null; if (q) c.goTo(q.x, q.y, 0.6 + Math.random() * 1.6); }      // (somewhere they can stand)
        RS.sim(dt, dt); out.frames++;
        for (const c of cast) {
          const rg = c.rag; if (rg.mode === 'ragdoll' || c.down || !rg.mesh) { prev.delete(c); continue; }
          const pv = new T.Vector3(rg.root.x, 0, rg.root.z), pp = prev.get(c); prev.set(c, pv.clone()); if (!pp) continue;      // (where the body is going: its root, not the hips' sway)
          const vx = (pv.x - pp.x) / dt, vz = (pv.z - pp.z) / dt, sp = Math.hypot(vx, vz);
          const info = { who: c.id, state: c.state, sp: +sp.toFixed(2), f };
          // the trunk: the chest's own up (its bone's axis from its bottom to its top) against vertical
          const ch = rg.parts.chest.def, a = ptOf(rg, 'chest', ch.a), bt = ptOf(rg, 'chest', ch.b), tilt = bt.sub(a).normalize().angleTo(up) * 180 / Math.PI;
          if (sp < 0.5) continue;
          if (tilt > LIM.tilt && sp < 8) note('tilt', tilt, info);      // (on the move: an emote's bow or a dive isn't walking)
          out.moving++;
          const facing = Math.atan2(vx, vz), crab = Math.abs(Math.atan2(Math.sin(facing - rg.yaw), Math.cos(facing - rg.yaw))) * 180 / Math.PI;
          let near = 9; for (const o of cast) if (o !== c && o.rag) near = Math.min(near, Math.hypot(o.rag.root.x - rg.root.x, o.rag.root.z - rg.root.z));      // (bumping into someone: jostled, not walking crooked)
          const run_ = (c._crabRun = crab > LIM.crab && crab < 145 && sp < 8 && c.state !== 'idle' && near > 0.65 ? (c._crabRun || 0) + 1 : 0); if (run_ >= 10) { note('crab', crab, info); const mv = rg.moveVel, mvs = Math.hypot(mv.x, mv.z), mvA = mvs > 0.05 ? Math.abs(Math.atan2(Math.sin(Math.atan2(mv.x, mv.z) - rg.yaw), Math.cos(Math.atan2(mv.x, mv.z) - rg.yaw))) * 180 / Math.PI : -1;
            const key = c.state + (mvs < 0.05 ? ':noMove' : mvA > LIM.crab ? ':moveVelOff' : ':pushed') + ':' + (sp < 0.8 ? 'slow' : 'fast'); (out.crabWhy = out.crabWhy || {})[key] = (out.crabWhy[key] || 0) + 1; }      // (walking backwards on purpose, ~180, isn't crabbing; a teleport isn't walking)
          const g = c.gait; if (!g || !g.feet) continue;
          for (let i = 0; i < 2; i++) { const S = 'LR'[i], ft = g.feet[i];
            const fd = Math.abs(Math.atan2(Math.sin(ft.fyaw - rg.yaw), Math.cos(ft.fyaw - rg.yaw))) * 180 / Math.PI; if (fd > LIM.foot && sp < 8) note('foot', fd, { ...info, side: S });
            // the knee: how far it's bent, round the leg's own side-to-side axis (the way the foot points): a knee bends one
            // way only, so the shin swung forwards of the thigh past the leg's own straight shape (the scan's) is the wrong way
            const u = rg.parts['uLeg' + S], L = rg.parts['lLeg' + S], th = u.def.dir.clone().applyQuaternion(bone(rg, 'uLeg' + S).quaternion), sh = L.def.dir.clone().applyQuaternion(bone(rg, 'lLeg' + S).quaternion);
            const Rt = new T.Vector3(Math.cos(ft.fyaw), 0, -Math.sin(ft.fyaw)), flex = Math.atan2(th.clone().cross(sh).dot(Rt), th.dot(sh)) * 180 / Math.PI;
            const fb = Math.atan2(u.def.dir.clone().cross(L.def.dir).x, u.def.dir.dot(L.def.dir)) * 180 / Math.PI, bend = flex - fb;
            if (bend < -12 && sp < 8) { note('knee', -bend, { ...info, side: S, stance: ft.stance }); const kk = c.id + (ft.stance ? ':stance' : ':swing'); (out.kneeWho = out.kneeWho || {})[kk] = (out.kneeWho[kk] || 0) + 1; } }
        }
      }
      return out;
    }, Number(process.env.SECS || 60));
    console.log('  ' + JSON.stringify(r));
    const strict = process.env.STRICT !== '0';
    if (strict) for (const [k, w] of Object.entries(r.worst)) C.ok(false, `${k}: ${w.val} (${k === 'knee' ? 'degrees bent the wrong way' : 'degrees'}) on ${w.who} (${w.state}, ${w.sp} m/s, frame ${w.f}${w.side ? ', ' + w.side + ' leg' : ''}), ${r.cnt[k]} frames`);
    C.ok(r.moving > 300, `hardly anyone moved (${r.moving} body-frames moving)`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
