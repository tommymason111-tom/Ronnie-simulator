// Static checks on every game file: names that don't exist, assigning to constants, duplicate keys, impossible
// comparisons, code that can never run (rules in eslint.config.mjs). Plus every file must at least parse.
import { ESLint } from 'eslint';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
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
  return C.fails;
}
