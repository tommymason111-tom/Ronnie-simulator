// GRAPHICS MEMORY WHILE LOADING (an iPhone's page killed, "WebGL context lost", at the loading screen's FOOD step of a
// first Search & Destroy at the pub): every texture and buffer handed to WebGL counted (lib/glmem.js) through the S&D pub
// load on an upright phone, and the peak kept under a budget a little above what it is now (it was ~395MB: sign sheets a
// quarter empty, the level's normals and colours at 32 bits, every shader built in the same moment as every upload).
// Then the context is lost on purpose half way through a load: the game must come back (reloaded) with no page error.
// GPU_BUDGET_MB=total,textures,buffers
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker, ROOT } from './lib/game.mjs';
// (2.31.225: 385,270,120. The load got quicker (less memory to tidy up as it goes), so the 9s now sees every S&D bot
// drawn, ~375MB, where it used to catch the last of them still on their way, 363-371MB; by 25s both had the very same
// pictures on the chip, byte for byte the same list. Nothing more on the chip, just all of it inside the 9s)
const [B_ALL, B_TEX, B_BUF] = (process.env.GPU_BUDGET_MB || '385,270,120').split(',').map(Number);
const METER = fs.readFileSync(ROOT + '/tests/lib/glmem.js', 'utf8');
const PHONE = { width: 390, height: 844, mobile: true };
// (measured as the iPhone it's about: Playwright's phone keeps a desktop Chrome name, so the game picked the computer's
// pictures (full-size surface detail on everyone: ~4MB more a character, ~40MB with a full S&D room) and the peak
// swung 300-380MB on how many bots happened to have been drawn yet)
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
// The context goes at once but its 'lost' event comes a moment later: a shader first used in between got null logs from
// WebGL and three.js threw "Cannot read properties of null (reading 'trim')" (seen once in the lost-context load below).
// Lose it and draw a new material in the same moment; returns the error thrown, or ''.
const lostDraw = (p) => p.evaluate(() => { const T = RS.THREE, r = RS.renderer, cam = new T.PerspectiveCamera(60, 1, 0.1, 100);
  const m = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ color: 0x123456 })); m.material.defines = { RS_LOST_DRAW: 1 }; m.frustumCulled = false; m.position.set(0, 0, -3);
  const sc = new T.Scene(); sc.add(m); r.getContext().getExtension('WEBGL_lose_context').loseContext();
  try { r.render(sc, cam); return ''; } catch (e) { return String(e && e.message); } });
const asIphone = (p) => p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, IPHONE);

export default async function () {
  const C = checker('gpumem'), b = await launch(), MB = (n) => (n / 1e6).toFixed(0);
  try {
    { const p = await newPage(b, PHONE); await asIphone(p); await p.addInitScript({ content: METER });
      await startGame(p, { place: 'pub', mode: 'snd' }); await sleep(9000);      // (past the warm-up beats: uploads, shaders, releases)
      const r = await p.evaluate(() => ({ M: window.__glmem, mem: RS.renderer.info.memory, mode: RS.director.fullMode }));
      const at = `(peak ${MB(r.M.peak)}MB at "${r.M.peakAt}": textures ${MB(r.M.peakTex)}MB, buffers ${MB(r.M.peakBuf)}MB; three: ${JSON.stringify(r.mem)})`;
      console.log('  gpumem snd pub', at);
      C.ok(r.mode === 'snd', `not in Search & Destroy: ${r.mode}`);
      C.ok(r.M.peak > 50e6, `the meter saw nothing ${at}`);
      C.ok(r.M.peak <= B_ALL * 1e6, `S&D pub load's graphics memory peak is over ${B_ALL}MB ${at}`);
      C.ok(r.M.peakTex <= B_TEX * 1e6, `S&D pub load's textures are over ${B_TEX}MB ${at}`);
      C.ok(r.M.peakBuf <= B_BUF * 1e6, `S&D pub load's shapes are over ${B_BUF}MB ${at}`);
      C.ok(r.mem.textures <= 190 && r.mem.geometries <= 680, `too many textures / geometries on the chip ${at}`);
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      const thrown = await lostDraw(p);
      C.ok(!thrown, `a shader first used between the context going and its 'lost' event threw: ${thrown}`);
      await p.context().close(); }
    // the context lost in the middle of a load, then given back: the page starts itself again and gets into the game
    { const p = await newPage(b, PHONE); let loads = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) loads++; });
      await p.addInitScript(() => { if (sessionStorage.getItem('__lost')) return; sessionStorage.setItem('__lost', '1');
        const t = setInterval(() => { const r = window.RS && RS.renderer; if (!r || !/loading/.test(window.__crashStep || '')) return; clearInterval(t);
          const x = r.getContext().getExtension('WEBGL_lose_context'); window.__lostAt = window.__crashStep; x.loseContext(); setTimeout(() => x.restoreContext(), 1500); }, 50); });
      await p.goto('http://game.local/index.html?go=1&place=pub&mode=snd');
      const ok = await p.waitForFunction(() => sessionStorage.getItem('__lost') && window.RS && document.body.classList.contains('ready') && !window.__glLost && !window.__lostAt, null, { timeout: 240000, polling: 500 }).then(() => true, () => false);
      C.ok(ok, `after losing the graphics mid-load the game never came back (${loads} loads, ${await p.evaluate(() => window.__crashStep + ' lost:' + window.__glLost).catch(e => e.message)})`);
      C.ok(loads >= 2, `the page didn't start itself again after the graphics came back (${loads} loads)`);
      C.ok(!p.errors.length, `page errors around a lost context: ${p.errors.slice(0, 3).join(' | ')}`);
      await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
