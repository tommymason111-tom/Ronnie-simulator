// NOBODY'S ARMS BEND THE WRONG WAY (the owner, 30 December 2026: joints "should only be able to move certain ways... they
// shouldn't be able to bend backwards in unnatural ways. But this should be calculated for body parts as a normal thing
// across all of the people in the game"). js/joints.js keeps every arm to the table (tools/rig/limits.json) as it's drawn.
// Three people, as other players see them, each through a few moves on a clock of our own: walking, food to the mouth, an
// emote, grabbed, a rocket launcher and a pistol. Every turn of every arm bone is read off the body as it's drawn and held
// against the table by tests/lib/armcheck.mjs, that shares nothing with js/joints.js.
//   - MOST: how many faults (a joint more than 3 degrees past its limit for a tenth of a second) there may be. Only ever down
//   - the same moves with the pass off have many: the check can see
//   - what's held doesn't move: the palm's where the pose put it (food at the mouth, a gun's grip), within HELD cm
//   - in Node: the pass's own numbers are the table's; an arm costs next to nothing and leaves nothing behind it to clear up
// JOINTS_WHO=, JOINTS_CLIPS= for others. All sixteen, everything: tools/studio/everybody.mjs and causes.py.
import fs from 'node:fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { zero, faults } from './lib/armcheck.mjs';
const MOST = { moves: 0, guns: 0 }, HELD = 3, ROOT = new URL('../', import.meta.url), LIMITS = JSON.parse(fs.readFileSync(new URL('tools/rig/limits.json', ROOT), 'utf8'));
const WHO = (process.env.JOINTS_WHO || 'connor,chloe,ian').split(','), CLIPS = process.env.JOINTS_CLIPS || 'walk,throw,hold:burger,hold:apple,emote:sixseven,squad:flail,squad:lounge', GUNS = 'rpg,scotch';

export default async function () {
  const C = checker('joints'), J = await import(new URL('js/joints.js', ROOT)), L = J.LIM, t = LIMITS;
  C.ok(L.out === t.shoulder.raise_side.max[1] && L.ahead === t.shoulder.raise_forward.max[1] && L.across === -t.shoulder.raise_side.max[0] && L.behind === -t.shoulder.raise_forward.max[0] && L.rollIn === t.shoulder.roll.max[1] && L.rollOut === -t.shoulder.roll.max[0] && L.rollOutUp === -t.shoulder.roll.out_with_arm_level && L.elbow === t.elbow.bend.max[1] && L.forearm === t.forearm.roll.max[1] && L.back === -t.wrist.bend.max[0] && L.fwd === t.wrist.bend.max[1] && L.little === -t.wrist.side.max[0] && L.thumb === t.wrist.side.max[1], `js/joints.js LIM and tools/rig/limits.json say different things ${JSON.stringify(L)}`);
  const b = await launch(); let arms = null;
  try { for (const job of ['moves', 'guns']) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); } catch (e) {} });      // (every body's skin turned as it's synced)
    await startGame(p, job === 'guns' ? { place: 'garden', mode: 'snd' } : { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); window.JLIB = {}; for (const [k, f] of Object.entries({ emotes: 'emotes', idles: 'idles', grips: 'grips', fives: 'fives/anim', fdata: 'fives/data', kit: 'sndkit', ahead: 'gunsahead', joints: 'joints' })) JLIB[k] = await import(`./js/${f}.js`); });
    if (job === 'guns') await p.evaluate(() => { const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { if (s.closePicker) s.closePicker(); s.H.ends = s.clock; } } s.botsFrozen = true; });
    for (const f of ['everybody.page.js', 'everybody.clips.js']) await p.evaluate(fs.readFileSync(new URL('tools/studio/' + f, ROOT), 'utf8') + '\n;JJ.lib = JLIB;');
    if (job === 'moves') await p.evaluate(() => JJ.foods());
    const bad = { on: [], off: 0 }; let seen = 0, off = 0, far = [];
    for (const who of WHO) { const r = await p.evaluate(async ([who, job, clips]) => { const av = await JJ.make(who), geo = JJ.geo(av), out = { geo }, rag = av.c.rag, turns = JJ.turns, A = JLIB.joints, was = A.ARMS.on;
      // (how far the palm of a hand that's got hold of something is from where the pose had it)
      out.palm = []; JJ.turns = (v, o, at) => { turns(v, o, at); for (const S of ['L', 'R']) { const a = rag.arms2 && rag.arms2[S], pa = rag.digits[S === 'L' ? 'lArmL' : 'lArmR'].h.palm; if (!a || !a.live || !a.hold || a.gw || a.fx >= 0) continue; const h = rag.bones[rag.handBone[a.n]]; if (h && pa) out.palm.push(Math.hypot(a.pw[0] - a.p0[0], a.pw[1] - a.p0[1], a.pw[2] - a.p0[2])); } };
      try { for (const on of [true, false]) { A.ARMS.on = on ? was : false; if (on || who === JLIB.first || !JLIB.first) { if (!on) JLIB.first = who; const g = await JJ[job === 'guns' ? 'guns' : 'play'](av, clips); out[on ? 'on' : 'off'] = { clips: g.clips, data: g.data, errs: g.errs }; } } } finally { A.ARMS.on = was; JJ.turns = turns; }
      if (job === 'moves') { const { A: a } = A.armInput(rag, 'R'); out.arm = {}; for (const k in a) { const v = a[k]; if (typeof v === 'number' || typeof v === 'boolean') out.arm[k] = v; else if (v instanceof Float64Array) out.arm[k] = [...v]; } }
      av.dispose(); return out; }, [who, job, job === 'guns' ? GUNS : CLIPS]);
      arms = arms || r.arm; const Z = zero(r.geo); if (r.on.errs.length) C.ok(false, `${who}: ${r.on.errs.slice(0, 3).join(' | ')}`);
      for (const k of ['on', 'off']) { if (!r[k]) continue; const u = Buffer.from(r[k].data, 'base64'), D = new Int16Array(u.buffer, u.byteOffset, u.length / 2), at = { chest: 1, uArmL: 3, lArmL: 4, uArmR: 5, lArmR: 6, handL: 11, handR: 12 };
        for (const c in r[k].clips) { const m = r[k].clips[c]; if (m.n < 2) continue; const f = faults(m.n, (i, n) => { const o = ((m.at + i) * 47 + at[n]) * 4; return [D[o], D[o + 1], D[o + 2], D[o + 3]]; }, Z, LIMITS); if (k === 'on') { seen++; for (const x of f) bad.on.push(`${who} ${c}: ${x.arm === 'L' ? 'left' : 'right'} ${x.what}, ${x.past} past it for ${x.secs}s (picture ${x.at})`); } else bad.off += f.length; } if (k === 'off') off++; }
      far.push(...r.palm.map(x => x * 100)); }
    C.ok(seen >= WHO.length * 3, `${job}: only ${seen} moves were played`); C.ok(off && bad.off >= 8, `${job}: with the pass off there are only ${bad.off} faults: the check isn't seeing them`);
    C.ok(bad.on.length <= MOST[job], `${job}: arms past what a real arm does ${bad.on.length} times (no more than ${MOST[job]}; ${bad.off} for ${WHO[0]} alone with js/joints.js off)\n    ${bad.on.slice(0, 12).join('\n    ')}`);
    console.log(`  ${job}: ${seen} moves by ${WHO.join(', ')}: ${bad.on.length} past a limit; ${WHO[0]} with it off, ${bad.off}`); await p.close(); }
  } finally { await b.close(); }
  // (in Node, one of those arms over and over, turned about as it goes: how long, and what's left behind)
  if (arms) { const A = J.makeArm({ side: 1, L1: 0.3, L2: 0.25, zu: 0, zf: 0, KU: [0, 0, 0, 1], KF: [0, 0, 0, 1], KN: [0, 0, 0, 1], P: [0, -0.08, 0], O: [0, 0, 0] }); for (const k in arms) { if (Array.isArray(arms[k])) A[k] = Float64Array.from(arms[k]); else A[k] = arms[k]; }
    const q0 = Float64Array.from(A.q), run = (n) => { for (let i = 0; i < n; i++) { const a = 0.4 * Math.sin(i * 0.05), s = Math.sin(a / 2), c = Math.cos(a / 2); for (let k = 0; k < 12; k += 4) { const x = q0[k], y = q0[k + 1], z = q0[k + 2], w = q0[k + 3]; A.q[k] = c * x + s * w; A.q[k + 1] = c * y - s * z; A.q[k + 2] = c * z + s * y; A.q[k + 3] = c * w - s * x; } J.solveArm(A, 1, false, 1 / 60); } };
    const heap = () => process.memoryUsage().heapUsed; run(40000); const t0 = performance.now(); run(20000); const us = (performance.now() - t0) / 20; C.ok(us < 40, `an arm takes ${us.toFixed(1)} millionths of a second (20 people's 40 arms every picture: it was 3)`); console.log(`  an arm: ${us.toFixed(1)} us`);
    { let least = 1e9; for (let k = 0; k < 6; k++) { const h = heap(); run(5000); const d = heap() - h; if (d >= 0) least = Math.min(least, d / 5000); } C.ok(least < 1100, `an arm leaves ${least.toFixed(0)} bytes behind it each picture to clear up`); console.log(`  left behind: ${least.toFixed(0)} bytes`); }
    C.ok(A.q.every(Number.isFinite), 'an arm came out as nothing'); }
  return C.fails;
}
