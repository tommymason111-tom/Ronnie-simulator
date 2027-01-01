// THE CAGE (js/levels/cage.js), the place by itself: how many draws, triangles and MB, and how long each step of putting it up holds the page.
// LIMITS are the brief's (docs/fives.md); PIC=file.webp PICS="x,y,z,tx,ty,tz,mood;..." draws it
import fs from 'fs'; import path from 'path';
import { launch, checker, ROOT, TYPES } from './lib/game.mjs';
import { PITCH } from '../js/fives/sim.js';
// (tris: a thousand people and real blades of grass: 60,000 was the empty cage's. What a match may draw in all is counted with twelve on, tests/fiveslook.test.mjs)
const LIMITS = { draws: 30, tris: 155000, mb: 40, step: 60, all: 400 };
export async function cagePage(b, width = 390, height = 844, dsf = 1, init = null) {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dsf }), p = await ctx.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /THREE\.WebGLProgram/.test(m.text())) p.errors.push(m.text().slice(0, 900)); }); if (init) await p.addInitScript({ content: init });
  const map = /<script type="importmap">[^]*?<\/script>/.exec(fs.readFileSync(ROOT + '/index.html', 'utf8'))[0], NM = ROOT + '/tests/node_modules/';
  await p.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith('blob:') || u.startsWith('data:')) return r.fallback(); if (u === 'http://game.local/__cage') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><style>body{margin:0;background:#000}</style>${map}<script type="module" src="./__cagerig.js"></script>` });
    const f = u.startsWith('http://game.local/__cagerig.js') ? ROOT + '/tests/lib/cagerig.js' : u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/') ? NM + 'three/' + u.split('three@0.170.0/')[1].split('?')[0] : u.startsWith('https://cdn.jsdelivr.net/npm/cannon-es') ? NM + 'cannon-es/dist/cannon-es.js' : u.startsWith('http://game.local/') ? path.join(ROOT, u.slice(18).split('?')[0]) : null;
    if (f && fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); return r.abort(); });
  await p.goto('http://game.local/__cage'); await p.waitForFunction(() => window.rigReady, null, { timeout: 60000 }).catch(() => { throw new Error('the cage never loaded: ' + p.errors.join(' | ')); }); return p;
}
export default async function () {
  const C = checker('cage'), { W, L, GW, GH } = PITCH;
  // (the place is made ahead, to the match's own pitch: change that and it has to be made again)
  { const f = fs.readFileSync(ROOT + '/assets/cage/cage.bin'), h = JSON.parse(f.subarray(8, 8 + f.readUInt32LE(4))), [x, z] = h.pitch, P = JSON.parse(fs.readFileSync(ROOT + '/docs/kickabout/astro-plan.json', 'utf8')).metres, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); C.ok(x === W && z === L, `cage.bin was made for a pitch ${x} by ${z}, the match's is ${W} by ${L}: node tools/cage/build.mjs`); C.ok(h.goal && h.goal[0] === GW && h.goal[1] === GH, `the goal that's drawn is ${h.goal}, the match counts one ${GW} by ${GH}`);
    // (to the real place's measurements: the fence, and how big everything stands, against the plan; and where people can be put is there for whoever wants it)
    const t = h.meshes.turf, c = h.meshes.centre, all = ['hall', 'hallwhite', 'link', 'solar', 'cafeblock'].flatMap(k => P[k]), box = [0, 1].flatMap(k => [Math.min(...all.map(p => p[k])), Math.max(...all.map(p => p[k]))]), got = [c.lo[0], c.hi[0], c.lo[2], c.hi[2]]; C.ok(Math.abs(t.lo[0] - P.fence[0][0]) < 0.5 && Math.abs(t.lo[2] + 51) < 1.3 && Math.abs(t.hi[2] - 49.4) < 0.5, `the turf isn't the Astro's: ${t.lo} ${t.hi}`); C.ok(got.every((v, i) => Math.abs(v - box[i]) < 1.2), `the sports centre's out: ${got.map(v => v.toFixed(1))}, the plan says ${box}`);
    const s = h.spots; C.ok(s.walkway && s.walkway.rail.length > 5 && s.dugouts.length === 2 && s.dugouts.every(d => d.sit.length > 3 && d.manager) && s.skatepark && s.cafe && s.cars.length > 150 && s.pad.cones.length > 5, 'a spot people are put at is missing'); C.ok(h.fans.n > 120 && h.suns.length === 2, h.fans.n + ' watching'); void far; }
  const b = await launch();
  try {
    const p = await cagePage(b, 390, 844, 1, fs.readFileSync(ROOT + '/tests/lib/glmem.js', 'utf8')), r = await p.evaluate(async ([W, L]) => {
      const r = await up(), m0 = window.__glmem ? __glmem.tex + __glmem.buf : 0; cage.score(3, 2, 95, ['RON', 'TOM']); dummies([[0, 0, 0xffffff]]); const views = [];
      for (const v of [[1, 8.5, L - 3, 0.6, 0, -1.5], [0, 1.7, 3, 0, 1.6, -L], [0, 1.7, -3, 0, 1.6, L], [W + 5, 9, L + 6, 0, 0, 0], [0, 8.5, L + 7, 0, 0, 6, 'rain'], [W - 1, 1.6, 2, -W - 2, 1, 0, 'night'], [60, 30, 130, 0, 0, 0, 'sunny'], [29, 2, 24, 40, 1.6, -10, 'fog'], [1, 8.5, -L + 3, 0.6, 0, 1.5, 'storm'], [0, 60, 0.1, 0, 0, 0]]) { look(v); frame(); views.push(frame()); }
      look([1, 8.5, 11, 0.6, 0, -1.5]); frame(); const P = R.info.programs.length; cage.gate(1); for (const sky of Object.keys((await import('./js/skyroll.js')).SKIES)) { cage.mood({ sky }); if (cage.sky !== sky) throw new Error('no such sky: ' + sky); frame(); } cage.lights(false); cage.net(1, 0, 1, 20); cage.score(4, 2, 'FULL'); room.update(0.03); frame(); const late = R.info.programs.length - P;
      // (junk said to it, and before it's up or after it's gone: nothing thrown)
      cage.net(NaN, 'x', undefined, null); cage.score(undefined, -4, NaN, [null, 7]); cage.lights(false, 99); cage.lights(true); cage.mood(); cage.mood({ sky: 'x' }); cage.gate('x'); cage.follow({ men: [] }); cage.follow(null); room.update(NaN); room.update(5); frame();
      // (what's only there in the opening: on the chip, seen, and all of it gone again. js/levels/outside.js)
      const mem = () => R.info.memory.geometries, plain = cage.cars().map(m => m.geometry.index.count / 3), near = { was: mem() }; near.ok = await nearly(true); look([88.2, 2.75, 74.5, 78.4, 1, 63.7, 'golden', 57]); near.on = frame(); near.cars = cage.cars().map(m => m.geometry.index.count / 3); near.doors = window.near ? window.near.spots.doors.length : 0; near.n = cage.spots.cars.length; near.walks = window.near && Object.keys(window.near.spots.walks).length; window.near.show(false); near.back = cage.cars().map(m => m.geometry.index.count / 3).join() === plain.join(); window.near.dispose(); window.near = null; frame(); near.left = mem() - near.was; near.full = near.cars.every((c, i) => c > plain[i] * 2);
      const at = [...room.colliders].length, nav = !!room.nav.path(-6, -10, 6, 10); dropCage(); cage.net(0, 0, 1, 9); cage.score(1, 1, 1); cage.mood({ sky: 'rain' }); cage.gate(1); room.update(0.1);
      return { ...r, near, views, mb: +(m0 / 1e6).toFixed(1), late, at, nav }; }, [W, L]);
    const most = Math.max(...r.views.map(v => v.calls)), tris = Math.max(...r.views.map(v => v.tris)), long = r.steps.slice().sort((a, z) => z.ms - a.ms), sum = r.steps.reduce((a, s) => a + s.ms, 0);
    console.log(`  cage: ${most} draws, ${tris} triangles at most, ${r.mb}MB on the chip; ${r.steps.length} steps, ${sum.toFixed(0)}ms in all (${r.all}ms from start to end), longest ${long.slice(0, 4).map(s => `${s.k} ${s.ms}`).join(', ')}`);
    C.ok(most <= LIMITS.draws + 2, `${most} draws (limit ${LIMITS.draws}, and the test's own person)`); C.ok(tris <= LIMITS.tris, `${tris} triangles (limit ${LIMITS.tris})`); C.ok(r.mb > 1 && r.mb <= LIMITS.mb, `${r.mb}MB on the chip (limit ${LIMITS.mb})`);
    C.ok(long[0].ms <= LIMITS.step, `${long[0].k} held the page ${long[0].ms}ms (limit ${LIMITS.step})`); C.ok(sum <= LIMITS.all, `${sum.toFixed(0)}ms of steps in all (limit ${LIMITS.all})`); C.ok(!r.late, `${r.late} shaders made in play`); C.ok(r.nav, 'nobody can walk across it'); C.ok(!p.errors.length, 'errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    { const n = r.near; C.ok(n.ok && n.full && n.back && n.left <= 0, `close up, outside: ${JSON.stringify(n)}`); C.ok(n.doors === n.n && n.walks >= 4, `its named places: ${n.doors} cars' doors of ${n.n}, ${n.walks} paths`); C.ok(n.on.calls <= 62 && n.on.tris <= 300000, `over the car park in the opening: ${n.on.calls} draws, ${n.on.tris} triangles, before anybody's there`); }
    if (process.env.PIC) { const s = await p.evaluate((l) => { window.scene = null; return sheet(l); }, (process.env.PICS || '1,8.5,11,0.6,0,-1.5').split(';').map(v => v.split(','))); fs.writeFileSync(process.env.PIC, Buffer.from(s.png, 'base64')); }
  } finally { await b.close(); }
  return C.fails;
}
