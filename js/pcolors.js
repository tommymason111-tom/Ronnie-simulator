// PLAYER COLOURS (2.31.291, the owner: several players can be the same character, a whole room of Aidans): in a room
// each player is told apart by their username and their own colour, never by who they're playing as. Twenty colours,
// one each, nobody sharing: the host hands them out (`pcol`: player id -> palette slot, sent to everyone whenever
// someone comes or goes; a player keeps theirs while they're in the room, a newcomer gets the first one free). Until the
// host's list arrives, everyone works the same list out for themselves (by id), so there are never two the same.
// Used on the lobby's rows, name tags, speech bubbles' name tabs, scoreboards and the kill feed. In a team mode (Search &
// Destroy) the tags, bodies and team UI keep the team's colours, and this colour is a small dot by the username.
export const PCOLS = ['#ff5a5a', '#3da5ff', '#ffd400', '#4cd964', '#ff9a1f', '#b979ff', '#ff6fc0', '#22e0d0', '#a3e635', '#8f9bff', '#f2efe6', '#c98a55',
  '#98ffcf', '#9ad8ff', '#ffa48a', '#dcc2ff', '#b5c23a', '#ff3df0', '#9aa3ad', '#c9a227'];      // (twenty in a room, 2.31.293)
export const PCOL_NAMES = ['RED', 'BLUE', 'YELLOW', 'GREEN', 'ORANGE', 'PURPLE', 'PINK', 'TEAL', 'LIME', 'PERIWINKLE', 'WHITE', 'BROWN', 'MINT', 'SKY', 'SALMON', 'LAVENDER', 'OLIVE', 'MAGENTA', 'GREY', 'GOLD'];

// everyone in the room, in the order they're listed (you first)
const ids = (net) => { const a = []; if (net && net.id != null) a.push(String(net.id)); if (net && net.players) for (const k of net.players.keys()) a.push(String(k)); return a; };
const clean = (m) => { const o = {}; if (!m || typeof m !== 'object') return o; let n = 0;
  for (const k of Object.keys(m)) { const i = m[k] | 0; if (n++ < 40 && i >= 0 && i < PCOLS.length) o[String(k).slice(0, 24)] = i; } return o; };

// the room's list: the host's word, filled in for anyone it doesn't cover yet (the same answer on every game: by id)
export function pcolMap(net) {
  const all = ids(net), have = net && net.pcol ? net.pcol : {}, out = {}, used = new Set();
  for (const id of all) if (have[id] != null && !used.has(have[id])) { out[id] = have[id]; used.add(have[id]); }
  for (const id of [...all].sort()) if (out[id] == null) { let i = 0; while (used.has(i) && i < PCOLS.length) i++; out[id] = i % PCOLS.length; used.add(i); }
  return out;
}
// a player's colour (null for anyone who isn't a player in the room: a bot, the squad)
export function pcolIdx(net, id) {
  if (!net || net.id == null || !net.players) return null; const k = String(id == null || id === 'me' ? net.id : id);
  if (k !== String(net.id) && !net.players.has(k)) return net.pcol && net.pcol[k] != null ? net.pcol[k] : null;      // (someone who's left: still theirs on the scoreboard)
  return pcolMap(net)[k] ?? null;
}
export function pcolOf(net, id) { const i = pcolIdx(net, id); return i == null ? null : PCOLS[i]; }
// the little dot by a username (HTML), in the player's own colour
export function pcolDot(net, id, size = '0.62em') { const c = pcolOf(net, id); return c ? `<i class="pcol-dot" style="display:inline-block;width:${size};height:${size};border-radius:50%;background:${c};box-shadow:0 0 0 1.5px rgba(0,0,0,.55);vertical-align:0.06em;margin-right:0.3em;flex:none"></i>` : ''; }

// (the host) hand out the colours: everyone keeps theirs, a newcomer gets the first one free; tells everyone if it changed
export function pcolAssign(net) {
  if (!net || !net.host || net.id == null) return; const all = ids(net), have = net.pcol || {}, out = {}, used = new Set();
  for (const id of all) if (have[id] != null && !used.has(have[id])) { out[id] = have[id]; used.add(have[id]); }
  for (const id of all) if (out[id] == null) { let i = 0; while (used.has(i) && i < PCOLS.length) i++; out[id] = i % PCOLS.length; used.add(i); }
  const same = Object.keys(out).length === Object.keys(have).length && Object.keys(out).every(k => have[k] === out[k]);
  net.pcol = out; if (!same || net.pcolSendAll) { net.pcolSendAll = false; net.send({ t: 'pcol', m: out }); if (!same && net.emit) net.emit('pcol', { m: out }); }
}
// (everyone else) the host's list
export function pcolRecv(net, m) { net.pcol = clean(m && m.m); }
// (for the menus, a plain script: js/menu.js's lobby)
globalThis.RSPcol = { PCOLS, pcolOf, pcolIdx, pcolDot, pcolMap };
