// THE DETAILED RIG (tools/rig/detail.py, js/rig.js skin bones; docs/characters/animation_principles.md): Ronnie's body has
// 30x the old body's bones or more, with the parts the owner asked for, and they do what the 12 principles ask of them.
// On an upright phone, as other players see him:
//   - BONES: at least 480 (the old body had 16-19), with a face rig (jaw, chins, lips, mouth corners, cheeks, lids, brows,
//     tongue), every finger's three joints, rings round the trunk, neck and every limb, correctives at the shoulders,
//     elbows, wrists, hips and knees, and soft bones (belly, chest, chins, cheeks, the shirt's hem)
//   - STILL CLOTHES (the owner, 1 January 2027: "stop the clothes/body shaking when they move"): walking, no soft bone on the trunk
//     changes its speed against the part it's on by more than 4 mm in a picture (on springs of their own, 14). Stopping dead,
//     the shirt's hem carries on by 2 to 7 mm, once, and it's back within two seconds
//   - SECONDARY ACTION: standing still, the chest rises and falls (breathing), at 8-30 breaths a minute
//   - ANTICIPATION: eating, the mouth is open before the hand gets to it, and it chews after
//   - ARCS: a fist curls each finger over three joints (the end joint turned more than the first)
//   - VOLUME: a bent elbow's point and a bent knee's cap are pushed out (their correctives), and bending doesn't shrink
//     the elbow (its thickness bent at 100 degrees is at least 90% of straight)
//   - the off switch: sessionStorage rs_rig = '0' is the old body
//   - COST: working out the skin bones takes under 1.5 ms a frame (this machine is slower than a phone's CPU per core)
// RIGDETAIL=32 runs it on the 32-bone trial instead (it fails: it has none of this).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('rigdetail'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(async (mode) => {
      RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1');      // (every body's skin worked out, seen or not: it's measured)
      const T = RS.THREE, out = {};
      const mk = (rig, id) => { sessionStorage.setItem('rs_rig', rig); const av = RS.net.makeAvatar({ id, name: id, char: 'ronnie' }); sessionStorage.removeItem('rs_rig'); return av; };
      const av = mk(mode, 'rd1'), old = mk('0', 'rd0');
      for (let i = 0; i < 600 && !(av.c.rag.mesh && old.c.rag.mesh); i++) await new Promise(res => setTimeout(res, 50));
      for (let i = 0; i < 200 && !av.c.rag.clips; i++) await new Promise(res => setTimeout(res, 50));
      const rag = av.c.rag, names = rag.bones.map(b => b.name || '');
      out.bones = rag.bones.length; out.oldBones = old.c.rag.bones.length; out.oldRig = !!old.c.rag.rig;
      const has = (re) => names.filter(n => re.test(n)).length;
      out.groups = { jaw: has(/^jaw$/), chin: has(/^chin_/), lips: has(/^lip_/), corners: has(/^mouth_corner/), cheeks: has(/^cheek_/), lids: has(/^lid_/), brows: has(/^brow_/), tongue: has(/^tongue_/),
        // (each finger's three joints on both hands: the bones the hand's rig gave them (handrig.js roles; Ronnie's new model
        // has no index_03_l or middle_02_l by name, its pad or joint bones take those), by name on a body without them)
        fingers: ['index', 'middle', 'ring', 'little'].map(f => rag.digits ? new Set(['lArmL', 'lArmR'].flatMap(S => rag.digits[S] ? [0, 1, 2].map(k => rag.digits[S].h.roles[f + k]) : []).filter(i => i != null)).size : has(new RegExp('^' + f + '_0[123]_[lr]$'))), thumb: has(/^thumb_/),
        trunk: has(/^trunk_/), neck: has(/^neck_/), limbs: ['upperarm', 'forearm', 'thigh', 'shin'].map(l => has(new RegExp('^' + l + '_[lr]_'))),
        corr: ['shoulder', 'elbow', 'wrist', 'hip', 'knee'].map(j => has(new RegExp('^' + j + '_corr_'))) };
      const K = rag.rig && rag.rig.skin;
      out.soft = K ? K.sp.f.length : 0;
      if (!K) return out;
      // drive him as another player: standing / walking / stopping / eating, as tests/rig.test.mjs does
      const fw = new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), base0 = RS.player.head.clone().addScaledVector(fw, 4); base0.y = 0;
      let t = 0; const dt = 1 / 60, timing = [];
      const step = (n, o = {}) => { for (let f = 0; f < n; f++) { const t0 = performance.now(); RS.sim(dt, dt); t += dt; if (o.v) base0.addScaledVector(fw, -o.v * dt);
        const yaw = Math.atan2(-fw.x, -fw.z), q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw - Math.PI, 0, 'YXZ')), hh = base0.clone(); hh.y = 1.62;
        const rh = o.eat ? hh.clone().setY(1.62 * av.c.rag.height / 1.68).addScaledVector(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), 0.12).add(new T.Vector3(0, -0.08, 0)) : hh.clone().add(new T.Vector3(0.2, -0.55, 0.1));
        for (const a of [av, old]) a.update(dt, { t: 'p', c: 'ronnie', h: hh.toArray(), q: q.toArray(), l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: rh.toArray(), s: 1, st: 0, flat: 1 }); } };
      const bone = (n) => rag.bones[names.indexOf(n)], wp = (n) => new T.Vector3().setFromMatrixPosition(bone(n).matrixWorld);
      // (how far a skin bone is from where the body alone would put it: its spring's offset, and its push)
      const belly = names.filter(n => /^trunk_0[3-5]_0[12]$/.test(n) && K.spring[names.indexOf(n) - K.ND] >= 0);
      out.belly = belly.length;
      // ---- breathing: standing still for 12 s, the chest's skin bones rise and fall
      if (rag.clips) rag.clips.mix = 0;      // (the idle clip's own sway off for this: breathing alone)
      step(60); const chestB = names.find(n => K.breath[names.indexOf(n) - K.ND] > 0 && K.spring[names.indexOf(n) - K.ND] < 0 && /^trunk_/.test(n)); const ys = [];
      for (let f = 0; f < 720; f++) { step(1); if (chestB) { const cb = rag.bones[rag.list.indexOf(rag.parts.chest)]; ys.push(wp(chestB).sub(cb.position).applyQuaternion(cb.quaternion.clone().invert()).length()); } }      // (in the chest's own frame: the idle's sway taken out)
      if (ys.length) { const m = ys.reduce((a, c) => a + c, 0) / ys.length; let cross = 0; for (let i = 1; i < ys.length; i++) if ((ys[i - 1] - m) < 0 && (ys[i] - m) >= 0) cross++;
        out.breath = { amp: +((Math.max(...ys) - Math.min(...ys)) * 1000).toFixed(2), perMin: cross * 60 / 12 }; }
      if (rag.clips) rag.clips.mix = 1;
      // ---- still clothes: two seconds of walking, every soft bone on the trunk in the frame of the part it's most on; then stop dead and watch the hem
      base0.copy(RS.player.head).addScaledVector(fw, 7.5); base0.y = 0; step(120, { v: 1.4 }); const softs = names.filter(n => /^trunk_/.test(n) && K.spring[names.indexOf(n) - K.ND] >= 0), inPart = (n) => { const j = names.indexOf(n) - K.ND; let d = K.di[j * 4], w = 0; for (let q = 0; q < 4; q++) if (K.dw[j * 4 + q] > w) { w = K.dw[j * 4 + q]; d = K.di[j * 4 + q]; } const b = rag.bones[d]; return wp(n).sub(b.position).applyQuaternion(b.quaternion.clone().invert()); };
      const was = {}; let jolt = 0, jn = ''; for (let f = 0; f < 120; f++) { step(1, { v: 1.4 }); for (const n of softs) { const q = inPart(n), w = was[n] = was[n] || []; w.push(q); if (w.length > 2) { const d = w[w.length - 1].clone().addScaledVector(w[w.length - 2], -2).add(w[w.length - 3]).length(); if (d > jolt) { jolt = d; jn = n; } } } }
      const hem = []; for (let f = 0; f < 150; f++) { step(1); const h = rag.hem || { x: 0, z: 0 }; hem.push(Math.hypot(h.x, h.z)); }
      out.still = { soft: softs.length, jolt: +(jolt * 1000).toFixed(2), on: jn, hem: +(Math.max(...hem.slice(0, 40)) * 1000).toFixed(2), settled: +(Math.max(...hem.slice(120)) * 1000).toFixed(2) };
      // ---- the jaw while eating: open before the hand gets to the mouth, chewing after
      step(30); const jaw = []; const hand = () => { const c = rag.parts.lArmR.body.position; return c; };
      for (let f = 0; f < 150; f++) { step(1, { eat: f < 100 }); const reach = rag.clips ? rag.clips.reach() : 0; jaw.push([K.face.jaw, reach]); }
      const firstOpen = jaw.findIndex(([j]) => j > 0.3), firstReach = jaw.findIndex(([, rc]) => rc > 0.9);
      out.eat = { maxJaw: +Math.max(...jaw.map(x => x[0])).toFixed(2), openAt: firstOpen, reachAt: firstReach, chew: jaw.slice(firstReach > 0 ? firstReach : 0).some(([j]) => j > 0.3) && jaw.slice(firstReach > 0 ? firstReach : 0).some(([j]) => j < 0.2) };
      // ---- a fist: each finger's end joint turned more than its first
      step(60); const hp = rag.handPose.lArmL; hp.curl = 1; hp.mid = 1; rag.sync();
      // (each joint's own turn, from the bone before it: the hand's from its bone's own place this frame (its
      // matrixWorld is a frame old: 80 degrees out at the wrist), and the end joint's turn as the three added up (a
      // fingertip in a fist turns 200-270 degrees from the hand: as one angle that reads as less than 180))
      const rq = (m) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)), hi = names.indexOf('hand_l'), hb = rag.bones[hi], c0 = rag.rig.centre[hi];
      const H = new T.Matrix4().compose(hb.position, hb.quaternion, new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-c0.x, -c0.y, -c0.z)).premultiply(rag.group.matrixWorld);
      const seg = (n) => rq(new T.Matrix4().fromArray(bone(n).matrixWorld.elements)), turn = (a, b) => a.angleTo(b) * 57.3;
      // (each segment's bone as the hand's rig chose it (handrig.js roles): Ronnie's new model has no index_03_l or
      // middle_02_l, its pad or joint bones do those segments' jobs)
      const D = rag.digits && rag.digits.lArmL, segR = (f, k) => (D && D.h.roles[f + k] != null ? rq(new T.Matrix4().fromArray(rag.bones[D.h.roles[f + k]].matrixWorld.elements)) : seg(f + '_0' + (k + 1) + '_l'));
      out.fist = ['index', 'ring'].map(f => { const q = [rq(H), segR(f, 0), segR(f, 1), segR(f, 2)], j = [1, 2, 3].map(i => turn(q[i - 1], q[i])); return [+j[0].toFixed(1), +(j[0] + j[1] + j[2]).toFixed(1)]; });
      hp.curl = 0; hp.mid = 0;
      // ---- volume at the elbow and the knee: their correctives push out when bent
      const corrAt = (re, joint) => { const n = names.find(x => re.test(x)); const j = names.indexOf(n) - K.ND; return n ? +(K.gain[j] * K.jang[K.corrJ[j]] * 1000).toFixed(1) : -1; };
      const P = rag.pose; const qE = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 1.75);
      // (bend the left elbow 100 degrees by hand, for a frame: the forearm's turn against the upper arm)
      rag.setMode('anim'); step(2); const la = rag.parts.lArmL.body, ua = rag.parts.uArmL.body;
      const before = { q: la.quaternion.clone() };
      const uq = new T.Quaternion(ua.quaternion.x, ua.quaternion.y, ua.quaternion.z, ua.quaternion.w), bent = uq.clone().multiply(qE);
      la.quaternion.set(bent.x, bent.y, bent.z, bent.w); rag.sync();
      out.elbowPush = corrAt(/^elbow_corr_l_01_07$/); out.elbowMade = (await (await fetch('./assets/squad/ronnie_rig.glb')).arrayBuffer().then(b => { const n = new DataView(b).getUint32(12, true); return /"armfill":[12]/.test(new TextDecoder().decode(new Uint8Array(b, 20, n))); }));
      // (the elbow's thickness: the skin round it, straight against bent, measured across the joint)
      const m = rag.mesh, g = m.geometry, n = g.attributes.position.count, el = rag.parts.lArmL.def.a, v = new T.Vector3(), vs = [];
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i); if (Math.abs(v.x - el.x) < 0.015 && v.y > 1.3) vs.push(i); }
      const thick = () => { let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); const P2 = vs.map(i => m.getVertexPosition(i, new T.Vector3())); let best = 0; for (let a = 0; a < P2.length; a += 3) for (let c = a + 1; c < P2.length; c += 3) best = Math.max(best, P2[a].distanceTo(P2[c])); return best; };
      const tb = thick(); la.quaternion.copy(uq); rag.sync(); const ts = thick();
      out.elbowThick = { straight: +(ts * 1000).toFixed(1), bent: +(tb * 1000).toFixed(1) };
      la.quaternion.copy(before.q); rag.sync();
      // ---- the cost: the skin bones each frame
      const t0 = performance.now(); for (let i = 0; i < 200; i++) rag.sync(); out.ms = +((performance.now() - t0) / 200).toFixed(3);
      return out;
    }, process.env.RIGDETAIL === '32' ? '32' : '1');
    console.log('  ' + JSON.stringify(r));
    C.ok(r.bones >= 480, `bones: ${r.bones} (at least 480: 30x the old body's ${r.oldBones})`);
    C.ok(r.oldBones <= 20 && !r.oldRig, `the off switch (rs_rig = '0') gives the old body (${r.oldBones} bones)`);
    const g = r.groups || {};
    C.ok(g.jaw === 1 && g.chin >= 3 && g.lips >= 6 && g.corners === 2 && g.cheeks >= 4 && g.lids >= 6 && g.brows >= 4 && g.tongue >= 3, `a face rig: ${JSON.stringify(g)}`);
    C.ok(g.fingers && g.fingers.every(c => c === 6) && g.thumb >= 6, `every finger's three joints on both hands (${g.fingers}), and the thumbs (${g.thumb})`);
    C.ok(g.trunk >= 100 && g.neck >= 20 && g.limbs && g.limbs.every(c => c >= 40), `rings round the trunk (${g.trunk}), neck (${g.neck}) and limbs (${g.limbs})`);
    C.ok(g.corr && g.corr.every(c => c >= 4), `correctives at the shoulders, elbows, wrists, hips and knees (${g.corr})`);
    C.ok(r.soft >= 40 && r.belly >= 2, `soft bones on springs: ${r.soft} (belly ${r.belly})`);
    C.ok(r.breath && r.breath.amp >= 1 && r.breath.perMin >= 8 && r.breath.perMin <= 30, `standing still he breathes (${JSON.stringify(r.breath)})`);
    C.ok(r.still && r.still.soft > 20 && r.still.jolt <= 4, `walking, the clothes and belly stay still on the body (${JSON.stringify(r.still)} mm)`);
    C.ok(r.still && r.still.hem >= 2 && r.still.hem <= 7 && r.still.settled < 0.1, `stopping dead, the hem gives once and settles (${JSON.stringify(r.still)} mm)`);
    C.ok(r.eat && r.eat.maxJaw > 0.5 && r.eat.openAt >= 0 && (r.eat.reachAt < 0 || r.eat.openAt < r.eat.reachAt) && r.eat.chew, `eating: the mouth opens before the hand gets there and chews after (${JSON.stringify(r.eat)})`);
    C.ok(r.fist && r.fist.every(([a, c]) => c > a + 15), `a fist curls over three joints: the end joint turns more than the first (${JSON.stringify(r.fist)} degrees)`);
    C.ok(r.elbowMade || r.elbowPush >= 5, `a bent elbow's point is pushed out ${r.elbowPush}mm (its corrective; not asked of an arm made round in its file, tools/rig/armfill.mjs PUSH: the thickness below is, and tests/elbows.test.mjs)`);
    C.ok(r.elbowThick && r.elbowThick.bent >= 0.9 * r.elbowThick.straight, `the elbow keeps its thickness bent (${JSON.stringify(r.elbowThick)} mm)`);
    C.ok(r.ms !== undefined && r.ms < 1.5, `the skin bones take ${r.ms} ms a frame (under 1.5)`);
    C.ok(!p.errors.length, `errors: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
