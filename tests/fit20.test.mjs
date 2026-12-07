// TWENTY ON EVERY LIST (the owner, 2026-12-07): every screen that lists the players fits a room of twenty, on a phone
// held upright (390x844) and on its side (844x390): everyone on it (or on it by scrolling), nothing cut off, nothing on
// top of anything else, nobody's name too small to read. A real room (the local room server) with 19 of the dev room's
// fake players. FIT=ready,pause,snd,ph,boss,eat,receipt picks parts; SHOTS=dir saves every screen. (Imposter's own screens
// have their own tests.)
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8');
const SHOTS = process.env.SHOTS || '', PARTS = (process.env.FIT || 'ready,pause,snd,ph,boss,eat,receipt').split(',');
const SIZES = [[390, 844, 'up'], [844, 390, 'side']], MIN_PX = 9;      // (a name on a canvas screen, in the canvas's own pixels: the smallest the screens drew before, 11px, was on a 512 square)

export default async function () {
  const C = checker('fit20'), N = Math.max(2, Math.min(19, Number(process.env.FAKES) || 19)), host = await startRoomHost(), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    // (what a canvas screen writes, and how big: fillText on a canvas that's listening)
    await p.addInitScript(() => { const f = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (s, x, y) { const l = this.canvas.__said; if (l) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font); const t = this.getTransform(); l.push({ s: String(s), px: (m ? +m[1] : 0) * Math.hypot(t.a, t.b), x, y }); } return f.apply(this, arguments); }; });
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const ev = (f, a) => p.evaluate(f, a);
    const inRoom = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 240000, polling: 1000 }).then(() => true, () => false);
    C.ok(inRoom, `the room didn't fill with ${N} ready fake players`); if (!inRoom) return C.fails;
    // into the pub, free roam
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(() => { RS.renderer.__render = RS.renderer.render; RS.renderer.render = () => {}; });      // (no pictures of the pub needed: the screens are the page's)
    const names = await ev(() => [RS.net.name, ...[...RS.net.players.values()].map(q => q.name)].map(s => String(s || '').replace(/^ /, '').toUpperCase()));
    C.ok(names.length === N + 1, `${names.length} in the game, not ${N + 1}`);

    // one screen, both ways up: { sel } a box on the page (everyone's name in it, its text whole, inside the screen or
    // scrolling), { canvas } a canvas screen (everyone's name drawn on it, big enough to read), and the whole screen's text
    const snap = async (name, o) => {
      for (const [w, h, tag] of SIZES) {
        await p.setViewportSize({ width: w, height: h }); await sleep(700);
        if (o.redraw) await ev(o.redraw);
        if (o.sel) {
          const r = await ev(({ sel, names }) => { const el = document.querySelector(sel); if (!el || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return { gone: true };
            const b = el.getBoundingClientRect(), txt = (el.innerText || el.textContent || '').toUpperCase(), sc = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/(auto|scroll)/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 2) return true; } return false; };
            const missing = names.filter(n => n && !txt.includes(n)), off = b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1;
            return { missing, off: off ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null, scrolls: sc(el.querySelector('*') || el) || sc(el) }; }, { sel: o.sel, names: o.names === false ? [] : names });
          C.ok(!r.gone, `${name} (${tag}): ${o.sel} isn't on the screen`);
          if (!r.gone) { C.ok(!r.missing.length, `${name} (${tag}): not everyone's on it: ${r.missing.slice(0, 5).join(', ')}${r.missing.length > 5 ? ` (+${r.missing.length - 5})` : ''}`);
            C.ok(!r.off, `${name} (${tag}): ${o.sel} goes off the screen ${JSON.stringify(r.off)}`); }
          if (o.clear) { const hit = await ev((sel) => { const b = document.querySelector(sel).getBoundingClientRect(), out = [];
              for (const e of document.querySelectorAll('#touch button, #touch .knob, #knob, #sd-ui button, #menu-btn, #chat-btn, #vc-bar button')) { const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden' || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
                if (Math.min(b.right, r.right) - Math.max(b.left, r.left) > 2 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 2) out.push((e.id || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round)); }
              if (out.length) out.unshift('board ' + [b.left, b.top, b.right, b.bottom].map(Math.round));
              return out; }, o.sel);
            C.ok(!hit.length, `${name} (${tag}): ${o.sel} covers buttons: ${hit.slice(0, 5).join(', ')}`); }
          await ev(TXT); const t = (await ev((s) => window.__textCheck(document.querySelector(s)), o.sel)).filter(x => x.kind !== 'shortened with ...' || !o.dots);
          C.ok(!t.length, `${name} (${tag}): its text: ${JSON.stringify(t.slice(0, 3))}`);
        }
        if (o.canvas) {
          const r = await ev(({ get, names, MIN, also }) => { const cv = eval(get); if (!cv) return null; cv.__said = []; try { (window.__fitDraw || (() => {}))(); } catch (e) {} const said = cv.__said; cv.__said = null;
            const k = cv.getBoundingClientRect().width / cv.width, out = { k: +k.toFixed(3), missing: [], small: [] };
            for (const n of [...names, ...(also || [])]) { const hit = said.filter(x => x.s.toUpperCase().includes(n)); if (!hit.length) out.missing.push(n); else { const px = Math.max(...hit.map(x => x.px)); out.min = Math.min(out.min || 99, px); if (px < MIN) out.small.push(`${n} ${px.toFixed(1)}px`); } }
            return out; }, { get: o.canvas, names: names.map(n => n.slice(0, 16)), MIN: MIN_PX, also: o.also });
          C.ok(r, `${name} (${tag}): no canvas`); if (r) console.log(`  ${name} (${tag}): smallest name ${r.min}px on the canvas, ${r.k ? `x${r.k} on the screen` : 'not on the page (a texture)'}`);
          if (r) { C.ok(!r.missing.length, `${name} (${tag}): not everyone's on it: ${r.missing.slice(0, 5).join(', ')}${r.missing.length > 5 ? ` (+${r.missing.length - 5})` : ''}`);
            C.ok(!r.small.length, `${name} (${tag}): names too small to read (under ${MIN_PX}px): ${r.small.slice(0, 4).join(', ')}${r.small.length > 4 ? ` (+${r.small.length - 4})` : ''}`); }
        }
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/fit20-${name}-${tag}.png` });
      }
      await p.setViewportSize({ width: 390, height: 844 }); await sleep(300);
    };
    const mode = async (id, ready) => { await ev((id) => RS.newGame(id), id); return p.waitForFunction(ready, null, { timeout: 90000, polling: 500 }).then(() => true, () => false); };

    // THE READY CARD (the host's new game): everyone on it
    if (PARTS.includes('ready')) {
      await ev(() => window.__rc.begin('snd')); await sleep(300);
      await snap('ready', { sel: '#rc-card' });
      await ev(() => window.__rc.cancel());
    }
    // THE PAUSE MENU in a room of twenty
    if (PARTS.includes('pause')) {
      await ev(() => document.getElementById('menu-btn').click()); await sleep(500);
      await snap('pause', { sel: '#pause', names: false });
      await ev(() => document.getElementById('pause-resume').click()); await sleep(300);
    }
    // SEARCH & DESTROY: the scoreboard, the end screen, watching once you're dead
    if (PARTS.includes('snd')) {
      const ok = await mode('snd', () => { const s = RS.director.snd; return s && s.F && s.F.size >= 20 && /buy|live/.test(s.phase); });
      C.ok(ok, 'S&D: twenty never got into the round: ' + JSON.stringify(await ev(() => { const s = RS.director.snd; return s ? { F: s.F && s.F.size, phase: s.phase, online: s.online, host: s.host, max: s.H && s.H.max } : null; })));
      if (ok) { await ev(() => { const s = RS.director.snd; s.closePicker && s.closePicker(); s.showBoard(true); });
        await snap('sd-board', { sel: '#sd-board', redraw: () => RS.director.snd.renderBoard(), clear: true });
        await ev(() => { const s = RS.director.snd; s.showBoard(false); if (s.phase === 'buy' && s.H) s.H.ends = s.clock; });
        await p.waitForFunction(() => RS.director.snd.phase === 'live', null, { timeout: 30000 }).catch(() => {});
        await ev(() => { const s = RS.director.snd, me = s.F.get(s.me), foe = [...s.F.values()].find(f => f.team !== me.team); s.hostKill(s.me, foe.id, false, '', null, 0); }); await sleep(4500);
        await snap('sd-watch', { names: false });
        await ev(() => { const s = RS.director.snd, ids = [...s.F.keys()]; s.gameOver({ win: 'R', sc: { R: 4, B: 2 }, st: {}, aw: [['', 'TOP FRAGGER', ids[3]], ['', 'THE WALL', ids[9]], ['', 'BOMB SQUAD', ids[17]]] }); }); await sleep(1000);
        await snap('sd-end', { sel: '#sd-end' });
        await ev(() => document.querySelector('#sd-end .more') && document.querySelector('#sd-end .more').click());
        await snap('sd-end-more', { sel: '#sd-end' }); }
    }
    // PROP HUNT: the round's scores, the final scores (canvas screens on the panel)
    if (PARTS.includes('ph')) {
      const ok = await mode('prophunt', () => !!RS.director.prophunt);
      C.ok(ok, "Prop Hunt didn't start");
      if (ok) { await sleep(2500); await ev(() => RS.director.prophunt.doStart());
        await p.waitForFunction(() => RS.director.prophunt.phase === 'hide', null, { timeout: 30000 }).catch(() => {}); await sleep(1500);
        await snap('ph-hide', { names: false });
        await ev(() => { const m = RS.director.prophunt; m.H.r = 1; m.hostEnd('hiders', 'TIME! THE HIDERS LEFT WIN'); }); await sleep(2600);
        await ev(() => { const P = RS.director.prophunt.panel; window.__fitDraw = () => P.redraw(); });
        await snap('ph-round', { canvas: 'RS.director.prophunt.panel.cv' });
        await ev(() => { const m = RS.director.prophunt; m.hostOver(); }); await sleep(2500);
        await snap('ph-final', { canvas: 'RS.director.prophunt.panel.cv' });
        await ev(() => { RS.director.prophunt.panel.close(true); window.__fitDraw = null; }); }
    }
    // BOSS FIGHT: the team on the HUD, the card at the end, the receipt
    if (PARTS.includes('boss')) {
      const ok = await mode('boss', () => { const m = RS.director.boss; return m && m.hudEl && m.hudEl.classList.contains('on'); });
      C.ok(ok, "the Boss Fight's HUD never came up");
      if (ok) { await sleep(1500); await snap('boss-hud', { sel: '#boss-hud .bh-team', names: false });
        const n = await ev(() => document.querySelectorAll('#boss-hud .bh-team .bh-mate').length); C.ok(n === 20 || n === 0, `Boss Fight: ${n} of the 20 on the HUD's team row`); }
    }
    // THE RANKED EAT-OFF: the ladder (everyone, or the top and you), the placings on the receipt
    if (PARTS.includes('eat')) {
      const ok = await mode('bulkoffr', () => { const e = document.getElementById('eo-ladder'); return e && e.children.length > 0; });
      C.ok(ok, "the ranked eat-off's ladder never came up");
      if (ok) { await sleep(1500); await snap('eat-ladder', { sel: '#eo-ladder', names: false });
        // (everyone else ahead of you: the top five, then you, twentieth)
        await ev(() => { const d = RS.director; d.rkLive = new Map([...RS.net.players.entries()].map(([id, q], i) => [id, { n: String(q.name).slice(0, 16), s: 50 + i * 7 }])); if (d.stats) d.stats.bulk = 0; }); await sleep(1500);
        const lad = await ev(() => [...document.querySelectorAll('#eo-ladder .lr')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));
        C.ok(lad.length === 6 && /^20 .*YOU/.test(lad[5]) && /^1 /.test(lad[0]), `the eat-off's ladder doesn't show you at 20th under the top five: ${JSON.stringify(lad)}`);
        await snap('eat-ladder-last', { sel: '#eo-ladder', names: false }); }
    }
    // THE RECEIPT: the ranked eat-off's placings and a Boss Fight's team damage, all twenty (in two columns), nothing under them lost
    if (PARTS.includes('receipt')) {
      const rk = await ev((names) => { const d = RS.director; d.lastLines = [['MODE', 'RANKED EAT-OFF'], ['EATEN', '12 things'], ['CALORIES', '4,210 kcal'], ['BIGGEST', 'Chips'], ['STAGE', 'SIZE 4'], ['Tommy: "Disgusting."', '']];
        d.showRanked(names.map((n, i) => ({ pid: 'p' + i, n, s: 900 - i * 31, place: i + 1, r: 1000 + i, d: 12 - i }))); return true; }, names);
      await ev(() => { window.__fitDraw = () => RS.director.showReceipt(RS.director.lastLines); });
      await snap('receipt-ranked', { canvas: 'RS.director.rc', names: true });
      await ev((names) => { const d = RS.director; d.showReceipt([['MODE', 'BOSS FIGHT'], ['BOSS', 'TOMMY'], ['"Big brother"', ''], ['RESULT', 'VICTORY!'], ['TIME', '3:12'], ['YOUR DAMAGE', 812], ['HITS · HEADSHOTS/WEAK SPOTS', '40 · 9'], ['TIMES KNOCKED DOWN', 2], ['FOOD EATEN', 7], ['TEAM DAMAGE', 11160], ...names.map((n, i) => ['· ' + n.slice(0, 16), 900 - i * 40]), ['MVP: ' + names[0].slice(0, 14), 900], ['Tommy: "Ow."', ''], ['NEXT UP: LEWIS', '']]); }, names);
      await snap('receipt-boss', { canvas: 'RS.director.rc', also: ['NEXT UP: LEWIS'] });
      await ev(() => { window.__fitDraw = null; });
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
