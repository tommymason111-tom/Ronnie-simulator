// THE LOBBY FROM HIGHER UP (once there are more than four in it): assets/home/hi_* (upright) and hw_* (wide), baked by
// tools/home/high.mjs. Each place draws itself from here (PLACES.<place>.high): the whole building across the top, and open
// ground from it right up to us, with nothing standing where up to twenty people do. js/loadscene/ draws the rest.
//   CAM: one real camera for each shape, the same for all four places, so the lobby's 3D people are seen through it too:
//   pitch (degrees down), h (metres up), f (its lens, in the picture's pixels), cx and cy (where it looks, in the picture)
(function () {
  const CAM = { tall: { W: 1170, H: 2532, f: 2224.25, cx: 585, cy: 1266, pitch: 19.21, h: 3.98, U: 1.083 }, wide: { W: 1920, H: 1200, f: 1904, cx: 960, cy: 600, pitch: 9.774, h: 3.7, U: 1.05 } };
  const rad = Math.PI / 180;
  // where somebody's feet are: x metres across and d metres off along the ground -> [across, down, pixels a metre] (up: that high off it, say the top of their head)
  const spot = (shape, x, d, up = 0) => { const V = CAM[shape], t = V.pitch * rad, h = V.h - up, z = d * Math.cos(t) + h * Math.sin(t), s = V.f / z; return [V.cx + x * s, V.cy + (h * Math.cos(t) - d * Math.sin(t)) * s, s]; };
  // how far off the ground is at y pixels down the picture
  const away = (shape, y) => { const V = CAM[shape], t = V.pitch * rad, k = (y - V.cy) / V.f; return V.h * (Math.cos(t) - k * Math.sin(t)) / (Math.sin(t) + k * Math.cos(t)); };
  // that camera hs metres up in a place's own metres, which are hs / V.h to the people's one (the buildings are that much further off than they look,
  // so all of one fits): o.at [x, z] on the ground comes o.X pixels right of the middle, o.s pixels to the metre, turned o.yaw degrees
  function cam(W, H, hs, o) { const V = CAM[W > H ? 'wide' : 'tall'], q = W / V.W, t = V.pitch * rad, h = hs, d = (V.f / o.s - h * Math.sin(t)) / Math.cos(t), X = o.X / o.s, y = (o.yaw || 0) * rad, c = Math.cos(y), n = Math.sin(y);
    return { f: V.f * q, cx: V.cx * q, cy: V.cy * q, hy: (V.cy - V.f * Math.tan(t)) * q, pitch: V.pitch, h, U: V.U * q, yaw: o.yaw || 0, x: o.at[0] - X * c - d * n, z: o.at[1] + X * n - d * c }; }

  // k: a place's metres to one of the people's; foot: the ground X across and y down the picture, as [across, off] in the place's metres
  const k = (S, wide) => S.cam.h / CAM[wide ? 'wide' : 'tall'].h, foot = (S, wide, X, y) => { const q = wide ? 'wide' : 'tall', d = away(q, y), n = k(S, wide); return [(X - CAM[q].cx) / spot(q, 0, d)[2] * n, d * n]; };

  // ---- a paved way to the door. Everything here is x metres across from the middle of the picture and d metres off (the place's own)
  //   E: [d, left edge, right edge] from us to the door; cw, ch: one block; pal: their colours; bed: between them; kerb, course: its edge
  function way(S, o) { const { P, cam, ink, col, css, lerp, unview, fill, stroke } = S, U = cam.U, { E, pal } = o, z0 = E[0][0], z1 = E[E.length - 1][0], w3 = (p, y = 0) => { const q = unview(p[0], p[1]); return [q[0], y, q[1]]; }, poly = (pts, c) => fill(pts.map(p => w3(p)), c), line = (pts, c, w) => S.gline(pts.map(p => unview(p[0], p[1])), c, w), sc = (d) => P(w3([0, d]));
    const edge = (z, j) => { for (let i = 0; i < E.length - 1; i++) if (z <= E[i + 1][0]) { const q = (z - E[i][0]) / (E[i + 1][0] - E[i][0]), s = q * q * (3 - 2 * q); return lerp(E[i][j], E[i + 1][j], s); } return E[E.length - 1][j]; };
    const zs = []; for (let z = z0; z < z1; z += 0.8) zs.push(z); zs.push(z1); const side = (j, a) => zs.map(z => [edge(z, j) + a, z]), path = [...side(1, 0), ...side(2, 0).reverse()], kerb = o.kerb || '#cfc9bd', X0 = Math.min(...E.map(e => e[1])) - 3, X1 = Math.max(...E.map(e => e[2])) + 1.6;
    poly([...side(1, -0.26), ...side(2, 0.26).reverse()], css(S.mixc([143, 143, 150], S.mood.shadow, 0.75), 0.5)); poly([...side(1, -0.17), ...side(2, 0.17).reverse()], col(kerb, 'ground')); poly(path, col(o.bed, 'ground'));
    S.clipTo(path.map(p => w3(p)), () => { const r = S.rng(6), cw = o.cw, ch = o.ch, N = pal.length, jt = o.joint; let n = 0;
      for (let z = z0; z < z1; z += ch, n++) { const q = sc(z), m = Math.max(o.gap || 0.012, 0.55 * U / q[2]), row = q[1] - sc(z + ch)[1]; if (row < 1.15 * U) { if (n % 3 === 0) poly([[X0, z], [X1, z], [X1, z + ch * 3.2], [X0, z + ch * 3.2]], col(pal[Math.floor(r() * N)], 'ground')); if (row > 0.8 * U) line([[X0, z], [X1, z]], col(jt, 'ground', 0.4), 0.04); continue; }
        const xa = edge(z, 1), xb = edge(z, 2); for (let x = Math.floor(xa / cw) * cw - cw + (n % 2) * cw / 2; x < xb; x += cw) { const v = r(); poly([[x + m, z + m], [x + cw - m, z + m], [x + cw - m, z + ch - m], [x + m, z + ch - m]], col(pal[Math.floor(v * N)], 'ground', 1, 0.94 + r() * 0.12)); if (z < z0 + 13.8 && v > 0.55) line([[x + m * 2, z + ch - m * 1.6], [x + cw * (0.5 + v * 0.4), z + ch - m * 1.6]], col(o.shine || pal[3 % N], 'ground', 0.35), m * 1.1); } }
      if (o.course) for (const j of [1, 2]) { const q = j === 1 ? 1 : -1; poly([...side(j, 0), ...side(j, q * 0.24).reverse()], col(o.course, 'ground')); for (let z = z0; z < z1 - 8; z += 0.23) { const a = edge(z, j); line([[a, z], [a + q * 0.24, z]], col(jt, 'ground', 0.8), Math.max(0.014, 0.7 * U / sc(z)[2])); } stroke(side(j, q * 0.24).map(p => w3(p)), ink(0.55), 1.1 * U); } });
    for (const j of [1, 2]) { const q = j === 1 ? -1 : 1; stroke(side(j, 0).map(p => w3(p)), ink(0.85), 1.7 * U); stroke(side(j, q * 0.17).map(p => w3(p)), ink(0.75), 1.5 * U); for (let z = z0; z < z1 - 10; z += 0.9) line([[edge(z, j), z], [edge(z, j) + q * 0.17, z]], ink(0.55), 0.02); }
    return { edge }; }

  // ---- low lights along both edges of it, just outside: [d, d, ...]; put as the places have it
  function lights(S, ds, edge, put, off = 0.5, k = 1) { const { unview, raw, ink, stroke, cam } = S, dusk = S.mood.lit;
    const one = (x, z) => { const a = (y, w) => [[x - w * k, y * k, z], [x + w * k, y * k, z]], box = (y0, y1, w, c, lw) => S.trim([...a(y0, w), ...a(y1, w).reverse()], c, 'W', lw); S.shadow(x, z, 0.24 * k, 0.16 * k, 0.5); box(0, 0.62, 0.075, '#2b3036', 2); S.fill([...a(0.62, 0.07), ...a(0.8, 0.07).reverse()], raw(dusk ? '#ffe3a0' : '#f3efe2')); box(0.8, 0.88, 0.095, '#2b3036', 1.6); for (const q of [-0.07, 0.07]) stroke([[x + q * k, 0.62 * k, z], [x + q * k, 0.8 * k, z]], ink(), 1.2 * cam.U); if (dusk) S.glow([x, 0.7 * k, z], 0.62 * k, '#ffc56a', 0.6); };
    S.lamps = []; for (const d of ds) for (const j of [1, 2]) { const [x, z] = unview(edge(d, j) + (j === 1 ? -off : off), d); S.lamps.push([x, z]); put(x, z, () => one(x, z)); if (dusk) S.pool(x, z - 0.1, 1.9 * k, 1.7 * k, '#ffb95e', 0.4); } }

  // marks scattered over the ground in front of us: grit, or blades of grass
  const grit = (S, xw, d0, d1, n, cs, r0, seed) => { const r = S.rng(seed), a = 1 / d1, b = 1 / d0; for (let i = 0; i < n; i++) { const d = 1 / S.lerp(a, b, Math.pow(r(), 0.8)), w = S.unview((r() - 0.5) * 2 * xw * d, d); S.gell(w[0], w[1], r0 * (0.5 + r()), r0 * (0.5 + r()) * 1.3, cs[Math.floor(r() * cs.length)]); } };
  const grass = (S, xw, d0, d1, n, seed, skip) => { const r = S.rng(seed), { P, g, col } = S, a = 1 / d1, b = 1 / d0; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const d = 1 / S.lerp(a, b, Math.pow(r(), 0.8)), x = (r() - 0.5) * 2 * xw * d, c = r(), h0 = r(), lean = r() - 0.5; if (skip && skip(x, d)) continue; const w = S.unview(x, d), p = P([w[0], 0, w[1]]), h = p[2] * (0.05 + h0 * 0.07); g.strokeStyle = col(['#5b8a38', '#8fbb5c', '#4c7730'][Math.floor(c * 3)], 'ground', 0.85); g.lineWidth = Math.max(0.7 * S.U, p[2] * 0.016); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + lean * h, p[1] - h); g.stroke(); } };

  window.HIGH = { CAM, cam, spot, away, k, foot, way, lights, grit, grass };
})();
