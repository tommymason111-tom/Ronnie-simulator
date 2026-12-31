// SOMETHING YOU TURN WITH A FINGER AND ZOOM INTO WITH TWO (the owner, 2026-12-28: the cars in their garage, js/garage3d.js, and the guns in
// the locker, js/camopage.js). Only the fingers and the sums, no three.js in it, and it works on any element at any size: a page can be redrawn round it.
//   const T = turner(el, { yaw, pitch, lo, hi, far, near, turn, tilt })
//       yaw, pitch   how it stands to begin with, radians. lo, hi: how far it tilts. far, near: the smallest and biggest it goes (1: as it's framed)
//       box          what it's drawn in, if that's not the whole of el
//       turn, tilt   radians a CSS pixel dragged
//   T.step(dt)       every frame. true while it's moving or being held
//   T.yaw T.pitch T.k T.x T.y      how it's stood; how big; and where the middle's gone, CSS pixels. T.vel: how fast it's turning. T.held: fingers on it. T.idle: seconds since
//   T.view(cam, W, H, up)          puts the zoom on a three.js camera made for a window W by H (up: the middle of the picture this far below the middle of the window)
//   T.home(now)      back as it was, gently, or at once. T.homeAt(yaw): somewhere else to come back to
//   T.off()          let go of the element
// One finger (or the mouse) turns and tilts it and it carries on a little. Two pinch, towards where they are, and slide it about. A double tap puts it back. The wheel zooms where the pointer is.
// THE PAGE NEVER ZOOMS, SCROLLS OR GOES BACK MEANWHILE: touch-action: none, and Safari's own gesture events stopped on it, and on the whole page while it's held (the second finger can land off it).
// The zoom is the picture's, not the camera's place: what's between your fingers stays exactly between them, nothing's ever gone through, and it's drawn again at every size, so it's as sharp close to
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), { exp, hypot, pow, max, min, abs, PI } = Math;
export function turner(el, o = {}) {
  const box = o.box || el;
  const { lo = -0.2, hi = 0.6, far = 0.7, near = 4, turn = 0.011, tilt = 0.007 } = o; let hy = o.yaw || 0; const hp = o.pitch || 0, F = new Map(), un = [];
  let d = null, p = null, tap = null, vy = 0, vp = 0, goal = null, W = 1, H = 1, back = null, nf = 9;
  const T = { yaw: hy, pitch: hp, k: 1, x: 0, y: 0, vel: 0, idle: 0, get held() { return F.size > 0; }, get still() { return !F.size && !goal && !back && !vy && !vp && T.pitch >= lo && T.pitch <= hi; } };
  const on = (e, n, f, opt) => { e.addEventListener(n, f, opt); un.push(() => e.removeEventListener(n, f, opt)); }, stop = (e) => { if (e.cancelable) e.preventDefault(); }, hard = { passive: false };
  // where on the element, from its middle, in its own CSS pixels (a page that's been scaled up to fit a tablet has bigger ones)
  const at = (e) => { const r = box.getBoundingClientRect(), q = r.width / (box.clientWidth || r.width || 1) || 1; W = box.clientWidth || 1; H = box.clientHeight || 1; return { x: (e.clientX - r.left) / q - W / 2, y: (e.clientY - r.top) / q - H / 2, q }; };
  const edge = (k, n) => max(0, k - 1) * n / 2, soft = (v, a, b) => (v < a ? a * pow(v / a, 0.35) : v > b ? b * pow(v / b, 0.35) : v), give = (v, m) => (abs(v) <= m ? v : Math.sign(v) * (m + (abs(v) - m) * 0.35));
  // (it's been held still, so there's no throw in it. By the touches' own times, asked as it's let go: a busy phone hands them over a tenth of a second late, and by the clock every drag had stopped)
  const stopped = (t) => t - (d ? d.t : 0) > 90;
  // this big, with what was at (u, v) now at (x, y): held in a little loosely by fingers, and put right as they go
  const put = (k, x, y, u, v) => { T.k = k; T.x = x - k * u; T.y = y - k * v; }, tidy = (x = 0, y = 0) => { const k = clamp(T.k, far, near), u = (x - T.x) / T.k, v = (y - T.y) / T.k; return { k, x: clamp(x - k * u, -edge(k, W), edge(k, W)), y: clamp(y - k * v, -edge(k, H), edge(k, H)) }; };
  const one = (t) => { const [f] = F.values(); d = f ? { t } : null; vy = vp = 0; }, two = () => { const [a, b] = F.values(), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; goal = null; vy = vp = 0; p = { x, y, d: max(24, hypot(a.x - b.x, a.y - b.y)), k: T.k, u: (x - T.x) / T.k, v: (y - T.y) / T.k }; };
  on(el, 'pointerdown', (e) => { if (F.size > 1 || (!F.size && e.target.closest && e.target.closest('button, a, input'))) return; if (e.pointerType === 'mouse' && e.button) return; const q = at(e); F.set(e.pointerId, q); try { el.setPointerCapture(e.pointerId); } catch (er) {} T.idle = 0; back = null;
    if (F.size === 1) { one(e.timeStamp); tap = { x: q.x, y: q.y, t: e.timeStamp, far: 0, was: tap && tap.up ? { x: tap.x, y: tap.y, up: tap.up } : null }; } else { tap = null; two(); } });
  on(el, 'pointermove', (e) => { const f = F.get(e.pointerId); if (!f) return; const q = at(e), dx = q.x - f.x, dy = q.y - f.y; f.x = q.x; f.y = q.y; T.idle = 0;
    if (F.size === 2 && p) { const [a, b] = F.values(), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; put(soft(p.k * max(24, hypot(a.x - b.x, a.y - b.y)) / p.d, far, near), x, y, p.u, p.v); p.x = x; p.y = y; T.x = give(T.x, edge(T.k, W)); T.y = give(T.y, edge(T.k, H)); }
    else if (d) { if (tap) { tap.far = max(tap.far, hypot(q.x - tap.x, q.y - tap.y)); if (tap.far < 5 && F.size === 1 && !tap.off) return; if (!tap.off) { tap.off = 1; d.t = e.timeStamp; return; } }      // (a finger's never quite still: it's a tap till it's gone this far, and then it's turned from here, not from there)
      const s = 1 / max(1, pow(T.k, 0.75)), t = e.timeStamp, dt = max(4, t - d.t) / 1000, a = dx * turn * s, b = dy * tilt * s, m = 1 - exp(-dt * 30); T.yaw += a; T.pitch = clamp(T.pitch + b, lo - 0.05, hi + 0.05); vy += (a / dt - vy) * m; vp += (b / dt - vp) * m; d.t = t; nf = 0; } });
  const up = (e) => { if (!F.delete(e.pointerId)) return; T.idle = 0; if (p) { goal = tidy(p.x, p.y); p = null; one(e.timeStamp); return; } if (F.size) return; if (stopped(e.timeStamp)) vy = vp = 0; vy = clamp(vy, -9, 9); vp = clamp(vp, -3, 3); d = null; goal = goal || tidy();
    if (!tap) return; const was = tap.was; if (e.type !== 'pointerup' || tap.far > 12 || e.timeStamp - tap.t > 350) { tap = null; return; } vy = vp = 0; if (was && tap.t - was.up < 380 && hypot(tap.x - was.x, tap.y - was.y) < 44) { tap = null; T.home(); } else tap.up = e.timeStamp; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, n, up);
  on(el, 'wheel', (e) => { stop(e); if (F.size) return; const q = at(e), n = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1), g = goal || T, k = clamp(g.k * exp(-n * (e.ctrlKey ? 0.011 : 0.0016)), far, near), u = (q.x - g.x) / g.k, v = (q.y - g.y) / g.k; back = null; T.idle = 0; goal = { k, x: clamp(q.x - k * u, -edge(k, W), edge(k, W)), y: clamp(q.y - k * v, -edge(k, H), edge(k, H)) }; }, hard);
  // (Safari's own: a pinch it would zoom the page with, and a double tap)
  for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'touchmove', 'dragstart']) on(el, n, stop, hard);
  for (const n of ['gesturestart', 'gesturechange', 'touchmove']) on(document, n, (e) => { if (F.size) stop(e); }, { passive: false, capture: true });
  const was = el.style.touchAction; el.style.touchAction = 'none'; el.style.setProperty('-webkit-user-select', 'none');
  T.home = (now) => { vy = vp = 0; const y = hy + Math.round((T.yaw - hy) / (2 * PI)) * 2 * PI; if (now) { T.yaw = hy; T.pitch = hp; T.k = 1; T.x = T.y = 0; goal = back = null; F.clear(); d = p = tap = null; } else { goal = { k: 1, x: 0, y: 0 }; back = { y, p: hp }; } };
  T.homeAt = (y) => { hy = y; };
  // (all of it by the time that's gone, however few pictures that was: at four a second it lands where it does at sixty, and as soon)
  const slid = (v, k, dt) => v * (1 - exp(-dt * k)) / k;
  T.step = (dt) => { dt = min(1, max(0, dt)); T.idle = F.size ? 0 : T.idle + dt; nf++; const e = 1 - exp(-dt * 13); let mv = F.size > 0;
    if (goal && F.size < 2) { T.k += (goal.k - T.k) * e; T.x += (goal.x - T.x) * e; T.y += (goal.y - T.y) * e; mv = true; if (abs(goal.k - T.k) < 0.0008 && abs(goal.x - T.x) + abs(goal.y - T.y) < 0.1) { T.k = goal.k; T.x = goal.x; T.y = goal.y; goal = null; } }
    if (back) { T.yaw += (back.y - T.yaw) * e; T.pitch += (back.p - T.pitch) * e; mv = true; if (abs(back.y - T.yaw) + abs(back.p - T.pitch) < 0.001) { T.yaw = hy; T.pitch = hp; back = null; } }
    else if (!F.size && (vy || vp)) { T.yaw += slid(vy, 2.8, dt); T.pitch = clamp(T.pitch + slid(vp, 5, dt), lo - 0.05, hi + 0.05); vy *= exp(-dt * 2.8); vp *= exp(-dt * 5); if (abs(vy) < 0.02) vy = 0; if (abs(vp) < 0.02) vp = 0; mv = true; }
    if (T.pitch < lo || T.pitch > hi) { const q = clamp(T.pitch, lo, hi); T.pitch = abs(q - T.pitch) < 0.0005 ? q : T.pitch + (q - T.pitch) * e; vp = 0; mv = true; } T.vel = F.size && nf > 8 ? 0 : vy; return mv; };
  T.view = (cam, w, h, u = 0) => { cam.setViewOffset(w * T.k, h * T.k, (T.k - 1) * w / 2 - T.x, (T.k - 1) * h / 2 - T.y - T.k * u, w, h); };
  T.off = () => { for (const f of un) f(); un.length = 0; F.clear(); el.style.touchAction = was; };
  return T;
}
