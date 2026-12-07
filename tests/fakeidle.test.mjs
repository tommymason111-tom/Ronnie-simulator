// THE DEV ROOM'S FAKE PLAYERS STAY IN THE ROOM while you sit in the lobby (2.31.295). The room server takes out anyone it
// hasn't heard from for a minute (server/worker.js SILENT_MS, deployed 2026-12-07), and a fake player sent nothing at
// all until a game was going, so a minute in the lobby emptied the room. Here the local room server runs with that limit
// cut to 6s (a copy of worker.js), the lobby sits for 20s: every fake is still in, nobody was taken out. Then one fake's
// line is broken: it's back in as the same player, by itself.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { launch, newPage, sleep, checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('fakeidle'), N = 3;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-fakeidle-')), worker = path.join(dir, 'worker.js');
  const src = fs.readFileSync(path.join(ROOT, 'server/worker.js'), 'utf8'); C.ok(/const SILENT_MS = \d+;/.test(src), 'server/worker.js has no SILENT_MS to shorten');
  fs.writeFileSync(worker, src.replace(/const SILENT_MS = \d+;/, 'const SILENT_MS = 6000;'));
  const host = await startRoomHost({ worker }), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const ev = (f, a) => p.evaluate(f, a);
    const full = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready); }, N, { timeout: 90000, polling: 500 }).then(() => true, () => false);
    C.ok(full, `the test room didn't fill with ${N} ready fake players`);
    const ids0 = await ev(() => [...window.ronnieMP.net.players.keys()].sort());
    await ev(() => { window.__left = 0; const n = window.ronnieMP.net, f = n.on.leave; n.on.leave = (m) => { window.__left++; f && f(m); }; });
    await sleep(20000);      // (over three times the shortened silence limit)
    const r = await ev(() => ({ n: window.ronnieMP.net.players.size, left: window.__left, ids: [...window.ronnieMP.net.players.keys()].sort(), open: window.__fakes.bots.map(f => !!(f.ws && f.ws.readyState === 1)) }));
    C.ok(r.n === N && r.left === 0 && r.open.every(Boolean), `fake players were taken out of the room for being quiet in the lobby: ${JSON.stringify(r)} (server closed ${host.stats.closes})`);
    C.ok(JSON.stringify(r.ids) === JSON.stringify(ids0), `the room's players changed: ${JSON.stringify(ids0)} -> ${JSON.stringify(r.ids)}`);
    // a fake's line breaks (as the room would close it): back in as the same player, on its own
    await ev(() => { const f = window.__fakes.bots[0]; f.ws.close(); });
    const back = await p.waitForFunction(() => { const f = window.__fakes.bots[0]; return f.ws && f.ws.readyState === 1 && f.id; }, null, { timeout: 15000, polling: 300 }).then(() => true, () => false);
    await sleep(1500);
    const r2 = await ev(() => ({ n: window.ronnieMP.net.players.size, ids: [...window.ronnieMP.net.players.keys()].sort() }));
    C.ok(back && r2.n === N && JSON.stringify(r2.ids) === JSON.stringify(ids0), `a fake whose line broke didn't come back as the same player: ${JSON.stringify({ back, ...r2, ids0 })}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    console.log(`  ${N} fakes in the lobby for 20s with a 6s silence limit: ${r.n} still in, ${r.left} taken out; one cut: ${back ? 'back in as itself' : 'NOT back'}`);
  } finally { await b.close(); await host.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  return C.fails;
}
