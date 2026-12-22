// SHOULDERS LIKE A PERSON'S (the owner: Chloe's "stick out like pads"). Standing on a phone's viewer distance, for each
// character whose bind has its measured shoulder and girdle (js/squad.js rig.bind `sh`, `girdle`, `rest`;
// tools/rig/shoulder.py; ragdoll.js THE SHOULDER GIRDLE; rig.js shoulderSkin), measured on the drawn body's outline:
//   - its width across the shoulders against its height, and how far the top of the shoulder falls from the neck out;
//   - the arms by the sides: the wrists near the hips, never in them;
//   - her head, hair and bust as the scan has them: the shoulders' turn moves only the shoulders;
//   - the arm hangs from the shoulder: the upper arm's top on its joint as the girdle has it (no gap), at every height the
//     arm's put to, the joint down with the arm hanging and back where the scan had it with the arm straight out;
//   - a reach (main.js reachArm, the way food and guns are held) still ends on its target, the shoulder having moved.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// (width / height across the shoulders as dressed, arms hanging; degrees; the most the wrist hangs off the hips. Each on
// their own build and clothes: a real man in a T-shirt is about 0.28 to 0.31, a big man in a thick coat 0.35. Before:
// chloe 0.395, tommy 0.490, noah 0.418, oliver 0.418, ethan 0.400, ian 0.406, aidanw 0.397, connor 0.404,
// ronnie 0.382, aidan 0.383, alfie 0.379, harry 0.380, ben 0.378, lewis 0.360, dylan 0.349). SH_WHO=noah,ian: some of them
const WHO = { chloe: { width: [0.26, 0.305], slope: [15, 35] },
  tommy: { width: [0.28, 0.33], slope: [15, 40] }, noah: { width: [0.31, 0.37], slope: [12, 40] }, oliver: { width: [0.31, 0.37], slope: [15, 45] },
  ethan: { width: [0.29, 0.345], slope: [12, 40] }, ian: { width: [0.3, 0.36], slope: [15, 60] },
  aidanw: { width: [0.29, 0.345], slope: [15, 45] }, connor: { width: [0.3, 0.355], slope: [15, 45] }, ronnie: { width: [0.29, 0.345], slope: [15, 45] }, aidan: { width: [0.28, 0.335], slope: [15, 45] }, alfie: { width: [0.28, 0.335], slope: [15, 45] },
  harry: { width: [0.28, 0.345], slope: [12, 45] }, ben: { width: [0.28, 0.345], slope: [12, 45] }, lewis: { width: [0.27, 0.335], slope: [12, 45] }, dylan: { width: [0.27, 0.335], slope: [12, 45] } };

export default async function () {
  const C = checker('shoulders'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(() => RS.renderer.setAnimationLoop(null));
    for (const ch of process.env.SH_WHO ? process.env.SH_WHO.split(',') : Object.keys(WHO)) {
      const r = await p.evaluate(async (ch) => {
        const T = RS.THREE, P = RS.player, at = P.head.clone().add(new T.Vector3(0, 0, 3)); at.y = 0;
        const pup = RS.net.makeAvatar({ id: 'sh_' + ch, name: '', char: ch }); pup.noTag = true;
        const pose = () => ({ t: 'p', c: ch, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x, 1, at.z], rh: [at.x, 1.05, at.z], s: 1, st: 0, flat: 1 });
        const step = (n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); } };
        for (let i = 0; i < 900 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.digits && pup.c.rag.clips); i++) { step(1); await new Promise(res => setTimeout(res, 20)); }
        step(60);
        const rag = pup.c.rag, m = rag.mesh, iq = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -rag.yaw), v = new T.Vector3();
        // the body as drawn, in its own frame: every triangle's edges cut at heights (across) and at sides (from above)
        // (as the shader has it: worked out for a drawing first)
        const drawn = () => { RS.scene.updateMatrixWorld(true); const rt = new T.WebGLRenderTarget(8, 8), c = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 20); c.position.set(rag.root.x, 1, rag.root.z + 6); c.lookAt(rag.root.x, 1, rag.root.z); c.updateMatrixWorld(); RS.renderer.setRenderTarget(rt); RS.renderer.render(RS.scene, c); RS.renderer.setRenderTarget(null); rt.dispose();
          const n = m.geometry.attributes.position.count, out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); v.x -= rag.root.x; v.z -= rag.root.z; v.applyQuaternion(iq); out.set([v.x, v.y, v.z], i * 3); } return out; };
        const Q = drawn(), ix = m.geometry.index.array, cut = (ax, at, f) => { for (let t = 0; t < ix.length; t += 3) for (const [a, b2] of [[0, 1], [1, 2], [2, 0]]) { const i = ix[t + a] * 3, j = ix[t + b2] * 3, d0 = Q[i + ax] - at, d1 = Q[j + ax] - at; if (d0 * d1 >= 0) continue; const k = d0 / (d0 - d1); f(Q[i] + (Q[j] - Q[i]) * k, Q[i + 1] + (Q[j + 1] - Q[i + 1]) * k); } };
        let H = 0, lo = 9; for (let i = 1; i < Q.length; i += 3) { H = Math.max(H, Q[i]); lo = Math.min(lo, Q[i]); } H -= lo;
        let W = 0; for (let f = 0.74; f < 0.8; f += 0.01) { let a = 9, z = -9; cut(1, lo + f * H, (x) => { a = Math.min(a, x); z = Math.max(z, x); }); W = Math.max(W, z - a); }
        const top = (x) => { let y = -9; cut(0, x, (_, h) => { y = Math.max(y, h); }); return y; };
        const slope = [1, -1].map(s => Math.atan2(top(s * 0.075 * H) - top(s * 0.115 * H), 0.04 * H) * 180 / Math.PI);
        // (a dip on the way down from the neck: how far the outline's under a straight line 3 cm either side of it)
        let dip = 0; for (const s of [1, -1]) for (let x = 0.075 * H; x < Math.abs(rag.parts.uArmL.def.a.x) + 0.02; x += 0.01) dip = Math.max(dip, (top(s * (x - 0.03)) + top(s * (x + 0.03))) / 2 - top(s * x));
        // the arms: from the bodies, in its own frame; the hips' width at the wrist's height from the thighs' and hips' skin
        const J = (n, pt) => { const p2 = rag.parts[n], b2 = p2.body; return pt.clone().sub(p2.def.center).applyQuaternion(new T.Quaternion(b2.quaternion.x, b2.quaternion.y, b2.quaternion.z, b2.quaternion.w)).add(new T.Vector3(b2.position.x, b2.position.y, b2.position.z)); };
        const own = (w) => w.sub(new T.Vector3(rag.root.x, 0, rag.root.z)).applyQuaternion(iq), wr = ['L', 'R'].map(S => own(J('lArm' + S, rag.handAxes['lArm' + S].wrist)));
        const co = rag.rig.coarse, nm = rag.rig.names, si = m.geometry.attributes.skinIndex; let hip = 0; for (let i = 0; i < Q.length / 3; i++) if (/^(hips|thigh)/.test(nm[co[si.getX(i)]]) && Math.abs(Q[i * 3 + 1] - wr[0].y) < 0.06) hip = Math.max(hip, Math.abs(Q[i * 3]));
        // the head and the bust where the scan has them (the girdle's turn is the shoulders' alone): how far any point of
        // them has moved against the head's own bone, or the chest's
        const B0 = m.geometry.attributes.position, moved = (part, pick) => { const p2 = rag.parts[part], b2 = p2.body, q2 = new T.Quaternion(b2.quaternion.x, b2.quaternion.y, b2.quaternion.z, b2.quaternion.w), a2 = []; for (let i = 0; i < B0.count; i += 2) { const x = B0.getX(i), y = B0.getY(i), z = B0.getZ(i); if (!pick(x, y, z)) continue; v.set(x, y, z).sub(p2.def.center).applyQuaternion(q2); v.x += b2.position.x - rag.root.x; v.y += b2.position.y; v.z += b2.position.z - rag.root.z; v.applyQuaternion(iq); a2.push(Math.hypot(v.x - Q[i * 3], v.y - Q[i * 3 + 1], v.z - Q[i * 3 + 2])); } a2.sort((x, y) => x - y); return a2[Math.floor(a2.length * 0.98)] || 0; };
        const hy = rag.parts.head.def.a.y, sy = rag.parts.uArmL.def.a.y, headOff = moved('head', (x, y) => y > hy + 0.06), bustOff = moved('chest', (x, y, z) => Math.abs(x) < 0.12 && y < sy - 0.09 && y > sy - 0.16 && z > 0);
        const out = { dip, headOff, bustOff, H, W: W / H, slope, wrist: wr.map(w => Math.abs(w.x) - hip), girdle: rag.girdle ? 1 : 0 };
        // ---- the arm put to every height: the joint whole, down with it
        const orig = rag.computeFK; let A = null; rag.computeFK = function (o) { if (A != null) for (const S of ['L', 'R']) { const s = S === 'L' ? 1 : -1; for (const n of ['uArm', 'lArm']) rag.aim(n + S, s * Math.sin(A), -Math.cos(A), 0.02); } return orig.call(this, o); };
        out.gap = 0; out.fall = [];
        for (const a of [0.05, 0.5, 1, 1.55, 2.4]) { A = a; step(3); const cb = rag.parts.chest.body;
          for (const S of ['L', 'R']) { const d = rag.parts['uArm' + S].def, j = J('uArm' + S, d.a), b0 = J('chest', d.a);
            const want = rag.shoulderA ? J('chest', rag.shoulderA(d, new T.Quaternion(cb.quaternion.x, cb.quaternion.y, cb.quaternion.z, cb.quaternion.w), new T.Quaternion(rag.parts['uArm' + S].body.quaternion.x, rag.parts['uArm' + S].body.quaternion.y, rag.parts['uArm' + S].body.quaternion.z, rag.parts['uArm' + S].body.quaternion.w), new T.Vector3())) : b0;
            out.gap = Math.max(out.gap, j.distanceTo(want), J('uArm' + S, d.b).distanceTo(J('lArm' + S, rag.parts['lArm' + S].def.a))); if (S === 'L') out.fall.push(+(b0.y - j.y).toFixed(4)); } }
        // ---- the arm brought across the body: the skin behind the shoulder (8cm behind the joint, 5 under it) goes most of the
        // way with it. Left the chest's, it stood up in a corner (Chloe's T-shirt)
        { const R = rag.bindOpts && rag.bindOpts.shR || 0.071, look = () => { const q = drawn(), c = rag.parts.chest.body, u = rag.parts.uArmL.body, B = m.geometry.attributes.position, a = rag.parts.uArmL.def.a, o = { s: [], cq: new T.Quaternion(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w), cp: new T.Vector3(c.position.x, c.position.y, c.position.z), uq: new T.Quaternion(u.quaternion.x, u.quaternion.y, u.quaternion.z, u.quaternion.w), up: new T.Vector3(u.position.x, u.position.y, u.position.z) };
            for (let i = 0; i < B.count; i++) if (Math.hypot(B.getX(i) - a.x + 0.17 * R, B.getY(i) - a.y + 0.76 * R, B.getZ(i) - a.z + 1.11 * R) < 0.31 * R) { const w = new T.Vector3(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]).applyQuaternion(iq.clone().invert()); w.x += rag.root.x; w.z += rag.root.z;
              const b0 = new T.Vector3(B.getX(i), B.getY(i), B.getZ(i)); o.s.push([w, b0.clone().sub(rag.parts.chest.def.center).applyQuaternion(o.cq).add(o.cp), b0.sub(rag.parts.uArmL.def.center).applyQuaternion(o.uq).add(o.up)]); } return o; };
          rag.computeFK = function (o) { rag.aim('uArmL', -0.35, -0.2, 0.9); rag.aim('lArmL', -0.7, -0.2, 0.7); return orig.call(this, o); }; step(4);
          // (how far between where the chest alone would have it (0) and where the arm alone would (1))
          const f = look().s.map(([w, c, u]) => { const d = u.clone().sub(c); return w.clone().sub(c).dot(d) / Math.max(1e-9, d.lengthSq()); }); out.behind = f.length ? f.reduce((x, y) => x + y, 0) / f.length : null; out.behindN = f.length; }
        A = null; rag.computeFK = orig; step(5);
        // ---- a reach ends on its target: in front at the waist, at the chest, by the mouth, up high
        out.reach = 0; const fw = new T.Vector3(Math.sin(rag.yaw), 0, Math.cos(rag.yaw)), sd = new T.Vector3(fw.z, 0, -fw.x);
        const L = rag.parts.lArmR.def, kH = rag.height / 1.68, len = L.a.distanceTo(L.b), L2 = Math.max(0.12, len - 0.085 * kH), palm = L.a.clone().lerp(L.b, L2 / len);
        for (const [f, h, s] of [[0.3, 1.0, -0.15], [0.35, 1.25, -0.1], [0.2, 1.45, -0.05], [0.25, 1.65, -0.3]]) { const tg = new T.Vector3(rag.root.x, h, rag.root.z).addScaledVector(fw, f).addScaledVector(sd, s);
          let w = null; const o2 = rag.computeFK; rag.computeFK = function (o) { if (!w) { w = 1; pup.reachArm('R', tg, 1); w = null; } return o2.call(this, o); };
          pup.ikDt = 1; step(12); out.reach = Math.max(out.reach, J('lArmR', palm).distanceTo(tg)); rag.computeFK = o2; }
        // ---- and holding a gun (main.js holdIK: only the elbow's way is eased, the arm solved to end on the grip): the
        // elbow a third of a turn from where it's going, the arm well bent, as a rifle's right arm is
        out.grip = 0;
        for (const turn of [-2, -1, 0, 1, 2]) for (const [f, h, s] of [[0.3, 1.28, -0.1], [0.35, 1.2, -0.05]]) { const tg = new T.Vector3(rag.root.x, h * rag.height / 1.7, rag.root.z).addScaledVector(fw, f).addScaledVector(sd, s), o2 = rag.computeFK; let w = null;
          rag.computeFK = function (o) { if (!w) { w = 1; pup.fkNow = o2.call(this, rag.defs.map(() => ({ p: new T.Vector3(), q: new T.Quaternion() }))); pup.holdIK = true;
            const ik = pup.ik || (pup.ik = {}); ik.R = { u: new T.Vector3(0, -1, 0), l: new T.Vector3(0, -1, 0), p: new T.Vector3(-Math.cos(turn), Math.sin(turn), -0.2).normalize() }; ik.frR = rag.frameNo; pup.reachArm('R', tg, 1, 0.75); pup.holdIK = false; w = null; } return o2.call(this, o); };
          pup.ikDt = 1 / 60; step(3); out.grip = Math.max(out.grip, J('lArmR', palm).distanceTo(tg)); rag.computeFK = o2; }
        return out;
      }, ch);
      const W = WHO[ch]; console.log(`  ${ch}: ${r.H.toFixed(2)}m tall, shoulders ${r.W.toFixed(3)} of it, falling ${r.slope.map(x => x.toFixed(0))} degrees, dip ${(r.dip * 1000).toFixed(1)}mm; wrists ${r.wrist.map(x => (x * 1000).toFixed(0))}mm off the hips; joint falls ${r.fall.map(x => (x * 1000).toFixed(0))}mm (arm hanging to up), gap ${(r.gap * 1000).toFixed(1)}mm; a reach ends ${(r.reach * 1000).toFixed(1)}mm off; head ${(r.headOff * 1000).toFixed(0)}mm, bust ${(r.bustOff * 1000).toFixed(0)}mm off the scan's`);
      C.ok(r.W >= W.width[0] && r.W <= W.width[1], `${ch}: shoulders ${r.W.toFixed(3)} of their height across (${W.width}): pads, or a coat hanger`);
      for (const s of r.slope) C.ok(s >= W.slope[0] && s <= W.slope[1], `${ch}: the shoulder falls ${s.toFixed(0)} degrees from the neck (${W.slope})`);
      C.ok(r.dip < 0.006, `${ch}: a dip of ${(r.dip * 1000).toFixed(1)}mm in the shoulder's line, then the sleeve puffed up (js/rig.js shoulderCap)`);
      for (const w of r.wrist) C.ok(w > 0 && w < 0.09, `${ch}: the wrist hangs ${(w * 1000).toFixed(0)}mm off the hip (0 to 90)`);
      C.ok(r.headOff < 0.012, `${ch}: the head or hair pulled ${(r.headOff * 1000).toFixed(0)}mm out of shape by the shoulders`);
      C.ok(r.bustOff < 0.015, `${ch}: the bust moved ${(r.bustOff * 1000).toFixed(0)}mm by the shoulders`);
      C.ok(r.gap < 0.002, `${ch}: an arm ${(r.gap * 1000).toFixed(1)}mm off its joint`);
      C.ok(r.girdle && r.fall[0] > 0.02 && Math.abs(r.fall[3]) < 0.004 && Math.abs(r.fall[4]) < 0.002 && r.fall.every((x, i) => !i || x <= r.fall[i - 1] + 1e-4), `${ch}: the shoulder's fall with the arm hanging, coming up: ${r.fall.map(x => (x * 1000).toFixed(0))}mm`);
      C.ok(r.reach < 0.012, `${ch}: a reach ends ${(r.reach * 1000).toFixed(1)}mm off its target`);
      console.log(`    behind the shoulder, arm across: ${r.behindN} points ${r.behind == null ? '-' : r.behind.toFixed(2)} of the way with the arm; a hand on a gun ${(r.grip * 1000).toFixed(1)}mm off`);
      C.ok(r.behind > 0.45, `${ch}: the skin behind the shoulder goes ${(r.behind || 0).toFixed(2)} of the way with an arm brought across: a corner stands up (js/rig.js SKIN_BACK)`);
      C.ok(r.grip < 0.003, `${ch}: a hand on a gun ${(r.grip * 1000).toFixed(1)}mm off its grip (main.js reachArm, holdIK)`);
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
