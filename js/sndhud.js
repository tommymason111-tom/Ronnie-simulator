// SEARCH & DESTROY and GUN GAME on a phone or a computer, the owner's picks of 2026-12-29 (docs/wiki/requests-2026-12-29-menus.md,
// sections 5 and 8): THE SCOREBOARD at the top (the pub's own: US and THEM on cards that flip, the clock between them, a
// light each for who's still up), YOU GOT SOMEONE (a little plate with their face on it) and the small messages, and the
// look of the buttons. The big words (YOU'RE OUT, ROUND WON, THE BOMB'S DOWN) are the game's band, js/band.js: sndui.js big().
//   Nothing in here measures the page or builds anything while you're playing: every part's made once, as the match
//   loads, and after that only a word, a class or a transform changes. So the first pop-up's as quick as the tenth.
import { svg } from './menuart.js';
import { calm } from './band.js';

export const HUD_CSS = `
/* ---- THE SCOREBOARD: drawn in em, main.js layout() sets where it goes and how big an em is (10px: 302 by 102) */
#sd-top { position: fixed; left: 10px; top: 10px; z-index: 44; display: none; pointer-events: none; font-size: 10px; color: #fff6df; font-family: var(--g-hd); }
body.snd.flat #sd-top { display: block; }
#sd-top .bar { position: relative; width: 30.2em; height: 10.2em; border-radius: 1.2em; background: linear-gradient(180deg, #7d4824, #5c3016 55%, #4a2410); box-shadow: 0 0 0 .25em #0a0b1f, 0 .45em .9em rgba(3,4,22,.5), inset 0 .12em 0 rgba(255,226,180,.35); pointer-events: auto; touch-action: none; cursor: pointer; }
#sd-top .in { position: absolute; inset: .8em; border-radius: .7em; background: linear-gradient(180deg, #22332f, #18251f); box-shadow: 0 0 0 .13em #f0bd5c, 0 0 0 .25em #8a5a1c, inset 0 .3em .8em rgba(0,0,0,.45); }
#sd-top .bar > :is(.nm, .fc, .mid, .lt) { position: absolute; }
#sd-top .nm { top: 2.35em; width: 5.4em; height: 2.6em; display: flex; align-items: center; justify-content: center; white-space: nowrap; } #sd-top .nm b { font: inherit; font-size: 2.05em; } #sd-top .nm.s b { font-size: 1.3em; } #sd-top .nm .ph { position: relative; width: 4.2em; height: 4.2em; border-radius: 50%; overflow: hidden; background: #2f62b5; box-shadow: 0 0 0 .2em #7dbcff; } #sd-top .nm.R .ph { background: #c0392b; box-shadow: 0 0 0 .2em #ff8a5c; }
.sdf { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; } .sdf.on { opacity: 1; }      /* (js Faces) */
#sd-top .nm.l { left: .98em; } #sd-top .nm.r { right: .98em; } #sd-top .R { color: #ff8a5c; } #sd-top .B { color: #7dbcff; } #sd-top .G { color: #ffd166; }
#sd-top .fc { top: 1.3em; width: 4.2em; height: 4.6em; border-radius: .6em; box-shadow: 0 0 0 .22em #0a0b1f, 0 .3em .5em rgba(0,0,0,.4); perspective: 14em; } #sd-top .fc.l { left: 6.3em; } #sd-top .fc.r { right: 6.3em; }
#sd-top .fc b { position: absolute; left: 0; right: 0; height: 50%; overflow: hidden; color: #16205e; backface-visibility: hidden; } #sd-top .fc b i { position: absolute; left: 0; right: 0; height: 200%; display: flex; align-items: center; justify-content: center; font: normal 3.5em/1 var(--g-hd); } #sd-top .fc b i.w { font-size: 2.7em; }
#sd-top .fc .u { top: 0; border-radius: .55em .55em 0 0; background: linear-gradient(180deg, #fffaf0, #f7e9cc); } #sd-top .fc .u i { top: 0; } #sd-top .fc .d { bottom: 0; border-radius: 0 0 .55em .55em; background: linear-gradient(180deg, #f0dcb2, #f6e6c4); } #sd-top .fc .d i { bottom: 0; }
#sd-top .fc .m { transform-origin: 50% 100%; visibility: hidden; } #sd-top .fc .n { transform-origin: 50% 0; visibility: hidden; }
#sd-top .fc::before, #sd-top .fc::after { content: ""; position: absolute; z-index: 3; top: calc(50% - .4em); width: .42em; height: .8em; border-radius: .14em; background: #cfd6e4; box-shadow: 0 0 0 .1em rgba(10,11,31,.6); } #sd-top .fc::before { left: -.22em; } #sd-top .fc::after { right: -.22em; } #sd-top .fc u { position: absolute; z-index: 2; left: 0; right: 0; top: calc(50% - .08em); height: .16em; background: rgba(10,11,31,.6); }
#sd-top .fc.go .m { visibility: visible; animation: sdfm .2s ease-in forwards; } #sd-top .fc.go .n { visibility: visible; transform: rotateX(90deg); animation: sdfn .26s .2s cubic-bezier(.3,1.5,.5,1) forwards; }
@keyframes sdfm { to { transform: rotateX(-90deg); } } @keyframes sdfn { from { transform: rotateX(90deg); } to { transform: none; } }
#sd-top .mid { left: 10.6em; right: 10.6em; top: 1.2em; height: 5.3em; text-align: center; } #sd-top .mid b { display: block; font: normal 2.2em/1 var(--g-hd); color: #ffd166; font-variant-numeric: tabular-nums; margin-top: .3em; white-space: nowrap; } #sd-top .mid small { display: block; margin-top: .3em; font: 700 max(9px, 1.12em)/1 var(--g-tx); color: #dfe6da; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#sd-top .mid .ic { display: none; width: .8em; height: .8em; fill: currentColor; vertical-align: -.06em; margin-right: .1em; } #sd-top .mid.bomb b { color: #ff6a52; font-size: 2em; margin-top: .35em; animation: sdblink .5s infinite alternate; } #sd-top .mid.bomb .ic { display: inline-block; } #sd-top .mid.hurry b { color: #ff9f5c; }
#sd-top .mid.wt b { font-size: 1.5em; margin-top: .1em; } #sd-top .mid.wt small { white-space: normal; overflow-wrap: anywhere; font-size: max(9px, 1em); margin-top: .15em; line-height: 1; max-height: 3em; } @keyframes sdblink { to { opacity: .5; } }
#sd-top .lt { top: 6.95em; height: 1.5em; width: 13.5em; display: flex; align-items: center; } #sd-top .lt.l { right: 15.45em; flex-direction: row-reverse; } #sd-top .lt.r { left: 15.45em; }
#sd-top .lt span { flex: 0 1 1.36em; display: flex; justify-content: center; min-width: 0; } #sd-top .lt span[hidden] { display: none; } #sd-top .lt i { width: 1.02em; height: 1.02em; border-radius: 50%; box-sizing: border-box; border: .15em solid #66726e; background: #0c1514; flex: none; }
#sd-top .lt.R i.on { background: radial-gradient(circle at 34% 30%, #fff 0 16%, #ff8a5c 40%); } #sd-top .lt.B i.on { background: radial-gradient(circle at 34% 30%, #fff 0 16%, #7dbcff 40%); } #sd-top .lt i.on { border-color: #fff6df; box-shadow: 0 0 .7em rgba(255,214,150,.75); } #sd-top .lt.R i.on { box-shadow: 0 0 .7em rgba(255,138,92,.85); } #sd-top .lt.B i.on { box-shadow: 0 0 .7em rgba(125,188,255,.85); }
#sd-top .lt i.off { animation: sdbulb .42s ease-out; } @keyframes sdbulb { 0% { transform: scale(1.7); opacity: .4; } 45% { transform: scale(.7); opacity: 1; } 100% { transform: none; } }
/* (GUN GAME: a light for every gun, the ones you've been through lit, the one in your hands cream, a ring on whoever's in front) */
#sd-top .lt.gg { left: 1.6em; right: 1.6em; width: auto; justify-content: space-between; } #sd-top .lt.gg span { flex: 0 1 1.7em; } #sd-top .lt.gg i.on { background: radial-gradient(circle at 34% 30%, #fff 0 16%, #ffc24d 42%); border-color: #fff6df; box-shadow: 0 0 .7em rgba(255,194,77,.85); } #sd-top .lt.gg i.n { background: #fff6df; border-color: #ffc24d; box-shadow: 0 0 .8em rgba(255,246,223,.8); transform: scale(1.18); } #sd-top .lt.gg i.t { border-color: #ff6a52; border-width: .22em; }

/* ---- YOU GOT SOMEONE, and the small messages under it: in the lane under the scoreboard (sndui.js laneTick) */
#sd-kill, #sd-pop { position: fixed; left: 0; top: 0; z-index: 47; pointer-events: none; visibility: hidden; }
#sd-kill .k { position: relative; display: grid; grid-template-columns: auto minmax(0,1fr); grid-template-rows: max-content max-content; align-content: center; column-gap: 9px; align-items: center; height: 52px; box-sizing: border-box; padding: 0 18px 0 5px; border-radius: 26px; border: 2px solid #e0a53f; background: linear-gradient(180deg, #2a3f9c, #131d62); box-shadow: 0 0 0 2px #0a0b1f, 0 5px 14px rgba(3,4,22,.45); color: #fff6df; opacity: 0; will-change: transform, opacity; }
#sd-kill .ph { grid-row: 1 / 3; margin: -3px 0; position: relative; width: 40px; height: 40px; border-radius: 50%; overflow: hidden; background: #c0392b; box-shadow: 0 0 0 2px #ff6a52; }
#sd-kill b { grid-row: 1; grid-column: 2; font: normal 17px/1.1 var(--g-hd); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sd-kill.multi b { color: #ffd166; } #sd-kill em { grid-row: 2; font-style: normal; grid-column: 2; font: normal 700 13.5px/1.2 var(--g-tx); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
#sd-kill.a, #sd-kill.b { visibility: visible; } #sd-kill.a .k { animation: sdka 1.7s cubic-bezier(.2,1.5,.35,1) both; } #sd-kill.b .k { animation: sdkb 1.7s cubic-bezier(.2,1.5,.35,1) both; }
@keyframes sdka { 0% { opacity: 0; transform: scale(.55); } 9% { opacity: 1; transform: none; } 88% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(.8); } }
@keyframes sdkb { 0% { opacity: 0; transform: scale(.55); } 9% { opacity: 1; transform: none; } 88% { opacity: 1; transform: none; } 100% { opacity: 0; transform: scale(.8); } }
#sd-pop span { display: block; box-sizing: border-box; max-width: min(300px, 88vw); padding: 5px 13px 6px; border-radius: 15px; background: rgba(16,24,82,.93); border: 1.5px solid rgba(224,165,63,.75); box-shadow: 0 3px 9px rgba(3,4,22,.4); color: #fff6df; font: 700 13.5px/1.15 var(--g-tx); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; } #sd-pop .rsi { font-size: 1.05em; }
#sd-pop.a, #sd-pop.b { visibility: visible; } #sd-pop.a span { animation: sdpa 1.6s ease-out both; } #sd-pop.b span { animation: sdpb 1.6s ease-out both; }
@keyframes sdpa { 0% { opacity: 0; transform: translateY(7px); } 9% { opacity: 1; transform: none; } 82% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-7px); } }
@keyframes sdpb { 0% { opacity: 0; transform: translateY(7px); } 9% { opacity: 1; transform: none; } 82% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-7px); } }
/* (out of it: back when. Where your health was) */
#sd-foot { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 44; pointer-events: none; padding: 7px 14px 8px; border-radius: 11px; background: rgba(16,24,82,.93); color: #fff6df; font: 700 14px/1.1 var(--g-tx); white-space: nowrap; box-shadow: 0 3px 9px rgba(3,4,22,.4); display: none; } body.snd.flat #sd-foot.on { display: block; }
#sd-top.undr { opacity: 0; } .lanehid { visibility: hidden !important; } body.snd .wband { z-index: 47; }      /* (over the bomb sites' markers and the dimming when you're out) */
body.sd-scoped :is(#sd-kill, #rs-words, #sd-foot), body.sd-picking :is(#sd-kill, #sd-foot, #ron-cap), body.sd-over :is(#sd-kill, #sd-foot, #rs-words), body.sd-film :is(#sd-kill, #rs-words, #sd-foot, #ron-cap), body.paused :is(#sd-kill, #sd-pop, #sd-foot), body:not(.flat) :is(#sd-kill, #sd-pop) { visibility: hidden !important; }

/* ---- THE BUTTONS: navy with a brass ring, FIRE gold, SHOP green. Where they are and how big: sndui.js, as ever */
#sd-ui button { border: 2.5px solid #e0a53f; background: radial-gradient(circle at 38% 26%, #3a55c4, #16226a 64%, #0d164a); box-shadow: 0 0 0 2px #0a0b1f, 0 4px 9px rgba(3,4,22,.45); color: #fff6df; font: normal 10px/1.05 var(--g-hd); text-shadow: 0 1.5px 0 rgba(6,8,32,.7); }
#sd-ui .fire { background: radial-gradient(circle at 40% 26%, #ffe9b0, #f3bd4e 52%, #c98724); border: 3px solid #fff3d6; color: #0b1238; text-shadow: none; font-size: 15px; } #sd-ui .fire.off { filter: grayscale(.75) brightness(.72); }
#sd-ui :is(.watch, .view) { background: radial-gradient(circle at 38% 26%, #3a55c4, #16226a 64%, #0d164a); } #sd-ui :is(.reload, .aim), #sd-ui #btn-crouch { background: radial-gradient(circle at 38% 26%, #3a55c4, #16226a 64%, #0d164a); } #sd-ui .guns { background: radial-gradient(circle at 38% 26%, #55c26a, #1f7a37 64%, #125024); }
#sd-ui .aim.on, #sd-ui #btn-crouch.on { background: radial-gradient(circle at 40% 26%, #ffe9b0, #f3bd4e 52%, #c98724); border-color: #fff3d6; color: #0b1238; text-shadow: none; } #sd-ui .reload.need { background: radial-gradient(circle at 38% 26%, #ffb45c, #d9660f 64%, #a34606); }
#sd-ui .act { background: radial-gradient(circle at 38% 26%, #ff8a5c, #c8381d 64%, #8f2410); } #sd-ui .act.defuse { background: radial-gradient(circle at 38% 26%, #55c26a, #1f7a37 64%, #125024); } #sd-ui .act.grab { background: radial-gradient(circle at 38% 26%, #ffcf6a, #b9741a 64%, #7e4c0c); }
#sd-ammo { border: 2px solid #e0a53f !important; background: linear-gradient(180deg, rgba(42,63,156,.95), rgba(19,29,98,.95)); box-shadow: 0 0 0 2px #0a0b1f, 0 4px 9px rgba(3,4,22,.4); font-family: var(--g-hd); } #sd-ammo .num b { font-weight: 400; } #sd-ammo .num em { font-family: var(--g-tx); font-weight: 700; } #sd-ammo small { font: 700 11px/1.1 var(--g-tx); letter-spacing: 0; color: #ffd98f; }
#sd-hp { font: 700 13px/1 var(--g-tx); color: #fff6df; } #sd-hp s { border-color: #fff6df; }
#sd-note span.me, #sd-note span.role { font-family: var(--g-tx); font-weight: 700; font-size: 11.5px !important; color: #fff6df !important; border: 1.5px solid rgba(224,165,63,.75); border-radius: 9px; background: rgba(16,24,82,.9); } #sd-note span.me.R { background: #c8381d; border-color: #ffb79a; } #sd-note span.me.B { background: #1f62b5; border-color: #a9d3ff; } #sd-note span.role.dead { color: #dfe4ff !important; }
#sd-feed div { background: rgba(16,24,82,.86); font: 700 11px/1.2 var(--g-tx); } #sd-feed div.me { border: 1.5px solid #e0a53f; } #sd-count { font-family: var(--g-hd); font-weight: 400; color: #fff6df; } #sd-prog { font-family: var(--g-hd); font-weight: 400; }
#sd-ui button i { border: 1.5px solid #e0a53f; background: #0d164a; color: #fff6df; font: normal 700 10px/1.2 var(--g-tx); }
/* ---- the end: only whether you won */
#sd-end { background: linear-gradient(180deg, #223489, #141f63 60%, #101850); border: 2px solid #e0a53f; box-shadow: 0 0 0 2px #0a0b1f, 0 12px 34px rgba(3,4,22,.6); font-family: var(--g-tx); font-weight: 700; } #sd-end :is(td, .you, .aw, .wait) { font-family: var(--g-tx); font-weight: 700; } #sd-end .bd .tt { font-family: var(--g-hd); font-weight: 400; } #sd-end .bd .tt b { font-weight: 400; }
#sd-end .res { position: relative; margin: 3px -4px 5px; padding: 9px 6px 11px; text-align: center; } #sd-end .res::before { content: ""; position: absolute; inset: 3px -9px; rotate: -1.6deg; border-top: 2.5px solid #fff3d6; border-bottom: 2.5px solid #fff3d6; background: linear-gradient(180deg, #c5301c, #96180f); } #sd-end .res.won::before { background: linear-gradient(180deg, #259247, #126a2c); } #sd-end .res.draw::before { background: linear-gradient(180deg, #2f49b3, #1a2877); }
#sd-end { overflow: hidden; } #sd-end .res h2 { position: relative; margin: 0; rotate: -1.6deg; font: normal clamp(26px, 9.4vw, 44px)/1.05 var(--g-hd); color: #fff6df; text-shadow: 0 3px 0 rgba(6,8,32,.55); animation: sdres .34s .08s cubic-bezier(.2,1.6,.4,1) both; } @keyframes sdres { from { opacity: 0; transform: scale(.5); } }
#sd-end .bts button { border: 2px solid #e0a53f; border-radius: 14px; background: linear-gradient(180deg, #2f49b3, #16226a); color: #fff6df; box-shadow: 0 0 0 1.5px #0a0b1f, 0 4px 0 #0a0f3a; font: normal clamp(13px, 3.8vw, 17px)/1.15 var(--g-hd); } #sd-end .bts button.again { background: var(--g-gold); border-color: #fff0cf; color: #0b1238; box-shadow: 0 0 0 1.5px #0a0b1f, 0 4px 0 #8f5f14; } #sd-end .bts button.leave { background: linear-gradient(180deg, #2f49b3, #16226a); } #sd-end .bts button.more { background: rgba(10,16,60,.6); border-color: rgba(224,165,63,.7); color: #fff6df; font-size: 13px; }
@media (max-height: 520px) and (min-aspect-ratio: 1/1) { #sd-end .res { padding: 3px 6px 5px; margin: 0 -4px 2px; } #sd-end .res h2 { font-size: 25px; } }
@media (max-aspect-ratio: 1/1) { #sd-end { --et: max(76px, calc(env(safe-area-inset-top) + 70px)); } }      /* (room for a trophy beside PAUSE, over it) */
@media (max-width: 340px) and (max-aspect-ratio: 1/1) { #sd-foot { font-size: 13px; padding: 6px 11px 7px; } #sd-kill b { font-size: 15px; } #sd-kill em { font-size: 12.5px; } }
@media (prefers-reduced-motion: reduce) { #sd-top .fc.go :is(.m, .n), #sd-top .lt i.off { animation-duration: .01s; animation-delay: 0s; } #sd-end .res h2 { animation: none; } }
`;

// everybody's face, in the page and decoded before it's wanted: showing one is only a class
class Faces {
  constructor(el) { this.el = el; this.f = new Map(); this.cur = null; }
  add(list) { for (const [c, src] of list) { if (this.f.has(c)) continue; const i = new Image(); i.alt = ''; i.className = 'sdf'; i.decoding = 'sync'; i.src = src; this.f.set(c, i); this.el.appendChild(i); if (i.decode) i.decode().catch(() => {}); } }
  show(c) { const i = this.f.get(c); if (this.cur === i) return; if (this.cur) this.cur.className = 'sdf'; if (i) i.className = 'sdf on'; this.cur = i; }
}
// one card: its number, and the flap that comes over when it changes
class Card {
  constructor(el) { this.el = el; el.innerHTML = '<span aria-hidden="true"><b class="u o1"><i></i></b><b class="d o2"><i></i></b><b class="u m"><i></i></b><b class="d n"><i></i></b><u></u></span>'; const q = (s) => el.querySelector(s + ' i'); this.p = { u: q('.o1'), d: q('.o2'), m: q('.m'), n: q('.n') }; this.v = null; this.T = 0; }
  put(k, v) { const e = this.p[k]; e.textContent = v; e.className = String(v).length > 1 ? 'w' : ''; }
  set(v, still) {
    if (v === this.v) return; const was = this.v; this.v = v; if (this.said) this.said(); clearTimeout(this.T); this.el.classList.remove('go'); this.put('u', v);
    if (was === null || still) { this.put('d', v); return; }
    this.put('d', was); this.put('m', was); this.put('n', v); requestAnimationFrame(() => { if (this.v === v) this.el.classList.add('go'); }); this.T = setTimeout(() => { this.put('d', v); this.el.classList.remove('go'); }, 620);
  }
}
const MOST = 12;      // (lights a side: ten's the most the game puts on one, and two spare for a lopsided room)
export class Board {
  // lights: 0, or how many there are in one row of their own (GUN GAME: one a gun)
  constructor(el, lights = 0) {
    this.el = el; this.k = {}; const L = (n) => '<span><i></i></span>'.repeat(n);
    el.innerHTML = `<div class="bar" role="img" aria-label="The score. Hold it down for the scoreboard"><div class="in"></div><span class="nm l"><b></b></span><span class="fc l"></span><span class="mid"><b>${svg('bomb')}<span class="t"></span></b><small></small></span><span class="fc r"></span><span class="nm r">${lights ? '<span class="ph"></span>' : '<b></b>'}</span>${lights ? `<span class="lt gg">${L(lights)}</span>` : `<span class="lt l">${L(MOST)}</span><span class="lt r">${L(MOST)}</span>`}</div>`;
    const q = (s) => el.querySelector(s); this.nl = q('.nm.l'); this.nr = q('.nm.r'); this.faces = lights ? new Faces(q('.nm.r .ph')) : null; this.cl = new Card(q('.fc.l')); this.cr = new Card(q('.fc.r')); const bar = q('.bar'); this.cl.said = this.cr.said = () => bar.setAttribute('aria-label', `${this.nl.textContent || 'You'} ${this.cl.v || 0}, ${this.nr.textContent || 'the best of the rest'} ${this.cr.v || 0}. Hold it down for the scoreboard`); this.mid = q('.mid'); this.t = q('.mid .t'); this.s = q('.mid small');
    this.rows = [...el.querySelectorAll('.lt')].map(r => ({ el: r, n: -1, on: -1, c: '', at: [...r.children].map(c => c.firstChild) }));
  }
  is(k, v) { if (this.k[k] === v) return true; this.k[k] = v; return false; }
  name(el, k, t, c) { if (this.is(k, t + '|' + c)) return; el.firstChild.textContent = t; el.className = `nm ${k} ${c}${t.length > 2 ? ' s' : ''}`; }
  rival(c, col) { this.faces.show(c); if (!this.is('rv', col)) this.nr.className = 'nm r ' + col; }      // (GUN GAME: whose number the right card is)
  // the clock and the line under it. cls: 'bomb' (it's ticking), 'hurry', 'wt' (waiting for somebody: two short lines)
  clock(t, s, cls = '') { if (!this.is('t', t)) this.t.textContent = t; if (!this.is('s', s)) this.s.textContent = s; if (!this.is('c', cls)) this.mid.className = 'mid ' + cls; }
  // a side's lights: on of n still up, the ones that are nearest the clock
  lights(i, c, on, n) {
    const r = this.rows[i]; if (r.c !== c) { r.c = c; r.el.className = `lt ${i ? 'r' : 'l'} ${c}`; } if (r.on === on && r.n === n) return;
    const was = r.on; r.on = on; r.n = n; r.at.forEach((e, k) => { const h = k >= n; if (e.parentNode.hidden !== h) e.parentNode.hidden = h; const w = k < on ? 'on' : k < was && was > 0 ? 'off' : ''; if (e.className !== w) e.className = w; });
  }
  guns(st, lead) { if (this.is('g', st * 100 + lead)) return; this.rows[0].at.forEach((e, i) => { e.className = (i < st ? 'on' : i === st ? 'n' : '') + (i === lead && lead !== st ? ' t' : ''); }); }
  dispose() { clearTimeout(this.cl.T); clearTimeout(this.cr.T); }
}

// YOU GOT SOMEONE: their face, how, and that they're out
export class KillPlate {
  constructor(el) { this.el = el; el.setAttribute('role', 'status'); el.innerHTML = '<div class="k"><span class="ph"></span><b></b><em></em></div>'; const q = (s) => el.querySelector(s); this.faces = new Faces(q('.ph')); this.b = q('b'); this.em = q('em'); this.til = 0; this.flip = false; this.w = 0; }
  show(c, t, l, multi) {
    this.faces.show(c);
    this.b.textContent = t; this.em.textContent = l; this.w = Math.min(280, 74 + Math.max(t.length * 12.2, l.length * 7)); this.til = performance.now() + 1700; this.flip = !this.flip; this.el.className = (this.flip ? 'a' : 'b') + (multi ? ' multi' : '');
  }
  get on() { return performance.now() < this.til; }
  cut() { this.til = 0; if (this.el.className) this.el.className = ''; }
}
// a small message: '+50', AMMO TOPPED UP, that's your team-mate
export class Small {
  constructor(el) { this.el = el; el.setAttribute('role', 'status'); el.innerHTML = '<span></span>'; this.s = el.firstChild; this.til = 0; this.flip = false; this.w = 0; }
  show(t) { t = calm(t).replace(/\b(smg|rpg)\b/gi, (q) => q.toUpperCase()); this.s.textContent = t; this.w = Math.min(300, 30 + t.length * 7.4); this.til = performance.now() + 1600; this.flip = !this.flip; this.el.className = this.flip ? 'a' : 'b'; }
  get on() { return performance.now() < this.til; }
  cut() { this.til = 0; if (this.el.className) this.el.className = ''; }
}
export const plain = (f) => { const n = String((f && f.name) || '').replace(/^\uE027 /, ''); return n.length > 2 && !/[a-z]/.test(n) ? n.toLowerCase().replace(/(^|[^a-z'’])([a-z])/g, (m, a, c) => a + c.toUpperCase()) : n; };      // (somebody's name as the page's own text: not HTML)
// 'with a sniper', 'with an SMG': what somebody was got with
export const withA = (G) => { const t = String((G && G.name) || 'gun').toLowerCase().replace(/\b(smg|rpg)\b/g, (s) => s.toUpperCase()); return `with ${/^([aeiou]|SMG|RPG)/.test(t) ? 'an' : 'a'} ${t}`; };
