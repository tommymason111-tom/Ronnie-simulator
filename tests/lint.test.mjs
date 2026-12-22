// Static checks on every game file: names that don't exist, assigning to constants, duplicate keys, impossible
// comparisons, code that can never run (rules in eslint.config.mjs). Plus every file must at least parse.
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
  // each model's finished hands, made beforehand (tools/hands/build.mjs): made by the hand code as it is now. (A stale file
  // is never used wrongly, the game checks it fits and makes the hands itself if not, but then it costs every load time)
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands.json'), 'utf8'));
  const src = crypto.createHash('sha1').update(['js/handmesh.js', 'js/handrig.js', 'js/handdata.js'].map(f => fs.readFileSync(path.join(ROOT, f))).join('\n')).digest('hex').slice(0, 12);
  C.ok(man.src === src, 'js/handmesh.js, handrig.js or handdata.js changed since the hands files were made: run node tools/hands/build.mjs');
  for (const f of Object.keys(man.files)) C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
  // each model's hands as measured beforehand (tools/hands/prep.mjs): by the measuring code as it is now, from the models as they are now
  const man3 = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/prep.json'), 'utf8')), sha = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), rd = (f) => fs.readFileSync(path.join(ROOT, f));
  C.ok(man3.src === sha(Buffer.concat([rd('js/handrig.js'), rd('js/bodyprep.js'), rd('js/anatomy.js')])), 'js/handrig.js, bodyprep.js or anatomy.js changed since the hands were measured beforehand: run node tools/hands/prep.mjs');
  for (const [f, e] of Object.entries(man3.files)) { const glb = f.replace(/\.prep$/, '.glb'); C.ok(fs.existsSync(path.join(ROOT, f)), 'prep file missing: ' + f); C.ok(fs.existsSync(path.join(ROOT, glb)) && sha(rd(glb)) === e.glb, `${glb} changed since its hands were measured beforehand (the game measures them at every load till then): run node tools/hands/prep.mjs`); }
  // hands made again as one skin (tools/hands/build2.mjs; Tommy's, behind rs_tommyhands): made from the generator and spec as they are now
  const man2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/squad/hands2.json'), 'utf8'));
  for (const [f, e] of Object.entries(man2.files)) { C.ok(fs.existsSync(path.join(ROOT, f)), 'hands file missing: ' + f);
    const src2 = crypto.createHash('sha1').update(['tools/hands/gen2.js', `tools/hands/spec/${e.who}.json`, 'js/handrig.js', 'js/handdata.js'].map(g => fs.readFileSync(path.join(ROOT, g))).join('\n')).digest('hex').slice(0, 12);
    C.ok(e.src === src2, `${f}: tools/hands/gen2.js, the spec, js/handrig.js or js/handdata.js changed since it was made: run node tools/hands/build2.mjs`); }
  return C.fails;
}
