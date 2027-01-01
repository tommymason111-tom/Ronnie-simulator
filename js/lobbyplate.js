// THE PLATES EVERYBODY STANDS ON IN THE LOBBY (js/lobby3d.js draws them, js/lobbyfit.js says how big: PLATE). The owner, 2026-12-29: "I want a better looking base
// plate below each player". Turned brass with a navy enamel top, a sunburst let into it, a ring of studs, and a strip of warm light round the side that spills on
// the road. Yours is the same one grander: gold on top, and a second step with lamps round it. One waiting for somebody has its lights off; they come on as they step up.
//
//   const P = makePlates()        nothing's on a graphics chip till it's drawn
//   P.scene(big)                  a scene with one plate in it, its top at y = 0 and its middle at 0, 0: light it, and draw it once for each there is
//   P.set(big, { lit, foot, t, mark })  before each drawing: how lit up it is (0 to 1), how much of a shadow whoever's on it leaves (0 to 1), the time, for the lamps, and the
//                                 number the brass leaves in the stencil (0: none; lobby3d.js people). Its light and shadow on the road leave none: they lie over the mates' feet beside it
//   P.textures, P.dispose()
//
// It's one mesh, one picture round and round it 12 times, so a plate's three or four draws and there's nothing to load.
import * as THREE from 'three';

const AROUND = 12, GOLD = '#e8a53a', PALE = '#ffd580', DARK = '#7a460c', NAVY = '#070d36', BLUE = '#1a37b4', CREAM = '#ffdc96';

// ---- the picture: one slice of the plate, its middle at the top and its foot at the bottom. Three of them, the same shape: what colour, what's metal, and what lights up
// BAND: where on it each part is, from (0: the top) to (1)
const BAND = { top: [0, 0.5], ring: [0.5, 0.56], stud: [0.56, 0.68], rim: [0.68, 0.76], side: [0.76, 0.84], strip: [0.84, 0.92], foot: [0.92, 1] };
function pictures(big) {
  const W = 256, H = 512, make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, C = make(), M = make(), E = make();
  const box = (g, [a, b], f) => { g.fillStyle = f; g.fillRect(0, a * H, W, (b - a) * H); }, metal = (rough, on = 1) => `rgb(0,${Math.round(rough * 255)},${Math.round(on * 255)})`;      // (green: how rough, blue: how much of a metal)
  E.fillStyle = '#000'; E.fillRect(0, 0, W, H);
  // the top: a broad ray and a gap in every slice, a line of gold down each side of it. (Bold, because it's seen nearly edge on and two fingers wide: anything finer came out as mud)
  const [t0, t1] = BAND.top, y0 = t0 * H, y1 = t1 * H;
  box(C, BAND.top, big ? GOLD : NAVY); box(M, BAND.top, big ? metal(0.3) : metal(0.22, 0.1));
  const ray = (g, w, from, to, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(W / 2 - w / 2, to * y1); g.lineTo(W / 2 + w / 2, to * y1); g.lineTo(W / 2 + w * 0.42, from * y1); g.lineTo(W / 2 - w * 0.42, from * y1); g.fill(); };
  if (big) { ray(C, 152, 0.24, 1, DARK); ray(C, 136, 0.24, 1, PALE); ray(M, 136, 0.24, 1, metal(0.2)); } else { ray(C, 150, 0.24, 1, GOLD); ray(M, 150, 0.24, 1, metal(0.25)); ray(C, 118, 0.24, 1, BLUE); ray(M, 118, 0.24, 1, metal(0.2, 0.15)); }
  for (const [g, m] of [[C, 0], [M, 1]]) { g.fillStyle = m ? metal(0.3) : big ? NAVY : GOLD; g.fillRect(0, y0, W, y1 * 0.2); g.fillStyle = m ? metal(0.36) : big ? GOLD : NAVY; g.fillRect(0, y0, W, y1 * 0.17); }      // (the boss in the middle)
  // the ring round it, the studs, the rim, and the side down to the road
  for (const k of ['ring', 'rim', 'side', 'foot']) { box(C, BAND[k], k === 'foot' ? '#b67c28' : GOLD); box(M, BAND[k], metal(k === 'foot' ? 0.5 : 0.24)); }
  box(C, BAND.stud, big ? NAVY : '#070c2e'); box(M, BAND.stud, metal(0.35, 0.1)); const sy = (BAND.stud[0] + BAND.stud[1]) / 2 * H; for (const x of [43, 128, 213]) for (const [g, f, r] of [[C, DARK, 23], [C, PALE, 19], [M, metal(0.22), 23]]) { g.fillStyle = f; g.beginPath(); g.ellipse(x, sy, r, r, 0, 0, 7); g.fill(); }
  { const [s0, s1] = BAND.side; for (let x = 0; x < W; x += 12.8) { const g = C.createLinearGradient(x, 0, x + 12.8, 0); g.addColorStop(0, 'rgba(60,34,4,.62)'); g.addColorStop(0.5, 'rgba(255,238,190,.42)'); g.addColorStop(1, 'rgba(60,34,4,.62)'); C.fillStyle = g; C.fillRect(x, s0 * H, 12.8, (s1 - s0) * H); } }      // (fluted, like the edge of a coin)
  box(C, BAND.strip, '#5a4a30'); box(M, BAND.strip, metal(0.5, 0)); box(E, BAND.strip, CREAM);
  const g = C.createLinearGradient(0, BAND.foot[0] * H, 0, H); g.addColorStop(0, 'rgba(30,14,0,0)'); g.addColorStop(1, 'rgba(20,10,4,.75)'); C.fillStyle = g; C.fillRect(0, BAND.foot[0] * H, W, H);
  return [C, M, E].map((q, i) => { const t = new THREE.CanvasTexture(q.canvas); t.wrapS = THREE.RepeatWrapping; t.repeat.set(AROUND, 1); t.anisotropy = 8; if (i !== 1) t.colorSpace = THREE.SRGBColorSpace; return t; });
}

// ---- the shape: a line from the middle of the top out and down to the road, turned round. [how far out, how high, how far out, how high, which part, from, to], metres
function turned(big) {
  const L = [], line = (k, pts) => { const [a, b] = BAND[k], n = pts.length - 1; for (let i = 0; i < n; i++) L.push([...pts[i], ...pts[i + 1], a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); };
  const tier = (R, top, foot, H) => {      // (one step: its rim, its side with the light in it, and its foot)
    line('rim', [[R - 0.042, top], [R - 0.036, top + 0.009], [R - 0.012, top + 0.009], [R - 0.002, top - 0.003]]); const h = H - 0.003;
    line('side', [[R - 0.002, top - 0.003], [R - 0.002, top - 0.003 - h * 0.34], [R - 0.009, top - 0.003 - h * 0.4]]); line('strip', [[R - 0.009, top - 0.003 - h * 0.4], [R - 0.009, top - 0.003 - h * 0.66]]);
    line('foot', [[R - 0.009, top - 0.003 - h * 0.66], [R - 0.001, top - 0.003 - h * 0.71], [R + foot, top - H]]); };
  const R = big ? 0.415 : 0.394, r1 = R - 0.118, r2 = R - 0.088;
  line('top', [[0, 0], [r1, 0]]); line('ring', [[r1, 0], [r1 + 0.007, 0.007], [r2 - 0.007, 0.007], [r2, 0]]); line('stud', [[r2, 0], [R - 0.042, 0]]); tier(R, 0, big ? 0.002 : 0.006, big ? 0.066 : 0.09);
  if (big) { line('stud', [[R + 0.002, -0.066], [0.478, -0.066]]); tier(0.516, -0.066, 0.004, 0.064); }
  const P = [], N = [], U = [], I = [], seg = 96;
  for (const [r0, h0, ra, ha, v0, v1] of L) { const dx = ra - r0, dy = ha - h0, d = Math.hypot(dx, dy) || 1, nr = -dy / d, ny = dx / d, at = P.length / 3;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); for (const [r, h, v] of [[r0, h0, v0], [ra, ha, v1]]) { P.push(r * s, h, r * c); N.push(nr * s, ny, nr * c); U.push(i / seg, 1 - v); } if (i < seg) { const q = at + i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// soft round pictures: what the plate leaves on the road (its own shadow, and its light round that), and what a pair of shoes leave on the plate
function soft(kind) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), m = n / 2, dot = (x, y, r, S, sx = 1, sy = 1) => { g.save(); g.translate(x, y); g.scale(sx, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [k, f] of S) q.addColorStop(k, f); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  if (kind === 'glow') dot(m, m, m, [[0, 'rgba(255,196,96,.9)'], [0.5, 'rgba(255,190,88,.78)'], [0.66, 'rgba(255,176,72,.3)'], [0.84, 'rgba(255,164,60,.08)'], [1, 'rgba(255,160,60,0)']]);
  if (kind === 'road') dot(m, m, m, [[0, 'rgba(3,4,18,.95)'], [0.6, 'rgba(3,4,18,.9)'], [0.74, 'rgba(3,4,18,.45)'], [1, 'rgba(3,4,18,0)']]);
  if (kind === 'feet') { dot(m, m, m * 0.94, [[0, 'rgba(6,5,20,.5)'], [0.5, 'rgba(6,5,20,.26)'], [1, 'rgba(6,5,20,0)']]); for (const s of [-1, 1]) dot(m + s * n * 0.17, m + n * 0.03, n * 0.22, [[0, 'rgba(4,3,16,.85)'], [0.45, 'rgba(4,3,16,.55)'], [1, 'rgba(4,3,16,0)']], 0.8, 1.25); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makePlates() {
  const T = { glow: soft('glow'), road: soft('road'), feet: soft('feet') }, flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), tex = [...Object.values(T)], bulb = new THREE.SphereGeometry(0.0125, 10, 6), junk = [flat, bulb], made = {}, col = new THREE.Color();
  const one = (big) => {
    const sc = new THREE.Scene(), [map, mr, em] = pictures(big), geo = turned(big), R = big ? 0.52 : 0.4, H = big ? 0.13 : 0.09; tex.push(map, mr, em); junk.push(geo);
    const mat = new THREE.MeshStandardMaterial({ map, metalnessMap: mr, roughnessMap: mr, metalness: 1, roughness: 1, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1 }), mesh = new THREE.Mesh(geo, mat); junk.push(mat); sc.add(mesh);
    const lay = (t, s, y, order, sy = s) => { const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), q = new THREE.Mesh(flat, m); q.scale.set(s, 1, sy); q.position.y = y; q.renderOrder = order; junk.push(m); sc.add(q); return q; };
    const road = lay(T.road, R * 2.9, -H, -2), glow = lay(T.glow, R * 3.5, -H + 0.001, -1), feet = lay(T.feet, 0.62, 0.002, 2, 0.5); feet.position.z = 0.03;
    let lamps = null; if (big) { const n = 40, m = new THREE.MeshBasicMaterial({ toneMapped: false }), o = new THREE.Object3D(); lamps = new THREE.InstancedMesh(bulb, m, n); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2; o.position.set(Math.sin(a) * 0.4475, -0.058, Math.cos(a) * 0.4475); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); lamps.setColorAt(i, col.set(CREAM)); } junk.push(m, lamps); sc.add(lamps); }
    return { sc, mat, road, glow, feet, lamps, tick: -1 };
  };
  const get = (big) => made[big ? 1 : 0] || (made[big ? 1 : 0] = one(!!big));
  return {
    scene: (big) => get(big).sc,
    set(big, { lit = 1, foot = 0, t = 0, mark = 0 } = {}) {
      const q = get(big), e = lit * lit * (3 - 2 * lit); q.mat.emissiveIntensity = 0.04 + 1.15 * e; q.mat.color.setScalar(0.5 + 0.5 * e); q.glow.material.opacity = 0.62 * e; q.feet.material.opacity = foot; for (const m of [q.mat, q.lamps && q.lamps.material]) if (m) { m.stencilWrite = !!mark; m.stencilRef = mark; m.stencilZPass = THREE.ReplaceStencilOp; } q.feet.visible = foot > 0.01; q.glow.visible = e > 0.01;
      // (the lamps go round, two on and one off, three steps a second)
      const k = Math.floor(t * 3); if (q.lamps && k !== q.tick) { q.tick = k; for (let i = 0; i < q.lamps.count; i++) q.lamps.setColorAt(i, col.set((i + k) % 4 ? '#ffe9b0' : '#a8641c')); q.lamps.instanceColor.needsUpdate = true; }
    },
    textures: tex, dispose() { for (const t of tex) t.dispose(); for (const j of junk) j.dispose(); },
  };
}
