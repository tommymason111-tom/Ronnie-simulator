// A PLACE IN LITTLE (js/levels/roomlight.js): what fills each 20 cm of a room and what colour it is, in one small 3D picture the floors, glass and tins look themselves up in.
//   node tools/graphics/volume.mjs shop|restaurant, then the same again with AGAIN=1 (the room as its own new light lights it)
//         -> assets/light/<place>.bin (a browser, about a minute). After moving or repainting anything big in that place; never by hand
// The place is built afresh (no people, no food), cut into slabs from all six sides, and each slab looked at: how much of each little cube is filled, and the light coming off it.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { launch, newPage, startGame, ROOT } from '../../tests/lib/game.mjs';
const place = process.argv[2] || 'shop', b = await launch(), t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
try {
  const p = await newPage(b, { width: 300, height: 300 }); await startGame(p, { place, mode: 'roam' }); say('in');
  const r = await p.evaluate(async ([place, AGAIN]) => {
    RS.renderer.setAnimationLoop(null); const T = RS.THREE, R = RS.renderer, { VOLS } = await import('./js/levels/roomlight.js'), V = VOLS[place], sc = new T.Scene();
    window.__rlPlain = !AGAIN; window.__rlBake = true; window.__weather.set('clear', 0.42); window.__weather.update(0.1, null);
    await (place === 'shop' ? (await import('./js/levels/supermarket.js')).buildSupermarket : (await import('./js/levels/restaurant.js')).buildRestaurant)(sc); window.__rlPlain = false;
    const [nx, ny, nz] = V.n, [x0, y0, z0] = V.min, [x1, y1, z1] = V.max, B = new T.Box3(), box = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)), SS = 3; L = []; let kept = 0;
    sc.updateMatrixWorld(true); sc.traverse(o => { if (o.isDirectionalLight) o.intensity = 0; if (!o.isMesh) return; const m = [].concat(o.material)[0]; B.setFromObject(o);
      const no = m.transparent || m.isShaderMaterial || m.blending === T.AdditiveBlending || /led panels|sheen|sky|bulbs/.test(o.name) || (!o.isInstancedMesh && !B.isEmpty() && (B.max.y < 0.03 || (B.max.y - B.min.y < 0.02 && B.min.y > y1 - 0.5) || !B.intersectsBox(box))); if (no) o.visible = false; else { kept++; if (B.isEmpty()) o.visible = false; else L.push([o, B.clone()]); o.frustumCulled = false; } });
    const C = new Float32Array(nx * ny * nz * 3), A = new Float32Array(nx * ny * nz * 3), W = new Float32Array(nx * ny * nz), N = [nx, ny, nz], lo = [x0, y0, z0], hi = [x1, y1, z1], tm = R.toneMapping; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0); const fog = sc.fog; sc.fog = new T.Fog(0, 1e4, 2e4); sc.background = null;
    for (let ax = 0; ax < 3; ax++) for (const s of [1, -1]) {
      const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, nu = N[u], nv = N[v], ns = N[ax], rt = new T.WebGLRenderTarget(nu * SS, nv * SS, { type: T.FloatType }), cam = new T.OrthographicCamera(-(hi[u] - lo[u]) / 2, (hi[u] - lo[u]) / 2, (hi[v] - lo[v]) / 2, -(hi[v] - lo[v]) / 2, 0, 1), buf = new Float32Array(nu * SS * nv * SS * 4);
      const mid = lo.map((q, i) => (q + hi[i]) / 2), dir = [0, 0, 0]; dir[ax] = s; cam.up.set(0, ax === 1 ? 0 : 1, ax === 1 ? 1 : 0); cam.position.set(...mid); cam.lookAt(mid[0] - dir[0], mid[1] - dir[1], mid[2] - dir[2]);
      // (which way the picture's own across and up run along the place's)
      cam.updateMatrixWorld(true); const e = cam.matrixWorld.elements, ru = Math.sign(e[u]), rv = Math.sign(e[4 + v]), step = (hi[ax] - lo[ax]) / ns;
      for (let k = 0; k < ns; k++) { const face = s > 0 ? lo[ax] + (k + 1) * step : lo[ax] + k * step; cam.position.setComponent(ax, face); cam.near = 0; cam.far = step; cam.updateProjectionMatrix(); const z0_ = lo[ax] + k * step, z1_ = z0_ + step; for (const [o, q] of L) o.visible = q.max.getComponent(ax) > z0_ && q.min.getComponent(ax) < z1_; R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, nu * SS, nv * SS, buf);
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { let a = 0, r_ = 0, g = 0, bl = 0; for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) { const q = ((j * SS + y) * nu * SS + i * SS + x) * 4; if (buf[q + 3] > 0.5) { a++; r_ += Math.min(2, buf[q]); g += Math.min(2, buf[q + 1]); bl += Math.min(2, buf[q + 2]); } } if (!a) continue;
          const at = [0, 0, 0]; at[ax] = k; at[u] = ru > 0 ? i : nu - 1 - i; at[v] = rv > 0 ? j : nv - 1 - j; const n = (at[2] * ny + at[1]) * nx + at[0]; A[n * 3 + ax] = Math.max(A[n * 3 + ax], a / SS / SS); W[n] += a; C[n * 3] += r_; C[n * 3 + 1] += g; C[n * 3 + 2] += bl; } } rt.dispose(); }
    R.setRenderTarget(null); R.toneMapping = tm; let full = 0; const out = new Uint8Array(nx * ny * nz * 4), K = V.k;
    for (let n = 0; n < W.length; n++) { if (!W[n]) continue; full++; const a = Math.min(1, Math.max(A[n * 3], A[n * 3 + 1], A[n * 3 + 2])); for (let c = 0; c < 3; c++) out[n * 4 + c] = Math.round(Math.sqrt(Math.min(1, C[n * 3 + c] / W[n] / K)) * a * 255); out[n * 4 + 3] = Math.round(a * 255); }
    let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode(...out.subarray(i, i + 32768)); return { kept, full, all: W.length, b: btoa(s) }; }, [place, !!process.env.AGAIN]);
  const raw = Buffer.from(r.b, 'base64'), N = raw.length / 4, pl = Buffer.alloc(raw.length); for (let c = 0; c < 4; c++) for (let i = 0, was = 0; i < N; i++) { const v = raw[i * 4 + c]; pl[c * N + i] = v - was; was = v; }      // (a colour at a time, each as what it is more than the last: half the size packed)
  const f = path.join(ROOT, `assets/light/${place}.bin`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, zlib.gzipSync(pl, { level: 9 })); if (process.env.RAW) fs.writeFileSync(process.env.RAW, raw); say(r.kept, 'meshes,', r.full, 'of', r.all, 'filled,', fs.statSync(f).size, 'bytes'); if (p.errors.length) console.log(p.errors.slice(0, 3).join('\n'));
} finally { await b.close(); }
