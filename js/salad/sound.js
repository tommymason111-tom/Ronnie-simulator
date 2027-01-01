// ROCKET LEAGUE's own sounds, worked out here (no recordings): the engine, the boost, the ball being hit, the bang when it's in the net (the net itself is Kick About's),
// a pad, a jump, and everybody's horn. The crowd, the whistle and the drum are Kick About's (js/fives/sound.js). Each is made once a page, one
// a frame, before anybody's driven anywhere (index.js's getting ready), and kept
import { audioCtx, playBuffer, fxOut } from '../audio.js';
import { makeSounds as crowdSounds, sound } from '../fives/sound.js';
const R = 22050, { sin, exp, PI, max, min, random, tanh, abs, floor } = Math, T = 2 * PI, nz = () => random() * 2 - 1;
const buf = (s, f) => { const n = floor(s * R), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / R, i); return a; };
const band = (f0, q) => { let a = 0, b = 0; return (x, f = f0) => { const g = 2 * sin(PI * min(f, 5000) / R); a += g * b; const h = x - a - b / q; b += g * h; return b; }; };
// (goes round and round: the end's faded into the start)
const loop = (a, L, F) => { const n = floor(L * R), f = floor(F * R), o = a.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = a[i] * k + a[n + i] * (1 - k); } return o; };
const saw = (p) => 2 * (p % 1) - 1, sq = (p) => (p % 1 < 0.5 ? 1 : -1), env = (t, L, a = 0.01, r = 0.05) => min(1, t / a) * max(0, min(1, (L - t) / r));
// a horn's notes: [when, how long, pitch], played by a wave
const horn = (L, notes, w, vol = 0.4) => buf(L, (t) => { let o = 0; for (const [at, len, f, f2] of notes) if (t >= at && t < at + len) { const u = t - at; o += w((f + ((f2 || f) - f) * u / len) * u, u) * env(u, len); } return tanh(o * vol); });
const reed = (p) => saw(p) * 0.5 + sq(p * 1.002) * 0.3, brass = (p) => tanh(saw(p) * 1.8 + sin(T * p) * 0.6) * 0.7, bell = (p, u) => sin(T * p) * exp(-u * 7) + sin(T * p * 2.76) * 0.5 * exp(-u * 11);
export const HORNS = {
  jingle: () => horn(1.15, [[0, 0.16, 784], [0.17, 0.16, 988], [0.34, 0.16, 1175], [0.51, 0.3, 1568], [0.82, 0.3, 1175]], (p, u) => bell(p, u * 0.6)),
  parp: () => horn(0.5, [[0, 0.16, 233], [0.2, 0.28, 208]], reed), toot: () => horn(0.5, [[0, 0.14, 523], [0.2, 0.26, 523]], (p) => reed(p) * 0.8 + sin(T * p * 1.26) * 0.3),
  airhorn: () => horn(1.1, [[0, 0.14, 466], [0.18, 0.14, 466], [0.36, 0.7, 466, 440]], (p) => brass(p) + brass(p * 1.19) * 0.7), smooch: () => { const b = band(1800, 5); return buf(0.45, (t) => (t < 0.3 ? b(nz(), 1500 + t * 5200) * min(1, t * 5) * 0.8 : nz() * exp(-(t - 0.3) * 160) * 1.1)); },
  burp: () => { const F = [band(420, 6), band(900, 6)]; let p = 0; return buf(0.75, (t) => { p += (74 + 22 * sin(t * 31) - 30 * t) / R; const x = (p % 1 < 0.35 ? 1 : -0.3) * (0.7 + 0.5 * random()); return tanh((F[0](x) * 1.1 + F[1](x) * 0.6) * env(t, 0.75, 0.03, 0.2) * 1.5) * 0.8; }); },
  reverse: () => horn(1.05, [[0, 0.24, 1250], [0.4, 0.24, 1250], [0.8, 0.24, 1250]], (p) => sin(T * p) * 0.9), ping: () => horn(0.6, [[0, 0.5, 1318], [0.09, 0.5, 1760]], bell),
  riff: () => horn(1.0, [[0, 0.16, 110], [0.18, 0.1, 110], [0.3, 0.16, 131], [0.48, 0.16, 147], [0.66, 0.32, 110]], (p) => tanh((saw(p) + saw(p * 1.5) * 0.8) * 4) * 0.7), fiddle: () => horn(0.95, [[0, 0.11, 587], [0.12, 0.11, 740], [0.24, 0.11, 880], [0.36, 0.11, 740], [0.48, 0.11, 587], [0.6, 0.32, 880]], (p, u) => saw(p + 0.012 * sin(T * 6 * u)) * 0.6),
  psst: () => { const b = band(4200, 1.5); return buf(0.7, (t) => (t < 0.04 ? nz() * 0.8 : b(nz()) * exp(-(t - 0.04) * 5) * 0.9)); }, ship: () => horn(1.3, [[0, 1.3, 98]], (p, u) => (brass(p) + brass(p * 1.5) * 0.6) * min(1, u * 6)),
  boost: () => { const b = band(900, 2); return buf(0.8, (t) => tanh(b(nz(), 700 + 2600 * min(1, t * 2.4)) * env(t, 0.55, 0.12, 0.02) * 1.4 + (t > 0.55 ? nz() * exp(-(t - 0.55) * 26) * 1.3 : 0)) * 0.8); }, bell: () => horn(0.7, [[0, 0.35, 2093], [0.16, 0.5, 2093]], bell),
  snip: () => { const b = band(4300, 7); return buf(0.45, (t) => { const k = t % 0.15; return b(nz()) * exp(-k * 60) * 1.3 + (k > 0.05 ? nz() * exp(-(k - 0.05) * 240) * 0.7 : 0); }); }, squelch: () => { const b = band(500, 4); return buf(0.5, (t) => tanh(b(nz(), 300 + 900 * abs(sin(t * 19))) * env(t, 0.5, 0.02, 0.15) * 2) * 0.8); },
};
export const MAKE = {
  engine: () => { let p = 0; return loop(buf(0.82, (t) => { p += 62 / R; const w = 1 + 0.03 * sin(T * 5 * t); return tanh((saw(p * w) * 0.5 + saw(p * 2.01) * 0.28 + sin(T * p * 0.5) * 0.6 + nz() * 0.09) * 1.1) * 0.5; }), 0.7, 0.12); },
  burn: () => { const a = band(700, 0.9), b = band(2400, 1.2); return loop(buf(1.3, (t) => { const n = nz(); return tanh((a(n, 640 + 120 * sin(t * 23)) * 1.1 + b(n) * 0.4) * 1.2) * 0.6; }), 1.1, 0.2); },
  slide: () => { const a = band(1700, 5); return loop(buf(0.9, () => a(nz()) * 0.8), 0.7, 0.2); },
  jump: () => buf(0.2, (t) => (sin(T * (170 * t + 620 * t * t)) * 0.7 + nz() * exp(-t * 60) * 0.5) * env(t, 0.2, 0.004, 0.12)), flip: () => { const a = band(900, 1.3); return buf(0.4, (t) => a(nz(), 500 + 2600 * sin(PI * t / 0.4)) * sin(PI * t / 0.4) * 1.1); }, land: () => buf(0.22, (t) => tanh(sin(T * (72 * t - 60 * t * t)) * exp(-t * 20) * 1.5 + nz() * exp(-t * 70) * 0.4) * 0.6),
  // the ball: a thump off the leather, the air in it ringing; a real wallop; a bounce
  hit: () => { const a = band(1900, 1.1); return buf(0.24, (t) => tanh((sin(T * (188 * t - 300 * t * t)) * exp(-t * 25) * 1.25 + sin(T * 408 * t) * exp(-t * 46) * 0.42 + a(nz()) * exp(-t * 105) * 1.1) * 1.3) * 0.8); },
  smack: () => { const a = band(2300, 0.9); return buf(0.46, (t) => tanh((sin(T * (152 * t - 165 * t * t)) * exp(-t * 12) * 1.75 + sin(T * 336 * t) * exp(-t * 34) * 0.55 + a(nz(), 2600 * exp(-t * 9) + 300) * exp(-t * 58) * 1.9 + nz() * exp(-t * 270)) * 1.25) * 0.88); },
  bounce: () => { const a = band(1300, 1); return buf(0.28, (t) => tanh((sin(T * (132 * t - 175 * t * t)) * exp(-t * 21) * 1.25 + sin(T * 372 * t) * exp(-t * 52) * 0.3 + a(nz()) * exp(-t * 130) * 0.5) * 1.2) * 0.62); },
  // a goal: a boom that goes through the floor, with a crack on the front of it
  boom: () => { const a = band(380, 0.9), b = band(1700, 1.2); return buf(1.7, (t) => tanh(sin(T * (66 * t - 17 * t * t)) * exp(-t * 2.9) * 2.1 + a(nz(), 1500 * exp(-t * 5) + 130) * exp(-t * 3.6) * 1.3 + b(nz(), 1900 * exp(-t * 7) + 300) * exp(-t * 15) * 0.7 + nz() * exp(-t * 95) * 0.8) * 0.9); },
  // somebody written off: the bang, the fire, then the bits of it coming down
  wreck: () => { const a = band(320, 0.8), b = band(2300, 3), c = band(5200, 9), L = [0.42, 0.58, 0.71, 0.9, 1.04, 1.27, 1.6], tin = (t) => { let v = 0; for (let i = 0; i < L.length; i++) if (t > L[i]) v += exp(-(t - L[i]) * (16 + i * 5)) * (1 - i * 0.09); return v; }; return buf(2.3, (t) => { const n = nz(), k = tin(t); return tanh(sin(T * (66 * t - 19 * t * t * (t < 1.2 ? 1 : 0))) * exp(-t * 3.4) * 2.3 + a(n, 1700 * exp(-t * 3.5) + 170) * exp(-t * 1.9) * 2.2 + n * exp(-t * 38) * 1.3 + (b(n) * 0.8 + c(n) * 0.7 + sin(T * 1870 * t) * 0.10 + sin(T * 2790 * t) * 0.07) * k) * 0.92; }); },
  pad: () => buf(0.16, (t) => (sin(T * (880 * t + 1500 * t * t)) * 0.5 + nz() * exp(-t * 90) * 0.4) * env(t, 0.16, 0.003, 0.1)), can: () => { const b = band(4000, 1.5); return buf(0.7, (t) => (t < 0.03 ? nz() * 0.7 : 0) + b(nz()) * exp(-t * 9) * 0.6 + sin(T * (330 * t + 300 * t * t)) * env(t, 0.5, 0.05, 0.3) * 0.35); },
  bump: () => buf(0.3, (t) => tanh((sin(T * 143 * t) * 0.7 + sin(T * 311 * t) * 0.4 + nz() * 0.7) * exp(-t * 19) * 1.6) * 0.7), beep: () => buf(0.16, (t) => sin(T * 660 * t) * env(t, 0.16, 0.005, 0.08) * 0.5), go: () => buf(0.5, (t) => (sin(T * 1320 * t) + sin(T * 1980 * t) * 0.3) * env(t, 0.5, 0.005, 0.35) * 0.42),
};
let B = {}, of = null;
export function makeSounds() {
  const C = crowdSounds(); let want = [], E = null;
  const make = (k, f) => { const c = audioCtx(); if (!c) return false; if (of !== c) { of = c; B = {}; } if (B[k]) return false; try { const d = sound(f()), b = c.createBuffer(1, d.length, R); b.copyToChannel(d, 0); B[k] = b; } catch (e) { B[k] = 1; } return true; };
  // your own car: three sounds that never stop, turned up and down (engine, boost, tyres)
  // four gears: it climbs through each and drops back into the next. (Changing down later than up, so it never hunts between two.) Foot down, it's brighter; off it, it's muffled
  const UP = [0.19, 0.4, 0.66], LOW = [0, 0.13, 0.31, 0.55], HIGH = [0.19, 0.4, 0.66, 1.05]; let gear = 0; const revs = (v, gas) => { while (gear < 3 && v > UP[gear]) gear++; while (gear > 0 && v < UP[gear - 1] - 0.05) gear--; const k = max(0, min(1, (v - LOW[gear]) / (HIGH[gear] - LOW[gear]))); return gear ? 0.95 + gear * 0.06 + k * (0.72 - gear * 0.03) + gas * 0.05 : 0.6 + k * 0.85 + gas * 0.1; };
  const run = () => { const q = fxOut(); if (E || !q || !B.slide || B.engine === 1) return; E = { q }; for (const k of ['engine', 'burn', 'slide']) { if (B[k] === 1) continue; const s = q.ctx.createBufferSource(), g = q.ctx.createGain(); s.buffer = B[k]; s.loop = true; g.gain.value = 0; if (k === 'engine' && q.ctx.createBiquadFilter) { const f = E.f = q.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 0.8; s.connect(f); f.connect(g); } else s.connect(g); g.connect(q.out); s.start(); E[k] = { s, g, v: 0, r: 1 }; } };
  const turn = (k, v, r) => { const e = E && E[k]; if (!e) return; const t = E.q.ctx.currentTime; if (abs(v - e.v) > 0.01) { e.v = v; e.g.gain.setTargetAtTime(v, t, 0.05); } if (abs(r - e.r) > 0.01) { e.r = r; e.s.playbackRate.setTargetAtTime(r, t, 0.06); } };
  return {
    // the horns of whoever's in it, and everything else: one made a call, true while there are more
    horns(l) { want = [...new Set(l)].filter(h => HORNS[h]); },
    step() { for (const k in MAKE) if (make(k, MAKE[k])) return true; for (const h of want) if (make('h_' + h, HORNS[h])) return true; return C.step(); },
    play(k, pos = null, vol = 1) { const b = B[k]; if (b && b !== 1) playBuffer(b, pos, vol, null, 'fx'); else if (!MAKE[k]) C.play(k, pos, vol); },
    horn(h, pos, vol = 0.8) { const b = B['h_' + h]; if (b && b !== 1) playBuffer(b, pos, vol, null, 'fx'); },
    // v: how quick it's going (0..1), gas: 0..1, burn, slip: 0..1, on: anything to hear
    car(on, v = 0, gas = 0, burn = false, slip = 0) { if (!E) { if (!on) return; run(); } { const r = revs(v, gas); turn('engine', on ? 0.15 + 0.14 * gas : 0, r); if (E.f) { const f = 480 + 1900 * gas + 900 * v + 500 * r; if (Math.abs(f - (E.fv || 0)) > 40) { E.fv = f; E.f.frequency.setTargetAtTime(f, E.q.ctx.currentTime, 0.07); } } } turn('burn', on && burn ? 0.5 : 0, 0.9 + v * 0.35); turn('slide', on ? slip * 0.3 : 0, 0.9 + v * 0.3); },
    crowd: (v) => C.crowd(v), beat: (v) => C.beat(v),
    dispose() { if (E) for (const k of ['engine', 'burn', 'slide']) if (E[k]) try { E[k].s.stop(); E[k].s.disconnect(); E[k].g.disconnect(); } catch (e) {} E = null; C.dispose(); } };
}
