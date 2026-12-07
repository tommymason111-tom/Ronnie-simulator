// SEARCH AND DESTROY: what you see and press (mixed into the game in snd.js). The HUD on a phone or computer (score
// bar with every round so far, ammo with the fire mode and both your guns, health is the top-left box, kill feed with
// headshots, wallbangs and assists, crosshair that opens up as your aim blooms, hit markers, where a hit came from,
// the low health red edge, the countdown to GO), the buttons (FIRE, RELOAD, AIM, SWAP, PLANT/DEFUSE/TAKE, SHOP, WATCH),
// the keys, the SHOP (a screen of cards on a phone or computer, a panel in VR), the SCOREBOARD (held: the score bar on a
// phone, TAB, the left stick in a headset), the death recap, and the round's start and end (the MVP, the money).
import * as THREE from 'three';
import { sfx } from './audio.js';
import { track } from './awards.js';
import { rr, txt } from './impgames.js';
import { MapView } from './minimap.js';
import { svg } from './menuart.js';
import { pcolDot, pcolOf } from './pcolors.js';      // (each player's own colour: a dot by their name, the team's colour stays the team's)      // (drawn icons on its menus, not emoji)
import { viewW, viewH } from './perf.js';      // (the screen's size without a layout)
import { HP, GUNS, GUN, PRIMARIES, SIDEARMS, FREE_GUN, gunBars, drawGunArt, foodGuns, PERKS, money, newGun, TEAMS, SDW } from './sndkit.js';

// (the teams' names, the kill verbs and the multi-kill calls: sndkit.js, food or not)
const WHY = Object.assign(Object.create(null), { wiped: svg('skull'), boom: svg('bomb'), defused: svg('check'), time: svg('clock') });
const TM = (t) => `<i class="tm ${t === 'B' ? 'B' : 'R'}"></i>`;      // (a team's colour chip)
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const CARD_ART = new Map();      // (the shop cards' gun pictures, by look and gun)
const pic = (c) => `./assets/portraits/${esc(String(c || 'ronnie').replace(/[^a-z0-9_]/gi, ''))}.webp`;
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
#sd-hp s { display: block; width: min(26vw, 120px); height: 8px; border-radius: 5px; background: rgba(0,0,0,0.55); border: 2px solid #fff; overflow: hidden; text-decoration: none; } #sd-hp s u { display: block; height: 100%; background: #a8d08d; } #sd-hp.low s u { background: #ff3b3b; } #sd-hp em { font-style: normal; color: #4fc3ff; font-size: 11px; }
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
@keyframes sdpop { 0% { opacity: 0; transform: translateX(-50%) scale(0.6); } 12% { opacity: 1; transform: translateX(-50%) scale(1.08); } 22% { transform: translateX(-50%) scale(1); } 75% { opacity: 1; } 100% { opacity: 0; transform: translateX(-50%) translateY(-18px); } }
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
#sd-pick { position: fixed; inset: 0; z-index: 60; display: none; pointer-events: none; font-family: "Arial Black", Arial, sans-serif; color: #fff; }
#sd-pick.on { display: block; } #sd-pick > div { position: absolute; left: max(8px, env(safe-area-inset-left)); right: max(8px, env(safe-area-inset-right)); box-sizing: border-box; pointer-events: auto; touch-action: none; background: linear-gradient(rgba(40,20,70,0.95), rgba(10,8,24,0.96)); border: 3px solid #f0b440; border-radius: 16px; animation: sdin .2s ease-out; }
@keyframes sdin { from { opacity: 0; transform: translateY(8px); } }
#sd-pick .hd { top: calc(max(10px, env(safe-area-inset-top)) + 48px); height: 44px; padding: 3px 10px 4px; text-align: center; overflow: hidden; display: flex; flex-direction: column; gap: 2px; border-width: 2px; border-radius: 12px; }
#sd-pick .hd h2 { margin: 0; font-size: 12px; line-height: 16px; color: #f0b440; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sd-pick .hd .cash { color: #a8d08d; }
#sd-pick .warn { padding: 0 6px; line-height: 13px; border-radius: 6px; background: rgba(255,59,59,0.22); color: #f0b440; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sd-pick .warn.hot { background: #c62828; color: #fff; animation: sdblink .5s infinite alternate; }
#sd-pick .tbar { height: 3px; border-radius: 3px; background: rgba(255,255,255,0.15); overflow: hidden; flex: none; } #sd-pick .tbar u { display: block; height: 100%; background: linear-gradient(90deg, #a8d08d, #f0b440, #ff3b3b); width: 100%; }
#sd-pick > .view { display: none; top: calc(max(10px, env(safe-area-inset-top)) + 98px); height: min(130px, 16vh); background: none; border: 2px solid #f0b440; border-radius: 12px; pointer-events: none; animation: none; } #sd-pick.det > .view { display: block; }      /* (see-through: the game draws the turning gun in it) */
#sd-pick .view b { position: absolute; left: 6px; top: 4px; font-size: 10px; color: #111; background: #f0b440; border-radius: 6px; padding: 1px 6px; z-index: 1; }
#sd-pick .bt { bottom: max(8px, env(safe-area-inset-bottom)); max-height: calc(30vh - max(8px, env(safe-area-inset-bottom)) - 4px); padding: 8px; display: flex; flex-direction: column; gap: 6px; overflow: hidden; }
#sd-pick .lb { font-size: 11px; color: #f0b440; letter-spacing: 1px; text-align: center; }
#sd-pick .types, #sd-pick .list, #sd-pick .dv { display: none; } #sd-pick.st-types .types { display: grid; } #sd-pick.st-list .list { display: flex; } #sd-pick.det .dv { display: flex; } #sd-pick.det .types, #sd-pick.det .list, #sd-pick.det .go { display: none; }
#sd-pick .types { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
#sd-pick .tile { position: relative; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 6px 2px; border-radius: 12px; border: 2px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.08); color: #fff; font: inherit; cursor: pointer; min-width: 0; }
#sd-pick .tile b { font-size: 20px; font-weight: normal; line-height: 1.1; display: block; width: 100%; } #sd-pick .tile b canvas { display: block; width: 100%; max-width: 110px; height: auto; margin: 0 auto; } #sd-pick .tile span { font-size: 10px; letter-spacing: .5px; } #sd-pick .tile small { font-size: 8px; color: #c3cad6; } #sd-pick .tile.cur { border-color: #a8d08d; background: rgba(168,208,141,0.18); }
#sd-pick .list { flex-direction: column; gap: 6px; } #sd-pick .grid { display: flex; gap: 6px; justify-content: center; } #sd-pick .grid .card[hidden] { display: none; }
#sd-pick .card { position: relative; display: flex; flex-direction: column; align-items: stretch; gap: 2px; padding: 4px 5px 5px; border-radius: 12px; border: 3px solid rgba(255,255,255,0.25); background: linear-gradient(160deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03)); color: #fff; font: inherit; text-align: left; cursor: pointer; min-width: 0; flex: 0 1 120px; }
#sd-pick .card:active, #sd-pick .tile:active { transform: scale(0.97); } #sd-pick .card.cur { border-color: #a8d08d; background: linear-gradient(160deg, rgba(168,208,141,0.25), rgba(168,208,141,0.06)); } #sd-pick .card.no { filter: grayscale(0.85) brightness(0.7); }
#sd-pick .card canvas { width: 100%; height: 38px; display: block; } #sd-pick .card .nm { font-size: 9px; line-height: 1.1; overflow-wrap: anywhere; color: #e8e8f0; }
#sd-pick .card .ty { display: none; } #sd-pick .card .pr { font-size: 12px; color: #a8d08d; } #sd-pick .card.no .pr { color: #ff6b6b; }
#sd-pick .card .tick { position: absolute; right: 4px; top: 2px; font-size: 12px; display: none; } #sd-pick .card.cur .tick { display: block; }
#sd-pick .row2 { display: flex; gap: 8px; justify-content: center; } #sd-pick .row2 button, #sd-pick .go { padding: 7px 16px; border-radius: 16px; border: 3px solid #fff; color: #fff; font: 900 13px "Arial Black", Arial, sans-serif; cursor: pointer; } #sd-pick .go { background: #2e7d32; align-self: center; } #sd-pick .tb { background: #455a64; }
#sd-pick .dv { flex-direction: column; align-items: center; gap: 4px; } #sd-pick .dv h3 { margin: 0; font-size: 14px; text-align: center; } #sd-pick .dv p { margin: 0; font-size: 10px; color: #c3cad6; text-align: center; } #sd-pick .dv .ln { display: none; }
#sd-pick .dv .st { width: min(520px, 100%); display: grid; grid-template-columns: 76px 1fr 50px; gap: 2px 6px; align-items: center; font-size: 9px; } #sd-pick .dv .st s { display: block; height: 7px; border-radius: 4px; background: rgba(255,255,255,0.15); overflow: hidden; text-decoration: none; } #sd-pick .dv .st s u { display: block; height: 100%; } #sd-pick .dv .st em { font-style: normal; color: #c3cad6; text-align: right; }
#sd-pick .dv .bt2 { display: flex; gap: 10px; } #sd-pick .dv .bt2 button { padding: 7px 16px; border-radius: 16px; border: 3px solid #fff; font: 900 13px "Arial Black", Arial, sans-serif; color: #fff; cursor: pointer; } #sd-pick .dv .buy { background: #2e7d32; } #sd-pick .dv .buy.no { background: #555; } #sd-pick .dv .back { background: #455a64; }
@media (min-aspect-ratio: 1/1), (min-width: 701px) { #sd-pick .hd, #sd-pick > .view { right: auto; width: min(340px, 44vw); } #sd-pick > .view { height: min(150px, calc(100vh - 170px)); } #sd-pick .bt { left: auto; width: min(520px, 52vw); max-height: calc(100vh - 70px); top: calc(max(10px, env(safe-area-inset-top)) + 48px); bottom: auto; } }
/* the shop takes the whole screen (PAUSE stays on top of it, and the pause menu over the shop) */
#sd-pick.on { background: linear-gradient(rgba(6,4,18,0.55), rgba(6,4,18,0.82)); } body.sd-picking #menu-btn { z-index: 61; } body.paused #sd-pick, body.rc-on #sd-pick { display: none !important; }      /* (the READY card for a new game: the shop sat over its START and CANCEL on an upright phone) */
@media (max-aspect-ratio: 1/1) and (max-width: 700px) { #sd-pick .bt { top: calc(max(10px, env(safe-area-inset-top)) + 98px); max-height: none; padding: 10px; gap: 10px; overflow-y: auto; touch-action: pan-y; } #sd-pick.det .bt { top: calc(max(10px, env(safe-area-inset-top)) + 104px + min(130px, 16vh)); }
  #sd-pick .types { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } #sd-pick .tile { padding: 16px 4px; gap: 4px; } #sd-pick .tile b { font-size: 36px; } #sd-pick .tile span { font-size: 13px; } #sd-pick .tile small { font-size: 10px; }
  #sd-pick .lb { font-size: 13px; } #sd-pick .grid { flex-wrap: wrap; gap: 8px; } #sd-pick .card { flex: 0 1 calc(50% - 4px); padding: 6px; } #sd-pick .card canvas { height: auto; aspect-ratio: 300 / 110; } #sd-pick .card .nm { font-size: 11px; }
  #sd-pick .go, #sd-pick .row2 { margin-top: auto; } #sd-pick .go { padding: 11px 34px; font-size: 15px; } #sd-pick .dv h3 { font-size: 18px; } #sd-pick .dv p { font-size: 12px; } #sd-pick .dv .st { font-size: 11px; gap: 7px 8px; } #sd-pick .dv .st s { height: 9px; } #sd-pick .dv .ln { display: block; } }
@media (min-aspect-ratio: 1/1), (min-width: 701px) { #sd-pick .bt { bottom: max(8px, env(safe-area-inset-bottom)); max-height: none; overflow-y: auto; } }
/* PICKING TEAMS: over everything (bar PAUSE) until you're stood at your team's spot */
#sd-teams { position: fixed; inset: 0; z-index: 62; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; box-sizing: border-box; text-align: center; color: #fff; font-family: "Arial Black", Arial, sans-serif; background: radial-gradient(circle at 50% 40%, #3a1458, #0a0818 75%); }
#sd-teams.on { display: flex; } body.sd-teams #menu-btn { z-index: 63; } #sd-teams .tb { font-size: 60px; animation: sdteams .6s ease-in-out infinite alternate; } #sd-teams small { font-size: 12px; color: #c3cad6; letter-spacing: 2px; }
#sd-teams h1 { margin: 0; font-size: clamp(26px, 8vw, 42px); color: #f0b440; } #sd-teams .vs { display: flex; gap: 12px; align-items: center; font-size: 15px; } #sd-teams .R { color: #ff5a3d; } #sd-teams .B { color: #3da5ff; } #sd-teams i { font-style: normal; color: #c3cad6; font-size: 12px; } #sd-teams p { margin: 0; font-size: 12px; color: #c3cad6; }
@keyframes sdteams { to { transform: scale(1.12) rotate(-8deg); } }
@media (max-width: 375px) and (max-aspect-ratio: 1/1) { #sd-ui { --F: 78px; --S: 52px; --R: 76px; } }      /* (a narrow upright phone, 360 wide: the SHOP button sat on the stick) */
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
@media (min-width: 701px) and (min-height: 600px) { #sd-splash { max-height: calc(100dvh - 110px); }
  body.sd-picking #sd-splash:not(.scr) { left: max(8px, env(safe-area-inset-left)); transform: none; width: min(340px, 44vw); top: calc(max(10px, env(safe-area-inset-top)) + 100px); max-height: calc(100dvh - 120px); z-index: 61; animation-name: sdin; }      /* (the round's start beside the shop, under its header: never under the shop) */
  #sd-pick .bt { bottom: auto; max-height: calc(100vh - 70px); max-height: calc(100dvh - 70px); padding: 10px; gap: 8px; } #sd-pick .tile { padding: 14px 4px; gap: 3px; } #sd-pick .tile b { font-size: 32px; } #sd-pick .tile span { font-size: 12px; } #sd-pick .tile small { font-size: 9px; }      /* (a tablet or a big screen: the shop's as tall as it needs, with bigger things to press) */
  #sd-pick .card { flex-basis: 150px; padding: 6px; } #sd-pick .card canvas { height: 54px; } #sd-pick .card .nm { font-size: 11px; } #sd-pick .card .pr { font-size: 14px; } #sd-pick .go, #sd-pick .row2 button, #sd-pick .dv .bt2 button { padding: 10px 22px; font-size: 15px; } #sd-pick .dv h3 { font-size: 17px; } #sd-pick .dv p { font-size: 12px; } #sd-pick .dv .st { font-size: 11px; gap: 5px 8px; } #sd-pick .dv .ln { display: block; }
  body.sd-picking.sd-touch #sd-splash:not(.scr) { pointer-events: none; } body.sd-picking #sd-splash h1 { font-size: 24px; } body.sd-picking #sd-splash > div { padding: 10px 12px; } }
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

const _pc = new THREE.Vector3(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3();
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
    tap(this.B.reload, () => this.doReload()); tap(this.B.aim, () => this.toggleAds()); tap(this.B.swap, () => this.swapGun()); tap(this.B.watch, () => this.doWatch()); tap(this.B.view, () => this.toggleView()); tap(this.B.guns, () => this.openPicker());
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
    this.teamsEl = el('sd-teams'); this.teamsEl.innerHTML = `<div class="tb">\uE080</div><small>SEARCH &amp; DESTROY</small><h1>PICKING TEAMS…</h1><div class="vs"><b class="R">${esc(TEAMS.R.short)}</b><i>VS</i><b class="B">${esc(TEAMS.B.short)}</b></div><p>${this.host ? 'Dealing out the sides' : 'Waiting for the host'}</p>`;
    { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#1a0c30'; rr(c, 4, 4, 504, 248, 28); c.fill(); c.lineWidth = 6; c.strokeStyle = '#f0b440'; rr(c, 4, 4, 504, 248, 28); c.stroke();
      txt(c, '\uE080 SEARCH & DESTROY', 256, 64, 26, '#c3cad6'); txt(c, 'PICKING TEAMS…', 256, 130, 50, '#f0b440'); txt(c, `${TEAMS.R.short}  VS  ${TEAMS.B.short}`, 256, 196, 24, '#fff');
      const tx = new THREE.CanvasTexture(cv), dark = document.createElement('canvas'); dark.width = dark.height = 4; const dc = dark.getContext('2d'); dc.fillStyle = '#0a0818'; dc.fillRect(0, 0, 4, 4); tx.colorSpace = THREE.SRGBColorSpace;
      const room = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dark), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })), card = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false }));
      room.renderOrder = 998; card.renderOrder = 999; card.position.set(0, 0, -1.2); this.coverVR = new THREE.Group(); this.coverVR.add(room, card); this.coverVR.traverse(o => { o.frustumCulled = false; }); this.coverVR.visible = false; this.g.camera.add(this.coverVR); }
    this.covering = true; this.coverTick(this.g.renderer.xr.isPresenting);
    this.topEl = el('sd-top'); this.crossEl = el('sd-cross'); this.crossEl.innerHTML = '<i class="t u"></i><i class="t d"></i><i class="t l"></i><i class="t r"></i><i class="dot"></i><i class="nf">\uE05B TEAM-MATE</i>'; this.hmEl = el('sd-hm'); this.hmEl.innerHTML = '<i></i><i></i><i></i><i></i>';
    this.dirEl = el('sd-dir'); this.vigEl = el('sd-vig'); this.flashEl = el('sd-flash'); this.deadEl = el('sd-dead'); this.progEl = el('sd-prog'); this.progEl.innerHTML = '<div class="ring"><b>\uE026</b></div><span>PLANTING</span>';
    this.popEl = el('sd-pop'); this.multiEl = el('sd-multi'); this.countEl = el('sd-count'); this.feedEl = el('sd-feed'); this.leftEl = el('sd-left'); this.noteEl = document.createElement('div'); this.noteEl.id = 'sd-note'; this.leftEl.append(this.noteEl); this.hpEl = el('sd-hp'); this.hpEl.innerHTML = '<span>\uE028 <b>150</b></span><s><u></u></s><em></em>'; this.splashEl = el('sd-splash'); this.tintEl = el('sd-tint'); this.scopeEl = el('sd-scope'); this.scopeEl.innerHTML = '<i class="rg"></i><i class="h"></i><i class="v"></i>' + [-3, -2, -1, 1, 2, 3].map(k => `<i class="tk" style="transform:translate(${k * 7}vmin,0)"><b style="left:-1px;top:-6px;width:2px;height:12px"></b></i><i class="tk" style="transform:translate(0,${k * 7}vmin)"><b style="left:-6px;top:-1px;width:12px;height:2px"></b></i>`).join('') + '<i class="md"></i><i class="dt"></i><i class="rd">ZOOM ×3.6</i>'; this.adotEl = el('sd-adot'); this.marksEl = el('sd-marks'); this.pickEl = el('sd-pick'); this.boardEl = el('sd-board'); this.endEl = el('sd-end');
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
      else if (/^Digit[1-9]$/.test(k)) { if (!down || e.repeat) return; const n = +k.slice(5); if (this.pickOpen) { const G = SHOP_ORDER[n - 1]; if (G) this.pickGun(G.id); } else if (n <= 2) this.switchTo(n === 1 ? 'P' : 'S'); }
      else return; e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('keydown', this.onKey, true); window.addEventListener('keyup', this.onKey, true);
    this.g.player.sprint = false;
  },
  coverTick(xr) { const on = !!this.covering; if (this.teamsEl.classList.contains('on') !== (on && !xr)) { this.teamsEl.classList.toggle('on', on && !xr); document.body.classList.toggle('sd-teams', on && !xr); } this.coverVR.visible = on && xr; },
  coverOff() { this.covering = false; this.coverTick(false); },
  disposeUI() {
    if (this.map) { this.map.dispose(); this.map = null; }
    for (const e of [this.teamsEl, this.leftEl, this.hpEl, this.ui, this.style, this.topEl, this.crossEl, this.dirEl, this.vigEl, this.flashEl, this.deadEl, this.progEl, this.popEl, this.multiEl, this.countEl, this.feedEl, this.splashEl, this.tintEl, this.scopeEl, this.adotEl, this.marksEl, this.pickEl, this.boardEl, this.endEl, this.crouchEl, this.hmEl]) e && e.remove();
    if (this.onObs) { this.onObs.disconnect(); this.onObs = null; } document.body.classList.remove('snd', 'sd-touch', 'sd-alive', 'sd-over', 'sd-again', 'sd-picking', 'sd-teams', 'sd-scoped', 'sd-team-R', 'sd-team-B', 'sd-menu', 'sd-pick-on', 'sd-board-on', 'sd-splash-on'); clearInterval(this.againT); window.removeEventListener('keydown', this.onKey, true); window.removeEventListener('keyup', this.onKey, true);
    const cv = this.g.renderer.domElement; cv.removeEventListener('pointerdown', this.onMouse); window.removeEventListener('pointerup', this.onMouseUp); cv.removeEventListener('contextmenu', this.onCtx); cv.removeEventListener('wheel', this.onWheel);
    clearInterval(this.pickTimer); clearTimeout(this.amT); clearTimeout(this.boardT); if (this.pv) this.g.camera.remove(this.pv.g); if (this.coverVR) this.g.camera.remove(this.coverVR);
  },
  // a tap on the picture (main.js, from touch.js): on a phone, a shot at what you tapped (a mouse has already fired)
  tap(x, y) { if (performance.now() - (this.mouseAt || -1e9) < 800) return; if (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0)) return; this.fire(x, y); },

  // ------------------------------------------------------------------ the shop (every round)
  openPicker() {
    const me = this.mine(); if (!me || (this.phase !== 'buy' && this.phase !== 'wait')) return;
    if (this.g.renderer.xr.isPresenting || !this.g.player.flatMode) { if (!this.panel.open || !this.panel.cur.sdPick) this.panel.show(this.pickerScreen(), { canClose: true }); return; }
    this.only('shop'); const el = this.pickEl; this.pickOpen = true; this.g.player.menuLock = true; this.my.ads = false; document.body.classList.add('sd-picking');
    // a card each: the picture, its TYPE, the name small, the price
    const card = (G) => `<button class="card" data-g="${G.id}" style="border-color:${G.col}66"><span class="tick">${svg('check')}</span><canvas width="300" height="110"></canvas><span class="ty">${G.type}</span><span class="nm">${esc(G.name)}</span><span class="pr">${G.cost ? money(G.cost) : 'FREE'}</span></button>`;
    const TYPES = [...new Set(SHOP_ORDER.map(G => G.type))], tile = (t) => { const gs = SHOP_ORDER.filter(G => G.type === t); return `<button class="tile" data-t="${t}" type="button"><b data-art="${gs[0].id}"></b><span>${t}</span><small>${gs.length} GUN${gs.length > 1 ? 'S' : ''}</small></button>`; };
    el.innerHTML = `<div class="hd"><h2>${svg('cart')} ROUND ${this.round} · <span class="cash"></span></h2><div class="warn"></div><div class="tbar"><u></u></div></div><div class="view"><b></b></div>
<div class="bt"><div class="types">${TYPES.map(tile).join('')}</div><div class="list"><div class="lb"></div><div class="grid">${SHOP_ORDER.map(card).join('')}</div><div class="row2"><button class="tb" type="button">\uE050 TYPES</button></div></div>
<div class="dv"><h3></h3><p class="kd"></p><div class="st"></div><p class="ln"></p><div class="bt2"><button class="back" type="button">\uE050 BACK</button><button class="buy" type="button">BUY</button></div></div><button class="go" type="button">\uE04A DONE</button></div>`;
    el.className = 'on st-types';
    el.querySelectorAll('.tile').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.shopType(b.dataset.t); }));
    el.querySelector('.tb').addEventListener('click', (e) => { e.stopPropagation(); this.shopType(null); });
    // (each card's picture drawn once and its canvas put back in the new card every round: twelve new canvases, each
    // with its own drawing context, every time the shop opened was a freeze between rounds on a phone)
    el.querySelectorAll('.card canvas').forEach((c) => { const k = (foodGuns() ? 'f' : 'r') + c.closest('.card').dataset.g; let a = CARD_ART.get(k);
      if (!a) { a = c; drawGunArt(c.getContext('2d'), c.closest('.card').dataset.g, 6, 4, 288, 102); CARD_ART.set(k, a); } else c.replaceWith(a); });
    // (each type's tile: a small picture of its first gun, drawn once and kept like the cards')
    el.querySelectorAll('.tile b[data-art]').forEach((b) => { const k = 't' + (foodGuns() ? 'f' : 'r') + b.dataset.art; let a = CARD_ART.get(k);
      if (!a) { a = document.createElement('canvas'); a.width = 150; a.height = 55; drawGunArt(a.getContext('2d'), b.dataset.art, 3, 2, 144, 51); CARD_ART.set(k, a); } b.appendChild(a); });
    el.querySelectorAll('.card').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.showDetail(b.dataset.g); }));
    el.querySelector('.go').addEventListener('click', (e) => { e.stopPropagation(); this.my.picked = true; sfx('tap', null, 0.5); this.closePicker(); });
    el.querySelector('.dv .back').addEventListener('click', (e) => { e.stopPropagation(); this.showDetail(null); });
    el.querySelector('.dv .buy').addEventListener('click', (e) => { e.stopPropagation(); const id = this.detailG; if (!id) return; this.pickGun(id); this.my.picked = true; this.closePicker(); });      // (taken or equipped: the whole shop shuts, SHOP opens it again)
    clearInterval(this.pickTimer); this.shopRefresh();
    const bar = el.querySelector('.tbar u'), warn = el.querySelector('.warn'), T = Math.max(1, this.endsAt - this.clock);
    // (the warning: when the round goes live: everyone can move, and shoot you, menu or no menu)
    const tick = () => { if (!this.pickOpen) { clearInterval(this.pickTimer); return; } const left = this.endsAt - this.clock; bar.style.width = Math.max(0, Math.min(100, left / T * 100)) + '%';
      const sec = Math.max(0, Math.ceil(left)), txt2 = this.phase === 'wait' ? 'PICKING TEAMS…' : `ENEMIES LIVE IN 0:${String(sec).padStart(2, '0')}`; if (warn.textContent !== txt2) warn.textContent = txt2; warn.classList.toggle('hot', this.phase === 'buy' && left < 6);
      if (this.phase !== 'buy' && this.phase !== 'wait') this.closePicker(); };
    tick(); this.pickTimer = setInterval(tick, 120);
  },
  // the shop's second screen: just the guns of one TYPE (null: back to the types)
  shopType(t) {
    const el = this.pickEl; if (!el) return; this.shopT = t; sfx('tap', null, 0.4); this.showDetail(null); el.classList.toggle('st-types', !t); el.classList.toggle('st-list', !!t);
    if (t) { el.querySelectorAll('.card').forEach(c => { c.hidden = GUN[c.dataset.g].type !== t; }); el.querySelector('.lb').textContent = `${t} · TAP ONE TO LOOK`; }
  },
  // one gun up close: a big picture of it turning round, its numbers as bars, the price, BUY (or EQUIP if it's yours)
  showDetail(id) {
    const el = this.pickEl; if (!el) return; this.detailG = id && GUN[id] ? id : null; el.classList.toggle('det', !!this.detailG); if (!this.detailG) { this.preview(null); return; }
    if (this.shopT !== GUN[id].type) { this.shopT = GUN[id].type; el.classList.remove('st-types'); el.classList.add('st-list'); el.querySelectorAll('.card').forEach(c => { c.hidden = GUN[c.dataset.g].type !== this.shopT; }); el.querySelector('.lb').textContent = `${this.shopT} · TAP ONE TO LOOK`; }
    const G = GUN[id], dv = el.querySelector('.dv'); sfx('tap', null, 0.4);
    el.querySelector('.view b').textContent = G.type; dv.querySelector('h3').textContent = `${G.icon} ${G.name}`; dv.querySelector('.kd').textContent = `${G.kind} · ${G.slot === 'P' ? 'PRIMARY' : 'SIDEARM'} · ${G.modes.map(m => m.toUpperCase()).join(' / ')}`; dv.querySelector('.ln').textContent = G.line;
    const fr = Math.round(60 / G.rate), bars = [['DAMAGE', Math.min(1, (G.proj && G.proj.sdmg ? G.proj.sdmg : G.dmg * G.pellets) / 130), String(G.pellets > 1 ? `${G.dmg}×${G.pellets}` : G.proj && G.proj.sdmg ? `${G.proj.sdmg}\uE064` : G.dmg)], ['FIRE RATE', Math.min(1, 0.065 / G.rate), `${fr}/MIN`], ['RANGE', Math.min(1, (G.fall ? G.fall[1] : G.range) / 120), `${G.range}M`], ['MOBILITY', Math.max(0.05, Math.min(1, (G.move - 0.65) / 0.45)), `×${G.move.toFixed(2)}`], ['MAGAZINE', Math.min(1, G.mag / 100), String(G.mag)]];
    dv.querySelector('.st').innerHTML = bars.map(([n, v, t]) => `<span>${n}</span><s><u style="width:${Math.round(v * 100)}%;background:${G.col}"></u></s><em>${t}</em>`).join('');
    this.shopRefresh(); this.preview(id);
  },
  // the turning gun in the detail view: the real model, drawn by the game itself just in front of the camera, lined up
  // with the window in the screen (nothing new to build: the same materials as the guns in your hands)
  preview(id) {
    const cam = this.g.camera; if (!id) { if (this.pv) { this.pv.g.visible = false; } return; }
    if (!this.pv) { const g = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5a6680 })); bg.renderOrder = 13; /* (depth tested: so it writes depth, and the sky drawn after it can't cover it) */ g.add(bg); g.traverse(o => { o.frustumCulled = false; }); cam.add(g); this.pv = { g, bg, gun: null, id: null, spin: 0 }; }
    const pv = this.pv; if (pv.id !== id) { if (pv.gun) pv.g.remove(pv.gun); const gun = newGun(id), box = new THREE.Box3().setFromObject(gun), c = box.getCenter(new THREE.Vector3()); pv.size = box.getSize(new THREE.Vector3());
      gun.position.sub(c); pv.gun = new THREE.Group(); pv.gun.add(gun); pv.gun.traverse(o => { o.frustumCulled = false; o.renderOrder = 14; }); pv.g.add(pv.gun); pv.id = id; pv.spin = 0; }      // (turned about its middle)
    pv.g.visible = true; this.previewTick(0);
  },
  previewTick(dt) {
    const pv = this.pv; if (!pv || !pv.g.visible) return; const view = this.pickOpen && this.detailG && this.pickEl.querySelector('.view'); if (!view) { pv.g.visible = false; return; }
    // the box's middle and corners as rays out of the camera (through its real projection, whatever its zoom), at 1m deep
    const r = view.getBoundingClientRect(), cv = this.g.renderer.domElement.getBoundingClientRect(), cam = this.g.camera, pi = cam.projectionMatrixInverse;
    const ray = (x, y, out) => { out.set((x - cv.left) / cv.width * 2 - 1, 1 - (y - cv.top) / cv.height * 2, 0.5).applyMatrix4(pi); return out.multiplyScalar(-1 / out.z); };
    const c = ray(r.left + r.width / 2, r.top + r.height / 2, _pc), a = ray(r.left, r.top, _pa), b = ray(r.right, r.bottom, _pb), w1 = b.x - a.x, h1 = a.y - b.y;
    // (it fits the box whichever way it's turned: its longest side across at most 70% of the width, its height in 80% of the box's,
    // and short enough for its depth that its near end, turned at you, never swells past the box)
    const D = 0.6, z = pv.size, L = Math.max(z.x, z.y, z.z, 0.05), sc = Math.min(w1 * D * 0.7 / L, h1 * D * 0.8 / Math.max(z.y + L * 0.25, 0.02), D * 0.5 / L); pv.spin += dt * 0.7;
    pv.g.position.set(0, 0, 0); pv.g.rotation.set(0, 0, 0);
    pv.gun.scale.setScalar(sc); pv.gun.rotation.set(0.25, pv.spin + Math.PI / 2, 0); pv.gun.position.copy(c).multiplyScalar(D);
    const Db = D + L * sc * 0.6 + 0.02; pv.bg.position.copy(c).multiplyScalar(Db); pv.bg.scale.set(w1 * Db * 0.98, h1 * Db * 0.97, 1);
  },
  // the cards: what you've got ticked, what you can't afford greyed, your money; the detail view's button
  shopRefresh() {
    if (!this.pickOpen) return; const el = this.pickEl, me = this.mine(), L = (me && me.load) || {}, c = this.cash[this.me] ?? 0;
    const h = el.querySelector('.hd .cash'); if (h) h.textContent = 'PICK ANY GUN · ALL FREE';
    el.querySelectorAll('.card').forEach(b => { const G = GUN[b.dataset.g], cur = L[G.slot] === G.id, b2 = b.querySelector('.pr'); b.classList.toggle('cur', cur); b.classList.toggle('no', !cur && G.cost > c + this.refundFor(G.slot)); b.style.borderColor = cur ? '' : G.col + '66'; b2.textContent = cur ? '\uE04A IN YOUR HANDS' : ''; });
    el.querySelectorAll('.tile').forEach(b => b.classList.toggle('cur', !!(L.P && GUN[L.P] && GUN[L.P].type === b.dataset.t) || !!(L.S && GUN[L.S] && GUN[L.S].type === b.dataset.t && L.S !== FREE_GUN)));
    const bb = el.querySelector('.dv .buy'); if (bb && this.detailG) { const G = GUN[this.detailG], cur = L[G.slot] === G.id, ok = G.cost <= c + this.refundFor(G.slot); bb.textContent = cur ? (this.my.cur === G.slot ? '\uE04A EQUIPPED' : 'EQUIP') : 'TAKE IT'; bb.classList.toggle('no', !cur && !ok); }
  },
  closePicker() {
    document.body.classList.remove('sd-picking'); if (this.pickOpen) { this.pickOpen = false; this.pickEl.className = ''; this.pickEl.innerHTML = ''; this.shopT = null; this.g.player.menuLock = false; clearInterval(this.pickTimer); this.detailG = null; this.preview(null);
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
  boardRows() {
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
    const el = this.boardEl, mt = this.myTeam(), rows = this.boardRows(); el.classList.toggle('big', this.F.size > 14);      // (a big room: closer rows, clear of the controls)
    const row = (f) => { const c = this.cash[f.id], carry = this.bomb.st === 'carried' && this.bomb.id === f.id && (f.team === mt || this.phase === 'over');
      return `<tr class="${f.team}${f.id === this.me ? ' me' : ''}${f.alive || !this.inRound() ? '' : ' dead'}"><td class="n"><img src="${pic(f.char)}" alt="">${carry ? svg('bomb') : ''}${!f.alive && this.inRound() ? svg('skull') : ''}${pdot(this.net, this.me, f)}${nm(f)}${f.bot ? '<span class="bt">BOT</span>' : ''}</td><td>${f.k || 0}</td><td>${f.d || 0}</td><td>${f.mvp || 0}</td><td>${f.a || 0}</td></tr>`; };
    const head = `<tr><th style="width:50%">PLAYER</th><th>K</th><th>D</th><th>${svg('star')}</th><th style="width:19%">A</th></tr>`;
    const team = (t) => `<div class="tt ${t}">${TM(t)}${TEAMS[t].short} · ${t === this.att ? 'ATTACK' : 'DEFENCE'}</div><table>${head}${rows[t].map(row).join('')}</table>`;
    el.innerHTML = `<div class="hd"><span class="R">${TM('R')} ${this.sc.R}</span><div><small>ROUND ${this.round} · FIRST TO ${this.win}</small>SCOREBOARD</div><span class="B">${this.sc.B} ${TM('B')}</span></div><div class="hist">${this.histHtml()}</div><div class="tms"><div>${team(mt === 'B' ? 'B' : 'R')}</div><div>${team(mt === 'B' ? 'R' : 'B')}</div></div>`;
  },
  // THE MATCH IS OVER: the live HUD and its prompts go; up comes the final scoreboard (both teams, every round), your
  // own game, the awards, and the way on: PLAY AGAIN (the host in a room: everyone's ready check) and back to the room's
  // lobby or the main menu (the same buttons as every other mode's receipt: main.js's #over-again and #over-leave)
  showEnd() {
    const el = this.endEl; if (!el) return; this.showBoard(false); this.closePicker(); document.body.classList.add('sd-over');
    const m = this.overMsg || {}, win = m.win === 'B' ? 'B' : 'R', mt = this.myTeam(), rows = this.boardRows(), room = !!this.net.connected, boss = !room || !!this.net.host;
    const st0 = m.st && Array.isArray(m.st[this.me]) ? m.st[this.me] : [], st = (i) => Number.isFinite(st0[i]) ? st0[i] : 0;
    // (simple and big: the winners, then each team in its colours, best first: name, kills, deaths, MVP stars. MORE adds assists and the bomb)
    const row = (f) => `<tr class="${f.team}${f.id === this.me ? ' me' : ''}"><td class="n">${f.id === this.me ? '\uE004 ' : ''}${pdot(this.net, this.me, f)}${nm(f)}${f.bot ? '<span class="bt">BOT</span>' : ''}</td><td class="k">${f.k || 0}</td><td>${f.d || 0}</td><td class="x">${f.a || 0}</td><td class="x">${(f.pl || 0) + (f.df || 0)}</td><td>${f.mvp ? svg('star') + f.mvp : ''}</td></tr>`;
    const lb = (l, k) => `<span class="lg">${l}</span><span class="sh">${k}</span>`;      // (MORE on an upright phone: K, D, A (DEATHS ran into ASSISTS))
    const head = `<tr><th style="width:52%">PLAYER</th><th>${lb('KILLS', 'K')}</th><th>${lb('DEATHS', 'D')}</th><th class="x">${lb('ASSISTS', 'A')}</th><th class="x">${svg('bomb')}</th><th>MVP</th></tr>`;
    const team = (t) => `<div class="tt ${t}"><b>${TM(t)}${TEAMS[t].short}</b><b>${this.sc[t]}</b></div><table class="${t}">${head}${rows[t].map(row).join('')}</table>`;
    const aw = (Array.isArray(m.aw) ? m.aw : []).slice(0, 3).filter(Array.isArray).map(a => `<span>${svg('medal')} ${esc(a[1])}: ${esc(String(this.nameOf(String(a[2]))).replace(/^\uE027 /, ''))}</span>`).join('');
    const lo = win === 'R' ? 'B' : 'R';
    el.innerHTML = `<div class="hd"><h2 style="color:${TEAMS[win].col}">${TM(win)}${TEAMS[win].short} WIN <span style="white-space:nowrap">${this.sc[win]}–${this.sc[lo]}</span></h2><small>${mt ? (mt === win ? svg('trophy') + ' YOUR TEAM WON' : 'YOUR TEAM LOST') : 'FULL TIME'}</small></div>`
      + `<div class="bd"><div class="tms"><div>${team(win)}</div><div>${team(lo)}</div></div>${mt ? `<div class="you">YOU: ${st(0)} KILLS · ${st(1)} DEATHS · ${st(7)} ASSISTS · ${st(3)} DAMAGE</div>` : ''}${aw ? `<div class="aw">${aw}</div>` : ''}</div>`
      + `<div class="bts"><button class="more" type="button">MORE \uE053</button>${boss ? `<button class="again" type="button">${svg('play')} ${room ? 'PLAY AGAIN (EVERYONE)' : 'PLAY AGAIN'}</button>` : ''}<button class="leave" type="button">${room ? svg('back') + ' RETURN TO LOBBY' : svg('home') + ' MAIN MENU'}</button></div>${boss ? '' : '<div class="wait">The host can start the next game</div>'}`;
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
    const B = this.B, t = this.clock, alive = !!(me && me.alive && this.inRound()), G = this.curG(), cap = this.cap(G), buy = this.phase === 'buy';
    document.body.classList.toggle('sd-alive', alive);      // (EMOTE only once you're out: its corner's needed for the gun's buttons)
    B.fire.hidden = !alive; B.reload.hidden = !alive; B.watch.hidden = !(me && !me.alive && this.inRound()); B.view.hidden = B.watch.hidden || !this.spect; B.guns.hidden = !(buy && alive && !this.pickOpen);
    const other = this.my.slots[this.my.cur === 'P' ? 'S' : 'P']; B.swap.hidden = true;      /* (no SWAP button: a tap on the ammo box swaps) */ if (!B.swap.hidden) { const og = GUN[other.g], k = og.id + '|' + this.my.cur; if (k !== this.swapKey) { this.swapKey = k; B.swap.querySelector('b').textContent = og.icon; } }
    B.aim.hidden = !alive; B.aim.classList.toggle('on', !!this.my.ads); if (this.crouchEl) this.crouchEl.classList.toggle('on', !!this.my.crouch);
    B.fire.classList.toggle('off', this.phase !== 'live'); B.reload.classList.toggle('need', alive && this.my.mag === 0 && this.my.reserve > 0 && !this.my.reloadEnd);
    const w = alive ? this.actWhat() : null; B.act.hidden = !w && !this.my.act; if (!B.act.hidden) { const k = (this.my.act && this.my.act.k) || (w && w.k); B.act.classList.toggle('defuse', k === 'defuse'); B.act.classList.toggle('grab', k === 'grab'); B.act.classList.toggle('on', !!this.my.act);
      B.act.querySelector('b').textContent = k === 'defuse' ? '\uE01A' : k === 'grab' ? (GUN[w.g] || G).icon : '\uE026'; B.act.querySelector('.al').textContent = k === 'defuse' ? 'DEFUSE' : k === 'grab' ? 'TAKE' : 'PLANT'; }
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
    if (this.phase === 'wait') h = `<div class="bar"><div class="mid"><small>SEARCH &amp; DESTROY</small><b style="font-size:14px">${this.host ? 'PICKING TEAMS...' : 'WAITING FOR THE HOST'}</b></div></div>`;
    else { const planted = this.bomb.st === 'planted', left = planted ? this.bombAt - t : this.endsAt - t, mid = `<div class="mid${planted ? ' bomb' : this.phase === 'live' && left < 20 ? ' hurry' : ''}"><small>R${this.round} · FIRST TO ${this.win}${this.phase === 'buy' ? ' · SHOP' : ''}</small><b>${planted ? '\uE026 ' : ''}${this.phase === 'over' ? 'FT' : fmt(left)}</b></div>`;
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
    { const on = !!(me && me.alive && this.inRound()); this.hpEl.classList.toggle('on', on); if (on) { const k = Math.max(0, Math.min(1, me.hp / HP)), key = Math.ceil(me.hp) + '|' + Math.round(me.ar || 0); if (key !== this.hpKey) { this.hpKey = key; this.hpEl.querySelector('b').textContent = Math.ceil(me.hp); this.hpEl.querySelector('u').style.width = (k * 100) + '%'; this.hpEl.querySelector('em').textContent = me.ar > 0 ? '\uE097 ' + Math.round(me.ar) : ''; this.hpEl.classList.toggle('low', k < 0.34); } } }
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
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(y) + 'px'; d.classList.toggle('off', off); const ar = d.querySelector('i'); ar.textContent = off ? (Math.abs(x - W / 2) > Math.abs(y - (y0 + y1) / 2) ? (x < W / 2 ? '\uE050' : '\uE004') : (y < (y0 + y1) / 2 ? '\uE052' : '\uE053')) : '';
      const sp = d.querySelector('span'), txt3 = m.nodist ? '' : Math.round(Math.hypot(m.p.x - my.x, m.p.z - my.z)) + 'm'; if (sp.textContent !== txt3) sp.textContent = txt3; });
  },
  // THE MAP (minimap.js): the small one under the top-left box (it turns with you; tap it, or M, for the big one)
  mapTick(me) {
    if (this.map === undefined) { const pl = this.g.room.plan, M = this.M, sn = M.spawnNames || {};
      this.map = pl ? new MapView(pl, { marks: () => this.mapMarks(), title: '\uE092 SEARCH & DESTROY', key: `${M.names ? 'A: ' + M.names.A + ' · B: ' + M.names.B + ' · ' : ''}\uE052 YOU · \uE055 YOUR TEAM · A B BOMB SITES · \uE055 SPAWNS (${sn.att || 'ATTACK'}${sn.att2 ? ' or ' + sn.att2 : ''} / ${sn.def || 'DEFEND'}) · \uE026 THE BOMB (when you know where)` }) : null; }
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
  // the top-left box (main.js hudExtras): health, armour, perks with their timers, the gun, your money
  hudExtras() {
    const me = this.mine(); if (!me || !this.inRound()) return { box: { col: '#ff9f1c', label: '\uE026 SEARCH & DESTROY', big: this.phase === 'over' ? `${this.sc.R}–${this.sc.B}` : '...', sub: this.phase === 'over' ? 'FULL TIME' : this.phase === 'wait' ? 'PICKING TEAMS' : 'NEXT ROUND', bar: { k: this.phase === 'over' ? 1 : 0.15, col: '#ff9f1c', text: this.phase === 'over' ? 'GAME OVER' : 'GETTING READY' } } };
    const col = TEAMS[me.team].col, hp = Math.ceil(me.hp), G = this.curG(), t = this.clock, chips = [];
    if (!me.alive) return { box: { col: '#9fb3d9', label: `\uE065 OUT · ${me.team === this.att ? 'ATTACK' : 'DEFENCE'}`, big: '0', unit: '\uE028', sub: 'WATCHING', bar: { k: 0, col: '#555' } } };
    chips.push({ t: `${G.icon} ${this.my.reloadEnd ? 'RELOADING' : this.my.mag + '/' + this.my.reserve}`, c: this.my.mag === 0 ? '#ff5252' : '#ffffff' });
    for (const k in this.my.perks) { const e = this.my.perks[k]; if (!(e > t)) continue; const [ico, nm2] = PERKS[k] || ['\uE061', k]; chips.push({ t: e > 1e8 ? `${ico} ${nm2}` : `${ico} ${Math.ceil(e - t)}s`, c: '#ff4fd8', pulse: e < 1e8 && e - t < 4 }); }
    if (this.bomb.id === this.me && this.bomb.st === 'carried') chips.push({ t: '\uE026 BOMB', c: '#ff9f1c', pulse: true });
    return { box: { col: hp < 50 ? '#ff3b3b' : col, label: `${TEAMS[me.team].ico} ${me.team === this.att ? 'ATTACK' : 'DEFENCE'} · R${this.round}`, big: String(hp), unit: '\uE028', sub: me.ar > 0 ? `\uE00D ${Math.round(me.ar)}` : 'NO ARMOUR', bar: { k: hp / HP, col: hp < 50 ? '#ff3b3b' : hp < 95 ? '#f0b440' : '#a8d08d' }, chips } };
  },
  hudLine() { if (!this.inRound()) return 'SEARCH & DESTROY'; const planted = this.bomb.st === 'planted'; return `R${this.round} ${this.sc.R}-${this.sc.B} · ${planted ? '\uE026 ' : ''}${fmt(planted ? this.bombAt - this.clock : this.endsAt - this.clock)}`; },
  // ---- little messages
  toast(s) { this.pop(s, '#f0b440'); if (this.g.renderer.xr.isPresenting) this.g.showBanner(s, ''); },
  pop(s, col) { const e = this.popEl; if (!e) return; e.textContent = s; e.style.color = col || '#fff'; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  multiKill(n) { if (n < 2) return; const s = SDW.multi[Math.min(5, n)]; sfx('sd_multi', null, 0.9); track('sdMulti'); if (this.g.renderer.xr.isPresenting) { this.g.showBanner(s, ''); return; } const e = this.multiEl; if (!e) return; e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on'; },
  feed(html, mine) { const d = document.createElement('div'); d.innerHTML = html; if (mine) d.className = 'me'; this.feedEl.prepend(d); const most = innerWidth < 760 || innerHeight < 500 ? 3 : 5; while (this.feedEl.children.length > most) this.feedEl.lastChild.remove(); setTimeout(() => d.classList.add('old'), 6500); setTimeout(() => d.remove(), 7400); },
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
    else if (!xr) { if (this.scr !== 'end' && !this.boardOn && !this.pickOpen && this.endShown) this.splash(...this.endShown, 0, 'end');
      const b = sp.querySelector('.nx b'), n = String(Math.max(1, Math.ceil(this.endsAt - this.clock))); if (b && b.textContent !== n) b.textContent = n; }
    const tint = !xr && !!(this.pickOpen || this.boardOn || (this.scr && sp.classList.contains('on')) || this.phase === 'over');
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
  roundEndSplash(win, why, mvp, mw, earned, last) {
    const W = { wiped: win === this.att ? 'THE DEFENDERS ARE ALL OUT' : 'THE ATTACKERS ARE ALL OUT', boom: SDW.bomb + ' WENT OFF', defused: SDW.bomb + ' WAS DEFUSED', time: 'TIME! NO PLANT' }[why] || '';
    this.endShown = [TEAMS[win].col, `<p>ROUND ${this.round} · ${esc(W)}</p><h1>${TM(win)}${TEAMS[win].short} WIN</h1><div class="sc"><b style="color:${TEAMS.R.col}">${this.sc.R}</b> – <b style="color:${TEAMS.B.col}">${this.sc.B}</b></div><div class="hist">${this.hist.map(e => `<i class="${e[0]}">${WHY[e[1]] || '•'}</i>`).join('')}</div>`
      + (mvp ? `<div class="mvp"><img src="${pic(mvp.char)}" alt=""><div><b>${svg('star')} ROUND MVP: ${nm(mvp)}</b><span>${esc(mw)}</span></div></div>` : '')
       + (last ? '' : this.round === this.half ? '<p class="sm">HALF TIME NEXT: SIDES SWAP</p>' : '') + `<p class="nx">${last ? 'FULL TIME IN' : 'NEXT ROUND IN'} <b>${Math.max(1, Math.ceil(this.endsAt - this.clock))}</b></p>`];
    this.splash(...this.endShown, 0, 'end');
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
      rec = `<div class="rec"><span>THEY DID</span><span>${sum(took)} IN ${took.length} HIT${took.length === 1 ? '' : 'S'} (${zones(took)})</span><span>YOU DID</span><span>${sum(gave)} IN ${gave.length} HIT${gave.length === 1 ? '' : 'S'}</span><span>THEY'RE ON</span><span>${Math.ceil(K.hp)} \uE028${K.ar > 0 ? ` · \uE00D ${Math.round(K.ar)}` : ''}</span></div>`; }
    this.splash('#ff5252', `<p>\uE065 YOU'RE OUT FOR THE ROUND</p><h1>${verb}${who ? ' BY ' + esc(who.toUpperCase()) : '!'}</h1>${K && K.id !== this.me ? `<div class="imgs"><img src="${pic(K.char)}" alt=""></div><p>${g ? g.icon + ' ' + esc(g.name) : ''}${hs ? ' · \uE06A HEADSHOT' : ''}${ds ? ` · ${ds}m` : ''}</p>${rec}` : ''}<p class="sm">You're watching your team now. Back next round.</p>`, 3600, 'recap');
    if (this.g.renderer.xr.isPresenting) this.g.showBanner(`${verb}${who ? ' BY ' + who.toUpperCase() : ''}`, 'WATCHING · BACK NEXT ROUND');
    this.spect = null; this.deathCam = who && this.g.player.flatMode && !this.g.renderer.xr.isPresenting ? { by: K.id, at: this.g.player.head.clone(), t0: this.clock } : null; if (!this.deathCam) this.doWatch(true);
  },
};
