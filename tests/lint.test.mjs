// Static checks on every game file: names that don't exist, assigning to constants, duplicate keys, impossible
// comparisons, code that can never run (rules in eslint.config.mjs). Plus every file must at least parse.
import { ESLint } from 'eslint';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ROOT, checker } from './lib/game.mjs';
import { fitCode } from './lib/fitcode.mjs';

export default async function () {
  const C = checker('lint');
  const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: path.join(ROOT, 'tests/eslint.config.mjs') });
  const res = await eslint.lintFiles(['js/**/*.js']);
  for (const r of res) for (const m of r.messages) C.ok(false, `${path.relative(ROOT, r.filePath)}:${m.line} ${m.ruleId || ''} ${m.message}`);
  for (const f of ['server/worker.js', ...fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)]) {
    try { execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { C.ok(false, `${f} doesn't parse: ${String(e.stderr).split('\n').slice(0, 3).join(' ')}`); }
  }
  // the owner banned one word (2026-12-06) from everything the game ships; built in pieces so this file doesn't contain it
  const BAD = new RegExp('ch' + 'onk', 'i');
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(d + '/' + e.name)) : [d + '/' + e.name]);
  // A PIECE OF THE GAME ASKED FOR WHEN IT'S WANTED (window.getJs, index.html): never a plain import('./...') in js/ (an iPhone never asks again for a file dropped once), what's asked for is there,
  // and the page's list of which file imports which is today's (tools/stamp.py writes it)
  { const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), names = Object.keys(JSON.parse(/<script type="importmap">([^]*?)<\/script>/.exec(page)[1]).imports).filter(k => k.startsWith('./js/')), N = JSON.parse(/window\.__needs = (.*?);<\/script>/.exec(page)[1]);
    C.ok(N && N.n.length === names.length + N.x.length, 'index.html: window.__needs isn\'t today\'s list of files: run python3 tools/stamp.py');
    for (const f of walk('js').filter(f => f.endsWith('.js') && f !== 'js/getjs.js')) { const t = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'); let m;
      if (f !== 'js/updates.js' && (m = /[^.\w]import\(\s*['"`]\.[^)]*/.exec(t))) C.ok(false, `${f}: ${m[0].trim()}: use getJs (js/getjs.js), so a dropped download is asked for again`);
      for (const g of t.matchAll(/getJs\('([^']+)'\)/g)) C.ok(names.includes('./js/' + g[1]), `${f}: getJs('${g[1]}'): there's no such file in js/ (or run python3 tools/stamp.py)`);
      const k = names.indexOf('./' + f); if (N && k >= 0) { const has = new Set(N.n[k].map(i => names[i])); for (const g of t.matchAll(/^\s*(?:import|export)\s[^'"]*?['"](\.[^'"]+)['"]/gm)) { const q = './' + path.posix.normalize(path.posix.join(path.posix.dirname(f), g[1])); if (names.includes(q)) C.ok(has.has(q), `index.html doesn't know that ${f} imports ${q}: run python3 tools/stamp.py`); } } } }
  for (const f of ['index.html', 'version.json', ...walk('js'), ...walk('assets'), ...walk('tools/voice_lines')]) {
    if (BAD.test(f)) C.ok(false, `banned word in the file name ${f}`);
    if (/\.(js|json|html|css|md|txt|mjs)$/.test(f) && BAD.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))) C.ok(false, `banned word in ${f}`);
  }
  // a level's cache (something made once and handed to every game on the page) has to know when what it kept went with the last game
  // (js/memory.js goNow: the level's own shapes and pictures leave the graphics chip the moment a game ends), or the next game
  // there gets a blank. So the line that hands it out asks canvasGone (js/textures.js) or __gone, or says "(kept: why)": shared() or
  // keepCPU, never let go of. tests/gamefree.test.mjs GF=tour plays every place after every other
  for (const f of [...walk('js/levels'), 'js/room.js']) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const tops = new Set([...s.matchAll(/^(?:export )?(?:let|const|var) (.+)$/gm)].flatMap(m => [...m[1].matchAll(/(?:^|, )([A-Za-z_$][\w$]*) = (?:null|new Map\(\)|new WeakMap\(\)|\{\}|\[\])/g)].map(x => x[1])));
    const all = new Set([...s.matchAll(/^(?:export )?(?:const|let|function|class) (\w+)/gm)].map(m => m[1]));      // (and one kept on something: GLOW.mat, leadedTex.t)
    s.split('\n').forEach((l, i) => { if (/canvasGone\(|__gone|\(kept:|^export const CATS/.test(l)) return; for (const n of tops) { const e = n.replace(/\$/g, '\\$');
      if (new RegExp(`if \\(!?${e}(\\[[^\\]]+\\])?\\)|\\b${e}(\\[[^\\]]+\\])? \\|\\||\\b${e}\\.has\\(`).test(l)) C.ok(false, `${f}:${i + 1} the cache ${n} hands out what it kept without asking if it went with the last game (canvasGone, or say "(kept: why)"): ${l.trim().slice(0, 100)}`); }
      for (const m of l.matchAll(/(?:if \(!?|return |\? )(\w+)\.(\w+)(?:\) |\s*\|\| | \?)/g)) if (all.has(m[1]) && new RegExp(`\\b${m[1]}\\.${m[2]} = `).test(s)) C.ok(false, `${f}:${i + 1} ${m[1]}.${m[2]} is kept and handed out without asking if it went with the last game (canvasGone, or say "(kept: why)"): ${l.trim().slice(0, 100)}`); }); }
  // a canvas that's read back (getImageData) says so when it's made ({ willReadFrequently: true }): one that doesn't is on the graphics chip, and
  // reading it stops the whole page till the chip has finished everything else it was asked for (2 to 5 s each while a level loads, 2.31.491).
  // Or, where it has to be there: read it after settled() (js/drawturns.js) and say "(chip: why)" on the line
  for (const f of walk('js').filter(f => !/vendor/.test(f))) { const L = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    L.forEach((l, i) => { if (/\(chip:/.test(l)) return; for (const m of l.matchAll(/([\w.]+)\.getImageData\(/g)) { const v = m[1].replace(/\./g, '\\.'), before = L.slice(Math.max(0, i - 60), i).join('\n') + '\n' + l.slice(0, m.index);
      const made = [...before.matchAll(new RegExp(`(?<![\\w.])${v}\\s*=\\s*([^;\\n]{0,160}?getContext\\('2d'[^)]*\\)|ctx2d\\([^)]*\\))`, 'g'))].pop();
      if (made && !/willReadFrequently/.test(made[0])) C.ok(false, `${f}:${i + 1} ${m[1]} is read back but was made without { willReadFrequently: true }: it stops the page while the graphics chip catches up`); } }); }
  // each model's finished hands, made beforehand (tools/hands/build.mjs): made by the hand code as it is now. (A stale file
  // is never used wrongly, the game checks it fits and makes the hands itself if not, but then it costs every load time)
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands.json'), 'utf8'));
  const src = crypto.createHash('sha1').update(['js/handmesh.js', 'js/handrig.js', 'js/handdata.js'].map(f => fs.readFileSync(path.join(ROOT, f))).join('\n')).digest('hex').slice(0, 12);
  C.ok(man.src === src, 'js/handmesh.js, handrig.js or handdata.js changed since the hands files were made: run node tools/hands/build.mjs');
  for (const f of Object.keys(man.files)) C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
  // how everybody holds S&D's bomb, worked out beforehand (tools/hands/holds.mjs, js/grips.js holdsAhead): by the fit as it is now
  { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/bomb_holds.json'), 'utf8')); C.ok(fs.existsSync(path.join(ROOT, 'assets/squad/bomb_holds.prep')) && m.fit === crypto.createHash('sha1').update(fitCode(ROOT)).digest('hex').slice(0, 12), 'js/grips.js\'s fit changed since the bomb\'s holds were worked out: run node tools/hands/holds.mjs'); const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/all_holds.json'), 'utf8')); C.ok(fs.existsSync(path.join(ROOT, 'assets/squad/all_holds.prep')) && a.fit === m.fit, 'js/grips.js\'s fit changed since everybody\'s holds were worked out: run node tools/hands/allholds.mjs');
    const fd = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/foods/foods.json'), 'utf8')).who, old = fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace('_rig.glb', '')).filter(w => !fd[w] || fd[w].fit !== m.fit || !fs.existsSync(path.join(ROOT, 'assets/squad/foods', w + '_holds.prep'))); C.ok(!old.length, `js/grips.js's fit changed since how ${old.join(', ')} hold their food was worked out: run node tools/hands/foodholds.mjs`); }
  // each person's hands as measured, made beforehand (tools/hands/prep.mjs, js/bodyprep.js): by handrig.js and from the models as they are now
  { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/prep.json'), 'utf8')), sha = (...f) => { const h = crypto.createHash('sha1'); for (const g of f) h.update(fs.readFileSync(path.join(ROOT, g))); return h.digest('hex').slice(0, 12); }, rigs = fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f));
    C.ok(m.src === sha('js/handrig.js', 'js/bodyprep.js'), 'js/handrig.js or bodyprep.js changed since the hands\' measurements were made: run node tools/hands/prep.mjs');
    for (const g of rigs) { const f = 'assets/squad/' + g.replace('.glb', '.prep'), e = m.files[f]; C.ok(e && fs.existsSync(path.join(ROOT, f)) && e.glb === sha('assets/squad/' + g), `${f} isn't there, or was made from another model: run node tools/hands/prep.mjs`); } }
  // hands made again as one skin (tools/hands/build2.mjs; Tommy's, behind rs_tommyhands): made from the generator and spec as they are now
  const man2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands2.json'), 'utf8'));
  for (const [f, e] of Object.entries(man2.files)) { C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
    const src2 = crypto.createHash('sha1').update(['tools/hands/gen2.js', `tools/hands/spec/${e.who}.json`, 'js/handrig.js', 'js/handdata.js'].map(g => fs.readFileSync(path.join(ROOT, g))).join('\n')).digest('hex').slice(0, 12);
    C.ok(e.src === src2, `${f}: tools/hands/gen2.js, the spec, js/handrig.js or js/handdata.js changed since it was made: run node tools/hands/build2.mjs`); }
  return C.fails;
}
