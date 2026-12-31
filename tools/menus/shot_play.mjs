const T = new URL('../../tests/lib/game.mjs', import.meta.url).pathname, O = (process.env.OUT || '/tmp/menus') + '/play_';
const { launch, newPage, startGame, sleep } = await import(T); const b = await launch();
for (const pm of process.argv[2].split(',')) { const [place, mode] = pm.split('/'); let p; try {
  p = await newPage(b, { width: 390, height: 844, mobile: true, dsf: 2 });
  await startGame(p, { place, mode }); await sleep(+process.argv[3] || 5000); await p.screenshot({ path: O + place + '_' + mode + '.png', timeout: 20000 }); console.log('ok', pm);
} catch (e) { console.log(pm, String(e).slice(0, 120)); } if (p) await p.context().close().catch(() => {}); }
await b.close(); process.exit(0);
