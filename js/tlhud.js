// THE TOP-LEFT HUD, mode by mode (2.31.171, the owner's picks from docs/mockups/topleft.html round 2): on a phone or a
// computer each of these games has its own box top left in place of the eat meter, drawn in the page (navy, brass and
// cream like the menus), not on the meter's canvas:
//   SUPERMARKET SWEEP  the time, the calories (and how many things that is), how near security is
//   IAN'S BARBECUE     the time, burgers fought off, hits on Ian; five KO stars and what he's fed you under them
//   DATE NIGHT         the time, Chloe's face and suspicion, your strikes; when it's time to eat the whole box turns
//                      green and says EAT NOW (the owner's note), amber when she's turning back
//   RUN THE PUB        the time, the takings, served and stars; the last three you've poured and who for under them
// (2.31.540: all four in one look, the owner's pick A of 2026-12-29. They were a price tag, a grill, a bar and a paper tab)
// The rest have theirs in their own files (eatoffhud.js, boss.js, imposter.js, prophunt.js, sndui.js); THE WHOLE SQUAD
// and FREE ROAM keep the eat meter (player.js drawWrist). A headset keeps its wrist box. main.js gives update() the
// state each frame (tlState); layout() in main.js treats this box as the top-left box (everything else goes under it).
// The look's shared bits (.tl-pn panel, .tl-pl pill, faces) are used by those other files too.
const CSS = `
#tl-hud { position: fixed; z-index: 20; left: max(10px, env(safe-area-inset-left)); top: max(10px, env(safe-area-inset-top)); display: none; pointer-events: none; transform-origin: 0 0; transform: scale(calc(var(--tls, 1) * var(--tlfit, 1)));      /* (--tlfit: main.js layout() shrinks it to clear the corner's buttons) */
  font-family: "Arial Black", Impact, Arial, sans-serif; color: #fff3d6; --navy: #14204f; --brass: #f0b440; --cream: #fff3d6; --red: #ff5252; --sage: #a8d08d; }
body.flat:not(.in-vr):not(.gameover):not(.paused) #tl-hud.on { display: block; }
@media (min-width: 900px) and (min-height: 600px) { #tl-hud { --tls: 1.3; } }
@media (max-height: 500px) { #tl-hud { --tls: 0.86; } }
#tl-hud .tl-b { position: absolute; }
.tl-sh { text-shadow: 0 2px 0 #000, 0 0 6px rgba(0,0,0,.7); }
.tl-pn { background: linear-gradient(180deg, rgba(34,53,138,.94), rgba(18,29,88,.94) 55%, rgba(6,10,34,.94)); border: 2px solid rgba(240,180,64,.8); border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,243,214,.12); }
.tl-pl { display: inline-flex; align-items: center; justify-content: center; gap: 4px; font: 900 11px "Arial Black", Arial, sans-serif; letter-spacing: .04em; padding: 3px 9px; border-radius: 999px; background: rgba(10,14,40,.9); border: 1.5px solid rgba(240,180,64,.6); color: #fff3d6; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,.35); }
.tl-pl svg, .tl-ic svg { width: 1.25em; height: 1.25em; display: block; flex: none; }
.tl-ic { display: inline-flex; vertical-align: middle; }
.tl-fc { display: inline-block; flex: none; border-radius: 50%; overflow: hidden; background: #2a3570; vertical-align: middle; box-sizing: border-box; }
.tl-fc img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tl-L { font: 900 10px "Arial Black", Arial, sans-serif; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }
.tl-S { font: 800 9px Arial, sans-serif; letter-spacing: .06em; white-space: nowrap; }
.tl-bar { position: relative; border-radius: 4px; background: rgba(255,243,214,.18); overflow: hidden; }
.tl-bar > b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: inherit; transition: width .35s ease-out; }
.tl-pips { display: inline-flex; gap: 3px; } .tl-pips i { width: 9px; height: 9px; border-radius: 50%; background: rgba(255,243,214,.22); box-shadow: 0 1px 0 #000; transition: background .3s; } .tl-pips i.on { background: var(--pc, #ff5252); }
@keyframes tlPop { 0% { transform: scale(1); } 35% { transform: scale(1.14); } 100% { transform: scale(1); } }
@keyframes tlBeat { 0%, 100% { transform: scale(1); } 30% { transform: scale(1.08); } }
@keyframes tlGlow { to { box-shadow: 0 0 0 3px rgba(255,82,82,.55), 0 4px 12px rgba(0,0,0,.45); } }
.tl-pop { animation: tlPop .4s cubic-bezier(.2,1.7,.4,1); }

/* THE FOUR GAMES' OWN BOXES, one look (the owner's pick A of 2026-12-29: they "look like they're from three different
   games"): navy boxes with a gold edge, the time in the first, the rest in the second, a number and what it is under it */
#tl-hud .g-row { display: flex; gap: 6px; } #tl-hud .g-b { position: relative; box-sizing: border-box; height: 54px; display: flex; align-items: center; border-radius: 15px; color: #fff6df;
  background: linear-gradient(180deg, #2a419f, #16226a 60%, #10184e); border: 2px solid #e0a53f; box-shadow: 0 0 0 1px #0a0b1f, 0 5px 12px rgba(3,4,22,.45); transition: background .2s, border-color .2s; }
#tl-hud .g-c { width: 88px; flex: none; justify-content: center; } #tl-hud .g-w { flex: 1; min-width: 0; padding: 0 4px; }
#tl-hud .g-k { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 0 5px; text-align: center; } #tl-hud .g-k + .g-k { box-shadow: -1.5px 0 0 -0.2px rgba(224,165,63,.5); }
#tl-hud .g-b b { font: 400 19px/1 "Archivo Black", "Arial Black", Arial, sans-serif; white-space: nowrap; font-variant-numeric: tabular-nums; text-shadow: 0 2px 0 rgba(6,8,32,.7); } #tl-hud .g-c b { font-size: 21px; }
#tl-hud .g-b small { font: 700 11px/1 Barlow, "Segoe UI", Arial, sans-serif; letter-spacing: .02em; text-transform: uppercase; white-space: nowrap; color: #dbe2fb; } #tl-hud .g-b small.am { color: #ffd166; }
#tl-hud .g-b .tl-bar { width: 78%; height: 4px; } #tl-hud .g-b.low { border-color: #ff6a5a; animation: tlGlow .5s ease-in-out infinite alternate; } #tl-hud .g-b.low b { color: #ffb0a6; } #tl-hud .g-b.tick b { animation: tlPop .3s; }
#tl-hud .g-s { position: relative; box-sizing: border-box; margin-top: 5px; min-height: 26px; padding: 4px 11px; display: flex; align-items: center; justify-content: space-between; gap: 8px; border-radius: 13px; color: #fff6df; background: rgba(16,24,78,.94); border: 1.5px solid rgba(224,165,63,.65); box-shadow: 0 0 0 1px #0a0b1f, 0 4px 9px rgba(3,4,22,.4); font: 700 12px/1 Barlow, "Segoe UI", Arial, sans-serif; }
#tl-hud .g-s > span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
/* SUPERMARKET SWEEP: how near security is */
#tl-hud .sw-pp { display: flex; gap: 2.5px; } #tl-hud .sw-pp i { width: 10px; height: 4px; border-radius: 2px; background: rgba(255,246,223,.24); } #tl-hud .sw-pp i.on { background: #ff6a5a; }
#tl-hud .near .sw-w { color: #ffc45a; } #tl-hud .close .sw-w { color: #ff8a7a; } #tl-hud .g-w.close { border-color: #ff6a5a; animation: tlGlow .45s ease-in-out infinite alternate; }
/* IAN'S BARBECUE: his knock-downs, the healthy ones you've been fed */
#tl-hud .bq-ko, #tl-hud .bq-fed { display: inline-flex; gap: 2px; font-size: 14.5px; } #tl-hud .bq-fed .tl-ic { opacity: .3; } #tl-hud .bq-fed .tl-ic.on { opacity: 1; } #tl-hud .bq-ko .tl-ic.on { animation: tlPop .5s; } #tl-hud .g-w.force { border-color: #ff6a5a; animation: tlGlow .45s ease-in-out infinite alternate; }
/* DATE NIGHT: Chloe's suspicion; EAT NOW turns the lot green */
#tl-hud .dn-box .g-w { padding: 0 8px 0 7px; gap: 8px; } #tl-hud .dn-box .tx { flex: 1; min-width: 0; display: grid; gap: 6px; } #tl-hud .dn-box .tx b { font-size: 15px; } #tl-hud .dn-box .tx .tl-bar { width: 100%; height: 8px; border-radius: 5px; }
#tl-hud .dn-box .xs { display: flex; gap: 3px; } #tl-hud .dn-box .xs i { font: 400 16px/1 "Archivo Black", "Arial Black", Arial, sans-serif; font-style: normal; color: #ff7a6a; text-shadow: 0 2px 0 rgba(6,8,32,.7); } #tl-hud .dn-box .xs i.off { color: #fff6df; opacity: .28; }
#tl-hud .dn-box.eat .g-b { background: linear-gradient(180deg, #c4ecaa, #8cc46c 60%, #5e9a44); border-color: #e9ffd9; } #tl-hud .dn-box.eat :is(b, small) { color: #0d2a0a; text-shadow: none; } #tl-hud .dn-box.eat { animation: tlPop .35s cubic-bezier(.2,1.7,.4,1); } #tl-hud .dn-box.eat .tl-bar { background: rgba(13,42,10,.25); } #tl-hud .dn-box.eat .tx b { font-size: 18px; }
#tl-hud .dn-box.eat .xs i { color: #8f1018; text-shadow: none; } #tl-hud .dn-box.eat .xs i.off { color: #0d2a0a; }
#tl-hud .dn-box.turn .g-b { background: linear-gradient(180deg, #ffd98a, #f0a83a 60%, #c07a1a); border-color: #fff6df; } #tl-hud .dn-box.turn :is(b, small) { color: #2a1606; text-shadow: none; } #tl-hud .dn-box.turn { animation: tlBeat .3s ease-in-out infinite; } #tl-hud .dn-box.turn .tx b { font-size: 12.5px; }
#tl-hud .dn-box.bust .g-b { background: linear-gradient(180deg, #ff7a70, #d8464a 60%, #8a1f2a); border-color: #fff6df; } #tl-hud .dn-box.bust small { color: #fff; } #tl-hud .dn-box:is(.turn,.bust) .xs i { color: #fff; } #tl-hud .dn-box:is(.turn,.bust) .xs i.off { color: #2a1606; }
/* RUN THE PUB: the last three you've poured, and who for */
#tl-hud .rp-tab { display: block; } #tl-hud .rp-tab .ln { display: flex; align-items: center; gap: 6px; height: 15.5px; white-space: nowrap; } #tl-hud .rp-tab .ln .tl-ic { font-size: 12px; }
#tl-hud .rp-tab .ln .d { overflow: hidden; text-overflow: ellipsis; } #tl-hud .rp-tab .ln .f { flex: 1; min-width: 8px; border-bottom: 1.5px dotted rgba(219,226,251,.35); } #tl-hud .rp-tab .ln .w { color: #ffd98f; max-width: 110px; overflow: hidden; text-overflow: ellipsis; }
#tl-hud .rp-tab .ln.bad { color: #ff9a8e; } #tl-hud .rp-tab .ln.bad .d { text-decoration: line-through; } #tl-hud .rp-tab .ln.new { animation: rpIn .45s ease-out; } @keyframes rpIn { from { opacity: 0; transform: translateX(-8px); } }
#tl-hud .rp-tab .none { color: #dbe2fb; height: 15.5px; line-height: 15.5px; }
#tl-hud .rp-st { display: inline-flex; align-items: center; gap: 2px; } #tl-hud .rp-st .tl-ic { font-size: 15px; }
@media (prefers-reduced-motion: reduce) { #tl-hud .g-b, #tl-hud .dn-box { animation: none !important; } }
`;
const I = () => window.Icons;
export const ic = (k, col) => { const S = I(); return S && S.ICONS[k] ? `<span class="tl-ic">${S.svg(k, col || '#fff3d6')}</span>` : ''; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = (id) => String(id || 'ronnie').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'ronnie';
// a face in a circle (the ink headshot, else the 3D portrait)
export const faceHTML = (id, s, bd = '2px solid #f0b440', extra = '') => { id = clean(id);
  return `<span class="tl-fc" style="width:${s}px;height:${s}px;border:${bd};${extra}"><img alt="" src="./assets/portraits/ink/${id}.webp${window.FACE_V || ''}" onerror="this.onerror=null;this.src='./assets/portraits/${window.FACE_D || ''}${id}.webp${window.FACE_V || ''}'"></span>`; };
export const clockText = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
let cssOn = false;
export function tlCSS() { if (cssOn && document.getElementById('tl-css')) return; cssOn = true;      /* (looked for on the page: a game ending takes its styles off, 2.31.261) */ const st = document.createElement('style'); st.id = 'tl-css'; st.textContent = CSS; document.head.appendChild(st); }

export class TopLeftHud {
  constructor() {
    tlCSS();
    this.el = document.createElement('div'); this.el.id = 'tl-hud'; this.el.setAttribute('aria-hidden', 'true'); document.body.appendChild(this.el);
    this.kind = null; this.keys = {};
  }
  // set an element's text / class / style only when it changes (the box is updated every frame)
  q(k) { return this.el.querySelector(`[data-k="${k}"]`); }
  txt(k, v) { const e = this.q(k); if (e && e.__t !== v) { e.__t = v; e.textContent = v; } return e; }
  html(k, v) { const e = this.q(k); if (e && e.__h !== v) { e.__h = v; e.innerHTML = v; return true; } return false; }
  cls(k, c, on) { const e = this.q(k); if (e) e.classList.toggle(c, !!on); return e; }
  css(k, p, v) { const e = this.q(k); if (e && e.style.getPropertyValue(p) !== v) e.style.setProperty(p, v); return e; }
  pop(k) { const e = this.q(k); if (!e) return; e.classList.remove('tl-pop'); void e.offsetWidth; e.classList.add('tl-pop'); }
  build(kind) {
    this.kind = kind; this.keys = {}; let h = '';
    const K = (v, l, x = '') => `<span class="g-k">${v}${l}${x}</span>`, clock = (x = '') => `<div class="g-b g-c" data-k="clk"><span class="g-k"><b data-k="clock">0:00</b><small>Left</small>${x}</span></div>`;
    if (kind === 'sweep') h = `<div class="g-row">${clock()}<div class="g-b g-w" data-k="sec">${K('<b data-k="kcal">0</b>', '<small data-k="items">Kcal</small>')}${K('<b class="sw-w" data-k="word">Far</b>', '<small data-k="seclab">Security</small>', '<span class="sw-pp" data-k="pips"></span>')}</div></div>`;
    else if (kind === 'bbq') h = `<div class="g-row">${clock()}<div class="g-b g-w" data-k="r">${K('<b data-k="dodged">0</b>', '<small>Fought off</small>')}${K('<b data-k="hits">0/15</b>', '<small data-k="hitlab">Hits on Ian</small>', '<span class="tl-bar"><b data-k="hb" style="width:0;background:linear-gradient(90deg,#ff8a3a,#ffb020)"></b></span>')}</div></div>
      <div class="g-s"><span>KO Ian <span class="bq-ko" data-k="ko"></span></span><span>Fed you <span class="bq-fed" data-k="fed"></span></span></div>`;
    else if (kind === 'date') h = `<div class="g-row dn-box" data-k="box">${clock()}<div class="g-b g-w">${faceHTML('chloe', 38, '2px solid #ffd98f')}<span class="tx"><b data-k="big">Watching</b><span class="tl-bar"><b data-k="bar" style="width:0"></b></span></span><span class="g-k" style="flex:none"><span class="xs"><i data-k="x0">X</i><i data-k="x1">X</i><i data-k="x2">X</i></span><small>Strikes</small></span></div></div>`;
    else if (kind === 'pub') h = `<div class="g-row">${clock('<span class="tl-bar"><b data-k="tb" style="width:100%;background:#a8d08d"></b></span>')}<div class="g-b g-w">${K('<b data-k="money">£0</b>', '<small>Takings</small>')}${K('<b data-k="served">0</b>', '<small>Served</small>')}${K('<b class="rp-st" data-k="stars"></b>', '<small data-k="wait">Stars</small>')}</div></div>
      <div class="g-s rp-tab" data-k="tab"><div data-k="lines"></div></div>`;
    this.el.innerHTML = h;
    this.el.style.width = h ? '302px' : '0'; this.el.style.height = '';      // (its size, for layout(): as tall as what's in it)
  }
  update(s) {
    const on = !!(s && s.kind);
    if (this.el.classList.contains('on') !== on) this.el.classList.toggle('on', on);
    if (!on) return;
    if (s.kind !== this.kind) this.build(s.kind);
    const K = this.keys, first = (k, v) => { const c = K[k] !== v; K[k] = v; return c; };
    const low = (at) => { const sec = Math.ceil(Math.max(0, s.t)); this.txt('clock', clockText(s.t)); this.cls('clk', 'low', s.t > 0 && s.t <= at); if (first('sec', sec) && sec <= at && sec > 0) { const c = this.q('clk'); c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } };
    if (s.kind === 'sweep') {
      const kc = Math.round(s.kcal); if (first('kc', kc)) { this.txt('kcal', kc.toLocaleString('en-GB')); if (kc > 0) this.pop('kcal'); }
      this.txt('items', s.items ? `Kcal, ${s.items} item${s.items === 1 ? '' : 's'}` : 'Kcal'); low(15); this.txt('seclab', s.caught ? `Caught ${s.caught}` : 'Security');
      if (first('near', s.sec)) { this.html('pips', Array.from({ length: 5 }, (_, i) => `<i class="${i < s.sec ? 'on' : ''}"></i>`).join('')); this.txt('word', ['Far', 'Far', 'Near', 'Near', 'Close', 'On you!'][s.sec] || 'Far'); this.cls('sec', 'near', s.sec >= 2 && s.sec < 4); this.cls('sec', 'close', s.sec >= 4); }
    } else if (s.kind === 'bbq') {
      low(30);
      if (first('d', s.fought)) { this.txt('dodged', String(s.fought)); if (s.fought) this.pop('dodged'); }
      if (first('fed', s.fed + '/' + s.feeds)) this.html('fed', Array.from({ length: s.feeds }, (_, i) => `<span class="tl-ic${i < s.fed ? ' on' : ''}">${I() ? I().svg('salad', i < s.fed ? '#ff7a6a' : '#fff3d6') : ''}</span>`).join(''));
      if (first('ko', s.ko + '/' + s.kos)) this.html('ko', Array.from({ length: s.kos }, (_, i) => `<span class="tl-ic${i < s.ko ? ' on' : ''}">${I() ? I().svg(i < s.ko ? 'star' : 'starOff', '#ffb84a') : ''}</span>`).join(''));
      this.txt('hits', s.gaveUp ? 'Done' : `${Math.min(s.hits, s.need)}/${s.need}`); this.txt('hitlab', s.gaveUp ? 'Ian gave up!' : 'Hits on Ian'); this.css('hb', 'width', (s.gaveUp ? 100 : Math.min(1, s.hits / Math.max(1, s.need)) * 100).toFixed(1) + '%');
      this.cls('r', 'force', !!s.force);
    } else if (s.kind === 'date') {
      const mode = s.bust ? 'bust' : !s.look ? (s.warn ? 'turn' : 'eat') : 'watch';
      if (first('m', mode)) { const b = this.q('box'); b.classList.remove('eat', 'turn', 'bust'); if (mode !== 'watch') b.classList.add(mode); this.txt('big', { watch: 'Watching', eat: 'EAT NOW!', turn: 'SHE’S TURNING!', bust: 'BUSTED!' }[mode]); }
      const k = Math.max(0, Math.min(1, s.k)), bg = mode === 'watch' ? 'linear-gradient(90deg,#ff7ab0,#c46ad8,#ff3b3b)' : mode === 'eat' ? '#0d2a0a' : '#2a1606';
      this.css('bar', 'width', (k * 100).toFixed(1) + '%'); this.css('bar', 'background', bg);
      for (let i = 0; i < 3; i++) this.cls('x' + i, 'off', i >= s.strikes);
      low(30);
    } else if (s.kind === 'pub') {
      this.txt('money', '£' + (s.money % 1 > 0.004 ? s.money.toFixed(2) : Math.round(s.money)));
      const lk = s.tab.map(r => r.n).join(',') + '|' + s.night;
      if (first('tab', lk)) { const last = s.tab.length ? s.tab[s.tab.length - 1].n : -1;
        this.html('lines', s.tab.length ? s.tab.map(r => `<div class="ln${r.bad ? ' bad' : ''}${r.n === last && this.keys.seen !== undefined ? ' new' : ''}">${r.guin ? ic('pint', '#ffd98f') : esc(r.icon || '')}<span class="d">${esc(r.name)}</span><span class="f"></span><span class="w">${esc(String(r.who || ''))}</span></div>`).join('') : `<div class="none">${esc(s.night[0] + s.night.slice(1).toLowerCase())}. Nothing poured yet</div>`);
        this.keys.seen = 1; }
      if (first('stars', s.rating.toFixed(1))) this.html('stars', `${Math.max(0, Math.min(5, s.rating)).toFixed(1)}<span class="tl-ic">${I() ? I().svg('star', '#ffc83d') : ''}</span>`);
      low(30); this.txt('served', String(s.served));
      const k = Math.max(0, Math.min(1, s.t / (s.total || 360))); this.css('tb', 'width', (k * 100).toFixed(1) + '%'); this.css('tb', 'background', s.t <= 30 ? '#ff5252' : k < 0.35 ? '#ffb020' : '#a8d08d');
      this.txt('wait', s.waiting > 0 ? `${s.waiting} waiting` : 'Stars'); this.cls('wait', 'am', s.waiting > 0);
    }
  }
}
