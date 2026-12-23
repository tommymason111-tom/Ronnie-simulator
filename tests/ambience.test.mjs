// AMBIENCE (js/ambience.js): each area's background recordings, crossfading as you walk about.
//   - the recordings: two for every area (assets/sfx/ambience/<clip>_a/_b.mp3), small, credited
//   - the areas: the levels say which is where (the pub's bar, conservatory, beer garden, restaurant, outside; Lidl and
//     its car park; Lewis's house, garage, front and back garden)
//   - a walk at the Oysterfleet from the bar into the conservatory, out the back door into the beer garden and on to the
//     car park, on a fake clock at 30 fps: every area's level moves smoothly (no step bigger than STEP a frame: a
//     crossfade takes a second or more),
//     the next area is faintly heard at a doorway (between 5% and 25%) and not at all far from one; you end up in the
//     car park
//   - playing for real: it's quieter than the old synthesised beds (OLD_DB, measured at 2.31.104, less 12 dB), not
//     silent, and never more than MAX_SRC recordings play at once, however many areas are near
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, sleep, ROOT } from './lib/game.mjs';

const STEP = 0.035, MAX_SRC = 6, OLD_DB = -45.7;      // (the pub's old murmur + clinks, before the sound mix's slider)
const CLIPS = ['pub', 'conservatory', 'beergarden', 'pubcarpark', 'restaurant', 'lidl', 'lidlcarpark', 'lewisfront', 'garden', 'garage', 'bedroom'];

export default async function () {
  const C = checker('ambience');
  // ---- the files
  const DIR = path.join(ROOT, 'assets/sfx/ambience'); let total = 0;
  for (const c of CLIPS) for (const v of ['a', 'b']) { const f = path.join(DIR, `${c}_${v}.mp3`);
    if (!fs.existsSync(f)) { C.ok(false, `${c}_${v}.mp3 is missing`); continue; }
    const n = fs.statSync(f).size; total += n; C.ok(n > 50000 && n < 400000, `${c}_${v}.mp3 is ${n} bytes`); }
  C.ok(total < 6e6, `the ambience recordings add up to ${(total / 1e6).toFixed(1)} MB`);
  C.ok(/ambience/.test(fs.readFileSync(path.join(ROOT, 'assets/sfx/CREDITS.md'), 'utf8')), 'the ambience recordings aren\'t credited in assets/sfx/CREDITS.md');
  const src = fs.readFileSync(path.join(ROOT, 'js/ambience.js'), 'utf8');
  for (const c of CLIPS) C.ok(src.includes(`'${c}'`), `ambience.js never plays ${c}`);

  const b = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    // ---- the Oysterfleet: the walk
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    await p.mouse.click(200, 400); await sleep(3000);
    const r = await p.evaluate(() => {
      const A = RS.ambience; A.manual(true); A.reset();
      const PATH = [[-2, 0], [-7, 6], [-7, 10], [-9, 14.5], [-9, 20], [-15, 22]], dt = 1 / 30, out = { maxStep: 0, worst: '', zones: [], at: {} };
      let prev = null;
      const stay = (x, z, s) => { let w; for (let i = 0; i < s / dt; i++) w = A.step({ x, z }, dt); return w; };
      const go = (x, z) => { const w = A.step({ x, z }, dt); if (prev) for (const k of new Set([...Object.keys(w), ...Object.keys(prev)])) { const d = Math.abs((w[k] || 0) - (prev[k] || 0)); if (d > out.maxStep) { out.maxStep = d; out.worst = `${k} at ${x.toFixed(1)},${z.toFixed(1)}`; } }
        prev = w; const o = A.own(); if (out.zones[out.zones.length - 1] !== o) out.zones.push(o); };
      out.far = stay(-2, 0, 6);      // (the middle of the bar, settled)
      prev = A.weights();
      for (let i = 0; i < PATH.length - 1; i++) { const [x0, z0] = PATH[i], [x1, z1] = PATH[i + 1], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.3 / dt);
        for (let j = 1; j <= n; j++) go(x0 + (x1 - x0) * j / n, z0 + (z1 - z0) * j / n); }
      for (let i = 0; i < 90; i++) go(-15, 22);
      out.end = A.weights(); out.endOwn = A.own();
      A.reset(); out.door = stay(-7, 7.4, 6);      // (by the way into the conservatory, still in the bar)
      A.reset(); out.backDoor = stay(-9, 15.5, 6);      // (by the back door out to the beer garden)
      A.reset(); out.garden = stay(0, 30, 6);      // (the far end of the beer garden)
      // a sweep through every area at once, the sound following: never more than a few recordings playing
      A.manual(false);
      return out;
    });
    // ---- the loop's join: made in the recording itself, played round the join it's the same as from a copy cut to length
    const J = await p.evaluate(async () => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = await (await fetch('./assets/sfx/ambience/pub_a.mp3')).arrayBuffer(), dec = () => new Promise((ok, bad) => { const q = new O(1, 1, 32000).decodeAudioData(raw.slice(0), ok, bad); if (q && q.catch) q.catch(() => {}); });
      const a = await dec(), f = 48000, n = a.length - f, s = a.getChannelData(0), copy = new O(1, 1, 32000).createBuffer(1, n, 32000), d = copy.getChannelData(0); d.set(s.subarray(0, n)); for (let i = 0; i < f; i++) { const x = i / f; d[i] = s[i] * Math.sin(x * Math.PI / 2) + s[n + i] * Math.cos(x * Math.PI / 2); }
      const b = RS.ambience.seam(await dec()), out = { length: Math.round(b.loopTo * 32000) - n, most: 0, loud: 0 };
      for (const rate of [0.98, 1, 1.02]) { const play = async (buf, to) => { const o = new O(1, 48000 * 4, 48000), q = o.createBufferSource(); q.buffer = buf; q.loop = true; if (to) q.loopEnd = to; q.playbackRate.value = rate; q.connect(o.destination); q.start(0, n / 32000 - 2); const w = new Promise(r => { o.oncomplete = (e) => r(e.renderedBuffer); }); o.startRendering(); return (await w).getChannelData(0); };
        const x = await play(copy), y = await play(b, b.loopTo); for (let i = 0; i < x.length; i++) { out.most = Math.max(out.most, Math.abs(x[i] - y[i])); out.loud = Math.max(out.loud, Math.abs(x[i])); } }
      return out; });
    console.log('  ambience the join:', JSON.stringify(J)); C.ok(J.length === 0 && J.most < 1e-6 && J.loud > 0.01, `the background's loop doesn't join as it did: ${JSON.stringify(J)}`);
    C.ok(r.maxStep < STEP, `an area's level jumped ${r.maxStep.toFixed(3)} in one frame (${r.worst})`);
    const want = ['pub', 'conservatory', 'beergarden', 'pubcarpark'];
    C.ok(JSON.stringify(r.zones) === JSON.stringify(want), `the walk went through ${r.zones.join(' > ')}, not ${want.join(' > ')}`);
    C.ok(r.endOwn === 'pubcarpark' && r.end.pubcarpark > 0.9 && (r.end.pub || 0) < 0.01 && (r.end.conservatory || 0) < 0.01, `at the end of the walk: ${JSON.stringify(r.end)}`);
    for (const k of ['conservatory', 'beergarden', 'pubcarpark']) C.ok((r.far[k] || 0) < 0.001, `in the middle of the bar the ${k} is heard (${r.far[k]})`);
    C.ok(r.far.pub > 0.99, `in the middle of the bar the bar is at ${r.far.pub}`);
    C.ok(r.door.pub > 0.99 && r.door.conservatory > 0.05 && r.door.conservatory < 0.25, `by the conservatory's way in: ${JSON.stringify(r.door)}`);
    C.ok(r.backDoor.conservatory > 0.99 && r.backDoor.beergarden > 0.05 && r.backDoor.beergarden < 0.25, `by the back door: ${JSON.stringify(r.backDoor)}`);
    C.ok((r.garden.conservatory || 0) < 0.001 && (r.garden.pub || 0) < 0.001, `at the far end of the beer garden: ${JSON.stringify(r.garden)}`);
    // ---- playing for real
    await sleep(5000);
    const live = await p.evaluate(async () => { const A = RS.ambience, v = await A.meter(5000); const counts = [A.debug().sources];
      A.manual(true); for (const [x, z] of [[-7, 7.4], [-9, 15.6], [-9, 3.5], [2, -13], [3, 8]]) { for (let i = 0; i < 60; i++) A.step({ x, z }, 1 / 30); A.applyNow(); counts.push(A.debug().sources); }
      return { db: 20 * Math.log10(v), counts, d: A.debug() }; });
    C.ok(live.db < OLD_DB - 12, `the ambience is ${live.db.toFixed(1)} dB, not well under the old beds (${OLD_DB} dB)`);
    C.ok(live.db > -90, `the ambience is silent (${live.db.toFixed(1)} dB)`);
    C.ok(Math.max(...live.counts) <= MAX_SRC, `${Math.max(...live.counts)} recordings played at once (${live.counts.join(',')})`);
    C.ok(live.counts[0] >= 2, `nothing was playing in the bar (${JSON.stringify(live.d)})`);
    C.ok(!p.errors.length, 'page errors at the pub: ' + p.errors.slice(0, 3).join(' | '));
    await p.close();
    // ---- the other places' areas
    for (const [place, pts] of [['shop', [[0, 0, 'lidl'], [0, -25, 'lidlcarpark']]], ['garden', [[0, 5, 'house'], [3, -3, 'garage'], [0, 13, 'lewisfront'], [0, -5, 'garden']]], ['restaurant', [[0, 0, 'restaurant']]], ['bedroom', [[0, 0, 'bedroom']]]]) {
      const q = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(q, { place, mode: 'roam' });
      const got = await q.evaluate((pts) => pts.map(([x, z]) => RS.ambience.zoneAt(x, z)), pts);
      pts.forEach(([x, z, w], i) => C.ok(got[i] === w, `${place} at ${x},${z} is "${got[i]}", not "${w}"`));
      C.ok(!q.errors.length, `page errors at ${place}: ` + q.errors.slice(0, 3).join(' | '));
      await q.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
