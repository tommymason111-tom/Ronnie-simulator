// ROCKET LEAGUE's own sounds, worked out here (no recordings): the engine, the boost, the ball being hit, the bang when it's in the net (the net itself is 5-a-side's),
// a pad, a jump, and everybody's horn. The crowd, the whistle and the drum are 5-a-side's (js/fives/sound.js). Each is made once a page, one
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
  // the shop's (js/dingers/horns.js has all their names)
  // five trumpets on a cab roof, a low chord; a rubber bulb, squeezed and let go, twice
  lorry: () => { const F = [155.6, 196, 233.1, 311.1], n = band(1200, 1); return buf(1.25, (t) => { const on = t < 0.28 ? env(t, 0.28, 0.02, 0.05) : t > 0.36 ? env(t - 0.36, 0.86, 0.025, 0.14) : 0; if (!on) return 0; let o = n(nz()) * 0.12; for (const f of F) o += brass(f * t * (1 + 0.0006 * sin(t * 40))) * 0.5; return tanh(o * on * 1.1) * 0.85; }); },
  clown: () => { const b = band(900, 3); let p = 0; return buf(0.85, (t) => { const u = t < 0.42 ? t : t - 0.42, out = u > 0.17; p += (out ? 300 + 150 * min(1, (u - 0.17) * 9) : 255 + 30 * sin(min(1, u * 10) * PI)) / R; const x = (p % 1 < 0.28 ? 1 : -0.4) * (out ? 0.5 : 1) + nz() * 0.05; return tanh((b(x, out ? 1500 : 820) * 1.3 + x * 0.25) * (out ? env(u - 0.17, 0.11, 0.01, 0.05) : env(u, 0.17, 0.012, 0.03)) * 1.9) * 0.68; }); },
  // a cow: a voice through a mouth that opens (mm) and shuts again (oo); a duck: four quacks, each dying off
  cow: () => { const A = band(260, 5), C = band(620, 5), D = band(2300, 7); let p = 0; return buf(1.5, (t) => { const k = t / 1.5, o = min(1, max(0, (t - 0.16) * 5)); p += (118 + 46 * sin(PI * min(1, k * 1.25)) - 26 * k + 2.5 * sin(t * 37)) * (1 + 0.012 * nz()) / R; const x = (1 - (p % 1)) ** 3 * 2 - 0.5 + nz() * 0.05; return tanh((A(x, 230 + 190 * o) * 1.1 + C(x, 480 + 420 * o - 260 * k) * 0.9 * o + D(x) * 0.22 * o) * env(t, 1.5, 0.09, 0.3) * 1.5) * 0.58; }); },
  duck: () => { const A = band(1150, 5), C = band(2500, 6); let p = 0; return buf(1.0, (t) => { const i = min(3, floor(t / 0.24)), u = t - i * 0.24; p += (330 - 260 * u - i * 14) * (1 + 0.03 * nz()) / R; const x = (p % 1 < 0.22 ? 1 : -0.28) * (0.8 + 0.4 * sin(T * 62 * t)); return tanh((A(x, 1350 - 1900 * u) * 1.1 + C(x) * 0.5) * env(u, 0.17, 0.008, 0.07) * (1 - i * 0.16) * 2) * 0.85; }); },
  // steam: three pipes and a lot of breath; a foghorn you feel: two reeds a shade apart, an octave under the ferry, and the grunt as it stops
  whistle: () => { const b = band(2600, 1.2); return buf(1.25, (t) => { const u = t < 0.3 ? t : t - 0.36, L = t < 0.3 ? 0.3 : 0.86; if (u < 0) return 0; const k = 1 - 0.05 * exp(-u * 16) - 0.05 * max(0, u - L + 0.16) * 6, w = 0.004 * sin(T * 7 * t); let o = b(nz()) * (0.35 + 0.5 * exp(-u * 20)); for (const [f, v] of [[622, 0.5], [784, 0.42], [932, 0.36], [1865, 0.1]]) o += sin(T * f * k * u + f * w) * v; return tanh(o * env(u, L, 0.03, 0.12) * 1.1) * 0.75; }); },
  foghorn: () => { const A = band(300, 1.6), C = band(820, 2); return buf(2.3, (t) => { const e = t < 1.75 ? min(1, t * 5) : exp(-(t - 1.75) * 7), f = t < 1.75 ? 55 : 55 - 16 * min(1, (t - 1.75) * 6), x = saw(f * t) * 0.7 + saw(f * 1.011 * t) * 0.7 + sq(f * 2 * t) * 0.25; return tanh((x * 0.5 + A(x) * 0.9 + C(x) * 0.5 + sin(T * 110 * t) * 0.5 + nz() * 0.03) * e * 1.6) * 0.7; }); },
  // ah, oo, ga: a wheel against a tin plate, wound up, held and let run down
  ahooga: () => { const A = band(700, 2.5), C = band(1700, 3); let p = 0; return buf(1.25, (t) => { const f = t < 0.24 ? 190 + 130 * t / 0.24 : t < 0.34 ? 320 + 330 * (t - 0.24) / 0.1 : t < 0.8 ? 650 : 650 - 430 * min(1, (t - 0.8) / 0.4); p += f / R; const x = saw(p) * 0.6 + sq(p * 0.5) * 0.45, v = t < 0.24 ? 0.75 : 1; return tanh((A(x, f * 1.6) * 0.9 + C(x, f * 3.1) * 0.6 + x * 0.3) * (1 + 0.25 * sin(T * 46 * t)) * env(t, 1.25, 0.03, 0.18) * v * 1.7) * 0.66; }); },
  doorbell: () => buf(1.7, (t) => { let o = 0; for (const [at, f] of [[0, 659.3], [0.48, 523.3]]) { const u = t - at; if (u < 0) continue; o += sin(T * f * u) * exp(-u * 3.2) * 0.62 + sin(T * f * 2.01 * u) * exp(-u * 5) * 0.2 + sin(T * f * 3.94 * u) * exp(-u * 9) * 0.22 + nz() * exp(-u * 260) * 0.35; } return o * 0.8 * min(1, (1.7 - t) * 12); }),
  // somebody humming through paper (our own tune); and a burger van's: a tannoy's bing bong, sizzling on the hotplate behind it
  kazoo: () => { const N = [[0, 0.13, 392], [0.15, 0.13, 392], [0.3, 0.13, 494], [0.45, 0.2, 440], [0.68, 0.13, 587], [0.83, 0.42, 494]], A = band(1000, 2), C = band(2800, 3); let p = 0; return buf(1.3, (t) => { const q = N.find(k => t >= k[0] && t < k[0] + k[1]); if (!q) return 0; const u = t - q[0]; p += q[2] * 0.5 * (1 - 0.09 * exp(-u * 30) + 0.012 * sin(T * 6.5 * t)) / R; const x = tanh(sin(T * p) * 2.4 + saw(p * 2) * 0.9) + (p % 1 < 0.5 ? nz() * 0.28 : 0); return tanh((A(x) * 0.9 + C(x) * 0.55 + x * 0.2) * env(u, q[1], 0.015, 0.03) * 1.5) * 0.62; }); },
  burgervan: () => { const s = band(4200, 1.6), g = horn(1.7, [[0, 0.22, 784], [0.2, 0.22, 659], [0.4, 0.22, 587], [0.6, 0.3, 880], [0.92, 0.6, 784]], (p, u) => bell(p, u * 0.45) + sq(p) * 0.16 * exp(-u * 5), 0.75); let c = 0; return buf(1.7, (t, i) => { if (random() < 0.004) c = 1; c *= 0.994; return tanh(g[i] * 1.05 + s(nz()) * (0.09 + c * 0.3) * env(t, 1.7, 0.2, 0.4)) * 0.85; }); },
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
  const run = () => { const q = fxOut(); if (E || !q || !B.slide || B.engine === 1) return; E = { q }; for (const k of ['engine', 'burn', 'slide']) { if (B[k] === 1) continue; const s = q.ctx.createBufferSource(), g = q.ctx.createGain(); s.buffer = B[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(q.out); s.start(); E[k] = { s, g, v: 0, r: 1 }; } };
  const turn = (k, v, r) => { const e = E && E[k]; if (!e) return; const t = E.q.ctx.currentTime; if (abs(v - e.v) > 0.01) { e.v = v; e.g.gain.setTargetAtTime(v, t, 0.05); } if (abs(r - e.r) > 0.01) { e.r = r; e.s.playbackRate.setTargetAtTime(r, t, 0.06); } };
  return {
    // the horns of whoever's in it, and everything else: one made a call, true while there are more
    horns(l) { want = [...new Set(l)].filter(h => HORNS[h]); },
    step() { for (const k in MAKE) if (make(k, MAKE[k])) return true; for (const h of want) if (make('h_' + h, HORNS[h])) return true; return C.step(); },
    play(k, pos = null, vol = 1) { const b = B[k]; if (b && b !== 1) playBuffer(b, pos, vol, null, 'fx'); else if (!MAKE[k]) C.play(k, pos, vol); },
    horn(h, pos, vol = 0.8) { const b = B['h_' + h]; if (b && b !== 1) playBuffer(b, pos, vol, null, 'fx'); },
    // v: how quick it's going (0..1), gas: 0..1, burn, slip: 0..1, on: anything to hear
    car(on, v = 0, gas = 0, burn = false, slip = 0) { if (!E) { if (!on) return; run(); } turn('engine', on ? 0.16 + 0.12 * gas : 0, 0.62 + v * 1.5 + gas * 0.12); turn('burn', on && burn ? 0.5 : 0, 0.9 + v * 0.35); turn('slide', on ? slip * 0.3 : 0, 0.9 + v * 0.3); },
    crowd: (v) => C.crowd(v), beat: (v) => C.beat(v),
    dispose() { if (E) for (const k of ['engine', 'burn', 'slide']) if (E[k]) try { E[k].s.stop(); E[k].s.disconnect(); E[k].g.disconnect(); } catch (e) {} E = null; C.dispose(); } };
}
