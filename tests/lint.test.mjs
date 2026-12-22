// Static checks on every game file: names that don't exist, assigning to constants, duplicate keys, impossible
// comparisons, code that can never run (rules in eslint.config.mjs). Plus every file must at least parse.
import zlib from 'zlib';
import { ESLint } from 'eslint';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ROOT, checker } from './lib/game.mjs';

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
  // each model's finished hands, made beforehand (tools/hands/build.mjs): made by the hand code as it is now. (A stale file
  // is never used wrongly, the game checks it fits and makes the hands itself if not, but then it costs every load time)
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands.json'), 'utf8'));
  const src = crypto.createHash('sha1').update(['js/handmesh.js', 'js/handrig.js', 'js/handdata.js'].map(f => fs.readFileSync(path.join(ROOT, f))).join('\n')).digest('hex').slice(0, 12);
  C.ok(man.src === src, 'js/handmesh.js, handrig.js or handdata.js changed since the hands files were made: run node tools/hands/build.mjs');
  for (const f of Object.keys(man.files)) C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
  // each model's hands as measured beforehand (tools/hands/prep.mjs): by the measuring code as it is now, from the models as they are now
  const man3 = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/prep.json'), 'utf8')), sha = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), rd = (f) => fs.readFileSync(path.join(ROOT, f));
  C.ok(man3.src === sha(Buffer.concat([rd('js/handrig.js'), rd('js/bodyprep.js'), rd('js/anatomy.js'), rd('js/grips.js'), rd('js/holdfits.js')])), 'js/handrig.js, bodyprep.js, anatomy.js, grips.js or holdfits.js changed since the hands were measured beforehand: run node tools/hands/prep.mjs');
  for (const [f, e] of Object.entries(man3.files)) { const glb = f.replace(/\.prep$/, '.glb'); C.ok(fs.existsSync(path.join(ROOT, f)), 'prep file missing: ' + f); C.ok(fs.existsSync(path.join(ROOT, glb)) && sha(rd(glb)) === e.glb, `${glb} changed since its hands were measured beforehand (the game measures them at every load till then): run node tools/hands/prep.mjs`); }
  for (const f of fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f))) for (const [m, x] of [[man, 'hands'], [man3, 'prep']]) C.ok(m.files['assets/squad/' + f.replace(/\.glb$/, '.' + x)], `${f} has no .${x} file (a new person?): run node tools/hands/build.mjs ${f.replace('_rig.glb', '')}`);
  // everybody's model zipped for the download, the same to the last byte, and every file's address says what's in it
  { const V = JSON.parse((fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/window\.SQUAD_V = (\{[^}]*\})/) || [])[1] || '{}'), h8 = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 8), dir = path.join(ROOT, 'assets/squad');
    for (const f of fs.readdirSync(dir).filter(f => /_rig\.glb$/.test(f))) { const z = f + 'z', p = path.join(dir, z); let same = false; try { same = zlib.gunzipSync(fs.readFileSync(p)).equals(fs.readFileSync(path.join(dir, f))); } catch (e) {} C.ok(same, `${z} isn't ${f}: run node tools/hands/zip.mjs`); }
    for (const f of fs.readdirSync(dir).filter(f => /_rig\.(glbz|hands|prep)$/.test(f))) C.ok(V[f] === h8(fs.readFileSync(path.join(dir, f))), `${f}'s address in index.html is out of date: run python3 tools/stamp.py`); }
  // hands made again as one skin (tools/hands/build2.mjs; Tommy's, behind rs_tommyhands): made from the generator and spec as they are now
  const man2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands2.json'), 'utf8'));
  for (const [f, e] of Object.entries(man2.files)) { C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
    const src2 = crypto.createHash('sha1').update(['tools/hands/gen2.js', `tools/hands/spec/${e.who}.json`, 'js/handrig.js', 'js/handdata.js'].map(g => fs.readFileSync(path.join(ROOT, g))).join('\n')).digest('hex').slice(0, 12);
    C.ok(e.src === src2, `${f}: tools/hands/gen2.js, the spec, js/handrig.js or js/handdata.js changed since it was made: run node tools/hands/build2.mjs`); }
  return C.fails;
}
