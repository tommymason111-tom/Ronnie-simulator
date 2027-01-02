// THE EAT-OFF's HUD (bulkoff, bulkoff2, bulkoffr) on a phone or a computer: no Eat Meter box, the game is the race.
// The owner's picks (docs/mockups/topleft.html round 2), top left:
//   1 PLAYER / 2 PLAYERS  option 1, TUG OF WAR: your face and score against the score to beat (your best, or PLAYER 1's)
//                         with a bar between that leans to whoever's ahead: stripes running, a spark where the two
//                         meet that kicks on every bite, the leader lit up. Under it the clock, big ("bigger and
//                         clearer"): green, amber from 30s, red with a heartbeat and a shake for the last 10, GO! / TIME!
//   RANKED                option 5, THE LADDER: everyone in the room in order, with faces, you highlighted; the clock beside.
// Then what you've eaten: food and calories rolling up on every bite with a pop, the food's own icon flying in, the combo.
// It's the top-left box (main.js layout treats it as the meter); a headset gets the same on its wrist box (hudExtras).
import { faceHTML, tlCSS } from './tlhud.js';
const CSS = `
#eo-hud { position: fixed; z-index: 3; left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); display: none; flex-direction: column; align-items: flex-start; gap: 8px; pointer-events: none; font-family: "Arial Black", Arial, sans-serif; color: #fff3d6; transform-origin: 0 0; transform: scale(calc(var(--eos, 1) * var(--eofit, 1))); }      /* (--eofit: main.js layout() shrinks it to clear the corner's buttons) */
body.eo-on.flat:not(.in-vr) #eo-hud { display: flex; }
@media (min-width: 900px) and (min-height: 600px) { #eo-hud { --eos: 1.3; } }
@media (max-height: 500px) { #eo-hud { --eos: 0.86; } }
#eo-tug { width: 300px; height: 56px; box-sizing: border-box; padding: 4px 8px; display: flex; align-items: center; gap: 6px; }
#eo-tug .sc { font-size: 22px; line-height: 1; min-width: 26px; text-align: center; transition: transform .3s, color .3s, text-shadow .3s; font-variant-numeric: tabular-nums; }
#eo-tug .sc.ahead { color: #ffd766; transform: scale(1.18); text-shadow: 0 0 10px rgba(255,215,102,.8), 0 2px 0 #000; }
#eo-tug .sc.pop { animation: eoPop .4s cubic-bezier(.2,1.8,.4,1); }
#eo-tug .them { width: 36px; height: 36px; border-radius: 50%; flex: none; display: inline-flex; align-items: center; justify-content: center; background: #2a3570; border: 2px solid #ff5252; box-sizing: border-box; font-size: 20px; overflow: hidden; }
#eo-tug .them .tl-fc { border: 0 !important; }
#eo-bar { position: relative; flex: 1; height: 16px; border-radius: 8px; background: #2b0f14; box-shadow: inset 0 0 0 2px rgba(0,0,0,.55), 0 0 0 1.5px rgba(255,243,214,.35); }
#eo-bar .r { position: absolute; inset: 0; border-radius: 8px; background: repeating-linear-gradient(-45deg, #ff5252 0 8px, #d8364a 8px 16px); background-size: 22.6px 22.6px; animation: eoRun .7s linear infinite reverse; }
#eo-bar .m { position: absolute; left: 0; top: 0; bottom: 0; width: 50%; border-radius: 8px 0 0 8px; background: repeating-linear-gradient(-45deg, #ffd766 0 8px, #e8a63a 8px 16px); background-size: 22.6px 22.6px; animation: eoRun .7s linear infinite; transition: width .55s cubic-bezier(.3,1.5,.5,1); box-shadow: 0 0 10px rgba(255,215,102,.5); }
#eo-bar .k { position: absolute; top: 50%; left: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; background: radial-gradient(circle, #fff 0 25%, #ffe08a 45%, rgba(255,170,40,0) 72%); transition: left .55s cubic-bezier(.3,1.5,.5,1); animation: eoSpark .5s ease-in-out infinite alternate; }
#eo-bar .k.kick { animation: eoKick .45s cubic-bezier(.2,1.8,.4,1); }
#eo-bar .c { position: absolute; left: 50%; top: -5px; bottom: -5px; width: 2px; margin-left: -1px; background: #fff3d6; border-radius: 1px; box-shadow: 0 0 4px #000; }
#eo-bar.shake { animation: eoShake .35s; }
@keyframes eoRun { to { background-position: 22.6px 0; } }
@keyframes eoSpark { from { transform: scale(.85); opacity: .85; } to { transform: scale(1.2); opacity: 1; } }
@keyframes eoKick { 0% { transform: scale(2.4); } 100% { transform: scale(1); } }
#eo-row2 { display: flex; gap: 8px; align-items: stretch; }
#eo-clock { position: relative; width: 104px; height: 84px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 14px; --c: #a8d08d;
  background: linear-gradient(180deg, rgba(34,53,138,.95), rgba(6,10,34,.95)); border: 3px solid var(--c); box-shadow: 0 4px 12px rgba(0,0,0,.5); transition: border-color .4s; }
#eo-sec { font-size: 44px; line-height: 1; margin-top: -6px; color: #fff; text-shadow: 0 3px 0 #000, 0 0 12px var(--c); letter-spacing: -1px; font-variant-numeric: tabular-nums; }
#eo-clock small { font-size: 8.5px; line-height: 1; letter-spacing: 1.5px; color: var(--c); margin-top: 10px; }      /* (clear of the big number's whole text box, not just its line) */
#eo-clock .tb { position: absolute; left: 8px; right: 8px; bottom: 5px; height: 4px; border-radius: 2px; background: rgba(255,243,214,.15); overflow: hidden; } #eo-clock .tb i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--c); border-radius: 2px; transition: width .25s linear; }
#eo-clock.mid { --c: #ffb020; } #eo-clock.low { --c: #ff3b3b; animation: eoBeat .5s ease-in-out infinite; }
#eo-clock.tick #eo-sec { animation: eoTick .35s cubic-bezier(.2,1.6,.4,1); }
#eo-clock.low.tick { animation: eoShake .3s, eoBeat .5s ease-in-out infinite; }
#eo-clock.call #eo-sec { font-size: 30px; color: #f0b440; animation: eoSlam .6s cubic-bezier(.2,1.6,.4,1); }
#eo-side { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; }
#eo-row { display: flex; gap: 6px; align-items: stretch; }
.eo-c { position: relative; display: flex; align-items: center; gap: 5px; padding: 4px 10px 4px 6px; border-radius: 14px; background: rgba(10,14,40,.88); border: 2px solid var(--k); box-shadow: 0 3px 10px rgba(0,0,0,.4); --k: #f0b440; }
.eo-c i { font-style: normal; font-size: 20px; line-height: 1; }
.eo-c b { font-size: 20px; line-height: 1; min-width: 1.2em; text-align: right; }
.eo-c small { font-size: 9px; color: var(--k); letter-spacing: .5px; }
#eo-kcal { --k: #ff7a2f; }
.eo-c.pop { animation: eoPop .4s cubic-bezier(.2,1.8,.4,1); }
.eo-c.pop b { color: var(--k); }
#eo-combo { position: absolute; right: -8px; bottom: -12px; padding: 1px 7px; border-radius: 10px; font-size: 11px; color: #111; background: var(--cc, #a8d08d); transform: scale(0) rotate(-8deg); transition: transform .25s cubic-bezier(.2,1.8,.4,1); }
#eo-combo.on { transform: scale(1) rotate(-8deg); } #eo-combo.bump { animation: eoPop .35s; }
#eo-vs { display: none; align-self: flex-start; } #eo-vs.on { display: inline-flex; }
#eo-ladder { display: none; width: 190px; box-sizing: border-box; padding: 4px; } #eo-hud.rk #eo-ladder { display: block; } #eo-hud.rk #eo-tug { display: none; }
#eo-ladder .lr { display: flex; align-items: center; gap: 6px; height: 25px; padding: 0 6px; border-radius: 7px; transition: background .3s; }
#eo-ladder .lr.me { background: #f0b440; color: #060a22; } #eo-ladder .lr .n { min-width: 12px; font-size: 11px; } #eo-ladder .lr .nm.sm { font-size: 9.5px; letter-spacing: 0; }      /* (a long name: smaller, not cut short) */ #eo-ladder .lr .nm { flex: 1; font-size: 11px; letter-spacing: .04em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #eo-ladder .lr b { font-size: 15px; }
#eo-ladder .lr.up { animation: eoPop .45s; }
#eo-hud.rk { flex-direction: row; align-items: flex-start; } #eo-hud.rk #eo-row2 { flex-direction: column; }
@media (max-aspect-ratio: 1/1) { body.compact-ui #eo-hud.rk { flex-direction: column; } body.compact-ui #eo-hud.rk #eo-row2 { flex-direction: row; } body.compact-ui #eo-hud.rk #eo-row { flex-direction: column; } }      /* (an upright phone: the ladder, then the clock and counters under it, narrow enough for the corner's buttons) */
#eo-call { position: fixed; z-index: 4; left: 50%; top: max(96px, calc(env(safe-area-inset-top) + 96px)); transform: translateX(-50%); pointer-events: none; font: 900 46px "Arial Black", Arial, sans-serif; color: #f0b440; -webkit-text-stroke: 2px #111; text-shadow: 0 4px 0 #b45309, 0 0 24px rgba(240,180,64,.6); opacity: 0; white-space: nowrap; }
#eo-call.go { animation: eoCall 1s ease-out both; } #eo-call.time { color: #ff3b3b; text-shadow: 0 4px 0 #7f1d1d, 0 0 24px rgba(255,59,59,.6); animation: eoCall 1.4s ease-out both; }
.eo-fly { position: fixed; z-index: 4; left: 0; top: 0; font-size: 26px; pointer-events: none; will-change: transform; }
@keyframes eoTick { 0% { transform: scale(1.3); } 100% { transform: scale(1); } }
@keyframes eoBeat { 0%, 100% { transform: scale(1); } 20% { transform: scale(1.09); } 40% { transform: scale(1); } 60% { transform: scale(1.05); } }
@keyframes eoShake { 0%, 100% { translate: 0 0; } 25% { translate: -3px 1px; } 50% { translate: 3px -1px; } 75% { translate: -2px 0; } }
@keyframes eoPop { 0% { transform: scale(1); } 40% { transform: scale(1.22); } 100% { transform: scale(1); } }
@keyframes eoSlam { 0% { transform: scale(2.2); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
@keyframes eoCall { 0% { transform: translateX(-50%) scale(2.4); opacity: 0; } 18% { transform: translateX(-50%) scale(1); opacity: 1; } 70% { opacity: 1; } 100% { transform: translateX(-50%) scale(1.15) translateY(-10px); opacity: 0; } }
`;
const ICON = { burger: '\uE000', pizza: '\uE033', doughnut: '\uE036', hotdog: '\uE034', fries: '\uE014', kebab: '\uE03E', chicken: '\uE035', taco: '\uE03E', crisps: '\uE03C', choc: '\uE044', cookie: '\uE038', icecream: '\uE039', sausageroll: '\uE03A', croissant: '\uE03A', baguette: '\uE03B', muffin: '\uE037', pretzel: '\uE03B', can: '\uE03F', shake: '\uE046', nuggets: '\uE035', burrito: '\uE03E', waffle: '\uE038', pancakes: '\uE038', cupcake: '\uE037', pint: '\uE017', beer: '\uE017', spirit: '\uE017', painchoc: '\uE03A', swirl: '\uE03A', icedbun: '\uE03B', pasty: '\uE035', onionrings: '\uE03C', churros: '\uE03B'};
const esc = (t) => String(t == null ? '' : t).replace(/[<>&"]/g, '');
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };      // (restart a CSS animation)
const TROPHY = () => window.Icons ? `<span class="tl-ic" style="font-size:20px">${window.Icons.svg('trophy', '#f0b440')}</span>` : '';

export class EatOffHud {
  constructor() {
    tlCSS(); const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const d = this.el = document.createElement('div'); d.id = 'eo-hud'; d.className = 'hud-top';
    d.innerHTML = `<div id="eo-tug" class="tl-pn"><span id="eo-mef"></span><b class="sc" id="eo-me">0</b><div id="eo-bar"><i class="r"></i><i class="m"></i><i class="c"></i><i class="k"></i></div><b class="sc" id="eo-them">0</b><span class="them" id="eo-themf"></span></div>
      <div id="eo-ladder" class="tl-pn"></div>
      <div id="eo-row2"><div id="eo-clock"><b id="eo-sec">60</b><small>SECONDS</small><span class="tb"><i style="width:100%"></i></span></div>
      <div id="eo-side"><div id="eo-row"><div class="eo-c" id="eo-items"><i></i><b>0</b><small>EATEN</small></div><div class="eo-c" id="eo-kcal"><i></i><b>0</b><small>KCAL</small><span id="eo-combo"></span></div></div>
      <span id="eo-vs" class="tl-pl"></span></div></div>`;
    document.body.appendChild(d);
    this.call = document.createElement('div'); this.call.id = 'eo-call'; document.body.appendChild(this.call);
    const $ = (s) => d.querySelector(s);
    this.clock = $('#eo-clock'); this.sec = $('#eo-sec'); this.tb = $('#eo-clock .tb i'); this.items = $('#eo-items'); this.kcal = $('#eo-kcal'); this.combo = $('#eo-combo'); this.vs = $('#eo-vs');
    this.tug = { me: $('#eo-me'), them: $('#eo-them'), mef: $('#eo-mef'), themf: $('#eo-themf'), bar: $('#eo-bar'), m: $('#eo-bar .m'), k: $('#eo-bar .k') }; this.ladder = $('#eo-ladder');
    this.reset();
  }
  reset() { this.shownK = 0; this.eaten = 0; this.kcalT = 0; this.secN = null; this.go = false; this.timed = false; this.comboN = 0; this.vsK = ''; this.wasOn = false; this.tugK = ''; this.lead = 0; this.ladK = ''; this.myRank = null; }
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
  // s: { on, running, t, total, eaten, kcal, type, combo, comboCol, me, them, themName, meFace, themFace, rows }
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
    this.tb.style.width = (Math.max(0, Math.min(1, t / (s.total || 60))) * 100).toFixed(1) + '%';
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
    // RANKED: the ladder; otherwise the tug of war against the score to beat
    const rk = !!(s.rows && s.rows.length); if (this.el.classList.contains('rk') !== rk) this.el.classList.toggle('rk', rk);
    if (rk) { const k = s.rows.map(r => `${r.n}|${r.s}|${r.me ? 1 : 0}|${r.c || ''}|${r.col || ''}|${r.id || ''}`).join(',');
      if (k !== this.ladK) { const myOld = this.myRank; this.ladK = k; this.myRank = s.rows.findIndex(r => r.me);
        // (the top six; in a big room, below them: the top five and you, at your place: you were left off it from seventh down)
        const top = this.myRank > 5 ? [...s.rows.slice(0, 5).map((r, i) => [r, i]), [s.rows[this.myRank], this.myRank]] : s.rows.slice(0, 6).map((r, i) => [r, i]);
        this.ladder.innerHTML = top.map(([r, i]) => `<div class="lr${r.me ? ' me' : ''}${r.me && myOld != null && this.myRank < myOld ? ' up' : ''}"><span class="n">${i + 1}</span>${faceHTML(r.c || 'ronnie', 18, r.me ? '1.5px solid #060a22' : '1px solid #fff3d6')}${r.id != null && window.RSSig && window.RS && window.RS.net ? window.RSSig.html(window.RS.net, r.id) : ''}<span class="nm${String(r.n).length > 10 ? ' sm' : ''}">${r.col ? `<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${r.col};box-shadow:0 0 0 1px #060a22;margin-right:3px;vertical-align:1px"></i>` : ''}${esc(r.n).toUpperCase()}</span><b>${r.s}</b></div>`).join(''); }
      if (this.vsK) { this.vsK = ''; this.vs.classList.remove('on'); } return; }
    const me = s.me ?? 0, them = s.them, k = `${me}|${them}|${s.themName}|${s.meFace}|${s.themFace}`;
    if (k !== this.tugK) { const was = this.tugK ? +this.tugK.split('|')[0] : me; this.tugK = k;
      if (this.meF !== s.meFace) { this.meF = s.meFace; this.tug.mef.innerHTML = faceHTML(s.meFace || 'ronnie', 36); }
      const tf = `${s.themFace || ''}|${s.themName}`; if (this.themF !== tf) { this.themF = tf; this.tug.themf.innerHTML = s.themFace ? faceHTML(s.themFace, 32, '0') : s.themName === 'PLAYER 1' ? '<b style="font-size:13px">P1</b>' : TROPHY(); }
      this.tug.me.textContent = me; this.tug.them.textContent = them ?? 0;
      if (me > was) { again(this.tug.me, 'pop'); again(this.tug.k, 'kick'); }
      // (the bar leans to whoever's ahead: level is the middle)
      const tt = Math.max(0, them || 0), f = me + tt > 0 ? me / (me + tt) : 0.5, pc = (6 + f * 88).toFixed(1) + '%';
      this.tug.m.style.width = pc; this.tug.k.style.left = pc;
      const lead = me > tt ? 1 : me < tt ? -1 : 0; this.tug.me.classList.toggle('ahead', lead > 0); this.tug.them.classList.toggle('ahead', lead < 0);
      if (lead !== this.lead && this.lead !== 0 && lead !== 0) again(this.tug.bar, 'shake'); this.lead = lead; }
    const vsK = s.themName ? `${s.themName} ${s.them ?? 0}` : ''; if (vsK !== this.vsK) { this.vsK = vsK; this.vs.classList.toggle('on', !!vsK); this.vs.textContent = vsK; }
  }
}
