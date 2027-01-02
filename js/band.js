// THE WORDS (the owner's pick, 2026-12-29: "I like A but I want an animation where it opens from the middle and then also
// goes back into itself. The text should have an animation going in and out too"): one piece, everywhere words come up
// over a game on a phone or a computer (main.js showBanner, Date Night's film titles, Search & Destroy's pop-ups). A headset
// keeps its banner in the world.
//   A navy band, gold along its edges. It starts as a gold line in its own middle, runs out to both sides and opens; the
//   words come out of its middle; at the end they go back in first, and the band shuts into its middle after them. All of
//   it's transforms and see-throughness (css/ingame.css .wband), so the phone's graphics do it and nothing in the game can
//   make it stutter. Somebody who's asked their phone for less movement gets a plain fade.
//     const w = new Band({ id: 'rs-words' });
//     w.show({ t: 'RUN THE PUB', l: 'Friday night. Serve the punters' });      // t: the big words, l: the line under them
//       secs   how long it's open (2.6)       tone   'navy' 'red' 'gold' 'green' 'orange' 'blue', or { c: '18,30,110', e: '#e0a53f' }
//       pic    HTML over the words (a face, an icon)      mid    in the middle of the screen, bigger (a round won, you're out)
//       tilt   the band at a slant, cream along its edges, the line on a little plate under it      bare   no band: the words on
//              their own, thick edges round them, in the tone's colour      s   a second, smaller line on the plate
//     w.tick(dt)      every frame, the game's own time: a game that's paused holds it where it is
//     w.place(hard, soft, W, H)      where it goes: clear of the HUD's boxes (hard) always, and of the speech bubbles (soft)
//                     where there's room. Nowhere clear of a bubble: the bubble waits until the band's gone (main.js)
//     w.hold = true      it waits to open (a bubble under it is on its way out)
//     w.hide()  shut it now, properly      w.cut()  gone at once      w.on  w.box() where it is, open, in the page's pixels
const TONES = { navy: { c: '18,30,110', e: '#e0a53f' }, red: { c: '122,16,26', e: '#ff8a7a' }, out: { c: '150,24,15', d: '197,48,28', e: '#ff7a62' }, won: { c: '18,106,44', d: '37,146,71', e: '#8fe0a0' }, alarm: { c: '122,16,26', e: '#ff3d2e' }, gold: { c: '122,78,8', e: '#ffd98f' }, green: { c: '14,84,42', e: '#8fe0a0' }, orange: { c: '150,58,8', e: '#ffc08a' }, blue: { c: '14,62,140', e: '#8fc4ff' } };
export const OPEN = 0.44, SHUT = 0.5;      // (seconds: css/ingame.css has the same)
const WAIT = 3;      // (frames before it opens: the HUD's boxes that come up with it are in their places by then)

// ---- shouted words made into a line: 'SERVE THE PUNTERS' -> 'Serve the punters'. Names keep their capitals
const NAMES = /\b(ian|oliver|aidan|tommy|ronnie|ron|lewis|chloe|connor|harry|dylan|ben|joe|noah|ethan|alfie|lidl|oysterfleet|guinness|friday|ko|ok|vip|cpr|wi-fi)\b/gi, CAPS = /^(ko|ok|vip|cpr)$/i;
export function calm(s) {
  s = String(s == null ? '' : s).trim(); if (!s || /[a-z]/.test(s)) return s;      // (it's got small letters already: it was written like that)
  s = s.toLowerCase().replace(/(^|[.!?]\s+|: )([^a-z\d]*)([a-z])/g, (m, a, b, c) => a + b + c.toUpperCase()).replace(NAMES, (n) => (CAPS.test(n) ? n.toUpperCase() : n[0].toUpperCase() + n.slice(1))).replace(/\bi\b/g, 'I').replace(/\baidan w\b/gi, 'Aidan W').replace(/\b(at|plant|defend|site) ([ab])( or | and )?([ab])?\b/g, (m, a, x, j, y) => `${a} ${x.toUpperCase()}${j || ''}${(y || '').toUpperCase()}`);
  return s.replace(/'/g, '’').replace(/ · /g, '. ').replace(/(\. )([a-z])/g, (m, a, c) => a + c.toUpperCase());
}

const hit = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
export class Band {
  constructor({ id = '', cls = '', parent = null } = {}) { this.o = { id, cls, parent }; this.el = null; this.hold = false; this.st = ''; this.T = 0; this.wait = 0; this.y = null; this.f = 1; this.w = this.h = 0; this.said = ''; }
  make() {
    const e = document.createElement('div'); if (this.o.id) e.id = this.o.id; e.className = 'wband ' + this.o.cls; e.setAttribute('role', 'status');
    e.innerHTML = '<div class="wb-z"><i class="wb-bar"></i><div class="wb-in"><div class="wb-p"></div><b class="wb-t"><span></span></b><em class="wb-l"><span><i></i><small></small></span></em></div></div>';
    (this.o.parent || document.body).appendChild(e); this.el = e; const q = (s) => e.querySelector(s);
    this.z = q('.wb-z'); this.pic = q('.wb-p'); this.tEl = q('.wb-t'); this.lEl = q('.wb-l'); return e;
  }
  get on() { return !!this.st; }
  get open() { return this.st === 'in'; }
  get shown() { return this.on && !this.wait; }
  show(o) {
    const e = this.el && this.el.isConnected ? this.el : this.make(), tn = typeof o.tone === 'object' && o.tone ? o.tone : TONES[o.tone] || TONES.navy;
    const kind = `${!!o.mid}${!!o.tilt}${!!o.bare}${tn.c}${!!o.pic}`, swap = this.st === 'in' && !this.wait && kind === this.kind;      // (it's open already, and the same sort: it stays open, and only the words change)
    this.kind = kind; this.mid = !!o.mid; this.tilt = !!o.tilt; this.bare = !!o.bare; this.T = o.secs || 2.6; this.said = `${o.t || ''} | ${o.l || ''}`;
    e.style.setProperty('--wc', tn.c); e.style.setProperty('--we', tn.e); if (tn.d) e.style.setProperty('--wd', tn.d); else e.style.removeProperty('--wd'); e.classList.toggle('mid', this.mid); e.classList.toggle('tilt', this.tilt); e.classList.toggle('bare', this.bare);
    this.pic.innerHTML = o.pic || ''; this.pic.style.display = o.pic ? '' : 'none';
    this.tEl.firstChild.textContent = o.t || ''; { const q = this.lEl.firstChild; q.firstChild.textContent = o.l || ''; q.lastChild.textContent = o.s || ''; q.lastChild.style.display = o.s ? '' : 'none'; } this.lEl.style.display = o.l ? '' : 'none'; this.tEl.style.display = o.t ? '' : 'none';
    e.style.display = 'block'; this.size();
    if (swap) { e.classList.remove('in', 'swap'); void e.offsetWidth; e.classList.add('swap'); return; }
    e.classList.remove('in', 'out', 'swap', 'moves'); this.st = 'in'; this.wait = WAIT; this.y = null; this.f = 1;
  }
  // how big: the big words on one line as large as they go, or over two lines if that'd make them small
  size(W = innerWidth, H = innerHeight) {
    const e = this.el, small = Math.min(W, H); this.W = W; this.H = H; const wide = W > 700; e.classList.toggle('wide', wide);
    this.w = wide ? Math.min(this.mid ? 760 : H < 480 ? 560 : 660, W - 40) : W; e.style.width = this.w + 'px';
    const max = (this.tilt ? 1.5 : this.mid ? 1.36 : 1) * (small <= 340 ? 25 : small < 480 ? 30 : 36), min = this.mid ? 26 : small <= 340 ? 19 : 22, room = this.w * (wide ? 0.76 : 0.92), s = this.tEl.firstChild;
    this.tEl.classList.remove('two'); this.tEl.style.fontSize = max + 'px'; const w = s.offsetWidth || 1; let f = Math.min(max, Math.floor(max * room / w * 10) / 10);
    if (f < min) { this.tEl.classList.add('two'); f = Math.min(max, Math.max(15, Math.floor(max * room * 1.8 / w))); } this.tEl.style.fontSize = f + 'px';
    this.lEl.style.fontSize = ((this.mid ? 1.12 : 1) * (small <= 340 ? 14.5 : small < 480 ? 16.5 : 18)) + 'px'; this.h = this.z.offsetHeight || 82;
    if (this.tilt) { const t = this.tEl, pad = Math.round(f * 0.3); e.style.setProperty('--bt', t.offsetTop - pad + 'px'); e.style.setProperty('--bh', t.offsetHeight + pad * 2 + 'px'); }      // (the band's behind the big words only: the face is over it, the line under it)
  }
  at(y, f = 1) { const wide = this.el && this.el.classList.contains('wide'), w = this.w * (wide ? f : 1), h = this.h * f, x = (this.W - w) / 2, in0 = wide ? w * 0.09 : 0; return { x0: x + in0, x1: x + w - in0, y0: y, y1: y + h }; }      // (a wide one's ends have faded to nothing, and it's narrower when it's smaller: a narrow one goes edge to edge whatever its size)
  box() { return this.on && this.y !== null ? this.at(this.y, this.f) : null; }
  place(hard = [], soft = [], W = innerWidth, H = innerHeight) {
    if (!this.on || this.st === 'out') return; if (W !== this.W || H !== this.H) { this.size(W, H); this.y = null; }
    const ok = (y, f, l, m = 5) => { const b = this.at(y, f); return b.y0 >= 4 && b.y1 <= H * (this.mid ? 0.86 : 0.62) && !l.some(q => hit(b, q, m)); };
    if (this.y !== null && !this.wait && ok(this.y, this.f, hard, 1)) { this.put(); return; }      // (it's fine where it is: it doesn't chase about)
    const first = this.y === null || this.wait > 0, all = [...hard, ...soft]; let at = null;
    for (const [l, fs] of [[all, [1, 0.88, 0.76]], [hard, [1, 0.88, 0.76, 0.64]]]) { for (const f of fs) { const want = this.mid ? (H - this.h * f) / 2 : Math.max(8, H * 0.145);
      for (let d = 0; d < H * 0.6 && !at; d += 4) for (const y of d ? [want - d, want + d] : [want]) if (ok(y, f, l)) { at = [y, f]; break; } if (at) break; } if (at) break; }
    if (!at) {      // (nowhere clear at all, a small screen on its side with everything up: small, and where it's on the least)
      let best = 1e9; const y0 = this.mid ? (H - this.h * 0.64) / 2 : H * 0.145; for (let y = 4; y < H * 0.6; y += 6) { const b = this.at(y, 0.64); let n = Math.abs(y - y0) * 0.5; for (const q of hard) n += Math.max(0, Math.min(b.x1, q.x1) - Math.max(b.x0, q.x0)) * Math.max(0, Math.min(b.y1, q.y1) - Math.max(b.y0, q.y0)); if (n < best) { best = n; at = [y, 0.64]; } }
    }
    this.y = Math.round(at[0]); this.f = at[1]; this.el.classList.toggle('moves', !first); this.put();
  }
  put() { const k = `${this.y}|${this.f}`; if (this.pk === k && this.el.style.getPropertyValue('--wy')) return; this.pk = k; this.el.style.setProperty('--wy', this.y + 'px'); this.el.style.setProperty('--wf', this.f); }
  tick(dt) {
    if (!this.st) return;
    if (this.wait > 0) { if (this.y !== null && !this.hold && --this.wait <= 0) this.el.classList.add('in'); return; }      // (its place first, then it opens)
    if ((this.T -= dt) > 0) return;
    if (this.st === 'in') this.hide(); else this.cut();
  }
  hide() { if (this.st !== 'in') return; if (this.wait) return this.cut(); this.st = 'out'; this.T = SHUT + 0.06; this.el.classList.remove('in', 'swap'); this.el.classList.add('out'); }
  cut() { if (!this.st) return; this.st = ''; this.wait = 0; this.y = null; this.pk = ''; if (this.el) { this.el.style.display = 'none'; this.el.classList.remove('in', 'out', 'swap', 'moves'); } }
  dispose() { this.cut(); if (this.el) this.el.remove(); this.el = null; }
}
// (its letters, asked for as the game's file loads, so the first words of all aren't in another font)
try { document.fonts.load('400 30px "Archivo Black"'); document.fonts.load('700 16px Barlow'); } catch (e) {}
export const opening = new Band({ id: 'rs-words' });      // (the game's own: main.js showBanner)
