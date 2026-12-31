// PLAYER STATS, the game's side of the sending: at the end of a real game in a room, the host's game tells the room server
// what everyone did (reportGame). The room checks it's the host and that everyone named is there; the friends room counts it
// per USERNAME (server/worker.js Room.stats, statsIn). The boards and each player's page are js/leaderboard.js.
//   - only from a room whose server takes it (its welcome says stats: net.statsOk; until then nothing is sent)
//   - never from developer mode or a room with fake players in it (devLike)
//   - only players with a username: the friends id each game says in its "hi" (friends.js fromHi), yours from RSFriends
// KICK ABOUT's and ROCKET LEAGUE's matches count played on your own as well: nothing's sent from here for those, the server follows each player's own record
// (js/progress.js, the fv and sb numbers; server/worker.js OWN).
// Each mode calls it once, at its own end, with what its host already counts (snd.js hostOver, imposter.js hostWin,
// prophunt.js hostOver, modes.js end and rankedEnd).

// the director's mode -> what it's counted as
const OF = { snd: 'snd', gungame: 'gungame', imposter: 'imposter', imposter2: 'imposter', prophunt: 'prophunt', boss: 'boss', bossme: 'boss', fives: 'fives', salad: 'salad', bulkoffr: 'eatoff', everyone: 'squad',
  runpub: 'runpub', runpub1: 'runpub', runpub3: 'runpub', bbq: 'bbq', sweep: 'sweep', date: 'date' };
export const statMode = (mode) => (typeof mode === 'string' && Object.prototype.hasOwnProperty.call(OF, mode) ? OF[mode] : null);
// developer mode, or fake players about: nothing counts
export function devLike() {
  try { if (sessionStorage.getItem('rs_dev') === '1' || sessionStorage.getItem('rs_fakes')) return true; } catch (e) {}
  return !!(window.__fakes || (document.body && document.body.classList.contains('devmode')));
}
// rows: [{ id: the player's id in the room, w: 1 if they won, and the mode's own numbers }] -> true if it was sent
export function reportGame(net, mode, rows) {
  const sm = statMode(mode); if (!sm || !net || net.status !== 'on' || !net.host || !net.statsOk || devLike()) return false;
  if (sm === 'gungame' && !net.statsGG) return false;      // (the same for GUN GAME)
  if (sm === 'fives' && !net.statsFives) return false;      // (a server from before KICK ABOUT: not asked. Everybody's own numbers are kept on their own phone all the same: progress.js)
  if (sm === 'salad' && !net.statsSalad) return false;      // (and ROCKET LEAGUE the same)
  const F = window.RSFriends, mine = F && F.code && F.state && F.state.me && F.state.me.u ? F.code() : '';      // (yours: only with a username)
  const fcOf = (id) => (id === net.id ? mine : ((net.players && net.players.get(id)) || {}).fc || '');
  const out = [], seen = new Set();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || r.id == null) continue; const id = String(r.id), fc = fcOf(id); if (!fc || seen.has(id)) continue; seen.add(id);
    const o = { id, fc }; for (const [k, v] of Object.entries(r)) if (k !== 'id' && Number.isFinite(Number(v)) && Number(v) > 0) o[k] = Math.round(Number(v));
    out.push(o);
  }
  if (!out.length) return false;
  net.send({ t: 'stats', m: `${net.code || 'room'}-${Date.now().toString(36)}`, mode: sm, rows: out.slice(0, 20) });
  return true;
}
