// CONTROLLERS (the Gamepad API: a PS5's, an Xbox's, any other, by Bluetooth or a lead). Written for KICK ABOUT, for any mode to use:
//   const p = readPad();             once a frame. null with no controller (nothing's looked at till one says hello)
//   p.lx p.ly p.rx p.ry (-1..1, a dead zone taken off), p.b.a ... (0..1), p.kind 'ps' | 'xb'
//   const off = onPad((name, down, gone) => ...)   a button going down or coming up, told by readPad() (gone: it didn't come up, the controller went). off() to stop
//   glyph(name, kind)                what to draw for it on the screen; rumble(strong, weak, ms)
//   padDir()                         the left stick as a menu's arrows: 'up' | 'down' | 'left' | 'right' as it's pushed and again while it's held, else ''
//   padMenu(root, k, back)           a menu worked with it: arrows go to the nearest button that way, a presses it, b is back() (or its .bk / .pback)
// The names are by place, not by letter: a = the bottom one (cross, A), b = right (circle, B), x = left (square, X), y = top (triangle, Y)
const ORDER = ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'back', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'];
const GLYPH = { ps: { a: '✕', b: '○', x: '□', y: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', start: 'OPTIONS' }, xb: { a: 'A', b: 'B', x: 'X', y: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', start: 'MENU' } };
const P = { on: false, kind: 'xb', i: -1, lx: 0, ly: 0, rx: 0, ry: 0, b: Object.fromEntries(ORDER.map(k => [k, 0])), used: 0 }, was = {}, subs = new Set();
let here = 0, wired = false;
function wire() { if (wired || typeof window === 'undefined') return; wired = true;
  window.addEventListener('gamepadconnected', () => { here++; }); window.addEventListener('gamepaddisconnected', () => { here = Math.max(0, here - 1); if (!here) drop(); });
  try { for (const g of (navigator.getGamepads && navigator.getGamepads()) || []) if (g) here++; } catch (e) {} }
function drop() { P.on = false; P.i = -1; P.lx = P.ly = P.rx = P.ry = 0; for (const k of ORDER) { P.b[k] = 0; if (was[k]) { was[k] = 0; tell(k, false, true); } } }
function tell(k, down, gone = false) { for (const f of [...subs]) try { f(k, down, gone); } catch (e) { console.warn('pad', e); } }
const dead = (v) => { const a = Math.abs(v || 0); return a < 0.14 ? 0 : Math.sign(v) * Math.min(1, (a - 0.14) / 0.8); };
// (an iPhone calls an Xbox one 'Xbox Wireless Controller': a PS4's is a 'Wireless Controller' and nothing else)
export const padKind = (id) => (/xbox|045e|xinput/i.test(id) ? 'xb' : /054c|playstation|dualsense|dualshock|wireless controller/i.test(id) ? 'ps' : 'xb');
export function readPad() {
  if (!wired) wire(); if (!here) return null;
  let g = null; try { const L = navigator.getGamepads(); g = P.i >= 0 && L[P.i] && L[P.i].connected ? L[P.i] : null; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q && q.connected && q !== g && q.buttons.some(b => b.pressed)) { g = q; break; } } if (!g) for (const q of L) if (q && q.connected) { g = q; break; } } catch (e) {}
  if (!g) { if (P.on) drop(); return null; }
  if (g.index !== P.i) { P.i = g.index; P.kind = padKind(g.id); } P.on = true;
  const A = g.axes; P.lx = dead(A[0]); P.ly = dead(A[1]); P.rx = dead(A[2]); P.ry = dead(A[3]);
  for (let i = 0; i < ORDER.length; i++) { const k = ORDER[i], b = g.buttons[i], v = b ? (b.pressed ? Math.max(0.5, b.value) : b.value > 0.3 ? b.value : 0) : 0; P.b[k] = v; const d = v > 0 ? 1 : 0; if (d !== (was[k] || 0)) { was[k] = d; if (d) P.used = performance.now(); tell(k, !!d); } }
  if (P.lx || P.ly || P.rx || P.ry) P.used = performance.now(); return P;
}
let dir = '', dirAt = 0;
export function padDir() {
  const a = Math.abs(P.lx), b = Math.abs(P.ly), d = !P.on || Math.max(a, b) < 0.55 ? '' : a > b ? (P.lx > 0 ? 'right' : 'left') : P.ly > 0 ? 'down' : 'up', t = performance.now();
  if (d !== dir) { dir = d; dirAt = t + 380; return d; } if (d && t > dirAt) { dirAt = t + 150; return d; } return ''; }
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, seen = (e) => { if (e.disabled || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })) ? r : null; };
export function padMenu(root, k, back, first) {
  const L = [...root.querySelectorAll('button, input[type=range], [data-a]')].map(e => ({ e, r: seen(e) })).filter(o => o.r); if (!L.length) return; const c = L.find(o => o.e === document.activeElement), go = (e) => { e.focus({ preventScroll: true }); if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); };
  if (k === 'b') { const b = L.find(o => o.e.matches('.bk, .pback')); if (back) back(); else if (b) b.e.click(); return; }
  if (!c) { if (WAY[k] || k === 'a') go((first && L.find(o => o.e.matches(first)) || L[0]).e); return; } if (k === 'a') { c.e.click(); if (!root.contains(document.activeElement) && c.e.isConnected && seen(c.e)) c.e.focus({ preventScroll: true }); return; } const V = WAY[k]; if (!V) return;
  if (c.e.type === 'range' && V[0]) { const v = c.e, s = (+v.max - +v.min) / 10 || 1; v.value = +v.value + V[0] * s; v.dispatchEvent(new Event('input', { bubbles: true })); v.dispatchEvent(new Event('change', { bubbles: true })); return; }
  // (how far on it is that way, edge to edge, and twice over for how far off to the side: a wide button's as near as its nearest part)
  const a = c.r, mx = a.left + a.width / 2, my = a.top + a.height / 2; let best = null, bs = 1e9; for (const { e, r } of L) { if (e === c.e) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2, f = (x - mx) * V[0] + (y - my) * V[1]; if (f < 6) continue;
    const gap = V[0] ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), off = V[0] ? Math.abs(y - my) : Math.abs(x - mx), on = Math.max(0, V[0] ? (V[0] > 0 ? r.left - a.right : a.left - r.right) : V[1] > 0 ? r.top - a.bottom : a.top - r.bottom), s = on + gap * 4 + off * 0.35; if (s < bs) { bs = s; best = e; } } if (best) go(best); }
export const onPad = (fn) => { wire(); subs.add(fn); return () => subs.delete(fn); };
export const glyph = (name, kind = P.kind) => (GLYPH[kind] || GLYPH.xb)[name] || name.toUpperCase();
export function rumble(strong = 0.6, weak = 0.6, ms = 160) { if (!P.on) return; try { const g = navigator.getGamepads()[P.i], v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => {}); } catch (e) {} }
