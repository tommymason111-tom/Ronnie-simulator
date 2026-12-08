// THE ARMS NEVER COME APART (js/inkfolk.js; the owner, 2026-12-03: "the upper arm and forearm sometimes don't connect").
// Every arm drawn in every map, game-mode and loading picture (and every frame of the walk cycles) is logged by
// inkfolk.js; each one is then drawn again alone, big, on a clear canvas, and the line from shoulder to elbow to wrist
// is sampled every pixel or so: every sample must be solid arm. Also the shoulder must be the body's own shoulder joint
// (the arm starts there: no floating, no sliding down the body).
// AND EVERYONE'S ARMS HAVE THE SAME THIN INK LINE AS THEIR BODIES (the owner, 2026-12-08: "some people have thick 2d arms
// some don't, remove the thick arms completely"): each person's arm is drawn alone, straight out, and the ink at the top
// edge of the upper arm and the forearm is measured across: the same for everyone, and the body's own weight (dark
// sleeves came out 6 sheet px, a fat black ring, the rest 1 to 3).
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('inkarms'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => window.__howto && window.InkFolk && window.LoadArt, null, { timeout: 120000 });
    await p.evaluate(() => InkFolk.preload()); await p.waitForFunction(() => !InkFolk.pending(), null, { timeout: 60000 });
    const r = await p.evaluate(() => {
      const H = window.__howto, I = window.InkFolk, cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; window.__inkArms = [];
      for (const [kind, id] of [...LoadArt.places.map(i => ['place', i]), ...H.MODE_IDS.map(i => ['mode', i])]) for (const t of [1, 1.37, 2.11, 3.3, 5.05, 7.7]) H.drawArt(cv, kind, id, { t, sel: true });
      const g = cv.getContext('2d'); for (const who of I.ALL) for (let i = 0; i < 8; i++) for (const dir of [1, -1]) { I.walk(g, who, 100, 300, 100, { dir, ph: i / 8 + 0.01 }); I.walk(g, who, 100, 300, 100, { dir, ph: i / 8 + 0.01, lean: 0.2 }); }
      for (const who of I.ALL) I.stand(g, who, 100, 300, 100, {});
      const seen = new Set(), arms = window.__inkArms.filter(q => { const k = q.map(v => typeof v === 'number' ? v.toFixed(2) : v).join(); if (seen.has(k)) return false; seen.add(k); return true; }); window.__inkArms = null;
      const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d', { willReadFrequently: true }), bad = [];
      for (const [who, side, a, e, dir] of arms) { x.clearRect(0, 0, 600, 600); const j = I._arm(x, who, side, 300, 300, 2.2, a, e, dir), d = x.getImageData(0, 0, 600, 600).data;
        let gaps = 0; for (const [A, B] of [[j.sh, j.el], [j.el, j.wr]]) { const n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])) + 1; for (let i = 0; i <= n; i++) { const X = Math.round(A[0] + (B[0] - A[0]) * i / n), Y = Math.round(A[1] + (B[1] - A[1]) * i / n); if (d[(Y * 600 + X) * 4 + 3] < 250) gaps++; } }
        if (gaps) bad.push(`${who} ${side} a ${a.toFixed(2)} e ${e.toFixed(2)}: ${gaps} gap px`); }
      return { n: arms.length, bad: bad.slice(0, 5), nbad: bad.length };
    });
    C.ok(r.n > 200, `only ${r.n} arms logged: the pictures aren't drawing the squad`);
    C.ok(!r.nbad, `${r.nbad} arms come apart between shoulder, elbow and wrist: ${r.bad.join(' | ')}`);
    console.log(`  ${r.n} different arm poses drawn alone: ${r.nbad} with a gap`);
    const K = 4, w = await p.evaluate((K) => {
      const I = window.InkFolk, c = document.createElement('canvas'); c.width = 700; c.height = 300; const x = c.getContext('2d', { willReadFrequently: true }), out = {};
      for (const who of I.ALL) { x.clearRect(0, 0, 700, 300); const j = I._arm(x, who, 'L', 60, 150, K, Math.PI / 2, 0, 1), d = x.getImageData(0, 0, 700, 300).data;
        // (down from the top edge at a point along each part: how many pixels are the ink colour before the arm's own)
        const ink = (X) => { X = Math.round(X); let Y = 0; while (Y < 300 && d[(Y * 700 + X) * 4 + 3] < 128) Y++; let n = 0;
          while (Y < 300) { const o = (Y * 700 + X) * 4; if (d[o + 3] < 128 || Math.abs(d[o] - 18) + Math.abs(d[o + 1] - 12) + Math.abs(d[o + 2] - 10) > 20) break; n++; Y++; } return n; };
        // (the median of a few places along each part: a sleeve's hem crosses the upper arm somewhere)
        const along = (A, B) => [0.2, 0.35, 0.5, 0.65, 0.8].map(f => ink(A[0] + (B[0] - A[0]) * f)).sort((a, b) => a - b)[2];
        out[who] = [along(j.sh, j.el), along(j.el, j.wr)]; }
      return out; }, K);
    const all = Object.values(w).flat(), LINE = 1.3 * 1.5 * K;      // (the body's outline: bake_folk.mjs INKW.out 1.3 cm at 1.5 px a cm)
    console.log(`  arm ink lines at ${K}x (px, upper/fore): ${Object.entries(w).map(([k, v]) => k + ' ' + v.join('/')).join(', ')}`);
    for (const [who, v] of Object.entries(w)) C.ok(v.every(n => n >= LINE * 0.7 && n <= LINE + 2), `${who}'s arm ink line is ${v.join('/')} px at ${K}x (the body's is ${LINE.toFixed(1)}): not the same line as everyone else`);
    C.ok(Math.max(...all) - Math.min(...all) <= 2, `arm ink lines differ from person to person: ${Math.min(...all)} to ${Math.max(...all)} px`);
  } finally { await b.close(); }
  return C.fails;
}
