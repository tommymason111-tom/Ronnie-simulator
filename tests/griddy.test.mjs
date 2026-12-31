// THE GRIDDY (js/emotekit/griddy.js: Tommy's, made again from the dance itself): on a phone, on another player's view
// of him (the stand-in everyone else sees), held for two whole turns of the dance and measured frame by frame, as he is
// live, in layers (rs_tommylayers: the body's rules on) and with the new hands (rs_tommyhands). VARIANTS=live: only that.
//   - the beat: he lands every 11.4 frames (0.379 s: 16 beats in 182 frames), within a frame and a half
//   - the loop: a whole turn later (182 frames) every bone is where it was and moving the same way: no seam at the wrap
//   - his feet: never more than 1.2 cm through the floor; a planted foot doesn't slide (under 3 cm while it's down);
//     back flat as he stood (within 3 mm) from the first frame after it ends;
//     both feet leave the floor in every pair of beats (the hops), and one's always down as he lands
//   - the goggles (beats 8.6 to 9.5): each flat hand's middle level with his own eyes, in front of his face, outside
//     that eye, fingers up, palm out; and no arm or hand into his head, nor a forearm through the other, all the way through
//   - in layers the body's rules hold (tests/bodyrules.test.mjs has the limits)
//   - no pops: nothing jumps as it's blended in or out (speeds), and he's back as he stood when it's over
//   - no page errors
// Then Ronnie and Lewis (WHO=chloe,ian: them; VARIANTS=none WHO=harry: only him).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const LOOP = 182, BEAT = LOOP / 16, PRE = 12, POST = 14;      // (frames, 30 a second)
// the frame each of the dancer's 16 beats lands on (he's no metronome: up to 3 frames off an even beat; 2.31.443)
const LANDS = [0, 11, 23, 32, 43, 54, 66, 77, 89, 100, 111, 123, 134, 145, 156, 168];
const SETUP = async (who) => {
  RS.renderer.setAnimationLoop(null); const T = RS.THREE, dt = 1 / 30;
  let sd = 77; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (const c of [...RS.cast, RS.tommy]) if (c && c.rag) { c.active = false; c.rag.placeAt(30, 30 + Math.random() * 3, 0); }
  const sp = RS.player.rig.position.clone(), at = new T.Vector3(sp.x + 2, 0, sp.z), q = [0, 0, 0, 1];
  RS.player.rig.position.set(at.x, sp.y, at.z - 14);
  const fy = () => (RS.floorAt ? RS.floorAt(at.x, at.z) || 0 : 0), pose = () => ({ t: 'p', c: who, h: [at.x, fy() + 1.62, at.z], q, l: [at.x + 0.25, fy() + 1.0, at.z + 0.1], rh: [at.x - 0.25, fy() + 1.05, at.z + 0.15], s: 1, st: 0, flat: 1 });
  const pup = RS.net.makeAvatar({ id: 'griddy_t', name: '', char: who }); pup.noTag = true;
  for (let i = 0; i < 900; i++) { if (pup.c.rag && pup.c.rag.mesh && pup.c.rag.modelLoaded !== false) break; RS.sim(dt, dt); pup.update(dt, pose()); await new Promise(r => setTimeout(r, 20)); }
  for (let i = 0; i < 90; i++) { RS.sim(dt, dt); pup.update(dt, pose()); if (i % 10 === 0) await new Promise(r => setTimeout(r, 20)); }
  let n = 0; while (!RS.emoteStats.ready && n++ < 30 * 90) { RS.sim(dt, dt); pup.update(dt, pose()); }
  const r = pup.c.rag; r.group.updateMatrixWorld(true);
  // (his soles: the points of him within 3.5 cm of the floor as he stands, each foot's heel, ball and toe)
  const v = new T.Vector3(), samples = [], fwd = new T.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw)), left = new T.Vector3(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
  r.group.traverse(o => { if (!o.isSkinnedMesh || !o.visible || !o.geometry.attributes.position) return; try { o.skeleton.update(); } catch (e) {} const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 40000));
    for (let i = 0; i < P.count; i += st) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (v.y - fy() < 0.035) { const d = v.clone().sub(r.root); samples.push({ o, i, x: d.dot(left), z: d.dot(fwd) }); } } });
  const feet = {}; for (const S of ['L', 'R']) { const ss = samples.filter(s => (S === 'L') === (s.x > 0)); if (!ss.length) return { err: 'no sole found for his ' + S + ' foot' }; const z0 = Math.min(...ss.map(s => s.z)), L = Math.max(...ss.map(s => s.z)) - z0;
    feet[S] = { all: ss, heel: ss.filter(s => s.z < z0 + 0.22 * L), ball: ss.filter(s => s.z > z0 + 0.6 * L && s.z < z0 + 0.8 * L) }; }
  const K = await import('./js/emotekit/common.js'), GR = await import('./js/emotekit/griddy.js').catch(() => null);
  const G = window.__G = { pup, pose, fy, T, dt, feet, fwd, left, BR: await import('./js/bodyrules.js'), AN: await import('./js/anatomy.js'), nose: K.nose(r).p.toArray(), rules: null };
  // (his arms against his body as each frame's pose is drawn: straight after the body's placed from it, as tests/bodyrules.test.mjs)
  const oa = r.animate.bind(r); r.animate = (d) => { const x = oa(d); G.rules = G.BR.bodyCheck(r); return x; };
  return { dirs: Object.fromEntries(Object.keys(r.parts).map(n => [n, r.parts[n].def.dir ? r.parts[n].def.dir.toArray() : [0, 1, 0]])), layers: !!r.layers, t0: GR ? GR.GRIDDY.t0 : 0, beat: GR ? GR.GRIDDY.beat : 0, height: r.height, handLen: r.handLen };
};
const STEP = ({ start, hold }) => {
  const G = window.__G, T = G.T, pup = G.pup, r = pup.c.rag, em = pup.emote, dt = G.dt, R = (x) => +x.toFixed(4);
  if (start) { pup.doEmote('griddy'); em.dur = hold; }
  RS.sim(dt, dt); pup.update(dt, G.pose()); r.group.updateMatrixWorld(true);
  const fl = G.fy(), root = new T.Vector3(r.root.x, fl, r.root.z), loc = (w) => { const d = w.clone().sub(root); return [R(d.dot(G.left)), R(d.y), R(d.dot(G.fwd))]; };
  const bq = (n) => { const q = r.parts[n].body.quaternion; return new T.Quaternion(q.x, q.y, q.z, q.w); }, bp = (n) => { const p = r.parts[n].body.position; return new T.Vector3(p.x, p.y, p.z); };
  const end = (n, e) => { const d = r.parts[n].def; return loc(d[e].clone().sub(d.center).applyQuaternion(bq(n)).add(bp(n))); };
  const seen = new Set(); r.group.traverse(o => { if (o.isSkinnedMesh && !seen.has(o.skeleton)) { seen.add(o.skeleton); try { o.skeleton.update(); } catch (e) {} } });
  const v = new T.Vector3(), avg = (ss) => { const a = new T.Vector3(); let lo = 9; for (const s of ss) { s.o.getVertexPosition(s.i, v); v.applyMatrix4(s.o.matrixWorld); a.add(v); lo = Math.min(lo, v.y - fl); } a.divideScalar(ss.length || 1); const l = loc(a); return [l[0], l[2], R(lo)]; };
  const feet = {}; for (const S in G.feet) { const f = G.feet[S]; feet[S] = { heel: avg(f.heel), ball: avg(f.ball), low: avg(f.all)[2] }; }
  // (his hands in his head's own frame: the wrist, the way the fingers point, the back of the hand; his eye there too)
  const hQ = bq('head'), hP = bp('head'), hI = hQ.clone().invert(), hd = r.parts.head.def, k = r.height / 1.68, F = { wr: new T.Vector3(), along: new T.Vector3(), back: new T.Vector3(), x: new T.Vector3(), q: new T.Quaternion() }, hands = {};
  for (const S of ['L', 'R']) { const f = G.AN.handFrame(r, 'lArm' + S, F); if (!f) continue; const inH = (p) => p.clone().sub(hP).applyQuaternion(hI).add(hd.center); hands[S] = { wr: inH(f.wr).toArray().map(R), along: f.along.clone().applyQuaternion(hI).toArray().map(R), back: f.back.clone().applyQuaternion(hI).toArray().map(R) }; }
  return { t: em.active ? R(em.t) : -1, w: em.active ? R(em.w) : 0, pel: end('pelvis', 'center'), head: loc(hP), tipL: end('lArmL', 'b'), tipR: end('lArmR', 'b'), elL: end('uArmL', 'b'), elR: end('uArmR', 'b'), anL: end('lLegL', 'b'), anR: end('lLegR', 'b'), knL: end('uLegL', 'b'), knR: end('uLegR', 'b'),
    feet, hands, eye: [0.031 * k, G.nose[1] + 0.04 * k, G.nose[2] - 0.026 * k].map(R), rules: G.rules, tw: ['L', 'R'].map(S => { const hp = r.handPose && r.handPose['lArm' + S], d = r.parts['lArm' + S].def.dir; if (!hp || !hp.q) return 0; const q = hp.q, s = q.w < 0 ? -1 : 1; return Math.round(2 * Math.atan2(s * (q.x * d.x + q.y * d.y + q.z * d.z), s * q.w) * 57.3); }), pose: Object.fromEntries(Object.keys(r.pose).map(n => [n, r.pose[n].toArray().map(R)])) };
};
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), qang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 57.2958;
const rot = (v, q) => { const [x, y, z] = v, [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };
const vang = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1)))) * 57.2958;
// (how near two lines p1-q1 and p2-q2 come)
function segSeg(p1, q1, p2, q2) { const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cl = (x) => Math.max(0, Math.min(1, x));
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  let s = den > 1e-9 ? cl((b * f - c * e) / den) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); }
  return dist(p1.map((x, i) => x + d1[i] * s), p2.map((x, i) => x + d2[i] * t)); }
const PTS = ['pel', 'head', 'tipL', 'tipR', 'elL', 'elR', 'anL', 'anR', 'knL', 'knR'];

async function variant(b, name, flag, C, who = 'tommy') {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.addInitScript((f) => { try { sessionStorage.setItem('rs_rigall', '1'); if (f) sessionStorage.setItem(f, '1'); } catch (e) {} }, flag);
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const info = await p.evaluate(SETUP, who); if (info.err) { C.ok(false, `${name}: ${info.err}`); return; }
    C.ok(info.beat > 0, `${name}: js/emotekit/griddy.js has no GRIDDY.beat`); C.ok(flag !== 'rs_tommylayers' || info.layers, `${name}: Tommy in layers never loaded`);
    const t0 = info.t0 || 0.2, hold = t0 + 2 * LOOP / 30 + 0.45, F = [];
    for (let i = 0; i < PRE; i++) F.push(await p.evaluate(STEP, {}));
    F.push(await p.evaluate(STEP, { start: true, hold }));
    while (F[F.length - 1].t >= 0 && F.length < 30 * 20) F.push(await p.evaluate(STEP, {}));
    const END = F.length - 1; for (let i = 0; i < POST; i++) F.push(await p.evaluate(STEP, {}));
    const at = (t) => PRE + Math.round(t * 30) - 1, A = at(t0 + 0.2), say = (m) => C.ok(false, `${name}: ${m}`), st = F[0];      // (A: the first frame it's all the way in)
    C.ok(END - PRE > 2 * LOOP, `${name}: the emote ended after ${END - PRE} frames (it was held for ${Math.round(hold * 30)})`);
    // ---- the beat: his hips' lows
    { const y = F.map(f => f.pel[1]), lows = []; for (let i = A + 2; i < A + 2 * LOOP - 4; i++) if (y[i] <= y[i - 1] && y[i] < y[i + 1] && y[i] <= y[i - 2] && y[i] < y[i + 2] && y[i] < st.pel[1] - 0.01) { let j = i; while (j > A + 2 && y[j - 1] <= y[i] + 0.002) j--; lows.push(j); }      // (a landing: when his hips get to the bottom, however long they stay there)
      const gaps = lows.slice(1).map((x, i) => x - lows[i]), mean = gaps.length ? (lows[lows.length - 1] - lows[0]) / gaps.length : 0;
      if (Math.abs(mean - BEAT) > 1.5) say(`he lands every ${mean.toFixed(2)} frames (the dance: ${BEAT})`);
      else if (gaps.some(g => Math.abs(g - BEAT) > 3.5)) say(`an uneven beat: ${gaps.join(' ')} frames between landings (the dance: ${BEAT})`);
      // (and each beat where the dancer's is, both turns: an even beat is up to 3 frames out by the end of a loop)
      else { const off = []; for (let m = 1; m < 31; m++) { const want = at(t0) + LANDS[m % 16] + LOOP * Math.floor(m / 16), got = lows.reduce((b, i) => Math.abs(i - want) < Math.abs(b - want) ? i : b, -99);
          if (Math.abs(got - want) > 1) off.push(`beat ${m} ${got < 0 ? 'missing' : (got > want ? '+' : '') + (got - want)}`); }
        if (off.length) say(`his beats aren't the dancer's (frames late): ${off.join(', ')}`);
        if (process.env.GRIDDY_LOG) console.log(`  ${name}: lows ${lows.map(i => i - at(t0)).join(' ')}`); }
      // (one foot down at each landing: not floating)
      for (const i of lows) if (Math.min(F[i].feet.L.low - st.feet.L.low, F[i].feet.R.low - st.feet.R.low) > 0.015) { say(`he lands with both feet off the floor at frame ${i - PRE}`); break; } }
    // ---- the loop: a whole turn later, the same pose moving the same way
    { let wq = 0, wp = 0, wv = 0, where = '';
      // (from the second beat: he comes into the very first IN beat a little less far, by design)
      for (let i = at(t0) + Math.ceil(BEAT) + 1; i < A + LOOP - 6; i++) { const a = F[i], c = F[i + LOOP], a1 = F[i + 1], c1 = F[i + 1 + LOOP];
        for (const n in a.pose) { const d = qang(a.pose[n], c.pose[n]); if (d > wq) { wq = d; where = n + ' at frame ' + (i - PRE); } }
        for (const n of PTS) { wp = Math.max(wp, dist(a[n], c[n])); wv = Math.max(wv, 30 * dist(a1[n].map((x, j) => x - a[n][j]), c1[n].map((x, j) => x - c[n][j]))); } }
      if (wq > 3 || wp > 0.008 || wv > 0.25) say(`the loop has a seam: ${wq.toFixed(1)} degrees (${where}), ${(wp * 1000).toFixed(0)} mm, ${wv.toFixed(2)} m/s between one turn and the next`); }
    // ---- his feet: through the floor, sliding, the hops
    for (const S of ['L', 'R']) { let pen = 0, run = null, slide = 0, when = 0;
      for (let i = PRE; i < F.length; i++) { const f = F[i].feet[S]; pen = Math.min(pen, f.low - st.feet[S].low);
        const k = f.heel[2] - st.feet[S].heel[2] < f.ball[2] - st.feet[S].ball[2] ? 'heel' : 'ball', down = f[k][2] - st.feet[S][k][2] < 0.012;
        if (down && run && run.k === k) { const d = Math.hypot(f[k][0] - run.p[0], f[k][1] - run.p[1]); if (d > slide) { slide = d; when = i - PRE; } } else run = down ? { k, p: f[k] } : null; }
      if (pen < -0.012) say(`his ${S} foot goes ${(-pen * 1000).toFixed(0)} mm through the floor`);
      // (and once it's over his feet are as he stood on them, from the first frame: 2.31.440 left each foot straight on
      // the end of its shin for a frame, which put his toes 9 mm into the floor)
      { let dip = 0, when = 0; for (let i = END + 1; i < F.length; i++) { const d = Math.abs(F[i].feet[S].low - st.feet[S].low); if (d > dip) { dip = d; when = i - END; } }
        if (dip > 0.003) say(`his ${S} foot is ${(dip * 1000).toFixed(1)} mm off the floor it stood on, ${when} frame(s) after the emote ended`); }
      if (slide > 0.03) say(`his ${S} foot slides ${(slide * 1000).toFixed(0)} mm while it's down (frame ${when})`); }
    for (let c = 0; c < 16; c++) { let up = 0; for (let i = at(t0) + Math.round(c * 2 * BEAT); i < at(t0) + Math.round((c + 1) * 2 * BEAT); i++) up = Math.max(up, Math.min(F[i].feet.L.low - st.feet.L.low, F[i].feet.R.low - st.feet.R.low));
      if (up < 0.03) { say(`no hop in beats ${c * 2} to ${c * 2 + 2}: his lower foot gets ${(up * 1000).toFixed(0)} mm off the floor`); break; } }
    // ---- the goggles: his hands at his own eyes
    { let bad = '';
      for (const turn of [0, 1]) for (let n = 8.6; n <= 9.5 && (!bad || process.env.GRIDDY_LOG); n += 0.15) { const f = F[at(t0 + (n + 16 * turn) * BEAT / 30)];
        for (const S of ['L', 'R']) { const h = f.hands[S], sx = S === 'L' ? 1 : -1; if (!h) { bad = 'no hand to measure'; break; }
          const mid = h.wr.map((x, j) => x + 0.5 * info.handLen * h.along[j]), dy = mid[1] - f.eye[1], dx = sx * mid[0] - f.eye[0], dz = mid[2] - f.eye[2];
          if (process.env.GRIDDY_LOG && !turn) console.log(`  ${name}: goggles ${n.toFixed(2)} ${S} outside ${(dx * 100).toFixed(1)} up ${(dy * 100).toFixed(1)} front ${(dz * 100).toFixed(1)} hand ${(info.handLen * 100).toFixed(1)} eye ${f.eye.map(x => (x * 100).toFixed(1))}`);
          if (Math.abs(dy) > 0.05) bad = `his ${S} hand's middle is ${(dy * 100).toFixed(0)} cm ${dy > 0 ? 'above' : 'below'} his eyes`;
          else if (dz < 0.02 || dz > 0.13) bad = `his ${S} hand is ${(dz * 100).toFixed(0)} cm in front of his eyes (want 2 to 13)`;
          else if (dx < 0 || dx > 0.14) bad = `his ${S} hand is ${(dx * 100).toFixed(0)} cm outside his eye (want 0 to 14)`;
          else if (h.along[1] < 0.85) bad = `his ${S} hand's fingers aren't up (${h.along})`;
          else if (h.back[2] > -0.7) bad = `his ${S} palm isn't out (the back of his hand faces ${h.back})`; }
        if (bad) bad += ` at beat ${n.toFixed(2)}, turn ${turn + 1}`; }
      if (bad) say('the goggles: ' + bad); }
    // ---- his arms and his own body; the body's rules in layers
    { const w = {}, wh = {}; for (let i = PRE; i <= END; i++) { const c = F[i].rules; if (c) for (const n in c) if (c[n] > (w[n] ?? -1)) { w[n] = c[n]; wh[n] = i - PRE; } }
      if (!Object.keys(w).length) say('nothing measured his arms against his body (bodyrules.js bodyCheck)');
      // (as he is live nothing holds him to the rules: his arms out of his head by their measure, and his real forearms
      // and hands, elbow to fingertip, never nearer than 8 cm to each other: not through one another)
      const LIM = info.layers ? { torso: 0.01, head: 0.01, cross: 0.01, hyper: 5, side: 2, flex: 1, twist: 96, wrist: 61 } : { head: 0.01 };
      let near = 9, nw = 0; const flat = (i) => { const n = ((i - at(t0)) / BEAT) % 16; return n > 8.3 && n < 9.75; };      // (his hands are only flat round the goggles; in fists the knuckles below are what counts)
      for (let i = PRE; i <= END; i++) { if (!flat(i)) continue; const d = segSeg(F[i].elL, F[i].tipL, F[i].elR, F[i].tipR); if (d < near) { near = d; nw = i - PRE; } }
      // (to the knuckles of a fist, four fifths of the way from elbow to fingertip, 8 cm: fists side by side; the whole
      // line to a straight hand's fingertips, 5 cm)
      const kn = (f, S) => f['el' + S].map((x, j) => x + 0.8 * (f['tip' + S][j] - x));
      let nk = 9, nkw = 0; for (let i = PRE; i <= END; i++) { const d = segSeg(F[i].elL, kn(F[i], 'L'), F[i].elR, kn(F[i], 'R')); if (d < nk) { nk = d; nkw = i - PRE; } }
      if (nk < 0.08) say(`his forearms or fists pass ${(nk * 100).toFixed(1)} cm from each other (frame ${nkw})`);
      if (near < 0.05) say(`his forearms or hands pass ${(near * 100).toFixed(1)} cm from each other (frame ${nw})`);
      const br = Object.keys(LIM).filter(n => w[n] > LIM[n]).map(n => `${n} ${w[n]} (frame ${wh[n]})`); if (br.length) say(`his arms break the body's rules: ${br.join(', ')}`);
      if (process.env.GRIDDY_LOG) console.log(`  ${name}: rules ${JSON.stringify(w)} at ${JSON.stringify(wh)} wrist rolls ${F.slice(PRE, END).map((f, i) => Math.max(...f.tw.map(Math.abs)) > 61 ? i + ':' + f.tw : '').filter(Boolean).join(' ').slice(0, 700)}`); }
    // ---- no pops: speeds as it comes in and goes out, and all the way through; back as he stood
    { const LIMS = { pel: 2.6, head: 4.2, anL: 4.5, anR: 4.5, knL: 4.5, knR: 4.5, elL: 6, elR: 6, tipL: 12, tipR: 12 }, worst = {};
      for (let i = PRE; i < F.length; i++) for (const n of PTS) { const s = 30 * dist(F[i][n], F[i - 1][n]); if (s > (worst[n] || 0)) worst[n] = +s.toFixed(2); }
      const br = PTS.filter(n => worst[n] > LIMS[n]).map(n => `${n} ${worst[n]} m/s (limit ${LIMS[n]})`); if (br.length) say(`a pop: ${br.join(', ')}`);
      const blend = {}; for (const [a, c] of [[PRE, PRE + 9], [END - 12, END + 4]]) for (let i = a; i < c; i++) for (const n of PTS) { const s = 30 * dist(F[i][n], F[i - 1][n]); blend[n] = Math.max(blend[n] || 0, +s.toFixed(2)); }
      const bb = PTS.filter(n => blend[n] > LIMS[n] * 0.75).map(n => `${n} ${blend[n]} m/s`); if (bb.length) say(`a pop as it blends in or out: ${bb.join(', ')}`);
      // (a limb's line swung, or a hand turned over, too far in one frame)
      let wq = 0, wn = ''; for (let i = PRE; i < F.length; i++) { for (const n in F[i].pose) { const d = vang(rot(info.dirs[n], F[i].pose[n]), rot(info.dirs[n], F[i - 1].pose[n])); if (d > wq) { wq = d; wn = `${n} at frame ${i - PRE}`; } }
        for (const S of ['L', 'R']) if (F[i].hands[S] && F[i - 1].hands[S]) { const d = vang(F[i].hands[S].back, F[i - 1].hands[S].back) * 0.75; if (d > wq) { wq = d; wn = `the back of his ${S} hand at frame ${i - PRE}`; } } }
      if (wq > 62) say(`a limb swings ${wq.toFixed(0)} degrees in one frame (${wn}; a hand's turn counts three quarters)`);
      const last = F[F.length - 1]; for (const n of PTS) if (dist(last[n], st[n]) > 0.02) { say(`he isn't back as he stood ${POST} frames after it: ${n} is ${(dist(last[n], st[n]) * 100).toFixed(1)} cm off`); break; }
      if (process.env.GRIDDY_LOG) console.log(`  ${name}: speeds ${JSON.stringify(worst)} blends ${JSON.stringify(blend)} turn ${wq.toFixed(0)} (${wn})`); }
    C.ok(!p.errors.length, `${name}: page errors: ` + p.errors.slice(0, 2).join(' | '));
  } finally { await p.close(); }
}

export default async function () { const C = checker('griddy'), b = await launch();
  const want = (process.env.VARIANTS || 'live,layers,hands').split(',');
  try {
    for (const [name, flag] of [['live', null], ['layers', 'rs_tommylayers'], ['hands', 'rs_tommyhands']]) if (want.includes(name)) await variant(b, name, flag, C);
    for (const who of (process.env.WHO || (process.env.VARIANTS ? '' : 'ronnie,lewis')).split(',').filter(Boolean)) await variant(b, who, null, C, who);      // (everybody dances it since 31 Dec 2026)
  } finally { await b.close(); }
  return C.fails;
}
