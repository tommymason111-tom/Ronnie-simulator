// A MATERIAL DRAWN TWO WAYS IN A FRAME (js/matviews.js): three.js worked its shader's settings out again at every change-over,
// about 50 times a frame in the pub (see-through things seen from both sides, and furniture's one material on both single
// things and rows). Now none once each has been drawn, and the picture's the same to the pixel:
// the pub from eight places, and a small scene whose materials are changed, given a picture and thrown away as they're used.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('matviews'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      const { THREE: T, renderer: R, scene } = RS, V = R.__views, gl = R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; R.setAnimationLoop(null); await new Promise(f => setTimeout(f, 300));
      let asked = 0; const count = (o, g) => { o.customProgramCacheKey = function () { asked++; return g.call(this); }; }, seen = new Set(); count(T.Material.prototype, T.Material.prototype.customProgramCacheKey);
      scene.traverse(o => { for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) count(m, m.customProgramCacheKey); } });
      const shot = (s, c, on, n = 3) => { V.on = on; for (let i = 0; i < n; i++) { if (i === n - 1) asked = 0; R.render(s, c); } const d = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); return { d, asked }; };
      const diff = (a, z) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== z[i] || a[i + 1] !== z[i + 1] || a[i + 2] !== z[i + 2]) n++; return n; }, many = (d) => { const s = new Set(); for (let i = 0; i < d.length; i += 404) s.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return s.size; };
      const pub = [], cam = new T.PerspectiveCamera(70, W / H, 0.05, 90), nav = RS.room.nav, free = []; for (let k = 0; k < nav.free.length; k++) if (nav.free[k]) free.push(k);
      for (let i = 0; i < 8; i++) { const c = nav.center(free[Math.floor((i + 0.5) * free.length / 8)]); cam.position.set(c.x, 1.6, c.y); cam.rotation.set(0, i * 2.4, 0); cam.updateMatrixWorld(); const a = shot(scene, cam, false), z = shot(scene, cam, true), a2 = shot(scene, cam, false); pub.push({ was: a.asked, now: z.asked, still: diff(a.d, a2.d), differ: diff(a.d, z.d), colours: many(z.d) }); }
      // the small scene: a see-through shape seen from both sides, on a single thing and a row; a solid one on both; then each changed
      const s = new T.Scene(); s.background = new T.Color(0x335577); s.add(new T.HemisphereLight(0xffffff, 0x445566, 2)); const D = new T.DirectionalLight(0xffffff, 2); D.position.set(1, 2, 3); s.add(D);
      const g = new T.TorusKnotGeometry(0.4, 0.13, 60, 10), glass = new T.MeshPhongMaterial({ color: 0xffaa44, transparent: true, opacity: 0.5, side: T.DoubleSide }), solid = new T.MeshLambertMaterial({ color: 0x44cc88 }), M4 = new T.Matrix4();
      for (const [m, y] of [[glass, 0.7], [solid, -0.7]]) { const o = new T.Mesh(g, m), row = new T.InstancedMesh(g, m, 3); o.position.set(-0.3, y, 0); row.position.y = y; for (let i = 0; i < 3; i++) row.setMatrixAt(i, M4.makeTranslation(i * 0.5 - 0.2, 0.1, -0.6 - i * 0.4)); s.add(o, row); }
      const c2 = new T.PerspectiveCamera(60, W / H, 0.1, 20); c2.position.z = 2.6; c2.updateMatrixWorld(); const cv = document.createElement('canvas'); cv.width = cv.height = 16; const q = cv.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 16, 16); q.fillStyle = '#c03'; q.fillRect(0, 0, 8, 8); const tex = new T.CanvasTexture(cv), small = {}, before = R.info.programs.length;
      const step = (name, f) => { f(); const z = shot(s, c2, true, 3), a = shot(s, c2, false, 3), z2 = shot(s, c2, true, 3); small[name] = { was: a.asked, now: z2.asked, differ: diff(a.d, z.d) + diff(a.d, z2.d), colours: many(z.d) }; return z.d; };
      let last = step('as made', () => {}); const moved = {}; const next = (n, f) => { const d = step(n, f); moved[n] = diff(last, d); last = d; };
      next('colour and see-through', () => { glass.color.set(0x3366ff); glass.opacity = 0.8; solid.color.set(0xaa2222); }); next('given a picture', () => { glass.map = solid.map = tex; glass.needsUpdate = solid.needsUpdate = true; }); next('one side', () => { glass.side = T.FrontSide; glass.needsUpdate = true; }); next('both sides again', () => { glass.side = T.DoubleSide; glass.needsUpdate = true; });
      next('another light', () => { const L = new T.PointLight(0xff00ff, 9); L.position.set(0, 0, 2); s.add(L); }); next('thrown away and used again', () => { glass.dispose(); solid.dispose(); solid.color.set(0x222222); }); const during = R.info.programs.length; glass.dispose(); solid.dispose();
      return { pub, small, moved, programs: { before, during, after: R.info.programs.length } };
    });
    console.log('  matviews the pub:', JSON.stringify(r.pub)); console.log('  matviews changes:', JSON.stringify(r.small), JSON.stringify(r.moved), JSON.stringify(r.programs));
    C.ok(r.pub.reduce((n, q) => n + q.was, 0) > 20, `three.js doesn't do it by itself any more: ${JSON.stringify(r.pub)}`); C.ok(r.pub.every(q => q.colours > 40), `nothing much in view: ${JSON.stringify(r.pub)}`);
    for (const [i, q] of r.pub.entries()) { C.ok(q.now <= 2, `place ${i}: ${q.now} shaders worked out again in a frame`); C.ok(q.differ <= q.still, `place ${i}: ${q.differ} pixels differ (${q.still} from one draw to the next)`); }
    for (const k in r.small) { C.ok(r.small[k].differ === 0, `${k}: ${r.small[k].differ} pixels differ`); C.ok(r.small[k].now === 0, `${k}: ${r.small[k].now} worked out again`); } for (const k in r.moved) C.ok(r.moved[k] > 100, `${k}: the change doesn't show`);
    C.ok(r.programs.after === r.programs.before, `shaders left behind: ${JSON.stringify(r.programs)}`); C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3)}`);
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 600)); } finally { await b.close(); }
  return C.fails;
}
