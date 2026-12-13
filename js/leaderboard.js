// ONLINE LEADERBOARDS: your best eat-off, supermarket sweep and Run the Pub nights go up on the room server's boards,
// with the name and character you play as online, plus RANKED EAT-OFF ratings. If the server doesn't have them (not
// switched on yet, or no internet), the game carries on exactly as before and the boards say so.
import { RELAY, devicePid } from './net.js';

export const LB_NAMES = { eatoff: ['\uE00B', 'EAT-OFF'], sweep: ['\uE00C', 'SUPERMARKET SWEEP'], runpub1: ['\uE084', 'RUN THE PUB · QUIET NIGHT'], runpub: ['\uE017', 'RUN THE PUB · FRIDAY NIGHT'], runpub3: ['\uE062', 'RUN THE PUB · CUP FINAL'], ranked: ['\uE015', 'RANKED EAT-OFF'] };
const UNIT = { eatoff: (s) => s + ' pts', sweep: (s) => s.toLocaleString() + ' kcal', runpub1: (s) => '£' + s, runpub: (s) => '£' + s, runpub3: (s) => '£' + s, ranked: (s) => s + ' rating' };
const base = () => { let r = RELAY; try { r = window.__relay || new URLSearchParams(location.search).get('relay') || RELAY; } catch (e) {} return r.replace(/^ws/, 'http').replace(/\/$/, ''); };
const me = () => { let n = 'Ronnie', c = 'ronnie'; try { n = localStorage.getItem('rs_uname') || n; c = localStorage.getItem('rs_mp_char') || c; } catch (e) {} return { n, c, pid: devicePid() }; };
async function call(path, body) {
  try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(base() + path, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'text/plain' }, signal: ctl.signal } : { signal: ctl.signal });
    clearTimeout(t); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
}
// a finished game's score (only ever your best is kept); -> { rank, best } or null
export function submitScore(b, s) { const m = me(); if (!LB_NAMES[b] || !m.pid || !(s >= 0)) return Promise.resolve(null); return call('/lb', { b, s: Math.round(s), pid: m.pid, n: m.n, c: m.c }); }
export function getBoard(b) { const m = me(); return call(`/lb?b=${encodeURIComponent(b)}&pid=${m.pid || ''}`); }
// a ranked match's results (everyone's game sends the same match; it's counted once) -> rows with new ratings
export function postRanked(rows, match) { return call('/rank', { rows, match }); }

// ---- the leaderboards screen (from the title screen)
export function openBoards(first = 'eatoff') {
  let el = document.getElementById('lb-modal'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'lb-modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Leaderboards');
  el.innerHTML = `<style>
#lb-modal { position: fixed; inset: 0; z-index: 80; background: var(--m-scrim, rgba(4,8,30,0.9)); display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; animation: lbin .25s ease-out; }
@keyframes lbin { from { opacity: 0; transform: scale(0.96); } }
#lb-modal .box { width: min(560px, 100%); max-height: 100%; display: flex; flex-direction: column; background: var(--pop-bg, #101a5c); border: var(--m-edge-box, 4px solid #f0b440); border-radius: var(--m-r-box, 22px); box-shadow: var(--pop-shadow, 0 10px 40px rgba(0,0,0,0.6)); overflow: hidden; }      /* (index.html's tokens: the menus' look) */
#lb-modal h2 { min-height: 48px; margin: 6px 0 4px; text-align: center; font: 900 var(--m-fs-head, 26px)/1.15 "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-head, 0); color: var(--m-cream, #f0b440); text-shadow: var(--m-head-glow, 2px 2px 0 #7a2a00); }
#lb-modal .tabs { display: flex; flex-wrap: wrap; justify-content: center; flex: 0 0 auto; gap: 6px; overflow: visible; padding: 4px 10px 8px; margin: 0; background: none; border-radius: 0; scrollbar-width: none; }      /* (every tab showing, in rows: the box never squashes them) */ #lb-modal .tabs::-webkit-scrollbar { display: none; }
#lb-modal .tabs button { flex: 0 0 auto; font: 900 var(--m-fs-cap, 12px) Arial, sans-serif; letter-spacing: 0.4px; padding: 8px 10px; border-radius: var(--m-r-chip, 12px); border: var(--m-edge-chip, 2px solid #5b7cff); background: var(--m-fill, #1c2a7a); color: var(--m-cream2, #c9d3ff); cursor: pointer; white-space: nowrap; }
#lb-modal .tabs button.on { background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); border-color: var(--m-brass, #111); box-shadow: 0 3px 0 var(--m-brass-sh, transparent); }
#lb-modal .list { flex: 1; overflow-y: auto; padding: 0 10px 8px; min-height: 120px; }
#lb-modal .row { display: grid; grid-template-columns: 36px 34px 1fr auto; align-items: center; gap: 8px; padding: 7px 8px; margin: 4px 0; border-radius: var(--m-r-chip, 12px); background: var(--m-card, rgba(255,255,255,0.06)); border: var(--m-edge-hair, 0); font: 800 14px Arial, sans-serif; color: var(--m-cream, #fff); animation: lbrow .3s ease-out backwards; }
@keyframes lbrow { from { opacity: 0; transform: translateX(-12px); } }
#lb-modal .row.me { background: rgba(168,208,141,0.2); outline: 2px solid #a8d08d; }
#lb-modal .row .rk { font: 900 16px "Arial Black", Arial, sans-serif; color: #f0b440; text-align: center; } #lb-modal .row img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; background: #222; }
#lb-modal .row .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #lb-modal .row .sc { color: #a8d08d; font-weight: 900; }
#lb-modal .msg { text-align: center; color: var(--m-cream2, #c9d3ff); font: 700 14px/1.4 Arial, sans-serif; padding: 24px 10px; } #lb-modal .you { text-align: center; color: #a8d08d; font: 800 13px Arial, sans-serif; padding: 4px; min-height: 1.2em; }
#lb-modal .close { margin: 8px 10px 14px; min-height: 50px; font: 900 var(--m-fs-main, 16px) "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-head, 0); padding: 12px; border-radius: var(--m-r-card, 14px); border: 0; background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); box-shadow: var(--m-lip, 0 5px 0 #8a5a14); cursor: pointer; }      /* (the box's one main button: brass, like SETTINGS' DONE and friends' CLOSE) */
</style><div class="box"><h2><span data-ic="trophy"></span>LEADERBOARDS</h2><div class="tabs">${Object.entries(LB_NAMES).map(([k, [, n]]) => `<button type="button" data-b="${k}">${n}</button>`).join('')}</div><div class="list"></div><div class="you"></div><button class="close" type="button">CLOSE</button></div>`;
  document.body.appendChild(el);
  const list = el.querySelector('.list'), you = el.querySelector('.you'), esc = (t) => String(t).replace(/[<>&"]/g, '');
  const show = async (b) => {
    el.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x.dataset.b === b)); list.innerHTML = '<div class="msg">Loading…</div>'; you.textContent = '';
    const d = await getBoard(b); if (!el.isConnected || el.querySelector('.tabs .on').dataset.b !== b) return;
    if (!d) { list.innerHTML = '<div class="msg">The leaderboards aren\'t switched on yet (or you\'re offline). Your scores still count on this device.</div>'; return; }
    if (!d.top.length) { list.innerHTML = `<div class="msg">Nobody's on this one yet. Be the first!</div>`; return; }
    list.innerHTML = d.top.map((r, i) => `<div class="row${r.me ? ' me' : ''}" style="animation-delay:${i * 0.03}s"><span class="rk${r.rank <= 3 ? ' m' + r.rank : ''}">${r.rank}</span><img src="./assets/portraits/${esc(r.c || 'ronnie')}.webp" alt="" onerror="this.style.visibility='hidden'"><span class="nm">${esc(r.n)}${b === 'ranked' && r.g ? ` <small style="color:#9fb0ff">${r.w}W · ${r.g} played</small>` : ''}</span><span class="sc">${UNIT[b](r.s)}</span></div>`).join('');
    you.textContent = d.me ? `YOU: #${d.me.rank} of ${d.n} · ${UNIT[b](d.me.s)}` : 'Play it to get on the board!';
  };
  el.querySelector('.tabs').addEventListener('click', (e) => { const t = e.target.closest('[data-b]'); if (t) show(t.dataset.b); });
  const bye = () => { if (el.classList.contains('bye')) return; el.classList.add('bye'); setTimeout(() => el.remove(), 170); };      // (it fades out first)
  el.querySelector('.close').addEventListener('click', bye); el.addEventListener('click', (e) => { if (e.target === el) bye(); });
  show(LB_NAMES[first] ? first : 'eatoff');
}
