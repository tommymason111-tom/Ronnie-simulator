// SOUND & FEEL: the sound mix (a slider for each kind of sound) and the buzz, on Settings' SOUND page and in the pause menu.
// Kept on this device (audio.js rs_mix, haptics.js rs_haptics and rs_shake). (2.31.360: the menus' look, as Settings' own
// rows: a VOLUME card and a FEEL card, the buzz and the shake as switches, and RESET to put the lot back)
import { getMix, setMix, sfx, initAudio, MIX_DEFAULTS } from './audio.js';
import { haptics } from './haptics.js';

// a kind of sound switched off and on again: off is its slider at nothing, on puts it back where it was (rs_mixwas). Settings' SOUND and VOICES, and the pause menu's SOUND
const was = () => { try { return JSON.parse(localStorage.getItem('rs_mixwas') || '{}') || {}; } catch (e) { return {}; } };
export const sndOn = (k) => getMix()[k] > 0;
export function setSnd(k, on) { const v = getMix()[k], w = was(); if (on === v > 0) return; if (on) setMix(k, w[k] > 0 && w[k] <= 1 ? w[k] : MIX_DEFAULTS[k]); else { try { localStorage.setItem('rs_mixwas', JSON.stringify({ ...w, [k]: v })); } catch (e) {} setMix(k, 0); } }

const ROWS = [
  ['master', '', 'Everything'],
  ['music', '', 'Music'],
  ['voices', '', 'The squad talking'],
  ['narrator', '', 'The narrator (0 = off)'],
  ['fx', '', 'Sound effects'],
  ['ambience', '', 'Background (the pub, outside)'],
  ['chat', '', 'Voice chat (other players)'],
];
const TEST = { master: 'ding', music: 'strum', voices: null, narrator: null, fx: 'chomp', ambience: 'rustle', chat: 'notify' };
// the switches: haptics' own setting, its class (feel.test presses the first .mxbuzz), the words
const FEEL = [
  ['on', 'mxbuzz', '', 'Buzz when you do things', 'Android phones, Quest controllers, and iPhones on iOS 18 and up (a light tick)'],
  ['shake', 'mxbuzz mxshake', '', 'Screen shake on big hits', 'The view jolts when something big lands near you'],
];

export function buildMix(el) {
  const m = getMix(), pc = (k) => Math.round(m[k] * 100);
  el.innerHTML = `<div class="mixui"><h4 class="mxh">VOLUME</h4><div class="mxcard">${ROWS.map(([k, ico, name]) => `<label class="mx"><span class="mxn">${ico} ${name}</span><span class="mxv" data-v="${k}">${pc(k)}%</span>
      <input type="range" min="0" max="100" step="5" value="${pc(k)}" data-k="${k}" aria-label="${name} volume"></label>`).join('')}</div>
    <h4 class="mxh">FEEL</h4><div class="mxcard">${FEEL.map(([k, cls, ico, name, sub]) => `<button class="${cls}" type="button" role="switch" data-h="${k}" aria-checked="${haptics[k] ? 'true' : 'false'}"><span class="mxl"><b>${ico} ${name}</b><small>${sub}</small></span><i class="rs-sw" aria-hidden="true"></i></button>`).join('')}</div>
    <button class="mxreset" type="button">RESET SOUND &amp; FEEL</button></div>`;
  let testT = 0;
  const show = (k, v) => { const r = el.querySelector(`input[data-k="${k}"]`); if (r) r.value = v; const t = el.querySelector(`[data-v="${k}"]`); if (t) t.textContent = v + '%'; };
  el.querySelectorAll('input[type=range]').forEach(r => r.addEventListener('input', () => {
    const k = r.dataset.k; setMix(k, r.value / 100); show(k, r.value);
    const now = performance.now(); if (now - testT > 160 && TEST[k]) { testT = now; try { initAudio(); sfx(TEST[k], null, 0.7); } catch (e) {} }      // (a little sound so you can hear the level)
  }));
  const sws = [...el.querySelectorAll('[data-h]')], mark = () => { for (const s of sws) s.setAttribute('aria-checked', haptics[s.dataset.h] ? 'true' : 'false'); };
  for (const s of sws) s.addEventListener('click', () => { haptics[s.dataset.h] = !haptics[s.dataset.h]; mark(); });
  el.querySelector('.mxreset').addEventListener('click', () => {
    for (const k of Object.keys(MIX_DEFAULTS)) { setMix(k, MIX_DEFAULTS[k]); show(k, Math.round(MIX_DEFAULTS[k] * 100)); }
    if (!haptics.on) haptics.on = true; if (!haptics.shake) haptics.shake = true; mark();
    try { initAudio(); sfx('ding', null, 0.7); } catch (e) {}
  });
}
// (the selectors name the two places it's built: the pause menu's buttons are styled on #pause, which would win otherwise)
const IN = ':is(#pause-mix-body, #set-mix) .mixui';
export const MIX_CSS = `
${IN} { display: flex; flex-direction: column; text-align: left; color: var(--m-cream, #fff); }
${IN} .mxh { margin: 16px 4px 8px; font: 900 12px "Arial Black", Arial, sans-serif; letter-spacing: 1.5px; color: var(--m-brass, #f0b440); text-align: left; }
${IN} .mxh:first-child { margin-top: 8px; }
${IN} .mxcard { background: var(--m-card, rgba(10,16,50,0.92)); border: 1px solid var(--m-hair, rgba(255,255,255,0.22)); border-radius: 16px; padding: 2px 14px; }
${IN} .mx { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 2px 8px; padding: 10px 0 4px; font: 800 14px Arial, sans-serif; color: var(--m-cream, #fff); }
${IN} .mx + .mx { border-top: 1px solid var(--m-hair, rgba(255,255,255,0.15)); }
${IN} .mxn { min-width: 0; }
${IN} .mxv { color: var(--m-brass, #f0b440); font-weight: 900; font-variant-numeric: tabular-nums; }
${IN} input[type=range] { grid-column: 1 / -1; width: 100%; height: 28px; margin: 0; accent-color: var(--m-brass, #f0b440); }
${IN} .mxbuzz { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 60px; box-sizing: border-box; margin: 0; padding: 10px 0; border: 0; border-radius: 0; background: none; color: var(--m-cream, #fff); font: inherit; text-align: left; cursor: pointer; }
${IN} .mxbuzz + .mxbuzz { border-top: 1px solid var(--m-hair, rgba(255,255,255,0.15)); }
${IN} .mxl { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
${IN} .mxl b { font: 800 15px Arial, sans-serif; color: var(--m-cream, #fff); }
${IN} .mxl small { font: 600 12px/1.3 Arial, sans-serif; color: var(--m-cream2, #c9d3ff); }
${IN} .mxreset { display: block; width: auto; align-self: center; margin: 16px 0 4px; padding: 10px 18px; border-radius: 14px; border: 2px solid var(--m-line, #fff); background: var(--m-fill, #222a55); color: var(--m-cream, #fff); font: 900 12px Arial, sans-serif; letter-spacing: 0.8px; box-shadow: none; cursor: pointer; }
`;
