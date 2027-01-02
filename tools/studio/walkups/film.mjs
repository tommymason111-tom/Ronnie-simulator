// THE WALK-UPS, FILMED FROM THE REAL SQUAD PAGE on an upright phone, on a clock of our own: node film.mjs <folder> <who,who...>
//   MODE=sheet (moments in rows: EVERY=4 pictures apart, one image each) | film (every picture of it, 780x1688, into <who>.mp4) ; NEW=1 the new bodies ; FROM= TO= seconds ; YAW= turned by a finger ; AFTER= seconds more once it's done
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), { launch, newPage, sleep } = await import(ROOT + '/tests/lib/game.mjs');
const [, , OUT, WHO] = process.argv, E = process.env, film = E.MODE === 'film', NEW = E.NEW === '1', every = film ? 1 : +(E.EVERY || 4), dsf = film ? 2 : +(E.DSF || 1); fs.mkdirSync(OUT, { recursive: true });
const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true, dsf }); p.setDefaultTimeout(150000);
p.on('console', (m) => { if (/lobby3d|walkup/.test(m.text())) console.log('  page:', m.text().slice(0, 300)); });
await p.addInitScript((n) => { try { localStorage.setItem('rs_uname', 'big_ron_99'); if (n) sessionStorage.setItem('rs_newbody', '1'); } catch (e) {} const real = requestAnimationFrame.bind(window); let held = null, t = 0;
  window.requestAnimationFrame = (f) => { if (window.__hold && String(f).includes('raf = on')) { held = f; return 1; } return real(f); }; window.__held = () => !!held;
  window.__free = () => { if (held) { const f = held; held = null; t = 0; real(f); } }; window.__step = (n) => { for (; n > 0; n--) { const f = held; held = null; t = t ? t + 1000 / 30 : performance.now() + 50; f(t); } }; }, NEW);
await p.goto('http://game.local/index.html'); await sleep(1000); await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => window.LobbyUI && LobbyUI.state.pg === 'home'); await p.evaluate(() => LobbyUI.act.tab('squad'));
// (MOVE=cool,macho: those turns instead of their own, one after another; SET='{"z":0.4}': anything else of theirs)
for (const who of WHO.split(',')) for (const mv of (E.MOVE || ' ').split(',')) { const on = async (n) => { for (let g = 0; n > 0 && g < 400; g++) { n = await p.evaluate((n) => { const c = LobbyUI.three().men.get('lock').c; while (n > 0) { const t = c.t; __step(1); if (c.t === t) break; n--; } return n; }, n); if (n) await sleep(40); } }, nm = who + (NEW ? '_new' : '') + (mv.trim() ? '_' + mv : ''); await p.evaluate(async ([w, mv, set]) => { const { ACTS } = await import('./js/walkups/acts.js'); Object.assign(ACTS[w] || {}, mv ? { move: mv } : {}, set); }, [who, mv.trim(), JSON.parse(E.SET || '{}')]);
  await p.evaluate((w) => { window.__hold = false; __free(); if (LobbyUI.state.who !== w) LobbyUI.act.who(w); }, who); await p.waitForFunction((w) => { const T = LobbyUI.three(), m = T && T.men.get('lock'); return m && m.ch === w && T.ready('lock'); }, who); await p.evaluate(() => { window.__hold = true; }); await p.waitForFunction(() => __held()); 
  // (the page is still getting something else ready on the chip now and then, and draws nobody meanwhile: till it's had its first picture)
  await p.evaluate(() => { const T = LobbyUI.three(), m = T.men.get('lock'); m.st.next = 1e9; m.sv = 0; m.rnd = null; if (m.em.active) m.em.stop(); m.c.cut = null; T.walkup('lock'); });
  let dur = 0; for (let i = 0; i < 300 && !dur; i++) { dur = await p.evaluate(([y]) => { const m = LobbyUI.three().men.get('lock'); __step(1); if (m.due || m.bad || !m.em.active) return 0; m.em.t = 0; m.yaw = y; return m.em.dur; }, [+(E.YAW || 0)]); if (!dur) await sleep(50); } if (!dur) { console.log(who, 'NO WALK-UP'); continue; }
  const dir = `${OUT}/${nm}`, a = Math.round((+E.FROM || 0) * 30), z = Math.round((+E.TO || dur + (+E.AFTER || 0.2)) * 30); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); if (a) await on(a);
  for (let i = a, k = 0; i <= z; i += every, k++) { await p.screenshot({ path: `${dir}/${String(k).padStart(4, '0')}.jpg`, type: 'jpeg', quality: film ? 92 : 85, ...(film ? {} : { clip: E.CLIP ? JSON.parse(E.CLIP) : { x: 95, y: 90, width: 200, height: 470 } }) }); await on(every); }
  const n = fs.readdirSync(dir).length, ff = (...x) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${dir}/%04d.jpg`, ...x]);
  if (film) ff('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', `${OUT}/${nm}.mp4`); else ff('-vf', `tile=${E.COLS || 9}x${Math.ceil(n / (E.COLS || 9))}`, '-frames:v', '1', '-q:v', '3', `${OUT}/${nm}.jpg`);
  console.log(nm, n, 'pictures', dur + 's', [...new Set(p.errors)].slice(0, 3).join(' | '));
}
await b.close();
