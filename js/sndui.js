// SEARCH AND DESTROY: what you see and press (mixed into the game in snd.js). The HUD on a phone or computer (score
// bar with every round so far, ammo with the fire mode and both your guns, health is the top-left box, kill feed with
// headshots, wallbangs and assists, crosshair that opens up as your aim blooms, hit markers, where a hit came from,
// the low health red edge, the countdown to GO), the buttons (FIRE, RELOAD, AIM, SWAP, PLANT/DEFUSE/TAKE, SHOP, WATCH),
// the keys, the SHOP (a screen of cards on a phone or computer, a panel in VR), the SCOREBOARD (held: the score bar on a
// phone, TAB, the left stick in a headset), the death recap, and the round's start and end (the MVP, the money).
import * as THREE from 'three';
import { sfx } from './audio.js';
import { track } from './awards.js';
import { endLine } from './rivals.js';
import { rr, txt } from './impgames.js';
import { MapView } from './minimap.js';
import { svg } from './menuart.js';
import { pcolDot, pcolOf } from './pcolors.js';      // (each player's own colour: a dot by their name, the team's colour stays the team's)      // (drawn icons on its menus, not emoji)
import { viewW, viewH } from './perf.js';      // (the screen's size without a layout)
import { HP, GUNS, GUN, PRIMARIES, SIDEARMS, FREE_GUN, gunBars, drawGunArt, gunArtHere, money, TEAMS, SDW } from './sndkit.js';
import { artReady, ART_W, ART_H } from './gunsahead.js';
import { myCamo } from './camos.js';
import { SHOP, gunSheet, gunTraits } from './sndshop.js';      // (the shop's showcase, and a gun's numbers)

// (the teams' names, the kill verbs and the multi-kill calls: sndkit.js, food or not)
const WHY = Object.assign(Object.create(null), { wiped: svg('skull'), boom: svg('bomb'), defused: svg('check'), time: svg('clock') });
const TM = (t) => `<i class="tm ${t === 'B' ? 'B' : 'R'}"></i>`;      // (a team's colour chip)
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const CARD_ART = new Map();      // (the shop cards' gun pictures, by look and gun)
// (when a tap happened: the event's own time, when the finger did it, not when a busy phone got round to it)
const tapAt = (e, now) => (e && e.timeStamp > 0 && e.timeStamp <= now + 1 ? e.timeStamp : now);
const pic = (c) => `./assets/portraits/${esc(String(c || 'ronnie').replace(/[^a-z0-9_]/gi, ''))}.webp${window.FACE_V || ''}`;
// (every frame: written only when it's changed, or the browser lays the page out again for it the next time anything's measured)
const hide = (e, v) => { if (e.hidden !== v) e.hidden = v; }, write = (e, s) => { if (e.textContent !== s) e.textContent = s; };
const nm = (f) => esc(String(f.name || '').replace(/^\uE027 /, ''));
// (a player's own colour, a dot by their username: never a bot's)
function pdot(net, me, f) { return !f || f.bot || !net ? '' : pcolDot(net, f.id === me ? 'me' : f.id); }
const SHOP_ORDER = [...PRIMARIES, ...SIDEARMS];
const _v = new THREE.Vector3();

const CSS = `/* (a phone held upright: (max-aspect-ratio: 1/1) and (max-width: 700px). A tablet either way up (an iPad) gets the computer's layout, touch buttons and all) */
body.snd #btn-eat, body.snd #btn-throw, body.snd #pu-hud { display: none !important; }
#sd-ui #btn-crouch { background: #455a64; } #sd-ui #btn-crouch.on { background: #f0b440; color: #111; text-shadow: none; }
body:not(.sd-alive) #sd-ui #btn-crouch, body.gameover #sd-ui #btn-crouch { display: none; }

#sd-ui { --F: 86px; --S: 58px; --R: 84px; position: fixed; right: max(12px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); width: 0; height: 0; display: none; z-index: 45; pointer-events: none; }
body.snd.flat #sd-ui { display: block; } #sd-ui .row { display: contents; }
#sd-ui button { pointer-events: auto; position: absolute; width: var(--S); height: var(--S); border-radius: 50%; border: 4px solid #fff; color: #fff; font: 900 10px "Arial Black", Arial, sans-serif; text-shadow: 0 2px 3px #000; box-shadow: 0 4px 0 rgba(0,0,0,0.4); display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.05; padding: 0; cursor: pointer; transition: transform .1s; touch-action: none; }
#sd-ui button:active, #sd-ui button.on { transform: scale(0.92); } #sd-ui button b { font-size: 21px; display: block; font-weight: normal; } #sd-ui button[hidden] { display: none; } #sd-ui button.off { filter: grayscale(1) brightness(0.55); }
#sd-ui button i { position: absolute; top: -6px; right: -4px; font: 900 10px Arial, sans-serif; font-style: normal; background: #111; border: 2px solid #fff; border-radius: 8px; padding: 1px 5px; }
body.sd-touch #sd-ui button i { display: none; }
#sd-ui .fire, #sd-ui .watch { right: 0; bottom: 0; width: var(--F); height: var(--F); } #sd-ui .fire { background: radial-gradient(circle at 40% 35%, #ff7a4a, #d62a10); font-size: 12px; } #sd-ui .fire b { font-size: 30px; }
#sd-ui .reload, #sd-ui .view { right: calc(var(--F) / 2 + var(--R) - var(--S) / 2); bottom: calc(var(--F) / 2 - var(--S) / 2); }
#sd-ui #btn-crouch { right: calc(var(--F) / 2 + var(--R) * 0.7071 - var(--S) / 2); bottom: calc(var(--F) / 2 + var(--R) * 0.7071 - var(--S) / 2); }
#sd-ui .aim { right: calc(var(--F) / 2 - var(--S) / 2); bottom: calc(var(--F) / 2 + var(--R) - var(--S) / 2); }
#sd-ui .act { right: calc(var(--F) / 2 + var(--R) * 1.414 - var(--S) / 2); bottom: calc(var(--F) / 2 + var(--R) * 1.414 - var(--S) / 2); }
#sd-ui .guns { right: calc(var(--F) / 2 + var(--R) * 2 - var(--S) / 2); bottom: calc(var(--F) / 2 - var(--S) / 2); }
/* SHOP on an upright phone: its place in the bottom row is EMOTE's, by the stick (on a 320-wide phone, the stick's own),
   so it goes up the left edge, just over SPRINT (index.html: bottom +104px, 40px tall; +100px on a short phone): never
   into the middle of the screen, on nothing, and EMOTE stays (the owner, 2026-12-13: it's never hidden for SHOP; up the
   right edge over the ammo, a short phone's banner is there). 2.31.383 */
@media (max-width: 440px) and (max-aspect-ratio: 1/1) { #sd-ui .guns { position: fixed; right: auto; left: max(24px, env(safe-area-inset-left)); bottom: calc(max(28px, env(safe-area-inset-bottom)) + 152px); } }
@media (max-width: 440px) and (max-height: 576px) and (max-aspect-ratio: 1/1) { #sd-ui .guns { bottom: calc(max(28px, env(safe-area-inset-bottom)) + 148px); } }
#sd-ui .swap { display: none !important; }
#sd-ui .reload { background: #2a6df4; } #sd-ui .reload.need { animation: sdpulse .6s infinite alternate; background: #ff9f1c; }
#sd-ui .act { background: #7b2ff7; } #sd-ui .act.defuse { background: #00a86b; } #sd-ui .act.grab { background: #c77700; } #sd-ui .act.on { animation: sdpulse .35s infinite alternate; }
#sd-ui .aim { background: #455a64; } #sd-ui .aim.on { background: #f0b440; color: #111; text-shadow: none; } #sd-ui .swap { background: #6d4c41; } #sd-ui .swap b { font-size: 22px; }
#sd-ui .watch { background: #37474f; } #sd-ui .view { background: #6a1b9a; } #sd-ui .guns { background: #2e7d32; animation: sdpulse .8s infinite alternate; }
@keyframes sdpulse { from { box-shadow: 0 0 0 0 rgba(255,255,255,0.6), 0 4px 0 rgba(0,0,0,0.4); } to { box-shadow: 0 0 0 9px rgba(255,255,255,0), 0 4px 0 rgba(0,0,0,0.4); } }
#sd-ammo { position: absolute; right: 0; bottom: calc(var(--F) / 2 + var(--R) + var(--S) / 2 + 12px); pointer-events: auto; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 3px 9px 6px; border-radius: 14px; background: rgba(8,10,22,0.78); border: 3px solid #fff; color: #fff; font-family: "Arial Black", Arial, sans-serif; overflow: hidden; min-width: 0; max-width: 104px; box-sizing: border-box; touch-action: none; }
#sd-ammo .ic, #sd-ammo .sl { display: none !important; } #sd-ammo .num { display: flex; align-items: baseline; gap: 4px; } #sd-ammo .num b { font-size: 22px; line-height: 1; } #sd-ammo .num em { font-style: normal; font-size: 12px; color: #c3cad6; }
#sd-ammo small { display: block; font-size: 10px; color: #f0b440; letter-spacing: .5px; white-space: nowrap; } #sd-ammo.low .num b { color: #ff5252; } #sd-ammo.empty { border-color: #ff5252; animation: sdshake .4s; }
#sd-ammo .sl { display: flex; flex-direction: column; gap: 2px; margin-left: auto; font-size: 13px; } #sd-ammo .sl span { opacity: 0.4; } #sd-ammo .sl span.on { opacity: 1; }
#sd-hp { position: fixed; left: 50%; bottom: max(10px, calc(env(safe-area-inset-bottom) - 4px)); transform: translateX(-50%); z-index: 44; display: none; align-items: center; gap: 5px; pointer-events: none; font: 900 12px "Arial Black", Arial, sans-serif; color: #fff; text-shadow: 0 1px 2px #000; } body.snd.flat #sd-hp.on { display: flex; } body.sd-scoped #sd-hp { visibility: hidden; }      /* (on an iPhone's bottom inset it steps up as far as the buttons over it do, #sd-ui's max(14px, inset): '+ 6px' put it 10px higher, onto GUNS) */
#sd-hp s { display: block; width: min(26vw, 120px); height: 8px; border-radius: 5px; background: rgba(0,0,0,0.55); border: 2px solid #fff; overflow: hidden; text-decoration: none; } #sd-hp s u { display: block; height: 100%; background: #a8d08d; } #sd-hp.low s u { background: #ff3b3b; }
#sd-ammo u { position: absolute; left: 0; bottom: 0; height: 4px; background: #a8d08d; width: 0; } @keyframes sdshake { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
#sd-top { position: fixed; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 50px); transform: translateX(-50%); z-index: 44; display: none; flex-direction: column; align-items: stretch; gap: 4px; pointer-events: none; font-family: "Arial Black", Arial, sans-serif; color: #fff; max-width: 60vw; }
body.snd.flat #sd-top { display: flex; } #sd-top .bar { display: flex; align-items: stretch; height: 40px; border-radius: 12px; overflow: hidden; border: 2px solid rgba(240,180,64,.85); background: linear-gradient(180deg, rgba(34,53,138,.96), rgba(6,10,34,.96)); box-shadow: 0 4px 12px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,243,214,.12); pointer-events: auto; touch-action: none; cursor: pointer; }
#sd-top .tm { width: auto; height: auto; margin: 0; border-radius: 0; box-shadow: none; vertical-align: baseline; position: relative; display: flex; align-items: center; gap: 3px; padding: 0 8px; font-size: 24px; min-width: 44px; flex: 1; white-space: nowrap; justify-content: center; text-shadow: 0 2px 0 rgba(0,0,0,.45); } #sd-top .tm.R { background: linear-gradient(180deg, #ff8a5a, #ff5a3d 55%, #d8402a); } #sd-top .tm.B { background: linear-gradient(180deg, #6cc0ff, #3da5ff 55%, #2a7fd8); }
#sd-top .tm .rsi { font-size: 15px; opacity: .9; } @media (max-width: 480px) { #sd-top .tm .rsi { display: none; } } #sd-top .tm.lead::after { content: ""; position: absolute; inset: 3px; border-radius: 8px; box-shadow: inset 0 0 0 2px rgba(255,243,214,.75); }
#sd-top .tm.pop { animation: sdtmpop .5s cubic-bezier(.2,1.8,.4,1); } @keyframes sdtmpop { 40% { transform: scale(1.25); } }
#sd-top .mid { flex: none; display: flex; flex-direction: column-reverse; align-items: center; justify-content: center; padding: 0 8px; text-align: center; min-width: 74px; } #sd-top .mid small { display: block; font: 900 7.5px Arial, sans-serif; letter-spacing: .08em; color: #f0b440; white-space: nowrap; margin-top: 1px; } #sd-top .mid b { font-size: 19px; line-height: 1; font-variant-numeric: tabular-nums; } #sd-top .mid.bomb b { color: #ff3b3b; animation: sdblink .5s infinite alternate; } #sd-top .mid.hurry b { color: #ff9f1c; }
@keyframes sdblink { to { opacity: 0.45; } }
#sd-top .pips { display: flex; justify-content: space-between; gap: 8px; padding: 0 2px; font-size: 9px; } #sd-top .pips span { display: flex; gap: 3px; } #sd-top .pips i { width: 8px; height: 8px; border-radius: 50%; border: 1.5px solid #fff3d6; display: inline-block; box-shadow: 0 1px 0 #000; } #sd-top .pips .R i { background: #ff5a3d; } #sd-top .pips .B i { background: #3da5ff; } #sd-top .pips i.x { background: #333 !important; border-color: #777; opacity: 0.6; }
#sd-note .role { font-size: 11px; padding: 2px 10px; border-radius: 10px; background: rgba(8,10,22,0.8); white-space: nowrap; } #sd-note .role.att { color: #ff9f1c; } #sd-note .role.def { color: #4fc3ff; } #sd-note .role.dead { color: #9fb3d9; }
#sd-cross { position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 41; pointer-events: none; display: none; } body.snd.flat #sd-cross.on { display: block; }
#sd-cross .t { position: absolute; background: #fff; box-shadow: 0 0 2px #000, 0 0 1px #000; } #sd-cross .t.u, #sd-cross .t.d { width: 2px; height: 9px; left: -1px; } #sd-cross .t.l, #sd-cross .t.r { width: 9px; height: 2px; top: -1px; }
#sd-cross .dot { position: absolute; width: 4px; height: 4px; left: -2px; top: -2px; border-radius: 50%; background: #ff3b3b; box-shadow: 0 0 2px #000; }
#sd-hm { position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 42; pointer-events: none; }      /* (THE HIT MARKER: its own, in the middle, so it shows aimed in and scoped too (it was part of the crosshair, which hides then)) */
#sd-hm i { position: absolute; left: -1.5px; top: -11px; width: 3px; height: 7px; border-radius: 1px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,0.75); opacity: 0; transform-origin: 1.5px 11px; }
#sd-hm i:nth-child(1) { transform: rotate(45deg); } #sd-hm i:nth-child(2) { transform: rotate(135deg); } #sd-hm i:nth-child(3) { transform: rotate(225deg); } #sd-hm i:nth-child(4) { transform: rotate(315deg); }
#sd-hm.on i { animation: sdhm .28s ease-out; } #sd-hm.hs i { background: #ffd23a; height: 9px; top: -14px; transform-origin: 1.5px 14px; } #sd-hm.hs.on i { animation-duration: .4s; }
#sd-hm.kill i { background: #ff2d2d; width: 4px; left: -2px; height: 10px; top: -16px; transform-origin: 2px 16px; } #sd-hm.kill.on i { animation: sdhmk .55s ease-out; }
@keyframes sdhm { 0% { opacity: 1; scale: 1.45; } 25% { opacity: 1; scale: 1; } 100% { opacity: 0; scale: 1; } }
@keyframes sdhmk { 0% { opacity: 1; scale: 1.7; } 25% { opacity: 1; scale: 1; } 70% { opacity: 1; } 100% { opacity: 0; scale: 1.1; } }
#sd-dir { position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 41; pointer-events: none; } #sd-dir .arc { position: absolute; left: -70px; top: -70px; width: 140px; height: 140px; transition: opacity 1.1s; }
#sd-dir .arc::before { content: ''; position: absolute; left: 40px; top: -8px; width: 60px; height: 24px; border-radius: 50% 50% 0 0 / 100% 100% 0 0; border-top: 7px solid rgba(255,30,30,0.9); filter: drop-shadow(0 0 4px #f00); }
#sd-vig { position: fixed; inset: 0; pointer-events: none; z-index: 40; opacity: 0; transition: opacity .3s; background: radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(170,0,0,0.6) 100%); } #sd-vig.on { opacity: 1; animation: sdbeat 1.1s infinite; } #sd-vig.crit { background: radial-gradient(ellipse at center, rgba(0,0,0,0) 28%, rgba(120,0,0,0.55) 70%, rgba(60,0,0,0.92) 100%); animation-duration: .7s; }
@keyframes sdbeat { 0%, 100% { opacity: 0.55; } 15% { opacity: 1; } 30% { opacity: 0.7; } 45% { opacity: 0.95; } }
#sd-flash { position: fixed; inset: 0; pointer-events: none; z-index: 42; opacity: 0; background: radial-gradient(ellipse, rgba(255,0,0,0) 35%, rgba(255,0,0,0.5)); } #sd-flash.on { animation: sdflash .45s ease-out; } @keyframes sdflash { from { opacity: 1; } to { opacity: 0; } } #sd-flash.boom { background: radial-gradient(circle, rgba(255,250,225,0.95), rgba(255,150,40,0.55)); animation: sdflash .8s ease-out; }
#sd-dead { position: fixed; inset: 0; pointer-events: none; z-index: 39; opacity: 0; transition: opacity .6s; background: linear-gradient(rgba(40,40,60,0.15), rgba(10,10,20,0.35)); filter: grayscale(1); } #sd-dead.on { opacity: 1; }
#sd-prog { position: fixed; left: 50%; top: 77%; transform: translate(-50%, -50%); z-index: 46; display: none; flex-direction: column; align-items: center; gap: 4px; pointer-events: none; font: 900 14px "Arial Black", Arial, sans-serif; color: #fff; text-shadow: 0 2px 3px #000; }
#sd-prog.on { display: flex; } #sd-prog .ring { width: 54px; height: 54px; border-radius: 50%; background: conic-gradient(#a8d08d var(--k, 0%), rgba(0,0,0,0.6) 0); display: flex; align-items: center; justify-content: center; border: 3px solid #fff; } #sd-prog .ring b { font-size: 24px; font-weight: normal; }
#sd-pop { position: fixed; left: 50%; top: calc(30vh - 26px); transform: translateX(-50%); z-index: 47; pointer-events: none; font: 900 14px "Arial Black", Arial, sans-serif; text-shadow: 0 2px 4px #000, 0 0 2px #000; opacity: 0; white-space: nowrap; max-width: 92vw; overflow: hidden; text-overflow: ellipsis; } #sd-pop.on { animation: sdpop 1.6s ease-out forwards; }
@keyframes sdpop { 0% { opacity: 0; transform: translateX(-50%) scale(0.6); } 5% { opacity: 1; transform: translateX(-50%) scale(1.08); } 14% { transform: translateX(-50%) scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: translateX(-50%) translateY(-18px); } }
#sd-multi { position: fixed; left: 50%; top: calc(30vh - 52px); transform: translateX(-50%); z-index: 47; pointer-events: none; font: 900 20px "Arial Black", Arial, sans-serif; color: #f0b440; text-shadow: 0 3px 0 #b33, 0 0 12px rgba(255,80,0,0.7); opacity: 0; white-space: nowrap; } #sd-multi.on { animation: sdpop 2s ease-out forwards; }
#sd-count { position: fixed; left: 50%; top: calc(30vh - 36px); transform: translate(-50%, -50%); z-index: 62; pointer-events: none; font: 900 56px "Arial Black", Arial, sans-serif; color: #fff; text-shadow: 0 6px 0 rgba(0,0,0,0.5), 0 0 24px #ff9f1c; opacity: 0; } #sd-count.on { animation: sdcount .9s ease-out forwards; }
@keyframes sdcount { 0% { opacity: 0; transform: translate(-50%, -50%) scale(2); } 20% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(0.7); } }
#sd-left { position: fixed; left: max(8px, env(safe-area-inset-left)); top: calc(max(10px, env(safe-area-inset-top)) + 50px); z-index: 43; display: none; flex-direction: column; gap: 3px; align-items: flex-start; pointer-events: none; max-width: calc(29vw - 8px); font: 900 10px "Arial Black", Arial, sans-serif; color: #fff; }
body.snd.flat #sd-left { display: flex; } body.snd #chat-log { max-width: 27vw !important; }      /* (the chat lines keep to the left edge: the middle stays clear) */ body.sd-splash-on #sd-left, body.sd-splash-on #mm-mini, body.sd-picking #sd-left, body.sd-scoped #sd-left { visibility: hidden; }
@media (max-aspect-ratio: 1/1) { body.compact-ui #sd-left { top: calc(max(10px, env(safe-area-inset-top)) + 116px); } }      /* (an upright phone: the notes go under the score bar, which needs the width) */
#sd-note { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; max-width: 100%; } #sd-note span { font-size: 10px !important; padding: 2px 8px !important; max-width: 100%; box-sizing: border-box; white-space: normal !important; word-break: keep-all; overflow-wrap: normal; line-height: 1.25; }      /* (a note too wide for the column goes onto a second line at a space: never cut off with ..., never split mid-word) */ #sd-note span.role.dead { white-space: nowrap !important; overflow: hidden; text-overflow: ellipsis; }
#sd-feed { position: fixed; right: max(12px, calc(env(safe-area-inset-right) + 4px)); top: 170px; z-index: 43; display: none; flex-direction: column; gap: 2px; align-items: flex-end; pointer-events: none; font: 900 9px "Arial Black", Arial, sans-serif; color: #fff; max-width: calc(30vw - 16px); } body.snd.flat #sd-feed { display: flex; } body.sd-picking #sd-feed, body.sd-scoped #sd-feed { visibility: hidden; } #sd-feed > div { max-width: calc(30vw - 8px) !important; box-sizing: border-box; min-width: 0; }
@media (orientation: portrait) { #sd-feed { max-height: max(30px, calc(30vh - 172px)); overflow: hidden; } }      /* (an upright phone: never into the middle of the screen, where the round's banner is; main.js layout sets it from where the feed is put) */
#sd-feed div { background: rgba(8,10,22,0.78); border-radius: 8px; padding: 3px 8px; overflow-wrap: anywhere; text-align: right; max-width: 100%; transition: opacity .8s; } #sd-feed div.me { border: 2px solid #f0b440; } #sd-feed div.old { opacity: 0; } #sd-feed .R { color: #ff8a70; } #sd-feed .B { color: #7cc4ff; } #sd-feed small { font-size: 10px; opacity: 0.85; }
#sd-splash { position: fixed; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 96px); transform: translateX(-50%); max-height: calc(30vh - 100px); overflow: hidden; z-index: 48; pointer-events: none; text-align: center; font-family: "Arial Black", Arial, sans-serif; display: none; width: min(560px, 90vw); }
@media (max-aspect-ratio: 1/1) and (max-width: 700px) { #sd-splash .imgs, #sd-splash .mvp, #sd-splash .rec, #sd-splash .hist, #sd-splash p.sm { display: none !important; } #sd-splash > div { padding: 4px 10px !important; border-width: 3px !important; } #sd-splash h1 { font-size: 20px !important; } #sd-splash p { font-size: 11px !important; margin: 1px 0 !important; } }
#sd-splash.on { display: block; animation: sdsplash .4s cubic-bezier(.2,1.5,.4,1); } #sd-splash > div { background: rgba(8,10,22,0.86); border: 4px solid currentColor; border-radius: 22px; padding: 14px 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.6); }
#sd-splash h1 { margin: 2px 0; font-size: clamp(22px, 6.5vw, 40px); line-height: 1.05; } #sd-splash p { margin: 4px 0; color: #fff; font-size: 14px; } #sd-splash p.sm { font-size: 12px; color: #c3cad6; } #sd-splash .sc { font-size: 34px; color: #fff; }
#sd-splash .imgs img { width: 54px; height: 54px; border-radius: 50%; border: 3px solid #fff; margin: 4px; object-fit: cover; background: #222; }
#sd-splash .hist { display: flex; justify-content: center; gap: 4px; margin: 4px 0; } #sd-splash .hist i { font-style: normal; font-size: 13px; width: 24px; height: 24px; border-radius: 6px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; } #sd-splash .hist i.R { background: #ff5a3d; } #sd-splash .hist i.B { background: #3da5ff; }
#sd-splash .mvp { display: flex; align-items: center; gap: 10px; justify-content: center; margin: 6px auto 2px; padding: 6px 10px; border-radius: 14px; background: rgba(240,180,64,0.14); border: 2px solid #f0b440; max-width: 100%; box-sizing: border-box; } #sd-splash .mvp img { width: 46px; height: 46px; border-radius: 50%; border: 3px solid #f0b440; object-fit: cover; background: #222; flex: none; }
#sd-splash .mvp div { text-align: left; min-width: 0; } #sd-splash .mvp b { display: block; color: #f0b440; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sd-splash .mvp span { display: block; color: #fff; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#sd-splash .cash { color: #a8d08d; font-size: 15px; } #sd-splash .rec { display: grid; grid-template-columns: auto auto; gap: 2px 12px; justify-content: center; font-size: 12px; color: #fff; margin: 6px 0 2px; } #sd-splash .rec span:nth-child(odd) { color: #c3cad6; text-align: right; } #sd-splash .rec span:nth-child(even) { text-align: left; }
@keyframes sdsplash { from { transform: translate(-50%, -50%) scale(0.5); opacity: 0; } }
#sd-marks { position: fixed; inset: 0; pointer-events: none; z-index: 38; } #sd-marks div { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; font: 900 11px "Arial Black", Arial, sans-serif; color: #fff; text-shadow: 0 1px 2px #000, 0 0 2px #000; white-space: nowrap; }
#sd-marks b { display: flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 7px; background: rgba(8,10,22,0.8); border: 2px solid #f0b440; color: #f0b440; font-size: 15px; } #sd-marks .bomb b { border-color: #ff3b3b; color: #fff; background: rgba(160,10,10,0.85); } #sd-marks .bomb.drop b { border-color: #ff9f1c; } #sd-marks .car b { width: 22px; height: 22px; font-size: 12px; border-color: #ff9f1c; }
#sd-marks i { font-style: normal; font-size: 13px; line-height: 1; margin-bottom: -2px; } #sd-marks .off b { opacity: 0.85; }
#sd-note .me { font-size: 11px; padding: 2px 10px; border-radius: 10px; color: #fff; white-space: nowrap; border: 2px solid #fff; } #sd-note .me.R { background: #ff5a3d; } #sd-note .me.B { background: #3da5ff; }
body.sd-team-R #sd-top .bar { border-color: #ff5a3d; } body.sd-team-B #sd-top .bar { border-color: #3da5ff; } body.sd-team-R #sd-ammo { border-color: #ff5a3d; } body.sd-team-B #sd-ammo { border-color: #3da5ff; }
#sd-cross.mate .t { background: #4fc3ff; } #sd-cross.mate .dot { background: #4fc3ff; } #sd-cross.foe .dot { background: #ff2020; box-shadow: 0 0 4px #f00; } #sd-cross .nf { position: absolute; left: 10px; top: 8px; font: 900 11px Arial, sans-serif; color: #4fc3ff; text-shadow: 0 1px 2px #000; white-space: nowrap; display: none; } #sd-cross.mate .nf { display: block; }
#sd-scope { position: fixed; inset: 0; z-index: 39; pointer-events: none; display: none; --r: min(44vw, 40vh); background: radial-gradient(circle at center, rgba(120,200,255,0.06) 0, rgba(0,0,0,0) calc(var(--r) - 18px), rgba(0,0,0,0.55) calc(var(--r) - 4px), #000 var(--r)); } #sd-scope.on { display: block; }
#sd-scope i { position: absolute; left: 50%; top: 50%; display: block; } #sd-scope .rg { width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1) 0 0 calc(var(--r) * -1); border-radius: 50%; box-shadow: inset 0 0 0 3px #111, inset 0 0 26px 10px rgba(0,0,0,0.7); }
#sd-scope .h { width: calc(var(--r) * 2); height: 2px; margin: -1px 0 0 calc(var(--r) * -1); background: linear-gradient(90deg, #000 0 30%, rgba(0,0,0,0.85) 30% 47%, transparent 47% 53%, rgba(0,0,0,0.85) 53% 70%, #000 70%); }
#sd-scope .v { height: calc(var(--r) * 2); width: 2px; margin: calc(var(--r) * -1) 0 0 -1px; background: linear-gradient(#000 0 30%, rgba(0,0,0,0.85) 30% 47%, transparent 47% 53%, rgba(0,0,0,0.85) 53% 70%, #000 70%); }
#sd-scope .md { width: 5px; height: 5px; margin: -2.5px 0 0 -2.5px; border-radius: 50%; background: #000; } #sd-scope .dt { width: 4px; height: 4px; margin: -2px 0 0 -2px; border-radius: 50%; background: #ff2020; box-shadow: 0 0 4px #f00; }
#sd-scope .tk { width: 1px; height: 1px; } #sd-scope .tk b { position: absolute; background: #000; } #sd-scope .rd { left: auto; right: 8px; top: auto; bottom: 46%; font: 900 11px monospace; color: rgba(255,255,255,0.75); }
#sd-adot { position: fixed; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; border: 2px solid rgba(255,59,59,0.9); box-shadow: 0 0 0 1px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(0,0,0,0.5); background: rgba(120,200,255,0.06); z-index: 41; pointer-events: none; display: none; box-sizing: border-box; }
#sd-adot::after { content: ''; position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px 0 0 -2px; border-radius: 50%; background: #ff2020; box-shadow: 0 0 4px #ff2020; } #sd-adot.on { display: block; }      /* (aimed: a see-through sight, a thin ring and a red dot; the gun itself drops right down) */
body.sd-scoped #sd-top, body.sd-scoped #sd-feed, body.sd-scoped #sd-ammo, body.sd-scoped #sd-ui .swap, body.sd-scoped #sd-ui .reload, body.sd-scoped #sd-ui .act, body.sd-scoped #sd-ui .guns, body.sd-scoped #sd-pop, body.sd-scoped #sd-multi, body.sd-scoped #sd-dir, body.sd-scoped .hud-top, body.sd-scoped #chat-log, body.sd-scoped #mp-chip, body.sd-scoped #btn-sprint, body.sd-scoped #btn-emote, body.sd-scoped #btn-crouch, body.sd-scoped #sd-mapb, body.sd-scoped #sd-mini, body.sd-scoped #sd-marks, body.sd-scoped #banner, body.sd-scoped .banner, body.sd-scoped #hint, body.sd-scoped #nextAttack, body.sd-scoped #net-stats { visibility: hidden !important; }
body.sd-scoped #sd-ui .fire, body.sd-scoped #sd-ui .aim, body.sd-scoped #touch, body.sd-scoped #stick, body.sd-scoped #menu-btn, body.sd-scoped #chat-btn, body.sd-scoped #vc-bar { opacity: 0.28 !important; }
/* THE SHOP (2.31.358 on): the gun on its own in the middle, big, lit like a product shot (sndshop.js draws it on the
   game's canvas, which is lifted over the rest of the HUD while the shop's up: body.sd-shop3d), the round and its clock
   along the top (beside PAUSE, CHAT and VOICE when there's room, else under them), the gun's name, what it is and its
   numbers under it, then its type's guns and EQUIP at the bottom; on its side or a computer the gun on the left and the
   rest down the right. Every box is placed by layoutShop() inside the safe area and clear of the corner's buttons, and
   the gun is fitted into what's left. PAUSE stays over it (and the pause menu shuts it away) */
#sd-pick { position: fixed; inset: 0; z-index: 60; display: none; font-family: "Arial Black", Arial, sans-serif; color: #fff; touch-action: none; overscroll-behavior: none; overflow: hidden; }
#sd-pick.on { display: block; } #sd-pick > div { position: absolute; box-sizing: border-box; animation: shin .18s ease-out both; } #sd-pick > .stg { animation: none; }
@keyframes shin { from { opacity: 0; transform: translateY(6px); } }
#sd-pick .pn { background: rgba(12,10,30,0.76); border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; box-shadow: 0 6px 18px rgba(0,0,0,0.28); }
body.sd-shop3d:not(.paused):not(.rc-on) #app canvas { position: fixed; left: 0; top: 0; z-index: 59; }
body.sd-picking :is(#touch, #sd-hp, #sd-count, #sd-marks, #sd-left, #sd-pop, #sd-multi, #sd-prog, #sd-dir, #sd-splash:not(.scr), #mp-chip, #roster-pop, #chat-log, #vc-list) { visibility: hidden !important; }
#sd-pick .sa { position: fixed; left: 0; top: 0; width: 0; height: 0; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); visibility: hidden; pointer-events: none; }      /* (the safe area, measured: layoutShop) */
body.sd-pick-on #chat-box { z-index: 63; } body.paused #sd-pick, body.rc-on #sd-pick { display: none !important; }      /* (the READY card for a new game: the shop sat over its START and CANCEL on an upright phone) */
/* the round: its number, your side and the score, what you're doing, the clock to LIVE and a bar running down */
#sd-pick .rb { display: flex; align-items: center; gap: 10px; padding: 3px 12px 6px 10px; border-left: 4px solid var(--tc, #f0b440); overflow: hidden; }
#sd-pick .rb .rl { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; } #sd-pick .rb .r1 { display: flex; align-items: center; gap: 6px; font-size: 13px; line-height: 17px; white-space: nowrap; }
#sd-pick .rb .rn { color: #f0b440; } #sd-pick .rb .sd { font-size: 9.5px; line-height: 15px; padding: 0 6px; border-radius: 8px; letter-spacing: .6px; background: var(--tc, #f0b440); color: #10081c; }
#sd-pick .rb .sc { font-size: 11px; color: #dfe3f0; } #sd-pick .rb .sc .tm { width: 8px; height: 8px; margin: 0 3px; } #sd-pick .rb .ob { font: 700 10px/13px Arial, sans-serif; color: #c3cad6; white-space: nowrap; }
#sd-pick .rb .rt { flex: none; display: flex; flex-direction: column; align-items: flex-end; } #sd-pick .rb .rt small { font-size: 8.5px; line-height: 11px; color: #9aa3b8; letter-spacing: .6px; white-space: nowrap; }
#sd-pick .rb .rt b { font-size: 20px; line-height: 23px; font-variant-numeric: tabular-nums; } #sd-pick .rb.hot .rt b { color: #ff5a4a; animation: sdblink .45s infinite alternate; }
#sd-pick .rb > i { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255,255,255,0.1); } #sd-pick .rb > i u { display: block; height: 100%; background: linear-gradient(90deg, #a8d08d, #f0b440); transform-origin: 0 50%; }
#sd-pick .rb.hot > i u { background: #ff3b3b; }
/* the showcase: see-through (the gun's drawn under it); drag to turn, pinch or the wheel to zoom; a gun either way, RESET and INSPECT along its foot */
#sd-pick .stg { cursor: grab; } #sd-pick .stg.drag { cursor: grabbing; }
#sd-pick .stg .hint { position: absolute; left: 0; right: 0; top: 2px; text-align: center; font-size: 9.5px; line-height: 14px; letter-spacing: .8px; color: rgba(214,220,255,0.6); white-space: nowrap; pointer-events: none; transition: opacity .35s; } #sd-pick .stg.used .hint { opacity: 0; }
#sd-pick .stg .tl { position: absolute; left: 0; right: var(--tr, 0px); bottom: 0; height: 44px; display: flex; align-items: center; justify-content: center; gap: 8px; pointer-events: none; }
#sd-pick .stg button { pointer-events: auto; height: 40px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.22); background: rgba(14,11,34,0.72); color: #fff; font: 900 11px "Arial Black", Arial, sans-serif; letter-spacing: .5px; padding: 0 14px; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; white-space: nowrap; transition: background .15s, color .15s, transform .1s; }
#sd-pick .stg .nav { position: absolute; bottom: 2px; width: 50px; padding: 0; font-size: 18px; } #sd-pick .stg .nav.l { left: 0; } #sd-pick .stg .nav.r { right: 0; }
#sd-pick .stg .rs[hidden] { display: none; } #sd-pick.insp .stg .ins { background: #f0b440; border-color: #f0b440; color: #1a1020; } #sd-pick .stg button:active { transform: scale(0.94); }
/* the gun: what it is, its name, a line about it, its numbers (the same scale for every gun; the green mark: the one you've got in that slot) */
#sd-pick .inf { padding: 9px 12px 10px; display: flex; flex-direction: column; gap: 6px; } #sd-pick .inf.sw > * { animation: shsw .2s ease-out both; }
@keyframes shsw { from { opacity: 0; transform: translateX(calc(var(--d, 0) * 12px)); } }
#sd-pick .inf .tg, #sd-pick .inf .tr { display: flex; align-items: center; gap: 5px; height: 17px; overflow: hidden; }
#sd-pick .inf .tg span, #sd-pick .inf .tr span { flex: none; font-size: 9px; line-height: 17px; padding: 0 7px; border-radius: 8px; letter-spacing: .6px; background: rgba(255,255,255,0.1); color: #dfe3f0; white-space: nowrap; }
#sd-pick .inf .tg .ty { background: #f0b440; color: #1a1020; } #sd-pick .inf .tg .fr { background: rgba(168,208,141,0.18); color: #b9e09f; } #sd-pick .inf .tg .own { background: #a8d08d; color: #10200c; }
#sd-pick .inf .tg .vs { background: none; padding: 0 2px; color: #b9e09f; } #sd-pick .inf .tg .vs i { display: inline-block; width: 3px; height: 11px; margin-right: 4px; border-radius: 2px; background: #a8d08d; vertical-align: -1px; }
#sd-pick .inf .tg [hidden], #sd-pick .inf .tr [hidden] { display: none; }
#sd-pick .inf h2 { margin: 0; font-size: 21px; line-height: 1.2; white-space: nowrap; letter-spacing: .3px; } #sd-pick .inf .ln { margin: 0; font: 700 11.5px/15px Arial, sans-serif; color: #c3cad6; }
#sd-pick .st { display: grid; grid-template-columns: max-content minmax(0, 1fr) max-content; gap: 5px 9px; align-items: center; }
#sd-pick .st > span { font-size: 9px; letter-spacing: .6px; color: #9aa3b8; white-space: nowrap; }
#sd-pick .st > s { position: relative; display: block; height: 7px; border-radius: 4px; background: rgba(255,255,255,0.1); text-decoration: none; }
#sd-pick .st > s > u { position: absolute; inset: 0; border-radius: 4px; background: linear-gradient(90deg, #d99a2b, #f0b440 70%, #ffd27a); transform-origin: 0 50%; transform: scaleX(var(--v, 0)); transition: transform .3s cubic-bezier(.2,.8,.2,1); }
#sd-pick .st > s > i { position: absolute; top: -3px; bottom: -3px; left: calc(var(--m, 0) * 100%); width: 3px; margin-left: -1.5px; border-radius: 2px; background: #a8d08d; box-shadow: 0 0 0 1px rgba(10,8,26,0.85); transition: left .3s cubic-bezier(.2,.8,.2,1); } #sd-pick .st > s > i[hidden] { display: none; }
#sd-pick .st > em { font-style: normal; font-size: 11px; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; } #sd-pick .st > em small { font-size: 9px; color: #9aa3b8; }
#sd-pick .st > em.up { color: #b9e09f; } #sd-pick .st > em.dn { color: #ff9d8f; }
/* the bottom: the types, that type's guns (yours ticked, the one you're looking at gold), CLOSE and EQUIP */
#sd-pick .dk { display: flex; flex-direction: column; gap: 8px; }
#sd-pick .tabs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; padding: 3px; margin: 0; }      /* (not the menus' tabs: no gap under) */
#sd-pick .tab { position: relative; min-height: 40px; padding: 2px; border: 0; border-radius: 12px; background: none; color: #c3cad6; font: 900 9.5px/1.15 "Arial Black", Arial, sans-serif; letter-spacing: .3px; cursor: pointer; overflow-wrap: anywhere; transition: background .15s, color .15s; }
#sd-pick .tab.on { background: #f0b440; color: #1a1020; } #sd-pick .tab.has::after { content: ''; position: absolute; top: 4px; right: 4px; width: 6px; height: 6px; border-radius: 50%; background: #a8d08d; box-shadow: 0 0 0 1.5px rgba(10,8,26,0.9); }
#sd-pick .strip { display: flex; justify-content: center; gap: 6px; }
#sd-pick .card { position: relative; flex: 0 0 calc((100% - 12px) / 3); box-sizing: border-box; display: flex; flex-direction: column; align-items: stretch; gap: 3px; padding: 6px 6px 7px; min-width: 0; border-radius: 14px; border: 2px solid rgba(255,255,255,0.12); background: rgba(12,10,30,0.76); color: #fff; font: inherit; text-align: center; cursor: pointer; transition: border-color .15s, background .15s, transform .1s; animation: shcd .2s ease-out both; animation-delay: calc(var(--i, 0) * 35ms); }
@keyframes shcd { from { opacity: 0; transform: translateY(8px); } }
#sd-pick .card[hidden] { display: none; } #sd-pick .card canvas { display: block; width: 100%; height: auto; aspect-ratio: 300 / 110; object-fit: contain; } #sd-pick .card .ty { display: none; }
#sd-pick .card .nm { display: flex; align-items: center; justify-content: center; min-height: 22px; font-size: 9.5px; line-height: 11px; overflow-wrap: anywhere; color: #e8e8f0; }
#sd-pick .card.sel { border-color: #f0b440; background: linear-gradient(180deg, rgba(240,180,64,0.24), rgba(12,10,30,0.82)); } #sd-pick .card:active { transform: scale(0.96); } #sd-pick .card.no { filter: grayscale(0.85) brightness(0.7); }
#sd-pick .card .tick { position: absolute; right: 5px; top: 4px; width: 17px; height: 17px; border-radius: 50%; background: #a8d08d; color: #10200c; display: none; align-items: center; justify-content: center; } #sd-pick .card .tick svg { width: 12px; height: 12px; } #sd-pick .card.cur .tick { display: flex; }
#sd-pick .acts { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 8px; }
#sd-pick .acts button { height: 50px; border-radius: 16px; border: 0; color: #fff; font: 900 15px "Arial Black", Arial, sans-serif; letter-spacing: .6px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 10px; white-space: nowrap; transition: background .15s, transform .1s; }
#sd-pick .acts .x { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.22); } #sd-pick .acts .x:active { transform: scale(0.97); }
#sd-pick .acts .eq { background: linear-gradient(#4cb050, #2e7d32); box-shadow: 0 4px 0 #1b4d1f, 0 8px 18px rgba(0,0,0,0.35); } #sd-pick .acts .eq:active { transform: translateY(2px); box-shadow: 0 2px 0 #1b4d1f; }
#sd-pick .acts .eq.done { background: rgba(168,208,141,0.14); color: #b9e09f; box-shadow: none; border: 2px solid rgba(168,208,141,0.6); cursor: default; transform: none; }
#sd-pick .acts .eq.wait { opacity: 0.7; cursor: progress; } #sd-pick .acts .eq.no { background: #4a4a54; color: #d0d0da; box-shadow: none; cursor: not-allowed; }
#sd-pick .acts .eq.go { animation: sheq .3s ease-out; } @keyframes sheq { 40% { transform: scale(1.05); filter: brightness(1.35); } }
/* INSPECT: just the gun (and the round's clock, BACK and EQUIP) */
#sd-pick.insp .inf, #sd-pick.insp .tabs, #sd-pick.insp .strip { display: none; }
/* shorter screens: no line about the gun, the numbers in two columns; then no traits, smaller cards and buttons */
#sd-pick.cmp .inf { gap: 5px; padding: 8px 10px 9px; } #sd-pick.cmp .inf .ln { display: none; } #sd-pick.cmp .st { grid-template-columns: max-content minmax(0, 1fr) max-content max-content minmax(0, 1fr) max-content; gap: 6px 7px; } #sd-pick.cmp .st > em { font-size: 10px; }
#sd-pick.tiny .inf .tr { display: none; } #sd-pick.tiny .tab { min-height: 34px; } #sd-pick.tiny .card { padding: 4px 5px 5px; gap: 2px; } #sd-pick.tiny .card canvas { aspect-ratio: 300 / 84; } #sd-pick.tiny .card .nm { min-height: 20px; font-size: 9px; line-height: 10px; } #sd-pick.tiny .acts button { height: 44px; font-size: 14px; }
/* a tablet or a computer: more room, bigger words */
#sd-pick.big .rb .r1 { font-size: 15px; line-height: 19px; } #sd-pick.big .rb .ob { font-size: 11px; line-height: 14px; } #sd-pick.big .rb .rt b { font-size: 24px; line-height: 27px; } #sd-pick.big .stg .hint { font-size: 10.5px; }
#sd-pick.big .inf { padding: 12px 16px 14px; gap: 8px; } #sd-pick.big .inf .ln { font-size: 13px; line-height: 17px; } #sd-pick.big .inf .tg span, #sd-pick.big .inf .tr span { font-size: 10px; } #sd-pick.big .st > span { font-size: 10.5px; } #sd-pick.big .st > em { font-size: 13px; } #sd-pick.big .st > s { height: 9px; } #sd-pick.big .st { gap: 7px 10px; }
#sd-pick.big .tab { min-height: 44px; font-size: 10.5px; } #sd-pick.big .card .nm { min-height: 26px; font-size: 11px; line-height: 13px; } #sd-pick.big .acts button { height: 56px; font-size: 17px; } #sd-pick.big .stg button { height: 46px; border-radius: 23px; font-size: 12.5px; padding: 0 18px; } #sd-pick.big .stg .nav { width: 58px; font-size: 20px; } #sd-pick.big .stg .tl { height: 50px; }
/* PICKING TEAMS: over everything (bar PAUSE) until you're stood at your team's spot */
#sd-teams { position: fixed; inset: 0; z-index: 62; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; box-sizing: border-box; text-align: center; color: #fff; font-family: "Arial Black", Arial, sans-serif; background: radial-gradient(circle at 50% 40%, #3a1458, #0a0818 75%); }
#sd-teams.on { display: flex; } body.sd-teams #menu-btn { z-index: 63; } #sd-teams .tb { font-size: 60px; animation: sdteams .6s ease-in-out infinite alternate; } #sd-teams small { font-size: 12px; color: #c3cad6; letter-spacing: 2px; }
#sd-teams h1 { margin: 0; font-size: clamp(26px, 8vw, 42px); color: #f0b440; } #sd-teams .vs { display: flex; gap: 12px; align-items: center; font-size: 15px; } #sd-teams .R { color: #ff5a3d; } #sd-teams .B { color: #3da5ff; } #sd-teams i { font-style: normal; color: #c3cad6; font-size: 12px; } #sd-teams p { margin: 0; font-size: 12px; color: #c3cad6; }
@keyframes sdteams { to { transform: scale(1.12) rotate(-8deg); } }
@media (max-width: 375px) and (max-aspect-ratio: 1/1) { #sd-ui { --F: 78px; --S: 52px; --R: 76px; } }      /* (a narrow upright phone, 360 wide: the SHOP button sat on the stick) */
@media (max-width: 340px) and (max-aspect-ratio: 1/1) { #sd-ui { --F: 72px; --S: 48px; --R: 70px; } #sd-top .tm { padding: 0 6px; min-width: 40px; } #sd-top .mid small .bs { display: none; } }      /* (the 320-wide iPhone SE: RELOAD clear of EMOTE; the score bar's blue score was cut off, so no "· SHOP" (the button's showing)) */
@media (max-height: 520px) and (min-aspect-ratio: 1/1) { #sd-ui { --F: 74px; --S: 50px; --R: 70px; } #sd-top .tm { font-size: 14px; } }
#sd-board { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 58; display: none; width: min(640px, calc(100vw - 16px)); max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); overflow: hidden; box-sizing: border-box; padding: 8px 10px 10px; border-radius: 18px; background: rgba(8,10,22,0.93); border: 3px solid #fff; color: #fff; font-family: "Arial Black", Arial, sans-serif; pointer-events: none; box-shadow: 0 10px 40px rgba(0,0,0,0.6); }
#sd-board.on { display: block; animation: sdbin .15s ease-out; } @keyframes sdbin { from { opacity: 0; transform: translate(-50%, -50%) scale(1.04); } } #sd-board .hd { display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 22px; } #sd-board .hd .R { color: #ff8a70; } #sd-board .hd .B { color: #7cc4ff; } #sd-board .hd small { font-size: 10px; color: #c3cad6; display: block; text-align: center; }
#sd-board .hist { display: flex; justify-content: center; gap: 3px; margin: 4px 0 6px; flex-wrap: wrap; } #sd-board .hist i { font-style: normal; font-size: 11px; width: 20px; height: 20px; border-radius: 5px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; } #sd-board .hist i.R { background: #ff5a3d; } #sd-board .hist i.B { background: #3da5ff; } #sd-board .hist i.n { background: transparent; opacity: 0.35; }
#sd-board table { width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed; margin-top: 4px; } #sd-board th { font-size: 9px; color: #c3cad6; font-weight: 900; padding: 2px 0; text-align: center; } #sd-board th:first-child { text-align: left; padding-left: 4px; }
#sd-board td { padding: 2px 0; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-top: 1px solid rgba(255,255,255,0.08); } #sd-board td.n { text-align: left; padding-left: 4px; } #sd-board td.n img { width: 18px; height: 18px; border-radius: 50%; vertical-align: middle; margin-right: 4px; object-fit: cover; background: #222; }
#sd-board tr.R td.n { color: #ffb0a0; } #sd-board tr.B td.n { color: #a8d8ff; } #sd-board tr.me td { background: rgba(240,180,64,0.16); } #sd-board tr.dead td { opacity: 0.5; } #sd-board .bt { font-size: 8px; background: #555; border-radius: 4px; padding: 0 3px; margin-left: 3px; vertical-align: middle; color: #fff; }
body.sd-picking #sd-top, body.sd-picking #sd-ui, body.sd-picking #sd-feed, body.sd-picking .hud-top, body.sd-picking #sd-cross, body.sd-over #sd-top, body.sd-over #sd-ui, body.sd-over #sd-feed, body.sd-over #sd-cross, body.sd-over #sd-prog, body.sd-over #sd-pop, body.sd-over #sd-multi, body.sd-over #sd-count, body.sd-over #sd-splash, body.sd-over #sd-dir, body.sd-over #sd-vig, body.sd-over #sd-dead, body.sd-over #sd-scope, body.sd-over #sd-pick, body.sd-over #sd-board, body.snd.gameover #over { display: none !important; }
#sd-end { position: fixed; left: 50%; top: max(64px, calc(env(safe-area-inset-top) + 58px)); transform: translateX(-50%); z-index: 46; display: none; flex-direction: column; gap: 6px; width: min(640px, calc(100vw - 16px)); max-height: calc(100% - max(64px, calc(env(safe-area-inset-top) + 58px)) - max(10px, env(safe-area-inset-bottom))); box-sizing: border-box; padding: 8px 10px 10px; border-radius: 18px; background: rgba(8,10,22,0.95); border: 3px solid #f0b440; color: #fff; font-family: "Arial Black", Arial, sans-serif; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.6); }
body.sd-over.flat #sd-end { display: flex; animation: sdein .3s ease-out; } @keyframes sdein { from { opacity: 0; transform: translateX(-50%) scale(0.96); } }      /* (grows in from smaller: never past the screen edge) */ body.sd-over.sd-again #sd-end { display: none; }
#sd-end .hd { text-align: center; } #sd-end .hd small { display: block; font-size: 10px; color: #c3cad6; letter-spacing: 1px; } #sd-end .hd h2 { margin: 0; font-size: clamp(20px, 6.4vw, 30px); line-height: 1.1; } #sd-end .hd .sc { font-size: 22px; }
#sd-end .bd { overflow-y: auto; min-height: 0; flex: 0 1 auto; overscroll-behavior: contain; } #sd-end .bd .tt { font-size: 15px; padding: 4px 8px; margin-top: 6px; border-radius: 8px; text-align: left; display: flex; justify-content: space-between; } #sd-end .bd .tt.R { background: rgba(255,90,61,0.3); } #sd-end .bd .tt.B { background: rgba(61,165,255,0.3); }
#sd-end table { width: 100%; border-collapse: collapse; font-size: 15px; table-layout: fixed; } #sd-end .x { display: none; } #sd-end.more .x { display: table-cell; } #sd-end td.k { color: #f0b440; } #sd-end table.R { border-left: 4px solid #ff5a3d; } #sd-end table.B { border-left: 4px solid #3da5ff; } #sd-end th { font-size: 9px; color: #c3cad6; padding: 1px 0; text-align: center; } #sd-end th:first-child { text-align: left; padding-left: 4px; }
#sd-end td { padding: 3px 0; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-top: 1px solid rgba(255,255,255,0.08); } #sd-end td.n { text-align: left; padding-left: 4px; } #sd-end td.n img { width: 16px; height: 16px; border-radius: 50%; vertical-align: middle; margin-right: 4px; object-fit: cover; background: #222; }
#sd-end tr.R td.n { color: #ffb0a0; } #sd-end tr.B td.n { color: #a8d8ff; } #sd-end tr.me td { background: rgba(240,180,64,0.16); } #sd-end .bt { font-size: 8px; background: #555; border-radius: 4px; padding: 0 3px; margin-left: 3px; vertical-align: middle; }
#sd-end .you { font-size: 11px; text-align: center; color: #f0b440; } #sd-end .aw { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; font-size: 10px; } #sd-end .aw span { background: rgba(255,255,255,0.1); border-radius: 8px; padding: 2px 6px; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
#sd-end .bts { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; } #sd-end .bts button { font: 900 clamp(13px, 3.8vw, 18px) "Arial Black", Arial, sans-serif; padding: 10px 16px; border-radius: 16px; border: 4px solid #111; background: #a8d08d; color: #111; box-shadow: 0 5px 0 rgba(0,0,0,0.4); cursor: pointer; max-width: 100%; }
#sd-end .bts button.leave { background: #f0b440; } #sd-end .bts button.more { background: #455a64; color: #fff; border-color: #fff; font-size: 12px; padding: 8px 10px; } #sd-end .wait { font-size: 11px; color: #c3cad6; text-align: center; }
/* the round's end and the death recap are screens: on a tablet or computer, the whole card in the middle, always inside the screen (smaller when it's short) */
#sd-splash p.nx { color: #f0b440; font-size: 14px; letter-spacing: 1px; margin-top: 6px; } #sd-splash p.nx b { font-size: 1.5em; }
@media (min-aspect-ratio: 1/1), (min-width: 701px) { #sd-splash.scr { top: 50%; transform: translate(-50%, -50%); max-height: calc(100vh - 20px); max-height: calc(100dvh - 20px); overflow-y: auto; z-index: 57; } }
@media (min-width: 701px) and (min-height: 600px) { #sd-splash { max-height: calc(100dvh - 110px); } }      /* (the round's start: under the shop now, its round, side and job in the shop's own top bar) */
@media (max-height: 600px) and (min-aspect-ratio: 1/1) { #sd-splash.scr > div { padding: 6px 12px; border-width: 3px; } #sd-splash.scr h1 { font-size: 24px; } #sd-splash.scr p { margin: 2px 0; font-size: 12px; } #sd-splash.scr .sc { font-size: 24px; } #sd-splash.scr .imgs img { width: 36px; height: 36px; margin: 2px; } #sd-splash.scr .mvp { margin: 3px auto 0; padding: 3px 8px; } #sd-splash.scr .mvp img { width: 32px; height: 32px; } }
/* behind any screen: a dark retro tint over the world (a vignette and faint scanlines); PAUSE is over every screen */
#sd-tint { position: fixed; inset: 0; z-index: 37; pointer-events: none; display: none; background: repeating-linear-gradient(rgba(0,0,0,0) 0 2px, rgba(0,0,0,0.16) 2px 3px), radial-gradient(ellipse at center, rgba(24,10,48,0.22) 35%, rgba(0,0,0,0.72) 100%); }
body.sd-menu #sd-tint { display: block; animation: sdtint .25s ease-out; } @keyframes sdtint { from { opacity: 0; } } body.paused #sd-board, body.paused #sd-splash.scr { display: none !important; }
#sd-board .tt { font-size: 11px; padding: 3px 4px; margin-top: 4px; border-radius: 8px; text-align: left; }
#sd-board.big td { padding: 1px 0; } #sd-board.big .hist { margin: 2px 0 3px; } #sd-end .sh { display: none; }
/* (a room of more than fourteen on an upright phone: the held scoreboard right under the corner's buttons, its rows closer:
   centred, twenty rows ran down over SPRINT, AIM and CROUCH) */
@media (max-aspect-ratio: 1/1) { #sd-board.big { top: calc(max(8px, env(safe-area-inset-top)) + 60px); transform: translateX(-50%); } #sd-board.big.on { animation-name: sdbin2; } #sd-board.big td.n img { width: 15px; height: 15px; } }
@keyframes sdbin2 { from { opacity: 0; transform: translateX(-50%) scale(1.04); } } @media (max-width: 520px), (min-aspect-ratio: 1/1) and (max-height: 600px) { #sd-end.more th .lg { display: none; } #sd-end.more th .sh { display: inline; } }
/* a phone on its side, a room of twenty: the scoreboard's two teams side by side, under the corner's buttons and clear of the
   controls down the sides (one team under the other went off the bottom); the end screen's teams side by side too */
@media (min-aspect-ratio: 1/1) and (max-height: 600px) {
  #sd-board { top: calc(max(8px, env(safe-area-inset-top)) + 58px); left: auto; right: max(150px, calc(50vw - 300px)); transform: none; width: min(600px, calc(100vw - 330px)); max-height: calc(100dvh - 68px - max(6px, env(safe-area-inset-bottom))); padding: 6px 8px 8px; }
  @keyframes sdbin { from { opacity: 0; transform: scale(1.04); } }
  #sd-board .hd { font-size: 16px; } #sd-board .hd small { font-size: 9px; } #sd-board .hist { display: none; } #sd-board .tt { margin-top: 2px; padding: 2px 4px; font-size: 10px; } #sd-board th { padding: 1px 0; }      /* (the rounds so far: on the end screen; here the board ends above the gun buttons) */
  #sd-board .tms, #sd-end .tms { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8px; align-items: start; } #sd-board td, #sd-board.big td { padding: 0; font-size: 10.5px; line-height: 15px; } #sd-board td.n img { width: 13px; height: 13px; } #sd-board .tms th:first-child { width: 60% !important; }
  #sd-end table { font-size: 13px; } #sd-end td { padding: 2px 0; } #sd-end .bd .tt { font-size: 13px; padding: 2px 8px; } #sd-end .hd h2 { font-size: 22px; }
  #sd-end .bts button { font-size: 14px; padding: 7px 12px; border-width: 3px; } }
body.sd-over .hud-top, body.sd-over #sd-note, body.sd-over #sd-left { display: none !important; }      /* (the round's ATTACKING / PLANT AT A box, out from under the end screen) */ #sd-board .tt.R { background: rgba(255,90,61,0.3); } #sd-board .tt.B { background: rgba(61,165,255,0.3); }
`;

export const UI = {
  buildUI() {
    const st = document.createElement('style'); st.id = 'sd-style'; st.textContent = CSS; document.head.appendChild(st); this.style = st;
    const ui = document.createElement('div'); ui.id = 'sd-ui';
    ui.innerHTML = `<div id="sd-ammo" role="button" aria-label="Swap guns"><span class="ic">\uE03C</span><div><div class="num"><b>0</b><em>/ 0</em></div><small>GUN</small></div><span class="sl"><span class="p">\uE06B</span><span class="s">\uE03C</span></span><u></u></div>
<div class="row"><button class="swap" hidden aria-label="Swap guns"><b>\uE006</b>SWAP<i>Q</i></button><button class="aim" hidden aria-label="Aim"><b>\uE06A</b>AIM<i>RMB</i></button><button class="act" hidden aria-label="Plant, defuse or take"><b>\uE026</b><span class="al">PLANT</span><i>E</i></button></div>
<div class="row"><button class="reload" aria-label="Reload"><b>\uE006</b>RELOAD<i>R</i></button><button class="guns" hidden aria-label="Shop"><b>\uE00C</b>SHOP<i>B</i></button><button class="view" hidden aria-label="Change view"><b>\uE070</b>VIEW<i>X</i></button><button class="watch" hidden aria-label="Watch"><b>\uE07E</b>WATCH<i>V</i></button><button class="fire" aria-label="Fire"><b>\uE062</b>FIRE<i>F</i></button></div>`;
    document.body.appendChild(ui); this.ui = ui;
    const cr = document.createElement('button'); cr.id = 'btn-crouch'; cr.type = 'button'; cr.innerHTML = '<b>\uE079</b>CROUCH<i>C</i>'; cr.setAttribute('aria-label', 'Crouch'); ui.appendChild(cr); this.crouchEl = cr;
    cr.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.toggleCrouch(); }); document.body.classList.add('snd'); if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('sd-touch');
    const Q = (c) => ui.querySelector('.' + c); this.B = { aim: Q('aim'), swap: Q('swap'), act: Q('act'), reload: Q('reload'), fire: Q('fire'), watch: Q('watch'), guns: Q('guns'), view: Q('view') }; this.B.scope = this.B.aim; this.ammoEl = ui.querySelector('#sd-ammo');
    const tap = (el, f) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); f(e); });
    tap(this.B.reload, () => this.doReload()); tap(this.B.aim, () => this.toggleAds()); tap(this.B.swap, () => this.swapGun()); tap(this.B.watch, () => this.doWatch()); tap(this.B.view, () => this.toggleView()); tap(this.B.guns, (e) => { if (tapAt(e, performance.now()) - (this.shopShut || -1e9) > 450) this.openPicker(); });
    // the ammo box: a tap flicks the fire mode, held it's the inspect
    let am = 0; this.ammoEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); am = performance.now(); clearTimeout(this.amT); this.amT = setTimeout(() => { am = 0; this.cycleMode(); }, 450); });
    const amUp = (e) => { e.stopPropagation(); clearTimeout(this.amT); if (am && performance.now() - am < 450) { if (this.my.slots[this.my.cur === 'P' ? 'S' : 'P']) this.swapGun(); else this.cycleMode(); } am = 0; }; this.ammoEl.addEventListener('pointerup', amUp); this.ammoEl.addEventListener('pointercancel', () => { clearTimeout(this.amT); am = 0; });
    // FIRE: held for an automatic; drag on it to aim at the same time (one thumb does both)
    const fb = this.B.fire; let fid = null, fx = 0, fy = 0;
    fb.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); fid = e.pointerId; fx = e.clientX; fy = e.clientY; try { fb.setPointerCapture(e.pointerId); } catch (er) {} this.my.firing = true; fb.classList.add('on'); this.fire(); });
    fb.addEventListener('pointermove', (e) => { if (e.pointerId !== fid) return; const dx = e.clientX - fx, dy = e.clientY - fy; fx = e.clientX; fy = e.clientY; const P = this.g.player; if (!P.flatMode) return; const k = 0.0055 * (this.zoomNow || 1); P.flatYaw -= dx * k; P.flatPitch = Math.max(-1.35, Math.min(1.35, P.flatPitch - dy * k)); });
    const fup = (e) => { if (e.pointerId !== fid) return; fid = null; this.my.firing = false; fb.classList.remove('on'); }; fb.addEventListener('pointerup', fup); fb.addEventListener('pointercancel', fup);
    // PLANT / DEFUSE: held down (TAKE a gun off the floor: a tap)
    const ab = this.B.act; ab.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); try { ab.setPointerCapture(e.pointerId); } catch (er) {} this.actHeld = true; this.startAct(); });
    const aup = () => { this.actHeld = false; this.endAct(); }; ab.addEventListener('pointerup', aup); ab.addEventListener('pointercancel', aup);
    const el = (id) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
    // PICKING TEAMS: up from the start until the first round puts you at your team's spot (so you're never seen standing
    // about somewhere else first); in a headset, a dark room round your head with the card in it
    this.teamsEl = el('sd-teams'); const W = this.coverWords(); this.teamsEl.innerHTML = `<div class="tb">${W.ico}</div><small>${esc(W.name)}</small><h1>${W.h}</h1><div class="vs">${W.vs}</div><p>${this.host ? W.p : 'Waiting for the host'}</p>`;
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#1a0c30'; rr(c, 4, 4, 504, 248, 28); c.fill(); c.lineWidth = 6; c.strokeStyle = '#f0b440'; rr(c, 4, 4, 504, 248, 28); c.stroke();
      txt(c, `${W.ico} ${W.name}`, 256, 64, 26, '#c3cad6'); txt(c, W.h, 256, 130, 50, '#f0b440'); txt(c, W.vr, 256, 196, 24, '#fff');
      const tx = new THREE.CanvasTexture(cv), dark = document.createElement('canvas'); dark.width = dark.height = 4; const dc = dark.getContext('2d'); dc.fillStyle = '#0a0818'; dc.fillRect(0, 0, 4, 4); tx.colorSpace = THREE.SRGBColorSpace;
      const room = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dark), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })), card = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false }));
      room.renderOrder = 998; card.renderOrder = 999; card.position.set(0, 0, -1.2); this.coverVR = new THREE.Group(); this.coverVR.add(room, card); this.coverVR.traverse(o => { o.frustumCulled = false; }); this.coverVR.visible = false; this.g.camera.add(this.coverVR); }
    this.covering = true; this.coverTick(this.g.renderer.xr.isPresenting);
    this.topEl = el('sd-top'); this.crossEl = el('sd-cross'); this.crossEl.innerHTML = '<i class="t u"></i><i class="t d"></i><i class="t l"></i><i class="t r"></i><i class="dot"></i><i class="nf">\uE05B TEAM-MATE</i>'; this.hmEl = el('sd-hm'); this.hmEl.innerHTML = '<i></i><i></i><i></i><i></i>';
    this.dirEl = el('sd-dir'); this.vigEl = el('sd-vig'); this.flashEl = el('sd-flash'); this.deadEl = el('sd-dead'); this.progEl = el('sd-prog'); this.progEl.innerHTML = '<div class="ring"><b>\uE026</b></div><span>PLANTING</span>';
    this.popEl = el('sd-pop'); this.multiEl = el('sd-multi'); this.countEl = el('sd-count'); this.feedEl = el('sd-feed'); this.leftEl = el('sd-left'); this.noteEl = document.createElement('div'); this.noteEl.id = 'sd-note'; this.leftEl.append(this.noteEl); this.hpEl = el('sd-hp'); this.hpEl.innerHTML = '<span>\uE028 <b>150</b></span><s><u></u></s>'; this.splashEl = el('sd-splash'); this.tintEl = el('sd-tint'); this.scopeEl = el('sd-scope'); this.scopeEl.innerHTML = '<i class="rg"></i><i class="h"></i><i class="v"></i>' + [-3, -2, -1, 1, 2, 3].map(k => `<i class="tk" style="transform:translate(${k * 7}vmin,0)"><b style="left:-1px;top:-6px;width:2px;height:12px"></b></i><i class="tk" style="transform:translate(0,${k * 7}vmin)"><b style="left:-6px;top:-1px;width:12px;height:2px"></b></i>`).join('') + '<i class="md"></i><i class="dt"></i><i class="rd">ZOOM ×3.6</i>'; this.adotEl = el('sd-adot'); this.marksEl = el('sd-marks'); this.pickEl = el('sd-pick'); for (const k of ['pointerdown', 'pointermove']) this.pickEl.addEventListener(k, () => { this.shopTouch = this.clock; }, { passive: true });      /* (snd.js botsCome) */ this.boardEl = el('sd-board'); this.endEl = el('sd-end');
    // (the shop, the scoreboard and the round's splash being up is mirrored onto the body as sd-pick-on / sd-board-on /
    // sd-splash-on, for the rules that move other things out of their way. Those rules were body:has(#sd-pick.on): with
    // a :has() on the body, every class or text change anywhere on the page (the HUD's numbers, every frame) made the
    // browser restyle the whole page, three or four times a frame: most of S&D's lag on a phone (2.31.x, tests/sndperf))
    this.onObs = new MutationObserver(() => { for (const [e, k] of [[this.pickEl, 'sd-pick-on'], [this.boardEl, 'sd-board-on'], [this.splashEl, 'sd-splash-on']]) { const on = !!e && e.classList.contains('on'); if (document.body.classList.contains(k) !== on) document.body.classList.toggle(k, on); } });
    for (const e of [this.pickEl, this.boardEl, this.splashEl]) this.onObs.observe(e, { attributes: true, attributeFilter: ['class'] });
    ['pointerdown', 'touchstart', 'mousedown', 'wheel'].forEach(k => this.pickEl.addEventListener(k, (e) => e.stopPropagation()));
    // the score bar: held, the scoreboard
    this.topEl.addEventListener('pointerdown', (e) => { if (!e.target.closest || !e.target.closest('.bar')) return; e.stopPropagation(); e.preventDefault(); try { this.topEl.setPointerCapture(e.pointerId); } catch (er) {} this.showBoard(true); });
    const tup = () => { if (!this.boardPinned) this.showBoard(false); }; this.topEl.addEventListener('pointerup', tup); this.topEl.addEventListener('pointercancel', tup);
    // a computer: the mouse fires (held for an automatic, drag to aim), the right button aims (held), the wheel swaps; keys below
    const cv = this.g.renderer.domElement;
    this.onMouse = (e) => { if (e.pointerType !== 'mouse' || !this.g.player.flatMode) return; if (e.button === 0) { this.mouseAt = performance.now(); this.my.firing = true; this.fire(); } else if (e.button === 2) this.toggleAds(true); };
    this.onMouseUp = (e) => { if (e.pointerType === 'mouse' && e.button === 0) this.my.firing = false; if (e.pointerType === 'mouse' && e.button === 2) this.toggleAds(false); };
    this.onCtx = (e) => e.preventDefault(); this.onWheel = (e) => { if (this.pickOpen || !this.g.player.flatMode) return; if (performance.now() - (this.wheelT || 0) > 250) { this.wheelT = performance.now(); this.swapGun(); } };
    cv.addEventListener('pointerdown', this.onMouse); window.addEventListener('pointerup', this.onMouseUp); cv.addEventListener('contextmenu', this.onCtx); cv.addEventListener('wheel', this.onWheel, { passive: true });
    this.onKey = (e) => {
      if (/input|textarea/i.test(e.target.tagName) || this.panel.open) return; const k = e.code, down = e.type === 'keydown';
      if (k === 'KeyF' || k === 'Space') { if (down && !e.repeat) { this.my.firing = true; this.fire(); } else if (!down) this.my.firing = false; }
      else if (k === 'KeyR') { if (down && !e.repeat) this.doReload(); }
      else if (k === 'KeyE') { if (down && !e.repeat) { this.actHeld = true; this.startAct(); } else if (!down) { this.actHeld = false; this.endAct(); } }
      else if (k === 'KeyQ') { if (down && !e.repeat) this.swapGun(); }
      else if (k === 'KeyZ') { if (down && !e.repeat) this.toggleAds(); }
      else if (k === 'KeyX') { if (down && !e.repeat) { const me = this.mine(); if (me && !me.alive) this.toggleView(); else this.cycleMode(); } }
      else if (k === 'KeyT') { if (down && !e.repeat) this.inspect(); }
      else if (k === 'Tab') { if (!e.repeat) this.showBoard(down); }
      else if (k === 'KeyV') { if (down && !e.repeat) this.doWatch(); }
      else if (k === 'KeyB') { if (down && !e.repeat) { if (this.pickOpen) this.closePicker(); else this.openPicker(); } }
      else if (k === 'KeyC' || k === 'ControlLeft' || k === 'ControlRight') { if (down && !e.repeat) this.toggleCrouch(); }
      else if (this.pickOpen && (k === 'ArrowLeft' || k === 'ArrowRight')) { if (down) this.shopStep(k === 'ArrowLeft' ? -1 : 1); }
      else if (this.pickOpen && (k === 'Enter' || k === 'NumpadEnter')) { if (down && !e.repeat) this.shopEquip(); }
      else if (this.pickOpen && k === 'KeyI') { if (down && !e.repeat) this.shopInspect(!this.shopInsp); }
      else if (/^Digit[1-9]$/.test(k)) { if (!down || e.repeat) return; const n = +k.slice(5); if (this.pickOpen) { const G = SHOP_ORDER[n - 1]; if (G) { this.shopShow(G.id); this.pickGun(G.id); } } else if (n <= 2) this.switchTo(n === 1 ? 'P' : 'S'); }
      else return; e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('keydown', this.onKey, true); window.addEventListener('keyup', this.onKey, true);
    this.g.player.sprint = false;
    if (!this.gg) try { SHOP.warm(this.g.renderer); } catch (e) {}      // (the shop's showcase: its shaders built now, off the main thread where it can, so its first opening doesn't stutter)
  },
  coverWords() { return { ico: '\uE080', name: 'SEARCH & DESTROY', h: 'PICKING TEAMS…', vs: `<b class="R">${esc(TEAMS.R.short)}</b><i>VS</i><b class="B">${esc(TEAMS.B.short)}</b>`, vr: `${TEAMS.R.short}  VS  ${TEAMS.B.short}`, p: 'Dealing out the sides' }; },
  coverTick(xr) { const on = !!this.covering; if (this.teamsEl.classList.contains('on') !== (on && !xr)) { this.teamsEl.classList.toggle('on', on && !xr); document.body.classList.toggle('sd-teams', on && !xr); } this.coverVR.visible = on && xr; },
  coverOff() { this.covering = false; this.coverTick(false); },
  // who it's waiting for, and how long for at most (s: seconds from now), counted down
  coverSay(what, s) { this.coverWhat = what; this.coverEnd = s > 0 ? performance.now() + s * 1000 : 0; },
  coverCount() { if (!this.covering || !this.coverWhat || !this.teamsEl) return; const n = this.coverEnd ? Math.ceil((this.coverEnd - performance.now()) / 1000) : 0, t = this.coverWhat + (n > 0 ? ` · ${n}` : '…'); if (t !== this.coverTxt) { this.coverTxt = t; this.teamsEl.querySelector('p').textContent = t; } },
  disposeUI() { for (const c of CARD_ART.values()) c.remove();      // (the kept gun pictures come off this game's cards: one still on its card kept the whole game in memory)
   
    if (this.map) { this.map.dispose(); this.map = null; }
    for (const e of [this.teamsEl, this.leftEl, this.hpEl, this.ui, this.style, this.topEl, this.crossEl, this.dirEl, this.vigEl, this.flashEl, this.deadEl, this.progEl, this.popEl, this.multiEl, this.countEl, this.feedEl, this.splashEl, this.tintEl, this.scopeEl, this.adotEl, this.marksEl, this.pickEl, this.boardEl, this.endEl, this.crouchEl, this.hmEl]) e && e.remove();
    if (this.onObs) { this.onObs.disconnect(); this.onObs = null; } document.body.classList.remove('snd', 'sd-touch', 'sd-alive', 'sd-over', 'sd-again', 'sd-picking', 'sd-teams', 'sd-scoped', 'sd-team-R', 'sd-team-B', 'sd-menu', 'sd-pick-on', 'sd-board-on', 'sd-splash-on'); clearInterval(this.againT); window.removeEventListener('keydown', this.onKey, true); window.removeEventListener('keyup', this.onKey, true);
    const cv = this.g.renderer.domElement; cv.removeEventListener('pointerdown', this.onMouse); window.removeEventListener('pointerup', this.onMouseUp); cv.removeEventListener('contextmenu', this.onCtx); cv.removeEventListener('wheel', this.onWheel);
    clearInterval(this.pickTimer); clearTimeout(this.amT); clearTimeout(this.boardT); SHOP.close(); document.body.classList.remove('sd-shop3d'); removeEventListener('resize', this.onShopSize); if (window.visualViewport) visualViewport.removeEventListener('resize', this.onShopSize); if (this.coverVR) this.g.camera.remove(this.coverVR);
  },
  // a tap on the picture (main.js, from touch.js): on a phone, a shot at what you tapped (a mouse has already fired)
  tap(x, y) { if (performance.now() - (this.mouseAt || -1e9) < 800) return; if (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return; this.fire(x, y); },

  // ------------------------------------------------------------------ the shop (every round)
  // The whole screen (2.31.358 on): the gun big in the middle, in its own little studio (sndshop.js: drawn on the game's
  // canvas instead of the map while the shop's up, so it looks the same on every map), the round and its clock along the
  // top, the gun's name, what it is and its numbers under it, its type's guns and EQUIP at the bottom. Tap a type, a gun
  // (or the arrows, 1-9, the arrow keys), EQUIP: it's in your hands and the shop shuts (SHOP opens it again). Drag the
  // gun round, pinch or scroll to zoom, INSPECT for just the gun. Twelve seconds: nothing in it ever waits on anything.
  openPicker() {
    const me = this.mine(); if (!me || (this.phase !== 'buy' && this.phase !== 'wait')) return;
    if (this.g.renderer.xr.isPresenting || !this.g.player.flatMode) { if (!this.panel.open || !this.panel.cur.sdPick) this.panel.show(this.pickerScreen(), { canClose: true }); return; }
    if (this.pickOpen) { this.shopRefresh(); return; }      // (up already)
    this.only('shop'); const el = this.pickEl; this.pickOpen = true; this.g.player.menuLock = true; this.my.ads = false; document.body.classList.add('sd-picking');
    const TYPES = [...new Set(SHOP_ORDER.map(G => G.type))], touch = document.body.classList.contains('sd-touch');
    const card = (G) => `<button class="card" type="button" data-g="${G.id}" data-t="${esc(G.type)}"><span class="tick">${svg('check')}</span><canvas width="300" height="110"></canvas><span class="ty">${esc(G.type)}</span><span class="nm">${esc(G.name)}</span></button>`;
    el.innerHTML = `<div class="rb pn"><div class="rl"><div class="r1"><b class="rn"></b><span class="sd"></span><span class="sc"></span></div><div class="ob"></div></div><div class="rt"><small></small><b></b></div><i><u></u></i></div>
<div class="stg"><div class="hint">${touch ? 'DRAG TO TURN · PINCH TO ZOOM' : 'DRAG TO TURN · SCROLL TO ZOOM'}</div><div class="tl"><button class="nav l" type="button" aria-label="The gun before"></button><button class="rs" type="button" hidden> RESET</button><button class="ins" type="button" aria-pressed="false"> INSPECT</button><button class="nav r" type="button" aria-label="The next gun"></button></div></div>
<div class="inf pn"><div class="tg"><span class="ty"></span><span class="sl"></span><span class="fr"></span><span class="own" hidden></span><span class="vs" hidden><i></i>YOURS</span></div><h2></h2><p class="ln"></p><div class="st">${['DAMAGE', 'FIRE RATE', 'RANGE', 'MOBILITY', 'MAGAZINE'].map(n => `<span>${n}</span><s><u></u><i hidden></i></s><em></em>`).join('')}</div><div class="tr"></div></div>
<div class="dk"><div class="tabs pn">${TYPES.map(t => `<button class="tab" type="button" data-t="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div><div class="strip">${SHOP_ORDER.map(card).join('')}</div><div class="acts"><button class="x" type="button"> CLOSE</button><button class="eq" type="button">EQUIP</button></div></div><i class="sa"></i>`;
    el.className = 'on';
    // (each card's picture drawn once and its canvas put back in the new card every round: twelve new canvases, each
    // with its own drawing context, every time the shop opened was a freeze between rounds on a phone)
    el.querySelectorAll('.card canvas').forEach((c) => { const k = c.closest('.card').dataset.g + '|' + (myCamo(c.closest('.card').dataset.g) || ''); let a = CARD_ART.get(k);
      if (!a) { a = c; CARD_ART.set(k, a); const id = c.closest('.card').dataset.g, paint = () => drawGunArt(c.getContext('2d'), id, 6, 4, ART_W, ART_H); if (gunArtHere(id, ART_W, ART_H)) paint(); else artReady(id).then(paint); } else c.replaceWith(a); });      // (painted beforehand: gunsahead.js)
    // (a tap does its thing at once; never while a finger's turning or pinching the gun: a gesture never presses a button)
    const on = (sel, f) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); const sw = this.shopSwallow; if (sw && sw.b === b && performance.now() - sw.t < 400) { this.shopSwallow = null; return; } if (!this.stageHeld && this.pickOpen) f(b, e); }));
    on('.tab', (b) => this.shopTab(b.dataset.t)); on('.card', (b) => this.shopPick(b.dataset.g)); on('.nav.l', () => this.shopStep(-1)); on('.nav.r', () => this.shopStep(1));
    on('.ins', () => this.shopInspect(!this.shopInsp)); on('.rs', (b) => { SHOP.reset(); b.hidden = true; sfx('tap', null, 0.3); });
    on('.x', () => { if (this.shopInsp) this.shopInspect(false); else { sfx('tap', null, 0.3); this.my.picked = true; this.closePicker(); } }); on('.eq', (b, e) => this.shopEquip(e));
    this.shopStage(el.querySelector('.stg'));
    // the gun it opens on: where you were this round, else your primary, else the one you took last time, else the rifle
    const L = me.load || {}; let first = this.shopRound === this.round && GUN[this.detailG] ? this.detailG : L.P && GUN[L.P] ? L.P : null;
    if (!first) { try { const s = localStorage.getItem('rs_sd_gun'); if (s && GUN[s] && GUN[s].slot === 'P') first = s; } catch (e) {} }
    this.detailG = null; this.shopT = null; this.shopInsp = false; this.stageHeld = false; this.shopShort = false; SHOP.open(); this.shopShow(first || 'monstor', 0);
    // the clock: ENEMIES LIVE IN, and a bar running down (red for the last five seconds); it shuts when the round goes live
    const rb = el.querySelector('.rb'), bar = rb.querySelector('i u'), tm = rb.querySelector('.rt b'), lb = rb.querySelector('.rt small'), T = Math.max(1, this.endsAt - this.clock);
    clearInterval(this.pickTimer);
    this.shopTick = () => { if (!this.pickOpen) { clearInterval(this.pickTimer); return; }
      const left = this.endsAt - this.clock, wait = this.phase === 'wait', t1 = wait ? 'PICKING TEAMS' : this.goWait ? 'WAITING FOR ' + this.goWait.toUpperCase() : this.shopShort ? 'LIVE IN' : 'ENEMIES LIVE IN', t2 = wait ? '…' : fmt(left);
      if (lb.textContent !== t1) lb.textContent = t1; if (tm.textContent !== t2) tm.textContent = t2; bar.style.transform = `scaleX(${wait ? 1 : Math.max(0, Math.min(1, left / T)).toFixed(3)})`; rb.classList.toggle('hot', this.phase === 'buy' && left < 5.5);
      if (this.phase !== 'buy' && this.phase !== 'wait') this.closePicker(); };
    this.shopTick(); this.pickTimer = setInterval(this.shopTick, 120);
    // laid out now (the corner's buttons first: without the top-left box they're one row), and again whenever the screen changes
    try { window.__layoutHud && window.__layoutHud(); } catch (e) {} this.layoutShop(true);
    this.onShopSize = () => { this.shopLay = null; this.shopChk = 0; }; addEventListener('resize', this.onShopSize); if (window.visualViewport) visualViewport.addEventListener('resize', this.onShopSize);
    sfx('page_flip', null, 0.22);
  },
  // a type: its guns along the bottom, and (tapped) the first of them in the showcase (or the one of them you've got)
  shopTab(t, quiet) {
    const el = this.pickEl; if (!el || !t) return; const was = this.shopT; this.shopT = t;
    el.querySelectorAll('.tab').forEach(b => { const on = b.dataset.t === t; if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } });
    if (was !== t) { let i = 0; el.querySelectorAll('.card').forEach(c => { const on = c.dataset.t === t; c.hidden = !on; if (on) c.style.setProperty('--i', i++); }); }
    if (quiet) return; const me = this.mine(), L = (me && me.load) || {}, gs = SHOP_ORDER.filter(G => G.type === t), G = gs.find(g => L[g.slot] === g.id) || gs[0];
    sfx('tap', null, 0.3); if (G) this.shopShow(G.id, Math.sign(SHOP_ORDER.indexOf(G) - SHOP_ORDER.findIndex(g => g.id === this.detailG)));
  },
  shopPick(id) { if (id === this.detailG) return; sfx('tap', null, 0.3); this.shopShow(id, Math.sign(SHOP_ORDER.findIndex(g => g.id === id) - SHOP_ORDER.findIndex(g => g.id === this.detailG))); },
  shopStep(d) { const n = SHOP_ORDER.length, i = SHOP_ORDER.findIndex(g => g.id === this.detailG), G = SHOP_ORDER[((i < 0 ? 0 : i + d) % n + n) % n]; sfx('tap', null, 0.3); this.shopShow(G.id, d); },
  // a gun into the showcase (dir: the side it was browsed from, it swings in from there), its words and numbers, its tab
  shopShow(id, dir = 0) {
    const el = this.pickEl, G = GUN[id]; if (!this.pickOpen || !el || !G) return; this.shopRound = this.round;
    if (this.detailG === id) { this.shopRefresh(); return; } const first = !this.detailG; this.detailG = id;
    SHOP.show(id, dir); SHOP.accent(G.col); this.shopTab(G.type, true); el.querySelectorAll('.card').forEach(c => { const on = c.dataset.g === id; if (c.classList.contains('sel') !== on) c.classList.toggle('sel', on); });
    const inf = el.querySelector('.inf'), q = (c) => inf.querySelector(c), rs = el.querySelector('.stg .rs'); if (rs) rs.hidden = true;
    q('h2').textContent = `${G.icon} ${G.name}`; q('.ln').textContent = G.line || ''; q('.tg .ty').textContent = G.type; q('.tg .sl').textContent = G.slot === 'P' ? 'PRIMARY' : 'SIDEARM'; q('.tg .fr').textContent = G.cost ? money(G.cost) : 'FREE';
    const tr = q('.tr'); tr.innerHTML = gunTraits(G).map(t => `<span>${esc(t)}</span>`).join(''); this.fitChips(tr);
    inf.style.setProperty('--d', String(dir)); if (!first) { inf.classList.remove('sw'); void inf.offsetWidth; inf.classList.add('sw'); }
    this.shopRefresh();
  },
  // (the traits: as many as fit on their line, never one cut in half)
  fitChips(tr) { const k = [...tr.children]; for (const c of k) c.hidden = false; for (let i = k.length - 1; i > 0 && tr.scrollWidth > tr.clientWidth + 1; i--) k[i].hidden = true; },
  // INSPECT: just the gun, as big as the screen will take (the round's clock, BACK and EQUIP stay)
  shopInspect(on) {
    const el = this.pickEl; on = !!on; if (!this.pickOpen || !el || on === !!this.shopInsp) return; this.shopInsp = on; el.classList.toggle('insp', on);
    el.querySelector('.ins').setAttribute('aria-pressed', String(on)); el.querySelector('.acts .x').textContent = on ? ' BACK' : ' CLOSE'; sfx('tap', null, 0.3); this.layoutShop();
  },
  // EQUIP: the gun in your hands and the shop shut (taken or equipped: the whole shop shuts, SHOP opens it again). Once:
  // a second tap while the first is on its way to the host does nothing, and SHOP under your finger can't open it again
  // straight away (the two taps' own times: on a busy phone the second was handled late, after the 450ms, and opened it)
  shopEquip(e) {
    const id = this.detailG, G = GUN[id]; if (!this.pickOpen || !G || this.stageHeld) return;
    const me = this.mine(), L = (me && me.load) || {}, cur = L[G.slot] === G.id, now = performance.now(), b = this.pickEl.querySelector('.acts .eq');
    if (cur && this.my.cur === G.slot) return;      // (in your hands already: the button says so)
    if (!cur && this.eqBusy && this.eqBusy.id === id && now - this.eqBusy.t < 1500) return;
    if (!cur && G.cost > (this.cash[this.me] ?? 0) + this.refundFor(G.slot)) { sfx('sd_nocash', null, 0.8); return; }
    if (this.phase !== 'buy') { this.pickGun(id); return; }
    this.eqBusy = { id, t: now }; if (b) { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
    this.pickGun(id); this.my.picked = true; this.shopShut = tapAt(e, now); this.closePicker();
  },
  // the showcase's own fingers: one drags the gun round (and tips it), two pinch to zoom, a double tap is INSPECT; the
  // wheel zooms. Its buttons are its own (a press on one never starts a drag)
  shopStage(stg) {
    const P = new Map(); let pinch = 0, z0 = 1, moved = 0, t0 = 0, lastTap = 0;
    const pair = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, rs = () => { const b = stg.querySelector('.rs'); if (b && b.hidden) b.hidden = false; };
    stg.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); try { stg.setPointerCapture(e.pointerId); } catch (er) {}
      P.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.stageHeld = true; stg.classList.add('drag', 'used');
      if (P.size === 1) { SHOP.grab(); moved = 0; t0 = performance.now(); } else if (P.size === 2) { pinch = pair(); z0 = SHOP.zoomNow; moved = 99; } });
    stg.addEventListener('pointermove', (e) => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
      if (P.size >= 2) { if (pinch > 8) SHOP.zoomTo(z0 * pair() / pinch); } else { SHOP.drag(dx, dy); moved += Math.abs(dx) + Math.abs(dy); } if (moved > 6) rs(); });
    const up = (e) => { if (!P.delete(e.pointerId)) return; if (P.size === 1) { SHOP.grab(); return; } if (P.size) return;      // (one finger of a pinch up: the other turns it again)
      this.stageHeld = false; stg.classList.remove('drag'); SHOP.release(); const now = performance.now();
      // (a drag let go over a button: whatever click the browser makes of it doesn't press that button)
      if (moved >= 10) { const u = document.elementFromPoint(e.clientX, e.clientY), bt = u && u.closest && u.closest('#sd-pick button'); this.shopSwallow = bt ? { b: bt, t: now } : null; }
      if (moved < 10 && now - t0 < 350) { if (now - lastTap < 330) { lastTap = 0; this.shopInspect(!this.shopInsp); } else lastTap = now; } };
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stg.addEventListener(k, up);
    stg.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); SHOP.zoomBy(Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * 0.004)); stg.classList.add('used'); rs(); }, { passive: false });
  },
  // WHERE EVERYTHING GOES: inside the safe area (the notch, the home bar), clear of the corner's buttons (PAUSE, CHAT and
  // VOICE stay on top of the shop), everything else's height its own, the gun's box whatever's left. A phone held upright:
  // stacked, shorter screens dropping the line about the gun and then the traits; on its side, a tablet or a computer:
  // the gun on the left, the rest down the right. Again whenever the screen changes size or turns, or the buttons move
  layoutShop(snap) {
    const el = this.pickEl; if (!this.pickOpen || !el || !el.querySelector('.rb')) return;
    const W = innerWidth, H = innerHeight, gap = 8, sa = getComputedStyle(el.querySelector('.sa')), px = (v) => parseFloat(v) || 0;
    const top0 = Math.max(8, px(sa.paddingTop)), bot = H - Math.max(8, px(sa.paddingBottom)), x0 = Math.max(8, px(sa.paddingLeft)), x1 = W - Math.max(8, px(sa.paddingRight));
    let cb = null; for (const id of ['menu-btn', 'chat-btn', 'vc-bar']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.top > H * 0.5) continue; cb = cb ? { l: Math.min(cb.l, r.left), t: Math.min(cb.t, r.top), r: Math.max(cb.r, r.right), b: Math.max(cb.b, r.bottom) } : { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
    const insp = !!this.shopInsp, land = W > H * 1.05, big = Math.min(W, H) >= 600, Q = (c) => el.querySelector(c), rb = Q('.rb'), stg = Q('.stg'), inf = Q('.inf'), dk = Q('.dk'), rbH = big ? 52 : 44;
    el.classList.toggle('land', land); el.classList.toggle('big', big);
    const put = (e, x, y, w, h) => { e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; e.style.width = Math.round(w) + 'px'; e.style.height = h == null ? '' : Math.round(h) + 'px'; };
    let st = null, foot = big ? 52 : 46, tr = 0;
    for (const lv of ['', 'cmp', 'tiny']) {
      el.classList.toggle('cmp', lv !== ''); el.classList.toggle('tiny', lv === 'tiny');
      if (!land) {
        const cw = x1 - x0, pw = Math.min(cw, big ? 640 : 560), pX = x0 + (cw - pw) / 2; let rbX = pX, rbW = pw, rbY = top0, below;
        if (cb && cb.l - gap - x0 >= 230 && cb.t < top0 + 30) { rbX = x0; rbW = Math.min(cb.l - gap - x0, big ? 640 : 1e4); rbY = cb.t + Math.max(0, (Math.min(cb.b - cb.t, 64) - rbH) / 2); below = Math.max(cb.b, rbY + rbH) + gap; }      // (beside the buttons)
        else { if (cb) rbY = cb.b + gap; below = rbY + rbH + gap; }      // (under them)
        put(rb, rbX, rbY, rbW, rbH); put(dk, pX, 0, pw); const dkY = bot - dk.offsetHeight; dk.style.top = Math.round(dkY) + 'px';
        let infY = dkY; if (!insp) { put(inf, pX, 0, pw); this.fitInfo(inf); infY = dkY - gap - inf.offsetHeight; inf.style.top = Math.round(infY) + 'px'; }
        st = { x: x0, y: below, w: cw, h: infY - 4 - below }; if (st.h >= H * (big ? 0.38 : 0.3) || lv === 'tiny') break;
      } else {
        const rw = Math.round(Math.max(300, Math.min(W * 0.4, big ? 480 : 420))), rX = x1 - rw, lX1 = rX - 12, rTop = cb ? Math.max(top0, cb.b + gap) : top0;
        put(rb, x0, top0, Math.min(lX1 - x0, big ? 560 : 440, cb ? cb.l - gap - x0 : 1e4), rbH); put(dk, rX, 0, rw); const dkY = bot - dk.offsetHeight; dk.style.top = Math.round(dkY) + 'px';
        let infY = dkY; if (!insp) { put(inf, rX, 0, rw); this.fitInfo(inf); infY = dkY - gap - inf.offsetHeight; inf.style.top = Math.round(infY) + 'px'; }
        const sTop = top0 + rbH + gap;
        // (inspecting: the whole screen under the buttons, down to the foot, its own buttons kept left of BACK and EQUIP)
        if (insp) { const y = Math.max(sTop, cb ? cb.b + gap : 0); st = { x: x0, y, w: x1 - x0, h: bot - y }; foot = Math.max(foot, bot - dkY + 4); tr = x1 - rX + 12; } else st = { x: x0, y: sTop, w: lX1 - x0, h: bot - sTop };
        if (insp || infY >= rTop || lv === 'tiny') break;
      }
    }
    st.h = Math.max(90, st.h); put(stg, st.x, st.y, st.w, st.h); stg.style.setProperty('--tr', tr + 'px'); this.fitRb();
    // the gun's own box: the showcase less its hint along the top and its buttons along the foot (from the canvas's corner)
    const cv = this.g.renderer.domElement.getBoundingClientRect(), sx = st.x - cv.left, sy = st.y - cv.top;
    SHOP.place({ x: sx, y: sy, w: st.w, h: st.h }, { x: sx + 6, y: sy + 16, w: st.w - 12, h: Math.max(40, st.h - 16 - foot) }, cv.width, cv.height, snap);
    this.shopLay = this.shopSig();
  },
  // (the name's size: the longest name fits the box, so it's the same for every gun; room kept for the longest line about one)
  fitInfo(inf) {
    this.fitChips(inf.querySelector('.tr'));
    const h2 = inf.querySelector('h2'), ln = inf.querySelector('.ln'), base = this.pickEl.classList.contains('big') ? 28 : 21, g = this.mctx || (this.mctx = document.createElement('canvas').getContext('2d'));
    g.font = `900 ${base}px "Arial Black", Arial, sans-serif`; let wmax = 0; for (const G of SHOP_ORDER) wmax = Math.max(wmax, g.measureText(G.name).width + G.name.length * 0.3);
    const room = h2.clientWidth - base * 1.4; h2.style.fontSize = (wmax > room ? Math.max(13, Math.floor(base * room / wmax)) : base) + 'px';
    if (getComputedStyle(ln).display === 'none') return; const was = ln.textContent; ln.style.minHeight = ''; ln.textContent = SHOP_ORDER.reduce((a, G) => (G.line || '').length > a.length ? G.line : a, '');
    const lh = ln.offsetHeight; ln.textContent = was; ln.style.minHeight = lh + 'px';
  },
  // (the round's bar: its words to fit: shorter ones, then no score, then no line about what you're doing)
  fitRb() {
    const rb = this.pickEl.querySelector('.rb'); if (!rb) return; const r1 = rb.querySelector('.r1'), ob = rb.querySelector('.ob'), sc = rb.querySelector('.sc');
    const over = () => r1.scrollWidth > r1.clientWidth + 1 || ob.scrollWidth > ob.clientWidth + 1 || rb.scrollWidth > rb.clientWidth + 1;
    sc.hidden = false; ob.hidden = false; this.shopShort = false; this.shopRefresh(); this.shopTick && this.shopTick();
    if (over()) { this.shopShort = true; this.shopRefresh(); this.shopTick && this.shopTick(); } if (over()) sc.hidden = true; if (over()) ob.hidden = true;
  },
  shopSig() { let s = innerWidth + 'x' + innerHeight + (this.shopInsp ? 'i' : ''); for (const id of ['menu-btn', 'chat-btn', 'vc-bar']) { const e = document.getElementById(id), r = e && e.getBoundingClientRect(); s += r && r.width > 3 ? `|${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}` : '|-'; } return s; },
  // every frame: the showcase's clock, the canvas lifted over the HUD while any of it's on the screen, the layout kept right
  previewTick(dt) {
    SHOP.tick(dt); const on = this.shopLevel() > 0; if (on !== !!this.shop3d) { this.shop3d = on; document.body.classList.toggle('sd-shop3d', on); }
    if (this.pickOpen && (this.shopChk = (this.shopChk || 0) - dt) <= 0) { this.shopChk = 0.4; if (this.shopLay !== this.shopSig()) this.layoutShop(); }
  },
  // (main.js: how much of the screen the shop's showcase covers (1: all of it, so the map isn't drawn), and drawing it)
  shopLevel() { if (this.disposed || !this.g.player.flatMode || this.g.renderer.xr.isPresenting) return 0; const b = document.body.classList; return b.contains('paused') || b.contains('rc-on') ? 0 : SHOP.level(); },
  shopDraw(r, over) { return SHOP.draw(r, over); },
  // the cards (yours ticked, what you can't have greyed), the types you've a gun of, the round, the gun's numbers against
  // the one you've got in its slot, and what EQUIP will do
  shopRefresh() {
    if (!this.pickOpen) return; const el = this.pickEl, me = this.mine(), L = (me && me.load) || {}, c = this.cash[this.me] ?? 0, G = GUN[this.detailG];
    el.querySelectorAll('.card').forEach(b => { const g = GUN[b.dataset.g], cur = L[g.slot] === g.id, no = !cur && g.cost > c + this.refundFor(g.slot); if (b.classList.contains('cur') !== cur) b.classList.toggle('cur', cur); if (b.classList.contains('no') !== no) b.classList.toggle('no', no); });
    el.querySelectorAll('.tab').forEach(b => b.classList.toggle('has', SHOP_ORDER.some(g => g.type === b.dataset.t && L[g.slot] === g.id && g.id !== FREE_GUN)));
    const rb = el.querySelector('.rb'); if (rb && me) { const att = me.team === this.att, sw = this.roundMsg && this.roundMsg.sw ? 'SIDES SWAPPED · ' : '', set = (k, v) => { const e = rb.querySelector(k); if (e.textContent !== v) e.textContent = v; };
      rb.style.setProperty('--tc', TEAMS[me.team].col); set('.rn', `ROUND ${this.round}`); set('.sd', att ? 'ATTACK' : 'DEFEND'); const sc = `${TM('R')}${this.sc.R}–${this.sc.B}${TM('B')}`; if (rb.querySelector('.sc').innerHTML !== sc) rb.querySelector('.sc').innerHTML = sc;
      set('.ob', sw + (this.shopShort ? (att ? 'PLANT AT A OR B' : 'GUARD A AND B') : (att ? 'PLANT THE BOMB AT A OR B' : 'STOP THE BOMB: GUARD A AND B'))); }
    if (!G) return; const cur = L[G.slot] === G.id, held = cur && this.my.cur === G.slot, mine = !cur && L[G.slot] && GUN[L[G.slot]] ? GUN[L[G.slot]] : null;
    const own = el.querySelector('.inf .own'), vs = el.querySelector('.inf .vs'); own.hidden = !cur; own.textContent = held ? 'IN YOUR HANDS' : 'YOURS'; vs.hidden = !mine;
    const sh = gunSheet(G), ms = mine ? gunSheet(mine) : null, st = el.querySelector('.inf .st');
    sh.forEach((r, i) => { const s = st.children[i * 3 + 1], em = st.children[i * 3 + 2], u = s.firstChild, mk = s.lastChild, t = r.k === 'mag' ? `${G.mag}<small> / ${G.reserve}</small>` : esc(r.t);
      u.style.setProperty('--v', Math.max(0.02, Math.min(1, r.v)).toFixed(3)); if (em.innerHTML !== t) em.innerHTML = t; mk.hidden = !ms; if (ms) mk.style.setProperty('--m', Math.max(0, Math.min(1, ms[i].v)).toFixed(3));
      em.classList.toggle('up', !!ms && r.v > ms[i].v + 1e-6); em.classList.toggle('dn', !!ms && r.v < ms[i].v - 1e-6); });
    const b = el.querySelector('.acts .eq'), ok = cur || G.cost <= c + this.refundFor(G.slot), busy = !cur && !!this.eqBusy && this.eqBusy.id === G.id && performance.now() - this.eqBusy.t < 1500;
    const lbl = held ? ' EQUIPPED' : busy ? 'EQUIPPING…' : ok ? 'EQUIP' : `NEED ${money(G.cost)}`; if (b.textContent !== lbl) b.textContent = lbl;
    b.classList.toggle('done', held); b.classList.toggle('wait', busy && !held); b.classList.toggle('no', !held && !busy && !ok); b.setAttribute('aria-disabled', String(held || busy || !ok));
  },
  closePicker() {
    document.body.classList.remove('sd-picking');
    if (this.pickOpen) { this.shopTouch = this.clock; this.pickOpen = false; this.pickEl.className = ''; this.pickEl.innerHTML = ''; this.shopT = null; this.shopInsp = false; this.stageHeld = false; this.shopLay = null; this.g.player.menuLock = false; clearInterval(this.pickTimer); SHOP.close();
      removeEventListener('resize', this.onShopSize); if (window.visualViewport) visualViewport.removeEventListener('resize', this.onShopSize); try { window.__layoutHud && window.__layoutHud(); } catch (e) {}
      if (this.introDue) setTimeout(() => !this.disposed && this.introDue && this.introBanner(), this.phase === 'live' ? 1900 : 0); }      // (the intro waits for the shop, and the GO GO GO! splash)
    if (this.panel.open && this.panel.cur && this.panel.cur.sdPick) this.panel.close(true);
  },
  // the same shop on the headset's panel (the right controller points, the trigger buys)
  pickerScreen() {
    const s = { sdPick: true, hover: -1 }, cell = (i) => ({ x: 10 + (i % 4) * 124, y: 96 + Math.floor(i / 4) * 136, w: 118, h: 128 });
    s.draw = (g) => { const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#2a1458'); bg.addColorStop(1, '#0c0818'); g.fillStyle = bg; rr(g, 4, 4, 504, 504, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = '#f0b440'; rr(g, 4, 4, 504, 504, 30); g.stroke();
      const me = this.mine(), L = (me && me.load) || {}, c = this.cash[this.me] ?? 0;
      txt(g, `ROUND ${this.round} · THE SHOP`, 256, 30, 24, '#f0b440'); txt(g, 'PICK ANY GUN', 256, 58, 20, '#a8d08d'); const left = Math.max(0, this.endsAt - this.clock); txt(g, `${Math.ceil(left)}s · TRIGGER TO BUY · B TO CLOSE`, 256, 82, 13, '#c3cad6');
      SHOP_ORDER.forEach((G, i) => { const b = cell(i), cur = L[G.slot] === G.id, hov = s.hover === i, no = !cur && G.cost > c; g.globalAlpha = no ? 0.5 : 1;
        g.fillStyle = cur ? 'rgba(168,208,141,0.22)' : hov ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)'; rr(g, b.x, b.y, b.w, b.h, 14); g.fill(); g.lineWidth = cur || hov ? 4 : 2; g.strokeStyle = cur ? '#a8d08d' : hov ? '#f0b440' : G.col; rr(g, b.x, b.y, b.w, b.h, 14); g.stroke();
        drawGunArt(g, G.id, b.x + 6, b.y + 4, b.w - 12, 44); txt(g, G.type, b.x + b.w / 2, b.y + 60, 11, '#f0b440', 'center', b.w - 8); txt(g, `${G.icon} ${G.name}`, b.x + b.w / 2, b.y + 80, 10, '#fff', 'center', b.w - 8);
        txt(g, cur ? 'YOURS' : 'TAKE', b.x + b.w / 2, b.y + 104, 16, no ? '#ff6b6b' : '#a8d08d', 'center', b.w - 10); g.globalAlpha = 1; }); };
    const at = (x, y) => SHOP_ORDER.findIndex((G, i) => { const b = cell(i); return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; });
    s.down = (x, y) => { const i = at(x, y); if (i >= 0) { this.pickGun(SHOP_ORDER[i].id); s.quit = true; } }; s.move = (x, y) => { s.hover = at(x, y); }; s.up = () => {};
    s.update = () => { if (this.phase !== 'buy' && this.phase !== 'wait') s.quit = true; };
    return s;
  },

  // ------------------------------------------------------------------ the scoreboard
  boardRows() {      // (sg: each person's signal bars, signal.js; bots have none)
    const sg = (f) => (f.bot || !this.net.connected || !window.RSSig ? '' : window.RSSig.html(this.net, f.id === this.me ? 'me' : f.id)); this.sigOfRow = sg;
    const rows = { R: [], B: [] }; for (const f of this.F.values()) rows[f.team].push(f);
    for (const t in rows) rows[t].sort((a, b) => (b.k || 0) - (a.k || 0) || (b.a || 0) - (a.a || 0) || (a.d || 0) - (b.d || 0)); return rows;
  },
  histHtml() { const n = Math.max(this.win * 2 - 1, this.hist.length); let h = ''; for (let i = 0; i < n; i++) { const e = this.hist[i]; h += e ? `<i class="${e[0]}">${WHY[e[1]] || '•'}</i>` : '<i class="n">·</i>'; } return h; },
  showBoard(on, ms) {
    const el = this.boardEl; if (!el) return; clearTimeout(this.boardT); this.boardPinned = !!ms;
    if (!on) { el.classList.remove('on'); this.boardOn = false; return; }
    this.only('board'); this.renderBoard(); el.classList.add('on'); this.boardOn = true; if (ms) this.boardT = setTimeout(() => { this.boardPinned = false; this.showBoard(false); }, ms);
  },
  renderBoard() {
    const el = this.boardEl, mt = this.myTeam(), rows = this.boardRows(), sg = this.sigOfRow; el.classList.toggle('big', this.F.size > 14);      // (a big room: closer rows, clear of the controls)
    const row = (f) => { const c = this.cash[f.id], carry = this.bomb.st === 'carried' && this.bomb.id === f.id && (f.team === mt || this.phase === 'over');
      return `<tr class="${f.team}${f.id === this.me ? ' me' : ''}${f.alive || !this.inRound() ? '' : ' dead'}"><td class="n"><img src="${pic(f.char)}" alt="">${carry ? svg('bomb') : ''}${!f.alive && this.inRound() ? svg('skull') : ''}${pdot(this.net, this.me, f)}${sg(f)}${nm(f)}${f.bot ? '<span class="bt">BOT</span>' : ''}</td><td>${f.k || 0}</td><td>${f.d || 0}</td><td>${f.mvp || 0}</td><td>${f.a || 0}</td></tr>`; };
    const head = `<tr><th style="width:50%">PLAYER</th><th>K</th><th>D</th><th>${svg('star')}</th><th style="width:19%">A</th></tr>`;
    const team = (t) => `<div class="tt ${t}">${TM(t)}${TEAMS[t].short} · ${t === this.att ? 'ATTACK' : 'DEFENCE'}</div><table>${head}${rows[t].map(row).join('')}</table>`;
    el.innerHTML = `<div class="hd"><span class="R">${TM('R')} ${this.sc.R}</span><div><small>ROUND ${this.round} · FIRST TO ${this.win}</small>SCOREBOARD</div><span class="B">${this.sc.B} ${TM('B')}</span></div><div class="hist">${this.histHtml()}</div><div class="tms"><div>${team(mt === 'B' ? 'B' : 'R')}</div><div>${team(mt === 'B' ? 'R' : 'B')}</div></div>`;
  },
  // THE MATCH IS OVER: the live HUD and its prompts go; up comes the final scoreboard (both teams, every round), your
  // own game, the awards, and the way on: PLAY AGAIN (the host in a room: everyone's ready check) and back to the room's
  // lobby or the main menu (the same buttons as every other mode's receipt: main.js's #over-again and #over-leave)
  showEnd() {
    const el = this.endEl; if (!el) return; this.showBoard(false); this.closePicker(); document.body.classList.add('sd-over');
    const m = this.overMsg || {}, win = m.win === 'B' ? 'B' : 'R', mt = this.myTeam(), rows = this.boardRows(), sg = this.sigOfRow, room = !!this.net.connected, boss = !room || !!this.net.host;
    const st0 = m.st && Array.isArray(m.st[this.me]) ? m.st[this.me] : [], st = (i) => Number.isFinite(st0[i]) ? st0[i] : 0;
    // (simple and big: the winners, then each team in its colours, best first: name, kills, deaths, MVP stars. MORE adds assists and the bomb)
    const row = (f) => `<tr class="${f.team}${f.id === this.me ? ' me' : ''}"><td class="n">${f.id === this.me ? '\uE004 ' : ''}${pdot(this.net, this.me, f)}${sg(f)}${nm(f)}${f.bot ? '<span class="bt">BOT</span>' : ''}</td><td class="k">${f.k || 0}</td><td>${f.d || 0}</td><td class="x">${f.a || 0}</td><td class="x">${(f.pl || 0) + (f.df || 0)}</td><td>${f.mvp ? svg('star') + f.mvp : ''}</td></tr>`;
    const lb = (l, k) => `<span class="lg">${l}</span><span class="sh">${k}</span>`;      // (MORE on an upright phone: K, D, A (DEATHS ran into ASSISTS))
    const head = `<tr><th style="width:52%">PLAYER</th><th>${lb('KILLS', 'K')}</th><th>${lb('DEATHS', 'D')}</th><th class="x">${lb('ASSISTS', 'A')}</th><th class="x">${svg('bomb')}</th><th>MVP</th></tr>`;
    const team = (t) => `<div class="tt ${t}"><b>${TM(t)}${TEAMS[t].short}</b><b>${this.sc[t]}</b></div><table class="${t}">${head}${rows[t].map(row).join('')}</table>`;
    const aw = (Array.isArray(m.aw) ? m.aw : []).slice(0, 3).filter(Array.isArray).map(a => `<span>${svg('medal')} ${esc(a[1])}: ${esc(String(this.nameOf(String(a[2]))).replace(/^\uE027 /, ''))}</span>`).join('');
    const lo = win === 'R' ? 'B' : 'R', grudge = endLine();      // (rivals.js: one line, when it's worth saying)
    el.innerHTML = `<div class="hd"><h2 style="color:${TEAMS[win].col}">${TM(win)}${TEAMS[win].short} WIN <span style="white-space:nowrap">${this.sc[win]}–${this.sc[lo]}</span></h2><small>${mt ? (mt === win ? svg('trophy') + ' YOUR TEAM WON' : 'YOUR TEAM LOST') : 'FULL TIME'}</small></div>`
      + `<div class="bd"><div class="tms"><div>${team(win)}</div><div>${team(lo)}</div></div>${mt ? `<div class="you">YOU: ${st(0)} KILLS · ${st(1)} DEATHS · ${st(7)} ASSISTS · ${st(3)} DAMAGE</div>` : ''}${grudge ? `<div class="you rv">${esc(grudge)}</div>` : ''}${aw ? `<div class="aw">${aw}</div>` : ''}</div>`
      + this.endBtns(room, boss);
    this.endWire(el);
  },
  // (the way on, under the scoreboard: GUN GAME's too, js/gungame.js)
  endBtns(room, boss) {
    return `<div class="bts"><button class="more" type="button">MORE \uE053</button>${boss ? `<button class="again" type="button">${svg('play')} ${room ? 'PLAY AGAIN (EVERYONE)' : 'PLAY AGAIN'}</button>` : ''}<button class="leave" type="button">${room ? svg('back') + ' RETURN TO LOBBY' : svg('home') + ' MAIN MENU'}</button></div>${boss ? '' : '<div class="wait">The host can start the next game</div>'}`;
  },
  endWire(el) {
    el.querySelector('.more').addEventListener('click', (e) => { e.stopPropagation(); const on = el.classList.toggle('more'); e.currentTarget.textContent = on ? 'LESS \uE052' : 'MORE \uE053'; });
    const go = (id) => { sfx('tap', null, 0.5); const b = document.getElementById(id); if (b) b.click(); };
    // (PLAY AGAIN in a room opens everyone's READY card: the board steps out of its way, and comes back if it's called off)
    const a = el.querySelector('.again'); if (a) a.addEventListener('click', (e) => { e.stopPropagation(); document.body.classList.add('sd-again'); go('over-again');
      clearInterval(this.againT); this.againT = setInterval(() => { const rc = document.getElementById('rc-card'), up = rc && getComputedStyle(rc).display !== 'none' && rc.offsetHeight > 0; if (this.disposed || this.phase !== 'over') { clearInterval(this.againT); return; } if (!up && Date.now() - t0 > 1200) { document.body.classList.remove('sd-again'); clearInterval(this.againT); } }, 400); const t0 = Date.now(); });
    el.querySelector('.leave').addEventListener('click', (e) => { e.stopPropagation(); go('over-leave'); });
    ['pointerdown', 'touchstart', 'mousedown'].forEach(k => el.addEventListener(k, (e) => e.stopPropagation()));
    this.g.player.menuLock = true;
  },
  // the headset: held left stick, the same board on the panel
  boardHeld(on) {
    if (on && !this.panel.open) { this.panel.show(this.boardScreen(), { canClose: true }); }
    else if (!on && this.panel.open && this.panel.cur && this.panel.cur.sdBoard) this.panel.close(true);
  },
  boardScreen() {
    const s = { sdBoard: true };
    s.draw = (g) => { g.fillStyle = 'rgba(8,10,22,0.95)'; rr(g, 4, 4, 504, 504, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; rr(g, 4, 4, 504, 504, 26); g.stroke();
      txt(g, `RED ${this.sc.R}  –  ${this.sc.B} BLUE`, 256, 32, 26, '#fff'); txt(g, this.phase === 'post' ? `NEXT ROUND IN ${Math.max(1, Math.ceil(this.endsAt - this.clock))}` : `ROUND ${this.round} · FIRST TO ${this.win}`, 256, 58, this.phase === 'post' ? 16 : 13, this.phase === 'post' ? '#f0b440' : '#c3cad6');
      const rows = this.boardRows(), mt = this.myTeam(); let y = 82;
      for (const t of [mt === 'B' ? 'B' : 'R', mt === 'B' ? 'R' : 'B']) { g.fillStyle = TEAMS[t].col; rr(g, 14, y, 484, 22, 8); g.fill(); txt(g, `${TEAMS[t].short}   K   D   A   PLANTS   MVP`, 256, y + 11, 13, '#fff'); y += 28;
        for (const f of rows[t]) { if (f.id === this.me) { g.fillStyle = 'rgba(240,180,64,0.18)'; g.fillRect(14, y - 2, 484, 24); } g.globalAlpha = f.alive || !this.inRound() ? 1 : 0.5;
          const pc = f.bot ? null : pcolOf(this.net, f.id === this.me ? 'me' : f.id); if (pc) { g.beginPath(); g.arc(25, y + 10, 5, 0, Math.PI * 2); g.fillStyle = pc; g.fill(); }      // (their own colour)
          txt(g, `${f.alive || !this.inRound() ? '' : 'X '}${String(f.name).replace(/^\uE027 /, '')}${f.bot ? ' (BOT)' : ''}`, pc ? 36 : 22, y + 10, 14, '#fff', 'left', 216); [f.k, f.d, f.a, (f.pl || 0) + (f.df || 0), f.mvp].forEach((v, j) => txt(g, String(v || 0), 300 + j * 44, y + 10, 14, '#fff'));
          g.globalAlpha = 1; y += 24; } y += 6; } };
    s.down = () => {}; s.move = () => {}; s.up = () => {}; s.update = () => {};
    return s;
  },

  // ------------------------------------------------------------------ the HUD
  drawHud(me) {
    const B = this.B, t = this.clock, alive = !!(me && me.alive && this.inRound()), G = this.curG(), cap = G.mag, buy = this.phase === 'buy';
    document.body.classList.toggle('sd-alive', alive);      // (EMOTE only once you're out: its corner's needed for the gun's buttons)
    hide(B.fire, !alive); hide(B.reload, !alive || !!G.hand); hide(B.watch, !(me && !me.alive && this.inRound())); hide(B.view, B.watch.hidden || !this.spect); hide(B.guns, !(buy && alive && !this.pickOpen && !this.gg));
    const other = this.my.slots[this.my.cur === 'P' ? 'S' : 'P']; hide(B.swap, true);      /* (no SWAP button: a tap on the ammo box swaps) */ if (!B.swap.hidden) { const og = GUN[other.g], k = og.id + '|' + this.my.cur; if (k !== this.swapKey) { this.swapKey = k; B.swap.querySelector('b').textContent = og.icon; } }
    hide(B.aim, !alive || !!G.hand); B.aim.classList.toggle('on', !!this.my.ads); if (this.crouchEl) this.crouchEl.classList.toggle('on', !!this.my.crouch);
    B.fire.classList.toggle('off', this.phase !== 'live'); B.reload.classList.toggle('need', alive && this.my.mag === 0 && this.my.reserve > 0 && !this.my.reloadEnd);
    const w = alive ? this.actWhat() : null; hide(B.act, !w && !this.my.act); if (!B.act.hidden) { const k = (this.my.act && this.my.act.k) || (w && w.k); B.act.classList.toggle('defuse', k === 'defuse'); B.act.classList.toggle('grab', k === 'grab'); if (this.gg) B.act.classList.toggle('bat', k === 'bat'); B.act.classList.toggle('on', !!this.my.act);
      write(B.act.querySelector('b'), k === 'bat' ? GUN.bat.icon : k === 'defuse' ? '\uE01A' : k === 'grab' ? (GUN[w.g] || G).icon : '\uE026'); write(B.act.querySelector('.al'), k === 'bat' ? 'BAT' : k === 'defuse' ? 'DEFUSE' : k === 'grab' ? 'TAKE' : 'PLANT'); }
    this.ammoEl.style.display = alive ? '' : 'none';
    if (alive) { const mode = this.fireMode(), key = this.my.gun + '|' + this.my.mag + '|' + this.my.reserve + '|' + cap + '|' + mode + '|' + this.my.cur + '|' + (this.my.slots.P && this.my.slots.P.g); if (key !== this.ammoKey) { this.ammoKey = key; this.ammoEl.querySelector('.ic').textContent = G.icon; this.ammoEl.querySelector('.num b').textContent = this.my.mag; this.ammoEl.querySelector('.num em').textContent = '/ ' + this.my.reserve;
        this.ammoEl.querySelector('small').textContent = G.type; const sp = this.ammoEl.querySelector('.sl .p'), ss = this.ammoEl.querySelector('.sl .s'); sp.textContent = this.my.slots.P ? GUN[this.my.slots.P.g].icon : '·'; ss.textContent = GUN[this.my.slots.S.g].icon; sp.classList.toggle('on', this.my.cur === 'P'); ss.classList.toggle('on', this.my.cur === 'S');
        this.ammoEl.classList.toggle('low', this.my.mag <= Math.ceil(cap * 0.25)); this.ammoEl.classList.toggle('empty', this.my.mag === 0 && this.my.reserve === 0); }
      const u = this.ammoEl.querySelector('u'); if (this.my.reloadEnd) { u.style.width = Math.min(100, (1 - (this.my.reloadEnd - t) / (this.my.reloadLen || 1)) * 100) + '%'; u.style.background = '#a8d08d'; } else { u.style.width = (this.my.mag / cap * 100) + '%'; u.style.background = G.col; } }
    // the crosshair: as wide as the shots really go right now (aimed in, bloomed, moving), gone when you're scoped or out
    const gap = Math.round(4 + this.spreadNow(G) * 260 / (this.zoomNow || 1) + (this.kick[this.me] || 0) * 6);
    this.crossEl.classList.toggle('on', alive && !this.my.scoped && !this.pickOpen && !(this.my.adsK > 0.9)); if (gap !== this.gapWas) { this.gapWas = gap; const T = this.crossEl.querySelectorAll('.t'); T[0].style.top = (-gap - 9) + 'px'; T[1].style.top = gap + 'px'; T[2].style.left = (-gap - 9) + 'px'; T[3].style.left = gap + 'px'; }
    this.scopeEl.classList.toggle('on', alive && !!this.my.scoped);
    // scoped in: nothing but the scope and the world (on a phone, FIRE, AIM to come out and the stick stay, faded right down)
    document.body.classList.toggle('sd-scoped', alive && !!this.my.scoped);
    // aimed in with no scope: the crosshair goes (the sights are the aim); a small dot for guns with iron sights
    this.adotEl.classList.toggle('on', alive && !this.my.scoped && this.my.adsK > 0.9 && !this.pickOpen);
    this.vigEl.classList.toggle('on', alive && me.hp < 50); this.vigEl.classList.toggle('crit', alive && me.hp < 25); this.deadEl.classList.toggle('on', !!(me && !me.alive && this.inRound()));
    { const tm = me ? me.team : null; document.body.classList.toggle('sd-team-R', tm === 'R'); document.body.classList.toggle('sd-team-B', tm === 'B'); }
    this.marks(me, alive);
    this.mapTick(me);
    // the crosshair over someone: red on an enemy, blue (and "team-mate") on your own side
    if (alive && (this.xT = (this.xT || 0) - 1) <= 0) { this.xT = 4; const ray = this.aimRay(); let c = ''; if (ray) { const tr = this.trace(ray.origin, ray.direction, 60, G); if (tr.hit) c = tr.hit.mate ? 'mate' : 'foe'; } if (c !== this.xWas) { this.xWas = c; this.crossEl.classList.toggle('mate', c === 'mate'); this.crossEl.classList.toggle('foe', c === 'foe'); } }
    // plant / defuse progress
    if (this.my.act) { const k = Math.min(1, (t - this.my.act.t0) / this.my.act.T); this.progEl.classList.add('on'); this.progEl.querySelector('.ring').style.setProperty('--k', Math.round(k * 100) + '%'); this.progEl.querySelector('b').textContent = this.my.act.k === 'plant' ? '\uE026' : '\uE01A'; this.progEl.querySelector('span').textContent = this.my.act.k === 'plant' ? 'PLANTING ' + SDW.bomb + '...' : 'DEFUSING...'; }
    else this.progEl.classList.remove('on');
    // the damage direction arcs: turn with you as you look round
    if (this.dmgDirs.length) { const yaw = this.camYaw(); this.dmgDirs = this.dmgDirs.filter(d => { if (t - d.t > 1.3) { d.el.remove(); return false; } d.el.style.transform = `rotate(${(yaw - d.a) * 180 / Math.PI}deg)`; d.el.style.opacity = String(Math.max(0, 1 - (t - d.t) / 1.3)); return true; }); }
    if (this.boardOn && (this.boardRT = (this.boardRT || 0) - 1) <= 0) { this.boardRT = 15; this.renderBoard(); }
    if ((this.hudT = (this.hudT || 0) - 1) > 0) return; this.hudT = 5;
    let h = '', nh = '';
    if (this.gg) [h, nh] = this.topBar(me);      // (GUN GAME: js/gungame.js)
    else if (this.phase === 'wait') h = `<div class="bar"><div class="mid"><small>SEARCH &amp; DESTROY</small><b style="font-size:14px">${this.host ? 'PICKING TEAMS...' : 'WAITING FOR THE HOST'}</b></div></div>`;
    else { const planted = this.bomb.st === 'planted', left = planted ? this.bombAt - t : this.endsAt - t, mid = `<div class="mid${planted ? ' bomb' : this.phase === 'live' && left < 20 ? ' hurry' : ''}"><small>${this.phase === 'buy' && this.goWait ? 'WAITING FOR ' + esc(this.goWait.toUpperCase()) : `R${this.round} · FIRST TO ${this.win}${this.phase === 'buy' ? '<span class="bs"> · SHOP</span>' : ''}`}</small><b>${planted ? '\uE026 ' : ''}${this.phase === 'over' ? 'FT' : fmt(left)}</b></div>`;
      const ld = this.sc.R > this.sc.B ? 'R' : this.sc.B > this.sc.R ? 'B' : '';      // (the team that's ahead has its block ringed)
      h = `<div class="bar"><span class="tm R${ld === 'R' ? ' lead' : ''}">${TEAMS.R.ico} ${this.sc.R}</span>${mid}<span class="tm B${ld === 'B' ? ' lead' : ''}">${this.sc.B} ${TEAMS.B.ico}</span></div>`;
      const pips = (tm) => [...this.F.values()].filter(f => f.team === tm).map(f => `<i class="${f.alive ? '' : 'x'}" title="${esc(f.name)}"></i>`).join('');
      h += `<div class="pips"><span class="R">${pips('R')}</span><span class="B">${pips('B')}</span></div>`;
      if (me) nh += `<span class="me ${me.team}">${TEAMS[me.team].ico} ${me.team === this.att ? 'ATTACKING' : 'DEFENDING'}</span>`;
      if (me) { const att = me.team === this.att, role = !me.alive && this.inRound() ? `<span class="role dead">\uE07E ${esc(this.spect ? this.nameOf(this.spect).replace(/^\uE027 /, '') : '')}</span>` : this.bomb.id === this.me && this.bomb.st === 'carried' ? '<span class="role att">\uE026 PLANT AT A / B</span>'
          : buy ? `<span class="role ${att ? 'att' : 'def'}">\uE06B PICK YOUR GUNS</span>`
          : `<span class="role ${att ? 'att' : 'def'}">${att ? (planted ? '\uE026 GUARD THE BOMB' : this.bomb.st === 'dropped' ? '\uE026 GET THE BOMB' : '\uE026 PLANT AT A / B') : planted ? `\uE01A DEFUSE AT ${this.bomb.s || '?'}!` : '\uE097 GUARD A + B'}</span>`;
        nh += role; } }
    if (h !== this.topHtml) { this.topHtml = h; this.topEl.innerHTML = h; const was = this.scShown || {}; for (const k of ['R', 'B']) if (this.sc && was[k] != null && this.sc[k] > was[k]) { const e = this.topEl.querySelector('.tm.' + k); e && e.classList.add('pop'); } this.scShown = this.sc ? { ...this.sc } : null; }      // (a round won: that team's score pops)
    if (nh !== this.noteHtml) { this.noteHtml = nh; this.noteEl.innerHTML = nh; }
    // health: a bar along the bottom
    { const on = !!(me && me.alive && this.inRound()); this.hpEl.classList.toggle('on', on); if (on) { const k = Math.max(0, Math.min(1, me.hp / HP)), key = Math.ceil(me.hp); if (key !== this.hpKey) { this.hpKey = key; this.hpEl.querySelector('b').textContent = Math.ceil(me.hp); this.hpEl.querySelector('u').style.width = (k * 100) + '%'; this.hpEl.classList.toggle('low', k < 0.34); } } }
  },
  // where things are, on the screen: A and B (with how far), the bomb when your side knows where it is, the carrier over
  // your team-mate's head. Off the screen, they wait at its edge pointing the way
  marks(me, alive) {
    const el = this.marksEl; if (!el) return; const list = [], cam = this.g.camera, show = !!me && this.inRound() && this.phase !== 'post' && !this.pickOpen && !this.my.scoped, B = this.bomb, mt = me && me.team;
    if (show) { for (const L of ['A', 'B']) { const S2 = this.sites[L]; list.push({ k: 'site', t: L, p: new THREE.Vector3(S2.x, this.floor(S2.x, S2.z) + 1.4, S2.z) }); }
      if ((B.st === 'planted' || B.st === 'dropped') && B.p && (B.st === 'planted' || mt === this.att)) list.push({ k: 'bomb' + (B.st === 'dropped' ? ' drop' : ''), t: '\uE026', p: new THREE.Vector3(B.p[0], this.floor(B.p[0], B.p[1]) + 0.5, B.p[1]) });
      if (B.st === 'carried' && B.id && B.id !== this.me && mt === this.att) { const hh = this.headOf(B.id, new THREE.Vector3()); if (hh) list.push({ k: 'car', t: '\uE026', p: hh.add({ x: 0, y: 0.75, z: 0 }), nodist: true }); } }
    const key = list.map(m => m.k).join(); if (key !== this.marksKey) { this.marksKey = key; el.innerHTML = list.map(m => `<div class="${m.k}"><i></i><b>${m.t}</b><span></span></div>`).join(''); }
    if (!list.length) return; const fn = this.feedEl ? this.feedEl.childElementCount : 0; if (fn !== this.marksFeedN) { this.marksFeedN = fn; this.marksN = 0; }      /* (a new feed line: measure again now) */
    if (!(this.marksN > 0)) { this.marksN = 20; let bt = 0; for (const q of ['#sd-top', '.hud-top', '#mp-chip']) { const e = document.querySelector(q), r = e && e.offsetParent !== null && e.getBoundingClientRect(); if (r && r.width && r.top < innerHeight * 0.4) bt = Math.max(bt, r.bottom); } this.marksTop = bt; this.marksBtns = [...document.querySelectorAll('#sd-ui button, #sd-ui .aim, #sd-ui .act, #sd-top > *, #sd-feed > *')].map(e => e.offsetParent !== null && e.getBoundingClientRect()).filter(r => r && r.width); } this.marksN--;      // (below the score bar and the top buttons, measured now and then)
    const W = viewW(), H = viewH(), x0 = 34, x1 = W - 34, y0 = Math.max(Math.min(H * 0.3, 170), (this.marksTop || 0) + 24), y1 = H - (W < H && W <= 700 ? 330 : 120), my = this.g.player.head, v = new THREE.Vector3(); cam.updateMatrixWorld();
    const took = []; list.forEach((m, i) => { const d = el.children[i]; if (!d) return; v.copy(m.p).project(cam); const behind = v.z > 1; let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; if (behind) { x = W - x; y = y1; }
      const off = behind || x < x0 || x > x1 || y < y0 || y > y1; if (off) { const cx = W / 2, cy = (y0 + y1) / 2, dx = x - cx, dy = y - cy, k = Math.min((x1 - cx) / Math.max(1e-3, Math.abs(dx)), (y1 - cy) / Math.max(1e-3, Math.abs(dy)), 1); x = cx + dx * k; y = cy + dy * k; }
      const clear = () => { for (let pass = 0; pass < 3; pass++) for (const r of this.marksBtns || []) if (x > r.left - 24 && x < r.right + 24 && y > r.top - 46 && y < r.bottom + 18) y = r.top < H / 2 ? r.bottom + 20 : r.top - 48; };      /* (a marker is ~26px box + its distance underneath: never on a touch button, the top bar or the feed) */
      clear(); const hit = (xx, yy) => took.some(([a, b]) => Math.abs(a - xx) < 40 && Math.abs(b - yy) < 50), onBtn = (xx, yy) => (this.marksBtns || []).some(r => xx > r.left - 24 && xx < r.right + 24 && yy > r.top - 46 && yy < r.bottom + 18);
      if (hit(x, y)) { /* (two in one spot: one under the other, or beside it, on the nearest spot that's clear of both the others and the buttons: moving it clear of a button used to put it back on the other one) */
        let best = null; for (const [dx, dy] of [[0, 54], [0, -54], [-44, 0], [44, 0], [0, 108], [0, -108], [-44, 54], [-44, -54], [44, 54], [44, -54], [-88, 0], [88, 0]]) { const nx = Math.max(x0, Math.min(x1, x + dx)), ny = Math.max(y0, Math.min(y1, y + dy)); if (!hit(nx, ny) && !onBtn(nx, ny)) { best = [nx, ny]; break; } }
        if (best) { x = best[0]; y = best[1]; } else for (let k = 0; k < 4 && hit(x, y); k++) { y += y + 54 > y1 ? -54 : 54; clear(); } }
      took.push([x, y]);
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(y) + 'px'; d.classList.toggle('off', off); const ar = d.querySelector('i'); write(ar, off ? (Math.abs(x - W / 2) > Math.abs(y - (y0 + y1) / 2) ? (x < W / 2 ? '\uE050' : '\uE004') : (y < (y0 + y1) / 2 ? '\uE052' : '\uE053')) : '');
      const sp = d.querySelector('span'), txt3 = m.nodist ? '' : Math.round(Math.hypot(m.p.x - my.x, m.p.z - my.z)) + 'm'; if (sp.textContent !== txt3) sp.textContent = txt3; });
  },
  // THE MAP (minimap.js): the small one under the top-left box (it turns with you; tap it, or M, for the big one)
  mapWords() { const M = this.M, sn = M.spawnNames || {}; return { title: '\uE092 SEARCH & DESTROY', key: `${M.names ? 'A: ' + M.names.A + ' · B: ' + M.names.B + ' · ' : ''}\uE052 YOU · \uE055 YOUR TEAM · A B BOMB SITES · \uE055 SPAWNS (${sn.att || 'ATTACK'}${sn.att2 ? ' or ' + sn.att2 : ''} / ${sn.def || 'DEFEND'}) · \uE026 THE BOMB (when you know where)` }; },
  mapTick(me) {
    if (this.map === undefined) { const pl = this.g.room.plan; this.map = pl ? new MapView(pl, { marks: () => this.mapMarks(), ...this.mapWords() }) : null; }
    if (!this.map) return; const P = this.g.player, xr = this.g.renderer.xr.isPresenting;
    const show = !!me && P.flatMode && !xr && this.inRound() && this.phase !== 'over' && !this.pickOpen && !this.my.scoped && !document.body.classList.contains('gameover');
    this.map.update(show, P.head, this.camYaw());
  },
  mapMarks() {
    const me = this.mine(), mt = me && me.team, out = [], v = new THREE.Vector3(), P = this.g.player, B = this.bomb, M = this.M;
    for (const [k, t] of [['att', this.att], ['att2', this.att], ['def', this.att === 'R' ? 'B' : 'R']]) if (M[k]) out.push({ k: 'spawn', x: M[k][0], z: M[k][1], col: (TEAMS[t] || {}).col || '#fff', t: (M.spawnNames && M.spawnNames[k]) || '' });
    for (const L of ['A', 'B']) { const S2 = this.sites[L]; if (S2) out.push({ k: 'site', t: L, x: S2.x, z: S2.z, r: S2.r, col: '#f0b440' }); }
    if (B && B.p && (B.st === 'planted' || (B.st === 'dropped' && mt === this.att))) out.push({ k: 'bomb', x: B.p[0], z: B.p[1] });
    for (const [id, f] of this.F) { if (id === this.me || !f.alive || !mt || f.team !== mt) continue; const q = this.posOf(id, v); if (!q) continue; out.push({ k: 'mate', id, x: q.x, z: q.z, col: TEAMS[f.team].col, t: String(f.name).replace(/^\uE027 /, '\uE027') + (B && B.st === 'carried' && B.id === id ? ' \uE026' : ''), yaw: (() => { const qq = this.lookOf(id); if (!qq) return undefined; const d = new THREE.Vector3(0, 0, -1).applyQuaternion(qq); return Math.atan2(-d.x, -d.z); })() }); }
    out.push({ k: 'me', x: P.head.x, z: P.head.z, col: mt ? TEAMS[mt].col : '#a8d08d', yaw: this.camYaw(), t: 'YOU' + (B && B.st === 'carried' && B.id === this.me ? ' \uE026' : '') });
    return out;
  },
  // out and watching: over their shoulder, or through their eyes
  toggleView() { this.specFP = !this.specFP; this.camWas = null; sfx('tap', null, 0.4); this.toast(this.specFP ? '\uE070 THROUGH THEIR EYES' : '\uE070 OVER THEIR SHOULDER'); },
  camYaw() { const c = this.g.camera, d = c.getWorldDirection(_v); return Math.atan2(-d.x, -d.z); },
  // GO in three, two, one (the last seconds of the shop)
  countdown() {
    if (this.phase !== 'buy') { this.countN = null; return; } const n = Math.ceil(this.endsAt - this.clock); if (n > 3 || n < 1 || n === this.countN) return; this.countN = n; sfx('sd_tick', null, 0.8);
    if (this.g.renderer.xr.isPresenting) { this.g.showBanner(String(n), 'GET READY'); return; } const e = this.countEl; if (!e) return; e.textContent = n; e.className = ''; void e.offsetWidth; e.className = 'on';
  },
  // the top-left box (main.js hudExtras): health, your money, the gun and its ammo, the bomb if you've got it
  hudExtras() {
    const me = this.mine(); if (!me || !this.inRound()) return { box: { col: '#ff9f1c', label: '\uE026 SEARCH & DESTROY', big: this.phase === 'over' ? `${this.sc.R}–${this.sc.B}` : '...', sub: this.phase === 'over' ? 'FULL TIME' : this.phase === 'wait' ? 'PICKING TEAMS' : 'NEXT ROUND', bar: { k: this.phase === 'over' ? 1 : 0.15, col: '#ff9f1c', text: this.phase === 'over' ? 'GAME OVER' : 'GETTING READY' } } };
    const col = TEAMS[me.team].col, hp = Math.ceil(me.hp), G = this.curG(), t = this.clock, chips = [];
    if (!me.alive) return { box: { col: '#9fb3d9', label: `\uE065 OUT · ${me.team === this.att ? 'ATTACK' : 'DEFENCE'}`, big: '0', unit: '\uE028', sub: 'WATCHING', bar: { k: 0, col: '#555' } } };
    chips.push({ t: `${G.icon} ${this.my.reloadEnd ? 'RELOADING' : this.my.mag + '/' + this.my.reserve}`, c: this.my.mag === 0 ? '#ff5252' : '#ffffff' });
    if (this.bomb.id === this.me && this.bomb.st === 'carried') chips.push({ t: '\uE026 BOMB', c: '#ff9f1c', pulse: true });
    return { box: { col: hp < 50 ? '#ff3b3b' : col, label: `${TEAMS[me.team].ico} ${me.team === this.att ? 'ATTACK' : 'DEFENCE'} · R${this.round}`, big: String(hp), unit: '\uE028', sub: money(this.cash[this.me] ?? 0), bar: { k: hp / HP, col: hp < 50 ? '#ff3b3b' : hp < 95 ? '#f0b440' : '#a8d08d' }, chips } };
  },
  hudLine() { if (!this.inRound()) return 'SEARCH & DESTROY'; const planted = this.bomb.st === 'planted'; return `R${this.round} ${this.sc.R}-${this.sc.B} · ${planted ? '\uE026 ' : ''}${fmt(planted ? this.bombAt - this.clock : this.endsAt - this.clock)}`; },
  // ---- little messages
  toast(s) { this.pop(s, '#f0b440'); if (this.g.renderer.xr.isPresenting) this.g.showBanner(s, ''); },
  pop(s, col) { const e = this.popEl; if (!e) return; e.textContent = s; e.style.color = col || '#fff'; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  multiKill(n) { if (n < 2) return; const s = SDW.multi[Math.min(5, n)]; sfx('sd_multi', null, 0.9); track('sdMulti'); if (this.g.renderer.xr.isPresenting) { this.g.showBanner(s, ''); return; } const e = this.multiEl; if (!e) return; e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  feed(html, mine) { const d = document.createElement('div'); d.innerHTML = html; if (mine) d.className = 'me'; this.feedEl.prepend(d); const most = innerWidth < 760 || innerHeight < 500 ? 3 : 5; while (this.feedEl.children.length > most) this.feedEl.lastChild.remove(); if (innerHeight > innerWidth) { const fh = this.feedEl.clientHeight + 1; for (const c of this.feedEl.children) c.style.visibility = c !== d && c.offsetTop + c.offsetHeight > fh ? 'hidden' : ''; } setTimeout(() => d.classList.add('old'), 6500); setTimeout(() => d.remove(), 7400); },
  feedKill(K, V, ico, hs, as) { const n = (f) => `${pdot(this.net, this.me, f)}<span class="${f.team}">${esc(f.name.replace(/^\uE027 /, '\uE027'))}</span>`; const ass = as && as.length ? ` <small>+ ${as.map(a => esc(a.name.replace(/^\uE027 /, ''))).join(', ')}</small>` : '';
    this.feed(K ? `${n(K)}${ass} ${ico}${hs ? '\uE06A' : ''} ${n(V)}` : `${ico} ${n(V)}`, (K && K.id === this.me) || V.id === this.me || (as || []).some(a => a.id === this.me)); },
  // (scr: a menu-type screen, the round's end or the death recap, rather than a passing popup; ms 0: up until something else shuts it)
  splash(col, html, ms, scr) { const sp = this.splashEl; if (!sp) return; if (scr) this.only(scr); this.scr = scr || null; sp.style.color = col; sp.style.setProperty('--sp-ac', sp.style.color); sp.innerHTML = `<div>${html}</div>`; sp.classList.toggle('scr', !!scr); sp.classList.remove('on'); void sp.offsetWidth; sp.classList.add('on'); clearTimeout(this.splashT); if (ms !== 0) this.splashT = setTimeout(() => { sp.classList.remove('on'); this.scr = null; }, ms || 2500); },
  // ONE SCREEN AT A TIME: a menu-type screen (the shop, the scoreboard, the round's end, the death recap) shuts whichever
  // other one is up as it opens, never stacks on it; PAUSE is over them all (body.paused hides them, CSS)
  only(k) {
    if (k !== 'shop' && this.pickOpen) this.closePicker();
    if (k !== 'board' && this.boardOn) this.showBoard(false);
    if (this.scr && k !== this.scr && this.splashEl) { this.splashEl.classList.remove('on'); clearTimeout(this.splashT); }
    this.scr = null;
  },
  // between rounds (a phone or computer): the round's end screen stays up the whole time, back when the scoreboard's let
  // go, counting down to the next round (it goes as the next round's shop opens); a dark retro tint behind any screen
  screenTick(xr) {
    const sp = this.splashEl; if (!sp) return;
    if (this.phase !== 'post') { if (this.scr === 'end') { sp.classList.remove('on'); this.scr = null; } }
    else if (!xr) { if (this.scr !== 'end' && !this.boardOn && !this.pickOpen && this.endShown && !this.rep.busy()) this.splash(...this.endShown, 0, 'end');
      const b = sp.querySelector('.nx b'), n = String(Math.max(1, Math.ceil(this.endsAt - this.clock))); if (b && b.textContent !== n) b.textContent = n; }
    const tint = !xr && !!((this.pickOpen && !this.shop3d) || this.boardOn || (this.scr && sp.classList.contains('on')) || this.phase === 'over');
    if (tint !== this.tintOn) { this.tintOn = tint; document.body.classList.toggle('sd-menu', tint); }
    if (xr && this.phase === 'post' && !this.panel.open) { const b = this.boardScreen(); b.sdBoard = false; b.sdPost = true; b.update = () => { if (this.phase !== 'post') b.quit = true; }; this.panel.show(b, { canClose: true }); }      // (a headset: the scoreboard, counting down)
    if (xr && !this.dimVR) { this.dimVR = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ color: 0x05030c, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false })); this.dimVR.position.z = -0.02; this.dimVR.renderOrder = 63; this.panel.mesh.add(this.dimVR); }      // (and a dim panel behind whatever's on the panel: it goes with it)
  },
  roundSplash(m) {
    const me = this.mine(); if (!me) return; const att = me.team === this.att, mates = [...this.F.values()].filter(f => f.team === me.team);
    const sw = m.sw ? '<p class="sm">HALF TIME: THE SIDES HAVE SWAPPED (AND EVERYONE\'S MONEY\'S BACK TO THE START)</p>' : '';
    this.splash(att ? '#ff9f1c' : '#4fc3ff', `<p>ROUND ${this.round} · ${TM('R')} ${this.sc.R} – ${this.sc.B} ${TM('B')}</p><h1>${att ? svg('bomb') + ' YOU ARE ATTACKING' : svg('target') + ' YOU ARE DEFENDING'}</h1><p>${att ? 'PLANT THE BOMB AT A OR B' : 'STOP THE BOMB: GUARD A AND B'}</p><p>${TM(me.team)}${TEAMS[me.team].short}</p>${sw}<div class="imgs">${mates.slice(0, 6).map(f => `<img src="${pic(f.char)}" alt="">`).join('')}</div>${this.bomb.id === this.me ? `<p>${svg('bomb')} YOU'RE CARRYING ${SDW.bomb}</p>` : ''}`, 2600);
    sfx('sd_round', null, 1); if (this.g.renderer.xr.isPresenting) this.g.showBanner(`ROUND ${this.round} · ${att ? 'ATTACK' : 'DEFEND'}`, 'Y: THE SHOP');
  },
  // a round over: who won and how, every round so far, the MVP, what you've earned
  roundEndSplash(win, why, mvp, mw, earned, last, film) {
    const W = { wiped: win === this.att ? 'THE DEFENDERS ARE ALL OUT' : 'THE ATTACKERS ARE ALL OUT', boom: SDW.bomb + ' WENT OFF', defused: SDW.bomb + ' WAS DEFUSED', time: 'TIME! NO PLANT' }[why] || '';
    this.endShown = [TEAMS[win].col, `<p>ROUND ${this.round} · ${esc(W)}</p><h1>${TM(win)}${TEAMS[win].short} WIN</h1><div class="sc"><b style="color:${TEAMS.R.col}">${this.sc.R}</b> – <b style="color:${TEAMS.B.col}">${this.sc.B}</b></div><div class="hist">${this.hist.map(e => `<i class="${e[0]}">${WHY[e[1]] || '•'}</i>`).join('')}</div>`
      + (mvp ? `<div class="mvp"><img src="${pic(mvp.char)}" alt=""><div><b>${svg('star')} ROUND MVP: ${nm(mvp)}</b><span>${esc(mw)}</span></div></div>` : '')
       + (last ? '' : this.round === this.half ? '<p class="sm">HALF TIME NEXT: SIDES SWAP</p>' : '') + `<p class="nx">${last ? 'FULL TIME IN' : 'NEXT ROUND IN'} <b>${Math.max(1, Math.ceil(this.endsAt - this.clock))}</b></p>`];
    if (!film) this.splash(...this.endShown, 0, 'end');      // (film: the kill that won it first, then this: screenTick)
    if (mvp && mvp.id === this.me) { sfx('sd_mvp', null, 0.9); track('sdMvp'); }
  },
  // THE HIT MARKER: four little ticks round the middle and a dry tick in your ear, white for a hit, gold for a headshot,
  // bigger and red for a kill (owner, 2026-12-04: "more clear when you hit someone"). `guess`: your own shot has just
  // landed on someone (shown at once, not a round trip later); the host's word on it then only shows again if it's more
  // (a headshot it didn't guess, a kill). -> true if it showed
  hitMarker(kill, hs, guess) { const e = this.hmEl; if (!e) return false; const now = performance.now();
    if (!guess && !kill && now - (this.hmGuess || 0) < 450 && (!hs || this.hmGuessHs)) return false;
    if (guess) { this.hmGuess = now; this.hmGuessHs = !!hs; }
    const c = (kill ? 'kill ' : '') + (hs ? 'hs ' : ''); e.className = c; void e.offsetWidth; e.className = c + 'on';
    if (now - (this.hmTickT || 0) > 55 || kill) { this.hmTickT = now; sfx(kill ? 'sd_hittick_kill' : hs ? 'sd_hittick_hs' : 'sd_hittick', null, kill ? 0.9 : 0.75); }
    const P = this.g.player; for (const h of P.hands || []) if (h.handedness === 'right') h.pulse && h.pulse(kill ? 1 : 0.5, kill ? 120 : 40); return true; },
  // shot: a red flash, an arc pointing at whoever did it, a jolt
  hurt(d, p, hs, by) {
    this.flashEl.className = ''; void this.flashEl.offsetWidth; this.flashEl.className = 'on'; sfx('sd_hurt', null, 0.9);
    const P = this.g.player; for (const h of P.hands || []) h.pulse && h.pulse(0.7, 90); const pk = Math.min(1, 0.25 + d / 60) * (hs ? 1.6 : 1);      // (the flinch: your view's punched, harder for a bigger hit, hardest in the head)
    if (P.flatMode) { P.flatPitch = Math.max(-1.35, Math.min(1.35, P.flatPitch + (0.02 + Math.random() * 0.035) * pk)); P.flatYaw += (Math.random() - 0.5) * 0.05 * pk; } this.vmKickV = (this.vmKickV || 0) + pk * 0.8;
    let from = Array.isArray(p) && p.length === 3 ? new THREE.Vector3(p[0], p[1], p[2]) : this.headOf(by, new THREE.Vector3());
    if (from) { const h = P.head, a = Math.atan2(-(from.x - h.x), -(from.z - h.z)), el = document.createElement('div'); el.className = 'arc'; this.dirEl.appendChild(el); this.dmgDirs.push({ el, a, t: this.clock }); while (this.dmgDirs.length > 4) this.dmgDirs.shift().el.remove(); }
    if (this.g.renderer.xr.isPresenting && this.mine()) this.g.showBanner(`\uE028 ${Math.ceil(this.mine().hp)}`, hs ? 'HEADSHOT!' : 'YOU\'RE HIT!');
  },
  // out: who got you, with what, from how far, how much they had left; what you did to them and they did to you.
  // Then (a phone or computer) a look at them before you watch your team
  died(K, g, hs, why, ds) {
    this.my.firing = false; this.my.ads = false; this.endAct(); this.cancelReload(); sfx('sd_dead', null, 1);
    const verb = why === 'boom' ? SDW.boomBy : why === 'left' ? 'OUT' : g ? SDW.verb[g.id] || (g.slot === 'S' ? 'SHOT' : 'GUNNED DOWN') : 'OUT', who = K && K.id !== this.me ? K.name.replace(/^\uE027 /, '') : null;
    let rec = ''; if (who) { const gave = this.dmgLog.filter(e => e.by === this.me && e.v === K.id), took = this.dmgLog.filter(e => e.by === K.id && e.v === this.me), sum = (a) => Math.round(a.reduce((s, e) => s + e.d, 0)), zones = (a) => { const z = [0, 0, 0]; a.forEach(e => z[e.z]++); return [z[1] ? `${z[1]} HEAD` : '', z[0] ? `${z[0]} BODY` : '', z[2] ? `${z[2]} LEGS` : ''].filter(Boolean).join(' · ') || '—'; };
      rec = `<div class="rec"><span>THEY DID</span><span>${sum(took)} IN ${took.length} HIT${took.length === 1 ? '' : 'S'} (${zones(took)})</span><span>YOU DID</span><span>${sum(gave)} IN ${gave.length} HIT${gave.length === 1 ? '' : 'S'}</span><span>THEY'RE ON</span><span>${Math.ceil(K.hp)} \uE028</span></div>`; }
    this.splash('#ff5252', `<p>\uE065 YOU'RE OUT FOR THE ROUND</p><h1>${verb}${who ? ' BY ' + esc(who.toUpperCase()) : '!'}</h1>${K && K.id !== this.me ? `<div class="imgs"><img src="${pic(K.char)}" alt=""></div><p>${g ? g.icon + ' ' + esc(g.name) : ''}${hs ? ' · \uE06A HEADSHOT' : ''}${ds ? ` · ${ds}m` : ''}</p>${rec}` : ''}<p class="sm">You're watching your team now. Back next round.</p>`, 3600, 'recap');
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(`${verb}${who ? ' BY ' + who.toUpperCase() : ''}`, 'WATCHING · BACK NEXT ROUND');
    this.spect = null; this.deathCam = who && this.g.player.flatMode && !this.g.renderer.xr.isPresenting ? { by: K.id, at: this.g.player.head.clone(), t0: this.clock } : null; if (!this.deathCam) this.doWatch(true);
  },
};
