// SOMEBODY WALKING IN THE REAL GAME, before beside now: Lewis's garden in plain daylight, as another player's body is moved (main.js SquadPuppet), the camera going along with them
//   node tools/studio/gamewalk/film.mjs <who,who> <folder> <shot,shot,...>     -> <folder>/<who>_<shot>.mp4 (60 pictures a second worked out, FPS= drawn)
//   ROOT=<another copy of the game>: that one's walk (the one before). NEW=0: today's body. W=, H=: the size. SHEET=10: a sheet of that many pictures a second instead of a film
//   HOLD=pint (any food), or a gun's id (monstor the rifle, ketchup the pistol: on a Search & Destroy page): with that in their hands, as others see it -> <who>_<shot>_<thing>.mp4
//   shots: SHOTS below; SP=: another speed, SEC=: how long, FROM=: seconds gone by before it starts
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(process.env.ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..')), [whos, dir, list = 'front'] = process.argv.slice(2), E = process.env, HOLD = E.HOLD || '', GUN = /^(ketchup|brown|mustard|cheese|beans|monstor|baguette|sausage|gravy|scotch|rpg|flamer|xbow)$/.test(HOLD), W = +(E.W || 540), H = +(E.H || 1800), FPS = +(E.FPS || 30), SHEET = +(E.SHEET || 0); fs.mkdirSync(dir, { recursive: true });
// (v: metres a second over time: [seconds, speed] corners, eased between. at: where the camera is from them, [angle round from in front, how far, how high, looking at, how wide]. sec: how long it's shown, from: after this much has gone by unseen. way: which way they go, 0 towards -z)
export const SHOTS = {      // (go: where they set off from. Lanes clear of the garden's furniture, sunny, the camera's own way clear too)
  front: { v: [[0, 1.35]], at: [0.12, 3.5, 1.15, 0.9, 32], from: 1.6, sec: 2.6, go: [-0.3, -0.8] },
  side: { v: [[0, 1.35]], at: [-1.5708, 3.7, 1.1, 0.88, 34], from: 1.6, sec: 2.6, go: [0.7, -0.8] },
  back: { v: [[0, 1.35]], at: [3.0, 3.5, 1.2, 0.9, 32], from: 1.6, sec: 2.4, go: [-0.3, -0.8] },
  jog: { v: [[0, 2.34]], at: [-0.75, 4.1, 1.15, 0.9, 32], from: 0.9, sec: 1.8, go: [0.3, 0.55] },
  jogside: { v: [[0, 2.34]], at: [-1.5708, 3.7, 1.1, 0.88, 34], from: 1.0, sec: 2, go: [0.7, 0] },
  run: { v: [[0, 4.9]], at: [-1.2, 4.1, 1.15, 0.9, 32], from: 0.5, sec: 1.2, go: [0.5, 0] },
  stop: { v: [[0, 1.35], [2.1, 1.35], [2.4, 0]], at: [-0.6, 3.8, 1.15, 0.9, 32], from: 1.4, sec: 2.4, go: [0, -1.5] },
  start: { v: [[0, 0], [0.8, 0], [1.1, 1.35]], at: [-0.6, 3.8, 1.15, 0.9, 32], from: 0.4, sec: 2.4, go: [0, -1.5] },
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { launch, newPage, startGame } = await import(path.join(ROOT, 'tests/lib/game.mjs')), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.setDefaultTimeout(150000); p.on('pageerror', e => console.log('ERR', e.message)); await p.addInitScript((s) => { sessionStorage.setItem('rs_rigall', '1'); sessionStorage.setItem('rs_newbody', s); }, E.NEW || '1');
    const t00 = Date.now(); await startGame(p, { place: 'garden', mode: GUN ? 'snd' : 'roam', dev: true, extra: '&sky=sunny' });
    if (GUN) await p.evaluate(() => { const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 300 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } } s.botsFrozen = true; for (const a of s.puppets.values()) a.c.rag.group.visible = false; });
    for (const who of whos.split(',')) { await p.evaluate(async ({ who, W, H, HOLD, GUN }) => { if (window.GW) { GW.av.c.rag.group.visible = false; GW.av.dispose && GW.av.dispose(); } RS.renderer.setAnimationLoop(null); const T = RS.THREE, nap = (n) => new Promise(q => setTimeout(q, n)), F = window.GW = {}; let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      if (window.__weather && __weather.setSky) __weather.setSky('sunny'); const av = RS.net.makeAvatar({ id: 'gw', name: '', char: who }), r = av.c.rag; av.noTag = true; F.av = av; for (let i = 0; i < 1500 && !(r.modelLoaded && r.clips && r.digits); i++) await nap(30);
      for (const c of RS.cast) if (c.rag && c.rag !== r) { c.active = false; c.rag.group.visible = false; }
      const P = { t: 'p', c: who, h: [0, 1.62, 0], q: [0, 0, 0, 1], l: [-.25, 1, -.05], rh: [.25, 1, -.05], s: 1, st: 0, flat: 1 }; let S, t, x, z; const kH = (r.height || 1.75) / 1.75;
      const sp = (t) => { const V = S.v; let i = 0; while (i < V.length - 1 && t >= V[i + 1][0]) i++; if (i === V.length - 1) return V[i][1]; const u = (t - V[i][0]) / (V[i + 1][0] - V[i][0]); return V[i][1] + (V[i + 1][1] - V[i][1]) * u * u * (3 - 2 * u); };
      const put = () => { P.h = [x, 1.62, z]; P.l = [x - .25, 1, z - .05]; P.rh = HOLD && !GUN ? [x + .18, 1.41, z - .4] : [x + .25, 1, z - .05]; };
      // (what's in their hands: a food as the network puts it there (mpsync.js placeHeld), a gun as Search & Destroy does)
      let up = (dt) => av.update(dt, P); if (GUN) { const sd = RS.director.snd, f = { id: 'gw', alive: true, av, gun: HOLD, team: 1, shotT: -9, bot: false }, cast = { cast: new Map([['gw', f]]) }; await (await import('./js/gunsahead.js')).gunReady(HOLD); up = (dt) => { sd.clock += dt; av.update(dt, P); sd.othersGuns(dt, cast); }; }
      else if (HOLD) { const G = await import('./js/grips.js'), it = RS.items.spawn(HOLD, new T.Vector3(0, 1.2, -.4)); it.obj.scale.setScalar(1); for (let i = 0; i < 400 && it.waiting; i++) await nap(20); up = (dt) => { G.holdItem(r, 'lArmR', it.obj, it.type, { level: true }); av.carry = performance.now(); av.update(dt, P); }; }
      F.begin = (s) => { S = s; t = 0; [x, z] = S.go; z += 1e-9; av.first = true; av.walkW = 0; av.spd = null; put(); for (let i = 0; i < 40; i++) up(1 / 60); };
      F.step = (dt) => { z -= sp(t) * dt; t += dt; put(); up(dt); };
      // (MARK=1: the joints as the game has them, drawn over: hips, knees, ankles, balls of the feet; left orange, right blue)
      F.mark = (cam) => { const V = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; }, at = (n, e) => { const k = r.defs.findIndex(d => d.name === n), f = r._fk[k]; return new T.Vector3().copy(e).sub(r.defs[k].center).applyQuaternion(f.q).add(f.p); };
        for (const [S2, col] of [['R', '#39f'], ['L', '#f80']]) { const d = (n) => r.defs.find(q => q.name === n + S2), fa = r.footAxes['lLeg' + S2], f = r._fk[r.defs.indexOf(d('lLeg'))], an = at('lLeg' + S2, fa.ankle), bl = new T.Vector3(0, fa.sole - fa.ankle.y, fa.ball - fa.ankle.z).applyQuaternion(f.q.clone().multiply(r.footPose['lLeg' + S2].q)).add(an), L = [at('uLeg' + S2, d('uLeg').a), at('lLeg' + S2, d('lLeg').a), an, bl].map(V); g.strokeStyle = g.fillStyle = col; g.lineWidth = 2; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); for (const q of L) { g.beginPath(); g.arc(q[0], q[1], 4, 0, 7); g.fill(); } } };
      const cam = new T.PerspectiveCamera(32, W / H, .05, 120), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W; cv.height = H; let cz = null;
      F.shot = () => { const R = RS.renderer, was = R.getSize(new T.Vector2()), pr = R.getPixelRatio(), [a, d, y, look, fov] = S.at; cam.fov = fov * (W / H < .4 ? 1.35 : 1); cz = z; cam.position.set(x + Math.sin(a) * d, y * kH, cz - Math.cos(a) * d); cam.lookAt(x, look * kH, cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        const hid = []; RS.scene.traverse(o => { if (o.visible && (o.isSprite || /bubble|speech/i.test(o.name))) { o.visible = false; hid.push(o); } }); r.mesh.frustumCulled = false; R.setPixelRatio(1); R.setSize(W, H, false); R.setRenderTarget(null); R.render(RS.scene, cam); g.drawImage(R.domElement, 0, 0); if (S.mark) F.mark(cam); for (const o of hid) o.visible = true; R.setPixelRatio(pr); R.setSize(was.x, was.y, false); return cv.toDataURL('image/jpeg', .92); }; }, { who, W, H, HOLD, GUN });
    console.log('ready in', Math.round((Date.now() - t00) / 1000), 's');
    for (const name of list.split(',')) { const S = { ...SHOTS[name] }; if (E.SP) S.v = [[0, +E.SP]]; if (E.SEC) S.sec = +E.SEC; if (E.FROM) S.from = +E.FROM; S.mark = !!E.MARK; await p.evaluate((s) => GW.begin(s), S); const sub = Math.round(60 / FPS), t0 = Date.now(), fps = SHEET || FPS, every = Math.round(60 / fps); await p.evaluate(({ n }) => { for (let i = 0; i < n; i++) GW.step(1 / 60); }, { n: Math.round(S.from * 60) });
      const N = Math.round(S.sec * fps), out = `${dir}/${who}_${name}${HOLD && '_' + HOLD}`, film = SHEET ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-pix_fmt', 'yuv420p', `${out}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }), end = film && new Promise(q => film.on('close', q));
      for (let i = 0; i < N; i++) { const u = await p.evaluate((n) => { for (let i = 0; i < n; i++) GW.step(1 / 60); return GW.shot(); }, every), d = Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'); if (film) { if (!film.stdin.write(d)) await new Promise(q => film.stdin.once('drain', q)); } else fs.writeFileSync(`${out}_${String(i).padStart(3, '0')}.jpg`, d); }
      if (film) { film.stdin.end(); await end; } else { const c = Math.min(N, 12), q = Math.ceil(N / c); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}_%03d.jpg`, '-vf', `tile=${c}x${q}`, '-frames:v', '1', '-q:v', '3', `${out}.jpg`]); for (let i = 0; i < N; i++) fs.unlinkSync(`${out}_${String(i).padStart(3, '0')}.jpg`); }
      console.log(who, name, N, 'pictures', Math.round((Date.now() - t0) / N), 'ms each'); } }
    if (p.errors.length) console.log('errors', p.errors.slice(0, 3));
  } finally { await b.close(); }
}
