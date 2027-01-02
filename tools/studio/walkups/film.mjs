// THE WALK-UPS, FILMED FROM THE REAL SQUAD PAGE on an upright phone, on a clock of our own: node film.mjs <folder> <who,who...>
//   MODE=sheet (moments in rows: EVERY=4 pictures apart, one image each) | film (every picture of it, 780x1688, into <who>.mp4, and eight moments of it in a row, <who>.jpg) ; OLD=1 the bodies before the new ones; FROM= TO= seconds ; YAW= turned by a finger (radians) ; AFTER= seconds more once it's done
//   MOVE=cool,macho: those turns instead of their own, one after another; SET='{"z":0.4}': anything else of theirs; CLIP='{"x":..}', COLS=, DSF=: a sheet's
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), { launch, sleep } = await import(ROOT + '/tests/lib/game.mjs'), { lockerPage, pick } = await import(ROOT + '/tests/lib/walkups.mjs');
const [, , OUT, WHO] = process.argv, E = process.env, film = E.MODE === 'film', NEW = E.OLD !== '1', every = film ? 1 : +(E.EVERY || 4), dsf = film ? 2 : +(E.DSF || 1); fs.mkdirSync(OUT, { recursive: true });
const b = await launch(), p = await lockerPage(b, { nw: NEW, dsf, fps: 30 }); p.on('console', (m) => { if (/lobby3d|walkup/.test(m.text())) console.log('  page:', m.text().slice(0, 300)); });
// (n pictures on: only the last of them drawn. The page is still getting something ready on the chip now and then and draws nobody meanwhile: waited for)
const on = async (n) => { for (let g = 0; n > 0 && g < 400; g++) { n = await p.evaluate((n) => { const c = LobbyUI.three().men.get('lock').c; while (n > 0) { const t = c.t; WU.blind(n > 1); __step(1); WU.blind(0); if (c.t === t) break; n--; } return n; }, n); if (n) await sleep(40); } };
for (const who of WHO.split(',')) for (const mv of (E.MOVE || ' ').split(',')) { const nm = who + (NEW ? '' : '_old') + (mv.trim() ? '_' + mv : ''); await p.evaluate(async ([w, mv, set]) => { const { ACTS } = await import('./js/walkups/acts.js'); Object.assign(ACTS[w] || {}, mv ? { move: mv } : {}, set); }, [who, mv.trim(), JSON.parse(E.SET || '{}')]);
  const dur = await pick(p, who, +(E.YAW || 0)); if (!dur) { console.log(who, 'NO WALK-UP'); continue; }
  const dir = `${OUT}/${nm}`, a = Math.round((+E.FROM || 0) * 30), z = Math.round((+E.TO || dur + (+E.AFTER || 0.2)) * 30); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); if (a) await on(a);
  for (let i = a, k = 0; i <= z; i += every, k++) { await p.screenshot({ path: `${dir}/${String(k).padStart(4, '0')}.jpg`, type: 'jpeg', quality: film ? 92 : 85, ...(film ? {} : { clip: E.CLIP ? JSON.parse(E.CLIP) : { x: 95, y: 90, width: 200, height: 470 } }) }); await on(every); }
  const n = fs.readdirSync(dir).length, ff = (...x) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${dir}/%04d.jpg`, ...x]);
  if (film) { ff('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', `${OUT}/${nm}.mp4`); ff('-vf', `select='not(mod(n-3\\,${Math.floor((n - 4) / 7.01)}))*gte(n\\,3)',crop=iw:iw*1.42:0:ih*0.08,scale=300:-2,tile=8x1`, '-frames:v', '1', '-q:v', '3', `${OUT}/${nm}.jpg`); } else ff('-vf', `tile=${E.COLS || 9}x${Math.ceil(n / (E.COLS || 9))}`, '-frames:v', '1', '-q:v', '3', `${OUT}/${nm}.jpg`);
  console.log(nm, n, 'pictures', dur + 's', [...new Set(p.errors)].slice(0, 3).join(' | '));
}
await b.close();
