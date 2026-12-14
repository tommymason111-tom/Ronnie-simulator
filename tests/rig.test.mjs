// RIGGED BODIES (js/rig.js, tools/rig/, docs/characters/plan.md): a character with a real skeleton (Ronnie first) is
// checked against the old auto-skinned body, both as other players see them, on an upright phone. In every pose (standing,
// walking, running, turning, eating, throwing, a ragdoll fall) the rigged skin must not:
//   - TEAR: skin pulled to more than 2.5x its size in the model, where it can be seen (red over a picture of the body
//     alone: the old body's torn crotch, sleeve fins and shoulder spikes)
//   - SEE-THROUGH: the inside of the skin showing (a hole, or skin folded inside out: magenta in the same picture)
//   - JITTER: a bone shaking from frame to frame while walking steadily (what's left after a smooth curve through its path)
// and it must play its clips (walk, eat, throw: the hand reaches the mouth). The numbers for the old body are printed too.
// Its parts (head, chest, belly, upper arms...) must meet on smooth clean lines, as the exploded sheets show them
// (tools/rig/cutcheck.mjs, docs/characters/plan.md "Smooth cuts"): not a sawtooth along the triangles (the owner,
// 2026-12-05: "jagged, sharp" at the belly, chest, legs and arms).
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { jagged } from '../tools/rig/cutcheck.mjs';

// (limits: fractions of the body as seen; mm. The old body: 3-9% torn standing to running, 13% in a fall, 0.4-0.7% inside
// showing; the rigged one at 2.31.x: 0.3-1.2%, 2.7% in a fall, 0.1-0.2%)
// (the owner, 2026-12-12: any stretch under 1%, a fall too)
const SHAKE_1PC = ['ronnie', 'connor'], MAX_SKIN99 = 2.0;
// (jagged joins: sharp turns a metre of join, and spikes (triangles with two edges on a join). Uncut, the rigs had
// 21-46 a metre and 440-1000 spikes; cut smooth (2.31.x), 3.5-8.6 and 6-77)
const MAX_CORNERS_M = 12, MAX_TEETH = 120;
const STRETCH = 2.5, MAX_TORN = 0.0099, MAX_TORN_FALL = 0.0099, MAX_INSIDE = 0.004, MAX_JITTER = 3.0, MOUTH = 0.27;
// (every squad member with a rig, one after another; RIG_WHO=ronnie,ethan for some. Ronnie is also checked against his
// 32-bone trial; everyone else against their old body: the detailed rig must beat it in every pose)
// (RIG_WHERE=1: where the worst points and the shakiest driving bones are; RIG_TRACE=toe_r: that bone's shake frame by
// frame while walking, with the right foot's gait state)
// (RIG_TRIS=<path prefix> with RIG_WHERE=1: <prefix>_<who>_<pose>.json for each pose: the triangles whose inside shows
// [triangle, pixels], the torn ones and the skin's points as posed, for tools that look them up in the glb)
const SQUAD_SRC = fs.readFileSync(new URL('../js/squad.js', import.meta.url), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC))
  .concat(fs.readFileSync(new URL('../js/tommy.js', import.meta.url), 'utf8').includes('assets/squad/tommy_rig.glb') ? ['tommy'] : []);      // (and Tommy's, js/tommy.js)
export default async function () {
  const C = checker('rig');
  for (const WHO of (process.env.RIG_WHO ? process.env.RIG_WHO.split(',') : RIGGED)) {
    const j = jagged(new URL(`../assets/squad/${WHO}_rig.glb`, import.meta.url).pathname);
    console.log(`  ${WHO} joins: ${j.own ? 'cut' : 'not cut'}, ${j.len.toFixed(1)} m, ${j.perM.toFixed(1)} sharp corners a metre, ${j.teeth} spikes, ${j.slivers} slivers`);
    C.ok(j.own, `${WHO}: the rig has no parts of its own (rig.tpart): its parts were never cut smooth (tools/rig/rig_character.py recut_glb)`);
    C.ok(j.perM <= MAX_CORNERS_M, `${WHO}: the joins between body parts turn sharply ${j.perM.toFixed(1)} times a metre (jagged; at most ${MAX_CORNERS_M})`);
    C.ok(j.teeth <= MAX_TEETH, `${WHO}: ${j.teeth} triangles stick out of one body part into the next (spikes on the joins; at most ${MAX_TEETH})`);
  }
  const b = await launch();
  try {
  for (const WHO of (process.env.RIG_WHO ? process.env.RIG_WHO.split(',') : RIGGED)) {
    const TRIAL = WHO === 'ronnie', TN = TRIAL ? '32-bone trial' : 'old body';
    console.log(`  ${WHO}:`);
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // (the page's random choices seeded from the start too: where the grid's food lands, what loading picks)
    await p.addInitScript(() => { let x = 7; Math.random = () => { x = (x + 0x6D2B79F5) | 0; let q = Math.imul(x ^ (x >>> 15), 1 | x); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    if (process.env.RIG_TRIS) await p.evaluate(() => { window.__RIGTRIS = 1; });
    const r = await p.evaluate(async ([STRETCH, SHOW, WHO, TRIAL, TRACE, INW, ZOOM]) => {
      RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1');      // (every body's skin worked out, seen or not: it's measured)
      const T = RS.THREE, out = { poses: {}, jitter: {}, clips: {} };
      // (the game's random choices seeded (a body's own clock, its fidgets, a clip's variation, the fall's flail), the same
      // every run: see seed(20261206) below)
      const seed = (n) => { let x = n | 0; Math.random = () => { x = (x + 0x6D2B79F5) | 0; let q = Math.imul(x ^ (x >>> 15), 1 | x); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
      seed(1);
      const mk = (rig, x, kind) => { sessionStorage.setItem('rs_rig', rig); const av = RS.net.makeAvatar({ id: 'rigt' + rig + '_' + x, name: kind.toUpperCase(), char: WHO }); av.x0 = x; av.kind = kind; return av; };
      const P = RS.player.head, fw = new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), side = new T.Vector3(-fw.z, 0, fw.x);
      const c0 = P.clone().addScaledVector(fw, 4); c0.y = 0;
      const list = [mk('0', -1.2, 'old'), mk('1', 0, 'rig'), TRIAL ? mk('32', 1.2, 'trial') : mk('0', 1.2, 'old2')];      // (the old body, the detailed rig, and the 32-bone trial it replaced) sessionStorage.removeItem('rs_rig');
      for (let i = 0; i < 600 && !list.every(a => a.c.rag.mesh); i++) await new Promise(res => setTimeout(res, 50));
      out.loaded = list.map(a => !!a.c.rag.mesh); out.rigged = list.map(a => !!a.c.rag.rig);
      if (!list[1].c.rag.rig) return out;
      for (let i = 0; i < 200 && !list[1].c.rag.clips; i++) await new Promise(res => setTimeout(res, 50));      // (its clips: a file of their own)
      // drive both as a remote player: standing, walking at v m/s along fw, turning, eating (the hand to the mouth)
      // (seeded again once all three are loaded (they load in any order, each taking its blink and breath from the dice
      // as it comes): from here on every run is the same, the fall above all, so a failing check means the body)
      for (const av of list) { const k = av.c.rag.rig && av.c.rag.rig.skin; if (k) { k.face.nextBlink = 3; k.face.bt = -1; k.breath0.ph = 2; } }
      seed(20261206);
      let t = 0; const dt = 1 / 60, base0 = c0.clone();
      const step = (n, o = {}) => { for (let f = 0; f < n; f++) { RS.sim(dt, dt); t += dt; if (o.v) base0.addScaledVector(fw, -o.v * dt);
        for (const av of list) {
          const base = base0.clone().addScaledVector(side, av.x0), yaw = Math.atan2(-fw.x, -fw.z) + (o.turn ? t * o.turn : 0);
          const q = new T.Quaternion().setFromEuler(new T.Euler(0, yaw - Math.PI, 0, 'YXZ')), hh = base.clone(); hh.y = 1.62;
          const rh = hh.clone().add(new T.Vector3(0.2, -0.55, 0.1));
          // (eating: the hand sent to the mouth of the body as it stands, its eyes at 1.62 m on a 1.68 m body: the game aims
          // a remote player's hand at their own body's mouth (main.js SquadPuppet.mouth), whatever head height is sent)
          if (o.eat) rh.copy(hh).setY(1.62 * av.c.rag.height / 1.68).addScaledVector(new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), 0.12).add(new T.Vector3(0, -0.08, 0));
          av.update(dt, { t: 'p', c: WHO, h: hh.toArray(), q: q.toArray(), l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: rh.toArray(), s: 1, st: 0, flat: 1 });
        } } };
      // the skin as it's drawn (skinned on the CPU here, exactly as the GPU does), against the model it was made from
      const _v = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), _n0 = new T.Vector3(), _n1 = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3();
      const skin = (av) => {
        const m = av.c.rag.mesh, g = m.geometry, B = g.attributes.position, n = B.count, ix = g.index.array, sk = m.skeleton, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
        let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); for (const bn of sk.bones) { let o = bn; while (o.parent) o = o.parent; if (o !== top) o.updateMatrixWorld(true); }
        sk.update();
        const X = new Float32Array(n * 3); for (let i = 0; i < n; i++) { m.getVertexPosition(i, _v); X[i * 3] = _v.x; X[i * 3 + 1] = _v.y; X[i * 3 + 2] = _v.z; }
        // each bone's turn from the model to now (in the skin's own space), and its size (a part shrunk away on purpose,
        // like a hidden hand or finger, is left out)
        const R = [], SC = []; sk.bones.forEach((bn, k) => { _m.copy(m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[k]).multiply(m.bindMatrix); _m.decompose(_p, _q, _s); R.push(_q.clone()); SC.push(Math.min(_s.x, _s.y, _s.z)); });
        const main = (v) => { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; bk = si.getComponent(v, k); } } return bk; };
        const MAIN = new Int16Array(n); for (let v = 0; v < n; v++) MAIN[v] = main(v);
        const his = [], los = [], tri = [], tris = ix.length / 3; let folded = 0, counted = 0; const where = { stretched: {}, folded: {} };
        const edge = (i, j, P) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
        const flagged = [], torn = [], BA = B.array, nm = (k) => sk.bones[k].name || ('#' + k);
        for (let t3 = 0; t3 < ix.length; t3 += 3) {
          const a = ix[t3], b2 = ix[t3 + 1], c = ix[t3 + 2]; let hi = 0, lo = Infinity, ok = true;
          if (SC[MAIN[a]] < 0.5 || SC[MAIN[b2]] < 0.5 || SC[MAIN[c]] < 0.5) continue;
          for (const [i, j] of [[a, b2], [b2, c], [c, a]]) { const l0 = edge(i, j, BA); if (l0 < 2e-4) { ok = false; break; } const k = edge(i, j, X) / l0; hi = Math.max(hi, k); lo = Math.min(lo, k); }
          if (!ok) continue;
          counted++; his.push(hi); los.push(lo); tri.push(t3);
          // turned over? its normal now, against its normal in the model turned by its main bone
          _a.set(BA[b2 * 3] - BA[a * 3], BA[b2 * 3 + 1] - BA[a * 3 + 1], BA[b2 * 3 + 2] - BA[a * 3 + 2]); _b.set(BA[c * 3] - BA[a * 3], BA[c * 3 + 1] - BA[a * 3 + 1], BA[c * 3 + 2] - BA[a * 3 + 2]); _n0.crossVectors(_a, _b);
          _a.set(X[b2 * 3] - X[a * 3], X[b2 * 3 + 1] - X[a * 3 + 1], X[b2 * 3 + 2] - X[a * 3 + 2]); _b.set(X[c * 3] - X[a * 3], X[c * 3 + 1] - X[a * 3 + 1], X[c * 3 + 2] - X[a * 3 + 2]); _n1.crossVectors(_a, _b);
          if (_n0.lengthSq() < 1e-14 || _n1.lengthSq() < 1e-14) continue;
          _n0.normalize().applyQuaternion(R[MAIN[a]]); if (_n0.dot(_n1.normalize()) < -0.2) { folded++; const w = nm(MAIN[a]); where.folded[w] = (where.folded[w] || 0) + 1; if (SHOW) flagged.push(t3, 1); }
        }
        // (the body's overall size can be scaled: stretch is measured against the middle triangle's)
        const med = [...his].sort((x, y) => x - y)[his.length >> 1] || 1;
        let stretched = 0, worst = 0; his.forEach((k, t) => { const e = k / med; if (e > STRETCH) { stretched++; torn.push(tri[t]); if (SHOW) flagged.push(tri[t], 0); const w = nm(MAIN[ix[tri[t]]]); where.stretched[w] = (where.stretched[w] || 0) + 1; } worst = Math.max(worst, e); });
        const best = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => k + ':' + v).join(' ');
        if (SHOW) show(av, m, X, ix, flagged);
        last = { X, ix, torn, mw: m.matrixWorld.clone(), dump: globalThis.__RIGTRIS ? { B: Array.from(BA, v => +v.toFixed(5)), ix: Array.from(ix), si: Array.from(si.array), sw: Array.from(sw.array, v => +v.toFixed(3)), names: sk.bones.map(b => b.name), his: his.map(h => +(h / med).toFixed(2)), tri } : null };
        return { tornTris: stretched / counted, folded: folded / counted, worst: +worst.toFixed(2), where: 'stretched ' + best(where.stretched) + ' / folded ' + best(where.folded) };
      };
      // (RIG_SHOT=<folder>: pictures of each pose with the stretched triangles red and the turned-over ones blue)
      out.shots = []; let poseName = '', last = null;
      const show = (av, m, X, ix, fl) => { const pos = new Float32Array(fl.length / 2 * 9), col = new Float32Array(fl.length / 2 * 9);
        for (let k = 0; k < fl.length; k += 2) for (let j = 0; j < 3; j++) { const v = ix[fl[k] + j], o = (k / 2 * 3 + j) * 3; pos[o] = X[v * 3]; pos[o + 1] = X[v * 3 + 1]; pos[o + 2] = X[v * 3 + 2]; col.set(fl[k + 1] ? [0.1, 0.3, 1] : [1, 0.1, 0.1], o); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
        const ov = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthTest: false, transparent: true, opacity: 0.85 })); ov.matrixAutoUpdate = false; ov.matrix.copy(m.matrixWorld); ov.renderOrder = 99; RS.scene.add(ov);
        for (const o of list) o.c.rag.group.visible = o === av;
        const pb = av.c.rag.parts.chest.body.position, tg = new T.Vector3(pb.x, pb.y - 0.25, pb.z);
        for (const [k, a] of [['front', 0], ['back', Math.PI]]) { const yaw = av.c.rag.yaw + a, cm = new T.PerspectiveCamera(36, 390 / 844, 0.05, 50); cm.position.set(tg.x + Math.sin(yaw) * 3.6, tg.y + 0.3, tg.z + Math.cos(yaw) * 3.6); cm.lookAt(tg);
          RS.renderer.render(RS.scene, cm); out.shots.push([poseName + '_' + av.kind + '_' + k, RS.renderer.domElement.toDataURL('image/png')]); }
        for (const o of list) o.c.rag.group.visible = true; RS.scene.remove(ov); g.dispose(); };
      // SEE-THROUGH, as drawn: the body alone, its outside white and its inside (a back face) magenta, from the front,
      // both sides and the back. Any magenta is the inside of the skin showing: a hole, or the skin folded inside out
      const rt = new T.WebGLRenderTarget(240, 520), px = new Uint8Array(240 * 520 * 4);
      const inside = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false });
      inside.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor = gl_FrontFacing ? vec4(1.0) : vec4(1.0, 0.0, 1.0, 1.0);'); };
      const seeThrough = (av) => { const rag = av.c.rag, m = rag.mesh, mat = m.material, parent = rag.group.parent, sc = new T.Scene(); sc.add(rag.group); m.material = inside;
        // (the eyes, shoes and anything else worn are left out: the skin alone)
        const hid = []; rag.group.traverse(o => { if (o !== m && o.isMesh && o.visible) { o.visible = false; hid.push(o); } });
        // (and the torn triangles over it in red, where they can be seen)
        const { X, ix, torn, mw } = last, tp = new Float32Array(torn.length * 9); torn.forEach((t3, k) => { for (let j = 0; j < 3; j++) tp.set([X[ix[t3 + j] * 3], X[ix[t3 + j] * 3 + 1], X[ix[t3 + j] * 3 + 2]], (k * 3 + j) * 3); });
        const tg0 = new T.BufferGeometry(); tg0.setAttribute('position', new T.BufferAttribute(tp, 3));
        const ov = new T.Mesh(tg0, new T.MeshBasicMaterial({ color: 0xff0000, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); ov.matrixAutoUpdate = false; ov.matrix.copy(mw); ov.renderOrder = 2; sc.add(ov);
        const pb = rag.parts.chest.body.position, tg = new T.Vector3(pb.x, pb.y - 0.3, pb.z); let back = 0, body = 0, red = 0;
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const yaw = rag.yaw + a, cm = new T.PerspectiveCamera(30, 240 / 520, 0.05, 50); cm.position.set(tg.x + Math.sin(yaw) * 4.2, tg.y + 0.4, tg.z + Math.cos(yaw) * 4.2); cm.lookAt(tg);
          RS.renderer.setRenderTarget(rt); RS.renderer.setClearColor(0x000000, 0); RS.renderer.clear(); RS.renderer.render(sc, cm); RS.renderer.readRenderTargetPixels(rt, 0, 0, 240, 520, px); RS.renderer.setRenderTarget(null);
          for (let i = 0; i < px.length; i += 4) { if (!px[i + 3]) continue; body++; if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] > 200) back++; else if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] < 60) red++; }
          if (SHOW) { const cv = document.createElement('canvas'); cv.width = 240; cv.height = 520; const cx = cv.getContext('2d'), id = cx.createImageData(240, 520);
            for (let y = 0; y < 520; y++) for (let x = 0; x < 240; x++) { const si = ((519 - y) * 240 + x) * 4, di = (y * 240 + x) * 4; const on = px[si + 3]; id.data.set(on ? [px[si], px[si + 1], px[si + 2], 255] : [40, 60, 90, 255], di); }
            cx.putImageData(id, 0, 0); out.shots.push([poseName + '_' + av.kind + '_seen' + Math.round(a * 57), cv.toDataURL('image/png')]); } }
        // (RIG_ZOOM=1 with RIG_SHOT: close up on the chest from the front corners too, not counted)
        if (SHOW && ZOOM) for (const a of [Math.PI / 5, -Math.PI / 5, Math.PI * 0.8, -Math.PI * 0.8]) { const yaw = rag.yaw + a, cm = new T.PerspectiveCamera(30, 240 / 520, 0.05, 50), t2 = tg.clone().add(new T.Vector3(0, 0.3, 0)); cm.position.set(t2.x + Math.sin(yaw) * 1.6, t2.y, t2.z + Math.cos(yaw) * 1.6); cm.lookAt(t2);
          RS.renderer.setRenderTarget(rt); RS.renderer.clear(); RS.renderer.render(sc, cm); RS.renderer.readRenderTargetPixels(rt, 0, 0, 240, 520, px); RS.renderer.setRenderTarget(null);
          const cv = document.createElement('canvas'); cv.width = 240; cv.height = 520; const cx = cv.getContext('2d'), id = cx.createImageData(240, 520);
          for (let y = 0; y < 520; y++) for (let x = 0; x < 240; x++) { const si = ((519 - y) * 240 + x) * 4, di = (y * 240 + x) * 4; id.data.set(px[si + 3] ? [px[si], px[si + 1], px[si + 2], 255] : [40, 60, 90, 255], di); }
          cx.putImageData(id, 0, 0); out.shots.push([poseName + '_' + av.kind + '_zoom' + Math.round(a * 57), cv.toDataURL('image/png')]); }
        for (const o of hid) o.visible = true; m.material = mat; if (parent) parent.add(rag.group); tg0.dispose();
        // (RIG_WHERE=1: which skin bones the inside that shows belongs to: back faces drawn in their main bone's id)
        let insideWhere;
        if (INW && rag.rig) { const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, col = new Float32Array(n * 3);
          for (let v = 0; v < n; v++) { let bk = 0, bw = -1; for (let q = 0; q < 4; q++) { const w = sw.getComponent(v, q); if (w > bw) { bw = w; bk = si.getComponent(v, q); } } col[v * 3] = (bk & 255) / 255; col[v * 3 + 1] = (bk >> 8) / 255; col[v * 3 + 2] = 1; }
          const had = g.attributes.color; g.setAttribute('color', new T.BufferAttribute(col, 3));
          const idm = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, vertexColors: true });
          idm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', 'flat varying vec3 vColor;'); sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', 'flat varying vec3 vColor;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor = gl_FrontFacing ? vec4(0.0, 0.0, 0.0, 1.0) : vec4(vColor, 1.0);'); };
          m.material = idm; ov.visible = false; sc.add(rag.group); const cnt = {};
          for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const yaw = rag.yaw + a, cm = new T.PerspectiveCamera(30, 240 / 520, 0.05, 50); cm.position.set(tg.x + Math.sin(yaw) * 4.2, tg.y + 0.4, tg.z + Math.cos(yaw) * 4.2); cm.lookAt(tg);
            RS.renderer.setRenderTarget(rt); RS.renderer.setClearColor(0x000000, 0); RS.renderer.clear(); RS.renderer.render(sc, cm); RS.renderer.readRenderTargetPixels(rt, 0, 0, 240, 520, px); RS.renderer.setRenderTarget(null);
            for (let i = 0; i < px.length; i += 4) { if (!px[i + 3] || px[i + 2] < 128) continue; const nm = m.skeleton.bones[px[i] + px[i + 1] * 256]; const k = nm ? nm.name : '?'; cnt[k] = (cnt[k] || 0) + 1; } }
          m.material = mat; idm.dispose(); if (parent) parent.add(rag.group); if (had) g.setAttribute('color', had); else g.deleteAttribute('color');
          insideWhere = Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x.join(':')).join(' '); }
        // (RIG_TRIS=1 with RIG_WHERE: which triangles' insides show, as [triangle, pixels], for tools that look them up in the glb)
        let insideTris;
        if (INW && rag.rig && window.__RIGTRIS) { const { X, ix, mw } = last, nt = ix.length / 3, pos = new Float32Array(nt * 9), col = new Float32Array(nt * 9);
          for (let t3 = 0; t3 < nt; t3++) for (let j = 0; j < 3; j++) { const v = ix[t3 * 3 + j]; pos.set([X[v * 3], X[v * 3 + 1], X[v * 3 + 2]], (t3 * 3 + j) * 3); col.set([(t3 & 255) / 255, ((t3 >> 8) & 255) / 255, ((t3 >> 16) & 255) / 255], (t3 * 3 + j) * 3); }
          const tg2 = new T.BufferGeometry(); tg2.setAttribute('position', new T.BufferAttribute(pos, 3)); tg2.setAttribute('color', new T.BufferAttribute(col, 3));
          const tm = new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, vertexColors: true });
          tm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor = gl_FrontFacing ? vec4(0.0) : vec4(vColor.rgb, 1.0);'); };
          const me = new T.Mesh(tg2, tm); me.matrixAutoUpdate = false; me.matrix.copy(mw); const sc2 = new T.Scene(); sc2.add(me); const cnt = {};
          for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const yaw = rag.yaw + a, cm = new T.PerspectiveCamera(30, 240 / 520, 0.05, 50); cm.position.set(tg.x + Math.sin(yaw) * 4.2, tg.y + 0.4, tg.z + Math.cos(yaw) * 4.2); cm.lookAt(tg);
            RS.renderer.setRenderTarget(rt); RS.renderer.setClearColor(0x000000, 0); RS.renderer.clear(); RS.renderer.render(sc2, cm); RS.renderer.readRenderTargetPixels(rt, 0, 0, 240, 520, px); RS.renderer.setRenderTarget(null);
            for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const k = px[i] + px[i + 1] * 256 + px[i + 2] * 65536; cnt[k] = (cnt[k] || 0) + 1; } }
          tg2.dispose(); tm.dispose(); insideTris = { tris: Object.entries(cnt).map(([k, c]) => [+k, c]), torn: last.torn.map(t3 => t3 / 3), X: Array.from(X, v => +v.toFixed(4)), mw: mw.elements, yaw: rag.yaw, dump: last.dump }; }
        return { inside: back / Math.max(1, body), torn: red / Math.max(1, body), insideWhere, insideTris }; };
      const pose = (name) => { poseName = name; out.poses[name] = list.map(av => { const k = skin(av); return Object.assign(k, seeThrough(av)); }); };
      step(40); pose('stand');
      // walking steadily: every bone's path, its jitter what's left after a smooth curve through it (a 5-frame quadratic fit)
      step(60, { v: 1.3 });
      const tracks = list.map(av => av.c.rag.mesh.skeleton.bones.map(() => []));
      // (and the skin itself, as drawn: every 97th point of each body, the same points on each: they're the same scan)
      const skinTracks = list.map(() => []), SKV = []; { const n0 = list[0].c.rag.mesh.geometry.attributes.position.count; for (let v = 0; v < n0; v += 97) SKV.push(v); }
      for (let f = 0; f < 90; f++) { step(1, { v: 1.3 }); if (TRACE) { const g = list[1].c.gait, ft = g && g.feet[1]; (out.g || (out.g = [])).push(ft ? [f, ft.stance ? 'S' : 'W', +(ft.ay * 1000).toFixed(0), +((g.dropNow || 0) * 1000).toFixed(0), +((g._hip ? g._hip.y : 0) * 1000).toFixed(0), +(ft.pitch * 57.3).toFixed(0), +(ft.w || 0).toFixed(2)].join(':') : 'nog'); } list.forEach((av, i) => { av.c.rag.mesh.skeleton.bones.forEach((bn, k) => tracks[i][k].push(bn.getWorldPosition(new T.Vector3())));
        const m = av.c.rag.mesh; let top = m; while (top.parent) top = top.parent; top.updateMatrixWorld(true); const cnt = m.geometry.attributes.position.count;
        skinTracks[i].push(SKV.map(v => v < cnt ? m.getVertexPosition(v, new T.Vector3()).applyMatrix4(m.matrixWorld) : new T.Vector3())); }); }
      pose('walk');
      if (TRACE) { const bones = list[1].c.rag.mesh.skeleton.bones, k = bones.findIndex(b => b.name === TRACE), pts = tracks[1][k]; out.trace = [];
        for (let f = 2; f < pts.length - 2; f++) { const sm = new T.Vector3(); [-3, 12, 17, 12, -3].forEach((w, j) => sm.addScaledVector(pts[f - 2 + j], w / 35)); out.trace.push([f, +(sm.distanceTo(pts[f]) * 1000).toFixed(1), +(pts[f].y * 1000).toFixed(0), +((pts[f].z - pts[f-1].z) * 1000).toFixed(1)]); } }
      out.jitter = tracks.map((tr, i) => { const bones = list[i].c.rag.mesh.skeleton.bones;
        const each = tr.map((pts, k) => { let s = 0, n = 0;
          for (let f = 2; f < pts.length - 2; f++) { const sm = new T.Vector3(); [-3, 12, 17, 12, -3].forEach((w, j) => sm.addScaledVector(pts[f - 2 + j], w / 35)); s += sm.distanceToSquared(pts[f]); n++; }
          return [bones[k].name || '#' + k, +(Math.sqrt(s / n) * 1000).toFixed(2)]; }).sort((x, y) => y[1] - x[1]);
        // the skin: the worst point's shake (the same measure), and the points' average
        const st = skinTracks[i], per0 = SKV.map((v, q) => { let s = 0, n = 0; for (let f = 2; f < st.length - 2; f++) { const sm = new T.Vector3(); [-3, 12, 17, 12, -3].forEach((w, j) => sm.addScaledVector(st[f - 2 + j][q], w / 35)); s += sm.distanceToSquared(st[f][q]); n++; } return Math.sqrt(s / n) * 1000; }), per = per0.slice().sort((x, y) => x - y);
        // (RIG_WHERE: the skin's average shake by body part, the parts as the detailed rig names them)
        let byPart; if (INW) { const rm = list[1].c.rag.mesh, g = rm.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, acc = {};
          SKV.forEach((v, q) => { let bk = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = sw.getComponent(v, j); if (w > bw) { bw = w; bk = si.getComponent(v, j); } } const nm0 = rm.skeleton.bones[bk].name || '?', nm = nm0.startsWith('trunk') ? nm0.slice(0, 8) : nm0.replace(/_\d.*$/, '').replace(/_(l|r)$/, ''); (acc[nm] || (acc[nm] = [0, 0]))[0] += per0[q]; acc[nm][1]++; });
          byPart = Object.entries(acc).sort((x, y) => y[1][0] - x[1][0]).slice(0, 10).map(([k, [a, c]]) => `${k} ${c}x${(a / c).toFixed(2)}`).join(', '); }
        const nd = list[i].c.rag.rig ? list[i].c.rag.rig.nd : bones.length, drv = each.filter(([nm]) => bones.findIndex(b => (b.name || '') === nm) < nd || nm.startsWith('#'));
        return { mm: each[0][1], bone: each[0][0], drv: drv.length ? drv[0][1] : 0, drvBone: drv.length ? drv[0][0] : '', drvTop: drv.slice(0, 8).map(x => x.join(' ')).join(', ') + ' / ' + each.filter(([nm], q) => /^(hips|chest|head|spine_0.|neck|#[0-2])$/.test(nm)).map(x => x.join(' ')).join(', '), top: each.slice(0, 4).map(x => x.join(' ')).join(', '), skinMax: +per[per.length - 1].toFixed(2), skin99: +per[Math.floor(per.length * 0.99)].toFixed(2), skinMean: +(per.reduce((a, c) => a + c, 0) / per.length).toFixed(3), byPart }; });
      { const L = list[1].c.rag.clips; out.clips.walking = L ? ['idle', 'walk', 'jog', 'run'].filter(n => L.acts[n]).map(n => n + ' ' + L.acts[n].getEffectiveWeight().toFixed(2)) : null; }
      step(30, { v: 3.4 }); pose('run');
      step(40); step(30, { turn: 3 }); pose('turn');
      step(30);
      // eating: the clip plays, and the hand gets to the mouth
      // (the hand and the head: the middle of the skin each one carries, as drawn)
      const ra = list[1].c.rag, rm = ra.mesh, sk1 = rm.skeleton, g1 = rm.geometry, bi = (nm) => sk1.bones.indexOf(sk1.getBoneByName(nm));
      const carried = (k) => { const out = [], si = g1.attributes.skinIndex, sw = g1.attributes.skinWeight; for (let i = 0; i < si.count; i += 3) { let bk = 0, bw = -1; for (let j = 0; j < 4; j++) if (sw.getComponent(i, j) > bw) { bw = sw.getComponent(i, j); bk = si.getComponent(i, j); } if ((ra.rig.coarse ? ra.rig.coarse[bk] : bk) === k) out.push(i); } return out; };
      const HV = carried(bi('hand_r')), FV = carried(bi('head'));
      const mid = (vs) => { const c = new T.Vector3(); for (const i of vs) c.add(rm.getVertexPosition(i, _v)); return c.divideScalar(vs.length || 1); };
      let near = 9;
      for (let f = 0; f < 50; f++) { step(1, { eat: 1 }); if (f % 3) continue; let top = rm; while (top.parent) top = top.parent; top.updateMatrixWorld(true); sk1.update(); near = Math.min(near, mid(HV).distanceTo(mid(FV))); if (f === 30) pose('eat'); }
      out.clips.eat = { nearMouth: +near.toFixed(2) };
      step(60);
      for (const av of list) av.swing('R', 'throw');
      out.clips.throwing = !!(ra.clips && ra.clips.busy());
      step(14); pose('throw'); step(60);
      // a fall: ragdoll, pushed over forwards
      seed(1206);
      for (const av of list) { av.down = 3; av.c.rag.setMode('ragdoll'); av.c.rag.parts.chest.body.velocity.set(fw.x * 3, 1, fw.z * 3); }
      step(45); pose('fall');
      { const sk = list[1].c.rag.mesh.skeleton, wp = (n) => sk.getBoneByName(n).getWorldPosition(new T.Vector3()); const ang = (a, b, c) => { const u = wp(a).sub(wp(b)).normalize(), v = wp(c).sub(wp(b)).normalize(); return +(180 - Math.acos(u.dot(v)) * 180 / Math.PI).toFixed(0); };
        out.fallAngles = { kneeL: ang('thigh_l', 'shin_l', 'foot_l'), kneeR: ang('thigh_r', 'shin_r', 'foot_r'), hipL: +(wp('chest').sub(wp('hips')).normalize().angleTo(wp('shin_l').sub(wp('thigh_l')).normalize()) * 57.3).toFixed(0), hipR: +(wp('chest').sub(wp('hips')).normalize().angleTo(wp('shin_r').sub(wp('thigh_r')).normalize()) * 57.3).toFixed(0), spine: +(wp('chest').sub(wp('hips')).normalize().angleTo(wp('neck').sub(wp('chest')).normalize()) * 57.3).toFixed(0), elbowL: ang('upperarm_l', 'forearm_l', 'hand_l') }; }
      return out;
    }, [STRETCH, !!process.env.RIG_SHOT, WHO, TRIAL, process.env.RIG_TRACE || '', !!process.env.RIG_WHERE, !!process.env.RIG_ZOOM]);
    if (r.fallAngles) console.log('  fall angles (bend, deg) ' + JSON.stringify(r.fallAngles));
    if (r.trace) console.log('  trace ' + r.trace.map(x => x.join(':')).join(' ') + '\n  gait ' + (r.g || []).join(' '));
    console.log(`  loaded ${r.loaded} rigged ${r.rigged}`);
    if (process.env.RIG_SHOT) { fs.mkdirSync(process.env.RIG_SHOT, { recursive: true }); for (const [n, u] of r.shots || []) fs.writeFileSync(`${process.env.RIG_SHOT}/${TRIAL ? '' : WHO + '_'}${n}.png`, Buffer.from(u.split(',')[1], 'base64')); }
    C.ok(r.loaded && r.loaded.every(Boolean) && r.rigged && r.rigged[1] && r.rigged[2] === TRIAL && !r.rigged[0], `${WHO}: all three bodies load, the rigged ones with their skeletons (${JSON.stringify(r.rigged)})`);
    if (r.rigged && r.rigged[1]) {
      for (const [name, [old, rig, trial]] of Object.entries(r.poses)) {
        const pc = (x) => (x * 100).toFixed(2) + '%';
        console.log(`  ${name} (old -> ${TN} -> detailed): torn ${pc(old.torn)} -> ${pc(trial.torn)} -> ${pc(rig.torn)} of the body seen (worst ${old.worst}x -> ${trial.worst}x -> ${rig.worst}x), turned over ${pc(old.folded)} -> ${pc(trial.folded)} -> ${pc(rig.folded)}, inside showing ${pc(old.inside)} -> ${pc(trial.inside)} -> ${pc(rig.inside)}`);
        if (process.env.RIG_TRIS && rig.insideTris) fs.writeFileSync(`${process.env.RIG_TRIS}_${WHO}_${name}.json`, JSON.stringify(rig.insideTris));
        if (process.env.RIG_WHERE) console.log(`    trial ${trial.where}\n    rig ${rig.where}\n    rig's inside showing: ${rig.insideWhere}`);
        C.ok(rig.torn <= (name === 'fall' ? MAX_TORN_FALL : MAX_TORN), `${WHO} ${name}: ${pc(rig.torn)} of the rigged skin as seen is pulled past ${STRETCH}x its size (torn; at most ${pc(name === 'fall' ? MAX_TORN_FALL : MAX_TORN)})`);
        C.ok(rig.inside <= MAX_INSIDE, `${WHO} ${name}: the inside of the rigged skin shows on ${pc(rig.inside)} of it (see-through or inside out; at most ${pc(MAX_INSIDE)})`);
        // (the detailed rig against the 32-bone trial it replaced: never more torn, never more inside showing. Every run is
        // the same now (seeded above), but the two still fall on ragdolls of their own and land in different poses, so a
        // fall gets that much room; its own limits above hold)
        const FALL = name === 'fall';
        C.ok(rig.torn <= trial.torn + (FALL ? 0.012 : 0.0005), `${WHO} ${name}: the detailed skin is torn on ${pc(rig.torn)} of it, the ${TN}'s on ${pc(trial.torn)}`);
        C.ok(rig.inside <= trial.inside + (FALL ? 0.0015 : 0.0002), `${WHO} ${name}: the detailed skin's inside shows on ${pc(rig.inside)} of it, the ${TN}'s on ${pc(trial.inside)}`);
      }
      const [jo, jr, jt] = r.jitter;
      console.log(`  skin jitter walking (worst point / 99% of points / average, mm): old ${jo.skinMax} / ${jo.skin99} / ${jo.skinMean}; trial ${jt.skinMax} / ${jt.skin99} / ${jt.skinMean}; detailed ${jr.skinMax} / ${jr.skin99} / ${jr.skinMean}`);
      if (process.env.RIG_WHERE) console.log(`  driving bones' jitter: old ${jo.drvTop}; detailed ${jr.drvTop}`);
      if (process.env.RIG_WHERE) console.log(`  skin shake by part (points x mm): old ${jo.byPart}\n    detailed ${jr.byPart}`);
      console.log(`  jitter walking: old ${jo.top}; trial ${jt.top}; detailed ${jr.top}; walk clips ${r.clips.walking}; eat ${JSON.stringify(r.clips.eat)}; throwing ${r.clips.throwing}`);
      // (the skeleton's driving bones: the same bones as the trial's; the skin bones of a detailed rig ride on the skin's
      // surface, further from the joints, so they swing further: the skin's own shake is what's measured for them)
      C.ok(jr.drv <= MAX_JITTER, `${WHO}: a rigged driving bone shakes while walking steadily: ${jr.drv}mm (${jr.drvBone}; at most ${MAX_JITTER}mm)`);
      // (against an old body, whose ragdoll stands differently and so walks a little differently: the average must be
      // lower, the shakiest 1% of points no more than its. Since 2.31.209 (gait.js: the hips no longer start or stop rising
      // all at once, nor a foot jump as it lifts) every body's skin shakes 3-6 times less, ~0.3-0.4 mm on average, and what's
      // left is the hips' own path, which differs between the two by their legs (hips 0.24 vs 0.25 mm): the average gets
      // 2% of room for that, no more; 6% since 2.31.281, when the rigged bodies' knees went to the middle of the knee (the
      // rig's own joints, 1-5cm behind the old bodies'): their legs are a couple of mm shorter at full stretch, so the hips
      // dip a hair more at each step (Dylan's head 0.19 -> 0.21mm, the same path frame by frame; the limbs' own skin no
      // shakier: tests/forearm.test.mjs). SHAKE_1PC: the 1% allowance (the shakiest 1% of points may be 1.1x), only for whoever
      // needs it (docs/characters/plan.md says why))
      const k99 = SHAKE_1PC.includes(WHO) ? 1.1 : 1;
      C.ok(jr.skin99 <= jt.skin99 * k99 && jr.skinMean <= jt.skinMean * (TRIAL ? 1 : 1.06), `${WHO}: the detailed skin shakes no more than the ${TN}'s while walking (99% of points ${jr.skin99} vs ${jt.skin99}mm, average ${jr.skinMean} vs ${jt.skinMean}mm)`);
      // (and steady in itself: the shakiest 1% of the skin under 2 mm walking. Before 2.31.209 it was 2.1-4.4 mm, old bodies
      // and rebuilt ones alike: the hips' corners and the lifting foot's jump, above)
      C.ok(jr.skin99 <= MAX_SKIN99, `${WHO}: the detailed skin's shakiest 1% shakes ${jr.skin99}mm walking (at most ${MAX_SKIN99}mm)`);
      C.ok(r.clips.walking && r.clips.walking.some(w => /^(walk|jog)/.test(w) && +w.split(' ')[1] > 0.3), `the walk clips play while walking (${r.clips.walking})`);
      C.ok(r.clips.eat.nearMouth < MOUTH, `eating: the hand gets to the mouth (its palm ${r.clips.eat.nearMouth}m from the middle of the head; at most ${MOUTH})`);
      C.ok(r.clips.throwing, 'a throw plays the throwing clip');
    }
    C.ok(!p.errors.length, `${WHO}: errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.close();
  }
  } finally { await b.close(); }
  return C.fails;
}
