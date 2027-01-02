// HOW SOMEBODY GOES DOWN (js/falls.js, js/ragdoll.js): the owner's pick, "people go down differently depending on where they're hit, and how
// fast". FL_ONLY=lab (no browser: tests/lib/floppylab.mjs, the real physics and bodies in plain Node: every part, 8 ways, three strengths, the
// biggest and the smallest of the squad: 25 s), page (the game itself: food in the face,
// how long they're down, another player punched: told by this game, by an older one, and by a mangled message). WHO=lewis,dylan for fewer people.
// Before (limp, with one shove on the part): 172 degrees past an elbow's end, joints 17 cm apart, still twitching at 2.2 s two times in three,
// and the same heap whatever hit them. Numbers here are the lab's: a simulated body, 90 steps a second.
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const ME = fileURLToPath(import.meta.url), only = (process.env.FL_ONLY || 'lab,page').split(',');

if (process.argv[1] === ME && process.argv[2] === '--lab') await lab();
export default async function () {
  const { checker } = await import('./lib/game.mjs'), c = checker('floppy'), log = (m) => console.log('  ' + m);
  // (the lab stands in for the page's globals: a process to itself)
  if (only.includes('lab')) { const r = spawnSync(process.execPath, [ME, '--lab'], { encoding: 'utf8', timeout: 85000, maxBuffer: 1 << 24 }), out = (r.stdout || '').split('\n').filter(l => /^(OK|BAD|NOTE) /.test(l));
    for (const l of out) { log(l.slice(0, 260)); if (l.startsWith('BAD')) c.fails.push(l.slice(4)); }
    if (!out.length || r.status !== 0) c.fails.push('the lab stopped: ' + String(r.stderr || r.signal || r.status).trim().split('\n').slice(0, 6).join(' / ').slice(0, 500)); }
  if (only.includes('page')) await page(c, log);
  return c.fails;
}

async function lab() {
  const { lab: room, drop, DIRS, WHO, FALLS, spot, lying, THREE } = await import('./lib/floppylab.mjs');
  const ok = (good, what) => console.log((good ? 'OK ' : 'BAD ') + what), f = (v, n = 2) => (v === null || v === undefined ? 'never' : v.toFixed(n));
  if (!FALLS) { ok(false, 'no js/falls.js: nobody falls by where they are hit'); process.exit(0); }
  const who = (process.env.WHO || 'lewis,noah,dylan,ronnie,tommy').split(','), PARTS = ['head', 'chest', 'uArmL', 'uLegR'], all = [];
  for (const id of who) for (const part of PARTS) for (const d of DIRS) for (const k of [0, 0.9, 2]) all.push({ n: `${id}, ${part} from ${d.n}, strength ${k}`, part, dir: d.n, k, ...drop(id, { part, x: d.x, z: d.z, k }) });
  const worst = (g, up = true) => all.map(m => [g(m) ?? 99, m.n]).sort((a, b) => (up ? b[0] - a[0] : a[0] - b[0])), p95 = (w) => w[Math.floor(w.length * 0.05)][0];
  const lim = (name, g, max, most, unit = '', up = true) => { const w = worst(g, up), bad = (v, l) => (up ? v > l : v < l); ok(!bad(w[0][0], max) && !(most != null && bad(p95(w), most)), `${name}: worst ${f(w[0][0])}${unit} (${w[0][1]}), 95% within ${f(p95(w))}${unit} (allowed ${max}${most != null ? ', ' + most : ''})`); };
  console.log(`NOTE ${all.length} falls: ${who.map(id => id + ' ' + room(id).r.height.toFixed(2) + 'm').join(', ')}`);

  // ---- a body, not a rubber one
  lim('an elbow or a knee past its end', m => m.bend, 16, 3, ' deg');
  lim('any joint past what it can do', m => m.past, 30, 14, ' deg');
  lim('...lying there', m => m.restPast, 25, 10, ' deg');
  lim('a joint pulled apart', m => m.gap * 100, 10, 4.5, 'cm');
  lim('...lying there', m => m.restGap * 100, 4, 2, 'cm');
  // (an arm that slaps the floor at 8 m/s is 9 cm into it for one step of the physics)
  lim('under the floor on the way down', m => m.low * 100, -17, -12, 'cm', false);
  lim('under the floor lying there', m => m.restLow * 100, -2, -1, 'cm', false);
  lim('off the floor lying there', m => m.restLow * 100, 3, 1.5, 'cm');
  lim('how fast any part goes', m => m.fast, 9, null, 'm/s');
  lim('how far they go', m => m.far, 4.2, 3.5, 'm');
  lim('how high any of them goes', m => m.high, 2.5, null, 'm');
  lim('still by', m => m.still, 2.21, 2.15, 's');

  // ---- and up again, as they lay
  lim('getting up: the hips in one frame', m => m.up.jump * 100, 17, null, 'cm');
  lim('getting up: a joint further apart than it lay', m => m.up.gap * 100, 1, null, 'cm');
  lim('getting up: through the floor', m => m.up.low * 100, -14, null, 'cm', false);
  lim('up again: how tall they stand', m => m.up.tall, 0.8, null, '', false);
  { const K = {}; for (const m of all) { const o = K[m.lie] || (K[m.lie] = {}); o[m.up.kind] = (o[m.up.kind] || 0) + 1; } const most = (l) => { const o = K[l] || {}, t = Object.values(o).reduce((a, b) => a + b, 0); return t > 5 && (o[l] || 0) / t > 0.6; };
    ok(['back', 'front', 'side', 'sit'].every(most), 'they get up from how they lie (chest: how they get up): ' + JSON.stringify(K)); }

  // ---- different falls. Everybody's average; along: the way it pushed them
  const of = (part, dir, k) => all.filter(m => m.part === part && m.dir === dir && m.k === k), avg = (a, g) => a.reduce((s, m) => s + g(m), 0) / a.length, lie = (a, l) => a.filter(m => m.lie === l).length / a.length;
  { const a = of('head', 'front', 0.9), b = of('chest', 'front', 0.9), l = of('uLegR', 'front', 0.9), h = of('chest', 'behind', 0.9), s = of('uLegR', 'behind', 0.9);
    ok(lie(a, 'front') === 0 && avg(a, m => m.rest[0]) > 0.3, `the head, from the front: over backwards like a plank, head ${f(avg(a, m => m.rest[0]))}m beyond the hips, nobody on their face`);
    ok(avg(b, m => m.far) > avg(a, m => m.far) * 1.05 && lie(b, 'front') === 0, `the chest: shoved back further (hips ${f(avg(b, m => m.far))}m, the head's ${f(avg(a, m => m.far))}m)`);
    ok(lie(l, 'front') >= 0.8 && avg(l, m => m.rest[0]) < -0.2, `the legs, from the front: onto their face (${lie(l, 'front') * 100}%), the head ${f(-avg(l, m => m.rest[0]))}m back towards what hit them, from the hips`);
    ok(lie(s, 'front') === 0 && avg(s, m => m.rest[0]) < -0.2, `the legs, from behind: on their backside and back (nobody on their face), the head ${f(-avg(s, m => m.rest[0]))}m back from the hips`);
    ok(lie(h, 'front') + lie(h, 'side') >= 0.8 && avg(h, m => m.headAt ? m.headAt[0] : 9) > 0.8, `from behind: pitched forward, head down ${f(avg(h, m => m.headAt ? m.headAt[0] : 9))}m on`); }
  { const turn = (part, d) => avg(all.filter(m => m.part === part && m.dir === d && m.k === 0.9), m => m.spun) * 57.3, L = turn('uArmL', 'front'), C = turn('chest', 'front'), R = drop(who[0], { part: 'uArmR', x: 0, z: -1, k: 0.9 }, { up: false }).spun * 57.3;
    ok(Math.abs(L) > 60 && Math.abs(L) > 2.5 * Math.abs(C) && L * R < 0, `a shoulder spins them round: the left ${f(L, 0)} degrees, the right ${f(R, 0)} (the chest ${f(C, 0)})`); }
  { const t = all.filter(m => m.k === 0), n = all.filter(m => m.k === 0.9), b = all.filter(m => m.k === 2), F = (a) => avg(a, m => m.far), H = (a) => avg(a, m => m.high);
    ok(lie(t, 'sit') > 0.75, `a tap: sat down ${f(lie(t, 'sit') * 100, 0)}% of the time`);
    ok(F(t) < F(n) * 0.6 && F(b) > F(n) * 1.5, `the harder the further: ${f(F(t))}m, ${f(F(n))}m, ${f(F(b))}m`);
    ok(H(b) > H(n) + 0.08, `a big one's off their feet: the top of them ${f(H(b))}m up, ${f(H(n))}m for a thump`); }
  // no two the same, and no jump between one hit and the next: every strength from a tap to the biggest, a bit at a time
  { const fars = []; for (let k = 0; k <= 2; k += 0.1) fars.push(FALLS.planFall({ h: 0.7, s: 0.1, fb: -1, lr: 0, k }, {}).v); const jump = Math.max(...fars.slice(1).map((v, i) => Math.abs(v - fars[i])));
    ok(jump < 1.1, `harder and harder, bit by bit: the shove never jumps more than ${f(jump)}m/s for a twentieth of the strength`);
    const at = []; for (let i = 0; i < 12; i++) at.push(drop('ronnie', { part: 'chest', x: Math.sin(i * 0.05 - 0.3), z: -Math.cos(i * 0.05 - 0.3), k: 0.8 + i * 0.03 }, { up: false }).rest); let near = 9; at.forEach((p, i) => at.forEach((q, j) => { if (i < j) near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1])); })); const spread = Math.max(...at.map(p => p[0])) - Math.min(...at.map(p => p[0])) + Math.max(...at.map(p => p[1])) - Math.min(...at.map(p => p[1]));
    ok(near > 0.002 && spread > 0.2, `twelve hits much alike, twelve different heaps (${f(spread)}m between them)`); }

  // ---- walls and counters
  { let through = 0, over = 0, n = 0, bad = ''; for (const id of who.slice(0, 3)) for (const part of ['head', 'chest', 'uArmL']) for (const z of [-1, 1]) for (const k of [0.9, 2]) for (const [at, high] of [[0.35, 2.8], [0.8, 2.8], [0.35, 1], [0.8, 1]]) {
      const w = z < 0 ? [-3, 3, -at - 0.1, -at, high] : [-3, 3, at, at + 0.1, high], m = drop(id, { part, x: 0, z, k }, { up: false, blocks: [w], beyond: (p) => p.z * z - at - 0.05 }); n++; if (m.through > 0) { if (high > 2) { through++; bad = m.id + ' ' + part; } else if (m.through > 0.6) over++; } }
    ok(!through, `thrown at a wall 10 cm thick: nobody through it (${through} of ${n / 2}${bad && ', ' + bad})`); ok(over <= n / 2 * 0.1, `at a counter a metre high: into it, not over it (${over} of ${n / 2} over)`); }

  // ---- two phones: three numbers in the message, and the same fall even with them stood a bit differently there
  { const go = (yaw, hit) => { const l = room('ronnie', { yaw }), r = l.r; FALLS.fell(r, hit(r)); for (let i = 0; i < 132; i++) l.step(); const h = spot(r, 'head'), p = spot(r, 'pelvis'); return { a: Math.atan2(h.x - p.x, h.z - p.z), lie: lying(r) }; }; let same = 0, n = 0, off = 0;
    for (const part of PARTS) for (const d of DIRS) { let b; const A = go(0.2, (r) => { const p = r.parts[part].body.position; b = JSON.parse(JSON.stringify(FALLS.fallSend(r, { at: { x: p.x - d.x * 0.1, y: p.y, z: p.z - d.z * 0.1 }, x: d.x, z: d.z }))); return { x: d.x, z: d.z, k: 0.9, ...FALLS.fallSent(b) }; }), B = go(0.45, () => ({ x: d.x, z: d.z, k: 0.9, ...FALLS.fallSent(b) }));
      n++; const o = Math.abs(Math.atan2(Math.sin(A.a - B.a), Math.cos(A.a - B.a))) * 57.3; off += o; if (A.lie === B.lie || o < 40) same++; }
    ok(same / n >= 0.85, `the same punch on two phones, the body turned 14 degrees on one of them: the same fall ${same} times in ${n}, the head ${f(off / n, 0)} degrees apart on average`); }
  // ---- anything a stranger sends
  { let bad = ''; for (const b of [null, undefined, 1, 'x', {}, [], [1], [1, 2], [1, 2, 3, 4], ['a', 0, 0], [NaN, 0, 0], [Infinity, 0, 0], [null, 0, 0], [[1], 0, 0]]) if (FALLS.fallSent(b) !== null) bad += JSON.stringify(b);
    const big = FALLS.fallSent([1e9, -1e9, 1e9]); if (!big || big.h !== 1 || big.s !== -1 || Math.abs(big.yaw) > 3.15) bad += ' ' + JSON.stringify(big);
    for (const hit of [{}, { x: NaN, z: NaN, k: NaN }, { x: 1e300, z: 1e300, k: 1e9 }, { part: '__proto__', x: 0, z: 0, k: -5 }, { part: 'constructor', x: 1, z: 0, k: 1, h: 0.5 }, { at: { x: NaN, y: 1, z: 1 }, x: 1, z: 0 }, { at: { x: 1e9, y: 1e9, z: 1e9 }, x: 1, z: 0, k: Infinity }]) { const l = room('dylan'); FALLS.fell(l.r, hit); let hi = 0; for (let i = 0; i < 100; i++) { l.step(); for (const p of l.r.list) { const q = p.body.position; hi = Math.max(hi, Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)); if (!Number.isFinite(q.x + q.y + q.z)) hi = Infinity; } } if (!(hi < 5)) bad += ' ' + JSON.stringify(hit) + ' went ' + hi; }
    ok(!bad, 'mangled hits: ignored, or an ordinary fall' + (bad && ': ' + bad)); }
  // ---- shot dead (Search & Destroy), running at whoever did it: over away from them, the top first, never on to them
  { let least = 9, on = 9, top = 0, n = 0; for (const id of who) for (const d of DIRS) for (const [part, s] of [['chest', 0], ['chest', 1], ['chest', -1], ['head', 0]]) { const l = room(id), r = l.r, back = (q) => q.body.velocity.x * d.x + q.body.velocity.z * d.z; r.setMode('ragdoll', 0); for (const p of r.list) p.body.velocity.set(d.x * -3, -2, d.z * -3);
      const c0 = spot(r, 'chest'); FALLS.fell(r, { part, s, x: d.x, z: d.z, k: 0.7, dead: true }); least = Math.min(least, ...r.list.map(back)); n++; if (back(r.parts.head) - Math.max(...r.list.filter(q => /Leg/.test(q.name)).map(back)) > 0.4) top++; for (let i = 0; i < 48; i++) l.step(); const c1 = spot(r, 'chest'); on = Math.min(on, (c1.x - c0.x) * d.x + (c1.z - c0.z) * d.z); }
    ok(least >= 1.19 && on > 0.2 && top / n > 0.95, `shot dead running at whoever did it: every part away from them (${f(least)}m/s at least), the chest ${f(on)}m on at least, the head first ${top} times in ${n}`); }
  // ---- no more work than before: the same 11 bodies, and once they're still, none (no joints, nothing moving)
  { const l = room('lewis'), n0 = l.ph.world.bodies.length; FALLS.fell(l.r, { part: 'chest', x: 0, z: -1, k: 0.9 }); let n = 0, rest = null; for (let i = 0; i < 132; i++) { l.step(); n = Math.max(n, l.ph.world.bodies.length); if (rest === null && l.r.resting) rest = i / 60; }
    ok(n === n0 && rest !== null && rest < 2.2 && !l.ph.world.constraints.length, `no more bodies in the physics (${n}), and none of it once they're still (from ${f(rest)}s)`);
    l.r.hit(l.r.parts.chest, l.r.parts.chest.body.position, { x: 0, y: 60, z: 260 }); const z0 = spot(l.r, 'chest').z; for (let i = 0; i < 20; i++) l.step(); ok(!l.r.resting && spot(l.r, 'chest').z - z0 > 0.1, 'hit again as they lie: they move'); }
  void WHO; void THREE; process.exit(0);
}

async function page(c, log) {
  const { launch, newPage, startGame } = await import('./lib/game.mjs'), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true }), errs = []; p.on('pageerror', e => errs.push(e.message)); await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const out = {}, c = RS.cast.find(q => q.rag && !q.down && q.rag.mode === 'anim' && q.active !== false), run = (s, on) => { for (let i = 0; i < s * 60; i++) { RS.sim(1 / 60, 1 / 60); if (on) on(i / 60); } };
      out.who = c.id;
      // thrown food in the face: how long they're down, and up again
      const head = c.rag.parts.head, yaw = c.rag.yaw, f = { x: Math.sin(yaw), z: Math.cos(yaw) }, V = RS.THREE.Vector3, hp = head.body.position; out.said = c.hitBy(head, new V(hp.x + f.x * 0.1, hp.y, hp.z + f.z * 0.1), new V(-f.x * 60, 4, -f.z * 60)); out.fall = !!(c.rag.fall && c.rag.fall.on); out.w = c.rag.fall && { ...c.rag.fall.w };
      let up = null, back = null; run(6, (t) => { if (up === null && c.rag.mode !== 'ragdoll') { up = t; out.kind = c.rag.up && c.rag.up.kind; } if (up !== null && back === null && c.rag.mode === 'anim') back = t; }); out.up = up; out.back = back;
      return out; });
    log(JSON.stringify(r).slice(0, 300)); c.ok(r.said === 'ko' && r.fall, `thrown food in the face: ${r.said}, no fall of its own`); c.ok(r.w && r.w.plankB + r.w.tumble > 0.5, 'food in the face: they should go over like a plank: ' + JSON.stringify(r.w));
    c.ok(r.up > 2 && r.up < 2.4 && r.back > 2.9 && r.back < 3.4, `down for ${r.up}s and up by ${r.back}s (2.2 and 3.1 as ever)`);
    // another player, punched: the message as this game sends it, an older game's (no b), and a mangled one. All of them go down, for as long as ever
    const q = await p.evaluate(() => { const cls = RS.SquadPuppet || null, mp = RS.mp, out = []; if (!mp || !mp.on_punch) return { none: true };
      const c = RS.cast.find(z => z.rag && !z.down && z.rag.mode === 'anim' && z.active !== false), seen = [], av = { c, down: 0, knock(v, s, at, b) { seen.push({ s, b, at: !!at }); } }, had = mp.net.players.get('zz9'); mp.net.players.set('zz9', { id: 'zz9', avatar: av });
      for (const b of [[0.93, 0.1, 1], undefined, ['x', NaN, 9]]) { mp.on_punch({ t: 'punch', f: 'zz8', target: 'zz9', v: [0, -5], s: 1e6, at: [0, 1.6, 0], b }); out.push(seen.pop() || null); } if (had) mp.net.players.set('zz9', had); else mp.net.players.delete('zz9'); return { out, cls: !!cls }; });
    log(JSON.stringify(q)); c.ok(!q.none && q.out.every(o => o && o.s <= 10) && q.out[0].b && q.out[0].b.h === 0.93 && !q.out[1].b && !q.out[2].b, 'a punch told to the room: ' + JSON.stringify(q));
    c.ok(!errs.length && !p.errors.length, 'page errors: ' + errs.concat(p.errors).slice(0, 3).join(' | ')); await p.close();
  } finally { await b.close(); }
}
