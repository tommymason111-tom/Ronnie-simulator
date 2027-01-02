// REAL VOICES (ElevenLabs). A character with a voice here speaks their speech bubbles out loud, from where they stand,
// for everyone (single player and every player in a lobby, since everyone draws the same bubbles).
//   - Their written lines are made once (tools/voices.py) and shipped as little mp3s: assets/voices/<char>/<hash>.mp3,
//     listed in assets/voices/manifest.json. They're all downloaded in the background as the game loads (a few MB),
//     so a line is ready the moment it's said.
//   - Only those: a line with no clip (typed chat, a name made up in play) is shown silently. Nothing is ever made
//     on the fly (the owner: typed chat isn't spoken), so the game never asks the server for a voice.
// THE BUBBLE AND THE SOUND START TOGETHER: voiceLine() gets the clip ready first, then shows the bubble (onStart) at the
// exact moment the sound starts. A newer line from the same speaker cancels an older one still getting ready, so you
// never hear the last bubble's line under the new one.
// Characters without a voice here are left as they were.
import { LINES as FIVES } from './fives/lines.js';
import { LINES as SALAD } from './salad/lines.js';
import { SONG } from './dylansong.js';
import { after } from './breath.js';
import { audioCtx, decodeClip, playBuffer, duckVoice, voicePlaying, fadeVoice, setRetch } from './audio.js';

// which characters have a real voice (their clips: tools/voices.py). 'narrator' is the game's own voice (narrator.js)
export const VOICED = new Set(['tommy', 'ronnie', 'narrator']);

// the same short id for a line as tools/voices.py works out (FNV-1a over its UTF-16 code units, whitespace tidied)
export function lineHash(text) {
  const s = String(text).trim().replace(/\s+/g, ' '); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}
// what actually gets read out: emoji and the like dropped, whitespace tidied (null if there's nothing to say)
export function cleanLine(text) { const c = String(text).replace(/[^\p{L}\p{N}\p{P}\p{Zs}£$€%&+=@#]/gu, '').replace(/\s+/g, ' ').trim(); return c && /[\p{L}\p{N}]/u.test(c) ? c : null; }

// ---- the clips: the list, then every clip's mp3 fetched in the background (kept as the small compressed files;
// a line's decoded only when it's said, which takes a few milliseconds), the last few decoded kept for repeats
let MAN = {}, loaded = false;
const RAW = new Map(), DEC = new Map(), DEC_MAX = 16;
const ready = fetch('./assets/voices/manifest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => { MAN = j || {}; loaded = true; after('the title', 'the pages', 'the people').then(preload); });      // (js/ahead.js: whose turn it is)
const has = (who, h) => !!(MAN[who] && MAN[who].lines && MAN[who].lines.includes(h));
const clipURL = (who, h) => `./assets/voices/${who}/${h}.mp3?v=${(MAN[who] && MAN[who].v) || 1}`;
// (Kick About's commentary, 1 MB of it, isn't fetched with the rest: only when somebody goes in (js/fives/index.js))
const saladLines = () => new Set(Object.values(SALAD).flat().map(t => lineHash(cleanLine(t))));      // (ROCKET LEAGUE's few, the same way)
const fivesLines = () => new Set(Object.values(FIVES).flat().map(t => lineHash(cleanLine(t))));
export const fetchSalad = () => ready.then(() => after('the people')).then(() => { const L = saladLines(); fetchAll(((MAN.narrator && MAN.narrator.lines) || []).filter(h => L.has(h)).map(h => ['narrator', h])); });
export const fetchFives = () => ready.then(() => after('the people')).then(() => { const L = fivesLines(); fetchAll(((MAN.narrator && MAN.narrator.lines) || []).filter(h => L.has(h)).map(h => ['narrator', h])); });
function preload() {
  const todo = [], later = new Set([...fivesLines(), ...saladLines()]); for (const who of VOICED) for (const h of (MAN[who] && MAN[who].lines) || []) if (who !== 'narrator' || !later.has(h)) todo.push([who, h]);
  fetchAll(todo);
  songBuf(); for (const h of (MAN.ronnie && MAN.ronnie.retch) || []) retchFetch(h);      // (his retches: a few little clips, below)
}
function fetchAll(todo) {
  let i = 0; const next = async () => { await after('the people'); if (i >= todo.length) return; const [who, h] = todo[i++], k = who + '/' + h;      // (a game's people first, when one begins: main.js)
    if (RAW.has(k)) return next(); fetch(clipURL(who, h)).then(r => r.ok ? r.arrayBuffer() : null).then(ab => { if (ab) RAW.set(k, ab); }).catch(() => {}).then(next); };
  for (let n = 0; n < 4; n++) next();      // (four at a time)
}
// ---- RONNIE'S RETCH (2.31.263): the gag when veg gets in is his real voice (his clone: assets/voices/ronnie/retch/, how
// they were made: tools/voices.py's header). One of three at random, never the same one twice running, on the voice bus (the
// voice slider, ducking and positional sound apply) and under the one-voice-at-a-time rules (his own line is turned
// down, a line waiting starts after it). Not Ronnie (a room, playing as someone else) or not ready: the old sound plays.
const RETCH = new Map(); let retchLast = '';
const retchURL = (h) => `./assets/voices/ronnie/retch/${h}.mp3?v=${(MAN.ronnie && MAN.ronnie.v) || 1}`;
function retchFetch(h) { if (RETCH.has(h)) return RETCH.get(h); const p = fetch(retchURL(h)).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab ? decodeClip(ab) : null).catch(() => null); RETCH.set(h, p); return p; }
const retchBuf = new Map();      // (decoded ones, by id)
export function ronnieRetch(pos = null, vol = 1) {
  const ids = (MAN.ronnie && MAN.ronnie.retch) || []; if (!ids.length || !audioCtx() || audioCtx().state !== 'running') return false;
  try { const n = window.RS && window.RS.net; if (n && n.connected && n.char && n.char !== 'ronnie') return false; } catch (e) {}
  for (const h of ids) if (!retchBuf.has(h)) retchFetch(h).then(b => { if (b) retchBuf.set(h, b); });
  const ready = ids.filter(h => retchBuf.has(h)); if (!ready.length) return false;
  const pool = ready.filter(h => h !== retchLast), h = (pool.length ? pool : ready)[Math.floor(Math.random() * (pool.length || ready.length))]; retchLast = h;
  const key = 'ronnie_retch', now = performance.now();
  fadeVoice('ronnie_me', 0.1); ENDS.set('ronnie_me', now);      // (he doesn't talk over his own retch)
  const dur = playBuffer(retchBuf.get(h), pos, vol, key, 'voices');
  const rec = { who: 'ronnie', key, h, t: now, dur, pri: 2, retch: true }; ENDS.set(key, now + dur * 1000); CUR.set(key, { pri: 2, onCut: () => {}, rec }); PLAYED.push(rec); if (PLAYED.length > 50) PLAYED.shift();
  return true;
}
setRetch(ronnieRetch);
// the first decode on a device is slow (the decoder starting up): do one in the background as soon as sound is on
let warmed = false;
function warmDecoder() { if (warmed) return; const ctx = audioCtx(); if (!ctx || ctx.state !== 'running') return setTimeout(warmDecoder, 500);
  const first = RAW.values().next().value; if (!first) return setTimeout(warmDecoder, 500); warmed = true; decodeClip(first.slice(0)).catch(() => {}); }
ready.then(() => setTimeout(warmDecoder, 300));
function remember(k, buf) { DEC.set(k, buf); while (DEC.size > DEC_MAX) DEC.delete(DEC.keys().next().value); return buf; }
// a line's sound, decoded and ready to play (null if there's none)
function getBuffer(who, clean) {
  return ready.then(() => {
    const ctx = audioCtx(); if (!ctx) return null;
    const h = lineHash(clean), k = who + '/' + h;
    if (DEC.has(k)) { const b = DEC.get(k); DEC.delete(k); DEC.set(k, b); return b; }
    if (has(who, h)) { const raw = RAW.get(k);
      return (raw ? Promise.resolve(raw) : fetch(clipURL(who, h)).then(r => r.ok ? r.arrayBuffer() : null).then(ab => { if (ab) RAW.set(k, ab); return ab; }))
        .then(ab => ab ? decodeClip(ab.slice(0)) : null).then(b => b && remember(k, b)); }
    return null;
  }).catch(() => null);
}

// say `text` in `who`'s real voice at `pos` (null: not placed in the world, e.g. the narrator, or you), starting the
// sound and calling onStart(seconds) at the same moment (show the bubble then). Returns false if there's nothing to
// play (no voice, no clip for this line, no sound yet): show the bubble straight away as usual. If the clip isn't
// ready within maxWait, onStart still happens (silently) and the late sound is dropped.
const pending = new Map();
const ENDS = new Map();
// is anyone but the narrator saying (or about to say) a line?
export function othersTalking(but = ['narrator']) { const now = performance.now(); for (const k of pending.keys()) if (!but.includes(k)) return true; for (const [k, e] of ENDS) if (!but.includes(k) && e > now) return true; return false; }
export const PLAYED = [];      // (the last few lines played: who, id, when. For the tests)
export function hasClip(who, text) { const c = cleanLine(text); return !!(c && has(who, lineHash(c))); }
// ONE VOICE AT A TIME: a line that's ready while someone else is talking waits in a short queue, so nobody (and no one
// person, under a different key) talks over anyone. The narrator never starts over anyone; a character who starts over
// the narrator turns it down (duckVoice). pri: 0-1 idle chatter (dropped if someone's talking), 2-3 a normal line (waits
// up to 2.5s, else shown silently), 4+ attacks and Date Night's story (waits up to 12s: not lost). A newer line from the
// same key replaces one still waiting.
// AN ATTACK CUTS IN (pri 6+: the attacker's lines while attackBy() is on, the narrator's attack card, Ronnie's reaction):
// whoever's talking is faded out (their bubble closed: onCut), idle chatter waiting is dropped, and nothing cuts it.
export const ATTACK = 6;
const Q = [], CUR = new Map(); let pumpT = null, narT = 0, atk = { key: null, until: 0 };
// (at a game's end: the queue and the lines playing hold their speakers, and so the whole game)
export function voicesReset() { Q.length = 0; CUR.clear(); pending.clear(); clearTimeout(pumpT); pumpT = null; atk = { key: null, until: 0 }; }
export function attackBy(key, secs) { atk = { key, until: performance.now() + secs * 1000 }; }
function cutIn() { const now = performance.now();
  for (const [k, c] of CUR) if (c.pri < ATTACK && voicePlaying(k)) { fadeVoice(k, 0.15); ENDS.set(k, now); c.rec.cut = now; try { c.onCut(); } catch (e) {} }
  for (const q of [...Q]) if (q.pri <= 2) { Q.splice(Q.indexOf(q), 1); pending.delete(q.key); q.onStart(0); } }
// (a character waits for the narrator only if it was already waiting when the narrator began: one who starts later turns it down)
const blocked = (q) => { const now = performance.now(); for (const [k, e] of ENDS) if (e > now && voicePlaying(k) && (q.who === 'narrator' || k !== 'narrator' || q.t0 < narT || (CUR.get(k) || {}).pri >= ATTACK)) return true; return false; };      // (CUR: a line still sounding from a game just left isn't in it: voicesReset)
function pump() {
  pumpT = null; const now = performance.now();
  Q.sort((a, b) => b.pri - a.pri || a.t0 - b.t0);
  for (const q of [...Q]) {
    const out = () => Q.splice(Q.indexOf(q), 1);
    if (pending.get(q.key) !== q.tok) out();      // (replaced by their newer line, or cancelled)
    else if (!blocked(q)) { out(); q.play(); }
    else if (now > q.t0 + (q.pri >= 4 ? 12000 : q.pri <= 1 ? 0 : 2500)) { out(); pending.delete(q.key); q.onStart(0); }      // (too late to make sense: shown silently)
  }
  if (Q.length) pumpT = setTimeout(pump, 60);
}
export function voiceLine(who, text, pos, { key = who, vol = 1, pri = 2, onStart = () => {}, onCut = () => {}, maxWait = 3000 } = {}) {      // (3s: a line's first clip has to download and decode; at 1.2s Ronnie's opening Date Night line was dropped)
  if (!who || !VOICED.has(who) || !text) return false;
  const clean = cleanLine(text); if (!clean) return false;
  const ctx = audioCtx(); if (!ctx || ctx.state !== 'running') return false;      // (no sound yet: just show it)
  const h = lineHash(clean); if (loaded && !has(who, h)) return false;      // (no clip: shown, not spoken)
  const tok = {}, t0 = performance.now(); pending.set(key, tok);
  if (atk.until > t0) { if (key === atk.key) pri = Math.max(pri, ATTACK); else if (pri <= 2) pri = 0; }      // (during an attack: the attacker cuts in, chatter waits for nobody)
  const play = (buf) => { pending.delete(key); const nar = who === 'narrator', dur = buf ? playBuffer(buf, pos, vol, key, nar ? 'narrator' : 'voices') : 0; if (buf && !nar && voicePlaying('narrator')) duckVoice('narrator', dur);      /* (the narrator never talks over anyone: turned down while they speak) */ if (buf) { if (nar) narT = performance.now(); const rec = { who, key, h, t: performance.now(), dur, pri }; ENDS.set(key, rec.t + dur * 1000); CUR.set(key, { pri, onCut, rec }); PLAYED.push(rec); if (PLAYED.length > 50) PLAYED.shift(); } onStart(dur); };
  const go = (buf) => { if (pending.get(key) !== tok) return; if (!buf) return play(null);
    if (pri >= ATTACK) cutIn(); Q.push({ who, key, tok, pri, t0, onStart, play: () => play(buf) }); clearTimeout(pumpT); pump(); };
  const timer = setTimeout(() => go(null), maxWait);
  getBuffer(who, clean).then(buf => { clearTimeout(timer); go(buf); });
  return true;
}
// (kept for old callers: nothing to get ready any more, lines are only ever played from their clips)
export function warmLine() { return Promise.resolve(); }
export const cancelLine = (key) => pending.delete(key);

// ---- DYLAN IN HIS WORKSHOP (js/dingers/talk.js; the owner, 2026-12-30): what he says there and nowhere else, so he isn't in VOICED: the rest of the game shows his lines as it always has. A clip's fetched when it's
// wanted (or just before: shopGet, and it's the same one that's waited for, not got again), never with everybody's as the game loads. One at a time, a new one fading the last out. onStart(seconds) comes as the sound starts, for the bubble; with no clip, no sound yet, somebody
// else talking, or the clip not here in 0.4 s, it's onStart(0) and that's that: it's never said late
const SHOP = 'dingers'; let shopN = 0, shopNow = null;
const shopOn = new Map(), shopClip = (h) => { const k = 'dylan/' + h; if (DEC.has(k)) return Promise.resolve(DEC.get(k)); if (!shopOn.has(k)) shopOn.set(k, fetch(clipURL('dylan', h)).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab ? decodeClip(ab) : null).then(b => b && remember(k, b)).catch(() => null).finally(() => shopOn.delete(k))); return shopOn.get(k); }, shopId = (text) => { const c = cleanLine(text), h = c && lineHash(c); return h && has('dylan', h) ? h : ''; };
export const shopGet = (text) => ready.then(() => { const h = shopId(text); return h ? shopClip(h) : null; });
export function shopHush(secs = 0.12) { shopN++; shopNow = null; if (voicePlaying(SHOP)) { fadeVoice(SHOP, secs); ENDS.set(SHOP, performance.now()); } }
// how loud he is this moment, 0 to 1, out of the clip itself (so it's right with the sound off): his mouth goes with it. Null: no clip's playing
export function shopLoud() { const q = shopNow; if (!q || !voicePlaying(SHOP)) return null; const n = Math.round(q.r * 0.04), i = Math.round((q.ctx.currentTime - q.t) * q.r) - (n >> 1); let e = 0, k = 0; for (let j = Math.max(0, i); j < i + n && j < q.d.length; j += 4) { e += q.d[j] * q.d[j]; k++; } return k ? Math.min(1, Math.sqrt(e / k) * 5) : 0; }
export function shopSay(text, onStart) {
  shopHush(); const my = shopN, ctx = audioCtx(), h = loaded && ctx && ctx.state === 'running' && !othersTalking([SHOP]) ? shopId(text) : ''; if (!h) { onStart(0); return; } let over = false; const go = (buf) => { if (over || my !== shopN) return; over = true; clearTimeout(late); const t = performance.now(), dur = buf ? playBuffer(buf, null, 0.8, SHOP, 'voices') : 0; shopNow = dur ? { ctx, d: buf.getChannelData(0), r: buf.sampleRate, t: ctx.currentTime } : null; if (dur) { ENDS.set(SHOP, t + dur * 1000); PLAYED.push({ who: 'dylan', key: SHOP, h, t, dur, pri: 2 }); if (PLAYED.length > 50) PLAYED.shift(); } onStart(dur); };
  const late = setTimeout(() => go(null), 400); shopClip(h).then(go); }

// ---- DYLAN'S SONG (dylansong.js): the recording, fetched and decoded once, played on the voice bus (the voice slider,
// ducking and positional sound apply) from `pos` (null: you). Registered like a spoken line, so the narrator and the
// characters wait for it, and the narrator is turned down if it's mid-line. key: one song per singer; fadeSong stops it
let songP = null; export const songBuf = () => songP || (songP = fetch(SONG.url).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab ? decodeClip(ab) : null).catch(() => { songP = null; return null; }));
export function playSong(pos = null, key = 'song', vol = 1) {
  const ctx = audioCtx(); if (!ctx || ctx.state !== 'running') return false;
  songBuf().then(buf => { if (!buf) return; const now = performance.now(); if (voicePlaying('narrator')) duckVoice('narrator', buf.duration);
    const dur = playBuffer(buf, pos, vol, key, 'voices'); ENDS.set(key, now + dur * 1000);
    const rec = { who: 'dylan', key, h: 'song', t: now, dur, pri: 2, song: true }; PLAYED.push(rec); if (PLAYED.length > 50) PLAYED.shift(); });
  return true;
}
export function fadeSong(key = 'song') { fadeVoice(key, 0.2); ENDS.set(key, performance.now()); }
