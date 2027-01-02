// JOE'S EMOTES (js/emotekit/joe.js): THE WORM, UP THE REDS, SCOUT'S HONOUR and CLEAN UP ON AISLE FOUR, on his body as everyone
// else sees it (a phone held upright, the clock stepped by hand). For each:
//  - it starts, runs its length and ends by itself; it's stopped part way; swapped for another; and he's knocked down part way.
//    After each: no props left (in the scene, on him or held), his face, hands and arms let go
//  - nothing of his drawn skin more than 1.5cm under the floor on any frame, no bone lost (NaN), no elbow pulled apart, no
//    wrist bent past 80 degrees, no arm snapping round (over 2,400 degrees a second)
//  - THE WORM: it gets him right down (his chest on the floor), a hand planted on the floor (its wrist under 5.6cm up: on the floor it's 5) doesn't slide (1.5cm a frame), and he
//    ends up on his feet where he started
//  - AISLE FOUR: no tin rolls through his feet, its stand or another tin; the last tin is held, then set down where the stack is
//  - the same moment looks the same every time (nothing random), and its words are plain ones (no emojis)
// JOE=worm,reds (default: all)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const IDS = ['worm', 'reds', 'scout', 'aisle4'], ONLY = (process.env.JOE || IDS.join(',')).split(',').filter(i => IDS.includes(i));

export default async function () {
  const C = checker('joeemotes'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const res = await p.evaluate(async ({ ONLY, IDS }) => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, E = await import('./js/emotes.js'), J = await import('./js/emotekit/joe.js'), bad = [], info = {}, dt = 1 / 30;
      const list = (E.CHAR_EMOTES.joe || []).map(e => e.id); if (IDS.some(i => !list.includes(i))) return { bad: ['his emotes: ' + list], info };
      if (/Math\.random/.test(await fetch('js/emotekit/joe.js').then(r => r.text()))) bad.push('js/emotekit/joe.js uses Math.random');
      const P = RS.player, f = new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize(), at = P.head.clone().addScaledVector(f, 4), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(at.x - P.head.x, at.z - P.head.z), 0)), fy = RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0;
      const pose = { t: 'p', c: 'joe', h: [at.x, fy + 1.62, at.z], q: [q.x, q.y, q.z, q.w], l: [at.x + 0.25, fy + 1, at.z], rh: [at.x - 0.25, fy + 1.05, at.z], s: 1, st: 0, flat: 1 };
      const av = RS.net.makeAvatar({ id: 'joe_t', name: '', char: 'joe' }); av.noTag = true;
      const seen = new Set(); let em = null; const step = (n = 1) => { for (let i = 0; i < n; i++) { av.update(dt, pose); if (em) for (const k in em.props) seen.add(em.props[k]); } };
      for (let i = 0; i < 1500 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.handPose && av.c.rag.digits); i++) { step(); await new Promise(r => setTimeout(r, 20)); }
      const r = av.c.rag; if (!r || !r.mesh) return { bad: ['his body never loaded'], info }; em = av.emote; step(60);
      const M = r.mesh, g = M.geometry, v = new T.Vector3(), a = new T.Vector3(), c = new T.Vector3(), qq = new T.Quaternion(), S2 = ['L', 'R'], n = g.attributes.position.count;
      const low = () => { RS.scene.updateMatrixWorld(true); M.skeleton.update(); let y = 9; for (let i = 0; i < n; i += 3) { M.getVertexPosition(i, v); v.applyMatrix4(M.matrixWorld); if (v.y < y) y = v.y; } return y - fy; };
      const end = (nm, k, out) => { const pt = r.parts[nm], bq = pt.body.quaternion; return out.copy(k).sub(pt.def.center).applyQuaternion(qq.set(bq.x, bq.y, bq.z, bq.w)).add(pt.body.position); };
      const wrist = (S) => end('lArm' + S, r.handAxes['lArm' + S].wrist, new T.Vector3()), gap = (S) => end('uArm' + S, r.parts['uArm' + S].def.b, a).distanceTo(end('lArm' + S, r.parts['lArm' + S].def.a, c));
      const finite = () => r.bones.every(b => [b.position.x, b.position.y, b.position.z, b.quaternion.w].every(Number.isFinite));
      const gap0 = S2.map(gap), chestY = () => r.parts.chest.body.position.y - fy, hip0 = r.parts.pelvis.body.position.y;
      const clean = (id, how) => { step(12); const w = [];
        if (em.active) w.push('still going'); if (Object.keys(em.props).length) w.push('props held: ' + Object.keys(em.props));
        const left = [...seen].filter(o => o.parent); if (left.length) w.push(left.length + ' props left on ' + [...new Set(left.map(o => o.parent.name || o.parent.type))].join(','));
        if (r.emoteFace) w.push('his face still set'); if (r.handsPre) w.push('a hand hook left on');
        S2.forEach((S, i) => { const hp = r.handPose['lArm' + S], h = r.holds && r.holds['lArm' + S]; if (hp.fc || hp.thumbAt) w.push(S + ' hand not let go'); if (h && !h.out) w.push(S + ' hand still holds something'); });
        if (w.length) bad.push(`${id}, ${how}: ${w.join('; ')}`); seen.clear(); };
      for (const id of ONLY) {
        const D = E.emoteInfo(id), I = info[id] = { under: 0, chest: 9, turn: 0, wrist: 0, elbow: 0, slide: 0 }, words = [], say0 = em.say; em.say = function (x) { if (x) words.push(String(x)); return say0.apply(this, arguments); };
        const track = [], pq = [new T.Quaternion(), new T.Quaternion()]; let pw = null, t = 0; let tinHeld = false;
        // 1. all the way through, every frame of it looked at
        av.doEmote(id); if (!em.active) { bad.push(id + ' did not start'); continue; }
        while (em.active && t < 20) { step(); t += dt; if (!em.active) break; const y = low(); if (-y > I.under) { I.under = -y; I.underAt = +t.toFixed(2); } if (!finite()) { bad.push(id + ': a bone went NaN at ' + t.toFixed(2)); break; } I.chest = Math.min(I.chest, chestY());
          S2.forEach((S, i) => { I.elbow = Math.max(I.elbow, Math.abs(gap(S) - gap0[i])); const bq = r.parts['lArm' + S].body.quaternion, now = new T.Quaternion(bq.x, bq.y, bq.z, bq.w); if (pw) { const w = now.angleTo(pq[i]) / dt * 180 / Math.PI; if (w > I.turn) { I.turn = w; I.turnAt = S + '@' + t.toFixed(2); } } pq[i].copy(now);
            // (the bend at the wrist: the hand's turn on the forearm, less its roll about the forearm's own line)
            const hq = r.handPose['lArm' + S].q, ax = r.handAxes['lArm' + S].wrist.clone().sub(r.parts['lArm' + S].def.a).normalize(), b2 = ax.clone().applyQuaternion(hq).angleTo(ax) * 180 / Math.PI; if (b2 > I.wrist) { I.wrist = b2; I.wristAt = S + '@' + t.toFixed(2); } });
          const w = S2.map(wrist); pw = w;
          if (id === 'aisle4' && r.holds) for (const k in r.holds) if (r.holds[k].type === 'can' && !r.holds[k].out) tinHeld = true;
          track.push([...w.flatMap(x => x.toArray()), r.parts.head.body.position.y]); }
        I.t = +t.toFixed(2); if (Math.abs(t - D.dur) > 0.4) bad.push(`${id}: ran ${t.toFixed(2)}s, not ${D.dur}s`); clean(id, 'at its end');
        if (I.under > 0.015) bad.push(`${id}: ${(I.under * 100).toFixed(1)}cm of him under the floor at ${I.underAt}s`); if (I.turn > 2400) bad.push(`${id}: his ${I.turnAt}s forearm snaps round (${I.turn | 0} degrees a second)`);
        if (I.wrist > 80) bad.push(`${id}: wrist bent ${I.wrist | 0} degrees (${I.wristAt}s)`); if (I.elbow > 0.015) bad.push(`${id}: an elbow pulled ${(I.elbow * 100).toFixed(1)}cm apart`);
        if (id === 'worm') {
          // (45: a new body's wrists rest at two heights, its palm being thinner: 54 of them)
          // (planted: the wrist within 1 cm of as low as it ever rests, in both frames. One on its way up or down moves along too, and isn't)
          const ys = track.flatMap(q => [q[1], q[4]]).sort((p, q) => p - q), rest = ys[5]; I.rest = +(rest - fy).toFixed(3); I.planted = 0;
          for (let k = 1; k < track.length; k++) for (const j of [0, 3]) { const p = track[k - 1], q = track[k], s = Math.hypot(q[j] - p[j], q[j + 2] - p[j + 2]), hi = Math.max(p[j + 1], q[j + 1]) - rest; if (hi < 0.01) { I.planted++; if (s > I.slide) { I.slide = s; I.slideAt = 'LR'[j / 3] + '@' + ((k + 1) * dt).toFixed(2); } } else if (hi < 0.03 && s > (I.landing || 0)) I.landing = s; }
          if (I.planted < 45) bad.push(`worm: his hands were hardly on the floor (${I.planted} frames)`);
          if (I.chest > 0.32) bad.push(`worm: his chest never got down (${I.chest.toFixed(2)}m)`); if (I.slide > 0.008) bad.push(`worm: a planted hand slid ${(I.slide * 100).toFixed(1)}cm in a frame (${I.slideAt}s)`); step(20); const e = Math.abs(r.parts.pelvis.body.position.y - hip0); if (e > 0.05) bad.push(`worm: he ended ${(e * 100).toFixed(0)}cm off standing`); }
        if (id === 'aisle4' && !tinHeld) bad.push('aisle4: the tin was never in his hand');
        if (!words.length) bad.push(id + ': no words'); for (const w of words) if (/[^\x20-\x7e\u2018\u2019\u2026]/.test(w)) bad.push(`${id}: "${w}" isn't plain text`); em.say = say0;
        // 2. stopped part way, checked against the first go on the way
        av.doEmote(id); const half = Math.round(D.dur * 0.55 * 30); let off = 0; for (let i = 0; i < half; i++) { step(); const w = S2.map(wrist).flatMap(x => x.toArray()); if (track[i] && i > 10) for (let k = 0; k < 6; k++) off = Math.max(off, Math.abs(w[k] - track[i][k])); } I.off = off; if (off > 0.03) bad.push(`${id}: the second go was ${(off * 100).toFixed(1)}cm different`);
        em.stop(); clean(id, 'stopped');
        // 3. swapped for another, 4. knocked down
        av.doEmote(id); step(Math.round(D.dur * 0.4 * 30)); av.doEmote('griddy'); if (em.id !== 'griddy') bad.push(id + ': another emote did not take over'); em.stop(); clean(id, 'swapped for another');
        av.doEmote(id); step(Math.round(D.dur * 0.62 * 30)); av.knock(new T.Vector3(1, 0, 0.3), 6); step(200); clean(id, 'knocked down');
        for (const k in I) if (typeof I[k] === 'number') I[k] = +I[k].toFixed(3);
      }
      // the tins: from the stack to the floor, never through anything
      if (ONLY.includes('aisle4')) { const F = J._tinFall(), N = F[0].path.length / 7, X0 = 0.56, Z0 = 0.3, g2 = (i, k) => F[i].path.subarray(k * 7, k * 7 + 3); let foot = 9, st = 9, close = 9;
        for (let k = 0; k < N; k++) for (let i = 0; i < F.length; i++) { const [x, y, z] = g2(i, k); if (y < 0.041) bad.push('aisle4: tin ' + i + ' under the floor'); if (y < 0.16) foot = Math.min(foot, Math.hypot(Math.max(0, Math.abs(x + X0) - 0.17), Math.max(0, z + Z0 - 0.18, -0.12 - z - Z0)));
          if (y < 0.5) st = Math.min(st, Math.hypot(Math.max(0, Math.abs(x) - 0.2), Math.max(0, Math.abs(z) - 0.135))); if (y < 0.3 || k === N - 1) for (let j = 0; j < i; j++) { const o = g2(j, k); if (o[1] < 0.3) close = Math.min(close, Math.hypot(x - o[0], y - o[1], z - o[2])); } }
        info.tins = { foot: +foot.toFixed(3), stand: +st.toFixed(3), close: +close.toFixed(3) }; if (foot < 0.05) bad.push('aisle4: a tin rolls into his feet'); if (st < 0.04) bad.push('aisle4: a tin goes into the stand'); if (close < 0.084) bad.push('aisle4: tins go through each other on the floor'); }
      return { bad, info };
    }, { ONLY, IDS });
    for (const k in res.info) console.log('  ' + k + ': ' + JSON.stringify(res.info[k])); C.ok(true, 'ran'); for (const x of res.bad) C.ok(false, x);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
