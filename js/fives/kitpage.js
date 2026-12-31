// KICK ABOUT: THE PAGE YOU MAKE YOUR KIT ON (from the sides screen's KIT button; a guest's from whatever they're waiting on). The kit's facts are js/fives/teamkit.js, the shirt itself
// js/fives/kit.js: the very same one that's worn on the pitch, on your own character, drawn by the game's own renderer through a hole in the page. The page is one of hud.js's screens.
//   const P = makeKitPage({ hud, scene, renderer, char, name, room, person(), changed(kit) });  P.open(kit); P.act(name, value); P.tick(dt); P.shut(); P.dispose()
// person(): somebody to put it on (made the first time it's opened, a bit a frame; the shirt's laid out flat till they're there), kept till the match is got ready
import * as THREE from 'three';
import { Kit, fetchLod } from './kit.js';
import { Body } from './anim.js';
import { Warm } from './warm.js';
import { MEN } from './data.js';
import { COLS, PATS, SHAPES, PICS, NAME_MAX, copy, random, tidy, badge, shirt, nameOfKit } from './teamkit.js';
const ic = (k) => (window.Icons ? window.Icons.svg(k) : ''), { PI, min, max, sin, cos, tan } = Math;
const TABS = [['c0', 'MAIN'], ['c1', 'SECOND'], ['c2', 'TRIM'], ['p', 'PATTERN'], ['b', 'BADGE']], LAYER = 7, BACK = 0x0e1650;
// (the light behind them: a blue that's brightest behind their chest)
const glow = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 54, 4, 64, 60, 92); q.addColorStop(0, '#5b78ea'); q.addColorStop(0.5, '#2c43ac'); q.addColorStop(1, '#121c62'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
export const NOTE = { solo: 'Your side wears it. The other lot turn up in something daft.', room: 'Each side wears the kit of whoever\'s first on its list and has made one. Too alike? The second side changes.' };

export function makeKitPage(o) {
  let k = null, tab = 'c0', on = false, dead = false, el = null, last = ''; const M = new Mirror(o);
  const q = (s) => el.querySelector(s), but = (a, sel, html, label, cls = '') => `<button type="button" class="${cls}${sel ? ' on' : ''}" data-a="${a}" aria-pressed="${!!sel}" aria-label="${label}">${html}</button>`;
  const head = () => TABS.map(([t, n]) => but('ktab:' + t, tab === t, `<b>${n}</b>`, n)).join('');
  const body = () => (tab[0] === 'c' ? `<div class="ks">${COLS.map(([n, h], i) => but('kcol:' + i, k.c[+tab[1]] === i, '', n, 'sw').replace('class=', `style="--s:${h}" class=`)).join('')}</div><p class="kl">${COLS[k.c[+tab[1]]][0]}</p>`
    : tab === 'p' ? `<div class="kp">${PATS.map(([n], i) => but('kpat:' + i, k.p === i, `${shirt(k, i)}<b>${n}</b>`, n)).join('')}</div>`
      : `<div class="kh">${SHAPES.map(([n], i) => but('kshape:' + i, k.s === i, badge({ ...k, s: i }), n)).join('')}</div><div class="ki">${PICS.map(([n], i) => but('kpic:' + i, k.i === i, badge({ ...k, i }), n)).join('')}</div>`);
  // (what's on the page after a change: only the bits that say something else now, so what's being pressed isn't taken away from under the thumb)
  const draw = () => { const s = JSON.stringify([k, tab]); if (s === last) return; last = s; const f = document.activeElement, was = f && f.dataset ? f.dataset.a : ''; q('.kt').innerHTML = head(); q('.kg').innerHTML = body(); q('.kg').className = 'kg g-' + tab[0]; q('.flat').innerHTML = shirt(k) + badge(k);
    if (was && !document.contains(f)) { const b = q(`[data-a="${CSS.escape(was)}"]`); if (b) b.focus({ preventScroll: true }); } M.wear(k); };
  const change = (f) => { f(); o.changed(copy({ ...k, n: nameOfKit(k) })); draw(); };
  return {
    get rag() { return M.rag; }, get mirror() { return M; }, get kit() { return k; },
    open(kit) {
      k = copy(kit); on = true; last = ''; el = o.hud.page('kit', `<div class="kb"></div><div class="hd"><button type="button" class="bk" data-a="kdone" aria-label="Back">${ic('back')}</button><h1>YOUR KIT</h1></div>
<div class="kn"><input id="fv-kname" type="text" maxlength="${NAME_MAX}" placeholder="TEAM NAME" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your team's name"><button type="button" data-a="krand">RANDOM</button></div>
<div class="kv" aria-hidden="true"><div class="flat"></div></div><div class="kc"><div class="seg kt"></div><div class="kg"></div></div><div class="ft"><p>${o.room ? NOTE.room : NOTE.solo}</p><button type="button" class="go" data-a="kdone">THAT'S THE ONE</button></div>`);
      const I = q('#fv-kname'); I.value = k.n; I.addEventListener('input', () => { const v = tidy(I.value); if (I.value.toUpperCase() !== v) I.value = v; change(() => { k.n = v; }); o.hud.typed(I); }); I.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') I.blur(); }); I.addEventListener('blur', () => { I.value = nameOfKit(k); o.hud.typed(I); }); o.hud.typed(I);
      M.at(q('.kv')); draw(); M.start(); },
    act(n, v) {
      const i = +v; if (n === 'ktab') { tab = TABS.some(t => t[0] === v) ? v : tab; M.show(tab === 'b' ? 0 : null); draw(); }
      else if (n === 'kcol' && COLS[i]) change(() => { k.c[+tab[1]] = i; }); else if (n === 'kpat' && PATS[i]) change(() => { k.p = i; }); else if (n === 'kshape' && SHAPES[i]) change(() => { k.s = i; M.show(0); }); else if (n === 'kpic' && PICS[i]) change(() => { k.i = i; M.show(0); });
      else if (n === 'krand') change(() => { k = random(k.n); q('#fv-kname').value = k.n; o.hud.typed(q('#fv-kname')); M.show(0); }); },
    tick(dt) { if (on && !dead) M.tick(dt); },
    shut() { on = false; const f = document.activeElement; if (f && f.id === 'fv-kname') f.blur(); M.at(null); },
    dispose() { this.shut(); dead = true; M.dispose(); } };
}

// ---------------------------------------------------------------- your own character with it on, turning round: a look at the front, a look at the back. A finger turns them by hand
class Mirror {
  constructor(o) { this.o = o; this.p = null; this.kit = null; this.body = null; this.box = null; this.k = null; this.going = false; this.ready = false; this.gone = false; this.t = 0; this.a = 0; this.held = 0; this.want = null; this.n = 0; this.cam = new THREE.PerspectiveCamera(24, 1, 0.3, 40); this.cam.layers.set(LAYER); this.offs = [];
    this.man = { slot: 2, id: o.char, x: 0, z: 0, vx: 0, vz: 0, face: 0, act: 'run', t: 0, side: 0, keeper: false, out: 0, stun: 0, sig: 0, sk: '', sl: 1, hs: 0, dx: 0, dt: 0.3, stam: 1 }; this.ctx = { play: false, owner: -1, bx: 0, by: 1.5, bz: 8, bvy: 0, crate: false, cx: 0, cz: 0, lookAt: -1, bodies: [], phase: '', goalBy: -1, scorer: -1, pt: 0, has: false, men: null, dt: 0 }; }
  get rag() { return this.p && this.p.c ? this.p.c.rag : null; }
  wear(k) { this.k = k; if (this.kit) this.kit.look([k, k], this.names()); }
  names() { return new Array(MEN).fill(this.o.name); }
  // where on the page it's seen, and the finger on it
  // (the page's own backdrop, js drawn round the hole: a rounded corner's a rounded corner, with the game's picture behind it)
  hole(w, h) { const e = this.box && this.box.parentNode.querySelector('.kb'), [x, y, a, b] = this.R, c = 17, k = [x, y, a, b, w, h].map(Math.round).join(); if (!e || this.K === k) return; this.K = k; e.style.clipPath = `path(evenodd, "M0 0H${w}V${h}H0ZM${x + c} ${y}H${x + a - c}A${c} ${c} 0 0 1 ${x + a} ${y + c}V${y + b - c}A${c} ${c} 0 0 1 ${x + a - c} ${y + b}H${x + c}A${c} ${c} 0 0 1 ${x} ${y + b - c}V${y + c}A${c} ${c} 0 0 1 ${x + c} ${y}Z")`; }
  at(e) { for (const f of this.offs) f(); this.offs.length = 0; this.box = e; this.R = null; this.K = ''; if (!e) return; let x = null; const ev = (n, f) => { e.addEventListener(n, f); this.offs.push(() => e.removeEventListener(n, f)); };
    ev('pointerdown', (q) => { x = q.clientX; try { e.setPointerCapture(q.pointerId); } catch (r) {} }); ev('pointermove', (q) => { if (x === null) return; this.a -= (q.clientX - x) * 0.012; x = q.clientX; this.held = 3; this.want = null; }); for (const n of ['pointerup', 'pointercancel']) ev(n, () => { x = null; }); if (this.ready) e.classList.add('live'); }
  show(a) { this.want = a; this.held = a === null ? 0 : 4; }
  // somebody to put it on: made, dressed, and their shaders ready, before any of it's seen
  async start() {
    if (this.going) return; this.going = true; const o = this.o, gone = () => this.gone, Q = new Warm(o.renderer, o.scene, this.cam, gone, true); await Q.frame(); if (gone()) return;
    try {
      const p = this.p = o.person(); if (!p) return; if (p.tag) p.tag.visible = false; if (p.c.fx) p.c.fx.visible = false; p.c.active = false; const r = p.c.rag; r.group.visible = false; const b = new Body(p, 2);
      const [lod] = await Promise.all([fetchLod(o.char), (async () => { for (const t0 = performance.now(); !b.ready && !gone() && performance.now() - t0 < 30000;) await Q.frame(); })()]); if (gone() || !b.ready) return;
      await Q.do('dress', () => { this.kit = new Kit([this.k, this.k], this.names()); const K = this.kit.dress(r, lod, 0, 4); if (!K.bib) this.kit.dispose(); }); if (gone() || !this.kit.on.length) return;
      // (seen by its own camera only, under the place's own lamps, so the shaders are the match's)
      o.scene.traverse(q => { if (q.isLight) q.layers.enable(LAYER); }); r.group.visible = true; r.group.traverse(q => q.layers.set(LAYER)); this.body = b; b.step(1 / 60, this.man, this.ctx); const L = Q.meshes(r.group).filter(m => m.visible); await Q.pictures('kit', L); await Q.shaders('kit', L); if (gone()) return;
      this.ready = true; this.a = 0; this.t = 0; if (this.box) this.box.classList.add('live');
    } catch (e) { console.warn('fives kit page', e); } }
  // front (0) for a bit, round to the back, and round again
  turn(dt) {
    if (this.held > 0) { this.held -= dt; if (this.want !== null) { const d = Math.atan2(sin(this.want - this.a), cos(this.want - this.a)); this.a += d * (1 - Math.exp(-dt * 7)); } this.t = 0; this.from = this.a; return; }
    this.t += dt; const H = 1.7, T = 1.1, c = this.t % (H + T), f = c < H ? 0 : (c - H) / T; if (this.from !== undefined) { const to = Math.round(this.from / PI) * PI, e = min(1, this.t / 0.7); this.a = this.from + (to - this.from) * e * e * (3 - 2 * e); if (e >= 1) { this.base = to; this.from = undefined; this.t = 0; } return; }
    this.a = (this.base || 0) + (Math.floor(this.t / (H + T)) + f * f * (3 - 2 * f)) * PI; }
  tick(dt) {
    const R = this.o.renderer, s = this.o.scene, e = this.box; if (!e || this.gone || window.__glLost) return; dt = min(0.05, dt || 0); if (!this.R || ++this.n % 12 === 0) { const r = e.getBoundingClientRect(); this.R = [r.left, r.top, r.width, r.height]; this.hole(innerWidth, innerHeight); }
    const [x, y, w, h] = this.R, bg = s.background, fog = s.fog, c0 = R.getClearColor(new THREE.Color()), a0 = R.getClearAlpha(), z = R.getSize(new THREE.Vector2()), k = z.x / innerWidth, ky = z.y / innerHeight; let seen = false;
    if (this.ready && w > 8 && h > 8) { seen = true; this.turn(dt); this.ctx.dt = dt; this.man.t += dt; this.body.step(dt, this.man, this.ctx); const t = this.rag.height, m = this.cam, up = 1.16 * t / 1.75, d = up / 2 / tan(m.fov * PI / 360), l = t * 1.05 - up / 2; m.aspect = w / h; m.updateProjectionMatrix(); m.position.set(sin(this.a) * d, l + 0.12, cos(this.a) * d); m.lookAt(0, l, 0); m.updateMatrixWorld(); }
    // (the page has a hole in it: this is what's in the hole)
    s.background = seen ? this.glow || (this.glow = glow()) : null; R.setClearColor(BACK, 1); try { if (seen) { R.setViewport(x * k, z.y - (y + h) * ky, w * k, h * ky); R.render(s, this.cam); } else R.clear(); } finally { R.setViewport(0, 0, z.x, z.y); R.setClearColor(c0, a0); s.background = bg; s.fog = fog; } }
  dispose() { this.gone = true; this.at(null); if (this.glow) this.glow.dispose(); this.glow = null; if (this.kit) this.kit.dispose(); if (this.body) this.body.dispose(); const p = this.p; this.p = null; if (p) p.dispose(); this.ready = false; }
}
