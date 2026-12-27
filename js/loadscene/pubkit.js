// What the Oysterfleet's two other loading pictures share (its bar, pubin.js; its beer garden, beergarden.js): round rails, light, pints, and
// PUBKIT.front(), a bit of furniture put back over somebody who's behind it (people are laid over the finished picture, build.js).
(function () {
  const SAN = '900 $px Arial, "Liberation Sans", sans-serif', SER = '700 $px Georgia, "Times New Roman", serif';
  function tools(S) { const { g, P, ink, raw, col, path, fill, stroke, trim, U, css, mood } = S;
    // a round tube through points: ink, its colour, the light along it
    const tube = (pts, m, c, o = {}) => { const s = P(pts[0])[2], w = Math.max(1.5 * U, m * s), lw = S.lwAt(s) * (o.lw || 1.4); g.lineCap = o.cap || 'round'; path(pts, !!o.close); g.strokeStyle = ink(); g.lineWidth = w + lw * 2; g.stroke(); g.strokeStyle = col(c, o.face || 'W', 1, o.k || 1); g.lineWidth = w; g.stroke(); if (o.hi !== 0) { g.save(); g.translate(-w * 0.12, -w * 0.2); path(pts, !!o.close); g.strokeStyle = raw(o.hiC || '#ffffff', o.hi || 0.45); g.lineWidth = w * 0.26; g.stroke(); g.restore(); } g.lineCap = 'round'; };
    // the screen's own pen, at a point: q(dx, dy) in metres there
    const at = (p3) => { const p = P(p3), s = p[2], lw = S.lwAt(s); return { p, s, lw, q: (a, b) => [p[0] + a * s, p[1] - b * s] }; };
    const shape = (pts, c, lw, a = 1) => { g.beginPath(); pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); if (lw) { g.strokeStyle = ink(); g.lineWidth = lw * 2; g.lineJoin = 'round'; g.stroke(); } g.fillStyle = c; g.globalAlpha = a; g.fill(); g.globalAlpha = 1; };
    const oval = (x, y, rx, ry, c, lw) => { g.beginPath(); g.ellipse(x, y, Math.max(0.3, rx), Math.max(0.3, ry), 0, 0, 7); if (lw) { g.strokeStyle = ink(); g.lineWidth = lw * 2; g.stroke(); } g.fillStyle = c; g.fill(); };
    // a pint stood on something (h: the height it stands at): lager, bitter or stout; full: 1 to nearly nothing
    const pint = (x, h, z, kind = 0, full = 1) => { const { q, s, lw } = at([x, h, z]), C = [['#f2a51f', '#c9740f'], ['#a8541c', '#7a3710'], ['#2a1512', '#160a09']][kind], t = 0.05, b = 0.037, H = 0.185, w = lw * 0.9, L = (y, sd) => q(sd * (b + (t - b) * y), y * H);
      shape([L(0, -1), L(0, 1), L(1, 1), L(1, -1)], raw('#e8f1f2', 0.92), w); const y = 0.06 + 0.8 * full; shape([L(0.05, -0.92), L(0.05, 0.92), L(y, 0.94), L(y, -0.94)], col(C[0], 'W', 1, 1.1)); shape([L(0.05, 0.25), L(0.05, 0.92), L(y, 0.94), L(y, 0.3)], col(C[1], 'W', 1, 1.1), 0, 0.6); shape([L(y - 0.1, -0.96), L(y - 0.1, 0.96), L(y + 0.06, 1), L(y + 0.06, -1)], raw('#fff4dc')); g.strokeStyle = raw('#ffffff', 0.75); g.lineWidth = Math.max(0.7 * U, s * 0.008); g.beginPath(); g.moveTo(...L(0.15, -0.6)); g.lineTo(...L(0.75, -0.66)); g.stroke(); };
    // a light's glow in front of things straight away (S.glow is for the lamps that flicker)
    const shine = (p3, r, c, a) => { const p = P(p3), R = r * p[2]; g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); gr.addColorStop(0, raw(c, a)); gr.addColorStop(0.45, raw(c, a * 0.4)); gr.addColorStop(1, raw(c, 0)); g.fillStyle = gr; g.fillRect(p[0] - R, p[1] - R, R * 2, R * 2); g.restore(); };
    return { tube, at, shape, oval, pint, shine }; }
  // a thing with a path of its own (build.js S.live.movers), drawn on its own little picture; it turns about the middle of box: [x, y, w, h] on the screen. d: how far off; true: coloured from the finished picture, so there's no join
  function piece(S, n, box, d, draw, ms = 9000, keys = [[0, 0, 0, 0], [1, 0, 0, 0]], same = false) { const [x, y, w, h] = [Math.floor(box[0]), Math.floor(box[1]), Math.ceil(box[2]), Math.ceil(box[3])], c = InkStreet.MKCV(w, h), q = c.getContext('2d', { willReadFrequently: true }), S2 = InkStreet.make(q, S.W, S.H, S.cam, S.mood);
    q.save(); q.translate(-x, -y); q.lineJoin = q.lineCap = 'round'; S2.V = S.V; S2.X = tools(S2); draw(S2); q.restore(); if (same) { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(S.g.canvas, x, y, w, h, 0, 0, w, h); q.restore(); }
    (S.live.movers = S.live.movers || []).push({ n, c, x, y, w, h, d, ms, keys }); }
  // the same furniture put back over somebody who's behind it
  const front = (S, n, box, d, draw) => piece(S, n, box, d, draw, 9000, undefined, true);
  // a gentle swing of so many degrees, round and back
  const swing = (e) => [[0, 0], [0.12, 0.7], [0.25, 1], [0.38, 0.7], [0.5, 0], [0.62, -0.7], [0.75, -1], [0.88, -0.7], [1, 0]].map(([t, k]) => [t, 0, 0, k * e]);
  window.PUBKIT = { tools, piece, front, swing, SAN, SER };
})();
