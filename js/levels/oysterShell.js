// THE OYSTERFLEET'S OUTSIDE, THE KIT OF IT (2027-01-02, from the owner's photos of the real one, on the ground and from the air): what its buildings and its neighbours' are
// made of. oysterExterior.js puts up the pub and its hotel with it, oysterSite.js everything round them. Each material's one mesh in the end (flush()), however many
// buildings wear it; anything in a plain colour goes in with the level's own parts.
//   roof({...})     a pitched roof, its ridge anywhere between its eaves, its eaves at different heights if they are, either end a gable, clipped (a half-hip: "level gutter
//                   at the top of the gable", as all of theirs are) or running into something else. With the walls under it if it's asked
//   hipped({...})   a roof with a slope up from every side of any shape (the slate pavilions, the turret)
//   flat(...)       a felt flat roof with its kerb and white fascia
//   win / oriel / door / pipe / solar    what's on them
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { mergeGeometries } from './three.js';
import { part } from '../geo.js';
import { canvasTex } from './kit.js';
import { bev } from './surface.js';

let sd = 23; onReseed(() => { sd = 23; }); export const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const WHITE = 0xf2f2ee, BLACK = 0x17181a, DARK = 0x26282b;

// ---- pictures (each 1.2 m of roof, wall or panel unless it says)
function slateTex() { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a3e44'; g.fillRect(0, 0, w, h); const rows = 10, rh = h / rows, tw = w / 5;
  for (let r = 0; r < rows; r++) for (let i = -1; i < 6; i++) { const x = (i + (r % 2) * 0.5) * tw, v = 86 + rnd() * 26; g.fillStyle = `rgb(${v - 2 | 0},${v + 2 | 0},${v + 9 | 0})`; g.fillRect(x + 1, r * rh, tw - 2, rh - 1);
    for (let j = 0; j < 7; j++) { g.fillStyle = rnd() < 0.5 ? 'rgba(160,164,168,0.12)' : 'rgba(20,22,26,0.14)'; g.fillRect(x + 2 + rnd() * (tw - 14), r * rh + rnd() * rh, 4 + rnd() * 14, 1 + rnd() * 2); }
    if (rnd() < 0.13) { g.fillStyle = 'rgba(160,164,120,0.3)'; g.beginPath(); g.arc(x + rnd() * tw, r * rh + rnd() * rh, 1 + rnd() * 4, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(x + 1, r * rh + rh - 3, tw - 2, 2.5); } }); }
function solarTex() { return canvasTex(256, 512, (g, w, h) => {      // (one panel: 1.0 x 1.7 m, six cells by ten, silver busbars, its alloy frame)
  const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#4a5466'); b.addColorStop(0.5, '#3b4556'); b.addColorStop(1, '#525c6e'); g.fillStyle = b; g.fillRect(0, 0, w, h);
  const cw = (w - 20) / 6, ch = (h - 20) / 10; for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { g.strokeStyle = 'rgba(150,170,200,0.34)'; g.lineWidth = 1.5; g.strokeRect(10 + i * cw, 10 + j * ch, cw, ch); g.fillStyle = 'rgba(170,186,210,0.2)'; for (const q of [0.33, 0.66]) g.fillRect(10 + (i + q) * cw, 10 + j * ch, 1.5, ch); } g.fillStyle = '#8a93a0'; g.fillRect(6, h / 2 - 2.5, w - 12, 5);
  g.strokeStyle = '#9aa2ac'; g.lineWidth = 9; g.strokeRect(4, 4, w - 8, h - 8); }); }
function glassTex() { return canvasTex(512, 256, (g, w, h) => {      // (what a window in the daytime shows: the sky in the top of it, a dark room, a net or a blind. Four of them along the picture)
  for (let i = 0; i < 4; i++) { const x = i * 128, s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#d2dee6'); s.addColorStop(0.35, '#b4c4ce'); s.addColorStop(0.7, '#93a5b0'); s.addColorStop(1, '#74858f'); g.fillStyle = s; g.fillRect(x, 0, 128, h);
    // clouds in it, soft; then the room behind, darker low down; one with a net half across, one with a blind drawn a little way
    g.save(); g.beginPath(); g.rect(x, 0, 128, h); g.clip(); for (let c = 0; c < 7; c++) { const X = x + rnd() * 128, Y = rnd() * h * 0.7, r = 60 + rnd() * 70, q = g.createRadialGradient(X, Y, 2, X, Y, r), v = c % 3 === 0 ? '118,140,158' : '246,249,251'; q.addColorStop(0, `rgba(${v},${0.24 + rnd() * 0.16})`); q.addColorStop(1, `rgba(${v},0)`); g.fillStyle = q; g.fillRect(x, 0, 128, h); }
    for (let c = 0; c < 2; c++) { const X = x + 20 + rnd() * 88, Y = h * (0.86 + rnd() * 0.1), r = 46 + rnd() * 26, q = g.createRadialGradient(X, Y, 4, X, Y, r); q.addColorStop(0, 'rgba(46,54,60,0.42)'); q.addColorStop(0.6, 'rgba(46,54,60,0.2)'); q.addColorStop(1, 'rgba(46,54,60,0)'); g.fillStyle = q; g.fillRect(x, h * 0.5, 128, h * 0.5); } g.restore();
    if (i === 2) { g.fillStyle = 'rgba(238,236,228,0.34)'; g.fillRect(x + 94, 0, 34, h); for (let q = 0; q < 5; q++) { g.fillStyle = `rgba(120,118,112,${0.08 + rnd() * 0.12})`; g.fillRect(x + 94 + q * 7, 0, 3, h); } }
    else if (i === 1) { g.fillStyle = 'rgba(232,230,224,0.36)'; g.fillRect(x, 0, 128, h * 0.2); for (let y = 0; y < h * 0.2; y += 7) { g.fillStyle = 'rgba(70,74,78,0.28)'; g.fillRect(x, y, 128, 2); } }
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(x + 20, 0); g.lineTo(x + 62, 0); g.lineTo(x + 14, h); g.lineTo(x, h); g.lineTo(x, h * 0.3); g.closePath(); g.fill(); } }); }
function redBrickTex(C = ['#84503e', '#8c5844', '#7a4838', '#925f4a', '#704234', '#885442'], joint = '#a89a8c') { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = joint; g.fillRect(0, 0, w, h); const ch = 16, bw = 46;      // (next door's: a darker, redder brick)
  for (let r = 0; r < h / ch; r++) for (let x = -((r % 2) * bw / 2); x < w; x += bw) { g.fillStyle = C[Math.floor(rnd() * C.length)]; g.fillRect(x + 1, r * ch + 1, bw - 2, ch - 2); for (let i = 0; i < 6; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(40,16,10,0.16)' : 'rgba(220,170,140,0.12)'; g.fillRect(x + 2 + rnd() * (bw - 8), r * ch + 2 + rnd() * (ch - 5), 3 + rnd() * 5, 1.5); } } }); }

// glass and solar panels give the sky back when you look along them, and it's whatever sky's out: the haze's own colour (weather.js has it in the fog)
const SHINY = { solar: 0.5, glass: 0.55, pale: 0.35 };
function sheen(m, most) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_FOG\n  { float sk = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight = mix(outgoingLight, fogColor * 0.9, ${most.toFixed(2)} * sk * sk); }\n#endif\n#include <opaque_fragment>`).replace('#include <fog_pars_fragment>', '').replace('#include <common>', '#include <common>\n#include <fog_pars_fragment>'); }; m.customProgramCacheKey = () => 'sheen' + most; }
function paleTex() { return canvasTex(512, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { const x = i * 128, s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#c3d2d8'); s.addColorStop(0.5, '#ccd8dc'); s.addColorStop(1, '#d8e0e2'); g.fillStyle = s; g.fillRect(x, 0, 128, h);
    g.save(); g.beginPath(); g.rect(x, 0, 128, h); g.clip(); for (let c = 0; c < 4; c++) { const X = x + rnd() * 128, Y = h * (0.3 + rnd() * 0.7), r = 50 + rnd() * 60, q = g.createRadialGradient(X, Y, 4, X, Y, r); q.addColorStop(0, 'rgba(248,250,251,0.55)'); q.addColorStop(1, 'rgba(248,250,251,0)'); g.fillStyle = q; g.fillRect(x, 0, 128, h); }
    // (the far side's posts and the rail along under its windows, soft, each pane with them somewhere else)
    const post = (X, W, a) => { const q = g.createLinearGradient(X - W / 2, 0, X + W / 2, 0); q.addColorStop(0, 'rgba(112,138,150,0)'); q.addColorStop(0.2, `rgba(112,138,150,${a})`); q.addColorStop(0.8, `rgba(112,138,150,${a})`); q.addColorStop(1, 'rgba(112,138,150,0)'); g.fillStyle = q; g.fillRect(X - W / 2, 0, W, h); }; post(x + 24 + i * 23, 15, 0.55); if (i % 2) post(x + 104 - i * 9, 7, 0.4); g.fillStyle = 'rgba(112,138,150,0.3)'; g.fillRect(x, 0, 128, h * 0.07); g.fillRect(x, h * 0.86, 128, h * 0.05); g.restore(); } }); }      // (glass with more glass behind it: you see the sky right through)
function renderTex(base = [236, 231, 219]) { return canvasTex(128, 128, (g, w, h) => { g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = (rnd() - 0.5) * 26; g.fillStyle = `rgb(${base.map(c => c + v | 0)})`; g.fillRect(rnd() * w, rnd() * h, 1.6, 1.6); } }); }      // (pebbledash, painted)

export function shell(k, scene, { brick, board, tile, porch = null, redBrick = null, dark = null }) {
  const seenAs = (t, q) => { t.userData.lit = q; return t; };      // (drawn here, and set against the pictures: fleetlook.js LIT)
  const MAPS = { brick, board, tile, slate: slateTex(), solar: solarTex(), glass: glassTex(), red: seenAs(redBrick || redBrickTex(), [1.75, 2.05, 2.05]), porch }, bags = {}, MADE = { pale: paleTex, dark: () => dark ? seenAs(dark(), [2.1, 2.7, 3.1]) : tile, buff: () => redBrickTex(['#b89a70', '#c2a67c', '#ae8f66', '#c8ae86', '#a88a64', '#bb9e76'], '#cfc4ae'), brown: () => redBrickTex(['#6a4634', '#75503c', '#5f3e2e', '#7c5844', '#694a3a', '#70493a'], '#9a8c7e'), render: () => renderTex(), pink: () => renderTex([214, 168, 160]) };      // (the neighbours' walls: only made if there's any)
  const bag = (kind) => { if (!MAPS[kind] && MADE[kind]) MAPS[kind] = MADE[kind](); return bags[kind] || (bags[kind] = []); };
  const col = (g, c) => k.parts.push(part(g, c)), V = (p) => new THREE.Vector3(...p);
  const B = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); col(g, c); };
  const BV = (w, h, d, x, y, z, c, ry = 0, r = 0.012) => { const g = bev(w, h, d, r); if (ry) g.rotateY(ry); g.translate(x, y, z); col(g, c); };
  const TB = (kind, w, h, d, x, y, z, ry = 0, rep = 1.2) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * D[f][0] / rep, uv.getY(n) * D[f][1] / rep); }
    if (ry) g.rotateY(ry); g.translate(x, y, z); bag(kind).push(g.toNonIndexed()); };
  // a flat shape with any number of corners (going round it, no dents), its picture laid by uvOf(corner), facing `out`
  const face = (kind, pts, uvOf, out) => { const a = V(pts[0]), n = new THREE.Vector3(); for (let i = 1; i + 1 < pts.length && n.lengthSq() < 1e-8; i++) n.crossVectors(V(pts[i]).sub(a), V(pts[i + 1]).sub(a)); n.normalize(); const Q = n.dot(V(out)) < 0 ? [pts[0], ...pts.slice(1).reverse()] : pts; if (Q !== pts) n.negate();
    const P = [], U = [], N = []; for (let i = 1; i + 1 < Q.length; i++) for (const p of [Q[0], Q[i], Q[i + 1]]) { P.push(...p); U.push(...uvOf(p)); N.push(n.x, n.y, n.z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); bag(kind).push(g); };
  // a straight piece from one point to another: a board (w thick, h deep, standing up) or a round (r)
  const X1 = new THREE.Vector3(), Y1 = new THREE.Vector3(), Z1 = new THREE.Vector3();
  const lie = (g, p, q) => { const a = V(p), b = V(q); X1.subVectors(b, a).normalize(); Z1.set(-X1.z, 0, X1.x); if (Z1.lengthSq() < 1e-6) Z1.set(0, 0, 1); Z1.normalize(); Y1.crossVectors(Z1, X1); g.applyMatrix4(new THREE.Matrix4().makeBasis(X1, Y1, Z1).setPosition(a.add(b).multiplyScalar(0.5))); return g; };
  const beam = (p, q, w, h, c) => col(lie(new THREE.BoxGeometry(V(p).distanceTo(V(q)), h, w), p, q), c);
  const tube = (p, q, r, c, seg = 6) => col(lie(new THREE.CylinderGeometry(r, r, V(p).distanceTo(V(q)), seg).rotateZ(Math.PI / 2), p, q), c);
  // ridge or hip tiles along a line: a half-round with a lap every 45 cm
  const ridge = (p, q, c = 0x93452a, lap = 0x7c3820) => { const L = V(p).distanceTo(V(q)), d = V(q).sub(V(p)).normalize(), half = (r, len) => new THREE.CylinderGeometry(r, r, len, 7, 1, true, 0, Math.PI).rotateZ(Math.PI / 2);
    col(lie(half(0.105, L), p, q), c); for (let a = 0.45; a < L - 0.1; a += 0.45) { const u = V(p).addScaledVector(d, a - 0.02), v = V(p).addScaledVector(d, a + 0.02); col(lie(half(0.115, 0.045), u.toArray(), v.toArray()), lap); } };
  // an eave from p to q (level), `out` the way it faces: a white fascia and soffit, a black half-round gutter on brackets
  const eave = (p, q, out, soffit = 0.3, c = WHITE) => { const o = V(out), at = (s, d, y) => V(s ? q : p).addScaledVector(o, d).add(new THREE.Vector3(0, y, 0)).toArray();
    beam(at(0, 0, -0.1), at(1, 0, -0.1), 0.04, 0.2, c); tube(at(0, 0.07, -0.045), at(1, 0.07, -0.045), 0.04, 0x252628, 8);
    if (soffit > 0) beam(at(0, -soffit / 2, -0.19), at(1, -soffit / 2, -0.19), soffit, 0.02, c);
    const L = V(p).distanceTo(V(q)), n = Math.max(1, Math.round(L / 1.1)), dir = V(q).sub(V(p)).normalize(); for (let i = 0; i <= n; i++) { const m = V(p).addScaledVector(dir, 0.1 + (L - 0.2) * i / n).addScaledVector(o, 0.066).add(new THREE.Vector3(0, -0.045, 0)); const g = new THREE.BoxGeometry(0.022, 0.092, 0.1); g.rotateY(Math.atan2(-dir.z, dir.x)); g.translate(m.x, m.y, m.z); col(g, BLACK); } };

  // ---- a pitched roof. ax: which way its ridge runs. a0..a1 along it, c0..c1 across it (wall to wall); e0, e1: how high the walls are at c0 and c1; rc, ry: where the ridge is and how
  // high. hip0, hip1: the gable at that end clipped at this height; end0, end1: false where it runs on into another building. walls: from this height up, in `wall`'s picture
  const roofs = [];      // (box: the eaves boxed in, as the pub's are: e0 and e1 are then where the boards stop under the soffit, a white fascia stands on that with the gutter along its top, and at each gable a white
  // board follows the tiles down and turns in to close the end of the box)
  const plate = (P, out, c, d = 0.03) => { const v = [], o = V(out).multiplyScalar(d), n = P.length, t = (...q) => { for (const x of q) v.push(...x); }, F = P.map(x => V(x).add(o).toArray()); for (let i = 1; i < n - 1; i++) { t(F[0], F[i], F[i + 1]); t(F[0], F[i + 1], F[i]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; t(P[i], P[j], F[j]); t(P[i], F[j], F[i]); t(P[i], F[j], P[j]); t(P[i], F[i], F[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); col(g, c); };
  function roof({ ax, a0, a1, c0, c1, e0, e1 = e0, rc = (c0 + c1) / 2, ry, hip0 = null, hip1 = null, end0 = true, end1 = true, o = 0.34, og = 0.3, kind = 'tile', wall = 'board', walls = null, sides = [1, 1], eaves = [1, 1], hipP = 48, bar = WHITE, rd = [0x93452a, 0x7c3820], box = false, tip = 0x9a5638 }) {
    if (box) { const F = 0.19, up = (e, c, s) => { const t = (ry - e - F) / (Math.abs(rc - c) + o); return e + F + o * t; }; e0 = up(e0, c0); e1 = up(e1, c1); }
    const W = (a, y, c) => ax === 'x' ? [a, y, c] : [c, y, a], t0 = (ry - e0) / (rc - c0), t1 = (ry - e1) / (c1 - rc), y0 = e0 - o * t0, y1 = e1 - o * t1, ca = c0 - o, cb = c1 + o;
    const A0 = a0 - (end0 ? og : 0), A1 = a1 + (end1 ? og : 0), cg = (g) => [c0 + (g - e0) / t0, c1 - (g - e1) / t1], run = (g) => (ry - g) / Math.tan(hipP * Math.PI / 180);
    const L0 = hip0 != null ? A0 + run(hip0) : A0, L1 = hip1 != null ? A1 - run(hip1) : A1;
    for (const [s, c, y, t] of [[0, ca, y0, t0], [1, cb, y1, t1]]) { const P = [[A0, c, y], [A1, c, y]]; if (hip1 != null) P.push([A1, cg(hip1)[s], hip1]); P.push([L1, rc, ry]); if (L0 < L1 - 1e-3) P.push([L0, rc, ry]); if (hip0 != null) P.push([A0, cg(hip0)[s], hip0]);
      const k2 = Math.hypot(1, t); face(kind, P.map(([a, cc, yy]) => W(a, yy, cc)), (p) => { const a = ax === 'x' ? p[0] : p[2], cc = ax === 'x' ? p[2] : p[0]; return [a / 1.2, Math.abs(cc - c) * k2 / 1.2]; }, W(0, 1, s ? 1 : -1)); }
    for (const [hip, A, L, d] of [[hip0, A0, L0, -1], [hip1, A1, L1, 1]]) { if (hip == null) continue; const [u, v] = cg(hip), sl = Math.hypot(L - A, ry - hip) / (ry - hip);
      face(kind, [W(A, hip, u), W(A, hip, v), W(L, ry, rc)], (p) => [(ax === 'x' ? p[2] : p[0]) / 1.2, (p[1] - hip) * sl / 1.2], W(d, 1, 0)); eave(W(A, hip, u - 0.05), W(A, hip, v + 0.05), W(d, 0, 0), og, bar); ridge(W(A, hip + 0.03, u), W(L, ry, rc), ...rd); ridge(W(A, hip + 0.03, v), W(L, ry, rc), ...rd); }
    ridge(W(L0, ry, rc), W(L1, ry, rc), ...rd);
    for (const [on, a, A, hip, d] of [[end0, a0, A0, hip0, -1], [end1, a1, A1, hip1, 1]]) { if (!on) continue; const g = hip ?? ry, [u, v] = hip != null ? cg(hip) : [rc, rc];
      const low = walls ?? Math.min(e0, e1), P = [[c0, low], [c1, low], [c1, e1], [v, g]]; if (hip != null) P.push([u, g]); P.push([c0, e0]); face(wall, P.map(([c, y]) => W(a, y, c)), (p) => [(ax === 'x' ? p[2] : p[0]) / 1.2, p[1] / 1.2], W(d, 0, 0));
      if (box) { for (const [ce, ye, cu, cw, t, s] of [[ca, y0, u, c0, t0, 1], [cb, y1, v, c1, t1, -1]]) { const q = A + d * 0.012, k2 = Math.hypot(1, t), B2 = 0.17, yb = ye - 0.19, ci = cw + s * 0.1, yi = ye + Math.abs(ci - ce) * t - (B2 + 0.05) * k2; beam(W(q, ye - (0.05 + B2 / 2) * k2, ce), W(q, g - (0.05 + B2 / 2) * k2, cu), 0.035, B2, bar); beam(W(q + d * 0.012, ye - 0.026 * k2, ce), W(q + d * 0.012, g - 0.026 * k2, cu), 0.05, 0.055, tip); beam(W((a + q) / 2, ye - (0.05 + B2) * k2 + 0.012, ce), W((a + q) / 2, g - (0.05 + B2) * k2 + 0.012, cu), Math.abs(q - a), 0.018, bar);
          plate([W(q, yb, ce), W(q, ye - 0.03, ce), W(q, yi + 0.06, ci - s * 0.02), W(q, yb, ci)], W(d, 0, 0), bar); } continue; }
      for (const [ce, ye, cu] of [[ca, y0, u], [cb, y1, v]]) { const q = A + d * 0.02; beam(W(q, ye - 0.09, ce), W(q, g - 0.09, cu), 0.045, 0.24, bar); beam(W(q + d * 0.02, ye - 0.0, ce), W(q + d * 0.02, g - 0.0, cu), 0.05, 0.05, bar); beam(W((a + q) / 2, ye - 0.17, ce), W((a + q) / 2, g - 0.17, cu), Math.abs(q - a), 0.02, bar); } }
    for (const [s, c, y, yw, cw, d] of [[0, ca, y0, e0, c0, -1], [1, cb, y1, e1, c1, 1]]) { const E = eaves[s]; if (E) for (const [u, v] of E === 1 ? [[A0, A1]] : E) eave(W(u, y, c), W(v, y, c), W(0, 0, d), o, bar);
      if (walls != null && sides[s]) for (const [u, v] of sides[s] === 1 ? [[a0, a1]] : sides[s]) face(wall, [W(u, walls, cw), W(v, walls, cw), W(v, yw, cw), W(u, yw, cw)], (p) => [(ax === 'x' ? p[0] : p[2]) / 1.2, p[1] / 1.2], W(0, 0, d)); }
    const R = { ax, W, c0, c1, e0, e1, rc, ry, t0, t1 }; roofs.push(R); return R; }
  // ---- a roof with a slope from every side of a shape up to a ridge (or a point: both ends the same)
  function hipped({ pts, ye, top0, top1 = top0, yt, o = 0.35, kind = 'slate', rd = [0x5b6068, 0x474b52], gut = true, skip = [], flatTop = 0, fascia = WHITE, parts = {} }) {
    const cx = (top0[0] + top1[0]) / 2, cz = (top0[1] + top1[1]) / 2, n = pts.length, near = (p) => Math.hypot(p[0] - top0[0], p[1] - top0[1]) <= Math.hypot(p[0] - top1[0], p[1] - top1[1]) ? top0 : top1;
    const E = pts.map((p) => { const q = near(p), d = Math.hypot(p[0] - q[0], p[1] - q[1]), u = (d + o) / d, s = (yt - ye) / d; return { p: [q[0] + (p[0] - q[0]) * u, ye - o * s, q[1] + (p[1] - q[1]) * u], q: [q[0] + (p[0] - q[0]) * flatTop / d, yt, q[1] + (p[1] - q[1]) * flatTop / d], key: q }; });
    const ylow = Math.min(...E.map(e => e.p[1])); for (const e of E) e.p[1] = ylow;
    for (let i = 0; i < n; i++) { const a = E[i], b = E[(i + 1) % n]; if (skip.includes(i)) continue; const P = [a.p, b.p, b.q]; if (Math.hypot(a.q[0] - b.q[0], a.q[2] - b.q[2]) > 1e-3) P.push(a.q); const mx = (a.p[0] + b.p[0]) / 2, mz = (a.p[2] + b.p[2]) / 2, L = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), ux = (b.p[0] - a.p[0]) / L, uz = (b.p[2] - a.p[2]) / L; let ox = uz, oz = -ux; if (ox * (mx - cx) + oz * (mz - cz) < 0) { ox = -ox; oz = -oz; }
      face(kind, P, (q) => { const s = (q[0] - a.p[0]) * ux + (q[2] - a.p[2]) * uz, d = Math.hypot((q[0] - a.p[0]) * ox + (q[2] - a.p[2]) * oz, q[1] - a.p[1]); return [s / 1.2, d / 1.2]; }, [ox, 1, oz]); if (gut) for (const [s, t] of parts[i] || [[0, 1]]) { const on = (w) => a.p.map((v, j) => v + (b.p[j] - v) * w); eave(on(s), on(t), [ox, 0, oz], o, fascia); } }      // (parts: which stretches of a side have a gutter, 0 to 1 along it: none where another roof runs into it)
    for (let i = 0; i < n; i++) if (!(skip.includes(i) && skip.includes((i + n - 1) % n))) ridge([E[i].p[0], E[i].p[1] + 0.03, E[i].p[2]], E[i].q, ...rd);
    if (!flatTop && (top0[0] !== top1[0] || top0[1] !== top1[1])) ridge([top0[0], yt, top0[1]], [top1[0], yt, top1[1]], ...rd);
    if (flatTop) { const P = E.map(e => e.q), g = new THREE.ShapeGeometry(new THREE.Shape(P.map(q => new THREE.Vector2(q[0], -q[2])))); g.rotateX(-Math.PI / 2); g.translate(0, yt + 0.02, 0); col(g, 0xa8a59c); } }
  // ---- a felt flat roof over a shape (corners going round): the kerb, and a white board under it along the edges that are out in the open (edges: which)
  function flat(pts, y, { edges = null, felt = 0x4a4c50, band = WHITE, kerb = 0x1c1d1f, out = 0.14 } = {}) { const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const [a, b] = pts[i], [c, d] = pts[(i + 1) % n]; area += a * d - c * b; }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); col(g, felt);
    for (let i = 0; i < n; i++) { if (edges && !edges.includes(i)) continue; const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n], L = Math.hypot(bx - ax, bz - az), s = Math.sign(area), nx = (bz - az) / L * s, nz = -(bx - ax) / L * s, ux = (bx - ax) / L, uz = (bz - az) / L, P = (d, yy, e) => [[ax + nx * d - ux * e, yy, az + nz * d - uz * e], [bx + nx * d + ux * e, yy, bz + nz * d + uz * e]];
      beam(...P(out, y - 0.08, out), 0.05, 0.2, band); beam(...P(out - 0.03, y + 0.05, out), 0.14, 0.08, kerb); } }

  // ---------------------------------------------------------------- what's on the walls. (x, z): a point of the wall's face; (nx, nz): the way it faces
  const fr = (x, z, nx, nz) => { const ux = -nz, uz = nx; return { ry: Math.atan2(nx, nz), at: (s, d) => [x + ux * s + nx * d, z + uz * s + nz * d] }; };
  const pane = (x, y, z, ry, w, h, tilt = 0, kind = 'glass') => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, i = Math.floor(rnd() * 4); for (let j = 0; j < 4; j++) uv.setXY(j, (i + 0.04 + uv.getX(j) * 0.92) / 4, uv.getY(j)); if (tilt) { g.translate(0, -h / 2, 0); g.rotateX(-tilt); g.translate(0, h / 2, 0); } g.rotateY(ry); g.translate(x, y, z); bag(kind).push(g.toNonIndexed()); };
  // a white plastic casement: so many lights across, a top opener over each (o.top: how much of it, 0 none); open: which of them are propped open
  function win(x, z, nx, nz, y, w, h, panes = 2, { top = 0.34, open = [], lit = true, frame = WHITE, sill = true, glass = 'glass' } = {}) { const { ry, at } = fr(x, z, nx, nz), F = 0.065, b = (ww, hh, s, yy, d = 0.045, dd = 0.09, c = frame) => { const [px, pz] = at(s, d); B(ww, hh, dd, px, yy, pz, c, ry); };
    if (lit) (k.wxWindows = k.wxWindows || []).push({ x: x + nx * 0.055, z: z + nz * 0.055, nx, nz, y, w: w - 0.06, h: h - 0.06 });
    b(w, F, 0, y + h / 2 - F / 2); b(w, F, 0, y - h / 2 + F / 2); b(F, h - 2 * F, -w / 2 + F / 2, y); b(F, h - 2 * F, w / 2 - F / 2, y);
    const pw = (w - F) / panes, yt = y + h / 2 - h * top; for (let i = 1; i < panes; i++) b(0.055, h - 2 * F, -w / 2 + F / 2 + i * pw, y);
    for (let i = 0; i < panes; i++) { const s = -w / 2 + F / 2 + (i + 0.5) * pw, gw = pw - 0.05; if (top) b(gw, 0.05, s, yt);
      const [gx, gz] = at(s, 0.03); pane(gx, top ? (yt + y - h / 2) / 2 : y, gz, ry, gw, top ? yt - (y - h / 2) : h - F, 0, glass);
      if (top) { const o = open.includes(i), th = h * top - F, [tx, tz] = at(s, o ? 0.1 : 0.03), yy = y + h / 2 - F / 2 - th / 2; pane(tx, yy, tz, ry, gw - 0.05, th - 0.05, o ? 0.5 : 0);
        if (o) { const ca = Math.cos(0.5), sa = Math.sin(0.5), put = (ww, hh, s2, dy) => { const g = new THREE.BoxGeometry(ww, hh, 0.045); g.translate(s2, dy - th / 2, 0); g.rotateX(-0.5); g.translate(0, th / 2, 0); g.rotateY(ry); g.translate(tx, yy, tz); col(g, frame); }; put(gw, 0.05, 0, th / 2 - 0.02); put(gw, 0.05, 0, -th / 2 + 0.02); put(0.05, th, -gw / 2 + 0.025, 0); put(0.05, th, gw / 2 - 0.025, 0); void ca; void sa; } } }
    if (sill) b(w + 0.1, 0.045, 0, y - h / 2 - 0.02, 0.075, 0.15); }
  // a leaded, arched light in a timber or white frame (the ground floor of the turret, the pavilions): the tracery drawn as real bars
  function gothic(x, z, nx, nz, y0, w, h, n = 2, c = WHITE) { const { ry, at } = fr(x, z, nx, nz), pw = w / n, bar = (ww, hh, s, yy, dd = 0.07) => { const [px, pz] = at(s, 0.05); B(ww, hh, dd, px, yy, pz, c, ry); }; { const [gx, gz] = at(0, 0.02); pane(gx, y0 + h / 2, gz, ry, w, h); } (k.wxWindows = k.wxWindows || []).push({ x: x + nx * 0.045, z: z + nz * 0.045, nx, nz, y: y0 + h / 2, w: w - 0.06, h: h - 0.06 });
    bar(w + 0.06, 0.07, 0, y0 + 0.035); bar(w + 0.06, 0.07, 0, y0 + h - 0.035); for (let i = 0; i <= n; i++) bar(i % n ? 0.045 : 0.07, h, -w / 2 + i * pw, y0 + h / 2);
    const sp = y0 + h - Math.min(h * 0.4, pw * 1.15), yt = y0 + h - 0.07; for (let i = 0; i < n; i++) for (const d of [1, -1]) { const s0 = -w / 2 + (i + (d > 0 ? 0 : 1)) * pw, N = 5; let p = null;      // (each arch rib springs from one bar and leans over to the top of the next: crossing in the middle, as theirs do)
      for (let j = 0; j <= N; j++) { const t = j / N, s = s0 + d * pw * (1 - Math.cos(t * Math.PI / 2)), yy = sp + (yt - sp) * Math.sin(t * Math.PI / 2), q = at(s, 0.055), P = [q[0], yy, q[1]]; if (p) beam(p, P, 0.035, 0.03, c); p = P; } } }
  // an oriel: a little white bay hung on the boards on two brackets, its own tiled gable
  function oriel(x, z, nx, nz, y, w = 1.28, h = 1.1) { const { ry, at } = fr(x, z, nx, nz), D = 0.48, b = (ww, hh, dd, s, yy, d, c = WHITE) => { const [px, pz] = at(s, d); B(ww, hh, dd, px, yy, pz, c, ry); }, along = Math.abs(nx) > 0.5;
    b(w, 0.12, D, 0, y - h / 2 - 0.08, D / 2); b(w + 0.1, 0.05, D + 0.08, 0, y - h / 2 - 0.01, D / 2 + 0.02); b(w, 0.14, D, 0, y + h / 2 + 0.07, D / 2); for (const s of [-1, 1]) { b(0.1, 0.1, 0.4, s * w * 0.3, y - h / 2 - 0.18, 0.2, 0xe2dfd6); b(0.1, 0.07, 0.26, s * w * 0.3, y - h / 2 - 0.25, 0.13, 0xe2dfd6); }
    { const [px, pz] = at(0, D - 0.06); win(px, pz, nx, nz, y, w, h, 2, { open: rnd() < 0.5 ? [1] : [], sill: false }); } for (const s of [-1, 1]) { const [px, pz] = at(s * (w / 2 - 0.03), D / 2), sx = (at(s, 0)[0] - x), sz = (at(s, 0)[1] - z); win(px, pz, sx, sz, y, D - 0.08, h, 1, { sill: false, lit: false }); }
    const ea = y + h / 2 + 0.12, hw = w / 2 + 0.02, a = (v) => (along ? x : z) + (along ? nx : nz) * v, c = along ? z : x, lo = Math.min(a(0), a(D)), hi = Math.max(a(0), a(D)), front = a(D) > a(0);
    roof({ ax: along ? 'x' : 'z', a0: lo, a1: hi, c0: c - hw, c1: c + hw, e0: ea + 0.2, ry: ea + 0.84, end0: !front, end1: front, o: 0.26, og: 0.16, walls: ea - 0.02, sides: [0, 0] }); }
  // a door: planked, black (or a colour), its frame, handle, and a step
  function door(x, z, nx, nz, { w = 0.92, h = 2.08, c = 0x1f1a18, frame = 0x141414, step = 0.1, leaves = 1, plank = 6, handle = 0xb8bcc2, glass = false } = {}) { const { ry, at } = fr(x, z, nx, nz), W = w * leaves, b = (ww, hh, dd, s, yy, d, cc) => { const [px, pz] = at(s, d); B(ww, hh, dd, px, yy, pz, cc, ry); };
    b(W + 0.16, h + 0.08, 0.06, 0, (h + 0.08) / 2 + step, 0.02, frame); if (step) b(W + 0.3, step, 0.36, 0, step / 2, 0.18, 0x5a5854);
    for (let l = 0; l < leaves; l++) { const s0 = (l - (leaves - 1) / 2) * w; b(w - 0.02, h, 0.04, s0, h / 2 + step, 0.05, c); for (let i = 1; i < plank; i++) b(0.012, h - 0.06, 0.012, s0 - w / 2 + i * w / plank, h / 2 + step, 0.07, 0x0c0b0b); if (glass) { const [gx, gz] = at(s0, 0.078); pane(gx, h * 0.72 + step, gz, ry, w * 0.55, h * 0.34); }
      const hs = s0 + (l === 0 && leaves > 1 ? 1 : -1) * (w / 2 - 0.09); b(0.035, 0.16, 0.02, hs, 1.02 + step, 0.08, handle); b(0.11, 0.022, 0.03, hs + (l === 0 && leaves > 1 ? -1 : 1) * 0.04, 1.05 + step, 0.11, handle); } }
  const pipe = (x, z, y0, y1, nx, nz, c = 0x56585c) => { const px = x + nx * 0.07, pz = z + nz * 0.07; tube([px, y0, pz], [px, y1, pz], 0.034, c, 8); if (y1 > 5) { const q = [x + nx * 0.2, y1 + 0.2, z + nz * 0.2]; tube([px, y1 - 0.01, pz], q, 0.034, c, 8); tube(q, [q[0], y1 + 0.34, q[2]], 0.034, c, 8); } for (let y = y0 + 0.5; y < y1; y += 1.5) { const g = new THREE.CylinderGeometry(0.046, 0.046, 0.06, 8); g.translate(px, y, pz); col(g, c); B(0.1, 0.03, 0.1, x + nx * 0.03, y, z + nz * 0.03, c); } if (y0 < 0.1) tube([px, 0.12, pz], [px + nx * 0.12, 0.03, pz + nz * 0.12], 0.038, c, 8); };
  // solar panels on a roof's slope (side 0 or 1): `n` along by `m` up, the first at a (along) and `up` metres up the slope from the wall
  function solar(R, side, a, up, n, m, { gap = 0.03, flat: lie2 = false } = {}) { const t = side ? R.t1 : R.t0, c = side ? R.c1 : R.c0, e = side ? R.e1 : R.e0, d = side ? -1 : 1, q = Math.hypot(1, t), pw = lie2 ? 1.7 : 1.08, ph = lie2 ? 1.04 : 1.7, S = (s, lift) => { const cc = c + d * s / q, y = e + s * t / q; return [y + lift / q, cc - d * lift * t / q]; };      // (s metres up the slope, lifted off it)
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = a + i * (pw + gap), s = up + j * (ph + gap), [y0, c0] = S(s, 0.11), [y1, c1] = S(s + ph, 0.11), P = [R.W(u, y0, c0), R.W(u + pw, y0, c0), R.W(u + pw, y1, c1), R.W(u, y1, c1)], U = lie2 ? [[0, 0], [0, 1], [1, 1], [1, 0]] : [[0, 0], [1, 0], [1, 1], [0, 1]]; face('solar', P, (p) => U[P.indexOf(p)], R.W(0, 1, -d)); }
    { const [y0, c0] = S(up, 0.06), [y1, c1] = S(up + m * (ph + gap) - gap, 0.06), Z = a + n * (pw + gap) - gap; plate([R.W(a, y0, c0), R.W(Z, y0, c0), R.W(Z, y1, c1), R.W(a, y1, c1)], R.W(0, 1, -d), 0x2c3444, 0.012); }      // (dark between them, not tiles)
    const L = n * (pw + gap), H = m * (ph + gap), [ya, ca] = S(up, 0.05), [yb, cb] = S(up + H, 0.05); for (const [p, r] of [[R.W(a, ya, ca), R.W(a + L, ya, ca)], [R.W(a, yb, cb), R.W(a + L, yb, cb)], [R.W(a, ya, ca), R.W(a, yb, cb)], [R.W(a + L, ya, ca), R.W(a + L, yb, cb)]]) beam(p, r, 0.03, 0.05, 0x4a5058); }

  // everything of one material, one mesh
  function flush() { const made = []; for (const kind in bags) { const L = bags[kind]; if (!L.length) continue; const map = MAPS[kind]; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = Math.max(map.anisotropy || 1, 4); const g = mergeGeometries(L.map(x => x.index ? x.toNonIndexed() : x), false);
    const mt = new THREE.MeshLambertMaterial({ map, side: ['board', 'tile', 'slate', 'dark'].includes(kind) ? THREE.DoubleSide : THREE.FrontSide }); if (kind === 'glass' || kind === 'pale') mt.color.setRGB(1.58, 1.52, 1.46); if (map.userData.lit) mt.color.setRGB(...map.userData.lit); if (SHINY[kind]) sheen(mt, SHINY[kind]); const m = new THREE.Mesh(g, mt); m.name = 'outside: ' + kind; scene.add(m); made.push(m); bags[kind] = []; } return made; }
  return { MAPS, bag, col, B, BV, TB, face, beam, tube, ridge, eave, roof, hipped, flat, win, gothic, oriel, door, pipe, solar, pane, flush, fr };
}
