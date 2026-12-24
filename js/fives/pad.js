// CONTROLLERS (the Gamepad API: a PS5's, an Xbox's, any other, by Bluetooth or a lead). Written for 5-A-SIDE, for any mode to use:
//   const p = readPad();             once a frame. null with no controller (nothing's looked at till one says hello)
//   p.lx p.ly p.rx p.ry (-1..1, a dead zone taken off), p.b.a ... (0..1), p.kind 'ps' | 'xb'
//   const off = onPad((name, down) => ...)   a button going down or coming up, told by readPad(). off() to stop
//   glyph(name, kind)                what to draw for it on the screen; rumble(strong, weak, ms)
// The names are by place, not by letter: a = the bottom one (cross, A), b = right (circle, B), x = left (square, X), y = top (triangle, Y)
const ORDER = ['a', 'b', 'x', 'y', 'l1', 'r1', 'l2', 'r2', 'back', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'];
const GLYPH = { ps: { a: '✕', b: '○', x: '□', y: '△', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', start: 'OPTIONS' }, xb: { a: 'A', b: 'B', x: 'X', y: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', start: 'MENU' } };
const P = { on: false, kind: 'xb', i: -1, lx: 0, ly: 0, rx: 0, ry: 0, b: Object.fromEntries(ORDER.map(k => [k, 0])), used: 0 }, was = {}, subs = new Set();
let here = 0, wired = false;
function wire() { if (wired || typeof window === 'undefined') return; wired = true;
  window.addEventListener('gamepadconnected', () => { here++; }); window.addEventListener('gamepaddisconnected', () => { here = Math.max(0, here - 1); if (!here) drop(); });
  try { for (const g of (navigator.getGamepads && navigator.getGamepads()) || []) if (g) here++; } catch (e) {} }
function drop() { P.on = false; P.i = -1; P.lx = P.ly = P.rx = P.ry = 0; for (const k of ORDER) { P.b[k] = 0; if (was[k]) { was[k] = 0; tell(k, false); } } }
function tell(k, down) { for (const f of [...subs]) try { f(k, down); } catch (e) { console.warn('pad', e); } }
const dead = (v) => { const a = Math.abs(v || 0); return a < 0.14 ? 0 : Math.sign(v) * Math.min(1, (a - 0.14) / 0.8); };
export function readPad() {
  if (!wired) wire(); if (!here) return null;
  let g = null; try { const L = navigator.getGamepads(); g = P.i >= 0 && L[P.i] && L[P.i].connected ? L[P.i] : null; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q && q.connected && q !== g && q.buttons.some(b => b.pressed)) { g = q; break; } } if (!g) for (const q of L) if (q && q.connected) { g = q; break; } } catch (e) {}
  if (!g) { if (P.on) drop(); return null; }
  if (g.index !== P.i) { P.i = g.index; P.kind = /054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id) ? 'ps' : 'xb'; } P.on = true;
  const A = g.axes; P.lx = dead(A[0]); P.ly = dead(A[1]); P.rx = dead(A[2]); P.ry = dead(A[3]);
  for (let i = 0; i < ORDER.length; i++) { const k = ORDER[i], b = g.buttons[i], v = b ? (b.pressed ? Math.max(0.5, b.value) : b.value > 0.3 ? b.value : 0) : 0; P.b[k] = v; const d = v > 0 ? 1 : 0; if (d !== (was[k] || 0)) { was[k] = d; if (d) P.used = performance.now(); tell(k, !!d); } }
  if (P.lx || P.ly || P.rx || P.ry) P.used = performance.now(); return P;
}
export const onPad = (fn) => { wire(); subs.add(fn); return () => subs.delete(fn); };
export const glyph = (name, kind = P.kind) => (GLYPH[kind] || GLYPH.xb)[name] || name.toUpperCase();
export function rumble(strong = 0.6, weak = 0.6, ms = 160) { if (!P.on) return; try { const g = navigator.getGamepads()[P.i], v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => {}); } catch (e) {} }
