// THE 16 ATTACK CARDS, IN PIECES (js/attackcards.js moves them). Each card the owner picked (tools/menus/drafts/m5.mjs) taken apart into
// the bits that move by themselves: the ball, each letter, the strip. bake.mjs draws every piece at 3x and packs a person's into
// one webp (assets/cards/<attack>.webp), with where each one goes in js/attackcardart.js.
//   0, 0 is the middle of the card (195, 397 on a 390x844 phone). Inside a tilted group it's the group's own middle.
//   [name, svg]                 a drawing          [name, svg, [x, y]]   with the point it turns and squashes about
//   [name, { html }]            a pill or a plate
//   [name, { word, ... }]       a name, letter by letter: name0, name1... each an ink part (behind) and a face
//   [name, { img, ... }]        a photograph cut out (tools/cards/src)
import { INK, CR, rnd, G, sh, tx, big, rr2, clip, lg, rg, burst, dots5, torn, pth, spk, OL, OL2, rugby, laces, blades, bubs, canA, heart, sham, flames, broc, hook, appl, grid5, flash5, note5, jet, cres, cloud5 } from './draw.mjs';

const pill = (x, y, t, o = {}) => ({ html: `<div style="position:absolute;left:${x}px;top:${y}px;transform:translateX(-50%);font:700 ${o.s || 19}px/1 Barlow;white-space:nowrap;padding:9px 17px 10px;border-radius:30px;color:${o.c || CR};background:${o.bg};border:${o.bd || '2px solid #fff'};box-shadow:0 0 0 1.5px #0a0b1f,0 5px 10px rgba(3,4,22,.5)">${t}</div>` });
const plate = (x, y, n, l, o = {}) => ({ html: `<div style="position:absolute;left:${x}px;top:${y}px;transform:translateX(-50%);text-align:center;padding:${o.p || '9px 24px 11px'};border-radius:16px;background:${o.bg};border:3px solid ${o.e || '#e0a53f'};box-shadow:0 0 0 2px #0a0b1f,0 8px 16px rgba(3,4,22,.55);display:grid;gap:5px"><b style="font:400 ${o.s || 34}px/1 'Archivo Black';color:${CR};text-shadow:0 2px 0 rgba(6,8,32,.7);white-space:nowrap">${n}</b>${l ? `<span style="font:700 ${o.ls || 18}px/1 Barlow;color:${o.lc || '#ffd98f'};white-space:nowrap">${l}</span>` : ''}</div>` });
const word = (word, x, y, s, o = {}) => ({ word, x, y, s, o });

// a strip of paper torn all the way round: its white torn edge, then the colour
const paper = (w, y0, y1, seed, f, edge, inner = '') => {
  const side = (x, a, b, amp, sd) => { const R = rnd(sd), L = []; for (let y = a; b > a ? y < b : y > b; y += (b > a ? 1 : -1) * (7 + R() * 7)) L.push([x + (R() - .5) * amp, y]); return L; };
  const ring = (k, amp, sd) => `M${pth([...torn(-w + k, w - k, y0 + k, amp, sd), ...side(w - k, y0 + k + 8, y1 - k - 8, amp * 1.3, sd + 3), ...torn(-w + k, w - k, y1 - k, amp, sd + 5).reverse(), ...side(-w + k, y1 - k - 8, y0 + k + 8, amp * 1.3, sd + 8)])}z`;
  const b = ring(6, 7, seed + 9); return sh(`<path d="${ring(0, 9, seed)}" fill="${edge}"/><path d="${b}" fill="${f}"/>${clip(`<path d="${b}"/>`, inner)}`); };

// ---- TOMMY: a plain round cream ball and a cream strip
const [tb, tbf] = rg(['#fffaf0', '#f6e3ba', '#c99b5c'], .36, .3, .8), [ts, tsf] = lg(['#f9ecce', '#ecd6a6']);
const [cu, cuf] = lg(['#fffdf8', '#f3e6c8', '#b99b66'], [0, 0, 1, 0]);
const trip = [
  ['strip', ts + paper(236, -60, 52, 21, tsf, '#fffdf8', dots5(-240, -60, 480, 130, 22, 4, '#b98a48', .16))],
  ['curl', `${sh(`<path d="M-9 -64L-2 -57L-8 -48L0 -40L-7 -28L-1 -20L-8 -8L0 4L-6 14L-1 24L-8 34L-2 44L-9 54L11 57Q17 -4 11 -66z" fill="${cuf}"/>`)}${cu}`, [0, 0]], ['scrap', `<path d="M-7 -3L0 -7L7 -2L4 6L-5 5z" fill="#fffdf8" stroke="#d9c398" stroke-width="1"/>`, [0, 0]],
  ['swish', `<path d="M-186 -26q-9 16 -5 34M-172 -44q-8 6 -12 14" fill="none" stroke="#8a5a2a" stroke-width="5" stroke-linecap="round"/>`],
  ['ball', `${tb}${sh(`<circle r="52" fill="${tbf}" ${OL}/>`)}`, [0, 52]],
  ['marks', `${clip('<circle r="50"/>', `<g fill="none" stroke="#a9763a" stroke-width="3" opacity=".6"><path d="M-54 -26Q0 6 54 -26"/><path d="M-54 30Q0 -2 54 30"/></g>`)}`, [0, 0]],
  ['shine', `<path d="M-31 -18A36 36 0 0 1 -5 -36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".95"/>`],
  ['T', word('TOMMY', 52, 12, 56, { w: 210, c: '#6a3a14', s: '#d9b27a', ink: '#fffdf6' })],
  ['sub', tx(52, 42, 20, 'Here comes the ball', { b: 1, c: '#6a3a14' })],
];

// ---- NOAH: turf, a rugby ball
const tackle = [
  ['turf', `${sh(`${blades(-236, 236, -44, 28, 4, '#1c6e2c')}<path d="M-236 -48H236V34L${pth(torn(-236, 236, 48, 22, 9).reverse())}z" fill="#5b371b" ${OL2}/><path d="M-236 -48H236V24L${pth(torn(-236, 236, 30, 12, 19).reverse())}z" fill="#2f9540"/>${blades(-236, 236, -42, 20, 7, '#4fbb58')}`)}${Array.from({ length: 6 }, (_, i) => rr2(-226 + i * 77, -46, 38, 74, 0, '#fff', 'opacity=".08"')).join('')}`],
  ['ball', sh(rugby(66, 40)), [0, 0]], ['laces', laces(24), [0, 0]],
  ['N', word('NOAH', -52, 14, 62, { w: 210, s: '#8fc79a' })],
  ['pill', pill(-45, 0, 'Floored', { bg: '#5b371b', bd: '2px solid #fff3d6', s: 20 })],
  ['clod', `<path d="M-9 0L-3 -9L10 -4L7 7L-5 6z" fill="#5b371b" ${OL2} stroke-width="2.5"/>`, [0, 0]],
  ['blade', `<path d="M-2 12Q-8 0 1 -13Q8 0 4 12z" fill="#4fbb58" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`, [0, 0]],
];

// ---- AIDAN O: a bar towel, two pints
const PG = (() => { const w = 56, h = 92, t = w / 2, b = w * .37, R = rnd(8), fo = h * .2, [d, f] = lg([['#ffd25e', 0], ['#f3a51c', .6], ['#c46f08', 1]]);
  return { glass: `${d}<path d="M${-t} ${-h / 2 + fo * .4}L${-b} ${h / 2}Q0 ${h / 2 + 7} ${b} ${h / 2}L${t} ${-h / 2 + fo * .4}z" fill="${f}" ${OL}/><path d="M${-t * .72} ${-h * .22}L${-b * .72} ${h * .38}" stroke="#fff" stroke-width="${w * .07}" opacity=".5" stroke-linecap="round"/>${Array.from({ length: 13 }, () => `<circle cx="${((R() - .5) * w * .6).toFixed(1)}" cy="${(-h * .2 + R() * h * .62).toFixed(1)}" r="${(1.5 + R() * w * .02).toFixed(1)}" fill="#fff" opacity=".55"/>`).join('')}`,
    foam: `<path d="M${-t - 5} ${-h / 2 + fo * .55}C${-t - 14} ${-h / 2 - fo * .35} ${-t * .5} ${-h / 2 - fo * .55} ${-t * .3} ${-h / 2 - fo * .25}C${-t * .1} ${-h / 2 - fo * .8} ${t * .5} ${-h / 2 - fo * .7} ${t * .5} ${-h / 2 - fo * .2}C${t} ${-h / 2 - fo * .5} ${t + 14} ${-h / 2 + fo * .2} ${t + 4} ${-h / 2 + fo * .55}C${t * .8} ${-h / 2 + fo} ${t * .55} ${-h / 2 + fo * .7} ${t * .45} ${-h / 2 + fo * .8}C${t * .3} ${-h / 2 + fo * 1.5} ${t * .05} ${-h / 2 + fo * 1.3} 0 ${-h / 2 + fo * .85}C${-t * .3} ${-h / 2 + fo * 1.1} ${-t * .7} ${-h / 2 + fo * 1.1} ${-t - 5} ${-h / 2 + fo * .55}z" fill="#fffaf0" ${OL}/>` }; })();
const [tr, trf] = lg(['#c9b792', '#fffaf0', '#fffaf0', '#cdbb96'], [0, 0, 1, 0]);
const beer = [
  ['towel', `${sh(`<path d="M-186 -50Q-90 -66 0 -52T186 -54V50Q90 38 0 52T-186 50z" fill="#fffaf0" ${OL}/><path d="M-186 -34Q-90 -50 0 -36T186 -38V-24Q90 -36 0 -22T-186 -20zM-186 34Q-90 20 0 36T186 34V20Q90 8 0 22T-186 20z" fill="#e08c0c"/>${Array.from({ length: 11 }, (_, i) => `<path d="M-186 ${-46 + i * 9.4}h-9M186 ${-48 + i * 9.4}h9" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>`).join('')}`)}${tx(6, 15, 45, 'AIDAN O', { c: '#7c4502', w: 214 })}`],
  ['roll', `${tr}${sh(`<rect x="-15" y="-60" width="30" height="120" rx="13" fill="${trf}" ${OL}/><path d="M-13 -42H13V-27H-13zM-13 25H13V40H-13z" fill="#e08c0c"/><path d="M-6 -56V56" stroke="#a48c5e" stroke-width="2.5" opacity=".6"/>`)}`, [0, 0]],
  ['glass', sh(PG.glass), [0, 46]], ['foam', PG.foam, [0, -36]],
  ['drip', `<path d="M0 -8C6 0 7 3 7 6A7 7 0 0 1 -7 6C-7 3 -6 0 0 -8z" fill="#fffaf0" stroke="${INK}" stroke-width="2.5"/>`, [0, 0]],
  ['pill', pill(0, 0, 'One more, go on', { bg: 'linear-gradient(#e59a17,#a65f05)', bd: '2px solid #fffbe6', c: '#fff' })],
];

// ---- HARRY: his photo, the message, typing
const dating = [
  ['face', { face: 'harry', r: 40, bg: '#ff8fb0', e: '#fff' }],
  ['msg', `${sh(`<path d="M-103 -75H151Q177 -75 177 -49V-13Q177 13 151 13H-87L-121 27Q-107 11 -109 -5V-49Q-109 -75 -83 -75z" fill="#ff4f7e" ${OL}/>`)}${tx(35, 1, 19.5, 'is typing about an ex', { b: 1, c: '#fff' })}`, [-121, 27]],
  ['H', word('HARRY', 35, -25, 44, { w: 230, s: '#ffb0c6', c: '#fff' })],
  ['tray', sh(`<path d="M-83 27H37Q61 27 61 51V65Q61 89 37 89H-69L-103 101Q-91 87 -93 73V51Q-93 27 -69 27z" fill="#fff" ${OL}/>`), [-103, 101]],
  ['d0', '<circle r="11" fill="#f0285f"/>', [0, 0]], ['d1', '<circle r="11" fill="#ff7ba0"/>', [0, 0]], ['d2', '<circle r="11" fill="#ffc2d4"/>', [0, 0]],
  ['heart', heart(.55), [0, 8]],
];

// ---- ETHAN: a can, a wave of it
const pepsi = [
  ['wave', `${sh(`<path d="M-212 -41C-155 -79 -109 -31 -55 -51S45 -81 97 -47S177 -51 212 -70C238 -82 246 -58 234 -46C248 -30 246 10 234 30C242 54 226 68 205 67C165 87 125 49 67 69S-45 85 -91 65S-165 73 -212 59C-226 40 -226 -20 -212 -41z" fill="#1c4bc4" ${OL}/>`)}<path d="M-208 -24C-155 -59 -109 -11 -55 -31S45 -61 97 -27S177 -31 210 -48" fill="none" stroke="#fff" stroke-width="7" opacity=".9" stroke-linecap="round"/><path d="M-208 50C-155 63 -115 51 -91 53S-5 73 67 57S165 73 216 50" fill="none" stroke="#e5342c" stroke-width="12" stroke-linecap="round"/>${bubs(-115, -34, 300, 80, 24, 31, .6)}`],
  ['can', sh(canA(78, 136)), [0, 0]],
  ['pop', `${burst(0, 0, 15, 40, 9, '#e8f3ff', OL2)}${burst(0, 0, 7, 20, 9, '#fff')}`, [0, 0]],
  ['b0', `<circle r="9" fill="#e8f3ff" stroke="${INK}" stroke-width="2.5"/><path d="M-5 -1A5 5 0 0 1 0 -5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`, [0, 0]],
  ['b1', `<circle r="6" fill="#9fd0ff" stroke="${INK}" stroke-width="2.4"/><circle cx="-2" cy="-2" r="1.5" fill="#fff"/>`, [0, 0]],
  ['E', word('ETHAN', 43, 27, 54, { w: 240, s: '#6f9cf0', c: '#fff' })],
  ['pill', pill(43, 0, 'Fizzed', { bg: 'linear-gradient(#ee4a42,#a5140e)', c: '#fff', s: 21 })],
];

// ---- CONNOR: the three of him, clovers
const [gd, gdf] = lg(['#fff0b8', '#ffcf4d', '#d98a16']);
const jig = [
  ['disc', `${gd}${sh(clip('<circle r="138"/>', `${rr2(-138, -146, 92, 292, 0, '#169b62')}${rr2(-46, -146, 92, 292, 0, '#fdf8ec')}${rr2(46, -146, 92, 292, 0, '#ff883e')}`) + `<circle r="138" fill="none" ${OL} stroke-width="11"/><circle r="138" fill="none" stroke="${gdf}" stroke-width="5"/>`)}`, [0, 0]],
  ...['k1', 'k2', 'l1', 'l2', 'f2', 'g2', 'hc'].map(n => [n, { img: 'jig_' + n, k: 0.425, at: [213, 690] }]),
  ['swl', `<path d="M-137 -147q-14 10 -8 28M-155 -135q-10 8 -6 22" stroke="${CR}" stroke-width="5" stroke-linecap="round" fill="none"/>`],
  ['swr', `<path d="M137 -147q14 10 8 28M155 -135q10 8 6 22" stroke="${CR}" stroke-width="5" stroke-linecap="round" fill="none"/>`],
  ['clover', sham(.36, ['#9ff5bd', '#2fbf78', '#0f7f4b']), [0, 0]],
  ['plate', plate(0, 77, 'CONNOR', 'Fancy a jig?', { bg: 'linear-gradient(#1fae70,#0b5a38)' })],
];

// ---- LEWIS: SIUUU!
const siu = [
  ['wedge', sh(`<path d="M-216 -34L222 -87V67L-216 40z" fill="#c9221a" ${OL}/><path d="M-216 -34L222 -87V-73L-216 -22zM-216 40L222 67V53L-216 28z" fill="#046a38"/><path d="M-214 -21L220 -72M-214 27L220 52" stroke="#ffcc29" stroke-width="5"/>`)],
  ...[['S', -158, 40], ['I', -122, 48], ['U', -78, 60], ['U', -18, 74], ['U', 56, 92], ['!', 118, 104]].map(([c, x, s], i) => ['c' + i, big(x, s * .36 - 6, s, c, { s: '#b8860b', c: '#ffcc29', d: Math.round(s * .08) }), [x, s * .36 - 6]]),
  ['star', `<path d="M0 -10L2.9 -3.6L9.8 -2.9L4.7 1.8L6.1 8.6L0 5.2L-6.1 8.6L-4.7 1.8L-9.8 -2.9L-2.9 -3.6z" transform="scale(1.2)" fill="#ffcc29" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`, [0, 0]],
  ['plate', plate(-95, 59, 'LEWIS', '', { s: 30, p: '8px 18px 8px', e: '#ffcc29', bg: 'linear-gradient(#0a8a4b,#034526)' })],
];

// ---- IAN: the barbecue
const bbq = [
  ['legs', sh(`<path d="M-70 70L-98 148M70 70L98 148M0 92V140" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-70 70L-98 148M70 70L98 148" stroke="#8a93a8" stroke-width="6" stroke-linecap="round"/>`), [0, 148]],
  ['fa', flames(-112, 116, 14, 40, 6, 24), [0, 12]], ['fb', flames(-112, 116, 14, 44, 15, 24), [0, 12]],
  ['bowl', sh(`<path d="M-138 12H138C134 76 78 104 0 104S-134 76 -138 12z" fill="#c4260f" ${OL} stroke-width="5"/><path d="M-120 34C-108 70 -70 86 -40 90" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".45"/>${rr2(-148, 2, 296, 18, 9, '#dfe4ee', OL)}`), [0, 104]],
  ['lid', `${sh(`<path d="M-138 0C-134 -84 -70 -112 0 -112S134 -84 138 0z" fill="#d8321a" ${OL} stroke-width="5"/><path d="M-116 -26C-104 -66 -74 -84 -46 -92" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".6"/><path d="M-26 -112V-126Q-26 -134 -18 -134H18Q26 -134 26 -126V-112" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="M-26 -112V-126Q-26 -134 -18 -134H18Q26 -134 26 -126V-112" fill="none" stroke="#c98a4a" stroke-width="6"/>${big(4, -22, 74, 'IAN', { w: 170, s: '#ffb300' })}`)}`, [0, 0]],
  ['broc', sh(broc(.62), 'sh2'), [0, 22]],
  ['puff', `<circle r="17" fill="#fff" opacity=".9"/><circle cx="-13" cy="6" r="11" fill="#fff" opacity=".9"/><circle cx="13" cy="5" r="12" fill="#fff" opacity=".9"/>`, [0, 0]],
  ['ember', `<circle r="4" fill="#ffdf4a" stroke="#e23a1a" stroke-width="2.5"/>`, [0, 0]],
  ['pill', pill(0, 42, 'Fancy some veg?', { s: 20, bg: 'linear-gradient(#3a1408,#1b0a05)', bd: '2px solid #ffb300' })],
];

// ---- IAN: the fishing rod
const swell = (y, f, w = 150) => { let d = `M${-w} ${y}`; for (let x = -w; x < w; x += 36) d += 'q18 -14 36 0'; return `<path d="${d}V${y + 112}H${-w}z" fill="${f}"/>`; };
const rod = [
  ['sky', `${sh(`<circle r="128" fill="#7fd3ff" ${OL}/>`)}<circle cx="70" cy="-76" r="26" fill="#fff6c9"/>`, [0, 0]],
  ['w0', swell(26, '#2c9ddb')], ['w1', `${swell(37, '#0a7cc0')}<path d="M-150 61${'q18 -10 36 0'.repeat(9)}" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>`],
  ['ring', `<circle r="128" fill="none" ${OL}/>`, [0, 0]],
  ['ian', { img: 'ian_c', k: 280 / 634, at: [150, 628], flip: 1 }, 0],
  ['rod', `<path d="M-14 34L0 0C16 -62 50 -120 126 -140" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-14 34L0 0C16 -62 50 -120 126 -140" fill="none" stroke="#c98a4a" stroke-width="5" stroke-linecap="round"/><path d="M-14 34L-2 6" stroke="#5a3015" stroke-width="7" stroke-linecap="round"/>`, [0, 0]],
  ['reel', `<circle r="9" fill="#cfd6e4" ${OL2}/><path d="M0 0L9 -9" ${OL2} stroke-width="3.5"/><circle cx="10" cy="-10" r="3.5" fill="#5a3015" stroke="${INK}" stroke-width="2"/>`, [0, 0]],
  ['line', `<path d="M0 0C30 28 14 108 2 202" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, [0, 0]],
  ['hook', sh(hook(.62), 'sh2'), [0, -30]],
  ['plate', plate(0, 0, 'IAN', 'You’re hooked', { s: 42, bg: 'linear-gradient(#0a9be6,#01325a)', e: '#fff', lc: '#fff', p: '9px 28px 12px' })],
  ['drop', `<path d="M0 -12C8 0 9 4 9 8A9 9 0 0 1 -9 8C-9 4 -8 0 0 -12z" fill="#7fd3ff" stroke="${INK}" stroke-width="3"/>`, [0, 0]],
];

// ---- CHLOE: a tape measure, an apple
const AP = 'M0 -26C-14 -42 -52 -34 -48 6C-44 44 -20 54 0 44C20 54 44 44 48 6C52 -34 14 -42 0 -26z', BT = [[50, -9, 15], [47, 13, 14]];
const bitten = `<mask id="btm"><rect x="-80" y="-80" width="160" height="160" fill="#fff"/>${BT.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('')}</mask><g mask="url(#btm)">${appl(1)}${clip(`<path d="${AP}"/>`, `<g fill="#fbf6d3" stroke="${INK}" stroke-width="0">${BT.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 9}"/>`).join('')}</g>`)}</g>${clip(`<path d="${AP}" stroke="#000" stroke-width="4"/>`, `<mask id="btn"><rect x="-80" y="-80" width="160" height="160" fill="#fff"/>${BT.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1.5}" fill="#000"/>`).join('')}</mask><g mask="url(#btn)" fill="none" stroke="${INK}" stroke-width="4">${BT.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`)}`;
const diet = [
  ['tape', `${sh(`<rect x="218" y="-60" width="17" height="116" rx="4" fill="#cfd6e4" ${OL}/><rect x="-224" y="-52" width="446" height="100" fill="#ffd22e" ${OL}/>`)}${Array.from({ length: 55 }, (_, i) => `<path d="M${-216 + i * 8} -50v${i % 5 ? 11 : 22}M${-216 + i * 8} 46v${i % 5 ? -11 : -22}" stroke="${INK}" stroke-width="${i % 5 ? 2 : 3}"/>`).join('')}<circle cx="227" cy="-2" r="3.5" fill="${INK}"/>`],
  ['C', word('CHLOE', -30, 21, 60, { w: 230, s: '#7cb93c' })],
  ['apple', sh(appl(1.05)), [0, 48]], ['bit', sh(`<g transform="scale(1.05)">${bitten}</g>`), [0, 48]],
  ['crumb', `<path d="M-5 -2L0 -6L6 -1L3 5L-4 4z" fill="#a8dc6a" stroke="${INK}" stroke-width="2"/>`, [0, 0]],
  ['crumb2', `<circle r="4" fill="#fbf6d3" stroke="${INK}" stroke-width="2"/>`, [0, 0]],
  ['pill', pill(0, 0, 'You’re on a diet', { bg: 'linear-gradient(#7cb93c,#3a7316)', s: 21 })],
];

// ---- AIDAN W: the heart monitor
const HB = 'M-215 4H-202L-194 -6L-186 4H-150L-138 -8L-126 4H-112L-98 40L-78 -96L-54 66L-38 4H-26', glow = (d) => `<path d="${d}" fill="none" stroke="#5fe39b" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#eafff2" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
const knee = [
  ['mon', `${sh(rr2(-230, -58, 460, 118, 0, '#062a1c', OL) + `<path d="M-226 -50H226M-226 52H226" stroke="#90caf9" stroke-width="4"/>`)}${grid5(-226, -48, 452, 98, 16, '#5fe39b', .2)}`, [0, 1]],
  ['trace', glow(HB)], ['flat', glow('M-215 4H-26')], ['dot', '<circle r="12" fill="#5fe39b" opacity=".35"/><circle r="8" fill="#eafff2"/>', [0, 0]],
  ['name', big(94, 4, 44, 'AIDAN W', { w: 164, s: '#2b9c5e', c: '#fff' }), [94, 4]], ['sub', tx(94, 38, 20.5, 'Ow. His knee', { b: 1, c: '#b9ffd6' })],
  ['beam', `<rect x="-226" y="-3" width="452" height="6" rx="3" fill="#eafff2"/>`, [0, 0]],
];

// ---- OLIVER: a strip of film. One length of it (375 wide, 15 holes): the frame with nothing on it yet, then a photo of him
const flash = [
  ['film', `<linearGradient id="fsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03041a" stop-opacity=".55"/><stop offset="1" stop-color="#03041a" stop-opacity="0"/></linearGradient><rect x="-140" y="70" width="375" height="16" fill="url(#fsh)"/><rect x="-140" y="-72" width="375" height="144" fill="#17181f"/>${Array.from({ length: 15 }, (_, i) => rr2(-134 + i * 25, -65, 13, 13, 3, '#fffaf0') + rr2(-134 + i * 25, 52, 13, 13, 3, '#fffaf0')).join('')}${rr2(-126, -44, 252, 88, 4, '#fffaf0')}`, 0, 'exact'],
  ['photo', { photo: 'oliver' }, [0, 0]], ['neg', `${rr2(-48, -44, 96, 88, 4, '#3a2416')}<path d="M-20 44V30Q-20 14 0 14T20 30V44z" fill="#7d5236"/><circle cy="-4" r="16" fill="#7d5236"/>`, [0, 0]],
  ['name', `${tx(0, 6, 46, 'OLIVER', { c: '#20222f', w: 220 })}${tx(0, 33, 19.5, 'Say cheese', { b: 1, c: '#a4730f' })}`, [0, 6]],
  ['flash', flash5(0, 0, 54), [0, 0]],
];

// ---- DYLAN: his plectrum, on the music
const sy = (x) => -1 + Math.sin((x + 195) / 62) * 17, along = (o, a, b, s) => { let d = ''; for (let x = a; s > 0 ? x <= b : x >= b; x += s) d += `L${x} ${(sy(x) + o).toFixed(1)}`; return d; };
const [pk, pkf] = rg(['#ffe07a', '#f2ab2c', '#b5650f'], .4, .25, .9);
const oasis = [
  ['staff', `${sh(`<path d="M-234 ${sy(-234) - 66}${along(-66, -230, 234, 8)}${along(62, 234, -234, -8)}z" fill="#fff6dc" ${OL}/>`)}${[-40, -20, 0, 20, 40].map(o => `<path d="M-232 ${sy(-232) + o}${along(o, -230, 232, 8)}" fill="none" stroke="#6b4a1a" stroke-width="2.5"/>`).join('')}`, 0, 'exact'],
  ['na', `<path d="M17 0V-46q14 7 10 22" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><ellipse rx="19" ry="16" transform="rotate(-14)" fill="#f2ab2c" ${OL2}/>`, [0, 15]],
  ['nb', `<path d="M-16 0V42" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse rx="19" ry="16" transform="rotate(-14)" fill="#2d2136" ${OL2}/>`, [0, 15]],
  ['pick', `${pk}${sh(`<path d="M0 -126C70 -126 138 -112 140 -72C142 -16 62 128 0 128S-142 -16 -140 -72C-138 -112 -70 -126 0 -126z" fill="${pkf}" ${OL} stroke-width="5"/>`)}<path d="M0 -112C62 -112 124 -100 126 -68C127 -20 54 112 0 112S-127 -20 -126 -68C-124 -100 -62 -112 0 -112z" fill="none" stroke="#fff3d6" stroke-width="3" opacity=".6"/><path d="M-112 -76Q-104 -96 -60 -100" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/>${big(0, -26, 54, 'DYLAN', { w: 214, s: '#9a5410' })}${tx(0, 10, 21, 'Sings you', { b: 1, c: '#3a1a04' })}${tx(0, 36, 25, 'Oasis', { c: '#3a1a04' })}${note5(4, 72, .8, '#3a1a04', 0)}`, [0, 128]],
];

// ---- ALFIE: the tactics board (the O and the Xs are drawn live, js/attackcards.js)
const nutmeg = [
  ['board', sh(`${rr2(-228, -70, 456, 140, 0, '#0c6b4f', OL)}<path d="M-226 -62H226M-226 62H226" stroke="#d9a35a" stroke-width="9"/><path d="M-226 -56H226M-226 56H226" stroke="${INK}" stroke-width="2.5"/>`)],
  ['run', `<g fill="none" stroke="#ffd166" stroke-linecap="round" stroke-width="5.5" opacity=".95"><path d="M-146 18C-124 -6 -104 10 -78 2S-50 -30 -34 -34" stroke-dasharray="1 11"/><path d="M-50 -40L-32 -35L-40 -18" stroke-linejoin="round"/></g>`],
  ['name', tx(80, 14, 58, 'ALFIE', { c: '#fff', w: 200, e: 'filter="url(#ink2)"' }), [80, 14]], ['sub', tx(80, 42, 21, 'Through your legs', { b: 1, c: '#ffd166' })],
  ['pea', `<circle r="9" fill="#fff" ${OL2}/><path d="M0 -4.4L4.2 -1.4L2.6 3.6H-2.6L-4.2 -1.4z" fill="${INK}"/>`, [0, 0]],
];

// ---- BEN: the plane
const turkey = [
  ['jet', `${sh(jet(.98))}${big(-4, 15, 62, 'BEN', { w: 170, s: '#7a0710', c: '#fff' })}${cres(150, -50, 11)}`, [0, 0]],
  ['cloud', cloud5(0, 0, 1.1), [0, 0]],
  ['gust', `<path d="M-40 0H40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>`, [0, 0]],
  ['pill', pill(0, 0, 'To Turkey we go', { s: 21, bg: '#fff', c: '#b8070f', bd: '3px solid #1b1433' })],
];

// ---- JOE: a dance floor, a mirror ball
const DC = ['#ff3fa4', '#36c5ff', '#69f0ae', '#ffd54f', '#2a0a4d', '#2a0a4d'], sq = (f) => Array.from({ length: 65 }, (_, i) => { const c = f(i, i % 13, Math.floor(i / 13)); return c ? rr2(-158 + (i % 13) * 25, -56 + Math.floor(i / 13) * 25, 22, 22, 3, c) : ''; }).join('');
const [jb, jbf] = lg(['#8a2bc0', '#1a0633'], [0, 0, .5, 1]), [mb, mbf] = rg(['#ffffff', '#c7a6ff', '#4a1a8a'], .35, .28, .85), inCard = (h) => clip(rr2(-157, -55, 316, 112, 20, '#000'), h), MR = 66, MC = 2 * MR / 9;
const spot = (c) => { const i = 'sp' + c.slice(1); return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".5" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse rx="44" ry="26" fill="url(#${i})"/>`; };
const worm = [
  ['floor', `${jb}${sh(`${rr2(-160, -58, 322, 118, 24, jbf)}${clip(rr2(-160, -58, 322, 118, 24, '#000'), `<g opacity=".5">${sq((i) => DC[Math.floor(rnd(i * 7 + 3)() * 6)])}</g><rect x="-160" y="-60" width="330" height="124" fill="#1a0633" opacity=".45"/>`)}${rr2(-160, -58, 322, 118, 24, 'none', `stroke="${INK}" stroke-width="9"`)}${rr2(-160, -58, 322, 118, 24, 'none', 'stroke="#69f0ae" stroke-width="5"')}`)}`, [0, 1]],
  ['la', inCard(`<g opacity=".85">${sq((i, x, y) => (x + y) % 2 === 0 && rnd(i * 5 + 1)() > .35 ? DC[(x + 2 * y) % 4] : 0)}</g>`)], ['lb', inCard(`<g opacity=".85">${sq((i, x, y) => (x + y) % 2 === 1 && rnd(i * 5 + 2)() > .35 ? DC[(x + 3 * y + 1) % 4] : 0)}</g>`)],
  ...['#ff3fa4', '#36c5ff', '#ffe36b'].map((c, i) => ['s' + i, spot(c), [0, 0]]),
  ['pole', `<path d="M0 -121V-60" stroke="${INK}" stroke-width="7"/><path d="M0 -121V-60" stroke="#cfd6e4" stroke-width="3"/>`],
  ['orb', `${mb}${sh(`<circle r="${MR}" fill="${mbf}" ${OL}/>`)}`, [0, 0]],
  ['bits', (() => { const R = rnd(9), C = ['#69f0ae', '#ff6ec7', '#fff59d', '#fff', '#64d3ff'], c = Array.from({ length: 81 }, () => R() > .62 ? C[Math.floor(R() * 5)] : 0); return Array.from({ length: 9 * 18 }, (_, i) => { const x = i % 18, y = Math.floor(i / 18), f = c[y * 9 + x % 9]; return f ? `<rect x="${(-MR + x * MC + 1).toFixed(1)}" y="${(-MR + y * MC + 1).toFixed(1)}" width="${(MC - 2).toFixed(1)}" height="${(MC - 2).toFixed(1)}" fill="${f}" opacity=".85"/>` : ''; }).join('') + `<path d="${Array.from({ length: 19 }, (_, k) => `M${(-MR + k * MC).toFixed(1)} ${-MR}V${MR}`).join('')}" stroke="${INK}" stroke-width="2" opacity=".55"/><rect x="${-MR}" y="${-MR}" width="${4 * MR}" height="${2 * MR}" fill="none"/>`; })(), 0, 'exact'],
  ['net', `<path d="${Array.from({ length: 8 }, (_, k) => `M${-MR} ${(-MR + (k + 1) * MC).toFixed(1)}Q0 ${(-MR + (k + 1) * MC + (k - 3.5) * MR * .05).toFixed(1)} ${MR} ${(-MR + (k + 1) * MC).toFixed(1)}`).join('')}" clip-path="url(#mrc)" stroke="${INK}" stroke-width="2" fill="none" opacity=".6"/><clipPath id="mrc"><circle r="${MR - 1}"/></clipPath><circle r="${MR}" fill="none" ${OL}/><path d="M-46 -22A51 51 0 0 1 -18 -48" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>`, [0, 0]],
  ['spk', spk(0, 0, 20), [0, 0]],
  ['J', word('JOE', 66, 8, 60, { w: 160, s: '#69f0ae', c: '#fff' })],
  ['sub', tx(66, 43, 21, 'Watch his worm', { b: 1, c: '#c9ffe2', k: 'rgba(20,4,40,.85)', kw: 5 })],
];

export const CARDS = { trip, tackle, beer, dating, pepsi, jig, siu, bbq, rod, diet, knee, flash, oasis, nutmeg, turkey, worm };

// ---- the one thing on the small card (somebody else's, in a room): a 48x48 drawing, kept as a drawing so it's sharp at any size
const Z = (h, s, x = 0, y = 0, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${s})">${h}</g>`;
export const MINI = {
  trip: Z(`${tb}<circle r="52" fill="${tbf}" stroke="${INK}" stroke-width="7"/><g fill="none" stroke="#a9763a" stroke-width="4" opacity=".6"><path d="M-48 -23Q0 6 48 -23"/><path d="M-44 27Q0 -2 44 27"/></g><path d="M-31 -18A36 36 0 0 1 -5 -36" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`, .38),
  tackle: Z(rugby(66, 40) + laces(24), .33, 0, 0, 24), beer: Z(PG.glass + PG.foam, .42, 0, 2, 8), dating: heart(.5), pepsi: Z(canA(78, 136), .31, 0, 0, 24),
  jig: Z(sham(.36), 1, -2, 0), siu: Z(`<path d="M-15 -62H17L9 18H-7zM-9 30H11V52H-9z" fill="${INK}" stroke="${INK}" stroke-width="16" stroke-linejoin="round"/><path d="M-15 -62H17L9 18H-7zM-9 30H11V52H-9z" fill="#ffcc29"/>`, .34, 0, 2, 6),
  bbq: Z(broc(.62), 1, 0, 1), rod: Z(hook(.62), .88, 8, 3), diet: Z(appl(1), .42, 1, 1), knee: Z(`<path d="M-54 6H-26L-14 40L2 -44L20 30L30 6H54" fill="none" stroke="${INK}" stroke-width="19" stroke-linejoin="round" stroke-linecap="round"/><path d="M-54 6H-26L-14 40L2 -44L20 30L30 6H54" fill="none" stroke="#5fe39b" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`, .37),
  flash: Z(`${burst(0, 0, 22, 60, 8, '#fff', `stroke="${INK}" stroke-width="6" stroke-linejoin="round"`, .2)}${burst(0, 0, 14, 38, 8, '#ffe27a', '', .59)}<circle r="13" fill="#fff"/>`, .36),
  oasis: Z(`${pk}<path d="M0 -126C70 -126 138 -112 140 -72C142 -16 62 128 0 128S-142 -16 -140 -72C-138 -112 -70 -126 0 -126z" fill="${pkf}" stroke="${INK}" stroke-width="18"/>${note5(6, -10, 2.6, '#3a1a04', 0)}`, .155, 0, 0, 9),
  nutmeg: `<g fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"><circle cx="-12" cy="9" r="6.500"/><path d="M4 -16l11 11M15 -16l-11 11"/></g><path d="M-3 8Q8 14 15 4M8 3L16 2L17 10" stroke="#ffd166" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`.replace('6.500', '6.5'),
  turkey: Z(jet(1), .118, 0, 1, -7), worm: Z(`${mb}<circle r="66" fill="${mbf}" stroke="${INK}" stroke-width="9"/>${[[-36, -20, '#69f0ae'], [6, -34, '#ff6ec7'], [-12, 4, '#fff59d'], [24, 0, '#64d3ff'], [-34, 26, '#fff'], [8, 30, '#ff6ec7']].map(([x, y, c]) => rr2(x, y, 17, 17, 2, c)).join('')}<path d="M-62 -22H62M-66 0H66M-60 24H60M-24 -62V62M0 -66V66M24 -62V62" stroke="${INK}" stroke-width="4" opacity=".5"/>`, .3),
};
