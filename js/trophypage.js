// THE TROPHIES PART OF THE SCORES PAGE (js/lobbyui.js fetches this file while you're on the title): how many
// you've got, and every one of them (js/trophies.js) in its game's list, with its picture (js/trophyart.js), what it's for and
// how far along you are. What you've done is js/progress.js's. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
//   show(box, kit)   drawn into `box` (the lobby's own helpers in kit: its icons)
//   nums()           what the lobby's other pages say about you: bites, wins, how many trophies, and your matches (js/lobbypages.js)
//   ahead(stop)      its looks and every picture, drawn beforehand and kept, a few at a time, till letGo(): a game's starting
//   pageCss()        this page's looks and the GUN CAMOS page's (js/camopage.js), fetched once
import { getJs } from './getjs.js';
import { trophies, news, seen, sync, rec } from './progress.js';
import { GROUPS, TIERS } from './trophies.js';
import { breath, late } from './breath.js';

let css = null, cssOK = false; export const cssIn = () => cssOK; export function pageCss() {
  return css || (css = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/trophies.css', import.meta.url).href + new URL(import.meta.url).search; l.onload = l.onerror = () => { cssOK = true; ok(); }; document.head.append(l); }));
}
const many = (n) => n.toLocaleString('en-GB'), pct = (h, n) => Math.floor(100 * h / n);
let box = null, kit = null, fresh = [], run = 0;
// every picture as it is now (got, or not yet), drawn once: its own little canvas, by which it is and whether it's got
const PICS = new Map(); let art = null; const artMod = () => art || getJs('trophyart.js').then(M => { art = M.drawTrophy; }).catch(() => {});
const picOf = (t) => { const k = t.id + (t.got ? '' : ':no'); let p = PICS.get(k); if (!p) PICS.set(k, p = art(document.createElement('canvas'), t, t.got)); return p; };
export const artIn = () => Promise.all([pageCss(), artMod()]);
export async function ahead(stop = () => false) { await artIn(); for (const t of trophies()) { if (stop() || !art) return; if (late()) await breath(); picOf(t); } }
export const letGo = () => PICS.clear();
export function nums() {
  const n = rec().n, v = (k) => n[k] || 0, L = trophies(), pick = (o) => Object.fromEntries(Object.entries(o).map(([k, q]) => [k, v(q)]));
  return { bites: v('bites'), wins: ['eatw', 'impw', 'impi', 'phw', 'bossw', 'fvw', 'ggw', 'sbw'].reduce((s, k) => s + v(k), 0), got: L.filter(t => t.got).length, of: L.length,
    own: { fives: [['GOALS', v('fvg')], ['ASSISTS', v('fva')], ['MEGS', v('fvm')], ['SAVES', v('fvs')], ['WINS', v('fvw')], ['GAMES', v('fvp')]], salad: [['GOALS', v('sbg')], ['ASSISTS', v('sba')], ['SAVES', v('sbs')], ['DEMOS', v('sbd')], ['WINS', v('sbw')], ['GAMES', v('sbp')]], gungame: [['GUNS EARNED', v('ggs')], ['BATTED', v('ggb')], ['WINS', v('ggw')], ['GAMES', v('ggp')]] },
    rec: { ...(v('fvp') && { fives: pick({ g: 'fvp', w: 'fvw', gl: 'fvg', as: 'fva', mg: 'fvm', sv: 'fvs' }) }), ...(v('sbp') && { salad: pick({ g: 'sbp', w: 'sbw', gl: 'sbg', as: 'sba', sv: 'sbs', dm: 'sbd', mvp: 'sbv', b: 'sbb' }) }) } };
}
export async function show(b, k) {
  const first = !box || !box.isConnected; box = b; kit = k; if (!cssIn()) { await pageCss(); if (box !== b || !b.isConnected) return; }
  if (first) { fresh = news(); seen(x => !x.includes(':')); sync(); } for (const e of document.querySelectorAll('#lob .nav [data-a="tab:scores"] em, #lob [data-a="board:trophies"] .bdg')) e.hidden = true; draw();      // (looked at: the red numbers go)
}
// (a name as it's said: only the first letter's a capital, and people, days and games keep theirs)
const NAMES = /\b(tyler|chester|rocket league|sunday|ronnie|tommy|lads|megs)\b/g, KEEP = { lads: 'lads', 'rocket league': 'ROCKET LEAGUE' }, soft = (s) => s.toLowerCase().replace(NAMES, (m) => KEEP[m] || m[0].toUpperCase() + m.slice(1)).replace(/\bi('m|'ve)?\b/g, (m) => 'I' + m.slice(1)).replace(/^./, (c) => c.toUpperCase());
function draw() {
  const L = trophies(), got = L.filter(t => t.got).length, bar = (h, n) => `<i class="pb"><u style="width:${pct(h, n)}%"></u></i>`;
  const card = (t) => `<div class="rr tr-c ${t.tier} ${t.got ? 'got on' : ''}"><canvas data-t="${t.id}" width="128" height="128" role="img" aria-label="${TIERS[t.tier]}"></canvas><span><b>${soft(t.name)}</b><small>${t.how}</small>${t.got ? `<q>${t.joke}</q>` : ''}${bar(t.have, t.need)}</span><em>${t.got ? 'DONE' : t.need > 99 ? many(t.have) : `${t.have}/${t.need}`}</em>${t.got && fresh.includes(t.id) ? '<i class="new">NEW</i>' : ''}</div>`;
  box.innerHTML = `<div class="pan tr-top"><h2>${got} OF ${L.length}</h2>${bar(got, L.length)}<div class="tr-n">${Object.entries(TIERS).map(([k, n]) => { const A = L.filter(t => t.tier === k); return `<span class="${k}"><i></i><b>${A.filter(t => t.got).length}/${A.length}</b>${n}</span>`; }).join('')}</div></div>` +
    GROUPS.map(([g, name]) => { const A = L.filter(t => t.grp === g); return `<div class="hl"><span>${name}</span><span>${A.filter(t => t.got).length} of ${A.length}</span></div><div class="tr-g">${A.map(card).join('')}</div>`; }).join('');
  paint(L);
}
// (the pictures: the ones you're looking at at once, the rest a few at a time)
async function paint(L) {
  const me = ++run, by = Object.fromEntries(L.map(t => [t.id, t])), put = (c) => { const p = picOf(by[c.dataset.t]); c.getContext('2d').drawImage(p, 0, 0); }; if (!art) { await artMod(); if (!art || me !== run) return; }
  const all = [...box.querySelectorAll('canvas[data-t]')], H = innerHeight, seen = all.filter(c => c.getBoundingClientRect().top < H); for (const c of seen) put(c);
  for (const c of all) { if (seen.includes(c)) continue; if (late()) { await breath(); if (me !== run || !c.isConnected) return; } put(c); }
}
addEventListener('rs-rec', () => { if (box && box.isConnected && box.offsetWidth) draw(); });
