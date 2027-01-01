// A character's emotes (js/emotekit/<char>.js), played on a phone held upright (390x844) with the clock stepped by hand,
// each four ways: to its end; stopped part way (a cancel: the same stop() as a map change, a kill or a player leaving);
// swapped for another emote part way (a start); and knocked down part way. Each time, after it:
//   - nothing of it left on the body or in the scene (none of its props, nor on anything else; nothing new showing on him; nothing more there than after the first go)
//   - the character back as he was: his body shown, his face and hands let go, his stretch undone, his props all gone
// and while it plays, per emote (spec):
//   hand:  [{ prop, side: 'L'|'R'|'near', from, to, max }]  the prop stays where it was in that hand (no drift), to `max` metres
//          ('near': whichever hand it's in: an emote that turns the way there's room for uses either)
//   as:    the emote's id, when the same one's played twice (another name for each);  wall: 'R'  something solid put on his right first
//   mouth: [{ prop, at: [x,y,z] (on the prop), from, to, max, min }]  that point of the prop within `max` m of his lips (and
//          never nearer than `min`)
//   near:  [{ prop, part, max, from?, to? }]  the prop stays within `max` m of that part of him (the whole time it's showing, or from `from` s, to `to` s)
//   worn:  [prop, ...]  a garment on his body (bound to it, with its shape) from 1s in
//   feet:  [{ from, to, max }]  his lower foot on the floor (within `max` m of where it is when he stands), from `from` s to `to` s
//          (his pose as drawn: forward kinematics)
// and the first go builds nothing on the spot (all of it made beforehand, in spare moments: emotes.js warmEmotes).
// Used by tests/emotekit_<char>.test.mjs: export default kitTest('<char>', { <emote id>: spec, ... }). o.avatar: played on a stand-in
// (an avatar as everyone else sees it) instead of your own body (Ronnie has none: he's the camera).
import { launch, newPage, sleep, checker } from './game.mjs';
import { startRoomHost } from './roomhost.mjs';

export function kitTest(char, specs, o = {}) {
  return async function () {
    const C = checker('emotekit_' + char), host = await startRoomHost(), b = await launch();
    try {
      const H = await newPage(b, { width: 390, height: 844, mobile: true });
      const ev = (f, a) => H.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
      await H.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2000);
      await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
      await ev((ch) => { localStorage.setItem('rs_uname', 'KIT'); document.querySelector(`#char-grid .mate[data-id="${ch}"]`).click(); }, char); await cl('#char-next'); await sleep(300);
      console.log('  .. lobby'); await cl('#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
      await cl('#room-go'); await sleep(400); await ev(() => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
      await ev(() => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
      await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); const solo = document.querySelector('#mode-grid .mp-step [data-v="roam0"]'); solo && solo.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500); await cl('#go');
      console.log('  .. loading'); await H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
      await ev(() => document.getElementById('play-flat').click()); await sleep(2000);
      await H.waitForFunction(() => !!RS.selfBody(), null, { timeout: 20000 }).catch(() => {});
      await ev(() => RS.renderer.setAnimationLoop(null));
      // (a slow machine hasn't made your own body yet, and it only comes as the game runs: stepped until it's here)
      if (!o.avatar) { const sb = await ev(async () => { for (let i = 0; i < 900 && !(RS.selfBody() && RS.selfBody().c.rag && RS.selfBody().c.rag.mesh); i++) { RS.sim(1 / 30, 1 / 30); await new Promise(r => setTimeout(r, 20)); } const b = RS.selfBody(); return b ? '' : JSON.stringify({ started: !!RS.G.started, locked: !!RS.player.locked, flat: !!RS.player.flatMode, char: RS.net.char, classes: document.body.className }); }); if (sb) throw new Error('your own body never came: ' + sb); }
      // (o.avatar: the character played on a stand-in, as everyone else sees them: Ronnie has no body of his own, he's the camera)
      if (o.avatar) await ev(async (ch) => { const T = RS.THREE, sp = RS.player.rig.position.clone(), at = new T.Vector3(sp.x + 2, 0, sp.z), q = [0, 0, 0, 1];
        RS.player.rig.position.set(at.x, sp.y, at.z - 12);
        const fy = () => (RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0), pose = () => ({ t: 'p', c: ch, h: [at.x, fy() + 1.62, at.z], q, l: [at.x + 0.25, fy() + 1.0, at.z + 0.1], rh: [at.x - 0.25, fy() + 1.05, at.z + 0.15], s: 1, st: 0, flat: 1 });
        const pup = RS.net.makeAvatar({ id: 'kit_' + ch, name: '', char: ch }); pup.noTag = true; window.__kit = { pup, pose };
        for (let i = 0; i < 900; i++) { if (pup.c.rag && pup.c.rag.mesh && pup.c.rag.ready !== false) break; RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); await new Promise(r => setTimeout(r, 20)); }
        for (let i = 0; i < 60; i++) { RS.sim(1 / 30, 1 / 30); pup.update(1 / 30, pose()); } }, char);
      const ids = (process.env.EMOTES || '').split(',').filter(Boolean), list = Object.keys(specs).filter(id => !ids.length || ids.includes(id));
      for (const id of list) {
        const r = await ev(PLAY, { id: specs[id].as || id, spec: specs[id], other: o.other || 'griddy' });
        console.log(`  ${id}: ` + JSON.stringify(r.info));
        for (const f of r.fails) C.ok(false, `${char} ${id}: ${f}`);
      }
      C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
    } finally { await b.close(); await host.close(); }
    return C.fails;
  };
}

// (in the page) one emote, four ways
async function PLAY({ id, spec, other }) {
  const T = RS.THREE, KP = window.__kit, sb = KP ? KP.pup : RS.selfBody(), em = sb.emote, r = sb.c.rag, fails = [], info = {}, dt = 1 / 30;
  const go = (e) => { if (KP) em.start(e); else { RS.mp.emoteCool = 0; RS.mp.emote(e); } };      // (a stand-in has no menu: start it on its own player)
  const seen = new Set(), tops = new Set(), step = (n = 1) => { for (let i = 0; i < n; i++) { RS.sim(dt, dt); if (KP) KP.pup.update(dt, KP.pose()); for (const k in em.props) { tops.add(em.props[k]); em.props[k].traverse(o => seen.add(o)); } } };      // (seen: everything its props were made of)
  const K = await import('./js/emotekit/common.js');
  // (everything made beforehand, as it would be a few seconds into a game)
  let n = 0; while (!(RS.emoteStats.ready && em.warmed && em.warmed.has(id)) && n++ < 30 * 90) step();      // (his own body's had its turn: `ready` can still be true from before he was there)
  info.warmFrames = n; step(10);
  const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const ids = () => { const s = new Set(); r.group.traverse(o => s.add(o.uuid)); return s; };
  const base = ids(), hid0 = { ...(r.partHide || {}) }; let after1 = 0;
  const check = (how) => {
    step(4);      // (a hand lets go of what it held two frames after it's last held)
    const now = ids(), extra = []; r.group.traverse(o => { if (!base.has(o.uuid) && vis(o) && (o.isMesh || o.isLine || o.isPoints || o.isSprite)) extra.push(o.name || o.type); });
    if (extra.length) fails.push(`${how}: left on his body: ${[...new Set(extra)].slice(0, 6).join(', ')}`);
    if (!after1) after1 = now.size; else if (now.size > after1) fails.push(`${how}: his body has ${now.size - after1} more things on it than after the first go`);
    const sx = []; RS.scene.traverse(o => { if (seen.has(o)) sx.push(o.name || o.type); });
    if (sx.length) fails.push(`${how}: left in the scene: ${[...new Set(sx)].slice(0, 6).join(', ')}`);
    // (each prop let go of altogether: not left on something of its own, or on him (tests/crowd20 counts a prop with anything
    // to hang on as left in the world: Oliver's radio and mic stayed on their clips, 2.31.330))
    const on = [...tops].filter(o => o.parent).map(o => (o.name || o.type) + ' (on ' + (o.parent.name || o.parent.type) + ')');
    if (on.length) fails.push(`${how}: props still put on something: ${[...new Set(on)].slice(0, 6).join(', ')}`);
    if (Object.keys(em.props).length) fails.push(`${how}: props still held: ${Object.keys(em.props)}`);
    if (r.emoteFace) fails.push(`${how}: his face is still set by it`);
    if (!r.mesh.visible || !r.group.visible) fails.push(`${how}: his body is hidden`);
    if (r.stretchS) fails.push(`${how}: his stretch wasn't undone`);
    if (r.partHide) for (const k in r.partHide) if (!!r.partHide[k] !== !!hid0[k]) fails.push(`${how}: his ${k} is ${r.partHide[k] ? 'still hidden' : 'shown (it was hidden before)'}`);
    if (r.paint) for (const k of ['uOrange', 'uHair', 'uCoat']) if (r.paint[k] && r.paint[k].value > 0.001) fails.push(`${how}: his paint ${k} wasn't undone`);
    if (r.holds) for (const s in r.holds) if (r.holds[s] && r.holds[s].bake && !r.holds[s].out) fails.push(`${how}: his ${s.slice(-1)} hand still holds something`);
  };
  const handM = (S) => { const hb = r.handBone && r.handBone['lArm' + S], bone = hb >= 0 ? r.bones[hb] : null; if (!bone) return null; r.group.updateWorldMatrix(true, false); return new T.Matrix4().compose(bone.position, bone.quaternion, new T.Vector3(1, 1, 1)).premultiply(r.group.matrixWorld); };
  // (his lips as drawn this frame: from the pose (forward kinematics), as his bones are. The body's physics step carries his
  // head's body on past it by its speed (1cm on a quick nod), so a mic held still at his lips measured from that moved)
  const fkb = r.defs.map(() => ({ p: new T.Vector3(), q: new T.Quaternion() })), hix = r.defs.indexOf(r.parts.head.def);
  const mouth = () => { r.computeFK(fkb); const { p, q } = fkb[hix]; return new T.Vector3(0, -0.06 * em.kH, 0.1 * em.kH).applyQuaternion(q).add(p); };
  const lix = ['L', 'R'].map(S => r.defs.indexOf(r.parts['lLeg' + S].def)), flY = () => (RS.floorAt ? RS.floorAt(r.root.x, r.root.z) || 0 : 0);
  // (`ball`: the ball of his lower foot off the floor. Up on his toes his ankle rises and the shin's end with it, so an emote that lifts his heels is
  // measured there: spec.feet's `ball: true`)
  const GK = await import('./js/emotekit/griddy.js'), ball = () => { r.computeFK(fkb); const G = GK.measure(r); return Math.min(...['L', 'R'].map((S, n) => { const d = r.defs[lix[n]], { p, q } = fkb[lix[n]], f = G.leg[S].foot, fp = r.footPose && r.footPose['lLeg' + S];
    const a = G.leg[S].rest.clone().sub(d.center).applyQuaternion(q).add(p), t = q.clone(); if (fp) t.multiply(fp.q); return a.y + new T.Vector3(0, -f.A0, f.ball).applyQuaternion(t).y - G.leg[S].sole; })) - flY(); };
  const sole = () => { r.computeFK(fkb); return Math.min(...lix.map(i => { const d = r.defs[i], { p, q } = fkb[i]; return d.b.clone().sub(d.center).applyQuaternion(q).add(p).y - d.b.y; })) - flY(); };
  const wp = (p, at) => { p.updateWorldMatrix(true, false); return p.localToWorld(new T.Vector3(...(at || [0, 0, 0]))); };
  // ---- to its end, watching its props
  const built0 = RS.emoteStats.built, forced0 = K.kitStats.forced, drift = {}, lips = {}, lipsMin = {}, near = {}, worn = {}, l0 = {};
  const sole0 = sole(), ball0 = ball(), feet = {};
  // (something solid on his right, as big as a wardrobe: he's the one who has to go round it)
  if (spec.wall) { const p = K.onFloor(em, spec.wall === 'R' ? -0.81 : 0.81, 0, -0.36), was = sb.c.room, box = { x0: p.x - 0.3, x1: p.x + 0.3, z0: p.z - 0.3, z1: p.z + 0.3, y1: p.y + 2 }; sb.c.room = { near: null, colliders: [], blockers: [box], bounds: null }; info.wall = spec.wall; go(id); step(2); sb.c.room = was; }
  else go(id);
  let t = spec.wall ? 2 * dt : 0;
  if (em.id !== id) { fails.push('it didn\'t start'); return { fails, info }; }
  while (em.active && t < 30) { step(); t += dt;
    for (const [i, h] of (spec.hand || []).entries()) { const p = em.props[h.prop]; if (!p || t < h.from || t > h.to) continue; const w = wp(p), off = (S) => { const M = handM(S); return M ? new T.Vector3().setFromMatrixPosition(M).distanceTo(w) : 9; };
      if (h.side === 'near') { h.side = off('L') < off('R') ? 'L' : 'R'; info['hand_' + h.prop] = h.side; } const M = handM(h.side); if (!M) continue;
      if (!l0[i]) l0[i] = w.clone().applyMatrix4(M.clone().invert()); else drift[i] = Math.max(drift[i] || 0, l0[i].clone().applyMatrix4(M).distanceTo(w)); }
    for (const [i, m] of (spec.mouth || []).entries()) { const p = em.props[m.prop]; if (!p || t < m.from || t > m.to) continue; const d = wp(p, m.at).distanceTo(mouth()); lips[i] = Math.max(lips[i] || 0, d); lipsMin[i] = Math.min(lipsMin[i] ?? 9, d); }
    for (const [i, f] of (spec.feet || []).entries()) { if (t < f.from || t > f.to) continue; feet[i] = Math.max(feet[i] || 0, Math.abs(f.ball ? ball() - ball0 : sole() - sole0)); }
    for (const [i, m] of (spec.near || []).entries()) { const p = em.props[m.prop]; if (!p || !vis(p) || t < (m.from || 0) || t > (m.to ?? 1e9)) continue; r.computeFK(fkb); near[i] = Math.max(near[i] || 0, wp(p).distanceTo(fkb[r.defs.indexOf(r.parts[m.part].def)].p)); }      // (that part as it's drawn, as mouth() above: its body is carried on past it by its speed, 3 cm in a quick lunge)
    if (Math.abs(t - 1.2) < dt / 2) for (const k of (spec.worn || [])) { const g = em.props[k]; worn[k] = !!(g && g.parent === r.group && g.visible && g.skeleton === r.mesh.skeleton && g.geometry.attributes.position && g.geometry.attributes.position.count > 24); info['worn_' + k] = g ? [g.parent === r.group, g.visible, g.skeleton === r.mesh.skeleton, g.geometry.attributes.position && g.geometry.attributes.position.count] : 'none'; }
  }
  info.len = +t.toFixed(2); info.built = RS.emoteStats.built - built0; info.forced = K.kitStats.forced - forced0;
  if (info.built || info.forced) fails.push(`its first go made ${info.built} props and ${info.forced} clothes on the spot (a freeze): they should be made beforehand`);
  (spec.hand || []).forEach((h, i) => { info['drift_' + h.prop] = +(drift[i] ?? -1).toFixed(3); if (drift[i] == null) fails.push(`the ${h.prop} was never in his ${h.side} hand`); else if (drift[i] > (h.max || 0.012)) fails.push(`the ${h.prop} drifted ${drift[i].toFixed(3)} m in his ${h.side} hand`); });
  (spec.mouth || []).forEach((m, i) => { info['lips_' + m.prop] = +(lips[i] ?? -1).toFixed(3); if (lips[i] == null || lips[i] > m.max) fails.push(`the ${m.prop} was ${lips[i] == null ? 'never' : lips[i].toFixed(3) + ' m'} from his lips (want within ${m.max})`);
    if (m.min != null) { info['lipsMin_' + m.prop] = +(lipsMin[i] ?? -1).toFixed(3); if (lipsMin[i] != null && lipsMin[i] < m.min) fails.push(`the ${m.prop} came ${lipsMin[i].toFixed(3)} m from his lips (want never nearer than ${m.min})`); } });
  (spec.near || []).forEach((m, i) => { info['near_' + m.prop] = +(near[i] ?? -1).toFixed(3); if (near[i] == null || near[i] > m.max) fails.push(`the ${m.prop} was ${near[i] == null ? 'never shown' : near[i].toFixed(3) + ' m'} from his ${m.part} (want within ${m.max})`); });
  (spec.feet || []).forEach((f, i) => { info['feet' + (i || '')] = +(feet[i] ?? -1).toFixed(3); if (feet[i] > f.max) fails.push(`his lower foot was ${feet[i].toFixed(3)} m off the floor (or through it) between ${f.from}s and ${f.to}s (want within ${f.max})`); });
  for (const k of (spec.worn || [])) if (!worn[k]) fails.push(`the ${k} wasn't on him 1.2s in`);
  check('at its end');
  // ---- stopped part way; swapped for another; knocked down
  const mid = spec.mid || 2.5;
  const part = (f) => { go(id); for (let s = 0; s < mid; s += dt) step(); if (em.id !== id) { fails.push('it ended before ' + mid + 's'); return false; } f(); return true; };
  if (part(() => em.stop())) check('stopped');
  if (part(() => go(other))) { if (em.id !== other) fails.push(`${other} didn't take over`); for (let i = 0; i < 30 * 30 && em.active; i++) step(); check('swapped for ' + other); }
  if (part(() => sb.knock(new T.Vector3(1, 0, 0), 5))) { step(2); const left = Object.keys(em.props).length; if (left || em.active) fails.push(`knocked down: still on (${left} props)`);
    for (let i = 0; i < 30 * 6 && sb.down > 0; i++) step(); step(15); check('knocked down'); }
  return { fails, info };
}
