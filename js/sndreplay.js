// SEARCH & DESTROY: THE KILL THAT WON THE ROUND, AGAIN (the owner's pick: "Everyone watches the kill that won the round.").
// A round decided by a kill plays that kill back to everybody before the round's end screen: from over the shoulder of
// whoever did it, slowed right down as it lands, their name and their gun on it, KILL TO WIN THE ROUND. THE BOMB going off,
// or a defuse, is shown instead when that's what decided it. The clock running out: nothing to show, straight to the screen.
//   - Every phone plays its own copy, from what it already knew: where everybody was drawn, which way they looked, what was
//     in their hands, the shots, the blasts, the hits, who went down. A small ring of the last few seconds (numbers in arrays
//     made with the match, ~70KB, used over and over); nothing's sent for it. A phone that hasn't seen enough of it (just
//     arrived, its line down) goes straight to the round's end screen.
//   - Its time comes out of the round's own pause (SD.END_T): a beat, the film (3 to 4 seconds), then the screen for what's
//     left. A tap skips it, for you. The next round never waits: the round starting stops it dead.
//   - The bodies are the real ones, borrowed for the film (av.film, as impeject.js does) and given back after, the dead lying
//     where they were. On your own (or as Ronnie) you've no body of your own in the match: one's made in the first shop, once
//     the bots have theirs, and kept out of sight till it's wanted.
//   - The camera: a handful of spots behind whoever did it (either shoulder, nearer, higher), each tried against the walls all
//     the way through the kill beforehand, and the best one used; every frame it's pulled in if there's something solid
//     behind it. A kill they never saw land (a grenade round a corner) is filmed from beside whoever it got.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { GUN, GUNS, FREE_GUN, TEAMS, SDW, drawGunArt, gunArtHere } from './sndkit.js';
import { ART_W, ART_H } from './gunsahead.js';
import { svg } from './menuart.js';

export const FILM = { BEAT: 0.9, PRE: 1.5, POST: 0.95, SLOW: 0.3, SLOW_A: 0.24, SLOW_B: 0.2, MAX: 4, LEAST: 0.6 };
const HZ = 20, SECS = 4.5, N = Math.ceil(HZ * SECS), PEOPLE = 24, W = 7, MAX_EV = 400;
const HERE = 1, CROUCH = 2, SPRINT = 4, DEFUSE = 8, PLANT = 16;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const turn = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const _pin = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _up = new THREE.Vector3(0, 1, 0), _ray = new THREE.Ray();

export const FILM_CSS = `
#sd-film { position: fixed; inset: 0; z-index: 70; display: none; font-family: var(--g-hd); color: #fff; touch-action: none; cursor: pointer; --c: #f0b440; }
#sd-film.on { display: block; } #sd-film::before { content: ''; position: absolute; inset: 0; background: #060a22; opacity: 0; pointer-events: none; animation: sdfilmo .42s linear; } @keyframes sdfilmo { 0%, 55% { opacity: 1; } 100% { opacity: 0; } } body.paused #sd-film { display: none; }
#sd-film .t, #sd-film .b { position: absolute; left: 0; right: 0; background: linear-gradient(180deg, #060a22, #0d1430); display: flex; align-items: center; justify-content: center; box-sizing: border-box; }
#sd-film .t { top: 0; height: calc(14vh + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 12px 0; border-bottom: 4px solid var(--c); animation: sdfilmt .22s ease-out; }
#sd-film .b { bottom: 0; height: calc(16vh + env(safe-area-inset-bottom)); padding: 0 max(12px, env(safe-area-inset-right)) env(safe-area-inset-bottom) max(12px, env(safe-area-inset-left)); border-top: 4px solid var(--c); gap: 12px; animation: sdfilmb .22s ease-out; }
@keyframes sdfilmt { from { transform: translateY(-100%); } } @keyframes sdfilmb { from { transform: translateY(100%); } }
#sd-film h1 { margin: 0; font-size: clamp(17px, min(6vw, 5.4vh), 46px); line-height: 1.05; text-align: center; color: #f0b440; text-shadow: 0 3px 0 rgba(0,0,0,.55); white-space: nowrap; } #sd-film .t small { position: absolute; left: 0; right: 0; bottom: 5px; text-align: center; font: 800 10px var(--g-tx); letter-spacing: .18em; color: #c3cad6; } @media (max-height: 520px) { #sd-film .t small { display: none; } }
#sd-film img { width: min(11vh, 74px); height: min(11vh, 74px); border-radius: 50%; border: 3px solid var(--c); object-fit: cover; background: #222; flex: none; }
#sd-film .w { min-width: 0; flex: 0 0 auto; max-width: 62%; } #sd-film .w b { display: block; font-size: clamp(15px, 2.6vh, 28px); line-height: 1.15; color: var(--c); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sd-film .w span { display: block; font-family: var(--g-tx); font-weight: 800; font-size: clamp(11px, 1.7vh, 17px); color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#sd-film canvas { height: min(11vh, 68px); width: auto; max-width: 34vw; object-fit: contain; flex: 0 1 auto; min-width: 0; background: radial-gradient(closest-side, rgba(255,243,214,.34), rgba(255,243,214,0)); } #sd-film canvas[hidden] { display: none; }
#sd-film .sk { position: absolute; right: max(10px, env(safe-area-inset-right)); bottom: calc(5px + env(safe-area-inset-bottom)); font: 800 11px var(--g-tx); letter-spacing: .1em; color: #c3cad6; }
@media (max-aspect-ratio: 1/1) { #sd-film .b { padding-bottom: calc(16px + env(safe-area-inset-bottom)); } } @media (max-width: 380px) { #sd-film .b { gap: 8px; } #sd-film img { width: 9vh; height: 9vh; } #sd-film canvas { max-width: 26vw; } }
#sd-film .bar { position: absolute; left: 0; top: -4px; height: 4px; width: 100%; background: #fff; transform-origin: 0 50%; transform: scaleX(0); }
body.sd-film :is(#touch, #sd-top, #sd-ui, #sd-feed, #sd-left, #sd-hp, #sd-count, #sd-marks, #sd-pop, #sd-prog, #sd-dir, #sd-vig, #sd-dead, #sd-cross, #sd-hm, #sd-dn, #sd-scope, #sd-adot, #sd-board, #sd-tint, #mm-mini, #mp-chip, #roster-pop, #chat-log, #vc-list, .hud-top, #menu-btn, #banner, .banner) { visibility: hidden !important; }
`;

// A LITTLE RIM OF LIGHT on the two it's about: dark clothes on the pub's dark carpet were nearly nothing. A second, see-through
// drawing of the body (its own shape and bones, nothing of the body itself touched), lit only round its edges, most from above.
// Only in the film. Its shader's built with the level's: a stand-in of each kind, hidden in the mode's own group (shaderwarm.js)
const rimMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, lights: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uC: { value: new THREE.Color(0xc4d6ff) }, uK: { value: 0.3 } },
  vertexShader: `#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vN, vE; varying float vUp;
void main() {
  #include <beginnormal_vertex>
  #include <morphinstance_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN = transformedNormal; vE = -mvPosition.xyz; vUp = dot(normalize(transformedNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
}`,
  fragmentShader: `varying vec3 vN, vE; varying float vUp; uniform vec3 uC; uniform float uK;
void main() { float e = 1.0 - clamp(dot(normalize(vN), normalize(vE)), 0.0, 1.0); gl_FragColor = vec4(uC * uK * (0.012 + e * e * e * e * (0.45 + 0.55 * clamp(vUp * 0.5 + 0.5, 0.0, 1.0))), 1.0);
  #include <colorspace_fragment>
}` });
function rimStand(mat, morph) { const g = new THREE.PlaneGeometry(0.01, 0.01), n = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((v, i) => i % 4 ? 0 : 1), 4)); if (morph) g.morphAttributes.position = [g.attributes.position.clone()];
  const b = new THREE.Bone(), m = new THREE.SkinnedMesh(g, mat); m.add(b); m.bind(new THREE.Skeleton([b])); m.visible = false; m.frustumCulled = false; m.name = 'sd film rim'; return m; }

export class SndReplay {
  constructor(s) {
    this.s = s; this.P = new Float32Array(N * PEOPLE * W); this.T = new Float64Array(N).fill(-1); this.n = 0; this.recT = 0; this.slot = new Map(); this.ev = [];
    this.on = null; this.cued = null; this.cam = null; this.k = 1; this.shown = 0;
    const st = document.createElement('style'); st.id = 'sd-film-style'; st.textContent = FILM_CSS; document.head.appendChild(st); this.style = st;
    const el = document.createElement('div'); el.id = 'sd-film'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Skip the replay');
    el.innerHTML = `<div class="t"><h1></h1><small>REPLAY</small></div><div class="b"><i class="bar"></i><img alt=""><div class="w"><b></b><span></span></div><canvas width="${ART_W}" height="${ART_H}" hidden></canvas><div class="sk">TAP TO SKIP</div></div>`;
    document.body.appendChild(el); this.el = el;
    if (s.grp) { this.rim = rimMat(); this.rimSt = [rimStand(this.rim, false), rimStand(this.rim, true)]; for (const m of this.rimSt) s.grp.add(m); }
    // (a finger still down on FIRE as the round ended isn't a skip: only a press that starts while it's on, once it's been on a moment)
    this.onTap = (e) => { if (!this.on) return; e.stopPropagation(); e.preventDefault(); if (this.on.real > 0.35) this.skip(); };
    this.onKey = (e) => { if (!this.on || e.repeat || !['Space', 'Enter', 'Escape'].includes(e.code)) return; e.stopPropagation(); e.preventDefault(); if (this.on.real > 0.35) this.skip(); };
    window.addEventListener('pointerdown', this.onTap, true); window.addEventListener('keydown', this.onKey, true);
    el.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
  }
  busy() { return !!(this.on || this.cued); }
  // ------------------------------------------------------------------ what's kept (the last few seconds, over and over)
  slotOf(id) { let i = this.slot.get(id); if (i == null) { if (this.slot.size >= PEOPLE) return -1; const used = new Set(this.slot.values()); i = 0; while (used.has(i)) i++; this.slot.set(id, i); for (let k = 0; k < N; k++) this.P[(k * PEOPLE + i) * W + 5] = 0; } return i; }
  reset() { this.T.fill(-1); this.n = 0; this.recT = 0; this.ev.length = 0; for (const id of [...this.slot.keys()]) if (!this.s.F.has(id)) this.slot.delete(id); }
  note(e) { if (this.on || this.s.phase !== 'live') return; e.t = this.s.clock; this.ev.push(e); if (this.ev.length > MAX_EV) this.ev.splice(0, 60); }
  sample() {
    const s = this.s, k = this.n++ % N, P = this.P; this.T[k] = s.clock;
    for (const [, i] of this.slot) P[(k * PEOPLE + i) * W + 5] = 0;
    for (const [id, f] of s.F) { const i = this.slotOf(id); if (i < 0 || !f.alive) continue; const h = s.headOf(id, _v); if (!h) continue; const o = (k * PEOPLE + i) * W; let yaw, pitch, fl = HERE;
      if (id === s.me) { s.g.camera.getWorldQuaternion(_q); _e.setFromQuaternion(_q, 'YXZ'); yaw = _e.y; pitch = _e.x; if (s.my.crouch) fl |= CROUCH; if (s.g.player.sprint) fl |= SPRINT; const a = s.my.act && s.my.act.k; if (a === 'defuse') fl |= DEFUSE; else if (a === 'plant') fl |= PLANT; }
      else { const av = s.avatar(id), q = !f.bot && av && av.lookQ && !av.first ? _q.copy(av.lookQ) : s.lookOf(id); if (!q) continue; _e.setFromQuaternion(q, 'YXZ'); yaw = _e.y; pitch = _e.x; if (f.cr) fl |= CROUCH; if (f.sp) fl |= SPRINT; if (f.acting === 'defuse') fl |= DEFUSE; else if (f.acting === 'plant') fl |= PLANT; }
      P[o] = h.x; P[o + 1] = h.y; P[o + 2] = h.z; P[o + 3] = yaw; P[o + 4] = pitch; P[o + 5] = fl; P[o + 6] = (GUN[f.gun] || GUN[FREE_GUN]).i; }
  }
  // the two samples either side of a moment, and how far between them; null before what's kept starts
  span(t) { const n = this.n, lo = Math.max(0, n - N); if (n - lo < 2 || t < this.T[lo % N]) return null; let i = n - 1; while (i > lo && this.T[i % N] > t) i--; const j = Math.min(n - 1, i + 1), a = this.T[i % N], b = this.T[j % N]; return [i % N, j % N, b > a ? clamp((t - a) / (b - a), 0, 1) : 0]; }
  // where somebody was then: { x, y, z, yaw, pitch, fl, g } (null: not there, or down)
  at(id, t, out = {}) {
    const i = this.slot.get(id), q = i == null ? null : this.span(t); if (!q) return null; const P = this.P; let a = (q[0] * PEOPLE + i) * W, b = (q[1] * PEOPLE + i) * W; if (!(P[a + 5] & HERE)) return null; if (!(P[b + 5] & HERE)) b = a;
    const k = Math.hypot(P[b] - P[a], P[b + 2] - P[a + 2]) > 2 ? 0 : q[2]; out.x = P[a] + (P[b] - P[a]) * k; out.y = P[a + 1] + (P[b + 1] - P[a + 1]) * k; out.z = P[a + 2] + (P[b + 2] - P[a + 2]) * k;
    out.yaw = P[a + 3] + turn(P[a + 3], P[b + 3]) * k; out.pitch = P[a + 4] + (P[b + 4] - P[a + 4]) * k; out.fl = P[a + 5]; out.g = P[a + 6]; return out;
  }
  // ------------------------------------------------------------------ the round's over: is there anything to show?
  // (the kill that finished the other side off, heard with the round's end; true: it's on its way, the end screen after it)
  cue(win, why, last) {
    this.stop(); const s = this.s, g = s.g, now = s.clock; if (g.renderer.xr.isPresenting || !g.player.flatMode || !s.mine() || why === 'time') return false;
    let e = null; for (let i = this.ev.length - 1; i >= 0 && now - this.ev[i].t < 0.7; i--) { const q = this.ev[i];
      if (why === 'wiped') { if (q.k !== 'fall' || s.teamOf(q.v) === win) continue; const K = s.F.get(q.by); if (K && q.by !== q.v && K.team === win && q.w !== 'left') e = q; break; }      // (the last of them to go: gone by leaving, there's no kill to show)
      else if (q.k === why) { e = q; break; } }
    if (!e) return false; const F = { e, kind: why, last: !!last, tk: e.t, t0: e.t - FILM.PRE, t1: e.t + FILM.POST, win };
    { const lo = this.T[Math.max(0, this.n - N) % N]; F.t0 = Math.max(F.t0, lo + 0.02); if (this.n < 2 || F.tk - F.t0 < FILM.LEAST) return false; }
    if (![e.v, why === 'boom' ? null : e.by].every(id => id == null || this.drawn(id))) return false;      // (one of them has no body on this phone yet)
    if (why === 'wiped' && !this.at(e.v, F.t0)) { let t = F.t0; while (t < F.tk && !this.at(e.v, t)) t += 0.05; if (F.tk - t < FILM.LEAST) return false; F.t0 = t; }
    if (!this.plan(F)) return false; F.at = now + FILM.BEAT; this.cued = F; return true;
  }
  // the spots it could be filmed from, best first, and which moments to look at from each (peek)
  plan(F) {
    try { F.shots = this.pick(F); } catch (er) { console.warn('snd replay', er); } if (!F.shots || !F.shots.length) return null; F.shot = F.shots[0];
    F.looks = F.shots.flatMap((S, i) => (F.kind === 'wiped' ? [[i, F.tk - 0.02], [i, F.tk - 0.7]] : [[i, F.tk]])).map(([i, t]) => ({ i, t })); return F;
  }
  // ------------------------------------------------------------------ the camera
  // which way the shot looks at a moment: the way they were looking, evened out over half a second (a flick round isn't a
  // whip of the camera), turned onto whoever they got by the time it lands
  way(F, t) {
    const V = this.vAt(F, t, _w), K = this.at(F.e.by, Math.min(t, F.tk + 0.4)) || this.at(F.e.by, F.tk); if (!K) return null; let sx = 0, sz = 0;
    for (let d = -0.25; d <= 0.251; d += 0.05) { const q = this.at(F.e.by, clamp(t + d, F.t0, F.tk)); if (q) { sx -= Math.sin(q.yaw); sz -= Math.cos(q.yaw); } }
    const L = Math.hypot(sx, sz) || 1, k = smooth((t - (F.tk - 0.8)) / 0.6); sx /= L; sz /= L; const vx = V.x - K.x, vz = V.z - K.z, D = Math.hypot(vx, vz);
    if (D > 0.3) { sx += (vx / D - sx) * k; sz += (vz / D - sz) * k; } const M = Math.hypot(sx, sz) || 1; return { K, V, x: sx / M, z: sz / M, D: Math.max(D, 0.3), k };
  }
  // (whoever they got: their chest, and once they're down their body, wherever it's got to)
  vAt(F, t, out) {
    const p = this.at(F.e.v, Math.min(t, F.tk - 0.001)) || this.at(F.e.v, F.tk - 0.06); if (p) { out.set(p.x, p.y - 0.4, p.z); F.vWas = (F.vWas || new THREE.Vector3()).copy(out); } else if (F.vWas) out.copy(F.vWas);
    if (this.on === F && t > F.tk) { const a = F.cast.get(F.e.v), b = a && a.av.c.rag.parts && a.av.c.rag.parts.pelvis && a.av.c.rag.parts.pelvis.body.position; if (b && isFinite(b.x)) out.lerp(_v.set(b.x, b.y, b.z), smooth((t - F.tk) / 0.5)); } return out;
  }
  // the lens: wide till it lands, drawn in on somebody a long way off so they're never a speck
  lens(F, t, D) { const far = clamp(2 * Math.atan(6 / Math.max(D, 1)) * 180 / Math.PI, 20, 62), k = smooth((t - (F.tk - 0.6)) / 0.5); return 62 + (Math.min(far, 56) - 62) * k; }
  // the eye over a shoulder: sg, which one; back and up, how far (metres). As far out to the side as leaves them at the edge of the picture and whoever they got in the clear
  shoulder(F, t, S, out) { const q = this.way(F, t); if (!q) return null; const asp = this.s.g.camera.aspect || 1, hh = Math.atan(Math.tan(this.lens(F, t, q.D) * Math.PI / 360) * asp), side = S.back * Math.tan(Math.min(hh * 0.55, 0.3)) * S.sg;
    const piv = _v.set(q.K.x, q.K.y + 0.05, q.K.z); out.set(piv.x - q.x * S.back - q.z * side, piv.y + S.up, piv.z - q.z * S.back + q.x * side); return { q, piv: piv.clone() }; }
  // (pulled in towards what it's filming if there's something solid in the way, a hand's width off it: 1 is all the way out)
  clear(piv, eye) { const d = _ray.direction.copy(eye).sub(piv), L = d.length(); if (L < 1e-3) return 1; d.divideScalar(L); _ray.origin.copy(piv); const t = this.s.wallT(_ray, L + 0.25) - 0.25; return t >= L ? 1 : Math.max(0, t / L); }
  pick(F) {
    const s = this.s, eye = new THREE.Vector3(), V = new THREE.Vector3();
    if (F.kind === 'wiped') { const K = this.at(F.e.by, F.tk - 0.01), a = new THREE.Vector3(), L = []; this.vAt(F, F.tk, V);
      if (K && (s.canSee(a.set(K.x, K.y, K.z), V) || s.canSee(a, _w.copy(V).add({ x: 0, y: 0.4, z: 0 })))) for (const [back, up] of [[2.4, 0.42], [1.8, 0.4], [1.3, 0.38], [2, 0.8]]) for (const sg of [1, -1]) { let sc = 0, n = 0, end = 0, low = 9; const S = { sg, back, up };
          for (let i = 0; i <= 8; i++) { const t = F.t0 + (F.tk - F.t0) * i / 8, r = this.shoulder(F, t, S, eye); if (!r) continue; const c = this.clear(r.piv, eye); eye.lerpVectors(r.piv, eye, c); const w = i > 4 ? 2 : 1; this.vAt(F, t, V); const see = i > 4 ? +s.canSee(eye, V) : 1; low = Math.min(low, c * Math.hypot(back, up) + (i > 3 ? 0 : 0.2));
            sc += w * (Math.min(1, c * back / 1.1) + c * 0.6 + see * 1.4); n += w; if (i === 8) end = see; }
          if (end && low > 0.95) for (let i = 1; i < 27; i++) { if (i % 3 === 0) continue; const r = this.shoulder(F, F.t0 + (F.tk - F.t0) * i / 24, S, eye); if (r && this.clear(r.piv, eye) * Math.hypot(back, up) < 0.65) { low = 0; break; } }      // (and in between: past a post, it'd be in the back of their head for a frame or two)
          sc = sc / Math.max(1, n) - (back < 2 ? 0.05 : 0) - (up > 0.7 ? 0.12 : 0); if (end && low > 0.95) L.push({ ...S, sc, over: true }); }
      L.sort((x, y) => y.sc - x.sc); L.length = Math.min(L.length, 4); this.vAt(F, F.tk, V); return L.concat(this.spot(V.clone(), [3.4, 2.6, 1.9], [1, 0.5], F.e.from ? Math.atan2(F.e.from.x - V.x, F.e.from.z - V.z) : null, true)); }      // (a wall at their back, or they never saw it land: from past whoever they got, looking back at them)
    const B = F.e.p; if (!B) return null; const at = new THREE.Vector3(B[0], s.floor(B[0], B[1]) + 0.35, B[1]);
    if (F.kind === 'boom') return this.spot(at.add({ x: 0, y: 0.3, z: 0 }), [12, 9.5, 7.5, 5.5, 4, 2.8], [2, 1.3], null);
    const D = this.at(F.e.by, F.tk - 0.05); return this.spot(at, [2.9, 2.3, 1.7], [1.15, 0.8], D ? Math.atan2(D.x - at.x, D.z - at.z) + Math.PI / 2 : null);
  }
  // a spot to film somewhere from: rs, how far off (the furthest that's clear); ups, how much higher; side: the way round to be if there's a choice (past: the far side from there)
  spot(at, rs, ups, side, past) {
    const eye = new THREE.Vector3(), L = []; for (const r of rs) for (const up of ups) { let best = null; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; eye.set(at.x + Math.sin(a) * r, Math.max(at.y + up, this.s.floor(at.x, at.z) + 0.4), at.z + Math.cos(a) * r); if (this.clear(at, eye) < 1 || Math.abs(this.s.floor(eye.x, eye.z) - this.s.floor(at.x, at.z)) > 1.2) continue;
          const sc = side == null ? Math.random() * 0.2 : past ? -Math.cos(a - side) : Math.abs(Math.cos(a - side)); if (!best || sc > best.sc) best = { sc, eye: eye.clone(), at: at.clone(), a, r, up: eye.y - at.y }; } if (best && L.push(best) >= 3) return L; } return L; }
  // WHAT'S REALLY IN THE WAY. The level's solid boxes know nothing of an awning, a hanging basket or a door stood open. So, in
  // the beat before the film, each spot's drawn once, small, in a corner of the picture that's drawn over straight after, and
  // the graphics chip counts whether anything of a few small boxes (never seen, in the bomb sites' own paint, so there's nothing to compile) where they stood gets past what's there: its
  // answer's read a frame or two later, so nothing waits for it. The first spot with both of them in the clear is the one
  peek(F, Q) {
    const s = this.s, g = s.g, R = g.renderer, gl = R.getContext(); if (!gl.beginQuery || g.renderer.xr.isPresenting) return; const S = F.shots[Q.i], keep = F.shot, on = this.on, marks = []; F.shot = S; F.eye = F.look = F.pull = null; F.kick = 0; this.on = F; F.t = Q.t; let cam = null;
    try { this.aim(0); cam = this.cam; } finally { this.on = on; this.cam = null; F.shot = keep; F.eye = F.look = F.pull = null; } if (!cam) return;
    if (F.kind === 'wiped') { const V = this.at(F.e.v, Q.t) || this.at(F.e.v, F.tk - 0.06), K = S.over && this.at(F.e.by, Q.t); if (V) for (const y of [-0.05, -0.45, -0.85]) marks.push(['v', V.x, V.y + y, V.z]); if (K) for (const y of [0, -0.4]) marks.push(['k', K.x, K.y + y, K.z]); }
    else for (const y of [0.15, 0.7, 1.2]) marks.push(['v', F.e.p[0], s.floor(F.e.p[0], F.e.p[1]) + y, F.e.p[1]]);
    if (!this.dots) { const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2), mat = s.sites.A.decal.material.clone(); mat.colorWrite = false; mat.polygonOffset = false; mat.opacity = 0; this.dots = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 999; m.name = 'sd film look'; m.onBeforeRender = () => { if (m.q && !m.ran) { gl.beginQuery(gl.ANY_SAMPLES_PASSED, m.q); m.ran = 1; } }; m.onAfterRender = () => { if (m.ran === 1) { gl.endQuery(gl.ANY_SAMPLES_PASSED); m.ran = 2; } }; return m; }); }
    const hid = [], hide = (o) => { if (o && o.visible) { o.visible = false; hid.push(o); } }; hide(g.player.rig); for (const id of s.F.keys()) { const av = id === s.me ? this.meAv() : s.avatar(id); hide(av && av.c && av.c.rag && av.c.rag.group); } for (const m of s.rGuns.values()) hide(m);
    marks.forEach(([k, x, y, z], i) => { const m = this.dots[i]; m.position.set(x, y, z); m.q = gl.createQuery(); m.ran = 0; m.k = k; s.grp.add(m); });
    const vp = R.getViewport(new THREE.Vector4()), sc = R.getScissor(new THREE.Vector4()), st = R.getScissorTest(), up = R.shadowMap.autoUpdate, w = Math.max(48, Math.round(vp.z / 4)), h = Math.max(48, Math.round(vp.w / 4));
    try { R.shadowMap.autoUpdate = false; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(g.scene, cam); }
    finally { R.setViewport(vp); R.setScissor(sc); R.setScissorTest(st); R.shadowMap.autoUpdate = up; for (const o of hid) o.visible = true; Q.on = marks.map((_, i) => { const m = this.dots[i], q = m.q; s.grp.remove(m); m.q = null; if (m.ran === 1) gl.endQuery(gl.ANY_SAMPLES_PASSED); return { q, k: m.k, ran: m.ran === 2 }; }); }
  }
  // the answers that are in (0 to 1: how much of whoever they got, and of whoever did it, is in the clear), and the spot they pick
  looked(F) { const gl = this.s.g.renderer.getContext(); for (const Q of F.looks) { if (!Q.on || Q.r) continue; if (!Q.on.every(e => !e.ran || gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE))) continue; const n = { v: [0, 0], k: [0, 0] }; for (const e of Q.on) { n[e.k][1]++; if (e.ran && gl.getQueryParameter(e.q, gl.QUERY_RESULT)) n[e.k][0]++; gl.deleteQuery(e.q); } Q.on = null; Q.r = [n.v[1] ? n.v[0] / n.v[1] : 1, n.k[1] ? n.k[0] / n.k[1] : 1]; } }
  // (the next one to try: none once one's all in the clear)
  scout(F) { this.looked(F); const clear = (i) => { const q = F.looks.filter(Q => Q.i === i); return q.every(Q => Q.r && Q.r[0] + Q.r[1] > 1.9); }; let i = 0; while (i < F.shots.length && F.looks.some(Q => Q.i === i && Q.r && Q.r[0] + Q.r[1] < 1.4)) i++; if (i < F.shots.length && clear(i)) return;
    const Q = F.looks.filter(q => !q.on && !q.r).sort((a, b) => (a.i < i) - (b.i < i) || a.i - b.i || b.t - a.t)[0]; if (Q) this.peek(F, Q); }
  // the best of them, as far as anybody knows (at the kill counts double); nothing of the kill to be seen from any of them: no film
  settle(F) { this.looked(F); const gl = this.s.g.renderer.getContext(); let best = -1; F.shots.forEach((S, i) => { let v = 0, w = 0, dead = false; for (const Q of F.looks) if (Q.i === i && Q.r) { const m = Q.t > F.tk - 0.3 ? 2 : 1; v += m * (Q.r[0] * 1.5 + Q.r[1]); w += m * 2.5; if (m === 2 && Q.r[0] < 0.3) dead = true; } const sc = dead ? -1 : (w ? v / w : 0.6) - i * 0.03; if (sc > best) { best = sc; F.shot = S; } });
    for (const Q of F.looks) if (Q.on) { for (const e of Q.on) gl.deleteQuery(e.q); Q.on = null; } F.seen = +best.toFixed(2); return best >= 0; }
  aim(dt) {
    const F = this.on, s = this.s, S = F.shot, t = Math.min(F.t, F.t1), cam = this.lensCam || (this.lensCam = new THREE.PerspectiveCamera(60, 1, 0.05, 200)), eye = F.eye || (F.eye = new THREE.Vector3()), look = F.look || (F.look = new THREE.Vector3()); let fov = 58;
    if (S.over) { const r = this.shoulder(F, t, S, eye); if (r) { const c = this.clear(r.piv, eye), k = F.pull == null || c < F.pull ? c : F.pull + (c - F.pull) * (1 - Math.exp(-dt * 5)); F.pull = k; eye.lerpVectors(r.piv, eye, k);
        // (looking at whoever they got, both of them in the picture)
        const V = this.vAt(F, t, _w), D = r.q.D; look.set(r.q.K.x + r.q.x * 7, r.q.K.y - 0.3, r.q.K.z + r.q.z * 7).lerp(V, smooth((t - (F.tk - 0.8)) / 0.6)); fov = this.lens(F, t, D);
        const p = r.piv.clone().sub(eye).add({ x: 0, y: -0.35, z: 0 }), a = _v.copy(look).sub(eye).normalize(), b = r.piv.sub(eye).add({ x: 0, y: -0.25, z: 0 }).normalize(), L = 0.24; a.lerp(b, L).normalize(); look.copy(eye).addScaledVector(a, 5);
        // (never drawn in so far that whoever did it drops off the bottom: a wall at their back puts the eye right behind their head)
        const on = p.dot(a), dn = -(p.y - on * a.y) / Math.max(0.05, Math.hypot(a.x, a.z)); if (on > 0.05 && dn > 0) fov = Math.max(fov, Math.min(62, 2 * Math.atan(dn / on / 0.95) * 180 / Math.PI)); } }
    else { const k = (F.t - F.t0) / (F.t1 - F.t0), w = F.kind === 'wiped', dn = w ? smooth((F.t - F.tk) / 0.7) : 0, pull = F.kind === 'boom' ? 1 : 1 - 0.14 * smooth(k) + 0.3 * dn, a = S.a + (F.kind === 'boom' ? 0 : (k - 0.5) * 0.3), h = S.r * pull, at = _pin.copy(S.at);
      // (they come down towards the camera: it gives ground as they do, so they don't slide out under it, and whoever did it stays in at the top)
      if (w) { this.vAt(F, t, look); at.x += (look.x - at.x) * dn; at.z += (look.z - at.z) * dn; }
      eye.set(at.x + Math.sin(a) * h, at.y + S.up + 0.25 * dn, at.z + Math.cos(a) * h); eye.lerpVectors(at, eye, this.clear(at, eye));
      if (w) { const K = this.at(F.e.by, Math.min(t, F.tk - 0.02)); if (K) look.lerp(_v.set(K.x, K.y - 0.6, K.z), dn * 0.34); } else look.copy(S.at).add({ x: 0, y: F.kind === 'boom' ? 0.7 * smooth((F.t - F.tk) / 0.3) : -0.1, z: 0 }); fov = F.kind === 'boom' ? 62 : 54; }
    cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); if (F.kick > 0) { F.kick = Math.max(0, F.kick - dt * 2.2); const z = F.kick * F.kick * 0.03; cam.rotateX((Math.random() - 0.5) * z); cam.rotateY((Math.random() - 0.5) * z); }
    cam.aspect = s.g.camera.aspect; cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.cam = cam;
  }
  // ------------------------------------------------------------------ playing it
  start() {
    const F = this.on = this.cued, s = this.s, g = s.g; this.cued = null; F.t = F.t0; F.real = 0; F.ei = 0; F.ev = this.ev.filter(e => e.t >= F.t0 && e.t <= F.t1); F.cast = new Map(); F.projs = []; F.kick = 0; this.k = 1; this.shown++;
    F.belly = g.player.hideBelly; g.player.hideBelly = true;
    for (const [id, f] of s.F) { const p = this.at(id, F.t0) || (id === F.e.v ? this.at(id, F.t0 + 0.05) : null); if (!p) continue; const av = id === s.me ? this.meAv() : s.avatar(id); if (!this.drawn(id)) continue;
      const a = { id, av, alive: true, bot: f.bot, team: f.team, camo: f.camo, gun: f.gun, p, cr: false, sp: false, acting: null, shotT: -9, self: id === s.me }; F.cast.set(id, a);
      av.impHidden = false; av.fresh(); av.film = this; av.first = true; av.noTag = true; if (av.tag) av.tag.visible = false; if (av.p && av.p.self) { a.own = true; av.p.self = false; av.c.rag.hideHead = false; for (const q of av.c.rag.list) q.body.collisionResponse = true; } }      // (your own body, the one you look down at: all of it, like anybody else's. It's never bumped into as a rule: a ragdoll of it would go through the floor)
    F.drops = [...s.drops.values()].filter(D => D.t0 >= F.t0); for (const D of F.drops) D.mesh.visible = false; for (const m of s.allies || []) m.visible = false;
    if (s.boom && F.kind === 'boom') s.boom.t = -1;
    this.rimOn(F);
    this.card(F); document.body.classList.add('sd-film'); this.el.classList.add('on'); sfx('loadwhoosh', null, 0.35); this.pose(0); this.aim(0);
  }
  rimOn(F) { F.rims = []; if (!this.rim) return; for (const id of new Set([F.e.by, F.e.v])) { const a = F.cast.get(id), m = a && a.av.c.rag.mesh; if (!m || !m.skeleton || !m.parent) continue; const r = new THREE.SkinnedMesh(m.geometry, this.rim); r.bind(m.skeleton, m.bindMatrix); r.bindMode = m.bindMode; r.frustumCulled = false; r.castShadow = false; r.raycast = () => {}; r.name = 'sd film rim'; r.renderOrder = 2; m.parent.add(r); F.rims.push([r, m]); } }
  rimTick(F) { for (const [r, m] of F.rims || []) { if (r.geometry !== m.geometry) { r.geometry = m.geometry; r.updateMorphTargets(); } r.position.copy(m.position); r.quaternion.copy(m.quaternion); r.scale.copy(m.scale); r.visible = m.visible; if (r.morphTargetInfluences && m.morphTargetInfluences) for (let i = 0; i < r.morphTargetInfluences.length; i++) r.morphTargetInfluences[i] = m.morphTargetInfluences[i] || 0; } }
  drawn(id) { const av = id === this.s.me ? this.meAv() : this.s.avatar(id); return !!(av && !av.film && av.fresh && av.c && av.c.rag && av.c.rag.mesh); }
  // your own body: the one you look down at, or, on your own or as Ronnie, one made for this
  meAv() { const s = this.s, sb = s.g.selfBody && s.g.selfBody(); return sb || this.me; }
  meAhead() {
    const s = this.s, g = s.g; if (this.me !== undefined || !g.makePuppet || g.renderer.xr.isPresenting || !g.player.flatMode || (g.selfBody && g.selfBody())) return; let av = null;
    try { av = g.makePuppet({ id: 'film-me', name: '', char: s.net.char || 'ronnie', bot: true }); } catch (e) { console.warn('snd replay body', e); } this.me = av; if (!av) return; if (av.emote) av.emote.never = true; this.hideMe();
  }
  hideMe() { const av = this.me; if (!av) return; av.film = null; av.impHidden = true; try { av.update(0.03, { h: [0, -60, 0], q: [0, 0, 0, 1], l: [0, -61, 0], rh: [0, -61, 0], s: 1, st: 0, flat: 1 }); } catch (e) {} const r = av.c && av.c.rag; if (r && r.placeAt) try { r.placeAt(0, -60, 0); } catch (e) {} }
  card(F) {
    const s = this.s, e = F.e, by = s.F.get(String(e.by || '')), G = F.kind === 'wiped' ? GUNS[e.g] || null : null, what = F.last ? 'THE MATCH' : 'THE ROUND', el = this.el, q = (c) => el.querySelector(c);
    q('h1').textContent = F.kind === 'wiped' ? 'KILL TO WIN ' + what : F.kind === 'boom' ? 'BOOM TO WIN ' + what : 'DEFUSE TO WIN ' + what; el.style.setProperty('--c', TEAMS[F.win].col);
    const nm = by ? by.name.replace(/^\uE027 /, '') : SDW.bomb, im = q('img'); im.hidden = !by; if (by) im.src = `./assets/portraits/${window.FACE_D || ''}${encodeURIComponent(by.char)}.webp${window.FACE_V || ''}`; im.style.display = by ? '' : 'none';
    q('.w b').innerHTML = (by && by.bot ? svg('robot') + ' ' : '') + esc(nm.toUpperCase()); q('.w span').innerHTML = F.kind === 'boom' ? `\uE064 PLANTED ${esc(SDW.bomb)}` : F.kind === 'defused' ? `\uE01A DEFUSED ${esc(SDW.bomb)}` : (G ? `${G.icon} ${esc(G.name)}` : '') + (e.hs ? ' · \uE06A HEADSHOT' : '');
    const cv = q('canvas'); cv.hidden = !(G && gunArtHere(G.id, ART_W, ART_H)); if (!cv.hidden) { const c = cv.getContext('2d'); c.clearRect(0, 0, ART_W, ART_H); try { drawGunArt(c, G.id, 0, 0, ART_W, ART_H); } catch (er) { cv.hidden = true; } }
  }
  // how fast it's running: real time, slowed right down as it lands, nearly real time after
  rate(F) { const t = F.t - F.tk, S = FILM; return t < -S.SLOW_A - 0.06 ? 1 : t < -S.SLOW_A ? 1 - (1 - S.SLOW) * (t + S.SLOW_A + 0.06) / 0.06 : t < S.SLOW_B ? S.SLOW : Math.min(0.85, S.SLOW + (t - S.SLOW_B) * 3); }
  tick(dt) {
    const s = this.s; if (!this.on && !this.cued) { if (s.phase === 'live' && (this.recT -= dt) <= 0) { this.recT = Math.max(0, this.recT + 1 / HZ); this.sample(); } else if (s.phase === 'buy' && this.me === undefined && s.botsDue && !s.botsDue.length && s.botLast) { const pu = s.botLast.pu, g = pu && pu.c && pu.c.rag; if (s.clock - s.botLast.t > 0.6 && (!pu || !g || g.mesh)) this.meAhead(); } return; }
    if (s.phase !== 'post' || s.g.renderer.xr.isPresenting) { this.stop(); return; }
    if (this.cued) { if (s.clock < this.cued.at) { try { this.scout(this.cued); } catch (e) { console.warn('snd replay', e); this.stop(); return; } if ((this.recT -= dt) <= 0) { this.recT = Math.max(0, this.recT + 1 / HZ); this.sample(); } return; } try { if (this.settle(this.cued)) this.start(); else this.stop(); } catch (e) { console.warn('snd replay', e); this.stop(); } return; }
    const F = this.on; try { this.k = this.rate(F); const st = dt * this.k; F.t += st; F.real += dt; while (F.ei < F.ev.length && F.ev[F.ei].t <= F.t) this.happen(F, F.ev[F.ei++]); for (const D of F.drops) if (!D.mesh.visible && F.t >= D.t0) D.mesh.visible = true; this.fly(F, st); this.pose(st); this.aim(dt);
      const bar = this.el.querySelector('.bar'); if (bar) bar.style.transform = `scaleX(${clamp((F.t - F.t0) / (F.t1 - F.t0), 0, 1).toFixed(3)})`; } catch (e) { console.warn('snd replay', e); this.stop(); return; }      // (a broken film never holds up the round)
    if (F.t >= F.t1 || F.real >= FILM.MAX) this.stop();
  }
  // everybody where they were
  pose(st) {
    const F = this.on, s = this.s, dt = Math.max(st, 1e-4); for (const [id, a] of F.cast) { if (id !== s.me && s.avatar(id) !== a.av) { a.av.film = null; F.cast.delete(id); continue; }      // (gone from the room in the middle of it)
      const p = a.alive ? this.at(id, F.t) || (F.t < F.t0 + 0.08 ? a.p : null) : null; if (p) { a.p = p; a.gun = (GUNS[p.g] || GUN[FREE_GUN]).id; a.cr = !!(p.fl & CROUCH); a.sp = !!(p.fl & SPRINT); a.acting = p.fl & DEFUSE ? 'defuse' : p.fl & PLANT ? 'plant' : null; }
      const m = s.botPoseMsg(a.p.x, a.p.z, a.p.yaw, a.p.pitch, false); m.h[1] = a.p.y; a.av.film = this; a.av.filmPose = m; a.av.update(dt, m); if (a.av.tag) a.av.tag.visible = false; } this.rimTick(F);
  }
  headOf(id, out) { const a = this.on && this.on.cast.get(id); return a ? out.set(a.p.x, a.p.y, a.p.z) : null; }
  defusing(id) { const a = this.on.cast.get(id); return !!(a && a.alive && a.acting === 'defuse' && this.on.t < this.on.tk); }
  // the bomb as it was (snd.js bombTick): there and ticking till it goes off, or till it's defused
  bombThen() { const F = this.on; if (!F || F.kind === 'wiped' || F.t >= F.tk || !F.e.p) return null; return { b: { st: 'planted', id: F.e.pl || null, p: F.e.p, s: F.e.s }, left: (F.kind === 'boom' ? 0 : F.e.left || 5) + F.tk - F.t }; }
  // something that happened: seen again (nothing it does here counts: no hits, no damage, nothing's sent)
  happen(F, e) {
    const s = this.s, a = F.cast.get(e.by), G = GUNS[e.g] || GUN[FREE_GUN], star = e.by === F.e.by;
    if (e.k === 'shot') { if (a) a.shotT = s.clock; s.kick[e.by] = 1; const d = _v.copy(e.b).sub(e.a).normalize().clone(); for (let i = 0; i < (e.n || 1); i++) { const b = i ? e.b.clone().add({ x: (Math.random() - 0.5) * 0.8, y: (Math.random() - 0.5) * 0.5, z: (Math.random() - 0.5) * 0.8 }) : e.b; if (!G.flame) s.tracer(e.a, b, G, false); } if (G.flame) s.spray(e.a, d, G); else s.flash(e.a, G, d); if (star) sfx(G.sfx, null, 0.55, null, { choke: 'film' }); }
    else if (e.k === 'proj') { if (a) a.shotT = s.clock; s.kick[e.by] = 1; s.flash(e.a, G, _v.copy(e.vel).normalize().clone()); if (star) sfx(G.sfx, null, 0.55, null, { choke: 'film' }); s.addProj(G, e.a, e.vel, '~film'); const pr = s.projs.pop(); pr.by = e.by; F.projs.push(pr); }
    else if (e.k === 'blast') { if (e.kind === 'bomb') return; const i = F.projs.map((q, n) => [q.p.distanceTo(e.a), n]).sort((x, y) => x[0] - y[0])[0]; if (i) { s.grp.remove(F.projs[i[1]].m); F.projs.splice(i[1], 1); } s.blastFx(e.a, e.kind, e.n); F.kick = 1; }
    else if (e.k === 'hit') { const V = F.cast.get(e.v), bolt = G.proj && G.proj.bolt ? F.projs.findIndex(q => q.by === e.by) : -1; if (bolt >= 0) { s.grp.remove(F.projs[bolt].m); F.projs.splice(bolt, 1); } if (V && V.alive) { const h = new THREE.Vector3(V.p.x, V.p.y, V.p.z); s.burst(h.clone().add({ x: 0, y: e.z === 1 ? 0 : -0.5, z: 0 }), [G.splat || 0xc62828, G.tr || 0xff5252], 8, 1.4); if (!V.self) s.flinchOf(V.av, h, e.from, e.z, null); } }
    else if (e.k === 'fall') { const V = F.cast.get(e.v); if (!V || !V.alive) return; V.alive = false; s.burst(new THREE.Vector3(V.p.x, V.p.y - 0.6, V.p.z), [0xff3b3b, 0xffd400, 0x8d5a32, 0xffffff], 22, 2.2); this.down(V.av, e, V.p); if (e === F.e) { sfx('sd_down', null, 0.9); sfx('sd_kill', null, 0.5); F.kick = Math.max(F.kick, 0.5); } }
    else if (e.k === 'boom') { s.blastFx(new THREE.Vector3(e.p[0], s.floor(e.p[0], e.p[1]) + 0.4, e.p[1]), 'bomb'); F.kick = 1; }
    else if (e.k === 'defused') sfx('sd_defused', null, 0.9);
  }
  // what's in the air (a rocket, a grenade, a bolt), slowed with the rest
  fly(F, dt) { const s = this.s; for (const pr of F.projs) { pr.t += dt; pr.v.y -= pr.G.proj.grav * dt; pr.p.addScaledVector(pr.v, dt); s.projDraw(pr, pr.v.length() * dt, dt); } }
  // the same fall everybody saw: how hard it was and where on them it landed, kept with the kill (js/snd.js killed, js/falls.js shotHow)
  down(av, e, p) { const r = av && av.c && av.c.rag; if (r) r.hitHow = (e && e.how) || null; this.s.knockDown(av, e ? e.from : null, e ? e.z : 0, !!(e && e.blast), new THREE.Vector3(p.x, p.y, p.z)); }
  skip() { if (this.on) { sfx('tap', null, 0.3); this.stop(); } }
  // over: everybody given back as they are now (the living up, the dead where they fell), the round's end screen after it (sndui.js screenTick)
  stop() {
    const F = this.on, s = this.s; this.cued = null; this.on = null; this.cam = null; this.k = 1; if (!F) return; if (s.viewCamNow === this.lensCam) s.viewCamNow = null; if (this.el) this.el.classList.remove('on'); document.body.classList.remove('sd-film');
    for (const [r] of F.rims || []) r.removeFromParent(); F.rims = null;      // (the shape and the bones are the body's own: nothing to let go of)
    for (const pr of F.projs || []) s.grp.remove(pr.m); for (const D of F.drops || []) D.mesh.visible = true; s.g.player.hideBelly = F.belly;
    for (const [id, a] of F.cast || []) { const av = a.av, f = s.F.get(id); try { av.film = av.filmPose = null; av.noTag = false; if (a.own) { av.p.self = true; for (const q of av.c.rag.list) q.body.collisionResponse = false; }
        if (av === this.me) { av.fresh(); this.hideMe(); continue; } if (id !== s.me && s.avatar(id) !== av) continue; if (a.self || !f || f.alive || !s.inRound()) { av.fresh(); av.first = true; if (a.self) av.impHidden = !!(f && !f.alive && s.inRound()); }
        else if (a.alive) { av.fresh(); this.down(av, this.ev.find(q => q.k === 'fall' && q.v === id), a.p); } } catch (e) { console.warn('snd replay', e); } }      // (skipped before they'd gone down: down they go)
  }
  dispose() { this.stop(); if (this.rim) { for (const m of this.rimSt) { m.removeFromParent(); m.geometry.dispose(); m.skeleton.dispose(); } this.rim.dispose(); this.rim = this.rimSt = null; } if (this.dots) { this.dots[0].geometry.dispose(); this.dots[0].material.dispose(); this.dots = null; } this.ev.length = 0; if (this.me) { try { this.me.film = null; this.me.dispose(); } catch (e) {} } this.me = null; window.removeEventListener('pointerdown', this.onTap, true); window.removeEventListener('keydown', this.onKey, true); this.el.remove(); this.style.remove(); }
}
