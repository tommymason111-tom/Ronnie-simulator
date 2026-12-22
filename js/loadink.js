// THE LOADING SCREEN'S FOUR DRAWN PLACES (the Oysterfleet, Lewis's house, Lidl, La Grande Portion: approved by the owner
// 2026-12-22). LoadArt.start (js/loadart.js) hands these over to here; the headset, the bedroom and the test grid stay with it.
// The street is drawn once by js/loadscene/ in a worker (only the place you're going to is fetched), at this screen's own
// shape and size, and comes back as a few pictures: the street, its clouds, the people, the dogs, a car. Here they're put
// up and moved, by the compositor only (Web Animations of transform and opacity: they keep going while the level build holds
// the page up). The sky's colours, LOADING, the pint and the line are the page's own and are there at once.
//   LoadInk.warm(place)  draws it ahead, quietly, once you've picked your game; start(place) shows it; stop() lets go of it all
// Two times of day a place (day and dusk; evening and late for the restaurant), the other one each time, kept for a whole load.
(function () {
  const PL = { pub: ['pint', 'day', 'dusk'], garden: ['house', 'day', 'dusk'], shop: ['trolley', 'day', 'dusk'], restaurant: ['candle', 'dusk', 'night'] };
  const SKY = { day: '#1f62c4, #3f8be0 35%, #86c0f2 72%, #d3ebfa', dusk: '#1d1d55, #47347f 30%, #a0508a 58%, #ee7f66 80%, #ffb765 94%, #ffd38a', night: '#070b26, #101a48 40%, #1f2d6b 75%, #3a4a8e' };      // (street.js MOODS)
  const LAND = { pub: ['#8f897e', '#5b4d63'], garden: ['#55575e', '#3b3650'], shop: ['#50535d', '#35304b'], restaurant: ['#3d3750', '#262a47'] }, HY = { pub: [0.62, 0.505], garden: [0.58, 0.5], shop: [0.57, 0.515], restaurant: [0.62, 0.525] };
  const MAXPX = 4e6;      // (as sharp as the screen, up to this many pixels: every phone, a 1440p monitor)
  const $ = (id) => document.getElementById(id), ls = () => $('loadscreen'), ver = () => { const m = /[?&]v=([^&"]+)/.exec(SRC); return m ? m[1] : ''; }, SRC = (document.currentScript && document.currentScript.src) || '';
  let job = null, on = null, hold = null, N = 0, worker = null, noWorker = false;      // job: a picture being made or made; on: the place on show; hold: the time of day for this load
  const box = () => { const l = ls(), r = on && l ? l.getBoundingClientRect() : null; return r && r.width > 0 ? [Math.round(r.width), Math.round(r.height)] : [innerWidth, innerHeight]; };

  // ---- the time of day: the other one from last time here; the same one all through a load, a restart of the page included
  const moods = () => { try { return JSON.parse(localStorage.getItem('rs_lsmood') || '{}'); } catch (e) { return {}; } };
  function moodFor(place) {
    if (hold && hold.place === place) return hold.mood; const [, a, b] = PL[place], sm = window.__seamless, last = moods()[place];
    const mood = sm && sm.place === place && (sm.mood === a || sm.mood === b) ? sm.mood : last ? (last === a ? b : a) : Math.random() < 0.5 ? a : b; hold = { place, mood }; return mood;
  }

  // ---- making it
  function make(place, mood) {
    const [w, h] = box(), D = Math.min(Math.max(1, window.devicePixelRatio || 1), Math.sqrt(MAXPX / (w * h))), key = [place, mood, w, h].join();
    if (job && job.key === key && !job.bad) return job;
    quit(); const J = job = { id: ++N, key, place, mood, w, h, W: Math.round(w * D), H: Math.round(h * D), parts: [], about: null, t0: performance.now() }; J.scene = new Promise(r => J.gotScene = r); J.all = new Promise(r => J.gotAll = r);
    const v = ver(), o = { id: J.id, place, mood, W: J.W, H: J.H, v, row: matchMedia('(orientation: landscape) and (max-height: 540px) and (pointer: coarse)').matches };      // (row: the pint and the line side by side, index.html)
    if (!noWorker && window.Worker && typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob && window.createImageBitmap) {
      try {
        const k = worker = new Worker('./js/loadscene/worker.js' + (v ? '?v=' + v : ''));
        const bad = (why) => { if (J.done || worker !== k) return; k.terminate(); worker = null; noWorker = true; console.warn('loading picture: no worker', why); if (job !== J) return; for (const p of J.parts) if (p !== J.pic) URL.revokeObjectURL(p.url); J.parts = []; here(J, o); };
        k.onerror = (e) => { try { e.preventDefault(); } catch (x) {} bad(e.message); }; k.onmessage = (e) => { const m = e.data; if (job !== J) return; if (m.k === 'bad') bad(m.why); else if (m.k === 'done') { end(J, m.about); k.terminate(); if (worker === k) worker = null; } else part(J, m); };
        k.postMessage(o); return J;
      } catch (e) { noWorker = true; }
    }
    here(J, o); return J;
  }
  // (where a browser can't draw in a worker (an iPhone before iOS 16.4): the same files on the page, a slice at a time)
  const script = (f) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = './js/loadscene/' + f + '.js' + (ver() ? '?v=' + ver() : ''); s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  // (these are this file's, not the game's that happens to be on: a game's end takes its own timers and globals off the page, lifetime.js)
  const later = (f, ms) => window.__life ? window.__life.keep(() => setTimeout(f, ms)) : setTimeout(f, ms);
  const have = {}, IS = { build: 'LSBUILD', inkstreet: 'InkStreet', street: 'STREET', cast: 'CAST_DATA', lewiscar: 'LEWIS_CAR', dogs: 'DOGS' }, got = (f) => IS[f] ? !!window[IS[f]] : !!(window.PLACES && window.PLACES[f]);
  async function here(J, o) {
    try {
      const need = (l) => Promise.all(l.map(f => got(f) ? null : have[f] || (have[f] = script(f).finally(() => { delete have[f]; })))); await need(['build']); await need(window.LSBUILD.FILES(o.place));
      const art = {}, pics = Promise.all(window.PLACES[o.place].cast(o.mood).map(n => new Promise(ok => { const i = new Image(); i.onload = () => { art[n] = i; ok(); }; i.onerror = ok; i.src = './assets/ink/load/' + n + '.webp' + (o.v ? '?v=' + o.v : ''); })));
      let n = 0, drawn = false; const jobs = [], send = (k, c, [type, q], about) => { const at = n++; jobs.push(new Promise(ok => c.toBlob(blob => { if (job === J && blob) part(J, { k, n: at, blob, about }); ok(); }, type, q))); };
      const it = window.LSBUILD.run({ ...o, art }, send); let r, t = performance.now();
      for (;;) { if (job !== J) return; r = it.next(); if (r.done) break; if (!drawn && jobs.length) { drawn = true; await pics; } if (performance.now() - t > 12) { await new Promise(ok => later(ok, 0)); t = performance.now(); } }
      await Promise.all(jobs); if (job === J) end(J, r.value);
    } catch (e) { if (!J.again && job === J) { J.again = true; for (const p of J.parts) URL.revokeObjectURL(p.url); J.parts = []; if (!J.pic) return here(J, o); } console.warn('loading picture', e); J.bad = true; J.gotScene(); J.gotAll(); }
  }
  function part(J, m) { const p = { ...m.about, k: m.k, i: m.n, url: URL.createObjectURL(m.blob), size: m.blob.size }; J.parts.push(p); if (p.k === 'scene' && !J.pic) { J.pic = p; J.gotScene(); if (on && on.J === J) street(J); } }
  function end(J, about) { J.about = about; J.done = true; J.parts.sort((a, b) => a.i - b.i); if (!J.pic) J.bad = true; J.gotAll(); try { performance.mark('ls-scene'); } catch (e) {} if (on && on.J === J) act(J); }
  function quit() { if (worker) { worker.terminate(); worker = null; } if (job) { const J = job; job = null; J.gotScene(); J.gotAll(); if (!on || on.J !== J) toss(J); } }
  function toss(J) { if (!J || J.tossed) return; J.tossed = true; for (const p of J.parts) URL.revokeObjectURL(p.url); J.parts = []; J.pic = null; }

  // ---- showing it
  const K = () => window.LoadArt.kit;
  const div = (par, cls, x, y, w, h) => { const d = document.createElement('div'); d.className = cls; if (w != null) d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; par.appendChild(d); return d; };
  const img = (par, url, x, y, w, h, cls) => { const i = new Image(); i.alt = ''; i.draggable = false; i.decoding = 'sync'; if (cls) i.className = cls; i.src = url; if (w != null) i.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; par.appendChild(i); return i; };
  const pending = (l) => Promise.all([...l.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  const fadeIn = (e, ms = 220) => { try { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); } catch (x) {} };
  const drop = (l) => { if (l) { K().drop(l); l.remove(); } };
  // the street, as soon as it's drawn (over the one before, when the screen's been turned: never a gap)
  function street(J) {
    if (!on || on.J !== J || on.pic) return on && on.shown; const root = ls().querySelector('.lsink'), l = document.createElement('div'); l.className = 'lsk'; const i = img(l, J.pic.url, 0, 0, null, null, 'lspic'); on.pic = l;
    return on.shown = i.decode().catch(() => {}).then(() => { if (!on || on.J !== J) return; root.appendChild(l); fadeIn(l, on.old ? 1 : 220); if (!on.at) { on.at = performance.now(); try { performance.mark('ls-street'); } catch (e) {} } });
  }
  // a picture's frames, stepped through: [[frame, ms]...] held one after another (linear keyframes a hair apart, never steps(): loadart.js frames())
  const steps = (cells, seq, D) => { const T = seq.reduce((s, q) => s + q[1], 0), E = 1e-7, k = []; let t = 0; seq.forEach(([f, ms], i) => { const v = { transform: `translate3d(${-cells[f][0] / D}px,${-cells[f][1] / D}px,0)` }; k.push({ offset: t / T, ...v }); t += ms; k.push({ offset: i === seq.length - 1 ? 1 : t / T - E, ...v }); }); return [k, T]; };
  function act(J) {
    const root = ls().querySelector('.lsink'); if (!root || !J.done || J.bad) return on.moving; const L = document.createElement('div'); L.className = 'lsk'; const { go, puffs, glow } = K(), D = J.W / J.w, of = (k) => J.parts.filter(p => p.k === k), q = (n) => n / D;
    const flat = (p) => img(L, p.url, q(p.x), q(p.y), q(p.w), q(p.h), 'still'), vw = J.w;
    // the clouds, drifting off one side and back on at the other, the high small ones slower; the street's top over them
    of('cloud').forEach((p, i) => { const w = q(p.w), x = q(p.x), sp = vw * (0.0022 + 0.0022 * Math.min(1, w / vw)) * (J.place === 'garden' || J.place === 'restaurant' ? -1 : 1), a = sp > 0 ? vw - x : -(x + w), b = sp > 0 ? -(x + w) : vw - x, T = (vw + w) / Math.abs(sp), t = Math.abs(a / sp) / T;
      const e = img(L, p.url, x, q(p.y), w, q(p.h)); go(e, [{ offset: 0, transform: 'translate3d(0,0,0)' }, { offset: t, transform: `translate3d(${a}px,0,0)` }, { offset: Math.min(1, t + 1e-6), transform: `translate3d(${b}px,0,0)` }, { offset: 1, transform: 'translate3d(0,0,0)' }], T * 1000); e.dataset.ls = 'cloud'; });
    of('band').forEach(flat);
    // a car one way, then one the other, along the clear lane, behind whatever stands nearer
    const cars = of('car'); cars.forEach((p, i) => { const w = q(p.w), e = img(L, p.url, 0, q(p.y), w, q(p.h)), from = p.dir > 0 ? -w - 4 : vw + 4, to = p.dir > 0 ? vw + 4 : -w - 4, n = cars.length, a = (i + 0.08) / n, b = a + Math.min(0.72 / n, (2600 + vw * 2.2) / p.ms), at = (x) => `translate3d(${x}px,0,0)`;
      e.dataset.ls = 'car'; go(e, [{ offset: 0, transform: at(from) }, { offset: a, transform: at(from) }, { offset: b, transform: at(to) }, { offset: 1, transform: at(to) }], p.ms, { delay: -p.ms * 0.04 }); });
    of('front').forEach(flat); of('prop').forEach(flat);
    const A = J.about; A.smoke.forEach(([x, y, s], i) => { const m = q(s); puffs(L, q(x), q(y) - 0.05 * m, { n: 5, r: 0.2 * m, rise: 1.7 * m, drift: (J.place === 'pub' ? 1 : -1) * 0.55 * m, ms: 5200 + i * 700, a: A.lit ? 0.34 : 0.55, grow: 3, col: A.lit ? '196,178,206' : '236,238,244' }); });
    // the people and the dogs, the far ones first: each breathes and shifts their weight a little while they wave, eat, drink and blink
    const who = []; J.parts.filter(p => p.k === 'who' || p.k === 'pet').sort((a, b) => b.d - a.d).forEach((p, i) => {
      const w = q(p.w), h = q(p.h), e = div(L, 'lsa who', q(p.x), q(p.y), w, h), inn = div(e, 'lsa', 0, 0, w, h); e.dataset.who = p.n.split('_')[0]; e.style.transformOrigin = inn.style.transformOrigin = `${q(p.foot)}px 100%`; who.push(p.n);
      const win = (b, cls) => { const d = div(inn, 'lsa sh' + (cls || ''), q(b.x), q(b.y), q(b.w), q(b.h)); return [d, img(d, p.url, 0, 0, null, null)]; }, size = (im) => { const f = () => { im.style.width = q(im.naturalWidth) + 'px'; im.style.height = q(im.naturalHeight) + 'px'; }; if (im.naturalWidth) f(); else im.onload = f; };
      if (p.k === 'who') size(win({ x: 0, y: 0, w: p.w, h: p.h })[1]);
      const [, a] = win(p.act), [k, T] = steps(p.act.cells, p.act.seq, D); size(a); go(a, k, T, { delay: -T * ((i * 0.37) % 1) * 0.5 });
      if (p.blink) { const [d, b] = win(p.blink), B = p.blink; size(b); b.style.transform = `translate3d(${-q(B.cell[0])}px,${-q(B.cell[1])}px,0)`; const t = 1 - 130 / B.ms; go(d, [{ offset: 0, opacity: 0 }, { offset: t, opacity: 0 }, { offset: t + 1e-6, opacity: 1 }, { offset: 1 - 1e-6, opacity: 1 }, { offset: 1, opacity: 0 }], B.ms, { delay: -i * 900 }); }
      if (p.k === 'pet') go(inn, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.004,1.014)' }], 700 + i * 90, { alt: true, ease: 'ease-in-out', delay: -i * 310 });      // (panting)
      if (p.k === 'who') { const ms = 4400 + i * 650; go(inn, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.004,1.011)' }], ms / 3, { alt: true, ease: 'ease-in-out', delay: -i * 700 }); go(e, [{ transform: 'rotate(-0.35deg)' }, { transform: 'rotate(0.35deg)' }], ms, { alt: true, ease: 'ease-in-out', delay: -i * 1100 }); }
    });
    // the lamps and the lit windows, never quite steady
    A.glows.forEach(([x, y, r], i) => glow(L, q(x), q(y), q(r) * 1.25, q(r) * 1.25, '255,214,140', 0.3, { seed: 11 + i * 3, lo: 0.2, ms: 4200 + i * 530 }));
    J.who = who; const T = on;
    return on.moving = Promise.all([pending(L), on.shown || Promise.resolve()]).then(() => { if (on !== T || on.J !== J) { drop(L); return; } on.act = L; root.appendChild(L); if (on.old) { on.old.forEach(drop); on.old = null; if (on.oldJ) { toss(on.oldJ); on.oldJ = null; } } else fadeIn(L, 180);
      window.LoadArt.walkers = who.slice(); window.LoadArt.people = J.parts.filter(p => p.k === 'who').map(p => ({ who: p.n.split('_')[0], h: q(p.h) })); });
  }

  function look(place, mood) {      // (what the page itself shows from the first moment: the sky, the ground, the place's own icon)
    const l = ls(), up = innerHeight >= innerWidth, hy = HY[place][up ? 1 : 0] * 100; l.classList.add('ink'); l.dataset.inkic = PL[place][0]; l.dataset.mood = mood;
    const g = LAND[place][mood === PL[place][1] ? 0 : 1], sk = SKY[mood].split(',').map((s, i, a) => { const [c, p] = s.trim().split(' '); return `${c} ${((p ? parseFloat(p) : i ? 100 : 0) * hy / 100).toFixed(1)}%`; }).join(', ');
    l.style.setProperty('--inksky', `linear-gradient(180deg, ${sk}, ${g} ${hy}%, ${g})`);
  }
  function wx() {      // the weather you picked, over it, as everywhere else on this screen
    const sk = K().sky(), w = ls().querySelector('.lswx'), f = ls().querySelector('.lsfog'); if (!w) return; const out = !!(sk.rain || sk.hail || sk.snow); w.style.display = out ? 'block' : 'none'; w.classList.toggle('snow', !!sk.snow); w.querySelector('b').style.display = sk.storm ? '' : 'none'; f.style.display = sk.fog ? 'block' : 'none';
  }
  function start(place) {
    if (!PL[place] || !ls() || !ls().querySelector('.lsink')) return false;
    clear(); const mood = moodFor(place); try { localStorage.setItem('rs_lsmood', JSON.stringify({ ...moods(), [place]: mood })); } catch (e) {}
    on = { place, mood }; look(place, mood); try { wx(); } catch (e) {} show(); return true;
  }
  function show() { const J = make(on.place, on.mood); on.J = J; if (J.pic) street(J); if (J.done) act(J); }
  const ready = () => { const T = on; if (!T) return Promise.resolve(); return T.J.all.then(() => T === on ? T.moving : null); };
  function clear() { if (!on) return; const J = on.J, o = on; on = null; drop(o.act); drop(o.pic); (o.old || []).forEach(drop); if (o.oldJ) toss(o.oldJ); if (J && J !== job) toss(J); const r = ls() && ls().querySelector('.lsink'); if (r) for (const c of [...r.children]) drop(c); }
  // (all of it let go of: the pictures, their addresses, the worker, the animations; and the other time of day next time)
  function stop() { clearTimeout(warmT); clear(); const J = job; quit(); toss(J); hold = null; const l = ls(); if (l) { l.classList.remove('ink'); delete l.dataset.inkic; delete l.dataset.mood; } }
  let warmT = 0;
  function warm(place, ms = 60) { clearTimeout(warmT); if (!PL[place] || on) return; warmT = later(() => { if (!on && !document.hidden && !(window.ronnieHero && window.ronnieHero.inVR)) make(place, moodFor(place)); }, ms); }
  // turned round, or another size: made again for the new shape, the one that's up stretched to fill till it's ready
  let rsz = 0; addEventListener('resize', () => { clearTimeout(rsz); rsz = later(() => { if (!on) return; const [w, h] = box(); if (on.J && on.J.w === w && on.J.h === h) return;
    const was = on; on = { place: was.place, mood: was.mood, old: [was.act, was.pic, ...(was.old || [])].filter(Boolean), oldJ: was.J.tossed ? null : was.J, at: was.at }; if (was.oldJ) toss(was.oldJ); if (was.act) K().drop(was.act), was.act.remove(); look(on.place, on.mood); show(); }, 160); });
  // (a page that opens straight into a game, or starts again behind this screen: drawn from now, while the menu's own files are still being read)
  try { const q = new URLSearchParams(location.search), p = (window.__seamless && window.__seamless.place) || (q.get('go') && q.get('place')); if (p && PL[p]) make(p, moodFor(p)); } catch (e) {}
  window.LoadInk = { start, stop, warm, ready, places: Object.keys(PL), get job() { return job; }, get on() { return on; }, mood: () => on ? on.mood : hold ? hold.mood : null };
})();
