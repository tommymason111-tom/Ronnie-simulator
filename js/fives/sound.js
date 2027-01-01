// KICK ABOUT's own sounds, worked out here (no recordings): the ball, the post, the net, the whistle, the crowd round the cage, a drum and
// everybody's hands.
// Each is made once per page, one a frame, before anybody's kicked anything (index.js's getting-ready list), and kept: about 700 KB
import { audioCtx, playBuffer, fxOut } from '../audio.js';
const R = 22050, { sin, exp, PI, max, min, random, tanh } = Math, T = 2 * PI;
const buf = (s, f) => { const n = Math.floor(s * R), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / R, i); return a; };
// noise through a two-pole band (a crowd's throat, a net's swish)
const band = (f0, q) => { let a = 0, b = 0; return (x, f = f0) => { const g = 2 * sin(PI * min(f, 5000) / R); a += g * b; const h = x - a - b / q; b += g * h; return b; }; };
const nz = () => random() * 2 - 1;
// a lot of people at once: a few bands of noise at vowel pitches, each wandering a little
function crowd(s, vow, env, bright = 1) { const F = vow.map(([f, q, v]) => ({ f, v, b: band(f, q), p: random() * 6 })); return buf(s, (t) => { const n = nz(); let o = 0; for (const x of F) o += x.b(n, x.f * (1 + 0.05 * sin(t * 5.1 + x.p) + 0.03 * sin(t * 11.7 + x.p * 2))) * x.v; return tanh(o * env(t) * 1.3 * bright) * 0.8; }); }
function hands(n, late) { const at = Array.from({ length: n }, () => [random() * random() * late, 0.5 + random() * 0.6]), a = band(1250, 1.5), b = band(2600, 2); return buf(0.32, (t) => { let e = 0; for (const [o, v] of at) if (t >= o) e += v * exp(-(t - o) * 130); const x = nz() * e; return tanh((a(x) * 0.9 + b(x) * 0.4) * 0.8 + nz() * exp(-t * 26) * 0.03) * 0.8; }); }
// somebody shouting: a buzz (the throat) through three bands, sliding from one vowel to the next. f0: how high the voice is
function voice(s, f0, V, W, loud) { const F = V.map((f, i) => band(f, i ? 9 : 7)); let p = 0; return buf(s, (t) => { const u = t / s, k = u < 0.35 ? 0 : min(1, (u - 0.35) / 0.4), d = f0 * (1 + 0.16 * sin(PI * min(1, u * 1.5)) - 0.22 * u * u) * (1 + 0.012 * sin(T * 27 * t)) / R; p = (p + d) % 1; const x = (p < 0.62 ? sin(PI * p / 0.62) ** 2 : 0) - 0.31 + nz() * 0.06 - (p < 0.62 && p + d >= 0.62 ? 1.4 : 0), e = min(1, t * 38) * (u < 0.55 ? 1 : exp(-(u - 0.55) * 6.5)) * min(1, (s - t) * 60); let o = 0; for (let i = 0; i < 3; i++) o += F[i](x, V[i] + (W[i] - V[i]) * k * k * (3 - 2 * k)) * (1 - i * 0.27); return tanh(o * e * loud) * 0.8; }); }
// the crowd keeping time, eight to a bar: when the drum goes, when the hands do
const BAR = { drum: [0, 4], clap: [2, 5, 6] }, STEP = 0.27;
export const MAKE = {
  kick: () => buf(0.16, (t) => tanh((sin(T * (150 * t - 260 * t * t)) * exp(-t * 32) * 1.3 + nz() * exp(-t * 190) * 0.7) * 1.4) * 0.8),
  touch: () => buf(0.08, (t) => (sin(T * 210 * t) * exp(-t * 60) + nz() * exp(-t * 320) * 0.4) * 0.5),
  thump: () => buf(0.3, (t) => tanh(sin(T * (84 * t - 60 * t * t)) * exp(-t * 14) * 1.6 + nz() * exp(-t * 60) * 0.5) * 0.8),
  // (boots and a backside along the turf)
  scrape: () => { const a = band(1500, 1.1); return buf(0.42, (t) => a(nz(), 2100 - 2600 * t) * min(1, t * 40) * exp(-t * 7) * 0.8); },
  post: () => buf(1.1, (t) => (sin(T * 523 * t) * exp(-t * 4) + sin(T * 1417 * t) * 0.6 * exp(-t * 6) + sin(T * 2291 * t) * 0.35 * exp(-t * 9) + nz() * exp(-t * 200)) * 0.42),
  board: () => buf(0.3, (t) => tanh(sin(T * 118 * t) * exp(-t * 17) + sin(T * 247 * t) * 0.5 * exp(-t * 24) + nz() * exp(-t * 70) * 0.7) * 0.7),
  fence: () => { const a = band(3400, 6); return buf(0.6, (t) => a(nz()) * exp(-t * 7) * (0.6 + 0.4 * sin(T * 31 * t)) * 0.9); },
  net: () => { const a = band(2100, 1.2); return buf(0.45, (t) => a(nz(), 2600 - 3200 * t) * exp(-t * 9) * min(1, t * 90) * 0.9); },
  whistle: () => buf(0.55, (t) => { const v = min(1, t * 60) * min(1, (0.55 - t) * 18), p = 0.55 + 0.45 * sin(T * 38 * t); return (sin(T * 2350 * t + 0.9 * sin(T * 38 * t)) + 0.5 * sin(T * 2790 * t)) * v * p * 0.42 + nz() * v * 0.03; }),
  whistle3: () => buf(1.7, (t) => { const k = t < 0.3 ? t : t < 0.4 ? -1 : t < 0.7 ? t - 0.4 : t < 0.8 ? -1 : t - 0.8, l = t < 0.8 ? 0.3 : 0.9; if (k < 0) return 0; const v = min(1, k * 60) * max(0, min(1, (l - k) * 18)), p = 0.55 + 0.45 * sin(T * 38 * t); return (sin(T * 2350 * t + 0.9 * sin(T * 38 * t)) + 0.5 * sin(T * 2790 * t)) * v * p * 0.42; }),
  drum: () => buf(0.34, (t) => tanh(sin(T * (96 * t - 70 * t * t)) * exp(-t * 11) * 1.7 + nz() * exp(-t * 120) * 0.35) * 0.75),
  // (twenty people's hands, none of them quite together)
  clap: () => hands(20, 0.055), clap2: () => hands(13, 0.07),
  cheer: () => crowd(2.8, [[640, 5, 1.1], [1080, 6, 0.8], [2450, 7, 0.35]], (t) => min(1, t * 7) * (t < 1.3 ? 1 : exp(-(t - 1.3) * 1.9))),
  groan: () => { const g = crowd(1.5, [[430, 6, 1.2], [760, 7, 0.7]], (t) => min(1, t * 9) * exp(-t * 1.9)); return g; },
  ooh: () => crowd(1.2, [[350, 8, 1.3], [820, 7, 0.55]], (t) => min(1, t * 6) * exp(-t * 2.3)),
  // ('oi!', twice over: a low voice and a higher one; and ''ere!')
  oi: () => voice(0.36, 178, [470, 820, 2500], [330, 2050, 2700], 1.5), oi2: () => voice(0.34, 262, [520, 900, 2800], [360, 2350, 3100], 1.5), ere: () => voice(0.4, 190, [540, 1750, 2550], [520, 1350, 2450], 1.7),
  // (the tannoy outside, before the match: two notes, then somebody reading the teams out with a hand over it. No words in it)
  tannoy: () => { const A = band(520, 5), C = band(1500, 6), E = []; let t0 = 0.75; while (t0 < 3.1) { const l = 0.09 + random() * 0.14; E.push([t0, l, 108 + random() * 34, 380 + random() * 420, 1100 + random() * 900]); t0 += l + (random() < 0.2 ? 0.2 : 0.035); } let p = 0, i = 0; return buf(3.5, (t) => { let o = t < 0.7 ? (sin(T * (t < 0.3 ? 660 : 528) * t) * exp(-(t < 0.3 ? t : t - 0.3) * 6) * min(1, (t < 0.3 ? t : t - 0.3) * 90)) * 0.5 : 0; while (i < E.length && t > E[i][0] + E[i][1]) i++; const e = E[i], on = e && t > e[0], u = on ? (t - e[0]) / e[1] : 0; if (e) p = (p + e[2] / R) % 1; const x = on ? (p * 2 - 1) * sin(PI * u) : 0; o += A(x, e ? e[3] : 500) * 0.9 + C(x, e ? e[4] : 1500) * 0.5; return tanh(o * 1.6) * 0.5; }); },
  // (goes round and round: the end's faded into the start)
  murmur: () => { const F = 0.6, L = 5, a = crowd(L + F, [[310, 2.4, 0.8], [620, 3, 0.5], [1250, 4, 0.18]], (t) => 0.5 + 0.12 * sin(t * 2.1) + 0.1 * sin(t * 4.7 + 1)), n = Math.floor(L * R), f = Math.floor(F * R), o = a.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = a[i] * k + a[min(n + i, a.length - 1)] * (1 - k); } return o; },
};
// (one sample that isn't a number, and the filter and limiter everything goes through give nothing but that from then on: the whole game's silent till the page is loaded again. The murmur's last one was read from
// past its end, and there was no sound in KICK ABOUT or ROCKET LEAGUE, or after either, the owner 2026-12-26: tests/matchsound.test.mjs)
export const sound = (d) => { for (let i = 0; i < d.length; i++) if (!(d[i] > -9 && d[i] < 9)) d[i] = 0; return d; };
const KEYS = Object.keys(MAKE); let B = {}, of = null;
export function makeSounds() {
  let bed = null, gain = null, level = 0, how = 0, next = 0, k = 0, gap = 0, mix = null, hits = 0;
  const hit = (q, n, when, vol) => { const b = B[n]; if (!b || b === 1) return; if (!mix) { mix = q.ctx.createGain(); mix.gain.value = 0.42; mix.connect(q.out); } const s = q.ctx.createBufferSource(); s.buffer = b; if (vol < 1) { const g = q.ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(mix); } else s.connect(mix); s.start(when); hits++; };
  return {
    left: () => KEYS.filter(k => !B[k]).length,
    // the next one made: true while there are more
    step() { const c = audioCtx(); if (!c) return false; if (of !== c) { of = c; B = {}; } const k = KEYS.find(x => !B[x]); if (!k) return false; try { const d = sound(MAKE[k]()), b = c.createBuffer(1, d.length, R); b.copyToChannel(d, 0); B[k] = b; } catch (e) { B[k] = 1; } return true; },
    play(k, pos = null, vol = 1) { const b = B[k]; if (b && b !== 1) playBuffer(b, pos, vol, null, 'fx'); },
    // the crowd's murmur under everything: 0..1
    crowd(v) { const q = fxOut(); if (!q || !B.murmur || B.murmur === 1) return; if (!bed) { if (v <= 0) return; bed = q.ctx.createBufferSource(); bed.buffer = B.murmur; bed.loop = true; gain = q.ctx.createGain(); gain.gain.value = 0; bed.connect(gain); gain.connect(q.out); bed.start(); }
      if (Math.abs(v - level) < 0.02) return; level = v; gain.gain.setTargetAtTime(v * 0.5, q.ctx.currentTime, 0.5); },
    // the crowd keeping time, a drum and everybody's hands (nobody's song). want: 0 nothing (the bar's finished first), 1 steady, 2 slow, then quicker and quicker, then again
    // (the shoot-out, NEXT GOAL WINS). Asked every frame; each one's put on the sound system's own clock a moment ahead, so a slow frame doesn't trip it up
    beat(want) {
      if (!want && !how) return; const q = fxOut(); if (!q || !B.clap2 || !B.drum) return; const now = q.ctx.currentTime;
      if (want && want !== how) { how = want; k = 0; gap = 0.95; next = max(now + 0.05, next); } else if (!want && (how === 2 || k % 8 === 0)) { how = 0; next = 0; return; } if (next < now - 0.2) next = now + 0.03;
      while (next < now + 0.14) { if (how === 1) { const i = k % 8; if (BAR.drum.includes(i)) hit(q, 'drum', next, i ? 0.7 : 1); if (BAR.clap.includes(i)) hit(q, k % 3 ? 'clap' : 'clap2', next, i === 5 ? 0.75 : 1); next += STEP; k++; if (!want && k % 8 === 0) break; }
        else { hit(q, 'drum', next, 1); hit(q, k % 2 ? 'clap' : 'clap2', next + 0.012, 1); next += gap; k++; gap = max(0.21, gap * 0.92); if (gap <= 0.21 && k > 26) { k = 0; gap = 0.95; next += 1.3; } } }
    },
    get beating() { return { how, hits, next }; },
    dispose() { how = 0; if (mix) { try { mix.disconnect(); } catch (e) {} mix = null; } if (bed) { try { bed.stop(); bed.disconnect(); gain.disconnect(); } catch (e) {} bed = gain = null; } } };
}
