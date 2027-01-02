// PICTURES OF THE CARS to point at: node tools/salad/sheets.mjs [out folder, docs/cars] [who ...]   (tests/ needs its npm ci)
// <who>.jpg: that person's four (or more), the same camera for all of them so they're to scale; all.jpg: every car there is, numbered (1 to 64, 65 the hire car, 66 on: everybody's extra ones, in the order they were made). The game's own models and js/salad/cars.js, on look.html's page
import fs from 'fs'; import path from 'path'; import { launch, newPage } from '../../tests/lib/game.mjs';
const [out = 'docs/cars', ...who] = process.argv.slice(2), b = await launch(); fs.mkdirSync(out, { recursive: true });
try {
  const p = await newPage(b, { width: 600, height: 440 }), bad = []; p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /salad car/.test(m.text())) bad.push(m.text().slice(0, 300)); });
  await p.goto('http://game.local/tools/salad/look.html'); await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 30000 });
  const put = (n, d) => { const f = path.join(out, n + '.jpg'); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB'); };
  await p.evaluate(async () => {
    const { C, R, scene, THREE } = L, G = await import('/js/salad/garage.js'); L.G = G; R.setPixelRatio(1); L.fit(1200, 880);
    // a plain grey floor, lighter in the middle
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = g.createRadialGradient(256, 256, 10, 256, 256, 256); r.addColorStop(0, '#c9ced6'); r.addColorStop(0.35, '#a9afb9'); r.addColorStop(1, '#7c838f'); g.fillStyle = r; g.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = -0.002; scene.add(f); scene.background = new THREE.Color('#7c838f');
    L.all = G.WHO.flatMap(w => [1, 2, 3, 4].map(n => ({ w, n, id: n > 1 ? w + n : w }))); L.all.push({ w: '', n: 1, id: 'spare' }); for (const id of ['oliver5', 'lewis5', 'lewis6', 'lewis7', 'lewis8', 'ronnie5', 'ronnie6', 'ronnie7', 'ronnie8', 'oliver6', 'oliver7', 'dylan5', 'alfie5', 'dylan6', 'noah5', 'connor5', 'ian5', 'tommy5', 'tommy6', 'tommy7', 'ben5', 'ben6', 'aidanw5', 'aidan5', 'dylan7', 'noah6', 'joe5', 'tommy8']) L.all.push({ w: G.whose(id), n: +id.slice(-1), id });      // (in the order they came: a number never changes, so a new one goes on the end)
    L.all.forEach((e, i) => { e.no = i + 1; e.name = e.w ? G.carOf(e.id).name : 'THE HIRE CAR'; });
    L.shot = async (e) => { await C.prefetch([e.id]); await C.closeTo(e.id); const q = C.make(e.id, 1, null, true), car = { x: 0, y: 0.19, z: 0, q: [0, 0, 0, 1], vx: 0, vy: 0, vz: 0, steer: 0.3, on: true }; scene.add(q.obj); const m = q.obj.children[1].material; m.uniforms = { ...m.uniforms, uSide: { value: new THREE.Vector3() } };      // (no team glow on the floor: only its shadow)
      for (let k = 0; k < 40; k++) q.set(car, 1 / 30); L.see([-2.35, 1.25, 2.75], [0, 0.40, 0.02], 23.5); L.draw(); const i = await createImageBitmap(R.domElement); scene.remove(q.obj); q.dispose(); return i; };
    L.words = (g, s, x, y, w, px, c = '#fff') => { do g.font = `800 ${px}px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`; while (g.measureText(s).width > w && --px > 12); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    L.num = (g, n, x, y, r) => { g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); L.words(g, '' + n, x, y + r * 0.06, r * 1.6, r * 1.15, '#14161a'); };
    L.page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#14161a'; g.fillRect(0, 0, w, h); return [c, g]; };
  });
  const people = await p.evaluate(() => L.G.WHO);
  for (const w of who[0] === 'all' ? [] : who.length ? who : people) put(w, await p.evaluate(async (w) => {
    const l = L.all.filter(e => e.w === w), W = 1200, S = 594, H = 436, T = 84, B = 120, [c, g] = L.page(W, B + Math.ceil(l.length / 2) * (H + T)); L.words(g, (w === 'aidanw' ? 'AIDAN W' : w.toUpperCase()) + "'S CARS", W / 2, B / 2, W - 40, 76);
    for (let i = 0; i < l.length; i++) { const x = i === l.length - 1 && i % 2 === 0 ? (W - S) / 2 : i % 2 * (S + 12), y = B + (i >> 1) * (H + T), im = await L.shot(l[i]); g.drawImage(im, x, y, S, H); L.num(g, l[i].no, x + 48, y + 48, 36); L.words(g, l[i].name, x + S / 2, y + H + T / 2, S - 24, 46); } return c.toDataURL('image/jpeg', 0.88); }, w));
  if (!who.length || who[0] === 'all') put('all', await p.evaluate(async () => {
    const S = 396, H = 290, T = 46, A = 52, R = H + T + A, sets = [...L.G.WHO, ''].map(w => L.all.filter(e => e.w === w)), [c, g] = L.page(4 * S + 12, sets.length * A + sets.reduce((n, l) => n + Math.ceil(l.length / 4), 0) * (H + T)); void R; let top = 0;
    for (const l of sets) { const w = l[0].w; g.fillStyle = '#2a2f38'; g.fillRect(0, top, c.width, A); L.words(g, w ? w === 'aidanw' ? 'AIDAN W' : w.toUpperCase() : 'NOBODY\'S (THE SPARE)', c.width / 2, top + A / 2 + 2, c.width, 40); top += A;
      for (const [i, e] of l.entries()) { const x = i % 4 * (S + 4), y = top + (i >> 2) * (H + T), im = await L.shot(e); g.drawImage(im, x, y, S, H); L.num(g, e.no, x + 40, y + 40, 32); L.words(g, e.name, x + S / 2, y + H + T / 2, S - 10, 34); } top += Math.ceil(l.length / 4) * (H + T); } return c.toDataURL('image/jpeg', 0.86); }));
  if (bad.length) console.log('errors:', bad.slice(0, 5));
} finally { await b.close(); }
