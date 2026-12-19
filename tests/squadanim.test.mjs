// THE SQUAD'S MOVEMENT (js/tommyanim.js, on for a body whose modelBody says `anim2`): what tests/tommyanim.test.mjs
// asks of Tommy, asked of every character that has it, each on their own body (their own trunk's shape from their own
// skin, their own arms, legs, feet and height). On a phone, stepped at 60fps:
//  as one of the squad (walks off, runs, stops; turns round at a run; knocked over and up again):
//   - no arm whips round (angular acceleration), the hips never lurch sideways, the feet don't snap getting up
//   - no arm's skin goes into their own trunk (its cross sections, measured from their own skin)
//   - a foot that's down stays where it is (no sliding), and no sole goes through the floor
//   - a hand never goes into a thigh (the hand's own thickness against the thigh's)
//  as a player's body (net.makeAvatar: Ronnie is only ever this): walked, run and stopped by the poses a player sends,
//   the same measures.
// A character is switched on (js/squad.js modelBody.anim2) only when theirs passes here.
//   CHARS=lewis,ben   only these        SQUAD_FORCE=1   trial it on everyone (rs_anim2 = '1'), switched on or not
//   SQUAD_LOG=1       print each character's measures
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const ONLY = (process.env.CHARS || '').split(',').filter(Boolean), FORCE = !!process.env.SQUAD_FORCE, OLD = !!process.env.SQUAD_OLD;      // (SQUAD_OLD=1: the old movement on everyone, measured the same way: what it fixes)
// who has it (js/squad.js, js/tommy.js): the test fails if a body is on that isn't listed here, or the other way about
export const ON = ['tommy'];

const PAGE = async ({ ids, force, dbg, old, runF }) => {
  const T = RS.THREE, A = await import('./js/tommyanim.js'), dt = 1 / 60;
  let sd = 777; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const fl = (x, z) => (RS.floorAt ? RS.floorAt(x, z) || 0 : 0);
  // ---- one body's measures: its trunk's slices and its arms' skin, its soles, its hands and thighs
  const kit = (r) => { const m = r.mesh, sk = m.skeleton, g = m.geometry, names = sk.bones.map(b => b.name), k = r.height / 1.68;
    const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, NV = P.count;
    const main = (v) => { let bk = 0, bw = -1; for (let q = 0; q < 4; q++) { const w = SW.getComponent(v, q); if (w > bw) { bw = w; bk = SI.getComponent(v, q); } } return names[bk] || ''; };
    // the torso's cross sections in the bind pose, every 2cm up: an ellipse from its own skin (3rd-97th percentile)
    const Y0 = 0.7 * k, DY = 0.02, NS = 46, S = Array.from({ length: NS }, () => ({ xs: [], zs: [] })), ARM = [], waist = r.parts.chest.def.a.y + 0.03, low = Y0 + 0.06 * k;
    // (the armpit, where an arm's skin is meant to meet the chest: 12 cm round the shoulder on Tommy, whose upper arm is
    // 8.5 cm thick there; as far round a thicker arm as that is round his)
    // (a body whose arms may press into its sides (modelBody.armGive, tommyanim.js torsoProfile: everyone's but Tommy's):
    // its forearms' and hands' skin is measured, and its upper arms by their own line, shoulder to elbow, which stays
    // outside the trunk: the sleeve hanging off an upper arm and the cloth webbed under it aren't an arm in a body)
    const prof = A.torsoProfile(r), give = prof && prof.give && prof.give.u > 0 ? prof.give : null, sh = [r.parts.uArmL.def.a, r.parts.uArmR.def.a], pit = Math.max(0.12 * k, prof ? 1.41 * prof.ru / 0.8 : 0), st = Math.max(1, Math.floor(NV / 60000));
    for (let v = 0; v < NV; v++) { const n = main(v), x = P.getX(v), y = P.getY(v), z = P.getZ(v);
      if (/^(trunk|spine|hips|chest)/.test(n)) { const i = Math.floor((y - Y0) / DY); if (i >= 0 && i < NS) { S[i].xs.push(x); S[i].zs.push(z); } }
      // (the arm's skin away from the armpit, which is meant to meet the chest)
      else if ((give ? /^(forearm|hand|fingers|middle|thumb|index|ring|little|palm|wrist)/ : /^(upperarm|forearm|hand|fingers|middle|thumb|index|ring|little|palm|wrist|elbow)/).test(n) && v % (2 * st) === 0 && Math.min(...sh.map(s => Math.hypot(x - s.x, y - s.y, z - s.z))) > pit) ARM.push(v); }
    const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
    const SL = S.map((s) => { if (s.xs.length < 20) return null; const cx = (pct(s.xs, 0.98) + pct(s.xs, 0.02)) / 2, cz = (pct(s.zs, 0.98) + pct(s.zs, 0.02)) / 2;
      return { cx, cz, a: (pct(s.xs, 0.97) - pct(s.xs, 0.03)) / 2 - 0.003, zf: pct(s.zs, 0.97) - cz - 0.003, zb: cz - pct(s.zs, 0.03) - 0.003 }; });
    const depthAt = (x, y, z) => { const s = SL[Math.floor((y - Y0) / DY)]; if (!s) return 0; const dx = x - s.cx, dz = z - s.cz, bb = dz > 0 ? s.zf : s.zb; if (s.a <= 0 || bb <= 0) return 0;
      const rr = Math.hypot(dx / s.a, dz / bb); if (rr >= 1) return 0; const th = Math.atan2(dz, dx); return (1 - rr) / Math.hypot(Math.cos(th) / s.a, Math.sin(th) / bb); };
    const bi = (n) => names.indexOf(n), CH = bi('chest'), HP = bi('hips'), _v = new T.Vector3(), _q = new T.Vector3(), _C = new T.Matrix4(), _H = new T.Matrix4();
    const inv = (b, out) => out.copy(m.bindMatrixInverse).multiply(sk.bones[b].matrixWorld).multiply(sk.boneInverses[b]).multiply(m.bindMatrix).invert();
    const pen = () => { RS.scene.updateMatrixWorld(true); sk.update(); inv(CH, _C); inv(HP, _H); let mx = 0;
      for (const v of ARM) { m.getVertexPosition(v, _v); _q.copy(_v).applyMatrix4(_C); let d = 0;
        if (_q.y >= waist) d = depthAt(_q.x, _q.y, _q.z); else { _q.copy(_v).applyMatrix4(_H); if (_q.y > low) d = depthAt(_q.x, _q.y, _q.z); }
        if (d > mx) { mx = d; pen.at = `${main(v)} y${_q.y.toFixed(2)} x${_q.x.toFixed(2)} z${_q.z.toFixed(2)}`; } } 
      pen.up = 0; if (give) for (const S of ['L', 'R']) { const a0 = end(r, 'uArm' + S, 'a'), b0 = end(r, 'uArm' + S, 'b'); for (const t of [0.5, 0.75, 1]) { _v.copy(a0).lerp(b0, t); if (_v.distanceTo(a0) < pit) continue; m.worldToLocal(_v); _q.copy(_v).applyMatrix4(_C);
        let d = 0; if (_q.y >= waist) d = depthAt(_q.x, _q.y, _q.z); else { _q.copy(_v).applyMatrix4(_H); if (_q.y > low) d = depthAt(_q.x, _q.y, _q.z); } if (d > pen.up) pen.up = d; } }
      return mx; };
    const ARMB = names.map((n, i) => /^(upperarm|forearm|hand)_[lr]$/.test(n) ? i : -1).filter(i => i >= 0);
    const LEGB = names.map((n, i) => /^(foot|toe)_[lr]$/.test(n) ? i : -1).filter(i => i >= 0);
    return { r, m, sk, names, pen, ARMB, LEGB, HP, rh: prof ? prof.rh : 0.045 * k, give: give ? give.l : 0, soles: null }; };
  // (their soles: the points of them within 3.5 cm of the floor as they stand, each foot's heel and ball)
  const soles = (K) => { const r = K.r, m = K.m, v = new T.Vector3(), samples = [], fwd = new T.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw)), left = new T.Vector3(Math.cos(r.yaw), 0, -Math.sin(r.yaw)), f0 = fl(r.root.x, r.root.z);
    r.group.updateMatrixWorld(true); K.sk.update(); const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 40000));
    for (let i = 0; i < P.count; i += st) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y - f0 < 0.035) { const d = v.clone().sub(r.root); samples.push({ i, x: d.dot(left), z: d.dot(fwd) }); } }
    const feet = {}; for (const S of ['L', 'R']) { const ss = samples.filter(s => (S === 'L') === (s.x > 0)); if (ss.length < 6) return null; const z0 = Math.min(...ss.map(s => s.z)), L = Math.max(...ss.map(s => s.z)) - z0, thin = (a) => a.filter((s, j) => j % Math.max(1, Math.floor(a.length / 40)) === 0);
      feet[S] = { len: L, all: thin(ss), heel: thin(ss.filter(s => s.z < z0 + 0.22 * L)), ball: thin(ss.filter(s => s.z > z0 + 0.6 * L && s.z < z0 + 0.8 * L)) };
      // (how high each stands, to tell a foot that's down from one skimming the floor on its way past)
      for (const g of ['heel', 'ball']) { let y = 0; for (const s of feet[S][g]) { m.getVertexPosition(s.i, v); v.applyMatrix4(m.matrixWorld); y += v.y - f0; } feet[S][g + '0'] = y / (feet[S][g].length || 1); } }
    return feet; };
  const _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3();
  const turns = (K, ix) => ix.map(i => { const q = new T.Quaternion(); K.sk.bones[i].matrixWorld.decompose(_p, q, _s); return q; });
  const bq = (r, n) => { const q = r.parts[n].body.quaternion; return new T.Quaternion(q.x, q.y, q.z, q.w); }, bp = (r, n) => { const p = r.parts[n].body.position; return new T.Vector3(p.x, p.y, p.z); };
  const end = (r, n, e) => { const d = r.parts[n].def; return d[e].clone().sub(d.center).applyQuaternion(bq(r, n)).add(bp(r, n)); };
  const segDist = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.addScaledVector(ab, t)); };
  // ---- a scenario: [frames, what to do first] pairs, stepped by `step`; measured from frame 6
  const run = (K, seq, step, o = {}) => { const r = K.r, out = { soleLen: K.soles ? +Math.max(K.soles.L.len, K.soles.R.len).toFixed(3) : 0, armAcc: 0, armAt: '', hipAcc: 0, pen: 0, penF: -1, penU: 0, give: K.give, footAcc: 0, slide: 0, slideF: -1, under: 0, thigh: 0, thighF: -1 };
    let f = 0, qa = null, wa = null, qf = null, wf = null, hp = []; const runS = { L: null, R: null };
    for (const [n, fn] of seq) { fn(); for (let i = 0; i < n; i++, f++) {
      step(); r.group.updateMatrixWorld(true);
      const AQ = turns(K, K.ARMB), W = qa ? AQ.map((q, k) => q.angleTo(qa[k]) / dt) : null;
      if (W && wa && f > 6) W.forEach((w, k) => { const a = Math.abs(w - wa[k]) / dt * 57.3; if (a > out.armAcc) { out.armAcc = a; out.armAt = `f${f} ${K.names[K.ARMB[k]]}`; } });
      qa = AQ; wa = W;
      const F = turns(K, K.LEGB), WF = qf ? F.map((q, k) => q.angleTo(qf[k]) / dt) : null;
      if (WF && wf && f > 6 && r.mode === 'blend') WF.forEach((w, k) => { out.footAcc = Math.max(out.footAcc, Math.abs(w - wf[k]) / dt * 57.3); });
      qf = F; wf = WF;
      K.sk.bones[K.HP].matrixWorld.decompose(_p, new T.Quaternion(), _s); hp.push([_p.x, _p.z]); if (hp.length > 3) hp.shift();
      if (hp.length === 3 && f > 6 && r.mode === 'anim') out.hipAcc = Math.max(out.hipAcc, Math.hypot(hp[2][0] - 2 * hp[1][0] + hp[0][0], hp[2][1] - 2 * hp[1][1] + hp[0][1]) / (dt * dt));
      if (o.pen && f % 3 === 0 && r.mode !== 'ragdoll') { const d = K.pen(); if (d > out.pen) { out.pen = d; out.penF = f; out.penAt = K.pen.at; } if (K.pen.up > out.penU) out.penU = K.pen.up; }
      // (the feet: only while they're walking themselves, upright; every other frame)
      if (o.feet && K.soles && r.mode === 'anim' && f > 6 && f % 2 === 0) { K.sk.update();
        for (const S of ['L', 'R']) { const ft = K.soles[S], avg = (ss) => { let x = 0, y = 0, z = 0, lo = 9; for (const s of ss) { K.m.getVertexPosition(s.i, _v); _v.applyMatrix4(K.m.matrixWorld); x += _v.x; y += _v.y; z += _v.z; lo = Math.min(lo, _v.y - fl(_v.x, _v.z)); } const n = ss.length || 1; return { x: x / n, y: y / n, z: z / n, lo }; };
          const all = avg(ft.all), h = avg(ft.heel), b = avg(ft.ball); if (-all.lo > out.under) { out.under = -all.lo; out.underF = S + f; }
          // (down: the walk has this foot planted (gait.js: its own word for it, from the frame after it lands). The foot rolls
          // on the floor, heel first and off the ball, so whichever of the two has moved the less is the end it's standing on)
          const hh = h.y - fl(h.x, h.z) - ft.heel0, bh = b.y - fl(b.x, b.z) - ft.ball0, gf = r.legIK && r.legIK.feet && r.legIK.feet[S === 'L' ? 0 : 1], down = !!(gf && gf.stance), rs = runS[S], pt = { x: (h.x + b.x) / 2, z: (h.z + b.z) / 2 };
          if (dbg && f >= dbg[0] && f <= dbg[1]) (out.dbg || (out.dbg = [])).push([S + f, Math.round(hh * 1000), Math.round(bh * 1000), +pt.x.toFixed(2), +pt.z.toFixed(2), +r.root.z.toFixed(2), r.mode[0] + (r.legIK && r.legIK.written ? 'w' : '')].join('/'));
          if (down && rs) { if (rs.n++ > 0) { const d = Math.min(Math.hypot(h.x - rs.hx, h.z - rs.hz), Math.hypot(b.x - rs.bx, b.z - rs.bz)); if (d > out.slide) { out.slide = d; out.slideF = f; } if (dbg && d > (rs.mx || 0)) { rs.mx = d; rs.st[1] = Math.round(d * 1000); } } else { rs.hx = h.x; rs.hz = h.z; rs.bx = b.x; rs.bz = b.z; } } else { runS[S] = down ? { n: 0, st: [S + f, 0] } : null; if (down && dbg) (out.steps || (out.steps = [])).push(runS[S].st); } } }
      // (a hand in a thigh: the middle of the hand against each thigh's line, less their thicknesses)
      if (o.pen && r.mode === 'anim' && f > 6) for (const S of ['L', 'R']) { const tip = end(r, 'lArm' + S, 'b'), d = r.parts['lArm' + S].def, mid = tip.addScaledVector(d.dir.clone().applyQuaternion(bq(r, 'lArm' + S)), -0.5 * (r.handLen || 0.19));
        for (const S2 of ['L', 'R']) { const tp = r.parts['uLeg' + S2].def, dd = tp.r * 0.9 + K.rh * 0.6 - segDist(mid, end(r, 'uLeg' + S2, 'a'), end(r, 'uLeg' + S2, 'b')); if (dd > out.thigh) { out.thigh = dd; out.thighF = f; } } }
    } }
    out.armAcc = Math.round(out.armAcc); out.footAcc = Math.round(out.footAcc); out.hipAcc = +out.hipAcc.toFixed(1); for (const n of ['pen', 'penU', 'give', 'slide', 'under', 'thigh']) out[n] = +(out[n] * 100).toFixed(1); return out; };
  const away = (keep) => { for (const c of [...RS.cast, RS.tommy]) if (c && c !== keep && c.rag) { still(c); c.active = false; c.attacks = false; c.state = 'idle'; c.path = null; c.rag.setMode('anim'); c.rag.placeAt(40 + Math.random() * 6, 40 + Math.random() * 6, 0); c.rag.moveVel.set(0, 0, 0); } };
  // (free roam's own life is stopped: nobody's sent off to sit, drink, chat or look at their phone while they're measured)
  if (RS.director) RS.director.roamActs = null;
  const still = (c) => { c.activity = null; c.seated = false; c.roamAct = null; c.chatWith = null; c.dancing = false; c.roamT = 1e9; c.lookOverride = null; };
  const R = {}, cast = [...new Set([RS.tommy, ...RS.cast])].filter(c => c && c.rag && c.rag.modelLoaded && c.rag.mesh && c.rag.mesh.skeleton);
  R._on = cast.filter(c => c.rag.anim2).map(c => c.id || 'tommy'); R._cast = cast.map(c => c.id || 'tommy');
  // ---- as one of the squad
  for (const c of cast) { const id = c.id || 'tommy'; if (ids.length && !ids.includes(id)) continue; if (!c.rag.anim2 && !old) continue;
    const r = c.rag, K = kit(r), o = R[id] = { h: r.height };
    const reset = (x, z, yaw) => { away(c); still(c); c.active = false; c.attacks = false; c.tripping = 0; c.state = 'idle'; c.stateT = 0; c.faceYaw = yaw; r.setMode('anim'); r.placeAt(x, z, yaw); r.moveVel.set(0, 0, 0); c.path = null; };
    const step = () => { RS.player.rig.position.set(r.root.x + Math.sin(r.yaw + 0.9) * 4, 0, r.root.z + Math.cos(r.yaw + 0.9) * 4); c.nextMove = 1e9; RS.sim(dt, dt); };
    reset(0, -12, 0); for (let i = 0; i < 60; i++) step(); K.soles = soles(K); if (!K.soles) o.err = 'no soles found';
    reset(0, -12, 0);
    o.startstop = run(K, [[60, () => {}], [120, () => c.goTo(0, 19, 1.3)], [runF, () => { c.walkSpeed = 4.0; }], [120, () => { c.state = 'idle'; c.stateT = 0; c.faceYaw = 0; }]], step, { pen: true, feet: true });
    reset(0, -16, 0);
    o.turn = run(K, [[120, () => c.goTo(0, 19, 3.9)], [150, () => c.goTo(0, -19, 3.9)], [60, () => { c.state = 'idle'; c.faceYaw = Math.PI; }]], step, { pen: true });
    reset(0, -5, 0);
    o.fall = run(K, [[60, () => c.goTo(0, 18, 1.3)], [330, () => { c.knockOut('hit'); r.parts.pelvis.body.velocity.set(0.8, 2.5, 4.5); r.parts.chest.body.velocity.set(0.5, 2, 6); }]], step);
    reset(40, 40, 0); await new Promise(res => setTimeout(res, 0)); }
  // ---- as a player's body
  away(null);
  for (const id of ids.length ? ids : [...R._cast, 'ronnie']) { if (id !== 'ronnie' && !R._cast.includes(id)) continue;
    const pup = RS.net.makeAvatar({ id: 'sq_' + id, name: '', char: id }); if (!pup) { (R[id] || (R[id] = {})).err = 'no avatar'; continue; } pup.noTag = true;
    const at = new T.Vector3(0, 0, -14), q = [0, 0, 0, 1], pose = () => ({ t: 'p', c: id, h: [at.x, fl(at.x, at.z) + 1.62, at.z], q, l: [at.x + 0.25, fl(at.x, at.z) + 1.0, at.z + 0.1], rh: [at.x - 0.25, fl(at.x, at.z) + 1.05, at.z + 0.15], s: 1, st: 0, flat: 1 });
    for (let i = 0; i < 900; i++) { if (pup.c.rag && pup.c.rag.mesh && pup.c.rag.modelLoaded !== false && pup.c.rag.mesh.skeleton) break; RS.sim(dt, dt); pup.update(dt, pose()); await new Promise(res => setTimeout(res, 20)); }
    const r = pup.c.rag; if (!r || !r.mesh || !r.mesh.skeleton) { (R[id] || (R[id] = {})).err = 'the avatar never loaded'; continue; }
    if (id === 'ronnie') { if (r.anim2) R._on.push('ronnie'); R._cast.push('ronnie'); }
    if (!r.anim2 && !old) { if (pup.dispose) pup.dispose(); continue; }
    const o = R[id] || (R[id] = { h: r.height }); let sp = 0; const step = () => { at.z += sp * dt; RS.player.rig.position.set(at.x + 3, 0, at.z - 3); RS.sim(dt, dt); pup.update(dt, pose()); };
    for (let i = 0; i < 90; i++) step(); const K = kit(r); K.soles = soles(K); if (!K.soles) o.err = 'no soles found (avatar)';
    o.player = run(K, [[30, () => {}], [150, () => { sp = 1.4; }], [150, () => { sp = 4; }], [90, () => { sp = 0; }]], step, { pen: true, feet: true });
    if (pup.dispose) pup.dispose(); else if (RS.net.dropAvatar) RS.net.dropAvatar(pup); await new Promise(res => setTimeout(res, 0)); }
  return R;
};

export default async function () { const C = checker('squadanim'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript((f) => { try { sessionStorage.setItem('rs_rigall', '1'); if (f) sessionStorage.setItem('rs_anim2', f); } catch (e) {} }, OLD ? '0' : FORCE ? '1' : '');
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(async () => { RS.renderer.setAnimationLoop(null);
      for (let i = 0; i < 400 && ![RS.tommy, ...RS.cast].every(c => !c.rag || c.rag.modelLoaded); i++) await new Promise(res => setTimeout(res, 100));
      for (let i = 0; i < 200 && !RS.tommy.rag.clips; i++) await new Promise(res => setTimeout(res, 50)); });
    const res = await p.evaluate(PAGE, { ids: ONLY, force: FORCE, old: OLD, runF: +(process.env.SQUAD_RUNF || 150), dbg: process.env.SQUAD_DBG ? process.env.SQUAD_DBG.split(':').map(Number) : null });      // (SQUAD_DBG=150:230 with SQUAD_LOG: the feet's heights and places over those frames)
    if (!FORCE && !OLD && !ONLY.length) { const on = res._on.slice().sort().join(' '), want = ON.slice().sort().join(' ');
      C.ok(on === want, `the bodies with the new movement are [${on}]; this test lists [${want}] (tests/squadanim.test.mjs ON)`); }
    for (const id of Object.keys(res)) { if (id[0] === '_') continue; const o = res[id];
      if (process.env.SQUAD_LOG) console.log(`  ${id}: ${JSON.stringify(o)}`);
      C.ok(!o.err, `${id}: ${o.err}`);
      for (const k of ['startstop', 'turn', 'player']) { const s = o[k]; if (!s) continue; const who = `${id} (${k})`;
        C.ok(s.armAcc < 80000, `${who}: an arm popped (${s.armAcc} deg/s^2 at ${s.armAt}; under 80000)`);
        C.ok(s.hipAcc < 150, `${who}: the hips lurched sideways (${s.hipAcc} m/s^2; under 150)`);
        C.ok(s.pen < 3 + s.give, `${who}: an arm went ${s.pen}cm into the body (f${s.penF}, ${s.penAt}; under ${(3 + s.give).toFixed(1)}cm)`);
        C.ok(s.penU < 1.5, `${who}: an upper arm's own line went ${s.penU}cm into the body (under 1.5cm)`);
        C.ok(s.thigh < 2, `${who}: a hand went ${s.thigh}cm into a thigh (f${s.thighF}; under 2cm)`);
        if (k !== 'turn') { C.ok(s.slide < 3, `${who}: a planted foot slid ${s.slide}cm (f${s.slideF}; under 3cm)`); const ul = +Math.max(2.5, 11 * (s.soleLen || 0)).toFixed(1); C.ok(s.under < ul, `${who}: a sole went ${s.under}cm through the floor (${s.underF}; under ${ul}cm)`); } }
      if (o.fall) C.ok(o.fall.footAcc < 150000, `${id}: getting up, the feet snapped (${o.fall.footAcc} deg/s^2; under 150000)`); }
    C.ok(Object.keys(res).some(k => k[0] !== '_'), 'nobody was measured');
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
