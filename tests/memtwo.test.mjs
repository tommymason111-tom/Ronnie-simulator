// two real games in a room, S&D in the pub: the iPhone (guest or host) metered second by second from the menu on
import fs from 'fs';
import path from 'path';
const WHO = process.env.WHO || 'host', OUT = './results/memtwo', SECS = +(process.env.SECS || 60);
const I = (f) => import('./lib/' + f);
export default async function () { fs.mkdirSync('./results', { recursive: true });
const { launch, phonePage, meter, sleep, MB, MiB, parts, problems } = await I('memsweep.mjs'), { newPage } = await I('game.mjs'), { startRoomHost } = await I('roomhost.mjs'), R = await I('room.mjs');
const host = await startRoomHost(), b = await launch(), b2 = await launch(), T0 = Date.now(), rows = [];
const say = (s) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s);
try {
  const ph = await phonePage(b), pad = await newPage(b2, { width: 820, height: 1180, mobile: true });
  const m = await meter(b, ph); const [H, G] = WHO === 'host' ? [ph, pad] : [pad, ph];
  await Promise.all([R.openMenu(ph, host.url), R.openMenu(pad, host.url)]);
  const code = await R.hostRoom(H, 'HOSTY', 'ronnie'); await R.joinRoom(G, code, 'GUEST', 'tommy'); await R.readyUp(G);
  let on = true; const st = () => ph.evaluate(() => { const D = window.RS && RS.director, s = D && D.snd; return { md: D ? (D.fullMode || D.mode) : '-', ph: s ? s.phase : '', pk: !!document.querySelector('.sd-pick.on, #sd-pick.on, .sdpick.on'), progs: window.RS && RS.renderer ? RS.renderer.info.programs.length : 0, tex: window.__glmem ? window.__glmem.tex : 0 }; });
  const loop = (async () => { while (on) { try { const s = await m.sample(), q = await st(), pr = await m.proc(); if (s) rows.push({ t: (Date.now() - T0) / 1000, step: s.step, ...q, est: MB(s.est), js: MB(s.js), ab: MB(s.ab), gpu: MB(s.gpu), cv: MB(s.cv), bm: MB(s.bm), au: MB(s.au), rss: MiB(pr.renderer.rss) }); } catch (e) {} await sleep(250); } })();
  await R.pickGame(H, 'pub', 'snd'); say('START pressed');
  await Promise.all([R.tapIn(H), R.tapIn(G)]); say('both tapped PLAY');
  { const e = Date.now() + SECS * 1000; while (Date.now() < e) { await sleep(3000); fs.writeFileSync(OUT + '.json', JSON.stringify(rows)); } } on = false; await Promise.race([loop, sleep(8000)]); fs.writeFileSync(OUT + '.json', JSON.stringify(rows)); say('done');
  await ph.screenshot({ path: OUT + '.png', timeout: 30000 }).catch(() => {});
  let last = ''; for (const r of rows) { const k = [r.step, r.md, r.ph].join('/'); const same = k === last; last = k; if (!same) say(`--- ${k} at ${r.t.toFixed(1)}`); }
  const by = {}; for (const r of rows) { const k = [r.step, r.md, r.ph].join(' / '); const x = by[k] || (by[k] = { n: 0, est: 0, ab: 0, js: 0, gpu: 0, cv: 0, rss: 0 }); x.n++; if (r.est > x.est) { x.at = r.t.toFixed(0); x.top = `js ${r.js} arrays ${r.ab} gpu ${r.gpu} canvas ${r.cv} pics ${r.bm} sound ${r.au}`; } for (const f of ['est', 'ab', 'js', 'gpu', 'cv', 'rss']) x[f] = Math.max(x[f], r[f] || 0); }
  for (const [k, x] of Object.entries(by)) console.log(`${k.padEnd(44)} peak ${x.est}MB at ${x.at}s (${x.top}) | tab ${x.rss}MiB`);
  console.log('version', await ph.evaluate(() => window.GAME_BUILD), 'problems', JSON.stringify(problems(ph)).slice(0, 400));
  fs.writeFileSync(OUT + '.json', JSON.stringify(rows));
} catch (e) { console.log('ERR', String(e.stack || e).slice(0, 600)); console.log(rows.slice(-2).map(r => JSON.stringify(r)).join('\n')); }
{ let last = -9, prev = ''; const pk = rows.reduce((a, r) => !a || r.est > a.est ? r : a, null); for (const r of rows) { const k = [r.step, r.md, r.ph].join('/'); if (r.t - last >= 4 || k !== prev || r === pk) { last = r.t; prev = k; console.log(`  ${r.t.toFixed(0)}s ${k} est ${r.est} js ${r.js} arr ${r.ab} gpu ${r.gpu} cv ${r.cv} pics ${r.bm} au ${r.au} progs ${r.progs} tab ${r.rss}${r === pk ? ' <-- PEAK' : ''}`); } } }
await b.close(); await b2.close(); await host.close(); return []; }
