// AMBIENCE: each area's background sound, from recordings (assets/sfx/ambience/<clip>_a.mp3 and _b.mp3, ElevenLabs,
// see assets/sfx/CREDITS.md; the words they were made from: tools/ambience_lines.json). Very quiet, under everything.
//   - ZONES: a level says which area a spot is in (room.ambZone(x, z): the bar, the conservatory, the beer garden,
//     outside...; a place with no ambZone is one area). Each area has its own pair of recordings
//   - where you stand: your own area is full; an area you could walk into within a few metres (round walls, through
//     doorways: a short path search over a map of the level's walls) is faintly heard, BLEED at its threshold fading
//     to nothing FADE metres away. Every area's level follows its target smoothly (TAU seconds), so walking from room
//     to room crossfades and never jumps
//   - VARIATION: an area plays both its recordings at once, each from a random point, at slightly different speeds,
//     slowly and randomly crossfading between them, so no loop is ever heard repeating; each recording's own loop
//     point is crossfaded too (no click)
//   - only the areas near you are fetched, decoded and played (MAX_ZONES at once); decoded at 32 kHz (the files hold
//     nothing above 16 kHz) and at most KEEP areas kept decoded; their bytes count towards audio.js's decoded-sound cap
//   - it starts with the rest of the sound (the first tap), after the level is built: nothing waits for it
//   - through the sound mix's AMBIENCE slider; turned down while someone's talking, the LOCO tune, a cut scene
import { audioCtx, ambienceOut, voicesBusy, setExtraBytes } from './audio.js';

// which recordings an area plays (two areas may share them: Lewis's house is the quiet-house hush of the bedroom)
const CLIP = { pub: 'pub', conservatory: 'conservatory', beergarden: 'beergarden', pubcarpark: 'pubcarpark', restaurant: 'restaurant',
  lidl: 'lidl', lidlcarpark: 'lidlcarpark', lewisfront: 'lewisfront', garden: 'garden', garage: 'garage', cabin: 'garage', house: 'bedroom', bedroom: 'bedroom' };
// a place with no zones of its own is one area
const WHOLE = { restaurant: 'restaurant', bedroom: 'bedroom' };
// LEVEL: how loud an area is at full (on top of the sound mix's slider). The recordings are evened out at around
// -28 LUFS (quieter rooms lower); this sits them about 17 dB under the old synthesised beds (2.31.104: the pub's
// murmur, Lidl's radio, the restaurant's piano), very quiet, under everything
export const LEVEL = 0.022;
// the outdoor beds (birds, traffic, breeze, car parks, the garden) sit a further -10 dB down (x0.316; owner 2026-12-07: too loud, wind especially), and every bed ducks to 0.4 under any voice
const OUTDOOR_K = { beergarden: 0.316, pubcarpark: 0.316, lidlcarpark: 0.316, lewisfront: 0.316, garden: 0.316 };
const BLEED = 0.18, FADE = 3.0, TAU = 1.0, MAX_ZONES = 3, KEEP = 4, CELL = 0.25, RATE = 32000, SEAM = 1.5;

let room = null, place = null, listener = null, manual = false, timer = null, lastT = 0, own = null, map = null;
const W = {}, TGT = {}, Z = {}, CACHE = {};

export function startAmbience(r, placeId, listenerFn) {
  room = r; place = placeId; listener = listenerFn;
  if (!timer && typeof window !== 'undefined') timer = setInterval(() => { if (!manual) tick(); }, 100);
}
// a game ending (2.31.261: the menus come back on the same page): every area fades out, and the level's map of the walls goes
export function stopAmbience() { for (const k in TGT) TGT[k] = 0; for (const k in W) W[k] = 0; own = null; const c = audioCtx(); if (c) try { apply(c); } catch (e) {} room = null; place = null; listener = null; map = null; }
export const zoneAt = (x, z) => room && room.ambZone ? room.ambZone(x, z) : WHOLE[place] || null;

// ---- the map of the walls: a grid over the level, a cell is blocked when a solid thing stands across ear height
function buildMap() {
  // (the level's solid boxes, and its footprints people can't walk through: a footprint stands on the floor, y1 high)
  const cs = ((room && room.colliders) || []).concat(((room && room.blockers) || []).map(b => ({ min: { x: b.x0, y: 0, z: b.z0 }, max: { x: b.x1, y: b.y1 ?? 2, z: b.z1 } })));
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const c of cs) { x0 = Math.min(x0, c.min.x); z0 = Math.min(z0, c.min.z); x1 = Math.max(x1, c.max.x); z1 = Math.max(z1, c.max.z); }
  if (!isFinite(x0)) return { nx: 0, nz: 0 };
  x0 -= 6; z0 -= 6; x1 += 6; z1 += 6;
  const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
  if (nx * nz > 2e6) return { nx: 0, nz: 0 };
  const wall = new Uint8Array(nx * nz), zone = new Int16Array(nx * nz).fill(-2), ids = [], m = 0.35 * CELL;
  for (const c of cs) {
    if (c.min.y > 1.3 || c.max.y < 1.7) continue;      // (tables, low walls, floors, things overhead: you hear over or under them)
    const i0 = Math.max(0, Math.floor((c.min.x - x0 - m) / CELL)), i1 = Math.min(nx - 1, Math.floor((c.max.x - x0 + m) / CELL));
    const j0 = Math.max(0, Math.floor((c.min.z - z0 - m) / CELL)), j1 = Math.min(nz - 1, Math.floor((c.max.z - z0 + m) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = x0 + (i + 0.5) * CELL, cz = z0 + (j + 0.5) * CELL;      // (the middle 70% of a cell has to touch it: a doorway between two walls stays open)
      if (c.max.x > cx - m && c.min.x < cx + m && c.max.z > cz - m && c.min.z < cz + m) wall[j * nx + i] = 1;
    }
  }
  return { x0, z0, nx, nz, wall, zone, ids, dist: new Float32Array(nx * nz).fill(-1), seen: [] };
}
function cellZone(k) {
  let v = map.zone[k];
  if (v === -2) { const id = zoneAt(map.x0 + (k % map.nx + 0.5) * CELL, map.z0 + (Math.floor(k / map.nx) + 0.5) * CELL); v = id ? map.ids.indexOf(id) : -1; if (id && v < 0) { map.ids.push(id); v = map.ids.length - 1; } map.zone[k] = v; }
  return v;
}
// the walking distance (metres, round walls) from where you are to each other area within FADE
function nearby(x, z, mine = own) {
  const out = {};
  if (!map) map = buildMap();
  if (!map.nx) return out;
  const i = Math.floor((x - map.x0) / CELL), j = Math.floor((z - map.z0) / CELL);
  if (i < 0 || j < 0 || i >= map.nx || j >= map.nz) return out;
  const { nx, nz, wall, dist, seen } = map, start = j * nx + i, ownI = map.ids.indexOf(mine), maxC = Math.ceil(FADE / CELL) * 2;
  // (Dial's algorithm: a straight step costs 2, a diagonal 3; buckets by cost)
  const B = []; for (let c = 0; c <= maxC + 3; c++) B.push([]);
  dist[start] = 0; seen.push(start); B[0].push(start);
  const D8 = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
  for (let c = 0; c <= maxC; c++) for (let q = 0; q < B[c].length; q++) {
    const k = B[c][q]; if (dist[k] !== c) continue;
    const zi = cellZone(k);
    if (zi >= 0 && zi !== ownI && k !== start) { const id = map.ids[zi], d = c / 2 * CELL; if (out[id] === undefined || d < out[id]) out[id] = d; continue; }      // (into another area: no further)
    const ci = k % nx, cj = (k - ci) / nx;
    for (const [di, dj, w] of D8) {
      const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const n = nj * nx + ni; if (wall[n]) continue;
      if (w === 3 && (wall[cj * nx + ni] || wall[nj * nx + ci])) continue;      // (no cutting a wall's corner)
      const nc = c + w; if (nc > maxC) continue;
      if (dist[n] < 0 || nc < dist[n]) { if (dist[n] < 0) seen.push(n); dist[n] = nc; B[nc].push(n); }
    }
  }
  for (const k of seen) dist[k] = -1; seen.length = 0;
  return out;
}

// ---- the weights: where you are -> how loud each area is; smoothed. Returns them (the tests drive this on a fake clock)
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function step(pos, dt) {
  const here = pos ? openZone(pos) : null;
  if (here) own = here; else if (!own) own = WHOLE[place] || null;
  for (const k in TGT) TGT[k] = 0;
  if (own) { TGT[own] = 1; if (pos) { const nb = nearby(pos.x, pos.z); for (const id in nb) if (id !== own) TGT[id] = Math.max(TGT[id] || 0, BLEED * (1 - smooth(0, FADE, nb[id]))); } }
  const a = 1 - Math.exp(-Math.min(0.5, dt) / TAU);
  for (const k of new Set([...Object.keys(TGT), ...Object.keys(W)])) { const t = TGT[k] || 0, w = W[k] || 0; W[k] = Math.abs(t - w) < 1e-4 ? t : w + (t - w) * a; }
  return { ...W };
}
// the area you're in; standing in a wall (its thickness, a hedge, a ghost going through), the area of the nearest open
// spot (so the doorway's threshold, or a wall, never flips you into the room behind it)
function openZone(pos) {
  if (!map) map = buildMap();
  const z0 = zoneAt(pos.x, pos.z); if (!map.nx) return z0;
  const i = Math.floor((pos.x - map.x0) / CELL), j = Math.floor((pos.z - map.z0) / CELL);
  if (i < 0 || j < 0 || i >= map.nx || j >= map.nz || !map.wall[j * map.nx + i]) return z0;
  for (let r = 1; r <= 6; r++) { let best = -1, bd = Infinity;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= map.nx || nj >= map.nz || map.wall[nj * map.nx + ni]) continue;
      const d = di * di + dj * dj; if (d < bd) { bd = d; best = nj * map.nx + ni; } }
    if (best >= 0) { const zi = cellZone(best); return zi >= 0 ? map.ids[zi] : z0; } }
  return z0;
}

// ---- the sound
let zCtx = null;
function tick() {
  const ctx = audioCtx(), now = performance.now() / 1000, dt = lastT ? now - lastT : 0.1; lastT = now;
  if (!room || !ctx || ctx.state !== 'running' || !ambienceOut()) return;
  if (ctx !== zCtx) { if (zCtx) for (const k in Z) delete Z[k]; zCtx = ctx; for (const k in CACHE) CACHE[k].used = 0; }      // (a new sound context (audio.js rebuild): every area starts again on it)
  let pos = null; try { pos = listener && listener(); } catch (e) {}
  step(pos, dt); apply(ctx);
}
function apply(ctx) {
  const t = ctx.currentTime, want = Object.keys(W).filter(k => CLIP[k] && (W[k] > 0.003 || TGT[k] > 0)).sort((a, b) => Math.max(W[b], TGT[b] || 0) - Math.max(W[a], TGT[a] || 0)).slice(0, MAX_ZONES);
  const out = ambienceOut(), duck = voicesBusy() ? 0.4 : 1;
  for (const id of want) {
    const z = Z[id] || (Z[id] = { id, clip: CLIP[id], g: null, srcs: [], next: 0 });
    const C = CACHE[z.clip]; if (C) C.used = t;
    if (!z.g) { if (!C) load(z.clip); else if (C.bufs) play(ctx, z, C.bufs, out); }
    if (z.g) { const v = W[id] * LEVEL * (OUTDOOR_K[id] || 1) * duck; if (!(Math.abs(v - z.v) <= v * 0.01)) { z.v = v; z.g.gain.setTargetAtTime(v, t, 0.12); } vary(ctx, z, t); }      // (only when it's changed: standing still, that's never)
  }
  for (const id in Z) if (!want.includes(id) && Z[id].g) stop(ctx, Z[id]);
}
function play(ctx, z, bufs, out) {
  const t = ctx.currentTime; z.v = NaN; z.g = ctx.createGain(); z.g.gain.value = 0; z.g.connect(out); z.srcs = [];
  for (const b of bufs) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = b.loopTo; s.playbackRate.value = 0.98 + Math.random() * 0.04;
    g.gain.value = 0.7; s.connect(g); g.connect(z.g); s.start(t, Math.random() * b.loopTo); z.srcs.push({ s, g });
  }
  z.next = 0;
}
// the slow random crossfade between an area's two recordings (equal power), a new mix every 12-30s, taking ~5s to get there
function vary(ctx, z, t) {
  if (t < z.next || z.srcs.length < 2) return;
  z.next = t + 12 + Math.random() * 18; const m = 0.15 + Math.random() * 0.7;
  z.srcs[0].g.gain.setTargetAtTime(Math.cos(m * Math.PI / 2), t, 5); z.srcs[1].g.gain.setTargetAtTime(Math.sin(m * Math.PI / 2), t, 5);
}
function stop(ctx, z) {
  const g = z.g, srcs = z.srcs, t = ctx.currentTime; z.g = null; z.srcs = [];
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.25);
  for (const { s } of srcs) try { s.stop(t + 1.5); } catch (e) {}
  setTimeout(() => { try { g.disconnect(); } catch (e) {} }, 1800);
}
// fetched and decoded once (at 32 kHz), its loop point crossfaded; the areas used longest ago go past KEEP
function load(clip) {
  CACHE[clip] = { bufs: null, used: audioCtx().currentTime };
  Promise.all(['a', 'b'].map(v => fetch(`./assets/sfx/ambience/${clip}_${v}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))).then(decode)))
    .then(bufs => { if (CACHE[clip]) CACHE[clip].bufs = bufs; trim(); }).catch(() => { if (CACHE[clip]) CACHE[clip].failed = true; });
}
function decode(ab) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = audioCtx();
  const dec = OAC ? new OAC(1, 1, RATE) : ctx;
  return new Promise((res, rej) => { const p = dec.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(() => {}); }).then(seam);      // (its own promise fails too, uncaught: a clip that won't decode (out of memory on a phone) was a crash report, 2.31.224)
}
// (the tail fades into the head, in the recording itself: it loops from loopTo, where the tail starts. A copy without the
// tail was made here, and the whole first one, 2.5MB, left for the browser to clear up: 5MB more for every area you walk into)
function seam(b) {
  const sr = b.sampleRate, f = Math.min(Math.floor(SEAM * sr), Math.floor(b.length / 4)), n = b.length - f, d = b.getChannelData(0);
  for (let i = 0; i < f; i++) { const x = i / f; d[i] = d[i] * Math.sin(x * Math.PI / 2) + d[n + i] * Math.cos(x * Math.PI / 2); }
  b.loopTo = n / sr; return b;
}
function trim() {
  const keys = Object.keys(CACHE).filter(k => CACHE[k].bufs).sort((a, b) => CACHE[b].used - CACHE[a].used), playing = new Set(Object.values(Z).filter(z => z.g).map(z => z.clip));
  for (const k of keys.slice(KEEP)) if (!playing.has(k)) delete CACHE[k];
}
const bytes = () => Object.values(CACHE).reduce((n, C) => n + (C.bufs ? C.bufs.reduce((m, b) => m + b.length * 4, 0) : 0), 0);
setExtraBytes(bytes);

// (the tests: drive it by hand on a fake clock, and look inside)
export const ambience = {
  seam,
  zoneAt, step, own: () => own, weights: () => ({ ...W }), targets: () => ({ ...TGT }),
  manual(on) { manual = !!on; },
  reset() { for (const k in W) delete W[k]; for (const k in TGT) delete TGT[k]; own = null; },
  // the ambience's own level, as heard (before the sound mix's slider): RMS over ms milliseconds
  meter(ms = 4000) { const ctx = audioCtx(), o = ambienceOut(); if (!ctx || !o) return Promise.resolve(null); const a = ctx.createAnalyser(); a.fftSize = 2048; o.connect(a);
    const buf = new Float32Array(2048); let s = 0, n = 0;
    return new Promise(res => { const iv = setInterval(() => { a.getFloatTimeDomainData(buf); for (const v of buf) { s += v * v; n++; } }, 50); setTimeout(() => { clearInterval(iv); o.disconnect(a); res(Math.sqrt(s / Math.max(1, n))); }, ms); }); },
  applyNow() { const c = audioCtx(); if (c) apply(c); },
  tick, nearby: (x, z) => nearby(x, z, zoneAt(x, z)),
  debug: () => ({ own, playing: Object.values(Z).filter(z => z.g).map(z => z.id), sources: Object.values(Z).reduce((n, z) => n + z.srcs.length, 0), cached: Object.keys(CACHE).filter(k => CACHE[k].bufs), bytes: bytes(), map: map ? { nx: map.nx, nz: map.nz } : null }),
};
