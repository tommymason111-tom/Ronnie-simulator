// HOW FAR A HIT THROWS SOMEONE (2.31.428), on an upright phone, seeded: every squad body on the test grid hit every way
// the game hits people (a punch, thrown food, a shove, an S&D shot and blast, a hit in the hit-stop, a hit then a half
// second stall) goes a few metres at most. And a body that goes limp standing through one of the room's walls (0.6 to 5m
// past it: a bot that ran past the edge, an arm through the wall) lands by the wall: the physics' walls are endless planes
// and pushed a part back out at ~20x its depth a second, however deep; a body 0.6m past a wall flew 20m, 5m past it flew
// 36m across the map at 110m/s (ragdoll.js intoRoom; tphold's knocked bot, 36.6m at 2.31.400)
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';

const OPEN_MAX = 6, WALL_MAX = 3, WALL_SPEED = 15;

export default async function () {
  const C = checker('throwdist'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true }); await sleep(500);
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); const T = RS.THREE, B = RS.room.bounds; let sd = 777; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; Math.random = rnd;
      const CAST = RS.cast.slice().sort((a, c) => (a.id < c.id ? -1 : 1)).filter(c => c.rag && c.rag.parts), V = (x, y, z) => new T.Vector3(x, y, z), out = { open: {}, wall: [] };
      const at = (c, n) => { const q = c.rag.parts[n].body.position; return V(q.x, q.y, q.z); };
      const HITS = {
        punch: (c, d) => c.slap(c.rag.parts.chest, at(c, 'chest'), d.clone().multiplyScalar(4.5)),      // (a tap on someone: main.js)
        food: (c, d) => c.hitBy(c.rag.parts.head, at(c, 'head'), d.clone().multiplyScalar(14 * 0.5 * 6)),      // (a burger at 14m/s, main.js: 6x real)
        shove: (c, d) => { c.knockOut('hit'); c.rag.shove(d.x * 3.5, 2.2, d.z * 3.5); },      // (Noah's tackle bounce, squad.js)
        shot: (c, d) => { c.knockOut('hit'); c.rag.hit(c.rag.parts.chest, at(c, 'chest'), d.clone().multiplyScalar(5).setY(1.2)); },      // (snd.js fall)
        blast: (c, d) => { c.knockOut('hit'); for (const q of c.rag.list) { const w = q.body.velocity; w.x = 5 * d.x; w.z = 5 * d.z; w.y = Math.max(w.y, 1.6); } c.rag.hit(c.rag.parts.chest, at(c, 'chest'), d.clone().multiplyScalar(8).setY(3.5)); },
        hitstop: (c, d) => { RS.juice.stop(60, 'test'); HITS.punch(c, d); },
        stall: (c, d) => { HITS.punch(c, d); RS.sim(0.5, 0.5); },
      };
      // (where it went limp, after the hit: from there on, how far the hips go while it lies)
      const watch = (list, frames) => { for (let f = 0; f < frames; f++) { RS.sim(1 / 30); for (const s of list) { if (s.c.rag.mode !== 'ragdoll') continue; const P = s.c.rag.parts.pelvis.body.position; s.pk = Math.max(s.pk, Math.hypot(P.x - s.x, P.z - s.z)); for (const q of s.c.rag.list) s.v = Math.max(s.v, q.body.velocity.length()); } } };
      for (const [name, fn] of Object.entries(HITS)) { const o = out.open[name] = { pk: 0, who: '' };
        for (let round = 0; round < 2; round++) { RS.sim(2.5); const list = [];
          for (const c of CAST) { if (c.down || c.rag.mode !== 'anim' || c.attackImmune) continue; const a = rnd() * 6.28, d = V(Math.cos(a), 0, Math.sin(a)); fn(c, d); const P = c.rag.parts.pelvis.body.position; list.push({ c, x: P.x, z: P.z, pk: 0, v: 0 }); }
          watch(list, 150); for (const s of list) if (s.pk > o.pk) { o.pk = s.pk; o.who = s.c.id; } } }
      // through a wall: stood 0.6-5m past the x0 wall and the z1 wall, then knocked gently back towards the room
      RS.sim(3); const A = CAST.find(c => !c.down && c.rag.mode === 'anim'), k0 = A.rag.constrain;
      for (const [wall, depth] of [['x0', 0.6], ['x0', 2], ['x0', 5], ['z1', 1], ['z1', 5]]) {
        const x = wall === 'x0' ? B.x0 - depth : (B.x0 + B.x1) / 2, z = wall === 'z1' ? B.z1 + depth : (B.z0 + B.z1) / 2, yaw = wall === 'x0' ? -Math.PI / 2 : 0, d = wall === 'x0' ? V(1, 0, 0) : V(0, 0, -1);
        A.rag.constrain = null; A.state = 'idle'; for (let i = 0; i < 3; i++) { A.rag.placeAt(x, z, yaw); RS.sim(1 / 30); }      // (nothing keeps it in the room: a body put or run past the edge)
        A.knockOut('hit'); A.rag.hit(A.rag.parts.chest, at(A, 'chest'), d.clone().multiplyScalar(4)); A.rag.constrain = k0;
        const P = A.rag.parts.pelvis.body.position, s = { c: A, x: P.x, z: P.z, pk: 0, v: 0 }; watch([s], 120);
        out.wall.push({ wall, depth, pk: +s.pk.toFixed(2), v: +s.v.toFixed(1) });
        A.down = 0; A.state = 'idle'; A.rag.placeAt(0, 0, 0); RS.sim(1); }
      return out; });
    console.log('  in the open: ' + Object.entries(r.open).map(([k, o]) => `${k} ${o.pk.toFixed(1)}m (${o.who})`).join(', '));
    console.log('  through a wall: ' + r.wall.map(w => `${w.depth}m past ${w.wall}: ${w.pk}m at up to ${w.v}m/s`).join(', '));
    for (const [k, o] of Object.entries(r.open)) C.ok(o.pk <= OPEN_MAX, `${k}: ${o.who} thrown ${o.pk.toFixed(1)}m (at most ${OPEN_MAX}m)`);
    for (const w of r.wall) C.ok(w.pk <= WALL_MAX && w.v <= WALL_SPEED, `knocked ${w.depth}m past the ${w.wall} wall: thrown ${w.pk}m at up to ${w.v}m/s (at most ${WALL_MAX}m, ${WALL_SPEED}m/s): the wall fired it back across the map (ragdoll.js intoRoom)`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 2).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
