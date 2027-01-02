// ONLINE LEADERBOARDS: your best eat-off, supermarket sweep and Run the Pub nights go up on the room server's boards,
// with the name and character you play as online, plus RANKED EAT-OFF ratings. If the server doesn't have them (not
// switched on yet, or no internet), the game carries on exactly as before and the boards say so.
// PLAYER STATS (its second page): per USERNAME, what everyone's done in real games in a room (js/stats.js sends them; the
// friends server adds them up, server/worker.js statsIn; KICK ABOUT's and ROCKET LEAGUE's count played on your own too, OWN there): a board for each (the top 20 and where you are) and anyone's page
// (tap a name). Until the server has them they say "not switched on yet".
import { RELAY, devicePid } from './net.js';
import { rec } from './progress.js';
import { list as rivalList, totals as rivalTotals, KINDS as RIVAL_KINDS } from './rivals.js';

export const LB_NAMES = { eatoff: ['\uE00B', 'EAT-OFF'], sweep: ['\uE00C', 'SUPERMARKET SWEEP'], runpub1: ['\uE084', 'RUN THE PUB · QUIET NIGHT'], runpub: ['\uE017', 'RUN THE PUB · FRIDAY NIGHT'], runpub3: ['\uE062', 'RUN THE PUB · CUP FINAL'], ranked: ['\uE015', 'RANKED EAT-OFF'] };
const UNIT = { eatoff: (s) => s + ' pts', sweep: (s) => s.toLocaleString() + ' kcal', runpub1: (s) => '£' + s, runpub: (s) => '£' + s, runpub3: (s) => '£' + s, ranked: (s) => s + ' rating' };
const base = () => { let r = RELAY; try { r = window.__relay || new URLSearchParams(location.search).get('relay') || RELAY; } catch (e) {} return r.replace(/^ws/, 'http').replace(/\/$/, ''); };
const me = () => { let n = 'Ronnie', c = 'ronnie'; try { n = localStorage.getItem('rs_uname') || n; c = localStorage.getItem('rs_mp_char') || c; } catch (e) {} return { n, c, pid: scoreId() }; };
async function call(path, body) {
  try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(base() + path, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'text/plain' }, signal: ctl.signal } : { signal: ctl.signal });
    const j = r.ok ? await r.json() : null; clearTimeout(t); return j; } catch (e) { return null; }
}
// a finished game's score (only ever your best is kept); -> { rank, best } or null
// WHOSE ROW IS YOURS: somebody with a username is on the boards by their account, so it's the same one whichever device they're
// on (once the server signs people in by name: friends.js rs_srvin); anybody else by their device, as before. The rows this
// device had go over to the account the first time (server/worker.js lbMove)
const acct = () => { try { const c = localStorage.getItem('rs_fcode') || ''; return localStorage.getItem('rs_srvin') === '1' && localStorage.getItem('rs_uname') && !localStorage.getItem('rs_uname_want') && /^[A-HJ-NP-Z2-9]{6}$/.test(c) ? c.toLowerCase() : ''; } catch (e) { return ''; } };
export const scoreId = () => acct() || devicePid();
let moving = null;
const mine = () => { const a = acct(); try { if (!a || localStorage.getItem('rs_lbmoved') === a) return Promise.resolve(); } catch (e) { return Promise.resolve(); }
  const m = me(); return moving || (moving = call('/lb', { move: 1, pid: a, was: devicePid(), n: m.n, c: m.c }).then(r => { if (r && r.ok) try { localStorage.setItem('rs_lbmoved', a); } catch (e) {} moving = null; })); };
export async function submitScore(b, s) { if (!LB_NAMES[b] || !(s >= 0)) return null; await mine(); const m = me(); if (!m.pid) return null; return call('/lb', { b, s: Math.round(s), pid: m.pid, n: m.n, c: m.c }); }
export async function getBoard(b) { await mine(); const m = me(); return call(`/lb?b=${encodeURIComponent(b)}&pid=${m.pid || ''}`); }
// a ranked match's results (everyone's game sends the same match; it's counted once) -> rows with new ratings
// (one person on two devices in it: their better one)
export function postRanked(rows, match) { const by = new Map(); for (const r of rows) if (!by.has(r.pid) || r.s > by.get(r.pid).s) by.set(r.pid, r); return by.size < 2 ? Promise.resolve(null) : call('/rank', { rows: [...by.values()], match }); }

// ---- PLAYER STATS: the boards by game, [group, chip, [[board, chip, unit]]] (the boards are worker.js STAT_BOARDS)
export const ST_GROUPS = [
  ['all', 'ALL GAMES', [['wins', 'WINS', 'wins']]],
  ['snd', 'S&D', [['sd_w', 'WINS', 'wins'], ['sd_k', 'KILLS', 'kills'], ['sd_hs', 'HEADSHOTS', 'headshots'], ['sd_pl', 'PLANTS', 'plants'], ['sd_df', 'DEFUSES', 'defuses']]],
  ['gungame', 'GUN GAME', [['gg_w', 'WINS', 'wins'], ['gg_k', 'KILLS', 'kills'], ['gg_bt', 'BATTED', 'batted']]],
  ['imposter', 'IMPOSTER', [['im_cw', 'WINS AS THE FAITHFUL', 'wins'], ['im_iw', 'WINS AS THE IMPOSTER', 'wins']]],
  ['prophunt', 'PROP HUNT', [['ph_w', 'WINS', 'wins'], ['ph_f', 'PROPS FOUND', 'found']]],
  ['fives', 'KICK ABOUT', [['fv_w', 'WINS', 'wins'], ['fv_gl', 'GOALS', 'goals'], ['fv_mg', 'NUTMEGS', 'megs']]],
  ['salad', 'ROCKET LEAGUE', [['sb_w', 'WINS', 'wins'], ['sb_gl', 'GOALS', 'goals'], ['sb_sv', 'SAVES', 'saves'], ['sb_dm', 'DEMOS', 'demos'], ['sb_b', 'BEST MATCH', 'points']]],
  ['boss', 'BOSS FIGHT', [['boss_w', 'WINS', 'wins'], ['boss_dmg', 'DAMAGE', 'damage']]],
  ['eatoff', 'RANKED EAT-OFF', [['eo_w', 'WINS', 'wins']]],
];
// a player's page: each game's numbers [key, label, its board (for their place on it)]
const PAGE = [
  ['snd', 'SEARCH & DESTROY', [['g', 'GAMES'], ['w', 'WINS', 'sd_w'], ['k', 'KILLS', 'sd_k'], ['d', 'DEATHS'], ['kd', 'K/D'], ['hs', 'HEADSHOTS', 'sd_hs'], ['as', 'ASSISTS'], ['pl', 'PLANTS', 'sd_pl'], ['df', 'DEFUSES', 'sd_df'], ['mvp', 'ROUND MVPS']]],
  ['gungame', 'GUN GAME', [['g', 'GAMES'], ['w', 'WINS', 'gg_w'], ['k', 'KILLS', 'gg_k'], ['d', 'DEATHS'], ['kd', 'K/D'], ['hs', 'HEADSHOTS'], ['bt', 'BATTED', 'gg_bt']]],
  ['imposter', 'IMPOSTER', [['g', 'GAMES'], ['cw', 'WINS AS THE FAITHFUL', 'im_cw'], ['iw', 'WINS AS THE IMPOSTER', 'im_iw'], ['ig', 'TIMES THE IMPOSTER'], ['ik', 'KILLS'], ['jobs', 'JOBS DONE']]],
  ['prophunt', 'PROP HUNT', [['g', 'GAMES'], ['w', 'WINS', 'ph_w'], ['f', 'PROPS FOUND', 'ph_f'], ['sv', 'ROUNDS SURVIVED']]],
  ['fives', 'KICK ABOUT', [['g', 'GAMES'], ['w', 'WINS', 'fv_w'], ['gl', 'GOALS', 'fv_gl'], ['as', 'ASSISTS'], ['mg', 'NUTMEGS', 'fv_mg'], ['sv', 'SAVES'], ['mvp', 'MAN OF THE MATCH']]],
  ['salad', 'ROCKET LEAGUE', [['g', 'GAMES'], ['w', 'WINS', 'sb_w'], ['gl', 'GOALS', 'sb_gl'], ['as', 'ASSISTS'], ['sv', 'SAVES', 'sb_sv'], ['dm', 'DEMOS', 'sb_dm'], ['mvp', 'DRIVER OF THE MATCH'], ['b', 'BEST MATCH', 'sb_b']]],
  ['boss', 'BOSS FIGHT', [['g', 'GAMES'], ['w', 'WINS', 'boss_w'], ['dmg', 'DAMAGE', 'boss_dmg']]],
  ['eatoff', 'RANKED EAT-OFF', [['g', 'GAMES'], ['w', 'WINS', 'eo_w'], ['b', 'BEST SCORE'], ['e', 'TOTAL POINTS']]],
];
const OTHER = [['squad', 'THE WHOLE SQUAD'], ['runpub', 'RUN THE PUB'], ['bbq', "IAN'S BARBECUE"], ['sweep', 'SUPERMARKET SWEEP'], ['date', 'DATE NIGHT']];
const api = (body) => (window.RSFriends && window.RSFriends.api ? window.RSFriends.api(body) : Promise.resolve(null));
export const getStatBoard = (b) => api({ a: 'board', b });
export const getStats = (q) => api({ a: 'stats', ...(q || {}) });
const picOf = (p) => (window.RSFriends && window.RSFriends.picSrc ? window.RSFriends.picSrc(p.pic, p.id, p.c) : `./assets/portraits/ink/${p.c || 'ronnie'}.webp${window.FACE_V || ''}`);
const myName = () => { try { return (window.RSFriends && window.RSFriends.state && window.RSFriends.state.me && window.RSFriends.state.me.u) || ''; } catch (e) { return ''; } };
// KICK ABOUT and ROCKET LEAGUE: every match counts, on your own as well, from your own record (js/progress.js), once the server takes it that way (its heartbeat's rec: 3). Till a board's
// there, what you've done is counted on your own phone
const OWN = { fives: [['fvw', 'WINS'], ['fvg', 'GOALS'], ['fva', 'ASSISTS'], ['fvm', 'NUTMEGS'], ['fvs', 'SAVES'], ['fvp', 'MATCHES']], salad: [['sbw', 'WINS'], ['sbg', 'GOALS'], ['sba', 'ASSISTS'], ['sbs', 'SAVES'], ['sbd', 'DEMOS'], ['sbb', 'BEST MATCH']],
  gungame: [['ggw', 'WINS'], ['ggs', 'GUNS EARNED'], ['ggb', 'BATTED'], ['ggp', 'GAMES']] };
export const ownNums = (g) => { const n = rec().n; return (OWN[g] || []).map(([k, t]) => [t, n[k] || 0]); }, alone = (g) => (g === 'fives' || g === 'salad') && !!(window.RSFriends && window.RSFriends.state && window.RSFriends.state.recV >= 3);
const ownPage = (g) => { return `<div class="msg">This board isn't switched on yet (or you're offline). Yours are being kept on this phone.</div><div class="sp-card"><h4>YOURS SO FAR</h4><div class="sp-grid">${ownNums(g).map(([t, v]) => `<div><b>${v.toLocaleString()}</b><small>${t}</small></div>`).join('')}</div></div>`; };
// RIVALS, on your own page: kept on this phone (rivals.js), so they're there whatever the server says
const rivalsCard = () => { const L = rivalList().slice(0, 5); const safe = (t) => String(t).replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<div class="sp-card rivals"><h4>RIVALS</h4>${L.length ? L.map(r => { const T = rivalTotals(r), by = RIVAL_KINDS.filter(k => r.c[k[0]] || r.c[k[1]]).map(k => `${k[2]} ${r.c[k[0]] || 0}-${r.c[k[1]] || 0}`).join(' · ');
    return `<div class="riv"><div class="who"><b>${safe(r.u)}</b><span>YOU <em>${T.you}</em></span><span>THEM <em>${T.them}</em></span></div><small>${safe(by)}</small></div>`; }).join('') : '<p class="none">No grudges yet. Play your mates (with usernames) and they start here.</p>'}</div>`; };
const OFF = '<div class="msg">Player stats aren\'t switched on yet (or you\'re offline). They count games played in a room, by username.</div>';

// ---- the leaderboards screen (from the title screen): first = a board's name, 'stats' for PLAYER STATS
export function openBoards(first = 'eatoff') {
  let el = document.getElementById('lb-modal'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'lb-modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Leaderboards');
  el.innerHTML = `<style>
#lb-modal { position: fixed; inset: 0; z-index: 80; background: var(--m-scrim, rgba(4,8,30,0.9)); display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; animation: lbin .25s ease-out; }
@keyframes lbin { from { opacity: 0; transform: scale(0.96); } }
#lb-modal .box { width: min(560px, 100%); max-height: 100%; display: flex; flex-direction: column; background: var(--pop-bg, #101a5c); border: var(--m-edge-box, 4px solid #f0b440); border-radius: var(--m-r-box, 22px); box-shadow: var(--pop-shadow, 0 10px 40px rgba(0,0,0,0.6)); overflow: hidden; }      /* (index.html's tokens: the menus' look) */
#lb-modal h2 { min-height: 48px; margin: 6px 0 4px; text-align: center; font: 900 var(--m-fs-head, 26px)/1.15 "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-head, 0); color: var(--m-cream, #f0b440); text-shadow: var(--m-head-glow, 2px 2px 0 #7a2a00); }
#lb-modal .seg { flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin: 0 12px 6px; padding: 4px; border-radius: 18px; background: rgba(4,8,30,0.55); border: var(--m-edge-hair, 1px solid rgba(246,231,200,0.2)); }      /* (TOP SCORES | PLAYER STATS: the Settings card's tabs) */
#lb-modal .seg button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 42px; margin: 0; padding: 4px 6px; border: 0; border-radius: var(--m-r-btn, 14px); background: transparent; color: var(--m-cream2, #c9d3ff); font: var(--m-w-bold, 900) var(--m-fs-small, 12px) var(--m-font, Arial, sans-serif); letter-spacing: var(--m-ls-btn, 0.8px); cursor: pointer; }
#lb-modal .seg button.on { background: var(--m-fill-hi, #1c2a7a); color: var(--m-brass, #f0b440); box-shadow: inset 0 0 0 1.5px var(--m-brass, #f0b440), 0 4px 12px rgba(0,0,0,0.35); }
#lb-modal .tabs { display: flex; flex-wrap: wrap; justify-content: center; flex: 0 0 auto; gap: 6px; overflow: visible; padding: 4px 10px 8px; margin: 0; background: none; border-radius: 0; scrollbar-width: none; }      /* (every tab showing, in rows: the box never squashes them) */ #lb-modal .tabs::-webkit-scrollbar { display: none; }
#lb-modal .tabs.sub { padding-top: 0; } #lb-modal [hidden] { display: none !important; }
#lb-modal .tabs button { flex: 0 0 auto; font: 900 var(--m-fs-cap, 12px) Arial, sans-serif; letter-spacing: 0.4px; padding: 8px 10px; border-radius: var(--m-r-chip, 12px); border: var(--m-edge-chip, 2px solid #5b7cff); background: var(--m-fill, #1c2a7a); color: var(--m-cream2, #c9d3ff); cursor: pointer; white-space: nowrap; }
#lb-modal .tabs button.on { background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); border-color: var(--m-brass, #111); box-shadow: 0 3px 0 var(--m-brass-sh, transparent); }
#lb-modal .tabs.sub button { padding: 6px 10px; background: transparent; }      /* (a game's own boards: lighter than the games over them) */
#lb-modal .tabs.sub button.on { background: var(--m-fill-hi, #1c2a7a); color: var(--m-brass, #f0b440); border-color: var(--m-brass, #f0b440); box-shadow: none; }
#lb-modal .list { flex: 1; overflow-y: auto; padding: 0 10px 8px; min-height: 120px; }
#lb-modal .row { display: grid; grid-template-columns: 36px 34px 1fr auto; align-items: center; gap: 8px; padding: 7px 8px; margin: 4px 0; border-radius: var(--m-r-chip, 12px); background: var(--m-card, rgba(255,255,255,0.06)); border: var(--m-edge-hair, 0); font: 800 14px Arial, sans-serif; color: var(--m-cream, #fff); animation: lbrow .3s ease-out backwards; }
#lb-modal button.row { width: 100%; box-sizing: border-box; text-align: left; cursor: pointer; }      /* (PLAYER STATS: a name opens their page) */
@keyframes lbrow { from { opacity: 0; transform: translateX(-12px); } }
#lb-modal .row.me { background: rgba(240,180,64,0.14); outline: 1.5px solid var(--m-brass, #f0b440); }
#lb-modal .row .rk { font: 900 16px "Arial Black", Arial, sans-serif; color: #f0b440; text-align: center; } #lb-modal .row img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; background: #222; }
#lb-modal .row .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #lb-modal .row .nm small { color: var(--m-cream2, #c9d3ff); font-weight: 700; } #lb-modal .row .sc { color: var(--m-brass, #f0b440); font-weight: 900; }
#lb-modal .msg { text-align: center; color: var(--m-cream2, #c9d3ff); font: 700 14px/1.4 Arial, sans-serif; padding: 24px 10px; } #lb-modal .you { flex: none; display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; text-align: center; color: var(--m-brass, #f0b440); font: 800 13px Arial, sans-serif; padding: 4px 10px; min-height: 1.2em; }
#lb-modal .you .mine { min-height: 36px; padding: 6px 14px; border-radius: var(--m-r-btn, 14px); border: var(--m-edge-line, 2px solid #f0b440); background: var(--m-fill, #1c2a7a); color: var(--m-cream, #fff); font: var(--m-w-bold, 900) var(--m-fs-small, 12px) var(--m-font, Arial, sans-serif); letter-spacing: var(--m-ls-btn, 0.8px); cursor: pointer; }
#lb-modal .close { margin: 8px 10px 14px; min-height: 50px; font: 900 var(--m-fs-main, 16px) "Arial Black", Arial, sans-serif; letter-spacing: var(--m-ls-head, 0); padding: 12px; border-radius: var(--m-r-card, 14px); border: 0; background: var(--m-brass-grad, #f0b440); color: var(--m-ink, #111); box-shadow: var(--m-lip, 0 5px 0 #8a5a14); cursor: pointer; }      /* (the box's one main button: brass, like SETTINGS' DONE and friends' CLOSE) */
/* a player's page */
#lb-modal .sp-head { flex: none; display: flex; align-items: center; gap: 10px; padding: 0 12px 8px; min-width: 0; }      /* (BACK and whose page: above the list, staying put while it scrolls) */
#lb-modal .sp-back { flex: none; min-height: 40px; padding: 0 12px; border-radius: var(--m-r-btn, 14px); border: var(--m-edge-line, 2px solid #f0b440); background: var(--m-fill, #1c2a7a); color: var(--m-cream, #fff); font: var(--m-w-bold, 900) var(--m-fs-small, 12px) var(--m-font, Arial, sans-serif); letter-spacing: var(--m-ls-btn, 0.8px); cursor: pointer; }
#lb-modal .sp-who { display: flex; align-items: center; gap: 10px; min-width: 0; } #lb-modal .sp-who > div { min-width: 0; } #lb-modal .sp-who img { flex: none; width: 46px; height: 46px; border-radius: 50%; object-fit: cover; background: #222; border: 2px solid var(--m-brass, #f0b440); }
#lb-modal .sp-who b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: var(--m-w-bold, 900) var(--m-fs-main, 18px) var(--m-head, "Arial Black", Arial, sans-serif); color: var(--m-cream, #fff); }
#lb-modal .sp-who small { display: block; font: var(--m-w-small, 600) var(--m-fs-small, 12px) var(--m-font, Arial, sans-serif); color: var(--m-cream2, #c9d3ff); }
#lb-modal .sp-card { margin: 0 0 8px; padding: 10px 10px 8px; border-radius: var(--m-r-card, 16px); background: var(--m-card, rgba(255,255,255,0.06)); border: var(--m-edge-hair, 1px solid rgba(246,231,200,0.2)); }
#lb-modal .sp-card h4 { margin: 0 0 8px; font: var(--m-w-bold, 900) var(--m-fs-cap, 11px) var(--m-font, Arial, sans-serif); letter-spacing: var(--m-ls-cap, 1.5px); color: var(--m-brass, #f0b440); }
#lb-modal .sp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
#lb-modal .sp-grid > div { min-width: 0; padding: 6px 4px; border-radius: var(--m-r-chip, 12px); background: rgba(4,8,30,0.35); text-align: center; }
#lb-modal .sp-grid b { display: block; font: var(--m-w-bold, 900) var(--m-fs-main, 18px) var(--m-head, "Arial Black", Arial, sans-serif); color: var(--m-cream, #fff); }
#lb-modal .sp-grid small { display: block; margin-top: 2px; font: var(--m-w-row, 800) var(--m-fs-cap, 11px)/1.2 var(--m-font, Arial, sans-serif); color: var(--m-cream2, #c9d3ff); overflow-wrap: anywhere; }
#lb-modal .riv { padding: 6px 2px; border-top: 1px solid rgba(255,255,255,0.1); text-align: left; } #lb-modal .riv .who { display: flex; align-items: baseline; gap: 10px; }
#lb-modal .riv .who b { flex: 1; min-width: 0; font: var(--m-w-bold, 900) var(--m-fs-row, 15px) var(--m-head, "Arial Black", Arial, sans-serif); color: var(--m-cream, #fff); overflow-wrap: anywhere; }
#lb-modal .riv .who span { flex: none; font: var(--m-w-row, 800) var(--m-fs-cap, 11px) var(--m-font, Arial, sans-serif); color: var(--m-cream2, #c9d3ff); } #lb-modal .riv .who em { font-style: normal; font-size: 18px; color: var(--m-brass, #f0b440); }
#lb-modal .riv small, #lb-modal .rivals .none { display: block; margin: 2px 0 0; font: var(--m-w-row, 800) var(--m-fs-cap, 11px)/1.3 var(--m-font, Arial, sans-serif); color: var(--m-cream2, #c9d3ff); }
#lb-modal .sp-grid i { display: inline-block; margin-top: 3px; padding: 1px 6px; border-radius: 9px; font: normal var(--m-w-bold, 900) var(--m-fs-cap, 11px) var(--m-font, Arial, sans-serif); color: var(--m-ink, #111); background: var(--m-brass, #f0b440); }      /* (their place on that board) */
</style><div class="box"><h2><span data-ic="trophy"></span>LEADERBOARDS</h2>`
    + `<div class="seg"><button type="button" data-v="scores" data-ic="trophy">TOP SCORES</button><button type="button" data-v="stats" data-ic="medal">PLAYER STATS</button></div>`
    + `<div class="tabs sc">${Object.entries(LB_NAMES).map(([k, [, n]]) => `<button type="button" data-b="${k}">${n}</button>`).join('')}</div>`
    + `<div class="tabs grp" hidden>${ST_GROUPS.map(([g, n]) => `<button type="button" data-g="${g}">${n}</button>`).join('')}</div><div class="tabs sub" hidden></div>`
    + `<div class="sp-head" hidden></div><div class="list"></div><div class="you"></div><button class="close" type="button">CLOSE</button></div>`;
  document.body.appendChild(el);
  const list = el.querySelector('.list'), you = el.querySelector('.you'), head = el.querySelector('.sp-head'), esc = (t) => String(t).replace(/[<>&"]/g, '');
  const $ = (s) => el.querySelector(s), live = (tok) => el.isConnected && el.__tok === tok;
  // (a player's picture: a squad face, or their own photo, which arrives after the names (friends.js): put in when it does)
  const img = (p) => `<img src="${esc(picOf(p))}" alt="" data-pp="${esc(p.pic || '')}" data-pi="${esc(p.id || '')}" data-pc="${esc(p.c || '')}" onerror="this.style.visibility='hidden'">`;
  const pics = () => { if (!el.isConnected) { removeEventListener('rs-pics', pics); return; } for (const im of el.querySelectorAll('img[data-pi]')) { const s2 = picOf({ pic: im.dataset.pp, id: im.dataset.pi, c: im.dataset.pc }); if (im.getAttribute('src') !== s2) im.src = s2; } };
  addEventListener('rs-pics', pics);
  // which page: TOP SCORES or PLAYER STATS (or a player's page in it)
  const view = (v) => { el.dataset.v = v; el.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x.dataset.v === (v === 'page' ? 'stats' : v)));
    $('.seg').hidden = v === 'page'; $('.tabs.sc').hidden = v !== 'scores'; $('.tabs.grp').hidden = v !== 'stats'; $('.tabs.sub').hidden = v !== 'stats' || $('.tabs.sub').children.length < 2; you.hidden = v === 'page'; head.hidden = v !== 'page'; };
  const show = async (b) => {
    view('scores'); const tok = el.__tok = {};
    el.querySelectorAll('.tabs.sc button').forEach(x => x.classList.toggle('on', x.dataset.b === b)); list.innerHTML = '<div class="msg">Loading…</div>'; you.textContent = '';
    const d = await getBoard(b); if (!live(tok)) return;
    if (!d) { list.innerHTML = '<div class="msg">The leaderboards aren\'t switched on yet (or you\'re offline). Your scores still count on this device.</div>'; return; }
    if (!d.top.length) { list.innerHTML = `<div class="msg">Nobody's on this one yet. Be the first!</div>`; return; }
    list.innerHTML = d.top.map((r, i) => `<div class="row${r.me ? ' me' : ''}" style="animation-delay:${i * 0.03}s"><span class="rk${r.rank <= 3 ? ' m' + r.rank : ''}">${r.rank}</span><img src="./assets/portraits/${window.FACE_D || ''}${esc(r.c || 'ronnie')}.webp${window.FACE_V || ''}" alt="" onerror="this.style.visibility='hidden'"><span class="nm">${esc(r.n)}${b === 'ranked' && r.g ? ` <small>${r.w}W · ${r.g} played</small>` : ''}</span><span class="sc">${UNIT[b](r.s)}</span></div>`).join('');
    you.textContent = d.me ? `YOU: #${d.me.rank} of ${d.n} · ${UNIT[b](d.me.s)}` : 'Play it to get on the board!';
  };
  // PLAYER STATS: a game's boards, then one of them
  let grp = 'all', sb = 'wins';
  const group = (g) => { const G = ST_GROUPS.find(x => x[0] === g) || ST_GROUPS[0]; grp = G[0];
    el.querySelectorAll('.tabs.grp button').forEach(x => x.classList.toggle('on', x.dataset.g === grp));
    $('.tabs.sub').innerHTML = G[2].map(([k, n]) => `<button type="button" data-s="${k}">${n}</button>`).join(''); return G[2][0][0]; };
  const board = async (b) => {
    const G = ST_GROUPS.find(x => x[2].some(y => y[0] === b)) || ST_GROUPS[0]; if (G[0] !== grp || !$('.tabs.sub').children.length) group(G[0]);
    const B = G[2].find(y => y[0] === b) || G[2][0]; sb = B[0]; view('stats'); const tok = el.__tok = {};
    el.querySelectorAll('.tabs.sub button').forEach(x => x.classList.toggle('on', x.dataset.s === sb)); list.innerHTML = '<div class="msg">Loading…</div>'; you.textContent = '';
    const d = await getStatBoard(sb); if (!live(tok)) return;
    if (!d || !d.ok) { list.innerHTML = d && d.error === 'slow down' ? '<div class="msg">Easy, Ron. Try again in a minute.</div>' : OWN[G[0]] ? ownPage(G[0]) : OFF; return; }
    const unit = (v) => `${Number(v).toLocaleString()} ${B[2]}`;
    list.innerHTML = d.top.length ? d.top.map((r, i) => `<button type="button" class="row${r.me ? ' me' : ''}" data-id="${esc(r.id)}" style="animation-delay:${i * 0.03}s"><span class="rk${r.rank <= 3 ? ' m' + r.rank : ''}">${r.rank}</span>${img(r)}<span class="nm">${esc(r.u)}</span><span class="sc">${unit(r.v)}</span></button>`).join('')
      : `<div class="msg">Nobody's on this one yet. ${alone(G[0]) ? 'Play a match to be the first!' : 'Play it in a room to be the first!'}</div>`;
    you.innerHTML = myName() ? `<span>${d.me ? `YOU: #${d.me.rank} of ${d.n} · ${esc(unit(d.me.v))}` : 'You\'re not on this one yet'}</span><button type="button" class="mine">YOUR STATS</button>` : '<span>Pick a username in FRIENDS to get on these</span>';
  };
  // a player's page (id; none: yours)
  const page = async (id) => {
    const back = '<button type="button" class="sp-back" data-ic="back">BACK</button>';
    view('page'); const tok = el.__tok = {}; head.innerHTML = back; list.innerHTML = '<div class="msg">Loading…</div>'; list.scrollTop = 0;
    const d = await getStats(id ? { id } : {}); if (!live(tok)) return;
    if (!d || !d.ok || !d.p) { list.innerHTML = (d && d.error === 'slow down' ? '<div class="msg">Easy, Ron. Try again in a minute.</div>' : d && d.error === 'nobody has that username' ? '<div class="msg">Nobody has that username any more.</div>' : OFF); if (!id) list.innerHTML += rivalsCard(); return; }      // (anything else: a server without them yet)
    const m = { ...(d.m || {}) }; if (d.mine && !m.salad && rec().n.sbp) { const n = rec().n; m.salad = { g: n.sbp, w: n.sbw, gl: n.sbg, as: n.sba, sv: n.sbs, dm: n.sbd, mvp: n.sbv, b: n.sbb }; }      // (yours, off this phone, till the server has them)
    const ranks = d.ranks || {}, p = d.p, num = (v) => Number(v || 0).toLocaleString();
    const games = Object.values(m).reduce((s, x) => s + ((x && x.g) || 0), 0), wins = Object.values(m).reduce((s, x) => s + ((x && x.w) || 0), 0);
    const cell = (v, label, bk) => `<div><b>${v}</b><small>${label}</small>${bk && ranks[bk] ? `<i>#${ranks[bk]}</i>` : ''}</div>`;
    head.innerHTML = `${back}<div class="sp-who">${img(p)}<div><b>${esc(p.u || 'NO USERNAME YET')}</b><small>${num(games)} game${games === 1 ? '' : 's'} · ${num(wins)} win${wins === 1 ? '' : 's'}${ranks.wins ? ` · #${ranks.wins} overall` : ''}</small></div></div>`;
    let h = '';
    for (const [k, name, cells] of PAGE) { const x = m[k]; if (!x || !x.g) continue;
      h += `<div class="sp-card"><h4>${name}</h4><div class="sp-grid">${cells.map(([c, label, bk]) => cell(c === 'kd' ? ((x.k || 0) / Math.max(1, x.d || 0)).toFixed(2) : num(x[c]), label, bk)).join('')}</div></div>`; }
    const rest = OTHER.filter(([k]) => m[k] && m[k].g);
    if (rest.length) h += `<div class="sp-card"><h4>EVERYTHING ELSE · GAMES PLAYED</h4><div class="sp-grid">${rest.map(([k, name]) => cell(num(m[k].g), name)).join('')}</div></div>`;
    if (!games) h += `<div class="msg">${!p.u ? 'Pick a username in FRIENDS and your games in a room count here.' : d.mine ? 'No games on record yet. Play one in a room and it counts here. Tommy says this is the healthiest your record\'s ever looked.' : 'No games on record yet.'}</div>`;
    list.innerHTML = (!id || d.mine ? rivalsCard() : '') + h;
  };
  el.querySelector('.seg').addEventListener('click', (e) => { const t = e.target.closest('[data-v]'); if (!t) return; if (t.dataset.v === 'scores') show(el.__sc || 'eatoff'); else board(sb); });
  el.querySelector('.tabs.sc').addEventListener('click', (e) => { const t = e.target.closest('[data-b]'); if (t) { el.__sc = t.dataset.b; show(t.dataset.b); } });
  el.querySelector('.tabs.grp').addEventListener('click', (e) => { const t = e.target.closest('[data-g]'); if (t) board(group(t.dataset.g)); });
  el.querySelector('.tabs.sub').addEventListener('click', (e) => { const t = e.target.closest('[data-s]'); if (t) board(t.dataset.s); });
  list.addEventListener('click', (e) => { const r = e.target.closest('button.row[data-id]'); if (r) page(r.dataset.id); });
  head.addEventListener('click', (e) => { if (e.target.closest('.sp-back')) board(sb); });
  you.addEventListener('click', (e) => { if (e.target.closest('.mine')) page(''); });
  const bye = () => { if (el.classList.contains('bye')) return; el.classList.add('bye'); try { window.__menuModal && window.__menuModal(); } catch (e) {} setTimeout(() => el.remove(), 170); };      // (it fades out first; the title shows again under it at once: menu.js __menuModal)
  el.querySelector('.close').addEventListener('click', bye); el.addEventListener('click', (e) => { if (e.target === el) bye(); });
  el.__open = { show, board, page };
  if (first === 'stats' || (typeof first === 'string' && ST_GROUPS.some(G => G[2].some(y => y[0] === first)))) board(first === 'stats' ? 'wins' : first);
  else { el.__sc = LB_NAMES[first] ? first : 'eatoff'; show(el.__sc); }
}
// someone's PLAYER STATS page straight away (id; none: yours)
export function openStats(id = '') { openBoards('stats'); const el = document.getElementById('lb-modal'); if (el && el.__open) el.__open.page(id); }
