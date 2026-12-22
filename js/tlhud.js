// THE TOP-LEFT HUD, mode by mode (2.31.171, the owner's picks from docs/mockups/topleft.html round 2): on a phone or a
// computer each of these games has its own box top left in place of the eat meter, drawn in the page (navy, brass and
// cream like the menus), not on the meter's canvas:
//   SUPERMARKET SWEEP  option 4, the PRICE TAG: the calories as the price, a round time sticker, the security meter
//   IAN'S BARBECUE     option 5, the GRILL CLOCK: the clock on a grill, burgers fought off, five KO stars, the hits bar
//   DATE NIGHT         option 2, the SUSPICION BAR: Chloe's face and a bar from heart to eye; when it's time to eat the
//                      whole box turns green and says EAT NOW (the owner's note), red when she's turning back
//   RUN THE PUB        option 2, the BAR TAB: what you've poured and who for, the takings and stars, and the time big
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

/* SUPERMARKET SWEEP: the price tag */
#tl-hud .sw-tag { left: 0; top: 0; width: 206px; height: 76px; box-sizing: border-box; padding: 6px 12px 6px 36px; color: #14204f; border: 3px solid #14204f; border-radius: 6px 32px 32px 6px;
  background: linear-gradient(160deg, #ffd766, #f5c242 45%, #e0a92c); box-shadow: 0 4px 0 rgba(0,0,0,.55), inset 0 2px 0 rgba(255,255,255,.45); }
#tl-hud .sw-tag::before { content: ""; position: absolute; left: 10px; top: 26px; width: 14px; height: 14px; border-radius: 50%; background: #2a2030; border: 2px solid #14204f; box-shadow: inset 0 2px 0 rgba(0,0,0,.5); }
#tl-hud .sw-tag::after { content: ""; position: absolute; left: 6px; top: 4px; bottom: 4px; width: 0; border-left: 2px dashed rgba(20,32,79,.35); }
#tl-hud .sw-tag .k { display: flex; align-items: baseline; gap: 4px; font: 900 32px "Arial Black", Arial, sans-serif; line-height: 1; letter-spacing: -.5px; margin-top: 1px; }
#tl-hud .sw-tag .k small { font: 900 11px "Arial Black", Arial, sans-serif; }
#tl-hud .sw-st { left: 214px; top: 4px; width: 66px; height: 66px; border-radius: 50%; display: grid; place-items: center; transform: rotate(-8deg); box-shadow: 0 3px 0 rgba(0,0,0,.55);
  background: conic-gradient(var(--sc, #5aa0e0) calc(var(--k, 1) * 360deg), rgba(10,14,40,.85) 0); padding: 4px; box-sizing: border-box; }
#tl-hud .sw-st > div { width: 100%; height: 100%; border-radius: 50%; background: var(--sc, #5aa0e0); border: 2px solid #fff3d6; display: flex; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box; }
#tl-hud .sw-st b { font: 900 18px "Arial Black", Arial, sans-serif; line-height: 1; color: #fff; text-shadow: 0 2px 0 rgba(0,0,0,.45); }
#tl-hud .sw-st.low { --sc: #e0584f; animation: tlBeat .6s ease-in-out infinite; }
#tl-hud .sw-sec { left: 0; top: 86px; width: 206px; height: 28px; box-sizing: border-box; padding: 0 9px; display: flex; align-items: center; gap: 6px; }
#tl-hud .sw-sec .w { margin-left: auto; color: var(--sage); } #tl-hud .sw-sec.near .w { color: #ffb020; } #tl-hud .sw-sec.close .w { color: var(--red); }
#tl-hud .sw-sec.close { border-color: #ff5252; animation: tlGlow .45s ease-in-out infinite alternate; }

/* IAN'S BARBECUE: the grill clock */
#tl-hud .bq-gr { left: 0; top: 0; width: 92px; height: 92px; border-radius: 50%; padding: 5px; box-sizing: border-box; box-shadow: 0 4px 10px rgba(0,0,0,.6);
  background: conic-gradient(var(--gc, #f0b440) calc(var(--k, 1) * 360deg), rgba(10,14,40,.9) 0); }
#tl-hud .bq-gr > div { position: relative; width: 100%; height: 100%; border-radius: 50%; border: 2px solid #060a22; box-sizing: border-box; overflow: hidden; display: grid; place-items: center;
  background: repeating-linear-gradient(#2a2a2a 0 6px, #5a5a5a 6px 9px); }
#tl-hud .bq-gr > div::before { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at 50% 120%, rgba(255,120,40,.75), rgba(255,80,20,.25) 45%, transparent 70%); animation: bqFlame 1.1s ease-in-out infinite alternate; }
@keyframes bqFlame { from { opacity: .55; transform: translateY(3px); } to { opacity: 1; transform: none; } }
#tl-hud .bq-gr b { position: relative; font: 900 21px "Arial Black", Arial, sans-serif; line-height: 1; background: rgba(10,14,40,.88); padding: 4px 7px; border-radius: 7px; border: 1.5px solid rgba(240,180,64,.6); }
#tl-hud .bq-gr.low { --gc: #e0584f; } #tl-hud .bq-gr.low b { color: #ff8a80; animation: tlBeat .6s ease-in-out infinite; }
#tl-hud .bq-r { left: 70px; top: 4px; width: 232px; box-sizing: border-box; padding: 6px 10px 7px 30px; display: flex; flex-direction: column; gap: 4px; } #tl-hud .bq-gr { z-index: 1; }      /* (the grill sits on the edge of the navy board) */
#tl-hud .bq-r .row { display: flex; align-items: center; gap: 6px; }
#tl-hud .bq-d { font: 900 26px "Arial Black", Arial, sans-serif; line-height: 1; } #tl-hud .bq-d .tl-ic { font-size: 18px; }
#tl-hud .bq-fed { display: inline-flex; gap: 2px; font-size: 15px; } #tl-hud .bq-fed .tl-ic { opacity: .3; } #tl-hud .bq-fed .tl-ic.on { opacity: 1; }
#tl-hud .bq-ko { display: inline-flex; gap: 2px; font-size: 17px; } #tl-hud .bq-ko .tl-ic.on { animation: tlPop .5s; }
#tl-hud .bq-r.force .bq-h { animation: tlBeat .5s ease-in-out infinite; }

/* DATE NIGHT: Chloe's suspicion; EAT NOW turns the whole box green */
#tl-hud .dn-box { left: 0; top: 0; width: 290px; height: 62px; box-sizing: border-box; padding: 6px 10px; display: flex; align-items: center; gap: 9px; transition: background .2s, border-color .2s; }
#tl-hud .dn-box .tx { flex: 1; min-width: 0; }
#tl-hud .dn-box .big { display: none; font: 900 26px "Arial Black", Arial, sans-serif; line-height: 1; letter-spacing: .02em; }
#tl-hud .dn-box .row { display: flex; align-items: center; gap: 5px; margin-top: 5px; font-size: 15px; }
#tl-hud .dn-box .tl-bar { flex: 1; height: 10px; }
#tl-hud .dn-box.eat { background: linear-gradient(180deg, #b9e29c, #8cc46c 60%, #5e9a44); border-color: #e9ffd9; color: #0d2a0a; animation: tlPop .35s cubic-bezier(.2,1.7,.4,1); }
#tl-hud .dn-box.eat .big, #tl-hud .dn-box.turn .big, #tl-hud .dn-box.bust .big { display: block; } #tl-hud .dn-box.eat .lb, #tl-hud .dn-box.turn .lb, #tl-hud .dn-box.bust .lb { display: none; }
#tl-hud .dn-box.eat .tl-bar { background: rgba(13,42,10,.25); }
#tl-hud .dn-box.turn { background: linear-gradient(180deg, #ffd27a, #f0a83a 60%, #c07a1a); border-color: #fff3d6; color: #2a1606; animation: tlBeat .3s ease-in-out infinite; }
#tl-hud .dn-box.bust { background: linear-gradient(180deg, #ff7a70, #d8464a 60%, #8a1f2a); border-color: #fff3d6; color: #fff; }
#tl-hud .dn-pl { left: 0; top: 70px; display: flex; gap: 6px; }
#tl-hud .dn-pl .x { color: var(--red); } #tl-hud .dn-pl .x.off { opacity: .3; color: #fff3d6; }
#tl-hud .dn-pl .low { border-color: var(--red); color: #ff8a80; }

/* RUN THE PUB: the bar tab and the clock */
#tl-hud .rp-tab { position: relative; left: 0; top: 0; width: 172px; min-height: 108px; box-sizing: border-box; padding: 9px 10px 8px; color: #26304f; background: #fffbe9; box-shadow: 0 4px 10px rgba(0,0,0,.55);
  clip-path: polygon(0 4px,6% 0,12% 4px,18% 0,24% 4px,30% 0,36% 4px,42% 0,48% 4px,54% 0,60% 4px,66% 0,72% 4px,78% 0,84% 4px,90% 0,96% 4px,100% 0,100% 100%,0 100%); font: italic 700 12px Georgia, serif;
  background-image: linear-gradient(rgba(38,48,79,.06) 1px, transparent 1px); background-size: 100% 17px; }
#tl-hud .rp-tab .hd { font: 900 10px "Arial Black", Arial, sans-serif; letter-spacing: .08em; font-style: normal; display: flex; justify-content: space-between; }
#tl-hud .rp-tab hr { border: 0; border-top: 1.5px solid #26304f; margin: 3px 0 4px; }
#tl-hud .rp-tab .ln { display: flex; align-items: center; gap: 4px; height: 17px; white-space: nowrap; } #tl-hud .rp-tab .ln .tl-ic { font-size: 13px; }
#tl-hud .rp-tab .ln .d { overflow: hidden; text-overflow: ellipsis; max-width: 64px; } #tl-hud .rp-tab .ln .f { flex: 1; min-width: 6px; border-bottom: 1.5px dotted #9aa4c0; }
#tl-hud .rp-tab .ln .w { font-size: 10px; max-width: 52px; overflow: hidden; text-overflow: ellipsis; } #tl-hud .rp-tab .ln.bad { color: #b3121a; text-decoration: line-through; }
#tl-hud .rp-tab .ln.new { animation: rpIn .45s ease-out; } @keyframes rpIn { from { opacity: 0; transform: translateX(-8px); } }
#tl-hud .rp-tab .none { opacity: .6; height: 17px; }
#tl-hud .rp-tab .tot { display: flex; justify-content: space-between; font: 900 15px "Arial Black", Arial, sans-serif; font-style: normal; color: #14204f; }
#tl-hud .rp-tab .st { margin-top: 3px; display: flex; gap: 1px; font-size: 12px; }
#tl-hud .rp-clk { left: 180px; top: 0; width: 112px; height: 74px; box-sizing: border-box; padding: 5px 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
#tl-hud .rp-clk .t { font: 900 34px "Arial Black", Arial, sans-serif; line-height: 1; letter-spacing: -.5px; color: #fff; text-shadow: 0 2px 0 #000; font-variant-numeric: tabular-nums; }
#tl-hud .rp-clk .tl-bar { width: 100%; height: 6px; margin-top: 5px; }
#tl-hud .rp-clk.low { border-color: #ff5252; animation: tlGlow .5s ease-in-out infinite alternate; } #tl-hud .rp-clk.low .t { color: #ff8a80; }
#tl-hud .rp-clk.tick .t { animation: tlPop .3s; }
#tl-hud .rp-srv { left: 180px; top: 82px; }
/* (customers waiting: SERVED and WAITING on two lines, the clock's width, and the box a little taller to hold them. On one
   line it ran ~60px out of the box, under PAUSE/CHAT on a phone, where layout() couldn't see it; 2.31.403) */
#tl-hud .rp-srv .tl-pl.two { max-width: 112px; box-sizing: border-box; border-radius: 12px; padding: 3px 8px; } #tl-hud .rp-srv .sv { display: flex; flex-direction: column; line-height: 13px; }
#tl-hud.rp-two { min-height: 119px; }
`;
const I = () => window.Icons;
export const ic = (k, col) => { const S = I(); return S && S.ICONS[k] ? `<span class="tl-ic">${S.svg(k, col || '#fff3d6')}</span>` : ''; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = (id) => String(id || 'ronnie').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'ronnie';
// a face in a circle (the ink headshot, else the 3D portrait)
export const faceHTML = (id, s, bd = '2px solid #f0b440', extra = '') => { id = clean(id);
  return `<span class="tl-fc" style="width:${s}px;height:${s}px;border:${bd};${extra}"><img alt="" src="./assets/portraits/ink/${id}.webp${window.FACE_V || ''}" onerror="this.onerror=null;this.src='./assets/portraits/${id}.webp${window.FACE_V || ''}'"></span>`; };
export const clockText = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const pips = (n, of, col) => `<span class="tl-pips" style="--pc:${col}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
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
    if (kind === 'sweep') h = `<div class="tl-b sw-tag" data-k="tag"><div class="tl-L">IN YOUR TROLLEY</div><div class="k"><span data-k="kcal">0</span><small>KCAL</small></div><div class="tl-S" data-k="items"></div></div>
      <div class="tl-b sw-st" data-k="st"><div><b data-k="clock">1:30</b><span class="tl-S">LEFT</span></div></div>
      <div class="tl-b sw-sec tl-pn" data-k="sec"><span style="font-size:15px">${ic('guard', '#ff5252')}</span><span class="tl-L">SECURITY</span><span data-k="pips"></span><span class="tl-L w" data-k="word"></span></div>`;
    else if (kind === 'bbq') h = `<div class="tl-b bq-gr" data-k="gr"><div><b data-k="clock">0:00</b></div></div>
      <div class="tl-b tl-pn bq-r" data-k="r"><div class="row"><span class="bq-d tl-sh">${ic('burger')} <span data-k="dodged">0</span></span><span class="tl-L tl-sh">FOUGHT OFF</span><span class="bq-fed" data-k="fed"></span></div>
        <div class="row"><span class="tl-L tl-sh">KO IAN</span><span class="bq-ko" data-k="ko"></span></div>
        <div class="bq-h"><div class="tl-S tl-sh" data-k="hits"></div><div class="tl-bar" style="height:7px;margin-top:3px"><b data-k="hb" style="width:0;background:linear-gradient(90deg,#ff8a3a,#ffb020)"></b></div></div></div>`;
    else if (kind === 'date') h = `<div class="tl-b dn-box tl-pn" data-k="box">${faceHTML('chloe', 44, '2px solid #c46ad8')}<div class="tx"><div class="tl-L lb">CHLOE'S SUSPICION</div><div class="big" data-k="big">EAT NOW!</div>
        <div class="row"><span data-k="i0">${ic('heart', '#ff7ab0')}</span><div class="tl-bar"><b data-k="bar" style="width:0"></b></div><span data-k="i1">${ic('eye', '#ff5252')}</span></div></div></div>
      <div class="tl-b dn-pl"><span class="tl-pl">STRIKES <span class="x" data-k="x0">X</span><span class="x" data-k="x1">X</span><span class="x" data-k="x2">X</span></span><span class="tl-pl" data-k="clk">${ic('clock')}<span data-k="clock">0:00</span></span></div>`;
    else if (kind === 'pub') h = `<div class="tl-b rp-tab" data-k="tab"><div class="hd"><span data-k="night">TAB</span></div><hr><div data-k="lines"></div><hr><div class="tot"><span>TAKINGS</span><span data-k="money">£0.00</span></div><div class="st" data-k="stars"></div></div>
      <div class="tl-b rp-clk tl-pn" data-k="clk"><span class="tl-L" style="color:#f0b440">TIME LEFT</span><span class="t" data-k="clock">0:00</span><div class="tl-bar"><b data-k="tb" style="width:100%;background:#a8d08d"></b></div></div>
      <div class="tl-b rp-srv"><span class="tl-pl" data-k="srv"></span></div>`;
    this.el.innerHTML = h; this.el.classList.remove('rp-two');
    // (its size, for layout(): the boxes are absolutely placed, so the holder is sized to hold them)
    const S = { sweep: [282, 114], bbq: [302, 92], date: [290, 94], pub: [292, 0] }[kind] || [0, 0]; this.el.style.width = S[0] + 'px'; this.el.style.height = S[1] ? S[1] + 'px' : '';
  }
  update(s) {
    const on = !!(s && s.kind);
    if (this.el.classList.contains('on') !== on) this.el.classList.toggle('on', on);
    if (!on) return;
    if (s.kind !== this.kind) this.build(s.kind);
    const K = this.keys, first = (k, v) => { const c = K[k] !== v; K[k] = v; return c; };
    if (s.kind === 'sweep') {
      const kc = Math.round(s.kcal); if (first('kc', kc)) { this.txt('kcal', kc.toLocaleString('en-GB')); if (kc > 0) this.pop('tag'); }
      this.txt('items', `${s.items} ITEM${s.items === 1 ? '' : 'S'}${s.caught ? ` · CAUGHT ${s.caught}` : ''}`);
      this.txt('clock', clockText(s.t)); this.css('st', '--k', Math.max(0, Math.min(1, s.t / (s.total || 90))).toFixed(3)); this.cls('st', 'low', s.t > 0 && s.t <= 15);
      if (first('sec', s.sec)) { this.html('pips', pips(s.sec, 5, '#ff5252')); this.txt('word', ['FAR', 'FAR', 'NEAR', 'NEAR', 'CLOSE', 'ON YOU!'][s.sec] || 'FAR'); this.cls('sec', 'near', s.sec >= 2 && s.sec < 4); this.cls('sec', 'close', s.sec >= 4); }
    } else if (s.kind === 'bbq') {
      this.txt('clock', clockText(s.t)); this.css('gr', '--k', Math.max(0, Math.min(1, s.t / (s.total || 180))).toFixed(3)); this.cls('gr', 'low', s.t > 0 && s.t <= 30);
      if (first('d', s.fought)) { this.txt('dodged', String(s.fought)); if (s.fought) this.pop('dodged'); }
      if (first('fed', s.fed + '/' + s.feeds)) this.html('fed', Array.from({ length: s.feeds }, (_, i) => `<span class="tl-ic${i < s.fed ? ' on' : ''}">${I() ? I().svg('salad', i < s.fed ? '#ff5252' : '#fff3d6') : ''}</span>`).join(''));
      if (first('ko', s.ko + '/' + s.kos)) this.html('ko', Array.from({ length: s.kos }, (_, i) => `<span class="tl-ic${i < s.ko ? ' on' : ''}">${I() ? I().svg(i < s.ko ? 'star' : 'starOff', '#ff8a3a') : ''}</span>`).join(''));
      this.txt('hits', s.gaveUp ? 'IAN GAVE UP!' : `HITS ${Math.min(s.hits, s.need)} / ${s.need} TO KNOCK HIM DOWN`); this.css('hb', 'width', (Math.min(1, s.hits / Math.max(1, s.need)) * 100).toFixed(1) + '%');
      this.cls('r', 'force', !!s.force);
    } else if (s.kind === 'date') {
      const mode = s.bust ? 'bust' : !s.look ? (s.warn ? 'turn' : 'eat') : 'watch';
      if (first('m', mode)) { const b = this.q('box'); b.classList.remove('eat', 'turn', 'bust'); if (mode !== 'watch') b.classList.add(mode);
        this.txt('big', mode === 'eat' ? 'EAT NOW!' : mode === 'turn' ? 'SHE\'S TURNING!' : 'BUSTED!');
        this.html('i0', mode === 'eat' ? ic('burger') : ic('heart', '#ff7ab0')); this.html('i1', mode === 'eat' ? ic('eye', '#0d2a0a') : ic('eye', '#ff5252')); }
      const k = Math.max(0, Math.min(1, s.k)), bg = mode === 'watch' ? 'linear-gradient(90deg,#ff7ab0,#c46ad8,#ff3b3b)' : mode === 'eat' ? '#0d2a0a' : '#2a1606';
      this.css('bar', 'width', (k * 100).toFixed(1) + '%'); this.css('bar', 'background', bg);
      for (let i = 0; i < 3; i++) this.cls('x' + i, 'off', i >= s.strikes);
      this.txt('clock', clockText(s.t)); this.cls('clk', 'low', s.t > 0 && s.t <= 30);
    } else if (s.kind === 'pub') {
      this.txt('night', 'TAB · ' + s.night); this.txt('money', '£' + s.money.toFixed(2));
      const lk = s.tab.map(r => r.n).join(',');
      if (first('tab', lk)) { const last = s.tab.length ? s.tab[s.tab.length - 1].n : -1;
        this.html('lines', s.tab.length ? s.tab.map(r => `<div class="ln${r.bad ? ' bad' : ''}${r.n === last && this.keys.seen !== undefined ? ' new' : ''}">${r.guin ? ic('pint', '#14204f') : esc(r.icon || '')}<span class="d">${esc(r.name)}</span><span class="f"></span><span class="w">${esc(String(r.who || '').toUpperCase())}</span></div>`).join('') : '<div class="none">Nothing poured yet</div>');
        this.keys.seen = 1; }
      if (first('stars', s.rating.toFixed(1))) { const n = Math.max(0, Math.min(5, s.rating)); this.html('stars', [0, 1, 2, 3, 4].map(i => `<span class="tl-ic">${I() ? I().svg(i < Math.floor(n) || n - i >= 0.5 ? 'star' : 'starOff', '#d9901a') : ''}</span>`).join('')); }
      const sec = Math.ceil(Math.max(0, s.t)); if (first('sec', sec)) { this.txt('clock', clockText(s.t)); const c = this.q('clk'); if (c && sec <= 30 && sec > 0) { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } }
      this.cls('clk', 'low', s.t > 0 && s.t <= 30);
      const k = Math.max(0, Math.min(1, s.t / (s.total || 360))); this.css('tb', 'width', (k * 100).toFixed(1) + '%'); this.css('tb', 'background', s.t <= 30 ? '#ff5252' : k < 0.35 ? '#ffb020' : '#a8d08d');
      const two = s.waiting > 0; this.html('srv', two ? `${ic('pint', '#f0b440')}<span class="sv"><span>SERVED ${s.served}</span><span>${s.waiting} WAITING</span></span>` : `${ic('pint', '#f0b440')}SERVED ${s.served}`);
      this.cls('srv', 'two', two); if (this.el.classList.contains('rp-two') !== two) this.el.classList.toggle('rp-two', two);
    }
  }
}
