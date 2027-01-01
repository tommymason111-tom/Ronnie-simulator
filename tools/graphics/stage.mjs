// A CAMERA LEFT RUNNING ON ONE PLACE, for looking at the light (docs/graphics.md): the game on an upright iPhone-shaped page, held still, asked for pictures over HTTP, so a change to a shader or a light is seen
// in seconds instead of after a whole load.   node tools/graphics/stage.mjs [port 7711] [place garden] [mode roam]
//   curl localhost:7711/load?extra=...                      a fresh page (after a change to the code)
//   curl localhost:7711/js --data 'RS.room.sun.intensity'   anything, in the page, what it comes to
//   curl 'localhost:7711/shot?f=/tmp/a.jpg&sky=golden&at=backdoor&dsf=2&w=390&h=844'   one picture. at= a name out of SPOTS, or x,y,z,tx,ty,tz
//   ...&people=0: nobody in the way.   STAGE_ROOT=<another checkout>: that one's game (for 'before')
//   curl 'localhost:7711/count?at=backdoor'                 that view's draws and triangles, shadows counted in (tests/lib/glcount.js)
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = process.env.STAGE_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { launch, newPage, startGame } = await import(ROOT + '/tests/lib/game.mjs');
const [port = 7711, place = 'garden', mode = 'roam'] = process.argv.slice(2), GLC = fs.readFileSync(ROOT + '/tests/lib/glcount.js', 'utf8');
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
// [x, y, z, looking at x, y, z]
export const SPOTS = { garden: { backdoor: [0.6, 1.62, 0.3, -1.2, 0.75, -8], lawn: [-3.2, 1.62, -12.2, 1.2, 1.1, 2], cabin: [3.6, 1.62, -7.6, -1.6, 1.3, -16], kitchen: [-0.2, 1.62, 6.6, 1.9, 1.0, 2] } };
const SKY = { sunny: ['clear', 0.42], golden: ['clear', 0.715], sunset: ['cloudy', 0.757], night: ['clear', 0.9], overcast: ['overcast', 0.5], rain: ['rain', 0.56], wetnight: ['rain', 0.88], storm: ['storm', 0.6], fog: ['fog', 0.3] };
const b = await launch(); let p = null;
async function load(extra = '', o = {}) { if (p) await p.context().close(); p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 1 }); await p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, UA); await p.addInitScript({ content: GLC });
  if (process.env.SOUTH !== '0') await p.route('**/js/weather.js*', async (r) => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(ROOT + '/js/weather.js', 'utf8').replace(/garden: \{ south: \[8, -5\]/, `garden: { south: [${process.env.SOUTH || '-0.9, -0.35'}]`).replace('if (tmpV.y < 0.08) tmpV.y = 0.08;', 'if (tmpV.y < 0.32) tmpV.y = 0.32;') }));
  if (!o.ready) await p.addInitScript(() => { window.__noReady = true; });
  await startGame(p, { place: o.place || place, mode: o.mode || mode, dev: true, extra: '&go=1' + extra }); await p.evaluate(() => { RS.renderer.setAnimationLoop(null); window.__glc.watch && window.__glc.watch(RS); const C = new RS.THREE.PerspectiveCamera(72, 390 / 844, 0.05, 40); RS.scene.add(C); window.STAGE = { C, W: [390, 844] }; }); return p.errors.slice(0, 5); }
const set = (q) => p.evaluate(({ s, sky, w, h, dsf, fov }) => { const S = window.STAGE, W = RS.made.weather, C = S.C; if (w || dsf) { RS.renderer.setPixelRatio(dsf || 1); RS.renderer.setSize(w || 390, h || 844, false); S.W = [w || 390, h || 844]; }
  if (s) { C.position.set(s[0], s[1], s[2]); C.lookAt(s[3], s[4], s[5]); } C.fov = fov || 72; C.aspect = S.W[0] / S.W[1]; C.updateProjectionMatrix(); C.updateMatrixWorld(true);
  if (sky && W) { W.state.time = 'fixed'; W.state.tod = sky[1]; W.state.todTo = null; W.state.type = sky[0]; W.snap && W.snap(); const K = W.WEATHERS[sky[0]] || {}; for (const k in W.params) W.params[k] = K[k] || 0; W.acc.wet = (K.rain || 0) > 0.2 ? 0.9 : 0; } if (W) W.update(0.05, C); for (const f of S.each || []) f(C); }, q);
http.createServer(async (rq, rs) => { const u = new URL(rq.url, 'http://x'), q = Object.fromEntries(u.searchParams); let body = ''; for await (const c of rq) body += c; const say = (x, c = 200) => { rs.writeHead(c); rs.end((typeof x === 'string' ? x : JSON.stringify(x)) + '\n'); };
  try {
    if (u.pathname === '/load') { const t = Date.now(), e = await load(q.extra ? '&' + q.extra : '', q); return say({ s: (Date.now() - t) / 1000, errors: e }); }
    if (!p) await load();
    if (u.pathname === '/js') return say(await p.evaluate(`(async () => { ${/\breturn\b/.test(body) ? body : 'return (' + body + ')'} })()`) ?? 'ok');
    const at = q.at ? (q.at.includes(',') ? q.at.split(',').map(Number) : SPOTS[q.place || place][q.at]) : null; await set({ s: at, sky: SKY[q.sky] || null, w: +q.w || 0, h: +q.h || 0, dsf: +q.dsf || 0, fov: +q.fov || 0 });
    if (u.pathname === '/shot') { const d = await p.evaluate(([ql, alone]) => { const S = window.STAGE, r = RS.renderer, hid = new Set(); if (alone) RS.scene.traverse(o => { if (!o.isSkinnedMesh) return; let t = o; while (t.parent && t.parent !== RS.scene && !t.parent.isCamera) t = t.parent; if (t.visible) hid.add(t); }), RS.scene.traverse(o => { if (o.isSprite && o.renderOrder === 12 && o.visible) hid.add(o); }); for (const o of hid) o.visible = false; r.setRenderTarget(null); r.render(RS.scene, S.C); for (const o of hid) o.visible = true; return r.domElement.toDataURL('image/jpeg', ql); }, [+q.q || 0.9, q.people === '0']); fs.mkdirSync(path.dirname(q.f), { recursive: true }); fs.writeFileSync(q.f, Buffer.from(d.split(',')[1], 'base64')); return say('shot ' + q.f + (p.errors.length ? ' ERRORS ' + p.errors.slice(-3).join(' | ') : '')); }
    if (u.pathname === '/count') return say(await p.evaluate(() => { const G = window.__glc; G.start(); RS.renderer.render(RS.scene, window.STAGE.C); const o = G.stop(); return o; }));
    say('?', 404);
  } catch (e) { say('ERR ' + (e.stack || e), 500); } }).listen(+port, () => console.log('stage on ' + port));
