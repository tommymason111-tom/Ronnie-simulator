// THE TELLY (js/tvshows.js): every TV in the pub shows programmes that move, at least 40 different ones (football,
// news, game shows, the rest), each drawing a real picture without errors; a TV cuts to a different programme (never
// the one it just showed, never what another TV is on); a TV out of view isn't redrawn; a smashed TV stays smashed.
// On an upright phone. SHOTS=dir saves a contact sheet of every programme and an in-game shot.
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const SHOTS = process.env.SHOTS;

export default async function () {
  const C = checker('tvs'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async (shots) => {
      RS.renderer.setAnimationLoop(null);
      const out = { errs: [] }, T = RS.THREE, M = await import('./js/tvshows.js'), { SHOWS, W, H, drawShow } = M;
      // every programme: draws, has a real picture (lots of colours), moves
      out.n = SHOWS.length; out.ids = new Set(SHOWS.map(s => s.id)).size; out.kinds = {}; out.flat = []; out.still = [];
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
      const sig = () => { const d = g.getImageData(0, 0, W, H).data, cols = new Set(); let h = 0; for (let i = 0; i < d.length; i += 4) { if (i % 12 === 0) cols.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3); h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) | 0; } return { cols: cols.size, h }; };
      for (const s of SHOWS) { out.kinds[s.kind] = (out.kinds[s.kind] || 0) + 1; const hs = new Set();
        for (const k of [0.05, 0.3, 0.55, 0.8, 0.99]) { try { drawShow(g, s, s.len * k, 123); } catch (e) { out.errs.push(`${s.id}: ${e.message}`); continue; } const q = sig(); hs.add(q.h); if (q.cols < 6) out.flat.push(`${s.id}@${k}: ${q.cols} colours`); }
        if (hs.size < 3) out.still.push(s.id); }
      if (shots) { const cols = 6, rows = Math.ceil(SHOWS.length / cols), sh = document.createElement('canvas'); sh.width = cols * (W + 6); sh.height = rows * (H + 20); const sg = sh.getContext('2d'); sg.fillStyle = '#222'; sg.fillRect(0, 0, sh.width, sh.height);
        SHOWS.forEach((s, i) => { drawShow(g, s, s.len * 0.6, 7 + i); const x = (i % cols) * (W + 6), y = Math.floor(i / cols) * (H + 20); sg.drawImage(cv, x, y); sg.fillStyle = '#fff'; sg.font = 'bold 12px Arial'; sg.fillText(`${i + 1}. ${s.id} (${s.kind})`, x + 4, y + H + 14); });
        out.sheet = sh.toDataURL('image/png'); }
      // the TVs in the pub
      const TV = RS.tvShows; out.tvs = TV ? TV.tvs.length : 0; if (!TV) return out;
      const front = (tv, dist = 2.5) => { const cam = new T.PerspectiveCamera(70, 390 / 844, 0.05, 40), c = tv.mesh.getWorldPosition(new T.Vector3()), n = new T.Vector3(0, 0, 1).applyQuaternion(tv.mesh.getWorldQuaternion(new T.Quaternion()));
        cam.position.copy(c).addScaledVector(n, dist); cam.lookAt(c); cam.updateMatrixWorld(); return cam; };
      const pix = (tv) => { const d = tv.g.getImageData(0, 0, W, H).data; let h = 0; for (let i = 0; i < d.length; i += 8) h = (h * 31 + d[i] + d[i + 1]) | 0; return h; };
      out.moving = []; out.hidden = [];
      for (const tv of TV.tvs) {
        const cam = front(tv), hs = new Set([pix(tv)]), v0 = tv.tex.version;
        for (let i = 0; i < 90; i++) { TV.update(1 / 30, cam); if (i % 15 === 14) hs.add(pix(tv)); }
        out.moving.push({ diff: hs.size, uploads: tv.tex.version - v0 });
        // looking the other way: no drawing at all
        const away = front(tv, -2.5); away.lookAt(away.position.clone().multiplyScalar(2).sub(tv.mesh.getWorldPosition(new T.Vector3()))); away.updateMatrixWorld();
        const v1 = tv.tex.version; for (let i = 0; i < 30; i++) TV.update(1 / 30, away); out.hidden.push(tv.tex.version - v1);
      }
      // switching: run one to its end; it blips to a different programme, never one another TV is on
      const t0 = TV.tvs[0], was = t0.show; t0.t = was.len - 0.01; TV.update(0.05, front(t0));
      out.switched = t0.show !== was && t0.last === was && t0.blip > 0;
      let clash = 0; for (let k = 0; k < 40; k++) { for (const tv of TV.tvs) tv.t = tv.show.len; TV.update(0.02, front(t0)); if (new Set(TV.tvs.map(t => t.show)).size < TV.tvs.length) clash++; }
      out.clash = clash;
      // a smashed TV: the broken glass stays, nothing drawn on it again
      const rt = RS.room.tvs[0], st = TV.tvs.find(t => t.src === rt); rt.broken = true; RS.items.onTvSmash(rt, rt.c.clone(), 0.5, 0.5);
      const sv = st.tex.version, sm = rt.label.material.map; for (let i = 0; i < 60; i++) TV.update(1 / 30, front(st));
      out.smashed = { drawn: st.tex.version - sv, map: rt.label.material.map === sm && sm !== st.tex };
      // the real game loop drives them too
      RS.sim(2, 1 / 30);
      // an in-game view of a telly (the second one: the first is smashed)
      const t1 = TV.tvs[1], cam = front(t1, 3.2); cam.position.y -= 0.6; cam.lookAt(t1.mesh.getWorldPosition(new T.Vector3())); for (let i = 0; i < 30; i++) TV.update(1 / 30, cam); RS.renderer.render(RS.scene, cam);
      return out;
    }, !!SHOTS);
    console.log(`  ${r.n} programmes (${JSON.stringify(r.kinds)}), ${r.tvs} TVs, moving ${JSON.stringify(r.moving)}, hidden uploads ${r.hidden}, smashed ${JSON.stringify(r.smashed)}`);
    C.ok(r.n >= 40 && r.ids === r.n, `want 40+ programmes with their own ids, got ${r.n} (${r.ids} ids)`);
    C.ok((r.kinds.football || 0) >= 12 && (r.kinds.news || 0) >= 10 && (r.kinds.game || 0) >= 10 && (r.kinds.extra || 0) >= 3, `a mix of programmes: ${JSON.stringify(r.kinds)}`);
    C.ok(!r.errs.length, `programmes threw: ${r.errs.slice(0, 5).join(' | ')}`);
    C.ok(!r.flat.length, `blank-ish frames: ${r.flat.slice(0, 6).join(' | ')}`);
    C.ok(!r.still.length, `programmes that don't move: ${r.still.join(', ')}`);
    C.ok(r.tvs >= 4, `the pub's TVs showing programmes: ${r.tvs}`);
    if (r.moving) {
      // (diff >= 2: the programmes are picked at random and a few hold one picture for a couple of seconds)
      C.ok(r.moving.every(m => m.diff >= 2 && m.uploads >= 20 && m.uploads <= 40), `every TV's picture changes over 3s, ~12 redraws a second: ${JSON.stringify(r.moving)}`);
      C.ok(r.hidden.every(n => n === 0), `a TV out of view is never redrawn: ${r.hidden}`);
      C.ok(r.switched, 'a programme that ends cuts (through static) to a different one');
      C.ok(r.clash === 0, `two TVs showing the same programme ${r.clash} times`);
      C.ok(r.smashed.drawn === 0 && r.smashed.map, `a smashed TV stays smashed: ${JSON.stringify(r.smashed)}`);
    }
    const cr = p.crashes.filter(c => c.k !== 'start' && c.k !== 'hang');      // (the test holds the game loop still: 'hang' is expected)
    C.ok(!p.errors.length && !cr.length, `page errors: ${p.errors.slice(0, 3).join(' | ')} crash reports: ${cr.slice(0, 3).map(c => c.k + ' ' + c.m).join(' | ')}`);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); if (r.sheet) fs.writeFileSync(`${SHOTS}/sheet.png`, Buffer.from(r.sheet.split(',')[1], 'base64')); await p.screenshot({ path: `${SHOTS}/pub-phone.png` }); }
    await p.close();
    // the Quest (IWER headset, drawn into VR) in the pub and in Lewis's house (its two tellies): a telly you stand in front
    // of is redrawn (the headset's own frustum), one behind you isn't
    for (const place of ['pub', 'garden']) {
      const q = await newPage(b, { width: 700, height: 500, xr: true });
      await q.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
      await q.goto(`http://game.local/index.html?go=1&place=${place}&mode=roam`);
      await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
      await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
      await q.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
      await q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 60000 }); await sleep(1500);
      const n = await q.evaluate(() => RS.tvShows.tvs.length); C.ok(n >= (place === 'pub' ? 4 : 2), `Quest ${place}: only ${n} TVs showing programmes`);
      const face = (i, away) => q.evaluate(([i, away]) => { const T = RS.THREE, tv = RS.tvShows.tvs[i], P = RS.player, c = tv.mesh.getWorldPosition(new T.Vector3()), nrm = new T.Vector3(0, 0, 1).applyQuaternion(tv.mesh.getWorldQuaternion(new T.Quaternion()));
        P.rig.updateMatrixWorld(true); const cam = new T.Vector3(); P.camera.getWorldPosition(cam);
        P.rig.position.x += c.x + nrm.x * 2 - cam.x; P.rig.position.z += c.z + nrm.z * 2 - cam.z; P.rig.rotation.y = Math.atan2(nrm.x, nrm.z) + (away ? Math.PI : 0);
        tv.drawT = 0; window.__v0 = tv.tex.version; window.__t0 = performance.now(); window.__f0 = RS.renderer.info.render.frame; }, [i, away]);
      const ups = (i) => q.evaluate((i) => RS.tvShows.tvs[i].tex.version - window.__v0, i);
      // (waits for the time AND 10 frames drawn, whichever's later: the test machine draws a Quest pub at ~2 frames a second
      // when it's busy, and the game's clock takes at most 1/20s a frame, so 2.5s could be 4 frames, 2 redraws: 2.31.225)
      const wait = (ms) => q.waitForFunction(([ms]) => performance.now() - window.__t0 >= ms && RS.renderer.info.render.frame - window.__f0 >= 10, [ms], { timeout: 120000, polling: 100 });
      for (let i = 0; i < n; i++) {
        await face(i, false); await wait(2500); const seen = await ups(i);
        await face(i, true); await wait(1500); const behind = await ups(i);
        C.ok(seen >= 3, `Quest ${place}: TV ${i} isn't redrawn when you look at it (${seen} uploads)`);
        C.ok(behind === 0, `Quest ${place}: TV ${i} is redrawn behind you (${behind} uploads)`);
      }
      C.ok(!q.errors.length, `Quest ${place} page errors: ${q.errors.slice(0, 3).join(' | ')}`);
      await q.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
