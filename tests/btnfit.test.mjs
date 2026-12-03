// EVERY BUTTON'S WORDS FIT IN IT, IN EVERY STATE (2.31.119, the owner): SPRINTING spilled out of the bottom of the
// SPRINT pill. The in-game buttons (SPRINT on and off, EAT and THROW usable and not, EMOTE, ZOOM on and off, the
// corner's PAUSE / CHAT / VOICE, voice on and muted) and every button of the pause menu: each line of words and each
// icon inside the button's box, nothing scrolled. And a button with a drawn icon of its own ([data-ic]) has no second
// icon in its words (RESTART ROUND showed two), and VOICE CHAT says just ON or OFF (it wrapped "· TAP TO JOIN").
// A phone upright, then on its side.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const FIT = () => {      // (runs in the page) -> what doesn't fit, for every visible button under the given roots
  window.__fit = (sel) => { const out = [];
    for (const b of document.querySelectorAll(sel)) { const c = getComputedStyle(b), r = b.getBoundingClientRect();
      if (!r.width || c.display === 'none' || c.visibility === 'hidden' || !b.checkVisibility({ opacityProperty: true })) continue;
      const bl = parseFloat(c.borderLeftWidth) || 0, bt = parseFloat(c.borderTopWidth) || 0, box = { x0: r.left + bl - 1.5, y0: r.top + bt - 1.5, x1: r.right - bl + 1.5, y1: r.bottom - bt + 1.5 };
      const name = '#' + (b.id || b.className) + ' "' + b.textContent.replace(/[-]/g, '').trim().slice(0, 24) + '"';
      const bad = (q, what) => { if (q.width && (q.left < box.x0 || q.right > box.x1 || q.top < box.y0 || q.bottom > box.y1)) out.push(`${name}: ${what} sticks out (${Math.round(q.left - r.left)},${Math.round(q.top - r.top)} ${Math.round(q.width)}x${Math.round(q.height)} in ${Math.round(r.width)}x${Math.round(r.height)})`); };
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let t;
      while ((t = w.nextNode())) { if (!t.nodeValue.trim() || t.parentElement.closest('.rsi')) continue; const rg = document.createRange(); rg.selectNodeContents(t); for (const q of rg.getClientRects()) bad(q, 'words'); }
      for (const s of b.querySelectorAll('i.rsi > svg')) bad(s.getBoundingClientRect(), 'icon');
      if (b.scrollHeight > b.clientHeight + 2 || b.scrollWidth > b.clientWidth + 2) out.push(`${name}: scrolls (${b.scrollWidth}x${b.scrollHeight} in ${b.clientWidth}x${b.clientHeight})`);
      if (b.hasAttribute('data-ic') && /[-]/.test(b.textContent)) out.push(`${name}: two icons (its own and one in its words)`); }
    return out; }; };

export default async function () {
  const C = checker('btnfit'), b = await launch();
  try {
    for (const [W, H] of [[390, 844], [844, 390]]) {
      const p = await newPage(b, { width: W, height: H, mobile: true });
      try {
        await startGame(p, { place: 'pub', mode: 'everyone' });
        await p.evaluate(FIT);
        const tag = `${W}x${H}`, IN = '#touch .tbtn, #menu-btn, #chat-btn, #vc-bar button';
        const states = [
          ['as it starts', () => {}],
          ['sprinting, emotes, zoom', () => { const s = document.getElementById('btn-sprint'); s.classList.add('on'); s.querySelector('.tb-l').textContent = 'SPRINTING';
            document.getElementById('btn-emote').classList.add('show'); const z = document.getElementById('btn-zoom'); z.classList.add('show', 'on'); }],
          ['EAT and THROW not usable', () => { for (const id of ['btn-eat', 'btn-throw']) document.getElementById(id).classList.add('off'); }],
          ['in a room (chat, voice off)', () => { document.body.classList.add('mpon'); window.__vcDraw && window.__vcDraw(); dispatchEvent(new Event('resize')); }],
          ['voice on, muted', () => { const v = window.__voice; if (v) { v.on = true; v.muted = true; } document.body.classList.add('mpon'); window.__vcDraw && window.__vcDraw(); }],
        ];
        await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(1, 1 / 30); });
        for (const [st, fn] of states) { await p.evaluate(fn); await p.waitForTimeout(250);
          const bad = await p.evaluate((sel) => { document.body.classList.add('mpon'); return window.__fit(sel); }, IN);
          for (const x of bad) C.ok(false, `${tag} ${st}: ${x}`); }
        // the pause menu
        await p.evaluate(() => { const v = window.__voice; if (v) { v.on = false; v.muted = false; } document.body.classList.add('mpon'); document.getElementById('menu-btn').click(); });
        await p.waitForTimeout(600);
        const pb = await p.evaluate(() => ({ bad: window.__fit('#pause button'), voice: (document.getElementById('pause-voice') || {}).textContent || '' }));
        for (const x of pb.bad) C.ok(false, `${tag} pause menu: ${x}`);
        C.ok(!/TAP TO/.test(pb.voice), `${tag}: the voice button still says "${pb.voice}"`);
        console.log(`  ${tag}: in-game ${states.length} states, pause menu ${pb.bad.length ? pb.bad.length + ' bad' : 'fits'}; voice "${pb.voice.replace(/[-]/g, '').trim()}"`);
        C.ok(!p.errors.length, `${tag}: page errors ${p.errors.slice(0, 2).join(' | ')}`);
      } finally { await p.close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
