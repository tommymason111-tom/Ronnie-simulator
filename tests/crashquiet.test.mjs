// OUR OWN TESTS NEVER REPORT TO THE REAL CRASH SERVER, AND EVERY PLAYER DOES (js/crash.js, "OURS OR A PLAYER'S?"; 2026-12-22: thousands of our slow machines' "hangs" had buried the players' reports,
// two in three of them from Firefox). crash.js itself, run with a pretend page at each address: where do its reports go? No browser, so nothing here can send anything. The way round it can't come
// back by: nothing else in the game or the tools may send to the real /crash.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { ROOT, checker } from './lib/game.mjs';

const LIVE = 'https://ronnie-mp12.ronnie-sim.workers.dev/crash', SRC = readFileSync(join(ROOT, 'js/crash.js'), 'utf8');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';

// (every kind of report there is: an error, a failed promise, a caught one, a note, lost graphics, a freeze, the last session killed, and the "start" that counts sessions)
function reports(url, { webdriver, ua = LINUX, beacon = true } = {}) {
  const u = new URL(url), to = [], on = {}, timers = [], beats = [], add = (k, f) => { (on[k] = on[k] || []).push(f); }; let now = 1e12;
  const store = { rs_run: JSON.stringify({ v: '1', t0: now - 60000, last: now - 5000, p: 'pub', md: 'roam', bg: false, st: 'playing' }) }, put = (a, body) => { to.push([String(a), JSON.parse(body).k, body]); return true; };
  const w = { URLSearchParams, URL, WeakSet, JSON, Math, String, Error, location: u, console: { error() {}, warn() {} }, Date: class extends Date { static now() { return now; } }, GAME_BUILD: '1', addEventListener: add, performance: {},
    navigator: { userAgent: ua, webdriver, maxTouchPoints: 0, sendBeacon: beacon ? put : undefined }, fetch: (a, o) => { put(a, o.body); return Promise.resolve(); }, setTimeout: (f) => { timers.push(f); }, setInterval: (f) => { beats.push(f); },
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, document: { visibilityState: 'visible', hidden: false, body: { classList: { contains: () => true } }, addEventListener: add } };
  w.window = w; vm.runInContext(SRC, vm.createContext(w)); const fire = (k, e) => (on[k] || []).forEach(f => f(e));
  fire('error', { error: new Error('an error'), target: w }); fire('unhandledrejection', { reason: new Error('a promise') }); w.__crash('frame', new Error('a frame')); w.__crashNote('a note'); fire('webglcontextlost', { target: { width: 1, height: 1 } });
  fire('error', { message: 'ResizeObserver loop completed with undelivered notifications.', target: w }); fire('error', { message: 'something real', filename: 'x.js', lineno: 3, target: w });
  for (const ms of [1000, 20000, 30000]) { now += ms; beats.forEach(f => f()); } timers.forEach(f => f());
  return { to: [...new Set(to.map(t => t[0]))], kinds: [...new Set(to.map(t => t[1]))].sort().join(), said: to.map(t => t[2]).join('\n') };
}

export default async function () {
  const C = checker('crashquiet'), KINDS = 'caught,context,error,frame,hang,killed,promise,start';
  const is = (what, url, o, want) => { for (const beacon of [true, false]) { const r = reports(url, { ...o, beacon }); C.ok(r.kinds === KINDS, `${what}: not every kind of report was tried or sent (${r.kinds})`); C.ok(r.to.length === 1 && want(r.to[0]), `${what} (${beacon ? 'sendBeacon' : 'fetch'}): its reports go to ${r.to.join(' and ')}`); } };
  const live = (a) => a === LIVE, quiet = (a) => !/ronnie|workers\.dev/.test(a) && /\.invalid\/crash$/.test(a);      // (…/crash: what newPage's route looks for, so the tests that count crashes still get them)
  // players: the real site, and any other address on the internet it's ever played from
  for (const site of ['https://tommymason111-tom.github.io/ronnie-simulator/', 'https://someone-else.github.io/ronnie/index.html?join=ABCD', 'https://ronniesimulator.com/', 'https://play.example.co.uk/game/', 'https://localhost.example.com/', 'https://10.example.com/']) for (const o of [{ ua: IPHONE }, { ua: IPHONE, webdriver: false }, { webdriver: false }]) is(`a player at ${site} (${o.ua ? 'an iPhone' : 'Linux'}, webdriver ${o.webdriver})`, site, o, live);
  // ours: not on the internet, whatever the browser says it is; and a program driving the browser, on the real site too
  for (const at of ['http://game.local/index.html?go=1', 'https://game.local/', 'http://localhost:8080/', 'http://127.0.0.1:3000/index.html', 'http://0.0.0.0:8000/', 'http://[::1]:8000/', 'http://192.168.1.20:8000/', 'http://10.0.0.4/', 'http://172.17.0.2:8000/', 'http://rs.test/', 'file:///home/me/ronnie/index.html']) for (const o of [{}, { ua: IPHONE, webdriver: false }]) is(`a page of ours at ${at}`, at, o, quiet);
  for (const ua of [LINUX, IPHONE]) is('a test on the real site', 'https://tommymason111-tom.github.io/ronnie-simulator/', { ua, webdriver: true }, quiet);
  // ?crash= is obeyed everywhere
  for (const [at, o] of [['http://game.local/index.html', { webdriver: true }], ['https://tommymason111-tom.github.io/ronnie-simulator/', {}]]) is(`?crash= at ${at}`, `${at}?crash=${encodeURIComponent('http://crash.local/crash')}`, o, (a) => a === 'http://crash.local/crash');
  // the browser's own note that something was resized twice in a frame isn't a crash; an error with nothing but its message still is
  { const r = reports('https://tommymason111-tom.github.io/ronnie-simulator/'); C.ok(!/ResizeObserver/.test(r.said), 'a browser\'s ResizeObserver note was sent as a crash'); C.ok(/something real/.test(r.said), 'an error with only a message wasn\'t sent'); }
  // and nobody else sends there
  const files = ['js', 'tools', 'tests'].flatMap(d => readdirSync(join(ROOT, d), { recursive: true }).map(f => join(d, String(f)))).filter(f => /\.(m?js|py|html)$/.test(f) && !/node_modules/.test(f) && !/js\/crash\.js$|crashquiet\.test\.mjs$/.test(f)).concat('index.html');
  C.ok(files.length > 200, `only ${files.length} files looked through`); for (const f of files) C.ok(!/workers\.dev\/crash(?!es)/.test(readFileSync(join(ROOT, f), 'utf8')), `${f} has the real /crash address in it: only js/crash.js may`);
  return C.fails;
}
