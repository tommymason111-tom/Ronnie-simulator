// THE LAST MAN: an iPhone 15 Pro Max was closed by Safari on 2.31.473 with its owner running across the pub to the last enemy
// of Search & Destroy's first round (2026-12-23). The same again on a phone's page: real frames, the enemies down one every two
// seconds through the game's own hostDamage, a run through the rooms on the joystick, firing, to the last of them, the round's
// end and the next shop; ROUNDS times (3). Memory by kind every half second: what jumped at each kill, room and round's end, and
// what's made over and over while running. Fails on a page error, a crash report, a dead page, a lost 3D context, or rounds not played.
//   BROWSER=webkit: the web process's resident memory from /proc (no meter for JS's own there)   DSF=1 for speed   RUN_S=90   MAX_MIN=20
import fs from 'fs';
import { launch, phonePage, meter, soloMenus, problems, MB, MiB } from './lib/memsweep.mjs';
import { sleep, checker, ROOT, BROWSER } from './lib/game.mjs';
const ROUNDS = +(process.env.ROUNDS || 3), RUN_S = +(process.env.RUN_S || 90), MAX_MIN = +(process.env.MAX_MIN || 20), CR = BROWSER === 'chromium';
const webProc = () => { let best = { rss: 0, anon: 0 }; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { if (!/^(WebKitWebProc|WPEWebProc)/.test(fs.readFileSync(`/proc/${d}/comm`, 'utf8'))) continue; const s = fs.readFileSync(`/proc/${d}/status`, 'utf8'), g = (k) => +((s.match(new RegExp(k + ':\\s+(\\d+)')) || [])[1] || 0) * 1024; if (g('VmRSS') > best.rss) best = { rss: g('VmRSS'), anon: g('RssAnon') }; } catch (e) { /* gone meanwhile */ } } return best; };
const KINDS = { tab: 'tab', js: 'js', ab: 'arrays', cv: 'canvases', tex: 'pictures on the chip', buf: 'shapes on the chip', au: 'sounds', bm: 'bitmaps' }, COUNTS = { progs: 'shaders', geos: 'shapes', texs: 'textures', cvN: 'canvases', auN: 'sounds', dom: 'page elements' };

export default async function () {
  const C = checker('lastman'), b = await launch(), T0 = Date.now(), rows = [], evs = [], say = (s) => console.log(`   ${((Date.now() - T0) / 1000).toFixed(0)}s ${s}`); let dead = false, m = null, p = null;
  try {
    p = await phonePage(b); p.on('crash', () => { dead = true; }); await p.addInitScript({ content: fs.readFileSync(ROOT + '/tests/lib/lastman.js', 'utf8') });
    if (CR) m = await meter(b, p);
    await p.goto('http://game.local/index.html', { timeout: 120000 }); await p.waitForFunction(() => document.querySelector('.playbtn') && !document.querySelector('.playbtn').disabled, null, { timeout: 120000 }); await sleep(1500);
    await soloMenus(p, 'pub', 'snd'); say('in the pub, PLAY tapped');
    await p.waitForFunction(() => RS.director && RS.director.snd && RS.director.snd.phase !== 'wait', null, { timeout: 180000 }); await p.evaluate(([n, r]) => __lm.start(n, r), [ROUNDS, RUN_S * 1000]);
    // the watch
    let state = '', at = Date.now(), n0 = null; const phases = []; const end = Date.now() + MAX_MIN * 60000;
    const sample = async () => { const [q, h, pr] = await Promise.all([p.evaluate(() => __lm.now()), m ? m.cdp.send('Runtime.getHeapUsage') : {}, m ? m.proc().then(x => x.renderer) : webProc()]);
      const r = { t: q.t, state: q.state, n: q.n, gap: q.gap, js: h.usedSize || 0, ab: h.backingStorageSize || 0, tab: pr.anon || pr.rss, rss: pr.rss, ...q.mm, progs: q.progs, geos: q.geos, texs: q.texs }; rows.push(r); evs.push(...q.ev); for (const [t, k, v] of q.ev) if (k !== 'state') say(`${k} ${v}  [${new Date(t).toISOString().slice(14, 21)}]`);
      C.ok(!q.lost, 'the 3D context was lost'); C.ok(!q.nullCtx, 'a canvas was refused'); return { ...q, r }; };
    const phase = async (q) => { const ch = m ? await m.churnStop() : null; if (state && n0) phases.push({ state, secs: (q.t - n0.t) / 1000, from: n0.n, to: q.n, ch }); state = q.state; n0 = q; if (m) await m.churnStart(); };
    for (;;) { const q = await sample().catch(e => { if (dead || /closed|crashed/i.test(e.message)) { dead = true; return null; } throw e; }); if (dead) break; if (q.state !== state) await phase(q); if (q.done) { await phase(q); break; } if (Date.now() > end) break; at = Math.max(at + 500, Date.now()); await sleep(Math.max(50, at - Date.now())); }
    const last = dead ? { rounds: 0 } : await p.evaluate(() => ({ rounds: __lm.rounds, warns: __lm.warns, dom: __lm.dom, broke: __lm.broke || '', build: window.GAME_BUILD }));
    C.ok(!dead, `the page died ${evs.length ? `after "${evs[evs.length - 1].slice(1).join(' ')}"` : ''}`); C.ok(dead || last.rounds >= ROUNDS, `only ${last.rounds} of ${ROUNDS} rounds played through in ${MAX_MIN} min`); C.ok(!last.broke, `the test's own player broke: ${last.broke}`); for (const x of problems(p)) C.ok(false, x);
    // what jumped: the sample before each event against the most in the 3s after it (to the next event at most 3s)
    const jumps = {}, val = (r, k) => r[k] || 0;
    for (const [t, k, v] of evs) { if (k === 'state' || k === 'live') continue; const a = [...rows].reverse().find(r => r.t <= t), z = rows.filter(r => r.t > t && r.t <= t + 3500); if (!a || !z.length) continue; const d = {}, w = [];
      for (const f in KINDS) { d[f] = Math.max(...z.map(r => val(r, f))) - val(a, f); if (Math.abs(d[f]) >= 1.5e6) w.push(`${KINDS[f]} ${d[f] > 0 ? '+' : ''}${MB(d[f])}MB`); } for (const f in COUNTS) { d['#' + f] = Math.max(...z.map(r => val(r, f))) - val(a, f); if (d['#' + f] > (f === 'dom' ? 15 : 0)) w.push(`${COUNTS[f]} +${d['#' + f]}`); }
      const u = z[z.length - 1].n, sent = (u.texB + u.bufB - a.n.texB - a.n.bufB); if (sent > 5e6) w.push(`sent to the chip ${MB(sent)}MB`); (jumps[k] || (jumps[k] = [])).push({ v, d, t }); console.log(`   JUMP ${k} ${v}: ${w.join(', ') || 'nothing'}`); }
    const mean = (l) => l.reduce((x, y) => x + y, 0) / l.length;
    for (const [k, l] of Object.entries(jumps)) console.log(`LASTMAN ${k} (${l.length}): ${Object.keys(KINDS).map(f => { const x = l.map(j => j.d[f]); return Math.max(...x) >= 1e6 ? `${KINDS[f]} ${MB(mean(x))}MB, most ${MB(Math.max(...x))}MB` : ''; }).filter(Boolean).join('; ') || 'nothing over 1MB'}; ${Object.keys(COUNTS).map(f => { const x = l.map(j => j.d['#' + f]); return Math.max(...x) > 0 ? `${COUNTS[f]} most +${Math.max(...x)}` : ''; }).filter(Boolean).join(', ')}`);
    for (const x of phases) { const s = Math.max(0.1, x.secs), n = (k) => (x.to[k] - x.from[k]) / s, fr = Math.max(1, x.to.frames - x.from.frames); console.log(`LASTMAN while ${x.state} (${s.toFixed(0)}s, ${(fr / s).toFixed(1)} frames a second): to the chip ${(n('texB') / 1e6).toFixed(1)}MB pictures and ${(n('bufB') / 1e6).toFixed(1)}MB shapes a second; a frame: ${((x.to.dom - x.from.dom) / fr).toFixed(1)} page changes, ${((x.to.starts - x.from.starts) / fr).toFixed(1)} sounds, ${((x.to.nodes - x.from.nodes) / fr).toFixed(1)} sound nodes, ${((x.to.canvas - x.from.canvas) / fr).toFixed(2)} canvases, ${((x.to.reads - x.from.reads) / fr).toFixed(2)} pictures read back${x.ch ? `; thrown away ${(x.ch.bytes / s / 1e6).toFixed(0)}MB a second (${x.ch.top})` : ''}`); }
    const pk = (f) => rows.reduce((a, r) => val(r, f) > val(a, f) ? r : a, rows[0]), R0 = rows[0], RZ = rows[rows.length - 1]; console.log(`LASTMAN ${last.build || ''} ${BROWSER}: ${last.rounds} rounds; tab ${MiB(R0.tab)} at the start, ${MiB(RZ.tab)} at the end, most ${MiB(pk('tab').tab)}MiB while ${pk('tab').state}; ${['js', 'ab', 'tex', 'buf', 'cv', 'au'].map(f => `${KINDS[f]} ${MB(val(R0, f))} -> ${MB(val(RZ, f))} (most ${MB(val(pk(f), f))})`).join(', ')}; longest frame ${Math.max(...rows.map(r => r.gap))}ms`);
    if (last.dom) console.log('LASTMAN page changes, most:', Object.entries(last.dom).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${k} ${v}`).join(', ')); if (last.warns) console.log('LASTMAN warnings:', Object.entries(last.warns).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${v}x ${k}`).join(' | ') || 'none');
  } catch (e) { C.ok(false, `${dead ? 'the page died: ' : ''}${String(e.stack || e).slice(0, 500)}`); if (p) for (const x of problems(p)) C.ok(false, x); }
  finally { if (m) m.close(); await Promise.race([b.close().catch(() => {}), sleep(8000)]); }
  return C.fails;
}
