// The owner's call (2.31.9x): no vindaloo anywhere a player can see or hear it. Search & Destroy's bomb is just THE BOMB.
// Checks every game file, the page, the README and every voice line file (what the clips say).
import fs from 'fs';
import path from 'path';
import { ROOT, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('novindaloo');
  const files = ['index.html', 'README.md', ...['js', 'js/weapons', 'js/levels', 'js/emotekit', 'js/fives'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => d + '/' + f)),
    ...fs.readdirSync(path.join(ROOT, 'tools/voice_lines')).filter(f => f.endsWith('.json')).map(f => 'tools/voice_lines/' + f)];
  for (const f of files) {
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    lines.forEach((l, i) => C.ok(!/vindaloo/i.test(l), `${f}:${i + 1} mentions vindaloo: ${l.trim().slice(0, 100)}`));
  }
  C.ok(files.length > 20, 'found the game files');
  return C.fails;
}
