// BE THE BOSS (js/beboss.js): one of the players is the giant. BB_ONLY=lab (no browser: the real fight, many players, a fake
// clock: tests/lib/bosslab.mjs), cam, ui, room (the last two in a browser; UI_AT=390x844 one size of it)
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checker } from './lib/game.mjs';

const ME = fileURLToPath(import.meta.url), only = (process.env.BB_ONLY || 'lab,ui,cam,room').split(','), want = (k) => only.includes(k);

export default async function () {
  const c = checker(), log = (m) => console.log('  ' + m);
  // (the lab swaps the clock, the page and the dice for its own: a process to itself)
  if (want('lab')) { const r = spawnSync(process.execPath, [path.join(path.dirname(ME), 'lib/bebosslab.mjs')], { encoding: 'utf8', timeout: 85000, maxBuffer: 1 << 24 }), out = (r.stdout || '').split('\n').filter(l => /^(OK|BAD|NOTE) /.test(l)); for (const l of out) { log(l.slice(0, 220)); if (l.startsWith('BAD')) c.fails.push(l.slice(4)); }
    if (!out.length || r.status !== 0) c.fails.push('the lab stopped: ' + String(r.stderr || r.signal || r.status).trim().split('\n').slice(0, 6).join(' / ').slice(0, 500)); }
  if (only.some(k => k !== 'lab')) await (await import('./lib/bebosspage.mjs')).default(c, log, want);
  return c.fails;
}
