// Shared test helpers: a browser that runs the game from this repo (three.js and cannon-es from tests/node_modules
// instead of the CDN), crash reports caught locally, and quick ways into a place and mode.
import { chromium, firefox, webkit } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), NM = path.resolve(HERE, '../node_modules');
export { ROOT };
export const TYPES = { '.js': 'application/javascript', '.mjs': 'application/javascript', '.html': 'text/html', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.css': 'text/css', '.svg': 'image/svg+xml' };
// BROWSER=firefox or webkit (Safari's engine, as on every iPhone) runs the same tests in those instead of Chromium
export const BROWSER = process.env.BROWSER || 'chromium';
export async function launch({ args = [] } = {}) {
  if (process.env.AUTOPLAY) args = [...args, '--autoplay-policy=no-user-gesture-required'];      // (AUTOPLAY=1: sound without a tap first, as Safari's engine has it here)
  if (BROWSER === 'firefox') return firefox.launch({ headless: !process.env.HEADED, firefoxUserPrefs: { 'webgl.force-enabled': true, 'media.autoplay.default': 0 } });      // (headless Firefox has no WebGL on Linux: run it on a virtual screen, HEADED=1 under xvfb-run)
  if (BROWSER === 'webkit') return warmWebKit(await webkit.launch());
  // (and no way out of this machine for the browser itself: newPage's own blocking lives in this process, so a run cut off part-way
  // could leave a browser going with nothing between it and the real server. Its proxy is an address nothing answers at; localhost doesn't use it)
  return chromium.launch({ args: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=localhost;127.0.0.1', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--disable-features=BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,LocalNetworkAccessChecks', '--no-proxy-server', ...args] });
}
// (WebKit, as Playwright runs it on Linux, on a fresh machine: its compositor thread crashed (a null pointer inside
// libWPEWebKit, the kernel log's segfault) on the first page or two it loaded, whatever they were, the pub or the
// bedroom: 7 GitHub machines out of 7, and never on a later page (2026-12-14). The engine's fault, not the game's. Two
// pages of the game first, crashed or not, so the tests' own pages start on a WebKit that's past it. NOWARM=1 skips it)
async function warmWebKit(b) {
  if (process.env.NOWARM) return b;
  const t0 = Date.now(); let crashed = 0;
  for (let i = 0; i < 2; i++) {
    const p = await newPage(b, { width: 640, height: 400 }); let gone = false; p.on('crash', () => { gone = true; crashed++; });
    await p.goto('http://game.local/index.html?go=1&place=bedroom&mode=roam', { timeout: 90000 }).catch(() => {});
    if (!gone) await p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 90000 }).catch(() => {});
    await p.context().close().catch(() => {});
  }
  console.log(`  (WebKit warmed up on two pages of the game first, ${crashed} of them crashed, ${Math.round((Date.now() - t0) / 1000)}s)`);
  return b;
}
// VR is PAUSED (js/config.js VR_ENABLED, owner 2026-12-03): the headset-only tests (vr, vrroom) skip with a note, unless
// VR=1, which runs them with the rs_vr dev toggle on. A page made with { xr: true } (the emulated Quest) always has the toggle on.
export const VR_ON = process.env.VR === '1' || /export const VR_ENABLED = true/.test(fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8'));
export function vrSkip(name) { if (VR_ON) return false; console.log(`skip ${name}: VR disabled (config VR_ENABLED is false; VR=1 runs it with the rs_vr dev toggle)`); return true; }
// a page on http://game.local/ serving the repo; every crash report the game sends lands in page.crashes (and its __crashNotes in page.notes)
export async function newPage(browser, { width = 900, height = 560, mobile = false, xr = false, warm = false, dsf = 1, video = null, uname = false, oldmenu = false, late = false, opening = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: dsf, ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}) });
  const page = await ctx.newPage(); page.errors = []; page.crashes = []; page.notes = [];
  await ctx.routeWebSocket(/workers\.dev/, ws => ws.close());      // (nor its room server: a test's game always uses the local one)
  // (a room's games normally open with a WARM-UP until the host presses START: the tests of the modes themselves skip
  // it, so they start straight into the mode as before; warmup.test.mjs tests the warm-up, with { warm: true })
  if (!warm) await page.addInitScript(() => { try { sessionStorage.setItem('rs_nowarm', '1'); } catch (e) {} });
  if (!opening) await page.addInitScript(() => { try { sessionStorage.setItem('rs_fvopen', '0'); } catch (e) {} });      // (KICK ABOUT's opening, js/fives/opening.js: the match's own tests go straight to the kick-off; fivesopening.test.mjs has it, with { opening: true })
  if (!late) await page.addInitScript(() => { window.__castNow = true; });      // (late: true = the squad comes in as it does for a player, whoever's in the first picture and then the rest, js/latecomers.js. Every other test wants them all there from the off)
  // (BUSY_MS=250: a machine as slow at drawing as GitHub's, on this one: from when BUSY_AT's on the page (.dd, DYLAN'S DINGERS) every picture keeps the page itself busy that long, so taps are heard late and nothing's on time)
  if (process.env.BUSY_MS) await page.addInitScript(([ms, at]) => { const q = window.requestAnimationFrame.bind(window); (function f() { if (document.querySelector(at)) { const t = performance.now(); while (performance.now() - t < ms); } q(f); })(); }, [+process.env.BUSY_MS, process.env.BUSY_AT || '.dd']);
  // (NEWBODY=0 or 1: which bodies, for every test. Till 2 January 2027 only two of them read it, and the others were said to have passed on bodies they'd never had)
  if (process.env.NEWBODY === '0' || process.env.NEWBODY === '1') await page.addInitScript((v) => { try { sessionStorage.setItem('rs_newbody', v); } catch (e) {} }, process.env.NEWBODY);
  if (process.env.RS_SS) await page.addInitScript((kv) => { try { for (const p of kv.split(',')) { const [k, v] = p.split('='); sessionStorage.setItem(k, v); } } catch (e) {} }, process.env.RS_SS);      // (RS_SS=rs_x=0,rs_y=1: switches for A/B runs)
  // (RS_SEED=7: the page's Math.random from a seed, so two runs draw the same squad, spawns and spread: what still differs between them is real time, a file arriving sooner or later)
  if (process.env.RS_SEED) await page.addInitScript((seed) => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, +process.env.RS_SEED);
  // (js/astc.js's blocks in a hurry: one line through the colours for every block, a sixth of the work for a graphics chip that's a program. Not as pretty, exactly the same size: astc.test.mjs has the real ones.
  // And everybody's, however long they take. SQUEEZE_MS=0.01: nobody's people's pictures, for a before-and-after)
  await page.addInitScript((ms) => { window.__squeezeQuick = 1; window.__squeezeMs = ms; }, +process.env.SQUEEZE_MS || 60000);
  if (process.env.NOASTC) await page.addInitScript(() => { window.__noAstc = true; });      // (NOASTC=1: sign sheets held as they were before js/astc.js, for a before-and-after)
  // (and the username prompt, js/friends.js: friends.test.mjs has it, with { uname: true })
  if (oldmenu) await page.addInitScript(() => { try { sessionStorage.setItem('rs_oldmenu', '1'); } catch (e) {} });      // (the menu pages from before the new home screen and lobby, js/lobbyui.js: still in the page, for the tests of their own layout)
  if (!uname) await page.addInitScript(() => { try { sessionStorage.setItem('rs_nouname', '1'); } catch (e) {} });
  if (xr || process.env.VR === '1') await page.addInitScript(() => { try { sessionStorage.setItem('rs_vr', '1'); } catch (e) {} });      // (VR's dev toggle: VR is paused)
  // (a load that didn't finish is the browser's to report, not a page error: the game catches each. Chromium says "Failed to
  // load resource"; Firefox "Cross-Origin Request Blocked ... (Reason: CORS request did not succeed)" for a request aborted
  // here (the real server, below: nothing came back, so no CORS headers either); WebKit "Fetch API cannot load <url> due to
  // access control checks." for one aborted here, or one of the game's own files stopped by the page going to another
  // (WebKit stops a page's loads as the next page starts: the game's reload after the 3D context came back, held up by
  // tests/places). Playwright hands WebKit's on as a page error, split at the first colon: put back together here. A picture being read out of memory as the page goes (blob:http://...) is one too)
  page.aborted = new Set();
  const unfinished = (t) => { const m = /at (\S+)\. \(Reason: CORS request did not succeed\)|(?:Fetch API|XMLHttpRequest) cannot load (\S+) due to access control checks\./.exec(t), u = m && (m[1] || m[2]);
    return !!u && (page.aborted.has(u) || (!!m[2] && /^(blob:)?http:\/\/(game\.local|localhost:\d+)\//.test(u))); };
  page.on('pageerror', e => { if (!(e.name && unfinished(e.name + (/ blob$/.test(e.name) ? ':h' : ':/') + e.message))) page.errors.push('pageerror: ' + e.message + (String(e.stack || '').split('\n').slice(1, 5).map(l => (l.match(/[\w.]+\.js[^)]*/) || [''])[0].replace(/\?v=[^:]*/, '')).filter(Boolean).map(l => ' < ' + l).join(''))); });
  // (and three.js's own word for the same, a picture in memory it couldn't read: only one said in the ten seconds before WebKit's page went. With no new page after it, it's a real one)
  let gone = 0; page.on('framenavigated', f => { if (f === page.mainFrame() && process.env.BROWSER === 'webkit') { gone = Date.now(); for (let i = page.errors.length; i--;) if (page.errors[i].at && gone - page.errors[i].at < 10000) page.errors.splice(i, 1); } });
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket connection|Navigated away from page/.test(t) && !unfinished(t)) { const mem = /^THREE\.GLTFLoader: Couldn't load texture blob:/.test(t); if (!mem || Date.now() - gone > 2000) page.errors.push(mem ? Object.assign(new String('console: ' + t.slice(0, 300)), { at: Date.now() }) : 'console: ' + t.slice(0, 300)); } });
  await page.route('**/*', async (r) => {
    const u = r.request().url(); let f = null;
    if (u.startsWith('blob:') || u.startsWith('data:')) return r.fallback();
    if (/^http:\/\/localhost:\d+\//.test(u)) return r.continue();      // (the room server run locally: its leaderboards)      // (WebKit sends the page's own in-memory pictures through here too: let them be)
    if (u.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/')) f = path.join(NM, 'three', u.split('three@0.170.0/')[1].split('?')[0]);
    else if (u.startsWith('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/')) f = path.join(NM, 'cannon-es/dist/cannon-es.js');
    else if (/\/crash$/.test(u.split('?')[0]) && r.request().method() === 'POST') { try { const c = JSON.parse(r.request().postData() || '{}'); (/^sound fell behind/.test(c.m) ? page.notes : page.crashes).push(c); } catch (e) {}      // (the sound's clock behind: __crashNote, not a crash, and true of a busy test machine)
      return r.fulfill({ body: 'ok' }); }
    else if (u.startsWith('http://game.local/')) f = path.join(ROOT, decodeURIComponent(u.slice(18).split('?')[0].split('#')[0]) || 'index.html');
    else if (/workers\.dev/.test(u)) { page.aborted.add(u); return r.abort(); }      // (tests never touch the real server)
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) {
      let body = fs.readFileSync(f);
      if (xr && f.endsWith('index.html')) body = Buffer.from(String(body).replace("const [{ startHero }", 'const { XRDevice, metaQuest3 } = await import("/__iwer.js"); { const d = new XRDevice(metaQuest3); d.installRuntime(); window.xrd = d; } const [{ startHero }'));
      return r.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
    }
    if (xr && u === 'http://game.local/__iwer.js') return r.fulfill({ body: fs.readFileSync(path.join(NM, 'iwer/build/iwer.module.js')), contentType: 'application/javascript' });
    page.aborted.add(u); return r.abort();
  });
  return page;
}
// straight into a place and mode, playing flat; resolves when the game is running
export async function startGame(page, { place = 'pub', mode = 'roam', dev = false, extra = '' } = {}) {
  if (dev) await page.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });      // (set before the page starts: loading it twice left the first load's half-done requests failing, in WebKit)
  await page.goto(`http://game.local/index.html?go=1&place=${place}&mode=${mode}${extra}`, { timeout: 180000 });      // (the 30s default timed out under load: the game is judged by 'ready' below)
  try { await page.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 300000 }); }      // (GitHub's slowest machines take up to 230 s to build the pub)
  catch (e) { const st = await page.evaluate(() => JSON.stringify({ url: location.href, rs: !!window.RS, ready: document.body.classList.contains('ready'), body: document.body.className, load: (document.querySelector('#loadscreen') || {}).className, lsText: ((document.querySelector('#loadscreen') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 160), screen: (document.querySelector('#start .screen.on') || {}).dataset })).catch(x => 'no page: ' + x.message);
    throw new Error(`game never got ready (${place}/${mode}): ${st} errors: ${page.errors.slice(0, 3).join(' | ')}`); }
  await page.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
  await page.evaluate(() => { const b = document.getElementById('play-flat'); if (b) b.click(); });
  await page.waitForTimeout(1500);
}
export const sleep = (t) => new Promise(r => setTimeout(r, t));
// another size, and the page has caught up with it: the window, the page inside it, its own resize, and two pictures drawn since. (A fixed wait wasn't enough on a slow machine: things were measured where the last size had left them)
export async function sized(p, w, h) {
  await p.setViewportSize({ width: w, height: h }); await p.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h && document.documentElement.clientWidth === w, [w, h], { timeout: 6000, polling: 30 }).catch(() => {});
  const two = () => p.evaluate(() => new Promise(r => { const t = setTimeout(r, 3000); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); })); await two(); await p.evaluate(() => { dispatchEvent(new Event('resize')); }); await two();
}
// little assertion helper: collects failures instead of stopping at the first
export function checker(name) { const fails = []; return { ok(cond, msg) { if (!cond) { fails.push(msg); if (process.env.SAY) console.log('   x ' + msg); } }, fails, name }; }      // (SAY=1: said as it happens, for a run that's cut off)

// SEARCH & DESTROY, EVERYBODY DRAWN: the bots' bodies come in behind the shop a piece at a time (snd.js bodyRest, real frames between), and till they're
// all on, a bot can't hurt you (blind) and has no body to ask about. The game stepped, real frames in between, and the shop's clock put back after. -> how many never came
export const everybodyDrawn = (page) => page.evaluate(async () => { const s = RS.director.snd, t0 = performance.now(), c0 = s.clock;
  const left = () => [...s.F.values()].filter(f => f.bot).filter(f => { const c = (s.avatar(f.id) || {}).c; return !(c && c.rag && c.rag.mesh); }).length;
  while (left() && performance.now() - t0 < 120000) { if (s.H) s.H.ends += 1 / 30; RS.sim(1 / 30); await new Promise(r => requestAnimationFrame(r)); }
  if (s.H && s.H.due != null) s.H.due += s.clock - c0; return left(); });
