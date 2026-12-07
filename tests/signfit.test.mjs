// Words on signs, posters, labels and packaging (the map brief §10, 2.31.272): every line of text a place paints onto a
// picture (canvas fillText/strokeText into a canvas that isn't on the page: a texture) while it loads and plays for a few
// seconds, checked where it's drawn, on an upright phone:
//  - clipped: no letter past the edge of its picture (the glyphs' own bounds, through the canvas's transform)
//  - squeezed: no line squashed under 85% of its width by fillText's maxWidth (stretched lettering)
//  - misfit: every sign textures.js fitText couldn't fit in its box at its smallest size (it reports them)
//  - broken: no word split across two lines (REFRIGER / ATORS: the two halves are one word in the game's own code, and
//    the two words with a space between aren't)
//  - overlap: no two different lines drawn over each other (a picture painted over whole, a TV's next frame, starts
//    again; the part of a line the code crops away itself, a ticker under its label, isn't seen and doesn't count)
// Each problem names the place, its words, its picture's size and the code that drew it. ALLOW below is for something
// meant (with the reason). PLACES=garden,pub (default: the four on the map picker); SIGNFIT_OUT=file.json writes every
// line found, for a look.
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

const PLACES = (process.env.PLACES || 'pub,shop,garden,restaurant').split(',');
// [place or '*', words (regex), the problem (regex), why it's meant]
const ALLOW = [
];

// every word in the game's code, for the broken-word check (a line's last word + the next line's first word)
function codeText() {
  let s = ''; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js')) s += fs.readFileSync(p, 'utf8') + '\n'; } };
  walk(path.join(ROOT, 'js')); return s.toLowerCase();
}

function hook() {
  const R = window.__sf = { calls: [] }; window.__rsMisfit = R.misfit = [];
  const sess = new WeakMap(), gen = new WeakMap(); let n = 0;
  // a canvas sized again is a new picture (textures.js draws waiting signs one after another into one spare canvas)
  for (const k of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k);
    Object.defineProperty(HTMLCanvasElement.prototype, k, { ...d, set(v) { sess.set(this, ++n); gen.set(this, n); return d.set.call(this, v); } }); }
  const P = CanvasRenderingContext2D.prototype;
  // the code's own crop (save, rect, clip ... restore: a news ticker scrolling under its label): only the part of a line
  // inside it is seen, so only that part counts. Kept per context, a rectangle in the picture's pixels (null: none)
  const st = new WeakMap(), S = (g) => { let s = st.get(g); if (!s || s.gen !== gen.get(g.canvas)) st.set(g, s = { gen: gen.get(g.canvas), clip: null, stack: [], path: null }); return s; };
  const tbox = (g, x0, y0, x1, y1) => { const T = g.getTransform(), q = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([u, v]) => [T.a * u + T.c * v + T.e, T.b * u + T.d * v + T.f]);
    return [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1]))]; };
  const cut = (a, b) => (a && b ? [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])] : a || b);
  const wrap = (fn, f) => { const o = P[fn]; P[fn] = function (...a) { try { f(this, ...a); } catch (e) { /* (never breaks the drawing) */ } return o.apply(this, a); }; };
  wrap('save', (g) => { const s = S(g); s.stack.push(s.clip); });
  wrap('restore', (g) => { const s = S(g); if (s.stack.length) s.clip = s.stack.pop(); });
  wrap('beginPath', (g) => { S(g).path = null; });
  wrap('rect', (g, x, y, w, h) => { const s = S(g), b = tbox(g, x, y, x + w, y + h); s.path = s.path ? [Math.min(s.path[0], b[0]), Math.min(s.path[1], b[1]), Math.max(s.path[2], b[2]), Math.max(s.path[3], b[3])] : b; });
  wrap('clip', (g) => { const s = S(g); if (s.path) s.clip = cut(s.clip, s.path); });      // (a path of curves: not followed, nothing cropped)
  // ...and one painted over whole is a new picture too (a TV's next frame starts with a fill over all of it)
  for (const fn of ['fillRect', 'clearRect']) wrap(fn, (g, x, y, w, h) => { const c = g.canvas; if (!c || c.isConnected || !sess.has(c)) return;
    if (fn === 'fillRect' && (g.globalAlpha < 1 || (typeof g.fillStyle === 'string' && /^rgba|^#[\da-f]{8}$/i.test(g.fillStyle) && !/,\s*1\)$|ff$/i.test(g.fillStyle)))) return;      // (see-through: what was there shows)
    const b = cut(tbox(g, x, y, x + w, y + h), S(g).clip); if (b[0] <= 1 && b[1] <= 1 && b[2] >= c.width - 1 && b[3] >= c.height - 1) sess.set(c, ++n); });
  for (const fn of ['fillText', 'strokeText']) { const orig = P[fn];
    P[fn] = function (t, x, y, mw) {
      try { const c = this.canvas; t = String(t);
        if (c && !c.isConnected && t.trim() && c.width >= 24 && c.height >= 12 && isFinite(x) && isFinite(y)) {
          const m = this.measureText(t), T = this.getTransform(), px = parseFloat((this.font.match(/([\d.]+)px/) || [])[1]) || 10;
          let l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; const a = -m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
          let sq = 1; if (mw != null && isFinite(mw) && m.width > mw) { sq = Math.max(0, mw) / m.width; l *= sq; r *= sq; }
          const pts = [[x + l, y + a], [x + r, y + a], [x + l, y + d], [x + r, y + d]].map(([u, v]) => [T.a * u + T.c * v + T.e, T.b * u + T.d * v + T.f]);
          const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), sc = Math.hypot(T.a, T.b), box = cut([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], S(this).clip);
          if (box[2] - box[0] < 1 || box[3] - box[1] < 1) return orig.apply(this, arguments);      // (cropped right out: not seen)
          if (!sess.has(c)) sess.set(c, ++n);
          const at = (new Error().stack || '').split('\n').filter(s => /\.js/.test(s) && !/textures\.js|icons\.js|__sf|<anonymous>/.test(s)).slice(0, 2)
            .map(s => s.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').replace(/\?v=[^:]*/, '')).join(' < ');
          R.calls.push({ c, s: sess.get(c), t, fn, font: this.font, px: px * sc, align: this.textAlign, x: T.a * x + T.c * y + T.e, y: T.b * x + T.d * y + T.f,
            box, W: c.width, H: c.height, sq, at });
        }
      } catch (e) { /* (the check never breaks the drawing) */ }
      return orig.apply(this, arguments);
    };
  }
}

function look() {
  const R = window.__sf, out = { clipped: [], squeezed: [], pairs: [], overlap: [], misfit: R.misfit.slice(), lines: [] };
  const f = (v) => Math.round(v);
  const by = new Map(); for (const q of R.calls) { (by.get(q.s) || by.set(q.s, []).get(q.s)).push(q); }
  for (const list of by.values()) {
    for (const q of list) {
      const [l, t, r, b] = q.box, tol = Math.max(1.5, q.px * 0.04);
      const over = [Math.max(0, -l), Math.max(0, -t), Math.max(0, r - q.W), Math.max(0, b - q.H)];
      if (over.some(o => o > tol)) out.clipped.push({ t: q.t, W: q.W, H: q.H, box: q.box.map(f), px: f(q.px), at: q.at });
      if (q.sq < 0.85) out.squeezed.push({ t: q.t, W: q.W, H: q.H, sq: +q.sq.toFixed(2), px: f(q.px), at: q.at });
      out.lines.push({ t: q.t, W: q.W, H: q.H, box: q.box.map(f), px: f(q.px), at: q.at });
    }
    // lines one under the other (same letters, same anchor, the next a line's height or so lower): a word split between them?
    for (let i = 0; i + 1 < list.length; i++) { const A = list[i], B = list[i + 1];
      if (A.font !== B.font || A.align !== B.align || Math.abs(A.x - B.x) > 1.5) continue;
      const dy = B.y - A.y; if (dy < A.px * 0.6 || dy > A.px * 1.8) continue;
      const a = (A.t.trim().match(/([A-Za-z]+)$/) || [])[1], bw = (B.t.trim().match(/^([A-Za-z]+)/) || [])[1];
      if (a && bw && !/[-‐‑]$/.test(A.t.trim())) out.pairs.push({ a, b: bw, t: A.t + ' / ' + B.t, W: A.W, H: A.H, at: A.at });
    }
    // two different lines over each other (the same words twice is a shadow or an outline)
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const A = list[i], B = list[j];
      if (A.t.trim() === B.t.trim()) continue;
      const ix = Math.min(A.box[2], B.box[2]) - Math.max(A.box[0], B.box[0]), iy = Math.min(A.box[3], B.box[3]) - Math.max(A.box[1], B.box[1]);
      if (ix <= 2 || iy <= 2) continue;
      const area = (q) => (q.box[2] - q.box[0]) * (q.box[3] - q.box[1]);
      if (ix * iy > 0.15 * Math.min(area(A), area(B))) out.overlap.push({ t: A.t + ' | ' + B.t, W: A.W, H: A.H, at: B.at });
    }
  }
  return out;
}

export default async function () {
  const C = checker('signfit'), b = await launch(), SRC = codeText(), all = {};
  const word = (w) => new RegExp('(^|[^a-z])' + w + '([^a-z]|$)').test(SRC);
  const allowed = (place, kind, t) => ALLOW.find(([p, re, k]) => (p === '*' || p === place) && new RegExp(re).test(t) && new RegExp(k).test(kind));
  try {
    for (const place of PLACES) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await p.addInitScript(hook);
        await startGame(p, { place, mode: 'roam' });
        await p.evaluate(() => { RS.renderer.setAnimationLoop(null); for (let i = 0; i < 3; i++) { RS.sim(2, 1 / 30); RS.shot(); } });
        const r = await p.evaluate(look);
        const bad = (kind, q, msg) => { if (!allowed(place, kind, q.t)) C.ok(false, `${place}: ${kind}: ${msg} (${q.at || 'no stack'})`); };
        for (const q of r.clipped) bad('clipped', q, `"${q.t}" runs off its ${q.W}x${q.H} picture (${q.px}px letters, box ${q.box.join(',')})`);
        for (const q of r.squeezed) bad('squeezed', q, `"${q.t}" squashed to ${Math.round(q.sq * 100)}% to fit (${q.W}x${q.H})`);
        for (const q of r.misfit) bad('misfit', { t: q.text }, `"${q.text}" doesn't fit its ${q.w}x${q.h} box even at ${q.size}px`);
        for (const q of r.pairs) { const a = q.a.toLowerCase(), w = q.b.toLowerCase();
          if (word(a + w) && !word(a) && !SRC.includes(a + ' ' + w) && !SRC.includes(a + '\\n' + w)) bad('broken', q, `"${q.t}" splits "${q.a}${q.b}" across two lines`); }
        for (const q of r.overlap) bad('overlap', q, `"${q.t}" drawn over each other (${q.W}x${q.H})`);
        C.ok(r.lines.length > 0, `${place}: no text found at all (the check isn't seeing the signs)`);
        C.ok(!p.errors.length, `${place}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
        all[place] = r.lines;
        console.log(`signfit ${place}: ${r.lines.length} lines, ${r.clipped.length} clipped, ${r.squeezed.length} squeezed, ${r.misfit.length} misfit, ${r.overlap.length} overlapping`);
      } catch (e) { C.ok(false, `${place}: ${e.message.slice(0, 200)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  if (process.env.SIGNFIT_OUT) fs.writeFileSync(process.env.SIGNFIT_OUT, JSON.stringify(all, null, 1));
  return C.fails;
}
