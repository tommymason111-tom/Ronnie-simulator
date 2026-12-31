// KICK ABOUT: THE PITCH ON THE PAGE (css/fives.css .pt), for the sides (js/fives/hud.js pick: your six standing in their places, moved about by a finger) and the line-up (both sides' faces).
// A place is where somebody is in their side's list, 0 the keeper: the match stands them there itself (js/fives/data.js ROLE), so what's drawn is the formation that's played.
import { ROLE } from './data.js';
export const place = (i, flip = false) => { const r = ROLE[i]; if (!r) return 'in goal'; const w = r[0] * (flip ? -1 : 1); return `${r[1] < 0.35 ? 'at the back' : r[1] > 0.65 ? 'up front' : 'in the middle'}${Math.abs(w) < 0.2 ? '' : w < 0 ? ', on the left' : ', on the right'}`; };
// from the far end to the near one: whoever's nearer is drawn over whoever's behind
export const ORDER = ROLE.map((_, i) => i).sort((a, b) => (ROLE[b] ? ROLE[b][1] : 0) - (ROLE[a] ? ROLE[a][1] : 0));
// across the pitch, -1 to 1, and up it, 0 our own line to 1 the other lot's. (Spread out a bit more than the match has them, so nobody's stood on the one behind)
const UP = [[0, 0.05], [0.22, 0.285], [0.5, 0.55], [0.76, 0.75], [1, 0.95]], up = (d) => { let i = 1; while (i < UP.length - 1 && UP[i][0] < d) i++; const [a, p] = UP[i - 1], [b, q] = UP[i]; return p + (q - p) * (d - a) / (b - a); };
export const SPOT = ROLE.map(r => (r ? [r[0], up(r[1])] : [0, up(0)]));
// 2-2-1, from the back: however many stand level
export const SHAPE = Object.values(ROLE.slice(1).reduce((o, [, d]) => { o[Math.round(d * 100)] = (o[Math.round(d * 100)] || 0) + 1; return o; }, {})).join('-');
// (the grass is narrower at the far end: v is how far down it)
const wide = (v) => 0.351 + 0.149 * v, pc = (v) => (v * 100).toFixed(1) + '%';
// where on the picture somebody's feet go. half: only their own half of it (the line-up), 1 the near one, 2 the far one, looking back at us. flip: seen from the other end
export function spot(i, half = 0, flip = false) { const [x, d] = SPOT[i], k = half === 2 ? -1 : 1, q = half ? 0.055 + d * 0.5 : d, v = half === 2 ? q : 1 - q, u = (flip ? -x : x) * (half && Math.abs(x) > 0.3 ? 1.02 : 1); return { x: pc(0.5 + u * wide(v) * 0.94), v: pc(v), k, s: (0.88 + 0.16 * v).toFixed(3), wx: pc(half === 2 ? 1 - q : q), wv: pc(0.5 + u * 0.5) }; }
const bands = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const grass = () => `<svg class="gs" viewBox="0 0 390 400" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fvpt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c7a3c"/><stop offset="1" stop-color="#35a853"/></linearGradient></defs><path d="M58 0H332L390 400H0z" fill="url(#fvpt)"/>${bands(4, i => `<path d="M${58 - 14.5 * i} ${i * 100}H${332 + 14.5 * i}L${339.25 + 14.5 * i} ${i * 100 + 50}H${50.75 - 14.5 * i}z" fill="rgba(255,255,255,.07)"/>`)}<g fill="none" stroke="#f4f7ec" stroke-width="3" opacity=".85"><path d="M66 6H324L380 394H10z"/><path d="M40 200H350"/><ellipse cx="195" cy="200" rx="62" ry="38"/><path d="M130 394Q195 300 260 394M150 6Q195 62 240 6"/></g></svg>`;
// (from the side, for a screen that's wider than it's tall)
export const along = () => `<svg class="gs al" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden="true"><path d="M40 0H760L800 260H0z" fill="#2b9548"/>${bands(5, i => `<path d="M${40 + i * 144} 0h72L${i * 160 + 80} 260h-80z" fill="rgba(255,255,255,.07)"/>`)}<g fill="none" stroke="#f4f7ec" stroke-width="2.5" opacity=".8"><path d="M46 5H754L790 254H10z"/><path d="M400 5V254"/><ellipse cx="400" cy="130" rx="66" ry="52"/><path d="M34 80Q120 130 20 190M766 80Q680 130 780 190"/></g></svg>`;

// SOMEBODY MOVED BY A FINGER, on the sides' pitch: picked up, whoever they're over lit up, let go on them and the two change places (drop(from, to), each a button's data-a). Less than a nudge is a tap,
// and the button answers that itself. scr: the page's full screen; can(b): this one may be moved now
export function movable(scr, { can, drop, blip }) {
  let d = null, done = -1e9; const off = []; const on = (e, f, o) => { scr.addEventListener(e, f, o); off.push(() => scr.removeEventListener(e, f, o)); };
  const over = (x, y) => { let best = null, bd = 1e9; for (const b of scr.querySelectorAll('.pt .mn')) { if (b === d.b) continue; const r = b.getBoundingClientRect(), dx = (r.left + r.right) / 2 - x, dy = (r.top + r.bottom) / 2 - y, q = Math.hypot(dx, dy * 0.8); if (q < Math.max(r.width, 44) * 0.95 && q < bd) { bd = q; best = b; } } if (best) return best; const e = document.elementFromPoint(x, y), c = e && e.closest && e.closest('.gb .fv-c'); return c && c !== d.b && scr.contains(c) && !c.disabled ? c : null; };
  const light = (b) => { if (d.to === b) return; if (d.to) d.to.classList.remove('over'); d.to = b; if (b) b.classList.add('over'); };
  const end = () => { if (!d) return; light(null); d.b.classList.remove('up'); if (d.g) d.g.remove(); d = null; };
  on('pointerdown', (e) => { done = -1e9; if (d || e.button > 0) return; const b = e.target.closest('.pt .mn, .pv .gb .fv-c'); if (!b || b.disabled || b.classList.contains('none') || !can(b)) return; d = { b, id: e.pointerId, x: e.clientX, y: e.clientY, g: null, to: null }; });
  on('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; if (!d.g) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return; try { d.b.setPointerCapture(d.id); } catch (x) {} const im = d.b.querySelector('img'), r = im.getBoundingClientRect(), g = d.g = document.createElement('div'); g.className = 'gh' + (d.b.classList.contains('mn') ? ' bd' : ''); g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.append(im.cloneNode()); scr.append(g); d.b.classList.add('up'); blip(); }
    e.preventDefault(); d.g.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -62%)`; light(over(e.clientX, e.clientY)); });
  on('pointerup', (e) => { if (!d || e.pointerId !== d.id) return; const { b, to, g } = d; if (g) done = performance.now(); end(); if (g && to) drop(b.dataset.a, to.dataset.a); });
  // (a finger's let go of by the picture it came down on as it's taken by the button: that isn't the end of it)
  for (const k of ['pointercancel', 'lostpointercapture']) on(k, (e) => { if (d && e.pointerId === d.id && (k === 'pointercancel' || (d.g && e.target === d.b))) end(); });
  // (letting go is a click too, on whoever was picked up: that isn't a tap)
  on('click', (e) => { if (performance.now() - done < 400) { done = -1e9; e.stopPropagation(); e.preventDefault(); } }, true);
  return { stop: end, get moving() { return !!(d && d.g); }, dispose() { end(); for (const f of off) f(); } };
}
