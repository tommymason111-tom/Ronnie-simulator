// FIRST-TIME SHADER BURST (an iPhone closed the page, once with "WebGL context lost", loading a first Search & Destroy):
// on a first visit (nothing learnt in localStorage, no program cache) the shader warm-up (shaderwarm.js) handed the
// graphics chip every kind of material at once: ~45 programs made in one long task (or all building side by side
// where the browser builds in the background), and S&D's first frames waited on them. Here a first-visit S&D pub load on an
// upright phone, through PLAY and its round start: the programs made in one go stay under a budget, and the warm-up
// still builds everything (snd.test.mjs checks nothing's built in play). And the frame that sends every shape and picture
// up front (main.js warmUpload) builds no shaders of its own.
// BURST_MAX=n
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const MAX = +(process.env.BURST_MAX || 16);

export default async function () {
  const C = checker('shaderburst'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // programs made in one go: counted per task (a 0ms timer ticks between tasks; a long task holds it back), plus
    // the ones still building side by side where the browser builds in the background (three's isReady() asks without
    // waiting). From the loading screen's end: the level's own first frame is drawn before that, in every mode
    await p.addInitScript(() => { Error.stackTraceLimit = 40; const M = window.__burst = { max: 0, at: '', side: 0, turn: 0, cur: 0, ct: -1, n: 0 };
      setInterval(() => { M.turn++; const r = window.RS && window.RS.renderer; if (!r) return; let k = 0; M.n = r.info.programs.length;
        for (const q of r.info.programs) { try { if (q.isReady && !q.isReady()) k++; } catch (e) {} } M.side = Math.max(M.side, k); }, 0);
      for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const lk = P.prototype.linkProgram;
        P.prototype.linkProgram = function () { const st = window.__crashStep || ''; if (!/^loading: (squad|place)$|^menu|^$/.test(st)) {
          if (M.ct !== M.turn) { M.ct = M.turn; M.cur = 0; } if (++M.cur > M.max) { M.max = M.cur; M.at = st; M.stk = (new Error().stack || '').split('\n').filter(x => /js\//.test(x)).slice(0, 3).join(' < '); } } return lk.apply(this, arguments); }; } });
    await startGame(p, { place: 'pub', mode: 'snd' }); await sleep(6000);      // (PLAY, the round's start, the warm-ups after it)
    // (the warm-up's result as it finishes: a character's body made after it (main.js __onModelReady) starts another, and
    // read a moment later the flag was already back to null)
    const wh = await p.waitForFunction(() => window.__shaderWarm, null, { timeout: 60000 }).catch(() => null), warm = wh ? await wh.jsonValue().catch(() => null) : null;
    const r = await p.evaluate(() => ({ B: window.__burst, mode: RS.director.fullMode })); r.warm = warm;
    console.log(`  shaderburst: at most ${r.B.max} programs made in one go ("${r.B.at}": ${r.B.stk}), ${r.B.side} building side by side, ${r.B.n} programs, warm-up ${JSON.stringify(r.warm)}`);
    C.ok(r.mode === 'snd', `not in Search & Destroy: ${r.mode}`);
    C.ok(r.warm && r.warm.programs > 30, `the shader warm-up didn't finish: ${JSON.stringify(r.warm)}`);
    C.ok(r.B.max <= MAX, `${r.B.max} programs made in one go (at "${r.B.at}": ${r.B.stk}): over ${MAX}`);
    C.ok(r.B.side <= MAX, `${r.B.side} programs building side by side: over ${MAX}`);
    // THE UPLOAD FRAME BUILDS NO SHADERS (main.js warmUpload drew the whole level in its own materials, into one pixel, to send
    // every shape and picture up front: that one frame built 23 to 29 programs in one go on a first S&D). A shape in a
    // material nothing's drawn yet still goes up, shape and picture, with no program made for it there
    const u = await p.evaluate(async () => { const { THREE, renderer: R, scene } = RS; await RS.warmUpload();      // (the stand-in's own few, once)
      const c = document.createElement('canvas'); c.width = c.height = 8; const tex = new THREE.CanvasTexture(c);
      const m = new THREE.MeshPhysicalMaterial({ map: tex, sheen: 1, iridescence: 1, clearcoat: 1 }), o = new THREE.Mesh(new THREE.TorusKnotGeometry(0.2, 0.05, 24, 4), m);
      o.frustumCulled = false; scene.add(o); const i = R.info, p0 = i.programs.length, g0 = i.memory.geometries, t0 = i.memory.textures;
      await RS.warmUpload(); const out = { progs: i.programs.length - p0, geos: i.memory.geometries - g0, texs: i.memory.textures - t0 };
      scene.remove(o); o.geometry.dispose(); m.dispose(); tex.dispose(); return out; });
    console.log(`  upload frame: ${JSON.stringify(u)}`);
    C.ok(u.progs === 0, `the upload frame built ${u.progs} program(s) for a new material: it should only send shapes and pictures`);
    C.ok(u.geos >= 1 && u.texs >= 1, `the upload frame didn't send a new shape and picture: ${JSON.stringify(u)}`);
    // each thing warmed alone, a material at a time, not its whole branch: renderer.compile builds everything under what
    // it's handed, and a model's root took all its programs in one go (22 at once, now and then, on a first visit: whenever
    // the level's first frame hadn't built them before the warm-up got there), a thing with a list of materials all of them.
    // And one warm-up at a time: up to three went at once (the level's, the game's start, a body just loaded), side by
    // side. A branch of 12 new kinds of material under a thing with a list of 8 more, and another scene asked for at the
    // same moment: a few at a time
    const w = await p.evaluate(async () => { const T = RS.THREE, { warmShaders } = await import('./js/shaderwarm.js'), M = window.__burst;
      const sc = new T.Scene(), cam = new T.PerspectiveCamera(), g = new T.PlaneGeometry(0.01, 0.01), mat = (i) => { const m = new T.MeshBasicMaterial(); m.defines = { WARM_BRANCH: i }; return m; };
      const root = new T.Mesh(g, Array.from({ length: 8 }, (_, i) => mat(100 + i))); sc.add(root); for (let i = 1; i <= 12; i++) root.add(new T.Mesh(g, mat(i)));
      const sc2 = new T.Scene(); for (let i = 0; i < 8; i++) sc2.add(new T.Mesh(g, mat(200 + i)));
      const was = window.__crashStep; window.__crashStep = 'warm a branch'; await new Promise(r => setTimeout(r, 50)); M.max = 0; M.cur = 0;
      const n0 = RS.renderer.info.programs.length; await Promise.all([warmShaders(RS.renderer, sc, cam), warmShaders(RS.renderer, sc2, cam)]); window.__crashStep = was;
      return { max: M.max, made: RS.renderer.info.programs.length - n0 }; });
    console.log(`  a branch of 20 new materials and 8 more at once: ${w.made} programs made, at most ${w.max} in one go`);
    C.ok(w.made >= 28 && w.max <= 6, `warming a branch of 20 new kinds of material and another 8 at once made ${w.max} of its ${w.made} programs in one go (shaderwarm.js: each thing alone, a material at a time, a few at a time, one warm-up at a time)`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
