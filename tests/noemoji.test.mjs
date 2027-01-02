// NO EMOJIS anywhere in the game (the owner, 2026-12-03): every icon is one of the hand-drawn set (js/icons.js).
// 1. the code: no emoji (or ✓ ✕ ★ ▶ ♪-style pictographs) in any game file or the page (plain arrows ← ↑ → ↓ are words).
// 2. the screens, on an upright phone: the title menu, settings, a game's HUD (the Whole Squad at the pub) and the pause
//    menu show no emoji, every icon character on them is drawn (an <i class="rsi"> with its svg), and none is left as a
//    bare character (that would show as a box), in the words or in a label (title / aria-label / placeholder).
import fs from 'fs';
import path from 'path';
import { ROOT, launch, newPage, checker, startGame, sleep } from './lib/game.mjs';

export const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[↔-⇿⌀-⏿■-◿☀-➿⤀-⥿⬀-⯿️‍⃣]/u;
// (js/howto.js's MODE_ART is being redrawn elsewhere: its words get their icons there. Take it off this list then.)
const PENDING = new Set(['js/howto.js']);
// (plain shapes that are meant: only these characters, only in these files. A PlayStation pad's own buttons; the pretend phone's signal and dot in Harry's emote; the animation viewer, developers only; a comment)
const MEANT = { 'js/fives/pad.js': '✕○□△', 'js/emotekit/harry.js': '▮●', 'js/animviewer.js': '◀▶✕❚', 'js/newitems.js': '👥' };

function files(dir) { return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(d => d.isDirectory() ? (d.name === 'vendor' ? [] : files(dir + '/' + d.name)) : d.name.endsWith('.js') ? [dir + '/' + d.name] : []); }

function scan() {      // (in the page: what's wrong on the screen as it stands)
  const EMO = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[↔-⇿⌀-⏿■-◿☀-➿⬀-⯿️]/u, PUA = /[-]/, bad = [];
  const shown = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return false; } return true; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const p = n.parentElement; if (!p || /^(SCRIPT|STYLE)$/.test(p.nodeName) || !shown(p)) continue;
    if (EMO.test(n.nodeValue)) bad.push(`emoji on screen (${p.id || p.className || p.nodeName}): ${n.nodeValue.trim().slice(0, 50)}`);
    if (PUA.test(n.nodeValue) && !(p.nodeName === 'B' && p.parentElement && p.parentElement.classList.contains('rsi'))) bad.push(`an icon left as a bare character (${p.id || p.nodeName}): ${n.nodeValue.trim().slice(0, 40)}`); }
  for (const el of document.querySelectorAll('[title], [aria-label], [placeholder], option')) { const t = (el.title || '') + (el.getAttribute('aria-label') || '') + (el.getAttribute('placeholder') || '') + (el.nodeName === 'OPTION' ? el.textContent : '');
    if (EMO.test(t) || PUA.test(t)) bad.push(`emoji / icon character in a label (${el.id || el.nodeName}): ${t.slice(0, 40)}`); }
  for (const i of document.querySelectorAll('i.rsi')) if (!i.querySelector('svg') && shown(i)) bad.push('an icon with no drawing');
  return { bad: [...new Set(bad)].slice(0, 12), icons: document.querySelectorAll('i.rsi').length };
}

export default async function () {
  const C = checker('noemoji');
  // ---- 1. the code
  const list = [...files('js'), 'index.html'];
  for (const f of list) { if (PENDING.has(f)) continue;
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => { for (const c of MEANT[f] || '') l = l.replaceAll(c, ' '); const m = EMOJI.exec(l); if (m) C.ok(false, `${f}:${i + 1} has an emoji (${m[0]}): ${l.slice(Math.max(0, m.index - 30), m.index + 30).trim()}`); }); }
  C.ok(list.length > 50, 'found the game files'); if (process.env.EMO === 'code') return C.fails;      // (EMO=code: the files only, no browser)
  // the icon set: every name has a drawing and a character, and the canvas can draw every one
  const b = await launch(), page = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await page.goto('http://game.local/index.html'); await page.waitForFunction(() => window.Icons && document.querySelector('#start'), null, { timeout: 60000 });
    const ic = await page.evaluate(() => { const I = window.Icons, bad = []; const cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d');
      for (const n of I.NAMES) { if (!I.ICONS[n]) { bad.push('no drawing: ' + n); continue; } g.clearRect(0, 0, 48, 48); try { I.draw(g, n, 0, 0, 48); } catch (e) { bad.push(n + ': ' + e.message); continue; }
        const d = g.getImageData(0, 0, 48, 48).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) k++; if (k < 40) bad.push('draws nothing: ' + n); }
      // words with icons on a canvas: measured and drawn as icons (not boxes)
      g.font = '900 20px Arial'; const w1 = g.measureText('A').width, w2 = g.measureText('A' + I.c('burger')).width;
      if (!(w2 - w1 > 18 && w2 - w1 < 30)) bad.push('measureText: an icon is ' + (w2 - w1) + 'px at 20px');
      return { bad, n: I.NAMES.length }; });
    ic.bad.forEach(x => C.ok(false, 'icons: ' + x)); C.ok(ic.n > 150, 'the icon set is there');
    // ---- 2. the screens: the title menu, then settings
    await sleep(1500); let r = await page.evaluate(scan); r.bad.forEach(x => C.ok(false, 'title: ' + x));
    await page.evaluate(() => { const c = document.getElementById('cog'); if (c) c.click(); }); await sleep(800);
    r = await page.evaluate(scan); r.bad.forEach(x => C.ok(false, 'settings: ' + x));
    // a game: the Whole Squad at the pub (its HUD), an attack card, then the pause menu
    const p2 = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p2, { place: 'pub', mode: 'everyone', dev: true }); await sleep(2500);
    r = await p2.evaluate(scan); r.bad.forEach(x => C.ok(false, 'in play: ' + x)); C.ok(r.icons > 0, 'in play: the HUD has drawn icons');
    await p2.evaluate(() => { const b = document.getElementById('menu-btn'); if (b) b.click(); }); await sleep(800);
    r = await p2.evaluate(scan); r.bad.forEach(x => C.ok(false, 'paused: ' + x));
    for (const e of [...page.errors, ...p2.errors].slice(0, 4)) C.ok(false, e);
  } finally { await b.close(); }
  return C.fails;
}
