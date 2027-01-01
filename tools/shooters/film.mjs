// FILMS OF THE SHOOTING GAMES (Search & Destroy and GUN GAME), frame by frame on a clock of our own, so a slow machine films
// them as smooth as a phone plays them. An upright phone, played the way a stranger plays: two thumbs, late, a bit off.
//   SCENE=play|out|top|one|aim|down|nade|end|shop|start   PLACE=pub|shop|garden   MODE=snd|gungame   SECS=5  SEED=7  OUT=/path/name
//   FPS=30  DSF=1  W=390 H=844  JPG=82  SKIP=0 (seconds let go by first)  ROOT=<another copy of the game> (a before)
//   SKY=golden|night|rain... (which sky: js/skyroll.js)
//   SPOT=x,z,x2,z2 (you there, facing that: the same place twice)  TOPTEAM=att|def
//   node tools/shooters/film.mjs    -> OUT.mp4 and OUT.json (what was counted on the way)
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process'; import { pathToFileURL, fileURLToPath } from 'url';
const E = process.env, HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = E.ROOT || path.resolve(HERE, '../..');
const G = await import(pathToFileURL(path.join(ROOT, 'tests/lib/game.mjs')).href);
const W = +(E.W || 390), H = +(E.H || 844), FPS = +(E.FPS || 30), SECS = +(E.SECS || 5), OUT = E.OUT || '/tmp/shooter', SCENE = E.SCENE || 'play';
const PAGE = fs.readFileSync(path.join(HERE, 'page.js'), 'utf8');
E.RS_SEED = E.SEED || '7';
const t0 = Date.now(), b = await G.launch(), p = await G.newPage(b, { width: W, height: H, mobile: !E.PC, dsf: +(E.DSF || 1) });
try {
  await G.startGame(p, { place: E.PLACE || 'pub', mode: E.MODE || 'snd', ...(E.SKY ? { extra: '&sky=' + E.SKY } : {}) });
  await p.evaluate(PAGE); await p.evaluate(([s, t, w, n]) => { if (s) window.SPOT = s.split(',').map(Number); if (t) window.TOPTEAM = t; window.WHO = w; if (n) window.GUNID = n; }, [E.SPOT || '', E.TOPTEAM || '', +(E.WHO || 0), E.GUNID || '']);
  await p.evaluate(() => S.ready()); await G.everybodyDrawn(p);
  const note = await p.evaluate(([s, skip]) => S.scene(s, skip), [SCENE, +(E.SKIP || 0)]);
  for (let t = 0; t < +(E.FROM || 0); t += 1 / 30) await p.evaluate((dt) => S.frame(dt), 1 / 30);      // (FROM=secs: played but not filmed)
  const t1 = Date.now(), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', E.CRF || '21', '-preset', 'veryfast', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', OUT + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(SECS * FPS); let i = 0; for (; i < n; i++) {
    await p.evaluate((dt) => S.frame(dt), 1 / FPS);
    const shot = await p.screenshot({ type: 'jpeg', quality: +(E.JPG || 82), scale: 'device' }); if (!ff.stdin.write(shot)) await new Promise(r => ff.stdin.once('drain', r));
    if (Date.now() - t0 > (+(E.MAX_S || 170)) * 1000) break; }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  const R = await p.evaluate(() => S.report()); fs.writeFileSync(OUT + '.json', JSON.stringify({ scene: SCENE, note, frames: i, ...R, errors: p.errors, crashes: p.crashes.map(c => c.m) }, null, 1));
  console.log(SCENE, `${i} frames, load ${((t1 - t0) / 1000).toFixed(0)}s, film ${((Date.now() - t1) / 1000).toFixed(0)}s`, JSON.stringify(note).slice(0, 200), JSON.stringify(R).slice(0, 900), p.errors.slice(0, 3).join(' | '));
} finally { await b.close(); }
