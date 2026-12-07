// EVERY SIGN READS (the AAA pass, signage): each text sign a place puts up (kit.label) is laid out again here the way
// textures.js signTex lays it out (words wrapped at spaces, the letters made smaller until they fit), and must: fit
// (no word or line cut off at the edge), be big enough to read (letters at least SIGN_MIN of what kit.label aims for,
// 3.5cm, or on a label too small for that, of the biggest its words could be on it; and never under 5mm), not start a
// line with a dash or a dot or end one on an opening bracket, and not sit on another sign (two on the same wall
// overlapping). Posters and notices laid out by pubDress.js poster() report their own fit: every word
// in, the smallest letters at least POSTER_MIN_CM (0.7) tall. PLACE=pub (default) or a list; SIGN_MIN (0.8).
// (tests/signfit.test.mjs checks the painting itself: every line of text in its picture, none squashed)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('signread'), b = await launch(), MIN = +(process.env.SIGN_MIN || 0.8), PMIN = +(process.env.POSTER_MIN_CM || 0.7);
  try {
    for (const place of (process.env.PLACE || 'pub').split(',')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await p.addInitScript(() => { globalThis.__signLog = []; });
      await startGame(p, { place, mode: 'roam' });
      const r = await p.evaluate(({ MIN, PMIN }) => {
        const FONT = '"Arial Black", "Impact", "Helvetica Neue", Arial, sans-serif', g = document.createElement('canvas').getContext('2d');
        const wrap = (text, maxW) => { const out = []; for (const para of text.split('\n')) { let line = ''; for (const word of para.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; } out.push(line); } return out; };
        const log = globalThis.__signLog || [], bad = [], T = RS.THREE; let text = 0, smallest = 9;
        for (const s of log) {
          if (s.poster) { text++; const where = `poster "${s.text.slice(0, 40)}" (${s.w.toFixed(2)} x ${s.h.toFixed(2)}m at ${s.pos.map(v => v.toFixed(2)).join(', ')})`;
            if (!s.poster.ok) bad.push(['cut off', where]); else if (s.poster.cm < PMIN) bad.push(['too small', `${where}: its smallest letters ${s.poster.cm.toFixed(2)}cm tall`]); continue; }
          if (!s.font) continue; text++;
          const { W, H, size, minPx } = s.font, padX = W * 0.06, padY = Math.min(H * 0.14, W * 0.06), maxW = W - padX * 2, maxH = H - padY * 2;
          let fit = 0, lines = [];      // (textures.js fitText: from the size asked for down in 2s, the first that fits)
          for (let z = size; z > 6; z -= 2) { g.font = `900 ${z}px ${FONT}`; lines = wrap(s.text, maxW); if (lines.length * z * 1.12 <= maxH && lines.every(l => g.measureText(l).width <= maxW)) { fit = z; break; } }
          const where = `"${s.text.slice(0, 48)}" (${s.w.toFixed(2)} x ${s.h.toFixed(2)}m at ${s.pos.map(v => v.toFixed(2)).join(', ')})`;
          if (!fit) { bad.push(['cut off', where]); continue; }
          // (the size to hold it to: kit.label's 3.5cm, or on a label too small for that, the biggest its words could have on
          // it. Small print on a small label is fine, as big as it can be: a fridge's 1°C, a push plate, a cellar log)
          let best = 0; for (let z = Math.max(size, minPx); z > 6; z -= 2) { g.font = `900 ${z}px ${FONT}`; const ls = wrap(s.text, maxW); if (ls.length * z * 1.12 <= maxH && ls.every(l => g.measureText(l).width <= maxW)) { best = z; break; } }
          const aim = Math.min(minPx, best || minPx), cm = fit / W * s.w * 100 * 0.72, cmAim = aim / W * s.w * 100 * 0.72;      // (capital letters: about 0.72 of the font size)
          smallest = Math.min(smallest, fit / aim);
          if (fit < aim * MIN || cm < 0.5) bad.push(['too small', `${where}: letters ${cm.toFixed(1)}cm tall, could be ${cmAim.toFixed(1)}cm`]);
          for (const l of lines) if (/^[—–\-·:;,.)]/.test(l.trim()) || /[(—–]$/.test(l.trim())) bad.push(['bad break', `${where}: a line "${l}"`]);
        }
        // (two signs on one wall, overlapping: upright ones whose planes are within 3cm and whose rectangles cross)
        const quads = log.filter(s => s.text !== 'decal').map(s => { const o = new T.Object3D(); o.position.fromArray(s.pos); o.rotation.set(...s.rot); o.updateMatrixWorld(true);
          const n = new T.Vector3(0, 0, 1).applyQuaternion(o.quaternion), u = new T.Vector3(1, 0, 0).applyQuaternion(o.quaternion), v = new T.Vector3(0, 1, 0).applyQuaternion(o.quaternion);
          return { s, c: o.position.clone(), n, u, v }; }).filter(q => Math.abs(q.n.y) < 0.3);
        for (let i = 0; i < quads.length; i++) for (let j = i + 1; j < quads.length; j++) { const A = quads[i], B = quads[j];
          if (A.n.dot(B.n) < 0.98 || Math.abs(A.n.dot(B.c.clone().sub(A.c))) > 0.03) continue;
          const d = B.c.clone().sub(A.c), du = Math.abs(d.dot(A.u)), dv = Math.abs(d.dot(A.v));
          const ox = (A.s.w + B.s.w) / 2 - du, oy = (A.s.h + B.s.h) / 2 - dv;
          if (ox > 0.01 && oy > 0.01) bad.push(['overlap', `"${A.s.text.slice(0, 30)}" and "${B.s.text.slice(0, 30)}" (${ox.toFixed(2)} x ${oy.toFixed(2)}m at ${A.c.toArray().map(v => v.toFixed(2)).join(', ')})`]); }
        return { all: log.length, text, bad, smallest };
      }, { MIN, PMIN });
      console.log(`  ${place}: ${r.all} signs, ${r.text} of them words; the smallest letters ${(r.smallest * 100).toFixed(0)}% of the size they could be; ${r.bad.length} problems`);
      for (const [k, w] of r.bad.slice(0, 40)) console.log(`    ${k}: ${w}`);
      C.ok(r.text > 10, `${place}: only ${r.text} text signs logged (the log isn't working)`);
      C.ok(!r.bad.length, `${place}: ${r.bad.length} sign problems: ${r.bad.slice(0, 3).map(x => x.join(': ')).join(' | ')}`);
      C.ok(!p.errors.length, `${place}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      await p.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
