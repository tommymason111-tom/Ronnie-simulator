// The gun camos on the guns themselves (js/camos.js, the game's own models and shader), for looking at:
//   node tools/weapons/camosheet.mjs OUT.png [--gun monstor] [--camos all | a,b] [--guns a,b (one camo on each)] [--cols 2] [--w 585] [--h 270] [--t 12 (dark matter's clock)] [--yaw 0.5]
// One picture: a tile for each, its name and whose it is under it. Uses the tests' browser set-up, like sheet.mjs.
import fs from 'fs';
import { launch, newPage } from '../../tests/lib/game.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : d; };
const o = { gun: opt('gun', 'monstor'), camos: opt('camos', 'all'), guns: opt('guns', ''), cols: +opt('cols', 2), w: +opt('w', 585), h: +opt('h', 270), t: +opt('t', 12), yaw: +opt('yaw', 0.42), zoom: +opt('zoom', 1), title: opt('title', '') };
const b = await launch(), p = await newPage(b, { width: 1200, height: 900 }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto('http://game.local/tools/weapons/studio.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 60000 });
const r = await p.evaluate(async (o) => {
  const THREE = await import('three'), { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'), { newGun, GUN } = await import('/js/sndkit.js'), { CAMOS, CAMO, camoAhead, wearCamo } = await import('/js/camos.js'), { setWeaponEnv } = await import('/js/weapons/mat.js'), { SQ } = window.LobbyData || {};
  const real = performance.now.bind(performance); performance.now = () => o.t * 1000 + real() * 1e-6;
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), ss = 2; R.setPixelRatio(1); R.setSize(o.w * ss, o.h * ss); R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 0);
  const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; setWeaponEnv(env, 1); const sc = new THREE.Scene(); sc.environment = env; sc.environmentIntensity = 0.6;
  const lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); }; lamp(0xfff2e2, 2.0, 2, 2.4, 1.4); lamp(0xdfe8ff, 0.9, 1.5, 0.2, -2); lamp(0xffffff, 1.2, -2, 1.4, 0.4); sc.add(new THREE.HemisphereLight(0xe8eef6, 0x403830, 0.45));
  const list = o.guns ? o.guns.split(',').map(g => [g, o.camos === 'all' ? 'darkmatter' : o.camos]) : (o.camos === 'all' ? [null, ...CAMOS.map(c => c.id)] : o.camos.split(',')).map(c => [o.gun, c]);
  const top = o.title ? 64 : 0, bar = 58, rows = Math.ceil(list.length / o.cols), cv = document.createElement('canvas'); cv.width = o.cols * o.w; cv.height = top + rows * (o.h + bar); const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, cv.height); bg.addColorStop(0, '#39414e'); bg.addColorStop(1, '#22262e'); g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); g.textAlign = 'center'; if (o.title) { g.fillStyle = '#f0b440'; g.font = '900 34px "Arial Black", Arial'; g.fillText(o.title, cv.width / 2, 44); }
  let tris = 0, draws = 0;
  for (const [i, [gun, id]] of list.entries()) {
    if (id) await camoAhead(id); const m = newGun(gun); m.userData.lodLock = 0; wearCamo(m, id); const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), root = new THREE.Group(); m.position.sub(c); root.add(m); root.rotation.y = Math.PI / 2; const spin = new THREE.Group(); spin.add(root); sc.add(spin);
    const cam = new THREE.PerspectiveCamera(24, o.w / o.h, 0.01, 10), half = Math.max(s.z / 2 * 1.06 / (o.w / o.h), s.y / 2 * 1.14) / o.zoom, d = half / Math.tan(12 * Math.PI / 180) + s.x; cam.position.set(Math.sin(o.yaw) * d, d * 0.16, Math.cos(o.yaw) * d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    // (its middle as it's seen, and its size, put in the tile's middle)
    spin.updateMatrixWorld(true); { let u0 = 9, u1 = -9, w0 = 9, w1 = -9; const v = new THREE.Vector3(); m.traverse(q => { const P = q.geometry && q.geometry.attributes.position; if (P) for (let j = 0; j < P.count; j += 7) { v.fromBufferAttribute(P, j).applyMatrix4(q.matrixWorld).project(cam); u0 = Math.min(u0, v.x); u1 = Math.max(u1, v.x); w0 = Math.min(w0, v.y); w1 = Math.max(w1, v.y); } });
      const k = Math.min(1.86 / (u1 - u0), 1.8 / (w1 - w0)) * o.zoom, W = o.w * ss, H = o.h * ss; cam.setViewOffset(W * k, H * k, W * k * (0.5 + (u0 + u1) / 4) - W / 2, H * k * (0.5 - (w0 + w1) / 4) - H / 2, W, H); }
    R.render(sc, cam); if (id === 'darkmatter' || !id) { draws = R.info.render.calls; tris = R.info.render.triangles; } sc.remove(spin);
    const x = (i % o.cols) * o.w, y = top + Math.floor(i / o.cols) * (o.h + bar), q = g.createRadialGradient(x + o.w / 2, y + o.h * 0.5, 10, x + o.w / 2, y + o.h * 0.5, o.w * 0.55); q.addColorStop(0, 'rgba(150,164,186,0.42)'); q.addColorStop(1, 'rgba(150,164,186,0)'); g.save(); g.beginPath(); g.rect(x, y, o.w, o.h + bar); g.clip(); g.fillStyle = q; g.fillRect(x, y, o.w, o.h + bar); g.restore();
    g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, x, y, o.w, o.h); const C = CAMO[id], who = C && C.who; g.fillStyle = '#fff'; g.font = '900 22px "Arial Black", Arial'; g.fillText(o.guns ? GUN[gun].name : C ? C.name : 'NO CAMO', x + o.w / 2, y + o.h + 24); g.fillStyle = '#b9c3d3'; g.font = '15px Arial'; g.fillText(o.guns ? '' : C ? (who ? who.toUpperCase().replace('AIDANW', 'AIDAN W').replace(/^AIDAN$/, 'AIDAN O') + ': ' : '') + C.line : 'as it is now', x + o.w / 2, y + o.h + 45);
  }
  return { png: cv.toDataURL('image/png'), draws, tris, programs: R.info.programs.length };
}, o);
fs.writeFileSync(A[0], Buffer.from(r.png.split(',')[1], 'base64')); console.log(`${A[0]}: a gun's draws ${r.draws}, triangles ${r.tris}, shader programs in the whole sheet ${r.programs}`); if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n').slice(0, 1500)); await b.close(); process.exit(0);
