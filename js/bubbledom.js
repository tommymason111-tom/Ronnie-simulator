// SPEECH BUBBLES ON A PHONE OR A COMPUTER: the page's own text, sharp at any size (2.31.267; the owner: the words looked
// grainy on an iPhone). The game's 3D view is drawn at up to 1.75 pixels a point (js/quality.js) and an iPhone's screen
// has 3, so words drawn in it can never be sharp there. So on a screen each bubble is a few page elements, laid over the
// game at the very spot its sprite would be drawn (character.js place, the same box, its tail to the same tip), in a
// layer straight after the game's canvas: everything of the HUD comes later on the page, so it's drawn over them.
// The sprite's still drawn, with no colour (colorWrite off): it's what says which camera a bubble's seen by. And it's
// the sprite, coloured again, while a bubble's under one of the HUD's 3D notes (the banner, the attack card, the
// floating words), so that's drawn over it there too (UNDER_NOTE: for a moment after, so it doesn't flick between them).
// Nearer bubbles over further ones (bubblesight.js's order). A headset: the sprites only.
// layoutBubble is the one layout of a bubble's words, for this and for its sprite's picture (character.js drawBubble).
import { BOX, BUB_W, BUB_H, BUBBLE_FONT } from './bubblesight.js';
import { lineParts } from './narration.js';
import { wrap } from './textures.js';

// ---- the layout, in the bubble picture's own pixels (its box: BOX), whatever it's drawn on
const _g = document.createElement('canvas').getContext('2d');
const fit = (text, maxW, maxH, start, lineGap = 1.06, min = 10) => { let size = start, lines;
  for (; size > min; size -= 2) { _g.font = `900 ${size}px ${BUBBLE_FONT}`; lines = wrap(_g, text, maxW); if (lines.length * size * lineGap <= maxH && lines.every(l => _g.measureText(l).width <= maxW)) break; }
  return { lines, size, lineGap }; };
// (the speaker's name: a bold tab in their colour along the top, its letters white or black, whichever reads on it)
export const NAME = { x: 28, y: 14, h: 78, size: 60, pad: 26 };      // (about two-thirds the size of the words at their biggest)
export function nameInk(color) { _g.fillStyle = '#000'; _g.fillStyle = color || '#1f4fbf'; const c = _g.fillStyle, n = parseInt(c.slice(1), 16);
  if (!/^#[0-9a-f]{6}$/i.test(c)) return '#fff'; const ch = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = 0.2126 * ch(n >> 16 & 255) + 0.7152 * ch(n >> 8 & 255) + 0.0722 * ch(n & 255); return (1.05 / (L + 0.05) >= (L + 0.05) / 0.05) ? '#fff' : '#111'; }
// -> { chat, name, say: { x, y, w, h, lines, size, lineGap }, dir: { x, y, w, h, lines, size } | null }, x/y from the box's top left
export function layoutBubble(text, chat, name) {
  const B = BOX; if (chat) return { chat: true, name: null, say: { x: 40, y: 34, w: B.w - 80, h: B.h - 68, ...fit(text, B.w - 80, B.h - 68, 96) }, dir: null };
  const x = 28, y = NAME.y + NAME.h + 4, w = B.w - 56, h = B.h - y - 20, lp = lineParts(text);
  if (!lp.has) return { chat: false, name, say: { x, y, w, h, ...fit(text, w, h, 92) }, dir: null };
  const sh = h * 0.6, say = { x, y, w, h: sh, ...fit(lp.say || '…', w, sh, 80) };
  let f = 44, lines; do { _g.font = `italic 700 ${f}px Arial, sans-serif`; lines = wrap(_g, lp.dir, w - 16); f -= 2; } while (lines.length * (f + 6) > h * 0.4 && f > 16);
  return { chat: false, name, say, dir: { x, y: y + sh, w, h: h - sh, lines, size: f, lineGap: (f + 6) / f } };
}

// ---- the page's bubbles
let layer = null; const els = new Map(), UNDER_NOTE = 0.4;
const css = `#rs-bubbles { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; contain: strict; }
#rs-bubbles .rsb { position: absolute; left: 0; top: 0; font-family: ${BUBBLE_FONT}; font-weight: 900; color: #111; -webkit-font-smoothing: antialiased; }
#rs-bubbles .rsb-box { position: absolute; inset: calc(var(--s) * -5); box-sizing: border-box; background: #fff; border: max(1.5px, calc(var(--s) * 10)) solid #1f4fbf;
  border-radius: calc(var(--s) * 65); box-shadow: calc(var(--s) * 10) calc(var(--s) * 10) 0 rgba(0,0,0,0.25); }
#rs-bubbles .rsb-name { position: absolute; left: calc(var(--s) * ${NAME.x}); top: calc(var(--s) * ${NAME.y}); height: calc(var(--s) * ${NAME.h}); padding: 0 calc(var(--s) * ${NAME.pad});
  border-radius: calc(var(--s) * ${NAME.h / 2}); font-size: calc(var(--s) * ${NAME.size}); line-height: calc(var(--s) * ${NAME.h}); letter-spacing: .02em; white-space: nowrap; }
#rs-bubbles .rsb-t { position: absolute; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; white-space: pre; }
#rs-bubbles .rsb-dir { font-family: Arial, sans-serif; font-style: italic; font-weight: 700; color: #3a3a3a; }
#rs-bubbles svg { position: absolute; left: 0; top: 0; overflow: visible; }`;
function ensureLayer() {
  if (layer && layer.isConnected) return layer;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  layer = document.createElement('div'); layer.id = 'rs-bubbles'; layer.setAttribute('aria-hidden', 'true');
  const app = document.getElementById('app'); (app || document.body).appendChild(layer);      // (straight after the game's canvas: under all the HUD)
  return layer;
}
const block = (cls, a) => { const d = document.createElement('div'); d.className = 'rsb-t ' + cls;
  d.style.cssText = `left: calc(var(--s) * ${a.x}); top: calc(var(--s) * ${a.y}); width: calc(var(--s) * ${a.w}); height: calc(var(--s) * ${a.h}); font-size: calc(var(--s) * ${a.size}); line-height: ${a.lineGap};`;
  for (const l of a.lines) { const r = document.createElement('div'); r.textContent = l; d.appendChild(r); } return d; };
function build(c, e) {
  const u = c.bubble.userData, chat = c.bubbleStyle === 'chat', L = layoutBubble(c.bubbleText || '', chat, chat ? null : String(c.name || '').toUpperCase());
  const fill = chat ? '#0c0c10' : '#ffffff', edge = chat ? '#ffffff' : c.color;
  e.box.style.background = fill; e.box.style.borderColor = edge; e.words.textContent = '';
  if (L.name) { const n = document.createElement('div'); n.className = 'rsb-name'; n.textContent = L.name; n.style.background = c.color; n.style.color = nameInk(c.color);
    // (a player in a team mode: the tab's their team's colour, their own's a dot by the name, pcolors.js)
    if (c.nameDot) { const d = document.createElement('i'); d.className = 'rsb-dot'; d.style.cssText = `display:inline-block;width:calc(var(--s) * 40);height:calc(var(--s) * 40);border-radius:50%;background:${c.nameDot};box-shadow:0 0 0 calc(var(--s) * 5) #111;margin-right:calc(var(--s) * 16);vertical-align:middle`; n.prepend(d); }
    e.words.appendChild(n); }
  const say = block('rsb-say', L.say); say.style.color = chat ? '#fff' : '#111'; e.words.appendChild(say);
  if (L.dir) e.words.appendChild(block('rsb-dir', L.dir));
  e.tail[0].setAttribute('fill', edge); e.tail[1].setAttribute('fill', fill); u.domLayout = L;
}
function elFor(c) {
  let e = els.get(c); if (e) return e;
  const root = document.createElement('div'); root.className = 'rsb'; const box = document.createElement('div'); box.className = 'rsb-box';
  const words = document.createElement('div'); words.style.cssText = 'position: absolute; inset: 0;';      // (laid out from the box's own edge, as in its picture: the border's middle line)
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), tail = [0, 1].map(() => svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'polygon')));
  svg.setAttribute('width', '1'); svg.setAttribute('height', '1'); root.append(box, words, svg); ensureLayer().appendChild(root);      // (the tail over the box's border, its fill joining the box's)
  e = { root, box, words, svg, tail, key: null, st: {} }; els.set(c, e); return e;
}
const set = (e, k, v) => { if (e.st[k] !== v) { e.st[k] = v; if (k[0] === '-') e.root.style.setProperty(k, v); else e.root.style[k] = v; } };
const hide = (e) => set(e, 'display', 'none');
const sprite = (s, on) => { if (s.material.colorWrite !== on) { s.material.colorWrite = on; for (const w of s.userData.tail || []) w.material.colorWrite = on; } };
const _v = { x: 0, y: 0, z: 0 };
// (where a point's drawn by this camera, in the page's pixels; null behind it)
function onPage(p, cam, W, H) { const m = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements;
  const x = m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12], y = m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13], z = m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14];
  if (z > -0.05) return null; const nx = (P[0] * x + P[8] * z) / -z, ny = (P[5] * y + P[9] * z) / -z;
  _v.x = (nx + 1) / 2 * W; _v.y = (1 - ny) / 2 * H; _v.z = -z; return _v; }

// every frame (main.js arbitrateNotes): talk is bubblesight.js's list (furthest first), cam the screen's camera (null: a
// headset, the sprites only), notes the 3D notes' boxes on the page ({ x0, y0, x1, y1 }), W x H the page, dt the step
export function bubbleDom(chars, talk, cam, notes, W, H, dt = 1 / 60) {
  const on = !!cam && !globalThis.RS_BUBBLE_SPRITES; const seen = new Set();      // (RS_BUBBLE_SPRITES: tests measuring the sprites' own pixels)
  if (on) talk.forEach((s, i) => { s.userData.domZ = i + 1; });
  for (const c of chars) {
    const s = c.bubble; if (!s) continue; const u = s.userData, e = els.get(c);
    if (c.disposed) { if (e) { e.root.remove(); els.delete(c); } continue; }
    if (!on) { sprite(s, true); if (e) hide(e); continue; }
    const op = s.visible ? s.material.opacity : 0;
    if (op <= 0.003 || !u.domZ || !talk.includes(s)) { if (e) hide(e); continue; }
    const cm = u.cam && u.cam.isPerspectiveCamera ? u.cam : cam; cm.updateMatrixWorld();
    const c0 = onPage(s.position, cm, W, H); if (!c0) { if (e) hide(e); continue; }
    const cx = c0.x, cy = c0.y, z = c0.z, P = cm.projectionMatrix.elements, bw = s.scale.x * (BOX.w / BUB_W) * P[0] / z * W / 2, bh = s.scale.y * (BOX.h / BUB_H) * P[5] / z * H / 2;
    const box = { x0: cx - bw / 2, y0: cy - bh / 2, x1: cx + bw / 2, y1: cy + bh / 2 };
    // (under a 3D note (the banner, the attack card, a floating word): its sprite's drawn, under it, for a moment)
    if (notes.some(q => q.x0 < box.x1 && q.x1 > box.x0 && q.y0 < box.y1 && q.y1 > box.y0)) u.underNote = UNDER_NOTE; else u.underNote = Math.max(0, (u.underNote || 0) - dt);
    if (u.underNote > 0) { sprite(s, true); if (e) hide(e); continue; }
    sprite(s, false); const el = e || elFor(c); seen.add(c);
    const key = (c.bubbleStyle || '') + '|' + c.bubbleText + '|' + c.color + '|' + c.name + '|' + (c.nameDot || ''); if (el.key !== key) { el.key = key; build(c, el); }
    const k = bw / BOX.w, dpr = window.devicePixelRatio || 1, rp = (v) => Math.round(v * dpr) / dpr;
    set(el, 'display', 'block'); set(el, '--s', (Math.round(k * 2e4) / 2e4) + 'px'); set(el, 'width', rp(bw) + 'px'); set(el, 'height', rp(bh) + 'px');
    set(el, 'transform', `translate(${rp(box.x0)}px, ${rp(box.y0)}px)`); set(el, 'opacity', String(Math.round(op * 100) / 100)); set(el, 'zIndex', String(u.domZ));
    // the tail: from the bottom edge, as near over them as it goes (clear of the round corners), to the tip (character.js place)
    const t = u.tip && onPage(u.tip, cm, W, H), tx = t ? t.x : cx, ty = t ? t.y : box.y1;
    const half = (BOX.w / 2 - 74) * k, bx = Math.max(-half, Math.min(half, tx - cx)), len = Math.hypot(tx - cx - bx, ty - box.y1);
    if (ty - box.y1 < 2 * k || len < 4 * k) el.svg.style.display = 'none';
    else { el.svg.style.display = ''; const b0x = bw / 2 + bx, b0y = bh, hw = Math.min(40 * k, Math.max(18 * k, len * 0.35)), lx = tx - box.x0, ly = ty - box.y0;
      const pts = (a) => a.map(v => v.toFixed(2)).join(' ');
      el.tail[0].setAttribute('points', pts([b0x - hw, b0y, b0x + hw, b0y, lx, ly]));
      const ib = b0y - (10 * 0.5 + 5) * k, ihw = Math.max(2 * k, hw - 13 * k), dx = lx - b0x, dy = ly - b0y, dl = Math.hypot(dx, dy) || 1, ex = lx - dx / dl * 24 * k, ey = ly - dy / dl * 24 * k;
      el.tail[1].setAttribute('points', pts([b0x - ihw, ib, b0x + ihw, ib, ex, ey])); }
    u.domBox = box; }
  for (const [c, e] of els) if (!seen.has(c)) { if (chars.has && !chars.has(c)) { e.root.remove(); els.delete(c); } else hide(e); }      // (gone from the game: its elements too)
}
// (at a game's end: its people's bubbles, which hold them (and so the whole game) until the next one's first frame)
export function bubbleReset() { for (const e of els.values()) e.root.remove(); els.clear(); }
// (tests: the page bubble for a character, or null)
export const bubbleEl = (c) => { const e = els.get(c); return e && e.st.display === 'block' ? e.root : null; };
