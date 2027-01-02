// EVERY ATTACK'S SCENE HAS THE SCREEN TO ITSELF, AND ITS WORDS FIT (js/attackscene.js; the owner, 2026-12-03: Dylan's and
// Connor's words were cramped, overlapping and off the bottom of a phone, under the THROW / EAT buttons). Each attack with
// a scene is set off the way the dev panel does it, on a phone held upright (then on its side and on a computer), as in a
// room (PAUSE, CHAT and MIC up). While it plays: only PAUSE, CHAT and MIC are on the screen; nothing pops up over it;
// every line of words is inside the screen, below PAUSE / CHAT / MIC, clear of the other words and big enough to read;
// and there's one short line of them (two at most), up top: none in the bottom half (2026-12-03: "not so much text").
// After it, the screen is as it was. SIZES=390x844 (default: all three) KEYS=oasis,jig SHOTS=<dir> (frames, for a sheet)
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const WHO = { tackle: 'noah', beer: 'aidan', dating: 'harry', pepsi: 'ethan', jig: 'connor', siu: 'lewis', rod: 'ian', diet: 'chloe', knee: 'aidanw', flash: 'oliver', oasis: 'dylan', nutmeg: 'alfie', turkey: 'ben', worm: 'joe' };
const SIZES = (process.env.SIZES || '390x844,844x390,1280x720').split(',').map(s => s.split('x').map(Number));
const KEYS = process.env.KEYS ? process.env.KEYS.split(',') : Object.keys(WHO);
const SHOTS = process.env.SHOTS || '';

// do two lines' boxes (each four corners, turned as they're drawn) overlap by more than a sliver? (separating axes)
function overlap(A, B) {
  const quad = (q) => [q[0], q[1], q[3], q[2]];      // (corners in order round the box)
  const a = quad(A), b = quad(B);
  for (const P of [a, b]) for (let i = 0; i < 4; i++) {
    const p1 = P[i], p2 = P[(i + 1) % 4], nx = p2[1] - p1[1], ny = p1[0] - p2[0], l = Math.hypot(nx, ny) || 1;
    const pr = (Q) => Q.map(p => (p[0] * nx + p[1] * ny) / l), ra = pr(a), rb = pr(b);
    if (Math.min(Math.max(...ra), Math.max(...rb)) - Math.max(Math.min(...ra), Math.min(...rb)) < 3) return false; }
  return true;
}

export default async function () {
  const C = checker('attackscene'), b = await launch();
  try {
    for (const [w, h] of SIZES) {
      const p = await newPage(b, { width: w, height: h, mobile: w < 900 });
      await startGame(p, { place: 'pub', mode: 'everyone' });
      await p.click('#play-flat').catch(() => {});
      await p.evaluate(() => {
        RS.renderer.setAnimationLoop(null); RS.sim(1, 1 / 30);
        const n = RS.net; n.send = () => {}; n.update = () => {}; n.ws = { readyState: 1, send() {}, close() {} };      // (as in a room: CHAT and MIC up in the corner too)
        RS.sim(0.2, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); RS.sim(1 / 30, 1 / 30);
        const KEEP = ['menu-btn', 'chat-btn', 'vc-bar', 'ink-film'];
        window.__shown = (talk = true) => { const out = [];      // (not talk: not what comes and goes by itself either: speech, the big words, EAT and THROW gone faint with no food near)
          for (const e of document.querySelectorAll('body *')) { if (e.closest('#' + KEEP.join(',#') + ',.atk-scene-cv') || (!talk && e.closest('#ron-cap,#atk-arrow,#rs-bubbles,#rs-words,.tbtn.off'))) continue; const cs = getComputedStyle(e); if (cs.visibility !== 'visible' || cs.display === 'none' || +cs.opacity < 0.05) continue;
            let o = e, hid = false; for (; o; o = o.parentElement) { const c2 = getComputedStyle(o); if (c2.display === 'none' || +c2.opacity < 0.05) { hid = true; break; } } if (hid) continue;
            const q = e.getBoundingClientRect(); if (q.width < 3 || q.height < 3 || q.right < 0 || q.bottom < 0 || q.left > innerWidth || q.top > innerHeight) continue;
            if (e.tagName === 'CANVAS' && e.parentElement && e.parentElement.id === 'app' && !e.classList.contains('eatmeter')) continue;      // (the game itself)
            if (e.children.length && [...e.children].some(c => c.getBoundingClientRect().width > 2)) continue;
            out.push((e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')); }
          return out.sort(); };
        window.__rect = (id) => { const e = document.getElementById(id); if (!e) return null; const q = e.getBoundingClientRect(); return q.width > 2 ? [q.left, q.top, q.right, q.bottom] : null; };
      });
      const tag = `${w}x${h}`;
      for (const key of KEYS) {
        // set it off as the dev panel does, and wait for its scene
        const r0 = await p.evaluate(async ({ key, who }) => {
          const D = RS.director, fx = D.g.fx, P = RS.player, c = RS.cast.find(x => x.id === who);
          if (!c) return { missing: true };
          const nap = (ms) => new Promise(r => setTimeout(r, ms));
          window.__run = async (sec) => { for (let u = 0; u < sec; u += 0.25) { RS.sim(Math.min(0.25, sec - u), 1 / 30); await nap(25); } };      // (game time, with the real clock let through: some attacks start their scene from a setTimeout)
          await nap(1500); fx.endCutscene();      // (the last one's leftovers, all done)
          for (const o of RS.cast) if (o.state === 'act') o.state = 'idle';
          fx.endCutscene(); fx.hideCard(); P.clearEffects && P.clearEffects(); D.pending = null;
          RS.sim(2, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); RS.sim(1 / 30, 1 / 30); await new Promise(r => setTimeout(r, 900));
          const before = window.__shown(false);
          D.launch({ c, attack: { key } });
          let t = 0; while (!fx.inScene && t < 40) { RS.sim(0.1, 1 / 30); t += 0.1; await nap(10); }
          return { before, on: fx.inScene, dur: fx.cut && fx.cut.dur };
        }, { key, who: WHO[key] });
        if (r0.missing) { C.ok(false, `${tag} ${key}: ${WHO[key]} isn't in the game`); continue; }
        C.ok(r0.on, `${tag} ${key}: its scene never started`); if (!r0.on) continue;
        // during it: a few moments through
        const bad = [];
        for (const f of key === 'worm' ? [0.05, 0.12, 0.35, 0.45, 0.6, 0.7, 0.85, 0.93] : [0.12, 0.35, 0.6, 0.85]) {      // (Joe's: his words and the scores change all the way through)
          const r = await p.evaluate(async ({ f, ft }) => {
            const fx = RS.director.g.fx; if (!fx.cut) return { gone: true };
            await window.__run(Math.max(0, f * fx.cut.dur - fx.cut.t));
            RS.renderer.render(RS.scene, RS.player.camera);      // (the game's own picture now, for the shots: RS.sim doesn't draw it)
            if (f > 0.5 && !ft.done) { RS.director.g.showBanner('TEST BANNER', 'WAITS'); }
            const keep = ['menu-btn', 'chat-btn', 'vc-bar'].map(window.__rect).filter(Boolean), band = Math.max(...keep.map(k => k[3]));
            const texts = (window.__atkTexts ? window.__atkTexts() : []).filter(x => x.a > 0.3);
            return { texts, band, keep: keep.length, shown: window.__shown(), notes: RS.notes().filter(n => n.k === 'banner' || /^speech/.test(n.k) || n.k === 'attack card').map(n => n.k).concat(RS.cast.concat(RS.player ? [RS.player] : []).filter(c => c && c.bubble && c.bubble.visible).map(c => 'bubble over ' + (c.cfg ? c.cfg.id : c.id))), W: innerWidth, H: innerHeight };
          }, { f, ft: {} });
          if (r.gone) break;
          if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${tag}_${key}_${Math.round(f * 100)}.png` }); }
          const at = `${tag} ${key} @${Math.round(f * 100)}%`;
          if (r.shown.length) bad.push(`${at}: showing besides PAUSE/CHAT/MIC: ${r.shown.slice(0, 5).join(', ')}`);
          if (r.keep !== 3) bad.push(`${at}: PAUSE, CHAT and MIC not all on the screen (${r.keep})`);
          if (r.notes.length) bad.push(`${at}: a notification over the scene: ${r.notes.join(', ')}`);
          for (const x of r.texts) {
            if (x.x0 < -1 || x.x1 > r.W + 1 || x.y1 > r.H + 1) bad.push(`${at}: "${x.s}" runs off the screen (${x.x0.toFixed(0)},${x.y0.toFixed(0)}..${x.x1.toFixed(0)},${x.y1.toFixed(0)})`);
            else if (x.y0 < r.band - 1) bad.push(`${at}: "${x.s}" is up among PAUSE / CHAT / MIC (top ${x.y0.toFixed(0)} < ${r.band.toFixed(0)})`);
            if (x.y1 > r.H / 2 + 1) bad.push(`${at}: "${x.s}" is down in the bottom half, over the scene (the owner, 2026-12-03: words up top, under the buttons; bottom ${x.y1.toFixed(0)} > ${(r.H / 2).toFixed(0)})`);
            if (x.px < 11) bad.push(`${at}: "${x.s}" is too small to read (${x.px.toFixed(1)}px)`);
          }
          { const ls = [...new Set(r.texts.map(x => x.s))]; if (ls.length > 2) bad.push(`${at}: ${ls.length} lines of words (one short line up top, two at most): ${ls.slice(0, 4).map(x => '"' + x + '"').join(', ')}`); }
          for (let i = 0; i < r.texts.length; i++) for (let j = i + 1; j < r.texts.length; j++) { const a = r.texts[i], c = r.texts[j]; if (a.s === c.s || a.grp === c.grp) continue;      /* (two lines of one wrapped line) */
            if (overlap(a.q, c.q)) bad.push(`${at}: "${a.s}" and "${c.s}" overlap`); }
        }
        // after it: everything back, and the banner that waited shows
        const r2 = await p.evaluate(async () => {
          const fx = RS.director.g.fx; let t = 0; while (fx.cut && t < 30) { RS.sim(0.1, 1 / 30); t += 0.1; await new Promise(r => setTimeout(r, 10)); }
          const banner = RS.notes().some(n => n.k === 'banner');
          const cls = document.body.classList.contains('atk-scene'), left = document.querySelectorAll('.atk-scene-cv,#ink-film').length;
          await new Promise(r => setTimeout(r, 1500)); if (fx.cut) fx.endCutscene();      // (another attack's scene, set off since by the game itself: not this one's)
          const D = RS.director; for (let u = 0; u < 3; u += 0.25) { D.meter = 0; D.pending = null; D.nextAttackT = 99; if (fx.cut) fx.endCutscene(); fx.hideCard(); RS.sim(0.25, 1 / 30); }      // (with no new attack let in meanwhile, nor one's card, the page's own now, that came up during this one)
          if (fx.cut) fx.endCutscene(); RS.renderer.render(RS.scene, RS.player.camera); RS.sim(1 / 30, 1 / 30); await new Promise(r => setTimeout(r, 900));
          return { after: window.__shown(false), banner, cls, left, wait: (globalThis.RS_ATKWAIT || []).length };
        });
        if (r2.cls || r2.left) bad.push(`${tag} ${key}: the scene left itself behind`);
        if (JSON.stringify(r2.after) !== JSON.stringify(r0.before)) bad.push(`${tag} ${key}: the screen isn't as it was after it:\n      before ${JSON.stringify(r0.before)}\n      after  ${JSON.stringify(r2.after)}`);
        C.ok(!bad.length, bad.slice(0, 6).join('\n    ') + (bad.length > 6 ? `\n    (+${bad.length - 6} more)` : ''));
        console.log(`  ${tag} ${key}: ${bad.length ? bad.length + ' problems' : 'ok'}`);
      }
      C.ok(!p.errors.length, `${tag} page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
