// DYLAN TALKING (js/dingers/lines.js has the words): one speech bubble over his head, in the car's window, for js/salad/locker.js's pages. Whatever js/garage3d.js can do it's asked for (G()), and nothing's missed if it can't:
// headAt() where his head is, opening() the shutter's still going up, dylan(act) what he does as he says it.
//   into(box, o)       the window he's in, again each time a page is redrawn. o: { who: whose cars they are, G: () => the garage or null, alive: () => the page is still up, came: () => (the car's stopped, or it was skipped) }
//                      A new visit, or somebody new in it, and he says hello, once the car's stopped and not before; straight back in, he says so
//   say(kind, key)     something's been tapped. He answers it at once if it's been quiet; while they're tapping quickly he waits till they've stopped, and then it's the last one. One bubble, never a queue
//   out()              the page has gone
//   state()            for the tests
// Read in full: 0.35 s a word, 1.6 s at least, or as long as his voice takes over it. Left alone he says something of his own, less and less often.
// HIS VOICE (js/voices.js shopSay): the bubble comes up as the sound starts. No clip, or it isn't here in 0.4 s: just the bubble. The hello's is fetched while the car's driving in. It stops as the page goes, or the phone's locked
import { line } from './lines.js';
import { shopSay, shopGet, shopHush, shopLoud } from '../voices.js';
const now = () => performance.now(), LONG = (t) => Math.max(1600, t.split(/\s+/).length * 350), BACK = 40000, LATE = 9500;      // (the shutter's never shut that long: js/garage3d.js watch)
let el = null, box = null, o = null, raf = 0, who = '', met = '', left = -1e9, t0 = 0, here = false, coming = false, want = null, tapped = -1e9, till = 0, idle = 0, bored = 0, lost = 0, w = 0, h = 0, bw = 0, up = false, from = 0, words = 0, n = 0, was = '', px = 0, py = 0;
const G = () => (o && o.G && o.G()) || null;
function make() { el = document.createElement('div'); el.className = 'dgb'; el.hidden = true; el.innerHTML = '<b>DYLAN</b><p></p>'; }
const hush = () => { up = false; if (el) el.hidden = true; };
function speak(kind, q) {
  if (!q || !box) return; const my = ++n; idle = now() + 20000; shopSay(q.t, (secs) => { if (my !== n || !here || !box) return; const g = G(); if (g && g.dylan) g.dylan(q.act); el.lastChild.textContent = was = q.t; el.setAttribute('aria-live', kind === 'idle' ? 'off' : 'polite'); el.hidden = false; el.classList.remove('in'); w = h = 0; void el.offsetWidth; el.classList.add('in'); up = true; from = now(); words = q.t.split(/\s+/).length; till = from + Math.max(LONG(q.t), secs * 1000 + 250); idle = till + 9000 + Math.random() * 7000 + bored * 5000; place(); }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && here) { n++; want = null; shopHush(0.05); hush(); } });
// over his head and inside the window (its top's his name, 12 up from the rest), its tail to his mouth; no room over it, beside him, or else under his chin; not to be seen, the top right corner
const TOP = 14, CHIN = 46;
function place() {
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; if (!w || bw !== W) { bw = W; w = el.offsetWidth; h = el.offsetHeight; } const g = G(), at = g && g.headAt && g.headAt(), p = at && at[0] > 0 && at[0] < W && at[1] > 0 && at[1] < H ? at : null; let x = W - w - 10, y = TOP, c = 'none', t = 0;
  if (p) { const [a, b] = p, side = () => { y = Math.max(TOP, Math.min(H - h - 6, b - h * 0.2)); t = Math.max(12, Math.min(h - 14, b + 14 - y)); }; x = Math.max(8, Math.min(W - w - 8, a - w * 0.68)); y = b - h - 13; c = 'down'; t = Math.max(16, Math.min(w - 18, a - x));
    if (y < TOP) { if (a - w - 40 >= 6) { x = a - w - 40; c = 'side'; side(); } else if (a + w + 40 <= W - 6) { x = a + 40; c = 'left'; side(); } else if (b + CHIN + h <= H - 6) { y = b + CHIN; c = 'up'; } else { x = W - w - 10; y = TOP; c = 'none'; } } }
  if (el.dataset.tail !== c) el.dataset.tail = c; if (Math.abs(x - px) > 0.4 || Math.abs(y - py) > 0.4 || !el.style.transform) { px = x; py = y; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } if (t) el.style.setProperty('--t', Math.round(t) + 'px'); }
// his mouth goes with what he's saying: with the clip if there is one, or else about as long as the words would take
function mouth(g, t) { if (!g || !g.loud) return; const v = up ? shopLoud() : 0, s = Math.max(0, t - from) / 1000; g.loud(v !== null ? v : s < words * 0.27 ? 0.34 + 0.34 * Math.sin(s * 23) * Math.sin(s * 7.1 + 1) : 0); }
function tick() {
  raf = 0; const t = now(); if (!box) return; if (!box.isConnected || !box.offsetWidth) { if (!(o.alive && o.alive())) { lost = lost || t; if (t - lost > 160) { out(); return; } } } else lost = 0;
  if (document.hidden) { idle = Math.max(idle, t + 4000); raf = requestAnimationFrame(tick); return; }
  const g = G(), late = t - t0 > LATE; if (coming && (late || !(g && g.opening && g.opening()))) { coming = false; if (o.came) o.came(); if (want) want.at = Math.max(want.at, t + 350); }
  if (want && want.own && !late && g && ((g.opening && g.opening()) || (g.state && !g.state().up))) want.at = Math.max(want.at, t + 300);      // (hello: not till it's stopped, and he's there to say it)
  if (want && g && g.dylanHere && g.state && g.state().up && !g.dylanHere()) want.at = Math.max(want.at, t + 300);      // (he's still on his way, however long he takes: nothing's said by nobody)
  if (want && !coming && t >= want.at) { const q = want; want = null; if (!q.own) bored = 0; speak(q.kind, q.line || line(q.kind, q.key)); }
  else if (up && t > till) hush();
  else if (!up && !want && !coming && t > idle && !(g && g.dylanHere && g.state && g.state().up && !g.dylanHere())) { bored = Math.min(6, bored + 1); speak('idle', line('idle')); }
  mouth(g, t); if (up) place(); raf = requestAnimationFrame(tick); }
const hello = (kind, id, at) => { const key = kind === 'hello' ? id : '', l = line(kind, key); if (l) shopGet(l.t); return { kind, key, line: l, at, own: true }; };
export function into(b, q) {
  if (!el) make(); o = q; box = b; if (el.parentNode !== b) b.append(el); const t = now(); lost = 0;
  const g = G(); if (!here) { here = true; coming = !!(g && g.opening && g.opening()); t0 = t; met = who === q.who && t - left < BACK ? 'again' : 'hello'; want = hello(met, q.who, t + 600); bored = 0; hush(); idle = t + 20000; } else if (who !== q.who) { met = 'hello'; want = hello(met, q.who, t + 420); }
  who = q.who; w = 0; if (up) place(); if (!raf) raf = requestAnimationFrame(tick); return coming; }
export function say(kind, key = '') { if (!here) return; const t = now(), fast = t - tapped < 900; tapped = t; if (coming) return; idle = Math.max(idle, t + 12000); const l = fast ? null : line(kind, key); if (l) shopGet(l.t); want = { kind, key, line: l, at: t + (fast ? 480 : 70) }; }
export function out() { if (here) left = now(); here = coming = false; want = null; n++; shopHush(); hush(); const g = G(); if (g && g.loud) g.loud(0); if (el) el.remove(); cancelAnimationFrame(raf); raf = 0; box = o = null; }
export const opening = () => coming, state = () => ({ here, coming, up, n, t: up ? was : '', left: up ? Math.round(till - now()) : 0, wants: want ? want.kind + ':' + want.key : '' });
