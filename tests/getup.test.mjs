// GETTING UP: knock every character over (hard, in a random direction) in six places and modes, three times, and watch
// every frame while they get up and go back to what they were doing (seeded, so every run is the same): nobody jumps more than 0.65m in a frame (a step out of a corner of the furniture is all) (they
// used to get up and vanish back into their chair, their till or their job, metres away). They walk back, and glide the
// last bit into a seat. (An attack starting is left out: it pops the attacker in front of you on purpose)
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
export default async function () { const C = checker('getup'), b = await launch();
  try { for (const [place, mode] of [['pub', 'roam'], ['pub', 'everyone'], ['garden', 'roam'], ['shop', 'roam'], ['restaurant', 'date'], ['pub', 'runpub']].filter(([pl]) => !process.env.PLACES || process.env.PLACES.split(',').includes(pl))) {      // (PLACES=garden: just those)
    const p = await newPage(b, { width: 800, height: 600 }); await startGame(p, { place, mode }); await sleep(1000);
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const out = [], T = RS.THREE; let sd = 12345; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;      // (seeded: the same knock-downs every run, and the game's own dice too)
      Math.random = rnd; const CAST = RS.cast.slice().sort((p, q) => (p.id < q.id ? -1 : 1));
      // (Date Night's own script puts people in their seats and at the table with placeAt, between its scenes: that's the director's cut, not a get-up. A jump on a frame where datenight.js placed them is left out)
      const placed = new Set(); for (const c of RS.cast) { if (!c.rag || c.rag.__pl) continue; c.rag.__pl = 1; const pa = c.rag.placeAt.bind(c.rag); c.rag.placeAt = (...a) => { if (/datenight\.js/.test(new Error().stack)) placed.add(c); return pa(...a); }; }
      for (let round = 0; round < 3; round++) {
        for (const c of CAST) { if (!c.rag || c.down) continue; c.knockOut('hit'); const pel = c.rag.parts.pelvis.body; const a = rnd() * 6.28, sp = 4 + rnd() * 6; pel.velocity.set(Math.cos(a) * sp, 2 + rnd() * 3, Math.sin(a) * sp); }
        const last = new Map(), info = new Map(), g0 = new Map();
        // (the worst joint: how far apart the two parts either side of it put it. The shoulder's joint goes down with the arm,
        // on its collarbone: ragdoll.js shoulderA)
        const jointGap = (r) => { let g = 0; r.defs.forEach((d, i) => { if (!d.parent) return; const P = r.parts[d.parent], cb = r.list[i].body, pb = P.body;
          const A = new T.Vector3().copy(d.a).sub(d.center).applyQuaternion(new T.Quaternion().copy(cb.quaternion)).add(cb.position), B = (r.girdle && r.shoulderA ? r.shoulderA(d, new T.Quaternion().copy(pb.quaternion), new T.Quaternion().copy(cb.quaternion), new T.Vector3()) : new T.Vector3().copy(d.a)).sub(P.def.center).applyQuaternion(new T.Quaternion().copy(pb.quaternion)).add(pb.position);
          g = Math.max(g, A.distanceTo(B)); }); return g; };
        for (let f = 0; f < 30 * 14; f++) { placed.clear(); RS.sim(1 / 30);
          for (const c of RS.cast) { if (!c.rag) continue; const rt = c.rag.root, pel = c.rag.parts.pelvis.body.position; const now = { x: rt.x, z: rt.z, px: pel.x, pz: pel.z, s: c.tripping ? 'act' : c.state, m: c.rag.mode };      /* (Tommy's ball attack counts as an attack too) */
            // getting up, the body moves as one: no joint further apart than it was as they lay (each part slid up on its own, the
            // joints came 13-20cm apart halfway up: the head off the neck, the arms off the shoulders, 2.31.368)
            if (now.m === 'blend') { const gp = jointGap(c.rag); if (!g0.has(c)) g0.set(c, gp); else if (gp > g0.get(c) + 0.02) { out.push(`${c.id} round ${round} f${f}: getting up, a joint ${(gp * 100).toFixed(0)}cm apart`); g0.set(c, 9); } } else g0.delete(c);
            const L = last.get(c); if (L && L.m !== 'ragdoll' && now.m !== 'ragdoll' && L.s !== 'act' && now.s !== 'act' && !placed.has(c)) { const d = Math.hypot(now.px - L.px, now.pz - L.pz); if (d > 0.65) out.push(`${c.id} round ${round} f${f}: pelvis jumped ${d.toFixed(2)}m (${L.s}/${L.m} -> ${now.s}/${now.m})`); }
            if (L && L.s === 'ko' && now.s === 'recover') { const d = Math.hypot(now.x - L.px, now.z - L.pz); if (d > 1.2) out.push(`${c.id} round ${round}: stood up ${d.toFixed(2)}m from where it lay`); }
            last.set(c, now); } } }
      return out; });
    // and at Lewis's, knocked out of their seat into the middle of a table (the armchair, the cabin's long table): they stand
    // up beside it, never inside it (they used to stand up in it, still 'seated', and be shoved 0.4-0.8m out of it a frame later)
    if (place === 'garden') r.push(...await p.evaluate(() => { const out = [];
      for (const [sx, sz] of [[-1.35, 7.78], [2.6, -18.7]]) for (const c of RS.cast.slice().sort((p, q) => (p.id < q.id ? -1 : 1))) { if (!c.rag || c.down || c.rag.mode !== 'anim') continue;
        c.knockOut('hit'); c.seated = true; for (let f = 0; f < 5; f++) RS.sim(1 / 30);
        let up = null; const gu = c.rag.getUp; c.rag.getUp = function (...a) { gu.apply(this, a); up = { x: this.root.x, z: this.root.z }; };      // (where they stand up: checked before anyone else shuffles them about)
        const pel = c.rag.parts.pelvis.body.position, dx = sx - pel.x, dz = sz - pel.z;
        for (const q of c.rag.list) { q.body.position.x += dx; q.body.position.z += dz; q.body.velocity.set(0, 0, 0); }
        let L = null, upF = -1;
        for (let f = 0; f < 30 * 6; f++) { RS.sim(1 / 30); const P = c.rag.parts.pelvis.body.position, now = { x: P.x, z: P.z, m: c.rag.mode, s: c.state };
          if (up && upF < 0) { upF = f; const k = RS.room.blockers.find(k => (k.y1 ?? 2) > 0.3 && up.x > k.x0 - 0.2 && up.x < k.x1 + 0.2 && up.z > k.z0 - 0.2 && up.z < k.z1 + 0.2);
            if (k) { out.push(`${c.id} stood up inside the furniture at ${up.x.toFixed(2)},${up.z.toFixed(2)} (knocked into ${sx},${sz})`); break; } }
          if (L && upF >= 0 && f < upF + 60 && L.m !== 'ragdoll' && now.m !== 'ragdoll') { const d = Math.hypot(now.x - L.x, now.z - L.z); if (d > 0.3) { out.push(`${c.id} up from the table at ${sx},${sz} f${f}: pelvis jumped ${d.toFixed(2)}m (${L.s} -> ${now.s})`); break; } }
          L = now; }
        c.rag.getUp = gu; }
      return out; }));
    console.log(`  ${place}/${mode}: ${r.length} jumps`); C.ok(!r.length, `${place}/${mode}: characters jumped about after being knocked over: ${r.slice(0, 4).join(' | ')}`); C.ok(!p.errors.length, `${place}/${mode}: page errors ${p.errors.slice(0, 2).join(' | ')}`);
    await p.close(); } } finally { await b.close(); } return C.fails; }
