import { hapticFor } from './haptics.js';
import { after } from './breath.js';
// Procedural sound effects with the Web Audio API — no audio files to download.
// Every sound is synthesised from oscillators and a shared noise buffer, so the
// game loads instantly and costs almost nothing on the Quest.

let ctx = null;
let master = null;
// ---- the sound mix: master, music, voices (the squad), the narrator, effects, the background, and voice chat; 0..1
// each, kept on this device
const BUS = {}, MIX_KEYS = ['master', 'music', 'voices', 'narrator', 'fx', 'ambience', 'chat'];
export const MIX_DEFAULTS = Object.freeze({ master: 1, music: 0.8, voices: 1, narrator: 0.8, fx: 1, ambience: 0.8, chat: 1 });      // (SOUND's RESET goes back to these)
let MIX = { ...MIX_DEFAULTS };
try { const m = JSON.parse(localStorage.getItem('rs_mix') || 'null'); if (m) for (const k of MIX_KEYS) if (typeof m[k] === 'number' && m[k] >= 0 && m[k] <= 1) MIX[k] = m[k]; } catch (e) {}
let muted = false, deafUntil = 0;      // (the pause menu's mute; a flashbang's deafening, until when: never 'fixed' by revive)
function applyMix() { if (!ctx || !master) return; const t = ctx.currentTime; master.gain.setTargetAtTime(muted ? 0 : 0.8 * MIX.master, t, 0.03); for (const k in BUS) BUS[k].gain.setTargetAtTime((k === 'voices' || k === 'narrator') && npcMute ? 0 : MIX[k], t, 0.03); }
// voice chat: while anyone's talking on it, the squad (NPCs) go quiet, so you can hear each other (voicechat.js)
let npcMute = false;
export function setNpcMute(on) { npcMute = !!on; applyMix(); if (npcMute) try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} }
export const npcMuted = () => npcMute;
export function getMix() { return { ...MIX }; }
export function setMix(k, v) { if (!MIX_KEYS.includes(k)) return; MIX[k] = Math.max(0, Math.min(1, +v || 0)); try { localStorage.setItem('rs_mix', JSON.stringify(MIX)); } catch (e) {} applyMix(); }
export function mixGains() { const o = { master: master ? master.gain.value / 0.8 : null }; for (const k in BUS) o[k] = BUS[k].gain.value; return o; }      // (for the tests)
export function chatBus() { return ctx && BUS.chat ? { ctx, out: BUS.chat } : null; }      // (voice chat comes in here: voicechat.js)
export function fxOut() { return ctx && BUS.fx ? { ctx, out: BUS.fx } : null; }      // (the menu's clicks: menu.js blip. One sound system, not two)
let noiseBuf = null;
let musicGain = null;
let pitchScale = 1;
let _pv = 1;                   // this sound's own pitch wobble, 0.92-1.08 (the same sound twice in a row never sounds identical)            // eating sounds get deeper as Ronnie grows

// THE SOUND STAYS ON (2.31.258; the owner's iPhone heard the menu but nothing at all in the game). A phone can stop the
// game's sound at any moment: the page goes off screen, a call, Siri or another app 'interrupts' it, or the sound system
// behind it is lost (the context closes, or says 'running' while its clock stands still). Whatever happened, it comes back:
//   - every touch, click or key resumes it (an iPhone only counts touchend / pointerup / click as a tap, not touchstart);
//   - back on the page (visibilitychange, pageshow from the back-forward cache, focus) it's resumed with no tap, if the
//     phone allows that, and on the next tap if not;
//   - 'interrupted' or 'suspended' while on the page: tried again straight away and every second (watch);
//   - closed, or a clock that's stopped while 'running': a new context, its master, mix and buses wired up again (rebuild)
let wakeHooked = false, silentLoop = null;
const TAPS = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'];
function hookWake() { if (wakeHooked) return; wakeHooked = true;
  // every tap until the sound is really going: start it (a browser only lets sound start from a tap), resume it, and
  // (iPhone) get the silent loop playing, which also failed if the first try wasn't in a tap: that was the silent first load
  const wake = (e) => { try { const tap = !!(e && TAPS.includes(e.type));
    if (away && !document.hidden) comeBack();      // (on the page and being touched: never left 'away' by a page event that went missing)
    if (!ctx) { if (tap && e.isTrusted !== false) initAudio(); return; }
    revive(tap); } catch (er) {} };
  document.addEventListener('visibilitychange', () => { if (document.hidden) goAway(); else { comeBack(); wake({ type: 'visibilitychange' }); } });
  window.addEventListener('pagehide', goAway);
  window.addEventListener('pageshow', (e) => { if (!document.hidden) { comeBack(); wake(e); } });      // (the first load's own pageshow can come while the page's already off screen)
  window.addEventListener('focus', () => { if (!document.hidden) { comeBack(); wake({ type: 'focus' }); } });
  for (const ev of TAPS) window.addEventListener(ev, wake, { capture: true, passive: true });
  setInterval(watch, 1000); }
// get the sound going again if it isn't (a tap: also the iPhone's silent loop, which only starts from one)
// (without a tap: only a context that has run before (one that never has needs a tap, as an iPhone says), and not while a
// try is still waiting: an iPhone keeps every refused one waiting until the interruption's over)
let tapAt = 0, everRan = false, pend = null;
function revive(tap) {
  if (!ctx || away) return;
  if (ctx.state === 'closed') rebuild();
  if (ctx.state !== 'running') { if (tap && !tapAt) tapAt = performance.now();
    if (tap || (everRan && !pend)) try { const r = ctx.resume(); if (r && r.then) { const q = pend = r.then(() => {}, () => {}).then(() => { if (pend === q) pend = null; }); } } catch (e) {} }
  else tapAt = 0;
  if (tap && silentLoop && silentLoop.paused) silentLoop.play().catch(() => {});
  if (!muted && master && Date.now() > deafUntil && master.gain.value < 0.8 * MIX.master * 0.5) applyMix();      // (never left turned down by mistake)
}
// once a second, while the page is on screen: not running is retried; a closed context, an 'interrupted' one a tap
// couldn't get going again within 3 seconds (an iPhone left that way after a call), or a 'running' one whose clock hasn't moved for 3
// seconds (the sound system lost under it), is replaced. (At most every 8 seconds, 6 times a page: a phone has only so many)
let clock = null, stuck = 0, lastBuild = 0;
const mayRebuild = () => rebuilt < 6 && performance.now() - lastBuild > 8000;
export const soundState = () => ({ state: ctx ? ctx.state : null, away, rebuilt, master: master ? master.gain.value : null, muted });      // (the tests)
// IS THE PHONE KEEPING UP WITH THE SOUND? Every two seconds the sound's clock is held against the real one: more than 4%
// behind and the sound thread's too slow for what it's given, which is heard as breaking up. Fewer effects at once for
// the next 30 seconds then (room), and the third time in a visit it's said once to the crash log (crash.js: how far
// behind and how much was playing, nothing else), so an iPad can tell us. A short stutter it catches up from doesn't show
let pace = null, slowTil = 0, slowN = 0, slowPc = 0;
function keepingUp(now) {
  const t = ctx.currentTime, was = pace; if (was && was.c === ctx && now - was.wall < 1900) return; pace = { c: ctx, wall: now, t };
  if (!was || was.c !== ctx || now - was.wall > 6000) return;
  const behind = 1 - (t - was.t) * 1000 / (now - was.wall); if (!(behind > 0.04)) return;
  slowTil = now + 30000; slowN++; slowPc = Math.round(behind * 100);
  if (slowN >= 3 && window.__crashNote) window.__crashNote('sound fell behind: ' + (behind > 0.25 ? 'over 25' : behind > 0.1 ? '10 to 25' : '4 to 10') + ' percent', { where: LIVE.size + ' sounds ' + liveCost + ' nodes' });
}
function watch() {
  if (!ctx || away || document.hidden || ctx.state !== 'running') pace = null;
  if (!ctx || away || document.hidden) { clock = null; stuck = 0; return; }
  const now = performance.now();
  if (ctx.state === 'closed') { if (mayRebuild()) rebuild(); clock = null; return; }
  if (ctx.state !== 'running') { clock = null; stuck = 0; if (ctx.state === 'interrupted' && tapAt && now - tapAt > 3000 && mayRebuild()) { tapAt = 0; rebuild(); } else revive(false); return; }
  tapAt = 0;
  if (clock && now - clock.wall > 500) { stuck = ctx.currentTime - clock.t < 0.02 ? stuck + (now - clock.wall) : 0; if (stuck > 3000 && mayRebuild()) { stuck = 0; clock = null; rebuild(); return; } }
  clock = { wall: now, t: ctx.currentTime };
  keepingUp(now);
  revive(false);
}
// everything muffled (0 none .. 1 as if underwater): near death in Search & Destroy, your ears ringing
// (a ramp that ends, so the filter rests once it's there: a setTargetAtTime never does, and the filter was worked out again
// for every sample for the rest of the visit after the first one. Kept, for a new context to start from: rebuild)
let muffleF = null, muffleK = 0;
export function setMuffle(k) { muffleK = Math.max(0, Math.min(1, +k || 0)); if (!muffleF || !ctx) return;
  const p = muffleF.frequency, t = ctx.currentTime, was = p.value; p.cancelScheduledValues(0); p.setValueAtTime(was, t); p.exponentialRampToValueAtTime(20000 * Math.pow(500 / 20000, muffleK), t + 0.2); }
// OFF THE PAGE (the owner, 2026-12-04): switching app, going to the home screen or locking an iPhone silences everything
// (the sounds, the player's own music, the TV, voice chat, the silent loop that keeps an iPhone's sound on) and it all
// carries on by itself the moment the page is back. Every media element that has ever played is known (play is wrapped),
// the ones playing are paused and remembered, and anything asked to start while away waits for the return.
const MEDIA = new Set(), HELD = new Set(); let away = false;
if (typeof HTMLMediaElement !== 'undefined' && !HTMLMediaElement.prototype.play.__rs) {
  const play0 = HTMLMediaElement.prototype.play;
  const play = function () { forget(); MEDIA.add(this); if (away) { HELD.add(this); return Promise.resolve(); } return play0.apply(this, arguments); };
  play.__rs = true; HTMLMediaElement.prototype.play = play;
}
// (stopped, and not on the page: nothing to silence. It's known again if it ever plays again. Each game's music player stayed on the list for the rest of the visit)
function forget() { for (const el of MEDIA) if (el.paused && !el.isConnected && !el.srcObject && !HELD.has(el)) MEDIA.delete(el); }
function goAway() { if (away) return; away = true;
  try { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); } catch (e) {}
  for (const el of MEDIA) { if (!el.paused && !el.ended) { HELD.add(el); try { el.pause(); } catch (e) {} } } forget(); }
function comeBack() { if (!away) return; away = false;
  try { if (ctx && ctx.state === 'closed') rebuild(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {}
  for (const el of HELD) { try { const r = el.play(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  HELD.clear(); }
export const awayNow = () => away;      // (the tests)
if (typeof window !== 'undefined') { hookWake(); setTimeout(() => smpPump(true), 0); }      // from page load: the very first tap anywhere starts the sound, and the recordings come in meanwhile
export function initAudio() {
  hookWake();
  if (ctx) { revive(false); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  // (an iPhone: sound plays even with the ring switch on silent, as the silent loop below already made it; Safari 16.4+)
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  wire(AC);
  unlockIOS();
  startAmbience();
  smpPump(true);
}
// a new context and everything the game's sound goes through: the master, its filter and limiter, the mix's buses
function wire(AC) {
  const c = ctx = new AC();
  { const r0 = c.resume.bind(c); c.resume = () => away ? Promise.resolve() : r0(); }      // (nothing wakes the sound while the page is off screen: goAway)
  // (an iPhone's 'interrupted' (a call, Siri, another app) or a suspend nobody asked for, while on the page: try again straight away)
  c.addEventListener('statechange', () => { if (c !== ctx) return; if (c.state === 'running') everRan = true; else if (!away && !document.hidden) setTimeout(() => revive(false), 250); });
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -12; comp.ratio.value = 6;
  master = c.createGain(); master.gain.value = 0.8;
  muffleF = c.createBiquadFilter(); muffleF.type = 'lowpass'; muffleF.frequency.value = 20000; muffleF.Q.value = 0.5;
  master.connect(muffleF); muffleF.connect(comp); comp.connect(c.destination);
  // the sound mix (Settings): every kind of sound has its own volume on the way to the master
  for (const k of ['music', 'voices', 'narrator', 'fx', 'ambience', 'chat']) { const b = BUS[k] = c.createGain(); b.connect(master); }
  applyMix();
  if (muffleK) setMuffle(muffleK);
  musicGain = c.createGain(); musicGain.gain.value = 0.0; musicGain.connect(BUS.music);
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (c.state === 'running') everRan = true; else c.resume().catch(() => {});
}
// the context is gone (closed, or its clock stopped): a new one, wired up the same, and what was playing carries on
// (the title tune, the background; anything else made on the old one goes with it). ambience.js and music.js see the new
// context themselves (audioCtx(), musicBus())
let rebuilt = 0;
function rebuild() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const old = ctx; ctx = null; rebuilt++; lastBuild = performance.now(); tapAt = 0; everRan = false; pend = null;
  try { if (old && old.state !== 'closed') old.close().catch(() => {}); } catch (e) {}
  VPLAY.clear(); LIVE.clear(); liveCost = 0; for (const k in _recent) delete _recent[k]; for (const k in _choke) delete _choke[k]; _comboT = -9;
  ambGain = null; songOut = null; wx = null; clearTimeout(bossTimer); bossTimer = null; bossOut = null; clearTimeout(musicTimer); musicTimer = null; clearTimeout(tuneTimer); tuneTimer = null;
  const tw = titleWant; titleStop(0); titleWant = tw;
  wire(AC); startAmbience();
  if (titleWant) titleMusic(true);
}
// iPhone/iPad: Web Audio is muted by the silent switch unless an <audio> element
// is playing, so play a tiny silent loop alongside it.
function unlockIOS() {
  if (silentLoop) { silentLoop.play().catch(() => {}); return; }
  try {
    const n = 80000, b = new Uint8Array(44 + n);      // (10 seconds: at a tenth of one, the phone was sent back to its start ten times a second for the whole visit)
    const v = new DataView(b.buffer);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    let bin = ''; for (const x of b) bin += String.fromCharCode(x);
    const a = silentLoop = new Audio('data:audio/wav;base64,' + btoa(bin)); a.loop = true; a.volume = 0.01; a.setAttribute('playsinline', ''); a.play().catch(() => {});
  } catch (e) {}
}

export function setPitchScale(s) { pitchScale = s; }
// the last 30 seconds of a game: every sound a touch higher and quicker (main.js; 1 = normal)
let rushK = 1; export function setRush(k) { rushK = k || 1; }
// HUSH: while a full-screen cut scene plays on your own (Ben's trip to Turkey), the world behind it goes quiet: nobody
// talking, no footsteps, no background noise, the speakers' song turned right down. Sounds with no place in the world
// (the cut scene's own: the plane taking off) still play
let hush = false;
export const hushed = () => hush;
export function setHush(on) {
  on = !!on; if (on === hush) return; hush = on; if (!ctx) return; const t = ctx.currentTime;
  if (on) for (const k of [...VPLAY.keys()]) stopVoice(k);
  if (ambGain) ambGain.gain.setTargetAtTime(on ? 0 : 1, t, 0.15);
  if (songOut) songOut.gain.setTargetAtTime(on ? 0.12 : 0.9, t, 0.2);
}
// where the songs from the speakers go in (through the same master volume / mute as everything else)
let songOut = null;
export function musicBus() { if (!ctx || !master) return null; if (!songOut) { songOut = ctx.createGain(); songOut.gain.value = 0.9; songOut.connect(BUS.music || master); } return { ctx, out: songOut }; }

export function setListener(pos, fwd, up) {
  if (!ctx) return;
  const l = ctx.listener; _ear.x = pos.x; _ear.y = pos.y; _ear.z = pos.z;
  if (l.positionX) {
    put(l.positionX, pos.x, 0.01); put(l.positionY, pos.y, 0.01); put(l.positionZ, pos.z, 0.01);
    put(l.forwardX, fwd.x, 0.004); put(l.forwardY, fwd.y, 0.004); put(l.forwardZ, fwd.z, 0.004);
    put(l.upX, up.x, 0.004); put(l.upY, up.y, 0.004); put(l.upZ, up.z, 0.004);
  } else if (l.setPosition) {
    l.setPosition(pos.x, pos.y, pos.z); l.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
  }
}
const _ear = { x: 0, y: 0, z: 0 };      // (where you're listening from: the voice budget)
// A VALUE THAT'S FOLLOWED FRAME BY FRAME (where you are, where a speaker is): written only when it's really moved, and what
// was written before is cleared first, so a value never has more than the one event waiting. Each write is an event the
// sound thread has to go through, and the block after one works out where a placed sound is sample by sample instead of
// once; the list was only cleared as sounds played, so it was written to 540 times a second standing still (2.31.456)
export function put(param, v, eps = 0) {
  if (!isFinite(v) || (param.__at !== undefined && Math.abs(param.__at - v) <= eps)) return;
  param.__at = v; param.cancelScheduledValues(0); param.setValueAtTime(v, ctx ? ctx.currentTime : 0);
}

// Output node: spatial (PannerNode) when a world position is given.
// VOICES (talking, babble, real voices, chat read out) carry only so far: full volume up close, fading to nothing at
// HEAR_RANGE metres, so you only hear the people near you (other sounds keep the gentle fall-off: a crash across the
// pub should still be heard).
export const HEAR_RANGE = 14;
function out(pos, vol = 1, voice = false) {
  const g = ctx.createGain(); g.gain.value = vol; _cost += pos ? 2 : 1;
  if (pos) {
    const p = ctx.createPanner();
    p.panningModel = 'equalpower';
    if (voice) { p.distanceModel = 'linear'; p.refDistance = 2; p.maxDistance = HEAR_RANGE; p.rolloffFactor = 1; }
    else { p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0.6; }
    if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; }
    else p.setPosition(pos.x, pos.y, pos.z);
    g.connect(p); p.connect(voice ? BUS[voice === true ? 'voices' : voice] || master : BUS.fx || master); g._p = p;
  } else g.connect(voice ? BUS[voice === true ? 'voices' : voice] || master : BUS.fx || master);
  return g;
}
// when a sound's last note has finished, unplug its output (Safari never lets go of nodes still plugged into the
// speakers: hundreds of sounds an hour piled up until the iPhone ran out of memory)
let _endT = 0;
function release(g, v = null) { const ms = Math.max(0.1, _endT - ctx.currentTime + 0.4) * 1000;
  setTimeout(() => { unplug(g); if (v) gone(v); }, ms); }
function unplug(g) { try { g.disconnect(); if (g._p) g._p.disconnect(); } catch (e) {} }

// THE VOICE BUDGET (the owner's iPad, 2026-12-22: in Search & Destroy all the sound went jittery, then broke up). An
// iPhone or iPad gives the sound thread under 3 thousandths of a second for each block, and a block that's late is a hole
// in everything playing at once. Twenty people shooting asked for far more sounds than anyone can hear apart. So there's
// a most at once: past it the least of them makes way, faded out over a few hundredths of a second (never cut: a click),
// or the new one isn't started if it's the least. What counts is how loud it reaches you now: near over far, one just
// starting over one's tail. Never dropped or faded: your own (no place in the world: your gun, a hit on you; or right by
// your head: what you're eating, what's in your hand) and what the round hangs on (KEY: the bomb). Voices, music and the background aren't in it at all: they always play
const LIVE = new Set(), MAX_LIVE = 28, MAX_NODES = 200, KEY = new Set(['sd_beep', 'sd_boom', 'sd_planting', 'sd_planted', 'sd_defusing', 'sd_defused']);
let _cost = 0, liveCost = 0;
const SHED = {}, shed = (n, k) => { (SHED[n] || (SHED[n] = { refused: 0, faded: 0 }))[k]++; };
export const soundLoad = () => ({ live: LIVE.size, nodes: liveCost, max: mostNow(), maxNodes: MAX_NODES, slow: slowN, behind: slowPc, shed: SHED });      // (the FPS readout, the tests)
const mostNow = () => performance.now() < slowTil ? 16 : MAX_LIVE;      // (the phone's fallen behind: keepingUp)
const reach = (name, pos, lvl) => { if (!pos || KEY.has(name)) return Infinity; const d = Math.hypot(pos.x - _ear.x, pos.y - _ear.y, pos.z - _ear.z);
  return d < 0.8 ? Infinity : lvl / (1 + 0.6 * Math.max(0, d - 1)); };      // (the panner's own fall-off: out)
const worth = (v, now) => now > v.end ? 0 : (v.choked && v.lvl === Infinity ? 0.3 : v.lvl * (v.choked ? 0.3 : 1)) * Math.max(0.05, 1 - (now - v.t0) / Math.max(0.05, v.end - v.t0));
// a shot's tail as the same gun's next one starts: down to 0.3 of it at once, then away to nothing in a quarter of a second
// (it used to carry on at 0.3 to the recording's end: a fast gun had 6 going at once, and the difference is 35 dB under it)
function hushTail(v, t) { if (v.choked) return; v.choked = true; if (v.end > t + 0.25) { v.end = t + 0.25; setTimeout(() => { unplug(v.o); gone(v); }, 340); }
  try { const g = v.o.gain, k = g.value; g.cancelScheduledValues(t); g.setValueAtTime(k, t); g.linearRampToValueAtTime(k * 0.3, t + 0.04); g.linearRampToValueAtTime(0, t + 0.25); v.src.stop(t + 0.26); } catch (e) {} }
function gone(v) { if (LIVE.delete(v)) liveCost -= v.cost; }
function room(name, lvl, now) {
  const most = mostNow(); while (LIVE.size >= most || liveCost >= MAX_NODES) { let w = null, wk = Infinity; for (const v of LIVE) { const k = worth(v, now); if (k < wk) { wk = k; w = v; } }
    if (!w) { if (lvl !== Infinity) shed(name, 'refused'); return lvl === Infinity; } if (wk >= lvl) { shed(name, 'refused'); return false; } const g = w.o; gone(w); if (!w.choked && w.end > now + 0.05) shed(w.name, 'faded');
    try { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + 0.03); if (w.src) w.src.stop(now + 0.04); } catch (e) {}
    setTimeout(() => unplug(g), 80); }
  return true; }

function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

function noise(dest, t, dur, type, freq, q, peak, attack = 0.005) {
  _cost += 3; const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;      // (looped: the buffer's only a second long, and a long hiss used to stop dead part-way through)
  src.playbackRate.value = 0.7 + Math.random() * 0.6;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, attack, peak, dur);
  f.frequency.value = freq * _pv;
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t, Math.random() * 0.5); src.stop(t + attack + dur + 0.05); _endT = Math.max(_endT, t + attack + dur + 0.05);
  return f;
}

function tone(dest, t, type, f0, f1, dur, peak, attack = 0.005) {
  _cost += 2; const o = ctx.createOscillator(); o.type = type; f0 *= _pv; f1 *= _pv; _endT = Math.max(_endT, t + attack + dur + 0.05);
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + attack + dur);
  const g = ctx.createGain(); env(g, t, attack, peak, dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + attack + dur + 0.05);
  return o;
}

const SOUNDS = {
  // ---- eating foley: a real mouth, chosen by what's eaten (main.js SNACK_SFX). Every grain's timing, band and level is
  // rolled each time (and the whole sound's pitch, _pv), so no two bites are the same; deeper as Ronnie grows (pitchScale)
  chomp(d, t) { chew(d, t, { bite: 1, n: 3, gap: 0.17, wet: 0.6, mm: 1 }); },             // a big chewy bite (a burger, a kebab, pizza)
  munch(d, t) { chew(d, t, { bite: 0.55, n: 2, gap: 0.12, wet: 0.25, bread: 1 }); },      // soft bread: a sausage roll, a bap, a pasty
  squish(d, t) { chew(d, t, { bite: 0.25, n: 2, gap: 0.2, wet: 1, low: 1, mm: 0.7 }); },  // squashy and wet: a doughnut, cake, a muffin
  crunch(d, t) {     // a crunchy bite: a dry snap, a shower of tiny cracks, two crunchy chews after (crisps, chips, nuggets, biscuits)
    const p = pitchScale, R = Math.random;
    noise(d, t, 0.03, 'bandpass', 2400 * p, 0.9, 0.75, 0.001);
    tone(d, t, 'sine', 150 * p, 70 * p, 0.06, 0.3, 0.002);
    const burst = (t0, n, lvl, spread) => { let s = t0; for (let i = 0; i < n; i++) { s += 0.004 + R() * spread * (1 + i / n);
      noise(d, s, 0.006 + R() * 0.018, 'bandpass', (1600 + R() * 4800) * p, 1.2 + R() * 3, lvl * (0.35 + R() * 0.65) * (1 - 0.6 * i / n), 0.0008); } };
    burst(t + 0.005, 12 + (R() * 6 | 0), 0.6, 0.022);
    for (let c = 0; c < 2; c++) { const s = t + 0.2 + c * (0.16 + R() * 0.05); tone(d, s, 'sine', 110 * p, 65 * p, 0.05, 0.18, 0.004); burst(s, 6 + (R() * 4 | 0), 0.32 - c * 0.08, 0.016); }
  },
  gulp(d, t) {       // a swallow: the throat closing (a wet resonant drop), a little click, a low thump going down
    const p = pitchScale;
    click(d, t, 1100 * p, 0.18);
    const f = noise(d, t + 0.01, 0.11, 'bandpass', 420 * p, 9, 0.55, 0.012); f.frequency.setValueAtTime(420 * p * _pv, t + 0.01); f.frequency.exponentialRampToValueAtTime(150 * p, t + 0.13);
    tone(d, t + 0.02, 'sine', 210 * p, 85 * p, 0.1, 0.45, 0.01);
    tone(d, t + 0.09, 'sine', 80 * p, 42 * p, 0.16, 0.6, 0.008);
  },
  slurp(d, t) {      // through a straw: a gurgling suck that rises, bubbles popping in it (a shake, a soft drink)
    const p = pitchScale, R = Math.random;
    const f = noise(d, t, 0.32, 'bandpass', 700 * p, 5, 0.42, 0.04); f.frequency.setValueAtTime(700 * p * _pv, t); f.frequency.exponentialRampToValueAtTime(2200 * p, t + 0.34); wobble(f, t, 0.38, 22 + R() * 10, 350);
    noise(d, t, 0.3, 'highpass', 3500, 0.7, 0.08, 0.05);
    for (let i = 0; i < 5; i++) { const s = t + 0.04 + i * 0.06 + R() * 0.03, fb = (500 + R() * 600) * p; tone(d, s, 'sine', fb, fb * 1.8, 0.025, 0.14, 0.002); }
  },
  glug(d, t) {       // one mouthful going down while you drink: liquid bubbles chirping up, a slosh, the throat taking it
    const p = pitchScale, R = Math.random;
    for (let i = 0, n = 2 + (R() * 2 | 0); i < n; i++) { const s = t + i * (0.045 + R() * 0.03), fb = (220 + R() * 180) * p; tone(d, s, 'sine', fb, fb * (1.5 + R() * 0.6), 0.035 + R() * 0.02, 0.32, 0.003); }
    noise(d, t, 0.12, 'lowpass', 900 * p, 2, 0.18, 0.01);
    const f = noise(d, t + 0.1, 0.08, 'bandpass', 380 * p, 7, 0.35, 0.01); f.frequency.setValueAtTime(380 * p * _pv, t + 0.1); f.frequency.exponentialRampToValueAtTime(160 * p, t + 0.19);
    tone(d, t + 0.12, 'sine', 95 * p, 50 * p, 0.1, 0.4, 0.008);
  },
  ahh(d, t) {        // the satisfied breath out after a drink: a breathy, falling "aaahh"
    const p = pitchScale;
    bend(filt(filt(d, 'lowpass', 1600 * p, 0.7), 'bandpass', 800 * p, 4), t + 0.02, 'sawtooth', [[0, 165 * p], [0.12, 175 * p], [0.55, 128 * p]], 0.22, 0.05, 0.3);
    noise(d, t, 0.5, 'bandpass', 1150 * p, 1.5, 0.3, 0.06);
    noise(d, t + 0.02, 0.45, 'bandpass', 750 * p, 2, 0.18, 0.08);
  },
  psst(d, t) {       // a can cracked open: the tab's click, the hiss, then the fizz crackling away
    const R = Math.random;
    click(d, t, 3200, 0.7); tone(d, t, 'sine', 1900, 1100, 0.012, 0.25, 0.001);
    noise(d, t + 0.006, 0.4, 'highpass', 3800, 0.7, 0.55, 0.004);
    for (let i = 0; i < 22; i++) noise(d, t + 0.05 + R() * 0.7, 0.004 + R() * 0.006, 'bandpass', 4000 + R() * 5000, 2 + R() * 3, 0.06 + R() * 0.1, 0.0005);
  },
  radio(d, t) {      // a two-way radio (Oliver's security): the talk button's click, the squelch hissing open, the roger beep
    click(d, t, 2400, 0.55); noise(d, t + 0.012, 0.15, 'bandpass', 2300, 0.7, 0.42, 0.004); noise(d, t + 0.02, 0.12, 'highpass', 5200, 0.7, 0.18, 0.003);
    tone(d, t + 0.18, 'square', 1240, 1240, 0.065, 0.08, 0.002); tone(d, t + 0.255, 'square', 930, 930, 0.06, 0.07, 0.002);
  },
  bwoomp(d, t) {     // stage-up inflation
    const o = tone(d, t, 'sine', 55, 240, 0.7, 1.0, 0.05);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 14;
    const lg = ctx.createGain(); lg.gain.value = 25; lfo.connect(lg); lg.connect(o.frequency);
    lfo.start(t); lfo.stop(t + 0.8);
    tone(d, t, 'triangle', 110, 480, 0.6, 0.4, 0.05);
    noise(d, t, 0.6, 'lowpass', 400, 1, 0.4, 0.2);
  },
  fanfare(d, t) {    // little original stage-up fanfare
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(d, t + 0.35 + i * 0.09, 'sawtooth', f, f, 0.18, 0.18, 0.01));
    tone(d, t + 0.75, 'sawtooth', 1047, 1047, 0.5, 0.16, 0.01);
    tone(d, t + 0.75, 'sawtooth', 784, 784, 0.5, 0.12, 0.01);
  },
  smash(d, t) {      // a telly screen going in: a crack, glass showering down, a fizzle
    noise(d, t, 0.08, 'highpass', 3000, 0.7, 1.0, 0.001);
    tone(d, t, 'square', 180, 40, 0.12, 0.45, 0.001);
    for (let i = 0; i < 9; i++) tone(d, t + 0.04 + i * 0.035 + Math.random() * 0.03, 'sine', 2600 + Math.random() * 3200, 2200 + Math.random() * 2400, 0.06 + Math.random() * 0.08, 0.18, 0.001);
    noise(d, t + 0.05, 0.5, 'bandpass', 5200, 1.2, 0.35);
    noise(d, t + 0.1, 0.9, 'bandpass', 900, 3, 0.15);
  },
  thwack(d, t) {     // swatting veg
    noise(d, t, 0.06, 'bandpass', 2500, 0.8, 1.0, 0.001);
    tone(d, t, 'square', 240, 60, 0.09, 0.5, 0.001);
    noise(d, t + 0.02, 0.2, 'lowpass', 900, 1, 0.4);
  },
  splat(d, t) {      // food hits Tommy
    noise(d, t, 0.25, 'lowpass', 1400, 1, 0.9, 0.003);
    tone(d, t, 'sine', 300, 70, 0.15, 0.6);
  },
  boing(d, t) {      // Tommy falls over
    const o = tone(d, t, 'sine', 180, 420, 0.6, 0.6, 0.01);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 18;
    const lg = ctx.createGain(); lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency);
    lfo.start(t); lfo.stop(t + 0.7);
  },
  pop(d, t) { tone(d, t, 'sine', 500, 1400, 0.07, 0.4, 0.002); },
  ting(d, t) {       // Tommy's teeth sparkle
    tone(d, t, 'triangle', 2637, 2637, 0.6, 0.25, 0.002);
    tone(d, t + 0.06, 'triangle', 3951, 3951, 0.5, 0.18, 0.002);
  },
  whoosh(d, t) {
    const f = noise(d, t, 0.45, 'bandpass', 400, 2, 0.5, 0.15);
    f.frequency.exponentialRampToValueAtTime(2500, t + 0.45);
  },
  bleurgh(d, t) {    // veg got in. Disgusting.
    const o = tone(d, t, 'sawtooth', 170, 70, 0.8, 0.5, 0.03);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9;
    const lg = ctx.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
    lfo.start(t); lfo.stop(t + 0.9);
    noise(d, t, 0.6, 'lowpass', 600, 4, 0.3, 0.05);
  },
  trumpet(d, t) {    // Mango Loco sting (original)
    [[587, 0], [740, 0.12], [880, 0.24], [740, 0.36], [880, 0.48]].forEach(([f, dt]) => {
      tone(d, t + dt, 'sawtooth', f, f, 0.12, 0.2, 0.01);
      tone(d, t + dt, 'square', f * 2, f * 2, 0.08, 0.05, 0.01);
    });
  },
  sadviolin(d, t) {   // the sad trombone: womp... womp... womp... wompppppp (a muted brass slide, the last one wobbling down)
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 3; lp.connect(d);
    [[233, 0, 0.32], [220, 0.42, 0.32], [208, 0.84, 0.32], [196, 1.26, 1.25]].forEach(([f, dt, len], i) => {
      const last = i === 3, a = tone(lp, t + dt, 'sawtooth', f * 1.02, last ? f * 0.9 : f * 0.97, len, 0.16, 0.03), b = tone(lp, t + dt, 'square', f * 0.5, last ? f * 0.45 : f * 0.485, len, 0.05, 0.03);
      // the "wah": the mute opening and closing on each note
      lp.frequency.setValueAtTime(500, t + dt); lp.frequency.linearRampToValueAtTime(1300, t + dt + 0.12); lp.frequency.linearRampToValueAtTime(700, t + dt + len);
      if (last) for (const o of [a, b]) { const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 7; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + dt + 0.2); lfo.stop(t + dt + len + 0.1); }
    });
  },
  thud(d, t) { tone(d, t, 'sine', 90, 40, 0.12, 0.5); noise(d, t, 0.06, 'lowpass', 500, 1, 0.3); },
  bleep(d, t) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 1000 * _pv; const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.24, t + 0.012); g.gain.setValueAtTime(0.24, t + 0.36); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.39); o.connect(g); g.connect(d); o.start(t); o.stop(t + 0.42); _endT = Math.max(_endT, t + 0.45); },      // a TV censor's bleep: a flat 1 kHz tone (MIDDLE FINGER)
  yawn(d, t) { const lp = filt(d, 'lowpass', 1100, 2); tone(lp, t, 'sawtooth', 140, 210, 0.48, 0.16, 0.18); tone(lp, t + 0.45, 'sawtooth', 210, 110, 0.8, 0.16, 0.06); noise(d, t, 1.25, 'bandpass', 850, 1.4, 0.28, 0.3); },      // (a big yawn: a breathy voice up, then sighing down)
  boom(d, t) { tone(d, t, 'sine', 78, 36, 1.1, 0.9, 0.004); tone(d, t, 'square', 82, 41, 0.45, 0.08, 0.004); tone(d, t, 'sine', 160, 60, 0.3, 0.4, 0.003); noise(d, t, 0.25, 'lowpass', 320, 0.8, 0.5, 0.002); noise(d, t, 0.04, 'lowpass', 1200, 1, 0.22, 0.001); },      // (the meme's boom: deep, a long tail)
  shutter(d, t) { noise(d, t, 0.03, 'highpass', 3000, 1, 0.5, 0.001); noise(d, t + 0.06, 0.04, 'bandpass', 2000, 2, 0.4, 0.001); const o = tone(d, t + 0.12, 'sawtooth', 220, 260, 0.14, 0.07, 0.01); wobble(o, t + 0.12, 0.16, 60, 40); },      // a camera: click-clack and the film winding on
  sizzle(d, t) { noise(d, t, 1.6, 'highpass', 4000, 0.5, 0.25, 0.1); },
  fizz(d, t) { noise(d, t, 1.2, 'bandpass', 5000, 0.8, 0.5, 0.02); tone(d, t, 'sine', 200, 900, 0.3, 0.2); },
  whistle(d, t) { tone(d, t, 'sine', 2600, 2700, 0.12, 0.3); tone(d, t + 0.18, 'sine', 2600, 2400, 0.35, 0.3); },
  jet(d, t) { noise(d, t, 2.5, 'lowpass', 600, 1, 0.5, 0.6); tone(d, t, 'sawtooth', 110, 220, 2.2, 0.06, 0.5); },
  siu(d, t) {          // a stadium roar and a big "SIUUUUU"
    noise(d, t, 2.6, 'bandpass', 700, 0.6, 0.55, 0.4); noise(d, t + 0.3, 2.2, 'bandpass', 1500, 0.8, 0.25, 0.3);
    noise(d, t + 0.55, 0.12, 'highpass', 5000, 0.7, 0.45, 0.01);                                   // "S"
    const o = tone(d, t + 0.65, 'sawtooth', 300, 360, 1.5, 0.12, 0.05);                             // "IUUUUU"
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lg = ctx.createGain(); lg.gain.value = 12; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t + 0.65); lfo.stop(t + 2.3);
    tone(d, t + 0.65, 'sine', 600, 720, 1.5, 0.1, 0.05);
  },
  clink(d, t) { tone(d, t, 'triangle', 1800 + Math.random() * 400, 1700, 0.15, 0.2, 0.001); },

  // ================================================================ the rehaul: a sound of its own for every kind of thing
  // ---- buttons and little interface moments
  tap(d, t) { click(d, t, 1900, 0.7); tone(d, t, 'sine', 900, 700, 0.04, 0.3, 0.001); },                           // a button: a soft tick
  toggle(d, t) { click(d, t, 2400, 0.8); click(d, t + 0.05, 1500, 0.7); tone(d, t + 0.05, 'square', 300, 300, 0.02, 0.1, 0.001); },                                            // a switch flicked
  notify(d, t) { bell(d, t, 880, 0.25, 0.5); bell(d, t + 0.13, 1318, 0.25, 0.6); },                                   // someone wants you: a two-note chime
  spawn(d, t) { for (let i = 0; i < 3; i++) tone(d, t + i * 0.04, 'sine', 1400 + i * 500, 1600 + i * 500, 0.08, 0.25, 0.003); },   // something appears: a sparkle
  pickup(d, t) { noise(d, t, 0.05, 'bandpass', 3200, 1.5, 0.35, 0.002); tone(d, t, 'sine', 520, 820, 0.05, 0.25, 0.002); },         // grabbed: a rustle and an upward blip
  sprint(d, t) { const f = noise(d, t, 0.32, 'bandpass', 600, 1.8, 0.45, 0.04); f.frequency.exponentialRampToValueAtTime(3200, t + 0.32); tone(d, t, 'triangle', 220, 440, 0.25, 0.12, 0.02); },
  walk(d, t) { const f = noise(d, t, 0.25, 'bandpass', 2400, 1.8, 0.3, 0.02); f.frequency.exponentialRampToValueAtTime(500, t + 0.25); tone(d, t, 'triangle', 440, 220, 0.25, 0.12, 0.02); },      // sprint off: slowing down
  // ---- money, machines, bells
  coin(d, t) {          // the till: ka-CHING
    noise(d, t, 0.05, 'bandpass', 1800, 2, 0.4, 0.002); click(d, t + 0.02, 900, 0.4);
    bell(d, t + 0.09, 2093, 0.55, 0.45); bell(d, t + 0.09, 2637, 0.5, 0.35); bell(d, t + 0.16, 3136, 0.45, 0.25);
  },
  jackpot(d, t) {       // the fruit machine pays out: a bright arpeggio and coins pouring into the tray
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(d, t + i * 0.07, 'square', f, f, 0.1, 0.09, 0.004));
    for (let i = 0; i < 14; i++) bell(d, t + 0.45 + i * 0.055 + Math.random() * 0.03, 2400 + Math.random() * 1600, 0.12, 0.13);
  },
  reels(d, t) {         // the reels spinning: a fast mechanical ratchet slowing down, then a clunk
    let tt = t; for (let i = 0; i < 16; i++) { click(d, tt, 1300 + (i % 2) * 300, 0.22); tt += 0.035 + i * 0.006; }
    click(d, tt + 0.05, 500, 0.5); tone(d, tt + 0.05, 'sine', 140, 90, 0.08, 0.35, 0.002);
  },
  bell(d, t) { bell(d, t, 1760, 1.0, 0.6); bell(d, t, 2217, 0.9, 0.3); },                                             // the service bell on the hatch: ding!
  ding(d, t) { bell(d, t, 1568, 0.6, 0.45); },                                                                         // a glass full / ready
  // ---- the bar: pouring, glasses, cans, the soda gun
  pour(d, t) {          // a pint pouring: a filling gurgle that rises as the glass fills
    const f = noise(d, t, 1.1, 'bandpass', 380, 4, 0.8, 0.08); f.frequency.exponentialRampToValueAtTime(900, t + 1.1);
    for (let i = 0; i < 6; i++) tone(d, t + 0.1 + i * 0.15 + Math.random() * 0.05, 'sine', 300 + i * 40, 520 + i * 40, 0.05, 0.12, 0.005);
  },
  glass(d, t) { for (let i = 0; i < 2; i++) { const f = 2200 + Math.random() * 900; bell(d, t + i * 0.07, f, 0.35, 0.22 - i * 0.06); bell(d, t + i * 0.07, f * 1.51, 0.25, 0.08); } },   // glasses together
  can(d, t) {           // a can landing / rolling: a hollow tinny clank
    bell(d, t, 620 + Math.random() * 120, 0.18, 0.4); bell(d, t, 1900 + Math.random() * 300, 0.12, 0.2); noise(d, t, 0.04, 'highpass', 2500, 1, 0.3, 0.001);
    for (let i = 1; i < 4; i++) bell(d, t + i * 0.09, 700 + Math.random() * 100, 0.07, 0.12 / i);
  },
  clack(d, t) { click(d, t, 700, 0.9); tone(d, t, 'square', 260, 180, 0.05, 0.3, 0.001); },                          // something plastic put back in its holder
  // ---- things landing, being hit, being thrown
  land(d, t) { tone(d, t, 'sine', 120, 55, 0.1, 0.55, 0.002); noise(d, t, 0.08, 'lowpass', 900, 1, 0.35, 0.002); noise(d, t + 0.01, 0.05, 'bandpass', 2400, 1, 0.12, 0.002); },   // a thing dropped on the floor
  punch(d, t) {         // a fist landing: a meaty thump with a slap on top
    tone(d, t, 'sine', 130, 55, 0.12, 0.8, 0.001); noise(d, t, 0.03, 'highpass', 2500, 0.8, 0.7, 0.001); noise(d, t + 0.01, 0.25, 'lowpass', 260, 2, 0.6, 0.01); tone(d, t + 0.03, 'sawtooth', 210, 120, 0.15, 0.08, 0.01);   // (and an 'oof')
  },
  slap(d, t) { noise(d, t, 0.07, 'highpass', 1800, 0.7, 0.9, 0.001); noise(d, t, 0.12, 'bandpass', 900, 1.5, 0.3, 0.002); },
  throw(d, t) { const f = noise(d, t, 0.22, 'bandpass', 900, 3, 0.9, 0.03); f.frequency.exponentialRampToValueAtTime(260, t + 0.22); },     // something flung: a falling swish
  dart(d, t) { click(d, t, 3200, 0.45); tone(d, t, 'sine', 300, 180, 0.06, 0.4, 0.001); noise(d, t + 0.005, 0.04, 'lowpass', 1200, 1, 0.25, 0.001); },   // a dart hitting the board: thunk
  paddle(d, t) { bell(d, t, 540, 0.09, 0.55); click(d, t, 4200, 0.4); noise(d, t, 0.02, 'bandpass', 1100, 3, 0.3, 0.001); },                          // the ping pong bat: tock
  bounce(d, t) { tone(d, t, 'sine', 2350, 2200, 0.025, 0.3, 0.001); tone(d, t, 'sine', 3720, 3600, 0.015, 0.12, 0.001); tone(d, t, 'triangle', 900, 800, 0.02, 0.12, 0.001); click(d, t, 5000, 0.15); },      // the ball on the table: a hollow celluloid pik
  // ---- the voice of things: a dog, a grunt, a buzzer, an engine
  bark(d, t) { for (const dt of [0, 0.26]) { tone(d, t + dt, 'sawtooth', 520, 300, 0.12, 0.3, 0.008); noise(d, t + dt, 0.1, 'bandpass', 1100, 2, 0.35, 0.005); } },
  screech(d, t) {      // an eagle's cry (Kayla, in Lewis's GLAD ALL OVER): the film eagle's raspy, high "kee-eeerr", falling away
    const bp = filt(d, 'bandpass', 2600, 1.2), o = tone(bp, t, 'sawtooth', 3100, 1700, 0.62, 0.5, 0.015); wobble(o, t, 0.7, 70, 240);
    tone(bp, t + 0.02, 'square', 1550, 900, 0.5, 0.12, 0.02); noise(d, t, 0.5, 'bandpass', 3000, 3, 0.18, 0.02);
  },
  grunt(d, t) { const o = tone(d, t, 'sawtooth', 110, 85, 0.45, 0.35, 0.04); wobble(o, t, 0.5, 9, 8); noise(d, t, 0.4, 'bandpass', 500, 2, 0.25, 0.04); },
  buzz(d, t) { const o = tone(d, t, 'sawtooth', 140, 150, 1.2, 0.2, 0.02); wobble(o, t, 1.3, 32, 20); noise(d, t, 1.2, 'bandpass', 3000, 2, 0.08, 0.02); },   // clippers
  engine(d, t) {        // a van pulling away: a revving engine that drops into the distance
    const o = tone(d, t, 'sawtooth', 55, 95, 1.6, 0.22, 0.1); wobble(o, t, 1.8, 26, 9); const f = noise(d, t, 1.6, 'lowpass', 300, 2, 0.4, 0.15); f.frequency.exponentialRampToValueAtTime(1100, t + 1.2);
  },
  skid(d, t) { const o = tone(d, t, 'square', 1500, 1100, 0.6, 0.08, 0.01); wobble(o, t, 0.7, 40, 60); noise(d, t, 0.6, 'bandpass', 2600, 4, 0.4, 0.02); },   // tyres screech
  plane(d, t) { noise(d, t, 2.4, 'bandpass', 900, 0.8, 0.45, 0.7); const f = noise(d, t, 2.4, 'highpass', 2500, 0.7, 0.18, 0.9); f.frequency.exponentialRampToValueAtTime(6000, t + 2.2); tone(d, t, 'triangle', 330, 520, 2.2, 0.04, 0.6); },
  grow(d, t) { for (let i = 0; i < 6; i++) tone(d, t + i * 0.06, 'triangle', 400 * Math.pow(1.19, i), 420 * Math.pow(1.19, i), 0.14, 0.25, 0.005); },   // something growing: a magic rising run
  tick(d, t) { click(d, t, 2600, 0.7); tone(d, t, 'sine', 1200, 1200, 0.03, 0.3, 0.001); },                          // a countdown tick
  stomp(d, t) { tone(d, t, 'sine', 80, 40, 0.18, 0.9, 0.002); bell(d, t, 240, 0.16, 0.35); noise(d, t, 0.04, 'bandpass', 900, 2, 0.5, 0.001); noise(d, t + 0.02, 0.15, 'bandpass', 3500, 1, 0.12, 0.01); },     // a stamping foot / kick drum
  clap(d, t) { for (let i = 0; i < 3; i++) noise(d, t + i * 0.011, 0.05, 'bandpass', 1300, 1.2, 0.6, 0.001); },
  drum(d, t) { tone(d, t, 'sine', 190, 105, 0.32, 0.8, 0.002); tone(d, t, 'triangle', 300, 170, 0.12, 0.25, 0.002); noise(d, t, 0.12, 'bandpass', 2600, 0.8, 0.35, 0.001); },
  zap(d, t) { const o = tone(d, t, 'square', 1800, 200, 0.25, 0.28, 0.002); wobble(o, t, 0.3, 50, 300); },             // a jolt of energy
  kiss(d, t) { tone(d, t, 'sine', 1200, 2600, 0.05, 0.3, 0.002); noise(d, t + 0.03, 0.03, 'highpass', 4000, 1, 0.3, 0.001); },
  rip(d, t) { for (let i = 0; i < 12; i++) noise(d, t + i * 0.03, 0.025, 'bandpass', 900 + i * 260, 2, 0.6, 0.002); },
  cheer(d, t) {         // a crowd going up
    noise(d, t, 1.8, 'bandpass', 900, 0.7, 0.5, 0.25); noise(d, t + 0.1, 1.6, 'bandpass', 2100, 1, 0.22, 0.3);
    for (let i = 0; i < 8; i++) tone(d, t + 0.1 + Math.random() * 0.6, 'sawtooth', 380 + Math.random() * 300, 520 + Math.random() * 300, 0.5 + Math.random() * 0.4, 0.025, 0.1);
  },
  aww(d, t) { noise(d, t, 1.2, 'bandpass', 600, 1, 0.4, 0.2); for (let i = 0; i < 5; i++) tone(d, t + Math.random() * 0.2, 'sawtooth', 340 + Math.random() * 120, 200 + Math.random() * 60, 1.0, 0.025, 0.15); },   // the crowd groans
  snore(d, t) { const f = noise(d, t, 1.4, 'bandpass', 220, 5, 1.0, 0.6); f.frequency.linearRampToValueAtTime(140, t + 1.4); tone(d, t + 0.4, 'sawtooth', 70, 60, 0.9, 0.08, 0.4); },
  anthem(d, t) { [392, 392, 440, 392, 523, 494].forEach((f, i) => { tone(d, t + i * 0.22, 'sawtooth', f, f, 0.2, 0.09, 0.02); tone(d, t + i * 0.22, 'triangle', f / 2, f / 2, 0.2, 0.12, 0.02); }); },   // a terrace chant
  // ---- imposter
  vote(d, t) { bell(d, t, 620, 0.09, 0.4); noise(d, t, 0.03, 'bandpass', 2000, 1.5, 0.6, 0.001); click(d, t + 0.01, 3500, 0.4); },        // a stamp
  fixed(d, t) { [659, 880, 1319].forEach((f, i) => bell(d, t + i * 0.08, f, 0.35, 0.35)); },                                 // a task done
  alarm(d, t) { for (let i = 0; i < 3; i++) { tone(d, t + i * 0.42, 'sawtooth', 620, 620, 0.18, 0.18, 0.01); tone(d, t + i * 0.42 + 0.2, 'sawtooth', 460, 460, 0.18, 0.18, 0.01); } },   // a klaxon
  emergency(d, t) { for (let i = 0; i < 5; i++) bell(d, t + i * 0.12, 1400, 0.1, 0.4); },                                     // the emergency bell, rung hard
  kill(d, t) { const f = noise(d, t, 0.18, 'highpass', 2500, 1, 0.8, 0.002); f.frequency.exponentialRampToValueAtTime(7000, t + 0.15); tone(d, t + 0.05, 'sine', 140, 40, 0.3, 0.9, 0.002); noise(d, t + 0.06, 0.4, 'lowpass', 700, 2, 0.4, 0.01); },
  vent(d, t) { bell(d, t, 330, 0.7, 0.45); bell(d, t, 517, 0.6, 0.3); bell(d, t, 1210, 0.4, 0.15); for (let i = 0; i < 4; i++) noise(d, t + 0.05 + i * 0.07, 0.04, 'bandpass', 4000, 3, 0.25 / (i + 1), 0.001); },   // a metal hatch clanging
  sinister(d, t) { tone(d, t, 'sawtooth', 55, 52, 1.6, 0.25, 0.2); tone(d, t, 'sawtooth', 82, 78, 1.6, 0.15, 0.2); tone(d, t + 0.3, 'sine', 1244, 1174, 1.2, 0.05, 0.3); },
  crewmate(d, t) { [523, 784, 1047, 1568].forEach((f, i) => bell(d, t + i * 0.1, f, 0.6, 0.3)); },
  lightsout(d, t) { const o = tone(d, t, 'sawtooth', 240, 30, 0.9, 0.25, 0.005); click(d, t, 1200, 0.5); noise(d, t, 0.9, 'lowpass', 900, 1, 0.2, 0.02); },
  // ---- cleaning, cards, wires (the little imposter jobs)
  scrub(d, t) { noise(d, t, 0.14, 'bandpass', 2600 + Math.random() * 800, 2.5, 0.35, 0.03); },
  swipe(d, t) { const f = noise(d, t, 0.25, 'bandpass', 1500, 4, 0.5, 0.01); f.frequency.exponentialRampToValueAtTime(3800, t + 0.22); },
  beep(d, t) { tone(d, t, 'square', 1046, 1046, 0.08, 0.22, 0.003); tone(d, t, 'sine', 2092, 2092, 0.06, 0.1, 0.003); },
  error(d, t) { tone(d, t, 'square', 180, 180, 0.12, 0.2, 0.003); tone(d, t + 0.15, 'square', 140, 140, 0.18, 0.2, 0.003); },
  // ---- power-ups
  powerup(d, t) { [392, 523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * 0.05, 'square', f, f * 1.02, 0.09, 0.1, 0.003)); bell(d, t + 0.27, 2093, 0.5, 0.25); },
  powerdown(d, t) { [784, 659, 523, 392].forEach((f, i) => tone(d, t + i * 0.07, 'triangle', f, f * 0.97, 0.1, 0.16, 0.003)); },
  hoover(d, t) { const o = tone(d, t, 'sawtooth', 90, 240, 0.8, 0.12, 0.2); wobble(o, t, 1.6, 60, 4); noise(d, t, 1.4, 'bandpass', 1400, 1, 0.5, 0.3); },
  suck(d, t) { const f = noise(d, t, 0.25, 'bandpass', 400, 3, 0.4, 0.05); f.frequency.exponentialRampToValueAtTime(3000, t + 0.25); tone(d, t + 0.2, 'sine', 600, 1500, 0.05, 0.25, 0.002); },
  // ---- eating: more mouths
  snap(d, t) { const p = pitchScale; click(d, t, 2800 * p, 0.6); noise(d, t, 0.04, 'highpass', 3000 * p, 1, 0.5, 0.001); tone(d, t + 0.05, 'sine', 180 * p, 90 * p, 0.08, 0.3); },        // chocolate snapping
  lick(d, t) { const p = pitchScale; noise(d, t, 0.18, 'bandpass', 1600 * p, 3, 0.4, 0.04); tone(d, t + 0.05, 'sine', 700 * p, 400 * p, 0.12, 0.25, 0.02); },                              // ice cream
  rustle(d, t) { for (let i = 0; i < 5; i++) noise(d, t + i * 0.03 + Math.random() * 0.02, 0.04, 'highpass', 3500 + Math.random() * 2000, 1, 0.3, 0.002); },                               // a crisp packet
  strum(d, t) { [196, 247, 294, 392, 494, 587].forEach((f, i) => { tone(d, t + i * 0.018, 'triangle', f, f, 0.9, 0.06, 0.002); tone(d, t + i * 0.018, 'sawtooth', f * 2, f * 2, 0.15, 0.015, 0.002); }); },   // a guitar chord
  burp(d, t) { const o = tone(d, t, 'sawtooth', 95, 70, 0.55, 0.45, 0.03); wobble(o, t, 0.6, 22, 14); noise(d, t, 0.5, 'lowpass', 500, 4, 0.3, 0.03); },

  // ================================================================ more sounds: one of its own for every kind of thing
  // ---- the game: combos, growing a size, the meter, countdowns and stings
  combo(d, t) {        // a combo ticking up: each one in a quick run is a semitone higher, so a run of them climbs
    _comboN = t - _comboT < 1.6 ? Math.min(_comboN + 1, 14) : 0; _comboT = t;
    const f = 740 * Math.pow(2, _comboN / 12);
    tone(d, t, 'triangle', f, f * 1.06, 0.045, 0.22, 0.002); tone(d, t + 0.04, 'triangle', f * 1.5, f * 1.52, 0.07, 0.18, 0.002); tone(d, t + 0.04, 'sine', f * 3, f * 3, 0.05, 0.05, 0.002);
  },
  stageup(d, t) {      // growing a size: a deep swell, a bright rising run and a ringing chord on top
    const o = tone(d, t, 'sine', 70, 140, 0.5, 0.5, 0.08); wobble(o, t, 0.6, 7, 6);
    [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(d, t + 0.12 + i * 0.065, 'triangle', f, f, 0.16, 0.2, 0.004); bell(d, t + 0.12 + i * 0.065, f * 2, 0.12, 0.05); });
    for (const f of [1047, 1319, 1568, 2093]) tone(d, t + 0.47, 'triangle', f, f * 1.003, 0.9, 0.09, 0.01);
    const s = noise(d, t + 0.45, 0.8, 'highpass', 6000, 0.7, 0.07, 0.05); s.frequency.setValueAtTime(6000, t + 0.45); s.frequency.exponentialRampToValueAtTime(9000, t + 1.2);
  },
  meterpop(d, t) { tone(d, t, 'sine', 260, 620, 0.05, 0.4, 0.003); tone(d, t + 0.045, 'triangle', 1240, 1180, 0.06, 0.16, 0.002); },      // the eat meter bumping up: blup
  countdown(d, t) { tone(d, t, 'sine', 784, 784, 0.16, 0.35, 0.004); tone(d, t, 'triangle', 1568, 1568, 0.08, 0.06, 0.004); },           // 3.. 2.. 1..
  go(d, t) { tone(d, t, 'sine', 1568, 1568, 0.5, 0.35, 0.004); tone(d, t, 'triangle', 784, 784, 0.45, 0.18, 0.004); tone(d, t, 'sine', 3136, 3136, 0.2, 0.05, 0.004); },
  gamestart(d, t) {    // a game starting: two drum hits and a bright brassy stab
    for (const dt of [0, 0.14]) { tone(d, t + dt, 'sine', 150, 70, 0.18, 0.6, 0.002); noise(d, t + dt, 0.08, 'bandpass', 1800, 0.8, 0.25, 0.001); }
    const lp = filt(d, 'lowpass', 2400, 1); for (const f of [392, 494, 587, 784]) tone(lp, t + 0.3, 'sawtooth', f, f, 0.5, 0.1, 0.01);
    bell(d, t + 0.3, 1568, 0.5, 0.15);
  },
  timeup(d, t) {       // time's up: a game-show buzzer
    const lp = filt(d, 'lowpass', 1500, 2); tone(lp, t, 'sawtooth', 196, 194, 0.7, 0.3, 0.01); tone(lp, t, 'sawtooth', 207, 205, 0.7, 0.25, 0.01); tone(lp, t, 'square', 98, 98, 0.7, 0.12, 0.01);
  },
  award(d, t) {        // an award reveal: a timpani hit, a big brass chord and sparkles falling
    tone(d, t, 'sine', 98, 70, 0.6, 0.7, 0.003); noise(d, t, 0.3, 'lowpass', 400, 1, 0.3, 0.003);
    const lp = filt(d, 'lowpass', 1800, 1); for (const f of [262, 330, 392, 523, 659]) tone(lp, t + 0.02, 'sawtooth', f, f * 1.002, 1.1, 0.07, 0.03);
    for (let i = 0; i < 8; i++) bell(d, t + 0.15 + i * 0.07, 2637 * Math.pow(0.94, i), 0.4, 0.08);
  },
  drumroll(d, t) {     // a snare roll building for 1.2 seconds, then the hit
    for (let i = 0, n = 38; i < n; i++) { const k = i / n; noise(d, t + i * 0.03, 0.04, 'bandpass', 2200, 0.9, 0.08 + 0.3 * k, 0.001); if (i % 2) tone(d, t + i * 0.03, 'triangle', 220, 180, 0.03, 0.04 + 0.1 * k, 0.001); }
    tone(d, t + 1.16, 'sine', 120, 50, 0.3, 0.8, 0.002); noise(d, t + 1.16, 0.25, 'bandpass', 2400, 0.8, 0.5, 0.001); noise(d, t + 1.16, 0.6, 'highpass', 6000, 0.7, 0.18, 0.002);
  },
  victory(d, t) {      // your side won the match: a proper brass fanfare with drums
    const lp = filt(d, 'lowpass', 2600, 1);
    [[392, 0, 0.14], [392, 0.15, 0.08], [392, 0.24, 0.08], [523, 0.33, 0.35], [466, 0.7, 0.18], [523, 0.9, 0.7]].forEach(([f, dt, len]) => { tone(lp, t + dt, 'sawtooth', f, f, len, 0.14, 0.01); tone(lp, t + dt, 'square', f / 2, f / 2, len, 0.05, 0.01); });
    for (const f of [659, 784]) tone(lp, t + 0.9, 'sawtooth', f * 1.003, f, 0.7, 0.06, 0.02);
    for (const dt of [0, 0.33, 0.9]) { tone(d, t + dt, 'sine', 110, 55, 0.25, 0.55, 0.002); noise(d, t + dt, 0.3, 'highpass', 5000, 0.7, 0.12, 0.002); }
  },
  loadwhoosh(d, t) {   // the loading screen sweeping away: a deep rising swell and a sparkle as it lands
    const f = noise(d, t, 0.7, 'bandpass', 220, 1.4, 0.5, 0.25); f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.7);
    tone(d, t, 'sine', 70, 420, 0.65, 0.3, 0.25);
    [1760, 2349, 2794].forEach((x, i) => bell(d, t + 0.62 + i * 0.05, x, 0.35, 0.08));
  },
  airhorn(d, t) {      // a comedy air horn: two quick blasts and a long one
    const lp = filt(d, 'lowpass', 2600, 1.5);
    for (const [dt, len] of [[0, 0.12], [0.18, 0.12], [0.36, 0.55]]) for (const f of [415, 523, 622]) { const o = tone(lp, t + dt, 'sawtooth', f, f * 0.995, len, 0.09, 0.008); wobble(o, t + dt, len + 0.05, 30, 3); }
  },
  whistle_ref(d, t) {  // a referee's pea whistle: a short peep and a long trilling blast
    for (const [dt, len] of [[0, 0.12], [0.2, 0.55]]) { const o = tone(d, t + dt, 'sine', 2950, 2900, len, 0.22, 0.01); wobble(o, t + dt, len + 0.05, 28, 140); noise(d, t + dt, len, 'bandpass', 3000, 3, 0.12, 0.01); }
  },
  // ---- the lobby and voice chat
  ready(d, t) { tone(d, t, 'triangle', 660, 680, 0.06, 0.28, 0.003); tone(d, t + 0.07, 'triangle', 990, 1000, 0.12, 0.28, 0.003); bell(d, t + 0.07, 1980, 0.25, 0.08); },
  join(d, t) { [523, 659, 784].forEach((f, i) => tone(d, t + i * 0.07, 'sine', f, f, 0.22, 0.22, 0.006)); },
  leave(d, t) { tone(d, t, 'sine', 659, 659, 0.18, 0.22, 0.006); tone(d, t + 0.12, 'sine', 440, 430, 0.3, 0.22, 0.006); click(d, t + 0.36, 900, 0.2); },
  kick(d, t) {         // booted out of the lobby: a boot thump and a falling bwomp
    tone(d, t, 'sine', 140, 50, 0.14, 0.8, 0.002); noise(d, t, 0.05, 'bandpass', 1200, 1.2, 0.5, 0.001);
    const lp = filt(d, 'lowpass', 900, 3); const o = tone(lp, t + 0.08, 'sawtooth', 330, 90, 0.5, 0.25, 0.01); wobble(o, t + 0.08, 0.55, 8, 10);
  },
  mic_on(d, t) { click(d, t, 3200, 0.4); tone(d, t + 0.01, 'sine', 1000, 1000, 0.04, 0.22, 0.003); tone(d, t + 0.07, 'sine', 1500, 1500, 0.06, 0.22, 0.003); },      // mic on: bip-BIP
  mic_off(d, t) { click(d, t, 2400, 0.4); tone(d, t + 0.01, 'sine', 1500, 1500, 0.04, 0.2, 0.003); tone(d, t + 0.07, 'sine', 750, 720, 0.08, 0.2, 0.003); },      // mic off: BIP-bop
  // ---- impacts by what the thing is made of (short; the caller scales the volume by how hard it hit)
  hit_wood(d, t) { noise(d, t, 0.03, 'bandpass', 1200, 3, 0.5, 0.001); bell(d, t, 420, 0.09, 0.4); bell(d, t, 1150, 0.05, 0.15); tone(d, t, 'sine', 180, 150, 0.04, 0.2, 0.001); },      // a hollow wooden tok
  hit_metal(d, t) { click(d, t, 4000, 0.5); for (const [f, dur, pk] of [[523, 0.45, 0.25], [1347, 0.35, 0.16], [2213, 0.25, 0.1], [3571, 0.18, 0.06]]) tone(d, t, 'sine', f, f * 0.997, dur, pk, 0.001); },
  hit_glass(d, t) { click(d, t, 6000, 0.35); bell(d, t, 3300, 0.22, 0.22); tone(d, t, 'sine', 4870, 4860, 0.12, 0.08, 0.001); },
  hit_soft(d, t) { noise(d, t, 0.09, 'lowpass', 650, 0.7, 0.6, 0.006); tone(d, t, 'sine', 150, 95, 0.07, 0.3, 0.004); },
  hit_plastic(d, t) { noise(d, t, 0.035, 'bandpass', 1900, 3, 1.0, 0.001); tone(d, t, 'square', 430, 390, 0.025, 0.15, 0.001); tone(d, t, 'sine', 1150, 1100, 0.05, 0.3, 0.001); },
  hit_ceramic(d, t) { click(d, t, 3600, 0.4); bell(d, t, 2350, 0.16, 0.25); tone(d, t, 'sine', 5150, 5100, 0.07, 0.07, 0.001); noise(d, t, 0.03, 'bandpass', 1500, 2, 0.2, 0.001); },
  hit_cardboard(d, t) { noise(d, t, 0.07, 'bandpass', 480, 1.2, 0.7, 0.002); noise(d, t + 0.005, 0.04, 'highpass', 2600, 0.8, 0.15, 0.002); tone(d, t, 'sine', 125, 90, 0.05, 0.3, 0.002); },
  slosh(d, t) {        // a drink sloshing about in the glass
    const a = noise(d, t, 0.18, 'bandpass', 350, 3, 0.6, 0.04); a.frequency.setValueAtTime(350, t); a.frequency.exponentialRampToValueAtTime(900, t + 0.15);
    const b = noise(d, t + 0.16, 0.2, 'bandpass', 800, 3, 0.45, 0.04); b.frequency.setValueAtTime(800, t + 0.16); b.frequency.exponentialRampToValueAtTime(380, t + 0.36);
    for (let i = 0; i < 3; i++) tone(d, t + 0.05 + i * 0.09 + Math.random() * 0.03, 'sine', 280 + Math.random() * 150, 480 + Math.random() * 200, 0.04, 0.08, 0.004);
  },
  shatter(d, t) {      // a plate or a glass breaking: a crack with a ringing clank, then the pieces bouncing apart in little bursts
    noise(d, t, 0.03, 'highpass', 2500, 0.7, 0.9, 0.0008); bell(d, t, 1150, 0.12, 0.35); bell(d, t, 1730, 0.1, 0.2); tone(d, t, 'sine', 260, 140, 0.04, 0.3, 0.001);
    for (const [dt, n] of [[0.09, 5], [0.21, 4], [0.3, 3], [0.37, 2]]) for (let i = 0; i < n; i++) { const tt = t + dt + Math.random() * 0.03; bell(d, tt, 2500 + Math.random() * 4000, 0.05, 0.16); click(d, tt, 4000 + Math.random() * 3000, 0.15); }
  },
  tipjar(d, t) {       // coins dropping into a glass jar
    [0, 0.07, 0.11, 0.19, 0.24].forEach((dt, i) => { click(d, t + dt, 5000, 0.25); bell(d, t + dt, 3200 + Math.random() * 1400, 0.12, 0.14); bell(d, t + dt, 1450 + i * 20, 0.25, 0.05); });
  },
  // ---- crowds (a room of people, kept soft)
  crowd_ooh(d, t) {    // the room going "ooooh": a dozen voices sliding up and down through an "oo"
    const bus = ctx.createGain(); bus.connect(filt(d, 'bandpass', 330, 3)); bus.connect(filt(d, 'bandpass', 850, 5));
    for (let i = 0; i < 12; i++) { const f = 150 + Math.random() * 130, s = t + Math.random() * 0.12; const o = bend(bus, s, 'sawtooth', [[0, f], [0.35, f * 1.3], [1.1, f * 0.85]], 0.08, 0.12, 0.4); wobble(o, s, 1.2, 4 + Math.random() * 3, 3); }
    noise(d, t, 1.1, 'lowpass', 500, 0.8, 0.12, 0.2);
  },
  crowd_laugh(d, t) {  // the room laughing: voices going "ha ha ha", each at its own speed
    const bus = ctx.createGain(); bus.connect(filt(d, 'bandpass', 750, 2.5)); bus.connect(filt(d, 'bandpass', 1250, 4));
    for (let v = 0; v < 7; v++) { let s = t + Math.random() * 0.25, f = 170 + Math.random() * 160; const gap = 0.13 + Math.random() * 0.06;
      for (let k = 0, n = 4 + Math.floor(Math.random() * 3); k < n; k++) { tone(bus, s, 'sawtooth', f, f * 0.88, 0.07, 0.35 * (1 - k / (n + 1)), 0.012); s += gap; f *= 0.97; } }
    noise(d, t, 1.2, 'bandpass', 1500, 0.8, 0.1, 0.15);
  },
  brawl(d, t) {        // it's kicking off: a chair scraping back, a table thumped, the room going up
    const a = noise(d, t, 0.3, 'bandpass', 700, 6, 0.4, 0.02); a.frequency.setValueAtTime(700, t); a.frequency.exponentialRampToValueAtTime(1300, t + 0.3);
    for (const dt of [0.25, 0.42, 0.55]) { tone(d, t + dt, 'sine', 110, 50, 0.12, 0.6, 0.002); noise(d, t + dt, 0.08, 'lowpass', 600, 1, 0.4, 0.002); }
    bell(d, t + 0.43, 2400, 0.18, 0.12);
    noise(d, t + 0.2, 1.2, 'bandpass', 800, 0.7, 0.3, 0.2); noise(d, t + 0.3, 1.0, 'bandpass', 1900, 1, 0.12, 0.2);
  },
  oneeighty(d, t) {    // ONE HUNDRED AND EIGHTY: the crowd erupts under three big brass hits
    noise(d, t, 1.8, 'bandpass', 1000, 0.6, 0.55, 0.08); noise(d, t + 0.05, 1.6, 'bandpass', 2500, 0.9, 0.2, 0.1);
    const lp = filt(d, 'lowpass', 2200, 1);
    [0, 0.22, 0.44].forEach((dt, i) => { const k = i === 2 ? 1.335 : 1; for (const f of [349, 440, 523]) tone(lp, t + dt, 'sawtooth', f * k, f * k, i === 2 ? 0.7 : 0.16, 0.08, 0.01); tone(d, t + dt, 'sine', 100, 55, 0.2, 0.5, 0.002); });
  },
  // ---- the imposter jobs: each its own
  guinness(d, t) {     // the stout settling: a creamy surge of tiny bubbles, then a soft chime
    const f = noise(d, t, 0.8, 'lowpass', 300, 1, 0.3, 0.15); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.8);
    for (let i = 0; i < 16; i++) tone(d, t + Math.random() * 0.75, 'sine', 2200 + Math.random() * 2400, 2600 + Math.random() * 2400, 0.015, 0.035, 0.002);
    bell(d, t + 0.75, 1175, 0.5, 0.3); bell(d, t + 0.75, 1760, 0.4, 0.12);
  },
  spill(d, t) {        // something overflowing: a splash and drips
    noise(d, t, 0.22, 'lowpass', 1300, 1, 0.75, 0.004); tone(d, t, 'sine', 240, 90, 0.12, 0.4, 0.002);
    for (let i = 0; i < 4; i++) tone(d, t + 0.1 + i * 0.08 + Math.random() * 0.04, 'sine', 700 + Math.random() * 400, 1500 + Math.random() * 600, 0.025, 0.14, 0.002);
  },
  ratchet(d, t) { for (let i = 0; i < 3; i++) { click(d, t + i * 0.025, 2300 - i * 200, 1.0 - i * 0.2); bell(d, t + i * 0.025, 1200 + i * 150, 0.03, 0.14); } },      // a valve wheel cranked round: clack clack clack
  // DYLAN'S workshop (js/dingers/dylan.js): what he's got in his hands, all of them quiet
  dd_mug(d, t) { bell(d, t, 1850, 0.07, 0.16); click(d, t, 900, 0.5); }, dd_sip(d, t) { const f = noise(d, t, 0.46, 'bandpass', 2300, 5, 0.3, 0.16); f.frequency.setValueAtTime(2300, t); f.frequency.exponentialRampToValueAtTime(5200, t + 0.44); for (let i = 0; i < 5; i++) tone(d, t + 0.12 + i * 0.066, 'sine', 620 + i * 90, 980 + i * 120, 0.022, 0.07, 0.002); }, dd_ahh(d, t) { noise(d, t, 0.42, 'bandpass', 900, 0.9, 0.1, 0.06); }, dd_teeth(d, t) { const f = noise(d, t, 1.0, 'bandpass', 4200, 2.2, 0.16, 0.35); f.frequency.setValueAtTime(3300, t); f.frequency.exponentialRampToValueAtTime(5600, t + 1.1); },
  dd_spanner(d, t) { bell(d, t, 1310, 0.35, 0.16); bell(d, t + 0.012, 2090, 0.2, 0.08); click(d, t, 1600, 0.4); }, dd_strum(d, t) { [147, 220, 294, 370].forEach((f, i) => { tone(d, t + i * 0.018, 'triangle', f, f * 0.997, 0.75, 0.13, 0.003); bell(d, t + i * 0.018, f * 4.1, 0.28, 0.045); }); click(d, t, 2100, 0.5); },
  dd_rag(d, t) { noise(d, t, 0.16, 'bandpass', 1900, 0.8, 0.12, 0.05); }, dd_board(d, t) { noise(d, t, 0.05, 'bandpass', 1150, 1.6, 0.5, 0.002); tone(d, t, 'triangle', 430, 330, 0.05, 0.22, 0.001); noise(d, t + 0.085, 0.03, 'bandpass', 3100, 4, 0.55, 0.001); bell(d, t + 0.085, 2250, 0.04, 0.09); }, dd_tick(d, t) { noise(d, t, 0.05, 'bandpass', 3600, 2, 0.22, 0.006); noise(d, t + 0.14, 0.12, 'bandpass', 4300, 2, 0.26, 0.012); }, dd_bench(d, t) { tone(d, t, 'sine', 120, 85, 0.08, 0.22, 0.003); noise(d, t, 0.06, 'lowpass', 500, 1, 0.2, 0.004); },
  dd_knee(d, t) { click(d, t, 1250, 1.3); click(d, t + 0.022, 620, 1.2); tone(d, t, 'sine', 330, 150, 0.03, 0.3, 0.001); click(d, t + 0.06, 1900, 0.4); }, dd_pop(d, t) { tone(d, t, 'sine', 620, 1500, 0.03, 0.26, 0.001); noise(d, t, 0.03, 'highpass', 4000, 1, 0.12, 0.001); },
  dd_tin(d, t) { click(d, t, 1500, 0.6); bell(d, t, 980, 0.06, 0.12); }, dd_rattle(d, t) { for (let i = 0; i < 6; i++) { const u = t + i * 0.052 + Math.random() * 0.008; click(d, u, i % 2 ? 2500 : 1900, 0.75); bell(d, u, i % 2 ? 2350 : 1780, 0.03, 0.09); } }, dd_spray(d, t) { noise(d, t, 0.44, 'highpass', 3600, 0.7, 0.13, 0.03); }, dd_knock(d, t) { tone(d, t, 'sine', 270, 205, 0.06, 0.34, 0.001); bell(d, t, 690, 0.16, 0.13); click(d, t, 1500, 0.8); },
  dd_ratchet(d, t) { for (let i = 0; i < 5; i++) { click(d, t + i * 0.034, 2500 + i * 60, 0.7); bell(d, t + i * 0.034, 1700, 0.02, 0.06); } }, dd_thud(d, t) { tone(d, t, 'sine', 165, 74, 0.12, 0.5, 0.002); noise(d, t, 0.05, 'bandpass', 1300, 1.2, 0.4, 0.002); bell(d, t, 410, 0.2, 0.09); tone(d, t + 0.17, 'sine', 150, 80, 0.07, 0.2, 0.002); }, dd_kiss(d, t) { noise(d, t, 0.035, 'bandpass', 2600, 3, 0.4, 0.003); tone(d, t, 'sine', 700, 1300, 0.03, 0.12, 0.002); },
  gas_hiss(d, t) {     // gas let out of a keg: a valve thunk and a falling hiss
    tone(d, t, 'sine', 160, 80, 0.07, 0.4, 0.002); click(d, t, 1400, 0.4);
    const f = noise(d, t + 0.02, 0.6, 'bandpass', 2800, 1.2, 0.55, 0.01); f.frequency.setValueAtTime(2800, t + 0.02); f.frequency.exponentialRampToValueAtTime(1100, t + 0.62);
  },
  card_beep(d, t) { tone(d, t, 'sine', 2730, 2730, 0.08, 0.3, 0.002); },      // the card machine reading the card: bip
  receipt(d, t) {      // paid: the approval double-beep, then the receipt printer chattering out the slip, and the tear
    tone(d, t, 'sine', 2730, 2730, 0.06, 0.28, 0.002); tone(d, t + 0.1, 'sine', 2730, 2730, 0.06, 0.28, 0.002);
    for (let i = 0; i < 9; i++) { noise(d, t + 0.22 + i * 0.045, 0.035, 'bandpass', 3200, 2, 0.25, 0.003); tone(d, t + 0.22 + i * 0.045, 'square', 140, 140, 0.03, 0.05, 0.002); }
    const r = noise(d, t + 0.66, 0.1, 'highpass', 2500, 0.8, 0.3, 0.01); r.frequency.setValueAtTime(2500, t + 0.66); r.frequency.exponentialRampToValueAtTime(6000, t + 0.76);
  },
  plug_in(d, t) {      // a jack lead pushed home: a click, a thump, a little speaker hum
    click(d, t, 1600, 0.6); tone(d, t + 0.01, 'sine', 120, 70, 0.07, 0.4, 0.002);
    const lp = filt(d, 'lowpass', 500, 1); tone(lp, t + 0.02, 'sawtooth', 100, 100, 0.25, 0.12, 0.01);
  },
  decks_on(d, t) {     // the decks back on: the needle drops, a scratch, two kicks
    click(d, t, 2500, 0.4); noise(d, t, 0.15, 'highpass', 5000, 0.7, 0.06, 0.005);
    const s = noise(d, t + 0.08, 0.2, 'bandpass', 700, 3, 0.45, 0.01); s.frequency.setValueAtTime(700, t + 0.08); s.frequency.exponentialRampToValueAtTime(2600, t + 0.15); s.frequency.exponentialRampToValueAtTime(600, t + 0.26);
    for (const dt of [0.32, 0.56]) { tone(d, t + dt, 'sine', 150, 45, 0.2, 0.8, 0.002); click(d, t + dt, 3000, 0.25); }
  },
  coins(d, t) { for (let i = 0; i < 6; i++) { const dt = i * 0.03 + Math.random() * 0.02; bell(d, t + dt, 1700 + Math.random() * 1300, 0.14, 0.12); click(d, t + dt, 3000, 0.15); } noise(d, t, 0.22, 'bandpass', 3500, 2, 0.12, 0.02); },      // a handful of coins scooped out: chink chink chink
  reel_stop(d, t) { click(d, t, 2200, 0.4); click(d, t + 0.02, 1900, 0.35); click(d, t + 0.045, 700, 0.6); tone(d, t + 0.045, 'sine', 210, 120, 0.06, 0.45, 0.001); bell(d, t + 0.045, 900, 0.06, 0.12); },      // a reel clunking to a stop
  cherry(d, t) { tone(d, t, 'square', 1319, 1319, 0.05, 0.14, 0.002); tone(d, t + 0.06, 'square', 1760, 1760, 0.08, 0.14, 0.002); tone(d, t + 0.06, 'sine', 3520, 3520, 0.06, 0.05, 0.002); },      // a cherry on the line: an 8-bit bleep
  plunger(d, t) {      // the plunger: a rubbery squelch and a suck
    const f = noise(d, t, 0.15, 'lowpass', 300, 7, 0.6, 0.01); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1000, t + 0.15);
    tone(d, t, 'sine', 260, 110, 0.1, 0.4, 0.004); tone(d, t + 0.12, 'sine', 500, 900, 0.03, 0.2, 0.002);
  },
  flush(d, t) {        // the toilet flushing: a rush of water and a gurgle draining away
    const f = noise(d, t, 1.4, 'bandpass', 900, 0.7, 0.55, 0.12); f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(400, t + 1.4);
    noise(d, t, 0.3, 'highpass', 3500, 0.7, 0.2, 0.03);
    for (let i = 0; i < 10; i++) tone(d, t + 0.4 + i * 0.09 + Math.random() * 0.04, 'sine', 180 + Math.random() * 120, 380 + Math.random() * 200, 0.05, 0.12, 0.005);
  },
  loo_catch(d, t) { noise(d, t, 0.06, 'lowpass', 1200, 0.8, 0.45, 0.004); tone(d, t, 'sine', 210, 140, 0.04, 0.2, 0.003); tone(d, t + 0.03, 'triangle', 560, 840, 0.05, 0.16, 0.003); },      // a loo roll caught: fwump, and a little 'got it'
  soggy(d, t) { const f = noise(d, t, 0.2, 'lowpass', 600, 5, 0.6, 0.005); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(250, t + 0.2); const o = tone(d, t, 'sine', 190, 60, 0.15, 0.4, 0.003); wobble(o, t, 0.2, 25, 30); },      // a wet one: splodge
  page_flip(d, t) { for (let i = 0; i < 4; i++) noise(d, t + i * 0.018, 0.02, 'highpass', 4000, 0.7, 0.25 - i * 0.04, 0.003); noise(d, t + 0.07, 0.06, 'bandpass', 1100, 1.5, 0.15, 0.01); },      // a page of the bookings riffled over
  stamp(d, t) {        // a rubber stamp: the spring goes ka-, the stamp goes CHUNK on the desk
    click(d, t, 2600, 0.35); tone(d, t + 0.05, 'sine', 150, 65, 0.12, 0.7, 0.002); noise(d, t + 0.05, 0.06, 'bandpass', 700, 1.5, 0.5, 0.001); bell(d, t + 0.05, 330, 0.08, 0.15);
  },
  wipe(d, t) { const o = tone(d, t, 'sine', 1700 + Math.random() * 300, 2300, 0.11, 0.12, 0.02); wobble(o, t, 0.15, 32, 90); noise(d, t, 0.12, 'bandpass', 3000, 2, 0.18, 0.03); },      // a cloth squeaking across a table
  broom(d, t) { noise(d, t, 0.18, 'highpass', 1800, 0.5, 0.35, 0.06); noise(d, t + 0.04, 0.08, 'bandpass', 5200, 1.5, 0.12, 0.01); },      // a broom's bristles: shhk
  mop(d, t) { const f = noise(d, t, 0.25, 'lowpass', 700, 2, 0.5, 0.03); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(1200, t + 0.2); tone(d, t + 0.05, 'sine', 320, 200, 0.12, 0.12, 0.01); },      // a wet mop going round
  keypad(d, t) { const lo = [697, 770, 852, 941][Math.floor(Math.random() * 4)]; tone(d, t, 'sine', 1209, 1209, 0.07, 0.16, 0.002); tone(d, t, 'sine', lo, lo, 0.07, 0.16, 0.002); },      // a keypad key: a phone-style double tone
  unlock(d, t) { [1000, 1333, 2000].forEach((f, i) => tone(d, t + i * 0.06, 'triangle', f, f, 0.05, 0.2, 0.002)); click(d, t + 0.22, 900, 0.5); tone(d, t + 0.22, 'sine', 180, 110, 0.06, 0.3, 0.002); },      // code accepted: bleep bleep bleep, clunk
  breaker(d, t) {      // a circuit breaker thrown: a heavy clunk, a spit of sparks, the hum coming back
    click(d, t, 900, 0.9); tone(d, t, 'sine', 110, 50, 0.1, 0.6, 0.001);
    for (let i = 0; i < 4; i++) noise(d, t + 0.01 + Math.random() * 0.06, 0.012, 'highpass', 5000, 0.7, 0.4, 0.0005);
    const lp = filt(d, 'lowpass', 400, 1); tone(lp, t + 0.05, 'sawtooth', 100, 100, 0.3, 0.1, 0.05);
  },
  gas_tap(d, t) { bell(d, t, 720, 0.06, 0.3); click(d, t, 2100, 0.5); noise(d, t + 0.02, 0.15, 'highpass', 4000, 0.7, 0.25, 0.005); },      // the gas valve lever: clack and a puff
  coupler(d, t) { tone(d, t, 'sine', 120, 70, 0.08, 0.5, 0.001); bell(d, t, 310, 0.2, 0.3); bell(d, t + 0.01, 830, 0.12, 0.15); click(d, t, 1800, 0.4); },      // the keg coupler: a heavy metal clunk
  keg_roll(d, t) { tone(d, t, 'sine', 105, 88, 0.45, 0.6, 0.004); bell(d, t, 236, 0.35, 0.3); bell(d, t, 590, 0.15, 0.1); noise(d, t, 0.4, 'lowpass', 300, 1, 0.3, 0.01); },      // a full keg set down: a hollow boom
  pulley(d, t) { const o = tone(d, t, 'square', 760, 690, 0.06, 0.14, 0.005); wobble(o, t, 0.08, 45, 40); click(d, t, 1300, 0.5); },      // the parasol's winder creaking
  parasol(d, t) {      // the parasol opening: a whoosh up, then the canopy snapping taut
    const f = noise(d, t, 0.25, 'bandpass', 300, 1.5, 0.45, 0.06); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
    noise(d, t + 0.27, 0.04, 'bandpass', 1300, 1.2, 0.8, 0.001); tone(d, t + 0.27, 'sine', 180, 110, 0.06, 0.4, 0.001); click(d, t + 0.3, 2000, 0.3);
  },
  fry(d, t) { for (let i = 0; i < 14; i++) noise(d, t + Math.random() * 0.5, 0.02, 'bandpass', 2000 + Math.random() * 3000, 2, 0.25, 0.001); noise(d, t, 0.5, 'highpass', 5000, 0.7, 0.08, 0.05); },      // the fryer bubbling and spitting
  flare(d, t) { const f = noise(d, t, 0.7, 'lowpass', 250, 1, 0.8, 0.05); f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(1600, t + 0.25); tone(d, t, 'sine', 70, 40, 0.5, 0.5, 0.05); noise(d, t + 0.1, 0.6, 'highpass', 3000, 0.7, 0.1, 0.1); },      // the fat catching: WHOOMPH
  dish_splash(d, t) { noise(d, t, 0.2, 'lowpass', 1500, 1, 0.5, 0.004); bell(d, t + 0.02, 480, 0.25, 0.3); bell(d, t + 0.02, 1290, 0.15, 0.1); tone(d, t, 'sine', 200, 120, 0.08, 0.25, 0.002); },      // a pot into the sink
  glass_stack(d, t) { bell(d, t, 3400, 0.18, 0.25); click(d, t, 5500, 0.3); tone(d, t, 'sine', 900, 800, 0.03, 0.2, 0.001); },      // a glass stacked on a glass
  shard(d, t) { for (let i = 0; i < 3; i++) bell(d, t + i * 0.025 + Math.random() * 0.01, 5200 + Math.random() * 2000, 0.05, 0.25); click(d, t, 2600, 0.4); },      // a bit of broken glass into the dustpan
  pipe_turn(d, t) { bell(d, t, 880, 0.08, 0.25); click(d, t, 1400, 0.4); noise(d, t, 0.06, 'bandpass', 2600, 3, 0.2, 0.004); },      // a cable joint turned
  barrier(d, t) {      // the car park barrier: the motor whirring it up, then a clunk at the top
    const lp = filt(d, 'lowpass', 600, 1.5); const o = tone(lp, t, 'sawtooth', 70, 140, 0.8, 0.35, 0.05); wobble(o, t, 0.9, 40, 6);
    noise(d, t, 0.8, 'bandpass', 1200, 2, 0.08, 0.1); click(d, t + 0.85, 700, 0.7); tone(d, t + 0.85, 'sine', 160, 90, 0.08, 0.4, 0.001);
  },
  corkscrew(d, t) { const o = tone(d, t, 'sine', 950, 1150, 0.06, 0.25, 0.01); wobble(o, t, 0.08, 60, 60); noise(d, t, 0.06, 'bandpass', 1600, 3, 0.35, 0.01); },      // the corkscrew creaking in
  cork(d, t) { tone(d, t, 'sine', 240, 1100, 0.025, 0.7, 0.001); tone(d, t, 'sine', 180, 120, 0.05, 0.4, 0.001); noise(d, t, 0.03, 'bandpass', 1500, 1.5, 0.5, 0.001); noise(d, t + 0.03, 0.35, 'highpass', 4500, 0.7, 0.08, 0.02); },      // a cork: POP and a breath of air
  wine_glass(d, t) { tone(d, t, 'sine', 1760, 1758, 1.1, 0.16, 0.002); tone(d, t, 'sine', 1764, 1762, 1.1, 0.12, 0.002); tone(d, t, 'sine', 4870, 4850, 0.4, 0.04, 0.002); },      // a fine wine glass, ringing
  wine_pour(d, t) { for (let i = 0; i < 3; i++) { tone(d, t + i * 0.08, 'sine', 170, 320, 0.05, 0.2, 0.006); noise(d, t + i * 0.08, 0.05, 'lowpass', 800, 2, 0.15, 0.006); } },      // glug glug glug
  napkin(d, t) { const f = noise(d, t, 0.22, 'bandpass', 600, 0.6, 0.3, 0.07); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.22); noise(d, t + 0.2, 0.03, 'highpass', 3000, 0.7, 0.2, 0.002); },      // a fold of cloth: a soft swish and a crease
  fold_done(d, t) { noise(d, t, 0.08, 'lowpass', 600, 1, 0.3, 0.01); tone(d, t + 0.05, 'triangle', 1047, 1047, 0.2, 0.15, 0.004); tone(d, t + 0.13, 'triangle', 1568, 1568, 0.3, 0.13, 0.004); },      // a napkin done: a soft pat and a chime
  lightswitch(d, t) { click(d, t, 1300, 0.8); tone(d, t, 'sine', 240, 160, 0.03, 0.3, 0.001); click(d, t + 0.008, 3200, 0.3); },      // a chunky wall switch
  bulbs_on(d, t) { const lp = filt(d, 'lowpass', 500, 1); tone(lp, t, 'sawtooth', 100, 100, 0.7, 0.12, 0.2); bell(d, t + 0.15, 1319, 0.6, 0.2); bell(d, t + 0.25, 1976, 0.6, 0.15); },      // the lights back on: a hum and a chime
  shock(d, t) { const o = tone(d, t, 'square', 70, 60, 0.35, 0.25, 0.002); wobble(o, t, 0.4, 13, 25); for (let i = 0; i < 8; i++) noise(d, t + Math.random() * 0.35, 0.015, 'highpass', 4000, 0.7, 0.45, 0.0005); },      // ZZZT: a belt off the mains
  bulb_in(d, t) { const o = tone(d, t, 'sine', 2300, 2500, 0.04, 0.06, 0.005); wobble(o, t, 0.05, 50, 80); click(d, t + 0.06, 1700, 0.5); tone(d, t + 0.06, 'sine', 600, 500, 0.03, 0.15, 0.001); },      // a new bulb screwed in
  bulb_twist(d, t) { tone(d, t, 'sine', 2700, 2450, 0.04, 0.18, 0.004); noise(d, t, 0.04, 'bandpass', 3200, 4, 0.25, 0.004); },      // a bulb squeaking as it turns
  bulb_out(d, t) { bell(d, t, 4100, 0.12, 0.15); tone(d, t, 'sine', 650, 500, 0.04, 0.2, 0.002); },      // the dead one out
  grill(d, t) { noise(d, t, 0.9, 'highpass', 3200, 0.7, 0.45, 0.01); tone(d, t, 'sine', 140, 90, 0.06, 0.3, 0.002); noise(d, t, 0.15, 'bandpass', 900, 1, 0.2, 0.004); },      // a burger slapped on the hot grill: TSSSS
  flip(d, t) { noise(d, t, 0.06, 'bandpass', 3200, 2.5, 0.35, 0.004); noise(d, t + 0.09, 0.05, 'lowpass', 900, 1, 0.5, 0.002); noise(d, t + 0.1, 0.5, 'highpass', 3800, 0.7, 0.3, 0.01); },      // the spatula scrapes, the burger slaps down and sizzles
  plate_down(d, t) { tone(d, t, 'sine', 200, 150, 0.04, 0.3, 0.002); [0, 0.07, 0.12, 0.15, 0.17].forEach((dt, i) => bell(d, t + dt, 1900, 0.06, 0.16 / (i + 1))); },      // a plate set down, rattling still
  bin(d, t) { tone(d, t, 'sine', 150, 100, 0.1, 0.5, 0.002); noise(d, t, 0.1, 'bandpass', 600, 3, 0.4, 0.002); bell(d, t, 380, 0.12, 0.15); },      // in the bin: a hollow thunk
  tap_fill(d, t) { const f = noise(d, t, 0.3, 'bandpass', 600, 3, 0.7, 0.02); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(1500, t + 0.3); tone(d, t, 'sine', 320, 900, 0.3, 0.1, 0.03); },      // the outside tap filling a can
  watering(d, t) { for (let i = 0; i < 7; i++) { const s = t + Math.random() * 0.25, f = 1400 + Math.random() * 1400; tone(d, s, 'sine', f, f * 1.6, 0.02, 0.08, 0.001); } noise(d, t, 0.28, 'bandpass', 2600, 1.5, 0.1, 0.04); },      // a watering can's rose: drips pattering on leaves
  bloom(d, t) { [784, 988, 1175, 1568].forEach((f, i) => bell(d, t + i * 0.05, f, 0.4, 0.12)); noise(d, t + 0.1, 0.3, 'highpass', 7000, 0.7, 0.04, 0.05); },      // a happy basket: a soft harp run
  plop(d, t) { tone(d, t, 'sine', 950, 280, 0.06, 0.45, 0.002); noise(d, t, 0.05, 'lowpass', 900, 1, 0.2, 0.002); },      // dropped back in the water
  net_scoop(d, t) { const f = noise(d, t, 0.2, 'bandpass', 400, 1.5, 0.8, 0.04); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1200, t + 0.2); for (let i = 0; i < 3; i++) tone(d, t + 0.15 + i * 0.06, 'sine', 900, 1400, 0.02, 0.08, 0.002); },      // the net through the water, dripping
  quack(d, t) { const bp = filt(d, 'bandpass', 1100, 2.5); for (const dt of [0, 0.22]) { tone(bp, t + dt, 'sawtooth', 620, 470, 0.13, 0.6, 0.01); tone(bp, t + dt, 'square', 310, 240, 0.12, 0.15, 0.01); } },      // a duck, not happy
  litter_bin(d, t) { bell(d, t, 680, 0.12, 0.3); bell(d, t + 0.05, 1950, 0.08, 0.15); noise(d, t + 0.03, 0.06, 'bandpass', 1500, 2, 0.3, 0.002); tone(d, t + 0.08, 'sine', 150, 100, 0.06, 0.3, 0.002); },      // cans and bottles into the bin
  clock_beep(d, t) { tone(d, t, 'sine', 1480, 1480, 0.09, 0.28, 0.003); click(d, t, 4000, 0.15); },      // a button on the time clock
  punch_clock(d, t) { click(d, t, 1800, 0.5); tone(d, t + 0.04, 'sine', 140, 70, 0.08, 0.6, 0.001); noise(d, t + 0.04, 0.05, 'bandpass', 900, 1.5, 0.4, 0.001); bell(d, t + 0.12, 2093, 0.4, 0.25); bell(d, t + 0.12, 2637, 0.3, 0.1); },      // a time card punched: ka-CHUNK, ding
  cutlery(d, t) { for (const [dt, f] of [[0, 3100], [0.04, 4300]]) { bell(d, t + dt, f + Math.random() * 300, 0.08, 0.18); click(d, t + dt, 6000, 0.2); } },      // a knife and fork laid down
  match(d, t) { const f = noise(d, t, 0.1, 'bandpass', 2000, 2, 0.45, 0.01); f.frequency.setValueAtTime(2000, t); f.frequency.exponentialRampToValueAtTime(4500, t + 0.1); noise(d, t + 0.09, 0.35, 'lowpass', 600, 1, 0.35, 0.03); },      // a match struck and catching
  gust(d, t) { const a = noise(d, t, 0.8, 'lowpass', 500, 1.5, 0.5, 0.25); a.frequency.setValueAtTime(500, t); a.frequency.exponentialRampToValueAtTime(1100, t + 0.35); a.frequency.exponentialRampToValueAtTime(350, t + 1.0); noise(d, t + 0.1, 0.6, 'bandpass', 1800, 4, 0.08, 0.2); },      // a gust of wind
  // ---- people and the pub's games
  ko(d, t) {           // knocked out: a cartoon bonk and the birds tweeting round their head
    tone(d, t, 'sine', 700, 180, 0.09, 0.6, 0.001); bell(d, t, 1000, 0.08, 0.25);
    for (let i = 0; i < 3; i++) { const s = t + 0.2 + i * 0.16; tone(d, s, 'sine', 3000, 3700, 0.05, 0.1, 0.004); tone(d, s + 0.06, 'sine', 3300, 3900, 0.04, 0.08, 0.004); }
  },
  bonk(d, t) { tone(d, t, 'sine', 330, 250, 0.12, 0.6, 0.001); bell(d, t, 560, 0.15, 0.3); click(d, t, 2500, 0.3); },      // a ball off the head: tonk
  tackle(d, t) { tone(d, t, 'sine', 80, 35, 0.28, 1.0, 0.002); noise(d, t, 0.25, 'lowpass', 420, 1, 0.6, 0.002); const lp = filt(d, 'lowpass', 900, 1); tone(lp, t + 0.05, 'sawtooth', 150, 90, 0.22, 0.2, 0.02); noise(d, t + 0.02, 0.1, 'bandpass', 2000, 1, 0.2, 0.002); },      // a rugby tackle: WHUMP and an 'oof'
  record_scratch(d, t) { const f = noise(d, t, 0.38, 'bandpass', 600, 2, 1.0, 0.005); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.1); f.frequency.exponentialRampToValueAtTime(500, t + 0.22); f.frequency.exponentialRampToValueAtTime(2600, t + 0.32); const o = tone(d, t, 'sawtooth', 200, 90, 0.35, 0.15, 0.005); wobble(o, t, 0.38, 10, 80); },      // BUSTED: the record stops
  popout(d, t) { tone(d, t, 'sine', 320, 950, 0.05, 0.35, 0.002); const f = noise(d, t, 0.14, 'bandpass', 700, 2, 0.2, 0.01); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2200, t + 0.14); },      // food flying out of the bag
  bag_peek(d, t) { tone(d, t, 'triangle', 480, 1150, 0.13, 0.15, 0.012); noise(d, t + 0.02, 0.12, 'bandpass', 4200, 4, 0.05, 0.03); [2637, 3951].forEach((f, k) => bell(d, t + 0.13 + k * 0.07, f, 0.38, 0.09)); },      // a peek into a bag: what's inside? (bagopen.js)
  bubble(d, t) { const o = tone(d, t, 'sine', 210, 520, 0.12, 0.3, 0.01); wobble(o, t, 0.14, 30, 40); },      // a bubble appearing: blorp
  warn(d, t) { const o = tone(d, t, 'triangle', 330, 520, 0.22, 0.25, 0.02); wobble(o, t, 0.25, 7, 12); tone(d, t + 0.18, 'sine', 1040, 1040, 0.12, 0.08, 0.004); },      // uh-oh: she's about to look
  dn_smooth(d, t) { tone(d, t, 'triangle', 392, 392, 0.09, 0.22, 0.004); const o = tone(d, t + 0.11, 'triangle', 587, 587, 0.34, 0.24, 0.006); wobble(o, t + 0.11, 0.4, 6, 9); noise(d, t + 0.1, 0.2, 'highpass', 6000, 0.7, 0.1, 0.01); },      // Date Night: got away with it (a sly little ba-dum)
  dn_dryer(d, t) { noise(d, t, 1.0, 'highpass', 1800, 0.7, 0.42, 0.09); noise(d, t, 1.0, 'lowpass', 380, 0.8, 0.3, 0.12); tone(d, t, 'square', 118, 122, 1.0, 0.035, 0.1); },      // Date Night: the hand dryer in the loo (she's nearly back)
  roast(d, t) { tone(d, t, 'sine', 210, 170, 0.1, 0.5, 0.002); tone(d, t + 0.13, 'sine', 150, 120, 0.12, 0.5, 0.002); noise(d, t + 0.32, 0.7, 'highpass', 5500, 0.7, 0.3, 0.002); noise(d, t + 0.32, 0.05, 'bandpass', 2000, 1, 0.3, 0.001); },      // a roast lands: ba-dum TSS
  blink(d, t) { tone(d, t, 'sine', 300, 2400, 0.14, 0.3, 0.004); const f = noise(d, t, 0.18, 'bandpass', 800, 3, 0.25, 0.02); f.frequency.setValueAtTime(800, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.18); bell(d, t + 0.13, 3136, 0.25, 0.1); },      // someone appearing out of thin air
  cast(d, t) {         // a fishing rod cast: the line whizzing off the reel, then a plop
    let tt = t; for (let i = 0; i < 18; i++) { click(d, tt, 3200, 0.25); tt += 0.014 + i * 0.0025; }
    tone(d, t, 'sine', 1900, 800, 0.4, 0.06, 0.02); tone(d, tt + 0.05, 'sine', 900, 300, 0.06, 0.4, 0.002);
  },
  eject(d, t) { tone(d, t, 'sine', 90, 50, 0.2, 0.7, 0.003); const o = tone(d, t + 0.1, 'sine', 1300, 260, 1.0, 0.2, 0.02); wobble(o, t + 0.1, 1.05, 6, 25); noise(d, t, 0.4, 'bandpass', 900, 1, 0.3, 0.05); },      // flung out of the pub: whoomp and a slide whistle falling away
  ghost(d, t) { const o = bend(d, t, 'sine', [[0, 520], [0.4, 700], [1.5, 300]], 0.2, 0.15, 0.6); wobble(o, t, 1.5, 6, 18); bend(d, t + 0.05, 'triangle', [[0, 260], [0.4, 350], [1.5, 150]], 0.06, 0.2, 0.6); noise(d, t, 1.3, 'bandpass', 1200, 1.2, 0.08, 0.4); },      // you're dead: a ghostly wooo
  game_on(d, t) { for (const dt of [0, 0.18]) { bell(d, t + dt, 1046, 0.7, 0.35); tone(d, t + dt, 'sine', 2380, 2370, 0.5, 0.08, 0.002); click(d, t + dt, 3000, 0.3); } },      // a pub game starting: ding ding
  point(d, t) { tone(d, t, 'triangle', 1319, 1760, 0.1, 0.4, 0.003); },      // your point
  point_lose(d, t) { tone(d, t, 'triangle', 440, 400, 0.1, 0.25, 0.003); tone(d, t + 0.11, 'triangle', 330, 280, 0.16, 0.25, 0.003); },      // their point
  darts_reset(d, t) { for (let i = 0; i < 3; i++) { click(d, t + i * 0.05, 4500, 0.35); bell(d, t + i * 0.05, 2600 + i * 300, 0.04, 0.08); } noise(d, t, 0.15, 'highpass', 3000, 0.7, 0.08, 0.01); },      // the darts gathered back up
  attack_in(d, t) {    // an attack's coming: a low brass stab and a timpani hit
    tone(d, t, 'sine', 90, 60, 0.4, 0.6, 0.003); const lp = filt(d, 'lowpass', 1100, 1.5); for (const f of [110, 165, 220, 233]) tone(lp, t, 'sawtooth', f, f * 0.99, 0.55, 0.12, 0.01);
    noise(d, t, 0.15, 'highpass', 3000, 0.7, 0.15, 0.002);
  },
  glasswasher(d, t) { for (let i = 0; i < 8; i++) bell(d, t + Math.random() * 0.2, 2000 + Math.random() * 1600, 0.1, 0.1); tone(d, t + 0.28, 'sine', 120, 70, 0.1, 0.5, 0.002); click(d, t + 0.28, 1200, 0.4); noise(d, t + 0.35, 0.8, 'bandpass', 1200, 0.7, 0.2, 0.2); },      // a rack of glasses in, the door shut, the water starting
  hatch(d, t) { tone(d, t, 'sine', 75, 38, 0.3, 0.9, 0.002); noise(d, t, 0.15, 'bandpass', 420, 1.5, 0.6, 0.002); noise(d, t, 0.04, 'bandpass', 950, 4, 0.4, 0.001); },      // the cellar hatch dropping shut
  crt_on(d, t) { tone(d, t, 'sine', 8000, 8200, 0.6, 0.03, 0.1); tone(d, t, 'sine', 90, 50, 0.08, 0.4, 0.002); noise(d, t + 0.02, 0.3, 'highpass', 3000, 0.7, 0.2, 0.01); },      // the camera monitors flicking on
  clog(d, t) { for (let i = 0; i < 4; i++) { const s = t + i * 0.16 + Math.random() * 0.04; const o = tone(d, s, 'sine', 120 + Math.random() * 40, 60, 0.12, 0.4, 0.01); wobble(o, s, 0.13, 30, 20); noise(d, s, 0.1, 'lowpass', 400, 4, 0.25, 0.01); } },      // a blocked drain glugging
  body_fall(d, t) { tone(d, t, 'sine', 85, 38, 0.22, 0.9, 0.003); noise(d, t, 0.25, 'lowpass', 320, 1, 0.5, 0.004); tone(d, t + 0.14, 'sine', 70, 40, 0.12, 0.45, 0.003); },      // a body hitting the floor
  // ---- BOSS FIGHT (boss.js)
  boss_step(d, t) { tone(d, t, 'sine', 55, 32, 0.35, 0.9, 0.004); noise(d, t, 0.18, 'lowpass', 220, 1.2, 0.5, 0.004); click(d, t + 0.01, 300, 0.25); },      // a giant footstep: a deep floor thump
  boss_stagger(d, t) { const o = tone(d, t, 'triangle', 160, 90, 0.6, 0.35, 0.01); wobble(o, t, 0.6, 9, 22); noise(d, t, 0.25, 'lowpass', 400, 1, 0.3, 0.01); tone(d, t + 0.32, 'sine', 70, 45, 0.25, 0.5, 0.004); },      // the boss reeling: a dizzy wobble, then a stumble
  boss_hitme(d, t) { tone(d, t, 'square', 220, 60, 0.18, 0.3, 0.002); noise(d, t, 0.2, 'bandpass', 1400, 1.5, 0.6, 0.001); tone(d, t + 0.05, 'sine', 120, 50, 0.4, 0.8, 0.003); bell(d, t + 0.25, 1500, 0.5, 0.06); },      // you get flattened: a crunch, a thump and ringing ears
  boss_charge(d, t) { const n = noise(d, t, 1.0, 'bandpass', 300, 1.2, 0.7, 0.25); n.frequency.exponentialRampToValueAtTime(1600, t + 0.9); for (let i = 0; i < 5; i++) tone(d, t + i * 0.18, 'sine', 60, 35, 0.12, 0.6, 0.003); },      // a giant charging: thundering steps and a rush of air
  boss_summon(d, t) { tone(d, t, 'sine', 1900, 2600, 0.18, 0.25, 0.01); tone(d, t + 0.22, 'sine', 2600, 1800, 0.3, 0.25, 0.01); tone(d, t + 0.6, 'sawtooth', 110, 110, 0.4, 0.12, 0.05); },      // a two-finger whistle calling the lads in, then a shout
  fight_bell(d, t) { for (let i = 0; i < 3; i++) { bell(d, t + i * 0.2, 1180, 0.9, 0.35); click(d, t + i * 0.2, 3000, 0.3); } },      // ding ding ding: the fight's on
  boss_warn(d, t) { for (let i = 0; i < 2; i++) tone(d, t + i * 0.16, 'square', 660, 660, 0.1, 0.18, 0.003); tone(d, t + 0.32, 'square', 440, 440, 0.18, 0.18, 0.003); },      // a move's coming: a short warning blip
  boss_throw(d, t) { tone(d, t, 'sawtooth', 140, 90, 0.35, 0.18, 0.05); const n = noise(d, t + 0.15, 0.45, 'bandpass', 500, 2, 0.8, 0.05); n.frequency.exponentialRampToValueAtTime(150, t + 0.6); },      // a giant heave and something huge flying
  boss_food_land(d, t) { noise(d, t, 0.45, 'lowpass', 900, 0.8, 0.9, 0.003); tone(d, t, 'sine', 80, 40, 0.35, 0.8, 0.003); for (let i = 0; i < 6; i++) noise(d, t + 0.08 + Math.random() * 0.3, 0.05, 'bandpass', 1200 + Math.random() * 1500, 3, 0.25, 0.002); },      // giant food landing: a huge squelch with bits spraying
  throw_ding(d, t) { bell(d, t, 2349, 0.3, 0.32); bell(d, t + 0.045, 3520, 0.22, 0.2); noise(d, t, 0.05, 'bandpass', 1800, 2, 0.25, 0.001); },      // your throw connects: a bright two-note ding over the splat
  combo_fire(d, t) { const f = noise(d, t, 0.32, 'bandpass', 500, 3, 0.55, 0.01); f.frequency.exponentialRampToValueAtTime(4200, t + 0.3); tone(d, t, 'sawtooth', 220, 880, 0.3, 0.16, 0.01); tone(d, t + 0.28, 'square', 1175, 1175, 0.07, 0.14, 0.002); tone(d, t + 0.34, 'square', 1568, 1568, 0.12, 0.14, 0.002); },      // the bites hit FIRE: a rising whoosh and a two-note blast
  crit(d, t) { tone(d, t, 'square', 880, 1760, 0.08, 0.2, 0.002); bell(d, t + 0.06, 2637, 0.5, 0.25); noise(d, t, 0.08, 'highpass', 4000, 0.7, 0.4, 0.001); },      // a critical hit (head, weak spot): a bright crack and a ting
  blocked(d, t) { tone(d, t, 'triangle', 300, 300, 0.25, 0.3, 0.002); tone(d, t, 'triangle', 452, 452, 0.25, 0.2, 0.002); click(d, t, 2200, 0.4); },      // bouncing off the boss's shield: a hollow clonk
  heart_up(d, t) { [784, 988, 1319].forEach((f, i) => tone(d, t + i * 0.07, 'sine', f, f * 1.01, 0.22, 0.22, 0.004)); },      // a heart back: a quick sweet rising arpeggio
  slam(d, t) { tone(d, t, 'sine', 70, 28, 0.6, 1.0, 0.003); tone(d, t, 'triangle', 140, 40, 0.3, 0.5, 0.003); noise(d, t, 0.5, 'lowpass', 700, 1, 0.8, 0.003); noise(d, t + 0.02, 0.9, 'lowpass', 260, 0.7, 0.5, 0.05); },      // a giant landing: a deep boom and the ground rumbling
  roar(d, t) { const o = tone(d, t, 'sawtooth', 120, 70, 1.3, 0.35, 0.12); wobble(o, t, 1.4, 11, 18); const o2 = tone(d, t, 'square', 180, 95, 1.2, 0.12, 0.15); wobble(o2, t, 1.3, 7, 25); noise(d, t, 1.3, 'bandpass', 700, 1.2, 0.45, 0.15); },      // a big angry ROAR
  rumble(d, t) { noise(d, t, 2.2, 'lowpass', 160, 0.8, 0.7, 0.9); tone(d, t, 'sine', 45, 38, 2.2, 0.35, 0.8); },      // something huge coming
  boss_win(d, t) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const s = i < 4 ? i * 0.12 : 0.48 + (i - 4) * 0.3; tone(d, t + s, 'square', f, f, i < 4 ? 0.12 : 0.5, 0.1, 0.004); tone(d, t + s, 'triangle', f / 2, f / 2, i < 4 ? 0.12 : 0.5, 0.12, 0.004); }); bell(d, t + 0.78, 2093, 1.2, 0.3); },      // a little original victory fanfare
  defeat(d, t) { [392, 370, 349, 262].forEach((f, i) => { const o = tone(d, t + i * 0.36, 'sawtooth', f, f * (i === 3 ? 0.9 : 0.99), i === 3 ? 1.1 : 0.32, 0.12, 0.02); if (i === 3) wobble(o, t + i * 0.36, 1.1, 6, 8); }); tone(d, t, 'sine', 98, 92, 2.4, 0.2, 0.05); },      // womp, womp, womp, wommmp
  // ---- PROP HUNT (prophunt.js): turning into a prop, the hiders' taunts, a find, a wrong guess, the lock
  ph_seekrole(d, t) { for (let i = 0; i < 3; i++) { const s = t + i * 0.45; tone(d, s, 'sine', 1180, 1170, 0.5, 0.28, 0.003); tone(d, s, 'sine', 2360, 2340, 0.25, 0.06, 0.003); } tone(d, t, 'triangle', 98, 92, 1.4, 0.25, 0.2); },      // you're seeking: a sonar ping sweeping the room
  ph_hiderole(d, t) { [523, 0, 659, 0, 587, 784].forEach((f, i) => { if (f) { tone(d, t + i * 0.11, 'triangle', f, f, 0.08, 0.3, 0.002); click(d, t + i * 0.11, 2400, 0.15); } }); },      // you're hiding: a sneaky pizzicato tiptoe
  ph_poof(d, t) { const f = noise(d, t, 0.38, 'lowpass', 2600, 1, 0.7, 0.004); f.frequency.exponentialRampToValueAtTime(260, t + 0.38); tone(d, t, 'sine', 760, 170, 0.2, 0.35, 0.002); [1760, 2349, 2794].forEach((fq, i) => bell(d, t + 0.08 + i * 0.05, fq, 0.25, 0.12)); },
  ph_quack(d, t) { for (const dt of [0, 0.2]) { const o = tone(d, t + dt, 'sawtooth', 640, 430, 0.13, 0.32, 0.006); wobble(o, t + dt, 0.15, 30, 40); noise(d, t + dt, 0.1, 'bandpass', 1200, 3, 0.35, 0.004); } },
  ph_kazoo(d, t) { const o = tone(d, t, 'sawtooth', 300, 320, 0.28, 0.26, 0.02); wobble(o, t, 0.3, 7, 10); const o2 = tone(d, t + 0.32, 'sawtooth', 400, 240, 0.45, 0.28, 0.02); wobble(o2, t + 0.32, 0.5, 9, 14); noise(d, t, 0.75, 'bandpass', 1500, 4, 0.12, 0.02); },
  ph_airhorn(d, t) { for (const dt of [0, 0.42, 0.84]) for (const fq of [440, 554, 659]) tone(d, t + dt, 'sawtooth', fq, fq * 0.99, dt === 0.84 ? 0.6 : 0.3, 0.12, 0.01); },
  ph_raspberry(d, t) { const o = tone(d, t, 'sawtooth', 95, 62, 0.7, 0.4, 0.02); wobble(o, t, 0.75, 38, 26); noise(d, t, 0.65, 'lowpass', 700, 3, 0.35, 0.02); },
  ph_honk(d, t) { for (const dt of [0, 0.22]) { tone(d, t + dt, 'square', 392, 380, 0.15, 0.2, 0.004); tone(d, t + dt, 'sawtooth', 196, 190, 0.15, 0.16, 0.004); } },
  ph_clue(d, t) { tone(d, t, 'square', 880, 1320, 0.09, 0.2, 0.004); tone(d, t + 0.13, 'square', 1320, 990, 0.12, 0.2, 0.004); noise(d, t + 0.05, 0.08, 'bandpass', 3000, 4, 0.18, 0.003); },      // (Prop Hunt's clue: a cheeky squeak from the prop)
  ph_cuckoo(d, t) { for (const dt of [0, 0.62]) { tone(d, t + dt, 'sine', 784, 780, 0.2, 0.35, 0.01); tone(d, t + dt + 0.24, 'sine', 622, 618, 0.3, 0.35, 0.01); } },
  ph_oi(d, t) { for (const dt of [0, 0.34]) { tone(d, t + dt, 'sawtooth', 190, 250, 0.22, 0.22, 0.01); tone(d, t + dt, 'sine', 600, 2300, 0.22, 0.16, 0.01); noise(d, t + dt, 0.04, 'bandpass', 1800, 2, 0.15, 0.002); } },
  ph_found(d, t) { [523, 659, 784, 1047, 1319].forEach((fq, i) => bell(d, t + i * 0.07, fq, 0.5, 0.35)); noise(d, t, 0.25, 'highpass', 2500, 0.7, 0.4, 0.002); tone(d, t, 'sine', 180, 60, 0.25, 0.5, 0.002); },
  ph_wrong(d, t) { const o = tone(d, t, 'sawtooth', 120, 100, 0.42, 0.3, 0.005); wobble(o, t, 0.45, 18, 10); tone(d, t, 'square', 90, 86, 0.42, 0.14, 0.005); click(d, t, 900, 0.5); },
  ph_lock(d, t) { click(d, t, 1900, 0.8); tone(d, t + 0.02, 'sine', 320, 210, 0.08, 0.35, 0.002); click(d, t + 0.07, 1200, 0.6); },
  ph_unlock(d, t) { click(d, t, 1200, 0.6); tone(d, t + 0.02, 'sine', 210, 340, 0.08, 0.3, 0.002); },
  ph_count(d, t) { tone(d, t, 'sine', 880, 880, 0.12, 0.35, 0.003); tone(d, t, 'triangle', 1760, 1760, 0.08, 0.1, 0.003); },
  ph_shot(d, t) { noise(d, t, 0.09, 'lowpass', 3200, 0.8, 0.75, 0.001); tone(d, t, 'square', 1250, 140, 0.16, 0.32, 0.001); tone(d, t, 'sine', 160, 45, 0.18, 0.55, 0.001); click(d, t, 4200, 0.4); },
  // the practice range: a steel plate rung by a toy bullet; a hider's flashbang: a crack, then the ears ring
  ph_ping(d, t) { noise(d, t, 0.03, 'highpass', 5200, 1, 0.45, 0.001); [1318, 1975, 3135].forEach((fq, i) => bell(d, t + i * 0.004, fq, 0.55 - i * 0.12, 0.3)); },
  ph_bang(d, t) { noise(d, t, 0.5, 'lowpass', 5200, 0.7, 1, 0.001); tone(d, t, 'sine', 110, 38, 0.45, 0.8, 0.002); tone(d, t + 0.12, 'sine', 3950, 3900, 1.4, 0.16, 0.08); },
  ph_hit(d, t) { tone(d, t, 'triangle', 620, 980, 0.07, 0.4, 0.002); tone(d, t + 0.07, 'triangle', 980, 420, 0.16, 0.38, 0.002); noise(d, t, 0.05, 'bandpass', 2600, 4, 0.35, 0.001); },
  ph_check(d, t) { const f = noise(d, t, 0.16, 'bandpass', 700, 3, 0.4, 0.004); f.frequency.exponentialRampToValueAtTime(3200, t + 0.16); bell(d, t + 0.1, 2400, 0.18, 0.2); },
  // ---- SEARCH AND DESTROY (snd.js): each gun's own shot, reloading, hits, the bomb, pick-ups, rounds
  sd_pistol(d, t) { noise(d, t, 0.07, 'bandpass', 2200, 1.5, 0.8, 0.001); tone(d, t, 'sine', 900, 300, 0.06, 0.45, 0.001); const n = noise(d, t + 0.02, 0.14, 'highpass', 5000, 0.7, 0.12, 0.01); n.frequency.exponentialRampToValueAtTime(2500, t + 0.16); },      // the ketchup blaster: a wet pop and a squirt
  sd_shotgun(d, t) { noise(d, t, 0.3, 'lowpass', 1200, 0.8, 1.0, 0.001); tone(d, t, 'sine', 90, 38, 0.4, 0.8, 0.001); noise(d, t + 0.05, 0.55, 'lowpass', 380, 0.7, 0.35, 0.05); click(d, t + 0.5, 1500, 0.6); noise(d, t + 0.53, 0.06, 'bandpass', 900, 2, 0.4, 0.002); click(d, t + 0.66, 2200, 0.7); },      // the bean shotgun: a big boom, then the pump: chk-chk
  sd_sniper(d, t) { noise(d, t, 0.05, 'highpass', 2500, 0.8, 1.0, 0.0005); tone(d, t, 'sine', 140, 32, 0.5, 0.9, 0.001); const e = noise(d, t + 0.08, 1.3, 'bandpass', 700, 0.8, 0.22, 0.15); e.frequency.exponentialRampToValueAtTime(250, t + 1.3); },      // the sausage sniper: a crack and a long rolling echo
  sd_smg(d, t) { tone(d, t, 'square', 1800, 600, 0.03, 0.35, 0.0005); noise(d, t, 0.04, 'bandpass', 3500, 2, 0.55, 0.0005); tone(d, t, 'sine', 300, 150, 0.05, 0.4, 0.001); },      // the cheese SMG: a tight little rattle
  sd_rifle(d, t) { noise(d, t, 0.11, 'bandpass', 1500, 0.9, 0.85, 0.0008); tone(d, t, 'triangle', 420, 120, 0.1, 0.5, 0.001); tone(d, t, 'sine', 110, 50, 0.15, 0.6, 0.001); },      // the MONSTER rifle: a solid bang
  sd_lmg(d, t) { tone(d, t, 'sine', 70, 45, 0.12, 0.9, 0.001); noise(d, t, 0.1, 'lowpass', 900, 0.9, 0.7, 0.001); tone(d, t, 'sawtooth', 220, 90, 0.08, 0.25, 0.001); },      // the gravy gatling: a deep thud
  sd_spinup(d, t) { const o = tone(d, t, 'sawtooth', 80, 620, 0.55, 0.16, 0.05); wobble(o, t, 0.6, 30, 20); const n = noise(d, t, 0.55, 'bandpass', 400, 3, 0.25, 0.1); n.frequency.exponentialRampToValueAtTime(3000, t + 0.55); },      // the gatling winding up
  sd_empty(d, t) { tone(d, t, 'square', 2600, 2400, 0.012, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 5000, 1, 0.6, 0.0005); tone(d, t + 0.06, 'square', 1900, 1800, 0.012, 0.25, 0.0005); tone(d, t + 0.06, 'triangle', 950, 900, 0.05, 0.35, 0.0005); },      // *click*: nothing in the gun
  sd_reload(d, t) { click(d, t, 900, 0.8); noise(d, t + 0.05, 0.07, 'bandpass', 1200, 2, 0.5, 0.003); tone(d, t + 0.25, 'triangle', 380, 620, 0.12, 0.3, 0.01); noise(d, t + 0.25, 0.12, 'highpass', 4000, 1, 0.15, 0.01); click(d, t + 0.42, 2100, 0.9); },      // the old magazine out, the new one slid in, clunk
  sd_rack(d, t) { noise(d, t, 0.04, 'bandpass', 2500, 3, 0.8, 0.001); tone(d, t + 0.02, 'square', 700, 480, 0.06, 0.22, 0.001); noise(d, t + 0.11, 0.05, 'bandpass', 1400, 3, 0.9, 0.001); tone(d, t + 0.12, 'triangle', 380, 330, 0.08, 0.35, 0.001); },      // chk-chak: ready to go
  sd_scope(d, t) { tone(d, t, 'sine', 600, 1400, 0.15, 0.25, 0.02); noise(d, t, 0.12, 'highpass', 6000, 0.8, 0.12, 0.02); click(d, t + 0.16, 4000, 0.4); },      // the scope zooming in
  sd_hitmark(d, t) { bell(d, t, 1900, 0.12, 0.45); tone(d, t, 'triangle', 3600, 3400, 0.03, 0.2, 0.001); },      // a hit: a little tick in your ear
  sd_headshot(d, t) { tone(d, t, 'sine', 220, 70, 0.12, 0.6, 0.001); noise(d, t, 0.06, 'bandpass', 1800, 1.5, 0.6, 0.001); bell(d, t + 0.04, 3500, 0.35, 0.45); tone(d, t + 0.04, 'square', 1750, 1750, 0.08, 0.12, 0.002); },      // a headshot: DING
  // THE HIT MARKER's tick (sndui hitMarker): dry, tiny and the same every time so it reads as "hit", not as a sound in the
  // world; a headshot's has a bright ting on it, a kill's is a heavier double tick
  sd_hittick(d, t) { click(d, t, 5200, 0.5); tone(d, t, 'square', 2650, 2500, 0.018, 0.14, 0.0005); },
  sd_hittick_hs(d, t) { click(d, t, 6000, 0.45); tone(d, t, 'square', 3100, 2950, 0.016, 0.12, 0.0005); tone(d, t + 0.012, 'sine', 4700, 4650, 0.16, 0.22, 0.001); },
  sd_hittick_kill(d, t) { click(d, t, 3600, 0.55); tone(d, t, 'square', 1700, 1500, 0.03, 0.16, 0.0005); click(d, t + 0.055, 4400, 0.5); tone(d, t + 0.055, 'square', 2300, 2100, 0.03, 0.15, 0.0005); tone(d, t, 'sine', 180, 90, 0.09, 0.4, 0.001); },
  sd_kill(d, t) { tone(d, t, 'square', 880, 880, 0.07, 0.2, 0.002); tone(d, t + 0.08, 'square', 1320, 1320, 0.12, 0.2, 0.002); bell(d, t + 0.08, 2640, 0.35, 0.25); },      // got them: a two-note confirm
  sd_hurt(d, t) { tone(d, t, 'sine', 140, 70, 0.15, 0.8, 0.002); const o = tone(d, t + 0.03, 'sawtooth', 230, 160, 0.18, 0.3, 0.01); wobble(o, t, 0.2, 25, 30); noise(d, t, 0.06, 'lowpass', 1500, 1, 0.5, 0.001); },      // you're hit: a thump and an OOF
  sd_dead(d, t) { const o = tone(d, t, 'sawtooth', 420, 75, 0.85, 0.3, 0.02); wobble(o, t, 0.9, 7, 25); noise(d, t, 0.8, 'lowpass', 600, 1, 0.25, 0.05); tone(d, t + 0.75, 'sine', 70, 40, 0.3, 0.6, 0.003); },      // you're out: a sad slide down and a thud
  sd_down(d, t) { tone(d, t, 'sine', 95, 40, 0.25, 0.7, 0.002); noise(d, t, 0.18, 'lowpass', 500, 0.9, 0.5, 0.002); tone(d, t + 0.1, 'sine', 1200, 260, 0.32, 0.12, 0.02); },      // someone goes down: a thump and a deflating whistle
  sd_heal(d, t) { noise(d, t, 0.1, 'lowpass', 600, 4, 0.6, 0.005); tone(d, t, 'sine', 300, 520, 0.1, 0.4, 0.005); [660, 880, 1320].forEach((f, i) => tone(d, t + 0.14 + i * 0.07, 'sine', f, f, 0.14, 0.25, 0.004)); },      // food: a gulp and a happy chime
  sd_ammo(d, t) { for (let i = 0; i < 7; i++) click(d, t + i * 0.035 + Math.random() * 0.02, 2000 + Math.random() * 2200, 0.6); tone(d, t + 0.28, 'triangle', 700, 650, 0.06, 0.3, 0.002); },      // an ammo box: shells rattling in
  sd_pickup(d, t) { tone(d, t, 'sine', 520, 780, 0.08, 0.35, 0.003); tone(d, t + 0.08, 'sine', 780, 1040, 0.1, 0.35, 0.003); },      // someone else picks something up
  sd_planting(d, t) { [1500, 1700, 1300, 1900, 1600].forEach((f, i) => tone(d, t + i * 0.13, 'square', f, f, 0.06, 0.16, 0.002)); },      // the bomb being armed: keypad beeps
  sd_defusing(d, t) { tone(d, t, 'sine', 250, 250, 0.6, 0.2, 0.05); for (let i = 0; i < 3; i++) noise(d, t + 0.12 + i * 0.16, 0.03, 'bandpass', 4000, 6, 0.6, 0.001); },      // defusing: a hum and snips
  sd_planted(d, t) { for (let i = 0; i < 3; i++) { tone(d, t + i * 0.3, 'sawtooth', 440, 440, 0.13, 0.18, 0.005); tone(d, t + i * 0.3 + 0.15, 'sawtooth', 560, 560, 0.13, 0.18, 0.005); } },      // THE BOMB HAS BEEN PLANTED: a two-tone alarm
  sd_defused(d, t) { tone(d, t, 'sine', 1200, 200, 0.5, 0.35, 0.005); [523, 659, 784].forEach((f, i) => bell(d, t + 0.5 + i * 0.1, f * 2, 0.4, 0.25)); },      // defused: the bomb powering down, a relieved chime
  sd_beep(d, t) { tone(d, t, 'sine', 2093, 2093, 0.07, 0.4, 0.002); tone(d, t, 'square', 4186, 4186, 0.03, 0.04, 0.001); },      // the bomb's beep (faster and faster)
  sd_boom(d, t) {      // THE BOMB GOES OFF: the crack, the thump in your chest, the roar sinking into a long rumble, bits raining down
    noise(d, t, 0.09, 'highpass', 2200, 0.7, 1.1, 0.0005); tone(d, t, 'sine', 110, 22, 1.8, 1.3, 0.002); tone(d, t, 'triangle', 180, 40, 0.45, 0.55, 0.001);
    const r = noise(d, t, 2.2, 'lowpass', 2400, 0.9, 1.0, 0.003); r.frequency.setValueAtTime(r.frequency.value, t); r.frequency.exponentialRampToValueAtTime(Math.max(40, r.frequency.value / 15), t + 2.2);
    noise(d, t + 0.2, 3.4, 'bandpass', 110, 0.8, 0.55, 0.5); for (let i = 0; i < 16; i++) click(d, t + 0.25 + Math.random() * 2.4, 600 + Math.random() * 3000, 0.35 * (1 - i / 20)); },
  sd_go(d, t) { [330, 330, 440].forEach((f, i) => tone(d, t + i * 0.14, 'sawtooth', f, f * 1.02, 0.1, 0.22, 0.004)); const n = noise(d, t, 0.45, 'bandpass', 600, 1.5, 0.3, 0.1); n.frequency.exponentialRampToValueAtTime(3000, t + 0.45); },      // GO GO GO
  sd_round(d, t) { for (const f of [220, 277, 330]) tone(d, t, 'sawtooth', f, f, 0.5, 0.1, 0.06); tone(d, t, 'sine', 80, 45, 0.3, 0.6, 0.003); noise(d, t, 0.12, 'lowpass', 1200, 1, 0.4, 0.002); },      // a round starts: a horn chord and a drum
  sd_win(d, t) { [523, 659, 784, 1047].forEach((f, i) => tone(d, t + i * 0.09, 'triangle', f, f, i === 3 ? 0.5 : 0.1, 0.3, 0.003)); bell(d, t + 0.27, 2093, 0.6, 0.25); },      // a round won: a quick fanfare
  sd_lose(d, t) { const o = tone(d, t, 'triangle', 220, 196, 0.3, 0.35, 0.01); wobble(o, t, 0.3, 5, 6); const o2 = tone(d, t + 0.32, 'triangle', 185, 147, 0.6, 0.35, 0.01); wobble(o2, t + 0.32, 0.6, 5, 9); const f = filt(d, 'lowpass', 900, 3); tone(f, t, 'square', 110, 74, 0.9, 0.12, 0.02); },      // a round lost: wah-waaah
  sd_heartbeat(d, t) { tone(d, t, 'sine', 62, 45, 0.09, 0.9, 0.004); tone(d, t + 0.19, 'sine', 55, 40, 0.08, 0.7, 0.004); noise(d, t, 0.05, 'lowpass', 200, 1, 0.3, 0.004); },      // low health: lub-dub
  sd_snap(d, t) { noise(d, t, 0.018, 'highpass', 3200, 0.8, 1.0, 0.0004); noise(d, t + 0.006, 0.11, 'bandpass', 2600 + Math.random() * 900, 1.6, 0.45, 0.002); },      // (a shot going past your head)
  sd_glass(d, t) { noise(d, t, 0.06, 'highpass', 3000, 0.7, 1.0, 0.0005); for (let i = 0; i < 9; i++) bell(d, t + 0.03 + Math.random() * 0.35, 2500 + Math.random() * 4500, 0.12 + Math.random() * 0.15, 0.12); noise(d, t + 0.05, 0.4, 'bandpass', 6000, 1.5, 0.25, 0.01); },      // a window shot out: a crack and the glass coming down
  sd_egg(d, t) { tone(d, t, 'sine', 180, 60, 0.18, 0.9, 0.002); noise(d, t, 0.12, 'lowpass', 700, 1, 0.6, 0.002); tone(d, t + 0.02, 'triangle', 520, 300, 0.12, 0.25, 0.005); },      // the scotch egg launcher: a hollow FWUMP
  sd_eggboom(d, t) { noise(d, t, 0.7, 'lowpass', 1400, 0.8, 1.0, 0.002); tone(d, t, 'sine', 90, 30, 0.6, 1.0, 0.002); noise(d, t + 0.05, 0.9, 'bandpass', 350, 0.8, 0.35, 0.08); for (let i = 0; i < 5; i++) click(d, t + 0.15 + Math.random() * 0.4, 600 + Math.random() * 900, 0.5); },      // a scotch egg going off
  sd_flame(d, t) { const n = noise(d, t, 0.22, 'bandpass', 900, 0.6, 0.6, 0.03); n.frequency.exponentialRampToValueAtTime(400, t + 0.22); noise(d, t, 0.2, 'highpass', 5000, 0.8, 0.12, 0.02); tone(d, t, 'sawtooth', 70, 60, 0.2, 0.15, 0.03); },      // the hot sauce flamer: a roar
  sd_rpg(d, t) { noise(d, t, 0.9, 'bandpass', 900, 0.8, 0.8, 0.01); noise(d, t, 0.5, 'lowpass', 400, 1, 0.9, 0.002); tone(d, t, 'sawtooth', 140, 40, 0.5, 0.7, 0.002); tone(d, t + 0.02, 'sine', 70, 28, 0.6, 1.0, 0.002); },      // the RPG: a rocket's FWOOSH
  sd_rpgboom(d, t) { noise(d, t, 1.3, 'lowpass', 1100, 0.8, 1.0, 0.002); tone(d, t, 'sine', 70, 22, 1.0, 1.0, 0.002); noise(d, t + 0.05, 1.4, 'bandpass', 260, 0.8, 0.5, 0.1); tone(d, t, 'sawtooth', 110, 30, 0.4, 0.6, 0.002); for (let i = 0; i < 7; i++) click(d, t + 0.2 + Math.random() * 0.7, 300 + Math.random() * 800, 0.45); },      // a rocket going off
  sd_rl_rpg(d, t) { noise(d, t, 0.05, 'bandpass', 480, 4, 0.55, 0.002); click(d, t + 0.9, 700, 0.75); tone(d, t + 0.9, 'triangle', 170, 120, 0.08, 0.3, 0.001); noise(d, t + 1.6, 0.25, 'lowpass', 500, 1, 0.4, 0.01); click(d, t + 3.4, 420, 0.7); },
  sd_dry_rpg(d, t) { tone(d, t, 'triangle', 600, 560, 0.016, 0.3, 0.0005); noise(d, t, 0.02, 'highpass', 1100, 1, 0.45, 0.0005); tone(d, t + 0.09, 'triangle', 220, 200, 0.05, 0.3, 0.0005); },
  sd_xbow(d, t) { tone(d, t, 'triangle', 240, 140, 0.25, 0.55, 0.001); const o = tone(d, t, 'sine', 480, 420, 0.3, 0.3, 0.001); wobble(o, t, 0.3, 28, 18); noise(d, t, 0.05, 'highpass', 2500, 1, 0.4, 0.0005); },      // the crossbow: TWANG
  sd_thunk(d, t) { tone(d, t, 'sine', 300, 120, 0.08, 0.7, 0.0008); noise(d, t, 0.05, 'bandpass', 1800, 2, 0.45, 0.0005); click(d, t + 0.02, 900, 0.6); },      // a crossbow chip sticking into something
  sd_rl_ketchup(d, t) { noise(d, t, 0.05, 'bandpass', 2400, 4, 0.55, 0.002); click(d, t + 0.06, 4080, 0.75); tone(d, t + 0.06, 'square', 840, 600, 0.06, 0.28, 0.001); click(d, t + 0.126, 1920, 0.6); },
  sd_dry_ketchup(d, t) { tone(d, t, 'square', 3120, 3000, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 5280, 1, 0.45, 0.0005); tone(d, t + 0.024, 'triangle', 1200, 1152, 0.04, 0.3, 0.0005); },
  sd_rl_brown(d, t) { noise(d, t, 0.05, 'bandpass', 1850, 4, 0.55, 0.002); click(d, t + 0.09, 3145, 0.75); tone(d, t + 0.09, 'square', 647, 462, 0.06, 0.28, 0.001); click(d, t + 0.189, 1480, 0.6); },
  sd_dry_brown(d, t) { tone(d, t, 'square', 2405, 2312, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 4070, 1, 0.45, 0.0005); tone(d, t + 0.036, 'triangle', 925, 888, 0.04, 0.3, 0.0005); click(d, t + 0.06, 1295, 0.5); },
  sd_rl_mustard(d, t) { noise(d, t, 0.05, 'bandpass', 1100, 4, 0.55, 0.002); click(d, t + 0.16, 1870, 0.75); tone(d, t + 0.16, 'square', 385, 275, 0.06, 0.28, 0.001); click(d, t + 0.336, 880, 0.6); },
  sd_dry_mustard(d, t) { tone(d, t, 'square', 1430, 1375, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 2420, 1, 0.45, 0.0005); tone(d, t + 0.064, 'triangle', 550, 528, 0.04, 0.3, 0.0005); click(d, t + 0.06, 770, 0.5); click(d, t + 0.12, 1100, 0.5); },
  sd_rl_cheese(d, t) { noise(d, t, 0.05, 'bandpass', 3600, 4, 0.55, 0.002); click(d, t + 0.05, 6120, 0.75); tone(d, t + 0.05, 'sawtooth', 1260, 900, 0.06, 0.28, 0.001); click(d, t + 0.105, 2880, 0.6); },
  sd_dry_cheese(d, t) { tone(d, t, 'sawtooth', 4680, 4500, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 7920, 1, 0.45, 0.0005); tone(d, t + 0.02, 'triangle', 1800, 1728, 0.04, 0.3, 0.0005); },
  sd_rl_beans(d, t) { noise(d, t, 0.05, 'bandpass', 800, 4, 0.55, 0.002); click(d, t + 0.12, 1360, 0.75); tone(d, t + 0.12, 'sawtooth', 280, 200, 0.06, 0.28, 0.001); click(d, t + 0.252, 640, 0.6); },
  sd_dry_beans(d, t) { tone(d, t, 'sawtooth', 1040, 1000, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 1760, 1, 0.45, 0.0005); tone(d, t + 0.048, 'triangle', 400, 384, 0.04, 0.3, 0.0005); click(d, t + 0.06, 560, 0.5); },
  sd_rl_monstor(d, t) { noise(d, t, 0.05, 'bandpass', 1350, 4, 0.55, 0.002); click(d, t + 0.1, 2295, 0.75); tone(d, t + 0.1, 'sawtooth', 472, 337, 0.06, 0.28, 0.001); click(d, t + 0.21, 1080, 0.6); },
  sd_dry_monstor(d, t) { tone(d, t, 'sawtooth', 1755, 1687, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 2970, 1, 0.45, 0.0005); tone(d, t + 0.04, 'triangle', 675, 648, 0.04, 0.3, 0.0005); click(d, t + 0.06, 944, 0.5); click(d, t + 0.12, 1350, 0.5); },
  sd_rl_baguette(d, t) { noise(d, t, 0.05, 'bandpass', 950, 4, 0.55, 0.002); click(d, t + 0.2, 1615, 0.75); tone(d, t + 0.2, 'triangle', 332, 237, 0.06, 0.28, 0.001); click(d, t + 0.42, 760, 0.6); },
  sd_dry_baguette(d, t) { tone(d, t, 'triangle', 1235, 1187, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 2090, 1, 0.45, 0.0005); tone(d, t + 0.08, 'triangle', 475, 456, 0.04, 0.3, 0.0005); },
  sd_rl_sausage(d, t) { noise(d, t, 0.05, 'bandpass', 650, 4, 0.55, 0.002); click(d, t + 0.24, 1105, 0.75); tone(d, t + 0.24, 'square', 227, 162, 0.06, 0.28, 0.001); click(d, t + 0.504, 520, 0.6); },
  sd_dry_sausage(d, t) { tone(d, t, 'square', 845, 812, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 1430, 1, 0.45, 0.0005); tone(d, t + 0.096, 'triangle', 325, 312, 0.04, 0.3, 0.0005); click(d, t + 0.06, 454, 0.5); },
  sd_rl_gravy(d, t) { noise(d, t, 0.05, 'bandpass', 420, 4, 0.55, 0.002); click(d, t + 0.3, 714, 0.75); tone(d, t + 0.3, 'sawtooth', 147, 105, 0.06, 0.28, 0.001); click(d, t + 0.63, 336, 0.6); },
  sd_dry_gravy(d, t) { tone(d, t, 'sawtooth', 546, 525, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 924, 1, 0.45, 0.0005); tone(d, t + 0.12, 'triangle', 210, 201, 0.04, 0.3, 0.0005); click(d, t + 0.06, 294, 0.5); click(d, t + 0.12, 420, 0.5); },
  sd_rl_scotch(d, t) { noise(d, t, 0.05, 'bandpass', 560, 4, 0.55, 0.002); click(d, t + 0.18, 952, 0.75); tone(d, t + 0.18, 'triangle', 196, 140, 0.06, 0.28, 0.001); click(d, t + 0.378, 448, 0.6); },
  sd_dry_scotch(d, t) { tone(d, t, 'triangle', 728, 700, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 1232, 1, 0.45, 0.0005); tone(d, t + 0.072, 'triangle', 280, 268, 0.04, 0.3, 0.0005); },
  sd_rl_flamer(d, t) { noise(d, t, 0.05, 'bandpass', 2000, 4, 0.55, 0.002); click(d, t + 0.14, 3400, 0.75); tone(d, t + 0.14, 'sawtooth', 700, 500, 0.06, 0.28, 0.001); click(d, t + 0.294, 1600, 0.6); },
  sd_dry_flamer(d, t) { tone(d, t, 'sawtooth', 2600, 2500, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 4400, 1, 0.45, 0.0005); tone(d, t + 0.056, 'triangle', 1000, 960, 0.04, 0.3, 0.0005); click(d, t + 0.06, 1400, 0.5); },
  sd_rl_xbow(d, t) { noise(d, t, 0.05, 'bandpass', 1300, 4, 0.55, 0.002); click(d, t + 0.26, 2210, 0.75); tone(d, t + 0.26, 'triangle', 454, 325, 0.06, 0.28, 0.001); click(d, t + 0.546, 1040, 0.6); },
  sd_dry_xbow(d, t) { tone(d, t, 'triangle', 1690, 1625, 0.014, 0.3, 0.0005); noise(d, t, 0.015, 'highpass', 2860, 1, 0.45, 0.0005); tone(d, t + 0.104, 'triangle', 650, 624, 0.04, 0.3, 0.0005); click(d, t + 0.06, 909, 0.5); click(d, t + 0.12, 1300, 0.5); },
  sd_mpistol(d, t) { noise(d, t, 0.05, 'bandpass', 3000, 1.2, 0.7, 0.0005); tone(d, t, 'square', 1400, 500, 0.04, 0.3, 0.0005); tone(d, t, 'sine', 220, 110, 0.06, 0.4, 0.001); },      // the brown sauce machine pistol: a snappy little pop
  sd_magnum(d, t) { noise(d, t, 0.18, 'lowpass', 2500, 0.8, 1.0, 0.0008); tone(d, t, 'sine', 120, 40, 0.35, 0.9, 0.001); tone(d, t, 'triangle', 600, 200, 0.12, 0.4, 0.001); noise(d, t + 0.05, 0.6, 'bandpass', 900, 0.9, 0.25, 0.04); },      // the mustard magnum: BOOM and a ring off the walls
  sd_dmr(d, t) { noise(d, t, 0.08, 'highpass', 1800, 0.8, 0.9, 0.0005); tone(d, t, 'sawtooth', 300, 80, 0.2, 0.45, 0.001); noise(d, t + 0.1, 0.5, 'bandpass', 500, 1, 0.22, 0.05); },      // the baguette rifle: a hard crack and its echo
  sd_magout(d, t) { noise(d, t, 0.06, 'bandpass', 1800, 4, 0.5, 0.002); click(d, t + 0.06, 1200, 0.7); tone(d, t + 0.06, 'triangle', 500, 300, 0.05, 0.25, 0.001); },      // a magazine out
  sd_magin(d, t) { noise(d, t, 0.04, 'bandpass', 900, 3, 0.4, 0.002); click(d, t + 0.05, 2600, 0.9); tone(d, t + 0.05, 'square', 280, 260, 0.04, 0.3, 0.0005); },      // a magazine in: CLACK
  sd_shell(d, t) { tone(d, t, 'triangle', 700, 900, 0.05, 0.25, 0.002); click(d, t + 0.04, 1800, 0.6); noise(d, t + 0.04, 0.03, 'highpass', 5000, 1, 0.15, 0.001); },      // a tin of beans pushed into the shotgun
  sd_pump(d, t) { noise(d, t, 0.07, 'bandpass', 1100, 2, 0.7, 0.002); tone(d, t, 'sawtooth', 160, 120, 0.06, 0.3, 0.002); noise(d, t + 0.12, 0.06, 'bandpass', 1600, 2, 0.8, 0.002); click(d, t + 0.13, 900, 0.8); },      // the pump: shuck-shuck
  sd_bolt(d, t) { click(d, t, 3000, 0.8); noise(d, t, 0.1, 'bandpass', 2200, 5, 0.4, 0.004); tone(d, t, 'square', 900, 700, 0.04, 0.2, 0.001); click(d, t + 0.15, 1500, 0.9); tone(d, t + 0.15, 'sine', 300, 250, 0.05, 0.3, 0.001); },      // the sniper's bolt: up, back, forward, down
  sd_swap(d, t) { noise(d, t, 0.18, 'bandpass', 3000, 0.7, 0.25, 0.05); click(d, t + 0.18, 2200, 0.5); tone(d, t + 0.18, 'triangle', 420, 400, 0.04, 0.2, 0.001); },      // the other gun out: a rustle and a click
  sd_mode(d, t) { tone(d, t, 'square', 3200, 3200, 0.015, 0.25, 0.0005); tone(d, t + 0.04, 'square', 2000, 2000, 0.015, 0.2, 0.0005); },      // the fire mode switch
  sd_buy(d, t) { bell(d, t, 1568, 0.25, 0.3); bell(d, t + 0.08, 2093, 0.35, 0.3); for (let i = 0; i < 4; i++) click(d, t + 0.16 + i * 0.03, 5000 + i * 600, 0.4); },      // the shop: ka-ching
  sd_nocash(d, t) { tone(d, t, 'square', 140, 130, 0.3, 0.25, 0.005); tone(d, t, 'sawtooth', 147, 147, 0.3, 0.15, 0.005); },      // can't afford it: a buzzer
  sd_grab(d, t) { noise(d, t, 0.08, 'bandpass', 700, 2, 0.4, 0.003); tone(d, t, 'triangle', 400, 700, 0.1, 0.25, 0.004); click(d, t + 0.1, 2500, 0.6); },      // a gun picked up off the floor
  sd_tick(d, t) { tone(d, t, 'square', 660, 660, 0.05, 0.22, 0.001); tone(d, t, 'sine', 1320, 1300, 0.12, 0.3, 0.002); },      // the countdown to GO
  sd_multi(d, t) { [392, 523, 659, 784].forEach((f, i) => tone(d, t + i * 0.06, 'sawtooth', f, f * 1.01, 0.08, 0.16, 0.003)); const n = noise(d, t, 0.3, 'bandpass', 800, 1.2, 0.2, 0.05); n.frequency.exponentialRampToValueAtTime(5000, t + 0.3); },      // a double, triple...: a quick rising sting
  sd_mvp(d, t) { const f = filt(d, 'lowpass', 2400, 1); for (const fr of [392, 494, 587]) tone(f, t, 'sawtooth', fr, fr, 0.25, 0.1, 0.02); for (const fr of [523, 659, 784]) tone(f, t + 0.25, 'sawtooth', fr, fr, 0.55, 0.1, 0.02); bell(d, t + 0.25, 3136, 0.5, 0.15); },      // round MVP: a brass chord going up
  sd_impact(d, t) { noise(d, t, 0.03, 'bandpass', 2500, 1, 0.6, 0.0005); noise(d, t, 0.08, 'lowpass', 500, 1, 0.4, 0.001); tone(d, t, 'sine', 900, 300, 0.04, 0.2, 0.0005); },      // a shot landing on a wall: a splat
  sd_casing(d, t) { bell(d, t, 4200, 0.12, 0.2); bell(d, t + 0.05, 5100, 0.08, 0.12); },      // an empty tinkling on the floor
  sd_step(d, t) { noise(d, t, 0.07, 'lowpass', 400, 1, 0.7, 0.003); noise(d, t + 0.01, 0.04, 'bandpass', 1200, 1.5, 0.2, 0.002); tone(d, t, 'sine', 90, 60, 0.06, 0.4, 0.002); },      // someone else's footstep
};
// old names still used by a few things (kept, but pointed at the new sounds)
const ALIAS = {};
// a tiny click (a transient through a resonant filter)
function click(d, t, f, peak) { noise(d, t, 0.012, 'bandpass', f, 6, peak, 0.0005); }
// a struck bell / glass: the note plus an inharmonic partial, ringing out
function bell(d, t, f, dur, peak) { tone(d, t, 'sine', f, f * 0.998, dur, peak, 0.002); tone(d, t, 'sine', f * 2.76, f * 2.7, dur * 0.5, peak * 0.3, 0.002); }
// shake an oscillator's pitch (a growl, a rev, a vibrato)
function wobble(o, t, dur, rate, depth) { const l = ctx.createOscillator(); l.frequency.value = rate; const g = ctx.createGain(); g.gain.value = depth; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + dur); }
// a filter on the way out, for shaping a whole sound (a mute, a mouth, a tinny speaker)
function filt(d, type, f, q = 1) { _cost++; const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f * _pv; x.Q.value = q; x.connect(d); return x; }
// a held note that bends through several pitches ([[seconds in, Hz], ...]): voices, wails
function bend(d, t, type, pts, peak, attack = 0.02, rel = 0.1) {
  _cost += 2; const o = ctx.createOscillator(); o.type = type; const g = ctx.createGain(), end = t + pts[pts.length - 1][0];
  o.frequency.setValueAtTime(pts[0][1] * _pv, t); for (const [dt, f] of pts.slice(1)) o.frequency.linearRampToValueAtTime(f * _pv, t + dt);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.setValueAtTime(peak, Math.max(t + attack, end - rel)); g.gain.exponentialRampToValueAtTime(0.0001, end);
  o.connect(g); g.connect(d); o.start(t); o.stop(end + 0.05); _endT = Math.max(_endT, end + 0.05); return o;
}
// a mouthful being chewed (chomp, munch, squish): an optional bite, then chews in rhythm: soft low mouth noise, a wet
// resonant squelch sweeping through it, the jaw, little saliva ticks; and a closed-mouth "mm" at the end
function chew(d, t, { bite = 0, n = 2, gap = 0.15, wet = 0.5, low = 0, bread = 0, mm = 0 }) {
  const p = pitchScale, R = Math.random;
  if (bite) { noise(d, t, 0.045, 'bandpass', 1500 * p, 1, 0.55 * bite, 0.002); tone(d, t, 'sine', 140 * p, 55 * p, 0.09, 0.55 * bite, 0.003); }
  let s = t + (bite ? 0.1 : 0.01);
  for (let i = 0; i < n; i++, s += gap + R() * 0.04) {
    const f0 = (low ? 240 : 380) * p * (0.85 + R() * 0.3), f = noise(d, s, 0.08 + R() * 0.05, 'bandpass', f0, 4 + wet * 7, 0.3 + R() * 0.15, 0.018);
    f.frequency.setValueAtTime(f0 * _pv, s); f.frequency.exponentialRampToValueAtTime(f0 * (low ? 0.5 : 2.2 + R()), s + 0.11);
    noise(d, s, 0.07, 'lowpass', (bread ? 1400 : 650) * p, 1, bread ? 0.3 : 0.22, 0.012);
    tone(d, s, 'sine', 95 * p, 60 * p, 0.07, 0.22, 0.01);
    if (R() < wet) click(d, s + 0.04 + R() * 0.05, (1200 + R() * 1600) * p, 0.1 * wet);
  }
  if (mm) { const o = bend(filt(d, 'lowpass', 380 * p, 1), s, 'triangle', [[0, 135 * p], [0.1, 150 * p], [0.28, 125 * p]], 0.22 * mm, 0.04, 0.12); wobble(o, s, 0.3, 6, 4); }
}
let _comboN = 0, _comboT = -9;      // (the combo run: how far up it's climbed, and when the last one was)

// ---- RECORDED SOUNDS (assets/sfx/<id>_<n>.mp3, made by tools/sfx.py and listed in assets/sfx/manifest.json): a sound
// that has recordings plays one of them (a different one from last time) in place of the synthesised sound; until
// they're fetched and decoded, or if they're missing, the synthesised one plays. Nothing waits for them. A mode asks
// for what it needs with loadSfx (a group's name or a sound's id), so a phone only downloads those
// (decoded recordings are mono, ~180 KB a second: smpTrim below drops the longest-unused one-off ones past a cap)
// (SMP_GAIN: a recording peaks near full scale; this sits it level with the synthesised sounds. A line's own `gain` in
// tools/sfx_lines.json goes on top: gunshots, the bomb)
const SMP = {}, smpWant = new Set(['eat']), smpOff = new Set(), smpQ = [], SMP_GAIN = 0.5; let smpMan = null, smpBusy = 0;
export function loadSfx(...names) { let fresh = false; for (const n of names) if (!smpWant.has(n)) { smpWant.add(n); fresh = true; } if (fresh) smpPump(true); }
export const sfxReady = (id) => !!(SMP[id] && SMP[id].left === 0);      // (the tests: every recording of it is in, or failed)
function smpPump(scan) {
  if (smpMan === null) { smpMan = false; after('the title').then(() => fetch('./assets/sfx/manifest.json')).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(m => { smpMan = m; smpPump(true); }); }
  if (!smpMan) return;      // (no sound context needed: they download and decode from page load, ready for the first tap: decodeClip)
  if (scan) for (const id in smpMan) { const e = smpMan[id]; if (SMP[id] || smpOff.has(e.grp) || !(smpWant.has(id) || smpWant.has(e.grp))) continue;
    SMP[id] = { g: e.g || 1, grp: e.grp, bufs: [], last: -1, left: e.n, used: ctx ? ctx.currentTime : 0 }; for (let k = 0; k < e.n; k++) smpQ.push([id, k, SMP[id]]); }
  while (smpBusy < 3 && smpQ.length) { const [id, k, S] = smpQ.shift(); if (SMP[id] !== S) continue; smpBusy++;      // (S: let go of since it was asked for (sfxOff): not fetched)
    fetch(`./assets/sfx/${id}_${k + 1}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(decodeClip).then(b => { if (b) S.bufs[k] = b; }).catch(() => {})
      .then(() => { S.left--; smpBusy--; smpTrim(); smpPump(); }); }
}
// a cap on what stays decoded (SMP_CAP bytes): over it, the recordings played longest ago go, but only ones nobody asked
// for as a group (a mode's own `loadSfx('guns')` is wanted for the whole game; a one-off sound fetched on first play isn't)
// and nothing still loading or loaded / played in the last 10s. An evicted sound is synthesised until it's fetched again
// (the background ambience's decoded recordings count towards it too: ambience.js keeps its own few, these make room)
let extraBytes = () => 0; export function setExtraBytes(fn) { extraBytes = fn; }
// A burst of loading (hundreds of one-off sounds asked for at once) used to keep everything for its 10s, ~57MB against
// the 48MB: past a ceiling a little over the cap, the longest-unused go even so (never one played in the last second: `played`);
// and the cache is looked at again once the 10s are up, so it comes back under the cap without waiting for the next
// load (it could stay over it for the rest of the game) (2.31.225)
const SMP_CAP = 48 * 1048576, SMP_CEIL = SMP_CAP * 1.1, SMP_GRACE = 10, smpBytes = (S) => S.bufs.reduce((n, b) => n + (b ? b.length * b.numberOfChannels * 4 : 0), 0);
let smpLater = 0;
function smpTrim() {
  let total = extraBytes(); const ids = Object.keys(SMP); for (const id of ids) total += smpBytes(SMP[id]); if (total <= SMP_CAP || !ctx) return;
  const now = ctx.currentTime, victims = ids.filter(id => { const S = SMP[id]; return S.left === 0 && !smpWant.has(S.grp); }).sort((a, b) => SMP[a].used - SMP[b].used);
  const drop = (id) => { total -= smpBytes(SMP[id]); delete SMP[id]; smpWant.delete(id); };
  for (const id of victims) { if (total <= SMP_CAP * 0.8) break; if (now - SMP[id].used > SMP_GRACE) drop(id); }
  for (const id of victims) { if (total <= SMP_CEIL) break; if (SMP[id] && !(now - SMP[id].played < 1)) drop(id); }
  if (total > SMP_CAP && !smpLater) smpLater = setTimeout(() => { smpLater = 0; smpTrim(); }, (SMP_GRACE + 0.5) * 1000);
}
// A NEW GAME: the last game's own sounds (its guns, the boss, an emote's...) aren't wanted for the rest of the session any
// more, only what the new game asks for again as it starts (already in: nothing fetched twice). The rest go once the cache
// is over its cap, longest-unused first: a long session kept every game's it had played, ~10MB a game (2.31.225)
const SMP_KEEP = new Set(['power']);      // (main.js: the power-ups', fetched once for every game)
export function sfxNewGame() { for (const n of [...smpWant]) if (!SMP_KEEP.has(n)) smpWant.delete(n); }
// WHAT A GAME CAN'T PLAY: Search & Destroy has nothing to eat and no power-ups, but the place it's in fills with food as
// it's built (150 things, cleared as the match starts), and every one asked for its own bites: 100-odd files fetched ahead
// of the guns' own, ~10MB decoded and kept all match. These groups aren't fetched, and what's in goes, until the next game
// says otherwise (main.js as a game's built, modes.js as one starts): then all that's been asked for since comes back
export function sfxOff(...grps) { smpOff.clear(); for (const g of grps) smpOff.add(g); for (const id in SMP) if (smpOff.has(SMP[id].grp)) delete SMP[id]; smpPump(true); }
export const sfxGroups = () => Object.values(SMP).reduce((o, S) => { o[S.grp] = (o[S.grp] || 0) + smpBytes(S); return o; }, {});      // (the tests)
export const sfxCount = () => ({ clips: Object.keys(SMP).length, bytes: Object.keys(SMP).reduce((n, id) => n + smpBytes(SMP[id]), 0), cap: SMP_CAP });      // (the tests)
// which recording this time: any that's in, but not the one played last
function smpPick(S) { let n = 0, pick = -1; S.used = S.played = ctx ? ctx.currentTime : 0; for (let i = 0; i < S.bufs.length; i++) if (S.bufs[i] && i !== S.last && Math.random() * ++n < 1) pick = i; return pick < 0 ? (S.bufs[S.last] ? S.last : -1) : (S.last = pick); }

// `id`: the exact thing making the sound (a food's bite, a gun's shell), when one name covers several: its recording
// is played if there is one, the name's own sound if not. Returns the recording's source node when one's playing
// opts (recordings only): { endIn: seconds -- if the clip is shorter than that it's started late so it ENDS then (a reload's recording
// shorter than the reload would otherwise leave its end silent); the source's startDelay says how late }
// (also: lp: a low-pass in Hz (a shot from across the map loses its top end), vv: how far the volume may wander each time
// (0.2: +-10%), choke: a key: the last sound played with the same key has its tail pulled down fast as this one starts,
// so a gun firing fast stays a run of separate shots instead of one long wash of overlapping tails)
let retchHook = null; export function setRetch(fn) { retchHook = fn; }      // (voices.js: Ronnie's real retch, played in place of 'bleurgh' when it's him)
export function sfx(name, pos = null, vol = 1, id = null, opts = null) {
  if (!SOUNDS[name]) name = ALIAS[name] || name;
  if (window.__sfxLog) window.__sfxLog.push(name);      // (tests: what was played, even with no sound on)
  try { hapticFor(name, pos); } catch (e) {}      // (a buzz too, if it's yours: haptics.js)
  if (!ctx) return; if (ctx.state !== 'running') { revive(false); return; }      // (stopped: try to get it going again for the next one)
  if (hush && pos) return;      // (the world's gone quiet: a cut scene's on)
  if (name === 'bleurgh' && retchHook) { try { if (retchHook(pos, vol)) return; } catch (e) {} }      // (his own voice, when he's the one retching)
  // (a recording nobody asked for ahead of time is fetched the first time its sound is played: synthesised this once)
  if (smpMan) { const w = smpMan[id] ? id : smpMan[name] ? name : null; if (w && !SMP[w]) loadSfx(w); }
  const key = SMP[id] ? id : name, S = SMP[key], k = S ? smpPick(S) : -1;
  if (k < 0 && !SOUNDS[name]) return;
  // (a busy moment can fire dozens at once: the same sound more than 6 times in a quarter second is just noise)
  const rk = id && SMP[id] ? id : name, now = ctx.currentTime, h = (_recent[rk] = (_recent[rk] || []).filter(x => now - x < 0.25)); if (h.length >= 6) return;
  const lvl = reach(name, pos, vol * (k >= 0 ? S.g : 1) * SMP_GAIN); if (!room(key, lvl, now)) return; h.push(now);
  _cost = 0; const t = now + 0.005, o = out(pos, vol), v = { name: key, o, src: null, lvl, t0: now, end: now, cost: 0, choked: false }; _endT = t; _pv = (NOVARY.has(name) ? 1 : 0.92 + Math.random() * 0.16) * rushK;
  if (k >= 0) {      // (eating gets deeper as Ronnie grows, like the synthesised bites, but only half as far: it's a real mouth)
    const src = v.src = ctx.createBufferSource(), rate = _pv * (S.grp === 'food' || S.grp === 'eat' ? Math.sqrt(pitchScale) : 1); _pv = 1;
    const late = opts && opts.endIn ? Math.max(0, opts.endIn - S.bufs[k].duration / rate) : 0; src.startDelay = late;
    src.buffer = S.bufs[k]; src.playbackRate.value = rate; o.gain.value = vol * S.g * SMP_GAIN * (opts && opts.vv ? 1 + (Math.random() - 0.5) * opts.vv : 1);
    if (opts && opts.lp > 0 && opts.lp < 18000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; f.Q.value = 0.6; src.connect(f); f.connect(o); } else src.connect(o);
    if (opts && opts.choke) { const was = _choke[opts.choke]; if (was && was !== v && LIVE.has(was)) hushTail(was, t); _choke[opts.choke] = v; }
    src.start(t + late);
    _endT = t + late + src.buffer.duration / rate; _cost += opts && opts.lp ? 2 : 1; hold(v); release(o, v); if (window.__smpLog) window.__smpLog.push(`${key}_${k + 1}`);
    return src;
  }
  try { SOUNDS[name](o, t); } finally { _pv = 1; hold(v); release(o, v); }
}
function hold(v) { v.end = _endT; v.cost = _cost; liveCost += _cost; LIVE.add(v); }
const _recent = {}, _choke = {};
// every sound by name (the dev sound board, the tests), in groups for the board; anything not in a group is listed
// under the rest
export const SOUND_NAMES = Object.keys(SOUNDS);
export const hasSound = (name) => !!(SOUNDS[name] || SOUNDS[ALIAS[name]]);
export const SOUND_GROUPS = [
  ['GAME & STINGS', ['combo', 'combo_fire', 'throw_ding', 'stageup', 'meterpop', 'countdown', 'go', 'gamestart', 'timeup', 'award', 'drumroll', 'victory', 'loadwhoosh', 'airhorn', 'whistle_ref', 'fanfare', 'sadviolin', 'trumpet', 'bwoomp', 'powerup', 'powerdown']],
  ['BOSS FIGHT', ['slam', 'roar', 'rumble', 'boss_win', 'defeat', 'boss_step', 'boss_stagger', 'boss_hitme', 'boss_charge', 'boss_summon', 'fight_bell', 'boss_warn', 'boss_throw', 'boss_food_land', 'crit', 'blocked', 'heart_up']],
  ['SEARCH & DESTROY', ['sd_pistol', 'sd_shotgun', 'sd_sniper', 'sd_smg', 'sd_rifle', 'sd_lmg', 'sd_spinup', 'sd_empty', 'sd_reload', 'sd_rack', 'sd_scope', 'sd_snap', 'sd_hitmark', 'sd_hittick', 'sd_hittick_hs', 'sd_hittick_kill', 'sd_headshot', 'sd_kill', 'sd_hurt', 'sd_dead', 'sd_down', 'sd_heal', 'sd_ammo', 'sd_pickup', 'sd_planting', 'sd_defusing', 'sd_planted', 'sd_defused', 'sd_beep', 'sd_boom', 'sd_go', 'sd_round', 'sd_win', 'sd_lose', 'sd_heartbeat', 'sd_mpistol', 'sd_magnum', 'sd_dmr', 'sd_magout', 'sd_magin', 'sd_shell', 'sd_pump', 'sd_bolt', 'sd_swap', 'sd_mode', 'sd_buy', 'sd_nocash', 'sd_grab', 'sd_tick', 'sd_multi', 'sd_mvp', 'sd_impact', 'sd_casing', 'sd_step', 'sd_glass', 'sd_egg', 'sd_eggboom', 'sd_rpg', 'sd_rpgboom', 'sd_rl_rpg', 'sd_dry_rpg', 'sd_flame', 'sd_xbow', 'sd_thunk', 'sd_rl_ketchup', 'sd_rl_brown', 'sd_rl_mustard', 'sd_rl_cheese', 'sd_rl_beans', 'sd_rl_monstor', 'sd_rl_baguette', 'sd_rl_sausage', 'sd_rl_gravy', 'sd_rl_scotch', 'sd_rl_flamer', 'sd_rl_xbow', 'sd_dry_ketchup', 'sd_dry_brown', 'sd_dry_mustard', 'sd_dry_cheese', 'sd_dry_beans', 'sd_dry_monstor', 'sd_dry_baguette', 'sd_dry_sausage', 'sd_dry_gravy', 'sd_dry_scotch', 'sd_dry_flamer', 'sd_dry_xbow']],
  ['LOBBY & CHAT', ['ready', 'join', 'leave', 'kick', 'mic_on', 'mic_off', 'tap', 'toggle', 'notify', 'error', 'tick', 'beep']],
  ['IMPACTS', ['hit_wood', 'hit_metal', 'hit_glass', 'hit_soft', 'hit_plastic', 'hit_ceramic', 'hit_cardboard', 'shatter', 'smash', 'slosh', 'tipjar', 'land', 'thud', 'body_fall', 'bonk', 'ko', 'tackle', 'punch', 'slap', 'thwack', 'splat']],
  ['CROWDS', ['crowd_ooh', 'crowd_laugh', 'cheer', 'aww', 'brawl', 'oneeighty', 'anthem', 'siu']],
  ['IMPOSTER JOBS', ['guinness', 'spill', 'ratchet', 'gas_hiss', 'card_beep', 'receipt', 'plug_in', 'decks_on', 'coins', 'reel_stop', 'cherry', 'plunger', 'flush', 'loo_catch', 'soggy', 'page_flip', 'stamp', 'wipe', 'broom', 'mop', 'keypad', 'unlock', 'breaker', 'gas_tap', 'coupler', 'keg_roll', 'pulley', 'parasol', 'fry', 'flare', 'dish_splash', 'glass_stack', 'shard', 'pipe_turn', 'barrier', 'corkscrew', 'cork', 'wine_glass', 'wine_pour', 'napkin', 'fold_done', 'lightswitch', 'bulbs_on', 'shock', 'bulb_in', 'bulb_twist', 'bulb_out', 'grill', 'flip', 'plate_down', 'bin', 'tap_fill', 'watering', 'bloom', 'plop', 'net_scoop', 'quack', 'litter_bin', 'clock_beep', 'punch_clock', 'cutlery', 'match', 'gust', 'fixed']],
  ['IMPOSTER', ['vote', 'alarm', 'emergency', 'kill', 'vent', 'sinister', 'crewmate', 'lightsout', 'eject', 'ghost', 'crt_on']],
  ['PUB & GAMES', ['game_on', 'point', 'point_lose', 'darts_reset', 'dart', 'paddle', 'bounce', 'bell', 'ding', 'coin', 'jackpot', 'reels', 'glasswasher', 'hatch', 'record_scratch', 'roast', 'warn', 'bubble', 'popout', 'bag_peek', 'blink', 'cast', 'attack_in', 'pour', 'glass', 'clink', 'can', 'clack', 'clog']],
];
// a sound rendered to a buffer offline (the tests): through the same compressor as the speakers. Channel 0 is what
// comes out of the speakers, channel 1 the mix before the compressor
export function renderSound(name, { seconds = 4, rate = 22050, pitch = 1 } = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || !SOUNDS[name]) return Promise.resolve(null);
  const oc = new OAC(2, Math.ceil(seconds * rate), rate), was = { ctx, noiseBuf, pitchScale, _endT };
  const nb = oc.createBuffer(1, rate, rate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const comp = oc.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 6;
  const m = oc.createGain(); m.gain.value = 0.8; const merge = oc.createChannelMerger(2); m.connect(comp); comp.connect(merge, 0, 0); m.connect(merge, 0, 1); merge.connect(oc.destination);
  ctx = oc; noiseBuf = nb; pitchScale = pitch; _pv = 1; _endT = 0;
  try { SOUNDS[name](m, 0.005); } finally { ctx = was.ctx; noiseBuf = was.noiseBuf; pitchScale = was.pitchScale; _endT = was._endT; _pv = 1; }
  return oc.startRendering();
}
const NOVARY = new Set(['bleep', 'sd_hittick', 'sd_hittick_hs', 'sd_hittick_kill', 'fanfare', 'sadviolin', 'trumpet', 'siu', 'jackpot', 'crewmate', 'anthem', 'combo', 'stageup', 'countdown', 'go', 'gamestart', 'award', 'victory', 'oneeighty', 'join', 'leave', 'ready', 'game_on', 'point', 'point_lose', 'cherry', 'keypad']);

// Tommy "speaks" in a smooth little babble while his speech bubble is up.
export function babble(pos, syllables = 8, pitch = 1) {
  if (!ctx || ctx.state !== 'running') return; if (hush) return;
  const d = out(pos, 0.25, true);
  let t = ctx.currentTime + 0.02;
  for (let i = 0; i < syllables; i++) {
    const f = (140 + Math.random() * 60) * pitch;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.3), t + 0.09);
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 900;
    const g = ctx.createGain(); env(g, t, 0.015, 0.6, 0.08);
    o.connect(flt); flt.connect(g); g.connect(d); o.start(t); o.stop(t + 0.15);
    t += 0.09 + Math.random() * 0.06 + (Math.random() < 0.15 ? 0.12 : 0);
  }
  _endT = t + 0.2; release(d);
}

// ---- LOCO MODE music: a short original mariachi-flavoured loop ----
let musicTimer = null;
const MELODY = [ // [semitones from D4, beats]
  [0, 1], [4, 1], [7, 1], [9, 0.5], [7, 0.5], [4, 1], [5, 1], [7, 2],
  [9, 1], [7, 1], [5, 1], [4, 0.5], [2, 0.5], [0, 1], [2, 1], [0, 2],
];
export function startLocoMusic(seconds) {
  if (!ctx || ctx.state !== 'running') return;
  stopLocoMusic();
  duckAmbience(true);
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setValueAtTime(0.5, ctx.currentTime);
  const beat = 0.18 / rushK;
  let t = ctx.currentTime + 0.05;
  const end = t + seconds;
  const schedule = () => {
    while (t < ctx.currentTime + 1 && t < end) {
      for (const [semi, beats] of MELODY) {
        if (t >= end) break;
        const f = 293.66 * Math.pow(2, semi / 12);
        tone(musicGain, t, 'sawtooth', f, f, beats * beat * 0.8, 0.12, 0.01);
        tone(musicGain, t, 'sawtooth', f * 1.26, f * 1.26, beats * beat * 0.8, 0.06, 0.01);
        // oom-pah bass
        tone(musicGain, t, 'triangle', f / 4, f / 4, beat * 0.4, 0.25, 0.005);
        t += beats * beat;
      }
    }
    if (t < end) musicTimer = setTimeout(schedule, 400);
  };
  schedule();
}
export function stopLocoMusic() {
  if (musicTimer) clearTimeout(musicTimer);
  musicTimer = null;
  if (ctx && musicGain) {
    duckAmbience(false);
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
  }
}

// ---------------------------------------------------------------------------
// Background sound for each place: recordings, played by ambience.js (each area its own, crossfading as you walk
// about). It all goes through ambGain here (turned down for the LOCO tune and cut scenes) into the AMBIENCE slider.
// Lidl keeps its tannoy: a "ding-dong" and a joke announcement now and then, heard inside the shop
// ---------------------------------------------------------------------------
let ambKind = null, ambGain = null, tannoyAt = 0, ambInside = () => true, ambLoop = false;
export function setAmbience(kind, inside) { ambKind = kind; if (inside) ambInside = inside; startAmbience(); }
export const ambienceOut = () => ambGain;
// (a game ending: no place any more (Lidl's tannoy stops), and nothing of that game held here, 2.31.261)
export function endAmbience() { ambKind = null; ambInside = () => true; }
export const voicesBusy = () => VPLAY.size > 0;
function startAmbience() {
  if (!ctx || ambGain) return;
  ambGain = ctx.createGain(); ambGain.gain.value = 0; ambGain.connect(BUS.ambience || master);
  ambGain.gain.setTargetAtTime(hush ? 0 : 1, ctx.currentTime + 0.2, 1.5);    // fade in
  tannoyAt = ctx.currentTime + 60 + Math.random() * 40;
  if (ambLoop) return; ambLoop = true;      // (one loop, on whichever context is current: a rebuild doesn't start a second)
  const tick = () => {
    const now = ctx ? ctx.currentTime : 0;
    if (ambKind === 'shop' && ctx && ambGain && ctx.state === 'running' && !hush && now > tannoyAt) {
      tannoyAt = now + 80 + Math.random() * 60;
      if (ambInside()) {
        const d = ctx.createGain(); d.gain.value = 0.5; d.connect(ambGain);
        tone(d, now + 0.05, 'sine', 784, 784, 0.6, 0.12, 0.01); tone(d, now + 0.45, 'sine', 622, 622, 0.9, 0.12, 0.01);      // ding-dong
        setTimeout(() => { try { d.disconnect(); } catch (e) {} }, 2000);
        setTimeout(() => announce(SHOP_ANNOUNCEMENTS[Math.floor(Math.random() * SHOP_ANNOUNCEMENTS.length)]), 1300);
      }
    }
    setTimeout(tick, 1000);
  };
  tick();
}
// quieter while the LOCO MODE tune plays
function duckAmbience(on) { if (ambGain) ambGain.gain.setTargetAtTime(on ? 0.2 : 1, ctx.currentTime, 0.3); }

const hz = (semi, base = 261.63) => base * Math.pow(2, semi / 12);
const SHOP_ANNOUNCEMENTS = [
  'Customer announcement. Would Ronnie please return the bakery to the bakery.',
  'Cleanup on aisle one. It was Ronnie. It is always Ronnie.',
  'Would the owner of a large trolley full of MONSTER please move it. It is blocking the fire exit. And aisle four.',
  'Today only, all crisps half price. Ronnie, please put down the crisps.',
  'Colleague announcement. Oliver to the tills please. Oliver, stop filming the customers.',
  'Unexpected item in the bagging area. The item is Ronnie.',
];
function announce(text) {
  try {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text); u.rate = 1.0; u.pitch = 1.05; u.volume = 0.55;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

// ---- short tunes for attacks: Connor's Irish jig, Dylan's guitar ----
let tuneTimer = null;
export function playTune(kind, seconds) {
  if (!ctx || ctx.state !== 'running') return;
  if (tuneTimer) clearTimeout(tuneTimer);
  const d = ctx.createGain(); d.gain.value = 0.9; d.connect(BUS.music || master);
  const end = ctx.currentTime + seconds; let t = ctx.currentTime + 0.05, i = 0;
  const D = 293.66, hzS = (s) => D * Math.pow(2, s / 12);
  // jig: a fiddle in 6/8 over a bodhran; guitar: strummed G-D-Em-C, down-down-up-up-down
  // "The Irish Washerwoman" (traditional, 6/8), in G, semitones from D4; null = hold
  const JIG = [9, 5, 5, 0, 5, 5, 9, 5, 9, 12, 10, 9, 10, 7, 7, 2, 7, 7, 10, 7, 10, 14, 12, 10,
               9, 5, 5, 0, 5, 5, 9, 5, 9, 12, 10, 9, 10, 9, 10, 7, 12, 10, 9, 5, 5, 5, null, 12,
               9, 5, 5, 0, 5, 5, 9, 5, 9, 12, 10, 9, 10, 7, 7, 2, 7, 7, 10, 7, 10, 14, 12, 10,
               9, 5, 5, 0, 5, 5, 9, 5, 9, 12, 10, 9, 10, 9, 10, 7, 12, 10, 9, 5, 5, 5, null, null];
  const JIG_BASS = [5, 5, 7, 7, 5, 5, 0, 5];   // a bar (6 eighths) each: G G Am Am G G D G (offset below)
  const CH = [[-5, 2, 7, 11, 14, 19], [-10, -3, 2, 6, 9, 14], [-8, -3, 2, 7, 11, 14], [-9, -2, 2, 7, 10, 14]];
  const sched = () => {
    while (t < ctx.currentTime + 0.8 && t < end) {
      if (kind === 'jig') {
        const s = JIG[i % JIG.length], step = 0.115;
        if (s !== null) {
          const f = hzS(s + 12);
          // fiddle (bowed saw with vibrato) doubled by a tin whistle an octave up
          const o = tone(d, t, 'sawtooth', f, f, step * 0.95, 0.045, 0.012);
          const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = f * 0.008; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + step + 0.1);
          tone(d, t, 'sine', f * 2, f * 2, step * 0.8, 0.03, 0.008);
          if (i % 7 === 3) tone(d, t, 'sine', f * 2.2, f * 2, 0.04, 0.02, 0.002);        // a little whistle cut
        }
        const bar = Math.floor(i / 6) % 8, beat = i % 6;
        if (beat === 0 || beat === 3) {                                                   // bodhran: deep thump on the beats
          tone(d, t, 'sine', beat === 0 ? 95 : 80, 45, 0.14, 0.4); noise(d, t, 0.05, 'lowpass', 900, 1, 0.12, 0.002);
          const root = hzS(JIG_BASS[bar] - 24);                                            // guitar: root + chord stab
          tone(d, t, 'triangle', root, root, 0.25, 0.09, 0.005);
          for (const iv of [0, 4, 7]) tone(d, t + 0.01, 'triangle', root * 2 * Math.pow(2, (iv + (bar === 2 || bar === 3 ? -1 * (iv === 4) : 0)) / 12), root * 2, 0.18, 0.025, 0.004);
        } else if (beat === 5) noise(d, t, 0.03, 'bandpass', 2500, 2, 0.06, 0.002);       // rim tap
        t += step; i++;
      } else {
        const ch = CH[Math.floor(i / 5) % 4], pat = [0, 0.5, 1.25, 1.75, 2.5][i % 5], up = i % 5 === 2 || i % 5 === 3;
        const bar = Math.floor(i / 5) * 3.0 + ctx.currentTime * 0, tt = t;
        (up ? ch.slice().reverse() : ch).forEach((sm, k) => tone(d, tt + k * 0.012, 'triangle', hzS(sm), hzS(sm), 0.5, up ? 0.025 : 0.04, 0.003));
        const step = [0.5, 0.75, 0.5, 0.75, 0.5][i % 5] * 0.6;
        t += step; i++;
      }
    }
    if (t < end) tuneTimer = setTimeout(sched, 250); else tuneTimer = null;
  };
  sched();
}

// ---- the title screen's tune: an original little pub knees-up (honky-tonk piano, oom-pah tuba, a brushed snare), 12 bars
// at 120bpm = a 24s loop, quiet, on the music slider. menu.js starts it after the first tap; it plays through all the menus
// (the pickers, the lobby, the loading screen) and fades out as the game itself starts (main.js startOnce, the owner 2026-12-06)
// semitones from C4 for each bar's chord (C C F C | G F C G | Am F G C) and the tune, [semitone, beats] a note (null: rest)
const T_CH = [0, 0, 5, 0, 7, 5, 0, 7, 9, 5, 7, 0];
const T_TUNE = [[[7, 1], [4, .5], [7, .5], [12, 1], [7, 1]], [[9, .5], [7, .5], [4, 1], [0, 2]], [[5, 1], [9, .5], [12, .5], [9, 1], [5, 1]], [[4, 1], [7, 1], [4, 2]],
  [[2, 1], [7, .5], [11, .5], [14, 1], [11, 1]], [[9, 1], [12, .5], [9, .5], [5, 2]], [[7, 1], [4, .5], [7, .5], [12, 1], [16, 1]], [[14, 1.5], [12, .5], [11, 2]],
  [[9, 1], [12, .5], [9, .5], [16, 1], [12, 1]], [[9, 1], [5, 1], [9, 1], [12, 1]], [[11, .5], [12, .5], [14, 1], [7, 1], [11, 1]], [[12, 1.5], [7, .5], [12, 1], [null, 1]]];
let titleOut = null, titleSrc = null, titleWant = false, titleBuf = null, titleJob = null, titlePos = 0, titleT0 = 0;
// one beat of it (beat 0..47) at time t into g
function titleBeat(g, t, beat) {
  const hz = (s) => 261.63 * Math.pow(2, s / 12), B = 0.5;      // (a beat: half a second)
  const bar = Math.floor(beat / 4) % 12, bb = beat % 4, root = T_CH[bar], minor = bar === 8;
  // oom (tuba: the root, then the fifth) on 1 and 3, pah (a piano chord) on 2 and 4, a soft brush every half beat
  if (bb % 2 === 0) tone(g, t, 'triangle', hz(root - 24 + (bb === 2 ? 7 : 0)), hz(root - 24 + (bb === 2 ? 7 : 0)) * 0.98, B * 0.55, 0.22, 0.01);
  else for (const iv of [0, minor ? 3 : 4, 7]) tone(g, t, 'triangle', hz(root + iv - 12), hz(root + iv - 12), B * 0.3, 0.035, 0.004);
  noise(g, t, 0.05, 'highpass', 6000, 0.7, bb % 2 ? 0.05 : 0.025, 0.003); noise(g, t + B / 2, 0.03, 'highpass', 7000, 0.7, 0.018, 0.002);
  // the tune: two slightly out-of-tune pianos (that's the honky-tonk) for the notes starting in this beat
  let at = 0; for (const [s, len] of T_TUNE[bar]) { if (at >= bb && at < bb + 1 && s !== null) { const f = hz(s + 12), tt = t + (at - bb) * B, d = Math.max(0.12, len * B * 0.8);
    tone(g, tt, 'triangle', f, f, d, 0.07, 0.005); tone(g, tt, 'triangle', f * 1.006, f * 1.006, d * 0.7, 0.04, 0.005); tone(g, tt, 'sine', f * 2, f * 2, 0.08, 0.02, 0.002); } at += len; }
}
// THE WHOLE LOOP, made once (offline, in the background) into one buffer that loops by itself, its tail wrapped round to
// the start so the join can't be heard. Nothing has to be scheduled while it plays, so it never stutters, however busy the
// page is (the loading screen builds the level while it plays: note by note, it broke up)
function titleRender() {
  if (titleBuf) return Promise.resolve(titleBuf); if (titleJob) return titleJob;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || !ctx) return Promise.resolve(null);
  const rate = ctx.sampleRate, n = Math.round(24 * rate), tail = Math.round(2 * rate);
  let oc; try { oc = new OAC(1, n + tail, rate); } catch (e) { return Promise.resolve(null); }
  const was = { ctx, noiseBuf, _endT }, nb = oc.createBuffer(1, rate, rate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const g = oc.createGain(); g.connect(oc.destination);
  ctx = oc; noiseBuf = nb; _pv = 1;
  try { for (let beat = 0; beat < 48; beat++) titleBeat(g, beat * 0.5 + 0.005, beat); } finally { ctx = was.ctx; noiseBuf = was.noiseBuf; _endT = was._endT; _pv = 1; }
  const job = titleJob = new Promise((res) => { let done = false; const fin = (b) => { if (done) return; done = true; res(b || null); };
    oc.oncomplete = (e) => fin(e.renderedBuffer); try { const r = oc.startRendering(); if (r && r.then) r.then(fin, () => fin(null)); } catch (e) { fin(null); } })
    .then(r => { if (!r || !ctx) return null; const d = r.getChannelData(0), out = ctx.createBuffer(1, n, rate), o = out.getChannelData(0);
      o.set(d.subarray(0, n)); for (let i = 0; i < tail; i++) o[i] += d[n + i];      // (the last notes ring on into the first)
      return (titleBuf = out); })
    .catch(() => null).then(b => { if (titleJob === job) titleJob = null; return b; });
  return job;
}
// (only the menus play it, and it's ~4.5MB: Search & Destroy lets go of it (snd.js), and it's made again the moment a game's
// left (main.js exitGame), before the menus are back up to play it)
let titleLead = 0.8; export function titleRest() { titleBuf = null; titleLead = 4; }      // (till the loop's made again its notes are set 4 s ahead, not 0.8: the menus are being built, and a freeze mustn't leave a gap)
export function titleAhead() { titleRender(); }
export const titleKept = () => !!titleBuf;      // (the tests)
// on, or off: a short fade (fade seconds: 0.8 into the game's own sound), and it carries on from where it was if it's
// put back on this visit. The very first time, until the loop's made (a moment), it plays note by note, and the loop takes
// over on the next beat
let titleTimer = null;
export function titleMusic(on, fade = 0.6) {
  titleWant = !!on;
  if (!on) { titleStop(fade); return; }
  if (titleOut || !ctx || !BUS.music) return;
  if (ctx.state !== 'running') { ctx.resume().then(() => { if (titleWant) titleMusic(true); }).catch(() => {}); return; }
  const c = ctx, t0 = c.currentTime + 0.05, g = titleOut = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.3, t0 + 2); g.connect(BUS.music);
  if (titleBuf) { titleLoop(g, t0, titlePos); return; }
  let beat = Math.floor(titlePos / 0.5) % 48, t = t0; titleT0 = t0 - beat * 0.5;
  const sched = () => {
    titleTimer = null; if (titleOut !== g || ctx !== c) return;
    if (t < c.currentTime) t = c.currentTime + 0.05;      // (back from a hidden tab: carry on, don't play the missed bit all at once)
    if (titleBuf) { titleLoop(g, t, beat * 0.5); return; }
    while (t < c.currentTime + titleLead) { titleBeat(g, t, beat % 48); t += 0.5; beat++; }
    titleTimer = setTimeout(sched, 300);
  };
  sched(); titleRender();
}
function titleLoop(g, t, pos) {
  const src = titleSrc = ctx.createBufferSource(); src.buffer = titleBuf; src.loop = true; src.connect(g);
  const off = pos % titleBuf.duration; src.start(t, off); titleT0 = t - off;
}
function titleStop(fade) {
  clearTimeout(titleTimer); titleTimer = null;
  const src = titleSrc, g = titleOut; titleSrc = null; titleOut = null; if (!g) return;
  const c = g.context, k = Math.max(0.05, fade || 0);
  try { const t = c.currentTime; titlePos = Math.max(0, t - titleT0) % 24; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + k); if (src) src.stop(t + k + 0.05); } catch (e) { try { if (src) src.stop(); } catch (e2) {} }
  setTimeout(() => { try { if (src) src.disconnect(); g.disconnect(); } catch (e) {} }, (k + 0.5) * 1000);
}
export const titlePlaying = () => !!(titleWant && titleOut);      // (the tests)
export const titleOn = () => !!titleOut;      // (the tests: playing, note by note or the loop)

// ---- real voice clips (ElevenLabs lines, see voices.js): decoded, then played from where the speaker stands, one
// line at a time per speaker (`key`)
const VPLAY = new Map();
export const audioCtx = () => ctx;
// (before the first tap there's no sound context (one made then would start stopped: an iPhone can leave it silent), so
// a clip's decoded on a little offline one: a decoded sound plays on any context, so it's ready for the first tap)
let offDec = null;
const decoder = () => { if (ctx) return ctx; if (offDec === null) { offDec = false; try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (O) offDec = new O(1, 1, 48000); } catch (e) {} } return offDec || null; };
export function decodeClip(ab) { const dc = decoder(); return dc ? new Promise((res, rej) => { const p = dc.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(() => {}); }) : Promise.resolve(null); }      // (the call's own promise fails too: caught, or a clip that won't decode was a crash report, 2.31.224)
// starts it now; returns how long it lasts (seconds)
// (bus: 'voices', or 'narrator' for the game's own voice, which has its own slider)
export function playBuffer(buf, pos = null, vol = 1, key = null, bus = 'voices') {
  if (!ctx || !buf) return 0; if (hush && pos) return buf.duration; if (key) stopVoice(key);
  const src = ctx.createBufferSource(); src.buffer = buf; const g = out(pos, 1.6 * vol, bus); src.connect(g); src.start();
  if (key) { VPLAY.set(key, src); src._g = g; src._v = 1.6 * vol; }
  src.onended = () => { try { src.disconnect(); g.disconnect(); if (g._p) g._p.disconnect(); } catch (e) {} if (key && VPLAY.get(key) === src) VPLAY.delete(key); };
  return buf.duration;
}
// a line playing turned right down for a few seconds (the narrator, while someone in the game says something)
export function duckVoice(key, secs) { const s = VPLAY.get(key); if (!s || !s._g || !ctx) return; const t = ctx.currentTime, g = s._g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(s._v * 0.2, t, 0.06); g.setTargetAtTime(s._v, t + Math.max(0.2, secs), 0.25); }
export const voicePlaying = (key) => VPLAY.has(key);
// a line faded out quickly and stopped (someone's cut off: an attack's line cuts in, voices.js)
export function fadeVoice(key, secs = 0.15) { const s = VPLAY.get(key); if (!s) return; VPLAY.delete(key);
  try { const t = ctx.currentTime, g = s._g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + secs); s.stop(t + secs + 0.02); } catch (e) { try { s.stop(); } catch (e2) {} } }
export function stopVoice(key) { const s = VPLAY.get(key); if (s) { try { s.stop(); } catch (e) {} VPLAY.delete(key); } }

// ---- BOSS FIGHT music (boss.js): an original driving loop (drums, a pulsing bass, a minor-key riff), faster each phase
let bossTimer = null, bossOut = null;
export function bossMusic(on, phase = 1) {
  if (bossTimer) { clearTimeout(bossTimer); bossTimer = null; }
  if (bossOut) { const o = bossOut; bossOut = null; try { o.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 900); } catch (e) {} }
  if (!on || !ctx || !master) return;
  const d = ctx.createGain(); d.gain.value = 0.55; d.connect(master); bossOut = d;
  const bpm = [0, 132, 148, 164][phase] || 140, step = 60 / bpm / 2;      // eighth notes
  const A = 110, hz = (s) => A * Math.pow(2, s / 12);
  const BASS = [0, 0, 12, 0, 3, 0, 10, 0, 0, 0, 12, 0, 7, 5, 3, 2], RIFF = [12, null, 15, 12, null, 19, 17, 15, 12, null, 15, 17, 19, 22, 19, 17], RIFF3 = [24, 22, 19, 24, 22, 19, 17, 19, 24, 22, 19, 27, 26, 24, 22, 19];
  let t = ctx.currentTime + 0.08, i = 0;
  const sched = () => {
    if (bossOut !== d) return;
    while (t < ctx.currentTime + 0.6) {
      const b = i % 16;
      if (b % 4 === 0 || (phase >= 2 && b === 14)) { tone(d, t, 'sine', 120, 40, 0.16, 0.6, 0.002); noise(d, t, 0.03, 'lowpass', 1200, 1, 0.2, 0.001); }      // kick
      if (b % 8 === 4) { noise(d, t, 0.14, 'bandpass', 1900, 0.8, 0.35, 0.002); tone(d, t, 'triangle', 220, 180, 0.08, 0.12, 0.002); }      // snare
      noise(d, t, 0.025, 'highpass', 7000, 1, b % 2 ? 0.05 : 0.09, 0.001);      // hats
      const bs = BASS[b]; tone(d, t, 'sawtooth', hz(bs - 12), hz(bs - 12), step * 0.85, 0.07, 0.004); tone(d, t, 'square', hz(bs - 24), hz(bs - 24), step * 0.85, 0.05, 0.004);
      const rs = (phase >= 3 ? RIFF3 : RIFF)[b]; if (rs !== null && (phase >= 2 || Math.floor(i / 16) % 2 === 1)) tone(d, t, 'square', hz(rs), hz(rs), step * 0.7, 0.025, 0.004);
      t += step; i++;
    }
    bossTimer = setTimeout(sched, 200);
  };
  sched();
}

// say something out loud with the device's speech voice, if it has one
export function shout(text, { rate = 1, pitch = 1, volume = 0.8 } = {}) {
  try { if (!window.speechSynthesis || npcMute) return; const u = new SpeechSynthesisUtterance(text); u.rate = rate; u.pitch = pitch; u.volume = volume; window.speechSynthesis.speak(u); } catch (e) {}
}

// a flashbang's deafening: everything drops almost to nothing and comes back over a few seconds
export function deafen(secs) { if (!ctx || !master || !(secs > 0)) return; deafUntil = Date.now() + secs * 1000 + 300; const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0.06, t); g.linearRampToValueAtTime(0.8 * MIX.master, t + secs); }
// mute / unmute everything (pause menu)
export function setMuted(on) {
  muted = !!on; if (!ctx || !master) return;
  master.gain.setTargetAtTime(on ? 0 : 0.8 * MIX.master, ctx.currentTime, 0.05);      // (back to the mix's master volume, not full)
}

// ---- RAIN AND THUNDER (weather.js drives it): rain hissing and pattering (drumming on the roof when you're in), thunder rolling in
// after the flash. Gone on 2026-12-07 with the weather; back with the skies (the owner, 2027-01-01). No wind: they found it too loud. All of it
// goes through one low-pass filter that closes right down indoors, so through the walls it's a muffled rumble. All made from noise
let wx = null, rainK = 1;
export function rainUnder(k = 1) { rainK = k; }      // (a game you listen out in turns the rain down under the footsteps: SEARCH & DESTROY, GUN GAME. 1: as it is)
function wxSetup() {
  if (wx || !ctx || !master) return wx;
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const filt = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const bus = gain(0), lp = filt('lowpass', 16000, 0.4); bus.connect(lp); lp.connect(ambienceOut() || master);
  const voice = (rate, ...nodes) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; let a = s; for (const n of nodes) { a.connect(n); a = n; } const g = gain(0); a.connect(g); g.connect(bus); s.start(ctx.currentTime, Math.random() * 2.5); return g; };
  wx = { buf, bus, lp, next: 0, last: {},
    rain: voice(1, filt('bandpass', 1900, 0.45)), sizzle: voice(1.13, filt('highpass', 5200, 0.6)), body: voice(0.71, filt('lowpass', 380, 0.7)) };
  return wx;
}
// a single tick: a rain drop splatting close by
function wxTick(t, f, peak, dur) {
  const s = ctx.createBufferSource(); s.buffer = wx.buf; s.playbackRate.value = 1.3 + Math.random();
  const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(wx.bus); s.start(t, Math.random() * 2.5); s.stop(t + dur + 0.02);
  s.onended = () => { try { s.disconnect(); b.disconnect(); g.disconnect(); } catch (e) {} };
}
// how much of each there is (0..1), and how far indoors you are (0 out in it .. 1 inside)
export function weatherSound({ rain = 0, heavy = 0, indoor = 0 } = {}) {
  if (!ctx || ctx.state !== 'running') return; if (!wx && rain < 0.02) return;
  const w = wxSetup(); if (!w) return;
  const now = ctx.currentTime, set = (k, node, v, tc = 0.4) => { if (Math.abs((w.last[k] ?? -1) - v) < 0.004) return; w.last[k] = v; node.setTargetAtTime(v, now, tc); };
  const out = 1 - indoor;
  set('bus', w.bus.gain, hush ? 0 : (1 - indoor * 0.3) * rainK, 0.15);
  set('lp', w.lp.frequency, 16000 * Math.pow(650 / 16000, indoor), 0.25);
  set('rain', w.rain.gain, rain * 0.16 * (0.6 + 0.4 * out));
  set('sizzle', w.sizzle.gain, rain * 0.07 * out);
  set('body', w.body.gain, (heavy * 0.32 + rain * 0.06) * (1 + indoor * 0.8));
  if (hush || indoor > 0.97) { w.next = now; return; }
  // close drops, one at a time
  if (w.next < now) w.next = now;
  const rate = rain * 16 * out;
  while (rate > 0.3 && w.next < now + 0.2) { const t = w.next; w.next += -Math.log(1 - Math.random() * 0.999) / rate;
    wxTick(t, 3500 + Math.random() * 5000, (0.02 + Math.random() * 0.05) * out, 0.015 + Math.random() * 0.02); }
}
// thunder: dist 0 (right overhead: a crack, then a long roll) .. 1 (miles off: a low grumble)
export function thunder(dist = 0.5, indoor = 0, vol = 1) {
  if (!ctx || ctx.state !== 'running' || hush) return; const w = wxSetup(); if (!w) return;
  const t = ctx.currentTime + 0.02, near = 1 - dist, nodes = [], dur = 4 + dist * 3.5;
  const out = ctx.createGain(); out.gain.value = vol * (1 - indoor * 0.2); out.connect(w.bus); nodes.push(out);
  if (near > 0.45) { const s = ctx.createBufferSource(); s.buffer = w.buf; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400; const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * near, t + 0.004); g.gain.exponentialRampToValueAtTime(0.05 * near, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.5); nodes.push(s, f, g); }
  // the roll: low noise swelling and falling a few times as it echoes round
  { const s = ctx.createBufferSource(); s.buffer = w.buf; s.loop = true; s.playbackRate.value = 0.32 + Math.random() * 0.08;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 150 + near * 260; f.Q.value = 0.8; f.frequency.setTargetAtTime(90, t + 1, dur / 3);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); let k = t + 0.06 + dist * 0.25, pk = (0.5 + near * 0.6) * vol;
    g.gain.exponentialRampToValueAtTime(pk, k);
    while (k < t + dur - 0.5) { k += 0.35 + Math.random() * 0.9; pk *= 0.55 + Math.random() * 0.5; g.gain.exponentialRampToValueAtTime(Math.max(0.002, pk * (0.4 + Math.random() * 0.6)), k); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.1); nodes.push(s, f, g); }
  // the thump you feel more than hear
  { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45 * near * vol + 0.02, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.9); nodes.push(o, g); }
  setTimeout(() => { for (const n of nodes) try { n.disconnect(); } catch (e) {} }, (dur + 0.6) * 1000);
}
