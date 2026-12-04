// THE HOME SCREEN'S EXTRAS (the title screen with Ronnie on it; the mood, the voice and the feeding are in menu.js and ronnieHero.js):
//   - SLEEP: nobody touched anything for 40 s and he dozes off (eyes shut, zzz, slow breaths) until you tap him or feed him.
//   - SHAKE: shaking the phone (devicemotion; iOS asks permission on the first tap) makes the food rain harder; R does it on a computer.
//   - HAPTICS: a buzz when he eats (navigator.vibrate, where there is one).
// Tests: tests/homefun.test.mjs
const $ = (s) => document.querySelector(s);
const HM = () => window.__homeRonnie || {};
const hero = () => window.ronnieHero;
const titleOn = () => { const st = $('#start'), sc = $('#start .screen[data-s="title"]'); return !!st && !st.classList.contains('gone') && !!sc && sc.classList.contains('on') && !document.hidden; };

const F = window.homeFun = { asleep: false, act: performance.now(), sleepAfter: 40000, shakes: 0, rare: 0, buzzes: [] };

const css = document.createElement('style');
css.textContent = `
  .zzz { position: absolute; z-index: 3; pointer-events: none; font: 900 20px "Arial Black", Arial, sans-serif; color: #dfe8ff; -webkit-text-stroke: 1.5px #111; text-shadow: 0 2px 0 rgba(0,0,0,.35); animation: zzzUp 2.6s ease-out forwards; }
  @keyframes zzzUp { 0% { opacity: 0; transform: translate(0, 0) scale(.6); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(26px, -70px) scale(1.5) rotate(12deg); } }
  #rain span.rare { filter: drop-shadow(0 0 6px #ffd84a) drop-shadow(0 0 14px #fff2a0); animation: rareGlint 0.7s ease-in-out infinite alternate; }
  @keyframes rareGlint { from { opacity: .75; } to { opacity: 1; } }
`;
document.head.appendChild(css);

const buzz = (p) => { F.buzzes.push(p); try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const pop = (txt, color) => { const r = $('.herobox').getBoundingClientRect(), p = document.createElement('b'); p.className = 'popword'; p.textContent = txt; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height * 0.3) + 'px'; p.style.color = color; document.body.appendChild(p); setTimeout(() => p.remove(), 1400); };

// ---- feeding hooks (menu.js fed() calls these)
F.fed = (type) => {
  F.act = performance.now(); F.wake();
  if (type === 'rare') { F.rare++; buzz([30, 40, 70]); pop('GOLDEN!', '#ffd84a'); } else buzz(25);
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
  if (!on) { if (F.asleep) F.wake(); return; }
  if (!F.asleep && now - F.act > F.sleepAfter && hero() && !hero().busy) F.sleep();
  if (F.asleep && now - zT > 1300) { zT = now; zzz(); }
}, 400);
document.addEventListener('visibilitychange', () => { if (document.hidden && F.asleep) F.wake(); });
