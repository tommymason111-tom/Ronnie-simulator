// measuring only (never on the live branch): the longest stops opening the locker's GUN CAMOS page in a cold browser, and what the page was in the middle of
import { launch, newPage, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('camostop'), b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true });
  const until = (f, a, t = 40000) => p.waitForFunction(f, a, { timeout: t, polling: 60 }).then(() => true, () => false);
  await p.addInitScript(() => { window.__L = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __L.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask' }); });
  await p.goto('http://game.local/index.html', { timeout: 60000 }); await until(() => window.LobbyUI && document.querySelector('.playbtn')); await p.evaluate(() => document.querySelector('.playbtn').click()); await until(() => LobbyUI.state.pg === 'home');
  await p.evaluate(() => LobbyUI.act.tab('squad')); await until(() => !!document.querySelector('[data-a="go:camo"]')); const up = await until(() => !!document.querySelector('#lob .spin.on3'), null, 30000); await sleep(800);
  const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 2000 });
  const before = await p.evaluate(() => __L.filter(x => x[1] > 300).slice(-8)); await c.send('Profiler.start'); const t0 = await p.evaluate(() => { const t = performance.now(); console.timeStamp('go'); document.querySelector('[data-a="go:camo"]').click(); return t; }); await sleep(16000); await until(() => true);
  const { profile: P } = await c.send('Profiler.stop'), L = (await p.evaluate((t0) => __L.filter(x => x[0] >= t0 - 5).map(x => [Math.round(x[0] - t0), x[1]]), t0)).sort((a, b) => b[1] - a[1]);
  const N = new Map(P.nodes.map(n => [n.id, n])), up_ = new Map(); for (const n of P.nodes) for (const k of n.children || []) up_.set(k, n.id);
  const nm = (n) => `${n.callFrame.functionName || '(anon)'}@${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`, self = new Map(); P.samples.forEach((id, i) => { const n = N.get(id); if (!n || ['(idle)', '(root)'].includes(n.callFrame.functionName)) return; const st = []; for (let k = id, j = 0; k && j < 6; k = up_.get(k), j++) st.push(nm(N.get(k))); const q = st.join(' < '); self.set(q, (self.get(q) || 0) + (P.timeDeltas[i + 1] || 0) / 1000); });
  console.log(`  on the stand ${up}; before ${JSON.stringify(before)}; stops ${JSON.stringify(L.slice(0, 5))}`); for (const [q, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 9)) console.log(`  ${Math.round(ms)} ms ${q.slice(0, 420)}`); await b.close(); return C.fails;
}
