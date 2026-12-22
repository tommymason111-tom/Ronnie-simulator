// WHERE THINGS GO IN THE LOBBY (js/lobbyui.js): name tags, speech bubbles and notices, so none of them ever covers a face, the
// game's name, a button, an INVITE box or one another, or runs off the screen. Sums only, no page: tests/newlobby.test.mjs (fit).
// Every box is { x, y, w, h }, x and y its top left, in the lobby's own pixels (y down).
//
//   hit(a, b, gap)                      do they touch (nearer than gap)?
//   choose(items, walls)                one place each: items [{ w, h, at: [{ x, y, c }] }] (c: how good it is, lowest best), walls: boxes
//                                       nothing may touch. Returns a place each, null where there's none, at the lowest cost all told
//   bubble(o)                           a bubble for a mouth at o.m: { x, y, w, h, s, tip, base } (s: which of o.shapes), or null
//   talk(list, o)                       a few talking at once: a bubble each, budging up if somebody can't get a word in
//   notice(o)                           a notice: { x, y, w, h, s }, as near the top as there's room, off everybody if it can be
window.LobbyFit = (function () {
  'use strict';
  const hit = (a, b, g = 0) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  function choose(items, walls, tries = 6000) {
    const L = items.map((q, i) => ({ i, at: q.at.map(p => ({ x: p.x, y: p.y, w: q.w, h: q.h, c: p.c })).filter(p => !walls.some(b => hit(p, b, 1))).sort((a, b) => a.c - b.c) })), out = items.map(() => null);
    const todo = L.filter(q => q.at.length).sort((a, b) => a.at.length - b.at.length), n = todo.length, low = new Array(n + 1).fill(0), got = new Array(n); for (let k = n - 1; k >= 0; k--) low[k] = low[k + 1] + todo[k].at[0].c;
    let best = Infinity, left = tries, win = null;      // (whoever has the fewest places goes first; a place left out costs 1000, so everyone's in if they can be)
    const go = (k, c) => { if (c + low[k] >= best || left-- < 0) return; if (k === n) { best = c; win = got.slice(); return; }
      for (const p of todo[k].at) { let ok = true; for (let j = 0; j < k && ok; j++) if (got[j] && hit(p, got[j], 2)) ok = false; if (!ok) continue; got[k] = p; go(k + 1, c + p.c); if (left < 0) return; }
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
        for (const f of o.faces || []) { const g = Math.hypot(Math.max(b.x - f.x - f.w / 2, 0, f.x + f.w / 2 - b.x - b.w), Math.max(b.y - f.y - f.h / 2, 0, f.y + f.h / 2 - b.y - b.h)); if (g < gap) c += 30 + (gap - g); }      // (nearer to somebody else's mouth than theirs)
        for (const k of o.bodies || []) c += over(b, k) * 0.004; if (c >= bc) continue;
        const t = tail(b, m, o.walls); if (t.n < 6) continue; c += Math.max(0, 14 - t.n); if (c < bc) { bc = c; best = { ...b, s, tip: t.tip, base: t.base }; }
      } });
    return best;
  }
  // list: [{ m, shapes, faces, was }], and o the rest of a bubble's (walls, bodies, W, H). Whoever can't find anywhere gets first pick next time round
  function talk(list, o) {
    let L = list.map((q, i) => i), best = null, bn = -1;
    for (let k = 0; k < 4; k++) { const got = list.map(() => null), out = []; for (const i of L) { const q = bubble({ ...o, ...list[i], step: 8, walls: [...o.walls, ...got.filter(Boolean)] }); if (q) got[i] = q; else out.push(i); }
      const n = list.length - out.length; if (n > bn) { bn = n; best = got; } if (!out.length) break; L = [...out, ...L.filter(i => !out.includes(i))]; }
    return best;
  }
  // o: { shapes, walls, bodies, W, H, top }
  function notice(o) {
    let best = null, bc = Infinity;
    o.shapes.forEach((q, s) => { for (let y = o.top || 4; y <= o.H - q.h - 4; y += 4) for (let i = 0; i < 2 * o.W; i += 8) { const x = (o.W - q.w) / 2 + (i % 16 ? -1 : 1) * i / 2; if (x < 5 || x > o.W - q.w - 5) { if (i > o.W) break; continue; }
      const b = { x, y, w: q.w, h: q.h }; let c = y * 0.3 + Math.abs(x + q.w / 2 - o.W / 2) * 0.5 + s * 8; if (c >= bc || o.walls.some(k => hit(b, k, 3))) continue; for (const k of o.bodies || []) c += over(b, k) * 0.05; if (c < bc) { bc = c; best = { ...b, s }; } } });
    return best;
  }
  return { hit, choose, bubble, notice, tail, talk };
})();
