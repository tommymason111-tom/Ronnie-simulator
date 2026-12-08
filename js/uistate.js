// THE UI STATE (2.31.342, the owner's UI brief 2026-12-08): ONE place that knows what's on the screen, so nothing is put up
// where it doesn't belong. It works the state out from the page itself (which menus, sheets, cards and pickers are up), so a
// system can't forget to tell it, and every other system asks it before it shows anything:
//   RSUI.state        what the player is doing now (STATES below: 'title', 'settings', 'lobby', 'play', 'paused', 'chat'...)
//   RSUI.layer        the top thing that's up over the screen under it (LAYERS below), or null
//   RSUI.screen       the screen under the layers ('title', 'room', 'place', 'play'...)
//   RSUI.rules        that state's rules (RULES: does the game run, who gets the input, which notifications, prompts, chat, mic)
//   RSUI.allows(k)    'prompt' (a contextual prompt: FEED RONNIE, the game's hints and action buttons), 'note:<class>' (a
//                     notification of that class), 'input' (the game's own controls), 'chat', 'mic'
//   RSUI.is(state)    the state is that one (and nothing is up over it)
//   RSUI.on(fn)       fn({ state, layer, screen }, before) whenever any of those change; -> a function that unhooks it
//   RSUI.sync()       work it out again now (it does that itself every frame and whenever it's asked)
// On <html>: data-ui (the state), data-ui-layer, data-ui-screen, for the CSS: a contextual prompt (PROMPTS) is hidden by the
// CSS below in any state that has no prompts, whatever the code that made it thinks (the root cause of FEED RONNIE showing
// over the settings: the title's idle hint only asked "is the title page the current one?", and the settings, the
// leaderboards and the friends are boxes over the title page, not pages of their own).
(function () {
  if (window.RSUI) return;
  const $ = (id) => document.getElementById(id);
  const has = (id, cls) => { const e = $(id); return !!e && e.classList.contains(cls); };
  const bodyHas = (cls) => !!document.body && document.body.classList.contains(cls);
  const styled = (id) => { const e = $(id); return !!e && e.isConnected && e.style.display !== '' && e.style.display !== 'none'; };
  const menusUp = () => { const s = $('start'); return !!s && !s.classList.contains('gone'); };
  const inGame = () => bodyHas('flat') || bodyHas('in-vr');

  // THE STATES and their rules (the brief's section 7: for each one, does the game carry on, who gets the input, do the
  // game's own buttons stay, which notifications may come up, are prompts allowed, are chat and the mic)
  //   game:    'runs' (the world carries on) | 'held' (a solo game stops; in a room the world carries on, you stay put) | 'none'
  //   input:   'game' (the game's controls) | 'menu' (only the box that's up: the game's controls are hidden and can't be
  //            pressed) | 'typing' (the keyboard goes to the text box, you stop moving) | 'pick' (taps go to the picker, you
  //            stop moving) | 'none'
  //   hud:     'full' | 'corner' (only PAUSE / CHAT / VOICE: the corner's buttons stay) | 'none'
  //   notes:   the notification classes that may come up (NOTE_CLASSES); the rest wait in the queue
  const ALL_NOTES = ['contextual', 'info', 'objective', 'player', 'round', 'system', 'connection', 'critical'];
  const URGENT = ['connection', 'critical'];
  const R = (game, input, hud, prompts, notes, chat, mic) => ({ game, input, hud, prompts, notes, chat, mic });
  const RULES = {
    boot:               R('none', 'none', 'none', false, URGENT, false, false),
    loading:            R('none', 'none', 'none', false, URGENT, false, true),
    title:              R('none', 'menu', 'none', true, ['system', ...URGENT], false, false),
    menu:               R('none', 'menu', 'none', false, ['system', ...URGENT], false, false),
    'char-select':      R('none', 'menu', 'none', false, ['system', ...URGENT], true, true),
    'map-select':       R('none', 'menu', 'none', false, ['system', ...URGENT], true, true),
    'mode-select':      R('none', 'menu', 'none', false, ['system', ...URGENT], true, true),
    lobby:              R('none', 'menu', 'none', false, ['player', 'system', ...URGENT], true, true),
    settings:           R('none', 'menu', 'none', false, URGENT, false, false),
    leaderboards:       R('none', 'menu', 'none', false, URGENT, false, false),
    friends:            R('none', 'menu', 'none', false, URGENT, false, false),
    notifications:      R('none', 'menu', 'none', false, URGENT, false, false),
    username:           R('none', 'menu', 'none', false, URGENT, false, false),
    poster:             R('none', 'menu', 'corner', false, ['player', 'system', ...URGENT], true, true),
    play:               R('runs', 'game', 'full', true, ALL_NOTES, true, true),
    spectating:         R('runs', 'game', 'full', false, ['info', 'objective', 'player', 'round', 'system', ...URGENT], true, true),
    reconnecting:       R('runs', 'game', 'full', true, ['objective', 'round', ...URGENT], true, true),
    paused:             R('held', 'menu', 'none', false, URGENT, false, true),
    chat:               R('runs', 'typing', 'full', false, ['objective', 'player', 'round', ...URGENT], true, true),
    'emote-select':     R('runs', 'pick', 'full', false, ['objective', 'round', ...URGENT], true, true),
    'weapon-select':    R('runs', 'menu', 'corner', false, ['round', ...URGENT], true, true),
    'mode-ui':          R('runs', 'menu', 'corner', false, ['round', ...URGENT], true, true),
    'ready-card':       R('runs', 'game', 'full', false, ['player', ...URGENT], true, true),      // (the game carries on behind the card: you can walk about)
    'round-transition': R('runs', 'none', 'corner', false, ['round', ...URGENT], true, true),
    'end-of-game':      R('none', 'menu', 'corner', false, ['player', 'system', ...URGENT], true, true),
  };

  // THE LAYERS: everything that comes up over a screen, the top one first (as the page stacks them). test() is cheap: classes,
  // attributes and inline styles only, never a layout. state: what it puts the player in. For the input (INPUT below):
  //   block: the game's own controls can't be pressed while it's up (a tap that lands on one is the box's, never the
  //          game's), and it lets go of the stick and any held key as it opens
  //   keys:  it takes the keyboard (the chat box): held keys are let go as it opens; taps still play
  //   pop:   a little pop-up: a tap outside it closes it (dismiss) and does nothing else
  //   own:   the game's controls that are its own (the emote button that closes the wheel): those still work
  // (a mode's own boxes (Imposter's map, jobs and meeting, Prop Hunt's) are left to the mode: no flags)
  const LAYERS = [
    // over everything
    { id: 'boot', state: 'boot', block: true, test: () => { const b = $('boot'); return !!b && !b.classList.contains('done'); } },
    { id: 'loadscreen', state: 'loading', block: true, test: () => has('loadscreen', 'on') },
    // the title's boxes (and the friends' ones, wherever they're opened)
    { id: 'username', state: 'username', block: true, test: () => !!$('fr-uname') },
    { id: 'notifications', state: 'notifications', block: true, test: () => !!$('fr-notes') },
    { id: 'friends', state: 'friends', block: true, test: () => !!$('fr-modal') },
    { id: 'leaderboards', state: 'leaderboards', block: true, test: () => !!$('lb-modal') },
    { id: 'settings', state: 'settings', block: true, test: () => { const s = $('settings'); return !!s && !s.hidden && menusUp(); } },
    { id: 'room-sheet', state: 'lobby', block: true, test: () => has('room-sheet-bg', 'on') && menusUp() },
    // in a game: the pause menu over everything of the game's (its own pages: SETTINGS, SOUND & FEEL, CONTROLS...)
    { id: 'pause', game: true, state: 'paused', block: true, test: () => has('pause', 'on') },
    { id: 'end', game: true, state: 'end-of-game', block: true, test: () => bodyHas('gameover') && inGame() },
    { id: 'ready-card', game: true, state: 'ready-card', test: () => bodyHas('rc-on') },
    { id: 'map', game: true, state: 'mode-ui', test: () => has('mm-full', 'on') || (styled('imp-map') && has('imp-map', 'on')) },
    { id: 'meeting', game: true, state: 'mode-ui', test: () => bodyHas('imp-meeting') },
    { id: 'sabotage', game: true, state: 'mode-ui', test: () => has('imp-sabm', 'on') },
    { id: 'job', game: true, state: 'mode-ui', test: () => styled('imp-panel') },
    // (Search & Destroy's buy screen: the weapon shop's own (sndui.js), only registered here)
    { id: 'shop', game: true, state: 'weapon-select', block: true, test: () => has('sd-pick', 'on') && bodyHas('sd-picking') },
    { id: 'teams', game: true, state: 'round-transition', test: () => bodyHas('sd-teams') },
    { id: 'countdown', game: true, state: 'round-transition', test: () => has('countdown', 'on') },
    { id: 'splash', game: true, state: 'round-transition', test: () => has('imp-splash', 'on') || has('ph-splash', 'on') },
    { id: 'emote', game: true, state: 'emote-select', block: true, own: '#emote-wheel, #btn-emote', test: () => has('emote-wheel', 'open') },
    { id: 'chat', game: true, state: 'chat', keys: true, test: () => has('chat-box', 'on') },
    // (the room's list of players, from the room chip: a tap outside it closed it AND pressed what was under it)
    { id: 'roster', game: true, state: 'play', pop: true, own: '#roster-pop, #mp-chip', dismiss: () => { const p = $('roster-pop'); if (p) p.classList.remove('on'); }, test: () => has('roster-pop', 'on') },
  ];
  const LAYER = Object.fromEntries(LAYERS.map(L => [L.id, L]));
  // the screen under them: a menu page (#start's .screen.on), the PLAY panel, the game
  const SCREEN_STATE = { title: 'title', players: 'menu', mp: 'menu', how: 'menu', ready: 'menu', squad: 'char-select', mpchar: 'char-select', place: 'map-select', mode: 'mode-select', room: 'lobby' };
  const screenOf = () => {
    if (menusUp()) { const s = document.querySelector('#start > .screen.on'); return s ? s.dataset.s || 'title' : 'title'; }
    if (inGame()) return 'play';
    if (bodyHas('ready')) return 'poster';
    return 'title';
  };
  // (a flag a mode sets for itself: RSUI.flag('spectating', true) while you only watch: Imposter's ghost WATCH, Prop Hunt's
  // found, Search & Destroy's dead)
  const flags = new Set();
  const spectating = () => flags.has('spectating') || (bodyHas('snd') && !bodyHas('sd-alive') && !bodyHas('sd-over') && bodyHas('flat'));
  const reconnecting = () => { const n = window.ronnieMP && window.ronnieMP.net; return !!(n && n.status === 'reconnecting'); };

  let cur = { state: 'boot', layer: 'boot', screen: 'title', layers: ['boot'] }, rafOn = false, lifeWas = false, closedAt = -1e9;
  const stats = { blocked: 0, dismissed: 0, clicks: 0, keys: 0, released: 0 };
  // (who's listening: a game's own listeners go when the game does (js/lifetime.js ends it: no reloads, one page runs game
  // after game), the menus' stay)
  const subs = new Map();
  function compute() {
    const screen = screenOf(), up = [];
    for (const L of LAYERS) { let on = false; try { on = L.test(); } catch (e) {} if (on) up.push(L); }
    // (the title's boxes only count over the menus; the game's only in a game: a pause menu left on from a game that's gone isn't a layer over the title)
    const live = up.filter(L => !L.game || screen === 'play');
    const top = live[0] || null;
    let state = top ? top.state : (SCREEN_STATE[screen] || (screen === 'play' ? 'play' : screen === 'poster' ? 'poster' : 'menu'));
    if ((!top || top.state === 'play') && screen === 'play') state = spectating() ? 'spectating' : reconnecting() ? 'reconnecting' : 'play';
    return { state, layer: top ? top.id : null, screen, layers: live.map(L => L.id) };
  }
  function sync() {
    const now = compute(), was = cur, h = document.documentElement;
    // (on the page every time, not only on a change: a game's end puts <html>'s attributes back as they were when it began)
    if (h.dataset.ui !== now.state) h.dataset.ui = now.state;
    if (h.dataset.uiLayer !== (now.layer || '')) h.dataset.uiLayer = now.layer || '';
    if (h.dataset.uiScreen !== now.screen) h.dataset.uiScreen = now.screen;
    const life = !!(window.__life && window.__life.active);
    if (lifeWas && !life) for (const [f, game] of subs) if (game) subs.delete(f);
    lifeWas = life;
    if (now.state === was.state && now.layer === was.layer && now.screen === was.screen && now.layers.join() === was.layers.join()) return cur;
    cur = now;
    // (the input: a box that blocks has gone (its last taps mustn't press what was under it: INPUT below); one that blocks
    // or takes the keyboard has come up (let go of everything held))
    const flag = (ids, k) => ids.some(id => LAYER[id] && LAYER[id][k]);
    if (flag(was.layers.filter(id => !now.layers.includes(id)), 'block')) closedAt = performance.now();
    const fresh = now.layers.filter(id => !was.layers.includes(id));
    if (now.screen === 'play' && (flag(fresh, 'block') || flag(fresh, 'keys'))) { stats.released++; try { dispatchEvent(new Event('rs-release')); } catch (e) {} }
    for (const f of [...subs.keys()]) { try { f(now, was); } catch (e) { console.warn('ui state', e); } }
    return cur;
  }
  const tick = () => { try { sync(); } catch (e) {} requestAnimationFrame(tick); };

  // THE CONTEXTUAL PROMPTS: things that ask you to do something where you are (FEED RONNIE on the title; the game's hints,
  // Run the Pub's big action button, TAP TO HEAR THE MUSIC). They only show in a state with prompts (the title page with
  // nothing over it, the game with nothing over it): the CSS below hides them anywhere else, and RSUI.allows('prompt') tells
  // the code not to make them. (A mode's own: add its selector here, or give the element the class rs-prompt.)
  const PROMPTS = { title: ['#feed-hint'], play: ['#hint', '#rp-act', '#mus-tap', '.rs-prompt'] };
  const css = document.createElement('style'); css.id = 'rsui-css';
  css.textContent = `/* THE UI STATE (js/uistate.js): contextual prompts only where they belong */
html:not([data-ui="title"]) :is(${PROMPTS.title.join(', ')}) { display: none !important; }
html:not([data-ui="play"]):not([data-ui="reconnecting"]) :is(${PROMPTS.play.join(', ')}) { visibility: hidden !important; pointer-events: none !important; }
/* the notifications bell (friends.js) is the title's own: not over a box that's up on it (only over its own list) */
html:not([data-ui="title"]):not([data-ui="notifications"]) #fr-bell { display: none !important; }`;
  (document.head || document.documentElement).appendChild(css);

  // THE INPUT (the brief's section 7). The game's own controls (GAME_CTL: the touch stick and buttons, the 3D view, the
  // prompts) only take a tap while nothing that blocks is up (LAYERS' block: the pause menu, the end of the game, the
  // shop, the emote wheel, the menus; not the READY card: the game carries on behind it), so a tap meant for a box never
  // presses the game under it, even where the game shows through:
  //   - a tap on one of them under a box that blocks does nothing (the box's own buttons work as ever, and a layer's
  //     `own` controls: the emote button that closes the wheel), nor does the click that follows it;
  //   - for CLOSE_MS after a box that blocks goes, a tap on them does nothing (closing it mustn't press what was under it;
  //     the stick's fine: walking off straight away presses nothing);
  //   - a tap outside a little pop-up (the room's list) closes it and does nothing else;
  //   - keys: under the pause menu the game's keys (GAME_KEY) do nothing (its arrows, Enter, Tab and Escape still work);
  //   - a box that blocks or takes the keyboard (the chat box) lets go of the stick, the look and any held key as it
  //     opens (the 'rs-release' event: touch.js), so nothing walks on under it.
  // (first on the page (this file loads before the game and fasttap.js), so it's always the first to see a tap)
  const GAME_CTL = '#touch, #app canvas, ' + PROMPTS.play.join(', '), CLOSE_MS = 280;
  const GAME_KEY = /^(Key[A-Z]|Digit\d|Numpad\d|Space|Shift(Left|Right)|Control(Left|Right))$/;
  const editable = (t) => !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable));
  let swallow = null;
  addEventListener('pointerdown', (e) => {
    const t = e.target; if (!t || !t.closest || !t.closest(GAME_CTL)) return;
    const s = sync(), up = s.layers.map(id => LAYER[id]).filter(Boolean);
    if (up.some(L => L.own && t.closest(L.own))) return;
    const pop = up.find(L => L.pop), shut = up.some(L => L.block) || (performance.now() - closedAt < CLOSE_MS && !t.closest('#stick'));      // (walking off straight away is fine: the stick presses nothing)
    if (!pop && !shut) return;
    e.stopImmediatePropagation(); e.preventDefault(); stats.blocked++;
    swallow = { x: e.clientX, y: e.clientY, until: performance.now() + 900 };
    if (pop && pop.dismiss && !shut) { try { pop.dismiss(); stats.dismissed++; } catch (er) {} }
  }, true);
  // (the click a stopped tap still makes: a button's click comes after its pointerdown, and stopping one doesn't stop the other)
  addEventListener('click', (e) => {
    if (!swallow || !e.isTrusted) return;
    if (performance.now() > swallow.until) { swallow = null; return; }
    if (Math.hypot(e.clientX - swallow.x, e.clientY - swallow.y) < 24) { e.stopImmediatePropagation(); e.preventDefault(); swallow = null; stats.clicks++; }
  }, true);
  addEventListener('keydown', (e) => {
    if (!GAME_KEY.test(e.code) || editable(e.target) || sync().state !== 'paused') return;
    e.stopImmediatePropagation(); stats.keys++;
  }, true);

  const RSUI = window.RSUI = {
    STATES: Object.keys(RULES), RULES, LAYERS, PROMPTS,
    get state() { return sync().state; },
    get layer() { return sync().layer; },
    get screen() { return sync().screen; },
    get layers() { return sync().layers.slice(); },
    get rules() { return RULES[sync().state] || RULES.menu; },
    is(state) { return sync().state === state; },
    allows(k) {
      const s = sync(), r = RULES[s.state] || RULES.menu;
      if (k === 'prompt') return !!r.prompts && !document.hidden;
      if (k === 'input') return r.input === 'game';
      if (k === 'chat') return !!r.chat;
      if (k === 'mic') return !!r.mic;
      if (typeof k === 'string' && k.startsWith('note:')) return r.notes.includes(k.slice(5));
      return false;
    },
    on(fn) { subs.set(fn, !!(window.__life && window.__life.active && window.__life.gameCalls())); return () => subs.delete(fn); },
    flag(name, on) { if (on) flags.add(name); else flags.delete(name); return sync(); },
    sync,
    dump() { const s = sync(); return { ...s, rules: RULES[s.state] || null, flags: [...flags], listeners: subs.size, gameListeners: [...subs.values()].filter(Boolean).length, input: { ...stats } }; },
  };
  // (worked out every frame, and at once whenever anything asks: a box that opens in a tap's handler is known before the
  // frame that shows it is drawn)
  if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', () => sync());
})();
