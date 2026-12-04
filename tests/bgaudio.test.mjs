// OFF THE PAGE (js/audio.js goAway/comeBack, the owner 2026-12-04): on an iPhone, switching app, going home or locking
// the phone must silence everything (the game's sounds and any media element: music, TV, voice chat), and it must all
// carry on by itself, with no tap, the moment the page is back.
//   - hidden: the sound context is suspended, a playing media element is paused, and one asked to start while away waits
//   - visible again: the context runs again and both elements play
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bgaudio'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => document.body && document.querySelector('#start'), null, { timeout: 120000 });
    await p.touchscreen.tap(195, 700).catch(() => {});      // (a tap: sound may start)
    const r = await p.evaluate(async () => {
      const A = await import('./js/audio.js'), wait = (ms) => new Promise(r => setTimeout(r, ms));
      A.initAudio(); await A.audioCtx().resume().catch(() => {});
      // a looping tone as a media element (like the player's music)
      const mk = () => { const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
        w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / 8) * 3000, true);
        const a = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))); a.loop = true; a.muted = true; return a; };
      const music = mk(), late = mk(); await music.play().catch(() => {}); await wait(300);
      const o = { before: { ctx: A.audioCtx().state, music: !music.paused } };
      const vis = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); };
      vis(true); await wait(400);
      late.play(); await wait(300);
      o.away = { ctx: A.audioCtx().state, music: !music.paused, late: !late.paused, flag: A.awayNow() };
      vis(false); await wait(800);
      o.back = { ctx: A.audioCtx().state, music: !music.paused, late: !late.paused, flag: A.awayNow() };
      music.pause(); late.pause(); return o;
    });
    C.ok(r.before.ctx === 'running' && r.before.music, `the test sound didn't start (${JSON.stringify(r.before)})`);
    C.ok(r.away.ctx === 'suspended', `the game's sound kept going off the page (${r.away.ctx})`);
    C.ok(!r.away.music, 'music kept playing off the page');
    C.ok(!r.away.late, 'something started playing while off the page');
    C.ok(r.back.ctx === 'running', `the game's sound didn't come back by itself (${r.back.ctx})`);
    C.ok(r.back.music, "the music didn't carry on by itself on coming back");
    C.ok(r.back.late, "the sound asked for while away didn't start on coming back");
  } finally { await b.close(); }
  return C.fails;
}
