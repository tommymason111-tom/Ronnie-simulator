// A GAME'S LIFETIME (2.31.261, the owner: "everything stays within the game"). Going back to the menu, changing place or
// PLAY AGAIN never reload the page any more: one page runs game after game, like an app. A game (main.js runGame) hooks
// things onto the page as it goes: listeners on the window, the document and the HUD's buttons, timers, observers,
// elements and styles added to the page, globals on window. Everything a game's own code hooks on between
// __life.begin() and __life.end() is noted here and taken off again at the end, so nothing from one game is left
// running (or holding its level in memory) into the menus and the next game.
//   - Who hooked it on is read from where the call came from: the menus, the title screen, friends, the room's
//     connection, the sound, the crash reports... (PERSIST below) keep theirs; three.js and cannon only act for whoever
//     called them.
//   - The HUD that's written into index.html (the pause menu, the PLAY panel, the end-of-game buttons...) is put back as
//     it was before the first game: its classes, styles, text and children (__life.snap / rewind).
// Loaded straight after crash.js, before any other script, so it sees every hook.
(function () {
  'use strict';
  if (window.__life) return;
  var LIB = /lifetime\.js|cdn\.jsdelivr|unpkg\.com|three\.module|\/three@|\/examples\/jsm\/|cannon-es|node_modules|\/vendor\//;
  // (the files whose hooks last for the whole visit: the menus and everything they use, and the services the game shares
  // with them: the room's connection, the sound, the voices, the crash reports)
  // (shaderwarm, breath, drawturns, crew, fparms, armskin, weapons/baked, astc, camos, gunsahead, sndshop; progress, trophypage and camopage are the menus' too: their queues work through timers and outlast a game. A game left while one was waiting had its
  // timer cleared, and the queue never moved again: no later game on the page got its shaders built ahead of play)
  var PERSIST = /\/js\/(crash|lifetime|uistate|icons|fasttap|playposter|howto|loadart|menu|inkfolk_data|inkfolk|ronnieHero|friends|homefun|net|audio|ambience|voices|leaderboard|mixui|fakeplayers|quality|haptics|roomopts|sndkit|camos|astc|weapons\/baked|shaderwarm|breath|ahead|camopics|drawturns|crew|fparms|armskin|gunsahead|sndshop|progress|trophypage|camopage|roomlight)\.js/;
  var on = false, nest = 0;
  var L = [], T = new Map(), OBS = new Set(), ADDED = [], before = null, docAttrs = null;
  var stats = { listeners: 0, timers: 0, nodes: 0, globals: 0, observers: 0, ends: 0 };
  // is the code calling right now the game's own? (only asked while a game is on)
  // (skip: a service asking on its caller's behalf leaves its own file out: uistate.js on(), where every answer was 'not the
  // game's', so a game's listeners there, and the whole game with them, were kept after it ended)
  function gameCalls(skip) {
    if (!on || nest) return false;
    var lim = Error.stackTraceLimit; try { Error.stackTraceLimit = 24; } catch (e) {}
    var s = ''; try { s = new Error().stack || ''; } catch (e) {}
    try { Error.stackTraceLimit = lim; } catch (e) {}
    var ls = s.split('\n');
    for (var i = 0; i < ls.length; i++) {
      var m = ls[i].match(/((?:https?|file|blob):\/\/[^\s()]+?):\d+:\d+/); if (!m) continue;
      var u = m[1]; if (LIB.test(u) || skip && skip.test(u)) continue;
      if (PERSIST.test(u)) return false;
      if (!/\.m?js(\?|#|$)/.test(u)) return false;      // (index.html's own scripts)
      return true;
    }
    return true;      // (only three.js or cannon on the stack: they act for the game)
  }
  // ---- listeners
  var W = window, ET = EventTarget.prototype, addL = ET.addEventListener, remL = ET.removeEventListener;
  var cap = function (o) { return typeof o === 'boolean' ? o : !!(o && o.capture); };
  ET.addEventListener = function (type, fn, opts) {
    if (on && fn && !(W.AudioNode && this instanceof W.AudioNode) && gameCalls()) { L.push({ t: this, k: type, f: fn, c: cap(opts) }); if (L.length > lLim) { compact(); lLim = Math.max(300, L.length * 2); } }      // (not a sound's own nodes: thousands, gone once played)
    return addL.call(this, type, fn, opts);
  };
  ET.removeEventListener = function (type, fn, opts) {
    if (L.length && fn) { var c = cap(opts); for (var i = L.length - 1; i >= 0; i--) { var r = L[i]; if (r.f === fn && r.t === this && r.k === type && r.c === c) { L.splice(i, 1); break; } } }
    return remL.call(this, type, fn, opts);
  };
  // (elements made and dropped during a long game: no need to remember them)
  // (and held here they'd never go: a long game, or a room's games one after another, kept every one of them)
  var lLim = 300;
  function compact() { L = L.filter(function (r) { var t = r.t; return !(t && t.nodeType && t !== document && !t.isConnected); }); }
  // (every few seconds through a game: what the game made and has taken off the page since (its elements, their
  // listeners, observers watching only those) is forgotten here, so it can go. A long game, or game after game in a room
  // (a new game never ends the last one's lifetime), kept every S&D HUD it ever built)
  var sweepT = null;
  function sweep() {
    compact(); lLim = Math.max(300, L.length * 2);
    ADDED = ADDED.filter(function (x) { return x.isConnected; }); aLim = Math.max(200, ADDED.length * 2);
    OBS.forEach(function (o) { var t = o.__lifeT; if (t && t.length && t.every(function (n) { return n && n.nodeType && !n.isConnected; })) OBS.delete(o); });
  }
  // ---- timers (a timeout forgets itself once it's run)
  var sT = W.setTimeout, cT = W.clearTimeout, sI = W.setInterval, cI = W.clearInterval, rAF = W.requestAnimationFrame, cAF = W.cancelAnimationFrame;
  var rIC = W.requestIdleCallback, cIC = W.cancelIdleCallback;
  W.setTimeout = function (fn, ms) {
    if (!on || typeof fn !== 'function' || !gameCalls()) return sT.apply(W, arguments);
    var a = Array.prototype.slice.call(arguments, 2), id = sT.call(W, function () { T.delete(id); return fn.apply(this, a); }, ms); T.set(id, 't'); return id;
  };
  W.clearTimeout = function (id) { if (id != null) T.delete(id); return cT.call(W, id); };
  W.setInterval = function (fn, ms) {
    if (!on || typeof fn !== 'function' || !gameCalls()) return sI.apply(W, arguments);
    var id = sI.apply(W, arguments); T.set(id, 'i'); return id;
  };
  W.clearInterval = function (id) { if (id != null) T.delete(id); return cI.call(W, id); };
  if (rAF) {
    W.requestAnimationFrame = function (fn) {
      if (!on || typeof fn !== 'function' || !gameCalls()) return rAF.call(W, fn);
      var id = rAF.call(W, function (t) { T.delete('r' + id); return fn(t); }); T.set('r' + id, id); return id;
    };
    W.cancelAnimationFrame = function (id) { T.delete('r' + id); return cAF.call(W, id); };
  }
  if (rIC) {
    W.requestIdleCallback = function (fn, o) {
      if (!on || typeof fn !== 'function' || !gameCalls()) return rIC.call(W, fn, o);
      var id = rIC.call(W, function (d) { T.delete('q' + id); return fn(d); }, o); T.set('q' + id, id); return id;
    };
    W.cancelIdleCallback = function (id) { T.delete('q' + id); return cIC.call(W, id); };
  }
  // ---- observers
  ['ResizeObserver', 'MutationObserver', 'IntersectionObserver'].forEach(function (k) {
    var C = W[k]; if (!C || !C.prototype || !C.prototype.observe) return; var ob = C.prototype.observe;
    C.prototype.observe = function (t) { if (on && gameCalls()) { OBS.add(this); (this.__lifeT || (this.__lifeT = [])).push(t); } return ob.apply(this, arguments); };
    var dc = C.prototype.disconnect; if (dc) C.prototype.disconnect = function () { OBS.delete(this); return dc.apply(this, arguments); };      // (let go of by the game itself: forgotten)
  });
  // ---- elements and styles the game adds straight onto the page (<head>, <body>)
  var top = function (p) { return p === document.body || p === document.head || p === document.documentElement || (p && p.id === 'app' && p.parentNode === document.body); };      // (#app: the game's canvas, and the eat meter, player.js)
  var aLim = 200, note = function (p, n) { if (on && n && top(p) && gameCalls()) { if (n.nodeType === 11) { for (var c = n.firstChild; c; c = c.nextSibling) ADDED.push(c); } else ADDED.push(n);
    if (ADDED.length > aLim) { ADDED = ADDED.filter(function (x) { return x.isConnected; }); aLim = Math.max(200, ADDED.length * 2); } } };      // (taken off again by the game since: forgotten, not held)
  var NP = Node.prototype, ac = NP.appendChild, ib = NP.insertBefore;
  NP.appendChild = function (n) { note(this, n); return ac.call(this, n); };
  NP.insertBefore = function (n, r) { note(this, n); return ib.call(this, n, r); };
  var EP = Element.prototype;
  ['append', 'prepend'].forEach(function (k) { var f = EP[k]; if (!f) return; EP[k] = function () { if (on && top(this)) for (var i = 0; i < arguments.length; i++) if (arguments[i] && arguments[i].nodeType) note(this, arguments[i]); return f.apply(this, arguments); }; });
  { var iae = EP.insertAdjacentElement; if (iae) EP.insertAdjacentElement = function (w, n) { var p = /^(beforebegin|afterend)$/i.test(w) ? this.parentNode : this; note(p, n); return iae.call(this, w, n); }; }
  // ---- the HUD written into index.html: noted once (before the first game), put back after every game
  var SNAP = null, HANDLERS = ['onclick', 'onpointerdown', 'onpointerup', 'oninput', 'onchange', 'onkeydown', 'onsubmit', 'ontouchstart'];
  function snap(roots) {
    SNAP = []; var seen = new Set();
    roots.forEach(function (root) { if (!root) return; var all = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
      all.forEach(function (el) { if (seen.has(el)) return; seen.add(el); var at = []; for (var i = 0; i < el.attributes.length; i++) at.push([el.attributes[i].name, el.attributes[i].value]);
        var kids = Array.prototype.slice.call(el.childNodes), h = {}; HANDLERS.forEach(function (k) { h[k] = el[k]; });
        SNAP.push({ el: el, at: at, kids: kids, txt: kids.map(function (n) { return n.nodeType === 3 ? n.data : null; }), h: h, v: 'value' in el && el.tagName !== 'BUTTON' && el.tagName !== 'LI' ? el.value : undefined, ck: el.checked }); }); });
    return SNAP.length;
  }
  function rewind() {
    if (!SNAP) return 0; var n = 0;
    SNAP.forEach(function (r) { var el = r.el, ch = el.childNodes, same = ch.length === r.kids.length;
      for (var i = 0; same && i < ch.length; i++) if (ch[i] !== r.kids[i]) same = false;
      if (!same) { try { el.replaceChildren.apply(el, r.kids); n++; } catch (e) {} }
      r.kids.forEach(function (k, i) { if (k.nodeType === 3 && k.data !== r.txt[i]) k.data = r.txt[i]; }); });
    SNAP.forEach(function (r) { var el = r.el, want = {};
      r.at.forEach(function (a) { want[a[0]] = a[1]; });
      for (var i = el.attributes.length - 1; i >= 0; i--) { var a = el.attributes[i].name; if (!(a in want)) el.removeAttribute(a); }
      r.at.forEach(function (a) { if (el.getAttribute(a[0]) !== a[1]) el.setAttribute(a[0], a[1]); });
      HANDLERS.forEach(function (k) { if (el[k] !== r.h[k]) el[k] = r.h[k]; });
      if (r.v !== undefined && el.value !== r.v) try { el.value = r.v; } catch (e) {}
      if (r.ck !== undefined && el.checked !== r.ck) el.checked = r.ck; });
    return n;
  }
  // ---- globals the game puts on window (kept: the menus' and services' own, matched here)
  var KEEP_G = /^(__crash|__life|__ls|__menu|__titleTune|__hero|__splash|__lsShow|__playPoster|__gameIds|__relay|__fakes|__devmp|__blipLog|__homeSfx|__update|__needReload|__noNav|__gone|__last|ronnie|menu|RSFriends|LoadArt|PlayPoster|bootDone|GAME_BUILD|__howto|__fr|__rs_|webkit|__setup|__pendingWarm|__updating|__glLost|__heroRebuilt|__crashSel|__crashStep|__crashBeat)/;
  var api = {
    get active() { return on; },
    begin: function () { if (on) api.end(); on = true; sweepT = sI.call(W, sweep, 5000); before = new Set(Object.getOwnPropertyNames(W));
      docAttrs = [document.documentElement, document.body].map(function (el) { var at = {}; for (var i = 0; i < el.attributes.length; i++) at[el.attributes[i].name] = el.attributes[i].value; return { el: el, at: at }; }); },      // (every attribute: class, style, data-*)
    // (code that runs during a game but whose hooks must outlast it)
    keep: function (fn) { nest++; try { return fn(); } finally { nest--; } },
    gameCalls: function (skip) { return gameCalls(skip); },
    snap: snap, rewind: rewind,
    end: function () {
      if (!on) return null; on = false; if (sweepT) { cI.call(W, sweepT); sweepT = null; } var got = { listeners: L.length, timers: T.size, observers: OBS.size, nodes: 0, globals: 0 };
      L.forEach(function (r) { try { remL.call(r.t, r.k, r.f, r.c); } catch (e) {} }); L = [];
      T.forEach(function (v, k) { try { if (v === 't' || v === 'i') { cT.call(W, k); cI.call(W, k); } else if (typeof k === 'string' && k[0] === 'r') cAF.call(W, v); else if (typeof k === 'string' && k[0] === 'q' && cIC) cIC.call(W, v); } catch (e) {} }); T.clear();
      OBS.forEach(function (o) { try { o.disconnect(); } catch (e) {} }); OBS.clear();
      ADDED.forEach(function (n) { if (n && n.parentNode && !(SNAP && SNAP.some(function (r) { return r.el === n; }))) { try { n.parentNode.removeChild(n); got.nodes++; } catch (e) {} } }); ADDED = [];
      if (before) Object.getOwnPropertyNames(W).forEach(function (k) { if (before.has(k) || KEEP_G.test(k)) return; var d = Object.getOwnPropertyDescriptor(W, k); if (d && d.configurable) { try { delete W[k]; got.globals++; } catch (e) {} } });
      before = null;
      if (docAttrs) docAttrs.forEach(function (d) { var el = d.el; for (var i = el.attributes.length - 1; i >= 0; i--) { var a = el.attributes[i].name; if (!(a in d.at)) el.removeAttribute(a); } for (var k in d.at) if (el.getAttribute(k) !== d.at[k]) el.setAttribute(k, d.at[k]); });
      docAttrs = null;
      rewind();
      stats.ends++; ['listeners', 'timers', 'nodes', 'globals', 'observers'].forEach(function (k) { stats[k] += got[k]; });
      return got;
    },
    stats: function () { return { live: { listeners: L.length, timers: T.size, observers: OBS.size, nodes: ADDED.length }, ...stats }; },
  };
  window.__life = api;
})();
