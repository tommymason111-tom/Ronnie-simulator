// ANATOMY OF THE ARMS AND LEGS (the owner, 2026-12-07: Connor's forearms "curve like a rubber tube, sagging between the elbow and
// the wrist", holding a pint, stood and walking). Every rigged body in the squad (and Ronnie), a pint in its right hand,
// on the test grid on an upright phone, on a fake clock: stood, setting off, walking, running, stopping, turning on the
// spot. Every other frame, the skin as it's drawn (js/rig.js skin bones, read point by point):
//   - THE LIMBS ARE STRAIGHT: each forearm, upper arm, shin and thigh, the skin's middle between its joints (its centre
//     in five slices across it, clear of the joints' own bands) bends no more than its LIMIT (degrees) more than it does
//     in the model, and sags off the line from its first slice to its last by no more than its LIMIT (mm) more (js/rig.js
//     limbRigid: up to 2.31.276 a forearm's skin was a third upper arm and its far half up to two thirds hand, so a bent
//     elbow or wrist bowed it; up to 2.31.279 a thigh's middle went with the hips)
//   - THE LIMBS KEEP THEIR LENGTH: that same stretch of skin, first slice to last along its bone, within its LIMIT of the
//     model's
//   - THE BONES KEEP THEIR LENGTH AND STAY JOINED: shoulder, elbow, wrist, hip, knee and ankle, where the bone on either
//     side of the joint puts it, within MAX_GAP mm of each other (a part off its neighbour is a stretched limb)
//   - THE ELBOWS AND KNEES bend the right way and within what a person's do (0-150 degrees; a knee never backwards)
//   - THE WRIST bends no more than MAX_WRIST degrees off the forearm's line (js/grips.js holds the thing upright by
//     rolling the forearm first)
//   - THE PINT stays in the hand (its hold point within MAX_OFF of where the hand puts it, frame to frame) and upright;
//     walking, it moves against the chest by no more than MAX_DRIFT (carried, not swung: js/gait.js carry. Carried it moves
//     4-9cm; left to swing with the walk, 24-32cm)
// FA_WHO=connor,aidan for some; FA_SHOT=<dir> saves each one's close-ups (stood and walking).
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// (the forearm and shin: a bone's length of skin, straight; the upper arm and thigh: muscle (the biceps, the thigh's) and
// the shoulder's and hip's flesh and cloth at their tops, so a little more give, still far short of a rubber limb (before
// js/rig.js limbRigid's thighs a thigh's middle sagged 13-35mm, an upper arm's stretched 14-18%))
const LIMIT = { forearm: [6, 3, 0.05], shin: [6, 3, 0.05], 'upper arm': [12, 6, 0.12], thigh: [12, 7, 0.12] };      // (a thigh's twice a forearm's thickness and nearly twice its length: 7mm on 42cm)
// (known, and why: Lewis's model has its elbows bent square, so the skin in the crook is half forearm and the inside of
// his upper arm is drawn along as his arms straighten: it wants his model rigged again with straighter arms (tools/rig))
const KNOWN = { 'lewis upper arm': 'model rigged with its elbows bent square (tools/rig: rig it again with straighter arms)' };
const MAX_GAP = 6, MAX_WRIST = 72, MAX_DRIFT = 0.12, MAX_OFF = 0.004, MAX_TILT = 0.06;
const SQUAD_SRC = fs.readFileSync(new URL('../js/squad.js', import.meta.url), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC));
const WHO = process.env.FA_WHO ? process.env.FA_WHO.split(',') : ['connor', ...RIGGED.filter(w => w !== 'connor')];

export default async function () {
  const C = checker('forearm'), b = await launch(), SHOT = process.env.FA_SHOT;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    // (THE SPARE HAND: drawn from any camera but your own eyes (developer mode's MODELS camera), your own first-person hand,
    // 40cm in front of your eyes, mustn't be in the shot: it floated over Connor's pint in the owner's (main.js fpHide))
    const fp = await p.evaluate(async () => { const g = RS.player.flatGrip, seen = { own: [], dev: [] }, r0 = RS.renderer.render;
      let at = 'own'; RS.renderer.render = function (sc, cam) { seen[at].push(g.visible && g.parent === RS.player.camera); return r0.call(this, sc, cam); };
      const fr = (n) => new Promise(res => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); });
      try { await fr(6); const cam = new RS.THREE.PerspectiveCamera(50, 390 / 844, 0.05, 200); cam.position.set(0, 1.6, 3); window.__devCam = () => cam; at = 'dev'; await fr(6); }
      finally { window.__devCam = null; RS.renderer.render = r0; }
      return { own: seen.own.some(Boolean), dev: seen.dev.filter(Boolean).length, n: seen.dev.length }; });
    C.ok(fp.own, `your own first-person hand isn't drawn from your own eyes (${JSON.stringify(fp)})`);
    C.ok(fp.n > 0 && fp.dev === 0, `your own first-person hand is drawn in a shot from another camera (developer mode MODELS: a spare hand floating over whoever's in front of you, main.js fpHide) ${JSON.stringify(fp)}`);
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); });      // (every body's skin worked out as it's synced: it's measured)
    for (const who of WHO) {
      const r = await p.evaluate(async ([who, SHOT]) => {
        const T = RS.THREE, { SquadMember } = await import('./js/squad.js'), { Item } = await import('./js/foods.js'), { holdItem } = await import('./js/grips.js');
        let c = RS.cast.find(x => x.id === who);
        if (!c) { c = new SquadMember(RS.scene, RS.room, RS.physics, who, [0, 0, 0], RS.director); RS.cast.push(c); }
        for (let i = 0; i < 600 && !(c.rag.rig && c.rag.rig.skin && c.rag.digits); i++) { await new Promise(res => setTimeout(res, 50)); RS.sim(1 / 30); }
        const rag = c.rag, k = rag.rig && rag.rig.skin; if (!k) return { err: 'no detailed rig' };
        for (const o of RS.cast) if (o !== c && o.rag) { o.active = false; o.rag.placeAt(40, 40, 0); }
        rag.keepNear = true; rag.placeAt(0, -3, 0); c.active = true;
        // a pint in the right hand: their own (Connor's, Aidan's) or one given them (kept in it every frame)
        let pint = null, prop0 = null; const own = () => rag.holds && rag.holds.lArmR && !rag.holds.lArmR.out && rag.holds.lArmR.type === 'pint';
        const hold = () => { if (pint) holdItem(rag, 'lArmR', pint.obj, 'pint'); };
        let v = 0, turn = 0; c.state = 'act'; c.actUpdate = (dt) => { rag.moveVel.set(Math.sin(rag.yaw) * v, 0, Math.cos(rag.yaw) * v); if (turn) rag.yaw += turn * dt; c.walkPose(dt, v); };
        const step = (dt) => { RS.player.rig.position.set(rag.root.x + 3, 0, rag.root.z); RS.sim(dt, dt); hold(); };
        for (let i = 0; i < 30; i++) step(1 / 30);
        if (!own()) { pint = new Item('pint'); RS.scene.add(pint.obj); if (c.prop) { c.prop.visible = false; prop0 = c.prop; c.prop = null; } hold(); }
        for (let i = 0; i < 30; i++) step(1 / 30);
        const H = rag.holds && rag.holds.lArmR; if (!H || !H.bake) return { err: 'not holding a pint in the right hand' };
        // ---- the points: each forearm's skin (bind pose), in five slices across it between the elbow and the wrist, from
        // the arm's own skin bones (never the trunk's or a thigh's alongside it)
        const m = rag.mesh, g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, names = rag.bones.map(bn => bn.name || ''), ND = k.ND;
        // (each limb between its joints: the forearm (elbow to wrist), the upper arm (shoulder to elbow), the shin (knee to
        // ankle) and the thigh (hip to knee), each side: its bone, the skin bones that are its own, the bones that drive it
        // and how thick it is). The upper arm and thigh from where they're their own (js/rig.js SHO_A/HIP_A: the top of
        // each blends into the shoulder or the hip, muscle that moves both ways, or a fall tore it)
        const LIMBS = [];
        for (const S of ['L', 'R']) { const s = S.toLowerCase(), D = (n) => rag.parts[n + S].def, ank = rag.footAxes && rag.footAxes['lLeg' + S] ? rag.footAxes['lLeg' + S].ankle : D('lLeg').b;
          LIMBS.push({ key: 'forearm', S, part: 'lArm' + S, a: D('lArm').a, b: rag.handAxes['lArm' + S].wrist, re: `^(forearm|elbow_corr|wrist_corr)_${s}_`, own: ['upperarm', 'forearm', 'forearm_twist', 'hand'], T5: [0.25, 0.39, 0.52, 0.66, 0.8], rad: 0.1 },
            { key: 'upper arm', S, part: 'uArm' + S, a: D('uArm').a, b: D('lArm').a, re: `^upperarm_${s}_`, own: ['clavicle', 'upperarm', 'upperarm_twist', 'forearm', 'forearm_twist'], T5: [0.4, 0.48, 0.56, 0.63, 0.7], rad: 0.1, next: [D('lArm').a, rag.handAxes['lArm' + S].wrist] },
            { key: 'shin', S, part: 'lLeg' + S, a: D('lLeg').a, b: ank, re: `^(shin|knee_corr)_${s}_`, own: ['thigh', 'thigh_twist', 'shin', 'foot'], T5: [0.25, 0.38, 0.5, 0.62, 0.75], rad: 0.12 },
            { key: 'thigh', S, part: 'uLeg' + S, a: D('uLeg').a, b: D('lLeg').a, re: `^thigh_${s}_`, own: ['hips', 'thigh', 'thigh_twist', 'shin'], T5: [0.55, 0.62, 0.69, 0.76, 0.83], rad: 0.16, next: [D('lLeg').a, ank] }); }
        const top = (v) => { let bi = -1, bw = 0; for (let q = 0; q < 4; q++) if (SW.getComponent(v, q) > bw) { bw = SW.getComponent(v, q); bi = SI.getComponent(v, q); } if (bi < ND) return bi; const j = bi - ND; let di = -1, dw = 0; for (let q = 0; q < 4; q++) if (k.dw[j * 4 + q] > dw) { dw = k.dw[j * 4 + q]; di = k.di[j * 4 + q]; } return di; };
        const arms = LIMBS.map(A => { const el = A.a.clone(), wr = A.b.clone(), dir = wr.clone().sub(el), L = dir.length(); dir.normalize(); const s = A.S.toLowerCase();
          const own = new Set(A.own.map(n => names.indexOf(n === 'hips' ? n : n + '_' + s)));
          // (the limb's own skin: its points on its own skin bones (its rings and its joints' correctives), on bones driven by this limb)
          const reB = new RegExp(A.re), mine = (v) => { let bi = -1, bw = 0; for (let q = 0; q < 4; q++) if (SW.getComponent(v, q) > bw) { bw = SW.getComponent(v, q); bi = SI.getComponent(v, q); } return reB.test(names[bi] || '') && own.has(top(v)); };
          // (five cuts across it: where each of the skin's triangles crosses the plane there, as points on its edges (the
          // same points of the skin however it's posed), each piece of the cut weighted by its length: the cut's middle)
          // (and within its thickness of its line (js/rig.js limbRigid's ARM_R for an arm): never a web of skin off it to the side)
          const pa = new T.Vector3(), pb = new T.Vector3(), near = (v) => { pa.fromBufferAttribute(P, v); const p0 = pa.clone(); pa.sub(el); const t = Math.min(L, Math.max(0, pa.dot(dir))), r = pa.addScaledVector(dir, -pa.dot(dir)).length(); if (r >= A.rad) return false;
            // (a point nearer the limb after it isn't this one's: a model with its elbows bent has the forearm's skin in the crook, across the upper arm's line)
            if (A.next) { const nd = A.next[1].clone().sub(A.next[0]), nl = nd.length(); nd.normalize(); const q = p0.clone().sub(A.next[0]), tn = Math.min(nl, Math.max(0, q.dot(nd))); if (q.distanceTo(nd.multiplyScalar(tn)) < p0.distanceTo(el.clone().addScaledVector(dir, t))) return false; }
            return true; };
          const T5 = A.T5, sl = T5.map(() => []), ix = g.index.array;
          T5.forEach((t0, n) => { const o = el.clone().addScaledVector(dir, t0 * L);
            for (let f = 0; f < ix.length; f += 3) { if (![0, 1, 2].every(e => mine(ix[f + e]) && near(ix[f + e]))) continue; const cut = [];
              for (let e = 0; e < 3; e++) { const i0 = ix[f + e], i1 = ix[f + (e + 1) % 3]; pa.fromBufferAttribute(P, i0); pb.fromBufferAttribute(P, i1); const da = pa.clone().sub(o).dot(dir), db = pb.clone().sub(o).dot(dir);
                if ((da > 0) === (db > 0)) continue; cut.push([i0, i1, da / (da - db), pa.clone().lerp(pb, da / (da - db))]); }
              if (cut.length !== 2 || cut[0][3].clone().add(cut[1][3]).multiplyScalar(0.5).distanceTo(o) > A.rad * 1.2) continue; sl[n].push([cut[0].slice(0, 3), cut[1].slice(0, 3), cut[0][3].distanceTo(cut[1][3]), 0, cut[0][3].clone().add(cut[1][3]).multiplyScalar(0.5)]); }
            // (just the ring round the limb: a scan's arm joined to its side by a web of skin (Harry's) has that cut off)
            for (let it = 0; it < 3; it++) { const c0 = new T.Vector3(); let w0 = 0; for (const c of sl[n]) { c0.addScaledVector(c[4], c[2]); w0 += c[2]; } c0.divideScalar(Math.max(1e-9, w0));
              const rs = sl[n].map(c => c[4].distanceTo(c0)).sort((x, y) => x - y), med = rs[rs.length >> 1] || 0; sl[n] = sl[n].filter(c => c[4].distanceTo(c0) <= med * 1.35); } });
          return { ...A, sl, L, el, wr, dir }; });
        const pt = new Map(), vp = (i, bind) => { let o = bind ? null : pt.get(i); if (!o) { o = new T.Vector3(); if (bind) o.fromBufferAttribute(P, i); else { m.getVertexPosition(i, o); pt.set(i, o); } } return o; };
        const cen = (cut, bind) => { const o = new T.Vector3(); let w = 0; for (const [[a0, a1, ua], [b0, b1, ub], len] of cut) { o.addScaledVector(vp(a0, bind), len * (1 - ua) / 2).addScaledVector(vp(a1, bind), len * ua / 2).addScaledVector(vp(b0, bind), len * (1 - ub) / 2).addScaledVector(vp(b1, bind), len * ub / 2); w += len; } return o.divideScalar(Math.max(1e-9, w)); };
        // (the middle's bend and sag, and its length along the forearm bone's line: from the slices' centres (along the bone, so
        // a web of skin pulling a cut's middle sideways (Harry's) isn't counted as a stretch))
        const shape = (cs, ax) => { const a = cs[0], e = cs[4], ch = e.clone().sub(a), len = Math.abs(ch.dot(ax)); ch.normalize(); let sag = 0; for (let i = 1; i < 4; i++) { const d = cs[i].clone().sub(a); sag = Math.max(sag, d.addScaledVector(ch, -d.dot(ch)).length()); }
          const bend = cs[2].clone().sub(a).angleTo(e.clone().sub(cs[2])) * 180 / Math.PI; return { sag, bend, len }; };
        for (const A of arms) A.bind = shape(A.sl.map(x => cen(x, true)), A.dir);
        // (a joint where the bone on either side puts it: each bone's move of the bind pose)
        const M = new T.Matrix4(), M2 = new T.Matrix4(), at = (bi, pt) => { const bn = rag.bones[bi], c0 = rag.rig.centre[bi]; return pt.clone().applyMatrix4(M.compose(bn.position, bn.quaternion, bn.scale).multiply(M2.makeTranslation(-c0.x, -c0.y, -c0.z))); };
        const pidx = (n) => rag.list.indexOf(rag.parts[n]), PT = (n) => rag.parts[n].def;
        const JOINTS = [];
        for (const S of ['L', 'R']) { JOINTS.push(['shoulder' + S, pidx('chest'), pidx('uArm' + S), PT('uArm' + S).a], ['elbow' + S, pidx('uArm' + S), pidx('lArm' + S), PT('lArm' + S).a], ['wrist' + S, pidx('lArm' + S), rag.handBone['lArm' + S], rag.handAxes['lArm' + S].wrist],
          ['hip' + S, pidx('pelvis'), pidx('uLeg' + S), PT('uLeg' + S).a], ['knee' + S, pidx('uLeg' + S), pidx('lLeg' + S), PT('lLeg' + S).a]);
          if (rag.footBone && rag.footBone['lLeg' + S] >= 0) JOINTS.push(['ankle' + S, pidx('lLeg' + S), rag.footBone['lLeg' + S], rag.footAxes['lLeg' + S].ankle]); }
        const hinge = (u, l, a, b, c) => { const p0 = at(u, a), p1 = at(u, b), p2 = at(l, c); return 180 - p0.clone().sub(p1).angleTo(p2.clone().sub(p1)) * 180 / Math.PI; };
        const out = { phases: {}, n: 0 }, gq = new T.Quaternion(), chest = pidx('chest');
        const ph = (name) => out.phases[name] || (out.phases[name] = { lim: {}, gap: 0, gapAt: '', elbow: [999, -999], knee: [999, -999], wrist: 0, off: 0, tilt: 0, drift: null, n: 0 });
        const pin = new T.Vector3(), last = { p: null };
        const measure = (name, drift) => { const R = ph(name); R.n++; out.n++;
          RS.scene.updateMatrixWorld();      // (the driver bones' world matrices, as a frame drawn has them: a point on one of them is read through it)
          pt.clear(); for (const A of arms) { const fb = pidx(A.part), s = shape(A.sl.map(x => cen(x, false)), at(fb, A.wr).sub(at(fb, A.el)).normalize());
            const Q = R.lim[A.key] || (R.lim[A.key] = { bend: 0, sag: 0, stretch: 0 }); Q.bend = Math.max(Q.bend, s.bend - A.bind.bend); Q.sag = Math.max(Q.sag, (s.sag - A.bind.sag) * 1000);
            Q.stretch = Math.max(Q.stretch, Math.abs(s.len / A.bind.len - 1)); }
          for (const [jn, a, bb, pt] of JOINTS) {
            // (the shoulder's joint goes down with the arm, on its collarbone: js/ragdoll.js shoulderA)
            const pa = jn.startsWith('shoulder') && rag.girdle ? rag.shoulderA(PT('uArm' + jn.slice(-1)), rag.bones[a].quaternion, rag.bones[bb].quaternion, new T.Vector3()) : pt, g2 = at(a, pa).distanceTo(at(bb, pt)) * 1000; if (g2 > R.gap) { R.gap = g2; R.gapAt = jn; } }
          for (const S of ['L', 'R']) { const e = hinge(pidx('uArm' + S), pidx('lArm' + S), PT('uArm' + S).a, PT('lArm' + S).a, PT('lArm' + S).b); R.elbow[0] = Math.min(R.elbow[0], e); R.elbow[1] = Math.max(R.elbow[1], e);
            const kn = hinge(pidx('uLeg' + S), pidx('lLeg' + S), PT('uLeg' + S).a, PT('lLeg' + S).a, PT('lLeg' + S).b); R.knee[0] = Math.min(R.knee[0], kn); R.knee[1] = Math.max(R.knee[1], kn);
            const hp = rag.handPose['lArm' + S]; if (hp) { const fa = rag.handAxes['lArm' + S].wrist.clone().sub(PT('lArm' + S).a).normalize(), q = hp.q, dd = q.x * fa.x + q.y * fa.y + q.z * fa.z, tw = new T.Quaternion(fa.x * dd, fa.y * dd, fa.z * dd, q.w).normalize(), sw = q.clone().multiply(tw.invert());
              R.wrist = Math.max(R.wrist, 2 * Math.acos(Math.min(1, Math.abs(sw.w))) * 180 / Math.PI); } }
          // (the pint: where the hand puts its hold point, frame to frame; upright; against the chest while walking)
          const po = (pint ? pint.obj : c.prop); po.updateMatrixWorld(true); const hb = rag.handBone.lArmR, cb = rag.rig.centre[hb], bn = rag.bones[hb];
          rag.group.updateWorldMatrix(true, false); const want = new T.Matrix4().compose(bn.position, bn.quaternion, new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-cb.x, -cb.y, -cb.z)).premultiply(rag.group.matrixWorld).multiply(H.bake.T);
          R.off = Math.max(R.off, new T.Vector3().setFromMatrixPosition(want).distanceTo(po.getWorldPosition(new T.Vector3())));
          R.tilt = Math.max(R.tilt, Math.acos(Math.min(1, new T.Vector3(0, 1, 0).applyQuaternion(po.getWorldQuaternion(gq)).y)));
          if (drift) { const cbn = rag.bones[chest], cc = rag.rig.centre[chest], wp = po.getWorldPosition(new T.Vector3()); rag.group.worldToLocal(wp);
            const loc = wp.sub(cbn.position).applyQuaternion(cbn.quaternion.clone().invert()).add(cc); if (!R.drift) R.drift = [loc.clone(), loc.clone()]; else { R.drift[0].min(loc); R.drift[1].max(loc); } } };
        const shots = [], cam = new T.PerspectiveCamera(30, 390 / 844, 0.05, 50);
        const snap = (az, d) => { const e = rag.pos('lArmR', new T.Vector3()); az += rag.yaw; cam.position.set(e.x + Math.sin(az) * d, e.y + 0.1, e.z + Math.cos(az) * d); cam.lookAt(e);
          RS.renderer.setPixelRatio(1); RS.renderer.setSize(390, 844, false); RS.renderer.render(RS.scene, cam); shots.push(RS.renderer.domElement.toDataURL('image/png')); };
        const run = (name, secs, set, drift) => { set(); for (let i = 0; i < Math.round(secs * 30); i++) { step(1 / 30); if (i % 2 === 0) measure(name, drift && i > 20); } };
        run('stood', 1.5, () => { v = 0; turn = 0; });
        if (SHOT) { snap(-0.5, 1.1); snap(-1.6, 1.4); }
        run('setting off', 0.8, () => { v = 1.3; });
        run('walking', 2.2, () => { v = 1.3; }, true);
        if (SHOT) { snap(-1.6, 1.4); snap(-0.7, 1.4); }
        run('running', 1.6, () => { v = 3.6; });
        run('stopping', 1.2, () => { v = 0; });
        run('turning', 1.6, () => { v = 0; turn = 2.2; });
        c.actUpdate = null; c.state = 'idle'; turn = 0; if (pint) { RS.scene.remove(pint.obj); pint = null; } if (prop0) { c.prop = prop0; prop0.visible = true; } rag.placeAt(40, 40, 0); c.active = false;
        const r3 = (x) => +(+x).toFixed(3);
        for (const k2 in out.phases) { const R = out.phases[k2]; for (const f of ['gap', 'wrist']) R[f] = +R[f].toFixed(1); for (const Q of Object.values(R.lim)) { Q.bend = +Q.bend.toFixed(1); Q.sag = +Q.sag.toFixed(1); Q.stretch = r3(Q.stretch); } R.off = r3(R.off); R.tilt = r3(R.tilt);
          R.elbow = R.elbow.map(x => +x.toFixed(0)); R.knee = R.knee.map(x => +x.toFixed(0)); if (R.drift) R.drift = r3(R.drift[1].clone().sub(R.drift[0]).length()); }
        return { ...out, slices: arms.map(A => A.sl.map(x => x.length).join("/")).join(","), shots, bind: arms.map(A => [A.bind.len, A.bind.sag, A.bind.bend].map(x => +x.toFixed(3))) };
      }, [who, SHOT]);
      if (r.err) { C.ok(false, `${who}: ${r.err}`); continue; }
      if (SHOT && r.shots.length) { fs.mkdirSync(SHOT, { recursive: true }); r.shots.forEach((u, i) => fs.writeFileSync(`${SHOT}/forearm_${who}_${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); }

      const W = (f) => Math.max(...Object.values(r.phases).map(R => R[f])), WL = (key, f) => Math.max(...Object.values(r.phases).map(R => R.lim[key] ? R.lim[key][f] : 0));
      console.log(`  ${who.padEnd(7)} ${['forearm', 'upper arm', 'shin', 'thigh'].map(key => `${key} ${WL(key, 'bend')}deg/${WL(key, 'sag')}mm/${(WL(key, 'stretch') * 100).toFixed(1)}%`).join(', ')}; gap ${W('gap')}mm wrist ${W('wrist')}deg pint off ${W('off')}m tilt ${W('tilt')} drift ${r.phases.walking.drift}m knees ${JSON.stringify(Object.values(r.phases).map(R => R.knee))}`);
      C.ok(r.slices.split(/[/,]/).every(n => +n >= 4), `${who}: couldn't find the forearms' skin (${r.slices})`);
      for (const [name, R] of Object.entries(r.phases)) {
        const at = `${who} ${name}`;
        for (const [key, Q] of Object.entries(R.lim)) { const [MAX_BEND, MAX_SAG, MAX_STRETCH] = LIMIT[key], kn = KNOWN[`${who} ${key}`];
          if (kn) { if (Q.bend > MAX_BEND || Q.sag > MAX_SAG || Q.stretch > MAX_STRETCH) console.log(`  KNOWN ${at} ${key}: ${Q.bend}deg ${Q.sag}mm ${(Q.stretch * 100).toFixed(1)}% (${kn})`); continue; }
          C.ok(Q.bend <= MAX_BEND, `${at}: a ${key}'s skin bends ${Q.bend} degrees between its joints (a rubber limb: js/rig.js limbRigid)`);
          C.ok(Q.sag <= MAX_SAG, `${at}: a ${key}'s skin sags ${Q.sag}mm off its line between its joints (js/rig.js limbRigid)`);
          C.ok(Q.stretch <= MAX_STRETCH, `${at}: a ${key}'s skin is ${(Q.stretch * 100).toFixed(1)}% longer or shorter than the model's`); }
        C.ok(R.gap <= MAX_GAP, `${at}: the ${R.gapAt} comes apart (${R.gap}mm between the bones either side)`);
        C.ok(R.elbow[0] >= -5 && R.elbow[1] <= 150, `${at}: an elbow bends ${R.elbow} degrees (0-150)`);
        C.ok(R.knee[0] >= -5 && R.knee[1] <= 150, `${at}: a knee bends ${R.knee} degrees (0-150, never backwards)`);
        C.ok(R.wrist <= MAX_WRIST, `${at}: a wrist bends ${R.wrist} degrees`);
        C.ok(R.off <= MAX_OFF, `${at}: the pint's ${(R.off * 1000).toFixed(1)}mm off where the hand holds it`);
        C.ok(R.tilt <= MAX_TILT, `${at}: the pint tips ${R.tilt} rad`);
        if (R.drift != null) C.ok(R.drift <= MAX_DRIFT, `${at}: the pint swings ${(R.drift * 100).toFixed(1)}cm against the chest (carried, not swung: js/gait.js carry)`);
      }
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
