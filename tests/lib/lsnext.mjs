// OUT OF A GAME INTO ANOTHER MAP, in WebKit, the live game against this one (CI only, for a day: 2026-12-22): does the browser live, and if not, where did it die?
// LIVE=<the live tree's tests/lib>, ROUNDS=5. The two take turns, a new browser each round.
const T = { live: process.env.LIVE, now: import.meta.dirname }, ROUNDS = +(process.env.ROUNDS || 5), sum = { live: [], now: [] };
for (let i = 0; i < ROUNDS; i++) for (const tree of i % 2 ? ['now', 'live'] : ['live', 'now']) { if (!T[tree]) continue; const { launch, newPage, sleep } = await import(T[tree] + '/game.mjs'); let b, p, at = 'the browser starting', why = '', t0 = Date.now();
  const step = (s) => { at = s; }, ready = () => p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 300000, polling: 100 });
  try {
    b = await launch(); b.once('disconnected', () => { why = why || 'browser gone'; }); p = await newPage(b, { width: 390, height: 844, mobile: true }); p.on('crash', () => { why = 'page crashed'; });
    let free = 0; await p.route('**/assets/ink/loading/**', async r => { const kb = /small/.test(r.request().url()) ? 28 : 230; free = Math.max(free, Date.now()) + kb * 5; await sleep(150 + free - Date.now()); r.fallback().catch(() => {}); });      // (the new pictures on a slow line, as in loadinstant; the live game has none of these files)
    step('the first game loading'); await p.goto('http://game.local/index.html?go=1&place=pub&mode=roam', { timeout: 180000 }); await ready();
    step('the first game playing'); await p.evaluate(() => document.getElementById('play-flat').click()); await sleep(2500);
    step('the pause menu'); await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(600);
    step('MAIN MENU'); await p.evaluate(() => document.getElementById('pause-quit').click()); await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'title' && !window.RS; }, null, { timeout: 60000, polling: 30 });
    step('another map picked'); await p.evaluate(async () => { const q = (s) => document.querySelector(s), t = () => new Promise(r => setTimeout(r, 30)); q('.playbtn').click(); await t(); q('#pick-solo').click(); await t(); q('.scene[data-id="garden"]').click(); window.__menuShow('ready'); await t(); });
    step('GO pressed'); await p.evaluate(() => document.getElementById('go').click()); await p.waitForFunction(() => document.querySelector('#loadscreen.on'), null, { timeout: 30000, polling: 20 });
    step('the second game loading'); await ready(); step('the second game playing'); await p.evaluate(() => document.getElementById('play-flat').click()); await sleep(3000);
    if (await p.evaluate(() => window.RS && RS.room && RS.room.placeId) !== 'garden') throw new Error('not in the garden'); sum[tree].push('ok');
  } catch (e) { sum[tree].push((why ? 'DIED' : 'FAILED') + ` at "${at}"`); why = why || String(e.message).split('\n')[0].slice(0, 160); }
  console.log(`LSNEXT ${tree} round ${i + 1}: ${sum[tree][sum[tree].length - 1]}${/^ok/.test(sum[tree][sum[tree].length - 1]) ? '' : ' (' + why + ')'}, ${Math.round((Date.now() - t0) / 1000)} s, ${new Date().toISOString().slice(11, 19)}`); if (b) await b.close().catch(() => {}); }
for (const t in sum) console.log(`LSNEXT ${t}: lived ${sum[t].filter(x => x === 'ok').length} of ${sum[t].length}`);
