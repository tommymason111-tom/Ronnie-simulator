// snap.mjs <out.jpg> place=pub mode=roam [size=390x844] [who=ronnie] [wait="RS.something"] [js="RS.player.yaw = 1"] [steps=30]: the game, in that place and mode, on a phone held upright (or that size), one picture. js runs in the page first; then it's stepped on
//   and a picture's taken. Page errors and how much was drawn are printed. Behind the browser lock: flock -w 200 /tmp/rs-browser.lock timeout -k 3 85 node tools/quick/snap.mjs ...
import fs from 'fs'; import { launch, newPage, startGame } from '../../tests/lib/game.mjs';
const [out, ...a] = process.argv.slice(2), o = Object.fromEntries(a.map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)])), [w, h] = (o.size || '390x844').split('x').map(Number); if (!out) { console.log('snap.mjs <out.jpg> place=pub mode=roam [size=390x844] [who=] [wait=] [js=] [steps=30]'); process.exit(1); }
const b = await launch(); try {
  const p = await newPage(b, { width: w, height: h, mobile: w < 1000, dpr: 2 }); if (o.who) await p.addInitScript(v => { try { localStorage.setItem('rs_mp_char', v); } catch (e) {} }, o.who); await startGame(p, { place: o.place || 'pub', mode: o.mode || 'roam' });
  if (o.wait) await p.waitForFunction(o.wait, null, { timeout: 40000, polling: 100 }); if (o.js) { const r = await p.evaluate(`(async () => { ${o.js} })()`); if (r !== undefined) console.log(JSON.stringify(r).slice(0, 600)); }
  const d = await p.evaluate((n) => { RS.renderer.setAnimationLoop(null); for (let i = 0; i < n; i++) RS.sim(1 / 30); RS.renderer.info.reset(); RS.draw ? RS.draw() : RS.renderer.render(RS.scene, RS.camera); const r = RS.renderer.info.render; return { draws: r.calls, triangles: r.triangles }; }, +(o.steps || 30));
  fs.writeFileSync(out, await p.screenshot({ type: 'jpeg', quality: 90 })); console.log(out, `${w}x${h}`, JSON.stringify(d), (p.errors || []).length ? 'PAGE ERRORS: ' + p.errors.slice(0, 3).join(' | ').slice(0, 400) : 'no page errors');
} finally { await b.close(); }
