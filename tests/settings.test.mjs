// SETTINGS (the title's cog; 2.31.360 a tabbed card: GAME, SOUND, ABOUT, DEV). On six sizes, upright and on its side:
// it opens on GAME; each tab shows its own page and only that; the tabs, the X and DONE are always on screen and on top;
// the card is inside the screen; nothing on a page overlaps anything else and no words are cut off (2.31.136: DEVELOPER MODE
// was off the bottom of small phones). On an upright phone, every control does what it says: the quality chips, the
// switches (kept on the device), the sound page's sliders, switches and RESET, the version, DEV's code box, and the four
// ways out (DONE, the X, Escape, a tap outside)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
const TABS = ['game', 'sound', 'about', 'dev'];

// (in the page) one tab's page: what's wrong with it
function look(tab) {
  const q = (s) => document.querySelector(s), bad = [], box = q('#settings .setbox').getBoundingClientRect();
  const shown = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) bad.push(`the card is off the screen [${[box.left, box.top, box.right, box.bottom].map(Math.round)}]`);
  const tabs = [...document.querySelectorAll('#settings .set-tab')], on = tabs.filter(t => t.classList.contains('on'));
  if (on.length !== 1 || on[0].dataset.tab !== tab || on[0].getAttribute('aria-selected') !== 'true') bad.push(`tab ${tab}: picked ${on.map(t => t.dataset.tab)}`);
  const panes = [...document.querySelectorAll('#settings .set-pane')].filter(shown).map(p => p.id);
  if (panes.join() !== 'set-p-' + tab) bad.push(`tab ${tab}: pages showing ${panes.join()}`);
  // always there: the tabs, the X and DONE, on screen and what a tap there would press
  for (const e of [...tabs, q('#set-x'), q('#set-close')]) { const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || !(u === e || e.contains(u))) bad.push(`${e.id || e.dataset.tab} isn't on screen / on top (${u && (u.id || u.className)})`); }
  // the page: what you can see of it (clipped to the scrolling part), nothing over anything else
  const bodyR = q('#settings .set-body').getBoundingClientRect();
  const clip = (e) => { let r = e.getBoundingClientRect(); if (e.tagName === 'H3' || e.tagName === 'H4') { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }
    if (!e.closest('.set-body')) return r; const l = Math.max(r.left, bodyR.left), t = Math.max(r.top, bodyR.top), ri = Math.min(r.right, bodyR.right), bo = Math.min(r.bottom, bodyR.bottom);
    return ri - l > 1 && bo - t > 1 ? { left: l, top: t, right: ri, bottom: bo } : null; };
  const els = [...document.querySelectorAll('#settings .setbox :is(button, h3, h4, .setnote, .set-lab, .mxn, .mxv, input, #set-updates .upd, .setrow)')].filter(shown);
  const rs = els.map(clip);
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = rs[i], c = rs[j]; if (!a || !c || els[i].contains(els[j]) || els[j].contains(els[i])) continue;
    if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) bad.push(`overlap: ${els[i].id || els[i].className || els[i].tagName} / ${els[j].id || els[j].className || els[j].tagName}`); }
  // words cut off
  for (const e of document.querySelectorAll('#settings :is(.set-tab, .set-chips button, .set-lab b, .set-lab small, .mxn, .mxl b, .mxl small, #set-close, .mxreset, .setrow span, .setrow b)')) {
    if (shown(e) && e.scrollWidth > e.clientWidth + 1) bad.push(`words cut off: "${e.textContent.trim().slice(0, 30)}"`); }
  // no empty page, no empty row
  const pane = q('#set-p-' + tab); if (!pane || pane.textContent.trim().length < 10) bad.push(`tab ${tab}: the page is empty`);
  for (const r of pane.querySelectorAll('.setrow')) if (shown(r) && !r.querySelector('b').textContent.trim()) bad.push(`an empty row: ${r.textContent.trim()}`);
  return bad;
}

export default async function () { const C = checker('settings'), b = await launch();
  try { for (const [w, h] of [[390, 844], [375, 667], [320, 568], [844, 390], [667, 375], [1280, 720]]) { const p = await newPage(b, { width: w, height: h, mobile: w < 1000 }), n = `${w}x${h}`;
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__menuShow, null, { timeout: 60000 }); await sleep(1200);
    await p.evaluate(() => document.getElementById('cog').click()); await sleep(700);
    for (const t of TABS) {
      if (t !== 'game') { await p.evaluate((t) => document.querySelector(`#settings .set-tab[data-tab="${t}"]`).click(), t); await sleep(500); }
      if (t === 'sound') await p.waitForFunction(() => document.querySelector('#set-mix .mixui'), null, { timeout: 20000 }).catch(() => {});      // (built as SETTINGS opens: a moment on a slow machine)
      for (const x of await p.evaluate(look, t)) C.ok(false, `${n} ${t.toUpperCase()}: ${x}`);
      if (t === 'sound' || t === 'about') {      // (the end of a long page too)
        await p.evaluate(() => { document.querySelector('#settings .set-body').scrollTop = 1e6; }); await sleep(200);
        for (const x of await p.evaluate(look, t)) C.ok(false, `${n} ${t.toUpperCase()} scrolled down: ${x}`); }
    }
    if (w === 390) {      // an upright phone: every control works
      const r = await p.evaluate(async () => {
        const w8 = (ms) => new Promise(r => setTimeout(r, ms)), q = (s) => document.querySelector(s), ls = (k) => localStorage.getItem(k), tab = async (t) => { q(`#settings .set-tab[data-tab="${t}"]`).click(); await w8(300); };
        const o = {}; q('#set-close').click(); await w8(300); q('#cog').click(); await w8(300);
        o.opensOnGame = q('#set-tab-game').classList.contains('on') && !q('#set-p-game').hidden;
        // GAME: quality chips
        const chip = (c) => q(`#set-quality [data-q="${c}"]`); o.chips = [...document.querySelectorAll('#set-quality [data-q]')].map(b => b.dataset.q).join();
        const note0 = q('#set-quality-note').textContent; chip('low').click(); await w8(100);
        o.q = { ls: ls('rs_quality'), on: chip('low').classList.contains('on') && chip('low').getAttribute('aria-checked') === 'true', others: [...document.querySelectorAll('#set-quality .on')].length, note: q('#set-quality-note').textContent !== note0 };
        chip('auto').click(); await w8(100); o.q.auto = ls('rs_quality') === 'auto' && /AUTO picked/.test(q('#set-quality-note').textContent);
        // GAME: the switches, kept on the device
        const flip = async (id, key) => { const e = q(id), a = e.getAttribute('aria-checked'), s0 = ls(key); e.click(); await w8(250); const r = { from: a, to: e.getAttribute('aria-checked'), was: s0, now: ls(key) }; e.click(); await w8(250); r.back = e.getAttribute('aria-checked') === a; return r; };
        o.food = !!q('#set-food'); o.stats = await flip('#set-stats', 'rs_stats2');
        q('#set-stats').click(); await w8(250); const ns = document.getElementById('net-stats'); o.statsHiddenHere = !ns || getComputedStyle(ns).display === 'none'; q('#set-stats').click(); await w8(250);      // (main.js reads rs_stats2 as a game starts)
        o.you = !!q('#set-you #set-friends');
        // SOUND: seven sliders, two switches, RESET
        await tab('sound'); for (let i = 0; i < 100 && !q('#set-mix .mixui'); i++) await w8(100); o.sliders = document.querySelectorAll('#set-mix input[type=range]').length; o.switches = document.querySelectorAll('#set-mix [role="switch"]').length;
        const fx = q('#set-mix input[data-k="fx"]'); fx.value = 35; fx.dispatchEvent(new Event('input', { bubbles: true })); o.fx = JSON.parse(ls('rs_mix')).fx;
        const bz = q('#set-mix .mxbuzz:not(.mxshake)'); bz.click(); o.buzzOff = ls('rs_haptics') === '0' && bz.getAttribute('aria-checked') === 'false';
        q('#set-mix .mxreset').click(); await w8(100); o.reset = { fx: JSON.parse(ls('rs_mix')).fx, shown: q('#set-mix [data-v="fx"]').textContent, buzz: ls('rs_haptics'), sw: bz.getAttribute('aria-checked') };
        // ABOUT: the version you're playing; no empty rows
        await tab('about'); o.version = q('#set-version').textContent; o.updates = document.querySelectorAll('#set-updates .upd').length;
        o.date = q('#set-date-row').hidden || !!q('#set-date').textContent.trim();
        // DEV: the code box, ready to type in
        await tab('dev'); await w8(200); o.dev = !q('#dev-code').hidden && document.activeElement === q('#dev-pin');
        // the ways out: Escape, the X, a tap outside, DONE (it opens on GAME again)
        const outs = {}; const isOpen = () => !q('#settings').hidden;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w8(100); outs.esc = !isOpen();
        q('#cog').click(); await w8(200); outs.reopensOnGame = q('#set-tab-game').classList.contains('on');
        q('#set-x').click(); await w8(100); outs.x = !isOpen();
        q('#cog').click(); await w8(200); q('#settings').dispatchEvent(new MouseEvent('click', { bubbles: true })); await w8(100); outs.outside = !isOpen();
        q('#cog').click(); await w8(200); q('#set-close').click(); await w8(100); outs.done = !isOpen();
        o.outs = outs; return o; });
      C.ok(r.opensOnGame, `${n}: SETTINGS didn't open on GAME`);
      C.ok(r.chips === 'auto,ultra,high,medium,low', `${n}: the quality chips are ${r.chips}`);
      C.ok(r.q.ls === 'low' && r.q.on && r.q.others === 1 && r.q.note && r.q.auto, `${n}: the quality chips don't pick and keep it: ${JSON.stringify(r.q)}`);
      C.ok(!r.food, `${n}: the food guns' switch is still in Settings`);
      for (const k of ['stats']) { const s = r[k]; C.ok(s.from !== s.to && s.now === (s.to === 'true' ? '1' : '0') && s.back, `${n}: the ${k} switch doesn't switch and keep it: ${JSON.stringify(s)}`); }
      C.ok(r.statsHiddenHere, `${n}: the FPS readout shows on the title screen`);
      C.ok(r.you, `${n}: USERNAME, PICTURE & BACKUP isn't in the YOU card`);
      C.ok(r.sliders === 7 && r.switches === 2, `${n}: SOUND has ${r.sliders} sliders and ${r.switches} switches (want 7 and 2)`);
      C.ok(Math.abs(r.fx - 0.35) < 0.01 && r.buzzOff, `${n}: SOUND's slider or buzz switch doesn't work (fx ${r.fx}, buzz off ${r.buzzOff})`);
      C.ok(r.reset.fx === 1 && r.reset.shown === '100%' && r.reset.buzz === '1' && r.reset.sw === 'true', `${n}: RESET doesn't put the sound back: ${JSON.stringify(r.reset)}`);
      C.ok(/^v\d+\.\d+\.\d+$/.test(r.version) && r.updates > 3 && r.date, `${n}: ABOUT: version "${r.version}", ${r.updates} updates, date row ok ${r.date}`);
      C.ok(r.dev, `${n}: DEV doesn't open the code box ready to type in`);
      for (const [k, v] of Object.entries(r.outs)) C.ok(v, `${n}: ${k} doesn't work`);
    }
    C.ok(!p.errors.length, `${n}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.close(); } } finally { await b.close(); } return C.fails; }
