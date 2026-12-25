// THE TROPHIES PART OF THE SCORES PAGE (js/lobbyui.js fetches this file while you're on the title): how many
// you've got, and every one of them (js/trophies.js) in its game's list, with its picture (js/trophyart.js), what it's for and
// how far along you are. What you've done is js/progress.js's. Looks: css/trophies.css. Tests: tests/trophies.test.mjs
//   show(box, kit)   drawn into `box` (the lobby's own helpers in kit: its icons)
//   ahead(stop)      its looks and every picture, drawn beforehand and kept, a few at a time, till letGo(): a game's starting
//   pageCss()        this page's looks and the GUN CAMOS page's (js/camopage.js), fetched once
import { trophies, news, seen, sync } from './progress.js';
import { GROUPS, TIERS } from './trophies.js';
import { breath, late } from './breath.js';

let css = null, cssOK = false; export const cssIn = () => cssOK; export function pageCss() {
  return css || (css = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../css/trophies.css', import.meta.url).href + new URL(import.meta.url).search; l.onload = l.onerror = () => { cssOK = true; ok(); }; document.head.append(l); }));
}
const many = (n) => n.toLocaleString('en-GB'), pct = (h, n) => Math.floor(100 * h / n);
let box = null, kit = null, fresh = [], run = 0;
// every picture as it is now (got, or not yet), drawn once: its own little canvas, by which it is and whether it's got
const PICS = new Map(); let art = null; const artMod = () => art || import('./trophyart.js').then(M => { art = M.drawTrophy; }).catch(() => {});
const picOf = (t) => { const k = t.id + (t.got ? '' : ':no'); let p = PICS.get(k); if (!p) PICS.set(k, p = art(document.createElement('canvas'), t, t.got)); return p; };
export const artIn = () => Promise.all([pageCss(), artMod()]);
export async function ahead(stop = () => false) { await artIn(); for (const t of trophies()) { if (stop() || !art) return; if (late()) await breath(); picOf(t); } }
export const letGo = () => PICS.clear();
export async function show(b, k) {
  const first = !box || !box.isConnected; box = b; kit = k; if (!cssIn()) { await pageCss(); if (box !== b || !b.isConnected) return; }
  if (first) { fresh = news(); seen(x => !x.includes(':')); sync(); } for (const e of document.querySelectorAll('#lob .nav [data-a="tab:scores"] em, #lob [data-a="board:trophies"] .bdg')) e.hidden = true; draw();      // (looked at: the red numbers go)
}
function draw() {
  const L = trophies(), got = L.filter(t => t.got).length, card = (t) => `<div class="tr-c ${t.tier} ${t.got ? 'got' : ''}"><canvas data-t="${t.id}" width="128" height="128" role="img" aria-label="${TIERS[t.tier]}"></canvas><span><b>${t.name}</b><small>${t.how}</small>${t.got ? `<q>${t.joke}</q>` : `<span class="tr-p"><i class="pb"><u style="width:${pct(t.have, t.need)}%"></u></i><em>${many(t.have)}/${many(t.need)}</em></span>`}</span>${t.got && fresh.includes(t.id) ? '<i class="new">NEW</i>' : ''}</div>`;
  box.innerHTML = `<div class="pan tr-top"><h2>${got} OF ${L.length}</h2><i class="pb"><u style="width:${pct(got, L.length)}%"></u></i><div class="tr-n">${Object.entries(TIERS).map(([k, n]) => { const A = L.filter(t => t.tier === k); return `<span class="${k}"><i></i><b>${A.filter(t => t.got).length}/${A.length}</b>${n}</span>`; }).join('')}</div></div>` +
    GROUPS.map(([g, name]) => { const A = L.filter(t => t.grp === g); return `<h3 class="tr-h">${name}<em>${A.filter(t => t.got).length}/${A.length}</em></h3><div class="tr-g">${A.map(card).join('')}</div>`; }).join('');
  paint(L);
}
// (the pictures: the ones you're looking at at once, the rest a few at a time)
async function paint(L) {
  const me = ++run, by = Object.fromEntries(L.map(t => [t.id, t])), put = (c) => { const p = picOf(by[c.dataset.t]); c.getContext('2d').drawImage(p, 0, 0); }; if (!art) { await artMod(); if (!art || me !== run) return; }
  const all = [...box.querySelectorAll('canvas[data-t]')], H = innerHeight, seen = all.filter(c => c.getBoundingClientRect().top < H); for (const c of seen) put(c);
  for (const c of all) { if (seen.includes(c)) continue; if (late()) { await breath(); if (me !== run || !c.isConnected) return; } put(c); }
}
addEventListener('rs-rec', () => { if (box && box.isConnected && box.offsetWidth) draw(); });
