// CHARACTER INTEGRITY (CHARACTER_ANIMATION_STANDARDS.md, js/anatomy.js): every character's own body in everything it
// does. For each of the 16 characters (ANATOMY=tommy,harry: only those; ANATOMY_EMOTES=all: every emote each one has, the full matrix, not only MIDDLE FINGER), on a phone held upright:
//   - its anatomy config is there and sane: both hands its own, with their own finger joints, a hand 15-25cm long (for
//     its height), wrists and forearms with skin round them, a bare forearm no thinner than the wrist;
//   - the hand axes the game reads face where the scan's palm really faces (2.31.346: a T-pose's palm-down guess put
//     Harry's phone on the back of his hand);
//   - through MIDDLE FINGER (and Harry's SWIPE RIGHT): no hand but his own (no extra hand meshes in the scene, nothing
//     made of the old generic hand), no elbow pulled apart (1.5cm), his hands never hidden or shrunk (the bones' scale stays 1: the old swap shrank
//     his own hand into the wrist and pinched the wrist thin), the gesture made on his own fingers (the middle one up,
//     the rest folded), every bone's transform finite;
//   - and the skin of his hands smooth through it (js/handmesh.js; 2.31.360): with the middle finger up and the rest
//     folded, under 6% of the fingers' and thumb's skin (by area) turned inside out and under 3.5% of their edges folded
//     (every hand's fingers remade round since 2.31.393 but Oliver's: 3.4-7% on the scans' own before)
//     75 degrees sharper than at rest, on each hand (the shards and spikes round the knuckles of 2.31.353: 7-17% and
//     6-13% then; the hands made fine and the joined fingers parted, 1-5%);
//   - his hands put together from the model's hands file, made beforehand (tools/hands/build.mjs, js/handdata.js; 2.31.394);
//   - and after it: his hands let go (no curls, no wrist turn, no thumb target of the emote's), nothing left behind;
//   - each finger curled alone (hands stage 6): its tip moves, the palm's and the other fingers' skin stays put, and no
//     finger's bones reach far back into the palm.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const ALL = ['tommy', 'ronnie', 'ethan', 'ben', 'lewis', 'chloe', 'aidanw', 'aidan', 'dylan', 'ian', 'oliver', 'noah', 'harry', 'alfie', 'connor', 'joe'];
export default async function () {
  const C = checker('anatomy'), b = await launch(), all = process.env.ANATOMY_EMOTES === 'all', want = (process.env.ANATOMY || '').split(',').filter(Boolean), chars = want.length ? want : ALL;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(() => RS.renderer.setAnimationLoop(null));
    for (const ch of chars) {
      const r = await p.evaluate(async ({ ch, all }) => {
        const T = RS.THREE, A = await import('./js/anatomy.js'), P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 3);
        const yaw = Math.atan2(-f.x, -f.z), q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)), fy = RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0;
        const pup = RS.net.makeAvatar({ id: 'anat_' + ch, name: '', char: ch }); pup.noTag = true;
        const pose = () => ({ t: 'p', c: ch, h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 });
        const step = (n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); } };
        for (let i = 0; i < 600 && !(pup.c.rag && pup.c.rag.mesh && pup.c.rag.digits); i++) { step(1); await new Promise(res => setTimeout(res, 20)); }
        step(20);
        const rag = pup.c.rag, kH = rag.height / 1.68, bad = [], an = A.anatomy(rag);
        if (!an) return { bad: ['no anatomy config'] };
        if (!(rag.mesh.geometry.userData || {}).handsPre && !rag.digits.lArmL.h.made && sessionStorage.getItem('rs_handmesh') !== '0') bad.push('hands made at load, not from its hands file (tools/hands/build.mjs)');
        for (const S of ['L', 'R']) { const H = an.hands[S], side = 'lArm' + S, D = rag.digits && rag.digits[side];
          if (!H || !H.own) { bad.push(S + ': no own hand in the config'); continue; }
          if (!H.digits) bad.push(S + ': no finger joints of its own');
          if (!(H.HL > 0.15 * kH && H.HL < 0.25 * kH)) bad.push(`${S}: hand ${H.HL.toFixed(3)}m long`);
          if (!(H.wristR > 0.018 && H.wristR < (an.sleeves === 'long' ? 0.07 : 0.05))) bad.push(`${S}: wrist radius ${H.wristR.toFixed(4)}m`);
          if (!(H.forearmR > 0.02)) bad.push(`${S}: no forearm measured (${H.forearmR})`);
          if (an.sleeves === 'short' && !(H.forearmR >= H.wristR * 0.95)) bad.push(`${S}: forearm (${H.forearmR.toFixed(4)}) thinner than the wrist (${H.wristR.toFixed(4)})`);
          const ha = rag.handAxes[side]; if (D && ha.palm.dot(D.palm) < 0.9) bad.push(`${S}: handAxes palm ${ha.palm.toArray().map(x => x.toFixed(2))} isn't the scan's ${D.palm.toArray().map(x => x.toFixed(2))}`);
          // (the owner's hand brief §10, automated: the hand's skin weights normalised and each finger's skin on its own
          // bones (no point pulled by two fingers), every digit's three joints in order along it and each bone a real
          // length, both hands the same person's (finger lengths within a fifth of each other), and the fist fitted to
          // this hand (all four fingers, turned in no further than a real fist's: the little finger goes with the ring finger, and turns in a little further than it))
          if (D && D.h.model) { const M = D.h.model, h = D.h, FN4 = ['index', 'middle', 'ring', 'little'], fin = (r) => r >= 4 ? Math.floor((r - 1) / 3) : -1; let unnorm = 0, cross = 0;
            for (let q = 0; q < M.n; q++) { let t = 0; const per = [0, 0, 0, 0, 0]; for (let c = 0; c < 4; c++) { const w = M.pw[q * 4 + c]; t += w; const f = fin(M.pi[q * 4 + c]); if (f > 0) per[f] += w; }
              if (Math.abs(t - 1) > 0.02) unnorm++;
              // (the web between two fingers goes with both, as a real one does: counted only past it, along the finger itself)
              const two = [1, 2, 3, 4].filter(f => per[f] > 0.15); if (two.length > 1 && two.every(f => { const F = h.fingers[FN4[f - 1]]; return ((M.P[q * 3] - F.mcp[0]) * F.d[0] + (M.P[q * 3 + 1] - F.mcp[1]) * F.d[1] + (M.P[q * 3 + 2] - F.mcp[2]) * F.d[2]) / F.L > 0.3; })) cross++; }
            if (unnorm) bad.push(`${S}: ${unnorm} hand skin points' weights don't add up to 1`);
            if (cross > 0.01 * M.n) bad.push(`${S}: ${cross} of ${M.n} hand skin points along a finger pulled by two fingers`);
            const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
            for (const f of ['index', 'middle', 'ring', 'little']) { const F = h.fingers[f], l = [len(F.mcp, F.pip), len(F.pip, F.dip), len(F.dip, F.tip)];
              if (!l.every(x => x > 0.03 * H.HL && x < 0.35 * H.HL)) bad.push(`${S}: ${f}'s bones ${l.map(x => (x / H.HL).toFixed(2))} of the hand`); }
            const O = rag.digits['lArm' + (S === 'L' ? 'R' : 'L')];
            if (O) for (const f of ['index', 'middle', 'ring', 'little']) { const a = h.fingers[f].L, b2 = O.h.fingers[f].L; if (Math.max(a, b2) / Math.min(a, b2) > 1.2) bad.push(`${S}: ${f} ${(a / b2).toFixed(2)}x the other hand's`); }
            if (!D.fist || [1, 2, 3, 4].some(d => !D.fist[d])) bad.push(`${S}: no fist fitted to this hand`);
            else if (D.fist.pack && D.fist.pack.some((x, d) => Math.abs(d === 4 ? x - D.fist.pack[3] : x) > (d === 4 ? 0.41 : 0.31))) bad.push(`${S}: a fist's finger turned in ${D.fist.pack.map(x => x.toFixed(2))}`); } }
        // (one skin head to toe, js/anatomy.js skinTone: measured from his own texture, the arms' skin brought to the face's in his
        // material, nothing on the head touched, the change within what a scan's white balance can be out by)
        let toneInfo = null; { const T = A.skinTone(rag), at = rag.mesh.geometry.attributes.aTone, u = rag.paint && rag.paint.uToneGain;
          if (!T) bad.push('no skin tone measured');
          else {
            if (T.n[0] < 100 || T.n[1] < 100) bad.push(`skin tone from too few texels (face ${T.n[0]}, hands ${T.n[1]})`);
            if (!T.gain.every(g => g >= 0.69 && g <= 1.44)) bad.push(`skin tone gain ${T.gain.map(g => g.toFixed(2))}`);
            if (!u || T.gain.some((g, k) => Math.abs(u.value.getComponent(k) - g) > 1e-6)) bad.push('the material has no skin-tone gain');
            if (!at) bad.push('no arm skin weights (aTone)');
            else { const si = rag.mesh.geometry.attributes.skinIndex, hi = rag.list.indexOf(rag.parts.head); let onHead = 0, arms = 0;
              for (let i = 0; i < at.count; i++) { const v = at.getX(i); if (rag.coarseOf(si.getX(i)) === hi && v > 0.01) onHead++; if (v > 0.9) arms++; }
              if (onHead) bad.push(`${onHead} points of the head's skin would be re-toned`); if (arms < 200) bad.push(`only ${arms} points of arm skin`); }
            // (bare legs (shorts) brought to the face's skin too, 2.31.381: their gain in range and in the material, their
            // points weighted (negative) only on the legs)
            if (T.gainL) { const uL = rag.paint && rag.paint.uToneGainL; if (!T.gainL.every(g => g >= 0.69 && g <= 1.44)) bad.push(`leg skin tone gain ${T.gainL.map(g => g.toFixed(2))}`);
              if (!uL || T.gainL.some((g, k) => Math.abs(uL.value.getComponent(k) - g) > 1e-6)) bad.push('the material has no leg skin-tone gain');
              const hi = rag.list.indexOf(rag.parts.head), si = rag.mesh.geometry.attributes.skinIndex; let legs = 0, wrong = 0;
              for (let i = 0; i < at.count; i++) { const v = at.getX(i); if (v < -0.9) legs++; if (v < -0.01 && rag.coarseOf(si.getX(i)) === hi) wrong++; }
              if (wrong) bad.push(`${wrong} points of the head's skin re-toned as a leg`); if (legs < 200) bad.push(`only ${legs} points of leg skin`); }
            // (a palm baked darker than the rest of its hand brought to it, 2.31.391 (Ronnie's brown under pale fingers): in the
            // material, on palm points only (1 + their share), and never on a finger's own skin)
            if (ch === 'ronnie' && !rag.rig.own && !T.gainP) bad.push("Ronnie's dark palm not brought to his hand's tone");
            if (T.gainP) { const uP = rag.paint && rag.paint.uToneGainP; if (!uP || T.gainP.some((g, k) => Math.abs(uP.value.getComponent(k) - g) > 1e-6)) bad.push('the material has no palm skin-tone gain');
              if (!T.gainP.every(g => g >= 0.8 && g <= 1.8)) bad.push(`palm skin tone gain ${T.gainP.map(g => g.toFixed(2))}`);
              let palm = 0; for (let i = 0; i < at.count; i++) if (at.getX(i) > 1.5) palm++; if (palm < 100) bad.push(`only ${palm} points of palm skin re-toned`); }
            toneInfo = T.gain.map(g => +g.toFixed(2)); if (T.gainL) toneInfo.push('legs', ...T.gainL.map(g => +g.toFixed(2)), T.n[2]); if (T.gainP) toneInfo.push('palm', ...T.gainP.map(g => +g.toFixed(2))); } }
        // (the wrist anatomy turns a hand point about is the joint the skin turns about (js/ragdoll.js, handAxes): 15-41mm
        // apart on Ethan, Ben, Ian, Alfie and Connor before 2.31.391)
        for (const S of ['L', 'R']) { const H = an.hands[S], ax = rag.handAxes['lArm' + S]; if (H && ax && H.wrist.distanceTo(ax.wrist) > 0.001) bad.push(`${S} wrist ${Math.round(H.wrist.distanceTo(ax.wrist) * 1000)}mm off the joint the hand turns about`); }
        const handMeshes = () => { let n = 0; RS.scene.traverse(o => { if (o.isMesh && /handMeshNode|^hand_?model/i.test(o.name || '')) n++; }); return n; };
        const n0 = handMeshes(), scales = (rag) => { let worst = 0; for (const S of ['L', 'R']) { const bn = rag.bones[rag.handBone['lArm' + S]]; if (bn) worst = Math.max(worst, Math.abs(bn.scale.x - 1), Math.abs(bn.scale.y - 1), Math.abs(bn.scale.z - 1)); } return worst; };
        // (the skin of each hand as posed now, skinned here as the GPU does: the share of its digits' skin turned inside out
        // (a face pointing against its bones' turn of its rest facing) and of their edges folded 75 degrees sharper than at rest)
        const skin = () => { const mesh = rag.mesh, geo = mesh.geometry, pos = geo.attributes.position, idx = geo.index.array, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
          RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, roleS = new Map();
          for (const S of ['L', 'R']) { const D = rag.digits && rag.digits['lArm' + S]; if (D) for (const q in D.h.roles) roleS.set(D.h.roles[q], S === 'R' ? 1 : 0); }
          const n = pos.count, side = new Int8Array(n).fill(-1), R0 = new Float32Array(n * 3), R1 = new Float32Array(n * 3), v = new T.Vector3(), acc = new T.Vector3(), tv = new T.Vector3(), M4 = new T.Matrix4();
          for (let i = 0; i < n; i++) { let w = 0, wr = 0; for (let k = 0; k < 4; k++) { const b = SI.getComponent(i, k), x = SW.getComponent(i, k); if (roleS.has(b)) { w += x; wr += x * roleS.get(b); } } if (w < 0.5) continue; side[i] = wr > w / 2 ? 1 : 0;
            v.fromBufferAttribute(pos, i); R0.set([v.x, v.y, v.z], i * 3); v.applyMatrix4(mesh.bindMatrix); acc.set(0, 0, 0);
            for (let k = 0; k < 4; k++) { const x = SW.getComponent(i, k); if (x > 0) acc.addScaledVector(tv.copy(v).applyMatrix4(M4.fromArray(BM, SI.getComponent(i, k) * 16)), x); }
            acc.applyMatrix4(mesh.bindMatrixInverse); R1.set([acc.x, acc.y, acc.z], i * 3); }
          const g = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ln = (a) => Math.hypot(...a);
          const rotN = (i, nn) => { const o = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!(w > 0)) continue; const e = BM.subarray(SI.getComponent(i, k) * 16);
            o[0] += w * (e[0] * nn[0] + e[4] * nn[1] + e[8] * nn[2]); o[1] += w * (e[1] * nn[0] + e[5] * nn[1] + e[9] * nn[2]); o[2] += w * (e[2] * nn[0] + e[6] * nn[1] + e[10] * nn[2]); } return o; };
          const res = {};
          for (const S of [0, 1]) { let area = 0, flip = 0; const fN = new Map(), key = (i) => Math.round(R0[i * 3] * 2e4) + ',' + Math.round(R0[i * 3 + 1] * 2e4) + ',' + Math.round(R0[i * 3 + 2] * 2e4);
            for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (side[a] !== S || side[b] !== S || side[c] !== S) continue;
              const n0 = cr(sub(g(R0, b), g(R0, a)), sub(g(R0, c), g(R0, a))), A0 = ln(n0) / 2; if (!(A0 > 1e-9)) continue; area += A0;
              const n1 = cr(sub(g(R1, b), g(R1, a)), sub(g(R1, c), g(R1, a))), ra = rotN(a, n0), rb = rotN(b, n0), rc = rotN(c, n0); if (dt(n1, [ra[0] + rb[0] + rc[0], ra[1] + rb[1] + rc[1], ra[2] + rb[2] + rc[2]]) < 0) flip += A0;
              for (const [x, y] of [[a, b], [b, c], [c, a]]) { const kx = key(x), ky = key(y), k = kx < ky ? kx + '|' + ky : ky + '|' + kx; (fN.get(k) || fN.set(k, []).get(k)).push([n0, n1]); } }
            let crease = 0, ce = 0; const ang = (p, q) => Math.acos(Math.max(-1, Math.min(1, dt(p, q) / (ln(p) * ln(q) || 1))));
            for (const L of fN.values()) { if (L.length !== 2) continue; ce++; if (ang(L[0][1], L[1][1]) - ang(L[0][0], L[1][0]) > 75 / 57.3) crease++; }
            res[S ? 'R' : 'L'] = [+(100 * flip / (area || 1)).toFixed(1), +(100 * crease / Math.max(1, ce)).toFixed(1)]; }
          return res; };
        // (a fist's thumb: across the first finger's middle bone, not sticking out (the tip's middle to that bone's, mm; a
        // thumb against it 17-48 (a short one held back from swinging its web into a sheet: Ben's right 48 once his first finger
        // curled the right way in 2.31.389), one left out 30-120 before 2.31.379))
        const thumbGap = () => { const mesh = rag.mesh; RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, M4 = new T.Matrix4(), o = {};
          const at = (b, a) => new T.Vector3(a[0], a[1], a[2]).applyMatrix4(mesh.bindMatrix).applyMatrix4(M4.fromArray(BM, b * 16));
          for (const S of ['L', 'R']) { const D = rag.digits && rag.digits['lArm' + S]; if (!D) continue; const h = D.h, f = h.fingers.index, mid = [0, 1, 2].map(k => (f.pip[k] + f.dip[k]) / 2);
            o[S] = Math.round(at(h.roles.thumb2, h.thumb.tip).distanceTo(at(h.roles.index1, mid)) * 1000); }
          return o; };
        // (a fist's curled fingers: each tip down on its own palm's skin (mm to the nearest point of the hand's own skin; a
        // tip on the palm 2-22, Harry's left hand, turned over in its rig, 28-38 before 2.31.379)
        const tipGap = () => { const mesh = rag.mesh; RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, M4 = new T.Matrix4(), o = {};
          const at = (b, a) => new T.Vector3(a[0], a[1], a[2]).applyMatrix4(mesh.bindMatrix).applyMatrix4(M4.fromArray(BM, b * 16));
          for (const S of ['L', 'R']) { const D = rag.digits && rag.digits['lArm' + S]; if (!D) continue; const h = D.h, M = h.model, palm = [];
            for (let q = 0; q < M.n; q++) { let bp = 0, bw = -1; for (let c = 0; c < 4; c++) if (M.pw[q * 4 + c] > bw) { bw = M.pw[q * 4 + c]; bp = M.pi[q * 4 + c]; } if (bp === 0) palm.push(at(h.hand, [M.P[q * 3], M.P[q * 3 + 1], M.P[q * 3 + 2]])); }
            o[S] = ['index', 'ring', 'little'].map(fn => { const tp = at(h.roles[fn + '2'], h.fingers[fn].tip); let m = Infinity; for (const p of palm) m = Math.min(m, p.distanceTo(tp)); return Math.round(m * 1000); }); }
          return o; };
        // (and closed in towards each other, as a real fist's are (the cascade): the first and little fingers' tips over the
        // distance between their knuckles; the right hand's curl turned the left hand's way fanned them out (0.95-1.4; 0.45-0.97 now) before 2.31.389)
        const fan = () => { const mesh = rag.mesh; RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); const BM = mesh.skeleton.boneMatrices, M4 = new T.Matrix4(), o = {};
          const at = (b, a) => new T.Vector3(a[0], a[1], a[2]).applyMatrix4(mesh.bindMatrix).applyMatrix4(M4.fromArray(BM, b * 16));
          for (const S of ['L', 'R']) { const D = rag.digits && rag.digits['lArm' + S]; if (!D) continue; const h = D.h, fi = h.fingers, v = (a) => new T.Vector3(a[0], a[1], a[2]);
            o[S] = +(at(h.roles.index2, fi.index.tip).distanceTo(at(h.roles.little2, fi.little.tip)) / v(fi.index.mcp).distanceTo(v(fi.little.mcp))).toFixed(2); }
          return o; };
        const finite = () => rag.bones.every(bn => [bn.position.x, bn.position.y, bn.position.z, bn.quaternion.w].every(Number.isFinite));
        const info = { HL: +an.hands.R.HL.toFixed(3), wristR: +an.hands.R.wristR.toFixed(4), forearmR: +an.hands.R.forearmR.toFixed(4) }; info.tone = toneInfo;
        // (ANATOMY_EMOTES=all: every emote the character has, the shared ones and their own: the full matrix)
        const E = await import('./js/emotes.js'), emotes = all ? [...E.EMOTES.map(e => e.id), ...(E.CHAR_EMOTES[ch] || []).map(e => e.id)] : ['finger', ...(ch === 'harry' ? ['swipe'] : [])];
        // (each elbow held together: the end of the upper arm where the forearm starts, all through; a stretched arm pulls them apart)
        const _a = new T.Vector3(), _b = new T.Vector3(), _q = new T.Quaternion(), end = (n, k, out) => { const pt = rag.parts[n], d = pt.def, bd = pt.body; _q.set(bd.quaternion.x, bd.quaternion.y, bd.quaternion.z, bd.quaternion.w);
          return out.copy(k).sub(d.center).applyQuaternion(_q).add(_b.set(bd.position.x, bd.position.y, bd.position.z)); };
        const _c = new T.Vector3(), lens = () => ['L', 'R'].map(S => end('uArm' + S, rag.parts['uArm' + S].def.b, _c).distanceTo(end('lArm' + S, rag.parts['lArm' + S].def.a, _a)));
        info.stretch = {};
        for (const id of emotes) {
          const q0 = ['L', 'R'].map(S => rag.handPose['lArm' + S].q.clone());      // (the rest of the game's own wrist turn (the idle's): what it goes back to)
          const L0 = lens(); pup.doEmote(id); let worstScale = 0, hid = false, fin = true, shape = null, extra = 0, worstLen = 0, sk = null, tg = null, tp = null, fn = null;
          for (let i = 0; i < Math.round(((E.emoteInfo(id) || {}).dur || 4) * 30) + 5; i++) { step(1); worstScale = Math.max(worstScale, scales(rag)); lens().forEach((l, k) => { worstLen = Math.max(worstLen, Math.abs(l - L0[k])); }); hid = hid || rag.handHide.lArmL || rag.handHide.lArmR; fin = fin && finite(); extra = Math.max(extra, handMeshes() - n0);
            if (id === 'finger' && i === 45) { shape = Array.from(rag.handPose.lArmR.fc || []); sk = skin(); tg = thumbGap(); tp = tipGap(); fn = fan(); } }
          if (hid) bad.push(id + ': a hand was hidden (swapped for another)');
          if (worstScale > 1e-3) bad.push(`${id}: a hand bone scaled by ${worstScale.toFixed(3)}`);
          info.stretch[id] = +(worstLen * 100).toFixed(1); if (worstLen > 0.015) bad.push(`${id}: an elbow pulled ${(worstLen * 100).toFixed(1)}cm apart`);
          if (extra) bad.push(`${id}: ${extra} hand meshes added to the scene`);
          if (!fin) bad.push(id + ': a bone went NaN');
          if (tg) { info.thumb = tg; for (const S in tg) if (!(tg[S] < 50)) bad.push(`finger: ${S} thumb left out of the fist (${tg[S]}mm from the first finger's middle bone)`); }
          if (tp) { info.tips = tp; for (const S in tp) if (!tp[S].every(x => x < 25)) bad.push(`finger: ${S} hand's curled fingers left off the palm (${tp[S].join('/')}mm, first, ring, little)`); }
          if (fn) { info.fan = fn; for (const S in fn) if (!(fn[S] < 1)) bad.push(`finger: ${S} hand's curled fingers fanned out, not closed in (${fn[S]} of their knuckles' spread)`); }
          if (sk) { info.skin = sk; for (const S of ['L', 'R']) if (!(sk[S][0] < 6 && sk[S][1] < 3.5)) bad.push(`finger: ${S} hand's skin in shards (${sk[S][0]}% inside out, ${sk[S][1]}% of its edges folded sharp)`); }
          if (id === 'finger' && !(shape && shape.length === 5 && shape[2] < 0.05 && shape[1] > 0.5 && shape[3] > 0.5 && shape[4] > 0.5)) bad.push('finger: not made on his own fingers: ' + JSON.stringify(shape));
          step(10);
          ['L', 'R'].forEach((S, k) => { const hp = rag.handPose['lArm' + S], dq = hp.q.angleTo(q0[k]); if (hp.fc || hp.thumbAt || dq > 0.02) bad.push(`${id}: ${S} hand not let go after it (${JSON.stringify({ fc: !!hp.fc, thumb: !!hp.thumbAt, dq })})`); });
          if (rag.handsPre) bad.push(id + ': its hand hook left on the body');
        }
        // (EACH FINGER ALONE, the owner's brief §4/§8 (hands stage 6): each finger curled on its own with the rest open, the
        // skin measured in the hand's own frame: the curled finger's tip moves (over a quarter of the hand's length), every
        // other finger's own skin and the palm's stay where they were (1.5mm), and no finger's bones reach more than 0.16
        // of the hand's length back into the palm (the crease over its knuckle, not the palm pulled about))
        { const mesh = rag.mesh, geo = mesh.geometry, pos = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, DG = ['thumb', 'index', 'middle', 'ring', 'pinky'], FN = ['index', 'middle', 'ring', 'little'], v = new T.Vector3(), M = new T.Matrix4(); info.alone = {};
          for (const S of ['L', 'R']) { const side = 'lArm' + S, D = rag.digits && rag.digits[side]; if (!D) continue; const h = D.h, F = h.frame, dOf = new Map(); ['thumb', ...FN].forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) dOf.set(h.roles[dn + sg], d); });
            // (each joint's half-turn bone (js/rig.js, tools/rig/detail.py <digit>_j<1-3>_<side>) is its digit's too)
            mesh.skeleton.bones.forEach((b, i) => { const m = b.name.match(/^(thumb|index|middle|ring|little)_j\d_([lr])$/); if (m && m[2] === S.toLowerCase() && !dOf.has(i)) dOf.set(i, ['thumb', ...FN].indexOf(m[1])); });
            const H = [], sh = []; for (let i = 0; i < pos.count; i++) { if (Math.hypot(pos.getX(i) - F.wrist[0], pos.getY(i) - F.wrist[1], pos.getZ(i) - F.wrist[2]) > 1.3 * F.HL) continue; const w5 = [0, 0, 0, 0, 0]; for (let c = 0; c < 4; c++) { const d = dOf.get(SI.getComponent(i, c)); if (d !== undefined) w5[d] += SW.getComponent(i, c); } H.push(i); sh.push(w5); }
            let reach = 0; H.forEach((i, k) => { for (let d = 1; d < 5; d++) if (sh[k][d] > 0.05) { const Fi = h.fingers[FN[d - 1]]; reach = Math.max(reach, -((pos.getX(i) - Fi.mcp[0]) * Fi.d[0] + (pos.getY(i) - Fi.mcp[1]) * Fi.d[1] + (pos.getZ(i) - Fi.mcp[2]) * Fi.d[2]) / F.HL); } });
            const z = { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }, hold = (shape) => { for (let i = 0; i < 20; i++) { A.poseHand(rag, side, shape, 1); step(1); } };
            const snap = () => { RS.scene.updateMatrixWorld(true); mesh.skeleton.update(); M.copy(mesh.skeleton.bones[h.hand].matrixWorld).invert(); const o = new Float32Array(H.length * 3); H.forEach((i, k) => { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(M); o.set([v.x, v.y, v.z], k * 3); }); return o; };
            // (hands whose fingers drag their neighbours (js/rig.js D.couple: the hands made again as one skin): the drag off for
            // this, which is about one finger's own skin; the drag itself is tests/tommyhands.test.mjs's)
            const cp0 = D.couple; if (D.rest) D.couple = [0, 0, 0, 0];
            hold(z); const P0 = snap(), res = [];
            for (let d = 1; d < 5; d++) { hold({ ...z, [DG[d]]: 1 }); const P1 = snap(); let tip = 0, oth = 0;
              H.forEach((i, k) => { const m = Math.hypot(P1[k * 3] - P0[k * 3], P1[k * 3 + 1] - P0[k * 3 + 1], P1[k * 3 + 2] - P0[k * 3 + 2]), dig = sh[k][0] + sh[k][1] + sh[k][2] + sh[k][3] + sh[k][4];
                if (sh[k][d] > 0.9) tip = Math.max(tip, m); else if (sh[k][d] < 0.01 && (dig > 0.9 || dig < 0.01)) oth = Math.max(oth, m); });
              res.push([Math.round(tip * 1000), +(oth * 1000).toFixed(1)]);
              if (!(tip > 0.25 * F.HL)) bad.push(`alone: ${S} ${FN[d - 1]} curled on its own moved its tip only ${Math.round(tip * 1000)}mm`);
              if (!(oth < 0.0015)) bad.push(`alone: ${S} ${FN[d - 1]} curled on its own moved the palm's or another finger's skin ${(oth * 1000).toFixed(1)}mm`); }
            if (reach > 0.16) bad.push(`alone: ${S} a finger's bones reach ${reach.toFixed(2)} of the hand back into the palm`);
            info.alone[S] = { reach: +reach.toFixed(2), f: res }; A.releaseHand(rag, side); if (D.rest) D.couple = cp0; }
          step(5); }
        pup.dispose(); step(2); return { bad, info };
      }, { ch, all });
      console.log(`  ${ch}: ${JSON.stringify(r.info || {})}${r.bad.length ? ' BAD ' + r.bad.join('; ') : ''}`);
      for (const x of r.bad) C.ok(false, `${ch}: ${x}`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
