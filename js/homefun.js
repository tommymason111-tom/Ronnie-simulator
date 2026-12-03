// THE HOME SCREEN'S EXTRAS (the title screen with Ronnie on it; the mood, the voice and the feeding are in menu.js and ronnieHero.js):
//   - GROWTH: every bite fills a small bar and fattens his belly (a rare golden piece fills it a lot). From about a third full the buttons
//     round him start to crack (thin lines at their corners, never over the writing, never in the way of a tap: pointer-events none).
//     Full: the screen cracks, shatters, and the home screen starts again from nothing. The glass never takes a touch, so a tap
//     (PLAY, the cog) always gets through, and it clears itself after about three seconds whatever happens.
//   - SLEEP: nobody touched anything for 40 s and he dozes off (eyes shut, zzz, slow breaths) until you tap him or feed him.
//   - SHAKE: shaking the phone (devicemotion; iOS asks permission on the first tap) makes the food rain harder; R does it on a computer.
//   - HAPTICS: a buzz when he eats (navigator.vibrate, where there is one).
// Tests: tests/homefun.test.mjs
const $ = (s) => document.querySelector(s);
const HM = () => window.__homeRonnie || {};
const hero = () => window.ronnieHero;
const titleOn = () => { const st = $('#start'), sc = $('#start .screen[data-s="title"]'); return !!st && !st.classList.contains('gone') && !!sc && sc.classList.contains('on') && !document.hidden; };

const F = window.homeFun = { growth: 0, asleep: false, act: performance.now(), sleepAfter: 40000, shattering: false, shakes: 0, rare: 0, buzzes: [] };

const css = document.createElement('style');
css.textContent = `
  #grow { position: absolute; z-index: 2; left: 50%; bottom: 2px; transform: translateX(-50%); width: 42%; max-width: 170px; height: 11px; border: 2px solid #111; border-radius: 8px; background: rgba(6,10,34,.72); overflow: hidden; pointer-events: none; box-sizing: border-box; }
  #grow i { display: block; height: 100%; width: 0; background: linear-gradient(180deg, #ffd25a, #f08a1c); transition: width .35s; }
  #grow.hot i { background: linear-gradient(180deg, #ff8a5a, #e0301c); }
  #cracks { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 42; pointer-events: none; }
  #shatter { position: fixed; inset: 0; z-index: 9990; pointer-events: none; overflow: hidden; }
  #shatter .sh { position: absolute; inset: 0; background: linear-gradient(135deg, rgba(210,235,255,.34), rgba(120,170,230,.16) 60%, rgba(255,255,255,.3)); will-change: transform, opacity; }
  #shatter .fl { position: absolute; inset: 0; background: #fff; opacity: 0; }
  .zzz { position: absolute; z-index: 3; pointer-events: none; font: 900 20px "Arial Black", Arial, sans-serif; color: #dfe8ff; -webkit-text-stroke: 1.5px #111; text-shadow: 0 2px 0 rgba(0,0,0,.35); animation: zzzUp 2.6s ease-out forwards; }
  @keyframes zzzUp { 0% { opacity: 0; transform: translate(0, 0) scale(.6); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(26px, -70px) scale(1.5) rotate(12deg); } }
  #rain span.rare { filter: drop-shadow(0 0 6px #ffd84a) drop-shadow(0 0 14px #fff2a0); animation: rareGlint 0.7s ease-in-out infinite alternate; }
  @keyframes rareGlint { from { opacity: .75; } to { opacity: 1; } }
`;
document.head.appendChild(css);

const buzz = (p) => { F.buzzes.push(p); try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const sound = (n, v = 0.9) => import('./audio.js').then(A => { A.initAudio(); A.sfx(n, null, v); }).catch(() => {});
const pop = (txt, color) => { const r = $('.herobox').getBoundingClientRect(), p = document.createElement('b'); p.className = 'popword'; p.textContent = txt; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height * 0.3) + 'px'; p.style.color = color; document.body.appendChild(p); setTimeout(() => p.remove(), 1400); };

// ---- the growth bar
let bar = null;
const ensureBar = () => { if (bar && bar.isConnected) return bar; const hb = $('.herobox'); if (!hb) return null; bar = document.createElement('div'); bar.id = 'grow'; bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Ronnie is full'); bar.innerHTML = '<i></i>'; hb.appendChild(bar); return bar; };
const stageOf = (g) => g < 35 ? 0 : g < 55 ? 1 : g < 75 ? 2 : 3;
function show() {
  const b = ensureBar(); if (b) { b.firstChild.style.width = F.growth + '%'; b.classList.toggle('hot', F.growth >= 75); b.setAttribute('aria-valuenow', Math.round(F.growth)); }
  if (hero() && hero().belly) hero().belly(F.growth / 100);
  drawCracks();
}
F.grow = (n) => { F.growth = Math.max(0, Math.min(100, F.growth + n)); show(); if (F.growth >= 100 && !F.shattering) F.shatter(); };

// ---- the cracks: thin lines at the corners of the buttons (the same every time: seeded), more of them as he fills up
let svg = null, crackKey = '';
const rng = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const TARGETS = '#start .playbtn, #cog, #lb-open, #start .screen[data-s="title"] .smallrow .midbtn, #start .screen[data-s="title"] #title-vr';
function crackPath(r, rand, st, rect) {      // a crack from one corner of the rect, walking inwards, with branches; never past 42% of the way across
  const out = [], cx = rect.left + (rand() < 0.5 ? 0 : rect.width), cy = rect.top + (rand() < 0.5 ? 0 : rect.height), sx = cx > rect.left + rect.width / 2 ? -1 : 1, sy = cy > rect.top + rect.height / 2 ? -1 : 1;
  const n = 2 + st * 2, maxX = Math.min(rect.width * 0.3, 70), maxY = rect.height * 0.85;
  for (let k = 0; k < n; k++) {
    let x = cx, y = cy, a = Math.atan2(sy * (0.3 + rand() * 0.9), sx * (0.4 + rand())), d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const segs = 3 + Math.floor(rand() * 3);
    for (let q = 0; q < segs; q++) { a += (rand() - 0.5) * 1.1; const l = 5 + rand() * (rect.width * 0.08 + 4); x += Math.cos(a) * l; y += Math.sin(a) * l; if (Math.abs(x - cx) > maxX || Math.abs(y - cy) > maxY || x < rect.left || x > rect.left + rect.width || y < rect.top || y > rect.top + rect.height) break; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
    out.push(d);
  }
  return out;
}
function drawCracks() {
  const st = stageOf(F.growth), on = titleOn() && st > 0;
  if (!on) { if (svg) { svg.remove(); svg = null; crackKey = ''; } return; }
  const els = [...document.querySelectorAll(TARGETS)].filter(e => e.offsetParent !== null || e.id === 'cog' || e.id === 'lb-open');
  const items = els.map((e, i) => ({ e, i, rect: e.getBoundingClientRect() })).filter(o => o.rect.width > 8 && o.rect.height > 8 && (st >= 2 || o.e.classList.contains('playbtn')));
  const key = st + '|' + items.map(o => [o.i, Math.round(o.rect.left), Math.round(o.rect.top), Math.round(o.rect.width), Math.round(o.rect.height)].join(',')).join(';') + '|' + innerWidth + 'x' + innerHeight;
  if (key === crackKey && svg && svg.isConnected) return; crackKey = key;
  if (!svg || !svg.isConnected) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'cracks'; svg.setAttribute('aria-hidden', 'true'); document.body.appendChild(svg); }
  let h = '';
  for (const o of items) { const rand = rng(1234 + o.i * 77 + Math.round(o.rect.width)); for (const d of crackPath(o.e, rand, st, o.rect)) h += `<path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="#0a0a0a" stroke-opacity=".85" stroke-width="1.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; }
  if (st >= 3) {      // the screen itself, from its corners (kept to the outer edges)
    const rand = rng(99), W = innerWidth, H = innerHeight;
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) for (let k = 0; k < 3; k++) {
      let x = cx, y = cy, a = Math.atan2(sy * (0.3 + rand()), sx * (0.3 + rand())), d = `M${x} ${y}`;
      for (let q = 0; q < 5; q++) { a += (rand() - 0.5) * 1.0; const l = 14 + rand() * W * 0.07; x += Math.cos(a) * l; y += Math.sin(a) * l; if (Math.abs(x - cx) > W * 0.2 || Math.abs(y - cy) > H * 0.14) break; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
      h += `<path d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" fill="none"/><path d="${d}" stroke="#0a0a0a" stroke-opacity=".7" stroke-width="1.1" fill="none"/>`;
    }
  }
  svg.innerHTML = h;
}

// ---- the shatter: cracks run out from where it broke, a flash, the glass falls away, and he starts again, empty and thin
F.shatter = () => {
  if (F.shattering || !titleOn()) return; F.shattering = true; const t0 = performance.now();
  const W = innerWidth, H = innerHeight, ox = W * (0.25 + Math.random() * 0.5), oy = H * 0.82;      // (it breaks low down, out of the middle)
  const ov = document.createElement('div'); ov.id = 'shatter'; document.body.appendChild(ov);
  const rand = rng(7), N = 16, pts = [];
  for (let k = 0; k < N; k++) { const a = k / N * 6.2832 + (rand() - 0.5) * 0.25, rr = Math.hypot(W, H) * (0.7 + rand() * 0.3); pts.push([ox + Math.cos(a) * rr, oy + Math.sin(a) * rr]); }
  let lines = ''; for (const [x, y] of pts) lines += `<line x1="${ox}" y1="${oy}" x2="${x}" y2="${y}" stroke="#fff" stroke-width="2" stroke-opacity=".8" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur=".45s" fill="freeze"/></line>`;
  ov.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0">${lines}</svg><div class="fl"></div>`;
  sound('shatter', 0.9); buzz([80, 40, 120]);
  const fl = ov.querySelector('.fl'); fl.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.12 }, { opacity: 0 }], { duration: 500, delay: 420, fill: 'forwards' });
  setTimeout(() => {      // the pieces: wedges round the break point, flying out and falling
    for (let k = 0; k < N; k++) {
      const a = pts[k], b = pts[(k + 1) % N], d = document.createElement('div'); d.className = 'sh';
      d.style.clipPath = `polygon(${ox}px ${oy}px, ${a[0]}px ${a[1]}px, ${b[0]}px ${b[1]}px)`; ov.appendChild(d);
      const mx = (a[0] + b[0]) / 2 - ox, my = (a[1] + b[1]) / 2 - oy, L = Math.hypot(mx, my) || 1;
      d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${mx / L * 70}px, ${my / L * 70 + H * 0.9}px) rotate(${(rand() - 0.5) * 50}deg)`, opacity: 0 }], { duration: 1100 + rand() * 500, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    }
    ov.querySelector('svg').remove();
  }, 750);
  const done = () => { ov.remove(); F.shattering = false; F.reset(); };
  setTimeout(done, 2500);      // (always: nothing is left on the screen)
  F.shatterT = t0;
};
F.reset = () => { F.growth = 0; crackKey = ''; F.act = performance.now(); const h = HM(); h.score = 0; h.hangry = false; h.lastFeed = performance.now(); if (hero() && hero().mood) hero().mood(0, 0); show(); document.querySelectorAll('#shatter').forEach(e => e.remove()); F.shattering = false; };

// ---- feeding hooks (menu.js fed() calls these)
F.fed = (type) => {
  F.act = performance.now(); F.wake();
  if (type === 'rare') { F.rare++; buzz([30, 40, 70]); pop('GOLDEN!', '#ffd84a'); F.grow(30); } else { buzz(25); F.grow(8); }
};
F.spat = () => { F.act = performance.now(); F.wake(); buzz(60); };

// ---- sleep
let zT = 0;
F.sleep = () => { if (F.asleep || !titleOn()) return; F.asleep = true; HM().asleep = true; if (hero() && hero().sleep) hero().sleep(true); zT = 0; };
F.wake = () => { if (!F.asleep) return false; F.asleep = false; HM().asleep = false; F.act = performance.now(); if (hero() && hero().sleep) hero().sleep(false); document.querySelectorAll('.zzz').forEach(e => e.remove()); return true; };
const zzz = () => { const hb = $('.herobox'); if (!hb) return; const z = document.createElement('b'); z.className = 'zzz'; z.textContent = Math.random() < 0.5 ? 'Z' : 'z'; z.style.left = (56 + Math.random() * 6) + '%'; z.style.top = (30 + Math.random() * 4) + '%'; hb.appendChild(z); setTimeout(() => z.remove(), 2700); };
addEventListener('pointerdown', () => { F.act = performance.now(); }, true);

// ---- shake the phone: harder rain
F.shake = () => { F.shakes++; const h = HM(); h.rainUntil = performance.now() + 4500; F.act = performance.now(); buzz(40); };
let lastMag = 0, lastShake = 0, motionOn = false;
const onMotion = (e) => { const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return; const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0), d = Math.abs(m - lastMag); lastMag = m; const now = performance.now();
  if (d > 14 && now - lastShake > 700 && titleOn()) { lastShake = now; F.shake(); } };
const startMotion = () => { if (motionOn) return; motionOn = true; addEventListener('devicemotion', onMotion); };
if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {      // iOS: it has to be asked for on a tap
  const ask = () => { removeEventListener('pointerup', ask, true); DeviceMotionEvent.requestPermission().then(r => { if (r === 'granted') startMotion(); }).catch(() => {}); };
  addEventListener('pointerup', ask, true);
} else startMotion();
addEventListener('keydown', (e) => { if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey && titleOn() && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) F.shake(); });

// ---- the ticks
setInterval(() => {
  const on = titleOn(), now = performance.now();
  if (!on) { if (F.asleep) F.wake(); if (svg) drawCracks(); return; }
  ensureBar(); drawCracks();
  if (!F.asleep && !F.shattering && now - F.act > F.sleepAfter && hero() && !hero().busy) F.sleep();
  if (F.asleep && now - zT > 1300) { zT = now; zzz(); }
}, 400);
addEventListener('resize', () => { crackKey = ''; drawCracks(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && F.asleep) F.wake(); });
