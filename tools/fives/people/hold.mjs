// What they hold, close to: node tools/fives/people/hold.mjs <out.jpg>
import { launch, newPage } from '../../../tests/lib/game.mjs'; const [out] = process.argv.slice(2);
const b = await launch(), p = await newPage(b, { width: 380, height: 480, dsf: 1.5 }); p.on('pageerror', e => console.log('error', String(e.stack || e).slice(0, 500))); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto('http://game.local/tools/fives/people/look.html'); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 40000 });
const url = await p.evaluate(async () => { const { f, draw, r, s } = L, C = document.createElement('canvas'), x = C.getContext('2d'), w = r.domElement.width, h = r.domElement.height, ball = { x: 0, y: .3, z: 9000 }; s.traverse(o => { if (o.geometry?.type === 'CylinderGeometry') o.visible = false; });
  const S = [['alf', 'pie', 'pie'], ['mick', 'pie', 'bite'], ['han', 'phone', 'film'], ['kaz', 'phone', 'scroll'], ['col', 'board', 'board'], ['col', 'board', 'note'], ['baz', 'cup', 'sip']]; S.forEach(([who, holds], i) => f.add({ who, holds, x: i * 2 - 7, z: 0 }));
  f.add({ who: 'dan', x: 7, z: 0, rail: .36, railY: 1.02 }); f.put('pushchair', 7, .81, 0); S.push(['dan', '', 'rail']); C.width = 4 * w; C.height = 2 * h * 1.0;
  for (let k = 0; k < 50; k++) f.update(1 / 30, { ball }, null); S.forEach((q, i) => f.say(i, q[2], 9)); for (let k = 0; k < 50; k++) f.update(1 / 30, { ball }, null);
  S.forEach((q, i) => { const X = i * 2 - 7; i === 7 ? draw([X + 2.1, 1.5, 2.9], [X, .8, .4], 38) : draw([X + .75, 1.55, 1.75], [X, 1.25, 0], 36); x.drawImage(r.domElement, i % 4 * w, Math.floor(i / 4) * h); x.fillStyle = '#fff'; x.font = '24px sans-serif'; x.fillText(q[0] + ' ' + q[2], i % 4 * w + 8, Math.floor(i / 4) * h + 26); });
  return C.toDataURL('image/jpeg', .88); });
(await import('fs')).writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
