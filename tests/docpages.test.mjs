// THE SHORT PAGES (docs/modes, for whoever works on the game next) STAY TRUE: every script, folder and test they name is really there, each is short enough to be worth reading first, every game in the menu has one, and
// tools/where.py finds things. The update notes: js/updates.js holds this version's, and nothing reads them before the menus are up. No browser needed.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { checker } from './lib/game.mjs';
const ROOT = path.join(import.meta.dirname, '..'), D = 'docs/modes', read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), there = (p) => fs.existsSync(path.join(ROOT, p));

export default async function () {
  const C = checker('docpages'), pages = fs.readdirSync(path.join(ROOT, D)).filter(f => f.endsWith('.md')), all = pages.map(p => read(D + '/' + p)).join('\n');
  C.ok(pages.length >= 11, `only ${pages.length} pages in ${D}`);
  for (const p of pages) { const s = read(D + '/' + p); C.ok(s.length < 6500, `${p} is ${s.length} letters long: a page is meant to be short`);
    for (const m of s.matchAll(/`((?:js|css|docs|tools|server|tests|assets|\.claude)\/[\w./-]+)`/g)) C.ok(there(m[1]) || there(m[1] + '.test.mjs'), `${p} names ${m[1]}, which isn't there`);
    for (const m of s.matchAll(/\]\((?!http)([^)#]+)\)/g)) C.ok(there(D + '/' + m[1]), `${p} links to ${m[1]}, which isn't there`);
    // (the tests it says to run: the words in `ticks` after "Quickest tests", and the last column of the small games' table)
    const q = [...s.matchAll(/\*\*Quickest tests\.?\*\*([^\n]*)/g)].map(m => m[1]).join(' ') + (p === 'small-modes.md' ? s.split('\n').filter(l => l.startsWith('| ') && l.includes('`')).map(l => l.split('|').at(-2)).join(' ') : '');
    for (const m of q.matchAll(/`([a-z][a-z0-9.]+)`/g)) C.ok(there(`tests/${m[1].replace(/\.test$/, '')}.test.mjs`), `${p} says to run ${m[1]}, and there's no such test`); }
  const menu = read('js/menu.js'), ids = [...menu.slice(menu.indexOf('const MODES = ['), menu.indexOf('const SQUAD = [')).matchAll(/^ {4}\{ id: '(\w+)'/gm)].map(m => m[1]);
  C.ok(ids.length > 8, `only found ${ids.length} games in the menu`); for (const id of ids) C.ok(all.includes('`' + id + '`') || all.includes('`' + id.replace(/\d$/, '') + '`'), `no page says where the game "${id}" is`);
  const w = execFileSync('python3', [path.join(ROOT, 'tools/where.py'), 'snd', 'bomb'], { encoding: 'utf8' }); C.ok(/js\/snd\.js/.test(w) && /snd\.test/.test(w) && w.length < 6000, `tools/where.py snd bomb: ${w.length} letters, ${w.slice(0, 80)}`);
  const v = /GAME_VERSION = '([\d.]+)'/.exec(menu)[1], up = read('js/updates.js'), html = read('index.html');
  C.ok(up.includes(`\n  ['${v}', [`) && up.includes(`'${v}': '`), `js/updates.js has no note or time for ${v}`); C.ok(!/GAME_UPDATES = \[/.test(menu), 'the update notes are back in js/menu.js, which every phone fetches before the menu'); C.ok(!/<script[^>]+updates\.js/.test(html), 'index.html fetches the update notes as the page opens');
  return C.fails;
}
