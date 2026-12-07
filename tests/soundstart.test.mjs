// Sound starts on the very first tap anywhere (before, only some buttons started it, so a first load could stay silent)
import { launch, newPage, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('soundstart'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // (count the sound contexts the page makes, read synchronously: Playwright's evaluate counts as a user gesture, so any evaluate
    // that awaits something lets the title screen's own pending sound start a context, which isn't the page starting sound on its own)
    await p.addInitScript(() => { window.__ac = 0; for (const n of ['AudioContext', 'webkitAudioContext']) { const A = window[n]; if (A) window[n] = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } });
    await p.goto('http://game.local/index.html'); await sleep(2500);
    C.ok(await p.evaluate(() => window.__ac) === 0, 'a sound context was made before any tap');
    const gain = () => p.evaluate(async () => (await import('./js/audio.js')).mixGains().master);
    await p.touchscreen.tap(195, 560); await sleep(400);      // a tap on Ronnie's face, not a button
    const g = await gain();
    C.ok(g !== null && g > 0, `the first tap anywhere didn't start the sound: ${g}`);
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
