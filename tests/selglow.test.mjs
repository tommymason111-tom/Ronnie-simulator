// THE PICKED CARD (MEET THE SQUAD and WHO ARE YOU?): exactly one card is selected across the page, the last one tapped (Ronnie
// included, and back again); it is scaled up with a white glow, the rest dim a little, and nothing overlaps.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('selglow'), host = await startRoomHost(), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  try {
    for (const [w, h, mobile, tag] of [[390, 844, true, 'm'], [1280, 720, false, 'pc']]) {
      const p = await newPage(b, { width: w, height: h, mobile }), ev = (f, a) => p.evaluate(f, a);
      await p.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
      const state = (grid) => ev((g) => { const ms = [...document.querySelectorAll(g + ' .mate')], sel = ms.filter(m => m.classList.contains('sel')), r = (m) => m.getBoundingClientRect();
        const s = sel[0], o = ms.find(m => m !== s), gr = document.querySelector(g).getBoundingClientRect(), overlap = [];
        const sr = s && r(s); if (s) for (const m of ms) if (m !== s) { const a = r(m); if (sr.left < a.right - 0.5 && sr.right > a.left + 0.5 && sr.top < a.bottom - 0.5 && sr.bottom > a.top + 0.5) overlap.push(m.querySelector(':scope > b').textContent); }
        return { n: sel.length, name: s && s.querySelector(':scope > b').textContent, tf: s && getComputedStyle(s).transform, shadow: s && getComputedStyle(s).boxShadow, bc: s && getComputedStyle(s).borderColor,
          scaleW: s && sr.width / s.offsetWidth, dimmed: ms.filter(m => m !== s).every(m => getComputedStyle(m).filter.includes('0.88')), overlap, inGrid: s && sr.left >= gr.left - 1 && sr.right <= gr.right + 1 }; }, grid);
      const check = async (grid, label, name) => { let st; for (let i = 0; i < 20; i++) { await sleep(200); st = await state(grid); if (st.scaleW > 1.03 && st.scaleW < 1.09 && st.dimmed && i > 4) break; }   // (a slow test machine eases slowly)
        
        C.ok(st.n === 1, `${tag} ${label}: ${st.n} cards selected, want 1`); C.ok(st.name === name, `${tag} ${label}: selected ${st.name}, want ${name}`);
        C.ok(st.scaleW > 1.03 && st.scaleW < 1.09, `${tag} ${label}: scale ${st.scaleW}`); C.ok(/255, 255, 255/.test(st.shadow) && /255, 255, 255/.test(st.bc), `${tag} ${label}: not white (${st.bc} / ${st.shadow})`);
        C.ok(st.dimmed, `${tag} ${label}: others not dimmed`); C.ok(!st.overlap.length, `${tag} ${label}: overlaps ${st.overlap}`); C.ok(st.inGrid, `${tag} ${label}: clipped by grid`); };
      // MEET THE SQUAD: none to begin with; then Ronnie, Tommy, Ronnie, Aidan, Ronnie
      await ev(() => document.querySelector('[data-go="squad"]').click()); await sleep(900);
      C.ok(await ev(() => !document.querySelector('#roster .mate.sel')), `${tag}: squad starts with a card selected`);
      const names = await ev(() => [...document.querySelectorAll('#roster .mate > b')].map(b => b.textContent));
      for (const nm of ['Ronnie', names[2], 'Ronnie', names[5], names[1], 'Ronnie', names[4]]) {
        await ev((nm) => [...document.querySelectorAll('#roster .mate')].find(m => m.querySelector(':scope > b').textContent === nm).click(), nm); await check('#roster', 'squad tap ' + nm, nm); }
      await p.screenshot({ path: `${dir}/selglow-squad-${tag}.png` });
      await ev(() => document.querySelector('[data-s="squad"] .backbtn').click()); await sleep(500);
      // WHO ARE YOU?: starts on the saved character
      await ev(() => document.querySelector('.playbtn').click()); await sleep(400); await ev(() => document.querySelector('#pick-multi').click()); await sleep(400);
      await ev(() => { document.querySelector('#mp-myname').value = 'TOMMY'; document.querySelector('#name-next').click(); }); await sleep(900);
      await check('#char-grid', 'who start', 'Ronnie');
      const ids = await ev(() => [...document.querySelectorAll('#char-grid .mate')].map(m => m.dataset.id));
      for (const id of [ids[3], 'ronnie', ids[6], ids[2], 'ronnie', ids[4]]) {
        const nm = await ev((id) => { const m = document.querySelector(`#char-grid .mate[data-id="${id}"]`); m.click(); return m.querySelector(':scope > b').textContent; }, id); await check('#char-grid', 'who tap ' + id, nm); }
      await ev(() => { document.querySelector('.screen.on').scrollTop = 0; }); await sleep(300);
      await p.screenshot({ path: `${dir}/selglow-who-${tag}.png` });
      await p.close();
    }
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
