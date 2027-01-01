// SQUAD EMOTES, GROUP C (2.31.314 on): Harry's, Ian's, Noah's, Alfie's and Connor's emotes, each played through on a
// body in the pub (a phone held upright) as everyone else sees it:
//  - every prop held in a hand (emotekit/kitc.js hold) sits where it should in the jointed hand's own frame, every
//    frame, and never slips in it from one frame to the next (a prop placed before the hand moves trails behind it)
//  - nothing goes under the floor; nothing big (the van) parks in a wall, a table or out of the room: at the test spot,
//    and (Harry) the van's plan at 40 spots all over the pub: never in anything (tested exactly against
//    every box), on the level, its road in and out clear, the kids' places and their way to its door clear
//  - the same moment of the same emote looks the same every time (it's all worked out from the emote's own clock and
//    where the body stood: what everyone else in a room sees), and no emote of theirs rolls dice (Math.random)
//  - (Harry's ON A DATE) as they walk, his little girl is beside him, not in front of him, her hand in his: the middle
//    of her palm within 2cm of the middle of his closed hand
//  - when it ends, and when it's cut off part-way (stopped; knocked flying), nothing it made is left in the scene and the
//    body is back as it was: its face, hands, paint, size, and its own pint / phone / rod out again
// EMOTESC=harry,ian (default: the ones overhauled so far, DONE)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const CH = { harry: ['date', 'spike', 'swipe', 'van'], ian: ['abuse', 'cast', 'flip', 'boot'], noah: ['bellybounce', 'onebite', 'reddevil', 'tryline'],
  alfie: ['sugar', 'topbins', 'signing', 'tattoo'], connor: ['ynwa', 'round', 'jig', 'slip'] };
const DONE = ['harry', 'ian', 'connor', 'noah', 'alfie'];
const ONLY = (process.env.EMOTESC || DONE.join(',')).split(',').filter(c => CH[c]);

export default async function () {
  const C = checker('emotesc'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    const res = await p.evaluate(async ({ CH, ONLY }) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, { FLOOR } = await import('./js/ragdoll.js'), out = {};
      const P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 2.0);
      const q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(at.x - P.head.x, at.z - P.head.z), 0)), fy = FLOOR.at ? FLOOR.at(at.x, at.z) || 0 : 0;
      const count = () => { let n = 0; RS.scene.traverse(() => n++); for (const o of RS.scene.children) if (o.name === 'shader warm-up') o.traverse(() => n--); return n; };      // (not the game's own shaders being got ready (js/shaderwarm.js): that lot leaves when it's done, emote or no emote)
      const box = new T.Box3(), v = new T.Vector3(), M = new T.Matrix4(), HF = (await import('./js/emotekit/kitc.js')).handFrame, room = P.room;
      // is this point in a wall, a table, a bar... or out of the room?
      const blocked = (x, y, z) => { const B = room && room.bounds; if (B && (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1)) return true;
        for (const k of (room && room.colliders) || []) if (x > k.min.x && x < k.max.x && z > k.min.z && z < k.max.z && y > k.min.y && y < k.max.y) return true;
        for (const k of (room && room.blockers) || []) if (y < (k.y1 ?? 1) && x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) return true; return false; };
      // a big prop's own box (in its own frame), sampled: how much of it is in something
      const localBox = (o) => { const bb = new T.Box3(), inv = new T.Matrix4().copy(o.matrixWorld).invert(), m = new T.Matrix4(); o.updateMatrixWorld(true);
        o.traverse(c => { if (!c.isMesh || !c.geometry || !c.visible) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); bb.union(c.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, c.matrixWorld))); }); return bb; };
      // what of a prop is drawn, exactly (every corner of every shown mesh, where it is now; puffs of smoke left out)
      const meshBox = (o) => { box.makeEmpty(); o.updateWorldMatrix(true, true); o.traverseVisible(x => { if (!x.isMesh || x.isSprite || !x.geometry || !x.geometry.attributes.position) return;
        const pos = x.geometry.attributes.position; for (let i = 0; i < pos.count; i++) box.expandByPoint(x.getVertexPosition(i, v).applyMatrix4(x.matrixWorld)); }); return box; };
      const inWall = (o) => { const lb = localBox(o); if (lb.isEmpty()) return 0; let n = 0, bad = 0; const w = new T.Vector3();
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) for (const hy of [0.25, 0.55, 0.85]) { w.set(lb.min.x + (lb.max.x - lb.min.x) * j / 4, lb.min.y + (lb.max.y - lb.min.y) * hy, lb.min.z + (lb.max.z - lb.min.z) * i / 8).applyMatrix4(o.matrixWorld); n++; if (blocked(w.x, w.y, w.z)) bad++; }
        return bad / n; };
      for (const ch of ONLY) {
        // (an emote handed to its character's own kit file, js/emotekit/<char>.js: that file's rolling no dice either)
        const kitSrc = await fetch('js/emotekit/' + ch + '.js').then(r => r.ok ? r.text() : '').catch(() => '');
        const av = RS.net.makeAvatar({ id: 'ec_' + ch, name: ch, char: ch }), r0 = {}; out[ch] = r0;
        const pose = { t: 'p', c: ch, h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x, fy + 1, at.z], rh: [at.x, fy + 1.05, at.z], s: 1, st: 0, flat: 1 };
        const step = (n) => { for (let i = 0; i < n; i++) av.update(1 / 30, pose); };
        for (let i = 0; i < 150 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.handPose); i++) { step(3); await new Promise(r => setTimeout(r, 50)); }
        const E = av.emote;      // (his own hands make the gestures: js/anatomy.js; nothing to load)
        step(20);
        const rag = av.c.rag, kH = rag.height / 1.68;
        const look = () => JSON.stringify({ face: rag.emoteFace || null, head: rag.headBig || 1, hide: rag.handHide, paint: rag.paint ? ['uOrange', 'uHair', 'uCoat'].map(k => +rag.paint[k].value.toFixed(3)) : null,
          stretch: rag.stretchS || null, scale: rag.group ? rag.group.scale.toArray().map(x => +x.toFixed(3)) : null, prop: av.c.prop ? av.c.prop.visible : null, hands: ['L', 'R'].map(S => { const hp = rag.handPose['lArm' + S]; return [!!hp.fc, !!hp.thumbAt, +Math.abs(hp.q.w).toFixed(4)]; }), handsPre: !!rag.handsPre, glasses: !!E.glasses, post: !!E.post });
        const base = look(), n0 = count();
        const clean = (how) => { const bad = []; if (Object.keys(E.props).length) bad.push('props kept: ' + Object.keys(E.props).join(','));
          const now = look(); if (now !== base) bad.push('body not restored: ' + now + ' (was ' + base + ')'); const n = count(); if (n !== n0) bad.push(`scene has ${n - n0} more things`); return bad.length ? how + ': ' + bad.join('; ') : ''; };
        // where every prop not held in a hand is (to compare one run with another)
        const snap = () => { const s = {}; for (const k in E.props) { const pr = E.props[k]; if (pr.visible && pr.parent && !(pr.userData.hold)) s[k] = pr.getWorldPosition(new T.Vector3()); } return s; };
        for (const id of CH[ch]) {
          const e = { date: [], n: 0, drift: 0, driftAt: '', off: 0, offAt: '', under: 0, underAt: '', wall: 0, wallAt: '', same: 0, sameAt: '', rnd: false, bad: [] }; r0[id] = e;
          e.rnd = typeof E[id] === 'function' && (/Math\.random/.test(E[id].toString()) || (/emotekit|\(this, t\)/.test(E[id].toString()) && /Math\.random/.test(kitSrc)));
          let snapA = null;
          // 1. all the way through
          av.doEmote(id); const ref = new Map(); let t = 0, fr = 0; const half = Math.round(E.dur * 0.45 * 30);
          while (E.active && t < 30) { step(1); t += 1 / 30; fr++;
            if (fr === half) snapA = snap();
            // (ONE BITE: both his hands on the one burger, and his head swelling)
            if (id === 'onebite') { const a = E.props.gripL, b = E.props.gripR; e.big = Math.max(e.big || 0, rag.headBig || 1); if (a && b && E.t > 0.6 && E.t < 3.1) e.apart = Math.max(e.apart || 0, a.position.distanceTo(b.position)); }
            // (the date: out at 2.5s, back at 4.4s: where she is from his hips, the way they face; the gap between their hands)
            if (id === 'date' && (fr === 75 || fr === 132)) { const KC = await import('./js/emotekit/kitc.js'), HK = await import('./js/emotekit/harry.js'), g = E.props.girl, F = g && g.userData.folk;
              if (!F) e.date.push({ t, none: true }); else { const pp = rag.pos('pelvis', new T.Vector3()), fw = new T.Vector3(0, 0, 1).applyQuaternion(rag.partQuat('pelvis', new T.Quaternion())); fw.y = 0; fw.normalize();
                const d = g.position.clone().sub(pp); d.y = 0; let gap = 9;
                for (const hS of ['L', 'R']) { const Fh = KC.handFrame(E, hS), G = new T.Vector3(...HK.DATE_FIST).multiplyScalar(Fh.s).applyQuaternion(Fh.q).add(Fh.wr); for (const gS of ['L', 'R']) gap = Math.min(gap, G.distanceTo(F.palm(gS))); }
                e.date.push({ t: +t.toFixed(2), side: +d.dot(new T.Vector3(fw.z, 0, -fw.x)).toFixed(3), ahead: +d.dot(fw).toFixed(3), gap: +gap.toFixed(4) }); } }
            for (const k in E.props) { const pr = E.props[k], h = pr.userData.hold; if (!pr.visible || !pr.parent) continue;
              if (h) { const Fh = HF(E, h.S); if (!Fh) { ref.delete(pr); continue; }
                // his own hand's frame as the props use it (js/anatomy.js handFrame: the wrist, the turn, the size), in it per 1.68m body
                M.compose(Fh.wr, Fh.q, v.setScalar(Fh.s)).invert(); const lp = pr.getWorldPosition(v).applyMatrix4(M), was = ref.get(pr); e.n++;
                if (h.at) { const d = Math.hypot(lp.x - h.at[0], lp.y - h.at[1], lp.z - h.at[2]); if (d > e.off) { e.off = d; e.offAt = k + '@' + t.toFixed(2); } }
                if (was) { const d = lp.distanceTo(was); if (d > e.drift) { e.drift = d; e.driftAt = k + '@' + t.toFixed(2); } } ref.set(pr, lp.clone()); }
              if (fr % 5 === 0) { meshBox(pr); if (!box.isEmpty()) { const fl = FLOOR.at ? FLOOR.at(pr.position.x, pr.position.z) || 0 : 0, u = fl - box.min.y; if (u > e.under) { e.under = u; e.underAt = k + '@' + t.toFixed(2); }
                const sz = box.getSize(v); if (Math.max(sz.x, sz.z) > 1.2) { const w = inWall(pr); if (w > e.wall) { e.wall = w; e.wallAt = k + '@' + t.toFixed(2); } } } } } }
          e.t = +t.toFixed(2); step(10); const c1 = clean('at the end'); if (c1) e.bad.push(c1);
          // 2. stopped part-way (walked off, a new emote, the map changing, leaving: emotes.js stop()), checking on the way
          // that it's at the same place as last time at the same moment
          av.doEmote(id); step(half); const snapB = snap();
          if (snapA) for (const k in snapA) if (snapB[k]) { const d = snapA[k].distanceTo(snapB[k]); if (d > e.same) { e.same = d; e.sameAt = k; } }
          E.stop(); step(10); const c2 = clean('stopped part-way'); if (c2) e.bad.push(c2);
          // 3. knocked flying part-way
          av.doEmote(id); step(Math.round(E.dur * 0.6 * 30)); av.knock(new T.Vector3(1, 0, 0.3), 6); for (let i = 0; i < 160; i++) step(1); const c3 = clean('knocked down'); if (c3) e.bad.push(c3);
          for (const k of ['drift', 'off', 'under', 'wall', 'same']) e[k] = +e[k].toFixed(3);
        }
        av.dispose && av.dispose();
      }
      if (ONLY.includes('harry')) out.vanPlaces = await (async () => { const HK = await import('./js/emotekit/harry.js'), SP = await import('./js/emotekit/space.js'), B = room.bounds;
        let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bad = [], modes = {}, fy0 = SP.floorAt(P.head.x, P.head.z); let n = 0;
        for (let tries = 0; n < 40 && tries < 2000; tries++) { const x = B.x0 + rnd() * (B.x1 - B.x0), z = B.z0 + rnd() * (B.z1 - B.z0), yaw = rnd() * 6.28 - 3.14;
          if (SP.anyHit(room, x, z, 0, 0.25, 0.25, 0.1, 1.8) || Math.abs(SP.floorAt(x, z) - fy0) > 0.5) continue; n++;
          const st = HK.vanPlan(room, x, z, yaw), where = `${x.toFixed(2)},${z.toFixed(2)}`; modes[st.mode] = (modes[st.mode] || 0) + 1;
          if (st.mode !== 'none') { const HL = HK.VAN.len / 2 + 0.05, HW = HK.VAN.wid / 2 + 0.05;
            if (SP.anyHit(room, st.x, st.z, st.yaw, HL, HW)) bad.push('in something at ' + where);
            if (!SP.level(st.x, st.z, st.yaw, HL, HW, st.y, 0.06)) bad.push('not level at ' + where);
            if (st.mode === 'drive') { const L = Math.min(st.run, st.lane > 0 ? 12 : 7.5) - 0.3, sn = Math.sin(st.yaw), cs = Math.cos(st.yaw);
              for (let d = 0.5; d <= L; d += 0.5) if (SP.anyHit(room, st.x + sn * d * st.lane, st.z + cs * d * st.lane, st.yaw, HL - 0.05, HW - 0.1)) { bad.push('its road blocked at ' + where); break; } } }
          for (const h of st.homes) if (h && SP.anyHit(room, h[0], h[1], 0, 0.12, 0.12, 0.1, 1.2)) { bad.push('a kid in something at ' + where); break; }
          if (st.path) for (let i = 1; i < st.path.length; i++) { let a = st.path[i - 1]; const b2 = st.path[i]; if (i === 1) { const L = Math.hypot(b2[0] - a[0], b2[1] - a[1]), k = Math.min(1, 0.5 / Math.max(L, 1e-6)); a = [a[0] + (b2[0] - a[0]) * k, a[1] + (b2[1] - a[1]) * k]; }
            if (!SP.clearWalk(room, a, b2, 0.1)) { bad.push('the kids\' way blocked at ' + where); break; } } }
        return { n, modes, bad }; })();
      return out;
    }, { CH, ONLY });
    for (const ch of ONLY) for (const id of CH[ch]) { const e = res[ch] && res[ch][id]; if (!e) { C.ok(false, `${ch} ${id}: didn't run`); continue; }
      console.log(`  ${ch} ${id}: ${e.t}s, held-prop frames ${e.n}, worst slip ${(e.drift * 100).toFixed(1)}cm (${e.driftAt}), off its place in the hand ${(e.off * 100).toFixed(1)}cm (${e.offAt}), under floor ${(e.under * 100).toFixed(1)}cm ${e.underAt}, in walls ${(e.wall * 100).toFixed(0)}% ${e.wallAt}, run to run ${(e.same * 100).toFixed(1)}cm ${e.sameAt}`);
      C.ok(e.drift < 0.025, `${ch} ${id}: a prop slips in the hand by ${(e.drift * 100).toFixed(1)}cm in one frame (${e.driftAt})`);
      C.ok(e.off < 0.012, `${ch} ${id}: a held prop is ${(e.off * 100).toFixed(1)}cm off its place in the hand (${e.offAt})`);
      C.ok(e.under < 0.02, `${ch} ${id}: a prop goes ${(e.under * 100).toFixed(1)}cm under the floor (${e.underAt})`);
      C.ok(e.wall < 0.04, `${ch} ${id}: ${(e.wall * 100).toFixed(0)}% of a big prop is in a wall or out of the room (${e.wallAt})`);
      C.ok(e.same < 0.03, `${ch} ${id}: the same moment is ${(e.same * 100).toFixed(1)}cm different from one go to the next (${e.sameAt})`);
      C.ok(!e.rnd, `${ch} ${id}: uses Math.random (everyone in a room must see the same thing)`);
      if (id === 'onebite') { console.log(`  noah onebite: his two hands' burgers ${(e.apart * 1000).toFixed(0)}mm apart at worst, his head x${e.big.toFixed(2)}`); C.ok(e.apart < 0.02, `noah onebite: his hands hold the burger ${(e.apart * 1000).toFixed(0)}mm apart`); C.ok(e.big > 1.6, `noah onebite: his head only swells to ${e.big.toFixed(2)}`); }
      for (const m of e.bad) C.ok(false, `${ch} ${id}: ${m}`);
      if (id === 'date') { C.ok(e.date.length === 2, `harry date: only ${e.date.length} of 2 walking moments looked at`);
        for (const o of e.date) { console.log(`  harry date @${o.t}s: her ${o.side}m to his side, ${o.ahead}m ahead, hands ${(o.gap * 100).toFixed(1)}cm apart`);
          C.ok(!o.none, `harry date @${o.t}s: no little girl`);
          C.ok(Math.abs(o.side) > 0.3 && Math.abs(o.side) < 0.8, `harry date @${o.t}s: she isn't beside him (${o.side}m to his side)`);
          C.ok(Math.abs(o.ahead) < 0.2, `harry date @${o.t}s: she's ${o.ahead}m in front of / behind him, not beside him`);
          C.ok(o.gap < 0.02, `harry date @${o.t}s: her hand isn't in his (${(o.gap * 100).toFixed(1)}cm apart)`); } } }
    const vp = res.vanPlaces; if (vp) { console.log(`  harry van: planned at ${vp.n} spots round the pub: ${JSON.stringify(vp.modes)}, ${vp.bad.length} bad`);
      C.ok(vp.n >= 30, `harry van: only ${vp.n} spots to plan at`); for (const m of vp.bad.slice(0, 6)) C.ok(false, 'harry van: ' + m); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
