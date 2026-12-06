// THE CHIN MOVES WITH THE HEAD (js/rig.js faceRigid; the owner, 2026-12-06: "characters' chins move differently to the
// rest of their head"). Every rigged body (Ronnie, the squad and Tommy), as other players see them, on an upright phone:
// the head turned, nodded and tilted through its range, still, then chewing, then eating (the jaw open wide), then a
// talker's nods and turns. Each frame, the skin as it's drawn (skinned on the CPU, as the GPU does):
//   - THE CHIN (the front of the face from the chin's lowest point up to the mouth, found on the model's own mid-line, not
//     from its bones) is where the head alone puts it, plus the jaw's own turn on its hinge: within MAX_P95 mm for 95% of
//     its points, MAX_DEV for the worst. (Up to 2.31.251 the chin was 10-100% on the neck bone, which turns half as far as
//     the head, and on springs that lagged it: it stayed behind as the head turned, by 2.5-8cm)
//   - THE NECK SEAM below it (from the chin down the front of the neck): 99% of its triangles within MAX_SEAM times their
//     size in the model, and at most MAX_TORN of them past 2.5x (torn), at the far end of a head turn too: the chin rigid
//     on the head must not tear where it meets the neck (the neck takes the turn instead; a short neck takes it sharper)
// CHIN_WHO=ronnie,tommy for some; CHIN_SHOT=<folder>: close-ups of the face mid-turn and talking (front and three-quarter).
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX_P95 = 1.0, MAX_DEV = 3.0, MAX_SEAM = 4.5, MAX_TORN = 0.09;
const SQUAD_SRC = fs.readFileSync(new URL('../js/squad.js', import.meta.url), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC))
  .concat(fs.readFileSync(new URL('../js/tommy.js', import.meta.url), 'utf8').includes('assets/squad/tommy_rig.glb') ? ['tommy'] : []);

export default async function () {
  const C = checker('chin'), b = await launch(), SHOT = process.env.CHIN_SHOT;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); });      // (every body's skin worked out, seen or not: it's measured)
    for (const WHO of (process.env.CHIN_WHO ? process.env.CHIN_WHO.split(',') : RIGGED)) {
      const r = await p.evaluate(async ([WHO, SHOT]) => {
        const T = RS.THREE, out = { phases: {}, shots: [] };
        sessionStorage.setItem('rs_rig', '1'); const av = RS.net.makeAvatar({ id: 'chin_' + WHO, name: WHO.toUpperCase(), char: WHO }); sessionStorage.removeItem('rs_rig');
        for (let i = 0; i < 900 && !(av.c.rag.mesh && av.c.rag.rig); i++) await new Promise(res => setTimeout(res, 50));
        const rag = av.c.rag, k = rag.rig && rag.rig.skin; if (!k) return { err: 'no detailed rig (' + (rag.rig ? 'trial' : 'none') + ')' };
        for (let i = 0; i < 200 && !rag.clips; i++) await new Promise(res => setTimeout(res, 50));
        rag.keepNear = true;      // (the near model: every point)
        const m = rag.mesh, sk = m.skeleton, names = rag.bones.map(bn => bn.name || ''), ND = k.ND, hi = names.indexOf('head');
        // the head's turn on top of whatever the game poses (the body's own frame: yaw, then pitch, then roll)
        const HQ = new T.Quaternion(), an = rag.animate.bind(rag); rag.animate = (dt) => { rag.pose.head.copy(HQ); return an(dt); };
        const fw = new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), base = RS.player.head.clone().addScaledVector(fw, 3); base.y = 0;
        const yaw0 = Math.atan2(-fw.x, -fw.z), q0 = new T.Quaternion().setFromEuler(new T.Euler(0, yaw0 - Math.PI, 0, 'YXZ'));
        let t = 0; const dt = 1 / 60;
        const frame = (o) => { RS.sim(dt, dt); t += dt; const hh = base.clone(); hh.y = 1.62;
          const rh = o.eat ? hh.clone().setY(1.62 * rag.height / 1.68).addScaledVector(new T.Vector3(Math.sin(yaw0), 0, Math.cos(yaw0)), 0.12).add(new T.Vector3(0, -0.08, 0)) : hh.clone().add(new T.Vector3(0.2, -0.55, 0.1));
          if (o.chew && k.face.chew < 0.45 && !o.eat) k.face.chew = 1.6;      // (chewing on: the jaw opens and shuts about twice a second)
          av.update(dt, { t: 'p', c: WHO, h: hh.toArray(), q: q0.toArray(), l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: rh.toArray(), s: 1, st: 0, flat: 1 }); };
        // ---- the points, from the model's own shape (not its bones): the face's mid-line (the scan cut at x = 0) gives the
        // mouth's front and the chin's lowest front point (the last height below the mouth still within 2.5cm of the mouth's
        // front). THE CHIN: every point up to 4.5cm above that, in its front 3cm. THE SEAM: the triangles from there to 7cm
        // down the front of the neck
        const geo = m.geometry, P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, n = P.count, ix = geo.index.array;
        const ha = rag.parts.head.def.a, hy = ha.y, hz = ha.z, ST = 0.003, front = new Map();
        for (let t3 = 0; t3 < ix.length; t3 += 3) { const c = [];
          for (let e = 0; e < 3; e++) { const a = ix[t3 + e], b2 = ix[t3 + (e + 1) % 3], xa = P.getX(a), xb = P.getX(b2); if ((xa > 0) === (xb > 0) || xa === xb) continue;
            const u = xa / (xa - xb); c.push([P.getY(a) + u * (P.getY(b2) - P.getY(a)) - hy, P.getZ(a) + u * (P.getZ(b2) - P.getZ(a)) - hz]); }
          if (c.length !== 2) continue; const N = Math.ceil(Math.abs(c[1][0] - c[0][0]) / ST) + 1;
          for (let i = 0; i <= N; i++) { const y = c[0][0] + (c[1][0] - c[0][0]) * i / N, z = c[0][1] + (c[1][1] - c[0][1]) * i / N, r = Math.round(y / ST); if (!(front.get(r) >= z)) front.set(r, z); } }
        let zm = -1, r0 = 0; for (let r = Math.round(0.02 / ST); r <= Math.round(0.05 / ST); r++) if (front.get(r) > zm) { zm = front.get(r); r0 = r; }
        let low = null; for (let r = r0; r > Math.round(-0.08 / ST); r--) { if (!front.has(r)) continue; if (front.get(r) < zm - 0.025) break; low = r * ST; }
        out.chinAt = low == null ? null : +(low * 100).toFixed(1);
        if (low == null) return { err: 'no chin found on the face\'s mid-line' };
        const chin = []; for (let v = 0; v < n; v++) { const dy = P.getY(v) - hy; if (Math.abs(P.getX(v)) < 0.045 && dy >= low && dy <= low + 0.045 && P.getZ(v) - hz >= zm - 0.03) chin.push(v); }
        const inSeam = (v) => { const dy = P.getY(v) - hy; return Math.abs(P.getX(v)) < 0.05 && P.getZ(v) - hz >= 0 && dy >= low - 0.07 && dy <= low + 0.01; };
        const seam = []; for (let t3 = 0; t3 < ix.length; t3 += 3) if (inSeam(ix[t3]) && inSeam(ix[t3 + 1]) && inSeam(ix[t3 + 2])) seam.push(t3);
        const sv = [...new Set(seam.flatMap(t3 => [ix[t3], ix[t3 + 1], ix[t3 + 2]]).concat(chin))];
        out.chinPts = chin.length; out.seamTris = seam.length; out.bones = names.length;
        const _v = new T.Vector3(), _e = new T.Vector3(), _H = new T.Matrix4(), _W = new T.Matrix4(), X = new Map(), hy0 = k.hinge.y, hz0 = k.hinge.z;
        const measure = () => {
          let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); sk.update();
          for (const v of sv) { m.getVertexPosition(v, _v); X.set(v, _v.clone().applyMatrix4(m.matrixWorld)); }
          // where the head alone (and the jaw's turn) puts each chin point: each of its bones' jaw share turns it on the hinge
          _H.multiplyMatrices(rag.bones[hi].matrixWorld, sk.boneInverses[hi]); _W.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(_H).multiply(m.bindMatrix);
          const devs = [];
          for (const v of chin) { let ey = 0, ez = 0; const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
            for (let q = 0; q < 4; q++) { const w = SW.getComponent(v, q), bi = SI.getComponent(v, q); if (!(w > 0)) continue;
              const a = bi >= ND ? (k.jawA || 0) * k.jaw[bi - ND] : 0, c = Math.cos(a), s = Math.sin(a), dy = y - hy0, dz = z - hz0;
              ey += w * (hy0 + dy * c - dz * s); ez += w * (hz0 + dy * s + dz * c); }
            _e.set(x, ey, ez).applyMatrix4(_W); devs.push(_e.distanceTo(X.get(v)) * 1000); }
          devs.sort((a, c) => a - c);
          // the seam's stretch: each triangle's longest edge against the model's (the body's own scale taken out by the head's)
          const hs = new T.Vector3().setFromMatrixScale(_W).x, st = [];
          for (const t3 of seam) { let e = 0; for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const a = ix[t3 + i], c = ix[t3 + j], l0 = Math.hypot(P.getX(a) - P.getX(c), P.getY(a) - P.getY(c), P.getZ(a) - P.getZ(c)); if (l0 < 1e-3) continue;
            e = Math.max(e, X.get(a).distanceTo(X.get(c)) / (l0 * hs)); } st.push(e); }
          st.sort((a, c) => a - c);
          return { p95: devs[Math.floor(devs.length * 0.95)] || 0, max: devs[devs.length - 1] || 0, seam: st[Math.floor(st.length * 0.99)] || 0, torn: st.filter(e => e > 2.5).length / Math.max(1, st.length) };
        };
        // ---- close-ups (CHIN_SHOT): the face mid-turn, from in front and three-quarter, at an upright phone's shape
        const shoot = (tag) => { measure(); const hp = new T.Vector3(); for (const v of chin) hp.add(X.get(v)); hp.divideScalar(chin.length); hp.y += 0.05;
          for (const [kk, a] of [['front', 0], ['34', 0.7]]) { const yw = rag.yaw + a, cm = new T.PerspectiveCamera(30, 390 / 844, 0.02, 20);
            cm.position.set(hp.x + Math.sin(yw) * 0.9, hp.y + 0.03, hp.z + Math.cos(yw) * 0.9); cm.lookAt(hp); RS.renderer.render(RS.scene, cm);
            out.shots.push([WHO + '_' + tag + '_' + kk, RS.renderer.domElement.toDataURL('image/png')]); } };
        // ---- the moves: [name, frames, head (yaw, pitch, roll) at time s, chewing, eating]
        const PH = [
          ['still', 60, () => [0, 0, 0], false],
          ['turn', 120, (s) => [0.9 * Math.sin(s * Math.PI), 0, 0], false],
          ['nod, chewing', 110, (s) => [0, 0.45 * Math.sin(s * Math.PI * 1.3), 0], true],
          ['tilt, chewing', 110, (s) => [0.2 * Math.sin(s * 2), 0.1, 0.3 * Math.sin(s * Math.PI * 1.25)], true],
          ['eating, turning', 120, (s) => [0.6 * Math.sin(s * Math.PI), 0.15 * Math.sin(s * 3), 0], false, true],
          ['talking', 150, (s) => [Math.sin(s * 1.3) * 0.12 + 0.5 * Math.sin(s * 1.7), Math.sin(s * 6.1) * 0.05 + 0.25 * Math.max(0, Math.sin(s * 2.3)), 0.12 * Math.sin(s * 2.9)], true],
        ];
        const E = new T.Euler(0, 0, 0, 'YXZ');
        for (const [name, N, head, chew, eat] of PH) { const o = { p95: 0, max: 0, seam: 0, torn: 0 }; let s = 0;
          for (let f = 0; f < N; f++) { s += dt; const [y, pt, rl] = head(s); HQ.setFromEuler(E.set(pt, y, rl, 'YXZ')); frame({ chew, eat });
            if (f >= 20 && f % 3 === 0) { const r = measure(); o.p95 = Math.max(o.p95, r.p95); o.max = Math.max(o.max, r.max); o.seam = Math.max(o.seam, r.seam); o.torn = Math.max(o.torn, r.torn); }
            if (SHOT && name === 'talking' && f === 100) shoot('talk'); if (SHOT && name === 'turn' && f === 40) shoot('turn'); }
          out.phases[name] = { p95: +o.p95.toFixed(2), max: +o.max.toFixed(2), seam: +o.seam.toFixed(2), torn: +(o.torn * 100).toFixed(1) }; }
        out.jawMax = +(k.jawA || 0).toFixed(3);
        rag.group.visible = false; rag.animate = an; try { av.c.dispose && av.c.dispose(); } catch (e) {}
        return out;
      }, [WHO, !!SHOT]);
      if (r.err) { C.ok(false, `${WHO}: ${r.err}`); continue; }
      const ph = Object.entries(r.phases);
      console.log(`  ${WHO} (${r.bones} bones, ${r.chinPts} chin points, ${r.seamTris} seam triangles, chin's bottom ${r.chinAt}cm): ` + ph.map(([nm, o]) => `${nm} ${o.p95}/${o.max}mm seam ${o.seam}x ${o.torn}%`).join(', '));
      for (const [nm, o] of ph) {
        C.ok(o.p95 <= MAX_P95, `${WHO} ${nm}: the chin is off the head by ${o.p95}mm (95% of its points; at most ${MAX_P95}mm): it moves differently to the head`);
        C.ok(o.max <= MAX_DEV, `${WHO} ${nm}: a chin point is ${o.max}mm off where the head and jaw put it (at most ${MAX_DEV}mm)`);
        C.ok(o.seam <= MAX_SEAM, `${WHO} ${nm}: the skin between the chin and the neck stretched ${o.seam}x (99% of it; at most ${MAX_SEAM}x): a seam`);
        C.ok(o.torn <= MAX_TORN * 100, `${WHO} ${nm}: ${o.torn}% of the skin between the chin and the neck torn (past 2.5x; at most ${MAX_TORN * 100}%)`);
      }
      C.ok(r.chinPts > 100, `${WHO}: only ${r.chinPts} chin points found`);
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); for (const [nm, url] of r.shots) fs.writeFileSync(`${SHOT}/${nm}.png`, Buffer.from(url.split(',')[1], 'base64')); }
    }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
