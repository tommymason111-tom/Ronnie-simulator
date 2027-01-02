// WHERE THINGS GO IN THE LOBBY (js/lobbyui.js): name tags, speech bubbles and notices, so none of them ever covers a face, the
// game's name, a button, an INVITE box or one another, or runs off the screen. Sums only, no page: tests/newlobby.test.mjs (fit).
// Every box is { x, y, w, h }, x and y its top left, in the lobby's own pixels (y down).
//
//   hit(a, b, gap)                      do they touch (nearer than gap)?
//   choose(items, walls)                one place each: items [{ w, h, at: [{ x, y, c }] }] (c: how good it is, lowest best), walls: boxes
//                                       nothing may touch. Returns a place each, null where there's none, at the lowest cost all told
//   bubble(o)                           a bubble for a mouth at o.m: { x, y, w, h, s, tip, base } (s: which of o.shapes), or null
//   names(o)                            a place for everybody's name tag: over their head if it can be, else at their feet or across them
//   four(o)                             up to four in: you in the middle with three places round you, each on a plate, and where the INVITEs go
//   high(o)                             more than four in: where everybody stands in the view from higher up, and where its picture goes
//   talk(list, o)                       a few talking at once: a bubble each, budging up if somebody can't get a word in
//   call(n, list, o, now)               a notice while people are talking: along the top, if they can all budge up for it
//   faces(spots, live)                  everybody's face now, and what to keep off: where anybody still walking in is off to, as well
//   notice(o)                           a notice: { x, y, w, h, s, c: how bad a place it is }, as near the top as there's room, off everybody if it can be
window.LobbyFit = (function () {
  'use strict';
  const hit = (a, b, g = 0) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  function choose(items, walls, tries = 3000) {
    const L = items.map((q, i) => ({ i, at: q.at.map(p => ({ x: p.x, y: p.y, w: q.w, h: q.h, c: p.c })).filter(p => !walls.some(b => hit(p, b, 1))).sort((a, b) => a.c - b.c) })), out = items.map(() => null);
    const todo = L.filter(q => q.at.length).sort((a, b) => a.at.length - b.at.length), n = todo.length, low = new Array(n + 1).fill(0), got = new Array(n); for (let k = n - 1; k >= 0; k--) low[k] = low[k + 1] + todo[k].at[0].c;
    let best = Infinity, left = tries, win = null;      // (whoever has the fewest places goes first; a place left out costs 1000, so everyone's in if they can be)
    const go = (k, c) => { if (c + low[k] >= best || left-- < 0) return; if (k === n) { best = c; win = got.slice(); return; }
      for (const p of todo[k].at) { if (c + p.c + low[k + 1] >= best) break; left -= 0.02; let ok = true; for (let j = 0; j < k && ok; j++) if (got[j] && hit(p, got[j], 2)) ok = false; if (!ok) continue; got[k] = p; go(k + 1, c + p.c); if (left < 0) return; }
      got[k] = null; go(k + 1, c + 1000); };
    go(0, 0); if (win) todo.forEach((q, k) => { out[q.i] = win[k]; }); return out;
  }

  // the tail: from the side of the bubble nearest them towards their mouth, stopping short of anything in the way
  function tail(b, m, walls) {
    const r = 13, cx = b.x + b.w / 2, cy = b.y + b.h / 2, fx = Math.max(b.x + r, Math.min(b.x + b.w - r, m.x)), fy = Math.max(b.y + r, Math.min(b.y + b.h - r, m.y));
    const up = m.y < b.y, down = m.y > b.y + b.h, s = up || down ? { x: fx, y: up ? b.y : b.y + b.h, v: 1 } : { x: m.x < cx ? b.x : b.x + b.w, y: b.h > 2 * r ? fy : cy, v: 0 };
    const dx = m.x - s.x, dy = m.y - s.y, d = Math.hypot(dx, dy) || 1; let n = 0; for (let t = 1; t <= Math.min(24, d); t++) { const x = s.x + dx / d * t, y = s.y + dy / d * t; if (walls.some(q => x > q.x - 1 && x < q.x + q.w + 1 && y > q.y - 1 && y < q.y + q.h + 1)) break; n = t; }
    return { n, d, base: s, tip: { x: s.x + dx / d * n, y: s.y + dy / d * n } };
  }
  // o: { m: their mouth, shapes: [{ w, h }], walls, faces: other people's (not theirs), bodies, W, H, was }
  function bubble(o) {
    let best = null, bc = Infinity; const { m, W, H, step = 6 } = o;
    o.shapes.forEach((q, s) => { const x0 = Math.max(4, m.x - q.w - 130), x1 = Math.min(W - q.w - 4, m.x + 130), y0 = Math.max(4, m.y - q.h - 210), y1 = Math.min(H - q.h - 4, m.y + 200);
      for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) {
        const b = { x, y, w: q.w, h: q.h }, gx = Math.max(b.x - m.x, 0, m.x - b.x - b.w), gy = Math.max(b.y - m.y, 0, m.y - b.y - b.h), gap = Math.hypot(gx, gy);
        let c = gap + s * 9 + Math.abs(x + q.w / 2 - m.x) * 0.12 + (y > m.y ? 34 : 0) + (o.was ? Math.min(40, Math.hypot(x - o.was.x, y - o.was.y) * 0.4) : 0); if (c >= bc) continue;
        if (o.walls.some(k => hit(b, k, 3))) continue;
        for (const f of o.faces || []) { const g = Math.hypot(Math.max(b.x - f.x - f.w / 2, 0, f.x + f.w / 2 - b.x - b.w), Math.max(b.y - f.y - f.h / 2, 0, f.y + f.h / 2 - b.y - b.h)); if (g < gap) c += 30 + (gap - g); if (hit(b, { x: f.x, y: f.y + f.h, w: f.w, h: f.h * 0.35 })) c += 60; }      // (nearer to somebody else's mouth than theirs, or on their chin)
        for (const k of o.bodies || []) c += over(b, k) * 0.004; if (c >= bc) continue;
        const t = tail(b, m, o.walls); if (t.n < 6) continue; c += Math.max(0, 14 - t.n); if (c < bc) { bc = c; best = { ...b, s, d: gap, tip: t.tip, base: t.base }; }
      } });
    return best;
  }
  // list: [{ m, shapes, faces, was }], and o the rest of a bubble's (walls, bodies, W, H). Whoever can't find anywhere gets first pick next time round, and when
  // everybody's in, whoever's words are a long way from their mouth: the best of those goes (most in, then the furthest off as near as it can be)
  const FAR = 120;
  function talk(list, o) {
    let L = list.map((q, i) => i), best = null, bn = -1, bd = Infinity; const tried = new Set();
    for (let k = 0; k < 8 && !tried.has('' + L); k++) { tried.add('' + L); const got = list.map(() => null), out = []; for (const i of L) { const q = bubble({ ...o, ...list[i], step: 8, walls: [...o.walls, ...got.filter(Boolean)] }); if (q) got[i] = q; else out.push(i); }
      const n = list.length - out.length, D = got.map(q => (q ? q.d : 0)), d = Math.max(0, ...D); if (n > bn || (n === bn && d < bd)) { bn = n; bd = d; best = got; } if (!out.length && d <= FAR) break;
      const up = out.length ? out : [D.indexOf(d)]; L = [...up, ...L.filter(i => !up.includes(i))]; }
    return best;
  }
  // o: { shapes, walls, bodies, W, H, top, flat: a phone on its side: beside the name of the game sooner than lower down, over people }
  function notice(o) {
    let best = null, bc = Infinity; const ky = o.flat ? 1 : 0.3, kx = o.flat ? 0.15 : 0.5;
    o.shapes.forEach((q, s) => { for (let y = o.top || 4; y <= o.H - q.h - 4; y += 4) for (let i = 0; i < 2 * o.W; i += 8) { const x = (o.W - q.w) / 2 + (i % 16 ? -1 : 1) * i / 2; if (x < 5 || x > o.W - q.w - 5) { if (i > o.W) break; continue; }
      const b = { x, y, w: q.w, h: q.h }; let c = y * ky + Math.abs(x + q.w / 2 - o.W / 2) * kx + s * 8; if (c >= bc || o.walls.some(k => hit(b, k, o.gap || 7))) continue; for (const k of o.bodies || []) c += over(b, k) * 0.05; if (c < bc) { bc = c; best = { ...b, s, c }; } } });
    return best;
  }
  // a notice while people are talking. n: the notice's (nobody's words in its walls), list and o: talk()'s, now: where their bubbles are, or null. The best
  // place there is, if everybody talking can still be fitted in round it, not far from their own mouth (said: where), or else the best with their bubbles left where they are (full: nowhere clear of
  // both, so somebody's words would have to go)
  function call(n, list, o, now) {
    const free = notice(n); if (!free || !list.length) return { at: free, said: null }; const q = notice({ ...n, walls: [...n.walls, ...now.filter(Boolean)] }); if (q && q.c - free.c <= 25) return { at: q, said: null };
    const got = talk(list, { ...o, walls: [...o.walls, free] }); return got.every((b, i) => b && (!q || b.d <= Math.max(110, now[i] ? now[i].d + 10 : 0))) ? { at: free, said: got } : { at: q || free, said: null, full: !q };
  }
  // where everybody's face is. spots: [{ id, x, y, b }], where they stand. live(id): the same for where they are now, if they're up in 3D.
  // Anybody still walking over has both kept clear, so nobody arrives behind a bubble
  function faces(spots, live) {
    const heads = new Map(), walls = []; for (const f of spots) { const h = live(f.id) || f; heads.set(f.id, h); walls.push(h.b); if (Math.hypot(h.x - f.x, h.y - f.y) > 4) walls.push(f.b); } return { heads, walls };
  }
  // ---- everybody's name. o: { tags: [{ w, h, i }], who: [{ x, y (their feet), k (pixels a cm), H (how tall on the screen), z, f: their
  // face, b: their body }], walls, W, over (what a tag costs over somebody it isn't) }. Who's in front (z) covers who's behind, so a name on
  // somebody's chest has to be on its owner's
  function names({ tags, who, walls, W }) {
    const items = tags.map(({ w, h, i }) => { const { x: cx, y: fy, k, H, z } = who[i], at = [], put = (y, c) => { if (y < 2) return; for (let d = 0; d <= w / 2 + 6 * k; d += 4) for (const g of d ? [-1, 1] : [1]) { const x = Math.max(3, Math.min(W - w - 3, cx - w / 2 + g * d)); let cost = c + Math.abs(x + w / 2 - cx);
          for (let j = 0; j < who.length; j++) if (j !== i && who[j].z >= z && y + h > who[j].b.y + H * 0.13 && Math.abs(x + w / 2 - who[j].x) < Math.abs(x + w / 2 - cx) + 14) cost += 60; at.push({ x, y, c: cost }); } };      // (on somebody else, and it would look like theirs)
      for (let u = 0; u < 3; u++) put(fy - H - 3 - h - u * 7, u * 9); put(fy - H - 6 - 2 * h, 28); put(fy - H - 9 - 3 * h, 36); put(fy - h + 6, 90); put(fy - h - 6, 94); for (let f = 0.72; f > 0.15; f -= 0.04) put(fy - H * f - h, 74 - f * 40); return { w, h, at }; });      // (down their front, if there's no room over them)
    return choose(items, walls);
  }

  // ---- UP TO FOUR IN: you at the front in the middle, on the big plate, and three places round you, a bit further off: one either side, and one
  // over your left shoulder, stood where their face shows between you and whoever's on the left. Nobody moves up when somebody comes in: they walk onto the plate that's
  // waiting. o: { wide, W, H, deck: the top of the buttons along the bottom, top: nobody's name above this, tall: [how tall each of them is, cm (nobody there
  // yet: 175)], tag: how tall a name tag is }. Returns [{ x, y: the middle of their plate, where their feet are, k: pixels a centimetre, z, r: how far
  // across their plate is from its middle, lip: how far below its middle it goes, ask: the box INVITE goes in }]
  const PLATE = { you: { r: 52, h: 13 }, mate: { r: 40, h: 9 }, lean: 0.17 };      // (centimetres; lean: how much of the top you see, js/lobby3d.js makes them)
  function four({ wide, W, H, deck, top, tall = [], tag = 27 }) {
    const { you, mate, lean } = PLATE, T = (i) => tall[i] || 175, lip = (p, k) => (p.r * lean + p.h) * k, side = wide ? 0.8 : 0.72, back = wide ? 0.72 : 0.64, up1 = 16, up2 = 60;
    // (as big as there's room for: across a phone, or down a short page. Everybody's name fits between their head and the name of the game)
    const roof = top + tag + 5, room = deck - 7 - roof, low = you.r * lean + you.h; let k = Math.min(wide ? 2.1 : 1.92 * W / 390, room / (T(0) + low)); k = Math.min(k, room / (low + up1 + T(1) * side), room / (low + up1 + T(2) * side), room / (low + up2 + T(3) * back)); const four = tall[3] && !wide; if (four) k = Math.min(k, (room - tag - 5) / (low + up1 + T(1) * side + 26 * back));
    // (over your shoulder on a phone: as far off as it takes for their face to show over the name of whoever's in front)
    const far = Math.max(up2 * k, four ? (up1 + T(1) * side - (T(3) - 26) * back) * k + tag + 5 : 0), y = deck - 7 - low * k, cx = W / 2, k1 = k * side, k2 = k * back, dx = wide ? Math.min(118 * k, W / 2 - 90 - 42 * k1) : Math.min(100 * k, W / 2 - 9 - 42 * k1), bx = wide ? dx * 0.52 : (28 * k + dx - 10.5 * k1) / 2;
    return [[cx, y, k, 6, you], [cx - dx, y - up1 * k, k1, 5, mate], [cx + dx, y - up1 * k, k1, 5, mate], [cx - bx, y - far, k2, 4, mate]].map(([x, y, k, z, p], i) => { const q = Math.max(0.8, Math.min(1.25, k / 1.47)), w = i === 3 && !wide ? Math.max(44, 32 * k) : Math.max(56, 58 * k), y0 = y - 42 * q, y1 = y + lip(p, k) + 18; return { x, y, k, z, r: p.r * k, lip: lip(p, k), q, ask: { x: x - w / 2, y: y0, w, h: y1 - y0 } }; });
  }

  // ---- THE VIEW FROM HIGHER UP: with more than four in, the camera goes up and back and everybody stands about on the ground,
  // each in a gap of the row in front. It's the very camera the pictures (assets/home/hi_*, hw_*) were drawn through: tools/home/high.json,
  // written by the bake. h: metres up; pitch: degrees down; f: its length in the picture's pixels. Spots: [metres across, metres off], you first
  const CAM = { tall: { pic: 'hi_', W: 1170, H: 2532, f: 2224.25, pitch: 19.21, h: 3.98, safe: 1015 }, wide: { pic: 'hw_', W: 1920, H: 1200, f: 1904, pitch: 9.774, h: 3.7, safe: 742 } };
  const SPOT = {
    tall: { 6: [[0, 6.72], [-1.18, 6.91], [1.18, 6.91], [-0.64, 9], [0.64, 9], [0, 12.1]],
      8: [[0, 6.72], [-1.18, 6.91], [1.18, 6.91], [-0.72, 8.94], [0.72, 8.94], [-2.04, 9.25], [2.04, 9.25], [0, 12.36]],
      10: [[0, 6.72], [-1.18, 6.91], [1.18, 6.91], [-0.72, 8.94], [0.72, 8.94], [-2.04, 9.25], [2.04, 9.25], [0, 12.36], [-1.82, 12.52], [1.77, 12.52]] },
    wide: { 6: [[0, 9.54], [-2.32, 9.79], [1.83, 9.79], [-1.3, 12.25], [1.13, 12.25], [3.1, 12.34]],
      8: [[0, 9.54], [-2.32, 9.79], [1.83, 9.79], [-1.3, 12.25], [1.13, 12.25], [3.1, 12.34], [-3.6, 12.34], [4.88, 12.34]],
      10: [[0, 9.54], [-2.32, 9.79], [1.83, 9.79], [-1.3, 12.25], [1.13, 12.25], [-5.27, 12.34], [4.3, 12.34], [-4.88, 14.7], [3.85, 14.7], [6.27, 14.7]] } };
  const NEAR = { 6: 1.2, 8: 1.06, 10: 1 };      // (the fewer there are, the nearer it comes: if there's room under the name of the game, and nobody's off the sides)
  // o: { wide, n: spots (6, 8 or 10), W, H, floor: how far down the page the front row's feet go, top: nobody's head or name above this, air:
  // room to keep over the back row for a speech bubble, walls: the buttons: whoever's head is level with one down the side is stood clear of it }.
  // (sq: a page too narrow for the lot of them stands them closer together)
  // Returns { pic, x, y, w, h: where the picture goes; ground: nobody's feet above this; at: [{ x, y: their feet, k: pixels a metre,
  // r: how tall they look from up there (1: as from straight on), row, X, d, h, p: where the camera is from them, in metres, and radians down }] }
  function high({ wide, n, W, H, floor, top, air = 74, walls = [] }) {
    const c = CAM[wide ? 'wide' : 'tall'], p = c.pitch * Math.PI / 180, cs = Math.cos(p), sn = Math.sin(p), min = W / c.W; let t = 1, L, G, low, far, roof, s;
    const see = ([X, d], up = 0) => { const z = d * cs + (c.h - up) * sn, k = c.f / z; return { x: c.W / 2 + X * k, y: c.H / 2 + ((c.h - up) * cs - d * sn) * k, k }; };
    // (a short page: everybody a bit further off, so there's still air over their heads for what they say. t: how much)
    for (; ; t += 0.05) { L = SPOT[wide ? 'wide' : 'tall'][n].map(([X, d]) => [X * t, d * t]); G = L.map(q => see(q)); low = Math.max(...G.map(q => q.y)); far = Math.max(...G.map(q => Math.abs(q.x - c.W / 2) + 0.36 * q.k)); roof = Math.min(...L.map(q => see(q, 1.84).y));
      s = Math.max(min, (H - floor) / (c.H - low)); if (t >= 1.4 || floor - (low - roof) * s >= top + air || Math.min(...G.map(q => q.y)) < c.safe + 12) break; }
    s = Math.max(s, Math.min(NEAR[n] * min, (W / 2 - 3) / far, (floor - top - air) / (low - roof))); let sq = Math.min(1, (W / 2 - 3) / (far * s)); const x = W / 2 - c.W / 2 * s, y = floor - low * s;
    G.forEach((q, i) => { const dx = (q.x - c.W / 2) * s, k = q.k * s, y0 = y + see(L[i], 1.95).y * s, y1 = y + see(L[i], 1.42).y * s; for (const b of walls) if (dx && b.y < y1 && b.y + b.h > y0 && (dx < 0 ? b.x + b.w < W / 2 - 60 : b.x > W / 2 + 60)) sq = Math.min(sq, ((dx < 0 ? W / 2 - b.x - b.w : b.x - W / 2) - 4 - 0.13 * k) / Math.abs(dx)); });
    return { pic: c.pic, x, y, w: c.W * s, h: c.H * s, ground: y + c.safe * s, at: G.map((q, i) => ({ x: W / 2 + (q.x - c.W / 2) * s * sq, y: y + q.y * s, k: q.k * s, r: (q.y - see(L[i], 1.75).y) / (1.75 * q.k), row: i < 3 ? 0 : L[i][1] / t > (wide ? 13.5 : 11) ? 2 : 1, X: L[i][0] * sq, d: L[i][1], h: c.h, p })) };
  }
  return { hit, choose, bubble, notice, tail, names, four, PLATE, high, talk, call, faces };
})();
