// THE EAT-OFF's HUD (chonkoff, chonkoff2, chonkoffr) on a phone or a computer: no Eat Meter box, the game is the clock.
// A big 60-second countdown top centre (a ring draining round it, a pulse every second, amber from 30s, red with a
// heartbeat and a shake for the last 10, GO! at the start and TIME! at the end), and under it what you've eaten: food
// and calories rolling up on every bite with a pop, the food's own icon flying in, the combo; with two players (pass and
// play, or a ranked room) YOU against the score to beat, whoever's ahead lit up. Placed by layout() in main.js (top
// centre, off the corner's buttons and the room chip); a headset gets the same on its wrist box (hudExtras).
const CSS = `
#eo-hud { position: fixed; z-index: 3; left: 50%; top: max(8px, env(safe-area-inset-top)); transform: translateX(-50%); display: none; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; font-family: "Arial Black", Arial, sans-serif; color: #fff; }
body.eo-on.flat:not(.in-vr) #eo-hud { display: flex; }
#eo-clock { position: relative; width: 84px; height: 84px; display: grid; place-items: center; border-radius: 50%; background: radial-gradient(circle at 50% 38%, #26304a, #0b0f1c 72%); box-shadow: 0 4px 14px rgba(0,0,0,.5), 0 0 0 3px rgba(255,255,255,.12) inset; --c: #a8d08d; }
#eo-clock svg { position: absolute; inset: 0; transform: rotate(-90deg); }
#eo-clock circle { fill: none; stroke-width: 6; }
#eo-clock .bg { stroke: rgba(255,255,255,.12); }
#eo-clock .fg { stroke: var(--c); stroke-linecap: round; transition: stroke-dashoffset .25s linear, stroke .4s; filter: drop-shadow(0 0 4px var(--c)); }
#eo-sec { font-size: 34px; line-height: 1; margin-top: -12px; color: #fff; text-shadow: 0 2px 0 #000, 0 0 10px var(--c); letter-spacing: -1px; }
#eo-clock small { position: absolute; bottom: 11px; line-height: 1; font-size: 8px; letter-spacing: 1px; color: #c3cad6; }
#eo-clock.mid { --c: #ffb020; } #eo-clock.low { --c: #ff3b3b; animation: eoBeat .5s ease-in-out infinite; }
#eo-clock.tick #eo-sec { animation: eoTick .35s cubic-bezier(.2,1.6,.4,1); }
#eo-clock.low.tick { animation: eoShake .3s, eoBeat .5s ease-in-out infinite; }
#eo-clock.call #eo-sec { font-size: 26px; color: #f0b440; animation: eoSlam .6s cubic-bezier(.2,1.6,.4,1); }
#eo-row { display: flex; gap: 6px; align-items: stretch; }
.eo-c { position: relative; display: flex; align-items: center; gap: 5px; padding: 4px 10px 4px 6px; border-radius: 14px; background: rgba(10,14,28,.78); border: 2px solid var(--k); box-shadow: 0 3px 10px rgba(0,0,0,.4); --k: #f0b440; }
.eo-c i { font-style: normal; font-size: 20px; line-height: 1; }
.eo-c b { font-size: 20px; line-height: 1; min-width: 1.2em; text-align: right; }
.eo-c small { font-size: 9px; color: var(--k); letter-spacing: .5px; }
#eo-kcal { --k: #ff7a2f; }
.eo-c.pop { animation: eoPop .4s cubic-bezier(.2,1.8,.4,1); }
.eo-c.pop b { color: var(--k); }
#eo-combo { position: absolute; right: -8px; top: -12px; padding: 1px 7px; border-radius: 10px; font-size: 11px; color: #111; background: var(--cc, #a8d08d); transform: scale(0) rotate(-8deg); transition: transform .25s cubic-bezier(.2,1.8,.4,1); }
#eo-combo.on { transform: scale(1) rotate(-8deg); } #eo-combo.bump { animation: eoPop .35s; }
#eo-vs { display: none; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 12px; background: rgba(10,14,28,.78); font-size: 13px; white-space: nowrap; }
#eo-vs.on { display: flex; }
#eo-vs span { opacity: .65; transition: opacity .3s, color .3s, transform .3s; } #eo-vs span.ahead { opacity: 1; color: #a8d08d; transform: scale(1.12); }
#eo-vs em { font-style: normal; font-size: 10px; color: #f0b440; }
#eo-stage { font-size: 9px; color: #9aa4b8; letter-spacing: .5px; text-shadow: 0 1px 0 #000; white-space: nowrap; }
#eo-stage.grow { animation: eoPop .5s; color: #f0b440; }
#eo-call { position: fixed; z-index: 4; left: 50%; top: max(96px, calc(env(safe-area-inset-top) + 96px)); transform: translateX(-50%); pointer-events: none; font: 900 46px "Arial Black", Arial, sans-serif; color: #f0b440; -webkit-text-stroke: 2px #111; text-shadow: 0 4px 0 #b45309, 0 0 24px rgba(240,180,64,.6); opacity: 0; white-space: nowrap; }
#eo-call.go { animation: eoCall 1s ease-out both; } #eo-call.time { color: #ff3b3b; text-shadow: 0 4px 0 #7f1d1d, 0 0 24px rgba(255,59,59,.6); animation: eoCall 1.4s ease-out both; }
.eo-fly { position: fixed; z-index: 4; left: 0; top: 0; font-size: 26px; pointer-events: none; will-change: transform; }
@keyframes eoTick { 0% { transform: scale(1.3); } 100% { transform: scale(1); } }
@keyframes eoBeat { 0%, 100% { transform: scale(1); } 20% { transform: scale(1.09); } 40% { transform: scale(1); } 60% { transform: scale(1.05); } }
@keyframes eoShake { 0%, 100% { translate: 0 0; } 25% { translate: -3px 1px; } 50% { translate: 3px -1px; } 75% { translate: -2px 0; } }
@keyframes eoPop { 0% { transform: scale(1); } 40% { transform: scale(1.22); } 100% { transform: scale(1); } }
@keyframes eoSlam { 0% { transform: scale(2.2); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@keyframes eoCall { 0% { transform: translateX(-50%) scale(2.4); opacity: 0; } 18% { transform: translateX(-50%) scale(1); opacity: 1; } 70% { opacity: 1; } 100% { transform: translateX(-50%) scale(1.15) translateY(-10px); opacity: 0; } }
@media (max-height: 500px) { #eo-hud { flex-direction: row; align-items: flex-start; } #eo-clock { width: 64px; height: 64px; } #eo-sec { font-size: 26px; } #eo-clock small { bottom: 7px; } #eo-sec { margin-top: -8px; } #eo-side { margin-top: 4px; } #eo-call { top: 74px; font-size: 38px; } }
`;
const R = 37, C = 2 * Math.PI * R;
const ICON = { burger: '\uE000', pizza: '\uE033', doughnut: '\uE036', hotdog: '\uE034', fries: '\uE014', kebab: '\uE03E', chicken: '\uE035', taco: '\uE03E', crisps: '\uE03C', choc: '\uE044', cookie: '\uE038', icecream: '\uE039', sausageroll: '\uE03A', croissant: '\uE03A', baguette: '\uE03B', muffin: '\uE037', pretzel: '\uE03B', can: '\uE03F', shake: '\uE046', nuggets: '\uE035', burrito: '\uE03E', waffle: '\uE038', pancakes: '\uE038', cupcake: '\uE037', pint: '\uE017', beer: '\uE017', spirit: '\uE017', painchoc: '\uE03A', swirl: '\uE03A', icedbun: '\uE03B', pasty: '\uE035', onionrings: '\uE03C', churros: '\uE03B', baconbap: '\uE03B' };
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };      // (restart a CSS animation)

export class EatOffHud {
  constructor() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const d = this.el = document.createElement('div'); d.id = 'eo-hud'; d.className = 'hud-top';
    d.innerHTML = `<div id="eo-clock"><svg viewBox="0 0 84 84" width="100%" height="100%"><circle class="bg" cx="42" cy="42" r="${R}"/><circle class="fg" cx="42" cy="42" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg><b id="eo-sec">60</b><small>SECONDS</small></div>
      <div id="eo-side" style="display:flex;flex-direction:column;align-items:center;gap:5px"><div id="eo-row"><div class="eo-c" id="eo-items"><i>\uE000</i><b>0</b><small>EATEN</small></div><div class="eo-c" id="eo-kcal"><i>\uE062</i><b>0</b><small>KCAL</small><span id="eo-combo"></span></div></div>
      <div id="eo-vs"></div><div id="eo-stage"></div></div>`;
    document.body.appendChild(d);
    this.call = document.createElement('div'); this.call.id = 'eo-call'; document.body.appendChild(this.call);
    const $ = (s) => d.querySelector(s);
    this.clock = $('#eo-clock'); this.sec = $('#eo-sec'); this.ring = $('.fg'); this.items = $('#eo-items'); this.kcal = $('#eo-kcal'); this.combo = $('#eo-combo'); this.vs = $('#eo-vs'); this.stage = $('#eo-stage');
    this.reset();
  }
  reset() { this.shownK = 0; this.eaten = 0; this.kcalT = 0; this.secN = null; this.go = false; this.timed = false; this.comboN = 0; this.stageS = ''; this.vsK = ''; this.wasOn = false; }
  say(word, cls) { const r = this.el.getBoundingClientRect(); if (r.height) this.call.style.top = Math.round(r.bottom + 6) + 'px';      // (just under the HUD: never on its counters, never down in the middle)
    if (cls === 'time') { this.call.textContent = word; this.call.className = ''; void this.call.offsetWidth; this.call.className = cls; }      // (GO! is the clock's own: the mode's opening banner is under the HUD then)
    this.clock.classList.add('call'); this.sec.textContent = word; this.callT = cls === 'go' ? 0.8 : 1.4; }
  // the food's icon flies from the EAT button up the screen's side (never across its middle) into the counter
  fly(type, to) {
    const eat = document.getElementById('btn-eat'), er = eat && eat.offsetParent !== null ? eat.getBoundingClientRect() : null, tr = to.getBoundingClientRect();
    const x0 = er ? er.left + er.width / 2 : innerWidth - 50, y0 = er ? er.top : innerHeight * 0.8, xs = innerWidth - 34, x1 = tr.left + tr.width / 2 - 13, y1 = tr.top + tr.height / 2 - 15;
    const f = document.createElement('span'); f.className = 'eo-fly'; f.setAttribute('aria-hidden', 'true'); f.textContent = ICON[type] || '\uE000'; document.body.appendChild(f);
    const a = f.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.4)` }, { transform: `translate(${xs}px,${innerHeight * 0.26}px) scale(1.1)`, offset: 0.55 }, { transform: `translate(${x1}px,${y1}px) scale(0.6)`, opacity: 0.9 }], { duration: 560, easing: 'ease-in' });
    a.onfinish = a.oncancel = () => f.remove(); setTimeout(() => f.remove(), 900);
  }
  // s: { on, running, t, total, eaten, kcal, type, combo, comboCol, stage, me, them, themName }
  update(dt, s) {
    document.body.classList.toggle('eo-on', !!s.on);
    if (!s.on) { if (this.wasOn) this.reset(); return; }
    if (!this.wasOn) { this.wasOn = true; this.eaten = s.eaten; this.kcalT = s.kcal; this.shownK = s.kcal; }
    if (this.callT > 0 && (this.callT -= dt) <= 0) { this.clock.classList.remove('call'); this.secN = null; }
    // the clock
    const t = Math.max(0, s.t), n = Math.ceil(t);
    if (t > (this.lastT ?? t) + 1) { this.go = this.timed = false; this.clock.classList.remove('call'); this.callT = 0; }      // (a new game: the clock's back up)
    this.lastT = t;
    if (s.running && !this.go && t > s.total - 1.5) { this.go = true; this.say('GO!', 'go'); }
    if (!s.running && t <= 0.05 && !this.timed) { this.timed = true; this.say('TIME!', 'time'); }
    if (n !== this.secN && !(this.callT > 0)) { this.secN = n; this.sec.textContent = n; if (s.running) again(this.clock, 'tick'); }
    this.clock.classList.toggle('mid', t <= 30 && t > 10); this.clock.classList.toggle('low', t <= 10 && s.running);
    this.ring.setAttribute('stroke-dashoffset', (C * (1 - t / (s.total || 60))).toFixed(1));
    // the counters: a bite pops them and rolls the calories up; a whole food finished sends its icon flying in
    if (s.eaten > this.eaten) { this.eaten = s.eaten; this.items.querySelector('b').textContent = s.eaten; again(this.items, 'pop'); this.fly(s.type, this.items); }
    else if (s.eaten < this.eaten) { this.eaten = s.eaten; this.items.querySelector('b').textContent = s.eaten; }
    if (s.kcal > this.kcalT + 0.5) { this.kcalT = s.kcal; again(this.kcal, 'pop'); } else if (s.kcal < this.kcalT) this.kcalT = this.shownK = s.kcal;
    if (Math.round(this.shownK) !== Math.round(s.kcal)) { this.shownK += (s.kcal - this.shownK) * Math.min(1, dt * 8) + Math.sign(s.kcal - this.shownK) * Math.min(Math.abs(s.kcal - this.shownK), dt * 60); }
    const kt = Math.round(this.shownK).toLocaleString('en-GB'), kb = this.kcal.querySelector('b'); if (kb.textContent !== kt) kb.textContent = kt;
    // the combo
    if (s.combo >= 2) { this.combo.style.setProperty('--cc', s.comboCol || '#a8d08d'); if (s.combo !== this.comboN) { this.combo.textContent = `x${s.combo} COMBO`; this.combo.classList.add('on'); again(this.combo, 'bump'); } }
    else if (this.comboN >= 2) this.combo.classList.remove('on');
    this.comboN = s.combo;
    // YOU vs the score to beat (two players), and the size you've got to, small
    const vsK = s.them == null ? '' : `${s.me}|${s.them}|${s.themName}`;
    if (vsK !== this.vsK) { this.vsK = vsK; this.vs.classList.toggle('on', !!vsK);
      if (vsK) { const me = s.me > s.them, th = s.them > s.me; this.vs.innerHTML = `<span class="${me ? 'ahead' : ''}">YOU ${s.me}</span><em>VS</em><span class="${th ? 'ahead' : ''}">${String(s.themName).replace(/[<>&]/g, '')} ${s.them}</span>`; } }
    if (s.stage !== this.stageS) { const grew = !!this.stageS; this.stageS = s.stage; this.stage.textContent = s.stage; if (grew) again(this.stage, 'grow'); }
  }
}
