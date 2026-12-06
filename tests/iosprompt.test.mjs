// iPHONE (2.31.261): the game never asks for "motion & orientation access" (shake-the-phone is gone: no requestPermission /
// devicemotion in shipped code), and with no navigator.vibrate the iOS haptic fallback clicks a hidden <input switch> label.
// Phone upright (390x844, touch).
import fs from 'fs'; import path from 'path';
import { launch, ROOT, newPage, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('iosprompt'), b = await launch();
  const open = async (p) => { await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__menuShow, null, { timeout: 60000 }); await sleep(1200); };
  // no motion-permission code is shipped anywhere (iOS asks "motion & orientation access" for it)
  for (const f of fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).filter(f => f.endsWith('.js'))) C.ok(!/requestPermission|devicemotion|deviceorientation/i.test(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')), 'motion permission code in js/' + f);
  C.ok(!/requestPermission|devicemotion/i.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'motion permission code in index.html');
  try {
    // 3: the haptic fallback
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true }); window.__sw = 0; document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('.hapticsw')) window.__sw++; }, true); });
    await open(p);
    const r = await p.evaluate(async () => { const h = await import('/js/haptics.js'); h.haptics.on = true; await new Promise(r => setTimeout(r, 200)); const a = window.__sw; h.haptics.on = false; await new Promise(r => setTimeout(r, 200)); h.hapticFor('punch'); await new Promise(r => setTimeout(r, 400)); const off = window.__sw; h.haptics.on = true; await new Promise(r => setTimeout(r, 300)); h.hapticFor('punch'); await new Promise(r => setTimeout(r, 600));
      const l = document.querySelector('.hapticsw'), bb = l.getBoundingClientRect(); return { a, off, after: window.__sw, sw: !!l.querySelector('input[switch]'), x: bb.right, focus: document.activeElement === l.querySelector('input'), sy: scrollY }; });
    C.ok(r.a >= 1, 'switch not clicked when haptics turned on: ' + JSON.stringify(r));
    C.ok(r.off === r.a + 0 || r.off === r.a, 'switch clicked while haptics off: ' + JSON.stringify(r));
    C.ok(r.after >= r.off + 2, 'punch should tick more than once: ' + JSON.stringify(r));
    C.ok(r.sw && r.x < 0 && !r.focus && r.sy === 0, 'hidden switch not hidden/focus/scroll safe: ' + JSON.stringify(r));
    await p.close();
  } finally { await b.close(); }
  return C.fails;
}
