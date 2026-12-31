// Memory measuring for the crash-and-memory sweep (memsweep.test.mjs, crashstress.test.mjs): a game page made to look
// like an iPhone (Safari's name, 390 x 844 at 3x), every byte it holds counted while it loads and plays, and the budgets.
//
// THE BUDGETS (what an iPhone's Safari lets a tab hold before the system kills it), and where they come from:
//   - Safari runs each tab's page in a "WebContent" process. On an iPhone that process has a SOFT limit of about 1.5GB:
//     over it, the system kills the tab as soon as anything else wants memory ("This web page was reloaded because a
//     problem occurred" / "A problem repeatedly occurred"). WebKit's Simon Fraser in WebKit bug 277848
//     (https://bugs.webkit.org/show_bug.cgi?id=277848): about 1.5GB on iPhone, "somewhat lower" on iPhones with less RAM;
//     a device log on webkit-help (2021-09, https://lists.webkit.org/pipermail/webkit-help/2021-September/004195.html):
//     "exceeded mem limit: ActiveSoft 1536 MB (non-fatal)", then a highwater kill. The HARD limit on a 12GB iPhone 17 Pro
//     is 2048MB ("exceeded mem limit: ActiveHard 2048 MB (fatal)", Apple Developer Forums thread 823061,
//     https://developer.apple.com/forums/thread/823061; Apple's engineer there: iPhones are stricter than iPads).
//   - TAB_MB = 1536: the test browser's tab process (Chromium's renderer: the page's JS, objects, typed arrays, canvases,
//     everything but the graphics chip's memory) must keep its PRIVATE memory (RssAnon, read from /proc every 100ms by
//     the test itself, so a long build that blocks the page is still seen) under that soft limit. Its shared memory is
//     left out of this one: in Chromium that is mostly the decoded-picture cache (discardable: on iOS decoded pictures are
//     purgeable and don't count against the tab) and the compositor's tiles; going through the menus adds ~100MB of it
//     (the menu's pictures) that a ?go load doesn't, and every MAIN MENU in the same tab ~75MB more (Chromium's own
//     caches; the page's private memory stays flat: tests/memsweep.test.mjs tour). The whole process's high-water mark
//     is kept in the results (tabAll), for reading, not judged.
//   - TOTAL_MB = 1100: everything the meters see in the page (JS heap, the page's own objects, typed arrays, graphics
//     memory, 2D canvases, decoded pictures), sampled every ~120ms: under 1536MB less what they can't see (WebKit's own
//     code and JIT, fonts, the HUD's layers drawn at 3x, decoded HTML images): ~430MB left for that.
//     A 12-PLAYER ROOM is over it (measured 2.31.224: ~1.0-1.2GB, settling at ~1.1GB after a few games; 11 more
//     bodies, their pictures and the modes' sounds: nothing doubled up, nothing leaking; its private memory peaks at
//     ~0.9GB, so it's the graphics memory (~450MB) that takes it over, which newer iOS may keep in Safari's GPU process,
//     not the tab). It's held at ROOM_BUDGET_MB = 1250 (memsweep.test.mjs) so it can't grow unseen: the owner's call
//     whether to make rooms lighter.
//   - CANVAS_MB = 300: Safari refuses a new 2D canvas (getContext('2d') gives null, and the game throws) once all
//     canvases together pass its canvas limit, garbage not yet collected included. 384MB from iOS 15 (WebKit bug 195325,
//     https://bugs.webkit.org/show_bug.cgi?id=195325; pqina.nl "Total canvas memory use exceeds the maximum limit"):
//     a quarter of the tab's 1536MB, which is how WebKit sets it (a quarter of the memory it may use); 224MB on older
//     iOS (Apple Developer Forums thread 112218, https://developer.apple.com/forums/thread/112218). 300 leaves room for
//     Safari's collector being later than Chrome's.
//   - One canvas over 16,777,216 pixels (4096 x 4096) is refused on iOS (pqina.nl "Canvas area exceeds the maximum
//     limit"): none may be made.
// The test browser collects garbage as a memory-tight phone does (V8's --optimize-for-size): a desktop Chrome lets
// ~700MB of garbage pile up through the pub's build, which a phone's browser, at its tab's limit, doesn't.
// CHURN_GB (memory made and thrown away while loading) is a guard against this game's own regressions (set above what
// it is now; squadload.test.mjs found 34GB once), as are the leak limits in memsweep.test.mjs: not Safari limits.
// Each is changeable: MEM_BUDGET_MB=total,canvas,tab  CHURN_BUDGET_GB=n  ROOM_BUDGET_MB=n
import fs from 'fs';
import { launch as launch0, newPage, startGame, sleep, ROOT, BROWSER } from './game.mjs';
const [TOTAL, CANVAS, TAB] = (process.env.MEM_BUDGET_MB || '1100,300,1536').split(',').map(Number);
export const BUDGET = { total: TOTAL * 1e6, canvas: CANVAS * 1e6, tab: (TAB || 1536) * 1048576, canvasArea: 16777216, churn: +(process.env.CHURN_BUDGET_GB || 10) * 1e9 };
export const PHONE = { width: 390, height: 844, mobile: true, dsf: +(process.env.DSF || 3) };      // (an iPhone 12-16's screen: 390 x 844 points at 3x)
export const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const GLMEM = fs.readFileSync(ROOT + '/tests/lib/glmem.js', 'utf8'), MM = fs.readFileSync(ROOT + '/tests/lib/memmeter.js', 'utf8');
export const MB = (n) => Math.round((n || 0) / 1e6), MiB = (n) => Math.round((n || 0) / 1048576);
const PROC = BROWSER === 'chromium' && process.platform === 'linux';
const procMem = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/status`, 'utf8'), g = (k) => +((s.match(new RegExp(k + ':\\s+(\\d+)')) || [])[1] || 0) * 1024; return { rss: g('VmRSS'), hwm: g('VmHWM'), anon: g('RssAnon') }; } catch (e) { return { rss: 0, hwm: 0, anon: 0 }; } };
// the browser for a sweep: its garbage collected as on a phone (see above)
// (one --js-flags for all of them: Chrome only takes the last it's given, so lobbyroute's --expose-gc was never on, and nothing it counted had been tidied first)
const JSF = '--js-flags=', flags = (L) => { const own = L.filter(a => a.startsWith(JSF)).map(a => a.slice(JSF.length)); return [...L.filter(a => !a.startsWith(JSF)), JSF + [...own, '--optimize-for-size'].join(' ')]; };
export const launch = (o = {}) => launch0({ ...o, args: BROWSER === 'chromium' ? flags(o.args || []) : o.args || [] });

// a phone page, as an iPhone, with the meters in (each sweep cell gets a browser of its own: one page, one renderer)
export async function phonePage(b, o = {}) {
  const p = await newPage(b, { ...PHONE, ...o });
  await p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, IPHONE);
  await p.addInitScript({ content: GLMEM }); await p.addInitScript({ content: MM });
  return p;
}
// the meter: m.watch() samples everything every ~120ms (the peak, and what made it up at that moment), m.mark() starts a
// new window (and the tab process's high-water mark again), await m.window() reads it, m.settled() collects the garbage
// and measures what's really kept, m.churn*() the memory made (and thrown away) while loading
export async function meter(b, p) {
  const cdp = await p.context().newCDPSession(p), bc = PROC ? await b.newBrowserCDPSession() : null;
  await cdp.send('HeapProfiler.enable').catch(() => {});
  const pids = async () => { if (!bc) return {}; const r = await bc.send('SystemInfo.getProcessInfo').catch(() => ({ processInfo: [] })), o = { renderer: [], gpu: [] };
    for (const x of r.processInfo) { if (x.type === 'renderer') o.renderer.push(x.id); else if (x.type === 'GPU') o.gpu.push(x.id); } return o; };
  const proc = async () => { const P = await pids(), pick = (l) => l.map(procMem).sort((a, c) => c.hwm - a.hwm)[0] || { rss: 0, hwm: 0 }; return { renderer: pick(P.renderer || []), gpu: pick(P.gpu || []) }; };
  const resetHwm = async () => { const P = await pids(); for (const id of [...(P.renderer || []), ...(P.gpu || [])]) try { fs.writeFileSync(`/proc/${id}/clear_refs`, '5'); } catch (e) {} };
  // (sw: the clean-up's own empty pieces (lib/memmeter.js) are in the browser's count of typed arrays, with no memory behind them: left out.
  // They come and go between two readings, so they're read before and after the browser's count, and a reading that changed
  // under it is taken again; still changing after six, it's dropped (skipped). The tab's private memory is read from outside all along)
  let skipped = 0;
  const sample = async () => {
    let h, n, was; const ask = (e) => cdp.send('Runtime.evaluate', { expression: e, returnByValue: true }).then(r => r && r.result && r.result.value);
    for (let k = 0; k < 6; k++) { [was, h, n] = await Promise.all([ask('window.__mm ? __mm.sweep() : -1'), cdp.send('Runtime.getHeapUsage'), ask('window.__mm && __mm.now()')]); if (!n) return null; if (was === n.sw) break; if (k === 5) { skipped++; return null; } }
    const s = { js: h.usedSize, emb: h.embedderHeapUsedSize || 0, ...n, ab: Math.max(0, (h.backingStorageSize || 0) - n.sw) };
    s.est = s.js + s.emb + s.ab + s.gpu + s.cv + s.bm; return s; };
  // (the renderer's private memory, every 100ms from here: nothing the page does can hold it up)
  let rpids = [], priv = 0, pidAt = 0, line = []; const refresh = async () => { const P = await pids(); rpids = P.renderer || []; pidAt = Date.now(); };
  const poll = setInterval(() => { if (Date.now() - pidAt > 3000) { pidAt = Date.now(); refresh().catch(() => clearInterval(poll)); } let now = 0; for (const id of rpids) now = Math.max(now, procMem(id).anon); priv = Math.max(priv, now); if (line.length < 6000) line.push([Date.now(), now]); }, 100); poll.unref && poll.unref();
  await refresh().catch(() => {});
  const W = { peak: null, max: {}, steps: {} }; let on = false, loop = null;
  const fold = (s) => { if (!W.peak || s.est > W.peak.est) W.peak = s; for (const k of ['est', 'js', 'emb', 'ab', 'gpu', 'cv', 'bm', 'au', 'dom', 'cvMax']) W.max[k] = Math.max(W.max[k] || 0, s[k] || 0);
    const t = W.steps[s.step] || (W.steps[s.step] = {}); for (const k of ['est', 'ab', 'cv', 'gpu', 'js']) t[k] = Math.max(t[k] || 0, s[k] || 0); };
  await resetHwm();
  const m = {
    cdp, sample, proc, resetHwm, skipped: () => skipped,
    watch() { if (on) return; on = true; loop = (async () => { while (on) { try { const s = await sample(); if (s) fold(s); } catch (e) {} await sleep(120); } })(); },
    async stop() { on = false; await loop; },
    mark() { W.peak = null; W.max = {}; W.steps = {}; priv = 0; line = []; return resetHwm(); },
    async window() { const pr = await proc(), at = await p.evaluate(() => window.__mm.stepsAt).catch(() => null) || [];      // (steps[k].tab: the tab's private memory while it was at that step)
      for (const [t, v] of line) { let k = ''; for (const [a, n] of at) if (a <= t) k = n; else break; const o = W.steps[k] || (W.steps[k] = {}); o.tab = Math.max(o.tab || 0, v); }
      return { peak: W.peak, max: { ...W.max }, steps: JSON.parse(JSON.stringify(W.steps)), tab: priv, tabAll: pr.renderer.hwm, gpuProc: pr.gpu.hwm }; },
    close() { clearInterval(poll); },
    async settled() {
      for (let k = 0; k < 2; k++) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await sleep(400); }
      const s = await sample().catch(() => null), d = await cdp.send('Memory.getDOMCounters').catch(() => ({})), pr = await proc();
      return s && { ...s, nodes: d.nodes, listeners: d.jsEventListeners, docs: d.documents, rss: pr.renderer.rss, anon: pr.renderer.anon, gpuRss: pr.gpu.rss }; },
    async churnStart() { await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65536, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }).catch(() => {}); },
    async churnStop() { const r = await cdp.send('HeapProfiler.stopSampling').catch(() => null); if (!r) return { bytes: 0, top: '' }; let n = 0; const top = {};
      const walk = (x) => { n += x.selfSize; const k = (x.callFrame.functionName || '(anon)') + ' ' + x.callFrame.url.split('/').pop().split('?')[0] + ':' + (x.callFrame.lineNumber + 1); top[k] = (top[k] || 0) + x.selfSize; x.children.forEach(walk); }; walk(r.profile.head);
      return { bytes: n, top: Object.entries(top).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${(v / 1e9).toFixed(1)}GB`).join(', ') }; },
  };
  return m;
}
// what a peak was made of, short: "612MB @loading: place (js 180, dom 20, arrays 120, gpu 290, canvas 101/300, pics 13, sound 2)"
export const parts = (s) => s ? `${MB(s.est)}MB @${s.step || '?'} (js ${MB(s.js)}, dom ${MB(s.emb)}, arrays ${MB(s.ab)}, gpu ${MB(s.gpu)}, canvas ${MB(s.cv)}/${s.cvN}, pics ${MB(s.bm)}, sound ${MB(s.au)})` : 'no samples';
// the page's real problems: page errors and crash reports (not 'start', not a 'hang' a slow test machine makes)
export const problems = (p, from = { e: 0, c: 0 }) => [...new Set(p.errors.slice(from.e))].slice(0, 3).concat(p.crashes.slice(from.c).filter(c => !['start', 'hang'].includes(c.k)).slice(0, 3).map(c => `crash report ${c.k}: ${c.m} @${c.s}`));
export const mark = (p) => ({ e: p.errors.length, c: p.crashes.length });
// the budget checks on one window; returns failures
export function overBudget(label, w, extra = {}) {
  const f = [], pk = w.peak;
  if (!pk) return [`${label}: the meter got no samples`];
  const total = extra.total || BUDGET.total;
  if (pk.est > total) f.push(`${label}: memory peak ${parts(pk)} is over the iPhone budget ${MB(total)}MB`);
  if (w.tab > BUDGET.tab) f.push(`${label}: the tab's private memory peaked at ${MiB(w.tab)}MB, over Safari's ${MiB(BUDGET.tab)}MB soft limit`);
  if (w.max.cv > BUDGET.canvas) f.push(`${label}: 2D canvases held ${MB(w.max.cv)}MB, over the ${MB(BUDGET.canvas)}MB canvas budget (Safari gives null for a new canvas past its limit)`);
  if (w.max.cvMax > BUDGET.canvasArea) f.push(`${label}: a canvas of ${w.max.cvMax} pixels, over Safari's ${BUDGET.canvasArea} (refused on iOS)`);
  if (extra.churn && extra.churn.bytes > BUDGET.churn) f.push(`${label}: loading made ${(extra.churn.bytes / 1e9).toFixed(1)}GB of throwaway memory, over ${(BUDGET.churn / 1e9).toFixed(0)}GB (most: ${extra.churn.top})`);
  return f;
}
// title -> SOLO -> place -> game (its variant) -> LET'S EAT, as a player taps through
const CARD = { roam0: 'roam', runpub1: 'runpub', runpub3: 'runpub', bulkoff: 'eatoff', bulkoff2: 'eatoff' };
export async function soloMenus(p, place, mode) {
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => document.querySelector('.playbtn').click()); await sleep(500);
  await ev(() => document.querySelector('#pick-solo').click()); await sleep(500);
  await ev((pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(600);
  const card = CARD[mode] || mode;
  for (let k = 0; k < 4 && !(await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); return f && f.classList.contains('sel'); }, card)); k++) { await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); f && f.click(); }, card); await sleep(300); }
  await ev((m) => { const v = document.querySelector(`#mode-grid .mp-step [data-v="${m}"]`); if (v) v.click(); }, mode); await sleep(300);
  await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
  await ev(() => document.getElementById('go').click());
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 });
  await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
  await ev(() => { const b = document.getElementById('play-flat'); if (b) b.click(); }); await sleep(1500);
}
// a 12-player room: you host, 11 fake players (js/fakeplayers.js) through the local room server
export async function testRoom(b, host, n = 11, before = null) {
  const p = await phonePage(b); if (before) await before(p); await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
  await p.goto(`http://game.local/index.html?devmp=${n}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
  const ok = await p.waitForFunction((k) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === k && [...m.net.players.values()].every(q => q.ready && q.char); }, n, { timeout: 150000, polling: 500 }).then(() => true, () => false);
  if (!ok) throw new Error('the test room never filled with ' + n + ' ready fake players: ' + await p.evaluate(() => { const m = window.ronnieMP; return m && m.net ? m.net.status + ' ' + m.net.players.size : 'no room'; }));
  return p;
}
// the host changes game through the READY card (the fake players tap I'M READY), and gets the round going
export async function roomGame(p, mode) {
  await p.evaluate((m) => window.__rc.begin(m), mode);
  const ready = await p.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 40000, polling: 300 }).then(() => true, () => false);
  if (ready) await p.evaluate(() => document.querySelector('#rc-card .rc-go').click()); else await p.evaluate((m) => RS.newGame(m), mode);
  await p.waitForFunction((m) => window.RS && RS.director.fullMode === m && RS.director.running !== false, mode, { timeout: 120000, polling: 400 });
  await sleep(1500);
  await p.evaluate(() => { const D = RS.director; try { if (D.prophunt && D.prophunt.doStart) D.prophunt.doStart(); if (D.imposter && D.imposter.hostDeal) D.imposter.hostDeal(); } catch (e) { console.warn('round start', e); } });
  return ready;
}
export { startGame, sleep };
