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
  //   notes:   the notification classes that may come up (NOTE, below); the rest wait in the queue
  const ALL_NOTES = ['contextual', 'info', 'objective', 'player', 'round', 'system', 'trophy', 'connection', 'critical'];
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
    settings:           R('none', 'menu', 'none', false, ['system', ...URGENT], false, false),
    leaderboards:       R('none', 'menu', 'none', false, ['system', ...URGENT], false, false),
    friends:            R('none', 'menu', 'none', false, ['system', ...URGENT], false, false),
    notifications:      R('none', 'menu', 'none', false, URGENT, false, false),
    username:           R('none', 'menu', 'none', false, URGENT, false, false),
    poster:             R('none', 'menu', 'corner', false, ['player', 'system', ...URGENT], true, true),
    play:               R('runs', 'game', 'full', true, ALL_NOTES, true, true),
    spectating:         R('runs', 'game', 'full', false, ['info', 'objective', 'player', 'round', 'system', 'trophy', ...URGENT], true, true),
    reconnecting:       R('runs', 'game', 'full', true, ['objective', 'round', 'system', ...URGENT], true, true),
    paused:             R('held', 'menu', 'none', false, ['system', ...URGENT], false, true),      // (system: what the menu's own buttons say back)
    chat:               R('runs', 'typing', 'full', false, ['objective', 'player', 'round', 'system', ...URGENT], true, true),
    'emote-select':     R('runs', 'pick', 'full', false, ['objective', 'round', ...URGENT], true, true),
    'weapon-select':    R('runs', 'menu', 'corner', false, ['round', 'system', ...URGENT], true, true),
    'mode-ui':          R('runs', 'menu', 'corner', false, ['round', 'system', ...URGENT], true, true),
    'ready-card':       R('runs', 'game', 'full', false, ['player', 'system', 'trophy', ...URGENT], true, true),      // (the game carries on behind the card: you can walk about)
    'round-transition': R('runs', 'none', 'corner', false, ['round', ...URGENT], true, true),
    'end-of-game':      R('none', 'menu', 'corner', false, ['player', 'system', 'trophy', ...URGENT], true, true),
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
    { id: 'film', game: true, state: 'round-transition', test: () => bodyHas('sd-film') },      // (its winning kill, seen again: sndreplay.js. A trophy won by it waits till it's over)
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
  const stats = { blocked: 0, dismissed: 0, clicks: 0, keys: 0, released: 0, notes: 0, shown: 0, merged: 0, dropped: 0, bumped: 0 };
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
    if (lifeWas && !life) { for (const [f, game] of subs) if (game) subs.delete(f); endGame(); }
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
    if (notes.length || queue.length) pump();      // (the notifications the new state allows, and where they go now)
    return cur;
  }
  const tick = () => { try { sync(); if (!host && document.body) hostEl(); } catch (e) {} requestAnimationFrame(tick); };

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
    const pop = up.find(L => L.pop), box = up.some(L => L.block), shut = box || (performance.now() - closedAt < CLOSE_MS && !t.closest('#stick'));      // (walking off straight away is fine: the stick presses nothing)
    if (!pop && !shut) return;
    e.stopImmediatePropagation(); e.preventDefault(); stats.blocked++;
    swallow = { x: e.clientX, y: e.clientY, t: e.timeStamp, until: performance.now() + 900 };
    if (pop && pop.dismiss && !box) {      // (just after another box closed too: on a slow phone the tap was thrown away and the list stayed up)
      try { pop.dismiss(); stats.dismissed++; } catch (er) {} }
  }, true);
  // (the click a stopped tap still makes: a button's click comes after its pointerdown, and stopping one doesn't stop the other)
  addEventListener('click', (e) => {
    if (!swallow || !e.isTrusted) return;
    const same = e.timeStamp > swallow.t - 50 && e.timeStamp - swallow.t < 900;      // (its own time: when that finger lifted, however late a busy page hands it over; as in fasttap.js)
    if (!same && performance.now() > swallow.until) { swallow = null; return; }
    if (Math.hypot(e.clientX - swallow.x, e.clientY - swallow.y) < 24) { e.stopImmediatePropagation(); e.preventDefault(); swallow = null; stats.clicks++; }
  }, true);
  addEventListener('keydown', (e) => {
    if (!GAME_KEY.test(e.code) || editable(e.target) || sync().state !== 'paused') return;
    e.stopImmediatePropagation(); stats.keys++;
  }, true);

  // THE NOTIFICATIONS (the brief's section 8). RSUI.notify(text, { cls, key, sub, ttl, stale }) -> its id. Each class (NOTE) has
  // its own look, time on the screen and importance:
  //   contextual  a nudge about where you are (a small pill)          info        something in the game
  //   objective   what to do now                                     player      someone joined, left, did something
  //   round       a round starting or ending (bigger)                system      what a setting or button did, voice chat
  //   connection  the line to the room (amber, a pulsing dot)        critical    something's gone wrong (red)
  //   trophy      a trophy or a gun camo earned (js/progress.js), with its own little picture (icon, tier): it waits its turn,
  //               however long that is, and never shows while an attack's scene is on (attackscene.js)
  // The rules:
  //   - only the classes the state allows come up (RULES notes: under the pause menu only what its own buttons say back,
  //     the connection and errors); the rest wait in the queue, and one that's waited longer than its class's `stale` is
  //     dropped (a nudge from before the pause menu never comes back);
  //   - at most cap() at once (2 on an upright phone, 3 on anything bigger, fewer if their region is short), the most
  //     important first, the rest queue;
  //   - the same note again (its key, or the same words) while it's up or queued: one note with a count (×2), its time
  //     starting again;
  //   - they stack down their region with one gap, fading and sliding a few pixels in and out: nothing else moves for them;
  //   - THE REGION is found round what's there: in a game, round everything main.js layout() has placed (handed over each
  //     time it runs: RSUI.room) and the rest of the HUD (RSUI.avoid), the first free band down from the top; in a menu,
  //     above, under or beside the box that's up, or over its heading, which makes way. In a game with no free band a note waits (only a connection warning or an
  //     error goes over something). main.js's 3D notes (the attack card, the banners) keep off them (NOTE_DOM 'rs-notes').
  // RSUI.status(key, text | null, o): a note that stays while something's true (RECONNECTING…), taken down with null.
  // RSUI.clear(key) takes one down; RSUI.notes() lists what's up and waiting (tests).
  const NOTE = {
    contextual: { pri: 2, ttl: 2200, stale: 500, look: 'pill' },
    info:       { pri: 3, ttl: 2600, stale: 4000, look: 'card' },
    player:     { pri: 4, ttl: 3200, stale: 6000, look: 'card' },
    system:     { pri: 4, ttl: 3200, stale: 3000, look: 'card' },
    trophy:     { pri: 4, ttl: 4600, stale: 0, look: 'card won' },
    objective:  { pri: 5, ttl: 3400, stale: 5000, look: 'card' },
    round:      { pri: 6, ttl: 2800, stale: 2500, look: 'big' },
    connection: { pri: 8, ttl: 9000, stale: 0, look: 'warn', over: true },
    critical:   { pri: 9, ttl: 7000, stale: 0, look: 'error', over: true },
  };
  const GAP = 6, NH = 48, notes = [], queue = []; let seq = 0, host = null, lay = null, space = null, avoidIds = [];
  const cap = () => (innerHeight > innerWidth && innerWidth < 760 ? 2 : 3);
  const noteCss = document.createElement('style'); noteCss.id = 'rsui-notes-css';
  noteCss.textContent = `/* THE NOTIFICATIONS (js/uistate.js RSUI.notify), in the menus' look */
#rs-notes { position: fixed; z-index: 97; pointer-events: none; left: 0; top: 0; width: 0; height: 0; }
#rs-notes .rs-note { position: absolute; left: 0; top: 0; box-sizing: border-box; max-width: 100%; display: flex; align-items: center; gap: 8px; padding: 8px 13px; border-radius: var(--m-r-btn, 14px);
  background: linear-gradient(180deg, #1a2870, #070c2a); border: 2px solid var(--m-brass, #f0b440); color: var(--m-cream, #f6e7c8); box-shadow: 0 6px 16px rgba(0,0,0,0.35);
  font: var(--m-w-row, 800) var(--m-fs-body, 13px)/1.25 var(--m-font, Arial, sans-serif); letter-spacing: .2px; text-align: left; overflow-wrap: anywhere; opacity: 0; transform: translate3d(var(--x, 0px), calc(var(--y, 0px) - 6px), 0) scale(.98);
  transition: opacity var(--m-t-state, .18s) ease, transform var(--m-t-in, .24s) var(--pop-ease, cubic-bezier(.2,.8,.2,1)); will-change: transform, opacity; }      /* (index.html's tokens) */
#rs-notes .rs-note.in { opacity: 1; transform: translate3d(var(--x, 0px), var(--y, 0px), 0); }
#rs-notes .rs-note.out { opacity: 0; transform: translate3d(var(--x, 0px), var(--y, 0px), 0) scale(.98); transition-duration: var(--m-t-out, .16s); }
#rs-notes .rs-note b { font: inherit; } #rs-notes .rs-note small { display: block; margin-top: 1px; font: 600 11px/1.2 Arial, sans-serif; color: var(--m-cream2, #c9d3ff); }
#rs-notes .rs-note em { font: normal 900 11px Arial, sans-serif; color: var(--m-ink, #0b1238); background: var(--m-brass, #f0b440); border-radius: 9px; padding: 1px 6px; margin-left: 6px; }
#rs-notes .rs-note.pill { padding: 6px 12px; border-radius: var(--m-r-chip, 12px); border-width: 1.5px; font-size: 12px; font-weight: 700; background: rgba(6,10,34,0.88); border-color: rgba(246,231,200,0.45); }
#rs-notes .rs-note.big { padding: 10px 16px; font: 900 16px/1.2 "Arial Black", Arial, sans-serif; border-width: 3px; }
#rs-notes .rs-note.warn { border-color: var(--m-brass, #f0b440); background: linear-gradient(180deg, rgba(92,58,8,0.96), rgba(40,24,4,0.96)); }
#rs-notes .rs-note.warn::before { content: ''; flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--m-brass, #f0b440); animation: rsnPulse 1s ease-in-out infinite; }
#rs-notes .rs-note.error { border-color: #ff6b5e; background: linear-gradient(180deg, rgba(120,24,24,0.97), rgba(54,8,8,0.97)); color: #fff; }
#rs-notes .rs-note.won { padding: 6px 14px 7px 7px; gap: 10px; box-shadow: 0 6px 16px rgba(0,0,0,.35), 0 0 0 3px rgba(240,180,64,.28); } #rs-notes .rs-note.won small { font-size: 12px; }
#rs-notes .won > i { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; box-shadow: 0 0 0 2px #0b1238; background: linear-gradient(135deg, #cfe0ff, #5a78d8 55%, #22358a); } #rs-notes .won > i svg { width: 22px; height: 22px; }
#rs-notes .won > .b { background: linear-gradient(135deg, #ffd9b0, #d98a4e 45%, #7c3d17); } #rs-notes .won > .s { background: linear-gradient(135deg, #fff, #b8c2d2 45%, #6b7488); } #rs-notes .won > .g { background: linear-gradient(135deg, #fff3c0, #f3b947 45%, #a8661a); }
#rs-notes .won > .p { background: linear-gradient(135deg, #fff, #bfe6fa 45%, #6f8fd0); } #rs-notes .won > .d { background: radial-gradient(circle at 35% 35%, #ffb35c, #7a2ce0 45%, #12062e 85%); }
.rsui-way { visibility: hidden !important; } #fv.rsui-way { visibility: visible !important; } #fv.rsui-way .fv-scr .hd h1 { visibility: hidden !important; }
@keyframes rsnPulse { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { #rs-notes .rs-note { transition: opacity .15s linear; transform: translate3d(var(--x, 0px), var(--y, 0px), 0) !important; } }`;
  (document.head || document.documentElement).appendChild(noteCss);
  const hostEl = () => { if (host && host.isConnected) return host; if (!document.body) return null; host = document.createElement('div'); host.id = 'rs-notes'; host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); return host; };
  const same = (a, o) => (o.key ? a.key === o.key : !a.key && a.cls === o.cls && a.text === o.text);
  function notify(text, o = {}) {
    const cls = NOTE[o.cls] ? o.cls : 'info', K = NOTE[cls], now = performance.now();
    const n = { id: ++seq, cls, key: o.key ? String(o.key) : '', text: String(text == null ? '' : text), sub: o.sub ? String(o.sub) : '', icon: o.icon || '', tier: o.tier || '', ttl: o.ttl || K.ttl, stale: o.stale != null ? o.stale : K.stale, pri: K.pri + (o.pri || 0), t: now, count: 1, el: null, stay: !!o.stay,
      game: !!(window.__life && window.__life.active && window.__life.gameCalls(/\/js\/uistate\.js/)) };      // (a game's notes go when it ends)
    stats.notes++;
    // (the same again: one note with a count, its time starting again; a status's update doesn't count)
    const up = notes.find(a => !a.leaving && same(a, n));
    if (up) { if (!o.quiet) { up.count++; stats.merged++; } up.until = now + n.ttl; up.stay = n.stay; up.text = n.text; up.sub = n.sub; draw(up); stack(); return up.id; }
    const wait = queue.find(a => same(a, n));
    if (wait) { if (!o.quiet) { wait.count++; stats.merged++; } wait.text = n.text; wait.sub = n.sub; wait.t = now; wait.stay = n.stay; return wait.id; }
    queue.push(n); later(); return n.id;
  }
  function clear(key) { key = String(key); for (let i = queue.length - 1; i >= 0; i--) if (queue[i].key === key) queue.splice(i, 1); for (const a of notes) if (a.key === key) leave(a); }
  const status = (key, text, o = {}) => (text == null || text === '' ? clear(key) : notify(text, { cls: 'connection', ...o, key, stay: true, quiet: true }));
  function draw(a) {
    const el = a.el; if (!el) return; const on = el.classList.contains('in');
    el.className = 'rs-note ' + a.cls + ' ' + NOTE[a.cls].look + (on ? ' in' : ''); el.textContent = '';
    if (a.icon && window.Icons) { const i = document.createElement('i'); i.className = a.tier; i.innerHTML = window.Icons.svg(a.icon); el.appendChild(i); }
    const t = document.createElement('div'), b = document.createElement('b'); b.textContent = a.text; t.appendChild(b);
    if (a.count > 1) { const c = document.createElement('em'); c.textContent = '×' + a.count; t.appendChild(c); }
    if (a.sub) { const s = document.createElement('small'); s.textContent = a.sub; t.appendChild(s); }
    el.appendChild(t);
  }
  function leave(a) {
    if (a.leaving) return; a.leaving = true; a.left = performance.now(); const el = a.el;
    const gone = () => { if (el) el.remove(); const i = notes.indexOf(a); if (i >= 0) notes.splice(i, 1); stack(); if (queue.length) pump(); };
    if (el && !a.hidden) { el.classList.remove('in'); el.classList.add('out'); setTimeout(gone, 190); } else gone();
  }
  // (several in one go (the same tick) are sorted together before any shows: the most important first, not the first called)
  let pumpQ = false; const later = () => { if (!pumpQ) { pumpQ = true; queueMicrotask(pump); } };
  // (a trophy: over the panel Imposter's and Prop Hunt's results are on, too: most of theirs are won as the game ends. It waits
  // while Search & Destroy says something big in that same place: a round won, the bomb down. In a game on an upright phone it
  // comes up on its own, above the middle of the screen, or not yet: topSpace)
  const may = (r, a) => (a.cls === 'trophy' ? !globalThis.RS_ATKSCENE && (bodyHas('sd-over') || !has('rs-words', 'in')) && (!upGame() || (!others() && !!topSpace())) && (r.notes.includes('trophy') || cur.layer === 'job') : r.notes.includes(a.cls));
  // what shows now: the most important of what's up and what's waiting, as many as the region holds; stale ones go
  function pump() {
    pumpQ = false; const now = performance.now(), r = RULES[cur.state] || RULES.menu;
    for (let i = queue.length - 1; i >= 0; i--) { const a = queue[i], st = a.stale; if (st && !a.stay && now - a.t > st) { queue.splice(i, 1); stats.dropped++; } }
    // (up but no longer allowed (the pause menu's opened over it): a nudge goes; anything else waits out of sight, its time running)
    for (const a of notes) if (!a.leaving && !a.hidden && !may(r, a)) { if (NOTE[a.cls].stale && NOTE[a.cls].stale < 1000) leave(a); else { a.hidden = true; if (a.el) a.el.classList.remove('in'); } }
    for (const a of notes) if (a.hidden && a.cls === 'trophy') a.until = now + a.ttl;      // (its time starts again: it's not a thing to miss)
    for (const a of notes) if (a.hidden && !a.leaving && may(r, a)) { a.hidden = false; if (a.el) a.el.classList.add('in'); }
    const up = notes.filter(a => !a.leaving && !a.hidden);
    if (queue.length || up.length > 1) {
      const R = where(), room = Math.max(1, Math.min(cap(), Math.floor((R.maxH + GAP) / (NH + GAP))));
      const wait = queue.filter(a => may(r, a) && (R.ok && !(R.on && a.cls === 'trophy') || NOTE[a.cls].over));      // (R.on: that room's on top of something. Nobody needs telling of a trophy that badly)
      // (among equals, what's up already stays: nothing flickers)
      const want = new Set([...up, ...wait].sort((a, b) => b.pri - a.pri || (b.el ? 1 : 0) - (a.el ? 1 : 0) || a.t - b.t).slice(0, room));
      // a more important one has come while the region's full: the least important up makes way (back to the queue, its time kept)
      for (const a of up) if (!want.has(a)) { if (a.el) a.el.remove(); a.el = null; notes.splice(notes.indexOf(a), 1); queue.push(a); stats.bumped++; }
      const h = hostEl();
      if (h) for (const a of wait) if (want.has(a)) {
        queue.splice(queue.indexOf(a), 1);
        a.el = document.createElement('div'); a.el.dataset.cls = a.cls; if (a.key) a.el.dataset.key = a.key; draw(a); h.appendChild(a.el); a.until = now + a.ttl; notes.push(a); stats.shown++;
        requestAnimationFrame(() => { if (a.el && !a.leaving && !a.hidden) a.el.classList.add('in'); });
      }
    }
    stack();
  }
  // the stack: the most important at the top, one gap between, each sliding to its place
  // (a box's heading that's made way for a note over it: where())
  let madeWay = []; const makeWay = (els) => { for (const e of madeWay) if (!els.includes(e)) e.classList.remove('rsui-way'); for (const e of els) e.classList.add('rsui-way'); madeWay = els; };
  function stack() {
    const h = host && host.isConnected ? host : null; if (!h) return;
    const vis = notes.filter(a => !a.leaving && !a.hidden).sort((a, b) => b.pri - a.pri || a.id - b.id);
    if (!vis.length) { makeWay([]); if (h.style.height !== '0px') h.style.height = '0px'; return; }
    const need = vis.reduce((s, a) => s + (a.el ? a.el.offsetHeight : NH) + GAP, -GAP);      // (a one-line note fits a heading's row a two-line one wouldn't: SOUND & FEEL's)
    const R = where(need); makeWay(R.way || []); h.style.left = Math.round(R.x) + 'px'; h.style.top = Math.round(R.y) + 'px'; h.style.width = Math.round(R.w) + 'px';
    let y = 0;
    for (const a of vis) { const el = a.el; if (!el) continue; el.style.maxWidth = Math.round(R.w) + 'px'; const w = el.offsetWidth, hh = el.offsetHeight;
      el.style.setProperty('--x', Math.round((R.w - w) / 2) + 'px'); el.style.setProperty('--y', Math.round(y) + 'px'); y += hh + GAP; }
    h.style.height = Math.max(0, Math.round(y - GAP)) + 'px';      // (the height of what's showing: the 3D notes keep off just that)
  }
  // WHERE THEY GO: { x, y, w, maxH, ok } (ok false: no free room, so only a connection warning or an error goes over something)
  const box = (e) => { if (!e || !e.isConnected) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return null; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; };
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  let topC = null, sideC = [0, 0]; const safeTop = () => { if (topC != null) return topC; if (!document.body) return 0; const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)'; document.body.appendChild(d);
    const c = getComputedStyle(d); topC = parseFloat(c.paddingTop) || 0; sideC = [parseFloat(c.paddingLeft) || 0, parseFloat(c.paddingRight) || 0]; d.remove(); return topC; };
  addEventListener('resize', () => { topC = null; space = null; stack(); });
  // (the first band from `from` down that's clear of `obs`, as wide as fits; narrower if the wide one only fits lower)
  function band(obs, from, lim) {
    const W = innerWidth, H = innerHeight; let best = null;
    for (const w0 of [380, 300, 240]) {
      const w = Math.min(w0, W - 16), x = (W - w) / 2; let y = from, ok = true;
      for (let i = 0; i < 16; i++) { const b = { left: x, right: x + w, top: y, bottom: y + NH }, hs = obs.filter(p => hit(b, p)); if (!hs.length) break; y = Math.max(...hs.map(p => p.bottom)) + GAP; if (y + NH > H - 8) { ok = false; break; } }
      const below = obs.filter(p => p.top >= y && p.left < x + w && p.right > x).map(p => p.top), floor = Math.min(below.length ? Math.min(...below) - GAP : H - 8, lim);
      const c = { x, y, w, maxH: Math.max(0, floor - y), ok: ok && floor - y >= NH - 4 };
      if (!best || (c.ok && (!best.ok || c.y < best.y))) best = c;
      if (c.ok && y + NH <= lim) break;
    }
    return best;
  }
  // in a game: round what layout() placed and the HUD's other boxes (worked out at most every 120ms, and only while a note's about)
  const upGame = () => innerHeight > innerWidth && innerWidth < 760 && inPlay(), inPlay = () => cur.screen === 'play' && !!lay && !BOXES[cur.layer] && !bodyHas('sd-over') && performance.now() - lay.at < 3000;
  const others = () => { const r = RULES[cur.state] || RULES.menu; return [...notes.filter(a => !a.leaving && !a.hidden), ...queue].some(a => a.cls !== 'trophy' && r.notes.includes(a.cls)); };
  // (a trophy on an upright phone: the first gap above the middle of the screen, over in a corner if that's where there is one,
  // with room for two lines when it's a narrow one; null: nowhere yet)
  let topAt = 0, topS = null;
  function topSpace() {
    const now = performance.now(); if (now - topAt < 120) return topS; topAt = now; topS = null;
    const obs = [...gameObs()[0], ...['sd-pop', 'sd-kill', 'sd-count'].map(id => box($(id))).filter(Boolean)], W = innerWidth, lim = innerHeight * 0.3, from = Math.max(10, safeTop()) + 4;
    for (const w0 of [380, 300, 250]) { const w = Math.min(w0, W - 16), nh = w < 330 ? NH + 20 : NH + 6;
      for (const x of [(W - w) / 2, 8 + sideC[0], W - 8 - w - sideC[1]]) { let y = from; for (let i = 0; i < 16; i++) { const hs = obs.filter(p => hit({ left: x, right: x + w, top: y, bottom: y + nh }, p)); if (!hs.length) break; y = Math.max(...hs.map(p => p.bottom)) + GAP; }
        if (y + nh <= lim && (!topS || y < topS.y)) topS = { x, y, w, maxH: Math.min(lim, ...obs.filter(p => p.top >= y && p.left < x + w && p.right > x).map(p => p.top - GAP)) - y, ok: true, in: 'top of the game' }; }
      if (topS) break; }
    return topS;
  }
  function gameObs() {
    const obs = [...lay.placed];
    for (const id of ['menu-btn', 'chat-btn', 'vc-bar', 'mp-chip', 'stick', 'btn-eat', 'btn-throw', 'btn-sprint', 'btn-emote', 'btn-zoom', 'btn-crouch', 'fv-score', 'sb-qc', 'tr-top', 'tr-map', ...avoidIds]) { if (id === 'rs-notes') continue; const r = box($(id)); if (r) obs.push(r); }
    // (fv-score, sb-qc, tr-top, tr-map: the matches' own bars, quick chat and the trolleys' map, js/fives, js/salad, js/trolley)
    if (cur.layer === 'job') for (const e of document.querySelectorAll('#imp-panel > *')) { const r = box(e); if (r) obs.push(r); }
    // (and the game's own big notes that are up already, the banner and the attack card (main.js RS.notes()): they keep off
    // the notifications, but one with nowhere else to go (Search & Destroy on a phone on its side) stayed on them; 2.31.369)
    const n0 = obs.length; try { for (const n of (window.RS && window.RS.notes ? window.RS.notes() : [])) if (/^(banner|attack card)/.test(n.k)) obs.push({ left: n.x0, top: n.y0, right: n.x1, bottom: n.y1 }); } catch (e) {}
    return [obs, n0];
  }
  function gameSpace() {
    const now = performance.now(); if (space && space.at >= lay.at && now - space.at < 1000) return space; if (space && now - space.at < 120) return space;
    const [obs, n0] = gameObs(), H = innerHeight, W = innerWidth, from = Math.max(lay.mid, Math.max(10, safeTop()) + 4), lim = H > W && W < 760 ? H * 0.7 : H * 0.6;
    space = band(obs, from, lim);
    if (!space.ok && obs.length > n0) { const s2 = band(obs.slice(0, n0), from, lim); if (s2.ok) space = s2; }      // (no room round them: they're the ones that move)
    space.at = now; space.in = 'game';
    return space;
  }
  // a game's end: between the receipt (RSUI.receipt: main.js placeReceipt says where it is) or Search & Destroy's own board and the
  // buttons, else beside it, else above it: never on it, or on a button
  function endSpace() {
    const W = innerWidth, H = innerHeight, sd = box($('sd-end')), rc = RSUI.receipt, m = sd || (rc && box($('over')) ? { left: rc[0], top: rc[1], right: rc[2], bottom: rc[3] } : null); if (!m) return null;
    const obs = [m, ...['over', 'menu-btn', 'chat-btn', 'vc-bar', 'mp-chip', 'ron-cap'].map(id => box($(id))).filter(Boolean)], top = Math.max(10, safeTop() + 6), u = band(obs, m.bottom + GAP, H - 4); if (u && u.ok && u.w > 280) return { ...u, in: 'under' };
    const wd = Math.min(340, W - m.right - 24 - sideC[1]); if (wd >= 200) { const x = W - 12 - sideC[1] - wd; let y = top; for (const p of obs.slice(1).sort((a, c) => a.top - c.top)) if (hit({ left: x, right: x + wd, top: y, bottom: y + NH + 14 }, p)) y = p.bottom + GAP; if (y + NH < H * 0.7) return { x, y, w: wd, maxH: H * 0.7 - y, ok: true, in: 'beside' }; }
    // (the receipt fills an upright phone from the corner's buttons down to PLAY AGAIN: a note goes beside PAUSE, over it)
    { const cor = obs.slice(1).filter(p => p.top < m.top && p.bottom > top), x = 12 + sideC[0], r = Math.min(W - 12 - sideC[1], ...cor.map(p => p.left - 8)); if (r - x >= 190 && m.top - top >= NH) return { x, y: top, w: Math.min(380, r - x), maxH: m.top - top - 4, ok: true, in: 'corner' }; }
    const a = band(obs, top, H - 4); return a && a.ok && a.maxH >= NH + 12 ? { ...a, in: 'above' } : null;
  }
  // in a menu: above the box that's up if there's room, else under it, else beside it, else over its own top with its
  // heading making way (a phone on its side: 2.31.369; a note there is what its own buttons say back, and short)
  const BOXES = { pause: '#pause .box, #pause > div', settings: '#settings .setbox', leaderboards: '#lb-modal > div', friends: '#fr-modal > div', 'room-sheet': '.rsheet.open', end: '#over > div, #over' };
  function where(need) {      // (need: the height of the notes up, measured (stack); not given, room for one of two lines)
    const W = innerWidth, H = innerHeight, top = Math.max(10, safeTop() + 6), w = Math.min(380, W - 16), x = (W - w) / 2;
    // (Search & Destroy's shop: the top of its showcase, under its hint line (DRAG TO TURN), so clear of the round's bar, the
    // gun's panel and every button: sndui.js)
    if (cur.layer === 'shop') { const st = box(document.querySelector('#sd-pick .stg')); if (st && st.width > 120) { const w2 = Math.min(380, st.width - 16);
      return { x: st.left + (st.width - w2) / 2, y: st.top + 20, w: w2, maxH: Math.max(NH, Math.min(NH * 2 + GAP, st.height * 0.3)), ok: true, in: 'shop' }; } }
    // (a match's own pages, js/fives, js/salad, js/trolley: edge to edge, so in its heading's row, the heading making way and the buttons either side of it left alone)
    { const hd = document.querySelector('#fv .fv-scr .hd'), hb = box(hd), h1 = hb && hd.querySelector('h1'); if (h1 && !BOXES[cur.layer] && hb.top < H * 0.2) { let x0 = Math.max(8, hb.left), x1 = Math.min(W - 8, hb.right); const y = Math.max(safeTop() + 4, Math.min(hb.top, hb.bottom - (need || 0)));
      for (const c of [...document.querySelectorAll('#fv .fv-scr .hd button, #menu-btn, #chat-btn, #vc-bar, #mp-chip')].map(box)) if (c && c.top < hb.bottom && c.bottom > y) { if (c.left + c.right < W) x0 = Math.max(x0, c.right + 8); else x1 = Math.min(x1, c.left - 8); }
      if (x1 - x0 >= 160) { const wd = Math.min(380, x1 - x0); return { x: (x0 + x1 - wd) / 2, y, w: wd, maxH: Math.max(hb.height, NH), ok: true, in: 'heading', way: [document.getElementById('fv')] }; } } }      // (the page's heading, whichever page it is: marked on the match's own box, as each page makes its heading again, which came up under the note for a moment)
    if (inPlay()) return (upGame() && !others() && [...notes, ...queue].some(a => a.cls === 'trophy') && topSpace()) || gameSpace();
    if (cur.layer === 'end' || bodyHas('sd-over')) { const e = endSpace(); if (e) return e; }      // (sd-over: Search & Destroy's and GUN GAME's own end screen)
    let b = null, be = null; const sel = BOXES[cur.layer];
    if (sel) for (const e of document.querySelectorAll(sel)) { const q = box(e); if (q && q.width > 40 && q.height > 40) { b = q; be = e; break; } }
    if (b) { if (b.top - top >= NH + 6) return { x, y: top, w, maxH: b.top - 6 - top, ok: true, in: 'above' };
      if (H - b.bottom - 14 >= NH + 6) return { x, y: b.bottom + 8, w, maxH: H - b.bottom - 16, ok: true, in: 'under' };
      // (no room above or under, as on a phone on its side: beside it, at the top of the wider side, as wide as that is)
      const l0 = Math.max(8, sideC[0] + 4), r1 = W - Math.max(8, sideC[1] + 4), sl = b.left - 8 - l0, sr = r1 - b.right - 8;
      if (Math.max(sl, sr) >= 160) { const wd = Math.min(380, Math.max(sl, sr)), bx = sr >= sl ? b.right + 8 : b.left - 8 - wd;
        const obs = ['menu-btn', 'chat-btn', 'vc-bar', 'mp-chip', 'net-stats', ...avoidIds].filter(id => id !== 'rs-notes').map(id => box($(id))).filter(Boolean); let y = top;      // (under what's in that corner)
        for (let i = 0; i < 8; i++) { const hs = obs.filter(p => hit({ left: bx, right: bx + wd, top: y, bottom: y + NH }, p)); if (!hs.length) break; y = Math.max(...hs.map(p => p.bottom)) + GAP; }
        if (y + NH <= H - 8) return { x: bx, y, w: wd, maxH: H - y - 10, ok: true, in: 'beside' }; }
      // (else over its own top, where its heading and the line under it make way while a note's there: nothing sits on
      // anything; as far down as its first button)
      const raw = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).display !== 'none' ? r : null; };
      const way = be ? [...be.querySelectorAll(':scope > :is(h1, h2, h3, .where, .sub), :scope > :is(.set-head, .phead) > h3')].filter(e => raw(e) && !e.querySelector('button, input, select')) : [];
      if (way.length) { const low = Math.max(...way.map(e => raw(e).top)), next = [...be.children].filter(e => !way.includes(e) && !e.contains(way[0]) && raw(e) && raw(e).top >= low).map(e => raw(e).top);
        const floor = (next.length ? Math.min(...next) : b.bottom) - 6, y = Math.max(top, Math.min(...way.map(e => raw(e).top)) - 2);
        // (narrower, still in the middle, if a button shares that row: the settings' X)
        let x0 = 8, x1 = W - 8; for (const c of [...be.querySelectorAll('button, input, select')].map(raw)) if (c && c.top < floor && c.bottom > y) { if (c.right <= W / 2) x0 = Math.max(x0, c.right + 8); else if (c.left >= W / 2) x1 = Math.min(x1, c.left - 8); else x1 = x0; }
        const hw = Math.min(w / 2, W / 2 - x0, x1 - W / 2);
        if (floor - y >= Math.min(NH - 4, need || NH) && hw >= 80) return { x: W / 2 - hw, y, w: hw * 2, maxH: floor - y, ok: true, in: 'over', way }; }
      return { x, y: top, w, maxH: NH * 2 + GAP, ok: true, in: 'over', on: true }; }
    const r = band([...document.querySelectorAll('#start > .screen.on > *, #cog, #fr-bell, #fr-open, #lb-open, #menu-btn, #chat-btn, #vc-bar')].map(box).filter(Boolean), top, H * 0.7);
    return r.ok ? { ...r, in: 'menu' } : { x, y: top, w, maxH: NH * 2 + GAP, ok: true, in: 'top' };
  }
  // (main.js layout(), in a game: everything it's placed, and where the middle lane ends; avoid(): the rest of the HUD's boxes)
  function room(placed, mid) { lay = { placed: placed || [], mid: mid || 0, at: performance.now() }; if (notes.length) stack(); }
  const avoid = (ids) => { avoidIds = [...new Set(ids || [])]; space = null; };
  setInterval(() => { if (!notes.length && !queue.length) return; const now = performance.now();
    for (const a of [...notes]) { if (!a.leaving && !a.stay && now > a.until) leave(a); else if (a.leaving && now - a.left > 600) { if (a.el) a.el.remove(); notes.splice(notes.indexOf(a), 1); } }      // (a leave whose timer a game's end took away)
    pump(); }, 200);
  // (a game's own notes, when it ends: RECONNECTING… from a room that's gone, a hint for a place that's gone)
  const endGame = () => { for (let i = queue.length - 1; i >= 0; i--) if (queue[i].game) queue.splice(i, 1); for (const a of notes) if (a.game) leave(a); };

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
    on(fn) { subs.set(fn, !!(window.__life && window.__life.active && window.__life.gameCalls(/\/js\/uistate\.js/))); return () => subs.delete(fn); },
    flag(name, on) { if (on) flags.add(name); else flags.delete(name); return sync(); },
    sync,
    NOTE, notify, clear, status, room, avoid,
    notes() { return [...notes.filter(a => !a.leaving).map(a => ({ id: a.id, cls: a.cls, key: a.key, text: a.text, sub: a.sub, count: a.count, up: !a.hidden })), ...queue.map(a => ({ id: a.id, cls: a.cls, key: a.key, text: a.text, sub: a.sub, count: a.count, up: false, queued: true }))]; },
    get noteSpace() { return where(); },
    dump() { const s = sync(); return { ...s, rules: RULES[s.state] || null, flags: [...flags], listeners: subs.size, gameListeners: [...subs.values()].filter(Boolean).length, input: { ...stats } }; },
  };
  // (worked out every frame, and at once whenever anything asks: a box that opens in a tap's handler is known before the
  // frame that shows it is drawn)
  if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', () => sync());
})();
