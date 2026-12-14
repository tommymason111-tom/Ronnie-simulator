// THE HANDS UP CLOSE (the owner, 2026-12-12: "all fingers should be tested too so there is no stretching or errors"):
// every rigged character's two hands, open and closed round a spread of things (a pint, a mug, a phone, a mic, a rod, a
// bowl, two foods), the hand's own skin (rag.digits: the palm and every digit) skinned as drawn and measured against the
// model it was made from, triangle by triangle:
//   - stretched: no triangle's edge more than STRETCH (2.5x) its length in the model (scaled by the hand's middle
//     triangle, as rig.test.mjs: a body can be scaled); at most MAX_TORN of the hand's triangles (the owner: under 1%);
//   - turned over: no triangle facing more than ~100 degrees off the way its own bone turned it;
//   - squashed: no triangle's edge shrunk to under a fifth (a finger folded into itself).
// FINGER_WHO=ronnie,tommy: some of them. SHOTS=dir: close-ups of each hand in each pose (390x844) and a sheet per
// character (<who>_hands.jpg via tools/sheet.py if there; the pngs anyway).
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

const STRETCH = 2.5, SQUASH = 0.2, MAX_TORN = 0.0099, MAX_FLIP = 0.0099, MAX_TILT = 8;
const SQUAD_SRC = fs.readFileSync(path.join(ROOT, 'js/squad.js'), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC))
  .concat(fs.readFileSync(path.join(ROOT, 'js/tommy.js'), 'utf8').includes('assets/squad/tommy_rig.glb') ? ['tommy'] : []);
const PROPS = { phone: 'squad', rod: 'squad', bowl: 'attack', mic: 'attack', mug: 'squad' };
const SHOTS = process.env.SHOTS || '';

export default async function run() {
  const C = checker('fingers');
  const WHO = process.env.FINGER_WHO ? process.env.FINGER_WHO.split(',') : RIGGED;
  const config = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
  const foods = [...config.slice(config.indexOf('export const FOODS')).split('\n};')[0].matchAll(/^\s{2}(\w+):\s*\{/gm)].map(m => m[1]);
  const ITEMS = ['open', 'pint', ...Object.keys(PROPS), ...foods.slice(0, 2)];
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    if (process.env.FINGER_THENAR) await p.addInitScript((v) => { try { sessionStorage.setItem('rs_thenar', v); } catch (e) {} }, process.env.FINGER_THENAR);
    if (process.env.FINGER_TB) await p.addInitScript((v) => { try { sessionStorage.setItem('rs_thumbband', v); } catch (e) {} }, process.env.FINGER_TB);
    if (process.env.FINGER_SMOOTH) await p.addInitScript((v) => { try { sessionStorage.setItem('rs_handsmooth', v); } catch (e) {} }, process.env.FINGER_SMOOTH);
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const frames = {};
    for (const who of WHO) {
      const r = await p.evaluate(async ([who, ITEMS, PROPS, STRETCH, SQUASH, shots, dbg, useBase, camD]) => {
        RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_rig', '1');
        const T = RS.THREE, P = RS.player, G = await import('./js/grips.js'), F = await import('./js/foods.js'), SQ = await import('./js/squad.js');
        const make = (type) => { const k = PROPS[type]; try { return k === 'squad' ? SQ.makeProp(type, 1) : k === 'attack' ? SQ.attackProp(type) : new F.Item(type).obj; } catch (e) { return null; } };
        const at = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at.y = 0;
        const av = RS.net.makeAvatar({ id: 'ft_' + who, name: who, char: who });
        const pose = { t: 'p', c: who, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x + 0.25, 1.05, at.z - 0.3], rh: [at.x - 0.25, 1.05, at.z - 0.3], s: 1, st: 0, flat: 1 };      // (both hands out in front at waist height)
        for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig && av.c.rag.clips); i++) { await new Promise(r => setTimeout(r, 100)); RS.sim(1 / 30); av.update(1 / 30, pose); }
        const rag = av.c && av.c.rag;
        if (!rag || !rag.digits || !rag.digits.lArmR || !rag.digits.lArmL) { try { av.dispose && av.dispose(); } catch (e) {} return { err: 'no fingers worked out for ' + who };
        }
        const Q = await import('./js/quality.js'); const tierInfo = Q.quality.tier + ' drawn ' + (rag.mesh.geometry.index.count / 3) + ' tris, model ' + ((rag.qlod ? rag.qlod.base : rag.mesh.geometry).index.count / 3);
        const mesh = rag.mesh, base = rag.qlod ? rag.qlod.base : mesh.geometry, sk = mesh.skeleton;
        const B = base.attributes.position, ix = base.index.array, si = base.attributes.skinIndex, sw = base.attributes.skinWeight;
        const main = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; bk = si.getComponent(v, k); } } return bk; };
        // (each hand's triangles: all three points on its skin)
        const hands = {}; for (const side of ['lArmR', 'lArmL']) { const H = rag.digits[side].h.skin, set = new Set(Array.from(H)), tris = [];
          for (let t = 0; t < ix.length; t += 3) if (set.has(ix[t]) && set.has(ix[t + 1]) && set.has(ix[t + 2])) tris.push(t);
          const D = rag.digits[side], M = D.h.model, part = new Map(); Array.from(H).forEach((v, q) => { let bp = 0, bw = 0; for (let c = 0; c < 4; c++) if (M.pw[q * 4 + c] > bw) { bw = M.pw[q * 4 + c]; bp = M.pi[q * 4 + c]; } part.set(v, bp ? ['thumb', 'index', 'middle', 'ring', 'little'][Math.floor((bp - 1) / 3)] || 'palm' : 'palm'); });
          hands[side] = { tris, part }; }
        const _v = new T.Vector3(), _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), a = new T.Vector3(), b2 = new T.Vector3(), n0 = new T.Vector3(), n1 = new T.Vector3();
        const measure = (side) => {
          RS.renderer.render(RS.scene, RS.player.camera);      // (the skin worked out for this frame first, as drawing it does: else its bones are last frame's)
          const g0 = mesh.geometry; mesh.geometry = base; RS.scene.updateMatrixWorld(true); sk.update();
          const R = sk.bones.map((bn, k) => { _m.copy(mesh.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[k]).multiply(mesh.bindMatrix); _m.decompose(_p, _q, _s); return _q.clone(); });
          const X = new Map(), pos = (v) => { let x = X.get(v); if (!x) { x = mesh.getVertexPosition(v, new T.Vector3()); X.set(v, x); } return x; };
          const { tris, part } = hands[side], his = [], los = [], flips = [];
          for (const t of tris) { const v3 = [ix[t], ix[t + 1], ix[t + 2]]; let hi = 0, lo = Infinity, ok = true;
            for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { a.fromBufferAttribute(B, v3[i]); b2.fromBufferAttribute(B, v3[j]); const l0 = a.distanceTo(b2); if (l0 < 2e-4) { ok = false; break; } const k = pos(v3[i]).distanceTo(pos(v3[j])) / l0; hi = Math.max(hi, k); lo = Math.min(lo, k); }
            if (!ok) continue; his.push([hi, t]); los.push([lo, t]);
            a.fromBufferAttribute(B, v3[1]).sub(_v.fromBufferAttribute(B, v3[0])); b2.fromBufferAttribute(B, v3[2]).sub(_v); n0.crossVectors(a, b2);
            a.subVectors(pos(v3[1]), pos(v3[0])); b2.subVectors(pos(v3[2]), pos(v3[0])); n1.crossVectors(a, b2);
            if (n0.lengthSq() < 1e-14 || n1.lengthSq() < 1e-14) continue; n0.normalize().applyQuaternion(R[main(v3[0])]);
            if (n0.dot(n1.normalize()) < -0.2) flips.push(t); }
          // (the hand's frame as posed, in the body's own frame (its yaw taken off): wrist-to-knuckles, little-to-index, the palm's facing)
          // (the hand's frame: its bind frame from the scan (palm's middle to the four fingers', little finger to first)
          // turned as the hand's own bone is turned now: the wrist's turn, not how far the fingers are curled)
          const cenB = (want) => { const c = new T.Vector3(); let k = 0; for (const [v, w] of part) if (want(w)) { c.add(_v.fromBufferAttribute(B, v)); k++; } return k ? c.divideScalar(k) : null; };
          const cP = cenB(w => w === 'palm'), cF = cenB(w => w === 'index' || w === 'middle' || w === 'ring' || w === 'little'), cI = cenB(w => w === 'index'), cL = cenB(w => w === 'little');
          let frame = null; if (cP && cF && cI && cL) { const Rh = R[rag.handBone[side]], mq = mesh.getWorldQuaternion(new T.Quaternion()), ry = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -(rag.yaw || 0)), tq = ry.multiply(mq).multiply(Rh);
            const al0 = cF.clone().sub(cP).normalize(), ac0 = cI.clone().sub(cL).normalize(), al = al0.clone().applyQuaternion(tq), ac = ac0.clone().applyQuaternion(tq), nm = al.clone().cross(ac).normalize();
            const bq = rag.parts[side].body.quaternion, fd = rag.parts[side].def.dir.clone().applyQuaternion(new T.Quaternion(bq.x, bq.y, bq.z, bq.w)).applyAxisAngle(new T.Vector3(0, 1, 0), -(rag.yaw || 0)).normalize();
            frame = { fore: fd.toArray().map(x => +x.toFixed(3)), along: al.toArray().map(x => +x.toFixed(3)), across: ac.toArray().map(x => +x.toFixed(3)), palm: nm.toArray().map(x => +x.toFixed(3)) }; }
          mesh.geometry = g0;
          const med = his.map(x => x[0]).sort((x, y) => x - y)[his.length >> 1] || 1;
          const torn = his.filter(x => x[0] / med > STRETCH), sq = los.filter(x => x[0] / med < SQUASH);
          const pairs = (L) => { const o = {}; for (const [, t] of L) { const k = [...new Set([part.get(ix[t]), part.get(ix[t + 1]), part.get(ix[t + 2])])].sort().join('+'); o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ':' + v).join(' '); };
          const where = (L) => { const o = {}; for (const [, t] of L) { const w = part.get(ix[t]); o[w] = (o[w] || 0) + 1; } return Object.entries(o).map(([k, v]) => k + ':' + v).join(' '); };
          const worst = his.reduce((m, x) => Math.max(m, x[0] / med), 0);
          last = { X, torn: torn.map(x => x[1]), flips }; return { pairs: pairs(torn), frame, n: his.length, torn: torn.length, sq: sq.length, flip: flips.length, worst: +worst.toFixed(2), tornAt: where(torn), sqAt: where(sq), flipAt: where(flips.map(t => [0, t])) };
        };
        let last = null;
        const shotsOut = [], hidden = [];
        if (shots) RS.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) && o !== mesh && o.visible) { hidden.push(o); o.visible = false; } });
        const shoot = (name, side, extra) => { const cam = new T.PerspectiveCamera(30, 390 / 844, 0.01, 10), hb = rag.bones[rag.handBone[side]], ctr = hb.getWorldPosition(new T.Vector3());
          if (extra) { extra.visible = true; ctr.lerp(new T.Vector3().setFromMatrixPosition(extra.matrixWorld), 0.3); }
          let ov = null; if (dbg && last) { const L = [...last.torn.map(t => [t, 0]), ...last.flips.map(t => [t, 1])], pa = new Float32Array(L.length * 9), ca = new Float32Array(L.length * 9);
            L.forEach(([t, kd], q) => { for (let j = 0; j < 3; j++) { const x = last.X.get(ix[t + j]); pa.set([x.x, x.y, x.z], (q * 3 + j) * 3); ca.set(kd ? [0.1, 0.4, 1] : [1, 0, 0], (q * 3 + j) * 3); } });
            const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(pa, 3)); gg.setAttribute('color', new T.BufferAttribute(ca, 3));
            ov = new T.Mesh(gg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthTest: false, transparent: true, opacity: 0.6 })); ov.matrixAutoUpdate = false; ov.matrix.copy(mesh.matrixWorld); ov.renderOrder = 9; RS.scene.add(ov); ov.updateMatrixWorld(true); }
          const gDrawn = mesh.geometry; if (useBase) mesh.geometry = base;
          for (const [k, dir] of [['a', [0.6, 0.3, 1]], ['b', [-0.6, 0.5, -0.4]], ['c', [0.1, -0.8, 0.6]]]) { const dv = new T.Vector3(...dir).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), rag.yaw || 0);
            cam.position.copy(ctr).addScaledVector(dv, camD); cam.lookAt(ctr); cam.updateMatrixWorld(); RS.renderer.setSize(390, 844, false); RS.renderer.setClearColor(0x2a3440, 1); RS.renderer.render(RS.scene, cam);
            shotsOut.push([name + '_' + k, RS.renderer.domElement.toDataURL('image/jpeg', 0.85)]); }
          mesh.geometry = gDrawn; if (ov) { RS.scene.remove(ov); ov.geometry.dispose(); } };
        const out = [];
        for (const side of ['lArmR', 'lArmL']) { const L = side === 'lArmL', sx = L ? -1 : 1;
          for (const type of ITEMS) {
            let obj = null;
            if (type !== 'open') { if (!G.gripOf(type)) { out.push({ side, type, err: 'no hold' }); continue; } obj = make(type); if (!obj) { out.push({ side, type, err: 'no model' }); continue; } RS.scene.add(obj); obj.scale.setScalar(1); obj.traverse(o => { o.visible = true; }); }
            // (as the game moves a player: their head and hands sent, the body's own clips, gait and holds placing the rest)
            for (let i = 0; i < 30; i++) { if (obj) G.holdItem(rag, side, obj, type); RS.sim(1 / 30); av.update(1 / 30, pose); }
            const bk = rag.holds && rag.holds[side] && rag.holds[side].bake, thA = bk && bk.q ? [0, 1, 2].map(k => Math.round(2 * Math.acos(Math.min(1, Math.abs(bk.q[k * 4 + 3]))) * 57.3)) : null;
            const m = measure(side); out.push({ side, type, thA, ...m });
            if (shots && (type === 'open' || type === 'pint' || type === 'phone' || type === 'mic')) shoot(who + '_' + (L ? 'L' : 'R') + '_' + type, side, obj);
            if (obj) { G.releaseItem(rag, side); for (let i = 0; i < 20; i++) { RS.sim(1 / 30); av.update(1 / 30, pose); } RS.scene.remove(obj); }
          } }
        for (const o of hidden) o.visible = true;
        try { av.dispose && av.dispose(); } catch (e) {}
        return { out, shots: shotsOut, tierInfo };
      }, [who, ITEMS, PROPS, STRETCH, SQUASH, !!SHOTS, !!process.env.FINGER_DBG, !!process.env.FINGER_BASE, +(process.env.FINGER_CAMD || 0.55)]);
      if (r.err) { C.ok(false, r.err); continue; }
      console.log(`  ${who}: quality ${r.tierInfo}`);
      for (const s of r.shots || []) fs.writeFileSync(path.join(SHOTS, s[0] + '.jpg'), Buffer.from(s[1].split(',')[1], 'base64'));
      let tT = 0, tN = 0, tS = 0, tF = 0, worst = 0;
      for (const m of r.out) {
        if (m.err) { console.log(`  ${who} ${m.side} ${m.type}: ${m.err}`); continue; }
        if (m.frame) (frames[m.side + ' ' + m.type] = frames[m.side + ' ' + m.type] || []).push([who, m.frame]);
        tT += m.torn; tN += m.n; tS += m.sq; tF += m.flip; worst = Math.max(worst, m.worst);
        const bad = m.torn / m.n > MAX_TORN || m.flip / m.n > MAX_FLIP || m.sq / m.n > MAX_TORN;
        if (bad || process.env.FINGER_V) console.log(`  ${who} ${m.side === 'lArmL' ? 'L' : 'R'} ${m.type}: thumb ${m.thA} stretched ${m.torn}/${m.n} (${m.pairs}) worst ${m.worst}x, squashed ${m.sq} (${m.sqAt}), turned over ${m.flip} (${m.flipAt})`);
        C.ok(m.torn / m.n <= MAX_TORN, `${who} ${m.side === 'lArmL' ? 'left' : 'right'} hand, ${m.type}: ${(100 * m.torn / m.n).toFixed(2)}% of its skin stretched past ${STRETCH}x (at most ${(100 * MAX_TORN).toFixed(2)}%)`);
        C.ok(m.sq / m.n <= MAX_TORN, `${who} ${m.side === 'lArmL' ? 'left' : 'right'} hand, ${m.type}: ${(100 * m.sq / m.n).toFixed(2)}% of its skin squashed under ${SQUASH}x`);
        C.ok(m.flip / m.n <= MAX_FLIP, `${who} ${m.side === 'lArmL' ? 'left' : 'right'} hand, ${m.type}: ${(100 * m.flip / m.n).toFixed(2)}% of its skin turned inside out`);
      }
      console.log(`  ${who}: hands ${tN ? (100 * tT / tN).toFixed(2) : '?'}% stretched, ${tN ? (100 * tS / tN).toFixed(2) : '?'}% squashed, ${tN ? (100 * tF / tN).toFixed(2) : '?'}% turned over (worst ${worst.toFixed(2)}x) over ${r.out.length} holds`);
    }
    // (every hand at the same angle in the same pose: each against the squad's middle (the owner: Ronnie's open hand tilted))
    const ang = (u, v) => Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))) * 180 / Math.PI;
    const mid = (L, k) => { const m = [0, 1, 2].map(i => L.map(x => x[1][k][i]).sort((a, b) => a - b)[L.length >> 1]); const l = Math.hypot(...m) || 1; return m.map(x => x / l); };
    for (const [key, L] of Object.entries(frames)) { if (L.length < 3) continue; const ma = mid(L, 'along'), mp = mid(L, 'palm');
      for (const [who, f] of L) { const da = ang(f.along, ma), dp = ang(f.palm, mp);
        if (process.env.FINGER_FR && key.endsWith('open')) console.log(`  ${who} ${key}: fore ${f.fore} along ${f.along} palm ${f.palm}`);
        if (process.env.FINGER_V || da > MAX_TILT || dp > MAX_TILT) console.log(`  ${who} ${key}: hand pointing ${da.toFixed(0)} deg, palm ${dp.toFixed(0)} deg off the squad's`);
        if (key.endsWith(' open')) C.ok(da <= MAX_TILT && dp <= MAX_TILT, `${who}'s ${key.startsWith('lArmL') ? 'left' : 'right'} hand, open, sits ${Math.max(da, dp).toFixed(0)} deg off everyone else's (at most ${MAX_TILT})`); } }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
