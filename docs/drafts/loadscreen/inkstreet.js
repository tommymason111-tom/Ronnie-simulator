// INKSTREET: a small comic-ink street renderer for the loading screens (plain canvas 2D, no libraries, no pictures).
// Everything is laid out in metres and drawn through one camera, so roofs meet, eaves line up, lines belong to an edge or a
// material, and any screen shape is just another camera. A place = a file like pub.js that puts blocks, cars and trees down.
//   world: X right, Y up, Z away from the camera. The camera never tilts (verticals stay upright).
//   MASS: a solid thing's faces. Its outer ink line is drawn first and its faces over it, so an outline can never run
//   through a face; painter's order (far to near) then hides whatever is behind.
(function () {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const rng = (s) => { s = (s * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const HEX = {};
  const rgb = (c) => Array.isArray(c) ? c : (HEX[c] || (HEX[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))));
  const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t); };
  const css = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join(',')},${a})`;

  function make(g, W, H, cam, mood) {
    const S = { g, W, H, cam, mood, haze: 0, U: cam.U || Math.min(W, H) / 1080, glows: [] };      // (U: one unit of line on this screen)
    const U = S.U;
    // ---- colour: the time of day's light on a face that looks that way, then the air in between
    const col = (c, face = 'W', a = 1, k = 1) => { let v = rgb(c); const m = mood.mul[face] || mood.mul.W; v = [0, 1, 2].map(i => v[i] * m[i] * k); if (S.haze) v = mixc(v, mood.hazeC, S.haze); return css(v, a); };
    const ink = (a = 1) => css(mixc(mood.ink, mood.hazeC, S.haze * 0.92), a);
    const raw = (c, a = 1) => css(rgb(c), a);
    // ---- the camera
    const P = (p) => { const s = cam.f / Math.max(0.05, p[2]); return [cam.cx + (p[0] - (cam.x || 0)) * s, cam.hy - (p[1] - cam.h) * s, s]; };
    const near = (pts) => { const zn = 0.6; if (pts.every(p => p[2] >= zn)) return pts; const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (a[2] >= zn) o.push(a); if ((a[2] >= zn) !== (b[2] >= zn)) { const t = (zn - a[2]) / (b[2] - a[2]); o.push([0, 1, 2].map(j => lerp(a[j], b[j], t))); } } return o; };
    const path = (pts, close = true) => { const q = (close ? near(pts) : pts).map(P); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); return q; };
    const fill = (pts, c) => { path(pts); g.fillStyle = c; g.fill(); };
    const stroke = (pts, c, lw, close = false) => { path(pts, close); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
    const scale = (z) => cam.f / z;
    const lwAt = (s) => clamp(Math.pow(s / (46 * U), 0.45), 0.55, 2.2) * U;      // (nearer things get a heavier line)
    // ---- frames and planes
    const frame = (bx, bz, deg, by = 0) => { const a = deg * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a); const B = (u, h, v) => [bx + u * sa + v * ca, by + h, bz + u * ca - v * sa]; B.nW = [-sa, 0, -ca]; B.nS = [ca, 0, -sa]; return B; };
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    // a plane: origin, direction along (a), direction up (b); d = out of it towards you
    const plane = (o, pa, pb, face) => { const ex = norm(sub(pa, o)), ey = norm(sub(pb, o)); let n = norm(cross(ex, ey)); const toCam = sub([cam.x || 0, cam.h, 0], o); if (n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2] < 0) n = n.map(v => -v);
      const pl = (a, b, d = 0) => [0, 1, 2].map(i => o[i] + ex[i] * a + ey[i] * b + n[i] * d); pl.face = face; pl.n = n; pl.ex = ex; pl.ey = ey; pl.o = o;
      pl.inv = (p) => { const q = sub(p, o), dab = ex[0] * ey[0] + ex[1] * ey[1] + ex[2] * ey[2], qa = q[0] * ex[0] + q[1] * ex[1] + q[2] * ex[2], qb = q[0] * ey[0] + q[1] * ey[1] + q[2] * ey[2], D = 1 - dab * dab; return [(qa - qb * dab) / D, (qb - qa * dab) / D]; }; return pl; };
    const on = (pl, pts) => pts.map(p => pl(p[0], p[1], p[2] || 0));
    const rect = (pl, a, b, w, h, d = 0) => [pl(a, b, d), pl(a + w, b, d), pl(a + w, b + h, d), pl(a, b + h, d)];
    const bounds = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
    const clipTo = (pts3, f) => { g.save(); path(pts3); g.clip(); f(); g.restore(); };
    const pxm = (pl, a, b) => P(pl(a, b))[2];

    // ---- materials: each is painted inside its own face only
    const MAT = {
      // feather-edged weatherboard: every board catches light along its bottom edge and throws a thin shadow on the next
      boards(pl, pts, o = {}) { const p3 = on(pl, pts), [x0, y0, x1, y1] = bounds(pts), F = pl.face, r = rng(o.seed || 3), c = o.c || '#2b3138', ch = o.ch || 0.2; fill(p3, col(c, F));
        clipTo(p3, () => { const s = pxm(pl, (x0 + x1) / 2, (y0 + y1) / 2), lw = Math.max(0.6 * U, s * 0.022);
          for (let y = y0; y < y1; y += ch) { const v = r(); if (v < 0.5) fill(on(pl, [[x0, y], [x1, y], [x1, y + ch], [x0, y + ch]]), v < 0.25 ? col('#000000', F, 0.13) : col('#7f93a8', F, 0.07));
            stroke([pl(x0, y + 0.028), pl(x1, y + 0.028)], col(o.hi || '#77869a', F, 0.5), lw); stroke([pl(x0, y), pl(x1, y)], col('#05070a', F, 0.95), lw * 1.15);
            for (let x = x0 + r() * 3; x < x1; x += 2.2 + r() * 3) { stroke([pl(x, y), pl(x, y + ch)], col('#05070a', F, 0.8), lw * 0.9); const gx = x + 0.3 + r() * 1.2; stroke([pl(gx, y + ch * 0.55), pl(gx + 0.3 + r() * 0.8, y + ch * 0.55)], col('#90a0b2', F, 0.16), lw * 0.8); } } }); },
      brick(pl, pts, o = {}) { const p3 = on(pl, pts), [x0, y0, x1, y1] = bounds(pts), F = pl.face, r = rng(o.seed || 5), pal = o.pal || ['#c98652', '#d59a63', '#b9703f', '#c07a48', '#dcaa74', '#a95f38'], ch = o.ch || 0.135, bw = o.bw || 0.4; fill(p3, col(o.m || '#dcb68c', F));
        clipTo(p3, () => { const s = pxm(pl, (x0 + x1) / 2, (y0 + y1) / 2), m = Math.max(0.014, 0.7 * U / s); let k = 0;
          for (let y = y0; y < y1; y += ch, k++) for (let x = x0 - (k % 2) * bw / 2; x < x1; x += bw) { fill(rect(pl, x + m, y + m, bw - m * 2, ch - m * 2), col(pal[Math.floor(r() * pal.length)], F, 1, 0.95 + r() * 0.1)); } }); },
      render(pl, pts, o = {}) { const p3 = on(pl, pts), [x0, y0, x1, y1] = bounds(pts), F = pl.face, r = rng(o.seed || 7); fill(p3, col(o.c || '#efe6d8', F)); clipTo(p3, () => { for (let i = 0; i < (x1 - x0) * 3; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); stroke([pl(x, y), pl(x + 0.1 + r() * 0.25, y)], col('#5a4632', F, 0.13), 0.9 * U); } }); },
      // clay plain tiles: staggered courses, each course casting a line on the one below, tiles in several firings
      tiles(pl, pts, o = {}) { const p3 = on(pl, pts), [x0, y0, x1, y1] = bounds(pts), F = pl.face, r = rng(o.seed || 9), pal = o.pal || ['#d9683a', '#cf5c31', '#e27a47', '#c4522b', '#e08a55', '#b84b2a'], ch = o.ch || 0.27, bw = o.bw || 0.25; fill(p3, col(pal[0], F));
        clipTo(p3, () => { const s = pxm(pl, (x0 + x1) / 2, (y0 + y1) / 2), lw = Math.max(0.6 * U, s * 0.02); let k = 0;
          for (let y = y0; y < y1; y += ch, k++) { for (let x = x0 - (k % 2) * bw / 2; x < x1; x += bw) { const v = r(); if (v < 0.62) fill(rect(pl, x, y, bw, ch), col(pal[1 + Math.floor(r() * (pal.length - 1))], F, 0.85)); stroke([pl(x, y), pl(x, y + ch * 0.8)], col('#6e2510', F, 0.34), lw * 0.7);
              if (v > 0.992 && !o.clean) fill(rect(pl, x + 0.02, y, bw * 0.8, ch * 0.3), col('#8d9a4a', F, 0.7)); }
            stroke([pl(x0, y), pl(x1, y)], col('#6e2510', F, 0.78), lw * 1.15); stroke([pl(x0, y + 0.035), pl(x1, y + 0.035)], col('#ffb98a', F, 0.36), lw * 0.8); } }); },
      flat(pl, pts, o = {}) { fill(on(pl, pts), col(o.c, pl.face)); },
    };
    // a solid: the outer line of all its faces first, then the faces, then the edges asked for
    function mass(faces, o = {}) { const s = o.s || P(faces[0].pl(faces[0].pts[0][0], faces[0].pts[0][1]))[2], lw = lwAt(s) * (o.lw || 3.1); g.lineJoin = 'round'; g.lineCap = 'round';
      for (const f of faces) { path(on(f.pl, f.pts)); g.strokeStyle = ink(); g.lineWidth = lw * 2; g.stroke(); }
      for (const f of faces) { (MAT[f.mat] || MAT.flat)(f.pl, f.pts, f); if (f.edge === 0) continue; path(on(f.pl, f.pts)); g.strokeStyle = ink(); g.lineWidth = lw * (f.edge || 0.62); g.stroke(); } }
    // a flat trim (fascia, bargeboard, sill, sign board): its own fill and its own line
    const trim = (pts3, c, face, lw = 1.5) => { path(pts3); g.fillStyle = col(c, face); g.fill(); if (lw) { const s = P(pts3[0])[2]; g.strokeStyle = ink(); g.lineWidth = lwAt(s) * lw; g.lineJoin = 'round'; g.stroke(); } };
    const shadeOn = (pl, pts, a = 0.3) => fill(on(pl, pts), css(mood.shadow, a * (1 - S.haze)));
    // a run of rounded ridge tiles between two points
    function ridge(p0, p1, o = {}) { const n = Math.max(2, Math.round(Math.hypot(...sub(p1, p0)) / 0.42)), r = rng(o.seed || 4), h = o.h || 0.17, F = o.face || 'roofW'; g.lineJoin = 'round';
      const up = (t, d) => { const p = [0, 1, 2].map(i => lerp(p0[i], p1[i], t)); p[1] += d; return p; };
      path([up(0, -h * 0.55), up(1, -h * 0.55), up(1, h * 0.5), up(0, h * 0.5)]); g.strokeStyle = ink(); g.lineWidth = lwAt(P(p0)[2]) * 4.4; g.stroke();
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; fill([up(a, -h * 0.55), up(b, -h * 0.55), up(b, h * 0.5), up(a, h * 0.5)], col(['#b9502c', '#a94526', '#c65c35'][Math.floor(r() * 3)], F)); stroke([up(a + 0.1 / n, h * 0.18), up(b - 0.1 / n, h * 0.18)], col('#ffb98a', F, 0.45), lwAt(P(p0)[2]) * 1.1); if (i) stroke([up(a, -h * 0.55), up(a, h * 0.5)], ink(0.75), lwAt(P(p0)[2]) * 1.1); } }
    // text painted on a plane, letter by letter in perspective
    function text(pl, str, a, b, h, fnt, c, o = {}) { const px = 100; g.save(); g.font = fnt.replace('$', px); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const sp = (o.sp || 0) * px, chs = [...str], ws = chs.map(x => g.measureText(x).width + sp), tot = ws.reduce((x, y) => x + y, 0) - sp, k = h / (px * 0.72); let sx = 1; if (o.max && tot * k > o.max) sx = o.max / (tot * k); let x = a - (o.align === 'left' ? 0 : tot * k * sx / 2);
      const T0 = g.getTransform();
      const runs = (dx, dy, fillc, strokec, lw) => { let xx = x; chs.forEach((ch, i) => { const e = 0.01, p0 = P(pl(xx + dx, b + dy, o.d || 0)), px1 = P(pl(xx + dx + e, b + dy, o.d || 0)), py1 = P(pl(xx + dx, b + dy + e, o.d || 0)); g.setTransform(T0); g.transform((px1[0] - p0[0]) / e * k * sx, (px1[1] - p0[1]) / e * k * sx, -(py1[0] - p0[0]) / e * k, -(py1[1] - p0[1]) / e * k, p0[0], p0[1]); if (strokec) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = strokec; g.strokeText(ch, 0, 0); } if (fillc) { g.fillStyle = fillc; g.fillText(ch, 0, 0); } xx += ws[i] * k * sx; }); };
      if (o.shadow) runs(o.shadow, -o.shadow, o.shadowC || ink(0.9), o.shadowC || ink(0.9), 6); if (o.stroke) runs(0, 0, null, o.strokeC || ink(), o.stroke); runs(0, 0, c); g.setTransform(T0); g.restore(); }

    // ---- windows and doors
    // white uPVC: frame, glazing bars, a sill; the glass has the sky in it by day, a lit room at dusk (o.lit), curtains, someone in (o.who)
    function win(pl, a, b, w, h, o = {}) { const F = pl.face, r = rng(Math.round((a + 50) * 97 + b * 31)), cols = o.cols || 2, fw = o.fw || 0.075, s = pxm(pl, a, b), lw = lwAt(s), lit = o.lit && mood.lit, fc = o.frame || '#f6f5ef';
      shadeOn(pl, [[a - 0.02, b - 0.2], [a + w + 0.12, b - 0.2], [a + w + 0.12, b + h - 0.1], [a - 0.02, b + h - 0.1]], 0.35);
      trim(rect(pl, a - fw, b - fw, w + fw * 2, h + fw * 2, 0.03), fc, F, 1.9);
      const gl = rect(pl, a, b, w, h, 0.03); path(gl); g.fillStyle = lit ? raw('#ffcf6b') : col(o.glass || '#5f86a6', F); g.fill();
      clipTo(gl, () => { const q = (x, y) => pl(a + x * w, b + y * h, 0.03);
        if (lit) { fill([q(0, 0), q(1, 0), q(1, 0.4), q(0, 0.4)], raw('#f29a3a', 0.45)); fill([q(0, 0.7), q(1, 0.7), q(1, 1), q(0, 1)], raw('#ffeeb0', 0.75)); }
        else { fill([q(0, 0.45), q(1, 0.62), q(1, 1), q(0, 1)], col('#a9d2ee', F, 0.85)); fill([q(0, 0), q(1, 0), q(1, 0.22), q(0, 0.16)], col('#27394a', F, 0.45)); }
        if (o.net !== 0) for (const sd of [0, 1]) { const c = lit ? '#d9743a' : (o.curtain || '#e9ded0'), x = sd ? 0.84 : 0, cw = 0.16; fill([q(x, 0), q(x + cw, 0), q(sd ? 1 : 0.2, 1), q(sd ? 0.8 : 0, 1)], lit ? raw(c, 0.8) : col(c, F, 0.75)); stroke([q(sd ? 0.9 : 0.08, 0), q(sd ? 0.92 : 0.09, 1)], lit ? raw('#8a3a1a', 0.5) : col('#8f8472', F, 0.7), lw * 0.8); }
        if (o.who && lit) { const c = raw('#5a2414', 0.92), cx = o.who === 2 ? 0.34 : 0.6; for (const x of o.who === 2 ? [0.32, 0.66] : [cx]) { const p = P(q(x, o.open ? 0.36 : 0.6)), rr = h * s * 0.125, bt = P(q(x, 0))[1] + 2; g.fillStyle = c; g.beginPath(); g.ellipse(p[0], p[1], rr * 0.82, rr, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(p[0] - rr * 0.36, p[1] + rr * 0.6); g.lineTo(p[0] - rr * 0.4, p[1] + rr * 1.25); g.quadraticCurveTo(p[0] - rr * 1.75, p[1] + rr * 1.4, p[0] - rr * 1.85, p[1] + rr * 2.6); g.lineTo(p[0] - rr * 1.8, bt); g.lineTo(p[0] + rr * 1.8, bt); g.lineTo(p[0] + rr * 1.85, p[1] + rr * 2.6); g.quadraticCurveTo(p[0] + rr * 1.75, p[1] + rr * 1.4, p[0] + rr * 0.4, p[1] + rr * 1.25); g.lineTo(p[0] + rr * 0.36, p[1] + rr * 0.6); g.closePath(); g.fill(); } }
        if (!lit) for (const x of [0.12, 0.3]) fill([q(x, 0), q(x + 0.09, 0), q(x + 0.42, 1), q(x + 0.33, 1)], raw('#ffffff', 0.26 * (1 - S.haze)));
        fill([q(0, 0.93), q(1, 0.93), q(1, 1), q(0, 1)], css(mood.shadow, lit ? 0.12 : 0.3)); });
      path(gl); g.strokeStyle = ink(0.85); g.lineWidth = lw * 1.05; g.stroke();
      for (let i = 1; i < cols; i++) { const x = a + w * i / cols - fw * 0.45; path(rect(pl, x, b, fw * 0.9, h, 0.03)); g.fillStyle = col(fc, F); g.fill(); stroke([pl(x, b, 0.03), pl(x, b + h, 0.03)], ink(0.8), lw * 0.8); stroke([pl(x + fw * 0.9, b, 0.03), pl(x + fw * 0.9, b + h, 0.03)], ink(0.8), lw * 0.8); }
      if (o.trans) { const y = b + h * o.trans - fw * 0.4; path(rect(pl, a, y, w, fw * 0.8, 0.03)); g.fillStyle = col(fc, F); g.fill(); stroke([pl(a, y, 0.03), pl(a + w, y, 0.03)], ink(0.8), lw * 0.8); stroke([pl(a, y + fw * 0.8, 0.03), pl(a + w, y + fw * 0.8, 0.03)], ink(0.8), lw * 0.8); }
      if (o.open) for (const i of o.open) { const x = a + w * i / cols + 0.03, ww = w / cols - 0.06, y1 = b + h - 0.02, y0 = b + h * (o.trans || 0.55), q = [pl(x, y1, 0.05), pl(x + ww, y1, 0.05), pl(x + ww, y0 + 0.12, 0.42), pl(x, y0 + 0.12, 0.42)]; fill(rect(pl, x, y0, ww, y1 - y0, 0.035), lit ? raw('#ffe9a8') : col('#22303c', F)); path(q); g.fillStyle = col(fc, F); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.stroke(); const m = (t, u) => [0, 1, 2].map(j => lerp(lerp(q[0][j], q[1][j], t), lerp(q[3][j], q[2][j], t), u)); path([m(0.12, 0.16), m(0.88, 0.16), m(0.88, 0.84), m(0.12, 0.84)]); g.fillStyle = lit ? raw('#ffdf95') : col('#b7dbf0', F); g.fill(); g.lineWidth = lw * 0.8; g.stroke(); }      // (a top light pushed open, as in the photos)
      if (o.sill !== 0) trim([pl(a - fw * 1.6, b - fw * 2.3, 0.16), pl(a + w + fw * 1.6, b - fw * 2.3, 0.16), pl(a + w + fw * 1.6, b - fw * 1.0, 0.16), pl(a - fw * 1.6, b - fw * 1.0, 0.16)], fc, F, 1.3);
      if (lit) S.glows.push([P(pl(a + w / 2, b + h / 2)), Math.max(w, h) * s * (o.gl || 1.15), '#ffb347', 0.24 * (1 - S.haze)]); }
    function door(pl, a, w, h, o = {}) { const F = pl.face, s = pxm(pl, a, 0), lw = lwAt(s), c = o.c || '#4a2a20'; trim(rect(pl, a - 0.09, 0, w + 0.18, h + 0.09, 0.02), o.frame || '#2a1812', F, 1.7); trim(rect(pl, a, 0, w, h, 0.02), c, F, 1.2); const n = o.dbl ? 2 : 1, ww = w / n;
      for (let i = 0; i < n; i++) { const x = a + ww * i; if (o.glass) { path(rect(pl, x + ww * 0.18, h * 0.45, ww * 0.64, h * 0.42, 0.02)); g.fillStyle = mood.lit ? raw('#ffc65e') : col('#5d7f97', F); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw; g.stroke(); } else for (const y of [0.1, 0.55]) { path(rect(pl, x + ww * 0.16, h * y, ww * 0.68, h * 0.34, 0.02)); g.strokeStyle = ink(0.55); g.lineWidth = lw * 0.9; g.stroke(); }
        const k = P(pl(x + (i ? 0.13 : ww - 0.13), h * 0.45, 0.05)); g.fillStyle = col('#e8c25a', F); g.beginPath(); g.arc(k[0], k[1], s * 0.045, 0, TAU); g.fill(); if (i) stroke([pl(x, 0, 0.02), pl(x, h, 0.02)], ink(), lw * 1.2); } }
    function pipe(pl, a, y0, y1, o = {}) { const s = pxm(pl, a, (y0 + y1) / 2), w = 0.09; path([pl(a, y0, 0.1), pl(a, y1, 0.1)], false); g.lineCap = 'butt'; g.strokeStyle = ink(); g.lineWidth = s * w + lwAt(s) * 2; g.stroke(); g.strokeStyle = col(o.c || '#3a414b', pl.face); g.lineWidth = s * w; g.stroke(); stroke([pl(a - 0.02, y0, 0.1), pl(a - 0.02, y1, 0.1)], col('#8d9aa8', pl.face, 0.6), s * 0.02); for (let y = y0 + 0.9; y < y1 - 0.3; y += 1.6) stroke([pl(a - 0.09, y, 0.1), pl(a + 0.09, y, 0.1)], ink(), s * 0.05); g.lineCap = 'round'; }

    // ---- ground (flat on y = 0 unless o.y)
    const gp = (x, z, y = 0) => [x, y, z];
    const gpoly = (pts, c, y = 0) => fill(pts.map(p => gp(p[0], p[1], y)), c);
    const gline = (pts, c, w, y = 0) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2; fill([gp(x0 + nx, z0 + nz, y), gp(x1 + nx, z1 + nz, y), gp(x1 - nx, z1 - nz, y), gp(x0 - nx, z0 - nz, y)], c); } };      // (a painted line w metres wide lying on the ground)
    const gell = (x, z, rx, rz, c, y = 0) => { const p = P(gp(x, z, y)), q = P(gp(x, z - rz, y)), q2 = P(gp(x, z + rz, y)); g.fillStyle = c; g.beginPath(); g.ellipse(p[0], (q[1] + q2[1]) / 2, rx * p[2], Math.max(0.5, Math.abs(q[1] - q2[1]) / 2), 0, 0, TAU); g.fill(); };
    // soft contact shadow, a bit away from the light
    const shadow = (x, z, rx, rz, a = 0.4) => { for (let i = 0; i < 4; i++) gell(x + rx * 0.12, z, rx * (1.12 - i * 0.12), rz * (1.12 - i * 0.12), css(mood.shadow, a * 0.34)); };
    const speckle = (x0, x1, z0, z1, n, cs, r0, seed = 21) => { const r = rng(seed); for (let i = 0; i < n; i++) { const s0 = cam.f / z1, s1 = cam.f / z0, s = Math.sqrt(lerp(s0 * s0, s1 * s1, r())), z = cam.f / s, x = lerp(x0, x1, r()); gell(x, z, r0 * (0.5 + r()), r0 * (0.5 + r()) * 1.3, cs[Math.floor(r() * cs.length)]); } };

    // ---- things that grow: clumps of scalloped leaves, one ink line round the outside
    const lobe = (x, y, r, rd, n = 11) => { g.moveTo(x + r, y); const a0 = rd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, b = a0 + (i + 1) / n * TAU, m = (a + b) / 2, k = 1.16 + rd() * 0.1; if (!i) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.quadraticCurveTo(x + Math.cos(m) * r * k * 1.08, y + Math.sin(m) * r * k * 1.08, x + Math.cos(b) * r, y + Math.sin(b) * r); } g.closePath(); };
    function foliage(lobes, pal, o = {}) { const r0 = rng(o.seed || 2), lw = (o.lw || 3) * U * (o.lk || 1), F = o.face || 'leaf', seeds = lobes.map(() => Math.floor(r0() * 1e6)); g.lineJoin = 'round';
      const all = (dx, dy, k) => { g.beginPath(); lobes.forEach((l, i) => lobe(l[0] + dx * l[2], l[1] + dy * l[2], l[2] * k, rng(seeds[i]), o.n || 11)); };
      g.fillStyle = ink(); g.strokeStyle = ink(); all(0, 0, 1); g.lineWidth = lw * 2; g.stroke(); g.fillStyle = col(pal[0], F); g.fill();
      g.save(); all(0, 0, 1); g.clip(); const rr = rng((o.seed || 2) + 9);
      // each clump: its lit side up and to the left, its own dark underside
      lobes.forEach((l, i) => { g.fillStyle = col(pal[0], F); g.beginPath(); lobe(l[0], l[1], l[2], rng(seeds[i]), o.n || 11); g.fill(); g.fillStyle = col(pal[1], F); g.beginPath(); lobe(l[0] - l[2] * 0.1, l[1] - l[2] * 0.16, l[2] * 0.82, rng(seeds[i] + 1), o.n || 11); g.fill(); g.fillStyle = col(pal[2], F); g.beginPath(); lobe(l[0] - l[2] * 0.22, l[1] - l[2] * 0.34, l[2] * 0.5, rng(seeds[i] + 2), 9); g.fill();
        const n = Math.round((o.leaf || 26)), q = o.lsz || Math.max(1.6 * U, l[2] * 0.075); for (let j = 0; j < n; j++) { const a = rr() * TAU, d = Math.sqrt(rr()) * l[2] * 0.95, x = l[0] + Math.cos(a) * d, y = l[1] + Math.sin(a) * d, up = (y - l[1]) / l[2] + (x - l[0]) / l[2] * 0.5; g.fillStyle = col(up < -0.1 ? pal[3] : up < 0.45 ? pal[rr() < 0.5 ? 2 : 0] : pal[4] || pal[0], F, 0.95); g.beginPath(); g.ellipse(x, y, q * (0.8 + rr() * 0.6), q * 0.55, -0.7 + rr() * 1.4, 0, TAU); g.fill(); } });
      g.restore(); }
    const GREEN = ['#2f6b2c', '#478c36', '#69ab42', '#94cc58', '#1f4d25'], DARKG = ['#1f5230', '#2f6d3a', '#458a45', '#6aac58', '#143a24'], RED = ['#5a1f33', '#7c2b44', '#9d3f58', '#c26478', '#3d1424'], LIME = ['#4f8a2c', '#74ae38', '#9ccb4c', '#c9e77c', '#38691f'], AUT = ['#9a5a22', '#c67c2c', '#e0a040', '#f3c76a', '#6e3d18'];
    const PAL = { GREEN, DARKG, RED, LIME, AUT };
    function tree(x, z, h, o = {}) { const p = P(gp(x, z)), s = p[2], r = rng(o.seed || 1), H0 = h * s, w = (o.w || h * 0.62) * s, tx = p[0], ty = p[1], tw = Math.max(2 * U, h * 0.035 * s), pal = PAL[o.pal || 'GREEN'], lw = lwAt(s) * 0.95 / U; if (!o.nosh) shadow(x + 0.3, z, h * 0.26, 0.5, 0.4 * (1 - S.haze));
      const cy = ty - H0 * 0.62, bark = col('#6b4a34', 'leaf'); g.lineCap = 'round'; const limb = (x0, y0, x1, y1, w0, c) => { g.strokeStyle = c; g.lineWidth = w0; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + (y1 - y0) * 0.6, x1, y1); g.stroke(); };
      for (const [c, e] of [[ink(), lw * 2 * U], [bark, 0]]) { limb(tx, ty, tx, cy, tw * 1.5 + e * 1.2, c); limb(tx, ty - H0 * 0.22, tx - w * 0.22, cy, tw * 0.8 + e, c); limb(tx, ty - H0 * 0.27, tx + w * 0.24, cy, tw * 0.75 + e, c); }
      stroke([gp(x - 0.01 * h, z), gp(x - 0.01 * h, z, h * 0.3)], col('#a07a58', 'leaf', 0.8), tw * 0.3);
      const L = []; const n = o.n || 13; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.5, d = 0.62 + r() * 0.3; L.push([tx + Math.cos(a) * w * 0.5 * d, cy + Math.sin(a) * H0 * 0.33 * d, w * (0.17 + r() * 0.07)]); } for (let i = 0; i < 6; i++) L.push([tx + (r() - 0.5) * w * 0.55, cy + (r() - 0.55) * H0 * 0.38, w * (0.17 + r() * 0.06)]); L.sort((a, b) => b[1] - a[1] ? a[1] - b[1] : 0); L.reverse(); foliage(L.reverse(), pal, { seed: o.seed || 1, lk: lw, leaf: o.leaf || 26 }); }
    function conifer(x, z, h, o = {}) { const p = P(gp(x, z)), s = p[2], r = rng(o.seed || 1), H0 = h * s, w = (o.w || h * 0.5) * s, n = o.tiers || 8, lw = lwAt(s) * 2.6, pal = PAL.DARKG; shadow(x + 0.2, z, h * 0.22, 0.45, 0.4); trim([gp(x - 0.12, z), gp(x + 0.12, z), gp(x + 0.1, z, h * 0.2), gp(x - 0.1, z, h * 0.2)], '#5a3d2a', 'leaf', 2); const T = [];
      for (let i = 0; i < n; i++) { const t = i / n, y = p[1] - H0 * (0.08 + t * 0.8), hw = w * 0.5 * (1 - t * 0.86) * (0.86 + r() * 0.24), top = y - H0 * 0.24 * (1 - t * 0.35), pts = [[p[0], top]]; const m = 5; for (let j = 1; j <= m; j++) { const e = j / m; pts.push([p[0] + hw * e * (0.98 + r() * 0.08), lerp(top, y, Math.pow(e, 0.8)) + hw * 0.1 * r()], [p[0] + hw * (e - 0.07), lerp(top, y, e) + hw * 0.09]); } for (let j = m; j >= 1; j--) { const e = j / m; pts.push([p[0] - hw * (e - 0.07), lerp(top, y, e) + hw * 0.09], [p[0] - hw * e * (0.98 + r() * 0.08), lerp(top, y, Math.pow(e, 0.8)) + hw * 0.1 * r()]); } T.push([pts, y, top, hw]); }
      const pth = (q) => { g.beginPath(); q.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); }; g.lineJoin = 'round'; for (const t of T) { pth(t[0]); g.strokeStyle = ink(); g.lineWidth = lw * 2; g.stroke(); }
      T.forEach(([pts, y, top, hw], i) => { pth(pts); g.fillStyle = col(pal[i % 2 ? 1 : 0], 'leaf'); g.fill(); g.save(); g.clip(); for (let j = 0; j < 46; j++) { const a = r() * 2 - 1, yy = lerp(top, y, Math.sqrt(r())), xx = p[0] + a * hw; g.strokeStyle = col(a < 0.1 ? pal[3] : pal[4], 'leaf', 0.75); g.lineWidth = Math.max(U, s * 0.03); g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + a * hw * 0.16, yy + hw * 0.1); g.stroke(); } g.restore(); }); }
    // a clipped hedge or a loose shrub from x0 to x1 at depth z, h tall
    function hedge(x0, x1, z, h, o = {}) { const s = scale(z), r = rng(o.seed || 1), y = P(gp(0, z, o.y || 0))[1], a = P(gp(x0, z))[0], b = P(gp(x1, z))[0], rr = h * s * (o.r || 0.36), L = [], n = Math.max(1, Math.round((b - a) / (rr * 1.05))); for (let i = 0; i <= n; i++) for (const k of [0.98, 0.5, 0.12]) { const ed = o.loose ? 1 - Math.abs(i / n - 0.5) * 0.7 * (1 - 0 * k) : 1; const yy = y - h * s * k * ed + rr * 0.9; if (yy > y - rr * 0.3 + 0.01 && k > 0.2) continue; L.push([lerp(a + rr * 0.6, b - rr * 0.6, i / n) + (r() - 0.5) * rr * 0.5, Math.min(yy + (r() - 0.5) * rr * 0.3, y - rr * 0.55), rr * (0.86 + r() * 0.28)]); }
      if (!o.nosh) gpoly([[x0 + 0.1, z - 0.18], [x1 + 0.25, z - 0.18], [x1 + 0.2, z + 0.2], [x0, z + 0.2]], css(mood.shadow, 0.4 * (1 - S.haze)), o.y || 0); g.save(); g.beginPath(); g.rect(-50, -50, W + 100, y + 50 + 2 * U); g.clip(); foliage(L, PAL[o.pal || 'GREEN'], { seed: o.seed, lk: lwAt(s) * 0.95 / U, leaf: o.leaf || 20 }); g.restore();
      if (o.flowers) for (let i = 0; i < o.flowers * (x1 - x0); i++) { const l = L[Math.floor(r() * L.length)], X = l[0] + (r() - 0.5) * l[2] * 1.5, Y = l[1] + (r() - 0.7) * l[2] * 1.2, q = s * 0.055; if (Y > y - 4 * U) continue; g.fillStyle = col(o.fc ? o.fc[i % o.fc.length] : '#ff7fb4', 'leaf'); g.strokeStyle = ink(0.8); g.lineWidth = lwAt(s) * 0.7; g.beginPath(); for (let j = 0; j < 5; j++) { const t = j / 5 * TAU; g.moveTo(X + Math.cos(t) * q * 0.8 + q * 0.6, Y + Math.sin(t) * q * 0.8); g.arc(X + Math.cos(t) * q * 0.8, Y + Math.sin(t) * q * 0.8, q * 0.6, 0, TAU); } g.stroke(); g.fill(); g.fillStyle = col('#ffe07a', 'leaf'); g.beginPath(); g.arc(X, Y, q * 0.4, 0, TAU); g.fill(); } }
    // a spiky seaside cordyline / long grasses
    function spikes(x, z, h, o = {}) { const p = P(gp(x, z, o.y || 0)), s = p[2], r = rng(o.seed || 1), n = o.n || 34, A = []; for (let i = 0; i < n; i++) A.push([(r() - 0.5) * 2.5, 0.65 + r() * 0.45]); A.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])); g.lineJoin = 'round'; g.lineCap = 'round';
      const bl = ([a, k], e, c) => { const L = h * s * k, ex = p[0] + Math.sin(a) * L, ey = p[1] - Math.cos(a) * L + Math.abs(a) * L * 0.22, mx = p[0] + Math.sin(a * 0.6) * L * 0.62, my = p[1] - Math.cos(a * 0.6) * L * 0.72, w = s * 0.045 * h; g.beginPath(); g.moveTo(p[0] - w, p[1]); g.quadraticCurveTo(mx - w, my, ex, ey); g.quadraticCurveTo(mx + w, my, p[0] + w, p[1]); g.closePath(); if (e) { g.strokeStyle = ink(); g.lineWidth = e; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
      for (const a of A) { bl(a, lwAt(s) * 2.4); bl(a, 0, col([...(o.pal ? PAL[o.pal] : LIME)][Math.floor(r() * 4)], 'leaf')); } }

    // ---- CARS: a real car's shape in metres (side profile stations and widths), so any angle works; light by which way each panel looks
    const CARS = {
      hatch: { L: 4.05, W: 0.88, st: [[0, 0.74, 0.9], [0.1, 0.9, 0.97], [0.3, 0.96, 0.99], [1.2, 1, 0.99], [2.9, 1, 0.97], [3.35, 0.98, 0.9], [3.78, 0.93, 0.8], [3.98, 0.84, 0.68], [4.05, 0.72, 0.6]], cab: { b0: 0.12, r0: 0.62, r1: 2.02, b1: 3.02, y: 1.47 }, wh: [0.68, 3.26], r: 0.32, post: [1.52] },
      suv: { L: 4.6, W: 0.94, st: [[0, 0.86, 1.0], [0.08, 0.95, 1.08], [0.3, 0.98, 1.1], [1.4, 1, 1.1], [3.1, 1, 1.08], [3.6, 0.99, 1.04], [4.3, 0.95, 0.98], [4.52, 0.88, 0.88], [4.6, 0.78, 0.7]], cab: { b0: 0.06, r0: 0.34, r1: 2.65, b1: 3.28, y: 1.8 }, wh: [0.82, 3.72], r: 0.39, post: [1.2, 2.2], roofc: 1 },
      saloon: { L: 4.6, W: 0.9, st: [[0, 0.78, 0.86], [0.1, 0.9, 0.95], [0.6, 0.97, 0.99], [1.4, 1, 0.98], [3.2, 1, 0.95], [3.8, 0.98, 0.87], [4.3, 0.92, 0.77], [4.52, 0.83, 0.66], [4.6, 0.72, 0.58]], cab: { b0: 0.62, r0: 1.32, r1: 2.42, b1: 3.36, y: 1.42 }, wh: [0.88, 3.72], r: 0.33, post: [1.98] },
      van: { L: 4.7, W: 0.93, st: [[0, 0.94, 1.12], [0.05, 1, 1.12], [0.4, 1, 1.12], [2.4, 1, 1.12], [3.5, 1, 1.08], [4.0, 0.99, 1.02], [4.45, 0.95, 0.9], [4.62, 0.86, 0.76], [4.7, 0.76, 0.62]], cab: { b0: 0.02, r0: 0.08, r1: 2.95, b1: 3.72, y: 1.95 }, wh: [0.85, 3.8], r: 0.34, post: [2.35], panel: 2.35 },
    };
    // x, z: the middle of the car on the ground; deg: the way it's pointing (0 = to the right, 90 = away from you, -90 = at you)
    function car(kind, x, z, deg, paint, o = {}) { const K = CARS[kind], a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), hw = K.W; const Q = (l, y, w) => { const q = l - K.L / 2; return [x + q * ca + w * sa, y, z + q * sa - w * ca]; };
      const cp = [cam.x || 0, cam.h, 0], s = scale(z), lw = lwAt(s), base = rgb(paint), Ld = norm(mood.sun);
      const lit = (pts) => { let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); const c = pts.reduce((m, p) => m.map((v, i) => v + p[i] / pts.length), [0, 0, 0]), mid = Q(K.L / 2, 0.6, 0); if (n[0] * (c[0] - mid[0]) + n[1] * (c[1] - mid[1]) + n[2] * (c[2] - mid[2]) < 0) n = n.map(v => -v); const vis = n[0] * (cp[0] - c[0]) + n[1] * (cp[1] - c[1]) + n[2] * (cp[2] - c[2]) > 0, d = n[0] * Ld[0] + n[1] * Ld[1] + n[2] * Ld[2]; return [vis, d, n]; };
      const tone = (d, n) => { const k = d > 0.72 ? 1.2 : d > 0.45 ? 1.06 : d > 0.12 ? 0.92 : d > -0.2 ? 0.74 : 0.6; return mixc(base, [255, 255, 255], n[1] > 0.6 ? 0.2 : 0).map(v => v * k); };
      // which side and which end face the camera
      const side = lit([Q(1, 0.3, hw), Q(3, 0.3, hw), Q(3, 0.9, hw)])[0] ? 1 : -1, front = (cp[0] - x) * ca + (cp[2] - z) * sa > 0;
      const faces = [], add = (pts, c, flag) => { const L0 = lit(pts); if (L0[0]) faces.push([pts, c || tone(L0[1], L0[2]), flag]); };
      const sec = (st) => { const [l, w, t] = st, W0 = hw * w; return [[l, 0.24, W0 * 0.9], [l, 0.42, W0 * 0.985], [l, t * 0.72, W0], [l, t - 0.05, W0 * 0.965], [l, t, W0 * 0.86]]; };
      const st = K.st, SC = st.map(sec); for (let i = 0; i < st.length - 1; i++) { for (const sd of [side]) for (let j = 0; j < 4; j++) { const A = SC[i], B = SC[i + 1]; add([Q(A[j][0], A[j][1], A[j][2] * sd), Q(B[j][0], B[j][1], B[j][2] * sd), Q(B[j + 1][0], B[j + 1][1], B[j + 1][2] * sd), Q(A[j + 1][0], A[j + 1][1], A[j + 1][2] * sd)]); }
        const A = SC[i][4], B = SC[i + 1][4]; add([Q(A[0], A[1], -A[2]), Q(B[0], B[1], -B[2]), Q(B[0], B[1], B[2]), Q(A[0], A[1], A[2])]); }
      for (const e of [0, st.length - 1]) { const E = SC[e]; for (let j = 0; j < 4; j++) add([Q(E[j][0], E[j][1], -E[j][2]), Q(E[j][0], E[j][1], E[j][2]), Q(E[j + 1][0], E[j + 1][1], E[j + 1][2]), Q(E[j + 1][0], E[j + 1][1], -E[j + 1][2])]); }
      // the cabin: glass all round, the roof on its pillars
      const c = K.cab, topAt = (l) => { for (let i = 0; i < st.length - 1; i++) if (l <= st[i + 1][0]) return lerp(st[i][2], st[i + 1][2], (l - st[i][0]) / (st[i + 1][0] - st[i][0])); return st[st.length - 1][2]; }, bw = hw * 0.87, rw = hw * 0.69, ry = c.y - 0.07;
      const b0 = Q(c.b0, topAt(c.b0) - 0.02, 0), glass = mood.lit && !o.on ? '#2a3550' : '#33475a';
      const G = (l, y, w) => Q(l, y, w), y0 = topAt(c.b0) - 0.01, y1 = topAt(c.b1) - 0.01;
      const cabF = []; const addc = (pts, cc, f) => { const L0 = lit(pts); if (L0[0]) cabF.push([pts, cc || tone(L0[1], L0[2]), f]); };
      addc([G(c.b0, y0, -bw), G(c.b0, y0, bw), G(c.r0, ry, rw), G(c.r0, ry, -rw)], null, 'end'); addc([G(c.b1, y1, -bw), G(c.b1, y1, bw), G(c.r1, ry, rw), G(c.r1, ry, -rw)], null, 'end');
      addc([G(c.b0, y0, bw * side), G(c.b1, y1, bw * side), G(c.r1, ry, rw * side), G(c.r0, ry, rw * side)], null, 'side');
      const mid = (c.r0 + c.r1) / 2; for (const [p, q, yp, yq] of [[c.r0, c.r0 + 0.25, ry, c.y - 0.02], [c.r0 + 0.25, mid, c.y - 0.02, c.y], [mid, c.r1 - 0.25, c.y, c.y - 0.02], [c.r1 - 0.25, c.r1, c.y - 0.02, ry]]) { const f = [G(p, yp, -rw * 0.96), G(q, yq, -rw * 0.96), G(q, yq, rw * 0.96), G(p, yp, rw * 0.96)]; const L0 = lit(f); if (L0[0]) cabF.push([f, tone(L0[1], L0[2]), 'roof']); }
      cabF.push([[G(c.r0, ry, rw * side), G(c.r1, ry, rw * side), G(c.r1 - 0.25, c.y - 0.02, rw * 0.96 * side), G(mid, c.y, rw * 0.96 * side), G(c.r0 + 0.25, c.y - 0.02, rw * 0.96 * side)], tone(0.3, [0, 0.5, 0]), 'roof']);
      // its shadow, then the wheels on the far side
      const shp = [Q(-0.1, 0, -hw * 1.05), Q(K.L + 0.1, 0, -hw * 1.05), Q(K.L + 0.1, 0, hw * 1.12), Q(-0.1, 0, hw * 1.12)]; fill(shp, css(mood.shadow, 0.5)); fill(shp.map(p => [p[0] + (p[0] - x) * 0.05 + 0.12, 0, p[2] + (p[2] - z) * 0.05]), css(mood.shadow, 0.22));
      const disc = (l, w, r, y = K.r) => { const q = []; for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; q.push(Q(l + Math.cos(t) * r, y + Math.sin(t) * r, w)); } return q; };
      for (const l of K.wh) for (const w of [-side * hw * 0.8, -side * hw * 0.62, side * hw * 0.66]) { path(disc(l, w, K.r)); g.fillStyle = col('#15161b', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.6; g.stroke(); }
      const both = [...faces, ...cabF]; g.lineJoin = 'round'; for (const f of both) { path(f[0]); g.strokeStyle = ink(); g.lineWidth = lw * 5.2; g.stroke(); }
      const paintF = (f) => { path(f[0]); const cc = col(f[1], 'car'); g.fillStyle = cc; g.fill(); g.strokeStyle = cc; g.lineWidth = Math.max(0.8, lw * 0.6); g.stroke(); };
      for (const f of faces) paintF(f);
      const J = (l, y, k = 1) => { let W1 = 1; for (let i = 0; i < st.length - 1; i++) if (l <= st[i + 1][0] && l >= st[i][0]) W1 = lerp(st[i][1], st[i + 1][1], (l - st[i][0]) / (st[i + 1][0] - st[i][0])); const t = topAt(l), kk = y < 0.42 ? lerp(0.9, 0.985, (y - 0.24) / 0.18) : y < t * 0.72 ? lerp(0.985, 1, (y - 0.42) / (t * 0.72 - 0.42)) : lerp(1, 0.965, clamp((y - t * 0.72) / (t * 0.28 - 0.05), 0, 1)); return Q(l, y, hw * W1 * kk * side * k); };      // (a point on the near side's skin)
      const run = (l0, l1, f) => { const o2 = []; for (let i = 0; i <= 14; i++) o2.push(f(lerp(l0, l1, i / 14))); return o2; };
      // the black sill, the shoulder's highlight, the crease
      const e0 = st[1][0], e1 = st[st.length - 2][0];
      fill([...run(e0, e1, l => J(l, 0.24)), ...run(e1, e0, l => J(l, 0.34))], col('#1d1f26', 'car')); stroke(run(e0, e1, l => J(l, topAt(l) * 0.8)), css(mixc(base, '#ffffff', 0.6).map((v, i) => v * mood.mul.car[i]), 0.75), lw * 1.5); stroke(run(e0, e1, l => J(l, topAt(l) * 0.62)), ink(0.35), lw * 0.9);
      // cabin over the body: roof and pillars in the paint, then the glass let into them
      for (const f of cabF) paintF(f);
      const inset = (q, a0, a1, b2, b3) => { const m = (t, u) => [0, 1, 2].map(i => lerp(lerp(q[0][i], q[1][i], t), lerp(q[3][i], q[2][i], t), u)); return [m(a0, b2), m(a1, b2), m(a1, b3), m(a0, b3)]; };
      const pane = (q, big) => { path(q); g.fillStyle = col(glass, 'car'); g.fill(); g.save(); g.clip(); const m = (t, u) => [0, 1, 2].map(i => lerp(lerp(q[0][i], q[1][i], t), lerp(q[3][i], q[2][i], t), u)); fill([m(0, 0.45), m(1, 0.62), m(1, 1), m(0, 1)], col('#86b4d6', 'car', mood.lit ? 0.4 : 0.8)); fill([m(0.1, 0), m(0.24, 0), m(0.5, 1), m(0.36, 1)], raw('#ffffff', mood.lit ? 0.16 : 0.38)); if (big) for (const t of [0.24, 0.7]) { const pp = P(m(t, 0.22)), k = s * 0.15; g.fillStyle = col('#171b24', 'car', 0.85); g.beginPath(); g.ellipse(pp[0], pp[1], k * 0.8, k * 1.25, 0, 0, TAU); g.fill(); } g.restore(); path(q); g.strokeStyle = ink(); g.lineWidth = lw * 1.3; g.stroke(); };
      for (const f of cabF) if (f[2] === 'end') { if (K.panel && !front) { pane(inset(f[0], 0.12, 0.46, 0.25, 0.86)); pane(inset(f[0], 0.54, 0.88, 0.25, 0.86)); } else pane(inset(f[0], 0.07, 0.93, 0.06, 0.92), 1); }
      const sf = cabF.find(f => f[2] === 'side'); if (sf) { const lb = [c.b0 + 0.2, ...K.post, c.b1 - 0.24], atT = (l, y) => { const t = (y - lerp(y0, y1, 0.5)) / (ry - lerp(y0, y1, 0.5)); return G(l, y, lerp(bw, rw, t) * side); }; const yb = lerp(y0, y1, 0.5) + 0.05, yt = ry - 0.04; for (let i = 0; i < lb.length - 1; i++) { if (K.panel && lb[i] < K.panel - 0.1) continue; const k0 = lb[i] + 0.035, k1 = lb[i + 1] - 0.035, lim = (l, y) => { const t = (y - y0) / (ry - y0); return clamp(l, lerp(c.b0, c.r0, t) + 0.11, lerp(c.b1, c.r1, t) - 0.13); }; pane([atT(lim(k0, yb), yb), atT(lim(k1, yb), yb), atT(lim(k1, yt), yt), atT(lim(k0, yt), yt)]); } }
      for (const f of cabF) if (f[2] === 'roof') continue;
      // doors, handles, filler cap
      const dl = [...(K.panel ? [K.panel] : [c.b0 + 0.95 < K.post[0] - 0.4 ? K.wh[0] + K.r + 0.14 : K.post[0]]), ...K.post.slice(K.panel ? 1 : 0), c.b1 - 0.12]; for (const l of [...new Set(dl)]) stroke([J(l, 0.36), J(l, topAt(l) - 0.05)], ink(0.85), lw * 1.05); for (const l of K.post) { const h0 = topAt(l) * 0.82; stroke([J(l + 0.1, h0, 1.01), J(l + 0.3, h0, 1.01)], ink(), lw * 2.6); stroke([J(l + 0.11, h0 + 0.012, 1.01), J(l + 0.29, h0 + 0.012, 1.01)], col('#e7ebee', 'car'), lw * 1.1); }
      // near wheels in their arches
      for (const l of K.wh) { const ar = []; for (let i = 0; i <= 16; i++) { const t = Math.PI * i / 16; ar.push(J(l + Math.cos(t) * (K.r + 0.075), Math.max(0.24, K.r + Math.sin(t) * (K.r + 0.075)))); } path(ar); g.fillStyle = col('#0d0e12', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.4; g.stroke();
        for (const k of [0.8, 0.9]) { path(disc(l, side * hw * k, K.r)); g.fillStyle = col('#1b1c22', 'W'); g.fill(); } const w = side * hw * 0.965; path(disc(l, w, K.r)); g.fillStyle = col('#25262d', 'W'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.5; g.stroke(); path(disc(l, w, K.r * 0.84)); g.strokeStyle = col('#4b4d57', 'W', 0.8); g.lineWidth = lw; g.stroke(); path(disc(l, w, K.r * 0.68)); g.fillStyle = col('#c9cfd6', 'car'); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.1; g.stroke();
        for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + 0.31, e = (r, d) => Q(l + Math.cos(t + d) * K.r * r, K.r + Math.sin(t + d) * K.r * r, w); path([e(0.2, -0.45), e(0.58, -0.36), e(0.6, 0), e(0.58, 0.36), e(0.2, 0.45)]); g.fillStyle = col('#3a3e47', 'W'); g.fill(); } path(disc(l, w, K.r * 0.13)); g.fillStyle = col('#8f959e', 'car'); g.fill(); g.strokeStyle = ink(0.8); g.lineWidth = lw * 0.8; g.stroke(); }
      // the end you can see: lights, grille or tailgate, bumper, plate
      const E = front ? st.length - 1 : 0, In = front ? -1 : 1, xe = st[E][0] + (front ? 0.012 : -0.012), we = hw * st[E][1], te = st[E][2], at = (w, y) => Q(xe, y, w * we), Er = (w0, w1, ya, yb) => [at(w0, ya), at(w1, ya), at(w1, yb), at(w0, yb)];
      const vEnd = lit([Q(xe, 0.3, -we), Q(xe, 0.3, we), Q(xe, 0.6, we)])[0];
      const corner = (sd, ya, yb, dl2) => { const i2 = front ? st.length - 3 : 1; return [at(sd * 0.6, ya), at(sd * 0.98, ya), J(st[i2][0] + (front ? 0.05 : -0.05), ya + 0.03, 1.004), J(st[i2][0] + (front ? -dl2 : dl2), yb + (front ? 0.02 : 0), 1.004), at(sd * 0.98, yb), at(sd * 0.55, yb)]; };
      if (vEnd) { trim(Er(-0.95, 0.95, 0.25, 0.4), '#23252c', 'car', 1);
        if (front) { trim(Er(-0.5, 0.5, te - 0.2, te - 0.07), '#16181d', 'car', 1.1); for (const y of [0.1, 0.14]) stroke([at(-0.48, te - y - 0.02), at(0.48, te - y - 0.02)], col('#aab2ba', 'car'), lw * 0.8); }
        trim(Er(-0.28, 0.28, 0.42, 0.42 + 0.11), front ? '#f4f4ef' : '#f7cf3a', 'car', 1); const pl = plane(at(front ? (side > 0 ? 0.28 : 0.28) : -0.28, 0.42), at(front ? -0.28 : 0.28, 0.42), at(front ? 0.28 : -0.28, 0.53), 'car'); const LR = P(pl(0, 0))[0] < P(pl(1, 0))[0]; const pl2 = LR ? pl : plane(at(front ? -0.28 : 0.28, 0.42), at(front ? 0.28 : -0.28, 0.42), at(front ? -0.28 : 0.28, 0.53), 'car'); if (o.plate) text(pl2, o.plate, 0.28 * we, 0.022, 0.07, 'bold $px Arial, sans-serif', ink(), { max: 0.5 * we }); }
      for (const sd of [-side, side]) { if (!vEnd && sd !== side) continue; const y0l = front ? te - 0.06 : te - 0.27, y1l = front ? te + 0.05 : te - 0.08; const pts = sd === side ? corner(sd, y0l - (front ? 0.06 : 0), y1l - (front ? 0.02 : 0), front ? 0.22 : 0.16) : [at(sd * 0.6, y0l - (front ? 0.06 : 0)), at(sd * 0.98, y0l - (front ? 0.06 : 0)), at(sd * 0.98, y1l - (front ? 0.05 : 0)), at(sd * 0.55, y1l - (front ? 0.05 : 0))]; path(pts); g.fillStyle = front ? (o.on ? raw('#fff6cf') : col('#e9f2f6', 'car')) : (o.on || mood.lit && o.tail ? raw('#ff3b2a') : col('#c3202a', 'car')); g.fill(); g.strokeStyle = ink(); g.lineWidth = lw * 1.2; g.stroke(); const q = P(at(sd * 0.78, (y0l + y1l) / 2 - (front ? 0.05 : 0))); g.fillStyle = front ? raw('#ffffff', 0.9) : raw('#ff9a8a', 0.8); g.beginPath(); g.arc(q[0], q[1], s * 0.035, 0, TAU); g.fill(); if (o.on && vEnd) S.glows.push([q, s * (front ? 1.1 : 0.6), front ? '#fff0b8' : '#ff3b2a', 0.6]); }
      // the bonnet's shut line, the door mirror, the outline of the cabin's foot
      if (front) stroke([Q(c.b1 + 0.05, y1 + 0.02, -hw * 0.78), Q(c.b1 + 0.05, y1 + 0.02, hw * 0.78)], ink(0.75), lw * 1.1);
      { const m = P(J(c.b1 - 0.42, topAt(c.b1) + 0.07, 1.1)); g.fillStyle = col(tone(0.5, [0, 0, 0]), 'car'); g.strokeStyle = ink(); g.lineWidth = lw * 1.4; g.beginPath(); g.ellipse(m[0], m[1], s * 0.1, s * 0.07, 0, 0, TAU); g.fill(); g.stroke(); }
      if (kind === 'suv') for (const w of [-rw * 0.86, rw * 0.86]) stroke([Q(c.r0 + 0.2, c.y + 0.06, w), Q(c.r1 - 0.3, c.y + 0.06, w)], ink(), lw * 2);
      if (o.on && front) S.beams = (S.beams || []).concat([[Q(K.L, 0.6, 0), Q(K.L + 6, 0, -2), Q(K.L + 6, 0, 2)]]);
      if (o.sign && sf) { const pp = plane(J(o.signR ? 2.2 : 0.35, 0.62), J(o.signR ? 0.4 : 2.2, 0.62), J(o.signR ? 2.2 : 0.35, 0.9), 'car'); }
      return { Q, J, side }; }

    // ---- sky
    function sky() { const m = mood, gr = g.createLinearGradient(0, 0, 0, cam.hy); m.sky.forEach(([t, c]) => gr.addColorStop(t, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    // heaped fair-weather cloud: lit lobes over shaded ones, a soft flat foot
    function cloud(x, y, w, o = {}) { const r = rng(o.seed || 1), h = w * (o.k || 0.34), L = [], n = o.n || 11;
      for (let i = 0; i < n; i++) { const t = i / (n - 1), e = Math.pow(Math.sin(t * Math.PI), 0.8), q = w * (0.045 + e * 0.075 + r() * 0.018); L.push([x + (t - 0.5) * w * 0.92, y - q * 0.42, q]); }
      for (let i = 0; i < 16; i++) { const t = (r() + r()) / 2, e = Math.sin(t * Math.PI), q = w * (0.05 + e * 0.05 + r() * 0.025); L.push([x + (t - 0.5) * w * 0.78, y - h * e * (0.35 + r() * 0.62), q]); }
      L.sort((a, b) => a[1] - b[1]); const oc = document.createElement('canvas'); oc.width = Math.ceil(w * 1.3); oc.height = Math.ceil(w * 0.86); const ox = x - w * 0.65, oy = y - w * 0.7, c = oc.getContext('2d'); c.translate(-ox, -oy); const dot = (a, b, q) => { c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); };
      c.fillStyle = mood.cloud[0]; c.fillRect(x - w * 0.42, y - w * 0.06, w * 0.84, w * 0.09); for (const l of L) { const low = clamp((y - l[1]) / (h * 0.5), 0, 1); if (low > 0.5) { c.fillStyle = mood.cloud[2]; dot(l[0], l[1], l[2]); } c.fillStyle = mood.cloud[0]; dot(l[0] - l[2] * 0.05 * low, l[1] - l[2] * 0.06 * low, l[2] * (1 - 0.075 * low)); }
      c.globalCompositeOperation = 'source-atop'; const sh = c.createLinearGradient(0, y - h * 0.62, 0, y + w * 0.04); sh.addColorStop(0, css(rgb(mood.cloud[1]), 0)); sh.addColorStop(1, css(rgb(mood.cloud[1]), 0.95)); c.fillStyle = sh; c.fillRect(ox, oy, w * 1.3, w);
      c.globalCompositeOperation = 'destination-out'; const fd = c.createLinearGradient(0, y - w * 0.03, 0, y + w * 0.05); fd.addColorStop(0, 'rgba(0,0,0,0)'); fd.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = fd; c.fillRect(ox, y - w * 0.03, w * 1.3, w * 0.4); g.save(); g.globalAlpha = o.a || 1; g.drawImage(oc, ox, oy); g.restore(); }
    // high thin cloud: long soft smears, no edges
    function wisps(x, y, w, n, seed, a = 0.3) { const r = rng(seed); for (let i = 0; i < n; i++) { const xx = x + r() * w, yy = y + (r() - 0.5) * w * 0.12, l = w * (0.16 + r() * 0.2), t = l * (0.035 + r() * 0.03); g.save(); g.translate(xx, yy); g.rotate(-0.09); g.scale(1, t / l); const gr = g.createRadialGradient(0, 0, 0, 0, 0, l); gr.addColorStop(0, css(rgb(mood.wisp), a)); gr.addColorStop(0.5, css(rgb(mood.wisp), a * 0.4)); gr.addColorStop(1, css(rgb(mood.wisp), 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, l, 0, TAU); g.fill(); g.restore(); } }
    function gull(x, y, k, o = {}) { g.save(); g.translate(x, y); g.scale(k * (o.flip ? -1 : 1), k); g.rotate(o.rot || 0); g.lineJoin = 'round'; g.lineCap = 'round'; const wing = (s2, up) => { g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(s2 * 9, -up, s2 * 19, -up + 1); g.quadraticCurveTo(s2 * 25, -up + 3, s2 * 30, -up + 9); g.quadraticCurveTo(s2 * 17, -up + 8, s2 * 5, 4); g.closePath(); }; const cW = col('#fbfcfd', 'W'), cG = col('#aab6c4', 'W');
      for (const pass of [0, 1]) { const st2 = () => { if (pass) g.fill(); else { g.strokeStyle = ink(); g.lineWidth = 3.4; g.stroke(); } }; wing(1, 12); g.fillStyle = cG; st2(); wing(-1, 14); g.fillStyle = cG; st2(); g.beginPath(); g.ellipse(0, 1, 11, 4.2, 0.12, 0, TAU); g.fillStyle = cW; st2(); g.beginPath(); g.arc(11, 0.5, 3.6, 0, TAU); g.fillStyle = cW; st2(); g.beginPath(); g.moveTo(-10, -1); g.lineTo(-17, -1); g.lineTo(-16, 3); g.lineTo(-9, 2.6); g.closePath(); st2(); g.beginPath(); g.moveTo(14, 0); g.lineTo(19, 1.6); g.lineTo(14, 2.4); g.closePath(); g.fillStyle = col('#f4a52a', 'W'); st2(); }
      g.fillStyle = ink(); for (const [s2, up] of [[1, 12], [-1, 14]]) { g.beginPath(); g.moveTo(s2 * 22, -up + 2.4); g.quadraticCurveTo(s2 * 26, -up + 4, s2 * 30, -up + 9); g.lineTo(s2 * 22, -up + 7.6); g.closePath(); g.fill(); } g.beginPath(); g.arc(12, -0.3, 0.8, 0, TAU); g.fill(); g.restore(); }

    // ---- the lamps and lit windows' glow, last of all, over everything drawn so far
    function flushGlows() { g.save(); g.globalCompositeOperation = 'screen'; for (const [p, r, c, a] of S.glows) { const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 1.7); gr.addColorStop(0, css(rgb(c), a)); gr.addColorStop(0.4, css(rgb(c), a * 0.38)); gr.addColorStop(1, css(rgb(c), 0)); g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r * 1.7, 0, TAU); g.fill(); } g.restore(); S.glows = []; }
    const glow = (p3, rm, c, a) => { const p = P(p3); S.glows.push([p, rm * p[2], c, a]); };
    function pool(x, z, rx, rz, c, a) { const p = P(gp(x, z)), q0 = P(gp(x, z - rz)), q1 = P(gp(x, z + rz)), ry = Math.abs(q0[1] - q1[1]) / 2; g.save(); g.globalCompositeOperation = 'screen'; g.translate(p[0], (q0[1] + q1[1]) / 2); g.scale(1, ry / (rx * p[2])); const R = rx * p[2], gr = g.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, css(rgb(c), a)); gr.addColorStop(0.5, css(rgb(c), a * 0.45)); gr.addColorStop(1, css(rgb(c), 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.restore(); }

    // the squad (cast/): [[pose, x, z]...], far to near, each on their own shadow; at night they take a little of the evening's colour
    const people = (list) => { for (const [n, x, z, o = {}] of list.slice().sort((a, b) => b[2] - a[2])) { const im = CAST[n], d = (window.CAST_DATA || {})[n]; if (!im || !d) continue; const p = P([x, o.y || 0, z]), k = p[2] / 500 * (o.k || 1); if (!o.nosh) { shadow(x + 0.05, z, 0.5, 0.2, 0.6); for (const q of [-0.13, 0.13]) gell(x + q, z, 0.16, 0.07, css(mood.shadow, 0.4)); }
      let src = im; const dim = o.dim ?? (mood.lit ? 0.14 : 0); if (dim) { src = document.createElement('canvas'); src.width = d.w; src.height = d.h; const c = src.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = dim; c.fillStyle = mood.folk || '#3a1f5c'; c.fillRect(0, 0, d.w, d.h); }
      g.imageSmoothingQuality = 'high'; g.drawImage(src, p[0] - d.ox * k, p[1] - d.oy * k, d.w * k, d.h * k); } };
    return Object.assign(S, { people, col, ink, raw, P, path, fill, stroke, scale, lwAt, frame, plane, on, rect, clipTo, MAT, mass, trim, shadeOn, ridge, text, win, door, pipe, gp, gpoly, gline, gell, shadow, speckle, foliage, tree, conifer, hedge, spikes, car, sky, cloud, wisps, gull, flushGlows, glow, pool, PAL, css, rgb, mixc, lerp, clamp, rng, TAU, sub, norm });
  }
  const CAST = {}, base = window.CAST_BASE || './cast/';
  const loadCast = (names) => Promise.all(names.map(n => CAST[n] ? 0 : new Promise(r => { const i = new Image(); i.onload = i.onerror = r; CAST[n] = i; i.src = base + n + '.webp'; })));
  window.InkStreet = { make, rng, lerp, clamp, loadCast }; window.PLACES = {};
})();
