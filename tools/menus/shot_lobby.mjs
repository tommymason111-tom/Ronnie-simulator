const R = new URL('../../', import.meta.url).pathname, O = (process.env.OUT || '/tmp/menus') + '/'; const { launch, newPage, sleep } = await import(R + 'tests/lib/game.mjs');
const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 }); await p.addInitScript(() => { localStorage.setItem('rs_uname', 'Ronnie'); localStorage.setItem('rs_name', 'Ronnie'); });
const act = (a, ...x) => p.evaluate(([a, x]) => { LobbyUI.act[a](...x); }, [a, x]), pic = async (n, f) => { try { if (f) await f(); await sleep(650); await p.screenshot({ path: O + n + '.png', timeout: 15000 }); console.log('ok', n); } catch (e) { console.log(n, String(e).slice(0, 140)); } };
await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.querySelector('.playbtn') && window.LobbyUI, null, { timeout: 60000 }); await sleep(5000);
await pic('title'); await pic('home', async () => { await p.evaluate(() => document.querySelector('.playbtn').click()); await sleep(3500); });
for (const k of ['games', 'squad', 'room', 'scores']) await pic(k, () => act('tab', k));
await pic('trophies', () => act('board', 'trophies')); await pic('player', () => act('go', 'pro')); await pic('emotes', async () => { await act('tab', 'squad'); await act('emo'); }); await act('go', 'home');
for (const [n, k] of [['character', 'chr'], ['lobbymap', 'lobby'], ['invite', 'invite'], ['options', 'opts']]) { await pic(n, () => act('ov', k)); await act('close').catch(() => {}); }
await act('tab', 'games'); for (const k of ['everyone', 'snd', 'imposter']) { await pic('mode_' + k, () => act('mode', k)); await act('close').catch(() => {}); }
await act('go', 'home'); await pic('settings', () => p.evaluate(() => (document.querySelector('#cog') || document.querySelector('[aria-label="Settings"]')).click()));
await b.close(); process.exit(0);
