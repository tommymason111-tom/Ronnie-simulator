// ROCKET LEAGUE: everything on the page (docs/salad.md): the score and clock, the stick, BOOST with the tank round it, JUMP, SLIDE
// and the camera, the words that pop up, the menu (a page at a time) and full time. It wears 5-a-side's clothes (css/fives.css: the same #fv, so the page
// treats the two alike: js/main.js layout) with css/salad.css for what's its own. The page is only written to when something's changed.
import { loadCss as fivesCss, nameOf, COL } from '../fives/hud.js';
import { glyph, padMenu } from '../fives/pad.js';
import { makeBoard } from '../fives/board.js';
import { CARS, LEVELS } from './data.js';
import { carOf, whose, myCar } from './garage.js';
import { packIn, packed } from './pics.js';
import { card, lockCss } from './locker.js';
import { MODES, RULES, READY } from './rules.js';
import { ARENAS } from '../levels/bowl.js';
import { picture } from './cars.js';
export { nameOf, COL };
const ic = (k) => (window.Icons ? window.Icons.svg(k) : ''), esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mmss = (s) => { s = Math.max(0, Math.ceil(s - 0.001)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// everybody's car, a picture each made ahead (tools/salad): fetched as the mode is and kept, so they're there before the garage is
let PICS = null; const shot = (a) => { const i = new Image(); i.decoding = 'async'; i.src = a.pic; return ['@' + a.id, i]; };
export function loadPics() { return PICS || (PICS = new Map([...Object.keys(CARS).map(id => [id, picture(id, 300, 200)]), ...ARENAS.map(shot)])); }
export const pic = (id) => packed(id) || (loadPics().get(whose(id)) || loadPics().get('ronnie')).src;
export const picsIn = (ms = 1200) => Promise.race([Promise.all([packIn(), ...loadPics().values()].map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))), new Promise(r => setTimeout(r, ms))]);
const im = (id, x = '') => `<img src="${pic(id)}" alt="" decoding="sync" draggable="false"${x}>`;
// (the power-ups' pictures, by number: js/icons.js)
const PIC = ['', 'feet', 'hand', 'ice', 'drop', 'target', 'swap', 'pizza', 'wind', 'cheese'];
const KEYS = { jump: 'SPACE', boost: 'SHIFT', slide: 'CTRL', cam: 'C', use: 'E' }, PADK = { jump: 'a', boost: 'b', slide: 'x', cam: 'y', use: 'l1' };
export const PAGES = ['game', 'where', 'opts'];      // (the menu's three, in order)
let css = null; const QUICK = ['Great shot!', 'What a save!', 'Calculated.', 'Faking.'];      // (the owner's four, word for word)
export function loadCss() { return css || (css = Promise.all([fivesCss(), lockCss(), new Promise((r) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'sb-css'; l.addEventListener('load', thin); l.href = './css/salad.css?v=' + (window.GAME_BUILD || ''); l.onload = l.onerror = r; document.head.appendChild(l); setTimeout(r, 3000); })])); }
// (the countdown's letters, 22 KB: sent for with the mode, and nothing waits for them: the garage or the wait is longer than they are)
const thin = () => { try { document.fonts.load('40px "Barlow Thin"', '321GO!').catch(() => {}); } catch (e) {} };

// o: { down(k), up(k), stick(x, y), act(name, value), blip(go) }
export function makeHud(o) {
  const el = document.createElement('div'); el.id = 'fv'; el.className = 'sb'; const B = (k, label, x = '') => `<div class="fv-b ${k}" data-k="${k}" role="button" aria-label="${label}">${x}<b>${label}</b><kbd></kbd></div>`;
  el.innerHTML = `<div class="sb-big"></div><div class="fv-top" id="fv-score"><span class="nm a"><i></i><b></b></span><em class="a">0</em><time><b>0:00</b><small></small></time><em class="b">0</em><span class="nm b"><b></b><i></i></span></div>
<div class="sb-qc" id="sb-qc"><button type="button" class="qb" aria-label="Quick chat" aria-expanded="false">${ic('chat')}</button><div class="ql">${QUICK.map((t, i) => `<button type="button" data-q="${i}">${t}</button>`).join('')}</div></div>
<div class="qm" aria-live="polite"></div>
<div class="fv-msg" aria-live="polite"><b></b><small></small></div><div class="fv-cap"><span></span></div><div class="sb-at"><i></i></div><div class="fv-sw"></div><div class="sb-look"></div><div class="fv-zone"></div><div class="fv-stick"><i></i></div>
<div class="fv-btns">${B('use', 'POWER-UP', '<i class="pi"></i>')}${B('cam', 'BALL')}${B('slide', 'SLIDE')}${B('boost', 'BOOST', '<svg class="tk" viewBox="0 0 100 100"><circle class="k" cx="50" cy="50" r="44" pathLength="100"/><circle class="f" cx="50" cy="50" r="44" pathLength="100"/></svg>')}${B('jump', 'JUMP')}</div><div class="fv-hint"></div><div class="fv-scr" hidden></div>`;
  document.body.appendChild(el); const $ = (q) => el.querySelector(q), $$ = (q) => [...el.querySelectorAll(q)];
  const E = { a: $('.fv-top em.a'), b: $('.fv-top em.b'), na: $('.nm.a b'), nb: $('.nm.b b'), clk: $('time b'), hf: $('time small'), msg: $('.fv-msg'), mb: $('.fv-msg b'), ms: $('.fv-msg small'), cap: $('.fv-cap'), at: $('.sb-at'), big: $('.sb-big'), zone: $('.fv-zone'), st: $('.fv-stick'), kn: $('.fv-stick i'), sw: $('.fv-sw'), hint: $('.fv-hint'), scr: $('.fv-scr'), qc: $('.sb-qc'), qb: $('.qb'), qm: $('.qm'), lk: $('.sb-look'), tank: $('.tk .f') }, BT = Object.fromEntries($$('.fv-b').map(b => [b.dataset.k, b]));
  const was = {}, set = (k, v, f) => { if (was[k] === v) return; was[k] = v; f(v); }, off = [], on = (t, e, f, x) => { t.addEventListener(e, f, x); off.push(() => t.removeEventListener(e, f, x)); };
  const bd = makeBoard(el, () => o.board(), () => o.blip(false));
  let VW = innerWidth, VH = innerHeight, dead = false, safe = 0; const size = () => { VW = innerWidth; VH = innerHeight; safe = Math.max(0, (parseFloat(getComputedStyle($('.fv-top')).top) || 10) - 10); el.classList.toggle('wide', VW > VH); el.classList.toggle('low', VH < 480); rest(); hits = null; if (E.qc) qfit(); }; on(window, 'resize', size); on(window, 'orientationchange', () => setTimeout(() => dead || size(), 200));
  const touchy = () => el.classList.contains('tch'), setTouch = (v) => { if (touchy() !== v) el.classList.toggle('tch', v); };
  setTouch(!!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window));

  // ---- the stick: it comes up where your left thumb lands, and follows it if it goes further than it reaches
  // (as far as it's drawn: css/fives.css --u, less the knob)
  let R = 46; let sid = null, ox = 0, oy = 0; const at = (x, y) => { E.st.style.transform = `translate(${x}px, ${y}px)`; };
  function rest() { R = Math.min(46, (VW > VH ? Math.min(VH * 0.15, VW * 0.084, 78) : Math.min(VH * 0.082, VW * 0.17, 72)) * 0.76); if (sid !== null) return; at(Math.max(66, VW * 0.12), VH - (VW > VH ? 84 : Math.min(96, VH * 0.15))); E.kn.style.transform = ''; E.st.classList.remove('on'); }
  const mv = (e) => { if (e.pointerId !== sid) return; let x = e.clientX - ox, y = e.clientY - oy; const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d; } E.kn.style.transform = `translate(${x}px, ${y}px)`; const z = (v) => (Math.abs(v) < 0.12 ? 0 : Math.sign(v) * (Math.abs(v) - 0.12) / 0.88); o.stick(z(x / R), z(-y / R)); };
  const sup = (e) => { if (e && e.pointerId !== sid) return; sid = null; o.stick(0, 0); rest(); };
  on(E.zone, 'pointerdown', (e) => { e.preventDefault(); if (sid !== null) return; setTouch(true); sid = e.pointerId; try { E.zone.setPointerCapture(sid); } catch (x) {} ox = e.clientX; oy = e.clientY; at(Math.max(56, ox), Math.min(VH - 56, VH > VW ? Math.max(VH * 0.7 + 56, oy) : oy)); E.st.classList.add('on'); mv(e); }); on(E.zone, 'pointermove', mv); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) on(E.zone, k, sup);

  // ---- a finger anywhere else, looking ahead: a look round for as long as it's down (the owner: "move your camera also with your finger whilst driving in the direction your car is facing")
  let lid = null, lx = 0, ly = 0; const cl = (v) => Math.max(-1, Math.min(1, v)), lup = (e) => { if (e && e.pointerId !== lid) return; lid = null; o.look(0, 0); };
  on(E.lk, 'pointerdown', (e) => { e.preventDefault(); if (lid !== null) return; if (e.pointerType === 'touch') setTouch(true); lid = e.pointerId; lx = e.clientX; ly = e.clientY; try { E.lk.setPointerCapture(lid); } catch (x) {} }); on(E.lk, 'pointermove', (e) => { if (e.pointerId !== lid) return; const w = Math.min(VW, 520) * 0.62; o.look(cl((e.clientX - lx) / w), cl((e.clientY - ly) / w)); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) on(E.lk, k, lup);

  // the big words and quick chat, upright: never on each other. A goal and WRITTEN OFF go down under its button, and its four when they're out; where that'd be on your thumbs (a small phone in a
  // room, with CHAT and the mic over it all) the four wait till the words have gone. DEMO'D!, along the top, moves over to the left of the four, or only its small print does
  function bfit() {
    const e = E.big, b = e.querySelector('.bb'), box = (x) => x.getBoundingClientRect(), Q = E.qc.querySelector('.ql'); e.style.removeProperty('--at'); let wait = false;
    if (b && VH > VW && box(E.qb).height) { const q = box(Q), out = q.height > 0, h = b.offsetHeight / 2, slant = VW * 0.03;
      if (e.classList.contains('k-demo')) for (const x of b.querySelectorAll('b, small')) { x.style.left = ''; const r = b.offsetLeft + x.offsetLeft + x.offsetWidth - q.left + 6; if (out && r > 0 && b.offsetTop + x.offsetTop + x.offsetHeight > q.top - 4) x.style.left = -r + 'px'; }
      else if (e.classList.contains('goal') || e.classList.contains('k-dead')) { const under = (y) => Math.max(b.offsetTop, y + 5 + slant + h); let y = under(box(out ? Q : E.qb).bottom); if (out && y + h > box(e.classList.contains('goal') ? BT.cam : BT.slide).top) { wait = true; y = under(box(E.qb).bottom); } if (y > b.offsetTop) e.style.setProperty('--at', y + 'px'); } }
    el.classList.toggle('qwait', wait); }

  // ---- quick chat: the button top right, under the pause button, its four under that (they stay out till it's shut, and it's remembered); what's been said is top left (the owner, 2026-12-27)
  let was_p = 0, qopen = false, qt = [], cd = null; const qfit = () => { const said = !!E.qm.children.length; el.classList.toggle('qon', said); el.classList.toggle('qopen', qopen); document.body.style.setProperty('--sbqc', (said ? Math.round(E.qm.getBoundingClientRect().bottom) : 0) + 'px'); bfit(); };
  const qset = (v) => { qopen = !!v; E.qc.classList.toggle('open', qopen); E.qb.setAttribute('aria-expanded', String(qopen)); qfit(); };
  on(E.qb, 'pointerdown', (e) => { e.preventDefault(); if (e.pointerType === 'touch') setTouch(true); qset(!qopen); o.blip(false); o.kept(qopen); }); on(E.qc, 'pointerdown', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; e.preventDefault(); if (o.quick(+b.dataset.q) !== false) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } });
  const qclear = () => { for (const t of qt) clearTimeout(t); qt = []; E.qm.innerHTML = ''; cd = null; was.cl = 0; E.qc.classList.remove('cool'); qfit(); };

  // ---- the buttons. A thumb that's down on one and slides over JUMP presses that too (and keeps the first): BOOST and JUMP with the one thumb
  const held = new Map(); let hits = null; const over = (x, y) => { if (!hits) hits = ['jump', 'boost', 'slide'].map(k => { const r = BT[k].getBoundingClientRect(); return { k, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 + 3 }; }); const h = hits.find(q => (x - q.x) ** 2 + (y - q.y) ** 2 < q.r * q.r); return h ? h.k : ''; };
  const press = (k, d) => { const b = BT[k]; if (b) b.classList.toggle('dn', d); }, dn = (k) => { press(k, true); o.down(k); }, upp = (k) => { press(k, false); o.up(k); };
  for (const [k, b] of Object.entries(BT)) {
    on(b, 'pointerdown', (e) => { e.preventDefault(); if (e.pointerType === 'touch') setTouch(true); try { b.setPointerCapture(e.pointerId); } catch (x) {} held.set(e.pointerId, { k, two: '' }); dn(k); });
    on(b, 'pointermove', (e) => { const h = held.get(e.pointerId); if (!h || (h.k !== 'boost' && h.k !== 'jump')) return; const w = over(e.clientX, e.clientY), t = w && w !== h.k ? w : ''; if (t === h.two || (!w && !h.two)) return; if (h.two) upp(h.two); h.two = t; if (t) dn(t); });
    const up = (e) => { const h = held.get(e.pointerId); if (!h || h.k !== k) return; held.delete(e.pointerId); if (h.two) upp(h.two); upp(k); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, n, up); }
  function drop() { was_s = sid; for (const h of held.values()) { if (h.two) upp(h.two); upp(h.k); } held.clear(); for (const k in BT) press(k, false); if (sid !== null) sup(); if (lid !== null) lup(); }
  // A THUMB THAT'S ALREADY DOWN when the buttons come back (a replay's over, the wait's done) is on the stick from there, and on BOOST if that's where it is, so GO is go. (The owner, 2026-12-27: "go should let the player go
  // straight away on go". The stick used to be dead till it was lifted and put down again.) down_: every finger on the screen, where it came down and where it is
  const down_ = new Map(), where = (e) => { const f = down_.get(e.pointerId); if (f) { f.x = e.clientX; f.y = e.clientY; } }, gone = (e) => { down_.delete(e.pointerId); if (sid === e.pointerId) sup(); }; let was_s = null;
  on(window, 'pointerdown', (e) => { if (e.pointerType !== 'mouse') down_.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }); }, true); on(window, 'pointermove', where, true); on(window, 'pointerup', gone, true); on(window, 'pointercancel', gone, true);
  function again() { if (!down_.size || !touchy()) return; const z = E.zone.getBoundingClientRect(); over(-1e4, -1e4); const B = hits.find(h => h.k === 'boost'); for (const [id, f] of down_) { if (held.has(id) || id === sid || id === lid) continue;
    if (sid === null && f.x0 >= z.left && f.x0 <= z.right && f.y0 >= z.top && f.y0 <= z.bottom) { sid = id; if (was_s !== id) { ox = f.x0; oy = f.y0; } try { E.zone.setPointerCapture(id); } catch (x) {} at(Math.max(56, ox), Math.min(VH - 56, VH > VW ? Math.max(VH * 0.7 + 56, oy) : oy)); E.st.classList.add('on'); mv({ pointerId: id, clientX: f.x, clientY: f.y }); }
    else if ((f.x - B.x) ** 2 + (f.y - B.y) ** 2 < B.r * B.r) { try { BT.boost.setPointerCapture(id); } catch (x) {} held.set(id, { k: 'boost', two: '' }); dn('boost'); } } }
  on(el, 'contextmenu', (e) => e.preventDefault()); on(E.sw, 'pointerdown', (e) => { e.preventDefault(); o.act('skip'); });

  // ---- the full screens. Every button on them says what it does in data-a ("name" or "name:value")
  on(E.scr, 'click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, i = a.indexOf(':'); o.blip(b.classList.contains('go')); o.act(i < 0 ? a : a.slice(0, i), i < 0 ? null : a.slice(i + 1)); });
  let scr = '', shownAt = 0, spot = ''; E.scr.addEventListener('focusin', (e) => { spot = e.target.dataset.a || ''; });
  const focusFirst = () => { const b = E.scr.querySelector('.go:not(:disabled)') || E.scr.querySelector('.sel[data-a]:not(:disabled)') || E.scr.querySelector('[data-a]:not(:disabled)'); if (b) b.focus({ preventScroll: true }); };
  const show = (k, html) => { if (k) bd.shut(); const w = k && k === scr ? spot : '', y = k === scr ? E.scr.scrollTop : 0; if (k !== scr) shownAt = performance.now(); scr = k; E.scr.hidden = !k; el.dataset.scr = k; document.body.classList.toggle('fives-scr', !!k); if (k) { E.scr.className = 'fv-scr s-' + k; E.scr.innerHTML = html; E.scr.scrollTop = y; if (el.classList.contains('pad')) { const b = w && E.scr.querySelector(`[data-a="${CSS.escape(w)}"]:not(:disabled)`); if (b) b.focus({ preventScroll: true }); else focusFirst(); } } else E.scr.innerHTML = ''; if (document.body.classList.contains('mpon') && window.__layoutHud) window.__layoutHud(); };
  const seg = (k, vals, cur, x = '') => `<div class="seg">${vals.map(([v, t]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}" data-a="opt:${k}=${v}"${x}>${t}</button>`).join('')}</div>`, op = (name, body) => `<div class="rw op"><span><b>${name}</b></span>${body}</div>`;
  const head = (h, back = true) => `<div class="hd">${back ? `<button type="button" class="bk" data-a="back" aria-label="Back">${ic('back')}</button>` : ''}<h1>${h}</h1></div>`;
  const row = (q) => `<div class="cr1${q.me ? ' me' : ''}"><span class="pc">${im(q.id)}${q.p ? `<i class="p${q.p}">${q.p}</i>` : ''}</span><b style="--n:${q.name.split(' ').reduce((a, w) => Math.max(a, w.length), 1)}">${esc(q.name)}</b><em>${q.points}</em></div>`, side = (L, s) => `<div class="sd ${s ? 'b' : 'a'}"><h2>${s ? 'BLUES' : 'ORANGES'}</h2>${L.map(row).join('')}</div>`;

  const H = { el, bd, get scr() { return scr; }, press, touchy, drop,
    names(a, b) { set('na', a, (v) => { E.na.textContent = v; E.na.classList.toggle('lng', v.length > 9); }); set('nb', b, (v) => { E.nb.textContent = v; E.nb.classList.toggle('lng', v.length > 9); }); },
    score(a, b) { set('a', a, (v) => { E.a.textContent = v; bump(E.a); }); set('b', b, (v) => { E.b.textContent = v; bump(E.b); }); },
    clock(left, gold) { set('c', gold ? 'GOLD' : mmss(left), (v) => { E.clk.textContent = v; }); set('h', gold ? 'NEXT GOAL' : '', (v) => { E.hf.textContent = v; }); set('lt', gold || left <= 20, (v) => E.clk.classList.toggle('late', !!v)); },
    // the tank, 0 to 100, and whether you're on it
    boost(v, burn, sup) { set('bo', Math.round(v), (n) => { E.tank.style.strokeDasharray = n + ' 200'; BT.boost.children[1].textContent = n; BT.boost.classList.toggle('out', n < 1); }); set('bu', !!burn, (b) => BT.boost.classList.toggle('on', b)); set('su', !!sup, (b) => BT.boost.classList.toggle('sup', b)); },
    // POWER-UPS: their own button, what you've got (p, which of power.js POWER) or how long till you have (nx). p -1: they're off, and it isn't there (it was the horn: the owner had it taken off, 2026-12-27)
    power(p, nx, stuck, P) { if (p < 0) { set('pw', '', () => { BT.use.classList.remove('pgot', 'pgap', 'pop'); was_p = 0; }); return; } const t = stuck ? 'FIRE IT' : p ? P[p].name : nx > 0 ? String(Math.ceil(nx)) : ''; set('pw', p + t, () => { const b = BT.use; b.classList.toggle('pgot', !!p); b.classList.toggle('pgap', !p); const i = document.createElement('i'); i.className = 'pi'; i.innerHTML = p ? ic(PIC[p]) : ''; b.querySelector('.pi').replaceWith(i); b.querySelector('b').textContent = t; b.setAttribute('aria-label', p ? P[p].name : 'Power-up on its way'); if (p && !was_p) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } was_p = p; }); },
    looking(ball) { set('cam', !!ball, (v) => { BT.cam.children[0].textContent = v ? 'BALL' : 'AHEAD'; BT.cam.classList.toggle('on', v); el.classList.toggle('ahead', !v); if (v && lid !== null) lup(); }); },
    // somebody's said something: k, which of the four. ONE box, a thin line each: their name in their side's colour, then the words (the owner, 2026-12-27: "one box rather than multiple boxes per message, messages thinner too"). The last three, for five seconds each
    say(name, side, k, mine) { if (!QUICK[k]) return; const d = document.createElement('p'); d.className = (side ? 'b' : 'a') + (mine ? ' me' : ''); d.style.setProperty('--l', (String(name).length * 0.93 + QUICK[k].length * 0.5 + 0.5).toFixed(1)); d.innerHTML = `<b>${esc(name)}</b><span>${QUICK[k]}</span>`; E.qm.insertBefore(d, cd); while (E.qm.querySelectorAll('p:not(.cooling)').length > (VH < 700 ? 2 : 3)) E.qm.firstChild.remove(); qfit(); const t = setTimeout(() => { d.remove(); if (!dead) qfit(); }, 5000); qt.push(t); if (qt.length > 40) qt.splice(0, 20); },
    // you've said too much too quickly: how long till the next, in the same box, and the four go dim (0: it's over). (It used to just not say anything)
    cool(n) { set('cl', n, (v) => { if (!v) { if (cd) cd.remove(); cd = null; } else { if (!cd) { cd = document.createElement('p'); cd.className = 'cooling'; E.qm.appendChild(cd); } cd.textContent = `Chat cooldown: ${v}s`; } E.qc.classList.toggle('cool', !!v); qfit(); }); },
    // which way the ball is when it isn't on the screen: an arrow at the edge, on the side it's on. (a: -1 left, 1 right, 0 it's in sight)
    arrow(a) { set('ar', a, (v) => { E.at.className = 'sb-at' + (v ? v < 0 ? ' on l' : ' on r' : ''); }); },
    // 'play' the buttons, 'watch' none (a tap skips), '' nothing at all
    mode(m, hint = '') { set('mode', m, (v) => { el.dataset.m = v; hits = null; if (!v) { E.msg.classList.remove('on'); H.hush(); qclear(); } if (v !== 'play') drop(); else again(); }); set('hint', hint, (v) => { E.hint.innerHTML = v; }); },
    pad(kind) { set('pad', kind || '', (v) => { el.classList.toggle('pad', !!v); for (const k in BT) { const n = BT[k].lastChild; n.textContent = v ? glyph(PADK[k], v) : KEYS[k]; n.className = v ? 'p-' + PADK[k] : ''; } }); },
    // (mum: practice has one place for words, the strip at the top, and they go there instead: practicepage.js)
    mum: null, screen: show, clear() { H.hush(); E.msg.classList.remove('on'); E.cap.classList.remove('on'); },
    msg(big, small = '', cls = '', secs = 1.6, pri = 1) { if (H.mum) { H.mum(big, ''); return; } if (E.msg._t > performance.now() && pri < E.msg._p) return; E.msg._p = pri; E.msg._t = performance.now() + secs * 1000; E.mb.textContent = big; E.msg.style.setProperty('--n', Math.max(5, big.length)); E.msg.style.setProperty('--lw', Math.max(...big.split(' ').map(w => w.length))); E.ms.innerHTML = small; E.msg.className = 'fv-msg ' + cls; requestAnimationFrame(() => { E.msg.classList.add('on'); }); clearTimeout(E.msg._o); E.msg._o = setTimeout(() => E.msg.classList.remove('on'), secs * 1000); },
    // THE BIG ONES: 3, 2, 1 in a thin ring, GO, a goal in the middle with how hard it was hit under it, DEMO'D! along the top, and WRITTEN OFF across the middle when it's you. Under every button and
    // number on the page (it's first in it), and only ever moved, turned, sized and faded, so it costs the phone nothing. Nothing here pushes the picture about. k: how it goes (css/salad.css k-*);
    // o: { sm the words under it (html), kmh how hard, secs, bits }
    big(k, word, o = {}) {
      const { sm = '', kmh = 0, secs = 1.2, bits = 0 } = o, e = E.big, left = k === 'n' ? Math.max(1, Math.min(3, +word || 3)) : 0; let s = ''; for (let i = 0; i < bits; i++) s += `<i class="sp" style="--a:${Math.round(i * 360 / bits + (i * 47) % 19)}deg;--r:${28 + (i * 37) % 26}vmin;--z:${7 + (i * 5) % 9}px;--q:${(i % 5) * 18}ms"></i>`;
      e.className = 'sb-big k-' + k + (k.startsWith('goal') ? ' goal' : ''); e.style.cssText = `--n:${Math.max(1, word.length)};--out:${Math.max(0.2, secs - 0.24).toFixed(2)}s`;
      e.innerHTML = `${k === 'dead' ? '<i class="fl"></i>' : ''}<div class="bb">${s}${left ? `<svg class="rn" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="3"/><circle class="f" cx="50" cy="50" r="47" pathLength="3" stroke-dasharray="${left} 9"/></svg>` : ''}<b aria-label="${esc(word)}">${[...word].map((l, i) => `<span style="--i:${i}">${l === ' ' ? '&nbsp;' : esc(l)}</span>`).join('')}</b>${sm ? `<small>${sm}</small>` : ''}${kmh ? `<em><span>${kmh}</span> km/h</em>` : ''}</div>`;
      bfit(); E.msg.classList.remove('on'); E.msg._t = 0; E.cap.classList.remove('on'); clearTimeout(e._o); e._o = setTimeout(H.hush, secs * 1000); },
    // (its small print, while it's up: Back in 3, 2, 1)
    under(t) { const s = E.big.querySelector('small'); if (s && s.textContent !== t) s.textContent = t; },
    hush() { clearTimeout(E.big._o); if (E.big.firstChild) { E.big.innerHTML = ''; E.big.className = 'sb-big'; bfit(); } },
    cap(t, secs = 3) { if (H.mum) { if (t) H.mum(t, ''); return; } E.cap.firstChild.textContent = t; E.cap.classList.toggle('on', !!t); clearTimeout(E.cap._o); if (t) E.cap._o = setTimeout(() => E.cap.classList.remove('on'), secs * 1000); },
    // ---- THE MENU, one thing at a time (the owner: "you go one at a time. So you choose the game mode first on one page, then choose where to play it and then the other options on the last page"):
    // which game, where, and the rest. A tap picks it and goes on; what you had last time is lit, so it's three taps and you're off. Your car's at the bottom of all of them.
    // s: { page, id, o, prac: it's practice you're picking a place for, room, guest: the host's name, when the picking's theirs }
    menu(s) {
      const g = s.guest, D = g ? ' disabled' : '', n = Object.keys(s.o.rules || {}).length, m = MODES.find(q => q.id === s.o.mode) || MODES[0], me = myCar(s.id), i = Math.max(0, PAGES.indexOf(s.page)), of = s.prac ? 2 : 3, pk = (k, c) => (packed(k) ? `<img class="${c}" src="${packed(k)}" alt="" decoding="sync" draggable="false">` : ''), mine = im(me, ' class="c"');
      const ART = { normal: pk('b_football', 'b') + mine, heat: pk('t_flames', 'f') + pk('b_football', 'b'), power: pk('t_bolts', 'b'), custom: pk('b_beach', 'b') + mine }, here = ARENAS.find(a => a.id === s.o.arena), top = (h) => `${head(h, !g)}<div class="stp" role="img" aria-label="Page ${i + 1} of ${of}">${Array.from({ length: of }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
      const car = `<button type="button" class="yc" data-a="tab:cars"><span class="pc">${im(me)}</span><span><small>YOUR CAR</small><b>${esc(carOf(me).name)}</b></span>${ic('right')}</button>`, foot = (h) => (g ? `<div class="ft"><p>${esc(g)} ${['is picking the game', 'is picking where', 'is nearly done'][i]}</p></div>` : h);
      if (i === 0) show('men', `${top('WHICH GAME?')}<div class="md">${MODES.map(q => `<button type="button" class="mo ${q.id}${q === m ? ' sel' : ''}" aria-pressed="${q === m}" data-a="pick:${q.id}"${D}><i class="ar_">${ART[q.id]}</i><b>${q.name}</b><small>${esc(q.id === 'custom' && n ? `${n} silly rule${n > 1 ? 's' : ''} on` : q.line)}</small></button>`).join('')}${s.room ? '' : `<button type="button" class="mo prc" data-a="prac"><i class="ar_">${pk('b_tennis', 'b')}</i><b>PRACTICE</b><small>On your own, with seven challenges</small></button>`}</div>${car}${foot('')}`);
      else if (i === 1) show('men', `${top(s.prac ? 'PRACTISE WHERE?' : 'WHERE?')}<div class="ar">${ARENAS.map(a => `<button type="button" class="at${a.id === s.o.arena ? ' sel' : ''}" aria-pressed="${a.id === s.o.arena}" data-a="at:${a.id}"${D}>${im('@' + a.id)}<b>${a.name}</b></button>`).join('')}<button type="button" class="at any${s.o.arena === 'any' ? ' sel' : ''}" aria-pressed="${s.o.arena === 'any'}" data-a="at:any"${D}>${ic('dice')}<b>ANY OF THEM</b></button></div>${car}${foot('')}`);
      else show('men', `${top('OPTIONS')}<div class="tk_">${here ? im('@' + here.id) : `<i>${ic('dice')}</i>`}<div><b>${m.name}</b><small>${esc(here ? here.name : 'Any of the three')}${s.o.mode === 'custom' && n ? `, ${n} silly rule${n > 1 ? 's' : ''}` : ''}</small></div></div>
<div class="ls">${op(s.room ? 'A side, at least' : 'A side', seg('n', [1, 2, 3, 4, 5].map(n => [n, n]), s.o.n, D))}${op('Minutes', seg('mins', [[2, 2], [3, 3], [5, 5]], s.o.mins, D))}${op('The others', seg('level', LEVELS.map((l, i) => [i, l.name]), s.o.level, D))}</div>${car}${foot('<div class="ft"><button type="button" class="go" data-a="go">DRIVE</button></div>')}`); },
    // YOUR CAR: the garage it's stood in, your four, your trail and your ball; and on your own, whose you're having. s: { id, see, room }
    garage(s) { show('gar', `${head('YOUR CAR')}${card(s)}${s.room ? '' : `<div class="cg">${Object.keys(CARS).map(id => `<button type="button" class="cc${id === s.id ? ' sel' : ''}" data-a="car:${id}" aria-label="${esc(nameOf(id))}, ${esc(carOf(myCar(id)).name)}" aria-pressed="${id === s.id}"><span class="pc">${im(myCar(id))}</span><b>${esc(nameOf(id))}</b></button>`).join('')}</div>`}<div class="ft"><button type="button" class="go" data-a="back">DONE</button></div>`); },
    // (a page of the locker: the trails, or the balls. locker.js pageOf)
    page(k, html) { const at = scr === k && E.scr.querySelector('.lkg'), y = at ? at.scrollTop : 0; show(k, html); E.scr.querySelector('.lkg').scrollTop = y; },
    // the silly rules: every one's a button that goes round what it can be. s: { o, say: the last one touched, in words }
    rules(s) { const R = s.o.rules || {}, at = E.scr.querySelector('.rl'), y = at ? at.scrollTop : 0, g = s.guest, D = g ? ' disabled' : ''; show('rul', `${head('SILLY RULES', !g)}
${g ? '' : `<div class="rs">${READY.map(([n], i) => `<button type="button" data-a="set:${i}">${n}</button>`).join('')}<button type="button" class="di" data-a="dice">${ic('dice')} ANYTHING</button><button type="button" class="cl" data-a="clear">CLEAR</button></div>`}
<div class="rl">${RULES.map(r => { const v = r.of[R[r.k] || 0]; return `<button type="button" class="ru${R[r.k] ? ' on' : ''}" data-a="rule:${r.k}"${D}><small>${r.name}</small><b>${v[1]}</b></button>`; }).join('')}</div>
${g ? `<div class="ft"><p>${esc(g)} is picking the silly rules</p></div>` : `<p class="sy">${esc(s.say || 'Tap one to change it. Lit ones are on')}</p><div class="ft"><button type="button" class="go" data-a="next">NEXT</button></div>`}`); const L = E.scr.querySelector('.rl'); if (L) L.scrollTop = y; },
    wait(t, sub) { show('wait', `<div class="bx">${ic('car')}<h1>${esc(t)}</h1><p>${esc(sub)}</p></div>`); },
    // full time: how it went, the podium (podium.js: the game's own picture, in the hole at the top of this page) and the scores under it.
    // s: { title, score, sides: [[{ id, name, points, me, p: 1 to 3 if they're up on it }]], best: { name, why }, news, btns: [[act, text, cls]], wait }
    full(s) { show('full', `<div class="hd"><h1>${esc(s.title)}</h1></div><div class="sh"><div class="bg"><span>ORANGES</span><b style="--c:${COL[0]}">${s.score[0]}</b><i>-</i><b style="--c:${COL[1]}">${s.score[1]}</b><span>BLUES</span></div><p class="bst">${esc(s.best.name)} was the best: ${esc(s.best.why)}</p><div class="two">${side(s.sides[0], 0)}${side(s.sides[1], 1)}</div>${s.news || ''}
<div class="ft"><div class="gos">${s.btns.map(([a, t, c]) => `<button type="button" class="${c || ''}" data-a="${a}">${t}</button>`).join('')}</div>${s.wait ? `<p>${esc(s.wait)}</p>` : ''}</div></div>`); },
    // (the hole: what's left of the screen between the words and the scores, as bits of it from the top left. podium.js puts its picture in there)
    hole() { const q = scr === 'full' && E.scr.querySelector('.sh'), h = q && E.scr.querySelector('.hd h1'); if (!q || !VW || !VH) return null; const r = q.getBoundingClientRect(), w = VW > VH, y0 = Math.max(0, h.getBoundingClientRect().bottom) / VH; return w ? { x0: 0, x1: r.left / VW, y0, y1: 1 } : { x0: 0, x1: 1, y0, y1: r.top / VH }; },
    hide() { if (scr) show(''); },
    nav(k) { if (!scr || (k === 'a' && performance.now() - shownAt < 450)) return; const b = E.scr.querySelector('.bk[data-a]'); padMenu(E.scr, k, () => { if (b) b.click(); }, '.go'); },
    // IN A ROOM (main.js layout asks, a few times a second): CHAT and VOICE are always up in the corner, a screen's heading keeps out of their way, and what people type goes
    // over the stick on an upright phone, down the left on a wide one, or over a screen's own buttons: as many of the newest lines as fit
    corner(log, gap) {
      const box = (e) => { if (!e || !e.checkVisibility || !e.checkVisibility({ visibilityProperty: true })) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; }, id = (i) => box(document.getElementById(i)), hd = scr && box(E.scr.querySelector('.hd'));
      let left = 1e4; for (const i of ['menu-btn', 'chat-btn', 'vc-bar']) { const r = id(i); if (r) left = Math.min(left, r.left); } set('cor', !!hd && left < 1e4, (v) => el.classList.toggle('corner', v)); set('row', hd && left < 1e4 ? Math.max(0, Math.round((VW > VH && VH >= 480 ? VW : hd.right) - left + 8)) : 0, (v) => el.style.setProperty('--row', v + 'px'));
      if (!log.children.length) return; const wide = VW > VH, sl = Math.max(10, safe), vl = id('vc-list'); let l = sl, t = 0, b = 0, w = VW - sl * 2, up = true;
      if (!scr) { const s = box(E.st), k = box($('.fv-btns')); if (wide) { up = false; const q = box($('.scores')) || box($('.fv-top')); t = Math.max(q ? q.bottom + gap : 58, vl ? vl.bottom + gap : 0, box(E.qm) && E.qm.children.length ? box(E.qm).bottom + gap : 0); b = Math.min(s ? s.top : 1e4, VH * 0.83) - gap; w = VW * 0.28 - 10; } else { b = Math.min(s ? s.top : 1e4, k ? k.top : 1e4, VH * 0.83) - gap; t = VH * 0.7; } }
      else if (scr === 'wait') { const q = box(E.scr.querySelector('.bx')); t = q ? q.bottom + 10 : VH * 0.7; b = VH - 12; } else { const f = box(E.scr.querySelector('.ft')); if (f) { b = f.top - gap; l = f.left; w = f.width; for (const c of E.scr.querySelectorAll('.cr1, .rw, .cc, .yc')) { const r = box(c); if (r && r.left < f.right && r.right > f.left) t = Math.max(t, r.bottom + gap); } } }
      const Y = log.style; Y.left = l + 'px'; Y.maxWidth = w + 'px'; Y.top = t + 'px'; const fits = () => log.offsetHeight <= b - t + 1; while (log.children.length > 1 && !fits()) log.firstChild.remove(); const ok = fits(); Y.visibility = ok ? '' : 'hidden'; if (ok && up) Y.top = Math.round(b - log.offsetHeight) + 'px'; },
    dispose() { bd.dispose(); qclear(); document.body.style.removeProperty('--sbqc'); window.__fvHud = null; const l = document.getElementById('chat-log'); if (l) l.style.maxWidth = ''; dead = true; for (const f of off) f(); clearTimeout(E.msg._o); clearTimeout(E.cap._o); clearTimeout(E.big._o); el.remove(); document.body.classList.remove('fives-scr'); } };
  function bump(e) { e.classList.remove('bp'); requestAnimationFrame(() => e.classList.add('bp')); }
  qset(o.qc); size(); H.pad(''); H.mode(''); H.looking(true); window.__fvHud = H; return H;
}
