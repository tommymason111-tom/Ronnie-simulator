// IN EVERY GAME (the owner's picks of 2026-12-29, docs/wiki/requests-2026-12-29-menus.md, section 4): the words that open a
// game (js/band.js), the round NEXT ATTACK clock (js/attackfx.js drawClock), the pause menu with the map going round behind
// it (js/main.js pauseView), no TIME OF DAY in it, and the receipt on the page (js/awards.js planReceipt).
//   words   the band opens and shuts (its picture moved, faded and clipped only, so it can't hold a phone up), says what it
//           should, and is gone after; words over it that come while it's open don't open it again
//   clock   the time in the ring, the ring's angle, red near the end; at the top in the middle, on nothing, at every size
//   pause   every button on the screen and pressable at every size; what's behind isn't your own view, and nothing of the
//           game's has moved when you come back (where you are, the camera, the clock, everybody, their bodies)
//   day     an old saved midnight does nothing: the day goes by from the morning
//   end     the receipt between the corner's buttons and PLAY AGAIN at every size, nothing on it, none of it off it
// PARTS=words,clock,pause,day,end  SHOTS=dir
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const PARTS = (process.env.PARTS || 'words,clock,pause,day,end').split(','), SHOTS = process.env.SHOTS || '', BTN = fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8');
const SIZES = [[390, 844], [320, 568], [430, 932], [844, 390], [820, 1180], [1280, 720]];
const size = async (p, [w, h]) => { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { dispatchEvent(new Event('resize')); }); await sleep(700); await p.evaluate(() => window.__layoutHud && window.__layoutHud()); await sleep(250); };
const shot = async (p, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/ingame_${n}.png` }).catch(() => {}); } };

export default async function () {
  const C = checker('ingame'), b = await launch();
  try {
    if (PARTS.some(x => x !== 'day')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'everyone', extra: '&q=low' }); await p.addScriptTag({ content: BTN });
      if (PARTS.includes('words')) {
        const r = await p.evaluate(async () => {
          const O = RS.opening, bad = [], seen = []; O.cut(); const fr = () => new Promise(f => setTimeout(f, 16)); RS.renderer.setAnimationLoop(null);
          const run = async (s) => { for (let t = 0; t < s; t += 1 / 30) { RS.sim(1 / 30, 1 / 30); await fr(); } };
          RS.director.g.showBanner('THE WHOLE SQUAD', 'EAT EVERYTHING', { l: 'Everyone’s here to stop you eating' }); await run(0.2); const e = O.el, st = () => ['in', 'out', 'swap'].filter(c => e.classList.contains(c)).join('+') || 'none';
          seen.push(st()); const words = e.innerText.replace(/\s+/g, ' ').trim();
          const props = new Set(); const look = () => { for (const a of e.getAnimations({ subtree: true })) for (const k of a.effect.getKeyframes()) for (const q in k) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(q)) props.add(q); }; look();
          await run(0.6); RS.showBanner('SECOND ONE', 'MORE WORDS'); await run(0.1); seen.push(st()); const w2 = e.innerText.replace(/\s+/g, ' ').trim(); look();
          let out = 0, t = 0; for (; t < 6 && O.on; t += 0.1) { await run(0.1); if (e.classList.contains('out')) { out++; look(); } }
          return { seen, words, w2, props: [...props], out, t: +t.toFixed(1), gone: getComputedStyle(e).display === 'none' };
        });
        console.log('  words: ' + JSON.stringify(r));
        C.ok(/THE WHOLE SQUAD Everyone’s here to stop you eating/i.test(r.words), `the opening words say "${r.words}"`); C.ok(/SECOND ONE More words/i.test(r.w2) && /swap/.test(r.seen[1]) && !/^in$/.test(r.seen[1]), `new words while it's open should only change the words: ${r.seen[1]} "${r.w2}"`);
        C.ok(r.seen[0] === 'in' && r.out > 0 && r.gone && r.t < 4.5, `the band should open, shut again and go: ${JSON.stringify(r)}`);
        C.ok(r.props.length > 1 && r.props.every(q => ['transform', 'opacity', 'clipPath', 'scale', 'translate'].includes(q)), `the band moves more than its transform, opacity and clip: ${r.props.join(', ')}`);
        await p.evaluate(() => { RS.director.g.showBanner('THE WHOLE SQUAD', 'x', { l: 'Everyone’s here to stop you eating' }); }); await p.evaluate(() => { for (let i = 0; i < 30; i++) RS.sim(1 / 30, 1 / 30); }); await sleep(600); await shot(p, 'words'); await p.evaluate(() => RS.opening.cut());
      }
      if (PARTS.includes('clock')) {
        const r = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const fx = RS.attackFx, o = {}, el = () => fx.cdEl, ang = () => [...el().querySelectorAll('.nh > i')].map(i => parseFloat((/rotate\(([\d.]+)/.exec(i.style.transform) || [])[1])), of = () => [el().querySelector('b')?.textContent, el().querySelector('span')?.textContent, el().classList.contains('hot'), ...(el().querySelector('.nh') ? ang() : [])];
          fx.setCountdown(null); fx.setCountdown('NEXT ATTACK IN 20'); o.full = of(); fx.setCountdown('NEXT ATTACK IN 11'); o.half = of(); fx.setCountdown('NEXT ATTACK IN 2'); o.late = of(); fx.setCountdown('ATTACK IN PROGRESS!'); o.now = of(); fx.setCountdown('NEXT ATTACK IN 75'); o.again = of(); fx.setCountdown('\uE062 IAN GAVE UP'); o.words = [el().className, el().textContent.trim()]; fx.setCountdown('NEXT ATTACK IN 12'); return o; });
        console.log('  clock: ' + JSON.stringify(r)); C.ok(r.full[0] === '0:20' && r.full[1] === 'next attack' && !r.full[2], `20 seconds to go: ${r.full}`); C.ok(r.half[3] === 180 && r.half[4] === 0, `half way, the ring's half gone: ${r.half}`); C.ok(r.late[2] && r.late[4] > 120, `two seconds to go: red, nearly run down: ${r.late}`);
        C.ok(r.now[0] === 'NOW' && r.now[2], `an attack on: ${r.now}`); C.ok(r.again[0] === '1:15' && r.again[3] < 10, `the next count starts full: ${r.again}`); C.ok(/strip/.test(r.words[0]) && /IAN GAVE UP/.test(r.words[1]), `words with nothing to count: ${r.words}`);
        for (const s of SIZES) { await size(p, s); const at = await p.evaluate(() => { RS.attackFx.setCountdown('NEXT ATTACK IN 12'); RS.director.nextAttackT = 11.9; for (let i = 0; i < 3; i++) { RS.sim(1 / 30, 1 / 30); window.__layoutHud(); } const q = RS.attackFx.cdEl.getBoundingClientRect(), hits = []; for (const id of ['menu-btn', 'tl-hud', 'mp-chip', 'chat-log', 'hint', 'touch']) { const e = document.getElementById(id); for (const x of e ? (id === 'touch' ? [...e.querySelectorAll('button')] : [e]) : []) { const r = x.getBoundingClientRect(); if (r.width > 2 && getComputedStyle(x).visibility !== 'hidden' && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) hits.push(id); } }
            const m = RS.notes().find(n => n.k === 'eat meter'); if (m && m.x0 < q.right && m.x1 > q.left && m.y0 < q.bottom && m.y1 > q.top) hits.push('eat meter'); return { mid: Math.round((q.left + q.right) / 2 - innerWidth / 2), top: Math.round(q.top), w: Math.round(q.width), hits }; });
          C.ok(Math.abs(at.mid) <= 2 && at.top < 60 && at.w >= 70 && !at.hits.length, `${s.join('x')}: the clock isn't clear at the top in the middle: ${JSON.stringify(at)}`); await shot(p, `clock_${s[0]}`); }
        await size(p, SIZES[0]);
      }
      if (PARTS.includes('pause')) {
        const snap = () => p.evaluate(() => { const v = (q) => [q.x, q.y, q.z].map(n => +n.toFixed(4)).join(), P = RS.player, D = RS.director, cam = P.camera; cam.updateMatrixWorld(); return { me: v(P.rig.position), cam: cam.matrixWorld.elements.map(n => n.toFixed(3)).join(), fov: cam.fov, rig: P.rig.visible, t: D.timeLeft, next: +D.nextAttackT.toFixed(3), cast: RS.cast.map(c => c.id + v(c.pos)).join(' '), bodies: D.g.physics ? D.g.physics.world.bodies.reduce((a, q) => a + q.position.x + q.position.y + q.position.z, 0).toFixed(3) : '', bub: getComputedStyle(document.getElementById('rs-bubbles') || document.body).visibility }; });
        await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.1, 1 / 30); document.getElementById('menu-btn').click(); }); const was = await snap();
        const yaw = await p.evaluate(async () => { const F = window.RS.frame || null, y0 = RS.menuCam.rotation.y, p0 = RS.menuCam.position.toArray(); RS.renderer.setAnimationLoop(RS.loop || null); return { y0, p0, loop: !!(RS.loop || F) }; });
        if (!yaw.loop) C.ok(false, 'the test can\'t start the game\'s own frames again (RS.loop)');
        await sleep(3500); const r = await p.evaluate(() => { const cam = RS.player.camera, V = RS.THREE.Vector3; return { on: document.getElementById('pause').classList.contains('on'), tour: document.body.classList.contains('pause-tour'), yaw: RS.menuCam.rotation.y, near: RS.menuCam.position.distanceTo(cam.getWorldPosition(new V())), where: document.getElementById('pause-where').textContent, rig: RS.player.rig.visible }; });
        console.log('  pause: ' + JSON.stringify({ ...r, y0: yaw.y0 })); C.ok(r.on && r.tour && !r.rig && Math.abs(r.yaw - yaw.y0) > 0.004, `the map isn't going round behind the pause menu: ${JSON.stringify(r)}`); C.ok(/^The Whole Squad, .+, \d+:\d\d in$/.test(r.where), `the line under PAUSED: "${r.where}"`);
        for (const s of SIZES) { await size(p, s); const bad = await p.evaluate(() => window.__btnCheck('#pause')); for (const x of bad) C.ok(false, `${s.join('x')} pause: ${x.what} ${x.why}`);
          const need = await p.evaluate(() => ({ ids: ['pause-restart', 'pause-mode', 'pause-settings', 'pause-quit', 'pause-resume'].filter(i => { const e = document.getElementById(i), q = e && e.getBoundingClientRect(); return !q || q.width < 40 || q.height < 40; }), again: [...document.querySelectorAll('#pause button')].filter(e => e.offsetParent && /RESTART|START AGAIN/i.test(e.textContent)).length, scroll: (() => { const m = document.querySelector('#pause .pmain'); return m.scrollHeight - m.clientHeight; })() }));
          C.ok(!need.ids.length && need.again === 1 && need.scroll <= 1, `${s.join('x')} pause: ${JSON.stringify(need)}`); await shot(p, `pause_${s[0]}`);
          await p.evaluate(() => document.getElementById('pause-settings').click()); await sleep(400); const sb = await p.evaluate(() => window.__btnCheck('#pause-setbox')); for (const x of sb) C.ok(false, `${s.join('x')} settings: ${x.what} ${x.why}`); await shot(p, `settings_${s[0]}`); C.ok(await p.evaluate(() => !document.querySelector('#pause-wx, #pause-wxbox, #pause-restart2')), 'TIME OF DAY or a second RESTART is still in there');
          await p.evaluate(() => document.getElementById('pause-set-back').click()); await sleep(200); }
        // (its switches and values work: SOUND off and on, QUALITY says what it's on)
        const set = await p.evaluate(() => { const g = (i) => document.getElementById(i), q = g('pause-quality'), v = () => q.querySelector('.set-val').textContent, s = g('pause-sound'), o = [v()]; q.click(); o.push(v(), window.__quality.state.choice || localStorage.getItem('rs_quality')); s.click(); o.push(s.getAttribute('aria-checked')); s.click(); o.push(s.getAttribute('aria-checked')); return o; });
        C.ok(set[0] && set[1] && set[0] !== set[1] && !/QUALITY/.test(set[1]) && set[3] !== set[4], `the settings' rows: ${JSON.stringify(set)}`);
        await size(p, SIZES[0]); await p.evaluate(() => { RS.renderer.setAnimationLoop(null); document.getElementById('pause-settings').click(); document.getElementById('pause-set-go').click(); }); const now = await snap(); C.ok(await p.evaluate(() => !document.getElementById('pause').classList.contains('on') && !document.body.classList.contains('pause-tour')), 'BACK TO IT didn\'t go back to the game');
        for (const k in was) C.ok(k === 'bub' ? now[k] === 'visible' : was[k] === now[k], `paused and back, ${k} isn't as it was: ${String(was[k]).slice(0, 120)} -> ${String(now[k]).slice(0, 120)}`);
      }
      if (PARTS.includes('end')) {
        await p.evaluate(() => { RS.director.stats.bulk = 4120; RS.director.end(); RS.renderer.setAnimationLoop(RS.loop || null); }); await sleep(5000);
        for (const s of SIZES) { await size(p, s); await sleep(900); const r = await p.evaluate(() => { const c = document.querySelector('#rs-rcpt.on canvas'), q = c && c.getBoundingClientRect(), box = (i) => { const e = document.getElementById(i), r = e && e.getClientRects().length ? e.getBoundingClientRect() : null; return r && r.width > 2 ? r : null; }; if (!q || q.width < 10) return { up: false };
            return { up: true, at: [q.left, q.top, q.right, q.bottom].map(Math.round), in: q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, on: ['over-again', 'over-leave', 'menu-btn'].filter(i => { const r = box(i); return !r || (r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top); }), shape: Math.abs(q.width / q.height - c.width / c.height) }; });
          C.ok(r.up && r.in && !r.on.length && r.shape < 0.02, `${s.join('x')}: the receipt: ${JSON.stringify(r)}`); await shot(p, `receipt_${s[0]}`); }
      }
      C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close();
    }
    if (PARTS.includes('day')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { try { localStorage.setItem('rs_wx', JSON.stringify({ w: 'auto', t: 'midnight' })); } catch (e) {} });
      await startGame(p, { place: 'pub', mode: 'roam', extra: '&q=low' }); const r = await p.evaluate(() => ({ t: window.__weather.state.time, tod: window.__weather.tod, saved: localStorage.getItem('rs_wx') })); console.log('  day: ' + JSON.stringify(r));
      C.ok(r.t === 'cycle' && r.tod > 0.3 && r.tod < 0.6 && !r.saved, `somebody's old saved midnight should do nothing now: ${JSON.stringify(r)}`); await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
