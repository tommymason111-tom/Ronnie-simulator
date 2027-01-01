// THE FILM, one emote a run: node film.mjs <folder> <out folder> <emote[,emote...]>  ->  <out folder>/<emote>.mp4 (make.sh runs them all and joins them)
//   and with `poses`: the pictures for the sheet instead  ->  <out folder>/poses/NN.jpg
// Frames go straight to ffmpeg, so nothing's left on the disk. SHOTS: from when to when (seconds; the emote starts at 0), where the camera is (degrees round him, how far, how high it looks), its name at the top.
import fs from 'fs'; import { spawn } from 'child_process'; import { emoteRoom } from './room.mjs';
const [dir, out, ids] = process.argv.slice(2), id = ids, W = +(process.env.W || 1080), H = +(process.env.H || 1440), FPS = 30, DEG = Math.PI / 180; fs.mkdirSync(out, { recursive: true });
export const NAME = { finger: 'MIDDLE FINGER', griddy: 'THE GRIDDY', sixseven: 'SIX SEVEN', backflip: 'BACKFLIP', ball: 'MY BALL', older: 'ONE DAY OLDER', help: 'JUST TRYING TO HELP', broccoli: 'EAT YOUR GREENS' };
const V = (deg, D = 5.1, at = .98, fov = 27, x = 0) => ({ cam: [Math.sin(deg * DEG) * D + x, at + .12, Math.cos(deg * DEG) * D], at: [x, at, 0], fov });
export const SHOTS = {
  finger: [[-.4, 4.1, V(14)]],
  griddy: [[-.4, 3.0, V(-14)], [3.0, 4.75, V(-38, 4.6)], [4.75, 6.9, V(-14)]],
  sixseven: [[-.4, 4.4, V(14)]],
  backflip: [[-.5, 3.0, V(20, 5.9, 1.16)], [-.1, 2.9, V(82, 5.9, 1.16)]],
  ball: [[-.4, 6.2, V(18, 5.7, 1.07)]],
  older: [[-.4, 4.4, V(14)]],
  help: [[-.4, 4.8, V(12)]],
  broccoli: [[-.4, 2.6, V(16)], [2.6, 5.0, V(42)]],
  siu: [[-.4, 4.6, V(14, 6.4, 1.18)]], tall: [[-.4, 6.2, V(14, 7.7, 1.27)]], palace: [[-.4, 6.6, V(14, 6.9, 1.22)]],
  worm: [[-.4, 11.0, V(14, 7.6, .92, 27, .28)]], knee: [[-.4, 7.4, V(14, 6.5, 1.0)]], reds: [[-.4, 5.4, V(14, 8.3, 1.16, 27, -.08)]] };      // (a jump with his arms up, 2.5 m of him, a flag over his head: clear of the title)
// (SET=four: the four everyone has, one shot each and shorter, for several people side by side: four.sh)
if (process.env.SET === 'four') Object.assign(SHOTS, { finger: [[-.3, 4.3, V(12, 4.9, .95)]], griddy: [[-.4, 4.6, V(-16, 5.3, .93)]], sixseven: [[-.4, 4.2, V(10, 4.9, .95)]], backflip: [[-.3, 3.1, V(72, 6.3, 1.16)]] });
// the sheet: each one's best moment, then a plain pose or two
export const POSES = [['finger', 1.9, V(12, 4.4, .87)], ['griddy', 3.6, V(-34, 4.55, .85)], ['sixseven', 1.6, V(14, 4.4, .87)], ['backflip', .8, V(66, 5.1, 1.1)], ['ball', 2.48, V(14, 4.6, .93)], ['older', 3.63, V(14, 4.4, .87)], ['help', 1.8, V(8, 4.55, .92)], ['broccoli', 2.9, V(28, 4.4, .87)]];
if (process.argv[1].endsWith('film.mjs')) {
  const { b, p, save } = await emoteRoom(dir, { W, H });
  if (id === 'poses') { fs.mkdirSync(out + '/poses', { recursive: true }); let n = 0; for (const [e, t, v] of POSES) { await p.evaluate(async (e) => { await EM.wear(e === 'ball'); EM.still(90); EM.start(e); }, e); await p.evaluate(([e, t]) => EM.to(e, t), [e, t]); save(`${out}/poses/${String(n++).padStart(2, '0')}.jpg`, await p.evaluate(([v, W, H, n]) => EM.card({ ...v, says: false, nameY: .955 }, W, H, n, .93, 1.7), [v, W, H, NAME[e]])); }
    for (const [k, name] of [['stand', 'STANDING'], ['hips', 'HANDS ON HIPS']]) { await p.evaluate(async (k) => { await EM.wear(false); EM.pose(k); }, k); save(`${out}/poses/${String(n++).padStart(2, '0')}.jpg`, await p.evaluate(([v, W, H, n]) => EM.card({ ...v, says: false, nameY: .955 }, W, H, n, .93, 1.7), [V(16, 4.4, .87), W, H, name])); } }
  else for (const id of ids.split(',')) {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), `${out}/${id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise(q => ff.on('close', q)); let n = 0; const t0 = Date.now(); await p.evaluate((id) => EM.wear(id === 'ball'), id); let last = 9;
    const info = await p.evaluate(async (id) => (await import('./js/emotes.js')).emoteInfo(id), id), far = 4.9 * (info.cam || 1.08);      // (one with no shot of its own: from the front, a touch round, as far off as the game's own camera goes for it)
    for (const [a, z, v] of SHOTS[id] || [[-.4, info.dur + .4, V(+(process.env.VIEW || 14), far, .95 + (far - 4.9) * .06)]]) { if (a < last - .01) await p.evaluate(([id, a]) => { EM.still(150); if (a < 0) { EM.t = a; EM.said.length = 0; EM.wait = id; } else EM.start(id); }, [id, a]); last = z;
      for (let i = Math.round(a * FPS); i < Math.round(z * FPS); i++) { const u = await p.evaluate(([id, t, v, W, H, name]) => { EM.roll(id, t); return EM.card(v, W, H, name); }, [id, (i + 1) / FPS, v, W, H, process.env.SET === 'four' ? '' : NAME[id] || info.name]); if (!ff.stdin.write(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'))) await new Promise(q => ff.stdin.once('drain', q)); n++; } }
    ff.stdin.end(); await done; console.log(id, n, 'pictures', ((Date.now() - t0) / n).toFixed(0), 'ms each'); }
  console.log((p.errors || []).slice(0, 5).join(' | ')); await b.close(); process.exit(0); }
