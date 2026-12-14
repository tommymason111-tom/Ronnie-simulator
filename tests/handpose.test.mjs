// EVERY HAND IN EVERY SHAPE (the owner, 2026-12-12: "test every finger individually through its natural range of movement
// ... open palms, closed fists, pointing, gripping and individual finger gestures ... from multiple angles"): each rigged
// character's two hands held up in front of the chest, shown back and palm, in each of the game's hand shapes
// (js/anatomy.js HAND_SHAPES) and each finger bent on its own, the hand's own skin measured as drawn against the model:
//   - stretched: a triangle's edge more than STRETCH times its length in the model (scaled by the hand's middle one);
//   - squashed: an edge under SQUASH of its length (a finger folded into itself);
//   - turned over: a triangle facing more than ~100 degrees off the way its bone turned it (skin inside out);
//   - the hand's own skin: at most MAX_BAD of its triangles any of these, in any shape.
// SHOTS=dir: every shape's close-ups (back and palm), and <who>_hands.jpg sheets via tools/handsheet.py.
// HAND_TRIW=1 (with RS_SS=rs_triw=1): which bones the worst-stretched skin is on, per pose (back view).
// HAND_WHO=ronnie,lewis: some of them. HAND_SHAPES=open,fist: some shapes. HAND_V=1: every shape's numbers.
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

const STRETCH = 2.5, SQUASH = 0.2, MAX_BAD = 0.0099;
const SQUAD_SRC = fs.readFileSync(path.join(ROOT, 'js/squad.js'), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC))
  .concat(fs.readFileSync(path.join(ROOT, 'js/tommy.js'), 'utf8').includes('assets/squad/tommy_rig.glb') ? ['tommy'] : []);
// (the game's shapes, then each finger bent alone (the rest open), then the thumb across the palm)
const SHAPES = [['flat', { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 }], 'open', 'fist', 'point', 'finger', 'peace', 'ok', 'grip',
  ['thumb only', { thumb: 1, index: 0.1, middle: 0.12, ring: 0.14, pinky: 0.16 }], ['index only', { thumb: 0.15, index: 1, middle: 0.12, ring: 0.14, pinky: 0.16 }],
  ['middle only', { thumb: 0.15, index: 0.1, middle: 1, ring: 0.14, pinky: 0.16 }], ['ring only', { thumb: 0.15, index: 0.1, middle: 0.12, ring: 1, pinky: 0.16 }],
  ['little only', { thumb: 0.15, index: 0.1, middle: 0.12, ring: 0.14, pinky: 1 }]];

export default async function run() {
  const C = checker('handpose');
  const WHO = process.env.HAND_WHO ? process.env.HAND_WHO.split(',') : RIGGED, SHOTS = process.env.SHOTS || '';
  const shapes = process.env.HAND_SHAPES ? SHAPES.filter(s => process.env.HAND_SHAPES.split(',').includes(Array.isArray(s) ? s[0] : s)) : SHAPES;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    for (const who of WHO) {
      const r = await p.evaluate(async ([who, shapes, STRETCH, SQUASH, shots, dbg]) => {
        RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_rig', '1');
        const T = RS.THREE, P = RS.player, A = await import('./js/anatomy.js');
        const at = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at.y = 0;
        const av = RS.net.makeAvatar({ id: 'hp_' + who, name: who, char: who });
        const pose0 = { t: 'p', c: who, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x + 0.25, 1, at.z], rh: [at.x - 0.25, 1.0, at.z], s: 1, st: 0, flat: 1 };
        for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig && av.c.rag.clips); i++) { await new Promise(r => setTimeout(r, 100)); RS.sim(1 / 30); av.update(1 / 30, pose0); }
        const rag = av.c && av.c.rag; if (!rag || !rag.mesh) return { err: 'no body for ' + who };
        const mesh = rag.mesh, base = rag.qlod ? rag.qlod.base : mesh.geometry, sk = mesh.skeleton;
        const B = base.attributes.position, ix = base.index.array, si = base.attributes.skinIndex, sw = base.attributes.skinWeight;
        const main = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; bk = si.getComponent(v, k); } } return bk; };
        // (each hand's skin: its points mostly on the hand's own bones, by name)
        const names = sk.bones.map(b => b.name || ''), handB = (s) => names.map(n => n === 'hand_' + s || n === 'fingers_' + s || n === 'middle_' + s || (n.endsWith('_' + s) && ['palm', 'hand', 'thumb', 'index', 'middle', 'ring', 'little'].includes(n.split('_')[0])));
        const hands = {}; for (const [side, s] of [['lArmR', 'r'], ['lArmL', 'l']]) { const hb = handB(s), set = new Set(); for (let v = 0; v < B.count; v++) { let w = 0; for (let k = 0; k < 4; k++) if (hb[si.getComponent(v, k)]) w += sw.getComponent(v, k); if (w >= 0.5) set.add(v); }
          const tris = []; for (let t = 0; t < ix.length; t += 3) if (set.has(ix[t]) && set.has(ix[t + 1]) && set.has(ix[t + 2])) tris.push(t);
          const dg = (v) => { const n = names[main(v)], m = n.match(/^(thumb|index|middle|ring|little)_/); return m ? m[1] : 'palm'; };
          hands[side] = { tris, dg }; }
        const _v = new T.Vector3(), _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), a = new T.Vector3(), b2 = new T.Vector3(), n0 = new T.Vector3(), n1 = new T.Vector3();
        const measure = (side) => {
          RS.renderer.render(RS.scene, RS.player.camera);
          const g0 = mesh.geometry; mesh.geometry = base; RS.scene.updateMatrixWorld(true); sk.update();
          const R = sk.bones.map((bn, k) => { _m.copy(mesh.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[k]).multiply(mesh.bindMatrix); _m.decompose(_p, _q, _s); return _q.clone(); });
          const X = new Map(), pos = (v) => { let x = X.get(v); if (!x) { x = mesh.getVertexPosition(v, new T.Vector3()); X.set(v, x); } return x; };
          const { tris, dg } = hands[side], his = [], los = [], flips = [];
          for (const t of tris) { const v3 = [ix[t], ix[t + 1], ix[t + 2]]; let hi = 0, lo = Infinity, ok = true;
            for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { a.fromBufferAttribute(B, v3[i]); b2.fromBufferAttribute(B, v3[j]); const l0 = a.distanceTo(b2); if (l0 < 2e-4) { ok = false; break; } const k = pos(v3[i]).distanceTo(pos(v3[j])) / l0; hi = Math.max(hi, k); lo = Math.min(lo, k); }
            if (!ok) continue; his.push([hi, t]); los.push([lo, t]);
            a.fromBufferAttribute(B, v3[1]).sub(_v.fromBufferAttribute(B, v3[0])); b2.fromBufferAttribute(B, v3[2]).sub(_v); n0.crossVectors(a, b2);
            a.subVectors(pos(v3[1]), pos(v3[0])); b2.subVectors(pos(v3[2]), pos(v3[0])); n1.crossVectors(a, b2);
            if (n0.lengthSq() < 1e-14 || n1.lengthSq() < 1e-14) continue; n0.normalize().applyQuaternion(R[main(v3[0])]); if (n0.dot(n1.normalize()) < -0.2) flips.push(t); }
          mesh.geometry = g0;
          if (sessionStorage.getItem('rs_triw')) { const si = base.getAttribute('skinIndex'), sw = base.getAttribute('skinWeight'), cnt = {}; globalThis.__SAMEG = g0 === base;
            for (const [h, t] of his.slice().sort((x, y) => y[0] - x[0]).slice(0, 60)) for (let j = 0; j < 3; j++) { const v = ix[t + j];
              const k = [0, 1, 2, 3].map(c => [sk.bones[si.getComponent(v, c)].name, +sw.getComponent(v, c).toFixed(2)]).filter(x => x[1] > 0.05).map(x => x.join('=')).join(' '); cnt[k] = (cnt[k] || 0) + 1; }
            globalThis.__TRIWOUT = Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 14); }
          const med = his.map(x => x[0]).sort((x, y) => x - y)[his.length >> 1] || 1, torn = his.filter(x => x[0] / med > STRETCH).map(x => x[1]), sq = los.filter(x => x[0] / med < SQUASH).map(x => x[1]);
          const where = (L) => { const o = {}; for (const t of L) { const w = dg(ix[t]); o[w] = (o[w] || 0) + 1; } return Object.entries(o).map(([k, v]) => k + ':' + v).join(' '); };
          const bad = new Set([...torn, ...sq, ...flips]); lastBad = { X, torn, flips };
          return { n: his.length, torn: torn.length, sq: sq.length, flip: flips.length, bad: bad.size, worst: +(his.reduce((m, x) => Math.max(m, x[0] / med), 0)).toFixed(2), at: where([...bad]) };
        };
        let lastBad = null;
        const hidden = []; if (shots) RS.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) && o !== mesh && o.visible) { hidden.push(o); o.visible = false; } });
        const cam = new T.PerspectiveCamera(34, 1, 0.01, 10), shotsOut = [];
        const out = [], fwd = new T.Vector3(Math.sin(rag.yaw), 0, Math.cos(rag.yaw)), right = new T.Vector3(fwd.z, 0, -fwd.x);
        for (const [side, S] of [['lArmR', 'R'], ['lArmL', 'L']]) {
          const sx = S === 'R' ? -1 : 1;      // (the right arm's side of the body: -x in the body's own frame)
          // (the hand up in front of its shoulder, at chest height)
          const hand = at.clone().addScaledVector(right, -0.17 * sx).addScaledVector(fwd, 0.32); hand.y = 1.28 * (rag.height || 1.75) / 1.75;
          const pose = { ...pose0, [S === 'R' ? 'rh' : 'l']: hand.toArray(), [S === 'R' ? 'l' : 'rh']: (S === 'R' ? pose0.l : pose0.rh) };
          for (const sh of shapes) { const name = Array.isArray(sh) ? sh[0] : sh, shape = Array.isArray(sh) ? sh[1] : sh;
            for (const face of ['back', 'palm']) {
              const back = face === 'back' ? fwd.clone() : fwd.clone().negate();
              rag.handsPre = (r) => A.poseHand(r, side, shape, 1, new T.Vector3(0, 1, 0), back);
              // (the upper arm down and forward, the forearm up: the hand up in front of the shoulder, as presented to a camera)
              for (let i = 0; i < 20; i++) { rag.aim('uArm' + S, sx * 0.12, -0.72, 0.68); rag.aim(side, sx * 0.04, 0.96, 0.25); rag.animate(1 / 30); rag.sync(); }
              const DQ = rag.digits && rag.digits[side] ? rag.digits[side].q : null, qa = DQ ? Array.from({ length: 15 }, (_, k) => Math.round(2 * Math.acos(Math.min(1, Math.abs(DQ[k * 4 + 3]))) * 57.3)) : null;
              const m = measure(side); out.push({ side: S, shape: name, face, qa, ...m, triw: globalThis.__TRIWOUT });
              if (shots) { RS.scene.updateMatrixWorld(true); const c = rag.grip(side, new T.Vector3()).add(new T.Vector3(0, 0.03, 0));
                cam.position.copy(c).addScaledVector(fwd, 0.5); cam.lookAt(c); cam.updateMatrixWorld();
                let ov = null; if (dbg && lastBad) { const L = [...lastBad.torn.map(t => [t, 0]), ...lastBad.flips.map(t => [t, 1])], pa = new Float32Array(L.length * 9), ca = new Float32Array(L.length * 9);
                  L.forEach(([t, kd], q) => { for (let j = 0; j < 3; j++) { const x = lastBad.X.get(ix[t + j]); pa.set([x.x, x.y, x.z], (q * 3 + j) * 3); ca.set(kd ? [0.1, 0.4, 1] : [1, 0, 0], (q * 3 + j) * 3); } });
                  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(pa, 3)); gg.setAttribute('color', new T.BufferAttribute(ca, 3));
                  ov = new T.Mesh(gg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.75 })); ov.matrixAutoUpdate = false; ov.matrix.copy(mesh.matrixWorld); ov.renderOrder = 9; RS.scene.add(ov); ov.updateMatrixWorld(true); }
                const dots = []; if (dbg && rag.digits && rag.digits[side]) { const D = rag.digits[side], hb = rag.bones[rag.handBone[side]], gq = new T.Matrix4();
                  // (the joints as posed: each pivot carried by the digit chain's own matrices (rig.js FC))
                  const k = rag.rig.skin, C6 = k && k.fc ? k.fc[side] : null;
                  D.piv.forEach((pv, q) => { const m = new T.Mesh(new T.SphereGeometry(0.0025, 8, 6), new T.MeshBasicMaterial({ color: q < 3 ? 0x00ff00 : 0xffff00, depthTest: false })); m.renderOrder = 10;
                    const w = pv.clone(); if (C6) w.applyMatrix4(C6[q % 3 === 0 ? 0 : q]); m.position.copy(w).applyMatrix4(mesh.matrixWorld); RS.scene.add(m); dots.push(m); }); }
                RS.renderer.setSize(360, 360, false); RS.renderer.setClearColor(0x2a3440, 1); RS.renderer.render(RS.scene, cam); shotsOut.push([`${who}_${S}_${name.replace(/ /g, '-')}_${face}`, RS.renderer.domElement.toDataURL('image/jpeg', 0.86)]);
                // (and from the thumb's side, once a shape: how far each finger bends)
                if (face === 'back') { cam.position.copy(c).addScaledVector(right, -0.5 * sx).addScaledVector(fwd, 0.08); cam.lookAt(c); cam.updateMatrixWorld(); RS.renderer.render(RS.scene, cam); shotsOut.push([`${who}_${S}_${name.replace(/ /g, '-')}_side`, RS.renderer.domElement.toDataURL('image/jpeg', 0.86)]); }
                if (ov) { RS.scene.remove(ov); ov.geometry.dispose(); } for (const m of dots) RS.scene.remove(m); }
            } }
          rag.handsPre = null; }
        for (const o of hidden) o.visible = true;
        try { av.dispose && av.dispose(); } catch (e) {}
        return { out, shots: shotsOut, digits: rag.digits ? Object.keys(rag.digits) : [] };
      }, [who, shapes, STRETCH, SQUASH, !!SHOTS, !!process.env.HAND_DBG]);
      if (r.err) { C.ok(false, r.err); continue; }
      for (const s of r.shots || []) fs.writeFileSync(path.join(SHOTS, s[0] + '.jpg'), Buffer.from(s[1].split(',')[1], 'base64'));
      C.ok(r.digits.length === 2, `${who}: the game found the fingers of only ${r.digits.length} hand(s) (${r.digits.join(', ') || 'none'})`);
      let worst = { bad: 0 }, tot = 0, totN = 0;
      for (const m of r.out) { tot += m.bad; totN += m.n; if (m.bad / m.n > worst.bad / Math.max(1, worst.n || 1)) worst = m;
        const f = m.bad / m.n > MAX_BAD; if (f || process.env.HAND_V) console.log(`  ${who} ${m.side} ${m.shape} (${m.face}): ${m.bad}/${m.n} bad (stretched ${m.torn}, squashed ${m.sq}, inside out ${m.flip}; ${m.at}) worst ${m.worst}x${m.qa ? ' joints ' + m.qa.join(',') : ''}`);
        if (m.triw && process.env.HAND_TRIW && m.face === 'back') console.log('     worst-stretched skin on:', m.triw.map(x => x[0] + ' x' + x[1]).join(' | '));
        C.ok(!f, `${who}'s ${m.side === 'R' ? 'right' : 'left'} hand, ${m.shape} (${m.face} shown): ${(100 * m.bad / m.n).toFixed(1)}% of its skin stretched, squashed or inside out (at most ${(100 * MAX_BAD).toFixed(1)}%)`); }
      console.log(`  ${who}: ${(100 * tot / Math.max(1, totN)).toFixed(2)}% of hand skin bad over ${r.out.length} poses`);
    }
    C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
