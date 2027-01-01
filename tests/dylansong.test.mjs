// DYLAN'S SONG (his own recording, js/dylansong.js): his "DON'T LOOK BACK" emote (id airguitar) starts the song, lasts its whole
// length (13.1s) and shows its 4 lines in order at their times; the Oasis attack is as long and shows the same lines. A phone, 390x844.
// SHOT=<png> saves a frame of the emote mid-song with a bubble on it.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('dylansong'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true });
    const ev = (f, a) => H.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
    await H.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2000);
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
    await ev(() => { localStorage.setItem('rs_uname', 'DYLY'); document.querySelector('#char-grid .mate[data-id="dylan"]').click(); }); await cl('#char-next'); await sleep(300);
    console.log('  .. lobby'); await cl('#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
    await cl('#room-go'); await sleep(400); await ev(() => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
    await ev(() => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); const solo = document.querySelector('#mode-grid .mp-step [data-v="roam0"]'); solo && solo.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500); await cl('#go');
    console.log('  .. loading'); await H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await ev(() => document.getElementById('play-flat').click()); await sleep(2000);
    await H.waitForFunction(() => !!RS.selfBody(), null, { timeout: 20000 }).catch(() => {});
    await ev(() => RS.renderer.setAnimationLoop(null));
    const r = await ev(async () => {
      const sb = RS.selfBody(), em = sb.emote, out = { songs: 0, lines: [], seen: 0 };
      const ol = em.onLyric, os = em.onSong; let clock = 0;
      em.onLyric = (txt) => { const r = ol && ol(txt); out.lines.push([+clock.toFixed(2), txt, sb.c.bubbleText || '']); return r; };      // (his speech bubble: the character's own)
      em.onSong = () => { out.songs++; out.songAt = +clock.toFixed(2); return os && os(); };
      RS.mp.emoteCool = 0; RS.mp.emote('airguitar');
      const T = RS.THREE; out.micMax = 0; out.micMin = 9;
      const step = () => { RS.sim(1 / 30, 1 / 30); clock += 1 / 30; const mic = em.props && em.props.mic;      // (the mic's grille (userData.head), from his lips: it was 20cm off, leaning away from him; now in his hand, 4-9 cm off)
        if (mic && clock > 0.5 && clock < 12.3) { const r = sb.c.rag, fk = out.fk || Object.defineProperty(out, 'fk', { value: r.defs.map(() => ({ p: new T.Vector3(), q: new T.Quaternion() })) }).fk; r.computeFK(fk); const { p: hp, q } = fk[r.defs.indexOf(r.parts.head.def)]; mic.updateMatrixWorld(true);      // (his lips as drawn, as tests/lib/emotekit.mjs: the physics carries his head's body on past them by its speed, 3cm as he's thrown back for the big one)
          const mouth = new T.Vector3(0, -0.06 * em.kH, 0.10 * em.kH).applyQuaternion(q).add(new T.Vector3(hp.x, hp.y, hp.z)); const d = mouth.distanceTo(mic.localToWorld((mic.userData.head || new T.Vector3(0, 1.488, 0.04)).clone())); out.micMax = Math.max(out.micMax, d); out.micMin = Math.min(out.micMin, d); } };
      for (let i = 0; i < 30 * 6.5 && em.active; i++) step();
      out.midLine = (em.id === 'airguitar') ? 'ok' : 'gone'; if (window.__shot) window.__shot();
      let n = 0; while (em.active && n++ < 30 * 20) step(); out.len = +clock.toFixed(2); out.props = Object.keys(em.props);
      return out;
    });
    console.log('  ' + JSON.stringify(r));
    C.ok(r.songs === 1 && r.songAt < 0.2, `the emote didn't start the song once, at the start: ${JSON.stringify(r)}`);
    C.ok(r.micMin >= 0.04 && r.micMax <= 0.095, `the mic's grille was ${r.micMin.toFixed(3)}-${r.micMax.toFixed(3)} m from his lips (want 4-9 cm: a handheld mic, sung into)`);
    C.ok(!r.props.length, `props left behind after the emote: ${r.props}`);
    C.ok(r.len > 12.8 && r.len < 13.6, `the emote lasted ${r.len}s, not the song's 13.1s`);
    const want = [0, 5.19, 8.1, 11.67], got = r.lines.map(l => l[0]);
    C.ok(r.lines.length === 4 && want.every((w, i) => Math.abs(got[i] - w) < 0.15), `the 4 lyric bubbles weren't at their times: ${JSON.stringify(r.lines)}`);
    C.ok(r.lines.every(l => l[2] && l[2].replace(/\s+/g, '') === l[1].replace(/\s+/g, '')), `a lyric wasn't up as Dylan's speech bubble: ${JSON.stringify(r.lines)}`);
    C.ok(/Her soul/.test(r.lines[0] && r.lines[0][1]) && /Sooo/.test(r.lines[3] && r.lines[3][1]), 'the lyrics are in the wrong order');
    if (process.env.SHOT) {      // (a frame mid-song, with the bubble, from a camera of our own in front of him)
      await ev(() => { const sb = RS.selfBody(); RS.mp.emoteCool = 0; RS.mp.emote('airguitar'); for (let i = 0; i < 30 * 6.2; i++) RS.sim(1 / 30, 1 / 30);
        const T = RS.THREE, cam = new T.PerspectiveCamera(45, 390 / 844, 0.1, 200), f = sb.fwd(), h = sb.c.headPos(new T.Vector3());
        cam.position.set(h.x + f.x * 2.6, h.y - 0.1, h.z + f.z * 2.6); cam.lookAt(h.x, h.y - 0.25, h.z); cam.updateMatrixWorld(); window.__shotCam = cam; });
      const png = await ev(() => { RS.renderer.render(RS.scene, window.__shotCam); return RS.renderer.domElement.toDataURL('image/png'); });      // (read in the same task as the draw: the canvas isn't kept between frames)
      (await import('fs')).writeFileSync(process.env.SHOT, Buffer.from(png.split(',')[1], 'base64'));
    }
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
