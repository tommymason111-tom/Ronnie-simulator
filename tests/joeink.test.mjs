// JOE'S DRAWINGS (2026-12-22): he's in the picture people, the leaderboards' faces and the posed squad, as tall as Tommy, and
// adding him didn't change anybody else's size: everyone's scaled round the squad's average height (tools/ink/squadscale.mjs),
// which has to stay what it was when the owner signed their pictures off. No browser.
import fs from 'fs';
import path from 'path';
import { checker, ROOT } from './lib/game.mjs';
import { MEAN, HEIGHTS } from '../tools/ink/squadscale.mjs';
import { SQUAD, ORDER } from '../tools/ink/squadppl.mjs';
import { POSES, LIFE } from '../tools/loadcast/poses.mjs';

export default async function () {
  const C = checker('joeink'), has = (f, kb) => { const p = path.join(ROOT, f); return fs.existsSync(p) && fs.statSync(p).size > kb * 1024; };
  C.ok(Math.abs(MEAN - 1.7666666666666666) < 1e-9, `the average height everyone's drawn to has moved (${MEAN}): every baked picture of the squad would change size`);
  C.ok(ORDER.includes('joe') && HEIGHTS.joe === HEIGHTS.tommy && SQUAD.joe.H === HEIGHTS.joe, 'Joe should be as tall as Tommy');
  C.ok(!SQUAD.joe.head.beard && SQUAD.joe.head.glasses, 'Joe is clean shaven and wears glasses');
  const folk = JSON.parse(/window\.INKFOLK_DATA = (\{[\s\S]*\});/.exec(fs.readFileSync(path.join(ROOT, 'js/inkfolk_data.js'), 'utf8'))[1]).folk, j = folk.joe, t = folk.tommy;
  C.ok(j && Object.keys(j.fr).sort().join() === Object.keys(t.fr).sort().join(), 'Joe\'s sheet should have every piece the others have');
  C.ok(j && j.H === t.H, `Joe's shown ${j && j.H} m tall, Tommy ${t.H}`);
  C.ok(has('assets/ink/folk/joe.webp', 60) && has('assets/portraits/ink/joe.webp', 10), 'Joe\'s sprite sheet or drawn face is missing');
  const cast = JSON.parse(/= (\{[\s\S]*\});/.exec(fs.readFileSync(path.join(ROOT, 'js/loadscene/cast.js'), 'utf8'))[1]);
  for (const n of Object.keys(POSES)) C.ok(LIFE[n] && cast[n] && has(`assets/ink/load/${n}.webp`, 20), `${n}: a pose that isn't baked (tools/loadcast/bake_cast.mjs)`);
  return C.fails;
}
