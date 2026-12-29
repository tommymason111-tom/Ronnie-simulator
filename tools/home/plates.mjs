// The picture of the lobby's plates (assets/home/plates.webp), taken of the real 3D ones (js/lobbyplate.js) in the lobby's own light: it stands in for them till they're
// there. Four, one under the other, each 1.84 m across and 62 cm down with the plate's middle 28 cm from the top: yours, a mate's, one waiting for somebody,
// a mate's from higher up. The browser's own webp is twice the size it needs to be: pack it again after (python3 with Pillow: quality 80, alpha_quality 60, method 6; about 51 KB). Run it again if the plates change:   node tools/home/plates.mjs [another place to put it]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { launch, newPage } = await import(path.join(ROOT, 'tests/lib/game.mjs'));
const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
const d = await p.evaluate(async () => {
  const W = 640, H = 216, k = W / 1.84, c = document.createElement('canvas'), M = await import('./js/lobby3d.js'), S = M.makeStage(c); S.size(W, H * 4, 1); while (!S.plated) await new Promise(r => setTimeout(r, 50));
  const at = (i, big, who, v) => ({ i, x: W / 2, y: i * H + 0.28 * k, k, z: i, big, who, foot: who ? 1 : 0, v }); S.plates([at(0, true, 'a'), at(1, false, 'b'), at(2, false, ''), at(3, false, 'c', { X: 0, h: 3.98, d: 6.72, p: 19.21 * Math.PI / 180 })]);
  S.people([], 0); const u = c.toDataURL('image/webp', 0.9); S.dispose(); return u;
});
const out = process.argv[2] || path.join(ROOT, 'assets/home/plates.webp'); fs.writeFileSync(out, Buffer.from(d.split(',')[1], 'base64')); console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB'); await b.close(); process.exit(0);
