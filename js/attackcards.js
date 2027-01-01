// THE ATTACK CARDS ON A PHONE OR A COMPUTER (owner, 2026-12-29: "I want each one to have an animation too it so it's
// interactive like Ben having the plane fly in from the side"). Each of the 16 is made of its own pieces (the ball, every
// letter, the strip), and each piece moves by itself: about half a second in, its own thing while it's up, 0.3 s out.
//  - The pieces are pictures drawn at 3x (tools/cards: assets/cards/<attack>.webp, js/attackcardart.js), put on the page as
//    their own elements, so they're sharp at the screen's own pixels, over the game and under the buttons.
//  - A piece's move is a plain sum of the time (js/attackcardmoves.js), worked out beforehand into keyframes the browser's
//    compositor plays by itself: only transform and opacity (and a drawn line's dash), so it costs the game nothing a frame
//    and stays smooth when the game drops one.
//  - READY BEFORE IT'S WANTED: ready(keys) fetches (the squad here), warm(key) decodes and builds one (modes.js: whoever's next,
//    a few seconds before). One card's worth at a time is ever held; it's let go of the moment it's gone.
// attackfx.js showCard / updateCard run it and keep its clock (cardT). The headset has its own card (attackfx.js).
import { ART, MINI } from './attackcardart.js';
import { MOVES } from './attackcardmoves.js';

const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);      // (a name from another player's game is only ever looked up, never trusted)
const LEN = 3.4, STEP = 1 / 60, OUT = 0.3, PX = 3, now = () => performance.now();
export { OUT as CARD_OUT };
const DEF = { x: 0, y: 0, r: 0, s: 1, sx: 1, sy: 1, k: 0, o: 1 };

// ---------------------------------------------------------------- a move worked out into keyframes
// f(t) -> { x, y, r (degrees), s, sx, sy, k (skewY, degrees), o }: sampled 60 times a second, then only the frames a straight
// line between its neighbours doesn't already give. b: where the piece stands { x, y, r }
const TOL = [0.22, 0.22, 0.16, 0.004, 0.004, 0.12, 0.02];
// wrap: x goes round and round (the mirror ball's glass): it's taken off in whole turns, at the very moment, never slid back
function frames(f, b, len, wrap = 0) {
  const n = Math.round(len / STEP), V = [];
  for (let i = 0; i <= n; i++) { const q = f(i * STEP) || DEF, s = q.s ?? 1; V.push([b.x + (q.x || 0), b.y + (q.y || 0), b.r + (q.r || 0), s * (q.sx ?? 1), s * (q.sy ?? 1), q.k || 0, q.o ?? 1]); }
  const keep = [0]; let a = 0;
  while (a < n) {      // (as far as a straight line will go)
    let e = a + 1; for (let j = a + 2; j <= n; j++) { let ok = true; for (let m = a + 1; ok && m < j; m++) { const u = (m - a) / (j - a); for (let c = 0; c < 7; c++) if (Math.abs(V[a][c] + (V[j][c] - V[a][c]) * u - V[m][c]) > TOL[c]) { ok = false; break; } } if (!ok) break; e = j; if (j - a > 40) break; }
    keep.push(e); a = e; }
  const same = (c) => V.every(v => Math.abs(v[c] - V[0][c]) < 1e-4), sk = !same(5) || V[0][5], op = !same(6) || V[0][6] !== 1, still = [0, 1, 2, 3, 4, 5, 6].every(same);
  const css = (v) => `translate(${v[0].toFixed(2)}px,${v[1].toFixed(2)}px) rotate(${v[2].toFixed(2)}deg)${sk ? ` skewY(${v[5].toFixed(2)}deg)` : ''} scale(${v[3].toFixed(4)},${v[4].toFixed(4)})`;
  const key = (at, v) => { const q = { offset: at, transform: css(v) }; if (op) q.opacity = Math.max(0, Math.min(1, v[6])).toFixed(3); return q; };
  if (wrap && !still) { const K = [], turn = (v) => Math.ceil(v[0] / wrap - 1e-9), less = (v, m) => [v[0] - m * wrap, ...v.slice(1)];
    for (let i = 0; i < keep.length; i++) { const v = V[keep[i]], u = V[keep[i - 1]]; if (u) for (let m = turn(u); m > turn(v); m--) { const w = ((m - 1) * wrap - u[0]) / (v[0] - u[0]), o = (keep[i - 1] + (keep[i] - keep[i - 1]) * w) / n, c = u.map((q, j) => q + (v[j] - q) * w); K.push(key(o, less(c, m)), key(o, less(c, m - 1))); } K.push(key(keep[i] / n, less(v, turn(v)))); }
    return { K, still, op }; }
  const K = (still ? [0] : keep).map(i => key(i / n, V[i]));
  return { K, still, op };
}

// ---------------------------------------------------------------- one card, built and waiting
class Stage {
  // pic: the picture of its pieces; q: its size against the file's; dens: the screen's own pixels to a card unit
  constructor(key, pic, q, dens) {
    this.key = key; this.art = ART[key]; this.pic = pic; this.q = q; this.dens = dens; this.ins = []; this.outs = []; this.films = []; this.cvs = []; this.outAt = -1; this.on = false; this.jobs = [];
    this.root = this.div(null); this.root.className = 'ac-fit';
    MOVES[key](this);
  }
  // the heavy part (a picture's piece drawn, a move worked out) is a list of small jobs, done a few milliseconds at a time
  // between the game's frames; all at once if the card's wanted this instant. -> true when there's nothing left
  build(ms = 1e9) { const t = now(); while (this.jobs.length) { this.jobs.shift()(); if (now() - t > ms) return !this.jobs.length; } if (!this.films.length) this.shut(); return true; }
  shut() { if (this.pic && this.pic.close) this.pic.close(); this.pic = null; }
  div(par) { const e = document.createElement('div'); if (par) par.appendChild(e); return e; }
  // a move on an element: worked out now, played later
  move(el, f, b, len, L, wrap) { this.jobs.push(() => this.work(el, f, b, len, L, wrap)); }
  work(el, f, b, len, L, wrap) { const { K, still, op } = frames(f, b, len, wrap); el.style.transform = K[0].transform; if (op) el.style.opacity = K[0].opacity; if (still && !op) return;
    el.style.willChange = op ? 'transform,opacity' : 'transform'; if (still) return; const a = el.animate(K, { duration: len * 1000, fill: 'both', easing: 'linear' }); a.pause(); L.push(a); }
  // put it where it belongs, with its way in (and idling) and its way out: the way out goes on a wrapper, so it carries on from wherever the piece has got to
  put(el, o) { const b = { x: o.x || 0, y: o.y || 0, r: o.r || 0 }; let top = el;
    if (o.out) { top = this.div(null); top.style.transformOrigin = `${b.x + (o.ox || 0)}px ${b.y + (o.oy || 0)}px`; top.appendChild(el); this.move(top, o.out, { x: 0, y: 0, r: 0 }, OUT, this.outs); }
    if (o.in) this.move(el, o.in, b, LEN, this.ins, o.wrap); else el.style.transform = `translate(${b.x}px,${b.y}px) rotate(${b.r}deg) scale(${o.s || 1})`;
    if (o.o != null && !o.in) el.style.opacity = o.o; (o.par || this.root).appendChild(top); return el; }
  // a group: { x, y, r, in, out, par }; what's in it is placed from its own middle
  g(o = {}) { return this.put(this.div(null), o); }
  // one of its pieces, the same options; the point it turns about is its own (attackcardart.js) unless at: [x, y]
  canvas(n, sx = 0, sw = null) { const a = this.art[n], k = a[6] || 1 / PX, c = document.createElement('canvas'), w0 = sw == null ? a[2] : sw, w = w0 * k, h = a[3] * k; c.width = Math.max(1, Math.round(w * this.dens)); c.height = Math.max(1, Math.round(h * this.dens));
    c.style.cssText = `left:${(a[4] + sx * k).toFixed(2)}px;top:${a[5]}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px`; this.jobs.push(() => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.pic, (a[0] + sx) * this.q, a[1] * this.q, w0 * this.q, a[3] * this.q, 0, 0, c.width, c.height); }); this.cvs.push(c); return c; }
  p(n, o = {}) { const a = this.art[n], c = this.canvas(n), at = o.at || (a.length > 7 ? [a[7], a[8]] : [a[4] + a[2] * (a[6] || 1 / PX) / 2, a[5] + a[3] * (a[6] || 1 / PX) / 2]); c.style.transformOrigin = `${(at[0] - a[4]).toFixed(2)}px ${(at[1] - a[5]).toFixed(2)}px`;
    return this.put(c, { ...o, ox: at[0], oy: at[1] }); }
  // a name: every letter's ink first, then every face. f(i) -> that letter's options
  word(n, f, par) { let k = 0; while (this.art[n + k + 'i']) k++; for (const c of 'if') for (let i = 0; i < k; i++) this.p(n + i + c, { par, ...f(i, k) }); }
  letters(n) { const L = []; for (let i = 0; this.art[n + i + 'f']; i++) L.push(this.art[n + i + 'f'][7]); return L; }
  // a window: what's in it shows only inside { x, y, w, h, rad }. p(t) opens it from the left (as far as p), or with shut: closes it from the left
  win(R, o = {}) { const w = this.div(null), i = this.div(w); w.style.cssText = `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;overflow:hidden;will-change:transform;${R.rad ? `border-radius:${R.rad}px;` : ''}`; i.style.cssText = `left:${-R.x}px;top:${-R.y}px`;
    const L = o.out ? this.outs : this.ins, f = o.p || o.out, len = o.out ? OUT : LEN, z = { x: 0, y: 0, r: 0 };
    if (f) { const d = (t) => o.shut ? f(t) : f(t) - R.w; this.move(w, (t) => ({ x: d(t) }), z, len, L); this.move(i, (t) => ({ x: -d(t) }), z, len, L); }
    (o.par || this.root).appendChild(w); return i; }
  // a picture cut into n upright slices that ride a wave, d(x, t) -> how far down
  ribbon(n, k, d, o = {}) { const a = this.art[n], g = this.g(o), W = a[2];
    for (let i = 0; i < k; i++) { const x0 = Math.floor(W * i / k), x1 = Math.min(W, Math.ceil(W * (i + 1) / k) + 3), c = this.canvas(n, x0, x1 - x0), u0 = a[4] + x0 / PX, w = (x1 - x0) / PX, m = u0 + w / 2, h = W / k / PX; c.style.transformOrigin = '50% 50%';
      this.put(c, { par: g, in: (t) => { const p = d(m - h / 2, t), q = d(m + h / 2, t); return { y: (p + q) / 2, k: Math.atan((q - p) / h) * 57.2958 }; } }); }
    return g; }
  // a line drawn as you watch (chalk): from t0 for len seconds
  line(d, t0, len, o = {}) { const e = document.createElement('div'), T = LEN; e.innerHTML = `<svg width="1" height="1" style="overflow:visible"><path d="${d}" pathLength="1" fill="none" stroke="${o.c || '#fff'}" stroke-width="${o.w || 5.5}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 2" stroke-dashoffset="1.02" opacity="0"/></svg>`; (o.par || this.root).appendChild(e);
    const a = e.querySelector('path').animate([{ offset: 0, strokeDashoffset: 1.02, opacity: 0 }, { offset: t0 / T, strokeDashoffset: 1.02, opacity: 0 }, { offset: Math.min(1, t0 / T + 0.0001), strokeDashoffset: 1, opacity: 0.95, easing: 'ease-in-out' }, { offset: (t0 + len) / T, strokeDashoffset: 0, opacity: 0.95 }, { offset: 1, strokeDashoffset: 0, opacity: 0.95 }], { duration: T * 1000, fill: 'both' }); a.pause(); this.ins.push(a); return e; }
  // a run of pictures, one at a time (Connor's jig): f(t) -> which. Drawn again only when it changes
  film(names, f, o = {}) { const A = names.map(n => this.art[n]), k = A[0][6] || 1 / PX, x0 = Math.min(...A.map(a => a[4])), y0 = Math.min(...A.map(a => a[5])), x1 = Math.max(...A.map(a => a[4] + a[2] * k)), y1 = Math.max(...A.map(a => a[5] + a[3] * k)), c = document.createElement('canvas'), s = (o.scale || 1), D = this.dens * s;
    c.width = Math.round((x1 - x0) * D); c.height = Math.round((y1 - y0) * D); c.style.cssText = `left:${x0 * s}px;top:${y0 * s}px;width:${(x1 - x0) * s}px;height:${(y1 - y0) * s}px`; c.style.transformOrigin = `${-x0 * s}px ${-y0 * s}px`; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; this.cvs.push(c);
    const film = { last: -1, at: (t) => { const i = f(t); if (i === film.last || !this.pic) return; film.last = i; const a = A[i]; g.clearRect(0, 0, c.width, c.height); g.drawImage(this.pic, a[0] * this.q, a[1] * this.q, a[2] * this.q, a[3] * this.q, (a[4] - x0) * D, (a[5] - y0) * D, a[2] * k * D, a[3] * k * D); if (o.tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = o.tint; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; } } }; film.at(0); this.films.push(film);
    return this.put(c, o); }

  // ---- playing it
  play(L, at = 0) { const t0 = document.timeline && document.timeline.currentTime; for (const a of L) { a.currentTime = at; a.play(); if (t0 != null && !at) try { a.startTime = t0; } catch (e) {} } }      // (all on the one clock)
  start(hand) { this.on = true; if (!hand) this.play(this.ins); }
  leave(hand) { if (this.outAt >= 0) return; this.outAt = 0; if (!hand) this.play(this.outs); }
  at(t, out, hand) { for (const f of this.films) f.at(t);
    if (hand) { for (const a of this.ins) { a.pause(); a.currentTime = Math.min(LEN, t) * 1000; } if (out >= 0) for (const a of this.outs) { a.pause(); a.currentTime = Math.min(OUT, out) * 1000; } return; }
    // (the game stepped on faster than the clock on the wall: a test, a tab that was away. Never put back)
    const a = this.ins[0]; if (a && a.currentTime != null && t * 1000 - a.currentTime > 140) for (const b of this.ins) b.currentTime = Math.min(LEN, t) * 1000; }
  hold(on) { for (const a of [...this.ins, ...(this.outAt >= 0 ? this.outs : [])]) { if (on) { if (a.playState === 'running') { a.pause(); a.__held = true; } } else if (a.__held) { a.__held = false; a.play(); } } }
  // the box it fills when it's settled, in card units (its loose bits don't count: they're gone in a moment)
  get box() { return BOX[this.key]; }
  gone() { this.jobs = []; for (const a of [...this.ins, ...this.outs]) try { a.cancel(); } catch (e) {} this.ins = []; this.outs = []; this.films = []; this.root.remove(); for (const c of this.cvs) c.width = c.height = 0; this.cvs = []; this.shut(); }
}
// what each takes up settled: [left, top, right, bottom]. A strip runs off both sides of a phone held upright
const BOX = { trip: [-232, -84, 232, 74], tackle: [-232, -106, 232, 98], beer: [-196, -74, 196, 100], dating: [-190, -104, 180, 104], pepsi: [-216, -112, 236, 106], jig: [-162, -182, 162, 152], siu: [-218, -92, 226, 108], bbq: [-152, -202, 152, 142], rod: [-146, -184, 152, 146],
  diet: [-232, -78, 236, 106], knee: [-230, -96, 230, 70], flash: [-236, -100, 236, 96], oasis: [-234, -132, 234, 128], nutmeg: [-230, -80, 230, 82], turkey: [-184, -92, 186, 118], worm: [-168, -124, 166, 66] };

// ---------------------------------------------------------------- somebody else's: the little one (attackfx.js showMini, #atk-mini)
// that card's colours, its one thing (attackcardart.js MINI: a drawing 48 by 48, its middle at 0,0) and how that moves: a way
// in, then what it keeps doing. [the card, its edge, the words]
const LOOK = { trip: ['#fff4da', '#ecd2a0', '#8d5a2b', '#4a2a10', 'drop', 'bounce'], tackle: ['#37a04a', '#1c6b2d', '#6b4223', '#fff', 'left', 'rock'], beer: ['#f4a51c', '#b8660a', '#fff6df', '#fff', 'pop', 'tip'], dating: ['#ff5d8f', '#d6306a', '#fff', '#fff', 'pop', 'beat'],
  pepsi: ['#2450d8', '#0f2378', '#e53935', '#fff', 'drop', 'fizz'], jig: ['#1d9c5b', '#0c5c37', '#ff8a3c', '#fff', 'spin', 'jig'], siu: ['#0a7f3f', '#04512a', '#ffcc29', '#fff', 'drop', 'jump'], bbq: ['#4a2c2a', '#231313', '#e8432c', '#fff', 'drop', 'hop'],
  rod: ['#1c8fe0', '#0b4f8f', '#ffffff', '#fff', 'line', 'swing'], diet: ['#ffd83a', '#f2b90c', '#4f9a26', '#33290a', 'left', 'rock'], knee: ['#0f3b2c', '#061d16', '#8fd3ff', '#fff', 'pop', 'beat'], flash: ['#2c2c36', '#14141b', '#ffffff', '#fff', 'pop', 'flash'],
  oasis: ['#fff8e4', '#f1e2ba', '#2b1a3a', '#3a1a04', 'spin', 'strum'], nutmeg: ['#148259', '#0b5a3d', '#e3b26a', '#fff', 'left', 'hop'], turkey: ['#ffffff', '#dbe7f5', '#e30a17', '#22183a', 'plane', 'hover'], worm: ['#5b2a92', '#2a1150', '#69f0ae', '#fff', 'line', 'turn'] };
export const small = (key) => own(LOOK, key) && own(MINI, key) ? { bg: `linear-gradient(160deg, ${LOOK[key][0]}, ${LOOK[key][1]})`, edge: LOOK[key][2], ink: LOOK[key][3], go: LOOK[key][4], idle: LOOK[key][5], svg: `<svg viewBox="-24 -24 48 48" width="42" height="42" aria-hidden="true">${MINI[key]}</svg>` } : null;
// (transform and opacity only, so the compositor does it. Nothing leaves the card: what flies in comes from behind its own edge)
const K = { drop: '0%{transform:translateY(-56px)}55%{transform:none}66%{transform:translateY(3px) scale(1.18,.78)}80%{transform:translateY(-9px)}100%{transform:none}', left: '0%{transform:translateX(-58px) rotate(-250deg)}70%{transform:translateX(5px) rotate(14deg)}100%{transform:none}',
  pop: '0%{transform:scale(0)}60%{transform:scale(1.28)}80%{transform:scale(.92)}100%{transform:none}', spin: '0%{transform:scale(0) rotate(-400deg)}70%{transform:scale(1.15) rotate(16deg)}100%{transform:none}', line: '0%{transform:translateY(-58px)}55%{transform:translateY(8px)}78%{transform:translateY(-4px)}100%{transform:none}',
  plane: '0%{transform:translate(150px,-26px) rotate(-16deg)}70%{transform:translate(-5px,3px) rotate(5deg)}100%{transform:none}',
  bounce: '0%,56%,100%{transform:none}8%{transform:scale(1.14,.84)}30%{transform:translateY(-12px)}50%{transform:none}54%{transform:scale(1.14,.84)}', rock: '0%,100%{transform:rotate(-9deg)}50%{transform:rotate(11deg)}', tip: '0%,100%{transform:none}35%{transform:rotate(-20deg)}70%{transform:rotate(9deg)}',
  beat: '0%,40%,100%{transform:none}12%{transform:scale(1.2)}22%{transform:scale(.98)}30%{transform:scale(1.12)}', fizz: '0%,100%{transform:translate(0,0) rotate(-4deg)}25%{transform:translate(1.5px,-1px) rotate(4deg)}50%{transform:translate(-1.5px,1px) rotate(-3deg)}75%{transform:translate(1px,1px) rotate(5deg)}',
  jig: '0%,100%{transform:translateY(0) rotate(-13deg)}25%{transform:translateY(-6px)}50%{transform:translateY(0) rotate(13deg)}75%{transform:translateY(-6px)}', jump: '0%,60%,100%{transform:none}10%{transform:scale(1.12,.82)}34%{transform:translateY(-10px) rotate(180deg)}56%{transform:rotate(360deg) scale(1.14,.82)}61%{transform:rotate(360deg)}',
  hop: '0%,50%,100%{transform:none}8%{transform:scale(1.12,.86)}26%{transform:translateY(-7px) rotate(9deg)}46%{transform:scale(1.1,.88)}', swing: '0%,100%{transform:rotate(-17deg)}50%{transform:rotate(17deg)}', flash: '0%,100%{transform:scale(.8);opacity:.75}12%{transform:scale(1.3) rotate(12deg);opacity:1}45%{transform:scale(.92) rotate(4deg);opacity:.9}',
  strum: '0%,100%{transform:rotate(-7deg)}30%{transform:rotate(13deg)}55%{transform:rotate(-3deg)}75%{transform:rotate(7deg)}', hover: '0%,100%{transform:translateY(-2px) rotate(-3deg)}50%{transform:translateY(3px) rotate(3deg)}', turn: '0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}' };
const IDLE = { bounce: 0.9, rock: 1.1, tip: 1.3, beat: 0.95, fizz: 0.22, jig: 0.62, jump: 1.3, hop: 0.8, swing: 1.3, flash: 0.9, strum: 0.8, hover: 1.4, turn: 1.6 };
export const SMALL_CSS = Object.entries(K).map(([k, v]) => `@keyframes am-${k}{${v}}`).join('') + Object.entries(IDLE).map(([k, d]) => `#atk-mini .am-i-${k} svg{animation:am-${k} ${d}s .55s ease-in-out infinite}`).join('') +
  ['drop', 'left', 'pop', 'spin', 'line', 'plane'].map(k => `#atk-mini .am-g-${k}{animation:am-${k} .5s cubic-bezier(.3,.6,.5,1) both}`).join('') + '#atk-mini .am-i-swing svg,#atk-mini .am-i-turn svg{transform-origin:50% 0}';

// ---------------------------------------------------------------- all of them
export class AttackCards {
  constructor() { this.got = new Map(); this.next = null; this.cur = null; this.hand = false; this.k = 1; this.seen = 0; }      // (hand: a test turns the clock)
  has(key) { return own(ART, key) && own(MOVES, key) && typeof Element !== 'undefined' && !!Element.prototype.animate; }
  url(key) { return new URL(`../assets/cards/${key}.webp`, import.meta.url).href + (window.GAME_BUILD ? '?v=' + window.GAME_BUILD : ''); }
  // how big a card is on this screen: a phone held upright, its width (a strip runs from edge to edge); anything wider, by its height
  size() { const W = innerWidth, H = innerHeight; return Math.min(W / 390, H / 560, 1.7); }
  home() { const H = innerHeight; return { x: innerWidth / 2, y: H * (H > innerWidth ? 0.4704 : 0.5) }; }
  // fetched, still packed (about 60 KB each): whoever's in the game
  ready(keys) { for (const k of keys) if (this.has(k)) this.fetch(k).catch(() => {}); }
  fetch(key) { let p = this.got.get(key); if (!p) { p = fetch(this.url(key)).then(r => { if (!r.ok) throw new Error('card ' + r.status); return r.blob(); }); this.got.set(key, p); p.catch(() => this.got.delete(key)); } return p; }
  async picture(key, dens) { const b = await this.fetch(key), q = Math.min(1, dens / PX * 1.02);
    if (typeof createImageBitmap === 'function') { if (q < 0.9) try { const f = await createImageBitmap(b), w = Math.round(f.width * q), h = Math.round(f.height * q); const s = await createImageBitmap(f, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); const r = s.width / f.width; f.close(); return [s, r]; } catch (e) {} return [await createImageBitmap(b), 1]; }
    const i = new Image(), u = URL.createObjectURL(b); i.src = u; await i.decode(); URL.revokeObjectURL(u); return [i, 1]; }
  // decoded and built, waiting out of sight: whoever's next. -> a promise of it
  warm(key) { if (!this.has(key)) return Promise.resolve(null); if (this.next && this.next.key === key) return this.next.p; this.drop();
    const n = this.next = { key, stage: null, bad: false }, dens = this.size() * Math.min(4, window.devicePixelRatio || 1);
    n.p = this.picture(key, dens).then(([pic, q]) => { if (this.next !== n) { pic.close && pic.close(); return null; } n.stage = new Stage(key, pic, q, dens); const el = this.page(); n.stage.root.style.opacity = '.001'; this.lay(n.stage); return this.bit(n, el); }).catch(e => { n.bad = true; if (this.want === key) this.bad = true; if (this.next === n) this.next = null; console.warn('attack card', key, e && e.message); return null; });
    return n.p; }
  bit(n, el) { return new Promise((res) => { const go = () => { if (this.next !== n) return res(this.cur === n.stage ? n.stage : null); if (n.stage.build(4)) { el.appendChild(n.stage.root); return res(n.stage); } setTimeout(go, 12); }; go(); }); }
  drop() { const n = this.next; this.next = null; if (n && n.stage) n.stage.gone(); }
  // the page's own layer: over the game's picture, under every button (it goes in just before them)
  page() { let el = this.el; if (!el) { el = this.el = document.createElement('div'); el.id = 'atk-card'; el.setAttribute('aria-hidden', 'true'); const s = document.createElement('style'); s.textContent = '#atk-card{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0;contain:strict;display:none}#atk-card div,#atk-card canvas,#atk-card svg{position:absolute;left:0;top:0;transform-origin:0 0}#atk-card canvas{max-width:none}'; document.head.appendChild(s);
      const t = document.getElementById('touch'); if (t && t.parentNode) t.parentNode.insertBefore(el, t); else document.body.appendChild(el); }
    el.style.display = 'block'; el.style.opacity = this.cur ? '' : '.001'; return el; }      // (only the next one waiting in it: there, so it's all on the graphics chip by the time it's wanted, but not to be seen)
  // up it comes. -> false: it isn't ready yet (or never will be: bad(key))
  show(key) { const n = this.next; this.bad = false; if (this.cur) this.off(); this.want = key; if (!n || n.key !== key) this.warm(key); return this.go(); }
  go() { const n = this.next, k = this.want; if (!k || !n || n.key !== k || !n.stage) return false; this.want = null; this.next = null; const s = this.cur = n.stage; this.fix = null; this.page(); if (!s.root.parentNode) { s.build(); this.el.appendChild(s.root); } s.root.style.opacity = ''; this.lay(s); s.start(this.hand); this.seen = now(); this.watch(); return true; }
  // the clock (attackfx.js updateCard): t since it came up, out since it was told to go (-1: not yet)
  at(t, out) { const s = this.cur; if (!s) return; this.seen = now(); if (this.held) { this.held = false; s.hold(false); } if (out >= 0) s.leave(this.hand); s.at(t, out, this.hand); }
  // (the game's stopped, paused or in another tab: so does the card)
  watch() { clearTimeout(this.tm); const s = this.cur; if (!s || this.hand) return; this.tm = setTimeout(() => { if (this.cur !== s) return; if (!this.held && now() - this.seen > 260) { this.held = true; s.hold(true); } this.watch(); }, 200); }
  off() { this.want = null; const s = this.cur; this.cur = null; clearTimeout(this.tm); this.held = false; if (s) s.gone(); if (this.el) { if (this.next) this.page(); else this.el.style.display = 'none'; } }
  letGo() { this.off(); this.drop(); this.got.clear(); if (this.el) this.el.style.display = 'none'; }
  // ---- where it goes. main.js finds it a clear place (fix: how much smaller, and how far up); this puts it there
  lay(s, fix = this.fix) { const h = this.home(), k = this.size() * (fix ? fix.f : 1); s.root.style.transform = `translate(${h.x.toFixed(1)}px,${(h.y - (fix ? fix.up : 0)).toFixed(1)}px) scale(${k.toFixed(4)})`; }
  boxAt(f = 1, up = 0) { const s = this.cur; if (!s) return null; const b = s.box, h = this.home(), k = this.size() * f; return { x0: Math.max(0, h.x + b[0] * k), x1: Math.min(innerWidth, h.x + b[2] * k), y0: h.y - up + b[1] * k, y1: h.y - up + b[3] * k }; }
  box() { return this.boxAt(this.fix ? this.fix.f : 1, this.fix ? this.fix.up : 0); }
  place(fix) { const o = this.fix; if (o && fix && o.f === fix.f && o.up === fix.up && o.w === innerWidth && o.h === innerHeight) return; const first = !o; this.fix = { ...fix, w: innerWidth, h: innerHeight }; const s = this.cur; if (!s) return; s.root.style.transition = first ? '' : 'transform .16s ease-out'; this.lay(s); }
}
