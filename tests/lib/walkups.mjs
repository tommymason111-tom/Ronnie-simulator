// The squad page on an upright phone with its people on a clock of our own (tests/walkups.test.mjs, tools/studio/walkups)
import fs from 'fs'; import { newPage, sleep } from './game.mjs';
export async function lockerPage(b, { nw = false, dsf = 1, fps = 60, calm = false } = {}) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true, dsf }); p.setDefaultTimeout(60000); if (calm) await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.addInitScript(([n, fps]) => { try { localStorage.setItem('rs_uname', 'big_ron_99'); sessionStorage.setItem('rs_newbody', n ? '1' : '0'); } catch (e) {} const real = requestAnimationFrame.bind(window); let held = null, t = 0;
    window.requestAnimationFrame = (f) => { if (window.__hold && String(f).includes('raf = on')) { held = f; return 1; } return real(f); }; window.__held = () => !!held;
    window.__free = () => { if (held) { const f = held; held = null; t = 0; real(f); } }; window.__step = (n) => { for (; n > 0; n--) { const f = held; held = null; t = t ? t + 1000 / fps : performance.now() + 50; f(t); } }; }, [nw, fps]);
  await p.goto('http://game.local/index.html'); await sleep(800); await p.evaluate(fs.readFileSync(new URL('./walkups.page.js', import.meta.url), 'utf8')); await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => window.LobbyUI && LobbyUI.state.pg === 'home'); await p.evaluate(() => LobbyUI.act.tab('squad')); return p;
}
// somebody picked, their model up, and their walk-up at its first picture, the clock held
export async function pick(p, who, yaw = 0) {
  await p.evaluate((w) => { window.__hold = false; __free(); if (LobbyUI.state.who !== w) LobbyUI.act.who(w); }, who); await p.waitForFunction((w) => { const T = LobbyUI.three(), m = T && T.men.get('lock'); return m && m.ch === w && T.ready('lock'); }, who); await p.evaluate(() => { window.__hold = true; }); await p.waitForFunction(() => __held());
  await p.evaluate(() => { const T = LobbyUI.three(), m = T.men.get('lock'); m.st.next = 1e9; m.sv = 0; m.rnd = null; if (m.em.active) m.em.stop(); m.c.cut = null; });
  // (the page is still getting something else ready on the chip now and then, and draws nobody meanwhile: till there's been half a second of nobody waiting)
  for (let i = 0, ok = 0; i < 400 && ok < 30; i++) { ok = await p.evaluate(([ok]) => { const c = LobbyUI.three().men.get('lock').c, t = c.t; WU.blind(1); __step(1); WU.blind(0); return c.t === t ? 0 : ok + 1; }, [ok]); if (!ok) await sleep(40); }
  for (let i = 0; i < 200; i++) { const d = await p.evaluate(([y, i]) => { const T = LobbyUI.three(), m = T.men.get('lock'); if (!i) T.walkup('lock'); __step(1); if (m.due || !m.em.active) return 0; m.em.t = 0; m.yaw = y; return m.em.dur; }, [yaw, i]); if (d) return d; await sleep(40); } return 0;
}
