// THE TROPHIES PART OF THE SCORES PAGE (js/lobbyui.js fetches this file when TROPHIES is pressed, and not before): how many
// you've got, and every one of them (js/trophies.js) in its game's list, with its picture (js/trophyart.js), what it's for and
// how far along you are. What you've done is js/progress.js's. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
//   show(box, kit)   drawn into `box` (the lobby's own helpers in kit: its icons)
//   pageCss()        this page's looks and the GUN CAMOS page's (js/camopage.js), fetched once
import { trophies, news, seen, sync } from './progress.js';
import { GROUPS, TIERS } from './trophies.js';

let css = null; export function pageCss() {
  return css || (css = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/trophies.css', import.meta.url).href + new URL(import.meta.url).search; l.onload = l.onerror = () => ok(); document.head.append(l); }));
}
const many = (n) => n.toLocaleString('en-GB'), pct = (h, n) => Math.floor(100 * h / n);
let box = null, kit = null, fresh = [], run = 0;
export async function show(b, k) {
  const first = !box || !box.isConnected; box = b; kit = k; await pageCss(); if (box !== b || !b.isConnected) return;
  if (first) { fresh = news(); seen(x => !x.includes(':')); sync(); } for (const e of document.querySelectorAll('#lob .nav [data-a="tab:scores"] em, #lob [data-a="board:trophies"] .bdg')) e.hidden = true; draw();      // (looked at: the red numbers go)
}
function draw() {
  const L = trophies(), got = L.filter(t => t.got).length, card = (t) => `<div class="tr-c ${t.tier} ${t.got ? 'got' : ''}"><canvas data-t="${t.id}" width="128" height="128" role="img" aria-label="${TIERS[t.tier]}"></canvas><span><b>${t.name}</b><small>${t.how}</small>${t.got ? `<q>${t.joke}</q>` : `<span class="tr-p"><i class="pb"><u style="width:${pct(t.have, t.need)}%"></u></i><em>${many(t.have)}/${many(t.need)}</em></span>`}</span>${t.got && fresh.includes(t.id) ? '<i class="new">NEW</i>' : ''}</div>`;
  box.innerHTML = `<div class="pan tr-top"><h2>${got} OF ${L.length}</h2><i class="pb"><u style="width:${pct(got, L.length)}%"></u></i><div class="tr-n">${Object.entries(TIERS).map(([k, n]) => { const A = L.filter(t => t.tier === k); return `<span class="${k}"><i></i><b>${A.filter(t => t.got).length}/${A.length}</b>${n}</span>`; }).join('')}</div></div>` +
    GROUPS.map(([g, name]) => { const A = L.filter(t => t.grp === g); return `<h3 class="tr-h">${name}<em>${A.filter(t => t.got).length}/${A.length}</em></h3><div class="tr-g">${A.map(card).join('')}</div>`; }).join('');
  paint(L);
}
// (the pictures, a few at a time)
async function paint(L) {
  const me = ++run, { drawTrophy } = await import('./trophyart.js'), by = Object.fromEntries(L.map(t => [t.id, t])); let t0 = performance.now();
  for (const c of [...box.querySelectorAll('canvas[data-t]')]) { if (performance.now() - t0 > 8) { await new Promise(r => setTimeout(r, 12)); t0 = performance.now(); } if (me !== run || !c.isConnected) return; const t = by[c.dataset.t]; drawTrophy(c, t, t.got); }
}
addEventListener('rs-rec', () => { if (box && box.isConnected && box.offsetWidth) draw(); });
