// ROCKET LEAGUE, filmed (docs/salad.md): the real page and the real game, upright phone, one picture at a time on a clock of its own, so a slow machine films it at full speed.
//   node tools/salad/film.mjs <out.mp4> <scene>[,<scene>...]      scenes: tools/salad/scenes.mjs. STRIP=out.png: a sheet of stills as well (EVERY= a picture every so many frames, 30)
//   TREE=<another checkout>: that one's game instead of this one's (a before and now). FPS=30, DPR=1.5, CRF=26, NOFILM=1: only the stills. SKY= LEVEL= N= ARENA= SEED= MODE= as the scene says
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { pathToFileURL, fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), TREE = path.resolve(process.env.TREE || path.join(HERE, '../..')), { launch, newPage, startGame } = await import(pathToFileURL(path.join(TREE, 'tests/lib/game.mjs')));
const { SCENES } = await import('./scenes.mjs'), E = process.env, [to, list] = process.argv.slice(2), FPS = +E.FPS || 30, dpr = +E.DPR || 1.5, W = +E.W || 390, H = +E.H || 844, t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
const b = await launch(), D = fs.mkdtempSync(path.join(os.tmpdir(), 'salad')); let n = 0, k_ = 0; const EV = +E.EVERY || 30;
try {
  for (const name of list.split(',')) {
    const S = SCENES[name]; if (!S) throw new Error('no scene ' + name); const p = await newPage(b, { width: W, height: H, mobile: W < 900, dsf: dpr });
    await p.addInitScript((o) => { try { localStorage.setItem('rs_salad', JSON.stringify({ id: o.id, ball: 1, o: { n: o.n, mins: 5, level: o.level, mode: o.mode, arena: o.arena } })); localStorage.setItem('rs_told', '1'); } catch (e) {} }, { id: E.WHO || S.id || 'tommy', n: +(E.N || S.n || 3), level: +(E.LEVEL ?? S.level ?? 1), mode: E.MODE || S.mode || 'normal', arena: E.ARENA || S.arena || 'salad' });
    await startGame(p, { place: 'bowl', mode: 'salad' }); await p.waitForFunction(() => RS.director.fives && RS.director.fives.state === 'garage' && RS.director.fives.drawn, null, { timeout: 90000, polling: 50 }); say(name, 'in');
    if (E.SKY) await p.evaluate((s) => history.replaceState(null, '', location.pathname + location.search + (location.search ? '&' : '?') + 'sky=' + s), E.SKY);
    // its own clock: what's waiting on a timer, what's read off the clock and everything css is moving all go on a picture at a time
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); }); await p.clock.install(); await p.evaluate(() => { window.__css = (ms) => { for (const a of document.getAnimations()) { if (a.__t === undefined) { a.__t = 0; try { a.pause(); } catch (e) {} } a.__t += ms; try { const end = a.effect.getComputedTiming().endTime; if (a.__t >= end) a.finish(); else a.currentTime = a.__t; } catch (e) {} } }; });
    const F = { p, say, seed: +(E.SEED || S.seed || 7), shot: async () => { const i = n++; if (E.NOFILM && i % EV) return; if (E.NOFILM) await p.evaluate(() => { const f = RS.director.fives; if (!f.still) RS.renderer.render(RS.scene, f.viewCam()); }); await p.screenshot({ path: path.join(D, String(E.NOFILM ? k_++ : i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93, timeout: 60000 }); },
      // one picture on. (f: run in the page first)
      tick: async (f, a) => { if (f) await p.evaluate(f, a); await p.clock.runFor(Math.round(1000 / FPS)); await p.evaluate(([dt, draw]) => { const f = RS.director.fives; f.update(dt / 2); f.update(dt / 2); const B = window.__bowl; if (B) B.bowl.update(dt); if (!f.still && draw) RS.renderer.render(RS.scene, f.viewCam()); __css(dt * 1000); }, [1 / FPS, !E.NOFILM && !F.quiet]); },
      roll: async (secs, f, a) => { for (let i = 0; i < secs * FPS; i++) { await F.tick(f, a); await F.shot(); } },
      go: async (secs, f, a) => { F.quiet = true; for (let i = 0; i < secs * FPS; i++) await F.tick(f, a); F.quiet = false; } };
    await p.evaluate(async () => { window.__bowl = await import('./js/levels/bowl.js'); window.__bots = await import('./js/salad/bots.js'); }); await p.clock.pauseAt(new Date(Date.now() + 1000)).catch(() => {});
    await S.run(F); say(name, 'done,', n, 'pictures'); if (p.errors.length) say('errors:', p.errors.slice(0, 3).join(' | ').slice(0, 900)); await p.context().close();
  }
} finally { await b.close(); }
const q = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]); fs.mkdirSync(path.dirname(path.resolve(to)), { recursive: true });
if (!E.NOFILM) { q('-framerate', String(FPS), '-i', path.join(D, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', E.CRF || '26', '-pix_fmt', 'yuv420p', '-vf', `scale=${E.WIDE || 540}:-2`, '-movflags', '+faststart', to); say(to, (fs.statSync(to).size / 1e6).toFixed(2), 'MB,', (n / FPS).toFixed(1), 's'); }
if (E.STRIP) { const ev = E.NOFILM ? 1 : EV, k = E.NOFILM ? k_ : Math.ceil(n / ev), c = Math.min(k, +E.COLS || 6); q('-framerate', String(FPS), '-i', path.join(D, '%05d.jpg'), '-vf', `select='not(mod(n\\,${ev}))',scale=${E.EACH || 300}:-2,tile=${c}x${Math.ceil(k / c)}`, '-frames:v', '1', E.STRIP); say(E.STRIP); }
if (E.KEEP) { fs.mkdirSync(E.KEEP, { recursive: true }); for (const f of fs.readdirSync(D)) fs.copyFileSync(path.join(D, f), path.join(E.KEEP, f)); } fs.rmSync(D, { recursive: true });
