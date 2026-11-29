// Sound starts on the very first tap anywhere (before, only some buttons started it, so a first load could stay silent)
import { launch, newPage, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('soundstart'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html'); await sleep(2500);
    const gain = () => p.evaluate(async () => (await import('./js/audio.js')).mixGains().master);
    C.ok(await gain() === null, 'sound started before any tap');
    await p.touchscreen.tap(195, 560); await sleep(400);      // a tap on Ronnie's face, not a button
    const g = await gain();
    C.ok(g !== null && g > 0, `the first tap anywhere didn't start the sound: ${g}`);
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
